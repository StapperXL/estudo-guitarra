// ===== Entrada de som (guitarra ou microfone), análise de altura e afinador =====
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (e) { } };
// No app do Claude o microfone é bloqueado pela página que o incorpora; lá a entrada fica desligada e aponta para o site.
const MIC_OK = typeof NO_MIC === 'undefined' && !!(window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
const IN = {
  on: false, stream: null, src: null, node: null, an: null, gainN: null, monG: null, mode: '',
  dev: lsGet('gstudo.in.dev', ''), label: '', gain: +lsGet('gstudo.in.gain', 1), mon: false,
  rms: -120, peak: -120, peakHold: -120, clipAt: 0, pitch: null, sr: 48000,
  subs: new Set(), onsetSubs: new Set(), err: '', lat: +lsGet('gstudo.in.lat', NaN), latSrc: lsGet('gstudo.in.latsrc', ''), devices: []
};
const NOTE_PT = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const noteNm = (m) => NOTE_PT[((Math.round(m) % 12) + 12) % 12] + (Math.floor(Math.round(m) / 12) - 1);
const A4 = () => +lsGet('gstudo.a4', 440) || 440;
const f2m = (f) => 69 + 12 * Math.log2(f / A4());

// Processador de áudio: anel de amostras, detecção de ataque (onset) com carimbo de tempo do contexto
const WORKLET_SRC = `class GIn extends AudioWorkletProcessor{
constructor(){super();this.N=4096;this.r=new Float32Array(this.N);this.w=0;this.c=0;this.px=0;this.env=0;this.h=new Float32Array(40);this.hi=0;this.last=-1;this.pk=0}
process(ins){const ch=ins[0];if(!ch||!ch[0])return true;const n=ch[0].length,two=ch.length>1;let e=0,pk=0;
for(let i=0;i<n;i++){let x=two?(ch[0][i]+ch[1][i])*0.5:ch[0][i];const d=x-this.px;this.px=x;e+=d*d;const a=x<0?-x:x;if(a>pk)pk=a;this.r[this.w]=x;this.w=(this.w+1)%this.N}
e=Math.sqrt(e/n);const h=this.h;let m=0;for(let i=0;i<h.length;i++)m+=h[i];m/=h.length;const t=currentTime;
if(e>m*2.6+0.0025&&e>this.env*1.5&&t-this.last>0.05){this.last=t;this.port.postMessage({o:t,e:e})}
this.env=e;h[this.hi]=e;this.hi=(this.hi+1)%h.length;if(pk>this.pk)this.pk=pk;
if(++this.c>=8){this.c=0;const out=new Float32Array(this.N),k=this.w;out.set(this.r.subarray(k));out.set(this.r.subarray(0,k),this.N-k);this.port.postMessage({f:out,t:t+n/sampleRate,pk:this.pk},[out.buffer]);this.pk=0}
return true}}
registerProcessor('gin',GIn);`;

// YIN (de Cheveigné e Kawahara, 2002) com redução para ~24 kHz. Vai até 30 Hz (afinações graves e baixo).
// Limiar adaptativo: se nenhum vale passa de 0,15, aceita o melhor vale quando ele é claro (som real com distorção, ruído ou cordas grossas).
function yinPitch(x, sr, fmin = 30, fmax = 1400, thr = 0.15) {
  let d = x, r = sr;
  if (sr >= 44100) { const h = new Float32Array(x.length >> 1); for (let i = 0; i < h.length; i++) h[i] = (x[2 * i] + x[2 * i + 1]) * 0.5; d = h; r = sr / 2; }
  const maxT = Math.min(Math.floor(r / fmin), d.length >> 1), minT = Math.max(2, Math.floor(r / fmax)), W = Math.min(d.length - maxT, Math.floor(r * 0.045));
  const off = d.length - W - maxT; if (W < 64 || off < 0) return null;
  const df = new Float32Array(maxT + 2);
  for (let t = 1; t <= maxT + 1; t++) { let s = 0; for (let i = 0; i < W; i++) { const v = d[off + i] - d[off + i + t]; s += v * v; } df[t] = s; }
  const cm = new Float32Array(maxT + 2); cm[0] = 1; let run = 0, g = Infinity;
  for (let t = 1; t <= maxT + 1; t++) { run += df[t]; cm[t] = run > 0 ? df[t] * t / run : 1; if (t >= minT && t <= maxT && cm[t] < g) g = cm[t]; }
  if (g > 0.3) return null;
  const lim = Math.min(Math.max(thr, g + 0.02), g + 0.06);
  let tau = -1;
  for (let t = minT; t <= maxT; t++) if (cm[t] <= lim) { while (t + 1 <= maxT && cm[t + 1] < cm[t]) t++; tau = t; break; }
  if (tau < 0) return null;
  const a = df[tau - 1], b = df[tau], c = df[tau + 1], den = a + c - 2 * b, sh = den > 0 ? Math.max(-1, Math.min(1, (a - c) / (2 * den))) : 0;
  return { f: r / (tau + sh), conf: 1 - cm[tau] };
}
const dbfs = (v) => v > 1e-7 ? 20 * Math.log10(v) : -140;

function inAnalyze(frame, t, pk) {
  let s = 0; const n = Math.min(frame.length, 2048); for (let i = frame.length - n; i < frame.length; i++) s += frame[i] * frame[i];
  IN.rms = dbfs(Math.sqrt(s / n)); IN.peak = dbfs(pk);
  if (IN.peak > IN.peakHold || performance.now() - (IN.phT || 0) > 1200) { IN.peakHold = IN.peak; IN.phT = performance.now(); }
  if (pk >= 0.98) IN.clipAt = performance.now();
  let p = null;
  if (IN.rms > -58) { const y = yinPitch(frame, IN.sr); if (y && y.conf > 0.75) p = { f: y.f, midi: f2m(y.f), conf: y.conf, t, rms: IN.rms }; }
  IN.pitch = p;
  const ev = p || { f: 0, midi: NaN, conf: 0, t, rms: IN.rms };
  IN.subs.forEach(fn => { try { fn(ev); } catch (e) { } });
}

async function inStart(devId) { const ok = await inStart0(devId); if (typeof inPill === 'function') inPill(); return ok; }
async function inStart0(devId) {
  IN.err = '';
  if (!MIC_OK) { IN.err = 'sem-permissao'; return false; }
  ac(); inStop();
  const c = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
  if (devId) c.deviceId = { exact: devId };
  try { IN.stream = await navigator.mediaDevices.getUserMedia({ audio: c }); }
  catch (e) {
    if (devId && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) return inStart('');
    IN.err = e.name || 'erro'; return false;
  }
  const tr = IN.stream.getAudioTracks()[0], st = tr.getSettings ? tr.getSettings() : {};
  IN.dev = st.deviceId || devId || ''; IN.label = tr.label || 'Entrada de áudio'; IN.trLat = st.latency || 0; lsSet('gstudo.in.dev', IN.dev);
  IN.sr = A.ctx.sampleRate;
  IN.src = A.ctx.createMediaStreamSource(IN.stream);
  IN.gainN = A.ctx.createGain(); IN.gainN.gain.value = IN.gain; IN.src.connect(IN.gainN);
  IN.monG = A.ctx.createGain(); IN.monG.gain.value = IN.mon ? 1 : 0; IN.gainN.connect(IN.monG).connect(A.ctx.destination);
  try {
    if (!A.ctx.audioWorklet) throw new Error('sem worklet');
    if (!IN.wlLoaded) { const url = URL.createObjectURL(new Blob([WORKLET_SRC], { type: 'application/javascript' })); await A.ctx.audioWorklet.addModule(url); IN.wlLoaded = true; }
    IN.node = new AudioWorkletNode(A.ctx, 'gin', { numberOfInputs: 1, numberOfOutputs: 0 });
    IN.node.port.onmessage = (m) => { const d = m.data; if (d.f) inAnalyze(d.f, d.t, d.pk); else if (d.o) IN.onsetSubs.forEach(fn => { try { fn(d.o, d.e); } catch (e) { } }); };
    IN.gainN.connect(IN.node); IN.mode = 'worklet';
  } catch (e) {
    // alternativa: leitura periódica do analisador (sem detecção precisa de ataque)
    IN.an = A.ctx.createAnalyser(); IN.an.fftSize = 4096; IN.gainN.connect(IN.an); IN.mode = 'analyser';
    const buf = new Float32Array(4096); let lastR = -140;
    const poll = () => { if (!IN.on || !IN.an) return; IN.an.getFloatTimeDomainData(buf); let pk = 0; for (let i = 0; i < buf.length; i++) { const a = Math.abs(buf[i]); if (a > pk) pk = a; }
      inAnalyze(buf, A.ctx.currentTime, pk); if (IN.rms - lastR > 12 && IN.rms > -45) IN.onsetSubs.forEach(fn => fn(A.ctx.currentTime - 0.01, 0)); lastR = IN.rms; IN.pollT = setTimeout(poll, 20); };
    IN.on = true; poll();
  }
  IN.on = true;
  tr.addEventListener('ended', () => { inStop(); inRefresh(); });
  await inListDevices();
  return true;
}
function inStop() {
  if (IN.stream) IN.stream.getTracks().forEach(t => t.stop());
  [IN.src, IN.gainN, IN.monG, IN.node, IN.an].forEach(n => { if (n) try { n.disconnect(); } catch (e) { } });
  clearTimeout(IN.pollT);
  Object.assign(IN, { on: false, stream: null, src: null, node: null, an: null, gainN: null, monG: null, pitch: null, rms: -120, peak: -120 });
  if (typeof inPill === 'function') inPill();
}
async function inListDevices() {
  try { const l = await navigator.mediaDevices.enumerateDevices(); IN.devices = l.filter(d => d.kind === 'audioinput' && d.deviceId !== 'communications'); } catch (e) { IN.devices = []; }
}
function inSetGain(v) { IN.gain = v; lsSet('gstudo.in.gain', v); if (IN.gainN) IN.gainN.gain.setTargetAtTime(v, A.ctx.currentTime, 0.02); }
function inSetMon(on) { IN.mon = on; if (IN.monG) IN.monG.gain.setTargetAtTime(on ? 1 : 0, A.ctx.currentTime, 0.02); }
// atraso total estimado (saída do clique até o ataque chegar de volta), em segundos
function inLatency() {
  if (!isNaN(IN.lat)) return IN.lat;
  const c = A.ctx || {}; return (c.outputLatency || c.baseLatency || 0.01) + (IN.trLat || 0.01);
}
if (MIC_OK && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', async () => { await inListDevices(); inRefresh(); });

// ---------- Tela: Entrada de som ----------
const inErrTxt = (e) => ({
  'sem-permissao': 'Esta página não tem acesso à entrada de som. Dentro do Claude isso é bloqueado; use a versão do app no navegador.',
  NotAllowedError: 'O acesso à entrada de som foi negado. Libere o microfone para este site nas permissões do navegador e tente de novo.',
  NotFoundError: 'Nenhuma entrada de som encontrada. Conecte o Spark 2, a interface ou o microfone.',
  NotReadableError: 'A entrada está em uso por outro programa ou falhou. Feche o outro programa e tente de novo.'
}[e] || (e ? 'Não foi possível abrir a entrada (' + e + ').' : ''));
function devOptions() {
  if (!IN.devices.length) return `<option value="">Entrada padrão do sistema</option>`;
  return IN.devices.map((d, i) => `<option value="${esc(d.deviceId)}" ${d.deviceId === IN.dev ? 'selected' : ''}>${esc(d.label || ('Entrada ' + (i + 1)))}</option>`).join('');
}
function viewEntrada() {
  if (!MIC_OK) return `<section class="band"><h1>Entrada de som</h1><p class="sub">${esc(inErrTxt('sem-permissao'))}</p>${webLinkHtml()}</section>`;
  const latMs = A.ctx ? Math.round(inLatency() * 1000) : null;
  return `<section class="band"><h1>Entrada de som</h1><p class="sub">Escolha de onde vem o som da guitarra. Ele alimenta o afinador, o placar de notas, o medidor de bend e as gravações.</p>
  <div class="inpanel">
    <div class="row"><button class="primary" id="in-on">${IN.on ? 'Desligar entrada' : 'Ativar entrada'}</button>
    <select id="in-dev" aria-label="Fonte de som" ${IN.on ? '' : 'disabled'}>${devOptions()}</select></div>
    <p class="muted small" id="in-st">${IN.on ? 'Ouvindo: ' + esc(IN.label) : esc(inErrTxt(IN.err)) || 'Entrada desligada.'}</p>
    <div class="meter" aria-label="Nível de entrada"><i id="in-rms"></i><b id="in-pk"></b><span class="clip" id="in-clip">CLIP</span></div>
    <div class="meterlab mono small">${[-60, -40, -20, -12, -6, 0].map(d => `<span style="left:${((d + 60) / 60 * 100).toFixed(1)}%">${d}${d === 0 ? ' dB' : ''}</span>`).join('')}</div>
    <div class="row"><label class="inline">Ganho <input type="range" id="in-gain" min="0.25" max="8" step="0.05" value="${IN.gain}"></label><span class="mono" id="in-gv">${IN.gain.toFixed(2)}x</span></div>
    <p class="bignote"><span id="in-note">--</span><small id="in-hz" class="mono"></small></p>
    <label class="inline"><input type="checkbox" id="in-mon" ${IN.mon ? 'checked' : ''}> Ouvir a guitarra pelo app</label>
    <p class="muted small">Deixe desligado se você já ouve a guitarra pelo amp ou pelo Spark: o som pelo app sempre chega com algum atraso.</p>
    <h3>Atraso da entrada</h3>
    <p class="muted small" id="lat-txt">${latMs === null ? 'Ative a entrada para medir.' : `Atraso usado no placar: <b>${latMs} ms</b> (${IN.latSrc === 'cal' ? 'calibrado' : 'estimado pelo navegador'}).`}</p>
    <div class="row"><button class="ghost" id="lat-play" ${IN.on ? '' : 'disabled'}>Calibrar tocando junto (8 cliques)</button><button class="ghost" id="lat-loop" ${IN.on ? '' : 'disabled'}>Calibrar pelo microfone (caixa de som perto)</button><button class="ghost" id="lat-reset">Voltar ao estimado</button></div>
    <p class="muted small" id="lat-msg"></p>
  </div>
  <h2>Como ligar</h2>
  <ul class="tips">
    <li><b>Spark 2 no PC:</b> no Windows, instale o driver da Positive Grid, ligue o cabo USB e escolha "Spark 2 USB Audio" na lista acima. Continue ouvindo pelo próprio Spark. <span class="src">Fonte: <a href="https://help.positivegrid.com/hc/en-us/articles/28160311810445-Installing-Windows-Driver-for-Spark-2" target="_blank" rel="noopener">Positive Grid, driver</a> e <a href="https://help.positivegrid.com/hc/en-us/articles/28160784780685-Recording-with-Spark-2-USB-I-O" target="_blank" rel="noopener">gravação por USB</a>.</span></li>
    <li><b>Celular:</b> o microfone do próprio celular perto do amp funciona para afinar e para o placar. Uma interface com fio também funciona; confira a lista de aparelhos compatíveis do fabricante. <span class="src">Fonte: <a href="https://www.sweetwater.com/sweetcare/articles/audio-setup-for-android-ios-and-ipados/" target="_blank" rel="noopener">Sweetwater</a>.</span></li>
    <li><b>Bluetooth do Spark 2:</b> leva música do celular para o amp; não manda a guitarra para o celular. <span class="src">Fonte: <a href="https://www.positivegrid.com/products/spark-2" target="_blank" rel="noopener">página do Spark 2</a>.</span></li>
    <li><b>Nível:</b> deixe os picos entre -12 e -6 dB. Se acender CLIP, baixe o ganho aqui ou o volume da guitarra.</li>
  </ul></section>`;
}
function webLinkHtml() {
  return typeof WEB_APP_URL !== 'undefined' && WEB_APP_URL ? `<p><a class="btn primary" href="${esc(WEB_APP_URL)}" target="_blank" rel="noopener">Abrir a versão do app no navegador</a></p>` : `<p class="muted">A versão do app no navegador está sendo preparada.</p>`;
}
function inRefresh() { const h = location.hash.slice(1); if (h === 'entrada' || h === 'afinador') { const y = scrollY; route(); scrollTo(0, y); } }

// laço visual da tela de entrada
let IN_UI = null;
function inUiLoop() {
  cancelAnimationFrame(IN_UI);
  const step = () => {
    const rms = $('#in-rms'), pk = $('#in-pk'); if (!rms && !$('#tn-note')) return;
    const pos = (db) => Math.max(0, Math.min(100, (db + 60) / 60 * 100));
    if (rms) {
      rms.style.left = pos(IN.on ? IN.rms : -120) + '%'; pk.style.left = pos(IN.on ? IN.peakHold : -120) + '%';
      $('#in-clip').classList.toggle('on', performance.now() - IN.clipAt < 1500);
      const p = IN.pitch; $('#in-note').textContent = p ? noteNm(p.midi) : '--'; $('#in-hz').textContent = p ? p.f.toFixed(1) + ' Hz' : '';
    }
    if ($('#tn-note')) tunerFrame();
    IN_UI = requestAnimationFrame(step);
  };
  IN_UI = requestAnimationFrame(step);
}

// ---------- Afinador ----------
// Afinador: todas as afinações prontas, a personalizada e o modo cromático; começa na afinação da guitarra (Ajustes)
function tnKey() { return TN.preset === 'crom' || afinExiste(TN.preset) ? TN.preset : (typeof userAfin === 'function' ? userAfin() : 'std'); }
function tnMidi() { const k = tnKey(); return k === 'crom' ? [] : TUNINGS[k].midi; }
const TN = { preset: lsGet('gstudo.tn.preset', ''), med: [], shown: 0, str: -1, refStop: null };
function viewAfinador() {
  const k = tnKey(), lab = k === 'crom' ? [] : cordaLabels(k);
  const strs = tnMidi().map((m, i) => `<button class="tstr" data-tref="${m}" data-ti="${i}" title="Tocar referência"><b>${6 - i}</b><span>${lab[i]}${Math.floor(m / 12) - 1}</span></button>`).join('');
  return `<section class="band"><h1>Afinador</h1><p class="sub">${MIC_OK ? 'Toque uma corda solta de cada vez. Os botões das cordas tocam a nota de referência.' : 'Sem acesso à entrada de som aqui: afine pelo ouvido com as notas de referência, ou use a versão do app no navegador.'}</p>
  <div class="tuner">
    <div class="row"><select id="tn-preset" aria-label="Afinação">${afinOpts(k === 'crom' ? '' : k, `<option value="crom"${k === 'crom' ? ' selected' : ''}>Cromático (qualquer nota)</option>`)}</select>
    <label class="inline small">Lá de referência <input type="number" id="tn-a4" min="415" max="466" step="1" value="${A4()}" class="mono" style="width:76px"> Hz</label>
    ${MIC_OK ? `<button class="${IN.on ? 'ghost' : 'primary'}" id="in-on">${IN.on ? 'Desligar entrada' : 'Ativar entrada'}</button>` : ''}</div>
    <svg viewBox="0 0 400 230" class="gauge" aria-hidden="true">
      <path d="M40 200 A160 160 0 0 1 360 200" class="garc"/>
      ${[-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50].map(c => { const a = (c / 50) * 70 * Math.PI / 180, r1 = 160, r2 = c % 50 === 0 || c === 0 ? 138 : 148; return `<line x1="${200 + r1 * Math.sin(a)}" y1="${200 - r1 * Math.cos(a)}" x2="${200 + r2 * Math.sin(a)}" y2="${200 - r2 * Math.cos(a)}" class="gtick${c === 0 ? ' z' : ''}"/>` + (c % 25 === 0 ? `<text x="${200 + 120 * Math.sin(a)}" y="${206 - 120 * Math.cos(a)}" class="gtl">${c > 0 ? '+' + c : c}</text>` : ''); }).join('')}
      <path d="M200 200 m-9 0 L200 52 L209 200 Z" id="tn-needle" class="needle" transform="rotate(0 200 200)"/>
      <circle cx="200" cy="200" r="12" class="hub"/>
    </svg>
    <p class="tnote"><span id="tn-note">--</span><small id="tn-cents" class="mono"></small></p>
    <p class="muted mono small" id="tn-hz">${MIC_OK ? (IN.on ? 'Aguardando som...' : 'Ative a entrada para afinar.') : ''}</p>
    ${strs ? `<div class="tstrs">${strs}</div>` : ''}
  </div></section>`;
}
function tunerFrame() {
  const p = IN.pitch, P = { midi: tnMidi() };
  if (p && p.rms > -56) { TN.med.push(p.midi); if (TN.med.length > 5) TN.med.shift(); TN.last = performance.now(); }
  else if (performance.now() - (TN.last || 0) > 700) TN.med = [];
  const nd = $('#tn-needle');
  if (!TN.med.length) { $('#tn-note').textContent = '--'; $('#tn-cents').textContent = ''; if (IN.on) $('#tn-hz').textContent = IN.rms > -50 ? 'Ouvindo som, mas sem nota estável: toque só uma corda solta e deixe soar (com timbre limpo, se puder).' : 'Aguardando som...'; TN.shown += (0 - TN.shown) * 0.15; nd.setAttribute('transform', `rotate(${(TN.shown / 50 * 70).toFixed(2)} 200 200)`); nd.setAttribute('class', 'needle'); document.querySelectorAll('.tstr').forEach(b => b.classList.remove('on', 'ok')); return; }
  const m = TN.med.slice().sort((a, b) => a - b)[TN.med.length >> 1];
  let target = Math.round(m), si = -1;
  let mm = m, oct = 0;
  if (P.midi.length) {
    const near = (x) => { let best = 1e9, i0 = -1; P.midi.forEach((t, i) => { const d = Math.abs(x - t); if (d < best) { best = d; i0 = i; } }); return best <= 1.0 ? i0 : -1; };
    si = near(m);
    // corda grave com a fundamental fraca pode ser lida 1 oitava acima (ou abaixo): corrige quando só a oitava bate com uma corda
    if (si < 0) for (const o of [-12, 12]) { const j = near(m + o); if (j >= 0) { si = j; mm = m + o; oct = o; break; } }
    if (si >= 0) target = P.midi[si];
  }
  const cents = Math.max(-50, Math.min(50, (mm - target) * 100));
  TN.shown += (cents - TN.shown) * 0.25;
  nd.setAttribute('transform', `rotate(${(TN.shown / 50 * 70).toFixed(2)} 200 200)`);
  const ok = Math.abs(cents) <= 2, near = Math.abs(cents) <= 6;
  nd.setAttribute('class', 'needle' + (ok ? ' ok' : near ? ' near' : ''));
  const far = Math.abs(mm - target) * 100 > 50, other = P.midi.length && si < 0, k = tnKey();
  $('#tn-note').textContent = si >= 0 && k !== 'crom' ? cordaLabels(k)[si] + (Math.floor(target / 12) - 1) : noteNm(target); $('#tn-note').className = ok ? 'ok' : '';
  $('#tn-cents').textContent = far ? (mm > target ? ' muito alto' : ' muito baixo') : ` ${cents > 0 ? '+' : ''}${cents.toFixed(1)} cents`;
  $('#tn-hz').textContent = `${(A4() * Math.pow(2, (mm - 69) / 12)).toFixed(2)} Hz · alvo ${(A4() * Math.pow(2, (target - 69) / 12)).toFixed(2)} Hz` + (si >= 0 ? ` · ${6 - si}ª corda` : '') + (oct ? ' (lida 1 oitava ' + (oct < 0 ? 'acima' : 'abaixo') + ' e corrigida)' : '') + (other ? ' · não é corda solta desta afinação' : ok ? ' · afinada' : cents < 0 ? ' · aperte (suba)' : ' · afrouxe (desça)');
  document.querySelectorAll('.tstr').forEach(b => { const on = +b.dataset.ti === si; b.classList.toggle('on', on); b.classList.toggle('ok', on && ok); });
}
// nota de referência: timbre limpo, 2,5 s
function refTone(m) {
  ac(); stopAll();
  const c = A.ctx, t = c.currentTime + 0.02, f = A4() * Math.pow(2, (m - 69) / 12), g = c.createGain(), lp = c.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 2600; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32, t + 0.01); g.gain.exponentialRampToValueAtTime(0.06, t + 1.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
  const os = [1, 2, 3, 4].map((h, i) => { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = f * h; og.gain.value = [1, 0.45, 0.22, 0.12][i]; o.connect(og).connect(lp); o.start(t); o.stop(t + 2.7); return o; });
  lp.connect(g).connect(A.out);
  TN.refStop = () => { try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, 0.02); } catch (e) { } TN.refStop = null; };
}

// ---------- Calibração do atraso ----------
async function latCalibrate(kind) {
  if (!IN.on) return; ac();
  const msg = $('#lat-msg'), c = A.ctx, bpm = 80, beat = 60 / bpm, n = 8, t0 = c.currentTime + 0.6;
  const hits = []; const sub = (t) => hits.push(t); IN.onsetSubs.add(sub);
  const vol = kind === 'loop' ? 0.9 : 0.35;
  for (let i = 0; i < n + 4; i++) { const t = t0 + i * beat, o = c.createOscillator(), e = c.createGain(); o.type = 'square'; o.frequency.value = i < 4 ? 1175 : 1760; e.gain.setValueAtTime(vol, t); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.04); o.connect(e).connect(A.out); o.start(t); o.stop(t + 0.06); }
  msg.textContent = kind === 'loop' ? 'Medindo: deixe o microfone perto da caixa de som e fique em silêncio.' : 'Conte 4 cliques e depois toque uma nota abafada junto com cada um dos 8 cliques seguintes.';
  await new Promise(r => setTimeout(r, (0.6 + (n + 4) * beat + 0.5) * 1000));
  IN.onsetSubs.delete(sub);
  const ds = [];
  for (let i = 4; i < n + 4; i++) { const t = t0 + i * beat; const h = hits.filter(x => x > t - 0.05 && x < t + 0.4).sort((a, b) => a - b)[0]; if (h !== undefined) ds.push(h - t); }
  if (ds.length < 5) { msg.textContent = `Só detectei ${ds.length} de 8 ataques. Aumente o ganho ou o volume e tente de novo.`; return; }
  ds.sort((a, b) => a - b); const med = ds[ds.length >> 1], spread = ds[ds.length - 1] - ds[0];
  IN.lat = Math.max(0, med); IN.latSrc = 'cal'; lsSet('gstudo.in.lat', IN.lat); lsSet('gstudo.in.latsrc', 'cal');
  msg.textContent = `Atraso medido: ${Math.round(med * 1000)} ms (variação ${Math.round(spread * 1000)} ms em ${ds.length} cliques). Salvo neste aparelho.`;
  const lt = $('#lat-txt'); if (lt) lt.innerHTML = `Atraso usado no placar: <b>${Math.round(IN.lat * 1000)} ms</b> (calibrado).`;
}

document.addEventListener('click', async (e) => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.id === 'in-on') { if (IN.on) { inStop(); } else { t.disabled = true; await inStart(IN.dev); } inRefresh(); inUiLoop(); return; }
  if (t.dataset.tref) { refTone(+t.dataset.tref); return; }
  if (t.id === 'lat-play') { latCalibrate('play'); return; }
  if (t.id === 'lat-loop') { latCalibrate('loop'); return; }
  if (t.id === 'lat-reset') { IN.lat = NaN; IN.latSrc = ''; lsSet('gstudo.in.latsrc', ''); try { localStorage.removeItem('gstudo.in.lat'); } catch (er) { } inRefresh(); return; }
});
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.id === 'in-dev') { await inStart(t.value); inRefresh(); inUiLoop(); }
  if (t.id === 'in-mon') inSetMon(t.checked);
  if (t.id === 'tn-preset') { TN.preset = t.value; lsSet('gstudo.tn.preset', t.value); inRefresh(); inUiLoop(); }
  if (t.id === 'tn-a4') { const v = Math.max(415, Math.min(466, +t.value || 440)); lsSet('gstudo.a4', v); }
});
document.addEventListener('input', (e) => { const t = e.target; if (t.id === 'in-gain') { inSetGain(+t.value); const gv = $('#in-gv'); if (gv) gv.textContent = (+t.value).toFixed(2) + 'x'; } });
window.__IN = IN; window.__TN = TN;

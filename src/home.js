// ===== Página inicial: Hub radial (escolha do usuário em 2026-12-23) =====
// "Hoje" no centro, dentro de um anel de espectro; as outras seções orbitam em volta com um dado vivo de cada uma.
// O anel reage ao som da guitarra quando a entrada está ligada, ao metrônomo quando ele toca, e respira devagar quando está tudo parado.
const HUB = { raf: 0, hot: null, bars: null, t0: 0, rot: 0, sel: 0, used: false, drag: null, anim: 0 };
const HUB_STEP = Math.PI * 2 / 10;
const HUB_IC = {
  plano: '<path d="M4 5h16v15H4z"/><path d="M4 9h16M9 3v4M15 3v4M8 13h2M12 13h2M16 13h0M8 16h2M12 16h2"/>',
  revisao: '<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v4h4"/><path d="M12 8v4l3 2"/>',
  progresso: '<path d="M4 20V10M10 20V5M16 20v-7M21 20H3"/>',
  tecnicas: '<path d="M5 17c3-8 6-8 7-3s4 5 7-3"/><circle cx="5" cy="17" r="1.6"/><circle cx="19" cy="11" r="1.6"/>',
  acordes: '<path d="M6 3v18M10 3v18M14 3v18M18 3v18M4 7h16M4 11h16M4 15h16"/><circle cx="10" cy="9" r="1.8"/><circle cx="14" cy="13" r="1.8"/><circle cx="18" cy="13" r="1.8"/>',
  editor: '<path d="M3 6h18M3 10h18M3 14h18M3 18h18"/><path d="M8 4v16" stroke-dasharray="2 2"/><circle cx="14" cy="10" r="1.8"/><circle cx="17" cy="14" r="1.8"/>',
  musicas: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  afinador: '<path d="M4 16a8 8 0 0 1 16 0"/><path d="M12 16l3.5-6"/><circle cx="12" cy="16" r="1.4"/>',
  fontes: '<path d="M5 4h9l5 5v11H5z"/><path d="M14 4v5h5M8 13h8M8 16h6"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'
};
function hubStats() {
  const S = {}, t = (f, d) => { try { return f(); } catch (e) { return d; } };
  const done = DAYS.filter(d => store.days[d.id] && store.days[d.id].done).length, d = DAYS[nextIdx()];
  S.plano = `Semana ${d.sem} de ${PLAN.weeks.length} · ${done} de ${DAYS.length} dias`;
  S.revisao = t(() => { const n = pendingReview(DAYS.length).length; return n ? `${n} para revisar` : 'Nada atrasado'; }, 'O que está abaixo do alvo');
  S.progresso = t(() => { const { days } = progData(), today = todayStr(); let k = 0; for (let x = days[today] && days[today].s >= 60 ? today : dShift(today, -1); days[x] && days[x].s >= 60; x = dShift(x, -1)) k++; return k ? `${k} dia${k > 1 ? 's' : ''} seguido${k > 1 ? 's' : ''} tocando` : 'BPM, constância e tempo'; }, 'BPM, constância e tempo');
  S.tecnicas = t(() => `${TECNICAS.length} técnicas com animação`, 'Bend, slide, hammer, tapping');
  S.acordes = t(() => { const c = store.settings.acdConst || {}, n = Object.values(c).filter(r => r && r.length >= 3).length; return n ? `${n} constelaç${n > 1 ? 'ões completas' : 'ão completa'}` : 'Todos os voicings no braço'; }, 'Todos os voicings');
  S.editor = t(() => { const n = (store.settings.frases || []).length; return n ? `${n} frase${n > 1 ? 's' : ''} salva${n > 1 ? 's' : ''}` : 'Monte frases com técnicas'; }, 'Monte frases');
  S.musicas = 'Guitar Pro e MusicXML';
  S.afinador = t(() => TUNINGS[userAfin()].nome.replace(/\s*\(.*\)/, ''), 'Todas as afinações');
  S.fontes = 'De onde vem cada lição';
  S.ajustes = t(() => `Braço: ${n3Tema() === 'madeira' ? 'madeira' : 'holograma'} · ${n3Want() ? '3D' : '2D'}`, 'Tema, afinação, braço');
  return S;
}
const HUB_SEC = [['plano', 'Plano', '#22d3ee'], ['revisao', 'Revisão', '#a78bfa'], ['progresso', 'Progresso', '#7ee0a1'], ['tecnicas', 'Técnicas', '#ff4f8b'], ['acordes', 'Acordes', '#ffb23e'], ['editor', 'Editor', '#00e5ff'], ['musicas', 'Minhas músicas', '#a78bfa'], ['afinador', 'Afinador', '#7ee0a1'], ['fontes', 'Fontes', '#8aa0b8'], ['ajustes', 'Ajustes', '#8aa0b8']];
function viewInicio() {
  const d = DAYS[nextIdx()], m = MODS[d.mod - 1], st = hubStats(), done = DAYS.filter(x => store.days[x.id] && store.days[x.id].done).length, frac = done / DAYS.length;
  const pos = store.days[d.id] && store.days[d.id].pos, R = 44, C = 2 * Math.PI * R;
  const nodes = HUB_SEC.map(([k, nome, col], i) => {
    const a = -Math.PI / 2 + i * HUB_STEP + HUB.rot, x = 50 + Math.cos(a) * 41, y = 50 + Math.sin(a) * 41;
    return `<a class="hubnode${i === HUB.sel ? ' sel' : ''}" href="#${k}" data-hub="${k}" data-i="${i}" data-a="${a.toFixed(4)}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;--c:${col}"><span class="hubic"><svg viewBox="0 0 24 24" aria-hidden="true">${HUB_IC[k]}</svg></span><b>${nome}</b><small>${esc(st[k])}</small></a>`;
  }).join('');
  return `<section class="hubwrap" aria-label="Página inicial">
  <div class="hub" id="hub">
   <canvas class="hubring" aria-hidden="true"></canvas>
   <svg class="hublines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>
   <div class="hubgrip" aria-hidden="true"></div>
   <div class="hubbezel" role="slider" tabindex="0" aria-label="Aro giratório: gire para escolher a seção; Enter abre" aria-valuemin="1" aria-valuemax="10" aria-valuenow="${HUB.sel + 1}" aria-valuetext="${HUB_SEC[HUB.sel][1]}">${hubBezelSvg()}</div>
   <div class="hubptr" aria-hidden="true"></div>
   <a class="hubcore" href="#${d.id}" aria-label="Continuar o estudo de hoje: semana ${d.sem}, dia ${d.dia}">
    <svg class="hubprog" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${R}" class="trk"/><circle cx="50" cy="50" r="${R}" class="val" style="stroke-dasharray:${(C * frac).toFixed(2)} ${C.toFixed(2)}"/></svg>
    <span class="hc1">${pos ? 'Continuar de onde parou' : 'Estudo de hoje'}</span><span class="hc2">Hoje</span>
    <span class="hc3">Semana ${d.sem} · Dia ${d.dia}</span><span class="hc4">${esc(d.titulo || d.semTitulo || '')}</span><span class="hc5">${esc(m ? m.nome : '')}</span></a>
   ${nodes}
  </div>
  <p class="hubtip small muted" id="hubtip">${IN.on ? 'Toque na guitarra: o anel acompanha o seu som.' : 'Ligue a entrada (canto de cima) e toque: o anel acompanha o seu som. Com o metrônomo ligado, ele pulsa no tempo.'}</p>
  <p class="hubtip small muted">Gire o anel do centro como a luneta de um relógio: arraste em círculo com o dedo ou o mouse (dá para dar um peteleco e deixar girar), ou use a roda do mouse e as setas. A seção que para embaixo da seta acende; toque nela ou aperte Enter para abrir.</p>
 </section>`;
}
// aro do centro, como a luneta de um relógio de pulso: borda serrilhada de metal, trilho gravado com um marcador da cor de cada seção, seta fixa no topo.
// O brilho do metal (fundo em CSS) fica parado e o serrilhado gira por cima, como num relógio de verdade.
function hubBezelSvg() {
  let fl = ''; const NF = 120;
  for (let k = 0; k < NF; k++) { const a0 = k / NF * Math.PI * 2, a1 = (k + .5) / NF * Math.PI * 2, P = (r, a) => `${(50 + Math.cos(a) * r).toFixed(2)} ${(50 + Math.sin(a) * r).toFixed(2)}`; fl += `<path d="M${P(43.6, a0)} L${P(49.6, a0)} L${P(49.6, a1)} L${P(43.6, a1)}Z"/>`; }
  let tk = ''; for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2, r0 = k % 6 === 0 ? 37.2 : 39.6; tk += `<line x1="${(50 + Math.cos(a) * r0).toFixed(2)}" y1="${(50 + Math.sin(a) * r0).toFixed(2)}" x2="${(50 + Math.cos(a) * 42).toFixed(2)}" y2="${(50 + Math.sin(a) * 42).toFixed(2)}"/>`; }
  const dots = HUB_SEC.map(([, , col], i) => { const a = -Math.PI / 2 + i * HUB_STEP; return `<circle cx="${(50 + Math.cos(a) * 39.6).toFixed(2)}" cy="${(50 + Math.sin(a) * 39.6).toFixed(2)}" r="2.1" fill="${col}"/>`; }).join('');
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g class="bzrot" style="transform:rotate(${HUB.rot}rad)"><circle cx="50" cy="50" r="42.6" class="bztrack"/><g class="bzfl">${fl}</g><g class="bzk">${tk}</g>${dots}</g><circle cx="50" cy="50" r="49.6" class="bzrim"/><circle cx="50" cy="50" r="36" class="bzin"/></svg>`;
}
function hubPlace() {
  const hub = $('#hub'); if (!hub) return; const n = HUB_SEC.length;
  const RN = hub.clientWidth < 620 ? 42 : 41; hub.querySelectorAll('.hubnode').forEach(el => { const i = +el.dataset.i, a = -Math.PI / 2 + i * HUB_STEP + HUB.rot; el.style.left = (50 + Math.cos(a) * RN).toFixed(2) + '%'; el.style.top = (50 + Math.sin(a) * RN).toFixed(2) + '%'; el.dataset.a = a.toFixed(4); });
  const g = hub.querySelector('.bzrot'); if (g) g.style.transform = `rotate(${HUB.rot}rad)`;
  const sel = ((Math.round(-HUB.rot / HUB_STEP) % n) + n) % n;
  if (sel !== HUB.sel) { HUB.sel = sel; hubTick(); }
  hub.querySelectorAll('.hubnode').forEach(el => el.classList.toggle('sel', +el.dataset.i === HUB.sel));
  const bz = hub.querySelector('.hubbezel'); bz.setAttribute('aria-valuenow', HUB.sel + 1); bz.setAttribute('aria-valuetext', HUB_SEC[HUB.sel][1]);
  hubLines(hub.querySelector('.hubnode:hover') || hub.querySelector('.hubnode.sel'));
  if (!HUB.raf) HUB.raf = requestAnimationFrame(hubFrame);
}
// clique de encaixe (curto, metálico) e uma vibração leve no celular
function hubTick() {
  try { ac(); const c = A.ctx, t = c.currentTime + 0.005, o = c.createOscillator(), e = c.createGain(), f = c.createBiquadFilter(); o.type = 'square'; o.frequency.value = 2600; f.type = 'highpass'; f.frequency.value = 1800; e.gain.setValueAtTime(0.06, t); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.018); o.connect(f).connect(e).connect(A.out); o.start(t); o.stop(t + 0.02); } catch (x) { }
  try { if (navigator.vibrate) navigator.vibrate(6); } catch (x) { }
}
// gira até o encaixe mais perto (ou até o alvo), com freio suave
function hubSnap(to) {
  cancelAnimationFrame(HUB.anim); const from = HUB.rot, dest = to !== undefined ? to : Math.round(HUB.rot / HUB_STEP) * HUB_STEP, t0 = performance.now(), D = 180;
  const run = (now) => { const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3); HUB.rot = from + (dest - from) * e; hubPlace(); if (k < 1) HUB.anim = requestAnimationFrame(run); };
  HUB.anim = requestAnimationFrame(run);
}
function hubStepBy(d) { HUB.used = true; hubSnap(Math.round(HUB.rot / HUB_STEP) * HUB_STEP - d * HUB_STEP); }
// girar com o dedo ou o mouse em qualquer ponto do anel (aro + espectro), com detentes (puxa de leve para o encaixe), inércia e encaixe final
function hubBezel(hub) {
  const bz = hub.querySelector('.hubbezel'), grip = hub.querySelector('.hubgrip'), ang = (e) => { const r = hub.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
  const detent = (raw) => { const n = Math.round(raw / HUB_STEP) * HUB_STEP, d = raw - n; return n + d * (0.55 + 0.45 * Math.min(1, Math.abs(d) / (HUB_STEP * .5))); };
  const down = (e) => {
    if (e.button) return; cancelAnimationFrame(HUB.anim); const a = ang(e);
    HUB.drag = { r0: HUB.rot, last: a, acc: 0, id: e.pointerId, el: e.currentTarget, hist: [[performance.now(), 0]] };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { } hub.classList.add('turning'); HUB.used = true; e.preventDefault();
  };
  const move = (e) => {
    const d = HUB.drag; if (!d || e.pointerId !== d.id) return; e.preventDefault(); const a = ang(e); let da = a - d.last; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
    d.acc += da; d.last = a; const now = performance.now(); d.hist.push([now, d.acc]); while (d.hist.length > 2 && now - d.hist[0][0] > 90) d.hist.shift();
    HUB.rot = detent(d.r0 + d.acc); hubPlace();
  };
  const end = (e) => {
    const d = HUB.drag; if (!d || e.pointerId !== d.id) return; HUB.drag = null; hub.classList.remove('turning');
    const h0 = d.hist[0], h1 = d.hist[d.hist.length - 1], dt = h1[0] - h0[0], v = dt > 8 && performance.now() - h1[0] < 60 ? (h1[1] - h0[1]) / dt : 0; // rad/ms
    HUB.rot = d.r0 + d.acc; hubSpin(v);
  };
  [bz, grip].forEach(el => { el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); });
  // roda do mouse em cima do anel ou do centro: uma seção por vez
  hub.addEventListener('wheel', (e) => { if (!e.target.closest('.hubbezel,.hubgrip,.hubcore')) return; e.preventDefault(); const now = performance.now(); if (now - (HUB.wt || 0) < 90) return; HUB.wt = now; hubStepBy(e.deltaY > 0 ? 1 : -1); }, { passive: false });
  bz.addEventListener('keydown', (e) => { const k = e.key; if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); hubStepBy(1); } else if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); hubStepBy(-1); } else if (k === 'Enter' || k === ' ') { e.preventDefault(); e.stopPropagation(); location.hash = '#' + HUB_SEC[HUB.sel][0]; } });
}
// inércia: depois de soltar, o aro continua girando e perde velocidade (cada seção que passa faz o clique); no fim encaixa na mais perto
function hubSpin(v) {
  cancelAnimationFrame(HUB.anim); v = Math.max(-0.03, Math.min(0.03, v || 0));
  if (Math.abs(v) < 0.0006) { hubSnap(); return; }
  let last = performance.now();
  const run = (now) => { const dt = Math.min(40, now - last); last = now; HUB.rot += v * dt; v *= Math.exp(-dt / 420); hubPlace(); if (Math.abs(v) > 0.0005) HUB.anim = requestAnimationFrame(run); else hubSnap(); };
  HUB.anim = requestAnimationFrame(run);
}
function hubInit() {
  const hub = $('#hub'); if (!hub) return; cancelAnimationFrame(HUB.raf); HUB.hot = null; HUB.t0 = performance.now();
  const set = (el) => { HUB.hot = el ? el : null; hubLines(el || hub.querySelector('.hubnode.sel')); if (!HUB.raf) HUB.raf = requestAnimationFrame(hubFrame); };
  hub.querySelectorAll('.hubnode').forEach(n => { n.addEventListener('mouseenter', () => set(n)); n.addEventListener('focus', () => set(n)); n.addEventListener('mouseleave', () => set(null)); n.addEventListener('blur', () => set(null)); });
  hubBezel(hub); hubPlace(); HUB.raf = requestAnimationFrame(hubFrame);
}
function hubLines(el) {
  const sv = $('#hub .hublines'); if (!sv) return;
  sv.innerHTML = [...document.querySelectorAll('#hub .hubnode')].map(n => { const on = n === el; return `<line x1="50" y1="50" x2="${parseFloat(n.style.left)}" y2="${parseFloat(n.style.top)}" style="stroke:${n.style.getPropertyValue('--c')}" class="${on ? 'on' : ''}"/>`; }).join('');
}
function hubFrame(now) {
  const hub = $('#hub'); if (!hub) { HUB.raf = 0; return; }
  const cv = hub.querySelector('.hubring'), W = hub.clientWidth, H = hub.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const bzEl = hub.querySelector('.hubbezel'), x = cv.getContext('2d'), N = 132, cx = W / 2, cy = H / 2, core = (bzEl ? bzEl.offsetWidth / 2 - 2 : Math.min(W, H) * .24), len = Math.min(W, H) * (W < 620 ? .05 : .085), t = (now - HUB.t0) / 1000;
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  // nível de cada barra: guitarra (frequências), metrônomo (pulso no tempo) ou respiração lenta
  let lv = HUB.bars && HUB.bars.length === N ? HUB.bars : (HUB.bars = new Float32Array(N));
  let src = null;
  if (typeof IN !== 'undefined' && IN.on && IN.an) { const fb = HUB.fb && HUB.fb.length === IN.an.frequencyBinCount ? HUB.fb : (HUB.fb = new Uint8Array(IN.an.frequencyBinCount)); IN.an.getByteFrequencyData(fb); const sr = A.ctx.sampleRate, hz2b = (f) => f / (sr / 2) * fb.length; src = (i) => { const k = (i < N / 2 ? i : N - 1 - i) / (N / 2), b = Math.round(hz2b(70 * Math.pow(60, k))); return Math.max(0, (fb[b] - 60) / 170); }; }
  const met = typeof MET !== 'undefined' && MET.on && A.ctx ? (() => { const beat = 60 / MET.bpm, ph = ((A.ctx.currentTime - MET.next) % beat + beat) % beat; return Math.exp(-ph * 7); })() : 0;
  const red = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (let i = 0; i < N; i++) {
    const a = -Math.PI / 2 + i / N * Math.PI * 2;
    let v = src ? src(i) : .18 + .14 * Math.sin(i * .31 + t * 1.3) * Math.cos(i * .07 - t * .6) + .08 * Math.sin(i * 1.7 + t * 2.1);
    if (met) v = Math.max(v, met * (.55 + .35 * Math.abs(Math.sin(i * .5))));
    const ha = HUB.hot ? +HUB.hot.dataset.a : HUB.used ? -Math.PI / 2 : null;
    if (ha !== null) { let da = Math.abs(((a - ha + Math.PI * 3) % (Math.PI * 2)) - Math.PI); v += Math.max(0, 1 - da / .5) * .45; }
    lv[i] += (Math.max(.06, Math.min(1, v)) - lv[i]) * (red ? 1 : .25);
    const r0 = core + 4, r1 = r0 + 4 + lv[i] * len, hue = 190 + 150 * (.5 - .5 * Math.cos(i / N * Math.PI * 2));
    x.strokeStyle = `hsla(${hue},95%,${58 + lv[i] * 18}%,${.5 + lv[i] * .5})`; x.lineWidth = Math.max(2, core * .028); x.lineCap = 'round';
    x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.stroke();
  }
  const tip = $('#hubtip'); if (tip) { const s = src ? 'Toque na guitarra: o anel acompanha o seu som.' : met ? `O anel pulsa no tempo do metrônomo (${MET.bpm} BPM).` : 'Ligue a entrada (canto de cima) e toque: o anel acompanha o seu som. Com o metrônomo ligado, ele pulsa no tempo.'; if (tip.textContent !== s) tip.textContent = s; }
  HUB.raf = red && !src && !met ? 0 : requestAnimationFrame(hubFrame);
}
window.__hub = HUB;

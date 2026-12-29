// ===== Minhas músicas: arquivos Guitar Pro e MusicXML viram tab, partitura, player e braço animado =====
// Leitor: alphaTab (código aberto, MPL-2.0), carregado só nesta página. Os arquivos ficam no aparelho (IndexedDB).
const MUS = { api: null, lib: null, rec: null, tk: null, ready: false };
const MUS_EXT = /\.(gp|gp3|gp4|gp5|gpx|musicxml|xml|mxl)$/i, MUS_MAX = 20 * 1024 * 1024;
function musDb() { return new Promise((ok, no) => { const r = indexedDB.open('gstudo-mus', 1); r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
async function musTx(mode, fn) { const db = await musDb(); return new Promise((ok, no) => { const tx = db.transaction('files', mode), q = fn(tx.objectStore('files')); tx.oncomplete = () => ok(q && q.result); tx.onerror = () => no(tx.error); }); }
const musAll = () => musTx('readonly', s => s.getAll()), musGet = (id) => musTx('readonly', s => s.get(id));
const musPut = (o) => musTx('readwrite', s => s.put(o)), musDel = (id) => musTx('readwrite', s => s.delete(id));
const musDate = (t) => new Date(t).toLocaleDateString('pt-BR');
const fmtKB = (n) => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';

function viewMusicas() {
  const head = `<h1>Minhas músicas</h1><p class="sub">Abra arquivos do Guitar Pro (.gp, .gp3, .gp4, .gp5, .gpx) ou MusicXML (.musicxml, .xml, .mxl) e estude com tab, partitura, player, repetição de trecho e o braço mostrando cada nota.</p>`;
  if (typeof WEB_BUILD === 'undefined') return `<section class="band">${head}<p>Esta página roda na versão do app no navegador, onde o arquivo fica salvo no seu aparelho.</p><a class="btnlink" href="${WEB_APP_URL}#musicas" target="_blank" rel="noopener">Abrir Minhas músicas no navegador</a></section>`;
  return `<section class="band">${head}
  <label class="drop" id="mus-drop"><input type="file" id="mus-file" accept=".gp,.gp3,.gp4,.gp5,.gpx,.musicxml,.xml,.mxl"><span><b>Escolher arquivo</b> ou arrastar para cá</span><small class="muted">Fica salva só uma música por vez neste aparelho: abrir outra substitui a anterior. Guitar Pro é o formato mais completo.</small></label>
  <p id="mus-msg" class="muted" role="status"></p><div id="mus-list" class="muslist"></div>
  <div id="mus-view" hidden>
   <div class="mustop" id="mus-top">
    <h2 id="mus-title"></h2>
    <div class="row musctl"><button class="primary" id="mus-play" disabled>Carregando o som...</button><button class="ghost" id="mus-stop">Parar</button>
     <label class="inline small">Andamento <select id="mus-speed">${[25, 40, 50, 60, 70, 75, 80, 85, 90, 95, 100, 110, 125, 150].map(v => `<option value="${v}"${v === 100 ? ' selected' : ''}>${v}%</option>`).join('')}</select></label><span id="mus-bpm" class="mono small"></span>
     <label class="inline small"><input type="checkbox" id="mus-loop"> Repetir trecho</label>
     <label class="inline small"><input type="checkbox" id="mus-count" checked> Contagem</label>
     <label class="inline small"><input type="checkbox" id="mus-met"> Metrônomo</label>
     <label class="inline small">Mostrar <select id="mus-stave"><option value="Tab">Só tab</option><option value="ScoreTab">Tab e partitura</option><option value="Score">Só partitura</option></select></label></div>
    <div class="muscats" id="mus-cats" role="group" aria-label="Tipo de instrumento"></div>
    <div class="row musctl"><label class="inline small">Faixa <select id="mus-track"></select></label></div>
    <p id="mus-afin" class="tomnote" hidden></p>
   </div>
   <div class="muspaper" id="mus-paper"><div id="mus-at"></div></div>
   <div class="musnow"><div id="mus-board" class="musboard"></div><p id="mus-tec" class="small mustec"></p></div>
   <p class="muted small">Clique numa nota da tab para tocar dali. Arraste sobre a tab para marcar um trecho e ligue "Repetir trecho"; sem trecho marcado, repete a música toda.</p>
  </div>
  <p class="src">Leitor de partituras: <a href="https://alphatab.net" target="_blank" rel="noopener">alphaTab</a> (código aberto, licença MPL 2.0). Som: SoundFont Sonivox (licença Apache 2.0).</p></section>`;
}
async function musInit() {
  if (typeof WEB_BUILD === 'undefined') return;
  await musRenderList();
  const m = /^musica-(.+)$/.exec(location.hash.slice(1)); if (m) musOpen(decodeURIComponent(m[1]));
}
async function musRenderList() {
  const el = $('#mus-list'); if (!el) return;
  let all = []; try { all = await musAll(); } catch (e) { $('#mus-msg').textContent = 'O navegador não deixou guardar arquivos aqui (modo anônimo?).'; return; }
  all.sort((a, b) => b.at - a.at);
  el.innerHTML = all.length ? all.map(r => `<div class="musitem${MUS.rec && MUS.rec.id === r.id ? ' on' : ''}"><button class="linkbtn" data-musopen="${esc(r.id)}">${esc(r.name)}</button><span class="muted small">${fmtKB(r.size)} · ${musDate(r.at)}</span><button class="ghost sq" data-musdel="${esc(r.id)}" aria-label="Apagar ${esc(r.name)}">×</button></div>`).join('') : '<p class="muted">Nenhum arquivo ainda.</p>';
}
// uma música por vez: a nova substitui a anterior (nada fica empilhado)
async function musAdd(files) {
  const msg = $('#mus-msg'); let last = null; files = files.slice(-1);
  for (const f of files) {
    if (!MUS_EXT.test(f.name)) { msg.textContent = `${f.name}: formato não aceito. Use .gp, .gp3, .gp4, .gp5, .gpx, .musicxml, .xml ou .mxl.`; continue; }
    if (f.size > MUS_MAX) { msg.textContent = `${f.name}: arquivo grande demais (máximo 20 MB).`; continue; }
    const rec = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: f.name, size: f.size, at: Date.now(), data: await f.arrayBuffer() };
    try { musClose(); const old = await musAll(); for (const o of old) await musDel(o.id); await musPut(rec); last = rec.id; msg.textContent = `${f.name} aberto (substituiu a música anterior).`; } catch (e) { msg.textContent = 'Não consegui salvar o arquivo neste navegador.'; }
  }
  await musRenderList(); if (last) musOpen(last);
}
function musClose() { MUS.gen = (MUS.gen || 0) + 1; if (MUS.api) { try { MUS.api.stop(); MUS.api.destroy(); } catch (e) { } } const el = $('#mus-at'); if (el) el.innerHTML = ''; MUS.api = null; MUS.rec = null; MUS.ready = false; }
async function musLib() { if (!MUS.lib) MUS.lib = await import(new URL('alphatab/alphaTab.min.mjs', document.baseURI).href); return MUS.lib; }
async function musOpen(id) {
  const rec = await musGet(id), msg = $('#mus-msg'); if (!rec) { msg.textContent = 'Arquivo não encontrado neste aparelho.'; return; }
  musClose(); MUS.rec = rec; const gen = MUS.gen; musRenderList();
  if (location.hash !== '#musica-' + encodeURIComponent(id)) history.replaceState(null, '', '#musica-' + encodeURIComponent(id));
  $('#mus-view').hidden = false; $('#mus-title').textContent = rec.name; $('#mus-afin').hidden = true; $('#mus-board').innerHTML = ''; $('#mus-tec').textContent = '';
  msg.textContent = 'Carregando o leitor...';
  let lib; try { lib = await musLib(); } catch (e) { msg.textContent = 'Não consegui carregar o leitor de partituras. Confira a internet e tente de novo.'; return; }
  const base = new URL('alphatab/', document.baseURI).href, el = $('#mus-at'); if (!el || MUS.rec !== rec || MUS.gen !== gen) return;
  $('#mus-stave').value = rec.stave || 'Tab'; $('#mus-speed').value = String(rec.speed || 100);
  const api = MUS.api = new lib.AlphaTabApi(el, {
    core: { fontDirectory: base + 'font/' },
    display: { scale: innerWidth < 600 ? 0.75 : 0.95, staveProfile: rec.stave || 'Tab' },
    player: { enablePlayer: true, enableCursor: true, enableAnimatedBeatCursor: true, enableUserInteraction: true, soundFont: base + 'soundfont/sonivox.sf3', bufferTimeInMilliseconds: 1500, scrollElement: $('#mus-paper'), scrollOffsetY: -30 }
  });
  api.error.on(e => {
    console.warn('alphaTab', e);
    // com a partitura já aberta, um erro de desenho não quer dizer que o arquivo é ruim
    msg.textContent = api.score ? 'A partitura teve um problema ao redesenhar. Troque de faixa ou de modo para tentar de novo.' : 'Não consegui ler este arquivo' + (e && e.message ? ': ' + e.message : '.') + ' Se for MusicXML, tente exportar em Guitar Pro.';
  });
  api.scoreLoaded.on(score => { try { musLoaded(api, rec, score); } catch (e) { console.warn(e); } });
  api.playerReady.on(() => { MUS.ready = true; const b = $('#mus-play'); if (b) { b.disabled = false; b.textContent = 'Play'; } musApplyOpts(); });
  api.playerStateChanged.on(e => { const b = $('#mus-play'); if (b && MUS.ready) b.textContent = e.state === 1 ? 'Pausar' : 'Play'; });
  api.playedBeatChanged.on(b => { try { musBeat(b); } catch (e) { console.warn(e); } });
  api.beatMouseDown.on(b => { try { musBeat(b); } catch (e) { console.warn(e); } });
  api.load(new Uint8Array(rec.data));
}
function musLoaded(api, rec, score) {
    $('#mus-msg').textContent = '';
    const tr = score.tracks, str = (t) => musModes(t).Tab; let guit = tr.findIndex(t => str(t) && t.staves[0].tuning.length === 6); if (guit < 0) guit = tr.findIndex(str);
    const ti = rec.track != null && tr[rec.track] ? rec.track : Math.max(0, guit);
    musCats(tr, ti);
    // escolhe o modo que a faixa consegue mostrar ANTES de desenhar (o leitor quebra com "staves" quando o modo não tem nada para desenhar)
    musProfile(tr[ti], rec.stave || 'Tab', true); api.renderTracks([tr[ti]]);
    musTrack(tr[ti]);
}
// Faixas separadas por instrumento: Guitarra, Baixo, Bateria, Voz e Outros
const musCatL = (l) => (typeof i18nLang === 'function' && i18nLang() === 'en') ? ({ Guitarra: 'Guitar', Baixo: 'Bass', Bateria: 'Drums', Voz: 'Vocals', Outros: 'Other' }[l] || l) : l;
const MUS_CAT = [['gtr', 'Guitarra'], ['bass', 'Baixo'], ['drum', 'Bateria'], ['voz', 'Voz'], ['out', 'Outros']];
function musCat(t) {
  const st = t.staves[0] || {}, nm = (t.name || '') + ' ' + (t.shortName || ''), pi = t.playbackInfo || {}, pg = pi.program, n = (st.tuning || []).length;
  if (t.isPercussion || st.isPercussion || pi.primaryChannel === 9 || /drum|bateria|percus/i.test(nm)) return 'drum';
  if (/\b(vo[cz]|vocals?|voice|voz|singer|lyrics?)\b/i.test(nm) || [52, 53, 54, 85].includes(pg)) return 'voz';
  if (/bass|baixo/i.test(nm) || (pg >= 32 && pg <= 39) || (st.isStringed && n >= 4 && n <= 5)) return 'bass';
  if ((st.isStringed && n >= 6 && musModes(t).Tab) || (pg >= 24 && pg <= 31) || /guit|guitarra|gtr/i.test(nm)) return 'gtr';
  return 'out';
}
function musCats(tr, ti) {
  const c = musCat(tr[ti]), cnt = {}; tr.forEach(t => { const k = musCat(t); cnt[k] = (cnt[k] || 0) + 1; });
  $('#mus-cats').innerHTML = MUS_CAT.filter(([k]) => cnt[k]).map(([k, l]) => `<button class="seg${k === c ? ' on' : ''}" data-muscat="${k}"><span data-noi18n>${musCatL(l)}</span> <small>${cnt[k]}</small></button>`).join('');
  $('#mus-track').innerHTML = tr.map((t, i) => [t, i]).filter(([t]) => musCat(t) === c).map(([t, i]) => `<option value="${i}"${i === ti ? ' selected' : ''}>${esc(t.name || 'Faixa ' + (i + 1))}</option>`).join('');
}
function musPick(i) { const tr = MUS.api.score.tracks, t = tr[i]; musCats(tr, i); musProfile(t, (MUS.rec && MUS.rec.stave) || 'Tab'); MUS.api.renderTracks([t]); musTrack(t); musSave({ track: i }); }
// Modos possíveis para a faixa: tab só se a faixa tiver tablatura; partitura só se tiver pauta. Um modo vazio quebra o leitor.
function musModes(t) {
  const st = t && t.staves[0]; if (!st) return { Tab: false, ScoreTab: false, Score: true };
  const tab = !!(st.isStringed && !st.isPercussion && !t.isPercussion && st.tuning.length >= 4 && st.showTablature !== false), sc = st.showStandardNotation !== false;
  return { Tab: tab, ScoreTab: tab || sc, Score: sc || !tab };
}
function musProfile(t, want, silent) {
  const ok = musModes(t), sel = $('#mus-stave'), lib = MUS.lib; let use = ok[want] ? want : ok.Tab ? 'Tab' : ok.ScoreTab ? 'ScoreTab' : 'Score';
  if (sel) { [...sel.options].forEach(o => { o.disabled = !ok[o.value]; }); sel.value = use; }
  const prof = use === 'Score' && !ok.Tab && !(t.staves[0] && t.staves[0].showStandardNotation !== false) ? 'Default' : use;
  MUS.api.settings.display.staveProfile = lib.StaveProfile[prof]; MUS.api.updateSettings();
  const m = $('#mus-msg'); if (m) m.textContent = use !== want && !silent ? (ok.Tab ? 'Esta faixa não tem partitura; mostrando a tab.' : 'Esta faixa não tem tablatura. Para ver a tab, escolha a seção Guitarra ou Baixo.') : (use !== want ? (ok.Tab ? '' : 'Esta faixa não tem tablatura. Para ver a tab, escolha a seção Guitarra ou Baixo.') : '');
  return use;
}
// Afinação e capotraste da faixa, comparados com a sua guitarra
function musTrack(t) {
  MUS.tk = null; const st = t && t.staves[0], box = $('#mus-afin');
  musBpm();
  if (!st || !musModes(t).Tab) { box.hidden = false; box.textContent = 'Esta faixa não tem tablatura (voz, bateria ou teclado): mostra a partitura e o braço fica desligado.'; $('#mus-board').innerHTML = ''; return; }
  const n = st.tuning.length, midi = st.tuning.slice().reverse();
  if (n !== 6) { box.hidden = false; box.textContent = `Esta faixa tem ${n} cordas; por enquanto o braço animado mostra só guitarras de 6 cordas.`; $('#mus-board').innerHTML = ''; return; }
  const k = afinKeyFor(midi, 'Afinação do arquivo'), U = userAfin(), u = uniformDiff(TUNINGS[k].midi, TUNINGS[U].midi);
  let hi = 0; st.bars.forEach(b => b.voices.forEach(v => v.beats.forEach(bt => bt.notes.forEach(nn => { if (!nn.isDead && nn.fret > hi) hi = nn.fret; }))));
  MUS.tk = { k, capo: st.capo || 0, d: u || 0, hi: Math.min(24, hi) }; MUS.bar = null;
  const p = [`Afinação da música: <b>${esc(TUNINGS[k].nome)}</b>${st.capo ? `, com capotraste na casa ${st.capo}` : ''}.`];
  if (k === U) p.push('É a mesma da sua guitarra.');
  else {
    p.push(`Sua guitarra está em ${esc(afNm(U))}. Para tocar igual ao arquivo: ${afinMudancas(U, k).map(m => `${6 - m.s}ª corda ${esc(m.de)} → ${esc(m.para)} (${m.d < 0 ? 'desce' : 'sobe'} ${semiTxt(m.d)})`).join('; ')}.`);
    if (u) p.push(`<label class="inline"><input type="checkbox" id="mus-alt"${MUS.rec.alt ? ' checked' : ''}> Sem reafinar: tocar o som do arquivo ${deltaTxt(u)}, na altura da sua guitarra (mesmas casas)</label>`);
  }
  box.hidden = false; box.innerHTML = p.join(' ');
  musApplyOpts();
  const b0 = t.staves[0].bars[0] && t.staves[0].bars[0].voices[0].beats[0]; if (b0) musBeat(b0);
}
function musBpm() { const s = MUS.api && MUS.api.score, el = $('#mus-bpm'); if (s && el) el.textContent = `${Math.round(s.tempo * (+$('#mus-speed').value / 100))} BPM`; }
function musApplyOpts() {
  const api = MUS.api; if (!api) return;
  api.playbackSpeed = +$('#mus-speed').value / 100; api.isLooping = $('#mus-loop').checked;
  api.countInVolume = $('#mus-count').checked ? 1 : 0; api.metronomeVolume = $('#mus-met').checked ? 1 : 0;
  const alt = $('#mus-alt'); if (api.score && MUS.tk) api.changeTrackTranspositionPitch(api.score.tracks, alt && alt.checked ? -MUS.tk.d : 0);
  musBpm();
}
// Braço: notas da batida atual em destaque e as do compasso inteiro apagadas (a janela não pula a cada nota)
const TEC_LINK = { bend: 'bend', hammer: 'hammer', pull: 'pulloff', slide: 'slide', vib: 'vibrato', pm: 'palmmute', tap: 'tapping' };
function musBeat(beat) {
  const tk = MUS.tk, board = $('#mus-board'); if (!tk || !board || !beat) return;
  const map = {}; for (let pc = 0; pc < 12; pc++) map[pc] = { nome: (afinOff(TUNINGS[tk.k].midi) < 0 ? FLAT_NM : SHARP)[pc], grau: '' };
  const t = TUNINGS[tk.k].midi, notes = [], seen = new Map();
  const add = (n, cur) => { if (!Number.isFinite(n.fret) || n.isDead || n.string < 1 || n.string > 6) return; const s = n.string - 1, k = s + ':' + n.fret; if (seen.has(k)) { if (cur) seen.get(k).cur = true; return; } const o = { s, f: n.fret, midi: t[s] + tk.capo + n.fret, cur }; seen.set(k, o); notes.push(o); };
  const bar = beat.voice.bar;
  bar.voices.forEach(v => v.beats.forEach(b => b.notes.forEach(n => add(n, false))));
  beat.notes.forEach(n => add(n, true));
  // mesmo compasso: só acende/apaga as bolinhas (redesenhar o braço a cada nota pesava e podia engasgar o som)
  if (MUS.bar === bar && board.firstElementChild) board.querySelectorAll('g.dot').forEach(g => { const o = seen.get(g.dataset.k); g.classList.toggle('dim', !(o && o.cur)); });
  else { MUS.bar = bar; board.innerHTML = fretboard(notes.length ? notes : [], { tuning: tk.k, map, rootName: 'C', noRoot: true, dim: (o) => !o.cur, hi: tk.hi, capo: tk.capo }); }
  beat.notes.forEach(n => { if (!n.isDead && !n.isTieDestination) orbPluck(board, n.string - 1); });
  const tx = beat.notes.map(n => {
    if (n.isDead) return `${7 - n.string}ª corda abafada (x)`;
    const tc = [];
    if (n.hasBend) { const mx = Math.max(...n.bendPoints.map(p => p.value)); tc.push(['bend', `bend de ${mx === 1 ? '¼ de tom' : semiTxt(Math.round(mx / 2))}`]); }
    if (n.isHammerPullOrigin && n.hammerPullDestination) tc.push(n.hammerPullDestination.fret > n.fret ? ['hammer', 'hammer-on'] : ['pull', 'pull-off']);
    if (n.slideOutType) tc.push(['slide', 'slide']);
    if (n.vibrato) tc.push(['vib', 'vibrato']);
    if (n.isPalmMute) tc.push(['pm', 'palm mute']);
    if (beat.tap) tc.push(['tap', 'tapping']);
    if (n.harmonicType) tc.push(['', 'harmônico']);
    if (n.isTieDestination) tc.push(['', 'nota ligada (segura)']);
    return `${7 - n.string}ª corda, casa ${n.fret}${tc.length ? ': ' + tc.map(([k, l]) => TEC_LINK[k] ? `<a href="#tec-${TEC_LINK[k]}">${l}</a>` : l).join(', ') : ''}`;
  });
  $('#mus-tec').innerHTML = tx.length ? tx.join(' · ') : 'Pausa';
}
async function musSave(patch) { if (!MUS.rec) return; Object.assign(MUS.rec, patch); try { await musPut(MUS.rec); } catch (e) { } }

document.addEventListener('click', async (e) => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.musopen) { musOpen(t.dataset.musopen); return; }
  if (t.dataset.musdel) { const id = t.dataset.musdel; if (MUS.rec && MUS.rec.id === id) { musClose(); $('#mus-view').hidden = true; history.replaceState(null, '', '#musicas'); } await musDel(id); musRenderList(); return; }
  if (t.dataset.muscat && MUS.api && MUS.api.score) { const i = MUS.api.score.tracks.findIndex(x => musCat(x) === t.dataset.muscat); if (i >= 0) musPick(i); return; }
  if (t.id === 'mus-play' && MUS.api) { musApplyOpts(); if (MUS.api.playerState !== 1) { stopAll('mus'); const v = $('#mus-view'); if (v) v.scrollIntoView({ behavior: 'smooth', block: 'start' }); } MUS.api.playPause(); return; }
  if (t.id === 'mus-stop' && MUS.api) { MUS.api.stop(); return; }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'mus-file') { musAdd([...t.files]); t.value = ''; return; }
  if (!MUS.api) return;
  if (t.id === 'mus-track') { musPick(+t.value); return; }
  if (t.id === 'mus-stave') { const tr = MUS.api.tracks[0]; musSave({ stave: musProfile(tr, t.value) }); MUS.api.render(); return; }
  if (t.id === 'mus-speed') musSave({ speed: +t.value });
  if (t.id === 'mus-alt') musSave({ alt: t.checked });
  if (['mus-speed', 'mus-loop', 'mus-count', 'mus-met', 'mus-alt'].includes(t.id)) musApplyOpts();
});
['dragover', 'drop'].forEach(ev => document.addEventListener(ev, (e) => {
  const d = e.target.closest && e.target.closest('#mus-drop'); if (!d) return;
  e.preventDefault(); if (ev === 'drop' && e.dataTransfer.files.length) musAdd([...e.dataTransfer.files]);
}));

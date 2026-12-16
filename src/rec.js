// ===== Gravação (só quando você aperta Gravar) e comparação antes/depois =====
// As gravações ficam neste aparelho (IndexedDB); não vão para a nuvem.
const REC = { on: false, mr: null, chunks: [], t0: 0, meta: null, dest: null, stopT: null, urls: {}, sel: [] };
const REC_MAX_S = 15 * 60;
function rdb() {
  return REC.dbp || (REC.dbp = new Promise((res, rej) => {
    const r = indexedDB.open('gstudo-rec', 1);
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains('rec')) db.createObjectStore('rec', { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
}
const rtx = async (mode, fn) => { const db = await rdb(); return new Promise((res, rej) => { const tx = db.transaction('rec', mode), st = tx.objectStore('rec'); const out = fn(st); tx.oncomplete = () => res(out && out.result !== undefined ? out.result : out); tx.onerror = () => rej(tx.error); }); };
const recPut = (o) => rtx('readwrite', st => st.put(o));
const recAll = () => rtx('readonly', st => st.getAll());
const recDel = (id) => rtx('readwrite', st => st.delete(id));

function recContext() {
  const h = location.hash.slice(1) || 'hoje', P = PL_LAST && PL[PL_LAST];
  const d = /^s\d+d\d$/.test(h) ? DAYS.find(x => x.id === h) : h === 'hoje' ? DAYS[nextIdx()] : null;
  let ex = '';
  if (P && P.root && document.body.contains(P.root)) { const b = P.root.closest('.block, .tec'); const h3 = b && b.querySelector('h3, h2'); ex = h3 ? h3.textContent.trim() : ''; }
  const bpm = P && P.playing ? Math.round(60 / P.slot / SUBN(P.sub)) : MET.on && MET.mode === 'click' ? curBpm() : null;
  return { dia: d ? d.id : '', titulo: d ? `Semana ${d.sem}, dia ${d.dia}: ${d.titulo}` : (h === 'tecnicas' || h.startsWith('tec-') ? 'Técnicas' : 'Prática livre'), ex: ex || 'Sessão', bpm };
}
function recSetBtn() {
  const b = $('#recbtn'); if (!b) return;
  b.classList.toggle('on', REC.on); b.setAttribute('aria-pressed', String(REC.on));
  b.textContent = REC.on ? `Parar ${fmtT(Math.floor((performance.now() - REC.t0) / 1000))}` : 'Gravar';
}
async function recToggle() {
  if (REC.on) { recStop(); return; }
  if (!window.MediaRecorder) { const s = $('#metstat'); if (s) s.textContent = 'Este navegador não grava áudio.'; return; }
  if (!IN.on) { const ok = await inStart(IN.dev); if (!ok) { const s = $('#metstat'); if (s) s.textContent = inErrTxt(IN.err); return; } }
  const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'].find(m => MediaRecorder.isTypeSupported(m)) || '';
  REC.dest = A.ctx.createMediaStreamDestination(); IN.gainN.connect(REC.dest);
  try { REC.mr = new MediaRecorder(REC.dest.stream, mime ? { mimeType: mime, audioBitsPerSecond: 128000 } : undefined); }
  catch (e) { REC.mr = new MediaRecorder(REC.dest.stream); }
  REC.chunks = []; REC.meta = recContext(); REC.t0 = performance.now(); REC.on = true;
  REC.mr.ondataavailable = (e) => { if (e.data && e.data.size) REC.chunks.push(e.data); };
  REC.mr.onstop = async () => {
    try { IN.gainN && IN.gainN.disconnect(REC.dest); } catch (e) { }
    const dur = (performance.now() - REC.t0) / 1000, type = (REC.mr && REC.mr.mimeType) || mime || 'audio/webm';
    const blob = new Blob(REC.chunks, { type });
    REC.on = false; clearInterval(REC.tick); clearTimeout(REC.stopT); recSetBtn();
    if (dur < 1 || !blob.size) return;
    const o = Object.assign({ id: 'r' + Date.now(), ts: Date.now(), at: todayStr(), dur, mime: type, size: blob.size, blob }, REC.meta);
    try { await recPut(o); const s = $('#metstat'); if (s) s.textContent = `Gravação salva (${fmtT(Math.round(dur))}). Veja em Progresso.`; } catch (e) { const s = $('#metstat'); if (s) s.textContent = 'Não foi possível salvar a gravação neste aparelho.'; }
    if (location.hash === '#progresso') renderRecList();
  };
  REC.mr.start(1000); recSetBtn();
  REC.tick = setInterval(recSetBtn, 1000);
  REC.stopT = setTimeout(recStop, REC_MAX_S * 1000);
}
function recStop() { if (REC.mr && REC.mr.state !== 'inactive') REC.mr.stop(); }

// ---------- Lista e comparação ----------
const fmtSize = (b) => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB';
const fmtWhen = (ts) => { const d = new Date(ts); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
function recUrl(o) { return REC.urls[o.id] || (REC.urls[o.id] = URL.createObjectURL(o.blob)); }
function viewRecSection() {
  if (!MIC_OK) return `<h2>Gravações</h2><p class="muted">Gravar precisa da entrada de som, que só funciona na versão do app no navegador.</p>${webLinkHtml()}`;
  return `<h2>Gravações</h2><p class="muted">Nada é gravado sozinho: use o botão Gravar na barra do metrônomo (ou a tecla R). As gravações ficam só neste aparelho. Marque duas para comparar antes e depois.</p><div id="reclist"><p class="muted">Carregando…</p></div><div id="reccmp"></div>`;
}
async function renderRecList() {
  const box = $('#reclist'); if (!box) return;
  let all = []; try { all = await recAll(); } catch (e) { box.innerHTML = '<p class="muted">Este navegador não permite guardar gravações.</p>'; return; }
  all.sort((a, b) => b.ts - a.ts);
  REC.sel = REC.sel.filter(id => all.some(o => o.id === id));
  if (!all.length) { box.innerHTML = '<p class="muted">Nenhuma gravação ainda.</p>'; $('#reccmp').innerHTML = ''; return; }
  const groups = {}; all.forEach(o => { const k = o.ex + ' · ' + o.titulo; (groups[k] = groups[k] || []).push(o); });
  box.innerHTML = Object.entries(groups).map(([k, l]) => `<div class="recg"><h3>${esc(l[0].ex)}</h3><p class="muted small">${esc(l[0].titulo)}</p>
    <table class="rect"><tbody>${l.map(o => `<tr><td><label class="inline"><input type="checkbox" data-rsel="${o.id}" ${REC.sel.includes(o.id) ? 'checked' : ''} aria-label="Comparar"></label></td><td class="mono">${fmtWhen(o.ts)}</td><td class="mono">${fmtT(Math.round(o.dur))}</td><td class="mono">${o.bpm ? o.bpm + ' BPM' : ''}</td><td><audio controls preload="none" src="${recUrl(o)}"></audio></td>
    <td><a class="ghost btnl" href="${recUrl(o)}" download="guitarra-${o.at}-${o.id}.${/mp4/.test(o.mime) ? 'm4a' : /ogg/.test(o.mime) ? 'ogg' : 'webm'}">Baixar</a> <button class="ghost small" data-rdel="${o.id}">Apagar</button></td></tr>`).join('')}</tbody></table></div>`).join('');
  renderRecCmp(all);
}
async function renderRecCmp(all) {
  const box = $('#reccmp'); if (!box) return;
  if (REC.sel.length !== 2) { box.innerHTML = REC.sel.length === 1 ? '<p class="muted">Marque mais uma gravação para comparar.</p>' : ''; return; }
  const [a, b] = REC.sel.map(id => all.find(o => o.id === id)).sort((x, y) => x.ts - y.ts);
  box.innerHTML = `<div class="cmp"><h3>Antes e depois</h3>${[['Antes', a], ['Depois', b]].map(([l, o], i) => `<div class="cmprow"><p><b>${l}:</b> ${fmtWhen(o.ts)}${o.bpm ? ' · ' + o.bpm + ' BPM' : ''} · ${esc(o.ex)}</p><canvas class="wave" id="wv${i}" width="900" height="90" aria-label="Forma de onda"></canvas><div class="row"><button class="ghost small" data-rplay="${o.id}">Tocar</button><span class="muted small mono" id="wvi${i}"></span></div></div>`).join('')}
  <p class="muted small">A forma de onda mostra a intensidade ao longo do tempo: ataques mais regulares aparecem como picos mais parecidos e mais bem espaçados.</p></div>`;
  for (const [i, o] of [[0, a], [1, b]]) drawWave(o, $('#wv' + i), $('#wvi' + i));
}
async function drawWave(o, cv, info) {
  try {
    ac(); const buf = await A.ctx.decodeAudioData(await o.blob.arrayBuffer());
    const d = buf.getChannelData(0), W = cv.width, H = cv.height, g = cv.getContext('2d'), step = Math.max(1, Math.floor(d.length / W));
    g.fillStyle = '#16181c'; g.fillRect(0, 0, W, H); g.fillStyle = '#7fb2ff';
    let mx = 1e-6; for (let i = 0; i < d.length; i += 64) mx = Math.max(mx, Math.abs(d[i]));
    for (let x = 0; x < W; x++) { let p = 0; for (let i = x * step, e = Math.min(d.length, (x + 1) * step); i < e; i += 4) { const v = Math.abs(d[i]); if (v > p) p = v; } const h = Math.max(1, p / mx * (H - 6)); g.fillRect(x, (H - h) / 2, 1, h); }
    if (info) info.textContent = `${buf.duration.toFixed(1)} s · pico ${dbfs(mx).toFixed(1)} dB`;
  } catch (e) { if (info) info.textContent = 'Não foi possível desenhar esta gravação.'; }
}
document.addEventListener('click', async (e) => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.id === 'recbtn') { recToggle(); return; }
  if (t.dataset.rdel) {
    if (t.dataset.conf !== '1') { t.dataset.conf = '1'; t.textContent = 'Confirmar: apagar de vez'; t.classList.add('danger'); setTimeout(() => { if (document.body.contains(t)) { t.dataset.conf = ''; t.textContent = 'Apagar'; t.classList.remove('danger'); } }, 4000); return; }
    await recDel(t.dataset.rdel); if (REC.urls[t.dataset.rdel]) { URL.revokeObjectURL(REC.urls[t.dataset.rdel]); delete REC.urls[t.dataset.rdel]; } REC.sel = REC.sel.filter(x => x !== t.dataset.rdel); renderRecList(); return;
  }
  if (t.dataset.rplay) { const a = [...document.querySelectorAll('#reclist audio')].find(x => x.src === REC.urls[t.dataset.rplay]); document.querySelectorAll('#reclist audio').forEach(x => { if (x !== a) x.pause(); }); if (a) { a.currentTime = 0; a.play(); } }
});
document.addEventListener('change', async (e) => {
  const t = e.target; if (!t.dataset || !t.dataset.rsel) return;
  if (t.checked) { REC.sel.push(t.dataset.rsel); if (REC.sel.length > 2) REC.sel.shift(); } else REC.sel = REC.sel.filter(x => x !== t.dataset.rsel);
  document.querySelectorAll('[data-rsel]').forEach(c => { c.checked = REC.sel.includes(c.dataset.rsel); });
  renderRecCmp(await recAll());
});

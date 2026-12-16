// ===== Atalhos de teclado, pedal (teclado Bluetooth ou MIDI) e página de progresso =====
const PEDAL_ACTS = { play: 'Play / pausar o exercício', next: 'Avançar um passo', met: 'Metrônomo liga/desliga', rec: 'Gravar / parar' };
const PED = { map: (() => { try { return JSON.parse(lsGet('gstudo.pedal', '{}')) || {}; } catch (e) { return {}; } })(), learn: null, midi: null, ccDown: {} };
const pedalSave = () => lsSet('gstudo.pedal', JSON.stringify(PED.map));
const keyLabel = (k) => ({ ' ': 'Espaço', ArrowRight: '→', ArrowLeft: '←', ArrowUp: '↑', ArrowDown: '↓', PageDown: 'Page Down', PageUp: 'Page Up' }[k] || (k.length === 1 ? k.toUpperCase() : k));
const sigLabel = (s) => !s ? 'não definido' : s.startsWith('key:') ? 'tecla ' + keyLabel(s.slice(4)) : s.startsWith('cc:') ? 'MIDI CC ' + s.slice(3) : s.startsWith('n:') ? 'MIDI nota ' + s.slice(2) : s;

function activePlayer() {
  const last = PL_LAST && PL[PL_LAST];
  if (last && last.root && document.body.contains(last.root)) return last;
  // o primeiro player visível na tela
  for (const el of document.querySelectorAll('[data-pl]')) { const r = el.getBoundingClientRect(); if (r.bottom > 60 && r.top < innerHeight - 80) return PL[el.dataset.pl]; }
  return null;
}
function doAction(a) {
  if (a === 'play') { const P = activePlayer(); if (P) plToggle(P); else doAction('met'); }
  else if (a === 'next') { const P = activePlayer(); if (P) { PL_LAST = P.id; plStep(P, 1); } }
  else if (a === 'prev') { const P = activePlayer(); if (P) { PL_LAST = P.id; plStep(P, -1); } }
  else if (a === 'met') { if (MET.on && MET.mode === 'click') schedStop(); else schedStart('click'); }
  else if (a === 'rec') { if (MIC_OK) recToggle(); }
}
function pedalHit(sig) {
  if (PED.learn) { const a = PED.learn; Object.keys(PED.map).forEach(k => { if (PED.map[k] === sig) delete PED.map[k]; }); PED.map[a] = sig; PED.learn = null; pedalSave(); const s = $('#pedbox'); if (s) s.outerHTML = pedalBox(); return true; }
  const a = Object.keys(PED.map).find(k => PED.map[k] === sig); if (a) { doAction(a); return true; }
  return false;
}
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tg = e.target; if (tg && (/INPUT|SELECT|TEXTAREA/.test(tg.tagName) || tg.isContentEditable)) return;
  if (pedalHit('key:' + e.key)) { e.preventDefault(); return; }
  const k = e.key;
  if (k === ' ') { e.preventDefault(); doAction('play'); }
  else if (k === 'ArrowRight') { e.preventDefault(); doAction('next'); }
  else if (k === 'ArrowLeft') { e.preventDefault(); doAction('prev'); }
  else if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); MET.bpm = clampBpm(MET.bpm + (k === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 5 : 1)); saveMet(); renderMet(); }
  else if (k === 'm' || k === 'M') doAction('met');
  else if (k === 'r' || k === 'R') doAction('rec');
  else if (k === 't' || k === 'T') { const b = $('#mettap'); if (b) b.click(); }
});
async function midiOn() {
  if (!navigator.requestMIDIAccess) { const m = $('#pedmsg'); if (m) m.textContent = 'Este navegador não tem MIDI (o Safari não tem). Use Chrome ou Edge, ou um pedal que funcione como teclado.'; return; }
  try {
    PED.midi = await navigator.requestMIDIAccess();
    const bind = () => PED.midi.inputs.forEach(inp => { inp.onmidimessage = (ev) => {
      const [st, d1, d2] = ev.data, ty = st & 0xf0;
      if (ty === 0x90 && d2 > 0) pedalHit('n:' + d1);
      else if (ty === 0xb0) { const was = PED.ccDown[d1]; PED.ccDown[d1] = d2 >= 64; if (d2 >= 64 && !was) pedalHit('cc:' + d1); }
    }; });
    bind(); PED.midi.onstatechange = bind;
    const m = $('#pedmsg'); if (m) m.textContent = `MIDI ativo: ${PED.midi.inputs.size} entrada(s).`;
  } catch (e) { const m = $('#pedmsg'); if (m) m.textContent = 'O navegador não liberou o MIDI.'; }
}
function pedalBox() {
  return `<div id="pedbox"><table class="kt"><tbody>${Object.entries(PEDAL_ACTS).map(([a, n]) => `<tr><td>${esc(n)}</td><td class="mono">${esc(sigLabel(PED.map[a]))}</td><td><button class="ghost small" data-plearn="${a}">${PED.learn === a ? 'Aperte o pedal agora…' : 'Aprender'}</button>${PED.map[a] ? ` <button class="ghost small" data-pclear="${a}">Limpar</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
}
function viewShortcuts() {
  return `<h2>Atalhos e pedal</h2>
  <table class="kt"><tbody>
  <tr><td>Play / pausar o exercício na tela (sem exercício: metrônomo)</td><td class="mono">Espaço</td></tr>
  <tr><td>Passo seguinte / anterior</td><td class="mono">→ / ←</td></tr>
  <tr><td>BPM do metrônomo +1 / −1 (com Shift: 5)</td><td class="mono">↑ / ↓</td></tr>
  <tr><td>Metrônomo liga/desliga</td><td class="mono">M</td></tr>
  <tr><td>Tap tempo</td><td class="mono">T</td></tr>
  ${MIC_OK ? '<tr><td>Gravar / parar (só quando você aperta)</td><td class="mono">R</td></tr>' : ''}
  </tbody></table>
  <h3>Pedal</h3>
  <p class="muted">Pedais de virar página por Bluetooth funcionam como teclado: clique em Aprender e pise no pedal. Pedais e controladores MIDI funcionam no Chrome e no Edge depois de ativar o MIDI. O ajuste fica salvo neste aparelho.</p>
  ${pedalBox()}
  <div class="row"><button class="ghost" id="ped-midi">Ativar pedal MIDI</button></div><p class="muted small" id="pedmsg"></p>`;
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.plearn) { PED.learn = PED.learn === t.dataset.plearn ? null : t.dataset.plearn; $('#pedbox').outerHTML = pedalBox(); return; }
  if (t.dataset.pclear) { delete PED.map[t.dataset.pclear]; pedalSave(); $('#pedbox').outerHTML = pedalBox(); return; }
  if (t.id === 'ped-midi') { midiOn(); return; }
});

// ---------- Progresso: gráficos semanais ----------
const mondayOf = (s) => { const [y, m, d] = s.split('-').map(Number), dt = new Date(y, m - 1, d), wd = (dt.getDay() + 6) % 7; dt.setDate(dt.getDate() - wd); return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`; };
const ddmm = (s) => { const [, m, d] = s.split('-'); return `${d}/${m}`; };
function weeksBetween(a, b) { const out = []; const [y, m, d] = a.split('-').map(Number); const dt = new Date(y, m - 1, d); let k = a; while (k <= b && out.length < 120) { out.push(k); dt.setDate(dt.getDate() + 7); k = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`; } return out; }
function progData() {
  const pts = {}, doneDates = [];
  for (const [dayId, rec] of Object.entries(store.days)) {
    if (rec.done && rec.at) doneDates.push(rec.at);
    if (rec.bpm) for (const [ex, r] of Object.entries(rec.bpm)) if (r && r.at && EXDEF[ex]) (pts[ex] = pts[ex] || []).push({ v: r.v, at: r.at, ts: r.ts });
  }
  return { pts, doneDates };
}
const PROG = { ex: null };
function viewProgresso() {
  const { pts, doneDates } = progData();
  const done = DAYS.filter(d => store.days[d.id] && store.days[d.id].done).length;
  const exs = Object.keys(pts).sort((a, b) => Math.max(...pts[b].map(p => p.ts)) - Math.max(...pts[a].map(p => p.ts)));
  const atTarget = exs.filter(ex => Math.max(...pts[ex].map(p => p.v)) >= EXDEF[ex].bpm[1]).length;
  if (!PROG.ex || !pts[PROG.ex]) PROG.ex = exs[0] || null;
  let h = `<section class="band"><h1>Progresso</h1><p class="sub">BPM registrado por semana em cada exercício e dias de estudo por semana.</p>
  <div class="tiles"><div class="tile"><b>${done}</b><span>de ${DAYS.length} dias concluídos</span></div><div class="tile"><b>${atTarget}</b><span>de ${exs.length} exercícios registrados já no BPM alvo</span></div><div class="tile"><b>${DAYS[nextIdx()].sem}</b><span>semana atual do plano, de 34</span></div></div>`;
  h += `<div class="viz"><h2>BPM por semana</h2>`;
  if (!exs.length) h += `<p class="muted">Registre o BPM alcançado em algum exercício (campo "BPM alcançado" no dia de estudo) e o gráfico aparece aqui.</p>`;
  else {
    h += `<label class="inline">Exercício <select id="pg-ex">${exs.map(ex => `<option value="${esc(ex)}" ${ex === PROG.ex ? 'selected' : ''}>${esc(EXDEF[ex].nome)}</option>`).join('')}</select></label>`;
    h += bpmChart(PROG.ex, pts[PROG.ex]);
  }
  h += `</div><div class="viz"><h2>Dias de estudo por semana</h2>${daysChart(doneDates)}</div>`;
  h += (typeof viewRecSection === 'function' ? viewRecSection() : '') + `</section>`;
  return h;
}
function bpmChart(ex, list) {
  const def = EXDEF[ex], alvo = def.bpm[1], ini = def.bpm[0];
  const byW = {}; list.forEach(p => { const w = mondayOf(p.at); if (!byW[w] || p.v > byW[w].v) byW[w] = { v: p.v, at: p.at }; });
  const first = Object.keys(byW).sort()[0], weeks = weeksBetween(first, mondayOf(todayStr()) > first ? mondayOf(todayStr()) : first);
  const W = 720, H = 280, ml = 44, mr = 70, mt = 18, mb = 36, pw = W - ml - mr, ph = H - mt - mb;
  const vals = Object.values(byW).map(x => x.v), lo = Math.floor((Math.min(ini, ...vals) - 5) / 10) * 10, hi = Math.ceil((Math.max(alvo, ...vals) + 5) / 10) * 10;
  const x = (i) => ml + (weeks.length === 1 ? pw / 2 : i * pw / (weeks.length - 1)), y = (v) => mt + ph - (v - lo) / (hi - lo) * ph;
  const step = (hi - lo) / 10 > 4 ? 20 : 10;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="BPM por semana: ${esc(def.nome)}">`;
  for (let v = lo; v <= hi; v += step) s += `<line x1="${ml}" x2="${W - mr}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${ml - 8}" y="${y(v) + 4}" class="axl" text-anchor="end">${v}</text>`;
  const lbEvery = Math.ceil(weeks.length / 8);
  weeks.forEach((w, i) => { if (i % lbEvery === 0 || i === weeks.length - 1) s += `<text x="${x(i)}" y="${H - 12}" class="axl" text-anchor="middle">${ddmm(w)}</text>`; });
  s += `<line x1="${ml}" x2="${W - mr}" y1="${y(alvo)}" y2="${y(alvo)}" class="ref"/><text x="${W - mr + 6}" y="${y(alvo) + 4}" class="refl">alvo ${alvo}</text>`;
  const P = weeks.map((w, i) => byW[w] ? [i, byW[w]] : null).filter(Boolean);
  if (P.length > 1) s += `<path d="${P.map(([i, p], k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ')}" class="ln"/>`;
  P.forEach(([i, p], k) => { const tip = `Semana de ${ddmm(weeks[i])}: ${p.v} BPM (registrado em ${fmtDate(p.at)})${p.v >= alvo ? ', no alvo' : `, faltam ${alvo - p.v}`}`; s += `<circle cx="${x(i)}" cy="${y(p.v)}" r="5" class="dot"/><circle cx="${x(i)}" cy="${y(p.v)}" r="16" class="hit" tabindex="0" data-tip="${esc(tip)}"/>`; if (k === P.length - 1) s += `<text x="${x(i) + 10}" y="${y(p.v) - 10}" class="dl">${p.v}</text>`; });
  s += `</svg>`;
  const tbl = `<details class="tblv"><summary>Ver tabela</summary><table><thead><tr><th>Semana (segunda)</th><th>Maior BPM</th><th>Alvo</th></tr></thead><tbody>${weeks.filter(w => byW[w]).map(w => `<tr><td>${ddmm(w)}</td><td>${byW[w].v}</td><td>${alvo}</td></tr>`).join('')}</tbody></table></details>`;
  return `<p class="muted small">Início sugerido ${ini} BPM · alvo ${alvo} BPM · ${esc(def.sub)}</p>${s}${tbl}`;
}
function daysChart(dates) {
  if (!dates.length) return `<p class="muted">Marque um dia como feito e ele aparece aqui.</p>`;
  const byW = {}; dates.forEach(d => { const w = mondayOf(d); byW[w] = (byW[w] || 0) + 1; });
  const first = Object.keys(byW).sort()[0], weeks = weeksBetween(first, mondayOf(todayStr()) > first ? mondayOf(todayStr()) : first).slice(-16);
  const W = 720, H = 220, ml = 44, mr = 20, mt = 14, mb = 36, pw = W - ml - mr, ph = H - mt - mb, mx = Math.max(5, ...Object.values(byW));
  const band = pw / weeks.length, bw = Math.min(24, band * 0.6), y = (v) => mt + ph - v / mx * ph;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Dias de estudo por semana">`;
  for (let v = 0; v <= mx; v++) s += `<line x1="${ml}" x2="${W - mr}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${ml - 8}" y="${y(v) + 4}" class="axl" text-anchor="end">${v}</text>`;
  s += `<line x1="${ml}" x2="${W - mr}" y1="${y(5)}" y2="${y(5)}" class="ref"/><text x="${W - mr}" y="${y(5) - 6}" class="refl" text-anchor="end">plano: 5 por semana</text>`;
  const lbEvery = Math.ceil(weeks.length / 8);
  weeks.forEach((w, i) => {
    const v = byW[w] || 0, cx = ml + band * (i + 0.5), x0 = cx - bw / 2, top = y(v), base = y(0), r = Math.min(4, (base - top) / 2);
    if (v > 0) s += `<path d="M${x0} ${base} L${x0} ${top + r} Q${x0} ${top} ${x0 + r} ${top} L${x0 + bw - r} ${top} Q${x0 + bw} ${top} ${x0 + bw} ${top + r} L${x0 + bw} ${base} Z" class="bar"/>`;
    s += `<rect x="${cx - band / 2}" y="${mt}" width="${band}" height="${ph}" class="hit" tabindex="0" data-tip="${esc(`Semana de ${ddmm(w)}: ${v} dia${v === 1 ? '' : 's'} concluído${v === 1 ? '' : 's'}`)}"/>`;
    if (i % lbEvery === 0 || i === weeks.length - 1) s += `<text x="${cx}" y="${H - 12}" class="axl" text-anchor="middle">${ddmm(w)}</text>`;
  });
  s += `</svg>`;
  return s + `<details class="tblv"><summary>Ver tabela</summary><table><thead><tr><th>Semana (segunda)</th><th>Dias concluídos</th></tr></thead><tbody>${weeks.map(w => `<tr><td>${ddmm(w)}</td><td>${byW[w] || 0}</td></tr>`).join('')}</tbody></table></details>`;
}
// dica flutuante dos gráficos (mouse, teclado e toque)
function tipShow(el) {
  let tp = $('#viztip'); if (!tp) { document.body.insertAdjacentHTML('beforeend', '<div id="viztip" role="status"></div>'); tp = $('#viztip'); }
  const r = el.getBoundingClientRect(); tp.textContent = el.dataset.tip; tp.style.display = 'block';
  const w = tp.offsetWidth; tp.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; tp.style.top = Math.max(8, r.top - tp.offsetHeight - 8) + 'px';
}
const tipHide = () => { const tp = $('#viztip'); if (tp) tp.style.display = 'none'; };
document.addEventListener('mouseover', (e) => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) tipShow(el); else tipHide(); });
document.addEventListener('focusin', (e) => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) tipShow(el); });
document.addEventListener('focusout', tipHide);
document.addEventListener('touchstart', (e) => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) tipShow(el); else tipHide(); }, { passive: true });
document.addEventListener('change', (e) => { if (e.target.id === 'pg-ex') { PROG.ex = e.target.value; const y = scrollY; route(); scrollTo(0, y); } });
window.__PL = PL; window.__SC = SC;

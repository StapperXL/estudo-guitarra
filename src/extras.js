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
  const pts = {}, doneDates = [], days = {}, play = {};
  for (const [dayId, rec] of Object.entries(store.days)) {
    if (rec.done && rec.at) doneDates.push(rec.at);
    if (rec.bpm) for (const [ex, r] of Object.entries(rec.bpm)) if (r && r.at && EXDEF[ex]) (pts[ex] = pts[ex] || []).push({ v: r.v, at: r.at, ts: r.ts });
    // tempo tocado por data e por exercício (inclui o que foi tocado até uma pausa)
    if (rec.prat) for (const [d, x] of Object.entries(rec.prat)) {
      const D = days[d] || (days[d] = { s: 0, ex: {} }); D.s += x.s || 0;
      for (const [k, e] of Object.entries(x.ex || {})) {
        const E = D.ex[k] || (D.ex[k] = { n: e.n, s: 0, b: 0, l: 0, c: 0 }); E.s += e.s || 0; E.b = Math.max(E.b, e.b || 0); E.l += e.l || 0; E.c += e.c || 0;
        const Pl = play[k] || (play[k] = { n: e.n, s: 0, l: 0, c: 0, by: {} }); Pl.s += e.s || 0; Pl.l += e.l || 0; Pl.c += e.c || 0; if (e.b) Pl.by[d] = Math.max(Pl.by[d] || 0, e.b);
      }
    }
  }
  return { pts, doneDates, days, play };
}
const PROG = { ex: null, rng: 30 };
const dShift = (s, n) => { const [y, m, d] = s.split('-').map(Number), dt = new Date(y, m - 1, d + n); return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`; };
const fmtMin = (sec) => { if (sec > 0 && sec < 60) return `${Math.round(sec)} s`; const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`; };
const wdName = (s) => ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][new Date(s + 'T12:00').getDay()];
function viewProgresso() {
  const { pts, doneDates, days, play } = progData(), today = todayStr();
  const done = DAYS.filter(d => store.days[d.id] && store.days[d.id].done).length;
  const exs = [...new Set([...Object.keys(pts), ...Object.keys(play).filter(k => EXDEF[k])])];
  exs.sort((a, b) => (play[b] ? play[b].s : 0) - (play[a] ? play[a].s : 0));
  const atTarget = Object.keys(pts).filter(ex => Math.max(...pts[ex].map(p => p.v)) >= EXDEF[ex].bpm[1]).length;
  if (!PROG.ex || !exs.includes(PROG.ex)) PROG.ex = exs[0] || null;
  const tot = Object.values(days).reduce((a, d) => a + d.s, 0), wk = (from, to) => Object.entries(days).filter(([d]) => d >= from && d <= to).reduce((a, [, x]) => a + x.s, 0);
  const mon = mondayOf(today), thisW = wk(mon, today), lastW = wk(dShift(mon, -7), dShift(mon, -1));
  let streak = 0; for (let d = days[today] && days[today].s >= 60 ? today : dShift(today, -1); days[d] && days[d].s >= 60; d = dShift(d, -1)) streak++;
  const delta = lastW ? Math.round((thisW - lastW) / lastW * 100) : null;
  let h = `<section class="band"><h1>Progresso</h1><p class="sub">Tudo o que você toca conta, inclusive quando pausa no meio: o app soma cada segundo tocado, as voltas e o BPM de cada exercício.</p>
  <div class="tiles">
   <div class="tile"><b>${fmtMin(thisW)}</b><span>tocados nesta semana${delta === null ? '' : ` · <i class="${delta >= 0 ? 'up' : 'down'}">${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)}%</i> vs. a anterior`}</span></div>
   <div class="tile"><b>${fmtMin(tot)}</b><span>no total</span></div>
   <div class="tile"><b>${streak}</b><span>dia${streak === 1 ? '' : 's'} seguido${streak === 1 ? '' : 's'} tocando (1 min ou mais)</span></div>
   <div class="tile"><b>${done}<small> / ${DAYS.length}</small></b><span>dias do plano concluídos</span></div>
   <div class="tile"><b>${atTarget}</b><span>exercício${atTarget === 1 ? '' : 's'} já no BPM alvo</span></div></div>`;
  h += `<div class="viz"><div class="vizh"><h2>Tempo tocado por dia</h2><div class="segrow">${[14, 30, 90].map(n => `<button class="seg${PROG.rng === n ? ' on' : ''}" data-prng="${n}">${n} dias</button>`).join('')}</div></div>${minutesChart(days, PROG.rng)}</div>`;
  h += `<div class="viz"><h2>Constância</h2><p class="muted small">Cada quadrado é um dia das últimas 26 semanas; quanto mais forte a cor, mais tempo tocado.</p>${heatmap(days)}</div>`;
  h += `<div class="viz"><h2>Evolução do BPM</h2>`;
  if (!exs.length) h += `<p class="muted">Toque um exercício com Play e o gráfico aparece aqui (o BPM tocado já conta, mesmo se você pausar).</p>`;
  else h += `<label class="inline">Exercício <select id="pg-ex">${exs.map(ex => `<option value="${esc(ex)}" ${ex === PROG.ex ? 'selected' : ''}>${esc(EXDEF[ex].nome)}</option>`).join('')}</select></label>${bpmChart(PROG.ex, pts[PROG.ex] || [], play[PROG.ex])}`;
  h += `</div><div class="viz"><h2>Onde foi o seu tempo</h2>${exBars(play)}</div>`;
  h += `<div class="viz"><h2>Dias do plano concluídos por semana</h2>${daysChart(doneDates)}</div>`;
  h += (typeof viewRecSection === 'function' ? viewRecSection() : '') + `</section>`;
  return h;
}
// barras de minutos por dia, com média móvel de 7 dias
function minutesChart(days, n) {
  const today = todayStr(), ds = Array.from({ length: n }, (_, i) => dShift(today, i - n + 1)), v = ds.map(d => (days[d] ? days[d].s : 0) / 60);
  if (!v.some(x => x > 0)) return `<p class="muted">Ainda não há tempo tocado neste período. Aperte Play em qualquer exercício: até o que você toca antes de pausar entra aqui.</p>`;
  const W = 980, H = 300, ml = 48, mr = 16, mt = 18, mb = 40, pw = W - ml - mr, ph = H - mt - mb;
  const mx = Math.max(10, ...v), top = Math.ceil(mx / 10) * 10, stp = top <= 30 ? 5 : top <= 60 ? 10 : top <= 120 ? 20 : 30;
  const band = pw / n, bw = Math.max(3, Math.min(26, band - 4)), y = (m) => mt + ph - m / top * ph, goal = store.settings.min || 40;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart wide" role="img" aria-label="Minutos tocados por dia nos últimos ${n} dias">`;
  for (let m = 0; m <= top; m += stp) s += `<line x1="${ml}" x2="${W - mr}" y1="${y(m)}" y2="${y(m)}" class="grid"/><text x="${ml - 8}" y="${y(m) + 4}" class="axl" text-anchor="end">${m}</text>`;
  s += `<text x="${ml - 8}" y="${mt - 6}" class="axl" text-anchor="end">min</text>`;
  if (goal <= top) s += `<line x1="${ml}" x2="${W - mr}" y1="${y(goal)}" y2="${y(goal)}" class="ref"/><text x="${W - mr}" y="${y(goal) - 6}" class="refl" text-anchor="end">meta diária: ${goal} min</text>`;
  const lbEvery = n <= 14 ? 1 : n <= 30 ? 3 : 10;
  ds.forEach((d, i) => {
    const cx = ml + band * (i + 0.5), x0 = cx - bw / 2, tp = y(v[i]), base = y(0), r = Math.min(4, (base - tp) / 2, bw / 2);
    if (v[i] > 0) s += `<path d="M${x0} ${base} L${x0} ${tp + r} Q${x0} ${tp} ${x0 + r} ${tp} L${x0 + bw - r} ${tp} Q${x0 + bw} ${tp} ${x0 + bw} ${tp + r} L${x0 + bw} ${base} Z" class="bar${d === today ? ' today' : ''}"/>`;
    const top3 = days[d] ? Object.values(days[d].ex).sort((a, b) => b.s - a.s).slice(0, 3).map(e => `${e.n} ${fmtMin(e.s)}`).join('; ') : '';
    s += `<rect x="${cx - band / 2}" y="${mt}" width="${band}" height="${ph}" class="hit" tabindex="0" data-tip="${esc(`${wdName(d)} ${ddmm(d)}: ${fmtMin(v[i] * 60)}${top3 ? ' · ' + top3 : ''}`)}"/>`;
    if (i % lbEvery === 0 || i === n - 1) s += `<text x="${cx}" y="${H - 22}" class="axl" text-anchor="middle">${ddmm(d)}</text>${n <= 14 ? `<text x="${cx}" y="${H - 6}" class="axl sm" text-anchor="middle">${wdName(d)}</text>` : ''}`;
  });
  const ma = v.map((_, i) => { const a = v.slice(Math.max(0, i - 6), i + 1); return a.reduce((p, q) => p + q, 0) / a.length; });
  s += `<path d="${ma.map((m, i) => `${i ? 'L' : 'M'}${(ml + band * (i + 0.5)).toFixed(1)} ${y(m).toFixed(1)}`).join(' ')}" class="ln ma"/>`;
  s += `</svg><div class="legend"><span><i class="sw bar"></i>minutos tocados no dia</span><span><i class="sw ma"></i>média dos últimos 7 dias</span><span><i class="sw ref"></i>meta diária (Ajustes)</span></div>`;
  return s + `<details class="tblv"><summary>Ver tabela</summary><table><thead><tr><th>Dia</th><th>Tempo tocado</th></tr></thead><tbody>${ds.filter((d, i) => v[i] > 0).reverse().map(d => `<tr><td>${wdName(d)} ${fmtDate(d)}</td><td>${fmtMin(days[d].s)}</td></tr>`).join('')}</tbody></table></details>`;
}
// calendário de constância (26 semanas), uma cor em 5 tons
function heatmap(days) {
  const today = todayStr(), start = dShift(mondayOf(today), -25 * 7), cs = 15, gp = 3, ml = 34, mt = 22;
  const lv = (sec) => sec <= 0 ? 0 : sec < 600 ? 1 : sec < 1200 ? 2 : sec < 2400 ? 3 : 4;
  const W = ml + 26 * (cs + gp) + 10, H = mt + 7 * (cs + gp) + 6;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart heat" role="img" aria-label="Dias tocados nas últimas 26 semanas">`;
  ['seg', '', 'qua', '', 'sex', '', 'dom'].forEach((t, r) => { if (t) s += `<text x="${ml - 6}" y="${mt + r * (cs + gp) + cs - 3}" class="axl sm" text-anchor="end">${t}</text>`; });
  let lastM = '';
  for (let w = 0; w < 26; w++) for (let r = 0; r < 7; r++) {
    const d = dShift(start, w * 7 + r); if (d > today) continue;
    const sec = days[d] ? days[d].s : 0, x = ml + w * (cs + gp), yy = mt + r * (cs + gp);
    if (r === 0 && d.slice(5, 7) !== lastM) { lastM = d.slice(5, 7); s += `<text x="${x}" y="${mt - 8}" class="axl sm">${['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+lastM - 1]}</text>`; }
    s += `<rect x="${x}" y="${yy}" width="${cs}" height="${cs}" rx="3" class="hm l${lv(sec)}${d === today ? ' today' : ''}" tabindex="0" data-tip="${esc(`${wdName(d)} ${fmtDate(d)}: ${sec ? fmtMin(sec) : 'sem estudo'}`)}"/>`;
  }
  s += `</svg>`;
  return s + `<div class="legend"><span>menos</span>${[0, 1, 2, 3, 4].map(l => `<i class="sw hm l${l}"></i>`).join('')}<span>mais</span><span class="muted small">(0 · até 10 · 20 · 40 · mais de 40 min)</span></div>`;
}
// BPM por dia: o maior BPM tocado (mesmo pausando) e o BPM registrado com 3 voltas limpas
function bpmChart(ex, list, pl) {
  const def = EXDEF[ex], alvo = def.bpm[1], ini = def.bpm[0];
  const reg = {}; list.forEach(p => { if (!reg[p.at] || p.v > reg[p.at]) reg[p.at] = p.v; });
  const tok = pl ? pl.by : {}, ds = [...new Set([...Object.keys(reg), ...Object.keys(tok)])].sort();
  if (!ds.length) return `<p class="muted">Sem registros ainda.</p>`;
  const W = 980, H = 320, ml = 48, mr = 90, mt = 20, mb = 40, pw = W - ml - mr, ph = H - mt - mb;
  const vals = [...Object.values(reg), ...Object.values(tok)], lo = Math.floor((Math.min(ini, ...vals) - 5) / 10) * 10, hi = Math.ceil((Math.max(alvo, ...vals) + 5) / 10) * 10;
  const t0 = new Date(ds[0] + 'T12:00').getTime(), t1 = Math.max(new Date(ds[ds.length - 1] + 'T12:00').getTime(), t0 + 6 * 864e5);
  const x = (d) => ml + (new Date(d + 'T12:00').getTime() - t0) / (t1 - t0) * pw, y = (v) => mt + ph - (v - lo) / (hi - lo) * ph, step = (hi - lo) / 10 > 4 ? 20 : 10;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart wide" role="img" aria-label="Evolução do BPM: ${esc(def.nome)}">`;
  for (let v = lo; v <= hi; v += step) s += `<line x1="${ml}" x2="${W - mr}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${ml - 8}" y="${y(v) + 4}" class="axl" text-anchor="end">${v}</text>`;
  s += `<text x="${ml - 8}" y="${mt - 8}" class="axl" text-anchor="end">BPM</text>`;
  const nT = Math.min(8, Math.round((t1 - t0) / 864e5) + 1); for (let i = 0; i < nT; i++) { const d = dShift(ds[0], Math.round(i * (t1 - t0) / 864e5 / Math.max(1, nT - 1))); s += `<text x="${x(d)}" y="${H - 14}" class="axl" text-anchor="middle">${ddmm(d)}</text>`; }
  s += `<line x1="${ml}" x2="${W - mr}" y1="${y(alvo)}" y2="${y(alvo)}" class="ref"/><text x="${W - mr + 8}" y="${y(alvo) + 4}" class="refl">alvo ${alvo}</text>`;
  const line = (obj, cls, lab) => {
    const P = Object.keys(obj).sort(); if (!P.length) return;
    if (P.length > 1) s += `<path d="${P.map((d, k) => `${k ? 'L' : 'M'}${x(d).toFixed(1)} ${y(obj[d]).toFixed(1)}`).join(' ')}" class="ln ${cls}"/>`;
    P.forEach((d, k) => { s += `<circle cx="${x(d)}" cy="${y(obj[d])}" r="5" class="dot ${cls}"/><circle cx="${x(d)}" cy="${y(obj[d])}" r="14" class="hit" tabindex="0" data-tip="${esc(`${wdName(d)} ${fmtDate(d)} · ${lab}: ${obj[d]} BPM${obj[d] >= alvo ? ' (no alvo)' : ` (faltam ${alvo - obj[d]})`}`)}"/>`; if (k === P.length - 1) s += `<text x="${x(d) + 10}" y="${y(obj[d]) + (cls === 'tok' ? -10 : 18)}" class="dl">${obj[d]}</text>`; });
  };
  line(tok, 'tok', 'maior BPM tocado'); line(reg, 'reg', 'registrado com 3 voltas limpas');
  s += `</svg><div class="legend"><span><i class="sw tok"></i>maior BPM tocado no dia (conta mesmo se pausou)</span><span><i class="sw reg"></i>BPM registrado (3 voltas limpas)</span><span><i class="sw ref"></i>alvo</span></div>`;
  const tm = pl ? `<p class="muted small">${esc(def.nome)}: ${fmtMin(pl.s)} tocados · ${pl.l} volta${pl.l === 1 ? '' : 's'} completa${pl.l === 1 ? '' : 's'}${pl.l ? `, ${pl.c} limpa${pl.c === 1 ? '' : 's'}` : ''} · início sugerido ${ini} BPM, alvo ${alvo} BPM, ${esc(def.sub)}</p>` : `<p class="muted small">Início sugerido ${ini} BPM · alvo ${alvo} BPM · ${esc(def.sub)}</p>`;
  return tm + s + `<details class="tblv"><summary>Ver tabela</summary><table><thead><tr><th>Dia</th><th>Maior BPM tocado</th><th>BPM registrado</th><th>Alvo</th></tr></thead><tbody>${ds.slice().reverse().map(d => `<tr><td>${fmtDate(d)}</td><td>${tok[d] || '–'}</td><td>${reg[d] || '–'}</td><td>${alvo}</td></tr>`).join('')}</tbody></table></details>`;
}
// barras horizontais: tempo por exercício (os 10 mais tocados)
function exBars(play) {
  const L = Object.entries(play).filter(([, p]) => p.s >= 1).sort((a, b) => b[1].s - a[1].s).slice(0, 10);
  if (!L.length) return `<p class="muted">Ainda sem tempo tocado.</p>`;
  const mx = L[0][1].s;
  return `<div class="hbars">${L.map(([k, p]) => `<div class="hb" tabindex="0" data-tip="${esc(`${p.n}: ${fmtMin(p.s)} · ${p.l} volta${p.l === 1 ? '' : 's'}${p.l ? `, ${p.c} limpa${p.c === 1 ? '' : 's'}` : ''}`)}"><span class="hn">${esc(p.n)}</span><span class="ht"><i style="width:${Math.max(2, p.s / mx * 100).toFixed(1)}%"></i></span><span class="hv">${fmtMin(p.s)}</span></div>`).join('')}</div>`;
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
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-prng]'); if (b) { PROG.rng = +b.dataset.prng; const y = scrollY; route(); scrollTo(0, y); } });
window.__PL = PL; window.__SC = SC;

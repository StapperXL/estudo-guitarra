// ===== Placar de notas e medidor de bend (com a guitarra ligada) =====
const SC = { P: null, fO: null, fP: null };
const scoreOn = (P) => { const c = P.root && P.root.querySelector('[data-pscore]'); return !!(c && c.checked); };
function scBegin(P) {
  scUnsub();
  const prev = P.sc || { pass: 0, hist: [] };
  P.sc = { t0: P.t0, slot: P.slot, L: inLatency(), bpm: Math.round(60 / P.slot / SUBN(P.sub)), res: new Array(P.tl.steps.length).fill(null), on: [], px: [], done: 0, pass: prev.pass + 1, hist: prev.hist };
  SC.P = P;
  SC.fO = (t) => { if (SC.P === P) P.sc.on.push(t); };
  SC.fP = (e) => { if (SC.P === P && e.f) P.sc.px.push([e.t, e.midi]); };
  IN.onsetSubs.add(SC.fO); IN.subs.add(SC.fP);
  P.root.querySelectorAll('.tabhl [data-c]').forEach(x => x.classList.remove('sc-ok', 'sc-warn', 'sc-bad', 'sc-miss'));
  const fb = P.root.querySelector('.pfb'); if (fb) fb.textContent = '';
}
function scUnsub() { if (SC.fO) IN.onsetSubs.delete(SC.fO); if (SC.fP) IN.subs.delete(SC.fP); SC.fO = SC.fP = null; }
function scEval(P, i) {
  const sc = P.sc, st = P.tl.steps[i], tm = TUNINGS[P.tuning].midi, slot = sc.slot, te = sc.t0 + st.at * slot, dur = st.slots * slot, L = sc.L;
  const attack = st.kind === 'pick' || st.kind === 'tap' || st.kind === 'chord';
  let dt = null;
  if (attack) {
    const w = Math.min(0.11, Math.max(0.045, slot * 0.45));
    for (const o of sc.on) { const d = o - L - te; if (Math.abs(d) <= w && (dt === null || Math.abs(d) < Math.abs(dt))) dt = d; }
  }
  const exp = st.kind === 'chord' ? null : st.kind === 'b' ? tm[st.s] + st.target : tm[st.s] + st.f;
  const a0 = st.kind === 'b' ? 0.55 : 0.2, ws = te + a0 * dur + L, we = te + 0.95 * dur + L + 0.02;
  const vals = sc.px.filter(([t]) => t - 0.03 >= ws && t - 0.03 <= we).map(x => x[1]).sort((a, b) => a - b);
  let med = null; if (vals.length) med = st.kind === 'b' ? vals[Math.floor((vals.length - 1) * 0.75)] : vals[vals.length >> 1];
  let pitchOk = null, cents = null;
  if (exp !== null && med !== null) { let d = med - exp; if (Math.abs(d - 12) < 0.5) d -= 12; else if (Math.abs(d + 12) < 0.5) d += 12; cents = d * 100; pitchOk = Math.abs(d) < 0.5; }
  let s;
  if (st.kind === 'b') s = cents === null ? 'miss' : Math.abs(cents) <= 15 ? 'ok' : Math.abs(cents) <= 35 ? 'warn' : 'bad';
  else if (pitchOk === false) s = 'bad';
  else if (attack && dt === null) s = pitchOk ? 'ok' : 'miss';
  else if (attack && Math.abs(dt) > 0.035) s = 'warn';
  else if (pitchOk || (attack && dt !== null)) s = 'ok';
  else s = 'miss';
  const r = { s, dt, cents, med, exp, kind: st.kind, attack };
  sc.res[i] = r;
  const rank = { ok: 0, miss: 1, warn: 2, bad: 3 };
  const strs = st.kind === 'chord' ? st.notes.map(n => n.s) : [st.s];
  P.root.querySelectorAll(strs.map(k => `.tabhl [data-c="${st.col}"][data-s="${k}"]`).join(',')).forEach(x => {
    const cur = ['ok', 'miss', 'warn', 'bad'].find(k => x.classList.contains('sc-' + k));
    if (!cur || rank[s] > rank[cur]) { x.classList.remove('sc-ok', 'sc-warn', 'sc-bad', 'sc-miss'); x.classList.add('sc-' + s); }
  });
  const fb = P.root.querySelector('.pfb');
  if (fb) fb.innerHTML = scFbTxt(r);
  return r;
}
function scFbTxt(r) {
  const ms = (x) => `${x > 0 ? '+' : ''}${Math.round(x * 1000)} ms`;
  if (r.kind === 'b') return r.cents === null ? '<span class="sc-miss">Bend: não ouvi a nota</span>' : `<span class="sc-${r.s}">Bend ${Math.abs(r.cents) <= 15 ? 'no alvo' : r.cents < 0 ? 'faltou subir' : 'passou do alvo'} (${r.cents > 0 ? '+' : ''}${Math.round(r.cents)} cents)</span>`;
  if (r.s === 'bad') return `<span class="sc-bad">Nota errada: soou ${esc(noteNm(r.med))}, era ${esc(noteNm(r.exp))}</span>`;
  if (r.s === 'miss') return '<span class="sc-miss">Não ouvi esta nota</span>';
  if (r.s === 'warn') return `<span class="sc-warn">${r.dt > 0 ? 'Atrasada' : 'Adiantada'} ${ms(r.dt)}</span>`;
  return `<span class="sc-ok">Certa${r.dt !== null ? ' · ' + ms(r.dt) : ''}</span>`;
}
// chamado a cada quadro: avalia as notas cujo tempo já passou
function scTick(P) {
  const sc = P.sc; if (!sc || SC.P !== P) return;
  const now = A.ctx.currentTime, st = P.tl.steps;
  while (sc.done < st.length) { const x = st[sc.done]; if (sc.t0 + (x.at + x.slots) * sc.slot + sc.L + 0.09 > now) break; scEval(P, sc.done); sc.done++; }
}
function scEnd(P, final) {
  const sc = P.sc; if (!sc || SC.P !== P) return;
  const st = P.tl.steps;
  if (final) { const now = A.ctx.currentTime; while (sc.done < st.length) { const x = st[sc.done]; if (sc.t0 + x.at * sc.slot + sc.L > now) break; scEval(P, sc.done); sc.done++; } }
  scUnsub(); SC.P = null;
  const res = sc.res.filter(Boolean); if (!res.length) return null;
  const notes = res.filter(r => r.kind !== 'b'), okN = notes.filter(r => r.s === 'ok' || r.s === 'warn').length;
  const dts = res.filter(r => r.attack && r.dt !== null).map(r => r.dt * 1000);
  const mean = dts.length ? dts.reduce((a, b) => a + b, 0) / dts.length : null;
  const sd = dts.length > 1 ? Math.sqrt(dts.reduce((a, b) => a + (b - mean) ** 2, 0) / (dts.length - 1)) : null;
  const bends = res.filter(r => r.kind === 'b' && r.cents !== null), bOk = bends.filter(r => Math.abs(r.cents) <= 15).length;
  const bMean = bends.length ? bends.reduce((a, r) => a + r.cents, 0) / bends.length : null;
  const sum = { pass: sc.pass, n: notes.length, ok: okN, acc: notes.length ? okN / notes.length : null, mean, sd, bends: bends.length, bOk, bMean, bpm: sc.bpm, full: sc.done >= st.length };
  sc.hist.unshift(sum); if (sc.hist.length > 6) sc.hist.pop();
  scRender(P);
  if (sum.full && P.ex && P.day && sum.acc !== null) scSave(P, sum);
  return sum;
}
function scLine(x) {
  const parts = [`${x.ok} de ${x.n} certas (${Math.round((x.acc || 0) * 100)}%)`];
  if (x.mean !== null) parts.push(`tempo ${x.mean > 0 ? '+' : ''}${Math.round(x.mean)} ms ${Math.abs(x.mean) < 8 ? '(no tempo)' : x.mean > 0 ? '(atrasado)' : '(adiantado)'}`);
  if (x.sd !== null) parts.push(`variação ±${Math.round(x.sd)} ms`);
  if (x.bends) parts.push(`bends ${x.bOk} de ${x.bends} no alvo (média ${x.bMean > 0 ? '+' : ''}${Math.round(x.bMean)} cents)`);
  return parts.join(' · ');
}
function scRender(P) {
  const box = P.root.querySelector('.pscore'); if (!box) return;
  const h = P.sc.hist; box.hidden = false;
  box.innerHTML = `<p><b>Passada ${h[0].pass} a ${h[0].bpm} BPM${h[0].full ? '' : ' (interrompida)'}:</b> ${scLine(h[0])}</p>` + (h.length > 1 ? `<details><summary>Passadas anteriores</summary>${h.slice(1).map(x => `<p class="muted small">Passada ${x.pass} a ${x.bpm} BPM: ${scLine(x)}</p>`).join('')}</details>` : '') +
    `<p class="muted small">Atraso de entrada descontado: ${Math.round(P.sc.L * 1000)} ms. <a href="#entrada">Calibrar</a></p>`;
}
function scSave(P, x) {
  const rec = store.days[P.day] || (store.days[P.day] = {}); rec.score = rec.score || {};
  const old = rec.score[P.ex];
  const better = !old || x.bpm > old.bpm || (x.bpm === old.bpm && x.acc > old.acc);
  if (better) { rec.score[P.ex] = { acc: +x.acc.toFixed(3), ms: x.mean === null ? null : Math.round(x.mean), sd: x.sd === null ? null : Math.round(x.sd), bpm: x.bpm, at: todayStr(), ts: Date.now() }; rec.ts = Date.now(); persist(P.day); }
}

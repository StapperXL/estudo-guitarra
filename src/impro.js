// ===== Improviso sobre base: mapa ao vivo das notas-alvo e frases de exemplo tocadas com a base =====
// Regras (com fontes): notas do acorde que está soando são os alvos (comece pela tônica, depois a 3ª);
// as outras notas da escala ligam os alvos por passo; a nota meio tom acima de uma nota do acorde é tensão forte.
Object.assign(SRC, {
  jgTargets: ['JG Music Lessons: How to confidently solo over chord progressions with chord tones', 'https://jgmusiclessons.com/how-to-use-chord-tones-to-get-better-at-improvising/'],
  pgGuide: ['Premier Guitar (Levi Clay): Beyond Blues, how to use guide tones', 'https://www.premierguitar.com/beyond-blues-how-to-use-guide-tones'],
  pgTarget: ['Premier Guitar (Dennis McCumber): Deep Blues, target tones', 'https://www.premierguitar.com/deep-blues-target-tones-tighten-up-your-blues-soloing'],
  wikiAvoid: ['Wikipedia: Avoid note', 'https://en.wikipedia.org/wiki/Avoid_note']
});
const IMP_FR = 17, IMP_W = 50, IMP_X0 = 40, IMP_Y0 = 22, IMP_SG = 22;
const impX = (f) => f === 0 ? IMP_X0 - 17 : IMP_X0 + (f - 0.5) * IMP_W;
const impY = (s) => IMP_Y0 + (5 - s) * IMP_SG;
const IMP = {};
const IMP_GRAU = { '1': 'R', '9': '9', '11': '11', '13': '13' };
const IMP_GX = { R: 'tônica', b3: '3ª menor', '3': '3ª maior', '5': '5ª', b5: '5ª diminuta', '#5': '5ª aumentada', b7: '7ª menor', '7': '7ª maior', bb7: '7ª diminuta', '6': '6ª', '4': '4ª', '2': '2ª', '9': '9ª', b9: '9ª menor', '11': '11ª', '13': '13ª' };
const impGx = (g) => IMP_GX[g] || g;
function impChord(name) {
  const c = parseChord(name), rp = notePc(c.root), dm = degreeMap(c.root, c.degs);
  return { name, root: rp, q: c.q, tones: c.degs.map(d => { const pc = (rp + parseDeg(d).semi) % 12; return { pc, deg: IMP_GRAU[d] || d, nome: dm[pc].nome }; }) };
}
// as 5 formas: boxes de 2 notas por corda nas pentatônicas, janelas de 5 casas (CAGED) nas outras escalas
function impShapes(root, degs, U) {
  const out = [];
  const hiOf = (ns) => Math.max(...ns.map(n => n.f)), loOf = (ns) => Math.min(...ns.map(n => n.f));
  const nps = (k, m0) => { let ns = null; for (let mf = m0; mf < m0 + 13 && !ns; mf++) ns = npsShape(root, degs, U, k, 2, mf); return ns; };
  if (degs.length === 5) for (let k = 0; k < 5; k++) { let ns = nps(k, k && out[0] ? loOf(out[0]) : 0); if (!ns || hiOf(ns) > IMP_FR) ns = nps(k, 0); if (ns) out.push(ns); }
  else for (const fm of ['E', 'D', 'C', 'A', 'G']) { let r = cagedShape(root, degs, U, fm, out[0] ? loOf(out[0]) : 0); if (!r.notes.length || hiOf(r.notes) > IMP_FR) r = cagedShape(root, degs, U, fm, 0); if (r && r.notes.length) out.push(r.notes); }
  return out.map(ns => { const fr = ns.map(n => n.f); return { lo: Math.min(...fr), hi: Math.max(...fr), set: new Set(ns.map(n => n.s + ':' + n.f)), notes: ns }; }).filter(x => x.hi <= IMP_FR);
}
function impData(ti) {
  const im = ti.im, U = ti.tuning, root = ti.root, degs = degsFor(im.esc), kd = degreeMap(root, degs);
  const D = { key: im.prog.join(','), U, root, degs, kd, scale: new Set(Object.keys(kd).map(Number)), chords: im.prog.map(impChord), shapes: impShapes(root, degs, U), bpm: im.bpm, esc: im.esc };
  IMP[D.key] = D; return D;
}
// nome da nota (grafia da escala; se for nota do acorde fora da escala, grafia do acorde)
function impNome(D, pc, C) { if (D.kd[pc]) return D.kd[pc].nome; const t = C && C.tones.find(x => x.pc === pc); return t ? t.nome : FLAT_NM[pc]; }
function impCls(D, C, ct, tens, pc) { const t = ct.get(pc), inS = D.scale.has(pc); return t ? (pc === C.root ? 'raiz' : 'alvo') + (inS ? '' : ' fora') : inS ? (tens.has(pc) ? 'tens' : 'pass') : 'oos'; }
function impTens(D, C) { const ct = new Set(C.tones.map(t => t.pc)), s = new Set(); C.tones.forEach(t => { const p = (t.pc + 1) % 12; if (D.scale.has(p) && !ct.has(p)) s.add(p); }); return s; }
function impAlvosTxt(D, C) { return C.tones.map(t => `${esc(impNome(D, t.pc, C))} <small>(${esc(impGx(t.deg))})</small>${D.scale.has(t.pc) ? '' : '<small class="ifo"> fora da escala</small>'}`).join(' · '); }

function improMapHtml(ti) {
  const D = impData(ti), tm = TUNINGS[D.U].midi, nm = cordaLabels(D.U);
  const W = IMP_X0 + IMP_FR * IMP_W + 8, H = IMP_Y0 + 5 * IMP_SG + 34, top = IMP_Y0 - 11, hb = 5 * IMP_SG + 22;
  let s = `<rect x="${IMP_X0}" y="${top}" width="${IMP_FR * IMP_W}" height="${hb}" rx="3" class="iwood"/>`;
  for (const f of [3, 5, 7, 9, 15, 17]) s += `<circle cx="${impX(f)}" cy="${IMP_Y0 + 2.5 * IMP_SG}" r="5" class="iinl"/>`;
  s += `<circle cx="${impX(12)}" cy="${IMP_Y0 + 1.5 * IMP_SG}" r="5" class="iinl"/><circle cx="${impX(12)}" cy="${IMP_Y0 + 3.5 * IMP_SG}" r="5" class="iinl"/>`;
  for (let f = 0; f <= IMP_FR; f++) s += `<line x1="${IMP_X0 + f * IMP_W}" x2="${IMP_X0 + f * IMP_W}" y1="${top}" y2="${top + hb}" class="${f ? 'ifr' : 'inut'}"/>`;
  for (let k = 0; k < 6; k++) s += `<line x1="${IMP_X0 - 30}" x2="${IMP_X0 + IMP_FR * IMP_W}" y1="${impY(k)}" y2="${impY(k)}" class="istr" stroke-width="${(2.2 - k * 0.3).toFixed(1)}"/><text x="6" y="${impY(k) + 4}" class="isl">${esc(nm[k])}</text>`;
  for (let f = 1; f <= IMP_FR; f++) s += `<text x="${impX(f)}" y="${H - 6}" class="ifn">${f}</text>`;
  const pcs = new Set(D.scale); D.chords.forEach(c => c.tones.forEach(t => pcs.add(t.pc)));
  const C0 = D.chords[0], ct0 = new Map(C0.tones.map(t => [t.pc, t])), tn0 = impTens(D, C0);
  for (let k = 0; k < 6; k++) for (let f = 0; f <= IMP_FR; f++) {
    const pc = (tm[k] + f) % 12; if (!pcs.has(pc)) continue;
    s += `<g class="in ${impCls(D, C0, ct0, tn0, pc)}" data-pc="${pc}" data-k="${k}:${f}" transform="translate(${impX(f)},${impY(k)})"><circle class="ipr" r="12.5"/><circle class="idt" r="10"/><text y="3.8">${ct0.has(pc) ? esc(ct0.get(pc).deg) : ''}</text></g>`;
  }
  const C = D.chords[0];
  return `<div class="imap" data-prog="${esc(D.key)}">
  <div class="ihead"><div class="inow"><span class="ilab">Agora</span><b class="ich">${esc(C.name)}</b><span class="itg">${impAlvosTxt(D, C)}</span><span class="icnt"></span></div>
  <div class="inext"><span class="ilab">Próximo</span><b class="ich">${esc(D.chords[1 % D.chords.length].name)}</b><span class="itg">${impAlvosTxt(D, D.chords[1 % D.chords.length])}</span><span class="icnt"></span></div>
  <div class="ibeats" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div>
  <div class="ichips"><span class="muted small">Ver os alvos de cada acorde:</span>${D.chords.map((c, i) => `<button class="ghost${i ? '' : ' on'}" data-ich="${i}">${esc(c.name)}</button>`).join('')}</div>
  <div class="iboard"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Braço com as notas da escala e as notas-alvo do acorde">${s}</svg></div>
  <div class="ishapes"><span class="muted small">Região:</span><button class="ghost on" data-ishape="-1">Braço todo</button>${D.shapes.map((x, i) => `<button class="ghost" data-ishape="${i}">Forma ${i + 1} <small>casas ${x.lo}–${x.hi}</small></button>`).join('')}</div>
  <div class="ileg small"><span><i class="lg raiz"></i>tônica do acorde</span><span><i class="lg alvo"></i>outras notas do acorde (alvos)</span><span><i class="lg pass"></i>passagem (escala)</span><span><i class="lg tens"></i>tensão: meio tom acima de uma nota do acorde</span><span><i class="lg fora"></i>nota do acorde fora da escala</span><span><i class="lg prox"></i>alvos do próximo acorde (aparece 2 tempos antes)</span></div>
</div>`;
}
// aplica o acorde atual (cur), a prévia do próximo (nxt, ou null) e a contagem
function impSet(el, cur, nxt, beat, pre) {
  const D = IMP[el.dataset.prog]; if (!D) return;
  const C = D.chords[cur], N = nxt == null ? null : D.chords[nxt];
  if (el._cur !== cur) {
    el._cur = cur; const ct = new Map(C.tones.map(t => [t.pc, t])), tens = impTens(D, C);
    el.querySelectorAll('.in').forEach(n => {
      const pc = +n.dataset.pc, t = ct.get(pc);
      n.setAttribute('class', 'in ' + impCls(D, C, ct, tens, pc) + (n.classList.contains('off') ? ' off' : ''));
      n.lastChild.textContent = t ? t.deg : '';
    });
    const nw = el.querySelector('.inow'); nw.querySelector('.ich').textContent = C.name; nw.querySelector('.itg').innerHTML = impAlvosTxt(D, C);
    el.querySelectorAll('[data-ich]').forEach(b => b.classList.toggle('on', +b.dataset.ich === cur));
  }
  const nk = N && N.name !== C.name ? nxt : -1;
  if (el._nxt !== nk) {
    el._nxt = nk; const np = nk >= 0 ? new Set(N.tones.map(t => t.pc)) : null;
    el.querySelectorAll('.in').forEach(n => n.classList.toggle('prox', !!np && np.has(+n.dataset.pc)));
  }
  const nb = el.querySelector('.inext'), nn = N || D.chords[(cur + 1) % D.chords.length];
  nb.querySelector('.ich').textContent = nn.name; nb.querySelector('.itg').innerHTML = impAlvosTxt(D, nn);
  nb.classList.toggle('vem', nk >= 0);
  const tp = (k) => `${k} ${k > 1 ? 'tempos' : 'tempo'}`;
  el.querySelector('.inow .icnt').textContent = pre ? `começa em ${tp(4 - beat)}` : '';
  nb.querySelector('.icnt').textContent = pre || beat == null ? '' : nk >= 0 ? `em ${tp(4 - beat)}` : N && N.name === C.name ? 'mesmo acorde' : '';
  el.querySelectorAll('.ibeats i').forEach((b, i) => b.classList.toggle('on', beat != null && i === beat));
  el.classList.toggle('pre', !!pre);
}
// chamado pela base (Tocar acompanhamento) e pelos players das frases: bar < 0 = contagem/pausa antes do compasso 1
function improBeat(key, bar, beat) {
  document.querySelectorAll('.imap').forEach(el => {
    if (el.dataset.prog !== key || !IMP[key]) return; const n = IMP[key].chords.length;
    el.classList.add('live');
    if (bar < 0) { impSet(el, 0, null, beat, true); return; }
    const cur = bar % n; impSet(el, cur, beat >= 2 ? (cur + 1) % n : null, beat, false);
  });
}
function improStop(key) { document.querySelectorAll('.imap').forEach(el => { if (key && el.dataset.prog !== key) return; el.classList.remove('live', 'pre'); impSet(el, el._cur == null ? 0 : el._cur, null, null, false); }); }
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-ich],[data-ishape]'); if (!b) return; const el = b.closest('.imap'); if (!el) return;
  if (b.dataset.ich) { if (!el.classList.contains('live')) impSet(el, +b.dataset.ich, null, null, false); return; }
  const k = +b.dataset.ishape, sh = k >= 0 ? IMP[el.dataset.prog].shapes[k] : null;
  el.querySelectorAll('[data-ishape]').forEach(x => x.classList.toggle('on', x === b));
  el.querySelectorAll('.in').forEach(n => n.classList.toggle('off', !!sh && !sh.set.has(n.dataset.k)));
});

// ---------- Frases de exemplo (geradas para a progressão e a escala do dia) ----------
// alvo por acorde: 'R' tônica (se não estiver na escala, a 3ª, depois a 5ª); 'T' 3ª (no power chord, a 3ª da escala); 'C' qualquer nota do acorde
function impTarget(D, C, kind) {
  const has = (pc) => D.scale.has(pc), by = (deg) => C.tones.find(t => t.deg === deg && has(t.pc));
  const pick = (degs) => { for (const g of degs) { const t = by(g); if (t) return t; } return null; };
  if (kind === 'C') { const ts = C.tones.filter(t => has(t.pc)); return { pcs: ts.map(t => t.pc), txt: ts.map(t => `${impNome(D, t.pc, C)} (${impGx(t.deg)})`).join(', ') }; }
  let t = kind === 'R' ? pick(['R']) : pick(['3', 'b3']), nota = '';
  if (!t && kind === 'T') { for (const sm of [4, 3]) { const pc = (C.root + sm) % 12; if (has(pc)) { t = { pc, deg: sm === 4 ? '3' : 'b3' }; nota = 'a 3ª vem da escala, porque o power chord não tem 3ª'; break; } } }
  if (!t) { t = pick(kind === 'R' ? ['3', 'b3', '5', 'b5'] : ['R', '5']); if (t) nota = `${impNome(D, kind === 'R' ? C.root : (C.root + (C.q.startsWith('m') ? 3 : 4)) % 12, C)} não está na escala`; }
  if (!t) { const ts = C.tones.filter(x => has(x.pc)); t = ts[0] || C.tones[0]; }
  return { pcs: [t.pc], txt: `${impNome(D, t.pc, C)} (${impGx(t.deg)}${nota ? '; ' + nota : ''})` };
}
// 3 notas entre dois alvos: passos de escala (pulo de no máximo uma nota), chegada no alvo sempre por grau conjunto
function impFill(a, b, len) {
  let best = null; const mv = [1, -1, 2, -2], dir = Math.sign(b - a) || 1;
  for (const m1 of mv) for (const m2 of mv) for (const m3 of mv) {
    const x1 = a + m1, x2 = x1 + m2, x3 = x2 + m3, m4 = b - x3;
    if (Math.abs(m4) !== 1 || [x1, x2, x3].some(x => x < 0 || x >= len)) continue;
    const ms = [m1, m2, m3, m4]; let c = 0;
    ms.forEach((m, i) => { c += Math.abs(m) === 2 ? 2.5 : 1; if (i && Math.sign(m) !== Math.sign(ms[i - 1])) c += 1.5; });
    if (Math.sign(m1) !== dir) c += 0.3; if (x1 === b || x2 === a) c += 0.5;
    if (!best || c < best.c) best = { c, xs: [x1, x2, x3] };
  }
  if (best) return best.xs;
  return [1, 2, 3].map(k => Math.max(0, Math.min(len - 1, Math.round(a + (b - a) * k / 4))));
}
function impNear(list, from, avoid) { let bi = -1; list.forEach(i => { if (i === avoid) return; if (bi < 0 || Math.abs(i - from) < Math.abs(bi - from) || (Math.abs(i - from) === Math.abs(bi - from) && i < bi)) bi = i; }); return bi < 0 ? list[0] : bi; }
function improPhrases(ti) {
  const D = impData(ti), n = D.chords.length;
  // posição: Forma 1 (tônica na 6ª corda) se estiver entre as casas 2 e 12; senão a forma mais perto da casa 5
  const ok = D.shapes.filter(s => s.lo >= 2 && s.hi <= 15), sh = (D.shapes[0] && D.shapes[0].lo >= 2 && D.shapes[0].hi <= 15 ? D.shapes[0] : ok.sort((a, b) => Math.abs(a.lo - 5) - Math.abs(b.lo - 5))[0]) || D.shapes[0];
  const P = [...sh.notes].sort((a, b) => a.midi - b.midi).filter((x, i, A) => !i || x.midi !== A[i - 1].midi).map(x => Object.assign({ pc: x.midi % 12 }, x));
  const idx = (pcs) => P.map((x, i) => pcs.includes(x.pc) ? i : -1).filter(i => i >= 0), mid = Math.floor(P.length / 2);
  const ev = (i, tail) => ({ chord: [{ s: P[i].s, f: String(P[i].f) + (tail || '') }] });
  const out = [];
  // 1 e 2: alvo no tempo 1, segurado com vibrato por 3 tempos; no tempo 4, a nota da escala vizinha do próximo alvo
  for (const kind of ['R', 'T']) {
    const tg = D.chords.map(C => impTarget(D, C, kind)), T = [];
    tg.forEach((t, i) => { const L = idx(t.pcs); T.push(L.length ? impNear(L, i ? T[i - 1] : mid) : mid); });
    const evs = [], seq = [];
    T.forEach((cur, i) => {
      const nx = T[(i + 1) % n]; let ap = nx > cur ? nx - 1 : nx + 1;
      if (ap === cur) ap = nx > cur ? nx + 1 : nx - 1;
      if (ap < 0 || ap >= P.length) ap = nx > 0 ? nx - 1 : nx + 1;
      if (i) evs.push({ bar: true }); evs.push(ev(cur, '~'), ev(ap)); seq.push([cur, ap]);
    });
    out.push({ kind, sub: 'semínimas', evs, tg, seq, P });
  }
  // 3: colcheias; nota do acorde nos tempos 1 e 3, passagem pela escala entre elas, chegando no alvo por grau conjunto
  const CT = D.chords.map(C => idx(impTarget(D, C, 'C').pcs));
  const A = [], B = []; A[0] = impNear(CT[0], mid);
  for (let i = 0; i < n; i++) {
    const a = A[i], dir = i % 2 ? -1 : 1, L = CT[i].filter(x => x !== a);
    const cand = (d) => L.filter(x => (x - a) * d >= 2 && (x - a) * d <= 4).sort((p, q) => Math.abs(Math.abs(p - a) - 3) - Math.abs(Math.abs(q - a) - 3))[0];
    let b = cand(dir); if (b === undefined) b = cand(-dir); if (b === undefined) b = L.length ? impNear(L, a) : a;
    B[i] = b; if (i < n - 1) A[i + 1] = impNear(CT[i + 1], b);
  }
  const evs3 = [];
  for (let i = 0; i < n; i++) {
    const nx = A[(i + 1) % n];
    if (i) evs3.push({ bar: true });
    [A[i], ...impFill(A[i], B[i], P.length), B[i], ...impFill(B[i], nx, P.length)].forEach(k => evs3.push(ev(k)));
  }
  out.push({ kind: 'C', sub: 'colcheias', evs: evs3, tg: D.chords.map(C => impTarget(D, C, 'C')), A, B, P });
  return { D, sh, out };
}
const IMP_EX = {
  R: ['Exemplo 1: cair na tônica de cada acorde', 'No tempo 1 de cada compasso, a tônica do acorde que está tocando, segurada com vibrato; no tempo 4, a nota da escala vizinha do próximo alvo, puxando para ele.'],
  T: ['Exemplo 2: cair na 3ª de cada acorde', 'Mesmo ritmo, agora mirando a 3ª, a nota que diz se o acorde é maior ou menor. Quase sempre ela está a 1 ou 2 casas da 3ª do acorde seguinte.'],
  C: ['Exemplo 3: linha em colcheias ligando os acordes', 'Notas do acorde nos tempos 1 e 3, notas da escala entre elas, e a chegada no próximo acorde sempre por grau conjunto (a nota vizinha).']
};
function improExamplesHtml(ti) {
  let r; try { r = improPhrases(ti); } catch (e) { return ''; }
  const { D, sh, out } = r, b0 = Math.max(40, Math.round(D.bpm * 0.75 / 5) * 5);
  return `<h4 class="ihx">Frases de exemplo com a base</h4><p class="small">Todas na Forma ${D.shapes.indexOf(sh) + 1} (casas ${sh.lo}–${sh.hi}). O player toca a base junto e o mapa acima acompanha cada compasso. Ouça uma volta, depois toque junto e por fim faça a sua versão mudando o ritmo e mantendo os alvos.</p>` +
    out.map((x, i) => `<details class="iex"${i ? '' : ' open'}><summary><b>${IMP_EX[x.kind][0]}</b></summary><p class="small">${IMP_EX[x.kind][1]}</p><p class="small muted">Alvos: ${D.chords.map((C, j) => `<b>${esc(C.name)}</b> ${esc(x.tg[j].txt)}`).join(' · ')}</p>${tabBlock(x.evs, D.U, b0, x.sub, Math.max(b0, D.bpm), { prog: D.chords.map(c => c.name) })}</details>`).join('');
}
const IMP_COMO = () => `<div class="icomo"><p><b>Por onde começar:</b> você não fica preso à tônica. Pode começar e passar por qualquer nota da escala, em qualquer região do braço (as 5 formas cobrem o braço todo). As notas mais firmes para começar e, principalmente, para terminar uma frase ou cair no tempo 1 são as do acorde que está tocando naquele momento: no mapa, a tônica do acorde em vermelho e as outras notas do acorde em laranja. Comece mirando a tônica, depois a 3ª, que diz se o acorde é maior ou menor.</p><p>As demais notas da escala (pontos cinza) servem de passagem entre um alvo e outro. As que têm anel vermelho ficam meio tom acima de uma nota do acorde e soam tensas: use de passagem e resolva meio tom abaixo. Quando o acorde vai mudar, o anel azul mostra os alvos do próximo; vá para o mais perto de onde a sua mão está, muitas vezes a 1 ou 2 casas.</p><p class="src">Fontes: ${srcLinks(['jgTargets', 'pgGuide', 'pgTarget', 'wikiAvoid', 'nct'])}</p></div>`;

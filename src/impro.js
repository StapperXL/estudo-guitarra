// ===== Improviso sobre base: mapa ao vivo das notas-alvo e frases de exemplo tocadas com a base =====
// Regras (com fontes): notas do acorde que está soando são os alvos (comece pela tônica, depois a 3ª);
// as outras notas da escala ligam os alvos por passo; a nota meio tom acima de uma nota do acorde é tensão forte.
Object.assign(SRC, {
  jgTargets: ['JG Music Lessons: How to confidently solo over chord progressions with chord tones', 'https://jgmusiclessons.com/how-to-use-chord-tones-to-get-better-at-improvising/'],
  pgGuide: ['Premier Guitar (Levi Clay): Beyond Blues, how to use guide tones', 'https://www.premierguitar.com/beyond-blues-how-to-use-guide-tones'],
  pgTarget: ['Premier Guitar (Dennis McCumber): Deep Blues, target tones', 'https://www.premierguitar.com/deep-blues-target-tones-tighten-up-your-blues-soloing'],
  wikiAvoid: ['Wikipedia: Avoid note', 'https://en.wikipedia.org/wiki/Avoid_note'],
  fcChrom: ['Fundamental Changes: Chromatic approach notes', 'https://www.fundamental-changes.com/chromatic-approach-notes/'],
  pgNct: ['Premier Guitar: Fretboard Workshop, non-chord tone soloing', 'https://www.premierguitar.com/articles/19955-fretboard-workshop-non-chord-tone-soloing'],
  gwChrom: ['Guitar World: chromatic approaches in blues soloing', 'https://www.guitarworld.com/lessons/chromatic-blues-solo-approaches']
});
const IMP_FR = 17, IMP_W = 50, IMP_X0 = 40, IMP_Y0 = 22, IMP_SG = 22;
const impL = (f) => IMP_X0 + fretX(f, IMP_FR, IMP_FR * IMP_W), impX = (f) => f === 0 ? IMP_X0 - 17 : (impL(f - 1) + impL(f)) / 2;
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
// cor por função no acorde: tônica vermelha, 3ª dourada, 5ª azul, 7ª e outras cores violeta
const impG = (deg) => deg === 'R' ? 'gr' : /^b?3$/.test(deg) ? 'g3' : /^[b#]?5$/.test(deg) ? 'g5' : 'g7';
function impCls(D, C, ct, tens, pc) { const t = ct.get(pc), inS = D.scale.has(pc); return t ? (pc === C.root ? 'raiz' : 'alvo') + ' ' + impG(t.deg) + (inS ? '' : ' fora') : inS ? (tens.has(pc) ? 'tens' : 'pass') : 'oos'; }
function impTens(D, C) { const ct = new Set(C.tones.map(t => t.pc)), s = new Set(); C.tones.forEach(t => { const p = (t.pc + 1) % 12; if (D.scale.has(p) && !ct.has(p)) s.add(p); }); return s; }
function impAlvosTxt(D, C) { return C.tones.map(t => `<span class="dg ${impG(t.deg)}${D.scale.has(t.pc) ? '' : ' fo'}" title="${esc(impGx(t.deg))}${D.scale.has(t.pc) ? '' : ', fora da escala'}"><b>${esc(impNome(D, t.pc, C))}</b> ${esc(impGx(t.deg))}</span>`).join(''); }

function improMapHtml(ti) {
  const D = impData(ti), tm = TUNINGS[D.U].midi, nm = cordaLabels(D.U);
  const W = IMP_X0 + IMP_FR * IMP_W + 8, H = IMP_Y0 + 5 * IMP_SG + 34, top = IMP_Y0 - 11, hb = 5 * IMP_SG + 22;
  let s = `<defs><marker id="iah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#39e0c0"/></marker><marker id="iahw" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#fff"/></marker></defs><rect x="${IMP_X0}" y="${top}" width="${IMP_FR * IMP_W}" height="${hb}" rx="3" class="iwood"/>`;
  for (const f of [3, 5, 7, 9, 15, 17]) s += `<circle cx="${impX(f)}" cy="${IMP_Y0 + 2.5 * IMP_SG}" r="5" class="iinl"/>`;
  s += `<circle cx="${impX(12)}" cy="${IMP_Y0 + 1.5 * IMP_SG}" r="5" class="iinl"/><circle cx="${impX(12)}" cy="${IMP_Y0 + 3.5 * IMP_SG}" r="5" class="iinl"/>`;
  for (let f = 0; f <= IMP_FR; f++) s += `<line x1="${impL(f)}" x2="${impL(f)}" y1="${top}" y2="${top + hb}" class="${f ? 'ifr' : 'inut'}"/>`;
  for (let k = 0; k < 6; k++) s += `<line x1="${IMP_X0 - 30}" x2="${IMP_X0 + IMP_FR * IMP_W}" y1="${impY(k)}" y2="${impY(k)}" class="istr" stroke-width="${(2.2 - k * 0.3).toFixed(1)}"/><text x="6" y="${impY(k) + 4}" class="isl">${esc(nm[k])}</text>`;
  for (let f = 1; f <= IMP_FR; f++) s += `<text x="${impX(f)}" y="${H - 6}" class="ifn">${f}</text>`;
  s += '<g class="iarr"></g>';
  const pcs = new Set(D.scale); D.chords.forEach(c => c.tones.forEach(t => pcs.add(t.pc)));
  const C0 = D.chords[0], ct0 = new Map(C0.tones.map(t => [t.pc, t])), tn0 = impTens(D, C0);
  // região inicial: a forma das frases de exemplo
  const shI = Math.max(0, D.shapes.indexOf(impExShape(D))), sh0 = D.shapes[shI];
  for (let k = 0; k < 6; k++) for (let f = 0; f <= IMP_FR; f++) {
    const pc = (tm[k] + f) % 12; if (!pcs.has(pc)) continue;
    s += `<g class="in ${impCls(D, C0, ct0, tn0, pc)}${sh0 && !sh0.set.has(k + ':' + f) ? ' off' : ''}" data-pc="${pc}" data-k="${k}:${f}" transform="translate(${impX(f)},${impY(k)})"><circle class="ipr" r="12.5"/><circle class="idt" r="10"/><text y="3.8">${ct0.has(pc) ? esc(ct0.get(pc).deg) : ''}</text></g>`;
  }
  s += '<g class="ilive"></g><g class="iplay"></g>';
  const C = D.chords[0], C1 = D.chords[1 % D.chords.length];
  return `<div class="imap" data-prog="${esc(D.key)}">
  <div class="ihead"><div class="inow"><span class="ilab">Agora</span><b class="ich">${esc(C.name)}</b><span class="itg">${impAlvosTxt(D, C)}</span><span class="icnt"></span></div>
  <div class="inext"><span class="ilab">Próximo</span><b class="ich">${esc(C1.name)}</b><span class="itg">${impAlvosTxt(D, C1)}</span><span class="icnt"></span></div>
  <div class="ibeats" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div>
  <div class="iprog">${D.chords.map((c, i) => `<button class="ghost${i ? '' : ' on'}" data-ich="${i}" title="Ver os alvos de ${esc(c.name)}">${esc(c.name)}</button>`).join('<span class="isep">›</span>')}</div>
  <div class="iboard"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Braço com as notas da escala, as notas-alvo do acorde e as setas de troca">${s}</svg></div>
  <div class="itip small muted">Clique em qualquer nota para ouvir e ver o papel dela no acorde${n3Want() ? '' : '; arraste para tocar uma sequência'}.</div>
  <div class="ishapes"><span class="muted small">Região:</span><button class="ghost" data-ishape="-1">Braço todo</button>${D.shapes.map((x, i) => `<button class="ghost${i === shI ? ' on' : ''}" data-ishape="${i}">Forma ${i + 1} <small>casas ${x.lo}–${x.hi}</small></button>`).join('')}</div>
  ${MIC_OK ? `<div class="ilisten"><button class="ghost" data-ilisten>🎸 Tocar junto e ver no braço</button><span class="ilstat small muted">Liga a entrada (Spark 2 ou microfone): cada nota que você toca acende no mapa. Verde = nota do acorde que está soando, branca = passagem da escala, vermelha = fora da escala.</span></div>` : (typeof WEB_APP_URL !== 'undefined' ? `<p class="small muted">Para tocar junto e ver as suas notas acendendo no braço, abra no <a href="${WEB_APP_URL}" target="_blank" rel="noopener">site</a> (o microfone não funciona aqui).</p>` : '')}
  <div class="ileg small"><span><i class="lg gr"></i>tônica</span><span><i class="lg g3"></i>3ª</span><span><i class="lg g5"></i>5ª</span><span><i class="lg g7"></i>7ª e outras do acorde</span><span><i class="lg pass"></i>passagem</span><span><i class="lg tens"></i>tensão (meio tom acima de nota do acorde)</span><span><i class="lg prox"></i>alvos do próximo acorde + seta: para onde ir (2 tempos antes)</span><span><i class="lg fica"></i>nota comum: fica</span></div>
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
    impArrows(el);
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
    const cur = bar % n; impSet(el, cur, beat >= 2 ? (cur + 1) % n : null, beat, false); if (typeof impListenBeat === 'function') impListenBeat(el, cur, beat);
  });
}
function improStop(key) { document.querySelectorAll('.imap').forEach(el => { if (key && el.dataset.prog !== key) return; el.classList.remove('live', 'pre', 'exlive'); const lv = el.querySelector('.ilive'); if (lv) lv.innerHTML = ''; impSet(el, el._cur == null ? 0 : el._cur, null, null, false); }); }
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-ich],[data-ishape]'); if (!b) return; const el = b.closest('.imap'); if (!el) return;
  if (b.dataset.ich) { if (!el.classList.contains('live')) impSet(el, +b.dataset.ich, null, null, false); return; }
  const k = +b.dataset.ishape, sh = k >= 0 ? IMP[el.dataset.prog].shapes[k] : null;
  el.querySelectorAll('[data-ishape]').forEach(x => x.classList.toggle('on', x === b));
  el.querySelectorAll('.in').forEach(n => n.classList.toggle('off', !!sh && !sh.set.has(n.dataset.k)));
  impArrows(el);
});
// setas da troca: de cada nota do acorde atual (na região visível) para a nota do próximo acorde mais perto (até 3 casas, mesma corda ou vizinha);
// nota comum aos dois acordes ganha o anel "fica"
const impXY = (k, f) => [impX(f), impY(k)];
function impArrows(el) {
  const g = el.querySelector('.iarr'); if (!g) return;
  el.querySelectorAll('.in.fica').forEach(n => n.classList.remove('fica'));
  const D = IMP[el.dataset.prog]; if (!D || el._nxt == null || el._nxt < 0 || el.classList.contains('exlive')) { g.innerHTML = ''; return; }
  const C = D.chords[el._cur], N = D.chords[el._nxt], cp = new Set(C.tones.map(t => t.pc)), np = new Set(N.tones.map(t => t.pc));
  const vis = [...el.querySelectorAll('.in:not(.off)')].map(n => { const [k, f] = n.dataset.k.split(':').map(Number); return { n, k, f, pc: +n.dataset.pc }; });
  const dst = vis.filter(v => np.has(v.pc));
  let h = '';
  vis.filter(v => cp.has(v.pc)).forEach(v => {
    if (np.has(v.pc)) { v.n.classList.add('fica'); return; }
    let b = null, bc = 1e9;
    dst.forEach(d => { const df = Math.abs(d.f - v.f), dk = Math.abs(d.k - v.k); if (df > 3 || dk > 1) return; const c = df + dk * 1.6; if (c < bc) { bc = c; b = d; } });
    if (!b) return;
    const [x1, y1] = impXY(v.k, v.f), [x2, y2] = impXY(b.k, b.f), L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const ax = x1 + ux * 12, ay = y1 + uy * 12, bx = x2 - ux * 14, by = y2 - uy * 14, mx = (ax + bx) / 2 - uy * 7, my = (ay + by) / 2 + ux * 7 - (v.k === b.k ? 9 : 0);
    h += `<path d="M${ax.toFixed(1)} ${ay.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}" marker-end="url(#iah)"/>`;
  });
  g.innerHTML = h;
}
// trilha da frase de exemplo: anel na nota que soa, rastro das últimas notas e seta para a próxima
function improNote(P, i) {
  const key = P.prog.join(','), st = P.tl.steps, spb = { 'semínimas': 1, colcheias: 2, tercinas: 3, semicolcheias: 4 }[P.sub] || 1;
  document.querySelectorAll('.imap').forEach(el => {
    if (el.dataset.prog !== key) return; const g = el.querySelector('.ilive'); if (!g) return;
    if (i < 0) { g.innerHTML = ''; el.classList.remove('exlive'); return; }
    if (!el.classList.contains('exlive')) { el.classList.add('exlive'); impArrows(el); }
    const cur = st[i]; if (!cur || cur.s == null) return; if (el._o3 !== i) { el._o3 = i; orbPluck(el.querySelector('.iboard'), cur.s); }
    let h = '';
    const tr = []; for (let j = Math.max(0, i - 7); j <= i; j++) if (st[j] && st[j].s != null) tr.push(st[j]);
    for (let j = 1; j < tr.length; j++) { const [x1, y1] = impXY(tr[j - 1].s, tr[j - 1].f), [x2, y2] = impXY(tr[j].s, tr[j].f); h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="itrl" style="opacity:${(0.15 + 0.75 * j / tr.length).toFixed(2)}"/>`; }
    tr.slice(0, -1).forEach((t, j) => { const [x, y] = impXY(t.s, t.f); h += `<circle cx="${x}" cy="${y}" r="5" class="itrd" style="opacity:${(0.2 + 0.6 * j / tr.length).toFixed(2)}"/>`; });
    // próximo alvo no tempo (primeira nota que cai no próximo tempo)
    let j = i + 1; while (st[j] && st[j].at % spb) j++;
    const nx = st[j] || st[0];
    if (nx && nx !== cur) { const [x1, y1] = impXY(cur.s, cur.f), [x2, y2] = impXY(nx.s, nx.f); if (x1 !== x2 || y1 !== y2) { const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L; h += `<line x1="${(x1 + ux * 15).toFixed(1)}" y1="${(y1 + uy * 15).toFixed(1)}" x2="${(x2 - ux * 16).toFixed(1)}" y2="${(y2 - uy * 16).toFixed(1)}" class="inxa" marker-end="url(#iahw)"/>`; } h += `<circle cx="${x2}" cy="${y2}" r="15" class="inxt"/>`; }
    const [x, y] = impXY(cur.s, cur.f); h += `<circle cx="${x}" cy="${y}" r="16" class="icur"/>`;
    g.innerHTML = h;
  });
}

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
// forma das frases: Forma 1 (tônica na 6ª corda) se estiver entre as casas 2 e 15; senão a forma mais perto da casa 5
function impExShape(D) {
  const ok = D.shapes.filter(s => s.lo >= 2 && s.hi <= 15);
  return (D.shapes[0] && D.shapes[0].lo >= 2 && D.shapes[0].hi <= 15 ? D.shapes[0] : ok.sort((a, b) => Math.abs(a.lo - 5) - Math.abs(b.lo - 5))[0]) || D.shapes[0];
}
function improPhrases(ti) {
  const D = impData(ti), n = D.chords.length, sh = impExShape(D);
  const P = [...sh.notes].sort((a, b) => a.midi - b.midi).filter((x, i, A) => !i || x.midi !== A[i - 1].midi).map(x => Object.assign({ pc: x.midi % 12 }, x));
  const idx = (pcs) => P.map((x, i) => pcs.includes(x.pc) ? i : -1).filter(i => i >= 0), mid = Math.floor(P.length / 2), len = P.length;
  const ev = (i, tail) => ({ chord: [{ s: P[i].s, f: String(P[i].f) + (tail || '') }] });
  const CT = D.chords.map(C => { const L = idx(impTarget(D, C, 'C').pcs); return L.length ? L : idx(impTarget(D, C, 'R').pcs).concat(L.length ? [] : [mid]).slice(0, 1); });
  const tgC = D.chords.map(C => impTarget(D, C, 'C'));
  const degOf = (C, pc) => { const t = C.tones.find(x => x.pc === pc); return t ? t.deg : ''; };
  const out = [];
  // Exemplo 1 "fica e troca": uma nota do acorde por compasso, segurada com vibrato; se ela também pertence ao próximo acorde, FICA
  // (muda só a função dela); senão vai para a nota do próximo acorde mais perto, chegando pela nota vizinha no tempo 4.
  // Nunca fica mais de 2 acordes seguidos na mesma nota, para a frase andar.
  {
    const T = []; let stay = 0;
    for (let i = 0; i < n; i++) {
      if (!i) { T.push(impNear(CT[0], mid)); continue; }
      const pv = T[i - 1];
      if (CT[i].includes(pv) && stay < 1) { T.push(pv); stay++; } else { T.push(impNear(CT[i], pv, CT[i].length > 1 ? pv : -1)); stay = 0; }
    }
    const evs = [], info = [];
    T.forEach((cur, i) => {
      const nx = T[(i + 1) % n]; let ap;
      if (nx === cur) ap = cur;
      else { ap = nx > cur ? nx - 1 : nx + 1; if (ap === cur) ap = nx > cur ? nx + 1 : nx - 1; if (ap < 0 || ap >= len) ap = nx > 0 ? nx - 1 : nx + 1; }
      if (i) evs.push({ bar: true }); evs.push(ev(cur, '~'), ev(ap));
      const C = D.chords[i], pc = P[cur].pc;
      info.push({ chord: C.name, nome: impNome(D, pc, C), deg: degOf(C, pc), fica: i > 0 && T[i - 1] === cur });
    });
    out.push({ kind: 'F', sub: 'semínimas', evs, tg: tgC, T, info, P });
  }
  // Exemplo 2 "solo": semicolcheias; em cada tempo cai uma nota do acorde que está soando e as 3 notas seguintes passam pela escala
  // até a próxima nota do acorde, chegando por grau conjunto. A linha muda de direção a cada 2 tempos (sobe e desce como um solo)
  // e no fim dos compassos pares segura a nota com vibrato (respiro), puxando para o próximo acorde.
  {
    const G = []; let a = impNear(CT[0], mid), dir = 1;
    for (let b = 0; b < n; b++) for (let q = 0; q < 4; q++) {
      if (!q && b) { a = impNear(CT[b], a, -1); }
      if (b || q) {
        if (q) {
          if (q === 2) dir = -dir;
          const L = CT[b].filter(x => x !== a), want = (d) => L.filter(x => (x - a) * d >= 2 && (x - a) * d <= 4).sort((p, r) => Math.abs(Math.abs(p - a) - 3) - Math.abs(Math.abs(r - a) - 3))[0];
          let nb = want(dir); if (nb === undefined) { dir = -dir; nb = want(dir); } if (nb === undefined) nb = L.length ? impNear(L, a) : a;
          if (b === n - 1 && q === 3) { const h = impNear(CT[b], G[0].a); if (Math.abs(h - a) <= 6 && Math.abs(h - nb) > 0 && Math.abs(nb - G[0].a) > 4) nb = h; }
          a = nb;
        }
      }
      G.push({ b, q, a });
    }
    const evs = [];
    G.forEach((g, k) => {
      const nx = G[(k + 1) % G.length].a;
      if (k && !g.q) evs.push({ bar: true });
      let ap = nx > g.a ? nx - 1 : nx + 1; if (ap === g.a || ap < 0 || ap >= len) ap = nx > 0 && nx - 1 !== g.a ? nx - 1 : nx + 1;
      if (nx === g.a) ap = g.a;
      if (g.q === 3 && g.b % 2 === 1 && Math.abs(ap - g.a) <= 2) evs.push(ev(g.a, '~'), ev(ap));
      else [g.a, ...impFill(g.a, nx, len)].forEach(x => evs.push(ev(x)));
    });
    out.push({ kind: 'S', sub: 'semicolcheias', evs, tg: tgC, G, P });
  }
  // Exemplo do "Como pensar": colcheias; nota do acorde nos tempos 1 e 3, passagem pela escala entre elas, chegando no alvo por grau conjunto
  {
    const A = [], B = []; A[0] = impNear(CT[0], mid);
    for (let i = 0; i < n; i++) {
      const a = A[i], dir = i % 2 ? -1 : 1, L = CT[i].filter(x => x !== a);
      const cand = (d) => L.filter(x => (x - a) * d >= 2 && (x - a) * d <= 4).sort((p, q) => Math.abs(Math.abs(p - a) - 3) - Math.abs(Math.abs(q - a) - 3))[0];
      let b = cand(dir); if (b === undefined) b = cand(-dir); if (b === undefined) b = L.length ? impNear(L, a) : a;
      B[i] = b; if (i < n - 1) A[i + 1] = impNear(CT[i + 1], b);
    }
    const evs = [], info = [];
    for (let i = 0; i < n; i++) {
      const nx = A[(i + 1) % n], C = D.chords[i];
      if (i) evs.push({ bar: true });
      [A[i], ...impFill(A[i], B[i], len), B[i], ...impFill(B[i], nx, len)].forEach(k => evs.push(ev(k)));
      info.push({ chord: C.name, t1: [impNome(D, P[A[i]].pc, C), degOf(C, P[A[i]].pc)], t3: [impNome(D, P[B[i]].pc, C), degOf(C, P[B[i]].pc)] });
    }
    out.push({ kind: 'C', sub: 'colcheias', evs, tg: tgC, A, B, info, P });
    // Mesma base (alvos nos tempos 1 e 3), mudando só como a frase CHEGA no próximo acorde (tempo 4):
    // 'ta' meio tom acima (nota de fora resolvendo para baixo), 'tb' meio tom abaixo (cromática subindo), 'te' cercadura (escala acima + meio tom abaixo)
    const tm = TUNINGS[D.U].midi, cl = (x) => Math.max(0, Math.min(len - 1, x));
    const chrom = (t, d) => { const m = P[t].midi + d; if (P[t].f + d >= 0) return { s: P[t].s, f: P[t].f + d, midi: m }; for (const k of [P[t].s - 1, P[t].s + 1]) { if (k < 0 || k > 5) continue; const f = m - tm[k]; if (f >= 0 && f <= 22) return { s: k, f, midi: m }; } return null; };
    for (const kind of ['ta', 'tb', 'te']) {
      const ev2 = [], inf = [];
      for (let i = 0; i < n; i++) {
        const nx = A[(i + 1) % n], C = D.chords[i], N = D.chords[(i + 1) % n];
        const ap = chrom(nx, kind === 'ta' ? 1 : -1);
        let x2 = kind === 'tb' ? nx - 1 : nx + 1; if (ap && P[cl(x2)] && P[cl(x2)].midi === ap.midi) x2 = kind === 'tb' ? nx - 2 : nx + 2; x2 = cl(x2);
        let x1 = B[i] + Math.sign(x2 - B[i]); if (x1 === x2 || x1 === B[i]) x1 = B[i] + (x2 >= B[i] ? -1 : 1); x1 = cl(x1);
        if (i) ev2.push({ bar: true });
        [A[i], ...impFill(A[i], B[i], len), B[i], x1].forEach(k => ev2.push(ev(k)));
        if (kind === 'te' || !ap) { ev2.push(ev(x2)); }
        else { const mid2 = cl(kind === 'ta' ? nx + 1 : nx - 1); ev2.push(ev(P[mid2].midi === ap.midi ? x2 : mid2)); }
        const last = ap || P[cl(kind === 'tb' ? nx - 1 : nx + 1)];
        ev2.push({ chord: [{ s: last.s, f: String(last.f) }] });
        const apc = last.midi % 12;
        inf.push({ chord: N.name, de: impNome(D, apc, N), fora: !D.scale.has(apc), para: impNome(D, P[nx].pc, N), deg: degOf(N, P[nx].pc) });
      }
      out.push({ kind, sub: 'colcheias', evs: ev2, tg: tgC, A, B, info: inf, P, chromOk: true });
    }
  }
  return { D, sh, out };
}
const IMP_EX = {
  F: ['Exemplo 1 · Fica na nota e troca', 'Uma nota do acorde por compasso, segurada com vibrato. Se ela também pertence ao próximo acorde, ela FICA e só muda de função (ex.: a 3ª de um vira a 5ª do outro). Se não pertence, ela anda para a nota do próximo acorde mais perto, chegando pela nota vizinha no tempo 4.'],
  S: ['Exemplo 2 · Solo rápido em semicolcheias', 'Quatro notas por tempo. A 1ª de cada tempo é sempre uma nota do acorde que está soando; as outras três passam pela escala até a próxima nota do acorde, chegando por grau conjunto. A linha sobe e desce a cada 2 tempos e respira com vibrato no fim dos compassos pares.']
};
function improExamplesHtml(ti) {
  let r; try { r = improPhrases(ti); } catch (e) { return ''; }
  const { D, sh, out } = r, fr = `Forma ${D.shapes.indexOf(sh) + 1} (casas ${sh.lo}–${sh.hi})`;
  const ex1 = out[0], ex2 = out[1];
  const roteiro = `<div class="iroute">${ex1.info.map((x, i) => `<span class="irs${x.fica ? ' fica' : ''}"><small>${esc(x.chord)}</small><b class="dg ${impG(x.deg || 'x')}">${esc(x.nome)}</b><em>${x.fica ? 'fica · ' : ''}${esc(impGx(x.deg))}</em></span>`).join('<i class="iarw">→</i>')}</div>`;
  const b2 = Math.max(40, Math.round(D.bpm * 0.6 / 5) * 5);
  return `<div class="iexs"><h4 class="ihx">Exemplos com a base <small class="muted">· ${fr} · clique para abrir</small></h4>
  <details class="iex" data-iex="F"><summary><span class="ixt">${IMP_EX.F[0]}</span><span class="ixm">semínimas · ${D.bpm} → ${D.bpm * 2} BPM</span></summary><p class="small">${IMP_EX.F[1]}</p>${roteiro}${tabBlock(ex1.evs, D.U, D.bpm, ex1.sub, D.bpm * 2, { prog: D.chords.map(c => c.name) })}</details>
  <details class="iex" data-iex="S"><summary><span class="ixt">${IMP_EX.S[0]}</span><span class="ixm">semicolcheias · ${b2} → ${D.bpm * 2} BPM</span></summary><p class="small">${IMP_EX.S[1]}</p>${tabBlock(ex2.evs, D.U, b2, ex2.sub, D.bpm * 2, { prog: D.chords.map(c => c.name) })}</details>
  <p class="small muted">No mapa, durante o exemplo: anel branco = nota que está soando, rastro = caminho que a frase fez, seta branca = para onde ela vai no próximo tempo.</p></div>`;
}
function IMP_COMO(ti) {
  let ex = ''; try {
    const r = improPhrases(ti), D = r.D, b0 = Math.max(40, Math.round(D.bpm * 0.75 / 5) * 5), prog = { prog: D.chords.map(c => c.name) };
    const TR = [
      ['C', 'Passo pela escala', 'Chega na nota do acorde pela nota vizinha da escala. É o jeito mais "dentro" e cantado.'],
      ['ta', 'Meio tom acima', 'No último contratempo antes da troca toca a nota meio tom ACIMA do alvo (muitas vezes fora da escala) e cai no alvo no tempo 1. A tensão resolve descendo.'],
      ['tb', 'Meio tom abaixo', 'Aproximação cromática por baixo: a nota meio tom ABAIXO do alvo, no contratempo, empurra a frase para cima até a nota do acorde novo.'],
      ['te', 'Cercadura', 'Cerca o alvo: nota da escala acima, depois meio tom abaixo, e só então o alvo. Soa como um "rodeio" antes de pousar, muito usado em blues, jazz e rock.']
    ];
    const pick = (k) => r.out.find(x => x.kind === k);
    const rotaC = (x) => `<div class="iroute">${x.info.map(i => `<span class="irs"><small>${esc(i.chord)}</small><span><b class="dg ${impG(i.t1[1] || 'x')}">${esc(i.t1[0])}</b><b class="dg ${impG(i.t3[1] || 'x')}">${esc(i.t3[0])}</b></span><em>tempo 1 · tempo 3</em></span>`).join('<i class="iarw">→</i>')}</div>`;
    const rotaT = (x) => `<div class="iroute">${x.info.map(i => `<span class="irs"><small>chegando em ${esc(i.chord)}</small><span><b class="dg ${i.fora ? 'gx fo' : 'gx'}">${esc(i.de)}</b> → <b class="dg ${impG(i.deg || 'x')}">${esc(i.para)}</b></span><em>${i.fora ? 'fora da escala · ' : ''}${esc(impGx(i.deg))} no tempo 1</em></span>`).join('')}</div>`;
    ex = `<h4 class="ihx">Na prática: 4 jeitos de trocar de acorde</h4><p class="small">Os 4 usam a mesma base e o mesmo esqueleto (nota do acorde nos tempos 1 e 3, colcheias). O que muda é só o tempo 4: como a frase chega no próximo acorde. Escolha um, aperte Play e acompanhe no mapa.</p>
    <div class="itrs" role="tablist">${TR.map((t, i) => `<button class="ghost${i ? '' : ' on'}" data-itr="${t[0]}">${i + 1}. ${t[1]}</button>`).join('')}</div>
    ${TR.map((t, i) => { const x = pick(t[0]); return `<div class="itrp" data-itrp="${t[0]}"${i ? ' hidden' : ''}><p class="small"><b>${t[1]}:</b> ${t[2]}</p>${t[0] === 'C' ? rotaC(x) : rotaT(x)}${tabBlock(x.evs, D.U, b0, x.sub, D.bpm * 2, prog)}</div>`; }).join('')}`;
  } catch (e) { }
  return `<details class="icomo"><summary><b>Como pensar o improviso</b> <small class="muted">(abrir: explicação + 4 tipos de troca tocando)</small></summary><p>Você pode passar por qualquer nota da escala, em qualquer região do braço. As notas mais firmes para cair no tempo 1 e para terminar uma frase são as do acorde que está tocando: no mapa, tônica em vermelho, 3ª em amarelo, 5ª em azul e 7ª em roxo. A 3ª é a que mais "canta" o acorde, porque diz se ele é maior ou menor.</p><p>Os pontos cinza são passagem. Os de anel vermelho ficam meio tom acima de uma nota do acorde e soam tensos: use de passagem e resolva meio tom abaixo. Dois tempos antes da troca, os alvos do próximo acorde ganham anel verde-água e as setas mostram o caminho mais curto; a nota com anel branco é comum aos dois acordes e pode ficar parada.</p>${ex}<p class="src">Fontes: ${srcLinks(['jgTargets', 'pgGuide', 'pgTarget', 'wikiAvoid', 'nct', 'fcChrom', 'pgNct', 'gwChrom'])}</p></details>`;
}

// abas dos tipos de troca no "Como pensar": troca o painel e para o som do painel que sumiu
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-itr]'); if (!b) return; const box = b.closest('.icomo'); if (!box) return;
  box.querySelectorAll('[data-itr]').forEach(x => x.classList.toggle('on', x === b));
  box.querySelectorAll('[data-itrp]').forEach(p => { const show = p.dataset.itrp === b.dataset.itr; if (!show && PL_CUR && PL_CUR.root && p.contains(PL_CUR.root)) plStop(PL_CUR); p.hidden = !show; });
});

// ---------- Tocar junto: a nota que a guitarra toca acende no mapa ----------
// estável = mesma nota (arredondada) em 3 quadros seguidos; posição: dentro da região escolhida, a mais perto da última nota tocada
const ILIS = { el: null, sub: null, run: 0, last: null, lastPos: null, trail: [], hit: 0, tot: 0, at: 0 };
function impPos(el, midi) {
  const D = IMP[el.dataset.prog]; if (!D) return null; const tm = TUNINGS[D.U].midi, c = [];
  for (let k = 0; k < 6; k++) { const f = midi - tm[k]; if (f >= 0 && f <= IMP_FR) c.push({ k, f }); }
  if (!c.length) return null;
  const off = (p) => { const n = el.querySelector(`.in[data-k="${p.k}:${p.f}"]`); return n ? n.classList.contains('off') : true; };
  const L = ILIS.lastPos, d = (p) => (off(p) ? 100 : 0) + (L ? Math.abs(p.f - L.f) + Math.abs(p.k - L.k) * 1.5 : Math.abs(p.f - 6));
  return c.sort((a, b) => d(a) - d(b))[0];
}
function impPlayDraw(el) {
  const g = el.querySelector('.iplay'); if (!g) return; let h = '';
  const tr = ILIS.trail, n = tr.length; if (n) orbPluck(el.querySelector('.iboard'), tr[n - 1].k);
  for (let j = 1; j < n; j++) { const [x1, y1] = impXY(tr[j - 1].k, tr[j - 1].f), [x2, y2] = impXY(tr[j].k, tr[j].f); h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="iptl ${tr[j].c}" style="opacity:${(0.15 + 0.7 * j / n).toFixed(2)}"/>`; }
  tr.forEach((t, j) => { const [x, y] = impXY(t.k, t.f), last = j === n - 1; h += `<circle cx="${x}" cy="${y}" r="${last ? 17 : 7}" class="ipn ${t.c}${last ? ' cur' : ''}" style="opacity:${last ? 1 : (0.25 + 0.6 * j / n).toFixed(2)}"/>`; });
  g.innerHTML = h;
}
function impListenStat(el) { const s = el.querySelector('.ilstat'); if (!s) return; s.classList.remove('muted'); s.innerHTML = ILIS.tot ? `Nas trocas (tempo 1): <b>${ILIS.hit} de ${ILIS.tot}</b> em nota do acorde novo` : 'Ouvindo… toque com a base ("Tocar acompanhamento" ou um exemplo) para contar os acertos nas trocas.'; }
function impListenOn(el, on) {
  const b = el.querySelector('[data-ilisten]');
  if (ILIS.sub) { IN.subs.delete(ILIS.sub); ILIS.sub = null; }
  if (ILIS.el && ILIS.el !== el) { const ob = ILIS.el.querySelector('[data-ilisten]'); if (ob) ob.classList.remove('on'); }
  ILIS.el = on ? el : null; ILIS.trail = []; ILIS.last = null; ILIS.run = 0; ILIS.hit = 0; ILIS.tot = 0; ILIS.cand = null;
  if (b) { b.classList.toggle('on', on); b.textContent = on ? '■ Parar de ouvir' : '🎸 Tocar junto e ver no braço'; }
  const g = el.querySelector('.iplay'); if (g) g.innerHTML = '';
  if (!on) return;
  ILIS.sub = (ev) => {
    if (!ILIS.el || !document.body.contains(ILIS.el)) { IN.subs.delete(ILIS.sub); ILIS.sub = null; ILIS.el = null; return; }
    const m = isFinite(ev.midi) ? Math.round(ev.midi) : null;
    if (m === null) { ILIS.cand = null; ILIS.run = 0; if (ev.rms < -62) ILIS.last = null; return; }
    if (m === ILIS.cand) ILIS.run++; else { ILIS.cand = m; ILIS.run = 1; }
    if (ILIS.run !== 3 || m === ILIS.last) return;
    ILIS.last = m; const e2 = ILIS.el, D = IMP[e2.dataset.prog], p = impPos(e2, m); if (!D || !p) return;
    const C = D.chords[e2._cur || 0], pc = ((m % 12) + 12) % 12, c = C.tones.some(t => t.pc === pc) ? 'ok' : D.scale.has(pc) ? 'ps' : 'out';
    ILIS.lastPos = p; ILIS.at = performance.now(); ILIS.pc = pc;
    ILIS.trail.push({ k: p.k, f: p.f, c }); if (ILIS.trail.length > 8) ILIS.trail.shift();
    impPlayDraw(e2);
  };
  IN.subs.add(ILIS.sub); impListenStat(el);
}
// chamado a cada tempo da base: no tempo 1 de um compasso com troca, vale a nota que está soando (tocada até 350 ms antes ou logo depois)
function impListenBeat(el, cur, beat) {
  if (ILIS.el !== el || beat !== 0) return;
  setTimeout(() => {
    if (ILIS.el !== el) return; const D = IMP[el.dataset.prog]; if (!D) return;
    const C = D.chords[cur], ok = ILIS.last !== null && performance.now() - ILIS.at < 900 && C.tones.some(t => t.pc === ILIS.pc);
    ILIS.tot++; if (ok) ILIS.hit++; impListenStat(el);
    const s = el.querySelector('.ilstat'); if (s) { s.classList.remove('flash-ok', 'flash-no'); void s.offsetWidth; s.classList.add(ok ? 'flash-ok' : 'flash-no'); }
  }, 150);
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-ilisten]'); if (!b) return; const el = b.closest('.imap'); if (!el) return;
  if (ILIS.el === el) { impListenOn(el, false); return; }
  if (!IN.on) { b.disabled = true; b.textContent = 'Ligando a entrada…'; const ok = await inStart(IN.dev); b.disabled = false; if (!ok) { b.textContent = '🎸 Tocar junto e ver no braço'; const s = el.querySelector('.ilstat'); if (s) s.innerHTML = 'Não consegui ligar a entrada de áudio. Veja a página <a href="#entrada">Entrada</a> (permissão do microfone ou Spark 2).'; return; } }
  impListenOn(el, true);
});

// ---------- Braço clicável: clicar toca a nota e mostra nome e grau; arrastar toca cada nota por onde passa ----------
function impTap(el, n) {
  const D = IMP[el.dataset.prog]; if (!D || !n) return;
  const [k, f] = n.dataset.k.split(':').map(Number), m = TUNINGS[D.U].midi[k] + f, pc = +n.dataset.pc, C = D.chords[el._cur || 0];
  if (typeof stopAll === 'function' && !(typeof PL_CUR !== 'undefined' && PL_CUR) && !MET.on) stopAll('tab');
  ac(); pluck(A.ctx.currentTime + 0.01, m, 0.9);
  const t = C.tones.find(x => x.pc === pc), papel = t ? `${impGx(t.deg)} de ${C.name}` : D.scale.has(pc) ? 'passagem (escala)' : 'fora da escala';
  const tip = el.querySelector('.itip'); if (tip) { tip.innerHTML = `<b>${esc(impNome(D, pc, C))}</b> · ${esc(papel)} · casa ${f}, ${esc(cordaLabels(D.U)[k])}`; tip.className = 'itip small ' + (t ? impG(t.deg) : D.scale.has(pc) ? 'gp' : 'gx'); }
  n.classList.remove('tap'); void n.getBoundingClientRect(); n.classList.add('tap'); orbPluck(el.querySelector('.iboard'), k);
}
// no 3D, arrastar gira o braço (como em Acordes) e clicar toca a nota; no 2D, arrastar toca a sequência
document.addEventListener('click', (e) => { const n = n3Want() && e.target.closest && e.target.closest('.imap .in'); if (n) impTap(n.closest('.imap'), n); });
const IDRAG = { on: false, last: null };
document.addEventListener('pointerdown', (e) => { const n = !n3Want() && e.target.closest && e.target.closest('.imap .in'); if (!n) return; const el = n.closest('.imap'); IDRAG.on = true; IDRAG.last = n; impTap(el, n); e.preventDefault(); });
document.addEventListener('pointermove', (e) => { if (!IDRAG.on) return; const t = document.elementFromPoint(e.clientX, e.clientY), n = t && t.closest && t.closest('.imap .in'); if (n && n !== IDRAG.last) { IDRAG.last = n; impTap(n.closest('.imap'), n); } });
document.addEventListener('pointerup', () => { IDRAG.on = false; IDRAG.last = null; });

// ===== Transposição: qualquer exercício nas 12 tônicas, em mais de uma região do braço. Puro (testável em Node). =====
const MAX_FRET = 22; // braço de 22 casas (o mais comum); nada passa disso
// Grafias candidatas de cada tônica (a primeira vence em caso de empate)
const PC_OPTS = [['C'], ['Db', 'C#'], ['D'], ['Eb', 'D#'], ['E'], ['F'], ['F#', 'Gb'], ['G'], ['Ab', 'G#'], ['A'], ['Bb', 'A#'], ['B']];
const PC_LABEL = ['C (Dó)', 'C# / Db (Dó# / Réb)', 'D (Ré)', 'Eb / D# (Mib / Ré#)', 'E (Mi)', 'F (Fá)', 'F# / Gb (Fá# / Solb)', 'G (Sol)', 'Ab / G# (Láb / Sol#)', 'A (Lá)', 'Bb / A# (Sib / Lá#)', 'B (Si)'];
const FLATN = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const accOf = (n) => n.length - 1; // 'F#' -> 1, 'Bbb' -> 2
const mod12 = (x) => ((x % 12) + 12) % 12;

// Grafia da tônica com menos acidentes para esta escala (o mesmo critério de uma armadura de clave)
function bestRoot(pc, degs) {
  let best = null, bs = Infinity;
  for (const r of PC_OPTS[pc]) {
    let sc = 0;
    for (const d of degs) { const a = accOf(spell(r, d)); sc += a + (a > 1 ? 10 : 0); }
    if (sc < bs) { bs = sc; best = r; }
  }
  return best;
}
// No tom original mantém a grafia do material; nos outros, a melhor grafia
function rootFor(origRoot, pc, degs) { return notePc(origRoot) === pc ? origRoot : bestRoot(pc, degs); }

// Grau de uma nota em relação a uma tônica ('G' em relação a 'A' = 'b7')
function degOf(from, to) {
  const step = (LET.indexOf(to[0]) - LET.indexOf(from[0]) + 7) % 7;
  let a = mod12(notePc(to) - notePc(from)) - MAJ_SEMI[step];
  if (a > 6) a -= 12; if (a < -6) a += 12;
  const acc = { '-2': 'bb', '-1': 'b', '0': '', '1': '#', '2': '##' }[a];
  return acc === undefined ? null : acc + (step + 1);
}
// Transpõe o nome de uma nota mantendo a função (grau) em relação à tônica
function transNote(name, fromRoot, toRoot) {
  const d = degOf(fromRoot, name);
  let n = d ? spell(toRoot, d) : null;
  if (!n || accOf(n) > 1) {
    const pc = mod12(notePc(name) - notePc(fromRoot) + notePc(toRoot));
    n = (toRoot.includes('b') || toRoot === 'F' ? FLATN : SHARP)[pc];
  }
  return n;
}
// Transpõe um nome de acorde (inclusive baixo invertido: 'F#/E')
function transChord(name, fromRoot, toRoot) {
  return name.split('/').map(part => { const m = /^([A-G][#b]?)(.*)$/.exec(part); return m ? transNote(m[1], fromRoot, toRoot) + m[2] : part; }).join('/');
}
// Tabela de troca das notas da escala (para ler dicas escritas no tom original)
function noteSwap(fromRoot, toRoot, degs) { return degs.map(d => [spell(fromRoot, d), spell(toRoot, d)]); }

// ---------- Tabs ----------
// Casas presas de verdade (o número depois de 'b' é a altura-alvo do bend, não uma casa)
function tabFrets(evs, phys) {
  const fs = [];
  evs.forEach(e => e.chord && e.chord.forEach(n => { let s = String(n.f); if (phys) s = s.replace(/b\d+/g, ''); (s.match(/\d+/g) || []).forEach(x => fs.push(+x)); }));
  return fs;
}
function shiftTab(evs, k) {
  if (!k) return evs;
  return evs.map(e => e.chord ? { chord: e.chord.map(n => ({ s: n.s, f: String(n.f).replace(/\d+/g, x => String(+x + k)) })) } : e);
}
// Deslocamentos possíveis (em casas) que levam a tônica de pc0 para pc1 sem sair do braço
function shiftOptions(lo, hi, pc0, pc1) {
  const d = mod12(pc1 - pc0);
  return [d - 24, d - 12, d, d + 12].filter(k => lo + k >= 0 && hi + k <= MAX_FRET).map(k => ({ k, lo: lo + k, hi: hi + k }));
}
function tabShiftOptions(evs, pc0, pc1) {
  const all = tabFrets(evs, false), phys = tabFrets(evs, true);
  return shiftOptions(Math.min(...all), Math.max(...phys), pc0, pc1);
}
// Região padrão: a de menor deslocamento; empate fica na região mais grave
function nearestIdx(opts, ref) {
  let bi = 0;
  opts.forEach((o, i) => { const a = Math.abs(o.lo - ref), b = Math.abs(opts[bi].lo - ref); if (a < b || (a === b && o.lo < opts[bi].lo)) bi = i; });
  return bi;
}

// ---------- Diagramas ----------
// Todas as regiões do braço em que o mesmo desenho cabe, já na tônica nova
function diagPositions(g, tuning, root) {
  if (g.type === 'map') {
    if (g.hi - g.lo >= 11) return [{ lo: g.lo, hi: g.hi, diag: Object.assign({}, g, { root }) }];
    return shiftOptions(g.lo, g.hi, notePc(g.root), notePc(root)).map(o => ({ lo: o.lo, hi: o.hi, diag: Object.assign({}, g, { root, lo: o.lo, hi: o.hi }) }));
  }
  const out = [], seen = new Set();
  for (let m = 0; m <= MAX_FRET; m++) {
    const dg = Object.assign({}, g, { root, minFret: m });
    const r = resolveDiag(dg, tuning);
    if (r.aviso || !r.notes.length) continue;
    const fr = r.notes.map(n => n.f), lo = Math.min(...fr), hi = Math.max(...fr);
    if (hi > MAX_FRET) continue;
    const key = lo + ':' + hi;
    if (seen.has(key)) continue;
    seen.add(key); out.push({ lo, hi, diag: dg });
  }
  return out;
}
function fretSpan(notes) { const fr = notes.map(n => n.f); return { lo: Math.min(...fr), hi: Math.max(...fr) }; }

// ---------- Acordes ----------
function chordsCtx(nomes) {
  const c = parseChord(nomes[0]);
  const menor = ['m', 'm7', 'madd9', 'm6', 'mMaj7', 'm7b5', '5', '5add9'].includes(c.q);
  return { root: c.root, degs: menor ? SCALES.aeolian.g : SCALES.ionian.g };
}
function shiftVoicing(fr, k) { return fr.map(f => f === 'x' ? 'x' : f + k); }

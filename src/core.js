// ===== Núcleo musical: notas, escalas, afinações, desenhos. Puro (testável em Node). =====
const LET = ['C','D','E','F','G','A','B'];
const LETPC = [0,2,4,5,7,9,11];
const MAJ_SEMI = [0,2,4,5,7,9,11]; // semitons dos graus 1..7 da escala maior

// Afinações prontas (6ª → 1ª corda, MIDI: 40 = E2). g = grupo no menu; cordas = nomes reais das notas soltas.
const TUNINGS = {
  std:    { g: 'pad', curto: 'E padrão', cordas: ['E', 'A', 'D', 'G', 'B', 'E'], midi: [40, 45, 50, 55, 59, 64] },
  ebStd:  { g: 'pad', curto: 'Eb padrão (½ tom abaixo)', cordas: ['Eb', 'Ab', 'Db', 'Gb', 'Bb', 'Eb'], midi: [39, 44, 49, 54, 58, 63] },
  dStd:   { g: 'pad', curto: 'D padrão (1 tom abaixo)', cordas: ['D', 'G', 'C', 'F', 'A', 'D'], midi: [38, 43, 48, 53, 57, 62] },
  csStd:  { g: 'pad', curto: 'C# padrão (1 tom e ½ abaixo)', cordas: ['C#', 'F#', 'B', 'E', 'G#', 'C#'], midi: [37, 42, 47, 52, 56, 61] },
  cStd:   { g: 'pad', curto: 'C padrão (2 tons abaixo)', cordas: ['C', 'F', 'Bb', 'Eb', 'G', 'C'], midi: [36, 41, 46, 51, 55, 60] },
  bStd:   { g: 'pad', curto: 'B padrão (2 tons e ½ abaixo)', cordas: ['B', 'E', 'A', 'D', 'F#', 'B'], midi: [35, 40, 45, 50, 54, 59] },
  aStd:   { g: 'pad', curto: 'A padrão (barítono)', cordas: ['A', 'D', 'G', 'C', 'E', 'A'], midi: [33, 38, 43, 48, 52, 57] },
  dropD:  { g: 'drop', curto: 'Drop D', cordas: ['D', 'A', 'D', 'G', 'B', 'E'], midi: [38, 45, 50, 55, 59, 64] },
  dropCs: { g: 'drop', curto: 'Drop Db (Drop C#)', cordas: ['Db', 'Ab', 'Db', 'Gb', 'Bb', 'Eb'], midi: [37, 44, 49, 54, 58, 63] },
  dropC:  { g: 'drop', curto: 'Drop C', cordas: ['C', 'G', 'C', 'F', 'A', 'D'], midi: [36, 43, 48, 53, 57, 62] },
  dropB:  { g: 'drop', curto: 'Drop B', cordas: ['B', 'F#', 'B', 'E', 'G#', 'C#'], midi: [35, 42, 47, 52, 56, 61] },
  dropA:  { g: 'drop', curto: 'Drop A', cordas: ['A', 'E', 'A', 'D', 'F#', 'B'], midi: [33, 40, 45, 50, 54, 59] },
  dropDD: { g: 'drop', curto: 'Double drop D', cordas: ['D', 'A', 'D', 'G', 'B', 'D'], midi: [38, 45, 50, 55, 59, 62] },
  openD5: { g: 'open', curto: 'Open D5', cordas: ['D', 'A', 'D', 'A', 'D', 'D'], midi: [38, 45, 50, 57, 62, 62] },
  openDb5:{ g: 'open', curto: 'Open D5 ½ tom abaixo (Db5)', cordas: ['Db', 'Ab', 'Db', 'Ab', 'Db', 'Db'], midi: [37, 44, 49, 56, 61, 61] },
  openD:  { g: 'open', curto: 'Open D', cordas: ['D', 'A', 'D', 'F#', 'A', 'D'], midi: [38, 45, 50, 54, 57, 62] },
  openG:  { g: 'open', curto: 'Open G', cordas: ['D', 'G', 'D', 'G', 'B', 'D'], midi: [38, 43, 50, 55, 59, 62] },
  openE:  { g: 'open', curto: 'Open E', cordas: ['E', 'B', 'E', 'G#', 'B', 'E'], midi: [40, 47, 52, 56, 59, 64] },
  openA:  { g: 'open', curto: 'Open A', cordas: ['E', 'A', 'E', 'A', 'C#', 'E'], midi: [40, 45, 52, 57, 61, 64] },
  openC:  { g: 'open', curto: 'Open C', cordas: ['C', 'G', 'C', 'G', 'C', 'E'], midi: [36, 43, 48, 55, 60, 64] },
  dadgad: { g: 'open', curto: 'DADGAD (Dsus4)', cordas: ['D', 'A', 'D', 'G', 'A', 'D'], midi: [38, 45, 50, 55, 57, 62] }
};
for (const t of Object.values(TUNINGS)) t.nome = `${t.curto} (${t.cordas.join(' ')})`;

const SCALES = {
  minPent:   { nome: 'Pentatônica menor', g: ['1','b3','4','5','b7'] },
  majPent:   { nome: 'Pentatônica maior', g: ['1','2','3','5','6'] },
  blues:     { nome: 'Escala blues (menor)', g: ['1','b3','4','b5','5','b7'] },
  majBlues:  { nome: 'Escala blues maior', g: ['1','2','b3','3','5','6'] },
  ionian:    { nome: 'Jônio (escala maior)', g: ['1','2','3','4','5','6','7'] },
  dorian:    { nome: 'Dórico', g: ['1','2','b3','4','5','6','b7'] },
  phrygian:  { nome: 'Frígio', g: ['1','b2','b3','4','5','b6','b7'] },
  lydian:    { nome: 'Lídio', g: ['1','2','3','#4','5','6','7'] },
  mixolydian:{ nome: 'Mixolídio', g: ['1','2','3','4','5','6','b7'] },
  aeolian:   { nome: 'Eólio (menor natural)', g: ['1','2','b3','4','5','b6','b7'] },
  locrian:   { nome: 'Lócrio', g: ['1','b2','b3','4','b5','b6','b7'] },
  harmMinor: { nome: 'Menor harmônica', g: ['1','2','b3','4','5','b6','7'] },
  melMinor:  { nome: 'Menor melódica', g: ['1','2','b3','4','5','6','7'] },
  phrygDom:  { nome: 'Frígio dominante (5º modo da menor harmônica)', g: ['1','b2','3','4','5','b6','b7'] }
};

const CHORDS = {
  '5':    { nome: 'power chord', g: ['1','5'] },
  '':     { nome: 'maior', g: ['1','3','5'] },
  'm':    { nome: 'menor', g: ['1','b3','5'] },
  'dim':  { nome: 'diminuto', g: ['1','b3','b5'] },
  'aug':  { nome: 'aumentado', g: ['1','3','#5'] },
  'sus2': { nome: 'sus2', g: ['1','2','5'] },
  'sus4': { nome: 'sus4', g: ['1','4','5'] },
  'add9': { nome: 'add9', g: ['1','3','5','9'] },
  'madd9':{ nome: 'menor add9', g: ['1','b3','5','9'] },
  '5add9':{ nome: 'power chord com 9ª', g: ['1','5','9'] },
  'maj7': { nome: 'sétima maior', g: ['1','3','5','7'] },
  'm7':   { nome: 'menor com sétima', g: ['1','b3','5','b7'] },
  '7':    { nome: 'dominante', g: ['1','3','5','b7'] },
  'm7b5': { nome: 'meio-diminuto', g: ['1','b3','b5','b7'] },
  'dim7': { nome: 'diminuto com sétima', g: ['1','b3','b5','bb7'] },
  'mMaj7':{ nome: 'menor com sétima maior', g: ['1','b3','5','7'] },
  'm6':   { nome: 'menor com sexta', g: ['1','b3','5','6'] },
  '6':    { nome: 'maior com sexta', g: ['1','3','5','6'] }
};

function parseDeg(d) { // 'b3' -> {step:2, semi:3}
  const m = /^(bb|b|##|#|)(\d+)$/.exec(d);
  const n = parseInt(m[2], 10);
  const step = (n - 1) % 7, oct = Math.floor((n - 1) / 7);
  let semi = MAJ_SEMI[step] + 12 * oct;
  semi += m[1] === 'b' ? -1 : m[1] === 'bb' ? -2 : m[1] === '#' ? 1 : m[1] === '##' ? 2 : 0;
  return { step, semi };
}
function notePc(name) {
  const li = LET.indexOf(name[0]);
  let pc = LETPC[li];
  for (const c of name.slice(1)) pc += c === '#' ? 1 : c === 'b' ? -1 : 0;
  return ((pc % 12) + 12) % 12;
}
function spell(root, deg) {
  const { step, semi } = parseDeg(deg);
  const li = (LET.indexOf(root[0]) + step) % 7;
  const pc = (notePc(root) + semi) % 12;
  let acc = ((pc - LETPC[li]) % 12 + 12) % 12;
  if (acc > 6) acc -= 12;
  return LET[li] + (acc > 0 ? '#'.repeat(acc) : 'b'.repeat(-acc));
}
// Mapa pc -> {nome, grau} para uma escala/acorde
function degreeMap(root, degs) {
  const map = {};
  for (const d of degs) {
    const pc = (notePc(root) + parseDeg(d).semi) % 12;
    map[pc] = { nome: spell(root, d), grau: d.replace(/^9$/, '9') };
  }
  return map;
}
const SHARP = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const midiName = (m) => SHARP[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

function scaleSteps(degs) { return degs.map(d => parseDeg(d).semi % 12).sort((a, b) => a - b); }

// Desenhos de N notas por corda (2 = boxes da pentatônica, 3 = 3NPS), continuando a escala em ordem ascendente.
function npsShape(rootName, degs, tuning, startIdx, nps, minFret = 1) {
  const steps = scaleSteps(degs);
  const rootPc = notePc(rootName);
  const t = TUNINGS[tuning].midi;
  // fret da nota inicial (grau startIdx) na 6ª corda, a partir de minFret
  const targetPc = (rootPc + steps[startIdx]) % 12;
  let f = minFret;
  while (((t[0] + f) % 12) !== targetPc) f++;
  // gera notas ascendentes da escala a partir de t[0]+f
  const inScale = (m) => steps.includes(((m - rootPc) % 12 + 12) % 12);
  let p = t[0] + f;
  const notes = [];
  for (let s = 0; s < 6; s++) {
    for (let k = 0; k < nps; k++) {
      if (!(s === 0 && k === 0)) { p++; while (!inScale(p)) p++; }
      const fret = p - t[s];
      if (fret < 0) return null;
      notes.push({ s, f: fret, midi: p });
    }
  }
  return notes;
}

// Posições CAGED (janela de 5 casas), ancoradas na tônica.
const CAGED = {
  C: { s: 1, lo: -3, hi: 1, nome: 'forma de C (tônica na 5ª corda, dedo 4)' },
  A: { s: 1, lo: -1, hi: 3, nome: 'forma de A (tônica na 5ª corda, dedo 1)' },
  G: { s: 0, lo: -3, hi: 1, nome: 'forma de G (tônica na 6ª corda, dedo 4)' },
  E: { s: 0, lo: -1, hi: 3, nome: 'forma de E (tônica na 6ª corda, dedo 1)' },
  D: { s: 2, lo: -1, hi: 3, nome: 'forma de D (tônica na 4ª corda)' }
};
// winTuning: afinação usada só para achar a janela (nas afinações drop, a janela é a da padrão equivalente)
function cagedShape(rootName, degs, tuning, form, minFret = 1, winTuning) {
  const c = CAGED[form];
  const t = TUNINGS[tuning].midi, tw = TUNINGS[winTuning || tuning].midi;
  const rootPc = notePc(rootName);
  let r = 0;
  while (((tw[c.s] + r) % 12) !== rootPc || r + c.lo < minFret - 1 || r + c.lo < 0) r++;
  const lo = r + c.lo, hi = r + c.hi;
  const steps = scaleSteps(degs);
  const inScale = (m) => steps.includes(((m - rootPc) % 12 + 12) % 12);
  const notes = []; let last = -1;
  for (let s = 0; s < 6; s++) {
    for (let f = lo; f <= hi; f++) {
      const m = t[s] + f;
      if (f >= 0 && inScale(m) && m > last) notes.push({ s, f, midi: m });
    }
    const ns = notes.filter(n => n.s === s);
    if (ns.length) last = ns[ns.length - 1].midi;
  }
  return { notes, lo, hi, rootFret: r, rootString: c.s };
}

// Mapa completo: todas as notas da escala entre duas casas.
function mapShape(rootName, degs, tuning, lo, hi) {
  const t = TUNINGS[tuning].midi, rootPc = notePc(rootName), steps = scaleSteps(degs);
  const notes = [];
  for (let s = 0; s < 6; s++) for (let f = lo; f <= hi; f++) {
    const m = t[s] + f;
    if (steps.includes(((m - rootPc) % 12 + 12) % 12)) notes.push({ s, f, midi: m });
  }
  return notes;
}

// Digitação sugerida
function fingering(notes, kind) {
  const out = new Map();
  if (kind === 'nps') {
    for (let s = 0; s < 6; s++) {
      const ns = notes.filter(n => n.s === s).sort((a, b) => a.f - b.f);
      // posição aberta: corda solta = 0, demais notas um dedo por casa
      if (ns.length && ns[0].f === 0) { ns.forEach(n => out.set(n, n.f === 0 ? 0 : Math.max(1, Math.min(4, n.f)))); continue; }
      if (ns.length === 2) {
        const g = ns[1].f - ns[0].f;
        out.set(ns[0], 1); out.set(ns[1], g >= 3 ? 4 : g === 2 ? 3 : 2);
      } else if (ns.length === 3) {
        const g1 = ns[1].f - ns[0].f;
        out.set(ns[0], 1); out.set(ns[1], g1 === 1 ? 2 : (ns[2].f - ns[1].f === 1 ? 3 : 2)); out.set(ns[2], 4);
      } else ns.forEach((n, i) => out.set(n, Math.min(4, i + 1)));
    }
  } else {
    // posição: dedo 1 na casa mais comum entre as menores de cada corda
    const fr = notes.map(n => n.f).filter(f => f > 0);
    const minF = Math.min(...fr), maxF = Math.max(...fr);
    const base = maxF - minF >= 4 ? minF + 1 : minF;
    for (const n of notes) {
      if (n.f === 0) { out.set(n, 0); continue; }
      out.set(n, Math.max(1, Math.min(4, n.f - base + 1)));
    }
  }
  return out;
}

// Construção de sequências a partir de um desenho ordenado (grave -> agudo)
function ordered(notes) { return [...notes].sort((a, b) => a.midi - b.midi || b.s - a.s); }
function seqExercise(notes, kind) {
  const o = ordered(notes);
  const out = [];
  if (kind === 'ascdesc') { out.push(...o, ...o.slice(0, -1).reverse()); }
  else if (kind === 'seq3') { for (let i = 0; i + 2 < o.length; i++) out.push(o[i], o[i + 1], o[i + 2]); }
  else if (kind === 'seq4') { for (let i = 0; i + 3 < o.length; i++) out.push(o[i], o[i + 1], o[i + 2], o[i + 3]); }
  else if (kind === 'thirds') { for (let i = 0; i + 2 < o.length; i++) out.push(o[i], o[i + 2]); }
  else if (kind === 'six') { for (let i = 0; i + 5 < o.length; i += 2) out.push(...o.slice(i, i + 6)); }
  else if (kind === 'desc4') { const r = [...o].reverse(); for (let i = 0; i + 3 < r.length; i++) out.push(r[i], r[i + 1], r[i + 2], r[i + 3]); }
  return out.map(n => ({ s: n.s, f: String(n.f) }));
}

// Tab: eventos {s: 0..5 (0 = 6ª corda), f: '5', '5h7', '7b9', '7/9', '9~'}
// Extrai as alturas soadas (para verificação)
function tabPitches(ev, tuning) {
  const t = TUNINGS[tuning].midi;
  const out = [];
  for (const e of ev) {
    if (e.f === 'x' || e.f === '|' || e.s == null) continue;
    const parts = String(e.f).match(/\d+/g) || [];
    // bend: 'XbY' => Y é altura-alvo soada na mesma corda (casa equivalente)
    for (const p of parts) out.push({ s: e.s, f: +p, midi: t[e.s] + (+p) });
  }
  return out;
}
function chordTab(frets) { // frets: [6ª..1ª] números ou 'x'
  return frets;
}

const API = { LET, TUNINGS, SCALES, CHORDS, parseDeg, notePc, spell, degreeMap, midiName, scaleSteps,
  npsShape, cagedShape, mapShape, CAGED, fingering, ordered, seqExercise, tabPitches };
const C = API;

// posição do traste k num braço de 0 a hi casas com largura W: espaçamento real de guitarra (as casas estreitam), igual ao braço de Acordes
const fretX = (k, hi, W) => W * (1 - 2 ** (-k / 17.817)) / (1 - 2 ** (-hi / 17.817));

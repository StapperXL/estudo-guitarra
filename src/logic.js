// ===== Lógica: resolve um dia em diagramas, tabs e exercícios =====
function degsFor(esc) {
  if (esc.startsWith('chord:')) return CHORDS[esc.slice(6)].g;
  if (SCALES[esc]) return SCALES[esc].g;
  if (EXTRA_SCALES[esc]) return EXTRA_SCALES[esc];
  throw new Error('escala desconhecida ' + esc);
}
function escNome(esc) {
  if (esc.startsWith('chord:')) { const q = esc.slice(6); return 'arpejo ' + (q === '' ? 'maior' : CHORDS[q].nome); }
  if (SCALES[esc]) return SCALES[esc].nome;
  return { mixBlues: 'pentatônica menor + terça maior (mistura)', dMetal: 'menor natural + b5', dOpen: 'mixolídio' }[esc] || esc;
}
function shapeKey(d) {
  return [d.type, d.start, d.nps, d.form, d.a, d.b, d.lo, d.hi, d.minFret, (d.strings || []).join('')].filter(x => x !== undefined).join('.');
}
// Resolve diagrama: retorna {notes, kind, tuning, rootName, degs, label, aviso}
function resolveDiag(d, tuning) {
  const tn = d.tuning || tuning;
  const degs = degsFor(d.esc);
  const out = { tuning: tn, rootName: d.root, degs, kind: 'pos', aviso: '' };
  const fallback = (msg) => { out.notes = mapShape(d.root, degs, tn, 0, 12); out.kind = 'map'; out.aviso = msg; };
  if (d.type === 'nps') {
    const ns = npsShape(d.root, degs, tn, d.start, d.nps, d.minFret ?? 1);
    if (!ns) fallback('Nesta afinação o desenho não se forma; mostrando todas as notas da escala (casas 0 a 12).');
    else if (npsTooWide(ns, d.nps)) fallback('Nesta afinação esse desenho fica esticado demais para a mão; mostrando todas as notas da escala (casas 0 a 12).');
    else { out.notes = ns; out.kind = 'nps'; }
    out.label = d.nps === 2 ? `desenho ${d.start + 1}` : `padrão 3NPS ${d.start + 1} (começa no grau ${degs[d.start]})`;
  } else if (d.type === 'link') {
    const base = d.base ? degsFor(d.base) : degs;
    const mf = d.minFret ?? 1, a = npsShape(d.root, base, tn, d.a, d.nps, mf), b = npsShape(d.root, base, tn, d.b, d.nps, mf);
    if (!a || !b || npsTooWide(a, d.nps) || npsTooWide(b, d.nps)) fallback('Nesta afinação os desenhos não se formam bem; mostrando o mapa da escala.');
    else {
      let bb = b; if (Math.min(...b.map(n => n.f)) < Math.min(...a.map(n => n.f))) bb = npsShape(d.root, base, tn, d.b, d.nps, Math.max(...a.map(n => n.f)) - 2) || b;
      const lo = Math.min(...a.map(n => n.f), ...bb.map(n => n.f)), hi = Math.max(...a.map(n => n.f), ...bb.map(n => n.f));
      out.notes = mapShape(d.root, degs, tn, lo, hi); out.kind = 'map'; out.seqNotes = a;
    }
    out.label = `desenhos ${d.a + 1} + ${d.b + 1} ligados`;
  } else if (d.type === 'box') {
    const base = degsFor(d.base || 'minPent');
    const ns = npsShape(d.root, base, tn, d.start, 2, d.minFret ?? 1);
    if (!ns || npsTooWide(ns, 2)) fallback('Nesta afinação o desenho não se forma bem; mostrando o mapa da escala.');
    else {
      const lo = Math.min(...ns.map(n => n.f)), hi = Math.max(...ns.map(n => n.f));
      out.notes = mapShape(d.root, degs, tn, lo, hi); out.kind = 'pos';
    }
    out.label = `desenho ${d.start + 1} com as notas extras`;
  } else if (d.type === 'caged' && !upperStd(TUNINGS[tn].midi)) {
    fallback('As formas CAGED partem da afinação padrão e não se formam nesta afinação; mostrando todas as notas (casas 0 a 12).');
    out.label = 'mapa (afinação sem formas CAGED)';
  } else if (d.type === 'caged') {
    // nas afinações drop a janela é a da padrão equivalente: cordas 5 a 1 iguais, a 6ª mostra as notas da escala na mesma janela
    const m = TUNINGS[tn].midi, win = m[1] - m[0] === 5 ? tn : afinKeyFor([m[1] - 5, ...m.slice(1)], 'Padrão equivalente');
    const r = cagedShape(d.root, degs, tn, d.form, d.minFret ?? 1, win);
    out.notes = r.notes; out.kind = 'pos'; out.label = CAGED[d.form].nome;
  } else if (d.type === 'map') {
    let lo = d.lo, hi = d.hi, ns = mapShape(d.root, degs, tn, lo, hi);
    // afinações abertas: uma janela estreita pode não ter todas as notas; alarga até ter (no máximo 3 casas)
    const full = () => new Set(ns.map(n => n.midi % 12)).size === scaleSteps(degs).length;
    for (let k = 0; k < 3 && !d.strings && !full(); k++) { if (hi < MAX_FRET) hi++; else if (lo > 0) lo--; ns = mapShape(d.root, degs, tn, lo, hi); }
    if (d.strings) ns = ns.filter(n => d.strings.includes(n.s));
    out.notes = ns; out.kind = 'map'; out.label = `casas ${lo} a ${hi}` + (d.strings ? ` (cordas ${d.strings.map(s => 6 - s).join('-')})` : '');
  }
  out.map = degreeMap(d.root, degs);
  out.titulo = `${d.root === undefined ? '' : nomeNota(d.root)} ${escNome(d.esc)}`;
  return out;
}
// Maior distância (em casas) que um desenho de N notas por corda pode ter para continuar tocável
const NPS_SPAN = { 2: 5, 3: 7 };
function npsTooWide(ns, nps) { const fr = ns.map(n => n.f); return Math.max(...fr) - Math.min(...fr) > (NPS_SPAN[nps] || 7); }
const PT = { C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si' };
function nomeNota(n) { return n + ' (' + PT[n[0]] + (n.length > 1 ? (n[1] === '#' ? ' sustenido' : ' bemol') : '') + ')'; }

// ---------- Tabs ----------
function parseTab(str) {
  const toks = str.match(/\[[^\]]*\]|\||\S+/g) || [];
  return toks.map(t => {
    if (t === '|') return { bar: true };
    if (t[0] === '[') return { chord: t.slice(1, -1).trim().split(/\s+/).map(x => { const [n, f] = x.split(':'); return { s: 6 - +n, f }; }) };
    const [n, f] = t.split(':'); return { chord: [{ s: 6 - +n, f }] };
  });
}
function tabFromNotes(notes) { return notes.map(n => ({ chord: [{ s: n.s, f: String(n.f) }] })); }
function tabNotes(ev) { const out = []; ev.forEach(e => e.chord && e.chord.forEach(n => out.push(n))); return out; }
// Tab em blocos de colunas (cada coluna tem índice c, igual ao da linha do tempo do player)
function tabBlocks(ev, tuning, width = 64) {
  const names = cordaLabels(tuning);
  const blocks = []; let cur = null, len = 0;
  const open = () => { cur = { rows: [[], [], [], [], [], []], pm: [] }; len = 0; };
  const flush = () => { if (cur && len) blocks.push(cur); open(); };
  open();
  ev.forEach((e, c) => {
    if (e.bar) { cur.rows.forEach(r => r.push({ t: '|', c })); cur.pm.push({ t: ' ', c }); len++; return; }
    const cells = e.rest ? [] : e.chord.map(n => ({ s: n.s, f: n.t !== undefined ? String(n.t) : String(n.f).replace('m', ''), pm: /m/.test(n.f) || !!(n.x && n.x.pm) }));
    const w = Math.max(1, ...cells.map(n => n.f.length)) + 1 + (e.ed ? Math.min(6, Math.round((e.d || 1) / 2)) : 0);
    if (len + w > width) flush();
    for (let s = 0; s < 6; s++) { const n = cells.find(x => x.s === s); cur.rows[s].push({ t: ('-' + (n ? n.f : '')).padEnd(w, '-'), c }); }
    cur.pm.push({ t: (cells.some(x => x.pm) ? 'PM' : '').padEnd(w, ' ').slice(0, w), c });
    len += w;
  });
  flush();
  return { blocks, names };
}
function renderTabText(ev, tuning, width = 64) {
  const { blocks, names } = tabBlocks(ev, tuning, width);
  return blocks.map(b => {
    const lines = [5, 4, 3, 2, 1, 0].map(i => (names[i] + '   ').slice(0, 3) + '|' + b.rows[i].map(x => x.t).join('') + '|');
    const pm = b.pm.map(x => x.t).join('');
    return (pm.trim() ? '    ' + pm + '\n' : '') + lines.join('\n');
  }).join('\n\n');
}
// Verificação de uma tab contra uma escala
function tabCheck(ev, tuning, root, degs) {
  const steps = scaleSteps(degs), rp = notePc(root), bad = [];
  for (const n of tabNotes(ev)) for (const p of tabPitches([n], tuning)) {
    if (!steps.includes(((p.midi - rp) % 12 + 12) % 12)) bad.push(`${6 - p.s}:${p.f} (${midiName(p.midi)})`);
  }
  return bad;
}

// ---------- Acordes por nome ----------
function parseChord(name) {
  let n = name.split('/')[0];
  const m = /^([A-G][#b]?)(.*)$/.exec(n);
  let q = m[2].replace('(add9)', 'add9').replace('maj7', 'maj7');
  if (q === 'madd9' || q === 'add9' || q === '5add9' || CHORDS[q]) { /* ok */ } else if (q === 'm(add9)') q = 'madd9';
  if (!CHORDS[q]) throw new Error('acorde desconhecido ' + name);
  const root = m[1];
  const bass = name.includes('/') ? name.split('/')[1] : null;
  return { root, q, degs: CHORDS[q].g, bass };
}
function chordMidis(name, base = 48) {
  const c = parseChord(name);
  const rp = notePc(c.root);
  let r = base + ((rp - base % 12) + 12) % 12;
  const ms = c.degs.map(d => r + parseDeg(d).semi);
  if (c.bass) ms.unshift(base - 12 + ((notePc(c.bass) - base % 12) + 12) % 12);
  else ms.unshift(r - 12);
  return ms;
}
function voicingNotes(frets, tuning) {
  const t = TUNINGS[tuning].midi; const ns = [];
  frets.forEach((f, s) => { if (f !== 'x') ns.push({ s, f, midi: t[s] + f }); });
  return ns;
}
function findVoicing(afin, nome) { const v = VOICINGS[afin].find(v => v[0] === nome); return v && v[1]; }

// ---------- Quiz (gerado e conferido pelo código) ----------
const ROMAN = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
const QUAL = ['', 'm', 'm', '', '', 'm', 'dim'];
const FUNC = ['tônica', 'subdominante', 'tônica', 'subdominante', 'dominante', 'tônica', 'dominante'];
const MODE_OF = ['jônio', 'dórico', 'frígio', 'lídio', 'mixolídio', 'eólio', 'lócrio'];
function field(key) { return [0, 1, 2, 3, 4, 5, 6].map(i => spell(key, String(i + 1)) + QUAL[i]); }
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function quiz(spec, seed) {
  const r = rng(seed), qs = [];
  const tipos = spec.tipo === 'mix' ? ['campo', 'grau', 'funcao', 'tom', 'modo'] : [spec.tipo];
  for (let k = 0; k < 6; k++) {
    const tipo = tipos[k % tipos.length];
    const key = spec.tons[Math.floor(r() * spec.tons.length)];
    const f = field(key);
    const i = Math.floor(r() * 7);
    let q, ans, opts;
    if (tipo === 'campo') { q = `No campo harmônico de ${key} maior, qual é o acorde do grau ${ROMAN[i]}?`; ans = f[i]; opts = shuffle([...new Set([ans, ...shuffle(f.filter(x => x !== ans), r).slice(0, 2), spell(key, String(i + 1)) + (QUAL[i] === 'm' ? '' : 'm')])], r); }
    else if (tipo === 'grau') { q = `Em ${key} maior, que grau é o acorde ${f[i]}?`; ans = ROMAN[i]; opts = shuffle([ans, ...shuffle(ROMAN.filter(x => x !== ans), r).slice(0, 3)], r); }
    else if (tipo === 'funcao') { q = `Em ${key} maior, qual a função de ${f[i]} (${ROMAN[i]})?`; ans = FUNC[i]; opts = ['tônica', 'subdominante', 'dominante']; }
    else if (tipo === 'tom') {
      const pick = shuffle([0, 3, 4, 5, 1], r).slice(0, 4);
      const prog = pick.map(x => f[x]);
      q = `Os acordes ${prog.join(' – ')} pertencem a qual tom maior? (Se a música repousar em ${f[5]}, o tom é a relativa menor.)`;
      ans = key + ' maior';
      const others = ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'B'].filter(x => x !== key && !pick.every(p => field(x).includes(f[p])));
      opts = shuffle([ans, ...shuffle(others, r).slice(0, 3).map(x => x + ' maior')], r);
    } else if (tipo === 'modo') {
      q = `Em ${key} maior, sobre o acorde ${f[i]} (${ROMAN[i]}), qual modo usa só as notas do tom?`;
      ans = spell(key, String(i + 1)) + ' ' + MODE_OF[i];
      opts = shuffle([ans, ...shuffle([0, 1, 2, 3, 4, 5, 6].filter(x => x !== i), r).slice(0, 3).map(x => spell(key, String(i + 1)) + ' ' + MODE_OF[x])], r);
    }
    qs.push({ q, ans, opts });
  }
  return qs;
}

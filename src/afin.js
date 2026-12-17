// ===== Afinações: qualquer exercício em qualquer afinação (prontas ou personalizada). Puro (testável em Node). =====
// Regra: o exercício mantém as mesmas casas sempre que dá (como numa tab "afine ½ tom abaixo"),
// e o app mostra as notas que soam de verdade. Quando a afinação muda só algumas cordas, a tab é refeita pela altura.
Object.assign(SRC, {
  wikiTun: ['Wikipedia: lista de afinações de guitarra', 'https://en.wikipedia.org/wiki/List_of_guitar_tunings'],
  fenderTun: ['Fender: afinações de rock (Drop D, Open D, Open G, DADGAD, barítono)', 'https://www.fender.com/articles/how-to/tune-like-a-rock-star'],
  fenderOpenC: ['Fender: afinação Open C', 'https://www.fender.com/articles/how-to/open-c-tuning'],
  thomannTun: ['Thomann: 10 afinações alternativas (Drop C, Double drop D, Open E)', 'https://www.thomannmusic.com/blog/learn/10-alternate-tunings-you-should-try/'],
  fretjamDown: ['Fretjam: afinar ½ tom ou 1 tom abaixo mantém as formas', 'https://www.fretjam.com/half-step-whole-step-tuning.html'],
  gwTremonti: ['Guitar World: os 10 grandes momentos de Mark Tremonti', 'https://www.guitarworld.com/news/mark-tremontis-10-greatest-guitar-moments'],
  ugBlackbird: ['Ultimate Guitar (transcrição da comunidade): Blackbird', 'https://pt.ultimate-guitar.com/tab/alter-bridge/blackbird-tabs-595855'],
  ugRiseToday: ['Ultimate Guitar (transcrição da comunidade): Rise Today', 'https://pt.ultimate-guitar.com/tab/alter-bridge/rise-today-tabs-581314'],
  ugWishYouWell: ['Ultimate Guitar (transcrição da comunidade): Wish You Well', 'https://tabs.ultimate-guitar.com/tab/tremonti/wish-you-well-tabs-1192639'],
  ugIsolation: ['Ultimate Guitar (transcrição da comunidade): Isolation', 'https://pt.ultimate-guitar.com/tab/alter-bridge/isolation-tabs-985761'],
  sjHigh: ['Stringjoy: até onde dá para subir a afinação de uma corda', 'https://stringjoy.com/how-high-tune-guitar-string-breaks/'],
  daddDropC: ["D'Addario: guia do Drop C (cordas mais grossas para não ficarem frouxas)", 'https://www.daddario.com/blogs/guitar/the-complete-guitarists-guide-to-drop-c-tuning']
});
// Fontes de cada afinação pronta
const AFIN_SRC = {
  std: ['wikiTun'], ebStd: ['wikiTun', 'fretjamDown'], dStd: ['wikiTun', 'fretjamDown'], csStd: ['wikiTun'], cStd: ['wikiTun'], bStd: ['wikiTun', 'fenderTun'], aStd: ['fenderTun'],
  dropD: ['wikiTun', 'fenderTun'], dropCs: ['wikiTun'], dropC: ['wikiTun', 'thomannTun'], dropB: ['wikiTun'], dropA: ['wikiTun'], dropDD: ['wikiTun', 'thomannTun'],
  openD5: ['mrTunings', 'wikiTun'], openDb5: ['mrTunings'], openD: ['wikiTun', 'fenderTun'], openG: ['wikiTun', 'fenderTun'], openE: ['wikiTun', 'thomannTun'], openA: ['wikiTun'], openC: ['fenderOpenC'], dadgad: ['wikiTun', 'fenderTun']
};
// Afinações usadas por Mark Tremonti (Creed, Alter Bridge, Tremonti). Entrevista = fonte primária; UG = transcrição da comunidade.
const AFIN_TREMONTI = [
  { k: 'ebStd', musicas: 'Blackbird (Alter Bridge, parte do Tremonti)', src: ['ugBlackbird'] },
  { k: 'dropD', musicas: 'Torn (Creed), confirmado por ele em entrevista', src: ['mrTunings'] },
  { k: 'dropCs', musicas: 'Rise Today (Alter Bridge), Wish You Well (Tremonti)', src: ['ugRiseToday', 'ugWishYouWell'] },
  { k: 'dropC', musicas: 'Isolation (Alter Bridge)', src: ['ugIsolation'] },
  { k: 'openD5', musicas: 'Open Your Eyes e Faceless Man (Alter Bridge); a favorita dele, segundo a entrevista', src: ['mrTunings', 'gwTremonti'] },
  { k: 'openDb5', musicas: 'Ghost of Days Gone By e Cry of Achilles (Alter Bridge)', src: ['mrTunings', 'gwTremonti'] }
];
const AFIN_GRUPOS = [['pad', 'Padrão e afinadas abaixo'], ['drop', 'Drop'], ['open', 'Abertas e modais']];
const FLAT_NM = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const STD_MIDI = TUNINGS.std.midi;
// Limites do editor por corda (em semitons em relação à padrão) e avisos de tensão
const AFIN_MIN = -12, AFIN_MAX = 4;

const tMidi = (k) => TUNINGS[k].midi;
const afinExiste = (k) => !!(k && TUNINGS[k]);
function uniformDiff(a, b) { const d = b[0] - a[0]; return b.every((x, i) => x - a[i] === d) ? d : null; }
// As 5 cordas de cima têm os intervalos da padrão (vale para a família padrão e para as drop)
function upperStd(m) { return m[2] - m[1] === 5 && m[3] - m[2] === 5 && m[4] - m[3] === 4 && m[5] - m[4] === 5; }
function stdShape(m) { return m[1] - m[0] === 5 && upperStd(m); }
// Altura de referência: quanto a afinação está abaixo (−) ou acima (+) da padrão, olhando as cordas 5 a 1
function afinOff(m) {
  if (upperStd(m)) return m[5] - 64;
  const cnt = new Map();
  for (let s = 1; s < 6; s++) { const d = m[s] - STD_MIDI[s]; cnt.set(d, (cnt.get(d) || 0) + 1); }
  return [...cnt.entries()].sort((x, y) => y[1] - x[1] || Math.abs(x[0]) - Math.abs(y[0]) || x[0] - y[0])[0][0];
}
// Quanto a mesma casa soa mais alto (+) ou mais baixo (−) ao passar de k0 para k1
function afinDelta(k0, k1) {
  const a = tMidi(k0), b = tMidi(k1), u = uniformDiff(a, b);
  return u !== null ? u : afinOff(b) - afinOff(a);
}
function cordaNomes(m) { const fl = afinOff(m) < 0; return m.map(x => (fl ? FLAT_NM : SHARP)[mod12(x)]); }
// Nome curto, sem o parêntese (para frases)
function afNm(k) { return TUNINGS[k].curto.replace(/ \(.*\)$/, ''); }
function cordaLabels(k) { const t = TUNINGS[k]; return t.cordas || cordaNomes(t.midi); }
const TOM_TXT = ['', '½ tom', '1 tom', '1 tom e ½', '2 tons', '2 tons e ½', '3 tons', '3 tons e ½', '4 tons', '4 tons e ½', '5 tons', '5 tons e ½', '1 oitava'];
const semiTxt = (n) => TOM_TXT[Math.abs(n)] || `${Math.abs(n)} semitons`;
function deltaTxt(d) { return d === 0 ? 'na mesma altura' : `${semiTxt(d)} ${d < 0 ? 'abaixo' : 'acima'}`; }
// Acha a afinação pronta com estas alturas ou registra uma derivada (ex.: Drop D 2 tons abaixo)
function afinKeyFor(m, base) {
  const j = m.join();
  for (const [k, t] of Object.entries(TUNINGS)) if (k !== 'custom' && t.midi.join() === j) return k;
  const k = 'x' + m.join('.');
  if (!TUNINGS[k]) { const c = cordaNomes(m); TUNINGS[k] = { g: 'der', curto: base || 'Derivada', cordas: c, midi: m.slice(), nome: `${base || 'Derivada'} (${c.join(' ')})` }; }
  return k;
}
// Afinação personalizada (editor corda por corda)
function setCustomTuning(m) {
  if (!m || m.length !== 6 || m.some(x => typeof x !== 'number' || !isFinite(x))) { delete TUNINGS.custom; return false; }
  const c = cordaNomes(m);
  TUNINGS.custom = { g: 'pers', curto: 'Personalizada', cordas: c, midi: m.slice(), nome: `Personalizada (${c.join(' ')})` };
  return true;
}
// Afinação em que o exercício é tocado, sem escolha manual:
// exercício em padrão → a sua afinação; exercício em drop/aberta → a mesma afinação levada à altura da sua (Drop D numa guitarra em Eb = Drop Db)
function afinAuto(k0, u) {
  if (!afinExiste(u) || k0 === u) return afinExiste(u) ? u : k0;
  const a = tMidi(k0), b = tMidi(u);
  if (stdShape(a) || !upperStd(b)) return u;
  const off = afinOff(b) - afinOff(a);
  if (off === 0) return k0;
  return afinKeyFor(a.map(x => x + off), `${TUNINGS[k0].curto} ${deltaTxt(off)}`);
}
// Cordas que mudam de uma afinação para outra
function afinMudancas(from, to) {
  const a = tMidi(from), b = tMidi(to), la = cordaLabels(from), lb = cordaLabels(to);
  return a.map((m, s) => m === b[s] ? null : { s, de: la[s], para: lb[s], d: b[s] - m }).filter(Boolean);
}

// ---------- Tabs em outra afinação ----------
const tokNums = (f) => (String(f).match(/\d+/g) || []).map(Number);
function physMax(f, delta) { const ns = tokNums(String(f).replace(/b\d+/g, '')); return ns.length ? Math.max(...ns) + delta : -Infinity; }
// Reescreve a tab de k0 em k1 com as notas soando d semitons acima (d < 0: abaixo).
// Cada nota fica na mesma corda quando cabe; senão vai para a corda mais próxima onde caiba. null = não cabe.
function retab(evs, k0, k1, d) {
  const a = tMidi(k0), b = tMidi(k1);
  let moved = 0, prev = null;
  const out = [];
  for (const e of evs) {
    if (!e.chord) { out.push(e); continue; }
    const notes = e.chord;
    let best = null;
    const go = (i, used, acc, cost) => {
      if (best && cost >= best.cost) return;
      if (i === notes.length) { best = { cost, acc: acc.slice() }; return; }
      const n = notes[i], nums = tokNums(n.f);
      if (!nums.length) { if (used & (1 << n.s)) go(i + 1, used, acc, cost); else { acc.push({ s: n.s, f: n.f, mv: false }); go(i + 1, used | (1 << n.s), acc, cost); acc.pop(); } return; }
      for (let s2 = 0; s2 < b.length; s2++) {
        if (used & (1 << s2)) continue;
        const delta = a[n.s] + d - b[s2];
        if (Math.min(...nums) + delta < 0 || physMax(n.f, delta) > MAX_FRET) continue;
        const c = (s2 === n.s ? 0 : 6 + 2 * Math.abs(s2 - n.s)) + (delta ? 1 : 0) + (prev === null ? 0 : 0.25 * Math.abs(nums[0] + delta - prev));
        acc.push({ s: s2, f: String(n.f).replace(/\d+/g, x => String(+x + delta)), mv: s2 !== n.s || delta !== 0 });
        go(i + 1, used | (1 << s2), acc, cost + c); acc.pop();
      }
    };
    go(0, 0, [], 0);
    if (!best) return null;
    const ch = best.acc.map(x => { if (x.mv) moved++; return { s: x.s, f: x.f }; });
    const fr = ch.map(x => tokNums(x.f)[0]).filter(x => x !== undefined);
    if (fr.length) prev = Math.min(...fr);
    out.push({ chord: ch });
  }
  return { evs: out, moved };
}
// Tab adaptada: mantém as casas quando dá; se a nota mais grave não existe na afinação nova, sobe o mínimo necessário
function adaptTab(evs, k0, k1) {
  const d0 = afinDelta(k0, k1);
  for (let j = 0; j <= 11; j++) for (const sg of j ? [1, -1] : [1]) {
    const d = d0 + sg * j, r = retab(evs, k0, k1, d);
    if (r) return { evs: r.evs, moved: r.moved, d, d0 };
  }
  return null;
}

// ---------- Acordes em outra afinação ----------
// Gera uma digitação do acorde na afinação k, parecida com a original (mesma corda do baixo, mesmo número de cordas, mesma região)
const VOI_CACHE = new Map();
function genVoicing(name, k, ref) {
  const key = name + '|' + k + '|' + (ref ? ref.bass + ':' + ref.low + ':' + ref.n : '');
  if (VOI_CACHE.has(key)) return VOI_CACHE.get(key);
  const c = parseChord(name), t = tMidi(k), rp = notePc(c.root);
  const pcs = new Set(c.degs.map(g => mod12(rp + parseDeg(g).semi)));
  const opt5 = c.degs.length >= 4 ? mod12(rp + 7) : -1; // em acordes de 4 notas a 5ª pode faltar
  const need = [...pcs].filter(p => p !== opt5), bassPc = notePc(c.bass || c.root);
  const tb = ref ? ref.bass : 45, tl = ref ? ref.low : 0, tn = ref ? ref.n : 4, power = c.q === '5' || c.q === '5add9';
  let best = null;
  for (let sL = 0; sL <= 3; sL++) for (let fL = 0; fL <= MAX_FRET; fL++) {
    if (mod12(t[sL] + fL) !== bassPc) continue;
    const bassM = t[sL] + fL;
    const wins = fL === 0 ? [1, 2, 3, 4, 5] : [Math.max(1, fL - 3), Math.max(1, fL - 2), Math.max(1, fL - 1), fL].filter((x, i, A) => A.indexOf(x) === i);
    for (const w of wins) {
      const fr = Array(6).fill('x'); fr[sL] = fL;
      const rec = (s) => {
        if (s === 6) {
          const snd = fr.map((f, i) => f === 'x' ? null : { i, f, m: t[i] + f }).filter(Boolean);
          if (snd.length < (power ? 2 : 3)) return;
          if (snd.some(x => x.m < bassM)) return;
          const got = new Set(snd.map(x => mod12(x.m)));
          if (!need.every(p => got.has(p))) return;
          const pr = snd.filter(x => x.f > 0).map(x => x.f), mn = pr.length ? Math.min(...pr) : 0;
          if (pr.length && Math.max(...pr) - mn > 3) return;
          const fingers = pr.length > 4 ? pr.filter(f => f > mn).length + 1 : pr.length;
          if (fingers > 4) return;
          const last = snd[snd.length - 1].i, gaps = fr.slice(sL, last + 1).filter(f => f === 'x').length;
          if (gaps > 1) return;
          const avg = pr.length ? pr.reduce((x, y) => x + y, 0) / pr.length : 0;
          const openHigh = mn >= 5 && snd.some(x => x.f === 0) ? 2 : 0; // corda solta junto de casas altas é desenho desconfortável
          const cost = openHigh + Math.abs(bassM - tb) * 1.2 + Math.abs(sL - tl) * 3 + Math.abs(snd.length - tn) * 2 + gaps * 4 + fingers * 0.5 + avg * 0.1 + (got.has(opt5) || opt5 < 0 ? 0 : 1.5);
          if (!best || cost < best.cost) best = { cost, fr: fr.slice() };
          return;
        }
        rec(s + 1); // abafada
        for (let f = 0; f <= MAX_FRET; f = f === 0 ? w : f + 1) {
          if (f > w + 3) break;
          if (pcs.has(mod12(t[s] + f))) { fr[s] = f; rec(s + 1); fr[s] = 'x'; }
        }
      };
      rec(sL + 1);
    }
  }
  const out = best ? best.fr : null;
  VOI_CACHE.set(key, out);
  return out;
}
// Referência de uma digitação original (para a nova ficar parecida)
function voiRef(fr, k, d = 0) { const t = tMidi(k), ss = fr.map((f, s) => f === 'x' ? null : s).filter(s => s !== null); return { bass: Math.min(...ss.map(s => t[s] + fr[s])) + d, low: ss[0], n: ss.length }; }

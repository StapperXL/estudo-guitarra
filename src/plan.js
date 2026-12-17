// ===== Calendário: 10 módulos, 34 semanas, 5 sessões por semana =====
const SEQ_INFO = {
  ascdesc: { nome: 'sobe e desce', bpm: [70, 112], sub: 'colcheias' },
  seq3: { nome: 'sequência de 3', bpm: [60, 100], sub: 'tercinas' },
  seq4: { nome: 'sequência de 4', bpm: [56, 96], sub: 'semicolcheias' },
  thirds: { nome: 'em terças', bpm: [66, 108], sub: 'colcheias' },
  six: { nome: 'grupos de 6', bpm: [50, 88], sub: 'sextinas' },
  desc4: { nome: 'descendo em 4', bpm: [56, 96], sub: 'semicolcheias' }
};
const MODS = [
  { n: 1, nome: 'Pentatônica menor e maior nos 5 desenhos', sem: 4 },
  { n: 2, nome: 'Escala blues e notas de passagem', sem: 2 },
  { n: 3, nome: 'Escala maior e os 7 modos (CAGED e 3NPS)', sem: 6 },
  { n: 4, nome: 'Menor harmônica e menor melódica', sem: 3 },
  { n: 5, nome: 'Arpejos: tríades e tétrades', sem: 4 },
  { n: 6, nome: 'Técnica: palhetada, legato, bends, sweep, tapping', sem: 4 },
  { n: 7, nome: 'Ritmo: subdivisões, power chords, Drop D, add9/sus', sem: 3 },
  { n: 8, nome: 'Teoria aplicada: campo harmônico e funções', sem: 3 },
  { n: 9, nome: 'Ouvido: intervalos e riffs', sem: 2 },
  { n: 10, nome: 'Composição de solos', sem: 3 }
];

const I = (tom, esc, bpm, estilo, prog) => ({ tom, esc, bpm, estilo, prog });
const sc = (root, esc, type, extra, seq) => ({ kind: 'scale', diag: Object.assign({ type, root, esc }, extra), seq });

function buildPlan() {
  const weeks = [];
  const add = (mod, titulo, days) => weeks.push({ mod, titulo, days });

  // ---- Módulo 1: Pentatônica (4 semanas)
  const pentW = (root, esc, sa, sb, root2, licks, th, imp, tituloSem) => [
    { titulo: `Desenho ${sa + 1} em ${root}`, main: sc(root, esc, 'nps', { start: sa, nps: 2 }, 'ascdesc'), apply: licks[0], teoria: th[0], impro: imp[0] },
    { titulo: `Desenho ${sb + 1} em ${root}`, main: sc(root, esc, 'nps', { start: sb, nps: 2 }, 'ascdesc'), apply: licks[1], teoria: th[1], impro: imp[1] },
    { titulo: `Desenho ${sa + 1} em sequência de 3 (${root2})`, main: sc(root2, esc, 'nps', { start: sa, nps: 2 }, 'seq3'), apply: licks[0], teoria: th[2], impro: imp[2] },
    { titulo: `Desenho ${sb + 1} em sequência de 4 (${root2})`, main: sc(root2, esc, 'nps', { start: sb, nps: 2 }, 'seq4'), apply: licks[1], teoria: th[3], impro: imp[3] },
    { titulo: `Ligando os desenhos ${sa + 1} e ${sb + 1}`, main: sc(root, esc, 'link', { a: sa, b: sb, nps: 2 }, 'six'), apply: licks[2] || licks[0], teoria: 'rev', impro: imp[4], revisao: true }
  ];
  add(1, 'Pentatônica menor: desenhos 1 e 2', pentW('A', 'minPent', 0, 1, 'E', ['L1', 'L2', 'L18'], ['pent1', 'pent4', 'pent3', 'pent2'], [
    I('Am', 'minPent', 80, 'hard rock', ['Am', 'G', 'F', 'G']), I('Am', 'minPent', 85, 'rock', ['Am', 'C', 'G', 'D']), I('Em', 'minPent', 90, 'hard rock', ['Em', 'D', 'C', 'D']), I('Em', 'minPent', 75, 'balada rock', ['Em', 'C', 'G', 'D']), I('Am', 'minPent', 90, 'hard rock', ['Am', 'F', 'G', 'Am'])]));
  add(1, 'Pentatônica menor: desenhos 3 e 4', pentW('A', 'minPent', 2, 3, 'G', ['L2', 'L1', 'L4'], ['pent3', 'pent4', 'pent1', 'pent2'], [
    I('Am', 'minPent', 85, 'rock', ['Am', 'G', 'Am', 'G']), I('Am', 'minPent', 95, 'hard rock', ['Am', 'F', 'C', 'G']), I('Gm', 'minPent', 90, 'rock', ['Gm', 'F', 'Eb', 'F']), I('Gm', 'minPent', 70, 'balada rock', ['Gm', 'Eb', 'Bb', 'F']), I('Am', 'minPent', 100, 'hard rock', ['Am', 'G', 'F', 'E'])]));
  add(1, 'Pentatônica menor: desenho 5 e o braço inteiro', [
    { titulo: 'Desenho 5 em A', main: sc('A', 'minPent', 'nps', { start: 4, nps: 2, minFret: 13 }, 'ascdesc'), apply: 'L4', teoria: 'pent3', impro: I('Am', 'minPent', 85, 'rock', ['Am', 'G', 'F', 'G']) },
    { titulo: 'Desenhos 4 e 5 ligados', main: sc('A', 'minPent', 'link', { a: 3, b: 4, nps: 2 }, 'ascdesc'), apply: 'L2', teoria: 'pent4', impro: I('Am', 'minPent', 90, 'hard rock', ['Am', 'C', 'D', 'F']) },
    { titulo: 'Os 5 desenhos em Mi menor', main: sc('E', 'minPent', 'map', { lo: 0, hi: 15 }, null), apply: 'L4', teoria: 'pent3', impro: I('Em', 'minPent', 95, 'hard rock', ['Em', 'G', 'D', 'A']) },
    { titulo: 'Desenho 5 em sequência de 3 (D)', main: sc('D', 'minPent', 'nps', { start: 4, nps: 2 }, 'seq3'), apply: 'L1', teoria: 'pent1', impro: I('Dm', 'minPent', 90, 'rock', ['Dm', 'C', 'Bb', 'C']) },
    { titulo: 'Braço inteiro em Lá menor', main: sc('A', 'minPent', 'map', { lo: 0, hi: 17 }, null), apply: 'L18', teoria: 'rev', impro: I('Am', 'minPent', 100, 'hard rock', ['Am', 'G', 'F', 'G']), revisao: true }
  ]);
  add(1, 'Pentatônica maior', [
    { titulo: 'Pentatônica maior de Dó, desenho 1', main: sc('C', 'majPent', 'nps', { start: 0, nps: 2 }, 'ascdesc'), apply: 'L5', teoria: 'pent5', impro: I('C', 'majPent', 90, 'rock', ['C', 'F', 'G', 'C']) },
    { titulo: 'Sol maior pentatônica, desenho 4 (casas 9 a 12)', main: sc('G', 'majPent', 'nps', { start: 3, nps: 2, minFret: 9 }, 'ascdesc'), apply: 'L6', teoria: 'pent2', impro: I('G', 'majPent', 95, 'southern rock', ['G', 'C', 'D', 'G']) },
    { titulo: 'Pentatônica maior de Ré, sequência de 3', main: sc('D', 'majPent', 'nps', { start: 0, nps: 2 }, 'seq3'), apply: 'L6', teoria: 'pent5', impro: I('D', 'majPent', 100, 'rock', ['D', 'G', 'A', 'D']) },
    { titulo: 'Maior x menor sobre o mesmo acorde', main: sc('A', 'majPent', 'nps', { start: 0, nps: 2 }, 'thirds'), apply: 'L5', teoria: 'pent5', impro: I('A', 'majPent', 90, 'blues-rock', ['A', 'D', 'A', 'E']) },
    { titulo: 'Braço inteiro em Sol maior pentatônica', main: sc('G', 'majPent', 'map', { lo: 0, hi: 15 }, null), apply: 'L6', teoria: 'rev', impro: I('G', 'majPent', 100, 'rock', ['G', 'D', 'Em', 'C']), revisao: true }
  ]);

  // ---- Módulo 2: Blues (2 semanas)
  add(2, 'Escala blues', [
    { titulo: 'Escala blues de Lá, desenho 1', main: sc('A', 'blues', 'box', { start: 0 }, 'ascdesc'), apply: 'L7', teoria: 'blues1', impro: I('Am', 'blues', 80, 'blues-rock shuffle', ['Am', 'Dm', 'Am', 'E']) },
    { titulo: 'Escala blues de Lá, desenho 2', main: sc('A', 'blues', 'box', { start: 1 }, 'ascdesc'), apply: 'L7', teoria: 'blues1', impro: I('Am', 'blues', 85, 'hard rock', ['Am', 'G', 'D', 'Am']) },
    { titulo: 'Escala blues de Mi, desenho 1', main: sc('E', 'blues', 'box', { start: 0, minFret: 11 }, 'seq3'), apply: 'L4', teoria: 'blues2', impro: I('Em', 'blues', 90, 'hard rock', ['Em', 'G', 'A', 'Em']) },
    { titulo: 'Escala blues de Si, desenho 1', main: sc('B', 'blues', 'box', { start: 0 }, 'ascdesc'), apply: 'L7', teoria: 'blues2', impro: I('Bm', 'blues', 90, 'rock', ['Bm', 'A', 'G', 'A']) },
    { titulo: 'Blues de Lá no braço inteiro', main: sc('A', 'blues', 'map', { lo: 0, hi: 17 }, null), apply: 'L7', teoria: 'rev', impro: I('Am', 'blues', 95, 'hard rock', ['Am', 'C', 'D', 'Am']), revisao: true }
  ]);
  add(2, 'Notas de passagem e mistura maior/menor', [
    { titulo: 'Escala blues maior de Lá', main: sc('A', 'majBlues', 'box', { start: 0, base: 'majPent' }, 'ascdesc'), apply: 'L8', teoria: 'blues3', impro: I('A7', 'mixBlues', 90, 'blues-rock', ['A7', 'D7', 'A7', 'E7']) },
    { titulo: 'b3 → 3 sobre A7', main: sc('A', 'mixBlues', 'map', { lo: 4, hi: 8 }, null), apply: 'L8', teoria: 'blues3', impro: I('A7', 'mixBlues', 95, 'shuffle', ['A7', 'A7', 'D7', 'E7']) },
    { titulo: 'Notas de passagem cromáticas', main: sc('E', 'blues', 'box', { start: 1, minFret: 11 }, 'ascdesc'), apply: 'L7', teoria: 'blues2', impro: I('Em', 'blues', 100, 'hard rock', ['Em', 'D', 'A', 'Em']) },
    { titulo: 'Mistura em Mi: E7', main: sc('E', 'mixBlues', 'map', { lo: 11, hi: 15 }, null), apply: 'L8', teoria: 'blues3', impro: I('E7', 'mixBlues', 100, 'blues-rock', ['E7', 'A7', 'E7', 'B7']) },
    { titulo: 'Revisão: blues + pentatônica', main: sc('A', 'blues', 'link', { a: 0, b: 1, nps: 2, base: 'minPent' }, 'six'), apply: 'L18', teoria: 'rev', impro: I('Am', 'blues', 100, 'hard rock', ['Am', 'G', 'F', 'E']), revisao: true }
  ]);

  // ---- Módulo 3: Maior e modos (6 semanas)
  const cagedDay = (root, form, seq, apply, th, imp) => ({ titulo: `${root} maior: ${form === '3' ? '' : 'forma de ' + form}`, main: sc(root, 'ionian', 'caged', { form }, seq), apply, teoria: th, impro: imp });
  add(3, 'Escala maior: CAGED E, A e D', [
    cagedDay('G', 'E', 'ascdesc', 'L5', 'maj1', I('G', 'ionian', 90, 'pop rock', ['G', 'C', 'D', 'G'])),
    cagedDay('C', 'A', 'ascdesc', 'L5', 'maj2', I('C', 'ionian', 90, 'rock', ['C', 'Am', 'F', 'G'])),
    cagedDay('C', 'D', 'ascdesc', 'L17', 'maj2', I('C', 'ionian', 85, 'balada', ['C', 'G', 'Am', 'F'])),
    cagedDay('A', 'E', 'seq3', 'L17', 'maj1', I('A', 'ionian', 95, 'rock', ['A', 'D', 'E', 'A'])),
    { titulo: 'Revisão: formas E, A e D', main: sc('G', 'ionian', 'caged', { form: 'A' }, 'thirds'), apply: 'L17', teoria: 'rev', impro: I('G', 'ionian', 95, 'rock', ['G', 'Em', 'C', 'D']), revisao: true }
  ]);
  add(3, 'Escala maior: CAGED C e G, braço inteiro', [
    cagedDay('C', 'C', 'ascdesc', 'L17', 'maj2', I('C', 'ionian', 90, 'rock', ['C', 'F', 'G', 'C'])),
    cagedDay('C', 'G', 'ascdesc', 'L17', 'maj2', I('C', 'ionian', 90, 'pop rock', ['C', 'G', 'Am', 'F'])),
    cagedDay('D', 'C', 'seq3', 'L5', 'maj4', I('D', 'ionian', 95, 'rock', ['D', 'A', 'Bm', 'G'])),
    cagedDay('D', 'G', 'seq3', 'L5', 'maj4', I('D', 'ionian', 95, 'rock', ['D', 'G', 'A', 'D'])),
    { titulo: 'Sol maior no braço inteiro', main: sc('G', 'ionian', 'map', { lo: 0, hi: 15 }, null), apply: 'L17', teoria: 'rev', impro: I('G', 'ionian', 100, 'rock', ['G', 'D', 'Em', 'C']), revisao: true }
  ]);
  const npsDay = (root, esc, start, seq, apply, th, imp, titulo) => ({ titulo: titulo || `${root} ${C.SCALES[esc].nome}, padrão 3NPS ${start + 1}`, main: sc(root, esc, 'nps', { start, nps: 3 }, seq), apply, teoria: th, impro: imp });
  add(3, '3 notas por corda: padrões 1 a 3', [
    npsDay('G', 'ionian', 0, 'ascdesc', 'L17', 'maj3', I('G', 'ionian', 90, 'rock', ['G', 'C', 'D', 'G'])),
    npsDay('G', 'ionian', 1, 'ascdesc', 'L17', 'maj3', I('G', 'ionian', 90, 'rock', ['Em', 'C', 'G', 'D'])),
    npsDay('G', 'ionian', 2, 'ascdesc', 'L5', 'maj4', I('G', 'ionian', 95, 'rock', ['G', 'D', 'C', 'D'])),
    npsDay('A', 'ionian', 0, 'seq4', 'L17', 'maj3', I('A', 'ionian', 100, 'hard rock', ['A', 'E', 'F#m', 'D'])),
    { titulo: 'Revisão: padrões 1 a 3', main: sc('G', 'ionian', 'nps', { start: 1, nps: 3 }, 'seq3'), apply: 'L17', teoria: 'rev', impro: I('G', 'ionian', 100, 'rock', ['G', 'Em', 'C', 'D']), revisao: true }
  ]);
  add(3, '3 notas por corda: padrões 4 a 7', [
    npsDay('G', 'ionian', 3, 'ascdesc', 'L5', 'maj3', I('G', 'ionian', 90, 'rock', ['G', 'C', 'D', 'G'])),
    npsDay('G', 'ionian', 4, 'ascdesc', 'L5', 'maj3', I('G', 'ionian', 95, 'rock', ['C', 'G', 'D', 'Em'])),
    npsDay('G', 'ionian', 5, 'ascdesc', 'L17', 'maj4', I('G', 'ionian', 95, 'rock', ['G', 'Bm', 'C', 'D'])),
    npsDay('G', 'ionian', 6, 'ascdesc', 'L17', 'maj4', I('G', 'ionian', 100, 'rock', ['Em', 'D', 'C', 'G'])),
    { titulo: 'Revisão: os 7 padrões', main: sc('G', 'ionian', 'nps', { start: 4, nps: 3 }, 'seq4'), apply: 'L17', teoria: 'rev', impro: I('G', 'ionian', 105, 'hard rock', ['G', 'D', 'Em', 'C']), revisao: true }
  ]);
  add(3, 'Modos: dórico, mixolídio e lídio', [
    npsDay('E', 'dorian', 0, 'ascdesc', 'L10', 'mode1', I('Em7', 'dorian', 90, 'rock groove (vamp)', ['Em7', 'A', 'Em7', 'A']), 'Mi dórico (3NPS a partir da tônica)'),
    npsDay('A', 'mixolydian', 0, 'ascdesc', 'L11', 'mode3', I('A', 'mixolydian', 100, 'rock', ['A', 'G', 'D', 'A']), 'Lá mixolídio (3NPS a partir da tônica)'),
    npsDay('E', 'lydian', 0, 'ascdesc', 'L12', 'mode3', I('E', 'lydian', 80, 'vamp atmosférico', ['E', 'F#/E', 'E', 'F#/E']), 'Mi lídio (3NPS a partir da tônica)'),
    npsDay('D', 'dorian', 0, 'seq3', 'L10', 'mode2', I('Dm7', 'dorian', 95, 'rock groove (vamp)', ['Dm7', 'G', 'Dm7', 'G']), 'Ré dórico em sequência de 3'),
    { titulo: 'Comparação: Mi eólio x Mi dórico', main: sc('E', 'dorian', 'map', { lo: 0, hi: 12 }, null), apply: 'L10', teoria: 'mode2', impro: I('Em', 'dorian', 95, 'rock', ['Em', 'A', 'Em', 'D']), revisao: true }
  ]);
  add(3, 'Modos: frígio, eólio e lócrio', [
    npsDay('E', 'phrygian', 0, 'ascdesc', 'L13', 'mode3', I('Em', 'phrygian', 100, 'metal', ['Em', 'F', 'Em', 'F']), 'Mi frígio (3NPS a partir da tônica)'),
    npsDay('A', 'aeolian', 0, 'ascdesc', 'L1', 'mode2', I('Am', 'aeolian', 90, 'hard rock', ['Am', 'F', 'G', 'Am']), 'Lá eólio (3NPS a partir da tônica)'),
    npsDay('B', 'locrian', 0, 'ascdesc', 'L13', 'mode3', I('Bm7b5', 'locrian', 70, 'vamp sombrio', ['Bm7b5', 'C', 'Bm7b5', 'C']), 'Si lócrio (3NPS a partir da tônica)'),
    npsDay('C#', 'phrygian', 0, 'seq3', 'L13', 'mode4', I('C#m', 'phrygian', 100, 'metal', ['C#m', 'D', 'C#m', 'D']), 'Dó# frígio em sequência de 3'),
    { titulo: 'Os 7 modos sobre um drone de Mi', main: sc('E', 'aeolian', 'map', { lo: 0, hi: 12 }, null), apply: 'L13', teoria: 'mode4', impro: I('Em', 'aeolian', 95, 'hard rock', ['Em', 'C', 'D', 'Em']), revisao: true }
  ]);

  // ---- Módulo 4: Menor harmônica e melódica (3 semanas)
  add(4, 'Menor harmônica', [
    npsDay('A', 'harmMinor', 0, 'ascdesc', 'L14', 'hm1', I('Am', 'harmMinor', 85, 'rock neoclássico', ['Am', 'Dm', 'E7', 'Am']), 'Lá menor harmônica, padrão 1'),
    npsDay('A', 'harmMinor', 4, 'ascdesc', 'L14', 'hm4', I('Am', 'harmMinor', 85, 'hard rock', ['Am', 'F', 'Dm', 'E7']), 'Lá menor harmônica, padrão 5'),
    npsDay('E', 'harmMinor', 0, 'seq3', 'L14', 'hm1', I('Em', 'harmMinor', 95, 'metal', ['Em', 'C', 'Am', 'B7']), 'Mi menor harmônica em sequência de 3'),
    npsDay('D', 'harmMinor', 0, 'ascdesc', 'L14', 'hm4', I('Dm', 'harmMinor', 90, 'hard rock', ['Dm', 'Bb', 'Gm', 'A7']), 'Ré menor harmônica, padrão 1'),
    { titulo: 'Lá menor harmônica no braço', main: sc('A', 'harmMinor', 'map', { lo: 0, hi: 15 }, null), apply: 'L14', teoria: 'rev', impro: I('Am', 'harmMinor', 100, 'metal', ['Am', 'E7', 'Am', 'E7']), revisao: true }
  ]);
  add(4, 'Frígio dominante no metal', [
    npsDay('E', 'phrygDom', 0, 'ascdesc', 'L15', 'hm2', I('E', 'phrygDom', 100, 'metal', ['E', 'F', 'E', 'Dm']), 'Mi frígio dominante (3NPS)'),
    { titulo: 'Pedal na corda solta', main: sc('E', 'phrygDom', 'map', { lo: 0, hi: 7 }, null), apply: 'L15', teoria: 'hm2', impro: I('E', 'phrygDom', 110, 'metal', ['E', 'F', 'G', 'F']) },
    npsDay('A', 'phrygDom', 0, 'seq3', 'L15', 'hm2', I('A', 'phrygDom', 100, 'metal', ['A', 'Bb', 'A', 'Gm']), 'Lá frígio dominante em sequência de 3'),
    npsDay('B', 'phrygDom', 0, 'ascdesc', 'L14', 'hm4', I('Em', 'harmMinor', 100, 'hard rock', ['Em', 'Am', 'B7', 'Em']), 'Si frígio dominante (sobre o B7 de Mi menor)'),
    { titulo: 'Revisão: menor harmônica e frígio dominante', main: sc('E', 'phrygDom', 'nps', { start: 0, nps: 3 }, 'seq4'), apply: 'L15', teoria: 'rev', impro: I('E', 'phrygDom', 115, 'metal', ['E', 'F', 'E', 'F']), revisao: true }
  ]);
  add(4, 'Menor melódica', [
    npsDay('A', 'melMinor', 0, 'ascdesc', 'L16', 'hm3', I('Am6', 'melMinor', 80, 'groove', ['Am6', 'Am6', 'E7', 'Am6']), 'Lá menor melódica, padrão 1'),
    npsDay('A', 'melMinor', 2, 'ascdesc', 'L16', 'hm3', I('AmMaj7', 'melMinor', 80, 'balada', ['AmMaj7', 'Am6', 'AmMaj7', 'E7'])),
    npsDay('E', 'melMinor', 0, 'seq3', 'L16', 'hm4', I('Em6', 'melMinor', 85, 'groove', ['Em6', 'A7', 'Em6', 'A7']), 'Mi menor melódica em sequência de 3'),
    { titulo: 'Natural x harmônica x melódica', main: sc('A', 'melMinor', 'map', { lo: 3, hi: 10 }, null), apply: 'L14', teoria: 'hm4', impro: I('Am', 'aeolian', 90, 'hard rock', ['Am', 'G', 'F', 'E7']) },
    { titulo: 'Revisão do módulo 4', main: sc('A', 'harmMinor', 'nps', { start: 2, nps: 3 }, 'seq3'), apply: 'L16', teoria: 'rev', impro: I('Am', 'harmMinor', 100, 'metal', ['Am', 'F', 'Dm', 'E7']), revisao: true }
  ]);

  // ---- Módulo 5: Arpejos (4 semanas)
  const arpDay = (root, chord, form, seq, apply, th, imp, titulo) => ({ titulo: titulo || `Arpejo de ${root}${chord}: forma de ${form}`, main: { kind: 'scale', diag: { type: 'caged', root, esc: 'chord:' + chord, form }, seq }, apply, teoria: th, impro: imp });
  add(5, 'Tríades maiores e menores (CAGED)', [
    arpDay('C', '', 'E', 'ascdesc', 'L17', 'arp1', I('C', 'ionian', 85, 'rock', ['C', 'F', 'G', 'C'])),
    arpDay('C', '', 'A', 'ascdesc', 'L17', 'arp1', I('C', 'ionian', 85, 'rock', ['C', 'Am', 'F', 'G'])),
    arpDay('A', 'm', 'E', 'ascdesc', 'L17', 'arp1', I('Am', 'aeolian', 85, 'hard rock', ['Am', 'F', 'C', 'G'])),
    arpDay('A', 'm', 'A', 'ascdesc', 'L17', 'arp4', I('Am', 'aeolian', 90, 'hard rock', ['Am', 'Dm', 'Am', 'E'])),
    { titulo: 'Revisão: tríades', main: { kind: 'scale', diag: { type: 'caged', root: 'G', esc: 'chord:', form: 'G' }, seq: 'ascdesc' }, apply: 'L17', teoria: 'rev', impro: I('G', 'ionian', 95, 'rock', ['G', 'C', 'D', 'G']), revisao: true }
  ]);
  const triDay = (root, chord, set, titulo, imp, th) => ({ titulo, main: { kind: 'scale', diag: { type: 'map', root, esc: 'chord:' + chord, lo: 0, hi: 15, strings: set } }, apply: 'L17', teoria: th, impro: imp });
  add(5, 'Tríades em 3 cordas e inversões', [
    triDay('G', '', [3, 4, 5], 'Sol maior nas cordas 3-2-1 (todas as inversões)', I('G', 'ionian', 85, 'rock', ['G', 'C', 'D', 'G']), 'arp2'),
    triDay('E', 'm', [3, 4, 5], 'Mi menor nas cordas 3-2-1', I('Em', 'aeolian', 85, 'rock', ['Em', 'C', 'G', 'D']), 'arp2'),
    triDay('D', '', [2, 3, 4], 'Ré maior nas cordas 4-3-2', I('D', 'ionian', 90, 'rock', ['D', 'G', 'A', 'D']), 'arp2'),
    triDay('B', 'm', [2, 3, 4], 'Si menor nas cordas 4-3-2', I('Bm', 'aeolian', 90, 'hard rock', ['Bm', 'G', 'D', 'A']), 'arp4'),
    { titulo: 'Revisão: progressão em tríades', main: { kind: 'scale', diag: { type: 'map', root: 'C', esc: 'chord:', lo: 0, hi: 15, strings: [3, 4, 5] } }, apply: 'L17', teoria: 'rev', impro: I('C', 'ionian', 90, 'pop rock', ['C', 'G', 'Am', 'F']), revisao: true }
  ]);
  add(5, 'Tétrades: maj7, m7, 7, m7b5', [
    arpDay('C', 'maj7', 'A', 'ascdesc', 'L17', 'arp3', I('Cmaj7', 'ionian', 80, 'balada', ['Cmaj7', 'Fmaj7', 'Cmaj7', 'Fmaj7'])),
    arpDay('A', 'm7', 'E', 'ascdesc', 'L10', 'arp3', I('Am7', 'dorian', 85, 'groove', ['Am7', 'D', 'Am7', 'D'])),
    arpDay('E', '7', 'E', 'ascdesc', 'L8', 'arp3', I('E7', 'mixolydian', 90, 'blues-rock', ['E7', 'A7', 'E7', 'B7'])),
    arpDay('B', 'm7b5', 'A', 'ascdesc', 'L14', 'arp3', I('Am', 'harmMinor', 80, 'balada', ['Bm7b5', 'E7', 'Am', 'Am'])),
    { titulo: 'Revisão: as 4 tétrades em G (forma de E)', main: { kind: 'scale', diag: { type: 'caged', root: 'G', esc: 'chord:7', form: 'E' }, seq: 'seq3' }, apply: 'L17', teoria: 'rev', impro: I('G', 'ionian', 90, 'rock', ['Gmaj7', 'Am7', 'D7', 'Gmaj7']), revisao: true }
  ]);
  add(5, 'Arpejos sobre progressão', [
    arpDay('A', 'm', 'C', 'ascdesc', 'L17', 'arp4', I('Am', 'aeolian', 90, 'hard rock', ['Am', 'F', 'C', 'G'])),
    arpDay('F', '', 'E', 'ascdesc', 'L17', 'arp4', I('Am', 'aeolian', 90, 'hard rock', ['Am', 'F', 'C', 'G'])),
    arpDay('G', '', 'E', 'ascdesc', 'L17', 'arp4', I('C', 'ionian', 95, 'rock', ['C', 'G', 'Am', 'F'])),
    arpDay('D', 'm', 'A', 'ascdesc', 'L17', 'arp4', I('Dm', 'aeolian', 95, 'hard rock', ['Dm', 'Bb', 'C', 'Dm'])),
    { titulo: 'Revisão do módulo 5', main: { kind: 'scale', diag: { type: 'caged', root: 'A', esc: 'chord:m7', form: 'A' }, seq: 'seq3' }, apply: 'L17', teoria: 'rev', impro: I('Am', 'aeolian', 100, 'hard rock', ['Am', 'F', 'C', 'G']), revisao: true }
  ]);

  // ---- Módulo 6: Técnica (4 semanas) – bloco principal é técnica
  const tecDay = (w, titulo, apply, th, imp) => ({ titulo, main: { kind: 'tech', warm: w }, apply, teoria: th, impro: imp });
  add(6, 'Palhetada alternada e economy', [
    tecDay('C1', 'Cromático em semicolcheias', 'L1', 'tec1', I('Am', 'minPent', 100, 'hard rock', ['Am', 'G', 'F', 'G'])),
    tecDay('P1', 'Grupos de 6 em uma corda', 'L1', 'tec1', I('C', 'ionian', 100, 'rock', ['C', 'G', 'Am', 'F'])),
    tecDay('E1', 'Economy em 3 notas por corda', 'L17', 'tec2', I('G', 'ionian', 100, 'rock', ['G', 'D', 'Em', 'C'])),
    tecDay('C3', 'Permutação 4-2-3-1', 'L2', 'tec8', I('Em', 'aeolian', 105, 'hard rock', ['Em', 'C', 'D', 'Em'])),
    { titulo: 'Revisão: palhetada', main: sc('A', 'aeolian', 'nps', { start: 0, nps: 3 }, 'six'), apply: 'L18', teoria: 'rev', impro: I('Am', 'aeolian', 110, 'hard rock', ['Am', 'F', 'G', 'Am']), revisao: true }
  ]);
  add(6, 'Legato', [
    tecDay('G1', 'Trinados', 'L2', 'tec3', I('Am', 'minPent', 95, 'rock', ['Am', 'G', 'F', 'G'])),
    tecDay('G2', 'Legato em 3NPS', 'L10', 'tec3', I('G', 'ionian', 95, 'rock', ['G', 'C', 'D', 'G'])),
    { titulo: 'Legato descendente', main: sc('A', 'aeolian', 'nps', { start: 0, nps: 3 }, 'desc4'), apply: 'L13', teoria: 'tec3', impro: I('Am', 'aeolian', 100, 'hard rock', ['Am', 'G', 'F', 'E']) },
    tecDay('G2', 'Legato a 100% do alvo', 'L11', 'tec8', I('A', 'mixolydian', 100, 'rock', ['A', 'G', 'D', 'A'])),
    { titulo: 'Revisão: legato', main: sc('E', 'aeolian', 'nps', { start: 0, nps: 3 }, 'seq3'), apply: 'L10', teoria: 'rev', impro: I('Em', 'aeolian', 105, 'hard rock', ['Em', 'C', 'G', 'D']), revisao: true }
  ]);
  add(6, 'Bends, vibrato e palm mute', [
    tecDay('B1', 'Bends afinados', 'L1', 'tec4', I('Am', 'minPent', 80, 'balada rock', ['Am', 'F', 'C', 'G'])),
    tecDay('V1', 'Vibrato no tempo', 'L4', 'tec4', I('Em', 'minPent', 75, 'balada rock', ['Em', 'C', 'G', 'D'])),
    tecDay('M1', 'Palm mute em galope', 'R4', 'tec5', I('Em', 'aeolian', 120, 'metal', ['Em', 'G', 'A', 'Em'])),
    tecDay('B1', 'Bends de 1/2 tom e 1 tom e meio', 'L6', 'tec4', I('G', 'majPent', 90, 'southern rock', ['G', 'C', 'D', 'G'])),
    { titulo: 'Revisão: expressão', main: { kind: 'tech', warm: 'V1' }, apply: 'L2', teoria: 'rev', impro: I('Am', 'minPent', 85, 'balada rock', ['Am', 'G', 'F', 'G']), revisao: true }
  ]);
  add(6, 'Sweep básico e tapping', [
    tecDay('W1', 'Sweep em 3 cordas', 'L17', 'tec6', I('Am', 'aeolian', 90, 'hard rock', ['Am', 'F', 'C', 'G'])),
    tecDay('W2', 'Sweep em 5 cordas', 'L17', 'tec6', I('Am', 'harmMinor', 90, 'metal', ['Am', 'E7', 'Am', 'E7'])),
    tecDay('K1', 'Tapping em uma corda', 'L1', 'tec7', I('Am', 'aeolian', 100, 'hard rock', ['Am', 'F', 'G', 'Am'])),
    tecDay('K1', 'Tapping seguindo a harmonia', 'L17', 'tec7', I('Am', 'aeolian', 100, 'hard rock', ['Am', 'C', 'G', 'Am'])),
    { titulo: 'Revisão do módulo 6', main: { kind: 'tech', warm: 'W2' }, apply: 'L15', teoria: 'rev', impro: I('E', 'phrygDom', 110, 'metal', ['E', 'F', 'E', 'F']), revisao: true }
  ]);

  // ---- Módulo 7: Ritmo (3 semanas)
  const chDay = (afin, nomes, titulo, apply, th, imp, warm) => ({ titulo, main: { kind: 'chords', afin, nomes }, apply, teoria: th, impro: imp, warm });
  add(7, 'Subdivisões e power chords', [
    chDay('std', ['E5', 'A5', 'G5', 'C5'], 'Power chords e subdivisões', 'R4', 'rit1', I('Em', 'aeolian', 100, 'hard rock', ['E5', 'G5', 'A5', 'C5']), 'M1'),
    chDay('std', ['E5', 'G5', 'A5'], 'Galope e semicolcheias', 'R4', 'rit2', I('Em', 'aeolian', 120, 'metal', ['E5', 'G5', 'A5', 'E5']), 'M1'),
    chDay('std', ['A5', 'C5', 'G5'], 'Tercinas no ritmo', 'R4', 'rit1', I('Am', 'aeolian', 90, 'shuffle rock', ['A5', 'C5', 'G5', 'A5']), 'C1'),
    chDay('std', ['E5', 'A5', 'B5add9'], 'Acentos e pausas', 'R4', 'rit2', I('Em', 'aeolian', 110, 'hard rock', ['E5', 'C5', 'D5', 'E5']), 'M1'),
    { titulo: 'Revisão: ritmo', main: { kind: 'chords', afin: 'std', nomes: ['E5', 'G5', 'A5', 'C5'] }, apply: 'R4', teoria: 'rev', impro: I('Em', 'aeolian', 125, 'metal', ['E5', 'G5', 'A5', 'E5']), revisao: true }
  ]);
  add(7, 'Riffs em Drop D', [
    chDay('dropD', ['D5', 'F5', 'G5', 'Bb5'], 'Power chords de um dedo', 'R1', 'rit3', I('Dm', 'aeolian', 110, 'hard rock (Drop D)', ['D5', 'F5', 'G5', 'D5']), 'M1'),
    chDay('dropD', ['D5', 'F5', 'G5'], 'Galope em Drop D', 'R1', 'rit3', I('Dm', 'aeolian', 130, 'metal (Drop D)', ['D5', 'Bb5', 'C5', 'D5']), 'M1'),
    chDay('dropD', ['D5', 'Dsus2'], 'Pedal e melodia', 'R2', 'rit3', I('Dm', 'aeolian', 110, 'metal (Drop D)', ['D5', 'F5', 'D5', 'G5']), 'C2'),
    chDay('dropD', ['D5', 'Dsus2', 'G5'], 'Riff com cordas soltas', 'R2', 'rit4', I('D', 'mixolydian', 100, 'rock (Drop D)', ['D5', 'C', 'G', 'D5']), 'M1'),
    { titulo: 'Revisão: Drop D', main: { kind: 'chords', afin: 'dropD', nomes: ['D5', 'F5', 'G5', 'Bb5'] }, apply: 'R1', teoria: 'rev', impro: I('Dm', 'aeolian', 135, 'metal (Drop D)', ['D5', 'F5', 'G5', 'D5']), revisao: true }
  ]);
  add(7, 'add9, sus e afinação aberta', [
    chDay('std', ['Cadd9', 'Dsus2', 'Asus2', 'Gadd9'], 'Acordes add9 e sus2', 'R4', 'rit4', I('G', 'ionian', 85, 'rock (acordes abertos)', ['Gadd9', 'Cadd9', 'Dsus2', 'Gadd9']), 'C1'),
    chDay('std', ['Asus2', 'Asus4', 'Em(add9)', 'B5add9'], 'sus4, madd9 e 5add9', 'R4', 'rit4', I('Em', 'aeolian', 90, 'rock', ['Em(add9)', 'Cadd9', 'Dsus2', 'Asus2']), 'B1'),
    chDay('openD5', ['D5', 'Dsus2', 'Dsus4', 'G5', 'A5'], 'Open D5 (D A D A D D)', 'R3', 'rit5', I('D', 'mixolydian', 90, 'rock (Open D5)', ['D5', 'G5', 'A5', 'D5']), 'V1'),
    chDay('openD5', ['D5', 'Dsus2', 'Dsus4'], 'Cordas soltas em Open D5', 'R3', 'rit5', I('D', 'mixolydian', 95, 'rock (Open D5)', ['D5', 'Dsus2', 'D5', 'Dsus4']), 'V1'),
    { titulo: 'Revisão do módulo 7', main: { kind: 'chords', afin: 'std', nomes: ['Cadd9', 'Dsus2', 'Gadd9', 'Em(add9)'] }, apply: 'R1', teoria: 'rev', impro: I('G', 'ionian', 95, 'rock', ['Gadd9', 'Dsus2', 'Em(add9)', 'Cadd9']), revisao: true }
  ]);

  // ---- Módulo 8: Teoria aplicada (3 semanas) – inclui teste rápido
  const thDay = (titulo, quiz, diag, th, imp, apply) => ({ titulo, main: { kind: 'quiz', quiz, diag }, apply: apply || 'L17', teoria: th, impro: imp });
  add(8, 'Campo harmônico maior', [
    thDay('Campo harmônico de Sol', { tipo: 'campo', tons: ['G'] }, { type: 'caged', root: 'G', esc: 'ionian', form: 'E' }, 'th1', I('G', 'ionian', 90, 'rock', ['G', 'Em', 'C', 'D'])),
    thDay('Campo harmônico de Dó e Ré', { tipo: 'campo', tons: ['C', 'D'] }, { type: 'caged', root: 'C', esc: 'ionian', form: 'A' }, 'th1', I('C', 'ionian', 90, 'pop rock', ['C', 'Am', 'Dm', 'G'])),
    thDay('Campo harmônico de Lá e Mi', { tipo: 'campo', tons: ['A', 'E'] }, { type: 'caged', root: 'A', esc: 'ionian', form: 'E' }, 'th1', I('A', 'ionian', 95, 'rock', ['A', 'F#m', 'D', 'E'])),
    thDay('Graus nos acordes', { tipo: 'grau', tons: ['G', 'C', 'D', 'A', 'E'] }, { type: 'caged', root: 'D', esc: 'ionian', form: 'A' }, 'th2', I('D', 'ionian', 95, 'rock', ['D', 'Bm', 'G', 'A'])),
    { titulo: 'Revisão: campo harmônico', main: { kind: 'quiz', quiz: { tipo: 'campo', tons: ['G', 'C', 'D', 'A', 'E', 'F'] }, diag: { type: 'map', root: 'G', esc: 'ionian', lo: 0, hi: 12 } }, apply: 'L17', teoria: 'rev', impro: I('G', 'ionian', 100, 'rock', ['G', 'D', 'Em', 'C']), revisao: true }
  ]);
  add(8, 'Funções e como achar o tom', [
    thDay('Tônica, subdominante, dominante', { tipo: 'funcao', tons: ['G', 'C'] }, { type: 'caged', root: 'C', esc: 'ionian', form: 'E' }, 'th2', I('C', 'ionian', 90, 'rock', ['C', 'F', 'G', 'C'])),
    thDay('Achar o tom pelos acordes', { tipo: 'tom', tons: ['G', 'C', 'D', 'A', 'E'] }, null, 'th3', I('Em', 'aeolian', 95, 'hard rock', ['Em', 'C', 'G', 'D'])),
    thDay('Tom maior ou relativa menor?', { tipo: 'tom', tons: ['G', 'C', 'D', 'A', 'E', 'F'] }, null, 'th3', I('Am', 'aeolian', 95, 'hard rock', ['Am', 'G', 'F', 'G'])),
    thDay('Empréstimo modal: bVII e bVI', { tipo: 'grau', tons: ['D', 'A', 'E'] }, { type: 'map', root: 'D', esc: 'mixolydian', lo: 2, hi: 7 }, 'th4', I('D', 'mixolydian', 100, 'rock', ['D', 'C', 'G', 'D'])),
    { titulo: 'Revisão: funções e tom', main: { kind: 'quiz', quiz: { tipo: 'tom', tons: ['G', 'C', 'D', 'A', 'E', 'F', 'Bb'] }, diag: null }, apply: 'L11', teoria: 'rev', impro: I('A', 'mixolydian', 100, 'rock', ['A', 'G', 'D', 'A']), revisao: true }
  ]);
  add(8, 'Escolher escala sobre o acorde', [
    thDay('Modo pelo grau do acorde', { tipo: 'modo', tons: ['G', 'C'] }, { type: 'nps', root: 'A', esc: 'dorian', start: 0, nps: 3 }, 'mode4', I('Am7', 'dorian', 90, 'groove', ['Am7', 'D', 'Am7', 'D']), 'L10'),
    thDay('E7 em Lá menor: troca para menor harmônica', { tipo: 'modo', tons: ['C', 'F'] }, { type: 'nps', root: 'A', esc: 'harmMinor', start: 0, nps: 3 }, 'th5', I('Am', 'harmMinor', 90, 'hard rock', ['Am', 'Dm', 'E7', 'Am']), 'L14'),
    thDay('bVII e mixolídio', { tipo: 'modo', tons: ['D', 'A'] }, { type: 'nps', root: 'A', esc: 'mixolydian', start: 0, nps: 3 }, 'th4', I('A', 'mixolydian', 100, 'rock', ['A', 'G', 'D', 'A']), 'L11'),
    thDay('Arpejo sempre funciona', { tipo: 'modo', tons: ['G', 'E'] }, { type: 'caged', root: 'A', esc: 'chord:m', form: 'E' }, 'th5', I('Am', 'aeolian', 95, 'hard rock', ['Am', 'F', 'C', 'G'])),
    { titulo: 'Revisão do módulo 8', main: { kind: 'quiz', quiz: { tipo: 'mix', tons: ['G', 'C', 'D', 'A', 'E', 'F'] }, diag: null }, apply: 'L17', teoria: 'rev', impro: I('Am', 'aeolian', 100, 'hard rock', ['Am', 'G', 'F', 'E7']), revisao: true }
  ]);

  // ---- Módulo 9: Ouvido (2 semanas)
  const earDay = (titulo, ear, th, imp) => ({ titulo, main: { kind: 'ear', ear }, apply: null, teoria: th, impro: imp });
  add(9, 'Intervalos', [
    earDay('4ª, 5ª e oitava', { mode: 'int', set: [5, 7, 12] }, 'ear1', I('Am', 'minPent', 85, 'rock', ['Am', 'G', 'F', 'G'])),
    earDay('Terças maiores e menores', { mode: 'int', set: [3, 4, 7] }, 'ear2', I('C', 'ionian', 85, 'rock', ['C', 'Am', 'F', 'G'])),
    earDay('Segundas e sextas', { mode: 'int', set: [1, 2, 8, 9] }, 'ear2', I('G', 'ionian', 90, 'rock', ['G', 'C', 'D', 'G'])),
    earDay('Sétimas e trítono', { mode: 'int', set: [6, 10, 11] }, 'ear1', I('E', 'phrygDom', 100, 'metal', ['E', 'F', 'E', 'F'])),
    earDay('Revisão: todos os intervalos', { mode: 'int', set: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }, 'rev', I('Am', 'aeolian', 95, 'hard rock', ['Am', 'F', 'C', 'G']))
  ]);
  weeks[weeks.length - 1].days[4].revisao = true;
  add(9, 'Tirar riffs de ouvido', [
    earDay('Riff 1', { mode: 'riff', id: 'E1' }, 'ear3', I('Em', 'minPent', 90, 'hard rock', ['Em', 'G', 'A', 'Em'])),
    earDay('Riff 2', { mode: 'riff', id: 'E2' }, 'ear3', I('Am', 'minPent', 90, 'hard rock', ['Am', 'C', 'D', 'Am'])),
    earDay('Riff 3 (Drop D)', { mode: 'riff', id: 'E3' }, 'ear3', I('Dm', 'aeolian', 110, 'metal (Drop D)', ['D5', 'F5', 'G5', 'D5'])),
    earDay('Riff 4 (melodia)', { mode: 'riff', id: 'E4' }, 'ear3', I('Em', 'aeolian', 85, 'balada rock', ['Em', 'C', 'G', 'D'])),
    earDay('Revisão: intervalos + riffs', { mode: 'int', set: [2, 3, 4, 5, 7, 10, 12] }, 'rev', I('Em', 'aeolian', 100, 'hard rock', ['Em', 'C', 'D', 'Em']))
  ]);
  weeks[weeks.length - 1].days[4].revisao = true;

  // ---- Módulo 10: Solos (3 semanas)
  add(10, 'Frases e motivos', [
    { titulo: 'Motivo de 3 notas', main: sc('A', 'minPent', 'nps', { start: 0, nps: 2 }, null), apply: 'L18', teoria: 'sol1', impro: I('Am', 'minPent', 85, 'hard rock', ['Am', 'G', 'F', 'G']), tarefa: 'Invente um motivo de 3 notas e toque-o 8 vezes, mudando só o ritmo.' },
    { titulo: 'Pergunta e resposta', main: sc('A', 'minPent', 'nps', { start: 1, nps: 2 }, null), apply: 'L1', teoria: 'sol1', impro: I('Am', 'minPent', 90, 'hard rock', ['Am', 'C', 'G', 'D']), tarefa: 'Frase de 2 compassos ("pergunta") termina fora da tônica; a "resposta" termina na tônica.' },
    { titulo: 'Motivo em Mi menor', main: sc('E', 'aeolian', 'nps', { start: 0, nps: 3 }, null), apply: 'L4', teoria: 'sol1', impro: I('Em', 'aeolian', 90, 'rock', ['Em', 'C', 'D', 'Em']), tarefa: 'Mesmo motivo em 3 oitavas/regiões diferentes do braço.' },
    { titulo: 'Silêncio como frase', main: sc('G', 'majPent', 'nps', { start: 3, nps: 2, minFret: 9 }, null), apply: 'L6', teoria: 'sol3', impro: I('G', 'majPent', 85, 'southern rock', ['G', 'C', 'D', 'G']), tarefa: 'Toque só nos compassos ímpares; nos pares, pausa total.' },
    { titulo: 'Revisão: motivos', main: sc('A', 'minPent', 'map', { lo: 0, hi: 17 }, null), apply: 'L18', teoria: 'rev', impro: I('Am', 'minPent', 95, 'hard rock', ['Am', 'F', 'G', 'Am']), revisao: true, tarefa: 'Solo de 16 compassos usando um único motivo e suas variações.' }
  ]);
  add(10, 'Notas-alvo', [
    { titulo: 'Arpejos de Am–F–C–G', main: { kind: 'scale', diag: { type: 'map', root: 'A', esc: 'chord:m', lo: 3, hi: 8 } }, apply: 'L17', teoria: 'sol2', impro: I('Am', 'aeolian', 85, 'hard rock', ['Am', 'F', 'C', 'G']), tarefa: 'Caia na terça de cada acorde no tempo 1 (C, A, E, B).' },
    { titulo: 'Mirando terças', main: { kind: 'scale', diag: { type: 'map', root: 'F', esc: 'chord:', lo: 3, hi: 8 } }, apply: 'L17', teoria: 'sol2', impro: I('Am', 'aeolian', 90, 'hard rock', ['Am', 'F', 'C', 'G']), tarefa: 'Só notas do acorde nos tempos 1 e 3; qualquer nota da escala no resto.' },
    { titulo: 'E7 em Lá menor: G# como alvo', main: { kind: 'scale', diag: { type: 'caged', root: 'E', esc: 'chord:7', form: 'E' } }, apply: 'L14', teoria: 'sol2', impro: I('Am', 'harmMinor', 90, 'hard rock', ['Am', 'Dm', 'E7', 'Am']), tarefa: 'No E7, mire G#; no Am seguinte, resolva em A ou C.' },
    { titulo: 'Notas-alvo em Sol maior', main: { kind: 'scale', diag: { type: 'caged', root: 'G', esc: 'ionian', form: 'E' } }, apply: 'L17', teoria: 'sol2', impro: I('G', 'ionian', 95, 'rock', ['G', 'Em', 'C', 'D']), tarefa: 'Mire B, G, E, F# no tempo 1 de cada acorde.' },
    { titulo: 'Revisão: notas-alvo', main: { kind: 'scale', diag: { type: 'map', root: 'C', esc: 'ionian', lo: 3, hi: 8 } }, apply: 'L17', teoria: 'rev', impro: I('C', 'ionian', 95, 'pop rock', ['C', 'G', 'Am', 'F']), revisao: true, tarefa: 'Solo de 16 compassos com notas-alvo marcadas antes.' }
  ]);
  add(10, 'Construindo um solo completo', [
    { titulo: 'Arco de tensão', main: sc('E', 'aeolian', 'map', { lo: 0, hi: 15 }, null), apply: 'L4', teoria: 'sol3', impro: I('Em', 'aeolian', 90, 'hard rock', ['Em', 'C', 'G', 'D']), tarefa: 'Solo em 3 partes: notas longas, frases médias, clímax com bends e 3NPS.' },
    { titulo: 'Run em 3NPS no clímax', main: sc('E', 'aeolian', 'nps', { start: 0, nps: 3 }, 'six'), apply: 'L13', teoria: 'maj3', impro: I('Em', 'aeolian', 100, 'hard rock', ['Em', 'C', 'D', 'B7']), tarefa: 'Encaixe um run de 3NPS de 1 compasso só no clímax.' },
    { titulo: 'Solo em afinação aberta', main: sc('D', 'mixolydian', 'map', { lo: 0, hi: 12, tuning: 'openD5' }, null), apply: 'R3', teoria: 'rit5', impro: I('D', 'mixolydian', 90, 'rock (Open D5)', ['D5', 'G5', 'A5', 'D5']), tarefa: 'Use cordas soltas como pedal entre as frases.' },
    { titulo: 'Solo sobre menor com V7', main: sc('A', 'harmMinor', 'nps', { start: 0, nps: 3 }, null), apply: 'L14', teoria: 'th5', impro: I('Am', 'harmMinor', 95, 'metal', ['Am', 'F', 'Dm', 'E7']), tarefa: 'Eólio nos 3 primeiros acordes, menor harmônica no E7.' },
    { titulo: 'Solo final: grave e compare', main: sc('A', 'aeolian', 'map', { lo: 0, hi: 17 }, null), apply: 'L18', teoria: 'rev', impro: I('Am', 'aeolian', 100, 'hard rock', ['Am', 'F', 'C', 'G']), revisao: true, tarefa: 'Grave um solo de 32 compassos e compare com o da semana 1 do módulo.' }
  ]);

  // numerar
  const days = [];
  weeks.forEach((w, wi) => w.days.forEach((d, di) => {
    d.id = `s${wi + 1}d${di + 1}`; d.sem = wi + 1; d.dia = di + 1; d.mod = w.mod; d.semTitulo = w.titulo;
    if (!d.warm) d.warm = WARM_ROT[(wi * 5 + di) % WARM_ROT.length];
    days.push(d);
  }));
  return { weeks, days };
}

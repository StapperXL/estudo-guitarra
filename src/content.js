// ===== Conteúdo do currículo (material próprio) =====
const W = (t, u) => [t, u];
const SRC = {
  pent: W('Wikipedia: Pentatonic scale', 'https://en.wikipedia.org/wiki/Pentatonic_scale'),
  blues: W('Wikipedia: Blues scale', 'https://en.wikipedia.org/wiki/Blues_scale'),
  major: W('Wikipedia: Major scale', 'https://en.wikipedia.org/wiki/Major_Scale'),
  mode: W('Wikipedia: Mode (music)', 'https://en.wikipedia.org/wiki/Musical_modes'),
  minor: W('Wikipedia: Minor scale', 'https://en.wikipedia.org/wiki/Minor_scale'),
  harm: W('Wikipedia: Harmonic minor scale', 'https://en.wikipedia.org/wiki/Harmonic_minor_scale'),
  phrygDom: W('Wikipedia: Phrygian dominant scale', 'https://en.wikipedia.org/wiki/Phrygian_dominant_scale'),
  jazz: W('Wikipedia: Jazz scale (menor melódica e seus modos)', 'https://en.wikipedia.org/wiki/Jazz_scales'),
  arp: W('Wikipedia: Arpeggio', 'https://en.wikipedia.org/wiki/Arpeggio'),
  triad: W('Wikipedia: Triad (music)', 'https://en.wikipedia.org/wiki/Triad_(chord)'),
  inv: W('Wikipedia: Inversion (music)', 'https://en.wikipedia.org/wiki/Inversion_(music)'),
  seventh: W('Wikipedia: Seventh chord', 'https://en.wikipedia.org/wiki/Seventh_chord'),
  dom7: W('Wikipedia: Dominant seventh chord', 'https://en.wikipedia.org/wiki/Dominant_seventh_chord'),
  interval: W('Wikipedia: Interval (music)', 'https://en.wikipedia.org/wiki/Intervals_(music)'),
  func: W('Wikipedia: Function (music)', 'https://en.wikipedia.org/wiki/Diatonic_functionality'),
  degree: W('Wikipedia: Degree (music)', 'https://en.wikipedia.org/wiki/Degree_(music)'),
  primary: W('Wikipedia: Primary triad', 'https://en.wikipedia.org/wiki/Primary_triad'),
  borrowed: W('Wikipedia: Borrowed chord', 'https://en.wikipedia.org/wiki/Borrowed_chord'),
  chordScale: W('Wikipedia: Chord-scale system', 'https://Www.Wikipedia.org/wiki/Chord-scale_system'),
  omt: W('Open Music Theory: Chord-scale theory', 'https://viva.pressbooks.pub/openmusictheory/chapter/chord-scale-theory/'),
  nct: W('Wikipedia: Nonchord tone', 'https://en.wikipedia.org/wiki/Nonchord_tone'),
  power: W('Wikipedia: Power chord', 'https://en.wikipedia.org/wiki/Power_chord'),
  sus: W('Wikipedia: Suspended chord', 'https://en.wikipedia.org/wiki/Suspended_chord'),
  add: W('Wikipedia: Added tone chord', 'https://en.wikipedia.org/wiki/Added_tone_chord'),
  dropD: W('Wikipedia: Drop D tuning', 'https://en.wikipedia.org/wiki/Drop_D_tuning'),
  alt: W('Wikipedia: Alternate picking', 'https://en.wikipedia.org/wiki/Alternate_picking'),
  econ: W('Wikipedia: Economy picking', 'https://en.wikipedia.org/wiki/Economy_picking'),
  sweep: W('Wikipedia: Sweep picking', 'https://en.wikipedia.org/wiki/Sweep_picking'),
  tap: W('Wikipedia: Tapping', 'https://en.wikipedia.org/wiki/Tapping'),
  hammer: W('Wikipedia: Hammer-on', 'https://en.wikipedia.org/wiki/Hammer-on'),
  bend: W('Wikipedia: String bending', 'https://en.wikipedia.org/wiki/String_bending'),
  palm: W('Wikipedia: Palm mute', 'https://en.wikipedia.org/wiki/Palm_muting'),
  counting: W('Wikipedia: Counting (music)', 'https://en.wikipedia.org/wiki/Counting_(music)'),
  tuplet: W('Wikipedia: Tuplet', 'https://en.wikipedia.org/wiki/Tuplet'),
  ear: W('Wikipedia: Ear training', 'https://en.wikipedia.org/wiki/Ear_training'),
  relPitch: W('Wikipedia: Relative pitch', 'https://en.wikipedia.org/wiki/Relative_pitch'),
  intRec: W('Wikipedia: Interval recognition', 'https://en.wikipedia.org/wiki/Interval_recognition'),
  caged: W("D'Addario: Guitarist's guide to the CAGED system", 'https://www.daddario.com/the-lesson-room/guitar/guitarists-guide-to-the-caged-system/'),
  mrTunings: W('MusicRadar: Mark Tremonti sobre afinações alternativas no solo', 'https://www.musicradar.com/artists/its-just-the-most-emotive-piece-of-music-alter-bridges-mark-tremonti-on-the-greatest-guitar-solo-of-all-time-and-how-alternate-tunings-are-the-key-to-unlocking-his-lead-playing'),
  mrLesson: W('MusicRadar: Alter Bridge guitar lesson (6 ways to play like Tremonti e Kennedy)', 'https://musicradar.com/how-to/alter-bridge-guitar-lesson'),
  carter: W('Carter & Grahn (2016), Frontiers in Psychology 7:1251: prática intercalada x em bloco', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4989027'),
  ericsson: W('Macnamara & Maitra (2019): revisão do estudo de Ericsson et al. (1993) sobre prática deliberada', 'https://hhs.purdue.edu/skill-learning-and-performance-lab/wp-content/uploads/sites/43/2024/08/macnamara-maitra-2019-the-role-of-deliberate-practice-in-expert-performance-revisiting-ericsson-krampe-tesch-romer.pdf')
};

// ---------- Teoria rápida (texto próprio) ----------
const T = {
  pent1: ['Pentatônica menor: os graus', 'São 5 notas: 1, b3, 4, 5, b7. Não tem o 2º nem o b6, que são os graus que mais "brigam" com acordes. Por isso ela soa bem sobre quase todo acorde menor e sobre progressões de rock no tom menor.', ['pent']],
  pent2: ['Relativa maior e menor', 'Lá menor pentatônica e Dó maior pentatônica têm as mesmas 5 notas (A C D E G). O desenho é o mesmo; muda a nota em que você resolve as frases. Regra prática: a relativa maior fica 3 casas (1 tom e meio) acima da tônica menor.', ['pent']],
  pent3: ['Os 5 desenhos são um só mapa', 'Cada desenho começa onde o anterior termina: as notas mais agudas de um desenho em cada corda são as mais graves do próximo. Decorar a nota de ligação entre desenhos é o que transforma 5 caixas em um braço contínuo.', ['pent']],
  pent4: ['Onde está a tônica em cada desenho', 'Marque mentalmente as tônicas: no desenho 1 da pentatônica menor elas ficam na 6ª, 4ª e 1ª cordas. Em qualquer desenho, comece e termine frases na tônica até ela virar referência automática.', ['pent']],
  pent5: ['Pentatônica maior e a terça', 'A pentatônica maior (1, 2, 3, 5, 6) contém a terça maior. Sobre acorde maior ela soa "doce" e country/southern rock; a menor sobre o mesmo acorde soa "blues" porque a b3 cria atrito com a 3 do acorde.', ['pent']],
  blues1: ['A nota blue (b5)', 'A escala blues é a pentatônica menor mais a b5 (em Lá: Eb). É uma nota de passagem: soa tensa parada, mas funciona muito bem passando entre 4 e 5.', ['blues']],
  blues2: ['Notas de passagem', 'Nota de passagem é uma nota fora do acorde que liga duas notas do acorde por grau conjunto. O segredo é o ritmo: ela cai no tempo fraco e resolve no tempo forte.', ['nct', 'mrLesson']],
  blues3: ['Mistura maior/menor sobre acorde dominante', 'Sobre A7, tocar C (b3) indo para C# (3) é um clichê do blues-rock: a b3 vira apojatura da terça maior do acorde. O A7 contém C#, então a resolução é na nota do acorde.', ['blues', 'dom7']],
  maj1: ['Fórmula da escala maior', 'Tom, tom, semitom, tom, tom, tom, semitom. Em Sol: G A B C D E F#. Todo o resto (modos, campo harmônico) deriva dessa sequência.', ['major']],
  maj2: ['CAGED: cinco posições ligadas', 'Cada posição se apoia num formato de acorde aberto (C, A, G, E, D) transposto. A ordem no braço é cíclica: C → A → G → E → D → C.', ['caged']],
  maj3: ['3 notas por corda (3NPS)', 'Com 3 notas em cada corda, cada desenho tem 7 padrões (um por grau). A vantagem é a regularidade para palhetada alternada e legato; Tremonti usa esse tipo de desenho em frases de legato e palhetada.', ['major', 'mrLesson']],
  maj4: ['CAGED x 3NPS', 'CAGED organiza o braço em torno dos acordes (bom para mirar notas do acorde); 3NPS organiza em torno da mecânica (bom para velocidade). Aprenda os dois: são as mesmas notas.', ['caged', 'major']],
  mode1: ['Modo = escala maior começando em outro grau', 'Os 7 modos usam as notas da escala maior a partir de cada grau: jônio (1º), dórico (2º), frígio (3º), lídio (4º), mixolídio (5º), eólio (6º), lócrio (7º).', ['mode']],
  mode2: ['Pense no som, não no "desenho"', 'Compare modos com a mesma tônica (paralelos): Mi eólio x Mi dórico diferem só no 6º grau (C x C#). A nota característica é o que dá a cor do modo; use um drone na tônica para ouvi-la.', ['mode']],
  mode3: ['Notas características', 'Dórico: 6 maior. Frígio: b2. Lídio: #4. Mixolídio: b7 com terça maior. Eólio: b6. Lócrio: b2 e b5. Enfatize essa nota sobre o drone.', ['mode']],
  mode4: ['Qual modo sobre qual acorde', 'Pela teoria acorde-escala: m7 aceita dórico, frígio ou eólio; maj7 aceita jônio ou lídio; 7 (dominante) aceita mixolídio; m7b5 aceita lócrio.', ['omt', 'chordScale']],
  hm1: ['Por que existe a menor harmônica', 'É a menor natural com a 7ª elevada (em Lá: G#). Isso cria a sensível e transforma o V em acorde maior/dominante (E7 em Lá menor), dando a cadência forte V7 → i.', ['harm', 'minor']],
  hm2: ['Frígio dominante', 'É o 5º modo da menor harmônica: 1 b2 3 4 5 b6 b7. Em Mi, é Lá menor harmônica começando em Mi. Muito usado no metal sobre o acorde de V.', ['phrygDom']],
  hm3: ['Menor melódica', 'Menor com 6 e 7 maiores (em Lá: F# e G#). No uso moderno (jazz/fusion) ela é tocada igual subindo e descendo e gera modos próprios, como o lídio dominante.', ['minor', 'jazz']],
  hm4: ['Onde usar no rock/metal', 'Menor harmônica sobre o V7 de um tom menor (E7 em Lá menor); eólio no resto da progressão. Trocar escala de acordo com o acorde é a base da próxima etapa (arpejos e notas-alvo).', ['harm', 'chordScale']],
  arp1: ['Tríades: 1, 3, 5', 'Maior = terça maior + terça menor; menor = terça menor + terça maior; diminuta = duas terças menores; aumentada = duas terças maiores.', ['triad']],
  arp2: ['Inversões', 'Fundamental (tônica no baixo), 1ª inversão (terça no baixo), 2ª inversão (quinta no baixo). Em 3 cordas, as três inversões cobrem o braço inteiro com o mesmo acorde.', ['inv', 'triad']],
  arp3: ['Tétrades', 'maj7 (1 3 5 7), m7 (1 b3 5 b7), 7 (1 3 5 b7), m7b5 (1 b3 b5 b7). A 7ª é o que diferencia a função de cada acorde.', ['seventh']],
  arp4: ['Arpejo dentro da escala', 'Todo arpejo diatônico está dentro do desenho da escala que você já sabe. Tocar o arpejo do acorde da vez dentro da escala é o jeito mais rápido de soar "por cima da harmonia".', ['arp']],
  tec1: ['Palhetada alternada', 'Para baixo e para cima de forma estrita, independente da corda. Mantém o tempo estável; comece devagar e só suba o BPM quando 3 repetições seguidas saírem limpas.', ['alt', 'ericsson']],
  tec2: ['Economy picking', 'Ao mudar de corda na mesma direção da palhetada, a palheta continua o movimento em vez de alternar. Reduz movimento em escalas de 3 notas por corda.', ['econ']],
  tec3: ['Legato', 'Hammer-ons e pull-offs produzem notas sem palhetar. O volume de cada nota deve ser igual; grave-se para comparar.', ['hammer']],
  tec4: ['Bend afinado', 'Toque a nota-alvo fretada antes, depois faça o bend até a mesma altura. Use 2 ou 3 dedos empurrando juntos.', ['bend']],
  tec5: ['Palm mute', 'Lateral da mão da palhetada encostada nas cordas junto à ponte. Mais perto da ponte = mais nota; mais longe = mais abafado.', ['palm']],
  tec6: ['Sweep', 'A palheta "varre" as cordas num único movimento, uma nota por corda, e cada nota deve ser abafada assim que a próxima soa.', ['sweep']],
  tec7: ['Tapping', 'A mão direita martela e puxa a corda (pull-off) para uma nota fretada pela esquerda. O pull-off da mão direita é o que dá volume.', ['tap']],
  tec8: ['Prática deliberada', 'Prática com objetivo específico, feedback e esforço na borda da sua capacidade. O efeito sobre desempenho existe mas é menor do que se dizia nos anos 90; consistência e foco importam mais que horas totais.', ['ericsson']],
  rit1: ['Subdivisões', 'Colcheia = 2 por tempo; tercina = 3; semicolcheia = 4; sextina = 6. Conte em voz alta ("1 e 2 e", "1 e e a") antes de tocar.', ['counting', 'tuplet']],
  rit2: ['Power chord', 'Tônica e quinta (às vezes com a tônica dobrada). Sem terça, não é nem maior nem menor, por isso aguenta bem distorção pesada.', ['power']],
  rit3: ['Drop D', 'Baixar só a 6ª corda para Ré (D A D G B E) deixa o power chord de tônica na 6ª corda com um dedo só e libera um Ré grave solto.', ['dropD']],
  rit4: ['Acordes sus e add9', 'sus2/sus4 trocam a terça pela 2ª ou 4ª; add9 mantém a terça e soma a 9ª. Cordas soltas soando junto com notas fretadas são uma marca do som do Alter Bridge.', ['sus', 'add']],
  rit5: ['Afinações abertas do Tremonti', 'Tremonti cita a Open D5 (D A D A D D) como favorita (ex.: Open Your Eyes) e a mesma afinação meio tom abaixo em Ghost of Days Gone By.', ['mrTunings']],
  th1: ['Campo harmônico maior', 'Tríades de cada grau da escala maior: I, ii, iii, IV, V, vi, vii°. Em Sol: G Am Bm C D Em F#°.', ['degree', 'primary']],
  th2: ['Funções', 'Tônica (I, vi, iii): repouso. Subdominante (IV, ii): afastamento. Dominante (V, vii°): tensão que pede o I.', ['func']],
  th3: ['Como achar o tom', 'Liste os acordes, procure qual escala maior contém todos, e veja onde a música "descansa" (geralmente primeiro/último acorde). Se descansa no vi, o tom é a relativa menor.', ['func', 'degree']],
  th4: ['Empréstimo modal no rock', 'bVII e bVI (em Ré: C e Bb) vêm do modo menor paralelo. São extremamente comuns no rock e pedem mixolídio (bVII) ou eólio (bVI) naquele trecho.', ['borrowed']],
  th5: ['Escolher a escala sobre o acorde', 'Primeiro: a escala do tom. Depois, ajuste nos acordes fora do tom (ex.: E7 em Lá menor pede G#). Arpejo do acorde é sempre seguro.', ['omt', 'chordScale']],
  ear1: ['Intervalos', 'Intervalo é a distância entre duas notas. Treinar o reconhecimento (ouvido relativo) é o que permite tirar músicas sem tablatura.', ['interval', 'intRec']],
  ear2: ['Ouvido relativo', 'Reconhecer notas em relação a uma referência. Cante o intervalo antes de responder: cantar ajuda a fixar.', ['relPitch', 'ear']],
  ear3: ['Tirar riff de ouvido', 'Ache primeiro a nota mais grave/repetida (normalmente a tônica), depois o contorno (sobe/desce), depois o ritmo. Toque junto com o áudio até casar.', ['ear']],
  sol1: ['Motivo', 'Um motivo é uma ideia curta (3 a 5 notas) que você repete e varia: muda o ritmo, a nota final, a oitava. Repetição com variação dá coerência ao solo.', ['nct']],
  sol2: ['Notas-alvo', 'Planeje cair numa nota do acorde (de preferência terça ou sétima) no tempo 1 de cada troca. As outras notas são caminho até ela.', ['nct', 'arp']],
  sol3: ['Arco de tensão', 'Comece com pouco (notas longas, registro médio), cresça (mais notas, mais agudo, bends) e termine com uma frase de resolução na tônica.', ['mrLesson']],
  rev: ['Revisão', 'Prática intercalada (alternar exercícios) teve resultado tão bom ou melhor que prática em bloco em músicos avançados num estudo pequeno; por isso o app mistura revisões com material novo.', ['carter']]
};

// ---------- Licks e riffs (originais) ----------
// cordas 1..6 (1 = Mi agudo). 'n:frets'. Acordes: [n:f n:f]. Barras: '|'
const LICKS = {
  L1: { nome: 'Pergunta e resposta no desenho 1', tom: 'A', esc: 'minPent', bpm: [60, 96], sub: 'colcheias', tab: '3:5 3:7 2:5 2:8 | 2:5 3:7b9 3:7 3:5 | 4:7~', dica: 'O bend da 3ª corda sobe 1 tom (D → E). Confira a altura tocando a casa 9 antes.' },
  L2: { nome: 'Descida com bend no desenho 2', tom: 'A', esc: 'minPent', bpm: [60, 96], sub: 'colcheias', tab: '1:10b12 1:8 2:10 2:8 | 3:9 3:7 4:10 4:7~', dica: 'Bend de 1 tom na 1ª corda (D → E). Termine com vibrato na tônica (A).' },
  L4: { nome: 'Bends no Mi menor, casa 12', tom: 'E', esc: 'minPent', bpm: [60, 92], sub: 'colcheias', tab: '2:15b17 1:12 2:15 | 3:14b16 3:12 4:14~', dica: 'Dois bends de 1 tom: D → E e A → B.' },
  L5: { nome: 'Frase resolvendo em Dó (maior)', tom: 'C', esc: 'majPent', bpm: [60, 100], sub: 'colcheias', tab: '4:5 4:7 3:5 3:7 | 2:5 2:8 2:5 3:7 | 3:5~', dica: 'Mesmo desenho da Lá menor, mas a frase termina em Dó (3ª corda, casa 5).' },
  L6: { nome: 'Sol maior com bend e retorno', tom: 'G', esc: 'majPent', bpm: [60, 96], sub: 'colcheias', tab: '3:12 3:14 2:12 2:15 | 1:12 2:15b17r15 2:12 3:12~', dica: 'Bend D → E e solte de volta (r) sem palhetar de novo.' },
  L7: { nome: 'Passando pela b5', tom: 'A', esc: 'blues', bpm: [60, 100], sub: 'colcheias', tab: '4:5 4:7 3:5 3:7 | 3:8 3:7 3:5 4:7~', dica: 'A casa 8 da 3ª corda (Eb) é a nota blue: passe por ela, não pare nela.' },
  L8: { nome: 'b3 → 3 sobre A7', tom: 'A', esc: 'mixBlues', bpm: [60, 96], sub: 'colcheias', tab: '4:5 4:7 3:5 3:6 | 2:5 2:7 2:5 3:6 | 3:5 4:7~', dica: 'C (casa 5) sobe para C# (casa 6), a terça do A7.' },
  L10: { nome: 'Mi dórico com a 6ª maior', tom: 'E', esc: 'dorian', bpm: [60, 100], sub: 'colcheias', tab: '3:9 3:11 2:8 2:10 | 2:12 1:9 1:10 1:12 | 1:9 2:12 2:10 3:11 | 3:9~', dica: 'O C# (1ª corda, casa 9) é a nota característica do dórico.' },
  L11: { nome: 'Lá mixolídio sobre A–G–D', tom: 'A', esc: 'mixolydian', bpm: [60, 100], sub: 'colcheias', tab: '4:7 3:6 3:7 3:9 | 2:8 2:10 2:8 3:9 | 3:6 4:7~', dica: 'G (2ª corda, casa 8) é a b7 que dá o sabor mixolídio.' },
  L12: { nome: 'Mi lídio nas cordas agudas', tom: 'E', esc: 'lydian', bpm: [60, 100], sub: 'colcheias', tab: '2:5 2:7 2:9 1:6 | 1:7 1:9 1:7 1:6 | 2:9 2:7 2:5~', dica: 'A# (1ª corda, casa 6) é a #4, a nota do lídio.' },
  L13: { nome: 'Mi frígio descendo', tom: 'E', esc: 'phrygian', bpm: [60, 100], sub: 'colcheias', tab: '1:3 1:1 1:0 2:3 | 2:1 2:0 3:2 3:0 | 4:2~', dica: 'F (1ª corda, casa 1) é a b2: é ela que dá o tom sombrio.' },
  L14: { nome: 'Lá menor harmônica sobre E7', tom: 'A', esc: 'harmMinor', bpm: [60, 96], sub: 'colcheias', tab: '1:7 1:5 1:4 2:6 | 2:5 3:7 3:5 3:4 | 4:7~', dica: 'G# (1ª corda, casa 4) é a sensível que resolve em A.' },
  L15: { nome: 'Pedal em Mi frígio dominante', tom: 'E', esc: 'phrygDom', bpm: [70, 120], sub: 'semicolcheias', tab: '6:0m 6:1 6:0m 6:4 | 6:0m 6:5 6:4 6:1 | 6:0~', dica: 'Palm mute na corda solta, notas fretadas abertas. G# é a terça maior que define o frígio dominante.' },
  L16: { nome: 'Lá menor melódica', tom: 'A', esc: 'melMinor', bpm: [60, 96], sub: 'colcheias', tab: '3:5 3:7 2:5 2:7 | 2:9 1:7 1:5~', dica: 'F# e G# (2ª corda, casas 7 e 9) diferenciam da menor natural.' },
  L17: { nome: 'Notas-alvo em Am–F–C–G', tom: 'C', esc: 'ionian', bpm: [60, 100], sub: 'tercinas', tab: '3:5 2:5 1:5 | 3:5 2:6 1:5 | 2:5 2:8 1:8 | 3:7 2:8 1:7~', dica: 'Um compasso por acorde: cada grupo é o arpejo do acorde, movendo o mínimo possível.', acordes: ['Am', 'F', 'C', 'G'] },
  L18: { nome: 'Motivo com variação', tom: 'A', esc: 'minPent', bpm: [60, 96], sub: 'colcheias', tab: '2:8 2:5 3:7 | 2:8 2:5 3:7b9 | 2:8 2:5 3:7 3:5 | 4:7~', dica: 'Mesma célula 3 vezes; muda só o final. Esse é o princípio do motivo.' },
  R1: { nome: 'Riff galope em Drop D', tom: 'D', esc: 'dMetal', afin: 'dropD', bpm: [80, 140], sub: 'semicolcheias', tab: '6:0m 6:0m [6:3 5:3 4:3] 6:0m | 6:0m [6:5 5:5 4:5] 6:0m [6:3 5:3 4:3] | [6:8 5:8 4:8]', dica: 'Palm mute nas notas soltas; power chords de um dedo abertos (sem PM). O último é Bb5 (casa 8).' },
  R2: { nome: 'Pedal grave com melodia na 4ª corda', tom: 'D', esc: 'dMetal', afin: 'dropD', bpm: [80, 130], sub: 'colcheias', tab: '6:0m 4:3 6:0m 4:5 | 6:0m 4:6 4:5 4:3', dica: 'Ab (casa 6) é a b5: tensão típica do metal.' },
  R3: { nome: 'Open D5: D5 → Dsus2 → D5 → Dsus4', tom: 'D', esc: 'dOpen', afin: 'openD5', bpm: [70, 110], sub: 'colcheias', tab: '[6:0 5:0 4:0 3:0 2:0 1:0] [6:0 5:0 4:0 3:0 2:2 1:0] | [6:0 5:0 4:0 3:0 2:0 1:0] [6:0 5:0 4:0 3:0 2:5 1:0]', dica: 'Só a 2ª corda se move (casa 2 = E, casa 5 = G); as soltas soam o tempo todo.' },
  R4: { nome: 'Power chords padrão com troca rápida', tom: 'E', esc: 'aeolian', bpm: [80, 140], sub: 'colcheias', tab: '6:0m 6:0m [6:3 5:5] [6:5 5:7] | 6:0m 6:0m [6:7 5:9] [6:5 5:7]', dica: 'E–G5–A5 / E–B5–A5. Mão da palhetada sempre em colcheias.' }
};
const EXTRA_SCALES = {
  mixBlues: ['1', 'b3', '3', '4', '5', '6', 'b7'],
  dMetal: ['1', '2', 'b3', '4', 'b5', '5', 'b6', 'b7'],
  dOpen: ['1', '2', '3', '4', '5', '6', 'b7']
};

// ---------- Aquecimentos / técnica (originais) ----------
function chromatic(order, startFret) {
  const ev = [];
  for (let n = 6; n >= 1; n--) for (const o of order) ev.push(`${n}:${startFret + o - 1}`);
  return ev.join(' ');
}
const WARM = {
  C1: { nome: 'Cromático 1-2-3-4', tab: chromatic([1, 2, 3, 4], 5), bpm: [60, 100], sub: 'semicolcheias', dica: 'Um dedo por casa, palhetada alternada estrita. Desça espelhando.', src: ['alt'] },
  C2: { nome: 'Permutação 1-3-2-4', tab: chromatic([1, 3, 2, 4], 5), bpm: [60, 96], sub: 'semicolcheias', dica: 'Mantenha os dedos perto das casas mesmo quando não tocam.', src: ['alt'] },
  C3: { nome: 'Permutação 4-2-3-1', tab: chromatic([4, 2, 3, 1], 7), bpm: [56, 92], sub: 'semicolcheias', dica: 'Começa pelo dedo 4: trabalha força e independência.', src: ['alt'] },
  S1: { nome: 'Pular cordas na pentatônica', tab: '6:5 4:5 6:8 4:7 | 5:5 3:5 5:7 3:7 | 4:5 2:5 4:7 2:8 | 3:5 1:5 3:7 1:8', bpm: [60, 100], sub: 'colcheias', dica: 'Abafe com a palma a corda que fica no meio.', src: ['alt'], esc: ['A', 'minPent'] },
  P1: { nome: 'Uma corda, 6 notas (palhetada)', tab: '2:5 2:6 2:8 2:6 2:5 2:6 | 2:8 2:10 2:12 2:10 2:8 2:10', bpm: [60, 110], sub: 'sextinas', dica: 'Grupos de 6 sempre começando com palhetada para baixo.', src: ['alt', 'mrLesson'], esc: ['C', 'ionian'] },
  E1: { nome: 'Economy em 3 notas por corda', tab: '6:3 6:5 6:7 5:3 5:5 5:7 4:4 4:5 4:7 3:4 3:5 3:7', bpm: [60, 110], sub: 'tercinas', dica: 'Na troca de corda, continue o movimento da palheta (para baixo, para baixo).', src: ['econ'], pick: 'economy', esc: ['G', 'ionian'] },
  G1: { nome: 'Trinados de legato', tab: '1:5h8p5h8p5h8p5h8 2:5h8p5h8p5h8p5h8 3:5h7p5h7p5h7p5h7', bpm: [60, 120], sub: 'semicolcheias', dica: 'Palhete só a primeira nota de cada corda.', src: ['hammer'], esc: ['A', 'minPent'] },
  G2: { nome: 'Legato 3 notas por corda', tab: '6:3h5h7 5:3h5h7 4:4h5h7 3:4h5h7 2:5h7h8 1:5h7h8', bpm: [56, 100], sub: 'tercinas', dica: 'Uma palhetada por corda; hammer-ons fortes e no tempo.', src: ['hammer', 'mrLesson'], esc: ['G', 'ionian'] },
  B1: { nome: 'Bend afinado com referência', tab: '3:9 3:7b9 | 2:10 2:8b10 | 1:10 1:8b10r8', bpm: [60, 80], sub: 'semínimas', dica: 'Toque a referência (casa 9 / 10), depois faça o bend até a mesma altura.', src: ['bend'], esc: ['A', 'minPent'] },
  V1: { nome: 'Vibrato no tempo', tab: '3:7~ 2:8~ 1:5~ 2:5~', bpm: [60, 90], sub: 'colcheias (oscilações)', dica: 'Duas oscilações por tempo, depois quatro. Vibrato controlado, não tremido.', src: ['bend'], esc: ['A', 'minPent'] },
  M1: { nome: 'Palm mute em galope', tab: '6:0m 6:0m 6:0m 6:0m | 6:0m 6:0m 6:0m 6:0m | [6:3 5:5] [6:3 5:5] [6:5 5:7] [6:5 5:7]', bpm: [80, 150], sub: 'semicolcheias', dica: 'Galope: colcheia + duas semicolcheias. Palheta próxima da ponte.', src: ['palm'], esc: ['E', 'aeolian'] },
  W1: { nome: 'Sweep em 3 cordas (Am)', tab: '3:14 2:13 1:12 2:13 3:14', bpm: [50, 96], sub: 'tercinas', dica: 'Para baixo nas 3 cordas, para cima de volta. Abafe cada nota depois de tocar.', src: ['sweep'], pick: 'sweep', esc: ['A', 'aeolian'] },
  W2: { nome: 'Sweep em 5 cordas (Am)', tab: '5:12 4:14 3:14 2:13 1:12 1:17 1:12 2:13 3:14 4:14', bpm: [44, 88], sub: 'semicolcheias', dica: 'Na 1ª corda: casa 12, hammer-on/slide até 17 e volte.', src: ['sweep'], pick: 'sweep', esc: ['A', 'aeolian'] },
  K1: { nome: 'Tapping em Am na 1ª corda', tab: '1:12t 1:5 1:8 1:12t 1:5 1:8', bpm: [60, 110], sub: 'tercinas', dica: 'Tap na 12 (E), pull-off para 5 (A), hammer na 8 (C).', src: ['tap'], esc: ['A', 'aeolian'] }
};
const WARM_ROT = ['C1', 'S1', 'C2', 'B1', 'G1', 'P1', 'V1', 'C3', 'E1', 'M1', 'G2', 'W1'];

// ---------- Acordes/voicings verificados ----------
const VOICINGS = {
  std: [
    ['E5', [0, 2, 2, 'x', 'x', 'x']], ['A5', ['x', 0, 2, 2, 'x', 'x']], ['G5', [3, 5, 5, 'x', 'x', 'x']], ['C5', ['x', 3, 5, 5, 'x', 'x']],
    ['Cadd9', ['x', 3, 2, 0, 3, 3]], ['Dsus2', ['x', 'x', 0, 2, 3, 0]], ['Asus2', ['x', 0, 2, 2, 0, 0]], ['Gadd9', [3, 'x', 0, 2, 0, 3]],
    ['Asus4', ['x', 0, 2, 2, 3, 0]], ['B5add9', [7, 9, 11, 'x', 'x', 'x']], ['Em(add9)', [0, 2, 4, 0, 0, 0]]
  ],
  dropD: [['D5', [0, 0, 0, 'x', 'x', 'x']], ['F5', [3, 3, 3, 'x', 'x', 'x']], ['G5', [5, 5, 5, 'x', 'x', 'x']], ['D5', [0, 0, 0, 2, 3, 'x']], ['Dsus2', [0, 'x', 0, 2, 3, 0]], ['Bb5', [8, 8, 8, 'x', 'x', 'x']]],
  openD5: [['D5', [0, 0, 0, 0, 0, 0]], ['Dsus2', [0, 0, 0, 0, 2, 0]], ['Dsus4', [0, 0, 0, 0, 5, 0]], ['G5', [5, 5, 5, 5, 5, 5]], ['A5', [7, 7, 7, 7, 7, 7]]]
};

// ---------- Ouvido ----------
const INTERVALS = [[1, '2ª menor'], [2, '2ª maior'], [3, '3ª menor'], [4, '3ª maior'], [5, '4ª justa'], [6, 'trítono'], [7, '5ª justa'], [8, '6ª menor'], [9, '6ª maior'], [10, '7ª menor'], [11, '7ª maior'], [12, 'oitava']];
const EAR_RIFFS = {
  E1: { nome: 'Riff 1 (Mi menor, padrão)', afin: 'std', tab: '6:0 6:3 5:0 5:2 | 6:3 6:0', bpm: 90 },
  E2: { nome: 'Riff 2 (Lá menor, padrão)', afin: 'std', tab: '5:0 5:3 4:0 4:2 | 4:0 5:3 5:0', bpm: 90 },
  E3: { nome: 'Riff 3 (Ré, Drop D)', afin: 'dropD', tab: '6:0 6:0 6:3 6:5 | 6:0 6:6 6:5 6:3', bpm: 100 },
  E4: { nome: 'Riff 4 (Mi menor, melodia)', afin: 'std', tab: '4:2 4:4 3:2 3:4 | 2:3 3:4 3:2 4:4', bpm: 84 }
};


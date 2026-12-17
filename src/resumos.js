// ===== Resumos "o que é e para que serve" (texto próprio, com fontes) =====
Object.assign(SRC, {
  dorianW: W('Wikipedia: Dorian mode', 'https://en.wikipedia.org/wiki/Dorian_mode'),
  phrygW: W('Wikipedia: Phrygian mode', 'https://en.wikipedia.org/wiki/Phrygian_mode'),
  lydW: W('Wikipedia: Lydian mode', 'https://en.wikipedia.org/wiki/Lydian_mode'),
  mixoW: W('Wikipedia: Mixolydian mode', 'https://en.wikipedia.org/wiki/Mixolydian_mode'),
  locW: W('Wikipedia: Locrian mode', 'https://en.wikipedia.org/wiki/Locrian_mode'),
  mrPhryg: W('MusicRadar: Easy guitar theory, Phrygian mode', 'https://www.musicradar.com/how-to/easy-guitar-theory-phrygian-mode'),
  gwPhryg: W('Guitar World: o som escuro do modo frígio no metal', 'https://guitarworld.com/lessons/metal-life-how-use-dark-sound-phrygian-mode-s-flatted-intervals'),
  vibrato: W('Wikipedia: Vibrato', 'https://en.wikipedia.org/wiki/Vibrato'),
  skip: W('Wikipedia: String skipping', 'https://en.wikipedia.org/wiki/String_skipping'),
  gwSkip: W('Guitar World: string skipping no solo', 'https://www.guitarworld.com/lessons/string-skipping-lead-guitar'),
  spider: W('Guitar World: spider exercise (exercício cromático)', 'https://www.guitarworld.com/lessons/spider-exercise'),
  capo: W('Wikipedia: Capo', 'https://en.wikipedia.org/wiki/Capo_(musical_device)')
});

const R = (t, o, a, src) => ({ t, o, a, src });
const RESUMO = {
  esc: {
    minPent: R('Pentatônica menor', 'Escala de 5 notas (1, b3, 4, 5, b7) sem nenhum semitom. Ficam de fora o 2º e o b6, as notas que mais costumam soar como choque sobre o acorde.', 'É uma das escalas mais populares para improvisar no rock, no pop e no jazz, e é a base da escala blues. Treina frases seguras sobre progressões menores e de rock, bends nas notas certas e o primeiro mapa do braço inteiro (os 5 desenhos). O mesmo desenho serve para a relativa maior.', ['pent', 'blues']),
    majPent: R('Pentatônica maior', 'Escala de 5 notas (1, 2, 3, 5, 6), também sem semitons. Tem as mesmas notas da pentatônica menor que fica 3 casas abaixo (Dó maior = Lá menor).', 'Serve para solar em músicas em tom maior sem esbarrar na terça errada. Ensina a usar o mesmo desenho com outra nota de repouso, o que dobra o uso de cada desenho que você já sabe.', ['pent']),
    blues: R('Escala blues', 'Pentatônica menor com uma nota a mais, a b5 (a "nota blue"). Fórmula: 1, b3, 4, b5, 5, b7.', 'No blues, a mesma escala costuma ser usada sobre todos os acordes de um blues de 12 compassos. Treina a nota de passagem cromática entre 4 e 5, que dá o sabor blues-rock às frases.', ['blues', 'nct']),
    majBlues: R('Escala blues maior', 'Pentatônica maior com a b3 acrescentada: 1, 2, b3, 3, 5, 6.', 'Serve sobre acordes maiores e dominantes. Treina o movimento b3 → 3 (hammer-on ou slide), clichê do blues-rock que resolve na terça do acorde.', ['blues', 'dom7']),
    mixBlues: R('Pentatônica menor + terça maior', 'Mistura da pentatônica menor com a terça maior: 1, b3, 3, 4, 5, 6, b7.', 'Feita para acordes dominantes (7), como no blues em Lá (A7, D7, E7). Treina usar a b3 como nota de passagem que resolve na 3, a terça do acorde.', ['blues', 'dom7']),
    ionian: R('Escala maior (jônio)', 'Sete notas no padrão tom, tom, semitom, tom, tom, tom, semitom. Tem papel central na música ocidental.', 'Dela saem o campo harmônico (o acorde de cada grau) e os 7 modos. Saber a escala maior em todo o braço é o que permite entender tons, montar acordes e achar qualquer modo.', ['major', 'degree']),
    dorian: R('Modo dórico', 'Igual à menor natural, mas com a 6ª maior. É o 2º modo da escala maior.', 'É o menor "mais claro". Pela teoria acorde-escala, serve sobre acordes m7 e em vamps menores como i–IV (Em–A). Exemplos citados pela Wikipedia: "Oye Como Va" (Tito Puente, famosa com Santana), "Riders on the Storm" (The Doors) e "Another Brick in the Wall" (Pink Floyd).', ['dorianW', 'omt']),
    phrygian: R('Modo frígio', 'Igual à menor natural, mas com a 2ª menor (b2), um semitom acima da tônica. É o 3º modo da escala maior.', 'A b2 dá o som tenso e escuro que aparece em riffs e solos de metal e no flamenco. Treina riffs com pedal na corda solta e o movimento I–bII (Em–F).', ['phrygW', 'mrPhryg', 'gwPhryg']),
    lydian: R('Modo lídio', 'Escala maior com a 4ª aumentada (#4). Essa é a única nota diferente da escala maior; é a nota que dá a cor do modo. 4º modo da escala maior.', 'Pela teoria acorde-escala, serve sobre acordes maiores com sétima maior (maj7), como alternativa ao jônio. Treina dar uma cor diferente a acordes maiores, como no vamp E–F#/E.', ['lydW', 'omt']),
    mixolydian: R('Modo mixolídio', 'Escala maior com a 7ª menor (b7). 5º modo da escala maior; por isso às vezes é chamado de escala dominante.', 'Comum no rock, blues, funk, folk e jazz. Serve sobre acordes dominantes (7) e progressões com bVII, como A–G–D. Exemplos citados pela Wikipedia: "Sweet Child o\' Mine" (Guns N\' Roses), "Sweet Home Alabama" (Lynyrd Skynyrd) e "Thunderstruck" (AC/DC).', ['mixoW', 'omt', 'borrowed']),
    aeolian: R('Eólio (menor natural)', 'A escala menor natural: 1, 2, b3, 4, 5, b6, b7. Tem as mesmas notas da relativa maior, que fica uma terça acima.', 'É a base da escala menor mais comum. Na prática, é a pentatônica menor com o 2º e o b6 acrescentados, o que dá frases mais melódicas no hard rock sobre progressões como Am–F–G.', ['minor', 'mode']),
    locrian: R('Modo lócrio', 'Escala com b2 e b5 (1, b2, b3, 4, b5, b6, b7). É o único modo diatônico em que o acorde da tônica é diminuto, e quase nunca é usado na música popular.', 'O uso prático é sobre o acorde meio-diminuto (m7b5), como o Bm7b5 em Lá menor. No metal aparece em músicas como "Everything Ends" (Slipknot) e "From Mars" (Gojira).', ['locW', 'omt']),
    harmMinor: R('Menor harmônica', 'Menor natural com a 7ª elevada meio tom. Em Lá: G# no lugar de G.', 'A 7ª elevada vira sensível, que puxa para a tônica, e transforma o V em acorde maior/dominante (E7 em Lá menor). O uso principal é sobre esse V7. Teve grande influência no metal e deu origem ao metal neoclássico (Yngwie Malmsteen).', ['harm', 'minor']),
    melMinor: R('Menor melódica', 'Menor com 6ª e 7ª maiores: é a escala maior com a terça menor. No jazz é tocada igual subindo e descendo; na forma clássica, desce como menor natural.', 'Serve sobre acordes m6 e m(maj7). Os modos dela incluem o lídio dominante e a escala alterada, usados no jazz sobre acordes dominantes.', ['jazz', 'minor']),
    phrygDom: R('Frígio dominante', '5º modo da menor harmônica: 1, b2, 3, 4, 5, b6, b7. É a menor harmônica começando no V.', 'Comum no flamenco e em músicas do Oriente Médio, dos Bálcãs e no klezmer. No metal, guitarristas usam a menor harmônica centrada na dominante, o que dá esse sabor frígio. Treina riffs sobre acorde maior com b2 (E–F) e frases sobre o V7 de um tom menor.', ['phrygDom', 'minor']),
    dMetal: R('Menor natural + b5', 'A escala menor natural com a b5 (a nota blue) acrescentada.', 'Usada nos riffs de Drop D deste plano: a b5 entre a 4 e a 5 dá tensão de metal ao riff sem sair do tom menor.', ['blues', 'dropD']),
    dOpen: R('Mixolídio na afinação aberta', 'Escala maior com a 7ª menor (b7), aqui pensada para a afinação Open D5 (D A D A D D).', 'Com as cordas soltas soando, os acordes D5, Dsus2 e Dsus4 saem com um dedo. Tremonti cita a Open D5 como sua afinação aberta favorita.', ['mixoW', 'mrTunings'])
  },
  arp: {
    '': R('Arpejo maior', 'As notas da tríade maior (1, 3, 5) tocadas uma de cada vez.', 'Arpejos são parte importante da improvisação no jazz: tocar as notas do acorde da vez é o jeito mais direto de soar "por dentro" da harmonia. Notas do acorde nos tempos fortes ligam a melodia à progressão.', ['arp', 'triad', 'omt']),
    m: R('Arpejo menor', 'As notas da tríade menor (1, b3, 5) tocadas uma de cada vez.', 'Treina mirar a terça menor, a nota que define o acorde menor. Com o arpejo pronto, você cai numa nota segura em cada troca de acorde.', ['arp', 'triad', 'omt']),
    maj7: R('Arpejo maj7', 'Tríade maior + 7ª maior (1, 3, 5, 7).', 'A 7ª é o que diferencia os tipos de tétrade. Treina mirar a 3ª e a 7ª, as notas que definem o acorde.', ['seventh', 'omt']),
    m7: R('Arpejo m7', 'Tríade menor + 7ª menor (1, b3, 5, b7).', 'Sobre m7, a teoria acorde-escala aceita dórico, frígio ou eólio; o arpejo são as notas comuns aos três, por isso é sempre seguro.', ['seventh', 'omt']),
    '7': R('Arpejo dominante (7)', 'Tríade maior + 7ª menor (1, 3, 5, b7).', 'Tem função de dominante: tensão que pede resolução na tônica. Treina mirar a 3ª e a b7 no blues e no V7 de tons menores.', ['seventh', 'dom7', 'func', 'omt']),
    m7b5: R('Arpejo meio-diminuto (m7b5)', 'Tríade diminuta + 7ª menor (1, b3, b5, b7).', 'Aparece como ii° de um tom menor (Bm7b5 em Lá menor). Pela teoria acorde-escala, combina com o modo lócrio.', ['seventh', 'omt'])
  },
  tec: {
    chrom: R('Exercício cromático (um dedo por casa)', 'Quatro casas seguidas em cada corda, um dedo para cada casa, em ordens diferentes (1-2-3-4, 1-3-2-4, 4-2-3-1).', 'Desenvolve independência, força e destreza dos dedos. Feito com palhetada alternada estrita, também treina a palhetada.', ['spider', 'alt']),
    skip: R('Pular cordas', 'Tocar em cordas que não são vizinhas, saltando uma corda no meio.', 'Usado em solos e riffs de rock e metal para criar intervalos maiores que os de uma escala tocada corda a corda. Paul Gilbert e Eric Johnson são exemplos citados.', ['skip', 'gwSkip']),
    alt: R('Palhetada alternada', 'Palhetadas para baixo e para cima alternadas sem parar, mesmo ao trocar de corda.', 'Aparece em quase todos os estilos com palheta, do jazz ao metal. Em andamentos altos é praticamente obrigatória, e dá som mais consistente e controle do timbre.', ['alt']),
    econ: R('Economy picking', 'Na troca de corda na mesma direção, a palheta continua o movimento em vez de alternar.', 'Reduz o movimento da mão da palhetada e permite mais velocidade com menos palhetadas, principalmente em escalas de 3 notas por corda.', ['econ']),
    legato: R('Legato (hammer-on e pull-off)', 'Notas tocadas pela mão do braço, sem palhetar: hammer-on martela, pull-off puxa a corda. Alternar os dois entre duas notas é o trinado.', 'Deixa as frases mais ligadas e alivia a mão da palhetada, o que ajuda na velocidade. As notas ligadas soam mais fracas que as palhetadas, por isso o treino é deixar o volume igual.', ['hammer']),
    bend: R('Bend', 'Empurrar a corda de lado para subir a altura da nota.', 'Dá uma articulação "vocal" ao solo. A altura não sobe de forma proporcional ao quanto você empurra, então só o ouvido garante a afinação: por isso o exercício toca a nota-alvo antes.', ['bend']),
    vibrato: R('Vibrato', 'Variação regular e pulsante da altura da nota.', 'É o que acrescenta expressão a uma nota longa. No exercício, o vibrato fica preso ao tempo (2 e depois 4 oscilações por tempo), para não virar um tremido sem controle.', ['vibrato']),
    palm: R('Palm mute', 'A lateral da mão da palhetada encosta nas cordas perto da ponte enquanto palheta.', 'É o responsável pelo "chug" e pelo peso das guitarras distorcidas no rock e no metal. Treina o galope e a precisão rítmica da mão direita.', ['palm']),
    sweep: R('Sweep', 'Uma nota por corda em cordas vizinhas, num único movimento "varrido" da palheta.', 'É usado para tocar arpejos em alta velocidade. Surgiu com guitarristas de jazz nos anos 1950 e ficou famoso no rock com o shred dos anos 1980.', ['sweep', 'arp']),
    tap: R('Tapping', 'A mão da palhetada martela a corda contra o braço e puxa a corda para a nota presa pela outra mão.', 'Permite intervalos que uma mão sozinha não alcança, com fluidez em alta velocidade. Eddie Van Halen popularizou a técnica no fim dos anos 1970.', ['tap'])
  },
  acordes: {
    power: R('Power chords', 'Tônica e quinta (às vezes com a oitava). Sem a terça, não é nem maior nem menor.', 'A quinta é quase a razão 3:2 perfeita, por isso o acorde continua claro mesmo com muita distorção. É elemento-chave do rock, do metal e do punk.', ['power']),
    sus: R('Acordes sus e add9', 'sus2 e sus4 trocam a terça pela 2ª ou pela 4ª; add9 mantém a terça e soma a 9ª.', 'Sem a terça, o som fica aberto e ambíguo; na música popular é comum deixar o sus sem resolver. Cordas soltas soando com notas presas são parte do som de Alter Bridge.', ['sus', 'add', 'mrLesson']),
    dropD: R('Drop D', 'Só a 6ª corda desce 1 tom, para Ré (D A D G B E).', 'O power chord na 6ª corda sai com um dedo só e a guitarra ganha dois semitons a mais no grave. É muito usada no metal.', ['dropD']),
    openD5: R('Open D5', 'Afinação D A D A D D: com todas as cordas soltas, soa um D5.', 'Permite deixar cordas soltas soando junto das notas presas, como nos riffs do exercício. Tremonti cita a Open D5 como sua favorita.', ['mrTunings'])
  },
  quiz: {
    campo: R('Campo harmônico e funções', 'Os acordes que nascem de cada grau da escala maior e o papel de cada um: tônica (repouso), subdominante (prepara) e dominante (tensão que resolve na tônica).', 'Permite prever os acordes de uma música, tirar músicas mais rápido e escolher as notas-alvo do solo.', ['degree', 'func', 'primary']),
    tom: R('Achar o tom e escolher a escala', 'Identificar o tom pelos acordes e escolher a escala para cada acorde (teoria acorde-escala).', 'É o que liga a teoria ao improviso: primeiro a escala do tom, depois o ajuste nos acordes de fora (ex.: G# no E7 de Lá menor).', ['omt', 'chordScale'])
  },
  ear: {
    int: R('Treino de intervalos', 'Treino auditivo: reconhecer alturas, intervalos, melodias, acordes e ritmos só de ouvido.', 'Reconhecer intervalos é a base para tirar músicas sem tablatura e para tocar no improviso o que você ouve na cabeça.', ['ear', 'intRec']),
    riff: R('Tirar riff de ouvido', 'Descobrir as notas e o ritmo de uma gravação sem tablatura.', 'Professores recomendam transcrever gravações como treino de ritmo, melodia e harmonia ao mesmo tempo.', ['ear'])
  },
  impro: R('Improviso sobre a base', 'Aplicar a escala do dia sobre uma progressão de acordes, em loop.', 'Notas do acorde nos tempos fortes ligam a melodia à progressão; as outras notas da escala viram caminho entre elas.', ['omt'])
};
const WARM_TEC = { C1: 'chrom', C2: 'chrom', C3: 'chrom', S1: 'skip', P1: 'alt', E1: 'econ', G1: 'legato', G2: 'legato', B1: 'bend', V1: 'vibrato', M1: 'palm', W1: 'sweep', W2: 'sweep', K1: 'tap' };
// Técnicas presentes numa tab (para o resumo do lick)
const TAB_TEC = [
  [/b/, 'bend', 'bend', 'sobe a altura empurrando a corda; confira a afinação pelo ouvido'],
  [/~/, 'vibrato', 'vibrato', 'oscilação regular da altura, no tempo da música'],
  [/[hp]/, 'legato', 'hammer-on / pull-off', 'notas ligadas sem palhetar, com volume igual'],
  [/\//, null, 'slide', 'deslize mantendo a pressão; só a primeira nota é palhetada'],
  [/t/, 'tap', 'tapping', 'a mão da palhetada martela e puxa a corda'],
  [/m/, 'palm', 'palm mute', 'lateral da mão da palhetada encostada perto da ponte']
];
function tabTecs(tab) { const s = String(tab).replace(/^\s+/, ''); return TAB_TEC.filter(([re]) => s.split(/\s+/).some(tok => { const f = tok.split(':')[1] || ''; return re.test(f); })); }
function resumoEsc(esc) { return esc.startsWith('chord:') ? RESUMO.arp[esc.slice(6)] : RESUMO.esc[esc]; }

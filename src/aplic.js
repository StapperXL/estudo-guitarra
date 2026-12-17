// "Na música": exemplos de músicas conhecidas de rock e pop para cada Aplicação musical.
// Cada frase diz só o que a fonte citada afirma; onde a música está em outro tom, o tom é dito.
Object.assign(SRC, {
  louderStairway: ['Louder (Total Guitar): Jimmy Page and Stairway to Heaven, anatomy of a guitar classic', 'https://www.loudersound.com/features/jimmy-page-and-stairway-to-heaven-anatomy-of-a-guitar-classic'],
  gwMinPent: ['Guitar World: How to master the minor pentatonic', 'https://www.guitarworld.com/lessons/techniques/how-to-master-the-minor-pentatonic'],
  gwBetts: ['Guitar World: Dickey Betts lesson, Allman Brothers scales', 'https://www.guitarworld.com/lessons/dickey-betts-lesson-allman-brothers-scales-guitar'],
  fenderSmoke: ['Fender: One Track Mind, Smoke on the Water', 'https://www.fender.com/articles/fender-performances/one-track-mind-theres-no-smoke-on-the-water-without-fire'],
  gwMaj3: ['Guitar World: The major 3rd is the key to a killer blues solo', 'https://www.guitarworld.com/lessons/the-major-3rd-is-the-key-to-a-killer-blues-solo-heres-why'],
  htOye: ['Hooktheory TheoryTab: Santana, Oye Como Va', 'https://www.hooktheory.com/theorytab/view/santana/oye-como-va'],
  mrMixo: ['MusicRadar: Easy guitar theory, Mixolydian mode', 'https://musicradar.com/how-to/easy-guitar-theory-mixolydian-mode'],
  gwLydian: ['Guitar World: Guitar modes lesson 4, the Lydian mode', 'https://www.guitarworld.com/lessons/guitar-modes-lesson-4-it-differs-from-the-major-scale-on-just-one-note-but-has-a-radically-different-sound-heres-how-the-lydian-mode-works'],
  dumPhryg: ['Dummies (Rock Guitar For Dummies): How to play Phrygian mode on the guitar', 'https://www.dummies.com/article/academics-the-arts/music/instruments/guitar/how-to-play-phrygian-mode-on-the-guitar-154772/'],
  mrMisirlou: ["MusicRadar: Learn how to play Dick Dale's Misirlou riff", 'https://www.musicradar.com/how-to/learn-how-to-play-dick-dales-iconic-misirlou-guitar-riff'],
  gwMelMin: ['Guitar World: Using the melodic minor scale in songwriting and guitar licks', 'https://www.guitarworld.com/lessons/using-the-melodic-minor-scale-in-songwriting-and-guitar-licks'],
  htSave: ['Hooktheory TheoryTab: Eagle-Eye Cherry, Save Tonight', 'https://hooktheory.com/theorytab/view/eagle-eye-cherry/save-tonight'],
  gwGallop: ['Guitar World: Iron Maiden gallop guitar', 'https://www.guitarworld.com/lessons/iron-maiden-gallop-guitar'],
  mrKilling: ['MusicRadar: Weekend riff, Rage Against The Machine, Killing In The Name', 'https://www.musicradar.com/tuition/guitars/weekend-riff-rage-against-the-machine-killing-in-the-name-608457'],
  gwPower: ['Guitar World: How to play powerchord riffs', 'https://www.guitarworld.com/lessons/beginner-guitar-how-to-play-powerchord-riffs'],
  muInt: ['Musical U: Interval reference songs that you have actually heard of', 'https://www.musical-u.com/learn/interval-reference-songs-that-youve-actually-heard-of/'],
  musiccaInt: ['Musicca: Interval song chart', 'https://www.musicca.com/interval-song-chart']
});
// m: música, a: artista, t: o que a fonte diz e a ligação com o exercício, src: fontes
const APLIC = {
  L1: [{ m: 'Stairway to Heaven', a: 'Led Zeppelin', t: 'a música está em Lá menor e o lick que abre o solo de Jimmy Page sai da pentatônica de Lá menor, com bends, vibrato, hammer-ons e pull-offs.', src: ['louderStairway'] }],
  L2: [{ m: 'Welcome to the Jungle', a: "Guns N' Roses", t: 'a Guitar World cita o solo de Slash como baseado na pentatônica menor, a mesma escala deste lick.', src: ['gwMinPent'] }],
  L4: [{ m: 'Wishing Well', a: 'Free', t: 'o riff principal de Paul Kossoff desce a pentatônica de Mi menor (E G A B D), o mesmo tom e a mesma escala destes bends.', src: ['gwMinPent'] }],
  L5: [{ m: "Ramblin' Man", a: 'The Allman Brothers Band', t: 'Dickey Betts toca na pentatônica maior (em Sol); a ideia é a mesma desta frase: o desenho da menor relativa, resolvendo na tônica maior.', src: ['gwBetts'] }],
  L6: [{ m: 'Jessica', a: 'The Allman Brothers Band', t: 'a Guitar World liga este clássico à pentatônica maior de Sol, o mesmo tom e a mesma escala deste lick.', src: ['gwBetts'] }],
  L7: [{ m: 'Smoke on the Water', a: 'Deep Purple', t: 'o riff é uma melodia da escala blues de Sol menor; a nota Db da segunda frase é a b5, a mesma nota de passagem deste lick (aqui em Lá: Eb).', src: ['fenderSmoke'] }],
  L8: [{ m: "I Ain't Superstitious", a: 'Howlin\' Wolf', t: 'a Guitar World cita esta música como exemplo de subir a terça menor para a terça maior sobre o acorde dominante, recurso usado por Hendrix, Jeff Beck e Stevie Ray Vaughan.', src: ['gwMaj3'] }],
  L10: [{ m: 'Oye Como Va', a: 'Santana', t: 'está em Lá dórico, com Am7 e D se alternando; o D maior traz a 6ª maior (F#) que define o dórico. Use o seletor de tom para tocar este lick em Lá.', src: ['htOye'] }],
  L11: [{ m: 'Sweet Home Alabama', a: 'Lynyrd Skynyrd', t: 'a MusicRadar a usa como exemplo de progressão e riff em Ré mixolídio, o mesmo som deste lick (aqui em Lá).', src: ['mrMixo'] }],
  L12: [{ m: 'Flying in a Blue Dream', a: 'Joe Satriani', t: 'a Guitar World recomenda ouvir esta música para sentir como o lídio soa diferente da escala maior.', src: ['gwLydian'] }],
  L13: [{ m: 'Wherever I May Roam', a: 'Metallica', t: 'em Mi frígio, o mesmo tom e o mesmo modo deste lick.', src: ['dumPhryg'] }, { m: 'Symphony of Destruction', a: 'Megadeth', t: 'também em Mi frígio.', src: ['dumPhryg'] }],
  L14: [{ m: "Sweet Child O' Mine", a: "Guns N' Roses", t: 'a Guitar World cita o solo de Slash como exemplo de uso da escala menor harmônica.', src: ['gwMinPent'] }],
  L15: [{ m: 'Misirlou', a: 'Dick Dale', t: 'a frase principal usa a escala "double harmonic" de Mi (E F G# A B C D#): o mesmo começo E F G# deste frígio dominante; só a 7ª muda (D# em vez de D).', src: ['mrMisirlou'] }],
  L16: [{ m: 'Yesterday', a: 'The Beatles', t: 'a Guitar World diz que a escala menor melódica foi a base de Yesterday, para dar leveza à melodia.', src: ['gwMelMin'] }],
  L17: [{ m: 'Save Tonight', a: 'Eagle-Eye Cherry', t: 'a introdução é exatamente Am–F–C–G em Lá menor; verso e refrão usam os mesmos acordes começando em C (C–G–Am–F).', src: ['htSave'] }],
  L18: [{ m: 'Stairway to Heaven', a: 'Led Zeppelin', t: 'o lick que abre o solo, na pentatônica de Lá menor, estabelece o tema do resto do solo: é a ideia de motivo deste exercício.', src: ['louderStairway'] }],
  R1: [{ m: 'Run to the Hills', a: 'Iron Maiden', t: 'a Guitar World a chama de grande exemplo do galope, tocado com palhetada baixo-baixo-cima e palm mute leve (a música não está em Drop D; o ritmo é o mesmo).', src: ['gwGallop'] }],
  R2: [{ m: 'Killing in the Name', a: 'Rage Against the Machine', t: 'riff de Tom Morello em Drop D, a mesma afinação deste exercício.', src: ['mrKilling'] }],
  R3: [{ m: 'Open Your Eyes', a: 'Alter Bridge', t: 'Mark Tremonti a toca em Open D5, a mesma afinação deste riff; ele diz que é a afinação favorita dele.', src: ['mrTunings', 'gwTremonti'] }],
  R4: [{ m: 'Paranoid', a: 'Black Sabbath', t: 'o verso é feito de power chords com palm mute de Tony Iommi, a mesma técnica deste riff.', src: ['gwPower'] }],
  E1: [{ m: 'Wishing Well', a: 'Free', t: 'riff que desce a pentatônica de Mi menor nas cordas graves, como este.', src: ['gwMinPent'] }],
  E2: [{ m: 'Smoke on the Water', a: 'Deep Purple', t: 'riff de quatro notas da escala blues de Sol menor; este riff usa a mesma família de notas, em Lá menor.', src: ['fenderSmoke'] }],
  E3: [{ m: 'Killing in the Name', a: 'Rage Against the Machine', t: 'riff em Drop D com a 6ª corda solta como base, a mesma afinação deste.', src: ['mrKilling'] }],
  E4: [{ m: 'Colorado Bulldog', a: 'Mr. Big', t: 'a introdução de Paul Gilbert fica em Mi menor (pentatônica, 3 notas por corda), o mesmo tom deste riff.', src: ['gwMinPent'] }]
};
// referências de intervalo ascendente (semitons -> músicas), tiradas das listas citadas
const INT_MUS = {
  1: ["A Hard Day's Night (The Beatles)", 'She Will Be Loved (Maroon 5), no verso'],
  2: ['Today Was a Fairytale (Taylor Swift), nas duas primeiras palavras'],
  3: ['Poker Face (Lady Gaga)', 'Firework (Katy Perry), nas duas primeiras palavras'],
  4: ['Some Nights (fun.), na primeira frase'],
  5: ['Rolling in the Deep (Adele), no refrão'],
  6: ['Purple Haze (Jimi Hendrix), riff de abertura', 'YYZ (Rush), riff de abertura'],
  7: ['Bad Romance (Lady Gaga), no gancho da abertura'],
  8: ['In My Life (The Beatles), introdução', 'We Are Young (fun.)'],
  9: ['Call Me Maybe (Carly Rae Jepsen), no refrão', 'My Way (Frank Sinatra)'],
  10: ['The Winner Takes It All (ABBA), refrão'],
  11: ['Popular (Nada Surf)', "Don't Know Why (Norah Jones), nas duas primeiras palavras"],
  12: ['Ironic (Alanis Morissette)', 'Party Rock Anthem (LMFAO), no refrão']
};
const INT_NOME = ['', '2ª menor', '2ª maior', '3ª menor', '3ª maior', '4ª justa', 'trítono', '5ª justa', '6ª menor', '6ª maior', '7ª menor', '7ª maior', 'oitava'];
function aplicHtml(id) {
  const L = APLIC[id]; if (!L) return '';
  return `<div class="namusica"><b>Na música:</b> ${L.map(x => `<i>${esc(x.m)}</i> (${esc(x.a)}): ${esc(x.t)}`).join(' ')}<p class="src">Fonte: ${srcLinks([...new Set(L.flatMap(x => x.src))])}</p></div>`;
}
function intMusHtml(set) {
  const it = (set || []).filter(n => INT_MUS[n]);
  if (!it.length) return '';
  return `<div class="namusica"><b>Na música (para reconhecer cada intervalo subindo):</b><ul>${it.map(n => `<li><b>${INT_NOME[n]}</b>: ${INT_MUS[n].map(esc).join('; ')}</li>`).join('')}</ul><p class="src">Fontes: ${srcLinks(['muInt', 'musiccaInt'])}</p></div>`;
}

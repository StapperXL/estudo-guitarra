// Teste do player: seletor de BPM em degraus de 5 e repetição alinhada ao compasso (1 compasso de contagem).
// Registra no AudioContext a hora de cada clique e de cada nota, e confere a grade.
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const url = process.argv[2] || 'http://127.0.0.1:8765/';
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => {
    window.__ev = []; const st = AudioScheduledSourceNode.prototype.start;
    AudioScheduledSourceNode.prototype.start = function (when) { const f = this.frequency ? this.frequency.value : 0, click = this.type === 'square' && (f === 1760 || f === 1175); window.__ev.push({ k: click ? (f === 1760 ? 'C1' : 'c') : 'n', t: when || this.context.currentTime }); return st.apply(this, arguments); };
  });
  // 1) BPM em degraus no dia 1
  await p.goto(url + '#s1d1'); await p.waitForTimeout(900);
  const lad = await p.$$eval('[data-pbpm]', ss => ss.map(s => [...s.options].map(o => o.textContent).join(', ')));
  console.log('BPM por player (dia 1):'); lad.forEach(x => console.log('  ' + x));
  // 2) repetição: técnica Palhetada alternada (8 colcheias = 1 compasso) e Sweep (5 tercinas, compasso incompleto)
  for (const id of ['tecpalhetada', 'tecsweep']) {
    await p.goto(url + '#tecnicas'); await p.waitForTimeout(700);
    const sel = `[data-pl="${id}"]`;
    const opts = await p.$$eval(`${sel} [data-pbpm] option`, o => o.map(x => x.value)); const bpm = opts[opts.length - 1];
    await p.selectOption(`${sel} [data-pbpm]`, bpm); await p.check(`${sel} [data-ploop]`); await p.check(`${sel} [data-pcnt]`); await p.uncheck(`${sel} [data-pclk]`);
    await p.evaluate(() => { window.__ev = []; }); await p.click(`${sel} [data-pplay]`);
    const beat = 60 / bpm, bar = 4 * beat; await p.waitForTimeout((bar * 4 + 1.2) * 1000);
    const texts = await p.$eval(`${sel} .ptech`, e => e.textContent);
    await p.click(`${sel} [data-pplay]`);
    const ev = await p.evaluate(() => window.__ev);
    const clicks = ev.filter(e => e.k !== 'n').map(e => e.t), notes = ev.filter(e => e.k === 'n').map(e => e.t).sort((a, b) => a - b);
    const t0 = clicks[0] + bar; // começo da 1ª volta após a contagem
    const firstNotes = [...new Set(notes.map(t => t.toFixed(3)))].map(Number);
    const v2 = firstNotes.find(t => t > t0 + 0.01 && firstNotes.indexOf(t) > 0 && t - t0 > bar - 0.01 && (t - t0) > (firstNotes.filter(x => x < t).slice(-1)[0] - t0) + beat);
    const restClicks = clicks.filter(t => t > t0 + 0.01);
    console.log(`${id} @${bpm} BPM: contagem ${clicks.slice(0, 4).map(t => ((t - clicks[0]) / beat).toFixed(2)).join(' ')} tempos | 1ª nota ${((notes[0] - clicks[0]) / beat).toFixed(2)} | cliques da pausa em ${restClicks.slice(0, 4).map(t => ((t - t0) / beat).toFixed(2)).join(' ')} tempos após o início | 2ª volta começa ${v2 ? ((v2 - t0) / beat).toFixed(2) : '?'} tempos após o início (${v2 ? ((v2 - t0) / bar).toFixed(3) : '?'} compassos) | texto: ${texts}`);
  }
  console.log('ERROS:', errs.length ? errs : 'nenhum'); await b.close();
})();

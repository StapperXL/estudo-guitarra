// Teste: barra de blocos mostra os 5, fechar aba recolhível para o som, exemplo do "Como pensar", teto de BPM em dobro.
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const url = process.argv[2] || 'http://127.0.0.1:8765/';
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const out = [], errs = [];
  for (const w of [1280, 1024, 800, 420]) {
    const p = await b.newPage({ viewport: { width: w, height: 800 } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto(url + '#s3d2'); await p.waitForTimeout(700);
    const r = await p.$$eval('.bchip', x => x.map(c => { const q = c.getBoundingClientRect(); return q.width > 30 && q.right <= innerWidth + 1 && q.left >= 0; }));
    out.push(`largura ${w}: chips visíveis ${r.filter(Boolean).length}/${r.length}`);
    if (w === 1280) {
      await p.click('.bchip:has-text("Improviso")'); await p.waitForTimeout(200);
      await p.click('#b-impro .iex[data-iex="S"] summary');
      const pl = await p.$eval('#b-impro .iex[data-iex="S"] [data-pl]', e => e.dataset.pl);
      out.push('Ex2 BPM: ' + await p.$eval(`[data-pl="${pl}"] [data-pbpm]`, e => [...e.options].map(o => o.value).join(',')));
      await p.click(`[data-pl="${pl}"] [data-pplay]`); await p.waitForTimeout(1500);
      const before = await p.$$eval("[data-pplay]", x => x.some(e => e.textContent === "Pausar"));
      await p.click('#b-impro .iex[data-iex="S"] summary'); await p.waitForTimeout(300);
      out.push(`fechar aba: tocando antes ${before}, depois ${await p.$$eval("[data-pplay]", x => x.some(e => e.textContent === "Pausar"))}`);
      await p.click('#b-impro .icomo summary'); await p.waitForTimeout(200);
      out.push('Como pensar: ' + await p.$eval('#b-impro .icomo', e => e.querySelector('.iroute').textContent.replace(/\s+/g, ' ') + ' | player ' + !!e.querySelector('[data-pl]')));
      const pc = await p.$eval('#b-impro .icomo [data-pl]', e => e.dataset.pl); await p.click(`[data-pl="${pc}"] [data-pplay]`); await p.waitForTimeout(5500);
      out.push('Como pensar tocando, anel no mapa: ' + await p.$$eval('#b-impro .ilive .icur', x => x.length));
      await p.click('#b-impro [data-itr="ta"]'); await p.waitForTimeout(200);
      out.push('aba meio tom acima: ' + await p.$eval('#b-impro [data-itrp="ta"]', e => (e.hidden ? 'escondida ' : 'visível ') + e.querySelector('.iroute').textContent.replace(/\s+/g, ' ') + ' | tab ' + e.querySelector('pre.tab').textContent.split('\n').slice(0, 7).join(' / ').slice(0, 300)));
      const pt = await p.$eval('#b-impro [data-itrp="ta"] [data-pl]', e => e.dataset.pl); await p.click(`[data-pl="${pt}"] [data-pplay]`); await p.waitForTimeout(800);
      await p.click('#b-impro [data-itr="te"]'); await p.waitForTimeout(300);
      out.push('trocou p/ cercadura, ainda tocando: ' + await p.$$eval("[data-pplay]", x => x.some(e => e.textContent === "Pausar")) + ' | ' + await p.$eval('#b-impro [data-itrp="te"]', e => e.querySelector('.iroute').textContent.replace(/\s+/g, ' ')));
      await p.click('#b-impro .icomo summary'); await p.waitForTimeout(300); out.push('fechou Como pensar, tocando: ' + await p.$$eval("[data-pplay]", x => x.some(e => e.textContent === "Pausar")));
    }
    await p.close();
  }
  out.push('erros: ' + (errs.join(' | ') || 'nenhum')); console.log(out.join('\n')); await b.close();
})();

// Teste: ao tocar, a seção vem para a frente; ao pausar, volta. Cobre exercício, revisão, Técnicas e Improviso. "shots" gera os prints das 5 versões.
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const shots = process.argv[2] === 'shots', b = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] }), errs = [], U = 'http://127.0.0.1:8765/';
  const mk = async (ds, w = 1600, h = 950) => { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: ds }); p.on('pageerror', e => errs.push(e.message)); return p; };
  const vis = async (p, s) => { for (const x of await p.$$(s)) if (await x.isVisible()) return x; };
  if (shots) {
    await Promise.all([1, 2, 3, 4, 5].map(async n => { const p = await mk(2); await p.goto(U + '#s1d1'); await p.waitForTimeout(700); await p.evaluate(n => { __foc.style = String(n); }, n); await (await vis(p, '[data-pplay]')).click(); await p.waitForTimeout(6200); await p.screenshot({ path: `/tmp/w30-${n}.png` }); }));
  } else {
    const st = (p) => p.evaluate(() => { const e = document.querySelector('.foc'); if (!e) return 'nada em destaque'; const r = e.getBoundingClientRect(), m = document.elementFromPoint(r.x + r.width / 2, Math.max(r.y + 60, 200)); return `${e.className || e.id} topo ${Math.round(r.top)} base ${Math.round(r.bottom)} de ${innerHeight}, largura ${Math.round(r.width)}/${document.documentElement.clientWidth}, por cima: ${e.contains(m)}`; });
    await Promise.all([['exercício', '#s1d1', '[data-pplay]'], ['revisão', '#s1d5', '[data-pplay]'], ['Técnicas', '#tecnicas', '[data-pplay]'], ['Improviso', '#s1d1', '[data-bt]', 1], ['celular', '#s1d1', '[data-pplay]', 0, 390, 844]].map(async ([n, h, s, imp, w, hh]) => {
      const p = await mk(1, w, hh); await p.goto(U + h); await p.waitForTimeout(700); if (imp) { await p.evaluate(() => document.querySelector('[data-dview="all"]').click()); await p.waitForTimeout(300); }
      const bt = await vis(p, s); await bt.click(); await p.waitForTimeout(2600); const on = await st(p); await p.screenshot({ path: `/tmp/w30-t-${n}.png` }); const p0 = await p.evaluate(() => scrollY); await bt.click(); await p.waitForTimeout(700);
      console.log(`${n}: ${on} | pausado: ${await st(p)}, sobras ${await p.evaluate(() => document.querySelectorAll('.focpath,.focout,.fockeep').length)}`);
      if (n === 'exercício') { await bt.click(); await p.waitForTimeout(500); await p.evaluate(() => { location.hash = '#plano'; }); await p.waitForTimeout(500); console.log('trocar de página: destaque ligado =', await p.evaluate(() => document.body.classList.contains('focon'))); }
    }));
  }
  console.log('erros:', errs.join(' | ') || 'nenhum'); await b.close();
})();

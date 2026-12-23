// Teste: notas com disco branco translúcido e braço 3D (perspectiva) nos exercícios e no Improviso. Prints /tmp/w28-*.png
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: +(process.env.DS || 1) }); const errs = [], out = [];
  p.on('pageerror', e => errs.push(e.message));
  const U = 'http://127.0.0.1:8765/';
  await p.goto(U + '#s1d1'); await p.waitForTimeout(800);
  out.push('3D ligado: ' + await p.evaluate(() => document.body.classList.contains('n3t') + ' | transform ' + [...document.querySelectorAll('.pboard svg.fb, .fbwrap>svg.fb')].filter(x => x.getBoundingClientRect().width > 0).map(x => getComputedStyle(x).transform.slice(0, 18)).join(',')));
  const play = (await p.$$('[data-pplay]')).find ? null : null; const pls = await p.$$('[data-pplay]'); let pl0 = null; for (const x of pls) if (await x.isVisible()) { pl0 = x; break; } const play2 = pl0; if (play2) { await play2.click(); await p.waitForTimeout(5500); }
  const fb = await p.$('.fb.anim'); if (fb) { await fb.scrollIntoViewIfNeeded(); await p.waitForTimeout(400); }
  await p.screenshot({ path: '/tmp/w28-exercicio.png' });
  out.push('nota tocando: ' + await p.evaluate(() => document.querySelectorAll('.fb .adot').length));
  await p.goto(U + '#s1d1'); await p.waitForTimeout(500); await p.evaluate(() => { const t = [...document.querySelectorAll('.bchips button, [data-blk]')].find(x => /Improviso/.test(x.textContent)); if (t) t.click(); }); await p.waitForTimeout(800);
  const ib = await p.$('.iboard'); if (ib) { await ib.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); }
  await p.screenshot({ path: '/tmp/w28-impro.png' });
  await p.goto(U + '#ajustes'); await p.waitForTimeout(400); await p.selectOption('#n3pref', '0'); await p.waitForTimeout(200);
  out.push('2D pelos Ajustes: ' + await p.evaluate(() => !document.body.classList.contains('n3t')));
  await p.selectOption('#n3pref', '1');
  out.push('erros: ' + (errs.join(' | ') || 'nenhum')); console.log(out.join('\n')); await b.close();
})();

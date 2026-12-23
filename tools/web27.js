// Teste: visual Holomesa + braço 3D em Acordes (carrega, clique abre o menu, girar, 2D/3D, constelação). Prints /tmp/w27-*.png
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const DS = +(process.env.DS || 1), p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: DS }); const errs = [], out = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const U = process.env.U || 'http://127.0.0.1:8765/';
  await p.goto(U + '#acordes-Em7'); await p.waitForFunction(() => window.__n3ok, null, { timeout: 20000 }).catch(() => out.push('3D NÃO carregou'));
  await p.click('.accard:nth-child(4)'); await p.waitForTimeout(1200);
  out.push('3D: ' + await p.evaluate(() => !!document.querySelector('#ac-neck canvas')) + ' | botão: ' + await p.textContent('#ac-view'));
  const c = await p.$('#ac-neck canvas'); await p.evaluate(() => document.querySelector('.acneck').scrollIntoView({ block: 'start' })); await p.waitForTimeout(300); const bb = await c.boundingBox();
  await p.mouse.click(bb.x + bb.width * .5, bb.y + bb.height * .55); await p.waitForTimeout(500);
  out.push('clique: ' + await p.textContent('#ac-info') + ' | menu: ' + await p.evaluate(() => { const m = document.querySelector('#acpop'); return m ? m.querySelector('.aph').textContent : 'não abriu'; }));
  await p.screenshot({ path: '/tmp/w27-3d.png' });
  await p.mouse.click(10, 300); await p.mouse.move(bb.x + bb.width * .5, bb.y + bb.height * .5); await p.mouse.down(); await p.mouse.move(bb.x + bb.width * .62, bb.y + bb.height * .42, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(400);
  await c.screenshot({ path: '/tmp/w27-girado.png' });
  out.push('constelação: ' + await p.evaluate(() => [...document.querySelectorAll('.acreg span')].map(x => x.textContent).join(' / ') + ' | ' + document.querySelector('.acmap').textContent));
  await p.click('#ac-view'); await p.waitForTimeout(400); out.push('2D: notas ' + await p.evaluate(() => document.querySelectorAll('#ac-neck .acn.in').length) + ' | botão: ' + await p.textContent('#ac-view'));
  await p.screenshot({ path: '/tmp/w27-2d.png' }); await p.click('#ac-view'); await p.waitForTimeout(300);
  for (const [n, h] of [['dia', '#s1d1'], ['tec', '#tecnicas'], ['prog', '#progresso']]) { await p.goto(U + h); await p.waitForTimeout(900); await p.screenshot({ path: `/tmp/w27-${n}.png` }); }
  await p.setViewportSize({ width: 390, height: 844 }); await p.goto(U + '#acordes-Em7'); await p.waitForFunction(() => document.querySelector('#ac-neck canvas'), null, { timeout: 20000 }).catch(() => { }); await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/w27-cel.png' });
  out.push('celular rolagem lateral: ' + await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1));
  out.push('erros: ' + (errs.join(' | ') || 'nenhum')); console.log(out.join('\n')); await b.close();
})();

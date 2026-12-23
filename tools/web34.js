// Teste: página inicial Hub radial (abre por padrão, 10 seções + Hoje, links, anel anima, metrônomo pulsa, teclado, celular). Prints /tmp/w34-*.png
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] }), errs = [], U = 'http://127.0.0.1:8765/';
  const p = await b.newPage({ viewport: { width: 1600, height: 1000 } }); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(U); await p.waitForTimeout(1500);
  console.log('abre no hub:', !!(await p.$('#hub')), '| nós:', (await p.$$('.hubnode')).length, '| nav ativo:', await p.evaluate(() => document.querySelector('nav a.on') && document.querySelector('nav a.on').textContent));
  const px = async () => p.evaluate(() => { const c = document.querySelector('.hubring'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 30) n++; return n; });
  const a1 = await px(); await p.waitForTimeout(400); const a2 = await px(); console.log('anel desenhado:', a1 > 1000, '| anima:', a1 !== a2);
  await p.hover('.hubnode[data-hub="acordes"]'); await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/w34-hub.png' });
  console.log('linha acesa no hover:', await p.evaluate(() => document.querySelectorAll('.hublines line.on').length));
  // aro giratório: arrastar em círculo (2 casas no sentido horário), roda do mouse, setas e Enter
  const sel = () => p.evaluate(() => [__hub.sel, document.querySelector('.hubnode.sel b').textContent, document.querySelector('.hubnode.sel').style.top]);
  const bz = await (await p.$('.hubbezel')).boundingBox(), cx = bz.x + bz.width / 2, cy = bz.y + bz.height / 2, r = bz.width * .44;
  await p.mouse.move(cx, cy - r); await p.mouse.down(); for (let k = 1; k <= 16; k++) { const a = -Math.PI / 2 + k / 16 * (2 * Math.PI / 10 * 2); await p.mouse.move(cx + Math.cos(a) * r, cy + Math.sin(a) * r); await p.waitForTimeout(16); }
  await p.waitForTimeout(150); await p.screenshot({ path: '/tmp/w34-girando.png' }); await p.mouse.up(); await p.waitForTimeout(400);
  console.log('arrastou 2 casas:', JSON.stringify(await sel()));
  await p.mouse.move(cx, cy); await p.mouse.wheel(0, 120); await p.waitForTimeout(400); console.log('roda do mouse +1:', JSON.stringify(await sel()));
  await p.focus('.hubbezel'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(300); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(400); console.log('setas -2:', JSON.stringify(await sel()));
  await p.screenshot({ path: '/tmp/w34-aro.png' });
  await p.keyboard.press('Enter'); await p.waitForTimeout(600); console.log('Enter abre:', await p.evaluate(() => location.hash)); await p.goto(U + '#inicio'); await p.waitForTimeout(800);
  console.log('volta com a posição:', JSON.stringify(await sel()), '| clique no centro ainda abre o dia:', await (async () => { await p.click('.hubcore'); await p.waitForTimeout(600); const h = await p.evaluate(() => location.hash); await p.goto(U + '#inicio'); await p.waitForTimeout(600); return h; })());
  // metrônomo: o anel pulsa
  await p.click('#metplay').catch(() => {}); await p.waitForTimeout(800);
  console.log('metrônomo ligado:', await p.evaluate(() => document.querySelector('#hubtip').textContent));
  await p.click('#metplay').catch(() => {});
  // teclado: Tab chega nos nós; Enter abre
  await p.focus('.hubnode[data-hub="editor"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(800); console.log('Enter no Editor abre:', await p.evaluate(() => location.hash));
  await p.goto(U + '#inicio'); await p.waitForTimeout(800); await p.click('.hubcore'); await p.waitForTimeout(1000); console.log('centro abre o dia:', await p.evaluate(() => location.hash), !!(await p.$('[data-done]')));
  for (const k of ['plano', 'revisao', 'progresso', 'tecnicas', 'acordes', 'musicas', 'afinador', 'fontes', 'ajustes']) { await p.goto(U + '#inicio'); await p.waitForTimeout(300); await p.click(`.hubnode[data-hub="${k}"]`); await p.waitForTimeout(400); if (await p.evaluate(() => location.hash) !== '#' + k) console.log('link errado:', k); }
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); m.on('pageerror', e => errs.push(e.message)); await m.goto(U + '#inicio'); await m.waitForTimeout(1200);
  console.log('celular rolagem lateral:', await m.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)); await m.screenshot({ path: '/tmp/w34-celular.png' });
  const t = await b.newPage({ viewport: { width: 1366, height: 768 } }); await t.goto(U + '#inicio'); await t.waitForTimeout(1000); await t.screenshot({ path: '/tmp/w34-1366.png' });
  console.log('erros:', errs.join(' | ') || 'nenhum'); await b.close();
})();

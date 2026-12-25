// Teste: aro do Hub no iPhone (toque e arraste de verdade via CDP): girar com o dedo no anel, inércia (peteleco), detentes com clique, seção do topo acende, toque abre. Prints /tmp/w35-*.png
const { chromium, devices } = require(process.env.PW || 'playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] }), errs = [], U = 'http://127.0.0.1:8765/';
  const ctx = await b.newContext({ ...devices['iPhone 13'] }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(U + '#inicio'); await p.waitForTimeout(1200);
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
  const sel = () => p.evaluate(() => [__hub.sel, document.querySelector('.hubnode.sel b').textContent, +__hub.rot.toFixed(3)]);
  const g = await p.evaluate(() => { const h = document.querySelector('#hub').getBoundingClientRect(), z = document.querySelector('.hubbezel').getBoundingClientRect(), q = document.querySelector('.hubgrip').getBoundingClientRect(); return { cx: h.left + h.width / 2, cy: h.top + h.height / 2, rb: z.width / 2, rg: q.width / 2, core: document.querySelector('.hubcore').getBoundingClientRect().width / 2, sy: scrollY }; });
  console.log('anel: núcleo r=%d, aro r=%d, área de pegar r=%d (px)', g.core, g.rb, g.rg);
  // 1) arrasto lento no espectro (fora do aro, dentro da área marcada), 3 seções no sentido anti-horário
  const R = (g.core + g.rg) / 2 + 20 > g.rg ? g.rg - 8 : (g.rb + g.rg) / 2; let ticks0 = await p.evaluate(() => (window.__tk = 0));
  await p.evaluate(() => { const o = hubTick; window.hubTick = o; }); // (o clique é contado pela troca de seção)
  const s0 = await sel();
  await touch('touchStart', [[g.cx + Math.cos(-Math.PI / 2) * R, g.cy + Math.sin(-Math.PI / 2) * R]]);
  for (let k = 1; k <= 24; k++) { const a = -Math.PI / 2 - k / 24 * (2 * Math.PI / 10 * 3); await touch('touchMove', [[g.cx + Math.cos(a) * R, g.cy + Math.sin(a) * R]]); await p.waitForTimeout(25); }
  await p.waitForTimeout(80); await p.screenshot({ path: '/tmp/w35-arrastando.png' });
  await touch('touchEnd', []); await p.waitForTimeout(700);
  const s1 = await sel(), sy1 = await p.evaluate(() => scrollY);
  console.log('arrasto lento no anel (3 casas anti-horário):', JSON.stringify(s0), '->', JSON.stringify(s1), '| página não rolou:', sy1 === g.sy);
  // 2) peteleco rápido no aro: inércia leva várias casas e encaixa
  const r2 = (g.core + g.rb) / 2 + 2; await touch('touchStart', [[g.cx + r2, g.cy]]);
  for (let k = 1; k <= 5; k++) { const a = k / 5 * 0.9; await touch('touchMove', [[g.cx + Math.cos(a) * r2, g.cy + Math.sin(a) * r2]]); await p.waitForTimeout(12); }
  await touch('touchEnd', []); const mid = await sel(); await p.waitForTimeout(200); const mid2 = await sel(); await p.waitForTimeout(1600); const s2 = await sel();
  const snapped = Math.abs(s2[2] / (2 * Math.PI / 10) - Math.round(s2[2] / (2 * Math.PI / 10))) < 1e-3;
  console.log('peteleco: ao soltar', JSON.stringify(mid), '| 200 ms depois ainda girando:', mid2[2] !== mid[2], '| parou em', JSON.stringify(s2), '| encaixado:', snapped, '| andou', Math.round((s2[2] - s1[2]) / (2 * Math.PI / 10)), 'casas');
  await p.screenshot({ path: '/tmp/w35-parado.png' });
  // 3) toque na seção acesa abre
  const nm = s2[1]; const box = await (await p.$('.hubnode.sel .hubic')).boundingBox(); await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await p.waitForTimeout(700);
  console.log('toque na seção acesa (' + nm + ') abre:', await p.evaluate(() => location.hash));
  // 4) toque no centro ainda abre o dia
  await p.goto(U + '#inicio'); await p.waitForTimeout(900); const c = await (await p.$('.hubcore')).boundingBox(); await p.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2); await p.waitForTimeout(700); console.log('toque no centro abre o dia:', await p.evaluate(() => location.hash));
  // 5) rolar a página com o dedo fora do anel continua funcionando
  await p.goto(U + '#inicio'); await p.waitForTimeout(900); const yb = await p.evaluate(() => document.querySelector('#hubtip').getBoundingClientRect().bottom - 5);
  await touch('touchStart', [[30, yb]]); for (let k = 1; k <= 8; k++) { await touch('touchMove', [[30, yb - k * 30]]); await p.waitForTimeout(16); } await touch('touchEnd', []); await p.waitForTimeout(400);
  console.log('rolar fora do anel:', await p.evaluate(() => scrollY) > 0);
  console.log('erros:', errs.join(' | ') || 'nenhum'); await b.close();
})();

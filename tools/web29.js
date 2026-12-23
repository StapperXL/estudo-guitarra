// Teste: girar os braços do curso em 3D (todos os dias, Técnicas, Improviso). "all" percorre as 170 sessões. Prints /tmp/w29-*.png
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [], bad = []; let boards = 0, days = 0;
  p.on('pageerror', e => errs.push(e.message)); const U = 'http://127.0.0.1:8765/';
  const vis = () => p.evaluate(() => { __orb.all(); return [...document.querySelectorAll(__orb.BOX)].map(x => [x, __orb.svg(x)]).filter(([x, v]) => v && x.getBoundingClientRect().width > 0 && v.getBoundingClientRect().width > 0).map(([x, v]) => { const a = x.getBoundingClientRect(), r = v.getBoundingClientRect(); return { cls: x.className, orb: !!v.dataset.orb, fit: r.left >= a.left - 2 && r.right <= a.right + 2 && r.top >= a.top - 2 && r.bottom <= a.bottom + 2 }; }); });
  // 1) arrastar de verdade com o mouse enquanto o exercício toca
  await p.goto(U + '#s1d1'); await p.waitForTimeout(700);
  for (const x of await p.$$('[data-pplay]')) if (await x.isVisible()) { await x.click(); break; }
  await p.waitForTimeout(4500); const sv = await p.$('.pboard svg.fb'); await sv.scrollIntoViewIfNeeded(); let r = await sv.boundingBox();
  await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(r.x + r.width / 2 - 150, r.y + r.height / 2 - 60, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(300);
  console.log('arrastar:', await p.evaluate(() => `yaw ${__orb.S.yaw.toFixed(0)} inclinação ${__orb.S.pitch.toFixed(0)} | tocando: ${document.querySelectorAll('.pboard .adot').length}`)); await p.screenshot({ path: '/tmp/w29-ex.png' });
  // 2) o ângulo vale para todos os dias e nada sai do quadro
  const ids = await p.evaluate(() => { const o = []; for (let s = 1; s <= 34; s++) for (let d = 1; d <= 5; d++) o.push(`s${s}d${d}`); return o; });
  for (const id of process.argv[2] === 'all' ? ids : ['s1d1', 's9d3', 's20d2', 's34d4']) for (const [y, t] of [[-55, 60], [40, 10]]) {
    await p.goto(U + '#' + id); await p.waitForTimeout(120); await p.evaluate(([y, t]) => { const a = document.querySelector('[data-dview="all"]'); if (a) a.click(); __orb.set(y, t); }, [y, t]); await p.waitForTimeout(60);
    const v = await vis(); if (!v.length) bad.push(id + ' sem braço'); boards += v.length; days++; v.forEach(x => { if (!x.orb || !x.fit) bad.push(id + ' ' + JSON.stringify(x)); });
  }
  console.log('visitas', days, 'braços girados', boards, 'problemas', bad.length, bad.slice(0, 5));
  const ib = await p.$('.iboard'); if (ib) { await ib.scrollIntoViewIfNeeded(); await p.screenshot({ path: '/tmp/w29-impro.png' }); }
  await p.goto(U + '#tecnicas'); await p.waitForTimeout(500); await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true)); await p.waitForTimeout(300); const tv = await vis(); console.log('Técnicas', tv.length, 'fora:', tv.filter(x => !x.orb || !x.fit).length);
  // 3) dois cliques voltam à vista normal
  await p.goto(U + '#s1d1'); await p.waitForTimeout(500); const s2 = await p.$('.pboard svg.fb'); await s2.scrollIntoViewIfNeeded(); r = await s2.boundingBox(); await p.mouse.dblclick(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(200);
  console.log('volta ao normal:', await p.evaluate(() => !__orb.S.on && !document.querySelector('[data-orb]'))); console.log('erros:', errs.join(' | ') || 'nenhum'); await b.close();
})();

// Teste: Minhas músicas com arquivo aberto (MUS=arquivo.musicxml/gp): braço 3D, cordas vibrando e destaque ao tocar. Print /tmp/w32.png
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: 1600, height: 950 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/#musicas'); await p.waitForTimeout(800); await p.setInputFiles('#mus-file', process.env.MUS || '/tmp/t.musicxml');
  try { await p.waitForFunction(() => { const x = document.getElementById('mus-play'); return x && !x.disabled; }, null, { timeout: 30000 }); } catch (e) { console.log('não carregou:', await p.$eval('#mus-msg', e => e.textContent)); }
  await p.click('#mus-play'); const seen = new Set(), sc = new Set(); for (let i = 0; i < 24; i++) { await p.waitForTimeout(250); const r = await p.evaluate(() => { const x = document.getElementById('mus-board'), e = x._b3; if (e && !e.id) e.id = Math.random(); return e ? [e.neck.strings.map(s => s.amp > 0 ? 1 : 0).join(''), e.id] : ['sem 3D', 0]; }); seen.add(r[0]); sc.add(r[1]); }
  console.log('cordas:', [...seen].join(' '), '| cenas criadas:', sc.size, '| destaque:', await p.evaluate(() => { const f = document.querySelector('.foc'); return f && f.id; }), '| botão', await p.$eval('#mus-play', e => e.textContent));
  await p.screenshot({ path: '/tmp/w32.png' }); await p.click('#mus-play'); await p.waitForTimeout(800); console.log('pausado, destaque:', await p.evaluate(() => !!document.querySelector('.foc')), '| erros:', errs.join(' | ') || 'nenhum'); await b.close();
})();

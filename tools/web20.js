// Teste: Minhas músicas com arquivo Guitar Pro real: 3 modos de exibição, Play anima a tab (cursor, realce, braço). Prints em /tmp/mus-*.png
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const file = process.argv[2] || '/tmp/gp/hammer.gp';
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = [], out = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text().slice(0, 200)); });
  await p.goto('http://127.0.0.1:8765/#musicas'); await p.waitForTimeout(800);
  await p.setInputFiles('#mus-file', file); await p.waitForTimeout(4000);
  const info = async () => p.evaluate(() => { const at = document.querySelector('#mus-at'); const svgs = at ? at.querySelectorAll('svg, canvas, .at-surface > div').length : 0; const r = at ? at.getBoundingClientRect() : {}; return `superfícies ${svgs}, altura ${Math.round(r.height)} | msg "${document.querySelector('#mus-msg').textContent}" | braço ${document.querySelectorAll('#mus-board circle').length} | ${document.querySelector('#mus-tec').textContent.slice(0, 80)}`; });
  for (const m of ['Tab', 'ScoreTab', 'Score', 'Tab']) {
    await p.selectOption('#mus-stave', m); await p.waitForTimeout(2500);
    out.push(`${m}: ${await info()}`);
    await (await p.$('.muspaper')).screenshot({ path: `/tmp/mus-${m}.png` });
  }
  await p.waitForSelector('#mus-play:not([disabled])', { timeout: 20000 }).catch(() => out.push('player não ficou pronto'));
  await p.click('#mus-play'); const seen = new Set();
  for (let i = 0; i < 12; i++) { await p.waitForTimeout(400); seen.add(await p.evaluate(() => { const c = document.querySelector('.at-cursor-beat'), r = c && c.getBoundingClientRect(); return (r ? Math.round(r.x) + ',' + Math.round(r.y) + (r.y > 0 && r.y < innerHeight ? ' (visível)' : ' (FORA DA TELA)') : 'sem cursor') + ' | ' + document.querySelector('#mus-tec').textContent.slice(0, 40); })); }
  out.push('tocando: ' + [...seen].join(' || '));
  await p.screenshot({ path: '/tmp/mus-play.png' });
  out.push('erros: ' + (errs.join(' | ') || 'nenhum')); console.log(out.join('\n')); await b.close();
})();

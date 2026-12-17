// Teste: Minhas músicas guarda uma música por vez (upload novo substitui, também depois de fechar e abrir), faixas separadas por instrumento, barra do metrônomo some. Prints /tmp/mus22-*.png
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); let p = await ctx.newPage(); const errs = [], out = [];
  const hook = (pg) => { pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); }); };
  hook(p);
  const st = (pg) => pg.evaluate(() => `lista ${document.querySelectorAll('.musitem').length} | partituras ${document.querySelectorAll('#mus-at .at-surface').length} | título "${document.querySelector('#mus-title').textContent}" | seções [${[...document.querySelectorAll('#mus-cats .seg')].map(x => (x.classList.contains('on') ? '*' : '') + x.textContent).join(', ')}] | faixas [${[...document.querySelectorAll('#mus-track option')].map(o => o.text).join(', ')}] | metrônomo ${getComputedStyle(document.querySelector('#metbar')).display} | msg "${document.querySelector('#mus-msg').textContent}"`);
  await p.goto('http://127.0.0.1:8765/#musicas'); await p.waitForTimeout(800);
  await p.setInputFiles('#mus-file', '/tmp/gp/multi.gp'); await p.waitForTimeout(3500); out.push('1º upload: ' + await st(p));
  await p.click('[data-muscat="drum"]'); await p.waitForTimeout(1500); out.push('Bateria: ' + await st(p));
  await p.click('[data-muscat="voz"]'); await p.waitForTimeout(1500); out.push('Voz: ' + await st(p));
  await p.click('[data-muscat="gtr"]'); await p.waitForTimeout(1500); await p.selectOption('#mus-track', '2'); await p.waitForTimeout(1500); out.push('Guitarra solo: ' + await st(p));
  await p.screenshot({ path: '/tmp/mus22-cats.png' });
  await p.close(); p = await ctx.newPage(); hook(p); // fecha e abre o app de novo
  await p.goto('http://127.0.0.1:8765/#musicas'); await p.waitForTimeout(800); out.push('reaberto: ' + await st(p));
  await p.click('[data-musopen]'); await p.waitForTimeout(300);
  await p.setInputFiles('#mus-file', '/tmp/gp/hammer.gp'); await p.waitForTimeout(4000); out.push('2º upload: ' + await st(p));
  await p.screenshot({ path: '/tmp/mus22-novo.png' });
  await p.goto('http://127.0.0.1:8765/#hoje'); await p.waitForTimeout(600); out.push('Hoje: metrônomo ' + await p.evaluate(() => getComputedStyle(document.querySelector('#metbar')).display));
  out.push('erros: ' + (errs.join(' | ') || 'nenhum')); console.log(out.join('\n')); await b.close();
})();

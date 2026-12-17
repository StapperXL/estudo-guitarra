// Teste: Minhas músicas com arquivo de várias faixas (vocal, base, solo até a casa 22, bateria):
// sem erro ao abrir/trocar faixa/modo, braço de 0 a 12+ (até a casa mais alta da faixa), som contínuo. Prints /tmp/mus21-*.png
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const file = process.argv[2] || '/tmp/gp/multi.gp';
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = [], out = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text().slice(0, 160)); });
  await p.goto('http://127.0.0.1:8765/#musicas'); await p.waitForTimeout(800);
  await p.setInputFiles('#mus-file', file); await p.waitForTimeout(4000);
  const info = () => p.evaluate(() => { const nums = [...document.querySelectorAll('#mus-board .fnum')].map(x => +x.textContent); return `faixa "${document.querySelector('#mus-track').selectedOptions[0].text}" modo ${document.querySelector('#mus-stave').value} | msg "${document.querySelector('#mus-msg').textContent}" | braço até casa ${Math.max(0, ...nums)} | tab ${Math.round(document.querySelector('#mus-at').getBoundingClientRect().height)}px`; });
  out.push('aberto: ' + await info());
  for (const [tr, md] of [[2, 'Tab'], [0, 'Tab'], [1, 'Tab'], [1, 'ScoreTab'], [2, 'Tab']]) {
    await p.click(tr === 0 ? '[data-muscat="voz"]' : '[data-muscat="gtr"]'); await p.waitForTimeout(800); if (tr) { await p.selectOption('#mus-track', String(tr)); await p.waitForTimeout(1500); }
    if (await p.$eval('#mus-stave', (s, m) => !s.querySelector(`[value="${m}"]`).disabled, md)) { await p.selectOption('#mus-stave', md); await p.waitForTimeout(1500); }
    out.push(`faixa ${tr}/${md}: ` + await info());
  }
  await p.screenshot({ path: '/tmp/mus21-solo.png' });
  await p.waitForSelector('#mus-play:not([disabled])', { timeout: 30000 });
  if (process.env.NOCOUNT) await p.uncheck('#mus-count');
  await p.click('#mus-play');
  // mede o andamento do cursor: se o som engasgar, o cursor para (intervalo grande sem mudar)
  await p.evaluate(() => { window.__m = { t0: performance.now(), gaps: [], ch: 0, gap: 0, last: performance.now(), pos: '' }; setInterval(() => { const c = document.querySelector('.at-cursor-beat'), r = c && c.getBoundingClientRect(), k = r ? Math.round(r.x) + ',' + Math.round(r.y) : ''; const n = performance.now(); if (k !== window.__m.pos) { if (n - window.__m.last > 400) window.__m.gaps.push(Math.round(window.__m.last - window.__m.t0) + '+' + Math.round(n - window.__m.last)); if (window.__m.ch > 3) { if (n - window.__m.last > window.__m.gap) { window.__m.gap = n - window.__m.last; window.__m.at = Math.round(n); } } window.__m.pos = k; window.__m.last = n; window.__m.ch++; } }, 20); });
  await p.waitForTimeout(10000);
  const m = await p.evaluate(() => window.__m);
  out.push(`tocando 10 s: cursor mudou ${m.ch} vezes, maior parada ${Math.round(m.gap)} ms (fora a contagem) (colcheia a 90 BPM = 333 ms), paradas ${m.gaps.join(' ')}, botão "${await p.textContent('#mus-play')}" | ${await info()}`);
  await p.screenshot({ path: '/tmp/mus21-play.png' });
  out.push('erros/avisos: ' + (errs.join(' | ') || 'nenhum')); console.log(out.join('\n')); await b.close();
})();

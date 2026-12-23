// Teste: página Acordes (voicings no braço, dedos, funções, som, notas e intervalos) em E padrão e Eb. Prints /tmp/w26-*.png
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = [], out = [];
  p.on('pageerror', e => errs.push(e.message));
  const U = 'http://127.0.0.1:8765/';
  const info = () => p.evaluate(() => { const cards = [...document.querySelectorAll('.accard')]; return `${document.querySelector('main h2:not(#ac-title)') ? [...document.querySelectorAll('main h2')].map(h => h.textContent).filter(t => /voicing/.test(t))[0] : ''} | 1º: ${cards[0] ? cards[0].querySelectorAll('.acf')[0].textContent + ' [' + cards[0].querySelectorAll('.acf')[1].textContent + ']' : '-'} | título "${document.querySelector('#ac-title').textContent}" | notas no braço ${document.querySelectorAll('#ac-neck .acn.in').length}, destacadas ${document.querySelectorAll('#ac-neck .acn.on').length}`; });
  for (const c of ['E', 'C', 'Am', 'G7', 'Dmaj7', 'Bm7b5', 'F#m', 'A5']) {
    await p.goto(U + '#acordes-' + encodeURIComponent(c)); await p.waitForTimeout(400);
    const has = await p.evaluate(() => [...document.querySelectorAll('.accard')].map(x => x.querySelectorAll('.acf')[0].textContent));
    out.push(`${c}: ${await info()} | contém aberto clássico: ${({ E: '0 2 2 1 0 0', C: 'x 3 2 0 1 0', Am: 'x 0 2 2 1 0', G7: '3 2 0 0 0 1', Dmaj7: 'x x 0 2 2 2', A5: 'x 0 2 2 x x' })[c] ? has.includes(({ E: '0 2 2 1 0 0', C: 'x 3 2 0 1 0', Am: 'x 0 2 2 1 0', G7: '3 2 0 0 0 1', Dmaj7: 'x x 0 2 2 2', A5: 'x 0 2 2 x x' })[c]) : '-'}`);
  }
  await p.goto(U + '#acordes-Em7'); await p.waitForTimeout(400);
  await p.click('.accard:nth-child(3)'); await p.waitForTimeout(300);
  await p.click('[data-acplay="arp"]'); await p.waitForTimeout(300);
  await p.click('#ac-neck [data-acs="0"][data-acf="3"]'); await p.waitForTimeout(200); out.push('nota: ' + await p.textContent('#ac-info'));
  await p.click('[data-acmode="iv"]'); await p.click('#ac-neck [data-acs="0"][data-acf="3"]'); await p.click('#ac-neck [data-acs="1"][data-acf="2"]'); await p.waitForTimeout(200); out.push('intervalo: ' + await p.textContent('#ac-info'));
  await p.screenshot({ path: '/tmp/w26-acordes.png' });
  // afinação Eb padrão: mesmas casas, notas meio tom abaixo
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('gstudo.v1') || '{"settings":{},"days":{}}'); s.settings = s.settings || {}; s.settings.afin = 'ebStd'; s.days = s.days || {}; localStorage.setItem('gstudo.v1', JSON.stringify(s)); });
  await p.goto(U + '#acordes-Ebm'); await p.reload(); await p.waitForTimeout(500); out.push('Eb padrão, Ebm: ' + await info() + ' | afinação: ' + await p.evaluate(() => document.querySelector('.acctl .muted').textContent));
  await p.screenshot({ path: '/tmp/w26-eb.png' });
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/w26-cel.png' }); out.push('celular rolagem lateral: ' + await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1));
  out.push('erros: ' + (errs.join(' | ') || 'nenhum')); console.log(out.join('\n')); await b.close();
})();

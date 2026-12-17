// Teste: sessão guiada (pausar/retomar, reiniciar bloco, próximo/anterior, parar e continuar de onde parou) e um som por vez.
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const url = process.argv[2] || 'http://127.0.0.1:8765/', shot = process.argv[3];
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 860 } }); const errs = [], out = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url + '#s3d2'); await p.waitForTimeout(700);
  await p.evaluate(() => localStorage.removeItem('gstudo.ses')); await p.reload(); await p.waitForTimeout(700);
  const bar = () => p.$eval('#sesbar', e => e.querySelector('.sesn').textContent + ' | ' + e.querySelector('.sest').textContent + ' | ' + e.querySelector('.sestm').textContent + ' | ' + e.querySelector('[data-sesc="pause"]').textContent).catch(() => 'sem barra');
  const playing = () => p.$$eval('[data-pplay]', x => x.filter(e => e.textContent === 'Pausar').length);
  await p.click('[data-ses]'); await p.waitForTimeout(2200); out.push('início: ' + await bar());
  await p.click('[data-sesc="pause"]'); await p.waitForTimeout(2100); const t1 = await bar(); await p.waitForTimeout(1500); out.push('pausado: ' + t1 + ' → depois de 1,5 s: ' + await bar());
  await p.click('[data-sesc="pause"]'); await p.waitForTimeout(1100); out.push('retomado: ' + await bar());
  await p.click('[data-sesc="next"]'); await p.waitForTimeout(400); out.push('próximo: ' + await bar());
  // um som por vez: play no player do bloco 2, depois metrônomo/base
  const pls = await p.$$eval('.block.cur [data-pplay]', x => x.map(e => e.closest('[data-pl]').dataset.pl));
  if (pls[0]) { await p.click(`[data-pl="${pls[0]}"] [data-pplay]`); await p.waitForTimeout(600); out.push('players tocando: ' + await playing()); }
  if (pls[1]) { await p.click(`[data-pl="${pls[1]}"] [data-pplay]`); await p.waitForTimeout(600); out.push('2º play, players tocando: ' + await playing()); }
  await p.click('[data-sesc="pause"]'); await p.waitForTimeout(300); out.push('pausar sessão para o som: players tocando ' + await playing());
  await p.click('[data-sesc="pause"]');
  await p.click('[data-sesc="restart"]'); await p.waitForTimeout(400); out.push('reiniciar bloco: ' + await bar());
  await p.click('[data-sesc="prev"]'); await p.waitForTimeout(400); out.push('anterior: ' + await bar());
  await p.click('[data-sesc="next"]'); await p.click('[data-sesc="next"]'); await p.waitForTimeout(2300);
  await p.click('[data-sesc="stop"]'); await p.waitForTimeout(300); out.push('parado: barra ' + await bar() + ' | botão: ' + await p.$eval('[data-ses]', e => e.textContent) + ' | zero: ' + !!(await p.$('[data-ses-zero]')));
  await p.reload(); await p.waitForTimeout(700); out.push('após recarregar: ' + await p.$eval('[data-ses]', e => e.textContent));
  await p.click('[data-ses]'); await p.waitForTimeout(500); out.push('continuou: ' + await bar());
  // base do improviso + player: não sobrepõe
  await p.click('[data-sesc="next"]'); await p.click('[data-sesc="next"]'); await p.waitForTimeout(400); out.push('bloco: ' + await bar());
  await p.click('#b-impro [data-bt]'); await p.waitForTimeout(500); out.push('base tocando: ' + await p.$eval('#b-impro [data-bt]', e => e.textContent));
  await p.click('#b-impro .iex[data-iex="F"] summary'); const pf = await p.$eval('#b-impro .iex[data-iex="F"] [data-pl]', e => e.dataset.pl);
  await p.click(`[data-pl="${pf}"] [data-pplay]`); await p.waitForTimeout(500); out.push('play no exemplo: base = ' + await p.$eval('#b-impro [data-bt]', e => e.textContent) + ', players ' + await playing());
  await p.click('#b-impro [data-bt]'); await p.waitForTimeout(500); out.push('base de novo: players ' + await playing() + ', base = ' + await p.$eval('#b-impro [data-bt]', e => e.textContent));
  if (shot) await p.screenshot({ path: shot });
  out.push('erros: ' + (errs.join(' | ') || 'nenhum')); console.log(out.join('\n')); await b.close();
})();

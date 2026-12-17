// Teste do ciclo de quartas automático (site local)
const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/firebase|config/i.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  await p.goto('http://127.0.0.1:8765/#s1d1'); await p.waitForTimeout(900);
  await p.click('#b-apply [data-timer]'); await p.waitForTimeout(300);
  await p.check('#b-apply [data-tomcyc]'); await p.waitForTimeout(400);
  const st = async (l) => console.log(l, '| tom', await p.$eval('#b-apply [data-tom]', e => e.value), '|', await p.textContent('#b-apply .tombar'), '| botão', await p.textContent('#b-apply [data-pplay]'), '| timer', await p.textContent('#b-apply [data-timer]'), '| tab', (await p.textContent('#b-apply pre.tab')).replace(/\s+/g, ' ').slice(0, 70));
  await st('ligado');
  await p.selectOption('#b-apply [data-pbpm]', '96'); await p.uncheck('#b-apply [data-pcnt]');
  await p.click('#b-apply [data-pplay]');
  for (let k = 0; k < 3; k++) { await p.waitForTimeout(4200); await st('volta ' + (k + 1)); }
  console.log('bpm mantido:', await p.$eval('#b-apply [data-pbpm]', e => e.value), '| contagem:', await p.isChecked('#b-apply [data-pcnt]'));
  await p.click('#b-apply [data-pplay]'); await p.waitForTimeout(300);
  await p.reload(); await p.waitForTimeout(800); await st('após recarregar');
  await p.uncheck('#b-apply [data-tomcyc]'); await p.selectOption('#b-apply [data-tom]', '9'); await p.waitForTimeout(400); await st('desligado e de volta');
  // principal (escala) também tem o ciclo
  console.log('ciclo no principal:', await p.$$eval('#b-main [data-tomcyc]', e => e.length), '| no aquecimento cromático:', await p.$$eval('#b-warm [data-tomcyc]', e => e.length));
  console.log('erros:', errs.join(' ; ') || 'nenhum'); await b.close();
})();

// Teste: braço clicável (clique toca, arrasto gira) e "Tocar junto" com entrada simulada (A3 C4 E4 F4 G#4 em loop).
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const wav = process.argv[2] || '/tmp/wav/notes.wav', shot = process.argv[3];
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`] });
  const ctx = await b.newContext({ permissions: ['microphone'], viewport: { width: 1280, height: 900 } }), p = await ctx.newPage(), errs = [], out = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/#s3d2'); await p.waitForTimeout(700); await p.click('.bchip:has-text("Improviso")'); await p.waitForTimeout(300);
  const M = '#b-impro .imap';
  await p.click(`${M} [data-ishape="-1"]`);
  await p.click(`${M} .in[data-k="5:5"]`); out.push('clique 1ª corda casa 5: ' + await p.$eval(`${M} .itip`, e => e.textContent));
  await p.click(`${M} .in[data-k="3:5"]`); out.push('clique 3ª corda casa 5: ' + await p.$eval(`${M} .itip`, e => e.textContent));
  const a = await p.$(`${M} .in[data-k="0:5"]`), z = await p.$(`${M} .in[data-k="0:12"]`), ba = await a.boundingBox(), bz = await z.boundingBox();
  await p.mouse.move(ba.x + ba.width / 2, ba.y + ba.height / 2); await p.mouse.down(); await p.mouse.move(bz.x + bz.width / 2, bz.y + bz.height / 2, { steps: 20 }); await p.mouse.up();
  out.push('arrastar gira o braço e não toca (a nota segue a última clicada): ' + await p.$eval(`${M} .itip`, e => e.textContent));
  await p.click(`${M} [data-ilisten]`); await p.waitForTimeout(500);
  await p.click('#b-impro [data-bt]');
  const seen = []; let last = '';
  for (let i = 0; i < 70; i++) { const s = await p.$eval(`${M} .iplay`, g => { const c = g.querySelector('.ipn.cur'); return c ? c.getAttribute('class') + '@' + c.getAttribute('cx') + ',' + c.getAttribute('cy') : ''; }); if (s && s !== last) { seen.push(s.replace('ipn ', '').replace(' cur', '')); last = s; } await p.waitForTimeout(100); }
  out.push('notas acesas: ' + seen.slice(0, 14).join(' | '));
  out.push('placar: ' + await p.$eval(`${M} .ilstat`, e => e.textContent));
  if (shot) { await p.$eval(M, e => e.scrollIntoView()); await (await p.$(M)).screenshot({ path: shot }); }
  await p.click('#b-impro [data-bt]'); await p.click(`${M} [data-ilisten]`);
  out.push('erros: ' + (errs.join(' | ') || 'nenhum')); console.log(out.join('\n')); await b.close();
})();

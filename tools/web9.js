// Afinador de ponta a ponta com entrada de áudio simulada (arquivos WAV de cordas graves sintetizadas)
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const cases = [['eb2', 'ebStd', 'Eb2'], ['e2', 'std', 'E2'], ['db2', 'dropCs', 'Db2'], ['b1', 'dropB', 'B1']];
(async () => {
  const out = [];
  for (const [wav, af, want] of cases) {
    const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=/tmp/pt/wav/${wav}.wav`, '--autoplay-policy=no-user-gesture-required'] });
    const ctx = await b.newContext({ permissions: ['microphone'] }), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8765/#afinador'); await p.waitForTimeout(600);
    await p.selectOption('#tn-preset', af); await p.waitForTimeout(300);
    await p.click('#in-on'); await p.waitForTimeout(1500);
    const seen = {};
    for (let i = 0; i < 25; i++) { const n = await p.textContent('#tn-note'); seen[n] = (seen[n] || 0) + 1; await p.waitForTimeout(150); }
    const hz = await p.textContent('#tn-hz');
    out.push(`${wav} (${af}): leituras ${JSON.stringify(seen)} | ${hz} | ${(seen[want] || 0) >= 18 ? 'OK' : 'FALHOU'}${errs.length ? ' | erros ' + errs.join(';') : ''}`);
    await b.close();
  }
  console.log(out.join('\n'));
})();

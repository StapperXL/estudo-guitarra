// Teste de "Minhas músicas": upload de Guitar Pro e MusicXML, render, braço, técnicas, play.
// Uso: node tools/web10.js <url> <arquivo.gp> <arquivo.musicxml>
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const [url, gp, mx] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const out = [], errs = [];
  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    const p = await b.newPage({ viewport: vp });
    p.on('pageerror', e => errs.push(vp.width + ' ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(vp.width + ' console: ' + m.text()); });
    await p.goto(url + '#musicas'); await p.waitForSelector('#mus-file', { state: 'attached' });
    for (const f of [gp, mx]) {
      await p.setInputFiles('#mus-file', f);
      await p.waitForSelector('#mus-at svg', { timeout: 30000 });
      await p.waitForFunction(() => document.querySelectorAll('#mus-at .at-surface svg, #mus-at svg').length > 0 && document.querySelector('#mus-track').options.length > 0, null, { timeout: 30000 });
      await p.waitForTimeout(1500);
      const r = await p.evaluate(() => ({
        title: document.querySelector('#mus-title').textContent,
        tracks: [...document.querySelector('#mus-track').options].map(o => o.textContent),
        afin: document.querySelector('#mus-afin').hidden ? '(oculto)' : document.querySelector('#mus-afin').textContent,
        bpm: document.querySelector('#mus-bpm').textContent,
        list: document.querySelectorAll('#mus-list .musitem').length,
        svgs: document.querySelectorAll('#mus-at svg').length,
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
      }));
      // clicar numa nota da tab
      const g = await p.$('#mus-at svg');
      const bb = await g.boundingBox();
      let tec = '', board = 0;
      for (const dx of [0.15, 0.25, 0.35, 0.45]) {
        await p.mouse.click(bb.x + bb.width * dx, bb.y + bb.height * 0.6);
        await p.waitForTimeout(300);
        tec = await p.$eval('#mus-tec', e => e.textContent); board = await p.$$eval('#mus-board svg', s => s.length);
        if (board) break;
      }
      r.board = board; r.tec = tec;
      try { await p.waitForFunction(() => !document.querySelector('#mus-play').disabled, null, { timeout: 30000 }); r.playReady = true; } catch (e) { r.playReady = false; }
      if (r.playReady) { await p.click('#mus-play'); await p.waitForTimeout(2500); r.playLabel = await p.$eval('#mus-play', e => e.textContent); r.tecPlaying = await p.$eval('#mus-tec', e => e.textContent); await p.click('#mus-stop'); }
      out.push({ vp: vp.width, file: f.split('/').pop(), ...r });
      if (vp.width === 1280 && f === gp && process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
    }
    // mudar afinação do usuário não é feito aqui; reabrir pela lista
    await p.reload(); await p.waitForSelector('#mus-list .musitem', { timeout: 10000 });
    out.push({ vp: vp.width, reloadList: await p.$$eval('#mus-list .musitem', x => x.length) });
    await p.close();
  }
  console.log(JSON.stringify(out, null, 1)); console.log('ERROS:', errs.length ? errs : 'nenhum');
  await b.close();
})();

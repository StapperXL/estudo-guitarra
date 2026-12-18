// Teste: layout ocupa a largura toda no computador (1920) e se adapta no celular (390) sem rolagem lateral da página. Prints /tmp/w24-*.png
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] }); const out = [], errs = [];
  for (const [nm, w, h] of [['pc', 1920, 1080], ['note', 1366, 768], ['cel', 390, 844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(e.message));
    for (const pg of ['s1d1', 'musicas', 'tecnicas', 'ajustes']) {
      await p.goto('http://127.0.0.1:8765/#' + pg); await p.waitForTimeout(700);
      if (pg === 'musicas') { await p.setInputFiles('#mus-file', '/tmp/gp/multi.gp'); await p.waitForTimeout(3500); }
      const r = await p.evaluate(() => { const band = document.querySelector('main .band, main section'); const bw = band ? Math.round(band.getBoundingClientRect().width) : 0; const fb = [...document.querySelectorAll('svg.fb')].filter(s => s.getBoundingClientRect().width > 0).map(s => Math.round(s.getBoundingClientRect().width)); return `conteúdo ${bw}px de ${innerWidth} | braço ${fb.slice(0, 3).join('/')}px | rolagem lateral da página ${document.documentElement.scrollWidth > innerWidth + 1 ? 'SIM ' + document.documentElement.scrollWidth : 'não'}`; });
      out.push(`${nm} ${pg}: ${r}`);
      if (pg === 's1d1' || pg === 'musicas') { if (pg === 's1d1') await p.evaluate(() => { const f = document.querySelector('.pboard'); if (f) f.scrollIntoView({ block: 'center' }); }); else await p.evaluate(() => document.querySelector('#mus-board').scrollIntoView({ block: 'end' })); await p.waitForTimeout(300); await p.screenshot({ path: `/tmp/w24-${nm}-${pg}.png` }); }
    }
    await p.close();
  }
  out.push('erros: ' + (errs.join(' | ') || 'nenhum')); console.log(out.join('\n')); await b.close();
})();

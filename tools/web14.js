// Teste: mão 3D (imagens do Blender) nos players e músicas conhecidas na "Aplicação musical".
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const url = process.argv[2] || 'http://127.0.0.1:8765/', shot = process.argv[3];
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = [], out = [], miss = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/firebase|config/i.test(m.text())) errs.push('console ' + m.text()); });
  p.on('response', r => { if (r.status() >= 400) miss.push(r.status() + ' ' + r.url()); });
  const go = async (h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(500); };
  await p.goto(url + '#s1d1'); await p.waitForTimeout(900); await p.click('[data-dview="all"]'); await p.waitForTimeout(300);
  // 1) músicas na aplicação musical
  for (const [d, open] of [['s1d1', 0], ['s5d2', 0], ['s30d1', 0], ['s31d1', 1]]) {
    await go(d);
    if (open) await p.evaluate(() => document.querySelectorAll('#b-apply details').forEach(x => x.open = true));
    const t = await p.$$eval('#b-apply .namusica', x => x.map(e => e.innerText.replace(/\s+/g, ' ').slice(0, 160)));
    out.push(`${d} aplicação: ${t.length ? t.join(' | ') : 'SEM MÚSICA'}`);
  }
  // 2) mão 3D: passo a passo em vários exercícios
  const imgs = new Set();
  for (const [d, sel] of [['s1d1', '#b-warm'], ['s1d1', '#b-apply'], ['s3d3', '#b-main'], ['s12d1', '#b-apply']]) {
    await go(d); const pl = await p.$eval(`${sel} [data-pl]`, e => e.dataset.pl).catch(() => null); if (!pl) { out.push(`${d} ${sel}: sem player`); continue; }
    const R = `[data-pl="${pl}"]`; const seen = [];
    for (let k = 0; k < 8; k++) {
      await p.click(`${R} [data-pstep][data-d="1"]`); await p.waitForTimeout(160);
      const s = await p.$eval(R, r => { const im = r.querySelector('.h3d image'); return im ? { h: im.getAttribute('href'), tr: im.getAttribute('transform') || '', b: r.querySelectorAll('.f3b').length, ok: 1 } : { ok: 0 }; });
      if (!s.ok) { seen.push('SEM IMAGEM'); break; } imgs.add(s.h); seen.push(`${s.h.replace(/.*\//, '').replace('.webp', '')}${s.tr ? '*' : ''}(${s.b})`);
    }
    out.push(`${d} ${sel}: ${seen.join(' ')}`);
    if (shot && d === 's3d3') { const el = await p.$(`${R} svg`); await el.screenshot({ path: shot }); }
  }
  // 3) todas as imagens usadas carregam
  const ld = await p.evaluate(async (L) => { const r = []; for (const h of L) { const im = new Image(); im.src = h; try { await im.decode(); r.push(im.naturalWidth > 0); } catch (e) { r.push(false); } } return r; }, [...imgs]);
  out.push(`imagens usadas: ${imgs.size}, carregadas ${ld.filter(Boolean).length}`);
  out.push('404: ' + (miss.join(', ') || 'nenhum')); out.push('erros: ' + (errs.join(' | ') || 'nenhum'));
  console.log(out.join('\n')); await b.close();
})();

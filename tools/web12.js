// Teste: escada de BPM com registro automático, player em todos os exercícios, revisão com player,
// afinação única pelos menus dos exercícios e mão com dedos no braço.
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const url = process.argv[2] || 'http://127.0.0.1:8765/';
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = [], out = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/firebase|config/i.test(m.text())) errs.push('console ' + m.text()); });
  const go = async (h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(400); };
  await p.goto(url + '#s1d1'); await p.waitForTimeout(800); await p.click('[data-dview="all"]'); await p.waitForTimeout(300);
  // 1) mão e dedos no passo a passo
  const W = '#b-warm';
  await p.click(`${W} [data-pstep][data-d="1"]`); await p.waitForTimeout(250); await p.click(`${W} [data-pstep][data-d="1"]`); await p.waitForTimeout(250);
  out.push('mão: ' + JSON.stringify(await p.$eval(W, r => ({ mao3d: (r.querySelector('.h3d image') || { getAttribute: () => '' }).getAttribute('href'), dedos: [...r.querySelectorAll('.f3b:not(.sup) text')].map(t => t.textContent), texto: r.querySelector('.psub').textContent }))));
  // 2) escada: começa 5 abaixo do alvo, sem placar (toda volta completa conta)
  const opts = await p.$$eval(`${W} [data-pbpm] option`, o => o.map(x => +x.value)), alvo = opts[opts.length - 1], ini = opts[opts.length - 2];
  await p.selectOption(`${W} [data-pbpm]`, String(ini)); await p.uncheck(`${W} [data-pcnt]`);
  await p.click(`${W} [data-pplay]`);
  const t0 = Date.now(); let up = false, txt = '';
  while (Date.now() - t0 < 90000) { await p.waitForTimeout(500); txt = await p.$eval(`${W} .plad`, e => e.textContent); if (+await p.$eval(`${W} [data-pbpm]`, e => e.value) === alvo) { up = true; break; } }
  out.push(`escada: ${ini} → ${alvo}? ${up} em ${Math.round((Date.now() - t0) / 1000)} s | texto: ${txt}`);
  await p.waitForTimeout(1500);
  out.push('após subir: ' + await p.$eval(`${W} .plad`, e => e.textContent) + ' | registro: ' + await p.$eval(`${W} .bpm .st`, e => e.textContent) + ' | campo: ' + await p.$eval(`${W} form.rec input`, e => e.value));
  await p.click(`${W} [data-pplay]`);
  // 3) players em todos os tipos de dia
  for (const [d, sel] of [['s3d3', '#b-main'], ['s24d1', '#b-main'], ['s27d1', '#b-main'], ['s30d1', '#b-apply'], ['s30d3', '#b-apply'], ['s31d1', '#b-apply']]) {
    await go(d); const n = await p.$$eval(`${sel} [data-pl]`, x => x.length); const h = await p.$eval(`${sel} h3`, e => e.textContent).catch(() => '');
    let tocou = '';
    if (n) { const pl = await p.$eval(`${sel} [data-pl]`, e => e.dataset.pl); await p.evaluate(id => { const r = document.querySelector(`[data-pl="${id}"]`); const dt = r.closest('details'); if (dt) dt.open = true; }, pl); await p.click(`[data-pl="${pl}"] [data-pstep][data-d="1"]`); await p.waitForTimeout(200); tocou = await p.$eval(`[data-pl="${pl}"] .psub`, e => e.textContent); }
    out.push(`${d} ${sel}: players ${n} | ${h} | ${tocou}`);
  }
  // 4) revisão: BPM abaixo do alvo na semana 1 aparece com player no dia 5 da semana 2
  await go('s1d1'); await p.fill('#b-apply form.rec input', '50'); await p.click('#b-apply form.rec button'); await p.waitForTimeout(300);
  await go('s2d5'); out.push('revisão s2d5: itens ' + await p.$$eval('#b-rev .revitem', x => x.length) + ' | players ' + await p.$$eval('#b-rev .revitem [data-pl]', x => x.length));
  await go('revisao'); out.push('página Revisão: itens ' + await p.$$eval('.revitem', x => x.length) + ' | players ' + await p.$$eval('.revitem [data-pl]', x => x.length));
  // 5) afinação única: trocar no menu do aquecimento muda tudo
  await go('s1d1'); await p.selectOption('#b-warm [data-tomaf]', 'dropCs'); await p.waitForTimeout(500);
  out.push('após Drop Db no aquecimento: ' + JSON.stringify(await p.$$eval('[data-tomaf]', s => s.map(x => x.value))) + ' | cabeçalho: ' + await p.$eval('.dayhead .sub', e => e.textContent.replace(/\s+/g, ' ').slice(-40)));
  await go('s25d1'); out.push('s25d1 (acordes em Drop D): ' + await p.$eval('#b-main .tomnote, #b-main p.muted', e => e.textContent.slice(0, 160)).catch(() => '-'));
  await go('s1d1'); await p.selectOption('#b-apply [data-tomaf]', 'auto'); await p.waitForTimeout(500);
  await go('s25d1'); out.push('modo seguir cada exercício, s25d1: ' + await p.$eval('#b-main .tomnote', e => e.textContent.slice(0, 120)).catch(() => '-'));
  await go('s1d1'); await p.selectOption('#b-warm [data-tomaf]', 'ebStd'); await p.waitForTimeout(500);
  out.push('volta para Eb: ' + JSON.stringify(await p.$$eval('[data-tomaf]', s => s.map(x => x.value))));
  console.log(out.join('\n')); console.log('ERROS:', errs.length ? errs : 'nenhum'); await b.close();
})();

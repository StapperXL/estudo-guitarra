// Teste: Improviso (abas por bloco, mapa ao vivo com setas de troca, 2 exemplos recolhidos com trilha da nota).
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const url = process.argv[2] || 'http://127.0.0.1:8765/', shot = process.argv[3];
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = [], out = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/firebase|config/i.test(m.text())) errs.push('console ' + m.text()); });
  await p.goto(url + '#s3d2'); await p.waitForTimeout(900);
  out.push('chips: ' + (await p.$$eval('.bchip', x => x.map(c => c.textContent.trim().replace(/\s+/g, ' ')))).join(' | '));
  out.push('visíveis antes: ' + await p.$$eval('.blocks .block', x => x.filter(e => e.offsetParent).map(e => e.id).join(',')));
  await p.click('.bchip:has-text("Improviso")'); await p.waitForTimeout(300);
  out.push('visíveis depois: ' + await p.$$eval('.blocks .block', x => x.filter(e => e.offsetParent).map(e => e.id).join(',')));
  const M = '#b-impro .imap';
  out.push('prog vazia removida: ' + !(await p.$('#b-impro .prog')) + ' · exemplos: ' + await p.$$eval('#b-impro .iex', x => x.map(d => d.querySelector('.ixt').textContent + (d.open ? ' (aberto)' : ' (fechado)')).join(' / ')));
  out.push('região inicial: ' + await p.$eval(`${M} [data-ishape].on`, e => e.textContent) + ' · notas apagadas ' + await p.$$eval(`${M} .in.off`, x => x.length));
  const bpm = +await p.$eval('#b-impro [data-bt]', e => e.dataset.bpm);
  await p.click('#b-impro [data-bt]'); const t0 = Date.now(); let maxA = 0, maxF = 0, log = [], last = '';
  while (Date.now() - t0 < (4 + 8) * 60000 / bpm) { const s = await p.$eval(M, el => ({ a: el.querySelectorAll('.iarr path').length, f: el.querySelectorAll('.in.fica').length, ag: el.querySelector('.inow .ich').textContent })); maxA = Math.max(maxA, s.a); maxF = Math.max(maxF, s.f); const k = `${s.ag} setas ${s.a} fica ${s.f}`; if (k !== last) { log.push(((Date.now() - t0) / 1000).toFixed(2) + 's ' + k); last = k; } await p.waitForTimeout(50); }
  await p.click('#b-impro [data-bt]'); await p.waitForTimeout(200);
  out.push(`base ${bpm} BPM:\n  ` + log.join('\n  '));
  out.push('parado, setas: ' + await p.$$eval(`${M} .iarr path`, x => x.length));
  for (const k of ['F', 'S']) {
    await p.click(`#b-impro .iex[data-iex="${k}"] summary`); await p.waitForTimeout(150);
    const pl = await p.$eval(`#b-impro .iex[data-iex="${k}"] [data-pl]`, e => e.dataset.pl), pb = +await p.$eval(`[data-pl="${pl}"] [data-pbpm]`, e => e.value);
    if (k === 'F') out.push('roteiro: ' + await p.$eval('#b-impro .iroute', e => e.textContent.replace(/\s+/g, ' ')));
    out.push(`${k}: ${pb} BPM · tab ` + (await p.$eval(`#b-impro .iex[data-iex="${k}"] pre.tab`, e => e.textContent.split('\n').slice(0, 7).join(' / '))).slice(0, 400));
    await p.uncheck(`[data-pl="${pl}"] [data-pcnt]`); await p.click(`[data-pl="${pl}"] [data-pplay]`); const t1 = Date.now(); let n = 0, cur = 0, tr = 0;
    while (Date.now() - t1 < 2 * 240000 / pb) { const s = await p.$eval(M, el => ({ c: el.querySelectorAll('.ilive .icur').length, t: el.querySelectorAll('.ilive .itrl').length, x: el.classList.contains('exlive'), a: el.querySelectorAll('.iarr path').length })); n++; if (s.c && s.x && !s.a) cur++; tr = Math.max(tr, s.t); await p.waitForTimeout(60); }
    if (shot && k === 'S') { await p.$eval(M, e => e.scrollIntoView()); await (await p.$(M)).screenshot({ path: shot }); }
    await p.click(`[data-pl="${pl}"] [data-pplay]`); await p.waitForTimeout(150);
    out.push(`${k} tocando: anel ativo em ${cur}/${n} amostras, rastro até ${tr} linhas, limpo ao parar: ${await p.$$eval(`${M} .ilive *`, x => x.length) === 0}`);
  }
  await p.click('[data-dview="all"]'); await p.waitForTimeout(200);
  out.push('página inteira, visíveis: ' + await p.$$eval('.blocks .block', x => x.filter(e => e.offsetParent).length));
  await p.click('[data-dview="tabs"]');
  out.push('erros: ' + (errs.join(' | ') || 'nenhum'));
  console.log(out.join('\n')); await b.close();
})();

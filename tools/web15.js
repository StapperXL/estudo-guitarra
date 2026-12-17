// Teste: Improviso sobre base com mapa ao vivo (alvos do acorde atual, prévia do próximo) e frases de exemplo com a base.
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const url = process.argv[2] || 'http://127.0.0.1:8765/', shot = process.argv[3];
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = [], out = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/firebase|config/i.test(m.text())) errs.push('console ' + m.text()); });
  await p.goto(url + '#s1d1'); await p.waitForTimeout(900);
  const M = '#b-impro .imap';
  const st = () => p.$eval(M, el => ({ agora: el.querySelector('.inow .ich').textContent, cnt0: el.querySelector('.inow .icnt').textContent, prox: el.querySelector('.inext .ich').textContent, vem: el.querySelector('.inext').classList.contains('vem'), cnt: el.querySelector('.inext .icnt').textContent, raiz: el.querySelectorAll('.in.raiz').length, alvo: el.querySelectorAll('.in.alvo').length, fora: el.querySelectorAll('.in.fora').length, pass: el.querySelectorAll('.in.pass').length, tens: el.querySelectorAll('.in.tens').length, anel: el.querySelectorAll('.in.prox').length, off: el.querySelectorAll('.in.off').length, beat: [...el.querySelectorAll('.ibeats i')].findIndex(i => i.classList.contains('on')) }));
  out.push('inicial: ' + JSON.stringify(await st()));
  await p.click(`${M} [data-ich="2"]`); out.push('clique F: ' + JSON.stringify(await st()));
  await p.click(`${M} [data-ishape="0"]`); out.push('forma 1: ' + JSON.stringify(await st()) + ' ' + await p.$eval(`${M} [data-ishape="0"]`, e => e.textContent));
  await p.click(`${M} [data-ishape="-1"]`); await p.click(`${M} [data-ich="0"]`);
  // base: amostra o mapa a cada 100 ms
  const bpm = +await p.$eval('#b-impro [data-bt]', e => e.dataset.bpm);
  await p.click('#b-impro [data-bt]'); const t0 = Date.now(), log = [];
  let last = '';
  while (Date.now() - t0 < (4 + 4 * 5) * 60000 / bpm) { const s = await st(); const k = `${s.agora}|${s.vem ? 'vem ' + s.prox : ''}|${s.cnt0 || s.cnt}|b${s.beat}`; if (k !== last) { log.push(`${((Date.now() - t0) / 1000).toFixed(2)}s ${k}`); last = k; } await p.waitForTimeout(60); }
  await p.click('#b-impro [data-bt]'); await p.waitForTimeout(200);
  out.push(`base ${bpm} BPM (tempo ${(60 / bpm).toFixed(3)} s):\n  ` + log.join('\n  '));
  out.push('parado: ' + JSON.stringify(await st()));
  // frases de exemplo
  const ex = await p.$$eval('#b-impro .iex', x => x.map(d => ({ t: d.querySelector('summary').textContent, alvos: d.querySelector('p.muted').textContent.slice(0, 120), base: !!d.querySelector('[data-pbase]'), tab: d.querySelector('pre.tab').textContent.split('\n').slice(0, 6).join('\n') })));
  ex.forEach(x => out.push(`${x.t} | base junto: ${x.base}\n  ${x.alvos}\n${x.tab}`));
  const pl = await p.$eval('#b-impro .iex [data-pl]', e => e.dataset.pl), pb = +await p.$eval(`[data-pl="${pl}"] [data-pbpm]`, e => e.value);
  await p.uncheck(`[data-pl="${pl}"] [data-pcnt]`); await p.click(`[data-pl="${pl}"] [data-pplay]`); const t1 = Date.now(), log2 = []; last = '';
  while (Date.now() - t1 < 4 * 4 * 60000 / pb + 600) { const s = await st(); const k = `${s.agora}|${s.vem ? 'vem ' + s.prox : ''}`; if (k !== last) { log2.push(`${((Date.now() - t1) / 1000).toFixed(2)}s ${k}`); last = k; } await p.waitForTimeout(60); }
  if (shot) { await p.$eval(M, e => e.scrollIntoView()); await (await p.$(M)).screenshot({ path: shot }); }
  await p.click(`[data-pl="${pl}"] [data-pplay]`);
  out.push(`frase 1 com base, ${pb} BPM (compasso ${(240 / pb).toFixed(2)} s):\n  ` + log2.join('\n  '));
  out.push('erros: ' + (errs.join(' | ') || 'nenhum'));
  console.log(out.join('\n')); await b.close();
})();

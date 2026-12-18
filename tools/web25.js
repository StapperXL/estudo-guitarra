// Teste: ponto salvo (pausar e fechar a janela continua de onde parou; voltar só o exercício; voltar o dia), progresso conta até a pausa, página Progresso com gráficos, sons novos. Prints /tmp/w25-*.png
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const errs = [], out = [];
  let p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  const U = 'http://127.0.0.1:8765/';
  await p.goto(U + '#s2d1'); await p.waitForTimeout(800);
  await p.click('[data-ses]'); await p.waitForTimeout(8000); // sessão começa, exercício toca sozinho depois de 5 s
  const st1 = await p.evaluate(() => ({ playing: !!document.querySelector('[data-pplay]') && [...document.querySelectorAll('[data-pplay]')].some(b => b.textContent === 'Pausar') }));
  // pula para o bloco 2 e deixa tocar
  await p.click('[data-sesc="next"]').catch(() => {}); await p.waitForTimeout(9000);
  await p.click('[data-sesc="pause"]').catch(() => {}); await p.waitForTimeout(600);
  const before = await p.evaluate(() => { const r = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /gstudo/.test(k) && localStorage.getItem(k).includes('"days"')))); const d = r.days.s2d1; const pr = d && d.prat && Object.values(d.prat)[0]; return { pos: d && d.pos, segundos: pr && pr.s, ex: pr && Object.values(pr.ex).map(e => `${e.n}: ${e.s}s, ${e.b} BPM, voltas ${e.l}`).join(' | ') }; });
  out.push('tocando na sessão: ' + st1.playing + ' | salvo ao pausar: ' + JSON.stringify(before));
  await p.close(); p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); // fecha e abre a janela
  await p.goto(U + '#s2d1'); await p.waitForTimeout(900);
  out.push('reaberto: bloco na tela ' + await p.evaluate(() => [...document.querySelectorAll('.bchip')].findIndex(c => c.classList.contains('on')) + 1) + ' | botões: ' + await p.evaluate(() => [...document.querySelectorAll('[data-ses],[data-ses-ex],[data-ses-zero]')].map(x => x.textContent).join(' / ')));
  await p.screenshot({ path: '/tmp/w25-resume.png', clip: { x: 0, y: 0, width: 1440, height: 420 } });
  await p.click('[data-ses]'); await p.waitForTimeout(1500);
  out.push('continuar: ' + await p.evaluate(() => `bloco ${[...document.querySelectorAll('.bchip')].findIndex(c => c.classList.contains('on')) + 1}, barra "${(document.querySelector('#sesbar') || {}).textContent || ''}"`.slice(0, 160)));
  await p.click('[data-sesc="stop"]').catch(() => {}); await p.waitForTimeout(500);
  await p.click('[data-ses-ex]'); await p.waitForTimeout(1500);
  out.push('voltar exercício: ' + await p.evaluate(() => ((document.querySelector('#sesbar') || {}).textContent || '').slice(0, 120)));
  await p.click('[data-sesc="stop"]').catch(() => {}); await p.waitForTimeout(500);
  await p.click('[data-ses-zero]'); await p.waitForTimeout(1500);
  out.push('voltar o dia: ' + await p.evaluate(() => `bloco ${[...document.querySelectorAll('.bchip')].findIndex(c => c.classList.contains('on')) + 1} · ` + ((document.querySelector('#sesbar') || {}).textContent || '').slice(0, 100)));
  await p.click('[data-sesc="stop"]').catch(() => {});
  // sons: decodificados?
  out.push('sons: ' + await p.evaluate(async () => { window.__sfxLog = []; sfx('fail', 0, true); sfx('bpm', 0, true); sfx('win', 0, true); await new Promise(r => setTimeout(r, 1500)); sfx('fail', 0, true); return Object.keys(window.__SFXB.buf).join(',') + ' | ' + window.__sfxLog.map(x => x.k).join(','); }).catch(e => 'erro ' + e.message));
  await p.goto(U + '#progresso'); await p.waitForTimeout(900);
  out.push('progresso: ' + await p.evaluate(() => [...document.querySelectorAll('.tile')].map(t => t.textContent.replace(/\s+/g, ' ').trim()).join(' | ') + ' || gráficos ' + document.querySelectorAll('svg.chart').length + ' barras ' + document.querySelectorAll('.chart .bar').length + ' heat ' + document.querySelectorAll('.hm').length + ' hbars ' + document.querySelectorAll('.hb').length));
  await p.screenshot({ path: '/tmp/w25-prog.png', fullPage: true });
  // 2º contexto com 40 dias de estudo simulados, só para ver os gráficos cheios
  const c2 = await b.newContext({ viewport: { width: 1440, height: 900 } }), q = await c2.newPage(); q.on('pageerror', e => errs.push(e.message));
  await q.goto(U + '#s1d1'); await q.waitForTimeout(700);
  await q.evaluate(() => { const ex = document.querySelector('[data-ex]').dataset.ex, LS = 'gstudo.v1', st = JSON.parse(localStorage.getItem(LS) || '{"settings":{},"days":{}}');
    const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    for (let n = 40; n >= 0; n--) { if (n % 7 === 3 || n % 9 === 0) continue; const id = `s${Math.floor((40 - n) / 5) + 1}d${(40 - n) % 5 + 1}`, s = 900 + ((n * 37) % 25) * 120, b = 60 + Math.round((40 - n) * 0.8);
      st.days[id] = { ts: Date.now(), prat: { [day(n)]: { s, ex: { [ex]: { n: 'Cromático 1-2-3-4', s: s * 0.4, b, l: 6, c: 4 }, 'n:Escala do dia': { n: 'Escala do dia', s: s * 0.35, b: 80, l: 5, c: 3 }, met: { n: 'Metrônomo e base', s: s * 0.25, b: 90, l: 0, c: 0 } } } }, done: n % 2 === 0, at: day(n) };
      if (n % 5 === 0) st.days[id].bpm = { [ex]: { v: b - 5, at: day(n), ts: Date.now() } }; }
    localStorage.setItem(LS, JSON.stringify(st)); });
  await q.goto(U + '#progresso'); await q.reload(); await q.waitForTimeout(900); await q.screenshot({ path: '/tmp/w25-prog-cheio.png', fullPage: true });
  await q.setViewportSize({ width: 390, height: 844 }); await q.waitForTimeout(400); await q.screenshot({ path: '/tmp/w25-prog-cel.png', fullPage: true });
  out.push('progresso simulado: ' + await q.evaluate(() => [...document.querySelectorAll('.tile')].map(t => t.textContent.replace(/\s+/g, ' ').trim()).join(' | ') + ' || rolagem lateral ' + (document.documentElement.scrollWidth > innerWidth + 1)));
  out.push('erros: ' + (errs.join(' | ') || 'nenhum')); console.log(out.join('\n')); await b.close();
})();

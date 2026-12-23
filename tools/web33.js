// Teste: editor de frases (montar no braço, duração, técnicas, pausa, ligadura, desfazer, tocar no player, exemplos, salvar). Prints /tmp/w33-*.png
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), errs = [], U = 'http://127.0.0.1:8765/';
  const p = await b.newPage({ viewport: { width: 1600, height: 1000 } }); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(U + '#editor'); await p.waitForTimeout(1500);
  await p.evaluate(() => { localStorage.removeItem('gstudo.ed'); }); await p.reload(); await p.waitForTimeout(1500);
  const cell = (s, f) => p.evaluate(([s, f]) => { const r = document.querySelector(`[data-ec="${s}:${f}"]`); r.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, [s, f]);
  const key = (k) => p.keyboard.press(k);
  // frase: 5ª corda casa 5 (colcheia), hammer na 7, 4ª corda 5, slide 7, bend 1 tom e solta, pausa, acorde, ligadura, harmônico natural 12
  await p.click('[data-ed="dur"][data-d="2"]'); await cell(1, 5); await key('Enter'); await cell(1, 7); await p.click('[data-ed="tec"][data-k="h"]');
  await key('Enter'); await cell(2, 5); await key('Enter'); await cell(2, 7); await p.click('[data-ed="tec"][data-k="sl"]');
  await key('Enter'); await p.click('[data-ed="dur"][data-d="4"]'); await cell(3, 7); await p.selectOption('[data-ed="bend"]', '2r');
  await p.click('[data-ed="rest"]'); await key('Enter'); await cell(0, 0); await cell(1, 2); await cell(2, 2); await p.click('[data-ed="tec"][data-k="pm"]');
  await key("Enter"); await p.click('[data-ed="tie"]'); await key('Enter'); await cell(3, 12); await p.selectOption('[data-ed="harm"]', 'nat');
  await key('Enter'); await cell(0, 3); await p.click('[data-ed="tec"][data-k="ghost"]'); await key('Enter'); await cell(0, 3); await p.click('[data-ed="tec"][data-k="dead"]');
  await key('Enter'); await cell(1, 5); await p.click('[data-ed="dot"]'); await p.click('[data-ed="tec"][data-k="acc"]'); await p.click('[data-ed="tec"][data-k="vib"]');
  const st = await p.evaluate(() => ({ n: __ed.ED.ph.steps.length, tab: [...document.querySelectorAll('#ed-steps .edcol')].map(c => [...c.querySelectorAll('.edcell')].map(x => x.textContent).filter(Boolean).join('+') || c.querySelector('.eddur').textContent).join(' | '), sum: document.querySelector('#ed-sum').textContent }));
  console.log('passos:', st.n, '\ntab:', st.tab, '\n', st.sum);
  await key('Control+z'); const u1 = await p.evaluate(() => __ed.ED.ph.steps.at(-1).notes[0].x); await key('Control+y'); const u2 = await p.evaluate(() => __ed.ED.ph.steps.at(-1).notes[0].x);
  console.log('desfazer/refazer vibrato:', JSON.stringify(u1), '->', JSON.stringify(u2));
  await p.waitForTimeout(800);
  const tl = await p.evaluate(() => { const P = __ed.PL.ed; return P ? P.tl.steps.map(x => x.kind + (x.harm ? ':' + x.harm : '') + (x.dead ? ':dead' : '') + (x.ghost ? ':ghost' : '') + '@' + x.at + '/' + x.slots).join(' ') + ' | total ' + P.tl.total : 'sem player'; });
  console.log('linha do tempo:', tl);
  await p.evaluate(() => document.querySelector('#ed-board').scrollIntoView({ block: 'start' })); await p.waitForTimeout(1200); await p.screenshot({ path: '/tmp/w33-editor.png' });
  // tocar com espaço e acompanhar
  await p.click('h1'); await key(' '); const seen = new Set(); let pausa = false;
  for (let i = 0; i < 40; i++) { await p.waitForTimeout(150); const r = await p.evaluate(() => { const P = __ed.PL.ed; return P && P.playing ? [P.idx, document.querySelector('#ed-player .ptech').textContent] : null; }); if (r) { seen.add(r[0]); if (r[1] === 'Pausa') pausa = true; } }
  await p.evaluate(() => document.querySelector('#ed-player').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/w33-tocando.png' });
  console.log('tocando: passos vistos', [...seen].sort((a, b) => a - b).join(','), '| pausa mostrada:', pausa);
  await key(' '); await p.waitForTimeout(300);
  // exemplo + salvar + recarregar
  await p.click('[data-ed="ex"][data-i="1"]'); await p.waitForTimeout(600); await p.fill('#ed-nome', 'Minha frase teste'); await p.click('[data-ed="save"]'); await p.reload(); await p.waitForTimeout(1200);
  console.log('salva e volta:', await p.evaluate(() => (__ed.store.settings.frases || []).map(f => f.nome).join(', ') + ' | aberta: ' + __ed.ED.ph.nome + ' (' + __ed.ED.ph.steps.length + ' passos)'));
  // modo explorar não muda a frase
  const n0 = await p.evaluate(() => JSON.stringify(__ed.ED.ph)); await p.click('[data-ed="mode"][data-m="exp"]'); await cell(4, 9); console.log('explorar mantém a frase:', n0 === await p.evaluate(() => JSON.stringify(__ed.ED.ph)));
  const m = await b.newPage({ viewport: { width: 390, height: 844 } }); m.on('pageerror', e => errs.push(e.message)); await m.goto(U + '#editor'); await m.waitForTimeout(1500);
  console.log('celular rolagem lateral:', await m.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)); await m.screenshot({ path: '/tmp/w33-celular.png', fullPage: false });
  console.log('erros:', errs.join(' | ') || 'nenhum'); await b.close();
})();

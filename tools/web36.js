// Idioma: inglês em tudo que aparece com interação (player, editor, hub, sessão, quiz) e português intacto
const { chromium } = require(process.env.PW || 'playwright');
const URL = process.env.URL || 'http://127.0.0.1:8765/';
const PT = /[ãõçáéíóúâêôà]|\b(não|você|com|para|uma|que|corda|cordas|casa|casas|dedo|nota|notas|escala|acorde|acordes|dia|semana|aperte|clique|ligue|tocar|ouvir|abrir|voltar|salvar|apagar|editar|passo|pausa|frase|braço|volta|entrada|seu|sua|das|dos|pelo|pela|sem|mais|ou|de|da)\b/i;
const OK = /cliché|Dó|Ré|Fá|Lá|Português|Idioma/;
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
  const errs = [], fails = [], seen = new Set();
  const ck = (c, m) => { if (!c) fails.push(m); };
  const mk = async (lang, vp) => {
    const ctx = await b.newContext({ viewport: vp || { width: 1440, height: 900 } }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL + '#inicio'); await p.evaluate((l) => { localStorage.setItem('gstudo.n3', '0'); const s = JSON.parse(localStorage.getItem('gstudo.v1') || '{"settings":{},"days":{}}'); s.settings = s.settings || {}; s.settings.lang = l; localStorage.setItem('gstudo.v1', JSON.stringify(s)); }, lang);
    await p.reload(); await p.waitForTimeout(700); return p;
  };
  // coleta todo texto que muda na tela enquanto a página está aberta
  const spy = (p) => p.evaluate((src) => { const PT = new RegExp(src, 'i'); window.__left = new Set(); const sk = (el) => !el || el.closest('pre,code,script,style,textarea,[data-noi18n],.at-surface,#mus-at');
    const chk = (n) => { if (n.nodeType === 3) { if (!sk(n.parentElement)) { const t = n.nodeValue.trim(); if (t && PT.test(t)) window.__left.add(t); } } else if (n.nodeType === 1 && !sk(n)) { const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let c; while ((c = w.nextNode())) chk(c); } };
    new MutationObserver(ms => setTimeout(() => ms.forEach(m => m.type === 'characterData' ? chk(m.target) : m.addedNodes.forEach(chk)), 0)).observe(document.body, { subtree: true, childList: true, characterData: true }); }, PT.source);
  const left = async (p, tag) => { const l = await p.evaluate(() => [...window.__left]); l.filter(x => !OK.test(x)).forEach(x => seen.add(tag + ': ' + x)); };
  const txt = (p, s) => p.$eval(s, e => e.textContent.trim()).catch(() => '');

  // 1) EN: página inicial, menus e títulos
  let p = await mk('en'); await spy(p);
  ck(await p.evaluate(() => document.documentElement.lang) === 'en', 'html lang en');
  const nav = await p.$$eval('header nav a', a => a.map(x => x.textContent.trim()));
  ck(nav.join('|') === 'Home|Today|Plan|Review|Progress|Techniques|Chords|Editor|My songs|Tuner|Sources|Settings', 'nav EN: ' + nav.join('|'));
  ck(/Today's study|Continue where you left off/.test(await txt(p, '.hubcore')), 'centro do hub EN: ' + await txt(p, '.hubcore'));
  ck((await p.getAttribute('.hubbezel', 'aria-label') || '').startsWith('Rotating bezel'), 'aria do aro EN');
  // 2) EN: dia 1, Play no primeiro exercício
  await p.evaluate(() => { location.hash = 's1d1'; }); await p.waitForTimeout(700);
  ck(/Week 1 · Day 1|Week 1 of/.test(await p.evaluate(() => document.body.innerText)), 'cabeçalho do dia EN');
  const pl = await p.$('.player[data-pl] [data-pplay]'); if (pl) { await pl.click(); await p.waitForTimeout(4500); }
  const pt1 = await p.$$eval('.player .ptech', a => a.map(x => x.textContent).join(' | ')); ck(!PT.test(pt1), 'ptech em PT: ' + pt1);
  if (pl) { await pl.click(); await p.waitForTimeout(300); }
  // quiz: responde a primeira pergunta
  await p.evaluate(() => { location.hash = 's1d2'; }); await p.waitForTimeout(600);
  await p.evaluate(() => { const b = document.querySelector('[data-dview="all"]'); if (b) b.click(); }); await p.waitForTimeout(300);
  const qb = await p.$('[data-q]'); if (qb) { await qb.click(); await p.waitForTimeout(200); const fb = await p.$$eval('[id^="qf-"]', a => a.map(x => x.textContent).join(' ')); ck(/Correct|Answer/.test(fb), 'quiz EN: ' + fb); }
  await left(p, 'dia');
  // 3) EN: editor com exemplo tocando
  await p.evaluate(() => { location.hash = 'editor'; }); await p.waitForTimeout(800);
  const ex = await p.$('[data-ed="ex"], [data-ed^="ex"]'); if (ex) { await ex.click(); await p.waitForTimeout(600); }
  const pe = await p.$('#ed-player [data-pplay]'); if (pe) { await pe.click(); await p.waitForTimeout(3500); await pe.click(); }
  await left(p, 'editor');
  // 4) EN: sessão guiada (avisos na tela)
  await p.evaluate(() => { location.hash = 's2d1'; }); await p.waitForTimeout(700);
  const sb = await p.$('[data-sesc="start"], #sesgo, button.sesbtn'); const sbt = await p.$$eval('button', a => { const x = a.find(b => /guided session/i.test(b.textContent)); if (x) { x.click(); return x.textContent; } return ''; });
  await p.waitForTimeout(2500); const ann = await txt(p, '#sesann'); ck(sbt && ann && !PT.test(ann.replace(OK, '')), 'aviso da sessão EN: ' + ann);
  await p.$$eval('button', a => { const x = a.find(b => /Stop guided session/i.test(b.textContent)); if (x) x.click(); });
  await left(p, 'sessão');
  // 5) trocar para PT em Ajustes e voltar para EN
  await p.evaluate(() => { location.hash = 'ajustes'; }); await p.waitForTimeout(600);
  await p.selectOption('#langpref', 'pt'); await p.waitForTimeout(600);
  ck((await p.$$eval('header nav a', a => a[0].textContent.trim())) === 'Início', 'voltou para PT');
  ck(/Ajustes/.test(await p.evaluate(() => document.body.innerText)), 'Ajustes em PT');
  ck(await p.evaluate(() => document.querySelectorAll('[data-o-title],[data-o-aria-label]').length) === 0, 'sem resto de EN nos atributos');
  await p.selectOption('#langsel', 'en'); await p.waitForTimeout(600);
  ck((await p.$$eval('header nav a', a => a[0].textContent.trim())) === 'Home', 'topo PT->EN');
  ck(await p.evaluate(() => JSON.parse(localStorage.getItem('gstudo.v1')).settings.lang) === 'en', 'idioma salvo');
  await p.context().close();
  // 6) PT padrão: nada traduzido
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL + '#s1d1'); await p.waitForTimeout(800);
  ck(await p.evaluate(() => document.documentElement.lang) === 'pt-BR', 'padrão PT');
  ck(/Semana 1/.test(await p.evaluate(() => document.body.innerText)), 'dia em PT');
  ck((await p.$$eval('header nav a', a => a[0].textContent.trim())) === 'Início', 'nav PT');
  await ctx.close();
  // 7) celular em EN: sem rolagem lateral
  p = await mk('en', { width: 390, height: 844 });
  for (const h of ['inicio', 's1d1', 'editor', 'acordes', 'ajustes', 'progresso', 'tecnicas']) { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(500); const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ck(ov <= 1, `rolagem lateral no celular em #${h}: ${ov}px`); }
  await p.context().close(); await b.close();
  console.log('sobras PT durante interação:', seen.size ? [...seen].slice(0, 30) : 'nenhuma');
  console.log('falhas:', fails.length ? fails : 'nenhuma'); console.log('erros:', errs.length ? errs.slice(0, 5) : 'nenhum');
  process.exit(fails.length || errs.length ? 1 : 0);
})();

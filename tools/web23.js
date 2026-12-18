// Teste: "Som do exemplo" ligado em todos os players (dias, Técnicas, Improviso) e continua ligado ao ligar o placar; botão Entrada fixo no canto superior direito em todas as páginas. Prints /tmp/w23-*.png
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = [], out = [];
  p.on('pageerror', e => errs.push(e.message));
  for (const h of ['hoje', 's1d1', 's10d3', 's34d5', 'tecnicas', 'revisao', 'musicas', 'entrada', 'afinador', 'ajustes']) {
    await p.goto('http://127.0.0.1:8765/#' + h); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { const s = [...document.querySelectorAll('[data-psyn]')]; const pill = document.querySelector('#inpill'), rc = pill.getBoundingClientRect(); const navE = [...document.querySelectorAll('nav a')].some(a => a.getAttribute('href') === '#entrada'); const hit = document.elementFromPoint(rc.x + rc.width / 2, rc.y + rc.height / 2); const over = [...document.querySelectorAll('nav a, #authbox *')].some(e => { const q = e.getBoundingClientRect(); return q.width && q.right > rc.left && q.left < rc.right && q.bottom > rc.top && q.top < rc.bottom; }); return `som ligado ${s.filter(x => x.checked).length}/${s.length} | Entrada em (${Math.round(rc.x)},${Math.round(rc.y)}) "${pill.textContent}" clicável ${pill.contains(hit)} cobre menu ${over} | Entrada no menu ${navE}`; });
    out.push(h + ': ' + r);
  }
  await p.goto('http://127.0.0.1:8765/#s1d1'); await p.waitForTimeout(600); await p.evaluate(() => window.scrollTo(0, 2500)); await p.waitForTimeout(300);
  out.push('rolado: Entrada y=' + await p.evaluate(() => Math.round(document.querySelector('#inpill').getBoundingClientRect().y)));
  await p.screenshot({ path: '/tmp/w23-top.png', clip: { x: 0, y: 0, width: 1280, height: 160 } });
  await p.click('#inpill'); await p.waitForTimeout(500); out.push('clicou: ' + await p.evaluate(() => location.hash));
  await p.setViewportSize({ width: 390, height: 800 }); await p.goto('http://127.0.0.1:8765/#s1d1'); await p.waitForTimeout(600); await p.evaluate(() => window.scrollTo(0, 1500)); await p.waitForTimeout(300);
  await p.screenshot({ path: '/tmp/w23-mob.png' }); out.push('celular: ' + await p.evaluate(() => { const r = document.querySelector('#inpill').getBoundingClientRect(); return `x ${Math.round(r.x)} y ${Math.round(r.y)} largura ${Math.round(r.width)}`; }));
  out.push('erros: ' + (errs.join(' | ') || 'nenhum')); console.log(out.join('\n')); await b.close();
})();

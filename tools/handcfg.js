// Levanta todas as posições de mão (handPlan) usadas nos exercícios, para gerar as imagens 3D da mão.
const { chromium } = require(process.env.PW || 'playwright');
const fs = require('fs');
(async () => {
  const url = process.argv[2] || 'http://127.0.0.1:8765/', tunings = (process.argv[3] || 'std').split(',');
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.__hands = []; });
  await p.goto(url + '#s1d1'); await p.waitForTimeout(800);
  const days = await p.evaluate(() => [...document.querySelectorAll('a[href^="#s"]')].map(a => a.getAttribute('href').slice(1)));
  const all = new Set(); for (let w = 1; w <= 34; w++) for (let d = 1; d <= 5; d++) all.add(`s${w}d${d}`);
  const pages = [...all, 'tecnicas', 'revisao'];
  const cnt = {};
  for (const tu of tunings) {
    await p.evaluate((tu) => { const st = JSON.parse(localStorage['gstudo.v1'] || '{"settings":{},"days":{}}'); st.settings = st.settings || {}; st.days = st.days || {}; st.settings.afin = tu; st.settings.v = Date.now(); localStorage['gstudo.v1'] = JSON.stringify(st); }, tu);
    await p.reload(); await p.waitForTimeout(600);
    for (const pg of pages) {
      await p.evaluate(x => { window.__hands = []; location.hash = x; }, pg); await p.waitForTimeout(120);
      const H = await p.evaluate(() => window.__hands);
      for (const hand of H) for (const hp of hand) {
        const by = {};
        const add = (nt, sup) => { if (!nt.fin) return; const k = nt.f - hp.p + 1, o = by[nt.fin]; if (!o) by[nt.fin] = { s: nt.s, d: k - nt.fin, ss: [nt.s], sup }; else { o.ss.push(nt.s); if (nt.s < o.s) { o.s = nt.s; o.d = k - nt.fin; } } };
        hp.notes.forEach(nt => add(nt, false)); (hp.sup || []).forEach(nt => add(nt, true));
        const key = Object.keys(by).sort().map(f => { const o = by[f], bar = new Set(o.ss).size >= 2 ? 'B' + Math.max(...o.ss) : ''; return `${f}:${o.s}:${o.d}${bar}${o.sup ? 'S' : ''}`; }).join(' ') || 'idle';
        cnt[key] = (cnt[key] || 0) + 1;
      }
    }
  }
  const arr = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
  fs.writeFileSync('/tmp/bl/handcfg.json', JSON.stringify(arr, null, 0));
  const tot = arr.reduce((a, x) => a + x[1], 0), multi = arr.filter(x => x[0].split(' ').length > 1);
  console.log('passos', tot, 'configs', arr.length, 'multi', multi.length, 'passos multi', multi.reduce((a, x) => a + x[1], 0));
  console.log(arr.slice(0, 60).map(x => x[0] + ' ×' + x[1]).join('\n'));
  console.log('erros', errs.length ? errs.slice(0, 3).join(' | ') : 'nenhum');
  await b.close();
})();

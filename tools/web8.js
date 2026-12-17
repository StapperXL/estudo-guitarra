// Teste das afinações (site local em 127.0.0.1:8765): guitarra em Eb, Drop D vira Drop Db, troca manual, afinador, personalizada, todos os dias sem erro
const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const out = [];
  for (const vp of [{ width: 1200, height: 900 }, { width: 390, height: 844 }]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1 });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/firebase|Firebase|config|favicon/i.test(m.text())) errs.push('CONSOLE ' + m.text()); });
    const go = async (h) => { await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(350); };
    await p.goto('http://127.0.0.1:8765/#ajustes'); await p.waitForTimeout(800);
    await p.selectOption('#setf select[name=afin]', 'ebStd'); await p.waitForTimeout(400);
    out.push(`[${vp.width}] ajustes: ` + await p.$eval('#setf select[name=afin]', e => e.options[e.selectedIndex].textContent) + ' | tremonti linhas ' + await p.$$eval('.aftab tbody tr', e => e.length));
    out.push('overflow ajustes: ' + await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
    await go('s1d1');
    out.push('cabeçalho: ' + (await p.textContent('.dayhead .sub')).replace(/\s+/g, ' '));
    out.push('principal: ' + await p.textContent('#b-main .fighead h3') + ' | cordas ' + await p.$$eval('#b-main .fb .sname', e => e.map(x => x.textContent).join(' ')));
    out.push('nota principal: ' + await p.textContent('#b-main .tomnote').catch(() => '-'));
    out.push('tab lick: ' + (await p.$eval('#b-apply pre.tab', e => e.textContent.split('\n').map(l => l.slice(0, 3)).join(','))));
    out.push('impro: ' + await p.$$eval('#b-impro .prog span', e => e.map(x => x.textContent).join(' ')) + ' | ' + await p.textContent('#b-impro .tomnote').catch(() => '-'));
    // troca no menu do lick para Open G: vale para todos os exercícios (afinação única)
    await p.selectOption('#b-apply [data-tomaf]', 'openG'); await p.waitForTimeout(400);
    out.push('lick em Open G: ' + await p.textContent('#b-apply .tomnote').catch(() => '-') + ' | menus: ' + (await p.$$eval('[data-tomaf]', s => s.map(x => x.value))).join(','));
    await p.click('#b-apply [data-pplay]'); await p.waitForTimeout(900); await p.click('#b-apply [data-pplay]');
    await p.selectOption('#b-apply [data-tomaf]', 'ebStd'); await p.waitForTimeout(300);
    // dia de acordes em Drop D
    await go('s25d1');
    out.push('acordes: ' + await p.$$eval('#b-main .chord h3', e => e.map(x => x.textContent).join(' ')) + ' | ' + await p.textContent('#b-main .tomnote').catch(() => '-'));
    // técnicas e afinador
    await go('tecnicas'); out.push('técnicas: ' + await p.$$eval('.tec', e => e.length) + ' | ' + await p.textContent('.band .muted.small'));
    await go('afinador'); out.push('afinador: ' + await p.$eval('#tn-preset', e => e.value) + ' | ' + await p.$$eval('.tstr span', e => e.map(x => x.textContent).join(' ')));
    // personalizada
    await go('ajustes'); await p.click('[data-afcopy]'); await p.waitForTimeout(300);
    await p.selectOption('[data-afc="0"]', '35'); await p.waitForTimeout(300); await p.click('[data-afset="custom"]'); await p.waitForTimeout(300);
    out.push('personalizada: ' + await p.$eval('#setf select[name=afin]', e => e.options[e.selectedIndex].textContent) + ' | aviso ' + await p.$$eval('.aviso', e => e.length));
    if (vp.width === 1200) {
      // todos os dias em Eb e na personalizada, sem erro
      for (const af of ['ebStd', 'custom']) { await go('ajustes'); await p.selectOption('#setf select[name=afin]', af); await p.waitForTimeout(300); for (let i = 1; i <= 34; i++) for (let d = 1; d <= 5; d++) await p.evaluate(x => { location.hash = x; }, `s${i}d${d}`); await p.waitForTimeout(300); }
      out.push('170 dias x 2 afinações percorridos');
    }
    out.push('erros: ' + (errs.length ? errs.slice(0, 5).join(' || ') : 'nenhum'));
    await ctx.close();
  }
  await b.close(); console.log(out.join('\n'));
})();

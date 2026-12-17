// Teste do seletor de tom e dos resumos (site local em 127.0.0.1:8765)
const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const out = [];
  for (const vp of [{ width: 1200, height: 900 }, { width: 390, height: 844 }]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1 });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/firebase|Firebase|config|favicon/i.test(m.text())) errs.push('CONSOLE ' + m.text()); });
    await p.goto('http://127.0.0.1:8765/#s1d1'); await p.waitForTimeout(900);
    const fbNotes = () => p.$$eval('#b-main .fb .dot text', e => e.map(x => x.textContent).join(' '));
    const tabTxt = (sel) => p.$eval(sel + ' pre.tab', e => e.textContent.replace(/\s+/g, ' ').slice(0, 160)).catch(() => 'sem tab');
    out.push(`[${vp.width}] original: ${await p.textContent('#b-main .fighead h3')} | ${await fbNotes()}`);
    out.push('resumos: ' + (await p.$$eval('.resumo h4, .resumo.curto p:first-child', e => e.map(x => x.textContent).join(' / '))));
    // Tom do dia = F
    await p.selectOption('[data-tomday]', '5'); await p.waitForTimeout(500);
    out.push('F main: ' + await p.textContent('#b-main .fighead h3') + ' | ' + await fbNotes());
    out.push('F regiões: ' + (await p.$$eval('#b-main [data-tompos]', e => e.map(x => x.textContent + (x.classList.contains('on') ? '*' : '')).join(', '))));
    out.push('F lick: ' + await tabTxt('#b-apply'));
    out.push('F nota lick: ' + (await p.textContent('#b-apply .tomnote')));
    out.push('F impro: ' + (await p.$$eval('#b-impro .prog span', e => e.map(x => x.textContent).join(' '))) + ' tom ' + await p.textContent('#b-impro .kv b'));
    // região aguda do principal
    const btns = await p.$$('#b-main [data-tompos]'); if (btns.length > 1) { await btns[btns.length - 1].click(); await p.waitForTimeout(500); }
    out.push('F agudo: ' + (await p.$$eval('#b-main [data-tompos].on', e => e.map(x => x.textContent).join())) + ' | casas ' + (await p.$$eval('#b-main .fb .fnum', e => e.map(x => x.textContent).join(','))));
    out.push('F seq tab: ' + await tabTxt('#b-main'));
    if (vp.width === 1200) { await p.screenshot({ path: '/tmp/gtest/tom_main.png', clip: await p.$eval('#b-main', e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: Math.min(r.height, 1100) }; }) }).catch(e => out.push('shot ' + e.message)); }
    // tom só do lick: G#
    await p.selectOption('#b-apply [data-tom]', '8'); await p.waitForTimeout(500);
    out.push('dia agora: ' + (await p.$eval('[data-tomday]', e => e.options[e.selectedIndex].textContent)) + ' | lick G#: ' + await tabTxt('#b-apply'));
    // tocar o lick transposto 1 s
    await p.click('#b-apply [data-pplay]').catch(e => out.push('play ' + e.message)); await p.waitForTimeout(1200); await p.click('#b-apply [data-pplay]').catch(() => { });
    // persistência
    await p.reload(); await p.waitForTimeout(800);
    out.push('após recarregar: ' + await p.textContent('#b-main .fighead h3') + ' | lick ' + (await p.$eval('#b-apply [data-tom]', e => e.value)));
    // dia de acordes (Drop D) e de técnica
    await p.evaluate(() => location.hash = 's22d1'); await p.waitForTimeout(600);
    await p.selectOption('[data-tomday]', '7'); await p.waitForTimeout(500);
    out.push('acordes G: ' + (await p.$$eval('#b-main .chord h3, #b-main .chord .muted', e => e.map(x => x.textContent).join(' | '))));
    out.push('nota acordes: ' + (await p.textContent('#b-main .tomnote').catch(() => '-')));
    await p.evaluate(() => location.hash = 's19d1'); await p.waitForTimeout(600);
    out.push('técnica s19d1: ' + (await p.$$eval('#b-main [data-tom]', e => e.length)) + ' seletor(es) | resumo ' + (await p.$$eval('#b-main .resumo h4', e => e.map(x => x.textContent).join())));
    // voltar ao original
    await p.evaluate(() => location.hash = 's1d1'); await p.waitForTimeout(600);
    await p.selectOption('[data-tomday]', ''); await p.waitForTimeout(500);
    out.push('original de volta: ' + await p.textContent('#b-main .fighead h3') + ' | lick ' + (await p.$eval('#b-apply [data-tom]', e => e.value)));
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    out.push(`scrollWidth ${sw} (viewport ${vp.width}) | erros: ${errs.length ? errs.join(' ; ') : 'nenhum'}`);
    if (vp.width === 390) { await p.selectOption('[data-tomday]', '6'); await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/gtest/tom_mobile.png', fullPage: false }); const el = await p.$('#b-main'); await el.scrollIntoViewIfNeeded(); await p.screenshot({ path: '/tmp/gtest/tom_mobile2.png' }); await p.selectOption('[data-tomday]', ''); }
    await ctx.close();
  }
  console.log(out.join('\n')); await b.close();
})();

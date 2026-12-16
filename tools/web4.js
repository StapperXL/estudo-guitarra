const { chromium } = require('/opt/node-tools/node_modules/playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const ctx=await b.newContext({viewport:{width:1200,height:900},serviceWorkers:'block'});
await ctx.route('**/fb.js',r=>r.fulfill({contentType:'application/javascript',body:fs.readFileSync('/tmp/gtest/fbmock.js','utf8')}));
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:8765/#s1d1');await p.waitForTimeout(800);
// progresso local antes do login
await p.click('[data-done]');await p.waitForTimeout(200);
console.log('antes do login:',await p.textContent('#authbox'));
await p.click('#btn-login');await p.waitForTimeout(800);
console.log('depois:',await p.textContent('#authbox'));
const m=await p.evaluate(()=>({sets:__mock.sets,keys:Object.keys(__mock.docs)}));console.log('enviados:',JSON.stringify(m));
await p.evaluate(()=>location.hash='ajustes');await p.waitForTimeout(300);
console.log('ajustes vindos da nuvem:',await p.$eval('[name=min]',e=>e.value),await p.$eval('[name=afin]',e=>e.value),'|',await p.textContent('#cloud'));
await p.evaluate(()=>location.hash='plano');await p.waitForTimeout(300);
const before=await p.$$eval('.dd.ok',e=>e.length);
await p.evaluate(()=>__mock.remote('d_s3d2',{k:'s3d2',v:JSON.stringify({done:true,at:'2026-12-16',ts:Date.now()+5000}),ts:Date.now()}));await p.waitForTimeout(300);
console.log('dias feitos no plano antes/depois da mudança remota:',before,await p.$$eval('.dd.ok',e=>e.length));
await p.click('#btn-logout');await p.waitForTimeout(300);console.log('após sair:',await p.textContent('#authbox'));
console.log('ERROS',errs.join('|')||'nenhum');await b.close();})();

const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage({viewport:{width:1100,height:900}});
 const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
 await p.goto('file:///tmp/gapp/index.html');await p.waitForTimeout(800);
 await p.screenshot({path:'/tmp/gtest/s1.png',fullPage:false});
 const ids=await p.evaluate(()=>[...Array(34)].flatMap((_,w)=>[1,2,3,4,5].map(d=>`s${w+1}d${d}`)));
 for(const id of ids){await p.evaluate(h=>location.hash=h,id);await p.waitForTimeout(15);const t=await p.textContent('#main h1');if(!t)errs.push('vazio '+id);}
 for(const h of ['plano','revisao','fontes','ajustes']){await p.evaluate(h=>location.hash=h,h);await p.waitForTimeout(50);}
 // registrar bpm e feito
 await p.evaluate(()=>location.hash='s1d1');await p.waitForTimeout(100);
 await p.fill('.rec input',"70");await p.click('.rec button:not([data-usebpm])');await p.waitForTimeout(100);
 await p.click('[data-done]');await p.waitForTimeout(100);
 await p.click('[data-met]');await p.waitForTimeout(300);await p.click('#metplay');
 await p.click('[data-pplay]');await p.waitForTimeout(200);await p.click('[data-pplay]');
 await p.click('[data-rot="grau"]');await p.waitForTimeout(100);
 await p.click('[data-bt]');await p.waitForTimeout(500);await p.click('[data-bt]');
 await p.evaluate(()=>location.hash='s5d5');await p.waitForTimeout(100);
 const rev=await p.textContent('#b-rev');console.log('REV:',rev.slice(0,300));
 await p.evaluate(()=>location.hash='s28d2');await p.waitForTimeout(100);await p.click('.opt');
 await p.evaluate(()=>location.hash='s30d1');await p.waitForTimeout(100);await p.click('[data-ear="novo"]');await p.click('[data-int]');
 await p.evaluate(()=>location.hash='hoje');await p.waitForTimeout(100);console.log('HOJE:',await p.textContent('#main h1'));
 await p.screenshot({path:'/tmp/gtest/s2.png',fullPage:true});
 await p.evaluate(()=>location.hash='s22d1');await p.waitForTimeout(100);await p.screenshot({path:'/tmp/gtest/s3.png',fullPage:false});
 await p.setViewportSize({width:390,height:844});await p.evaluate(()=>location.hash='s1d2');await p.waitForTimeout(150);await p.screenshot({path:'/tmp/gtest/s4.png',fullPage:false});
 const sw=await p.evaluate(()=>document.documentElement.scrollWidth);console.log('scrollWidth mobile',sw);
 console.log('ERROS:',errs.slice(0,20).join('\n')||'nenhum');
 await b.close();})();

const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage({viewport:{width:1200,height:900}});
 const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message+'\n'+(e.stack||'').split('\n').slice(0,3).join('|')));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
 await p.goto('file:///tmp/gapp/index.html');await p.waitForTimeout(600);
 await p.evaluate(()=>location.hash='s1d1');await p.waitForTimeout(200);
 const n=await p.$$eval('[data-pplay]',e=>e.length);console.log('players s1d1:',n);
 // screenshot of first player
 const pl=await p.$('.player');
 if(pl){await pl.scrollIntoViewIfNeeded();await pl.screenshot({path:'/tmp/gtest/p1.png'});}
 // step through
 const steps=await p.$$('[data-pstep]');console.log('step btns',steps.length);
 if(steps.length){for(let i=0;i<5;i++){await steps[1].click();await p.waitForTimeout(250);} await pl.screenshot({path:'/tmp/gtest/p2.png'});}
 // play with count-in
 await p.click('[data-pplay]');await p.waitForTimeout(300);
 const cov=await p.evaluate(()=>{const o=document.getElementById('countov');return o?{cls:o.className,txt:o.textContent,disp:getComputedStyle(o).display,op:getComputedStyle(o).opacity}:null});console.log('countov',JSON.stringify(cov));
 await p.screenshot({path:'/tmp/gtest/p3.png'});
 await p.waitForTimeout(4000);await pl.screenshot({path:'/tmp/gtest/p4.png'});
 await p.click('[data-pplay]');
 // tecnicas page
 await p.evaluate(()=>location.hash='tecnicas');await p.waitForTimeout(300);
 console.log('tec h1',await p.textContent('#main h1'));
 const tn=await p.$$eval('#main .player',e=>e.length);console.log('tec players',tn);
 await p.screenshot({path:'/tmp/gtest/t1.png',fullPage:false});
 // each technique: step through all steps, screenshot a mid frame
 const ids=await p.$$eval('#main [id^="tec-"]',e=>e.map(x=>x.id));console.log(ids.join(','));
 for(const id of ids){
   const el=await p.$('#'+id);await el.scrollIntoViewIfNeeded();
   const st=await el.$$('[data-pstep]');
   if(st.length<2){errs.push('no step '+id);continue;}
   for(let i=0;i<3;i++){await st[1].click();await p.waitForTimeout(120);}
   await p.waitForTimeout(400);
   const pp=await el.$('.player');await (pp||el).screenshot({path:`/tmp/gtest/tec_${id}.png`});
 }
 await p.evaluate(()=>location.hash='tec-bend');await p.waitForTimeout(400);
 console.log('scrollY tec-bend',await p.evaluate(()=>scrollY));
 // metronome count-in
 await p.evaluate(()=>location.hash='s1d1');await p.waitForTimeout(200);
 await p.click('#metplay');await p.waitForTimeout(200);
 const cov2=await p.evaluate(()=>{const o=document.getElementById('countov');return o?{cls:o.className,txt:o.textContent}:null});console.log('met countov',JSON.stringify(cov2));
 await p.screenshot({path:'/tmp/gtest/m1.png'});
 await p.waitForTimeout(3500);console.log('metstat',await p.textContent('#metstat'));
 await p.click('#metplay');
 // mobile
 await p.setViewportSize({width:390,height:844});await p.evaluate(()=>location.hash='s1d2');await p.waitForTimeout(300);
 const pl2=await p.$('.player');if(pl2){await pl2.scrollIntoViewIfNeeded();await p.screenshot({path:'/tmp/gtest/mob1.png'});}
 console.log('scrollWidth mobile',await p.evaluate(()=>document.documentElement.scrollWidth));
 await p.evaluate(()=>location.hash='tecnicas');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/gtest/mob2.png'});
 console.log('scrollWidth mobile tec',await p.evaluate(()=>document.documentElement.scrollWidth));
 console.log('ERROS:',errs.slice(0,20).join('\n')||'nenhum');
 await b.close();})();

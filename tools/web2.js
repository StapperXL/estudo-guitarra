const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture=/tmp/gtest/audio/test.wav']});
 const ctx=await b.newContext({viewport:{width:1200,height:900},permissions:['microphone']});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message+' '+(e.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
 // dados de teste: BPM em várias semanas e dias feitos
 await p.goto('http://127.0.0.1:8765/');await p.waitForTimeout(800);
 await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('gstudo.v1')||'{"settings":{},"days":{}}');const ex='W:C1:n1';const ds=['2026-11-02','2026-11-04','2026-11-10','2026-11-12','2026-11-13','2026-11-18','2026-11-24','2026-11-26','2026-12-01','2026-12-03','2026-12-09','2026-12-15'];const vs=[60,62,64,66,68,70,72,76,80,84,88,92];
  ds.forEach((d,i)=>{s.days['s'+(1+Math.floor(i/5))+'d'+(1+i%5)]={done:true,at:d,ts:Date.now()-100000+i,bpm:{[ex]:{v:vs[i],at:d,ts:Date.now()-100000+i}}};});localStorage.setItem('gstudo.v1',JSON.stringify(s));});
 await p.reload();await p.waitForTimeout(800);
 await p.evaluate(()=>location.hash='progresso');await p.waitForTimeout(500);
 await p.screenshot({path:'/tmp/gtest/w_prog.png',fullPage:true});
 const hit=await p.$('.chart .hit');if(hit){await hit.hover();await p.waitForTimeout(200);console.log('tip:',await p.textContent('#viztip'));}
 // placar: player da técnica "palhetada", eventos simulados
 await p.evaluate(()=>location.hash='tec-palhetada');await p.waitForTimeout(600);
 await p.check('[data-pscore="tecpalhetada"]');
 console.log('syn/clk', await p.isChecked('[data-psyn="tecpalhetada"]'), await p.isChecked('[data-pclk="tecpalhetada"]'));
 await p.uncheck('[data-ploop="tecpalhetada"]');
 await p.click('[data-pplay="tecpalhetada"]');await p.waitForTimeout(1500);
 const inj=await p.evaluate(()=>{const P=__PL.tecpalhetada, IN=__IN; if(!P.sc) return 'sem placar: IN.on='+IN.on;
   // para a entrada falsa não interferir
   const keepO=[...IN.onsetSubs], keepP=[...IN.subs]; IN.onsetSubs.clear(); IN.subs.clear(); P.__keep=[keepO,keepP];
   const tm=[40,45,50,55,59,64], L=P.sc.L, ctx=P.sc; const steps=P.tl.steps; const ac=P.bus.context;
   steps.forEach((st,i)=>{const te=ctx.t0+st.at*ctx.slot, late=0.02+(i===5?0.06:0); const exp=tm[st.s]+st.f+(i===3?2:0);
     const fire=te+L+late; const ms=(fire-ac.currentTime)*1000; setTimeout(()=>{keepO.forEach(f=>f(fire,0.1));},Math.max(0,ms));
     for(let k=1;k<12;k++){const tt=fire+k*0.021; if(tt>te+L+st.slots*ctx.slot) break; setTimeout(()=>keepP.forEach(f=>f({t:tt,f:440,midi:exp+0.03,conf:0.95,rms:-20})),Math.max(0,(tt-ac.currentTime)*1000));}});
   return 'ok '+steps.length+' passos, L='+Math.round(L*1000)+'ms, slot='+Math.round(ctx.slot*1000);});
 console.log('injeção:',inj);
 await p.waitForTimeout(8000);
 console.log('placar:',(await p.textContent('[data-pl="tecpalhetada"] .pscore')).slice(0,300));
 console.log('cores:',await p.$$eval('[data-pl="tecpalhetada"] .tabhl span[class*="sc-"]',e=>[...new Set(e.map(x=>x.dataset.c+':'+x.className))].join(' ')));
 const pl=await p.$('[data-pl="tecpalhetada"]');await pl.screenshot({path:'/tmp/gtest/w_score.png'});
 // gravação 2x
 for(let k=0;k<2;k++){await p.click('#recbtn');await p.waitForTimeout(2500);await p.click('#recbtn');await p.waitForTimeout(800);}
 console.log('metstat:',await p.textContent('#metstat'));
 await p.evaluate(()=>location.hash='progresso');await p.waitForTimeout(800);
 const nrec=await p.$$eval('#reclist tr',e=>e.length);console.log('gravações:',nrec);
 const cks=await p.$$('[data-rsel]');if(cks.length>=2){await cks[0].check();await cks[1].check();await p.waitForTimeout(1500);console.log('cmp:',(await p.textContent('#reccmp')).slice(0,160));}
 await p.screenshot({path:'/tmp/gtest/w_rec.png',fullPage:true});
 // atalhos
 await p.evaluate(()=>location.hash='s1d1');await p.waitForTimeout(600);await p.mouse.click(5,300);
 await p.keyboard.press('Space');await p.waitForTimeout(400);console.log('space ->',await p.evaluate(()=>{const x=Object.values(__PL).find(P=>P.playing);return x?x.id:'nenhum'}));
 await p.keyboard.press('Space');await p.keyboard.press('ArrowUp');await p.keyboard.press('Shift+ArrowUp');console.log('bpm',await p.inputValue('#metbpm'));
 // explosão
 await p.click('#metmorebtn');await p.check('#b_on');await p.fill('#b_norm','1');await p.press('#b_norm','Tab');await p.fill('#b_rap','1');await p.press('#b_rap','Tab');
 await p.keyboard.press('m');await p.waitForTimeout(6500);console.log('burst:',await p.textContent('#metstat'));await p.keyboard.press('m');
 // ajustes: pedal
 await p.evaluate(()=>location.hash='ajustes');await p.waitForTimeout(400);await p.click('[data-plearn="next"]');await p.keyboard.press('PageDown');await p.waitForTimeout(200);console.log('pedal:',await p.textContent('#pedbox'));
 await p.setViewportSize({width:390,height:844});await p.evaluate(()=>location.hash='progresso');await p.waitForTimeout(700);await p.screenshot({path:'/tmp/gtest/w_prog_mob.png',fullPage:false});
 console.log('scrollWidth',await p.evaluate(()=>document.documentElement.scrollWidth));
 console.log('ERROS:',errs.join('\n')||'nenhum');await b.close();})();

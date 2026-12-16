const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture=/tmp/gtest/audio/test.wav']});
 const ctx=await b.newContext({viewport:{width:1200,height:900},permissions:['microphone']});
 const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
 await p.goto('http://127.0.0.1:8765/');await p.waitForTimeout(1500);
 console.log('authbox:',await p.textContent('#authbox'));
 console.log('sw:',await p.evaluate(()=>navigator.serviceWorker&&navigator.serviceWorker.controller?'controlando':'registrado/aguardando'));
 await p.evaluate(()=>location.hash='entrada');await p.waitForTimeout(300);
 await p.click('#in-on');await p.waitForTimeout(1500);
 console.log('status:',await p.textContent('#in-st'));
 console.log('devs:',await p.$$eval('#in-dev option',o=>o.map(x=>x.textContent)));
 console.log('mode:',await p.evaluate(()=>__IN.mode));
 const notes=[];const t0=Date.now();
 // coleta notas e ataques por 9 s
 await p.evaluate(()=>{window.__ons=[];__IN.onsetSubs.add(t=>__ons.push(t));window.__px=[];__IN.subs.add(e=>{if(e.f)__px.push([e.t,e.midi])});});
 for(let i=0;i<18;i++){await p.waitForTimeout(500);notes.push(await p.textContent('#in-note'));}
 console.log('notas vistas:',notes.join(' '));
 const r=await p.evaluate(()=>({ons:__ons.length,px:__px.length,med:(()=>{const a=__px.map(x=>x[1]);const by={};a.forEach(m=>{const k=Math.round(m);(by[k]=by[k]||[]).push(m)});return Object.fromEntries(Object.entries(by).filter(([k,v])=>v.length>5).map(([k,v])=>{v.sort((a,b)=>a-b);return [k,((v[v.length>>1]-k)*100).toFixed(1)+'c n'+v.length]}))})()}));
 console.log('ataques detectados em 9 s:',r.ons,'leituras',r.px,JSON.stringify(r.med));
 await p.screenshot({path:'/tmp/gtest/w_entrada.png'});
 await p.evaluate(()=>location.hash='afinador');await p.waitForTimeout(300);
 for(let i=0;i<6;i++){await p.waitForTimeout(700);console.log('afinador:',await p.textContent('#tn-note'),await p.textContent('#tn-cents'),'|',await p.textContent('#tn-hz'));}
 await p.screenshot({path:'/tmp/gtest/w_afinador.png'});
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);await p.screenshot({path:'/tmp/gtest/w_afin_mob.png'});
 console.log('scrollWidth',await p.evaluate(()=>document.documentElement.scrollWidth));
 console.log('ERROS:',errs.join('\n')||'nenhum');
 await b.close();})();

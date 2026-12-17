// Verifica as frases de exemplo do Improviso em todos os dias e em 5 afinações: notas na escala e na forma, alvos nos tempos fortes, chegada por grau conjunto.
// verificação das frases do improviso em todos os dias e várias afinações
const fs=require('fs'),vm=require('vm');
const files=['core','content','resumos','aplic','plan','logic','transp','afin','anim','impro'].map(f=>fs.readFileSync(`src/${f}.js`,'utf8')).join('\n');
const ctx={console,store:{settings:{},days:{}},window:{},document:{querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem:()=>null}};
vm.createContext(ctx);
vm.runInContext(files+`;var __r=(typeof buildPlan==='function'?buildPlan():PLAN);`,ctx);
const out = vm.runInContext(`(function(){
 const D0=(__r.days||__r).filter(d=>d.impro); const bad=[]; let nPh=0, nNotes=0, shapesMin=9, nFica=0, nBars=0;
 for (const tn of ['std','ebStd','dropD','dStd','openG']) { if(!TUNINGS[tn]) { bad.push('sem afinação '+tn); continue; }
 for (const d of D0) { const im=d.impro, c=parseChord(im.tom);
  const ti={im, tuning:tn, root:c.root};
  let r; try { r=improPhrases(ti); } catch(e){ bad.push(d.id+' '+tn+' erro '+e.message); continue; }
  const {D,sh,out}=r; shapesMin=Math.min(shapesMin,D.shapes.length);
  if (D.shapes.length<5) bad.push(d.id+' '+tn+' formas '+D.shapes.length);
  for (const x of out) { nPh++;
   const tl=buildTimeline(x.evs); const per=x.sub==='semicolcheias'?16:x.sub==='colcheias'?8:4, spb=per/4;
   if (tl.total!==per*D.chords.length) bad.push(d.id+' '+tn+' '+x.kind+' duração '+tl.total);
   const notes=tl.steps; nNotes+=notes.length; const tm=TUNINGS[tn].midi;
   notes.forEach(st=>{ if (x.chromOk && st.at%per===per-1) return; const pc=(tm[st.s]+st.f)%12; if(!D.scale.has(pc)) bad.push(d.id+' '+tn+' '+x.kind+' fora da escala '+st.s+':'+st.f+' pc'+pc); if(!sh.set.has(st.s+':'+st.f)) bad.push(d.id+' '+tn+' '+x.kind+' fora da forma'); });
   const P=x.P, ix=(st)=>P.findIndex(p=>p.s===st.s&&p.f===st.f), pcOf=(st)=>(tm[st.s]+st.f)%12;
   for (let b=0;b<D.chords.length;b++){
     const st=notes.find(s=>s.at===b*per); if(!st||!x.tg[b].pcs.includes(pcOf(st))) bad.push(d.id+' '+tn+' '+x.kind+' compasso '+(b+1)+' tempo 1 não é nota do acorde');
     if ((x.kind==='C'||x.chromOk)){ const s3=notes.find(s=>s.at===b*per+4); if(!s3||!x.tg[b].pcs.includes(pcOf(s3))) bad.push(d.id+' '+tn+' C compasso '+(b+1)+' tempo 3 não é nota do acorde'); }
     if (x.kind==='S') for (let q=1;q<4;q++){ const sq=notes.find(s=>s.at===b*per+q*spb); if(sq && !x.tg[b].pcs.includes(pcOf(sq))) bad.push(d.id+' '+tn+' S compasso '+(b+1)+' tempo '+(q+1)+' não é nota do acorde'); }
     const last=notes.filter(s=>s.at<(b+1)*per).pop(), nxt=notes.find(s=>s.at===((b+1)%D.chords.length)*per);
     if (x.chromOk) { const dm=(tm[nxt.s]+nxt.f)-(tm[last.s]+last.f), want=x.kind==='ta'?-1:1; if(dm!==want) bad.push(d.id+' '+tn+' '+x.kind+' aproximação '+dm+' compasso '+(b+1)); if(Math.abs(nxt.f-last.f)>4) bad.push(d.id+' '+tn+' '+x.kind+' casa longe'); }
     else if(Math.abs(ix(last)-ix(nxt))>1) bad.push(d.id+' '+tn+' '+x.kind+' chegada não é por grau '+(b+1)+' ('+ix(last)+'→'+ix(nxt)+')');
   }
   if (x.kind!=='F' && !x.chromOk) for (let k=1;k<notes.length;k++){ const j=Math.abs(ix(notes[k])-ix(notes[k-1])); if(j>2) bad.push(d.id+' '+tn+' '+x.kind+' pulo '+j+' em '+notes[k].at+'/'+per*D.chords.length); }
   if (x.kind==='F') { nFica+=x.info.filter(i=>i.fica).length; nBars+=x.info.length; }
   const fr=notes.map(s=>s.f); if(Math.max(...fr)-Math.min(...fr)>(x.chromOk?6:5)) bad.push(d.id+' '+tn+' '+x.kind+' abertura '+(Math.max(...fr)-Math.min(...fr)));
  } } }
 return {dias:D0.length, frases:nPh, notas:nNotes, formasMin:shapesMin, fica:nFica+'/'+nBars, falhas:bad.length, ex:[...new Set(bad)].slice(0,25)};
})()`,ctx);
console.log(JSON.stringify(out,null,1));

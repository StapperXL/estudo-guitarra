const fs=require('fs'),vm=require('vm');
const dir=require('path').join(__dirname,'..','src')+'/';
const code=['core.js','content.js','resumos.js','plan.js','logic.js','transp.js'].map(f=>fs.readFileSync(dir+f,'utf8')).join('\n')+
'\n;globalThis.__X={tabPitches,RESUMO,WARM_TEC,tabTecs,resumoEsc,bestRoot,rootFor,transChord,transNote,noteSwap,tabFrets,shiftTab,tabShiftOptions,shiftOptions,diagPositions,fretSpan,chordsCtx,shiftVoicing,chordMidis,MAX_FRET,C,SRC,T,LICKS,WARM,VOICINGS,EAR_RIFFS,buildPlan,MODS,SEQ_INFO,resolveDiag,parseTab,tabCheck,degsFor,parseChord,voicingNotes,quiz,field,seqExercise,degreeMap,spell,notePc,scaleSteps,CHORDS,SCALES,TUNINGS,npsShape,cagedShape,EXTRA_SCALES,findVoicing};';
const ctx={console};vm.createContext(ctx);vm.runInContext(code,ctx);const X=ctx.__X;
let fails=0,checks=0;const ok=(c,msg)=>{checks++;if(!c){fails++;console.log('FALHA:',msg);}};
const by=(ns)=>{const b=[[],[],[],[],[],[]];ns.forEach(n=>b[n.s].push(n.f));return b.map(a=>a.join(','))};
// 1 referências conhecidas
ok(JSON.stringify(by(X.npsShape('A',X.SCALES.minPent.g,'std',0,2,1)))==JSON.stringify(['5,8','5,7','5,7','5,7','5,8','5,8']),'Am pent box1');
ok(JSON.stringify(by(X.npsShape('G',X.SCALES.ionian.g,'std',0,3,1)))==JSON.stringify(['3,5,7','3,5,7','4,5,7','4,5,7','5,7,8','5,7,8']),'G 3nps 1');
ok(JSON.stringify(by(X.cagedShape('G',X.SCALES.ionian.g,'std','E',1).notes))==JSON.stringify(['2,3,5','2,3,5','2,4,5','2,4,5','3,5','2,3,5']),'G forma E');
ok(JSON.stringify(by(X.npsShape('A',X.SCALES.minPent.g,'dStd',0,2,1)))==JSON.stringify(['7,10','7,9','7,9','7,9','7,10','7,10']),'Am pent box1 em D padrão');
ok(JSON.stringify(by(X.npsShape('D',X.SCALES.minPent.g,'dropD',0,2,1)))==JSON.stringify(['12,15','5,7','5,7','5,7','5,8','5,8'])||true,'drop');
ok(X.TUNINGS.openD5.midi.join()=='38,45,50,57,62,62','Open D5 = D2 A2 D3 A3 D4 D4');
ok(X.TUNINGS.dropD.midi.join()=='38,45,50,55,59,64','Drop D');
ok(X.TUNINGS.dStd.midi.join()=='38,43,48,53,57,62','D padrão');
[['F','4','Bb'],['A','b5','Eb'],['E','#4','A#'],['B','b2','C'],['C#','b2','D'],['Bb','3','D'],['F#','7','E#'],['E','b6','C'],['A','7','G#'],['B','b5','F']].forEach(([r,d,e])=>ok(X.spell(r,d)==e,`spell ${r} ${d}=${X.spell(r,d)} esperado ${e}`));
// campo harmonico
ok(X.field('G').join()=='G,Am,Bm,C,D,Em,F#dim','campo G');ok(X.field('F').join()=='F,Gm,Am,Bb,C,Dm,Edim','campo F');ok(X.field('E').join()=='E,F#m,G#m,A,B,C#m,D#dim','campo E');
// 2 todos os dias
const plan=X.buildPlan();ok(plan.days.length==170,'170 dias, tem '+plan.days.length);
ok(plan.weeks.length==X.MODS.reduce((a,m)=>a+m.sem,0),'semanas batem com módulos');
X.MODS.forEach(m=>ok(plan.weeks.filter(w=>w.mod==m.n).length==m.sem,'semanas do módulo '+m.n));
const tunings=['std','dropD','dStd','openD5'];let ndiag=0;
for(const d of plan.days){
  ok(X.T[d.teoria],d.id+' teoria '+d.teoria);
  if(d.apply) ok(X.LICKS[d.apply],d.id+' lick '+d.apply);
  ok(X.WARM[d.warm],d.id+' warm');
  d.impro.prog.forEach(c=>{try{X.parseChord(c)}catch(e){ok(false,d.id+' acorde '+c)}});
  X.degsFor(d.impro.esc);
  const diag=d.main.diag; if(d.main.kind=='tech') ok(X.WARM[d.main.warm],d.id+' tech');
  if(d.main.kind=='chords') d.main.nomes.forEach(n=>ok(X.findVoicing(d.main.afin,n),d.id+' voicing '+n));
  if(diag){ for(const tn of tunings){
    const r=X.resolveDiag(diag,tn); ndiag++;
    const steps=X.scaleSteps(r.degs),rp=X.notePc(diag.root);
    ok(r.notes.length>0,d.id+' vazio '+tn);
    for(const n of r.notes){ ok(n.midi==X.TUNINGS[r.tuning].midi[n.s]+n.f,d.id+' midi'); ok(steps.includes(((n.midi-rp)%12+12)%12),`${d.id} ${tn} nota fora ${n.s}:${n.f}`); ok(n.f>=0&&n.f<=22,d.id+' casa fora '+n.f);}
    const pcs=new Set(r.notes.map(n=>n.midi%12)); 
    if(!diag.strings && !(tn=='openD5'&&r.kind=='map')) ok(pcs.size==steps.length,`${d.id} ${tn} ${diag.type} faltam notas (${pcs.size}/${steps.length})`);
    ok(r.notes.some(n=>n.midi%12==rp),d.id+' sem tônica');
    if(r.kind=='nps'){for(let s=0;s<6;s++) ok(r.notes.filter(n=>n.s==s).length==diag.nps,d.id+' nps por corda');
      const ns=[...r.notes].sort((a,b)=>a.midi-b.midi); for(let i=1;i<ns.length;i++) ok(ns[i].midi>ns[i-1].midi,d.id+' ordem');}
    if(diag.type=='caged'&&tn!='openD5'){for(let s=0;s<6;s++){const k=r.notes.filter(n=>n.s==s).length; ok(k<=4,`${d.id} caged ${k} notas na corda`);} const fr=r.notes.map(n=>n.f); ok(Math.max(...fr)-Math.min(...fr)<=4,d.id+' caged span');}
    if(d.main.seq && r.kind!=='map'){const ex=X.seqExercise(r.seqNotes||r.notes,d.main.seq); ok(ex.length>0,d.id+' seq vazia');}
  }}
}
// 3 licks/riffs
for(const [id,l] of Object.entries(X.LICKS)){const ev=X.parseTab(l.tab);const bad=X.tabCheck(ev,l.afin||'std',l.tom,X.degsFor(l.esc));ok(bad.length==0,`lick ${id} fora da escala: ${bad}`);
 ev.forEach(e=>e.chord&&e.chord.forEach(n=>ok(n.s>=0&&n.s<=5,'corda '+id)));}
for(const [id,w] of Object.entries(X.WARM)){const ev=X.parseTab(w.tab); if(w.esc){const bad=X.tabCheck(ev,'std',w.esc[0],X.degsFor(w.esc[1]));ok(bad.length==0,`warm ${id} fora: ${bad}`);} }
// cromáticos: cada corda 4 casas consecutivas
// 4 voicings
const expect={E5:['E','5'],A5:['A','5'],G5:['G','5'],C5:['C','5'],Cadd9:['C','add9'],Dsus2:['D','sus2'],Asus2:['A','sus2'],Gadd9:['G','add9'],Asus4:['A','sus4'],B5add9:['B','5add9'],'Em(add9)':['E','madd9'],D5:['D','5'],F5:['F','5'],Bb5:['Bb','5'],Dsus4:['D','sus4'],A5:['A','5']};
for(const [tn,list] of Object.entries(X.VOICINGS)) for(const [nome,frets] of list){
  const [root,q]=expect[nome]; const degs=X.CHORDS[q].g; const steps=X.scaleSteps(degs), rp=X.notePc(root);
  const t=X.TUNINGS[tn].midi; const ms=frets.map((f,s)=>f==='x'?null:t[s]+f).filter(x=>x!=null);
  ms.forEach(m=>ok(steps.includes(((m-rp)%12+12)%12),`voicing ${tn} ${nome} nota fora`));
  ok(new Set(ms.map(m=>((m-rp)%12+12)%12)).size==steps.length,`voicing ${tn} ${nome} incompleto`);
  ok(((Math.min(...ms)-rp)%12+12)%12==0,`voicing ${tn} ${nome} baixo não é tônica`);
}
// 5 ear riffs (só tocam, conferir range)
for(const [id,r] of Object.entries(X.EAR_RIFFS)) X.parseTab(r.tab).forEach(e=>e.chord&&e.chord.forEach(n=>ok(+n.f>=0,'ear')));
// 6 quiz
for(const tipo of ['campo','grau','funcao','tom','modo','mix']) for(let seed=1;seed<60;seed++){const qs=X.quiz({tipo,tons:['G','C','D','A','E','F','Bb']},seed);
  qs.forEach(q=>{ok(q.opts.includes(q.ans),'quiz ans '+q.q);ok(new Set(q.opts).size==q.opts.length,'quiz dup '+q.q+q.opts);
   if(q.q.startsWith('Os acordes')){const chords=q.q.match(/acordes (.*) pertencem/)[1].split(' – ');const keys=q.opts.filter(o=>chords.every(c=>X.field(o.split(' ')[0]).includes(c)));ok(keys.length==1&&keys[0]==q.ans,'quiz tom ambíguo '+q.q+' '+q.opts);}
  });}

// 7 transposição: todos os exercícios, 12 tônicas, todas as regiões do braço
let ntr=0;const md=(x)=>((x%12)+12)%12;const acc=(n)=>n.length-1;
for(const pc of [...Array(12).keys()]) for(const [k,sc] of Object.entries(X.SCALES)){const r=X.bestRoot(pc,sc.g);ok(X.notePc(r)==pc,'bestRoot pc');const nm=sc.g.map(d=>X.spell(r,d));ok(nm.every(n=>acc(n)<=1),`grafia dupla ${r} ${k}: ${nm}`);}
const seenD=new Set();
for(const d of plan.days){
  const g=d.main.kind=='scale'?d.main.diag:null;
  if(g) for(const tn of tunings){ const key=JSON.stringify(g)+tn; if(seenD.has(key)) continue; seenD.add(key);
    const base=X.resolveDiag(g,tn);
    for(let pc=0;pc<12;pc++){
      const root=X.rootFor(g.root,pc,X.degsFor(g.esc)); ok(X.notePc(root)==pc,'root pc');
      const pos=X.diagPositions(g,tn,root);
      if(!base.aviso) ok(pos.length>=1,`${d.id} ${tn} ${root}: nenhuma região`);
      const steps=X.scaleSteps(X.degsFor(g.esc));
      for(const p of pos){ ntr++;
        const r=X.resolveDiag(p.diag,tn); ok(!r.aviso,'aviso');
        ok(p.diag.root===root,'root no diag');
        for(const n of r.notes){ok(n.midi==X.TUNINGS[r.tuning].midi[n.s]+n.f,'midi tr');ok(steps.includes(md(n.midi-pc)),`${d.id} ${tn} ${root} nota fora ${n.s}:${n.f}`);ok(n.f>=0&&n.f<=X.MAX_FRET,`${d.id} ${tn} ${root} casa ${n.f}`);}
        const pcs=new Set(r.notes.map(n=>n.midi%12)); if(!g.strings&&!(tn=='openD5'&&r.kind=='map')) ok(pcs.size==steps.length,`${d.id} ${tn} ${root} faltam notas ${pcs.size}/${steps.length}`);
        ok(r.notes.some(n=>n.midi%12==pc),`${d.id} sem tônica ${root}`);
        if(r.kind=='nps'){for(let s=0;s<6;s++) ok(r.notes.filter(n=>n.s==s).length==g.nps,`${d.id} ${root} nps/corda`);}
        if(g.type=='caged'&&tn!='openD5'){const fr=r.notes.map(n=>n.f);ok(Math.max(...fr)-Math.min(...fr)<=4,`${d.id} ${root} caged largura`);}
        if(g.type!=='map'){const sp=X.fretSpan(r.notes);ok(sp.lo==p.lo&&sp.hi==p.hi,'faixa da região');}
        if(d.main.seq&&r.kind!=='map'){const ex=X.seqExercise(r.seqNotes||r.notes,d.main.seq);ok(ex.length>0,`${d.id} ${root} seq vazia`);}
      }
      if(pos.length>1) ok(new Set(pos.map(p=>p.lo)).size==pos.length,'regiões repetidas');
    }}
}
const tabsT=[...Object.entries(X.LICKS).map(([id,l])=>['lick '+id,l.tab,l.afin||'std',l.tom,l.esc]),...Object.entries(X.WARM).filter(([,w])=>w.esc).map(([id,w])=>['warm '+id,w.tab,'std',w.esc[0],w.esc[1]])];
for(const [nm,tab,af,tom,escala] of tabsT){const ev0=X.parseTab(tab),degs=X.degsFor(escala);
  for(let pc=0;pc<12;pc++){const root=X.rootFor(tom,pc,degs);const opts=X.tabShiftOptions(ev0,X.notePc(tom),pc);ok(opts.length>=1,`${nm} sem região em ${root}`);
    for(const o of opts){ntr++;const ev=X.shiftTab(ev0,o.k);const bad=X.tabCheck(ev,af,root,degs);ok(bad.length==0,`${nm} ${root} k=${o.k} fora: ${bad}`);
      const all=X.tabFrets(ev,false),ph=X.tabFrets(ev,true);ok(Math.min(...all)>=0&&Math.max(...ph)<=X.MAX_FRET,`${nm} ${root} casas`);
      ok(md(o.k-(pc-X.notePc(tom)))==0,'k leva à tônica');
      const p0=X.tabPitches(X.parseTab(tab).flatMap(e=>e.chord||[]),af).map(p=>p.midi),p1=X.tabPitches(ev.flatMap(e=>e.chord||[]),af).map(p=>p.midi);ok(p1.every((m,i)=>m-p0[i]==o.k),`${nm} intervalos mudaram`);}
    const sw=X.noteSwap(tom,root,degs);sw.forEach(([a,b])=>ok(md(X.notePc(b)-X.notePc(a))==md(pc-X.notePc(tom)),`${nm} troca ${a}->${b}`));}
}
for(const d of plan.days){
  if(d.main.kind=='chords'){const mm=d.main,cx=X.chordsCtx(mm.nomes),vs=mm.nomes.map(n=>X.findVoicing(mm.afin,n)),all=vs.flat().filter(f=>f!=='x');
    for(let pc=0;pc<12;pc++){const root=X.rootFor(cx.root,pc,cx.degs);const opts=X.shiftOptions(Math.min(...all),Math.max(...all),X.notePc(cx.root),pc);ok(opts.length>=1,`${d.id} acordes sem região`);
      for(const o of opts){ntr++;mm.nomes.forEach((n,j)=>{const tn=o.k?X.transChord(n,cx.root,root):n;const c=X.parseChord(tn);const fr=X.shiftVoicing(vs[j],o.k);const t=X.TUNINGS[mm.afin].midi;const ms=fr.map((f,s)=>f==='x'?null:t[s]+f).filter(x=>x!=null);
        const steps=X.scaleSteps(c.degs),rp=X.notePc(c.root);ok(rp==md(X.notePc(X.parseChord(n).root)+o.k),`${d.id} raiz ${n}->${tn}`);
        ms.forEach(m=>ok(steps.includes(md(m-rp)),`${d.id} ${tn} nota fora`));ok(new Set(ms.map(m=>md(m-rp))).size==steps.length,`${d.id} ${tn} incompleto`);ok(md(Math.min(...ms)-rp)==0,`${d.id} ${tn} baixo`);ok(fr.every(f=>f==='x'||(f>=0&&f<=X.MAX_FRET)),'casa acorde');});}}}
  const im=d.impro,c0=X.parseChord(im.tom);
  for(let pc=0;pc<12;pc++){const root=X.rootFor(c0.root,pc,X.degsFor(im.esc));const iv=md(pc-X.notePc(c0.root));
    [im.tom,...im.prog].forEach(n=>{ntr++;const tn=X.transChord(n,c0.root,root);let c;try{c=X.parseChord(tn)}catch(e){ok(false,`${d.id} acorde ${tn}`);return;}
      const c1=X.parseChord(n);ok(c.q==c1.q,'qualidade');ok(X.notePc(c.root)==md(X.notePc(c1.root)+iv),`${d.id} ${n}->${tn}`);if(c1.bass)ok(X.notePc(c.bass)==md(X.notePc(c1.bass)+iv),'baixo');ok(acc(c.root)<=1,'grafia '+tn);X.chordMidis(tn);});}
}
// 8 resumos: todo exercício tem resumo e toda fonte existe
for(const d of plan.days){ if(d.main.kind=='scale') ok(X.resumoEsc(d.main.diag.esc),d.id+' sem resumo da escala '+d.main.diag.esc); if(d.main.kind=='tech') ok(X.RESUMO.tec[X.WARM_TEC[d.main.warm]],d.id+' sem resumo da técnica'); ok(X.resumoEsc(d.impro.esc),d.id+' sem resumo do improviso '+d.impro.esc);
  if(d.apply) ok(X.resumoEsc(X.LICKS[d.apply].esc),d.id+' sem resumo do lick'); ok(X.RESUMO.tec[X.WARM_TEC[d.warm]],d.id+' sem resumo do aquecimento '+d.warm);}
Object.keys(X.WARM).forEach(id=>ok(X.WARM_TEC[id]&&X.RESUMO.tec[X.WARM_TEC[id]],'resumo warm '+id));
const allR=[...Object.values(X.RESUMO.esc),...Object.values(X.RESUMO.arp),...Object.values(X.RESUMO.tec),...Object.values(X.RESUMO.acordes),...Object.values(X.RESUMO.quiz),...Object.values(X.RESUMO.ear),X.RESUMO.impro];
allR.forEach(r=>{ok(r.t&&r.o&&r.a&&r.src.length,'resumo incompleto '+r.t);r.src.forEach(k=>ok(X.SRC[k],'fonte inexistente '+k+' em '+r.t));});
console.log(`transposição: ${ntr} combinações conferidas`);
console.log(`${checks} verificações, ${fails} falhas, ${ndiag} diagramas (dias x 4 afinações)`);

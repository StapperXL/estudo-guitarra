// Firebase falso para teste: guarda documentos em memória e simula outro aparelho
(function(){const docs={};let authCb=null,snapCbs=[];const user={uid:'U1',displayName:'Jean Teste',email:'x@y'};window.__mock={docs,sets:[],remote(id,data){docs[id]=data;snapCbs.forEach(cb=>cb({metadata:{hasPendingWrites:false},docChanges:()=>[{doc:{data:()=>data,metadata:{hasPendingWrites:false}}}]}));}};
window.FB={initializeApp:c=>({c}),getAuth:()=>({}),GoogleAuthProvider:function(){},signInWithPopup:async()=>{setTimeout(()=>authCb(user),10);return {user}},signOut:async()=>authCb(null),onAuthStateChanged:(a,cb)=>{authCb=cb;setTimeout(()=>cb(null),5)},
initializeFirestore:()=>({}),getFirestore:()=>({}),persistentLocalCache:()=>({}),persistentMultipleTabManager:()=>({}),collection:(db,...p)=>({p:p.join('/')}),doc:(ref,id)=>({id}),
setDoc:async(d,o)=>{docs[d.id]=o;window.__mock.sets.push(d.id)},getDocs:async()=>({docs:Object.values(docs).map(o=>({data:()=>o}))}),onSnapshot:(ref,opt,cb)=>{snapCbs.push(cb);return ()=>{snapCbs=snapCbs.filter(x=>x!==cb)}}};
docs['settings']={k:'settings',v:JSON.stringify({min:45,afin:'dropD',rot:'grau',v:Date.now()+1000}),ts:Date.now()};
docs['d_s2d1']={k:'s2d1',v:JSON.stringify({done:true,at:'2026-12-14',ts:Date.now()+1000}),ts:Date.now()};})();
if(window.__fbl)window.__fbl();

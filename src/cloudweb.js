// ===== Versão no navegador: login Google + progresso no Firestore (sincroniza sozinho, funciona offline) =====
const AUTH = { user: null, auth: null, db: null, ready: false, err: '' };
function fbReady() { return typeof window.FB !== 'undefined' && window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey; }
function initCloudWeb() {
  // o pacote do Firebase carrega depois da página (defer): espera por ele
  if (window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey && typeof window.FB === 'undefined') { window.__fbl = initCloudWeb; renderAuth(); return; }
  window.__fbl = null; renderAuth();
  if (!fbReady()) { setCloud('local'); return; }
  try {
    const app = FB.initializeApp(window.FIREBASE_CONFIG);
    AUTH.auth = FB.getAuth(app);
    try { AUTH.db = FB.initializeFirestore(app, { localCache: FB.persistentLocalCache({ tabManager: FB.persistentMultipleTabManager() }) }); }
    catch (e) { AUTH.db = FB.getFirestore(app); }
  } catch (e) { AUTH.err = 'config'; setCloud('local'); renderAuth(); return; }
  FB.onAuthStateChanged(AUTH.auth, async (u) => {
    AUTH.user = u; AUTH.ready = true; renderAuth();
    if (cloud.unsub) { cloud.unsub(); cloud.unsub = null; }
    if (!u) { cloud.col = null; setCloud('local'); return; }
    const ref = FB.collection(AUTH.db, 'users', u.uid, 'docs');
    const col = {
      // grava sem esperar o servidor: o Firestore guarda no aparelho e envia quando houver conexão
      doc: (id) => ({ set: (o) => { FB.setDoc(FB.doc(ref, id), o).catch(() => setCloud('erro')); return Promise.resolve(); } }),
      get: () => FB.getDocs(ref)
    };
    try { await attachCloud(col, 'conta'); } catch (e) { setCloud('erro'); }
    cloud.unsub = FB.onSnapshot(ref, { includeMetadataChanges: true }, (snap) => {
      let ch = false;
      snap.docChanges().forEach(c => { if (c.doc.metadata.hasPendingWrites) return; if (mergeDoc(c.doc.data())) ch = true; });
      cloud.pending = snap.metadata.hasPendingWrites; setCloud(cloud.status === 'erro' ? 'erro' : 'nuvem');
      if (ch) { saveLocal(); softRefresh(); }
    }, () => setCloud('erro'));
  });
}
// Atualiza a tela com dados vindos de outro aparelho, sem atrapalhar quem está tocando
function softRefresh() {
  const busy = (PL_CUR && PL_CUR.playing) || MET.on || SES.on || (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) || (typeof REC !== 'undefined' && REC.on);
  if (busy) { cloud.dirty = true; return; }
  const y = scrollY; route(); scrollTo(0, y);
}
async function login() {
  if (!AUTH.auth) return;
  try { await FB.signInWithPopup(AUTH.auth, new FB.GoogleAuthProvider()); }
  catch (e) {
    AUTH.err = e && e.code === 'auth/popup-blocked' ? 'O navegador bloqueou a janela de login. Permita pop-ups para este site e tente de novo.'
      : e && e.code === 'auth/unauthorized-domain' ? 'Este endereço ainda não está liberado no Firebase (Authorized domains).'
      : e && e.code === 'auth/popup-closed-by-user' ? '' : 'Não foi possível entrar (' + (e && e.code || 'erro') + ').';
    renderAuth();
  }
}
async function logout() { if (AUTH.auth) { await FB.signOut(AUTH.auth); } }
function renderAuth() {
  const el = $('#authbox'); if (!el) return;
  if (!(window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey)) { el.innerHTML = `<span class="pill" title="Sem conta configurada: o progresso fica só neste aparelho">Só neste aparelho</span>`; return; }
  if (!AUTH.ready) { el.innerHTML = `<span class="pill">Conectando...</span>`; return; }
  if (!AUTH.user) { el.innerHTML = `<button class="primary small" id="btn-login">Entrar com Google</button>${AUTH.err ? `<span class="autherr">${esc(AUTH.err)}</span>` : ''}`; return; }
  const n = AUTH.user.displayName || AUTH.user.email || 'Conta';
  el.innerHTML = `<span class="pill ok" id="syncpill" title="${esc(AUTH.user.email || '')}">${esc(n.split(' ')[0])} · ${cloud.pending ? 'enviando' : navigator.onLine ? 'sincronizado' : 'sem internet'}</span><button class="ghost small" id="btn-logout">Sair</button>`;
}
window.addEventListener('online', renderAuth); window.addEventListener('offline', renderAuth);
document.addEventListener('click', (e) => { const t = e.target.closest('button'); if (!t) return; if (t.id === 'btn-login') login(); if (t.id === 'btn-logout') logout(); });

// ===== Idiomas: português (original) e inglês =====
// O app é escrito em português. Esta camada troca, na tela, cada texto que tem tradução no dicionário (I18N_EN em i18n_dict.js).
// Os textos viram modelos: números -> #, notas (A-G) -> @ ; a tradução usa os mesmos marcadores, na ordem.
// Na tradução: '#st/#nd/#rd/#th' = ordinal, '¤#'/'¤@' = consome o valor sem mostrar, '♯' = sustenido literal.
const LANGS = [['pt', 'PT', 'Português'], ['en', 'EN', 'English']];
const I18N_ST = { on: null, cache: new Map(), busy: false, orig: new WeakMap(), obs: null };
const I18N_ATTRS = ['aria-label', 'title', 'placeholder', 'data-tip'];
const I18N_NW = /^(?:maior|menor|dórico|eólio|frígio|jônio|lídio|lócrio|mixolídio|padrão|pentatônica|blues|major|minor|arpejo|e|em|ou|como|para|sobe|desce)(?![a-zà-ú])/i, I18N_NL = /^[A-G](?:[#b♯♭]|m)?(?=$|[\s),–·/\-])/;
const I18N_RE = /#|\d+(?:[.,]\d+)?|(?<=^|[\s(\[/·,–\-])[A-G](?:#|b|♯|♭)?(?=$|[\s)\]/·,:–\-]|m\b|m\d|m\(|\d|maj|dim|sus|add|aug|°|ø)/g;
function i18nLang() { return store.settings.lang === 'en' ? 'en' : 'pt'; }
function i18nTpl(s) {
  const nums = [], notes = [];
  const t = s.replace(I18N_RE, (m, off, str) => {
    if (m === '#') return '♯';
    if (/^\d/.test(m)) { nums.push(m); return '#'; }
    const rest = str.slice(off + m.length);
    if ((m === 'A' || m === 'E') && rest[0] === ' ') { const w = rest.slice(1); if (!/^[(·–\-/,)→]/.test(w) && !I18N_NW.test(w) && !I18N_NL.test(w)) return m; }
    if (m === 'E' && /^m [A-Za-zÀ-ú]/.test(rest)) return m;
    notes.push(m); return '@';
  });
  return [t, nums, notes];
}
const i18nOrd = (n) => { const v = +n, t = v % 100; return n + ((t >= 11 && t <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[v % 10] || 'th')); };
function i18nFill(tpl, nums, notes) {
  let a = 0, b = 0;
  return tpl.replace(/¤([#@])|#(st|nd|rd|th)?|@|♯/g, (m, drop, ord) => {
    if (drop) { if (drop === '#') a++; else b++; return ''; }
    if (m === '♯') return '#';
    if (m === '@') return notes[b++] ?? '';
    let n = nums[a++]; if (n === undefined) return '';
    n = n.replace(/^(\d+),(\d+)$/, '$1.$2');
    return ord ? i18nOrd(n) : n;
  });
}
// respostas montadas: traduz a parte variável pelo próprio dicionário
const I18N_RX = [[/^Aberta: (.+?)\. Aperte ▶ Tocar\.$/, (x) => `Opened: ${tt(x)}. Press ▶ Play.`], [/^Apagada: (.+)\.$/, (x) => `Deleted: ${tt(x)}.`], [/^Salva em Minhas frases: (.+)\.$/, (x) => `Saved to My phrases: ${tt(x)}.`], [/^Resposta: (.+)\.$/, (x) => `Answer: ${tt(x)}.`], [/^Era (.+)\.$/, (x) => `It was ${tt(x)}.`], [/^(.+) \(([^()]+)\)$/, (a, b) => { const x = tr(a), y = tr(b); return x !== null || y !== null ? `${x ?? a} (${y ?? b})` : null; }]];
function i18nOne(t) {
  const [k, nums, notes] = i18nTpl(t), v = I18N_EN[k]; if (v) return i18nFill(v, nums, notes);
  for (const [rx, f] of I18N_RX) { const m = t.match(rx); if (m) { const r = f(...m.slice(1)); if (r !== null) return r; } }
  return null;
}
// traduz um texto inteiro (aparando espaços); devolve null quando não há tradução
function tr(s) {
  if (I18N_ST.on === null) { try { I18N_ST.on = i18nLang() === 'en'; } catch (e) { return null; } }
  if (!I18N_ST.on || !s) return null;
  const t = s.trim(); if (!t || !/[A-Za-zÀ-ú]/.test(t)) return null;
  let r = I18N_ST.cache.get(t);
  if (r === undefined) {
    r = i18nOne(t);
    // frase montada em pedaços ("A · B", "Frase. Outra frase."): traduz cada pedaço que existir no dicionário
    if (r === null && /\s·\s|[.!?]\s+\S/.test(t)) {
      const parts = t.split(/(\s·\s|(?<=[.!?])\s+)/); let hit = false;
      const out = parts.map((p, i) => { if (i % 2 || !p.trim()) return p; const x = i18nOne(p) ?? (p.endsWith('.') ? (y => y === null ? null : y + '.')(i18nOne(p.slice(0, -1))) : null); if (x !== null) { hit = true; return x; } return p; });
      if (hit) r = out.join('');
    }
    if (I18N_ST.cache.size > 6000) I18N_ST.cache.clear();
    I18N_ST.cache.set(t, r);
  }
  return r === null ? null : (t === s ? r : s.replace(t, r));
}
// para textos montados em JS (voz, avisos): devolve a tradução ou o próprio texto
const tt = (s) => tr(s) ?? s;
const i18nSkip = (el) => !el || !!el.closest('pre,code,script,style,textarea,[data-noi18n],.at-surface,#mus-at');
function i18nAttrs(el) {
  for (const a of I18N_ATTRS) {
    if (!el.hasAttribute(a)) continue;
    const ka = 'data-o-' + a, o = el.getAttribute(ka) ?? el.getAttribute(a), r = tr(o);
    if (r !== null) { el.setAttribute(ka, o); el.setAttribute(a, r); } else if (el.hasAttribute(ka)) { el.setAttribute(a, o); el.removeAttribute(ka); }
  }
}
function i18nText(n) {
  if (i18nSkip(n.parentElement)) return;
  const o = I18N_ST.orig.has(n) ? I18N_ST.orig.get(n) : n.nodeValue;
  const r = tr(o), want = r === null ? o : r;
  if (r !== null) I18N_ST.orig.set(n, o); else I18N_ST.orig.delete(n);
  if (n.nodeValue !== want) n.nodeValue = want;
}
function i18nNode(n) {
  if (n.nodeType === 3) return i18nText(n);
  if (n.nodeType !== 1 || i18nSkip(n)) return;
  i18nAttrs(n);
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: (c) => (c.nodeType === 1 && i18nSkip(c)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  let c; while ((c = w.nextNode())) { if (c.nodeType === 3) i18nText(c); else if (c.attributes.length) i18nAttrs(c); }
}
function i18nApply(root) { I18N_ST.busy = true; try { i18nNode(root || document.body); document.title = tt(I18N_ST.title || (I18N_ST.title = document.title)); } finally { I18N_ST.busy = false; } }
function i18nHtmlLang() { document.documentElement.lang = i18nLang() === 'en' ? 'en' : 'pt-BR'; }
function i18nStart() {
  I18N_ST.on = i18nLang() === 'en'; i18nHtmlLang(); i18nSel(); if (I18N_ST.on) i18nApply();
  if (I18N_ST.obs) return;
  I18N_ST.obs = new MutationObserver(ms => {
    if (I18N_ST.busy || !I18N_ST.on) return;
    I18N_ST.busy = true;
    try {
      for (const m of ms) {
        if (m.type === 'characterData') { I18N_ST.orig.delete(m.target); i18nText(m.target); }
        else if (m.type === 'childList') m.addedNodes.forEach(i18nNode);
        else if (m.type === 'attributes' && !i18nSkip(m.target)) { m.target.removeAttribute('data-o-' + m.attributeName); i18nAttrs(m.target); }
      }
    } finally { I18N_ST.busy = false; }
  });
  I18N_ST.obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: I18N_ATTRS });
}
function i18nSel() {
  document.querySelectorAll('.langsel').forEach(s => { s.innerHTML = LANGS.map(([k, ab, nm]) => `<option value="${k}"${k === i18nLang() ? ' selected' : ''}>${s.id === 'langsel' ? ab : nm}</option>`).join(''); s.title = 'Idioma / Language'; s.setAttribute('aria-label', 'Idioma / Language'); });
}
function i18nSet(l) {
  if (l === i18nLang()) return;
  store.settings.lang = l; store.settings.v = Date.now(); saveLocal(); try { persist('settings'); } catch (e) { }
  I18N_ST.on = l === 'en'; I18N_ST.cache.clear(); i18nHtmlLang();
  route(); // redesenha a página no idioma novo (o observador traduz)
  i18nApply(); i18nSel();
}
document.addEventListener('change', (e) => { if (e.target && e.target.classList && e.target.classList.contains('langsel')) i18nSet(e.target.value); });
const i18nVoice = () => i18nLang() === 'en' ? 'en-US' : 'pt-BR';
window.__i18n = { T: tt, tr, i18nTpl, st: I18N_ST };
setTimeout(i18nStart, 0);

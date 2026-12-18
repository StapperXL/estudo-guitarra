// ===== Registro do estudo: conta cada segundo tocado, as voltas e o BPM, e salva até o ponto em que você pausou =====
// Fica em store.days[dia].prat[data] = { s: segundos, ex: { chave: { n: nome, s, b: maior BPM tocado, l: voltas, c: voltas limpas } } }
// (dia = dia do plano aberto; 'extra' para Técnicas e páginas sem dia). Sincroniza como o resto do progresso.
const PRAT = { dirty: new Set(), last: 0, cur: null };
function pratDay(P) { return (P && P.day) || (typeof curDayId === 'function' && curDayId()) || 'extra'; }
function pratName(P) {
  if (P && P.ex && typeof EXDEF !== 'undefined' && EXDEF[P.ex]) return EXDEF[P.ex].nome;
  let el = P && P.root;
  while (el && el !== document.body) {
    for (let s = el.previousElementSibling; s; s = s.previousElementSibling) {
      if (/^H[2-4]$/.test(s.tagName)) return s.textContent.trim();
      const h = s.querySelector && s.querySelector('h3,h4'); if (h && !s.querySelector('[data-pl]')) return h.textContent.trim();
    }
    if (el.matches && el.matches('.block')) { const h = el.querySelector('header h2'); if (h) return h.textContent.trim(); }
    el = el.parentElement;
  }
  return 'Exercício';
}
function pratSlot(P, kind) {
  const day = pratDay(P), d = todayStr(), rec = store.days[day] || (store.days[day] = {});
  const pr = (rec.prat = rec.prat || {}), dd = pr[d] || (pr[d] = { s: 0, ex: {} });
  let key, name;
  if (kind === 'met') { key = 'met'; name = 'Metrônomo e base'; }
  else { name = pratName(P); key = P.ex || ('n:' + name).slice(0, 60); }
  const e = dd.ex[key] || (dd.ex[key] = { n: name, s: 0, b: 0, l: 0, c: 0 });
  PRAT.dirty.add(day); rec.ts = Date.now();
  return { dd, e };
}
// 1 vez por segundo: se um exercício (ou o metrônomo/base num dia) está tocando, soma o segundo
function pratTick() {
  const P = typeof PL_CUR !== 'undefined' ? PL_CUR : null;
  if (P && P.playing) {
    const { dd, e } = pratSlot(P); dd.s++; e.s++;
    const bpm = P.root && +P.root.querySelector('[data-pbpm]').value; if (bpm > e.b) e.b = bpm; if (bpm) posBpm(P, bpm);
  } else if (typeof MET !== 'undefined' && MET.on && typeof curDayId === 'function' && curDayId()) { const { dd, e } = pratSlot(null, 'met'); dd.s++; e.s++; if (MET.bpm > e.b) e.b = MET.bpm; }
  else return;
  if (Date.now() - PRAT.last > 15000) pratFlush();
}
// fim de uma volta do exercício
function pratLap(P, clean) { const { e } = pratSlot(P); e.l++; if (clean) e.c++; }
// grava já (pausa, parada, troca de página, aba escondida) para nada se perder
function pratFlush() { PRAT.last = Date.now(); if (!PRAT.dirty.size) return; const ks = [...PRAT.dirty]; PRAT.dirty.clear(); saveLocal(); ks.forEach(k => persist(k)); }
setInterval(pratTick, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) pratFlush(); });
window.addEventListener('pagehide', pratFlush);

// ===== Ponto salvo: bloco aberto e BPM de cada exercício voltam como você deixou =====
const pratKeyOf = (P) => P.ex || ('n:' + pratName(P)).slice(0, 60);
function posRec(day) { if (!day) return null; const r = store.days[day] || (store.days[day] = {}); return r; }
// bloco que está na tela (fora da sessão guiada também)
function posView(i) { const d = typeof curDayId === 'function' && curDayId(); if (!d) return; const r = posRec(d); if (r.pos && r.pos.view === i) return; r.pos = Object.assign(r.pos || {}, { view: i }); r.ts = Date.now(); saveLocal(); PRAT.dirty.add(d); }
// BPM em que cada exercício estava (o seletor volta nele ao abrir o dia)
function posBpm(P, v) { const d = pratDay(P); if (!d || d === 'extra') return; const r = posRec(d); r.pos = r.pos || {}; const b = r.pos.bpm || (r.pos.bpm = {}), k = pratKeyOf(P); if (b[k] !== v) { b[k] = v; r.ts = Date.now(); PRAT.dirty.add(d); } }
function posRestore() {
  const d = typeof curDayId === 'function' && curDayId(), r = d && store.days[d], b = r && r.pos && r.pos.bpm; if (!b) return;
  document.querySelectorAll('[data-pl]').forEach(el => {
    const P = PL[el.dataset.pl]; if (!P) return; const v = b[pratKeyOf({ ex: P.ex, root: el })], sel = el.querySelector('[data-pbpm]');
    if (v && sel && [...sel.options].some(o => +o.value === v)) sel.value = String(v);
  });
}
// "Voltar só este exercício" (bloco i, passo k) ou o dia inteiro (sem argumentos): BPM volta ao início
function posBpmReset(i, k) {
  const d = typeof curDayId === 'function' && curDayId(), r = d && store.days[d]; if (!r || !r.pos) return;
  if (i === undefined) { delete r.pos.bpm; } else {
    const bl = document.querySelectorAll('.blocks .block')[i], plan = bl && typeof sesPlan === 'function' ? sesPlan(bl) : [], st = plan[Math.min(k || 0, plan.length - 1)];
    const el = st && st.el && (st.el.matches('[data-pl]') ? st.el : st.el.querySelector('[data-pl]'));
    if (el && r.pos.bpm) { const P = PL[el.dataset.pl]; if (P) delete r.pos.bpm[pratKeyOf({ ex: P.ex, root: el })]; }
  }
  r.ts = Date.now(); saveLocal(); persist(d);
  document.querySelectorAll('[data-pl]').forEach(el => { const P = PL[el.dataset.pl], sel = el.querySelector('[data-pbpm]'); if (!P || !sel) return; const v = r.pos.bpm && r.pos.bpm[pratKeyOf({ ex: P.ex, root: el })]; sel.value = String(v || P.bpm0); });
}
window.addEventListener('pagehide', () => { if (typeof SES !== 'undefined' && SES.on) sesSave(true); });

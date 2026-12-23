// Destaque ao apertar Play: a seção que está tocando vem para a frente e o resto da página recua. Ao pausar, volta ao lugar.
// Vale para todo player (exercícios, Técnicas, revisão, exemplos), para o acompanhamento do Improviso e para Minhas músicas.
const FOC = { el: null, raf: 0, bg: null, keep: null, style: '3' };
// quem está tocando agora (o próprio botão diz: "Pausar" nos players; texto diferente do inicial no acompanhamento)
function focTarget() {
  const seen = (x) => x && x.getBoundingClientRect().width > 0;
  for (const b of document.querySelectorAll('[data-pplay]')) if (b.textContent.startsWith('Paus') && seen(b)) return b.closest('.player');
  for (const b of document.querySelectorAll('[data-bt]')) if (b.textContent !== 'Tocar acompanhamento' && seen(b)) { const k = b.closest('.body'); return k && k.querySelector('.imap'); }
  const m = document.getElementById('mus-play'); return m && m.textContent === 'Pausar' && seen(m) ? document.getElementById('mus-view') : null;
}
function focPlace(el) {
  const top = document.querySelector('header.top'), chips = document.querySelector('.bchips'), met = document.getElementById('metbar'), ses = document.getElementById('sesbar');
  const hid = FOC.style === '2', t = hid ? 0 : Math.max(top ? top.getBoundingClientRect().bottom : 0, 0), h = (x) => x ? x.getBoundingClientRect().height : 0;
  const free = innerHeight - t - (hid ? 0 : h(met)) - h(ses), w = el.offsetWidth, kp = FOC.keep ? el.getBoundingClientRect().top - FOC.keep.getBoundingClientRect().top : 0, H = el.offsetHeight + kp, s = Math.max(1, Math.min(1.05, (document.documentElement.clientWidth - 20) / w));
  el.style.setProperty('--fs', s.toFixed(3));
  if (el.id === 'mus-view') return; // Minhas músicas já rola sozinha até a tab
  let y = 0; for (let x = el; x; x = x.offsetParent) y += x.offsetTop; y -= kp; // posição sem o efeito da animação
  const over = H * s - free, m = over > 0 ? H * (s - 1) / 2 + 10 : -over / 2 + H * (s - 1) / 2;
  scrollTo({ top: Math.max(0, y - t - (over > 0 ? m : m - H * (s - 1) / 2)), behavior: 'smooth' });
}
function focOff(el) { if (!el) return; el.classList.remove('foc'); el.classList.add('focout'); setTimeout(() => { el.classList.remove('focout'); if (FOC.el !== el) { el.style.removeProperty('--fs'); const b = el.closest('.block'); if (b && !(FOC.el && b.contains(FOC.el))) b.classList.remove('focpath'); } }, 380); }
function focSync() {
  FOC.raf = 0; const t = store.settings.foco === false ? null : focTarget(); if (t === FOC.el) return;
  const old = FOC.el; FOC.el = t; focOff(old); if (FOC.keep) { FOC.keep.classList.remove('fockeep'); FOC.keep = null; }
  if (!FOC.bg) { FOC.bg = document.createElement('div'); FOC.bg.id = 'focbg'; FOC.bg.setAttribute('aria-hidden', 'true'); document.body.appendChild(FOC.bg); }
  document.body.dataset.foc = FOC.style; document.body.classList.toggle('focon', !!t); if (!t) return;
  const b = t.closest('.block'); if (b) b.classList.add('focpath');
  if (t.classList.contains('imap')) { FOC.keep = t.closest('.body').querySelector('.irow'); if (FOC.keep) FOC.keep.classList.add('fockeep'); }
  t.classList.remove('focout'); t.classList.add('foc'); focPlace(t);
}
new MutationObserver(() => { if (!FOC.raf) FOC.raf = requestAnimationFrame(focSync); }).observe(document.getElementById('main'), { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'open'] });
window.__foc = FOC;

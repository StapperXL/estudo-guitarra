// Giro dos braços do curso (exercícios, Técnicas, Improviso, Minhas músicas): arrastar gira e inclina, dois cliques voltam à vista normal.
// O desenho continua sendo o SVG animado (sincronizado e clicável); só a perspectiva muda. O ângulo escolhido vale para todos os braços.
const ORB = { yaw: 0, pitch: 24, on: false, down: null, drag: false, raf: 0 };
const ORB_BOX = '.pboard,.fbwrap,.iboard,.musboard';
function orbSvg(box) {
  if (!box || box.closest('.chord') || box.classList.contains('n3')) return null;
  const v = box.matches('.iboard,.musboard') ? box.querySelector('svg') : box.querySelector(':scope>svg.fb');
  return v && !v.classList.contains('acbig') ? v : null;
}
// projeta os quatro cantos e devolve a transformação que centraliza o braço e o mantém inteiro dentro de W x H
function orbFit(w, h, W, H, yaw, pitch) {
  const P = Math.max(1500, w * 1.3), a = yaw * Math.PI / 180, b = pitch * Math.PI / 180; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]) {
    const u = x * Math.cos(a) - y * Math.sin(a), v = x * Math.sin(a) + y * Math.cos(a), k = P / (P - v * Math.sin(b)), X = u * k, Y = v * Math.cos(b) * k;
    x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
  }
  const s = Math.min(1.25, W / (x1 - x0), H / (y1 - y0));
  return { s, css: `translate(${(-(x0 + x1) / 2 * s).toFixed(1)}px,${(-(y0 + y1) / 2 * s).toFixed(1)}px) scale(${s.toFixed(4)}) perspective(${P.toFixed(0)}px) rotateX(${pitch.toFixed(1)}deg) rotateZ(${yaw.toFixed(1)}deg)` };
}
function orbApply(box) {
  const v = orbSvg(box); if (!v) return;
  if (!ORB.on || !n3Want()) { if (v.dataset.orb) { delete v.dataset.orb; v.style.removeProperty('transform'); v.style.removeProperty('transform-origin'); v.style.removeProperty('margin'); } return; }
  const cs = getComputedStyle(v), w = parseFloat(cs.width), h = parseFloat(cs.height); if (!w || !h) return;
  const H = Math.max(h * 1.5, 300, Math.min(560, w * .42)), m = ((H - h) / 2).toFixed(0), t = orbFit(w, h, w * .98, H * .96, ORB.yaw, ORB.pitch).css;
  if (v.dataset.orb === t + m) return;
  v.dataset.orb = t + m; v.style.setProperty('transform-origin', '50% 50%', 'important'); v.style.setProperty('margin', `${m}px auto`, 'important'); v.style.setProperty('transform', t, 'important');
}
function orbAll() { ORB.raf = 0; document.querySelectorAll(ORB_BOX).forEach(orbApply); }
function orbKick() { if (!ORB.raf) ORB.raf = requestAnimationFrame(orbAll); }
function orbSet(yaw, pitch) { ORB.yaw = Math.max(-60, Math.min(60, yaw)); ORB.pitch = Math.max(0, Math.min(65, pitch)); ORB.on = true; orbKick(); }
function orbReset() { ORB.yaw = 0; ORB.pitch = 24; ORB.on = false; orbKick(); }
// braços redesenhados (troca de tom, de bloco ou de dia) recebem o mesmo ângulo
new MutationObserver(() => { if (ORB.on) orbKick(); }).observe(document.documentElement, { childList: true, subtree: true });
addEventListener('resize', orbKick);
document.addEventListener('change', (e) => { if (e.target && e.target.id === 'n3pref') orbKick(); });
const orbBoxOf = (t) => { const b = n3Want() && t && t.closest && t.closest(ORB_BOX); return b && orbSvg(b) ? b : null; };
document.addEventListener('pointerdown', (e) => {
  ORB.drag = false; const b = orbBoxOf(e.target); if (!b || e.button || e.target.closest('.imap .in,button,a,input,select')) return;
  if (e.pointerType === 'touch' && b.scrollWidth > b.clientWidth + 4) return; // no celular, braço largo continua rolando de lado
  ORB.down = { x: e.clientX, y: e.clientY, yaw: ORB.yaw, pitch: ORB.pitch, id: e.pointerId };
});
document.addEventListener('pointermove', (e) => {
  const d = ORB.down; if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (!ORB.drag && Math.hypot(dx, dy) < 6) return;
  ORB.drag = true; document.body.classList.add('orbing'); orbSet(d.yaw - dx * .2, d.pitch - dy * .25);
});
const orbEnd = () => { ORB.down = null; document.body.classList.remove('orbing'); };
document.addEventListener('pointerup', orbEnd); document.addEventListener('pointercancel', orbEnd);
// soltar depois de girar não conta como clique na nota
document.addEventListener('click', (e) => { if (ORB.drag && orbBoxOf(e.target)) { e.stopPropagation(); e.preventDefault(); } ORB.drag = false; }, true);
document.addEventListener('dblclick', (e) => { if (orbBoxOf(e.target) && !e.target.closest('.imap .in')) orbReset(); });
window.__orb = { S: ORB, BOX: ORB_BOX, svg: orbSvg, all: orbAll, set: orbSet, reset: orbReset };

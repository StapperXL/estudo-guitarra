// Braços do curso (exercícios, Técnicas, Improviso, Minhas músicas) na MESMA câmera do braço de Acordes (N3CAM em neck3d.js).
// O desenho continua sendo o SVG animado (sincronizado e clicável); a matriz projeta o plano dele como a câmera do three.js projetaria.
// Notas e textos ficam sempre de frente. O ângulo e o zoom valem para todos os braços do curso.
const ORB = { V: {}, down: null, drag: false, raf: 0 }; N3CAM.reset(ORB.V);
const ORB_BOX = '.pboard,.fbwrap,.iboard,.musboard';
function orbSvg(box) {
  if (!box || box.closest('.chord') || box.classList.contains('n3')) return null;
  const v = box.matches('.iboard,.musboard') ? box.querySelector('svg') : box.querySelector(':scope>svg.fb');
  return v && !v.classList.contains('acbig') ? v : null;
}
// plano do SVG (w x h px) visto pela câmera num palco W x H: devolve a matrix3d e a correção que deixa as notas de frente
function orbMatrix(V, w, h, W, H) {
  const L = N3CAM.L, k = L * 1.04 / w, d = N3CAM.dist(L, W, H) * V.zoom, C = N3CAM.pos(V, d), n = Math.hypot(...C), f = C.map(x => -x / n);
  const rl = Math.hypot(f[0], f[1]), r = [f[1] / rl, -f[0] / rl, 0], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], F = H / 2 / Math.tan(N3CAM.fov(W) * Math.PI / 360);
  const row = (a) => { const x = a[0] * k, y = -a[1] * k, c = a[0] * C[0] + a[1] * C[1] + a[2] * C[2]; return [x, y, -c - x * w / 2 - y * h / 2]; };
  const X = row(r), Y = row(u), Z = row(f), sx = X.map((x, i) => F * x + W / 2 * Z[i]), sy = Y.map((y, i) => -F * y + H / 2 * Z[i]), q = Z[2], m = (x) => +(x / q).toPrecision(9);
  const at = (px, py) => { const z = Z[0] * px + Z[1] * py + Z[2]; return [(sx[0] * px + sx[1] * py + sx[2]) / z, (sy[0] * px + sy[1] * py + sy[2]) / z]; };
  const o = at(w / 2, h / 2), a = at(w / 2 + 1, h / 2), b = at(w / 2, h / 2 + 1), A = a[0] - o[0], B = a[1] - o[1], c = b[0] - o[0], D = b[1] - o[1], det = A * D - B * c, s = 1 / Math.sqrt(det);
  return { at, css: `matrix3d(${m(sx[0])},${m(sy[0])},0,${m(Z[0])},${m(sx[1])},${m(sy[1])},0,${m(Z[1])},0,0,1,0,${m(sx[2])},${m(sy[2])},0,1)`, nb: `matrix(${[D * s, -B * s, -c * s, A * s].map(x => x.toFixed(4)).join(',')},0,0)` };
}
const orbRO = new ResizeObserver((es) => es.forEach(e => orbApply(e.target)));
function orbApply(box) {
  const v = orbSvg(box), on = !!v && n3Want(); box.classList.toggle('orbstage', on); const hint = box.querySelector(':scope>.n3hint');
  if (!on) { if (hint) hint.remove(); if (v && v.dataset.orb) { delete v.dataset.orb; ['transform', 'width', 'height', '--nb'].forEach(p => v.style.removeProperty(p)); } return; }
  if (!hint) { const n = document.createElement('div'); n.className = 'n3hint small'; n.textContent = N3CAM.hint; box.appendChild(n); }
  if (!box._orb) { box._orb = true; orbRO.observe(box); }
  const W = box.clientWidth, H = box.clientHeight, vb = v.viewBox.baseVal; v.dataset.orb = '1'; if (!W || !H || !vb.width) return;
  const h = W * vb.height / vb.width, m = orbMatrix(ORB.V, W, h, W, H);
  v.style.width = W + 'px'; v.style.height = h + 'px'; v.style.transform = m.css; v.style.setProperty('--nb', m.nb);
}
function orbAll() { ORB.raf = 0; document.querySelectorAll(ORB_BOX).forEach(orbApply); }
function orbKick() { if (!ORB.raf) ORB.raf = requestAnimationFrame(orbAll); }
// braço novo na tela (troca de tom, de bloco ou de dia) entra na mesma vista; os quadros da animação não custam nada aqui
new MutationObserver(() => { for (const b of document.querySelectorAll(ORB_BOX)) { const v = orbSvg(b); if (v && n3Want() && !v.dataset.orb) orbApply(b); } }).observe(document.getElementById('main'), { childList: true, subtree: true });
document.addEventListener('change', (e) => { if (e.target && e.target.id === 'n3pref') orbKick(); });
const orbBoxOf = (t) => t && t.closest ? t.closest('.orbstage') : null;
document.addEventListener('pointerdown', (e) => { ORB.drag = false; if (e.button || !orbBoxOf(e.target)) return; ORB.down = { x: e.clientX, y: e.clientY, yaw: ORB.V.yaw, pitch: ORB.V.pitch, id: e.pointerId }; });
document.addEventListener('pointermove', (e) => {
  const d = ORB.down; if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (!ORB.drag && Math.hypot(dx, dy) <= 5) return;
  ORB.drag = true; document.body.classList.add('orbing'); N3CAM.drag(ORB.V, d, dx, dy); orbKick();
});
const orbEnd = () => { ORB.down = null; document.body.classList.remove('orbing'); };
document.addEventListener('pointerup', orbEnd); document.addEventListener('pointercancel', orbEnd);
// soltar depois de girar não conta como clique na nota
document.addEventListener('click', (e) => { if (ORB.drag && orbBoxOf(e.target)) { e.stopPropagation(); e.preventDefault(); } ORB.drag = false; }, true);
document.addEventListener('wheel', (e) => { const b = orbBoxOf(e.target); if (!b) return; e.preventDefault(); N3CAM.wheel(ORB.V, N3CAM.L, N3CAM.dist(N3CAM.L, b.clientWidth, b.clientHeight), e.deltaY); orbKick(); }, { passive: false });
document.addEventListener('dblclick', (e) => { if (orbBoxOf(e.target)) { N3CAM.reset(ORB.V); orbKick(); } });
window.__orb = { S: ORB, BOX: ORB_BOX, svg: orbSvg, all: orbAll, cam: N3CAM, n3: N3, matrix: orbMatrix, set: (y, p, z) => { Object.assign(ORB.V, { yaw: y, pitch: p, zoom: z || 1 }); orbAll(); } };

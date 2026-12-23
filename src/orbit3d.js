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
  // caminho inverso: ponto do palco -> ponto do SVG (para saber a corda e a casa clicadas)
  const inv = (x, y) => { const a1 = sx[0] - x * Z[0], b1 = sx[1] - x * Z[1], c1 = x * Z[2] - sx[2], a2 = sy[0] - y * Z[0], b2 = sy[1] - y * Z[1], c2 = y * Z[2] - sy[2], dt = a1 * b2 - a2 * b1; return [(c1 * b2 - c2 * b1) / dt, (a1 * c2 - a2 * c1) / dt]; };
  return { at, inv, css: `matrix3d(${m(sx[0])},${m(sy[0])},0,${m(Z[0])},${m(sx[1])},${m(sy[1])},0,${m(Z[1])},0,0,1,0,${m(sx[2])},${m(sy[2])},0,1)`, nb: `matrix(${[D * s, -B * s, -c * s, A * s].map(x => x.toFixed(4)).join(',')},0,0)` };
}
const orbRO = new ResizeObserver((es) => es.forEach(e => orbApply(e.target)));
function orbApply(box) {
  const v = orbSvg(box), on = !!v && n3Want(); box.classList.toggle('orbstage', on); const hint = box.querySelector(':scope>.n3hint');
  if (!on) { if (hint) hint.remove(); orbDrop(box); if (v && v.dataset.orb) { delete v.dataset.orb; ['transform', 'width', 'height', '--nb'].forEach(p => v.style.removeProperty(p)); } return; }
  if (!hint) { const n = document.createElement('div'); n.className = 'n3hint small'; n.textContent = N3CAM.hint; box.appendChild(n); }
  if (!box._orb) { box._orb = true; orbRO.observe(box); }
  const W = box.clientWidth, H = box.clientHeight, vb = v.viewBox.baseVal; v.dataset.orb = '1'; if (!W || !H || !vb.width) return;
  const h = W * vb.height / vb.width, m = orbMatrix(ORB.V, W, h, W, H);
  box._m = m; v.style.width = W + 'px'; v.style.height = h + 'px'; v.style.transform = m.css; v.style.setProperty('--nb', m.nb); orbNeck(box);
}
function orbAll() { ORB.raf = 0; document.querySelectorAll(ORB_BOX).forEach(orbApply); }
function orbKick() { if (!ORB.raf) ORB.raf = requestAnimationFrame(orbAll); }
// braço novo na tela (troca de tom, de bloco ou de dia) entra na mesma vista; os quadros da animação não custam nada aqui
new MutationObserver(() => { for (const b of document.querySelectorAll(ORB_BOX)) { const v = orbSvg(b); if (v && n3Want() && !v.dataset.orb) orbApply(b); } for (const b of ORB3.all) if (!b.isConnected) orbDrop(b); }).observe(document.getElementById('main'), { childList: true, subtree: true });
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

// ---------- Volume: o mesmo braço de Acordes (n3Neck) desenhado atrás das notas do SVG ----------
// Um só WebGL para todos: desenha cada braço visível e copia para o canvas dele (o navegador limita quantos WebGL podem existir).
const ORB3 = { all: new Set(), r: null, raf: 0, dirty: new Set(), io: new IntersectionObserver((es) => es.forEach(e => { const b = e.target; b._vis = e.isIntersecting; if (b._vis) orbNeck(b); }), { rootMargin: '150px' }) };
function orbDrop(box) { const e = box._b3; ORB3.all.delete(box); ORB3.dirty.delete(box); ORB3.io.unobserve(box); box._vis = undefined; if (!e) return; n3Dispose(e.sc); e.cv.remove(); box.classList.remove('orb3'); box._b3 = null; }
function orbNeck(box) {
  if (N3.failed || !n3Ok3()) return; if (box._vis === undefined) { box._vis = false; ORB3.all.add(box); ORB3.io.observe(box); return; }
  if (!box._vis) return; if (!N3.T) { n3Load().then(() => orbAll(), () => { N3.failed = true; }); return; }
  const T = N3.T, v = orbSvg(box); if (!v || !v.dataset.orb) return; let e = box._b3;
  if (!e || e.svg !== v) {
    const vb = v.viewBox.baseVal, k = N3CAM.L * 1.04 / vb.width, X = (x) => (x - vb.x - vb.width / 2) * k, Y = (y) => -(y - vb.y - vb.height / 2) * k, at = (el, a) => +el.getAttribute(a), qs = (s) => [...v.querySelectorAll(s)];
    const wd = v.querySelector('.wood,.iwood'), nut = v.querySelector('.nut,.inut'), fr = qs('.fret,.ifr').map(l => at(l, 'x1')), st = qs('.str,.istr').map(l => { const d = l.getAttribute('d'), m = d && d.match(/-?[\d.]+/g).map(Number); return m ? [m[0], m[m.length - 2], m[1]] : [at(l, 'x1'), at(l, 'x2'), at(l, 'y1')]; });
    if (!wd || !st.length) return; const wx = at(wd, 'x'), wy = at(wd, 'y'), ww = at(wd, 'width'), wh = at(wd, 'height'), inl = qs('.inlay,.iinl').map(c => [at(c, 'cx'), at(c, 'cy')]), sig = JSON.stringify([n3Tema(), vb.width, vb.height, wx, wy, ww, wh, fr, st.map(a => a[2])]);
    if (e && e.sig === sig) { e.svg = v; e.neck.strings.forEach((_, s) => e.neck.shape(s, null)); }
    else {
      if (e) { n3Dispose(e.sc); e.cv.remove(); } const sc = new T.Scene(), G = new T.Group(), cv = document.createElement('canvas'); cv.className = 'orb3c'; cv.setAttribute('aria-hidden', 'true'); sc.add(G); n3Light(T, sc); n3Stars(T, sc, wh * k / 2);
      const neck = n3Neck(T, G, { x0: X(wx) - .1, x1: X(wx + ww) + .2, y0: Y(wy + wh), y1: Y(wy), nut: nut ? X(at(nut, 'x1')) : null, frets: fr.map(X), inl: inl.map(([x, y]) => [X(x), Y(y)]), q: st.length > 1 ? Math.abs(st[0][2] - st[1][2]) * k / .3 : 1, str: st.map(a => ({ y: Y(a[2]), x0: X(a[0]), x1: Math.max(X(a[1]), X(wx + ww) + .2) })) });
      e = box._b3 = { svg: v, sig, sc, neck, cv, c2: cv.getContext('2d'), cam: new T.PerspectiveCamera(32, 2, .1, 100), X, Y, d: [] };
    }
    e.paths = qs('path.str'); e.d = [];
  }
  if (e.cv.parentNode !== box) box.prepend(e.cv); orbMark(box);
}
let orbGl = null; const n3Ok3 = () => orbGl === null ? (orbGl = n3Ok()) : orbGl;
function orbMark(box) { ORB3.dirty.add(box); if (!ORB3.raf) ORB3.raf = requestAnimationFrame(orbFrame); }
function orbFrame(now) { ORB3.raf = 0; const l = [...ORB3.dirty]; ORB3.dirty.clear(); l.forEach(b => orbRender(b, now)); }
function orbRender(box, now) {
  const e = box._b3, T = N3.T; if (!e || !box._vis) return; const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
  if (!ORB3.r) { try { ORB3.r = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (x) { N3.failed = true; [...ORB3.all].forEach(orbDrop); return; } ORB3.r.toneMapping = T.ACESFilmicToneMapping; }
  // corda entortada pelo bend/vibrato: segue o mesmo traço do SVG
  e.paths.forEach((p, s) => { const d = p.getAttribute('d'); if (d === e.d[s]) return; e.d[s] = d; const m = d.match(/-?[\d.]+/g).map(Number), x = m.filter((_, i) => i % 2 === 0).map(e.X), y = m.filter((_, i) => i % 2).map(e.Y);
    e.neck.shape(s, y.every(q => Math.abs(q - y[0]) < 1e-4) ? null : d.includes('Q') ? (q) => { const u = Math.max(0, Math.min(1, (q - x[0]) / (x[2] - x[0]))); return y[0] + 2 * u * (1 - u) * (y[1] - y[0]); } : (q) => q < x[1] ? y[0] + (y[1] - y[0]) * Math.max(0, (q - x[0]) / (x[1] - x[0])) : y[1] + (y[2] - y[1]) * Math.min(1, (q - x[1]) / (x[2] - x[1]))); });
  const busy = e.neck.step(now), r = ORB3.r, pr = Math.min(devicePixelRatio || 1, 2), w = Math.round(W * pr), h = Math.round(H * pr);
  if (r.domElement.width !== w || r.domElement.height !== h) r.setSize(w, h, false); if (e.cv.width !== w || e.cv.height !== h) { e.cv.width = w; e.cv.height = h; }
  const c = e.cam; c.aspect = W / H; c.fov = N3CAM.fov(W); c.updateProjectionMatrix(); c.position.set(...N3CAM.pos(ORB.V, N3CAM.dist(N3CAM.L, W, H) * ORB.V.zoom)); c.up.set(0, 0, 1); c.lookAt(0, 0, 0);
  r.render(e.sc, c); e.c2.clearRect(0, 0, w, h); e.c2.drawImage(r.domElement, 0, 0); box.classList.add('orb3'); if (busy) orbMark(box);
}
function orbPluck(box, s, amp) { const e = box && box._b3; if (e) { e.neck.pluck(s, amp); orbMark(box); } }
// a cada quadro do player: nota nova faz a corda dela vibrar
function orbStep(P, idx, el) {
  const box = P.fxl && P.fxl.closest('.pboard'); if (!box || !box._b3) return; const st = P.tl.steps[idx];
  if (st && (P.o3 !== idx || el < P.o3e)) { const a = (st.kind === 'pick' || st.kind === 'tap' || st.kind === 'chord' ? .03 : .016) * (st.pm ? .4 : 1); (st.kind === 'chord' ? st.notes : [st]).forEach(n => box._b3.neck.pluck(n.s, a)); }
  P.o3 = st ? idx : null; P.o3e = el; orbMark(box);
}
// clicar numa casa (como em Acordes): toca a nota, a corda vibra e a dica mostra qual é. No Improviso, as notas do mapa já têm o próprio clique
document.addEventListener('click', (e) => {
  const box = orbBoxOf(e.target), v = box && orbSvg(box), b = box && box._b3; if (!b || !box._m || e.target.closest('.imap .in')) return;
  const U = TUNINGS[v.dataset.tn || (box.closest('.imap') && IMP[box.closest('.imap').dataset.prog] || {}).U]; if (!U) return;
  const r = box.getBoundingClientRect(), z = r.width / box.offsetWidth, vb = v.viewBox.baseVal, [px, py] = box._m.inv((e.clientX - r.left) / z - box.clientLeft, (e.clientY - r.top) / z - box.clientTop), u = vb.width / box.clientWidth, x = b.X(px * u + vb.x), y = b.Y(py * u + vb.y);
  const g = b.neck.board.geometry.parameters, pos = b.neck.board.position; if (Math.abs(y - pos.y) > g.height / 2 || x > pos.x + g.width / 2 || x < b.neck.strings[0].pts[0].x) return;
  let s = 0; b.neck.strings.forEach((q, i) => { if (Math.abs(q.y - y) < Math.abs(b.neck.strings[s].y - y)) s = i; });
  const fr = [...v.querySelectorAll('.nut,.inut,.fret,.ifr')].map(l => b.X(+l.getAttribute('x1'))).sort((p, q) => p - q), f = fr.filter(q => q < x).length, m = U.midi[s] + f + +(v.dataset.cap || 0); if (f >= fr.length) return;
  if (!PL_CUR && !MET.on && !(typeof MUS !== 'undefined' && MUS.api && MUS.api.playerState === 1)) stopAll('tab'); ac(); pluck(A.ctx.currentTime + 0.01, m, 0.9); orbPluck(box, s);
  const h = box.querySelector(':scope>.n3hint'); if (h) { h.textContent = `${(afinOff(U.midi) < 0 ? FLAT_NM : SHARP)[m % 12]}${Math.floor(m / 12) - 1} · ${6 - s}ª corda, ${f ? 'casa ' + f : 'solta'}`; h.classList.add('nt'); clearTimeout(h._t); h._t = setTimeout(() => { h.textContent = N3CAM.hint; h.classList.remove('nt'); }, 2500); }
});
window.__orb = { gl: ORB3,  S: ORB, BOX: ORB_BOX, svg: orbSvg, all: orbAll, cam: N3CAM, n3: N3, matrix: orbMatrix, set: (y, p, z) => { Object.assign(ORB.V, { yaw: y, pitch: p, zoom: z || 1 }); orbAll(); } };

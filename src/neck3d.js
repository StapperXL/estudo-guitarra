// Braço 3D (three.js, carregado só quando precisa). Usado na página Acordes; clique numa casa chama o mesmo menu do braço 2D.
// Notas: disco chapado sempre virado para a câmera (legível em qualquer ângulo); a nota do voicing mostra o número do dedo, grande.
const N3 = { T: null, failed: false, view: null };
function n3Want() { try { return localStorage.getItem('gstudo.n3') !== '0'; } catch (e) { return true; } }
function n3SetWant(on) { try { localStorage.setItem('gstudo.n3', on ? '1' : '0'); } catch (e) { } n3Body(); }
// nos braços do curso e do Improviso o 3D é o próprio braço animado inclinado em perspectiva (tudo continua sincronizado e clicável)
function n3Body() { if (document.body) document.body.classList.toggle('n3t', n3Want()); }
n3Body();
document.addEventListener('change', (e) => { if (e.target && e.target.id === 'n3pref') { n3SetWant(e.target.value === '1'); if (e.target.value === '1') N3.failed = false; } });
function n3Ok() { if (N3.failed) return false; try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
async function n3Load() { if (N3.T) return N3.T; N3.T = await import('./lib/three.module.min.js'); return N3.T; }
// Câmera única de todos os braços 3D (Acordes aqui; curso, Técnicas, Improviso e Minhas músicas em orbit3d.js): mesmo giro, limites, zoom e vista inicial
const N3CAM = {
  L: 7.2, yaw: 0, pitch: 1.05, hint: 'Arraste para girar · role para aproximar · dois cliques voltam à vista inicial',
  fov: (w) => w < 600 ? 44 : 32,
  // distância inicial: a de sempre, ou a que faz o braço caber inteiro quando a área é estreita
  dist: (L, w, h) => Math.max(L * .78, L * 1.12 / (2 * Math.tan(N3CAM.fov(w) * Math.PI / 360) * w / h)),
  pos: (V, d) => [Math.sin(V.yaw) * d * .5, -Math.cos(V.pitch) * d, Math.sin(V.pitch) * d],
  drag(V, down, dx, dy) { V.yaw = Math.max(-1.2, Math.min(1.2, down.yaw + dx * .005)); V.pitch = Math.max(.25, Math.min(1.45, down.pitch + dy * .005)); },
  wheel(V, L, d0, dy) { V.zoom = Math.max(L * .35 / d0, Math.min(Math.max(L * 1.4 / d0, 1.4), V.zoom * (dy > 0 ? 1.08 : .93))); },
  reset(V) { V.yaw = N3CAM.yaw; V.pitch = N3CAM.pitch; V.zoom = 1; }
};
// Tema do braço: 'madeira' (padrão desde 2026-12-23, escolha do usuário) ou 'holo' (holograma). Madeira imita uma guitarra de verdade: escala de jacarandá, trastes de níquel, marcações de madrepérola)
function n3Tema() { try { return store.settings.tema === 'holo' ? 'holo' : 'madeira'; } catch (e) { return 'madeira'; } }
function n3TemaBody() { if (document.body) document.body.classList.toggle('tema-madeira', n3Tema() === 'madeira'); }
n3TemaBody();
document.addEventListener('change', (e) => { if (e.target && e.target.id === 'temapref') { store.settings.tema = e.target.value; store.settings.v = Date.now(); saveLocal(); persist('settings'); n3TemaBody(); } });
// veio da madeira desenhado uma vez (canvas), usado como textura da escala
let N3_WOOD = null;
function n3WoodCanvas() {
  if (N3_WOOD) return N3_WOOD; const W = 2048, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1710'); g.addColorStop(.5, '#3a2116'); g.addColorStop(1, '#24130c'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { // veios longos, levemente ondulados
    const y0 = rnd() * H, a = .5 + rnd() * 3, ph = rnd() * 6, fr = .002 + rnd() * .004, dark = rnd() < .65;
    x.strokeStyle = dark ? `rgba(12,5,2,${.12 + rnd() * .25})` : `rgba(120,70,40,${.06 + rnd() * .12})`; x.lineWidth = .6 + rnd() * 1.8; x.beginPath();
    for (let X = 0; X <= W; X += 16) { const Y = y0 + Math.sin(X * fr + ph) * a + Math.sin(X * fr * 3.1 + ph) * a * .3; X ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke();
  }
  for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(8,3,1,${.15 + rnd() * .3})`; x.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 5, .8); } // poros
  return (N3_WOOD = c);
}
const N3_COL = { raiz: '#ff4f8b', g3: '#ffb23e', g5: '#22d3ee', g7: '#a78bfa', gx: '#7ee0a1' };
function n3Label(T, txt, col, on) {
  const Z = 256, R = Z / 2, c = document.createElement('canvas'); c.width = c.height = Z; const x = c.getContext('2d');
  if (on) { const g = x.createRadialGradient(R, R, R * .56, R, R, R); g.addColorStop(0, col + 'aa'); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(0, 0, Z, Z); }
  const rr = on ? R * .62 : R * .52; x.beginPath(); x.arc(R, R, rr, 0, 7); x.fillStyle = 'rgba(244,250,255,.82)'; x.fill();
  const g2 = x.createRadialGradient(R, R, 0, R, R, rr); g2.addColorStop(0, col + 'd8'); g2.addColorStop(.55, col + '78'); g2.addColorStop(1, col + '00'); x.fillStyle = g2; x.fill();
  x.lineWidth = on ? 16 : 7; x.strokeStyle = '#ffffff'; x.stroke();
  x.fillStyle = '#06121c'; x.font = `900 ${on ? (txt.length > 1 ? 96 : 124) : (txt.length > 1 ? 70 : 86)}px Inter,Arial,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, R, R + 6);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
// Peças do braço, iguais em Acordes e nos braços do curso. g: tampo x0..x1 / y0..y1, nut, frets[x], inl[[x,y]], str[{y,x0,x1}] (grave primeiro), q = escala da espessura
function n3Light(T, sc) { if (n3Tema() === 'madeira') { sc.add(new T.HemisphereLight(0xfff1dc, 0x1a1020, 1.25)); const k = new T.DirectionalLight(0xfff4e6, 2.2); k.position.set(-3, -4, 6); sc.add(k); const r = new T.DirectionalLight(0x9fc8ff, .8); r.position.set(4, 3, 3); sc.add(r); return; } sc.add(new T.HemisphereLight(0xbfe9ff, 0x0a0618, 1.1)); const dl = new T.DirectionalLight(0xffffff, 1.6); dl.position.set(-2, -3, 5); sc.add(dl); }
function n3Stars(T, sc, HW) { const N = 500, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { a[i * 3] = -9 + Math.random() * 18; a[i * 3 + 1] = HW + .6 + Math.random() * 7; a[i * 3 + 2] = -3 + Math.random() * 2.5; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); sc.add(new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: .018, transparent: true, opacity: .75 }))); }
function n3Neck(T, G, g) {
  const W = g.y1 - g.y0, cy = (g.y0 + g.y1) / 2, q = g.q, add = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); G.add(m); return m; };
  if (n3Tema() === 'madeira') return n3NeckWood(T, G, g, add, W, cy, q);
  // tampo holográfico: vidro escuro com contorno ciano
  const board = add(new T.BoxGeometry(g.x1 - g.x0, W, .12), new T.MeshStandardMaterial({ color: 0x05101c, emissive: 0x003a48, emissiveIntensity: .35, transparent: true, opacity: .78, roughness: .35 }), (g.x0 + g.x1) / 2, cy, -.06);
  const edge = new T.LineSegments(new T.EdgesGeometry(board.geometry), new T.LineBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: .55 })); edge.position.copy(board.position); G.add(edge);
  const fm = new T.MeshStandardMaterial({ color: 0x2fd8e8, emissive: 0x2fd8e8, emissiveIntensity: .7, metalness: .3, roughness: .3 }), fg = new T.CylinderGeometry(.014 * q, .014 * q, W, 8); g.frets.forEach(x => add(fg, fm, x, cy, .01));
  if (g.nut !== null) add(new T.BoxGeometry(.06 * q, W, .08), new T.MeshStandardMaterial({ color: 0xdffbff, emissive: 0x6fdff0, emissiveIntensity: .4 }), g.nut, cy, .03);
  const im = new T.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: .28 }), ig = new T.CircleGeometry(.05 * q, 24); g.inl.forEach(([x, y]) => add(ig, im, x, y, .005));
  // cordas: tubos que vibram quando a nota toca ou a casa é clicada; shape(s, fn) entorta a corda (bend)
  const SEG = 72, n = g.str.length, strings = g.str.map((o, s) => {
    const rad = (.005 + (n - 1 - s) * .0028) * q, pts = [...Array(SEG + 1)].map((_, i) => new T.Vector3(o.x0 + (o.x1 - o.x0) * i / SEG, o.y, .05));
    const mat = new T.MeshStandardMaterial({ color: s < n / 2 ? 0xd8c7a0 : 0xe6f6ff, metalness: .9, roughness: .3, emissive: 0x00e5ff, emissiveIntensity: 0 });
    return { m: add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), SEG, rad, 6), mat, 0, 0, 0), pts, rad, mat, amp: 0, t0: 0, y: o.y, dirty: false };
  });
  return {
    board, strings, pluck(s, amp = .03) { const st = strings[s]; if (st) { st.amp = amp; st.t0 = performance.now(); } },
    shape(s, fn) { const st = strings[s]; if (!st) return; st.pts.forEach(p => { p.y = fn ? fn(p.x) : st.y; }); st.dirty = true; },
    step(now) {
      let busy = false;
      for (const st of strings) {
        if (st.amp <= 0 && !st.dirty) continue; const dt = Math.max(0, now - st.t0) / 1000, a = st.amp * Math.exp(-dt * 2.4); if (a < .0006) st.amp = 0; st.dirty = false;
        st.pts.forEach((p, i) => { const u = i / SEG; p.z = .05 + (st.amp ? a : 0) * Math.sin(Math.PI * u) * Math.sin(dt * 60 + u * 3); });
        st.m.geometry.dispose(); st.m.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(st.pts), SEG, st.rad, 6); st.mat.emissiveIntensity = st.amp ? a * 30 : 0; busy = busy || !!st.amp;
      }
      return busy;
    }
  };
}
// mesmo braço, com materiais de guitarra de verdade
function n3NeckWood(T, G, g, add, W, cy, q) {
  const tex = new T.CanvasTexture(n3WoodCanvas()); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const board = add(new T.BoxGeometry(g.x1 - g.x0, W, .12), [0, 1, 2, 3].map(() => new T.MeshStandardMaterial({ color: 0x2a1710, roughness: .8 })).concat([new T.MeshStandardMaterial({ map: tex, roughness: .72, metalness: 0 }), new T.MeshStandardMaterial({ color: 0x1a0d07 })]), (g.x0 + g.x1) / 2, cy, -.06);
  // filete de acabamento (binding) creme nas duas bordas
  const bm = new T.MeshStandardMaterial({ color: 0xe8dcc0, roughness: .5 }); [g.y0, g.y1].forEach(y => add(new T.BoxGeometry(g.x1 - g.x0, .018 * q, .125), bm, (g.x0 + g.x1) / 2, y, -.055));
  const fm = new T.MeshStandardMaterial({ color: 0xdfe3e8, metalness: 1, roughness: .22 }), fg = new T.CylinderGeometry(.017 * q, .017 * q, W, 12); g.frets.forEach(x => add(fg, fm, x, cy, .012));
  if (g.nut !== null) add(new T.BoxGeometry(.07 * q, W, .1), new T.MeshStandardMaterial({ color: 0xf2ead6, roughness: .4 }), g.nut, cy, .035);
  const im = new T.MeshStandardMaterial({ color: 0xf4efe4, roughness: .25, metalness: .1, emissive: 0x2a2620, emissiveIntensity: .25 }), ig = new T.CircleGeometry(.055 * q, 32); g.inl.forEach(([x, y]) => add(ig, im, x, y, .002));
  const SEG = 72, n = g.str.length, strings = g.str.map((o, s) => {
    const wound = s < 3, rad = (.0055 + (n - 1 - s) * .003) * q, pts = [...Array(SEG + 1)].map((_, i) => new T.Vector3(o.x0 + (o.x1 - o.x0) * i / SEG, o.y, .055));
    const mat = new T.MeshStandardMaterial({ color: wound ? 0xc9b98f : 0xeef1f4, metalness: 1, roughness: wound ? .42 : .18, emissive: 0xffd28a, emissiveIntensity: 0 });
    return { m: add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), SEG, rad, 8), mat, 0, 0, 0), pts, rad, mat, amp: 0, t0: 0, y: o.y, dirty: false };
  });
  return {
    board, strings, pluck(s, amp = .03) { const st = strings[s]; if (st) { st.amp = amp; st.t0 = performance.now(); } },
    shape(s, fn) { const st = strings[s]; if (!st) return; st.pts.forEach(p => { p.y = fn ? fn(p.x) : st.y; }); st.dirty = true; },
    step(now) {
      let busy = false;
      for (const st of strings) {
        if (st.amp <= 0 && !st.dirty) continue; const dt = Math.max(0, now - st.t0) / 1000, a = st.amp * Math.exp(-dt * 2.4); if (a < .0006) st.amp = 0; st.dirty = false;
        st.pts.forEach((p, i) => { const u = i / SEG; p.z = .055 + (st.amp ? a : 0) * Math.sin(Math.PI * u) * Math.sin(dt * 60 + u * 3); });
        st.m.geometry.dispose(); st.m.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(st.pts), SEG, st.rad, 8); st.mat.emissiveIntensity = st.amp ? a * 12 : 0; busy = busy || !!st.amp;
      }
      return busy;
    }
  };
}
function n3Dispose(sc) { sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); }); }
// d = { tune:[midi], hi, cells:[{s,f,cls,txt,on}], onPick(s,f,rect) }
async function n3Mount(el, d) {
  n3Unmount();
  let T; try { T = await n3Load(); } catch (e) { N3.failed = true; return false; }
  if (!el.isConnected) return false;
  el.innerHTML = '<div class="n3wrap"><canvas class="n3c" aria-label="Braço da guitarra em 3D. Arraste para girar, role para aproximar, clique numa casa."></canvas><div class="n3hint small">' + N3CAM.hint + '</div></div>';
  const cv = el.querySelector('canvas'); let r;
  try { r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { N3.failed = true; el.innerHTML = ''; return false; }
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.toneMapping = T.ACESFilmicToneMapping;
  const n = d.tune.length, F = d.hi, L = 7.2 * Math.min(1.25, Math.max(.8, F / 15)), SP = .3, HW = SP * (n - 1) / 2 + .2;
  const fx = (f) => -L / 2 + L * (1 - 2 ** (-f / 17.817)) / (1 - 2 ** (-F / 17.817)), mid = (f) => f === 0 ? -L / 2 - .16 : (fx(f - 1) + fx(f)) / 2, sy = (s) => -SP * (n - 1) / 2 + s * SP;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 2, .1, 100), G = new T.Group(); sc.add(G);
  n3Light(T, sc);
  const inl = []; for (let f = 1; f <= F; f++) { if ([3, 5, 7, 9, 15, 17, 19, 21].includes(f)) inl.push([mid(f), 0]); if (f === 12 || f === 24) inl.push([mid(f), -SP], [mid(f), SP]); }
  const neck = n3Neck(T, G, { x0: -L / 2 - .1, x1: L / 2 + .2, y0: -HW, y1: HW, nut: -L / 2, frets: [...Array(F)].map((_, i) => fx(i + 1)), inl, q: 1, str: [...Array(n)].map((_, s) => ({ y: sy(s), x0: -L / 2 - .3, x1: L / 2 + .2 })) });
  // números das casas
  const numTex = (k) => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#7fa6b8'; x.font = '700 40px Inter,Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k, 64, 34); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  for (let f = 1; f <= F; f++) if ([1, 3, 5, 7, 9, 12, 15, 17, 19, 21, 24].includes(f)) { const sp = new T.Sprite(new T.SpriteMaterial({ map: numTex(String(f)), transparent: true, depthTest: false })); sp.scale.set(.24, .12, 1); sp.position.set(mid(f), -HW - .14, 0); G.add(sp); }
  // notas
  const sprites = [], selPts = [];
  for (const c of d.cells) {
    const col = N3_COL[c.cls] || '#bfefff', sp = new T.Sprite(new T.SpriteMaterial({ map: n3Label(T, c.txt, col, c.on), transparent: true, depthTest: false }));
    const z = c.on ? .34 : .23; sp.scale.set(z, z, 1); sp.position.set(mid(c.f), sy(c.s), c.on ? .17 : .1); sp.renderOrder = c.on ? 3 : 2; sp.userData = { s: c.s, f: c.f, z, pulse: 0 }; G.add(sp); sprites.push(sp);
    if (c.on) selPts.push([c.s, sp.position.clone()]);
  }
  // constelação: linha dourada fina ligando as notas do voicing (da grave para a aguda)
  if (selPts.length > 1) { const pts = selPts.sort((a, b) => a[0] - b[0]).map(p => new T.Vector3(p[1].x, p[1].y, .16)); const ln = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineDashedMaterial({ color: 0xffe08a, dashSize: .05, gapSize: .035, transparent: true, opacity: .85, depthTest: false })); ln.computeLineDistances(); ln.renderOrder = 1; G.add(ln); }
  n3Stars(T, sc, HW);
  // câmera: olhando o braço inclinado; arrastar gira, roda aproxima
  const V = {}; N3CAM.reset(V); let d0 = L * .78; const place = () => { cam.position.set(...N3CAM.pos(V, d0 * V.zoom)); cam.up.set(0, 0, 1); cam.lookAt(0, 0, 0); };
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = N3CAM.fov(w); d0 = N3CAM.dist(L, w, h); cam.updateProjectionMatrix(); };
  let raf = 0, live = false; const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function frame(now) {
    raf = 0; let busy = neck.step(now);
    for (const sp of sprites) { const u = sp.userData; if (u.pulse > 0) { u.pulse = Math.max(0, u.pulse - .03); const k = u.z * (1 + u.pulse * .6); sp.scale.set(k, k, 1); busy = true; } }
    place(); r.render(sc, cam); if (busy || live) kick();
  }
  // clique: acha a casa pelo ponto do tampo; arrastar só gira
  const ray = new T.Raycaster(), mp = new T.Vector2(); let down = null, drag = false;
  const toNdc = (e) => { const b = cv.getBoundingClientRect(); mp.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); return b; };
  cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, yaw: V.yaw, pitch: V.pitch }; drag = false; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => {
    if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 5) drag = true; if (drag) { N3CAM.drag(V, down, dx, dy); live = true; kick(); } return; }
    toNdc(e); ray.setFromCamera(mp, cam); cv.style.cursor = ray.intersectObject(neck.board).length ? 'pointer' : 'grab';
  });
  cv.addEventListener('pointerup', (e) => {
    const was = down; down = null; live = false; if (!was || drag) return;
    const b = toNdc(e); ray.setFromCamera(mp, cam);
    const hs = ray.intersectObjects(sprites)[0]; let s, f;
    if (hs) { s = hs.object.userData.s; f = hs.object.userData.f; }
    else { const hb = ray.intersectObject(neck.board)[0]; if (!hb) return; const p = G.worldToLocal(hb.point.clone()); s = Math.max(0, Math.min(n - 1, Math.round((p.y + SP * (n - 1) / 2) / SP))); f = 0; if (p.x > -L / 2) { f = F; for (let k = 1; k <= F; k++) if (p.x < fx(k)) { f = k; break; } } }
    neck.pluck(s); const sp = sprites.find(x => x.userData.s === s && x.userData.f === f); if (sp) sp.userData.pulse = 1; kick();
    const wp = new T.Vector3(mid(f), sy(s), .12).applyMatrix4(G.matrixWorld).project(cam), px = b.left + (wp.x + 1) / 2 * b.width, py = b.top + (1 - wp.y) / 2 * b.height;
    d.onPick(s, f, { left: px - 14, right: px + 14, top: py - 14, bottom: py + 14, width: 28, height: 28 });
  });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); N3CAM.wheel(V, L, d0, e.deltaY); kick(); }, { passive: false });
  cv.addEventListener('dblclick', () => { N3CAM.reset(V); kick(); });
  const ro = new ResizeObserver(() => { size(); kick(); }); ro.observe(cv);
  N3.view = { r, ro, sc, el, stop() { cancelAnimationFrame(raf); ro.disconnect(); n3Dispose(sc); r.dispose(); }, V, cam, neck };
  size(); place(); r.render(sc, cam); window.__n3ok = true; return true;
}
function n3Unmount() { if (N3.view) { try { N3.view.stop(); } catch (e) { } N3.view = null; } }

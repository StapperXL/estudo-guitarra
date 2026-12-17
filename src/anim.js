// ===== Player animado: braço + tab sincronizados com o som =====
const TECH_NOME = { pick: 'Palhetada', tap: 'Tapping', h: 'Hammer-on', p: 'Pull-off', b: 'Bend', r: 'Release (soltar o bend)', slide: 'Slide', chord: 'Acorde' };
const CORDA = (s) => `${6 - s}ª corda`;
const bendTxt = (n) => ({ 1: '½ tom', 2: '1 tom', 3: '1 tom e ½', 4: '2 tons' }[n] || n + ' semitons');

// Linha do tempo: cada passo = uma ação da mão
function buildTimeline(evs, pickMode) {
  const steps = []; let dir = 'down', lastS = null, at = 0;
  const pickDir = (s) => {
    let d = dir;
    if ((pickMode === 'sweep' || pickMode === 'economy') && lastS !== null && s !== lastS) d = s > lastS ? 'down' : 'up';
    dir = d === 'down' ? 'up' : 'down'; lastS = s; return d;
  };
  evs.forEach((e, c) => {
    if (e.bar) return;
    if (e.chord.length > 1) {
      steps.push({ kind: 'chord', notes: e.chord.map(n => ({ s: n.s, f: parseInt(n.f, 10) })), slots: 1, col: c, pick: 'down', pm: e.chord.some(n => /m/.test(n.f)), at });
      at += 1; dir = 'up'; lastS = null; return;
    }
    const n = e.chord[0], pm = /m/.test(n.f);
    const toks = String(n.f).replace(/m/g, '').match(/\d+|[hpbr\/~t]/g) || [];
    let prev = null;
    for (let i = 0; i < toks.length; i++) {
      const tk = toks[i];
      if (/^\d+$/.test(tk)) {
        const tap = toks[i + 1] === 't';
        prev = { kind: tap ? 'tap' : 'pick', s: n.s, f: +tk, slots: 1, col: c, pm, at };
        if (!tap) prev.pick = pickDir(n.s); else { i++; lastS = n.s; }
        steps.push(prev); at += 1;
      } else if (tk === '~') { if (prev) { prev.vib = true; prev.slots += 2; at += 2; } }
      else if (tk === 't') { /* já tratado */ }
      else {
        const f = +toks[i + 1]; i++;
        if (isNaN(f) || !prev) continue;
        const base = prev.kind === 'b' ? prev.f : prev.f;
        let st;
        if (tk === 'h' || tk === 'p') st = { kind: tk, s: n.s, f, from: base };
        else if (tk === 'b') st = { kind: 'b', s: n.s, f: base, amt: f - base, target: f };
        else if (tk === 'r') st = { kind: 'r', s: n.s, f, amt: (prev.amt || 0), from: prev.target || base };
        else if (tk === '/') st = { kind: 'slide', s: n.s, f, from: base };
        Object.assign(st, { slots: 1, col: c, pm, at });
        steps.push(st); prev = st; at += 1;
      }
    }
  });
  return { steps, total: at };
}

// Som a partir da linha do tempo (mesmos tempos da animação)
function makeDrive(dest) {
  const c = A.ctx, ws = c.createWaveShaper(), k = 2.2, n = 1024, cv = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cv[i] = Math.tanh(k * x) / Math.tanh(k); }
  ws.curve = cv; const g = c.createGain(); g.gain.value = 0.55; ws.connect(g).connect(dest); return ws;
}
function voice(t, midi, endT, soft, out) {
  const c = A.ctx, o1 = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), e = c.createGain();
  o1.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = 7;
  [o1, o2].forEach(o => o.frequency.setValueAtTime(hz(midi), t));
  f.type = 'lowpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(soft ? 2200 : 3600, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.5);
  const g0 = soft ? 0.16 : 0.24;
  e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g0, t + 0.004); e.gain.exponentialRampToValueAtTime(g0 * 0.45, t + 0.35);
  e.gain.setValueAtTime(g0 * 0.45, Math.max(t + 0.36, endT - 0.03)); e.gain.linearRampToValueAtTime(0.0001, endT + 0.06);
  const mix = c.createGain(); mix.gain.value = 0.5;
  o1.connect(mix); o2.connect(mix); mix.connect(f).connect(e).connect(out);
  [o1, o2].forEach(o => { o.start(t); o.stop(endT + 0.1); });
  return { o: [o1, o2], e };
}
function scheduleSteps(tl, tuning, t0, slot, out) {
  ac(); const tm = TUNINGS[tuning].midi, st = tl.steps;
  const endOf = (i) => { for (let j = i + 1; j < st.length; j++) if (['pick', 'tap', 'h', 'p', 'chord'].includes(st[j].kind)) return t0 + st[j].at * slot; return t0 + tl.total * slot + slot; };
  let cur = null;
  st.forEach((x, i) => {
    const t = t0 + x.at * slot;
    if (x.kind === 'chord') { const end = endOf(i) + slot * 0.6; x.notes.forEach((n, k) => voice(t + k * 0.014, tm[n.s] + n.f, x.pm ? t + slot * 0.6 : end, false, out)); cur = null; return; }
    if (['pick', 'tap', 'h', 'p'].includes(x.kind)) {
      const end = x.pm ? t + Math.min(slot * 0.7, 0.16) : endOf(i);
      cur = voice(t, tm[x.s] + x.f, end, x.kind === 'h' || x.kind === 'p', out); cur.m = tm[x.s] + x.f;
    } else if (cur) {
      const target = x.kind === 'b' ? tm[x.s] + x.target : tm[x.s] + x.f, m0 = cur.m;
      if (x.kind === 'slide') {
        const n = Math.abs(target - m0), d = Math.sign(target - m0), dt = Math.min(slot * 0.8, 0.05 * n) / Math.max(1, n);
        cur.o.forEach(o => { o.frequency.setValueAtTime(hz(m0), t); for (let k = 1; k <= n; k++) o.frequency.setTargetAtTime(hz(m0 + d * k), t + (k - 1) * dt, 0.004); });
      } else {
        const tb = slot * (x.kind === 'b' ? 0.6 : 0.5);
        cur.o.forEach(o => { o.frequency.setValueAtTime(hz(m0), t); o.frequency.linearRampToValueAtTime(hz(target), t + tb); });
      }
      cur.m = target;
    }
    if (x.vib && cur) {
      const c = A.ctx, l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.5; lg.gain.value = hz(tm[x.s] + (x.target || x.f)) * 0.012;
      l.connect(lg); cur.o.forEach(o => lg.connect(o.frequency)); l.start(t + slot * 0.8); l.stop(t + x.slots * slot);
    }
  });
}

// Geometria do braço (igual ao diagrama estático)
function geom(fr) {
  const minF = Math.min(...fr), maxF = Math.max(...fr, 0);
  let start = minF === 0 ? 0 : Math.max(0, minF - 1); const hi = Math.max(maxF, start + 6);
  const FW = 62, SH = 30, X0 = start === 0 ? 58 : 40, Y0 = 34, n = hi - start;
  const g = { start, hi, FW, SH, X0, Y0, W: X0 + n * FW + 30, H: Y0 + SH * 5 + 46 };
  g.lx = (k) => X0 + (k - start) * FW; g.sy = (s) => Y0 + (5 - s) * SH;
  g.fx = (f) => f === 0 ? X0 - 18 : (g.lx(f - 1) + g.lx(f)) / 2;
  g.xL = start === 0 ? X0 - 30 : X0; g.xR = g.lx(hi);
  return g;
}
function animBoard(tl, tuning, ctx, hand) {
  const pos = new Map();
  tl.steps.forEach(x => { if (x.kind === 'chord') x.notes.forEach(n => pos.set(n.s + ':' + n.f, n)); else { pos.set(x.s + ':' + x.f, { s: x.s, f: x.f }); if (x.from !== undefined && x.kind !== 'r') pos.set(x.s + ':' + x.from, { s: x.s, f: x.from }); } });
  // o braço mostra também as casas onde a mão fica (dedos de apoio do bend e dedos livres)
  const hf = []; (hand || []).forEach(h => { if (h.notes.some(n => n.f > 0) || (h.sup && h.sup.length)) { hf.push(h.p, Math.min(22, h.p + 3)); } });
  const P = [...pos.values()], g = geom(P.map(p => p.f).concat(hf)), tm = TUNINGS[tuning].midi;
  const u = g.uid = Math.random().toString(36).slice(2, 7);
  let h = `<svg viewBox="0 -50 ${g.W} ${g.H + 50}" class="fb anim" style="max-width:${Math.round(g.W * 1.45)}px" role="img" aria-label="Braço animado">`;
  h += `<defs><linearGradient id="hp${u}" gradientUnits="userSpaceOnUse" x1="0" y1="-50" x2="0" y2="${g.Y0 - 34}"><stop offset="0" stop-color="#d9a47f" stop-opacity="0"/><stop offset=".3" stop-color="#d9a47f" stop-opacity=".12"/><stop offset=".7" stop-color="#dba783" stop-opacity=".7"/><stop offset="1" stop-color="#dfac88" stop-opacity=".97"/></linearGradient>`
    + `<linearGradient id="ht${u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b98263"/><stop offset=".5" stop-color="#d8a582"/><stop offset="1" stop-color="#b07a5c"/></linearGradient>`
    + `<filter id="hs${u}" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="2.4" flood-color="#000" flood-opacity=".55"/></filter></defs>`;
  h += `<g class="hthumb"></g><rect x="${g.X0}" y="${g.Y0 - 12}" width="${g.lx(g.hi) - g.X0}" height="${g.SH * 5 + 24}" rx="3" class="wood"/>`;
  for (let k = g.start + 1; k <= g.hi; k++) {
    const cx = (g.lx(k - 1) + g.lx(k)) / 2, my = g.Y0 + g.SH * 2.5;
    if ([3, 5, 7, 9, 15, 17, 19, 21].includes(k)) h += `<circle cx="${cx}" cy="${my}" r="5" class="inlay"/>`;
    if (k === 12 || k === 24) h += `<circle cx="${cx}" cy="${g.Y0 + g.SH * 1.5}" r="5" class="inlay"/><circle cx="${cx}" cy="${g.Y0 + g.SH * 3.5}" r="5" class="inlay"/>`;
    h += `<text x="${cx}" y="${g.H - 8}" class="fnum">${k}</text>`;
  }
  for (let k = g.start; k <= g.hi; k++) h += `<line x1="${g.lx(k)}" x2="${g.lx(k)}" y1="${g.Y0 - 12}" y2="${g.Y0 + g.SH * 5 + 12}" class="${k === 0 ? 'nut' : 'fret'}"/>`;
  for (let s = 0; s < 6; s++) {
    h += `<path data-str="${s}" d="M${g.xL} ${g.sy(s)} L${g.xR + 24} ${g.sy(s)}" class="str" fill="none" stroke-width="${(0.8 + (5 - s) * 0.32).toFixed(2)}"/>`;
    h += `<text x="${g.start === 0 ? 12 : g.X0 - 22}" y="${g.sy(s) + 5}" class="sname">${cordaLabels(tuning)[s]}</text>`;
  }
  const rp = ctx && ctx.root ? notePc(ctx.root) : null;
  P.forEach(p => { const pc = (tm[p.s] + p.f) % 12; h += `<circle cx="${g.fx(p.f)}" cy="${g.sy(p.s)}" r="11" class="gdot${pc === rp ? ' groot' : ''}"/>`; });
  h += `<g class="fxl"></g></svg>`;
  return { svg: h, g };
}

// Mão que digita (mão esquerda). A casa do dedo 1 ("posição") é escolhida para trocar de posição o mínimo possível:
// um dedo por casa (dedo 1 na casa da posição, dedo 4 três casas acima; abrir 1 casa a mais custa um pouco),
// bend de preferência com o dedo 3 apoiado pelos dedos 2 e 1, slide leva o mesmo dedo, tapping é da mão direita, corda solta sem dedo.
function handPlan(tl) {
  const S = tl.steps, PMAX = 22, n = S.length; if (!n) return [];
  const notesOf = (x) => x.kind === 'chord' ? x.notes : x.kind === 'tap' ? [] : (x.kind === 'h' || x.kind === 'p') ? [{ s: x.s, f: x.f }, { s: x.s, f: x.from }] : [{ s: x.s, f: x.f }];
  const cost = (x, p) => {
    let c = 0;
    for (const nt of notesOf(x)) { if (!(nt.f > 0)) continue; const k = nt.f - p + 1; if (k < 0 || k > 5) c += 100; else if (k === 0 || k === 5) c += 2; }
    if (x.kind === 'b' || x.kind === 'r') { const k = x.f - p + 1; c += k === 3 ? 0 : 4; } // bend com o anelar, apoiado por médio e indicador
    if (x.kind === 'chord') { const fr = x.notes.map(nt => nt.f).filter(f => f > 0); if (fr.length && p !== Math.min(...fr)) c += 0.6; } // acorde: dedo 1 na casa mais baixa
    return c;
  };
  const dp = [], bk = [];
  for (let i = 0; i < n; i++) {
    dp.push(new Array(PMAX + 1).fill(Infinity)); bk.push(new Array(PMAX + 1).fill(1));
    for (let p = 1; p <= PMAX; p++) {
      const c = cost(S[i], p);
      if (!i) { dp[i][p] = c + p * 0.01; continue; }
      let best = Infinity, bq = 1;
      for (let q = 1; q <= PMAX; q++) {
        const x = S[i], t = p === q || (x.kind === 'slide' && p - q === x.f - x.from) ? 0 : 2 + 0.3 * Math.abs(p - q), v = dp[i - 1][q] + t;
        if (v < best) { best = v; bq = q; }
      }
      dp[i][p] = best + c; bk[i][p] = bq;
    }
  }
  const ps = new Array(n); let p = 1; for (let q = 1; q <= PMAX; q++) if (dp[n - 1][q] < dp[n - 1][p]) p = q;
  for (let i = n - 1; i >= 0; i--) { ps[i] = p; p = bk[i][p]; }
  return S.map((x, i) => {
    const p = ps[i], fin = (f) => f > 0 ? Math.max(1, Math.min(4, f - p + 1)) : 0;
    if (x.kind === 'tap') return { p, notes: [] };
    const ns = notesOf(x).map(nt => ({ s: nt.s, f: nt.f, fin: fin(nt.f) }));
    if (x.kind === 'chord') { // notas na mesma casa em cordas diferentes: dedos vizinhos (ex.: power chord 1-3-4, E5 1-2); 4 ou mais na mesma casa = pestana com o dedo 1
      const fr = ns.filter(nt => nt.fin), barre = fr.length >= 4 && fr.filter(nt => nt.f === Math.min(...fr.map(z => z.f))).length >= 3;
      const used = new Set(); ns.sort((a, b) => a.s - b.s).forEach(nt => { if (!nt.fin) return; if (!(barre && nt.fin === 1)) while (used.has(nt.fin) && nt.fin < 4) nt.fin++; used.add(nt.fin); });
    }
    const sup = [];
    if (x.kind === 'b' || x.kind === 'r') { const k = fin(x.f); for (let j = k - 1; j >= Math.max(1, k - 2); j--) { const f = x.f - (k - j); if (f > 0) sup.push({ s: x.s, f, fin: j }); } }
    return { p, notes: ns, sup };
  });
}
// Mão desenhada. O diagrama é a vista de frente do braço girada (agudas em cima): a palma fica acima da 1ª corda,
// os dedos descem até as casas e o polegar fica atrás do braço, aparecendo um pouco abaixo da 6ª corda.
const HAND_W = [0, 20, 21, 20, 17];        // largura de cada dedo na base (indicador, médio, anelar, mínimo)
const HAND_KY = [0, 5, 0, 3, 11];          // nós dos dedos: o médio é o mais alto, o mínimo o mais baixo
function handFinger(K, T, w0, w1) {
  const dx = T.x - K.x, dy = T.y - K.y, L = Math.hypot(dx, dy) || 1, N = 16;
  const C1 = { x: K.x + dx * 0.12, y: K.y + L * 0.45 }, C2 = { x: T.x - dx * 0.08, y: T.y - L * 0.3 };
  const pts = []; for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t; pts.push({ x: u * u * u * K.x + 3 * u * u * t * C1.x + 3 * u * t * t * C2.x + t * t * t * T.x, y: u * u * u * K.y + 3 * u * u * t * C1.y + 3 * u * t * t * C2.y + t * t * t * T.y }); }
  const nrm = pts.map((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], tx = b.x - a.x, ty = b.y - a.y, tl = Math.hypot(tx, ty) || 1; return { x: -ty / tl, y: tx / tl }; });
  // largura: afina até a ponta e engrossa de leve nas articulações
  const wid = (i) => { const t = i / N; return (w0 + (w1 - w0) * t) * (1 + 0.06 * Math.exp(-((t - 0.38) ** 2) / 0.004) + 0.05 * Math.exp(-((t - 0.68) ** 2) / 0.004)) / 2; };
  const Lp = pts.map((q, i) => [q.x + nrm[i].x * wid(i), q.y + nrm[i].y * wid(i)]), Rp = pts.map((q, i) => [q.x - nrm[i].x * wid(i), q.y - nrm[i].y * wid(i)]);
  const F = (q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1), r = (wid(N)).toFixed(1);
  const d = `M${F(Lp[0])} ${Lp.slice(1).map(q => 'L' + F(q)).join(' ')} A${r} ${r} 0 0 0 ${F(Rp[N])} ${Rp.slice(0, N).reverse().map(q => 'L' + F(q)).join(' ')} Z`;
  // ponto a uma distância da ponta (para unha e número)
  const back = (dist) => { let acc = 0; for (let i = N; i > 0; i--) { const sl = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); if (acc + sl >= dist) { const k = (dist - acc) / sl; return { x: pts[i].x + (pts[i - 1].x - pts[i].x) * k, y: pts[i].y + (pts[i - 1].y - pts[i].y) * k, n: nrm[i], a: Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x) * 180 / Math.PI }; } acc += sl; } return { x: pts[0].x, y: pts[0].y, n: nrm[0], a: 90 }; };
  const crease = (t) => { const i = Math.round(t * N), q = pts[i], n = nrm[i], w = wid(i) * 0.62; return `M${(q.x + n.x * w).toFixed(1)} ${(q.y + n.y * w).toFixed(1)} Q${(q.x + (pts[Math.min(N, i + 1)].x - q.x) * 0.6).toFixed(1)} ${(q.y + (pts[Math.min(N, i + 1)].y - q.y) * 0.6).toFixed(1)} ${(q.x - n.x * w).toFixed(1)} ${(q.y - n.y * w).toFixed(1)}`; };
  return { d, pts, back, crease, L };
}
function handSvg(P, i, tips) {
  const hp = P.hand && P.hand[i]; if (!hp || P.showHand === false) return { front: '', thumb: '' };
  const g = P.g, u = g.uid, top = g.Y0 - 12, bot = g.Y0 + g.SH * 5 + 12, col = (k) => g.fx(Math.min(g.hi, Math.max(1, hp.p + k)));
  // dedo que aperta -> nota mais grave dele (pestana: a ponta fica na corda mais grave)
  const act = new Map(), add = (nt, sup) => { if (!nt.fin) return; const o = act.get(nt.fin); if (!o || nt.s < o.s) act.set(nt.fin, Object.assign({ sup }, nt)); };
  hp.notes.forEach(nt => add(nt, false)); (hp.sup || []).forEach(nt => { if (!act.has(nt.fin)) add(nt, true); });
  const tipOf = (nt) => tips.get(nt.s + ':' + nt.f) || { x: g.fx(nt.f), y: g.sy(nt.s) };
  const tipsF = {}; act.forEach((nt, k) => { tipsF[k] = Object.assign({}, tipOf(nt)); });
  // dois dedos na mesma casa (ex.: anelar e mínimo do power chord): lado a lado
  const ks = [...act.keys()].sort(); ks.forEach((k, j) => { const o = ks[j - 1]; if (o && Math.abs(tipsF[k].x - tipsF[o].x) < 6) { tipsF[o].x -= 7; tipsF[k].x += 7; } });
  const deep = ks.length ? Math.max(...ks.map(k => tipsF[k].y)) : g.sy(5);
  const kY = Math.max(-28, Math.min(top - 26, deep - 150));
  const xc = (col(0) + col(3)) / 2, sp = Math.min(g.FW * 0.74, 46);
  const K = [null, 1, 2, 3, 4].map(k => k && { x: xc + (k - 2.5) * sp, y: kY + HAND_KY[k] });
  // palma (some para cima, a mão continua fora do quadro)
  const L0 = K[1].x - HAND_W[1] / 2 - 7, R0 = K[4].x + HAND_W[4] / 2 + 9;
  const pl = `M${L0.toFixed(1)} ${(K[1].y + 8).toFixed(1)} C${(L0 - 3).toFixed(1)} ${(K[1].y - 12).toFixed(1)} ${(L0 + 4).toFixed(1)} ${(kY - 28).toFixed(1)} ${(L0 + 16).toFixed(1)} -54 L${(R0 - 20).toFixed(1)} -54 C${(R0 - 6).toFixed(1)} ${(kY - 28).toFixed(1)} ${(R0 + 2).toFixed(1)} ${(K[4].y - 10).toFixed(1)} ${R0.toFixed(1)} ${(K[4].y + 6).toFixed(1)} ${[4, 3, 2, 1].map(k => `Q${K[k].x.toFixed(1)} ${(K[k].y + 13).toFixed(1)} ${(k > 1 ? (K[k].x + K[k - 1].x) / 2 : L0).toFixed(1)} ${(k > 1 ? Math.max(K[k].y, K[k - 1].y) + 8 : K[1].y + 8).toFixed(1)}`).join(' ')} Z`;
  let h = `<g class="hand" filter="url(#hs${u})"><path class="palm" fill="url(#hp${u})" d="${pl}"/>`;
  h += [1, 2, 3, 4].map(k => `<path class="tendon" d="M${K[k].x.toFixed(1)} ${(K[k].y - 2).toFixed(1)} Q${(K[k].x + (2.5 - k) * 3).toFixed(1)} ${(K[k].y - 16).toFixed(1)} ${(xc + (k - 2.5) * sp * 0.55).toFixed(1)} ${(kY - 30).toFixed(1)}"/>`).join('');
  const fingers = [];
  for (let k = 4; k >= 1; k--) {
    const on = act.has(k), nt = act.get(k), T = on ? tipsF[k] : { x: col(k - 1) + (k - 2.5) * 3, y: top + 3 };
    const f = handFinger(K[k], T, HAND_W[k], HAND_W[k] * 0.78), cls = on ? (nt.sup ? 'sup' : 'on') : 'idle';
    const nail = f.back(on ? 15 : 7), badge = f.back(on ? Math.min(34, f.L * 0.55) : Math.min(16, f.L * 0.5));
    const hl = f.pts.slice(1, Math.round(f.pts.length * 0.8)).map((q, j) => (j ? 'L' : 'M') + q.x.toFixed(1) + ' ' + q.y.toFixed(1)).join(' ');
    let fh = `<g class="fg ${cls}"><path class="skin" d="${f.d}"/><path class="shine" d="${hl}" style="stroke-width:${(HAND_W[k] * 0.28).toFixed(1)}"/><path class="crease" d="${f.crease(0.36)}"/><path class="crease" d="${f.crease(0.66)}"/>`;
    fh += `<ellipse class="nail" cx="${nail.x.toFixed(1)}" cy="${nail.y.toFixed(1)}" rx="${(HAND_W[k] * 0.27).toFixed(1)}" ry="${(HAND_W[k] * 0.36).toFixed(1)}" transform="rotate(${(nail.a - 90).toFixed(1)} ${nail.x.toFixed(1)} ${nail.y.toFixed(1)})"/>`;
    fh += `<ellipse class="knk" cx="${K[k].x.toFixed(1)}" cy="${(K[k].y + 3).toFixed(1)}" rx="${(HAND_W[k] * 0.36).toFixed(1)}" ry="3.6"/>`;
    fh += `<circle class="fbadge" cx="${badge.x.toFixed(1)}" cy="${badge.y.toFixed(1)}" r="${on ? 8.5 : 7}"/><text class="fbn" x="${badge.x.toFixed(1)}" y="${(badge.y + (on ? 4 : 3.4)).toFixed(1)}">${k}</text></g>`;
    fingers.push([on ? 1 : 0, fh]);
  }
  h += fingers.filter(x => !x[0]).map(x => x[1]).join('') + fingers.filter(x => x[0]).map(x => x[1]).join('') + '</g>';
  // polegar atrás do braço, mais ou menos atrás do dedo médio
  const tx = K[2].x - sp * 0.2, thumb = `<g class="thumb"><path fill="url(#ht${u})" d="M${(tx - 16).toFixed(1)} ${bot - 30} C${(tx - 17).toFixed(1)} ${bot + 6} ${(tx - 8).toFixed(1)} ${bot + 13} ${tx.toFixed(1)} ${bot + 13} C${(tx + 9).toFixed(1)} ${bot + 13} ${(tx + 17).toFixed(1)} ${bot + 5} ${(tx + 15).toFixed(1)} ${bot - 30} Z"/></g>`;
  return { front: h, thumb };
}
function readyHand(P) {
  if (P.showHand === false || !P.hand || !P.hand.length) return { front: '', thumb: '' };
  const st = P.tl.steps[0], g = P.g, r = handSvg(P, 0, new Map());
  const rings = st ? (st.kind === 'chord' ? st.notes : [st]).map(n => `<circle cx="${g.fx(n.f)}" cy="${g.sy(n.s)}" r="15" class="nextring"/>`).join('') : '';
  return { front: r.front + rings, thumb: r.thumb };
}
const FIN_NOME = ['', 'indicador', 'médio', 'anelar', 'mínimo'];
function handTxt(P, idx) {
  const hp = P.hand && P.hand[idx], st = P.tl.steps[idx]; if (!hp || !st) return '';
  if (st.kind === 'tap') return '';
  const on = hp.notes.filter(n => n.fin); if (!on.length) return ' · corda solta, sem dedo';
  if (st.kind === 'chord') return ' · ' + on.slice().sort((a, b) => b.s - a.s).map(n => `${6 - n.s}ª corda dedo ${n.fin}`).join(', ');
  const m = on.find(n => n.f === st.f) || on[0];
  return ` · dedo ${m.fin} (${FIN_NOME[m.fin]})${hp.sup && hp.sup.length ? `, apoiado pelo${hp.sup.length > 1 ? 's dedos ' + hp.sup.map(n => n.fin).join(' e ') : ' dedo ' + hp.sup[0].fin}` : ''}`;
}

// Desenho de cada quadro
const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
function noteLabel(P, s, f) {
  const tm = TUNINGS[P.tuning].midi, pc = (tm[s] + f) % 12, rot = store.settings.rot;
  if (rot === 'grau' && P.ctx && P.ctx.map && P.ctx.map[pc]) return P.ctx.map[pc].grau;
  if (rot === 'nota' || rot === 'grau') return (P.ctx && P.ctx.map && P.ctx.map[pc] ? P.ctx.map[pc].nome : SHARP[pc]);
  return String(f);
}
function dotSvg(P, x, y, s, f, cls, scale) {
  const tm = TUNINGS[P.tuning].midi, pc = (tm[s] + f) % 12, root = P.ctx && P.ctx.root && notePc(P.ctx.root) === pc;
  return `<g class="adot ${cls}${root ? ' root' : ''}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(scale || 1).toFixed(3)})"><circle r="13"/><text y="4.5">${esc(cls.includes('tapd') ? 'T' : noteLabel(P, s, f))}</text></g>`;
}
function drawFrame(P, idx, prog, el) {
  const g = P.g, st = P.tl.steps[idx], fx = P.fxl, strs = P.strs;
  strs.forEach((p, s) => p.setAttribute('d', `M${g.xL} ${g.sy(s)} L${g.xR + 24} ${g.sy(s)}`));
  if (!st) { const r = readyHand(P); fx.innerHTML = r.front; if (P.thumbEl) P.thumbEl.innerHTML = r.thumb; return; }
  let h = ''; const tips = new Map(), H = () => { const r = handSvg(P, idx, tips); if (P.thumbEl) P.thumbEl.innerHTML = r.thumb; return r.front; };
  const nx = P.tl.steps[idx + 1];
  if (nx && nx.kind !== 'b' && nx.kind !== 'r') { (nx.kind === 'chord' ? nx.notes : [nx]).forEach(n => { h += `<circle cx="${g.fx(n.f)}" cy="${g.sy(n.s)}" r="15" class="nextring"/>`; }); }
  const vibY = (x) => x.vib && prog > 1 / x.slots ? Math.sin(el * 2 * Math.PI * 5.5) * 3.2 : 0;
  const vibrate = (s, x, amp) => { const y = g.sy(s); strs[s].setAttribute('d', `M${g.xL} ${y} Q${x} ${(y + amp).toFixed(2)} ${g.xR + 24} ${y}`); };
  const pulse = 1 + 0.38 * Math.exp(-el * 9);
  const ring = (x, y) => el < 0.45 ? `<circle cx="${x}" cy="${y}" r="${(13 + el * 60).toFixed(1)}" class="ripple" style="opacity:${(1 - el / 0.45).toFixed(2)}"/>` : '';
  const pmMark = st.pm ? `<g class="pmk"><rect x="${g.xR + 2}" y="${g.Y0 - 14}" width="20" height="${g.SH * 5 + 28}" rx="4"/><text x="${g.xR + 12}" y="${g.Y0 - 20}">PM</text></g>` : '';
  if (st.kind === 'chord') {
    const ss = st.notes.map(n => n.s), y1 = g.sy(Math.min(...ss)), y2 = g.sy(Math.max(...ss)), xs = Math.max(...st.notes.map(n => g.fx(n.f))) + 26;
    const yy = y1 + (y2 - y1) * ease(el / 0.12);
    h += `<line x1="${xs}" y1="${y1}" x2="${xs}" y2="${yy.toFixed(1)}" class="strum"/><path d="M${xs - 6} ${(yy - 8).toFixed(1)} L${xs} ${yy.toFixed(1)} L${xs + 6} ${(yy - 8).toFixed(1)}" class="strum" fill="none"/>`;
    st.notes.forEach(n => { vibrate(n.s, g.fx(n.f) + 40, (st.pm ? 1 : 2.5) * Math.exp(-el * 5) * Math.sin(el * 110)); h += ring(g.fx(n.f), g.sy(n.s)) + dotSvg(P, g.fx(n.f), g.sy(n.s), n.s, n.f, 'on', pulse); });
    fx.innerHTML = H() + h + pmMark; return;
  }
  const y = g.sy(st.s), x = g.fx(st.f);
  if (st.kind === 'pick' || st.kind === 'tap') {
    const vy = vibY(st);
    vibrate(st.s, x + 30, (st.pm ? 0.8 : 3) * Math.exp(-el * 5) * Math.sin(el * 110) + vy);
    h += ring(x, y) + dotSvg(P, x, y + vy, st.s, st.f, st.kind === 'tap' ? 'on tapd' : 'on', pulse);
    if (st.kind === 'tap') h += `<text x="${x}" y="${y - 22}" class="tlab">mão direita</text>`;
  } else if (st.kind === 'h' || st.kind === 'p') {
    const x0 = g.fx(st.from), up = y - g.SH * 0.85, d = `M${x0} ${y - 13} Q${(x0 + x) / 2} ${up} ${x} ${y - 13}`;
    const len = Math.abs(x - x0) + 40, drawn = ease(el / 0.18);
    h += `<path d="${d}" class="arc" style="stroke-dasharray:${len};stroke-dashoffset:${(len * (1 - drawn)).toFixed(1)}"/><text x="${(x0 + x) / 2}" y="${up + 6}" class="arclab">${st.kind === 'h' ? 'H' : 'P'}</text>`;
    if (st.kind === 'p') { const fo = Math.min(1, el / 0.25); h += `<g style="opacity:${(1 - fo).toFixed(2)}">${dotSvg(P, x0, y + fo * 8, st.s, st.from, 'off', 1)}</g>`; }
    const drop = st.kind === 'h' ? (1 - ease(el / 0.1)) * -10 : 0, vy = vibY(st); tips.set(st.s + ':' + st.f, { x, y: y + drop + vy });
    vibrate(st.s, x + 30, 1.6 * Math.exp(-el * 6) * Math.sin(el * 110) + vy);
    h += dotSvg(P, x, y + drop + vy, st.s, st.f, 'on', st.kind === 'h' ? 1 + 0.25 * Math.exp(-el * 10) : 1);
  } else if (st.kind === 'b' || st.kind === 'r') {
    const sign = st.s >= 2 ? 1 : -1, full = Math.min(st.amt * g.SH * 0.34, g.SH * 0.9) * sign;
    const sl = P.slot || 0.3, k = st.kind === 'b' ? ease(el / sl / 0.7) : 1 - ease(el / sl / 0.7);
    const vy = vibY(st), dy = full * k + vy; [0, 1, 2].forEach(j => tips.set(st.s + ':' + (st.f - j), { x: g.fx(Math.max(1, st.f - j)), y: y + dy }));
    const xn = g.lx(0) - 30, xb = g.lx(25), yl = y + dy * (g.xL - xn) / (x - xn), yr = y + dy * (xb - (g.xR + 24)) / (xb - x);
    strs[st.s].setAttribute('d', `M${g.xL} ${yl.toFixed(1)} L${x} ${(y + dy).toFixed(1)} L${g.xR + 24} ${yr.toFixed(1)}`);
    h += `<line x1="${x}" y1="${y}" x2="${x}" y2="${(y + full).toFixed(1)}" class="bendguide"/><circle cx="${x}" cy="${(y + full).toFixed(1)}" r="14" class="bendtarget"/>`;
    h += `<text x="${x + 20}" y="${(y + full / 2 + 4).toFixed(1)}" class="bendlab">${st.kind === 'b' ? 'BEND +' + bendTxt(st.amt) : 'SOLTA → casa ' + st.f}</text>`;
    h += dotSvg(P, x, y + dy, st.s, st.f, 'on', 1);
  } else if (st.kind === 'slide') {
    const x0 = g.fx(st.from), xx = x0 + (x - x0) * ease(prog / 0.8), vy = vibY(st); tips.set(st.s + ':' + st.f, { x: xx, y: y + vy });
    h += `<line x1="${x0}" y1="${y}" x2="${xx.toFixed(1)}" y2="${y}" class="trail"/><text x="${(x0 + x) / 2}" y="${y - 18}" class="arclab">slide</text>`;
    vibrate(st.s, xx + 30, 1.2 * Math.sin(el * 90) * Math.exp(-el * 4) + vy);
    h += dotSvg(P, xx, y + vy, st.s, st.f, 'on', 1);
  }
  fx.innerHTML = H() + h + pmMark;
}
function stepInfo(P, st) {
  if (!st) return { t: 'Pronto', s: 'Aperte Play ou use os botões de passo.' , pick: null };
  const tm = TUNINGS[P.tuning].midi;
  const nome = (s, f) => (P.ctx && P.ctx.map && P.ctx.map[(tm[s] + f) % 12] ? P.ctx.map[(tm[s] + f) % 12].nome : SHARP[(tm[s] + f) % 12]);
  const pm = st.pm ? ' · palm mute' : '', vib = st.vib ? ' · segure com vibrato' : '';
  switch (st.kind) {
    case 'pick': return { t: `Palhetada para ${st.pick === 'down' ? 'baixo' : 'cima'}${pm}`, s: `${CORDA(st.s)}, casa ${st.f} (${nome(st.s, st.f)})${vib}`, pick: st.pick };
    case 'tap': return { t: 'Tapping', s: `Mão direita martela a casa ${st.f} da ${CORDA(st.s)} (${nome(st.s, st.f)}); depois puxa a corda para soar a nota de baixo.`, pick: null };
    case 'h': return { t: 'Hammer-on', s: `Sem palhetar: martele a casa ${st.f} (${nome(st.s, st.f)}) com força, saindo da casa ${st.from}${vib}.`, pick: null };
    case 'p': return { t: 'Pull-off', s: `Sem palhetar: puxe o dedo da casa ${st.from} para o lado, fazendo soar a casa ${st.f} (${nome(st.s, st.f)})${vib}.`, pick: null };
    case 'b': return { t: `Bend de ${bendTxt(st.amt)}`, s: `Casa ${st.f}: ${st.s >= 2 ? 'empurre a corda em direção às cordas graves' : 'puxe a corda em direção às cordas agudas'} até soar como a casa ${st.target} (${nome(st.s, st.target)}). Use 2 ou 3 dedos${vib}.`, pick: null };
    case 'r': return { t: 'Release', s: `Sem palhetar: volte a corda devagar até a altura da casa ${st.f} (${nome(st.s, st.f)}).`, pick: null };
    case 'slide': return { t: 'Slide', s: `Sem tirar a pressão do dedo, deslize da casa ${st.from} até a casa ${st.f} (${nome(st.s, st.f)})${vib}.`, pick: null };
    case 'chord': return { t: `Acorde: palhetada para baixo${pm}`, s: st.notes.slice().sort((a, b) => a.s - b.s).map(n => `${6 - n.s}ª ${n.f ? 'casa ' + n.f : 'solta'}`).join(', '), pick: 'down' };
  }
  return { t: '', s: '', pick: null };
}
const PICKSVG = { down: '<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M8 6h24v8H8z"/><path d="M20 14v18" stroke-width="5"/><path d="M8 28l12 14 12-14z"/></svg>', up: '<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M8 34v8h24v-8"/><path d="M20 34V16" stroke-width="5"/><path d="M8 20L20 6l12 14z"/></svg>' };
function setInfo(P, idx) {
  if (P.lastIdx === idx) return; P.lastIdx = idx;
  const st = P.tl.steps[idx], inf = stepInfo(P, st), root = P.root;
  root.querySelector('.ptech').textContent = inf.t; root.querySelector('.psub').textContent = inf.s + (st && P.showHand !== false ? handTxt(P, idx) : '');
  const pk = root.querySelector('.ppick'); pk.innerHTML = inf.pick ? PICKSVG[inf.pick] + `<span>${inf.pick === 'down' ? 'para baixo' : 'para cima'}</span>` : `<span class="nopick">${st && (st.kind === 'h' || st.kind === 'p' || st.kind === 'b' || st.kind === 'r' || st.kind === 'slide') ? 'sem palhetar' : st && st.kind === 'tap' ? 'mão direita' : ''}</span>`;
  pk.className = 'ppick' + (inf.pick ? ' ' + inf.pick : '');
  root.querySelectorAll('.tabhl .on').forEach(x => x.classList.remove('on'));
  if (st) root.querySelectorAll(`.tabhl [data-c="${st.col}"]`).forEach(x => x.classList.add('on'));
  root.querySelector('.pcount').textContent = st ? `${idx + 1} / ${P.tl.steps.length}` : `0 / ${P.tl.steps.length}`;
}

// Registro de players
const PL = {}; let PL_CUR = null, PL_LAST = null;
// Andamentos do seletor: degraus de 5 BPM do devagar (75% do início) até o alvo, sem saltos grandes.
// Quando início e alvo são iguais (páginas de técnica), vai de 75% até 150% do sugerido.
function bpmLadder(bpm, alvo) {
  const lo = Math.max(30, Math.round(bpm * 0.75)), hi = alvo > bpm ? alvo : Math.round(bpm * 1.5 / 5) * 5, vs = new Set([lo, bpm, alvo]);
  for (let v = Math.ceil(lo / 5) * 5; v <= hi; v += 5) vs.add(v);
  return [...vs].filter(v => v >= lo && v <= Math.max(hi, alvo)).sort((a, b) => a - b).map(v => [v, `${v} BPM${v === bpm ? (alvo > bpm ? ' (início)' : ' (sugerido)') : v === alvo && alvo > bpm ? ' (alvo)' : v === lo ? ' (devagar)' : ''}`]);
}
function playerHtml(id, evs, tuning, o) {
  const tl = buildTimeline(evs, o.pick), hand = handPlan(tl);
  const b = animBoard(tl, tuning, o.ctx, hand);
  PL[id] = { id, evs, tuning, tl, hand, g: b.g, ctx: o.ctx, bpm0: o.bpm, alvo: o.alvo || o.bpm, sub: o.sub, idx: -1, playing: false, ex: o.ex, day: o.day, blk: o.blk };
  // a mão já aparece parada na primeira nota, antes de apertar Play
  const rh = readyHand(PL[id]); b.svg = b.svg.replace('<g class="hthumb"></g>', `<g class="hthumb">${rh.thumb}</g>`).replace('<g class="fxl"></g>', `<g class="fxl">${rh.front}</g>`);
  const { blocks, names } = tabBlocks(evs, tuning);
  const tabh = blocks.map(bl => {
    const pm = bl.pm.some(x => x.t.trim()) ? `    ${bl.pm.map(x => `<span data-c="${x.c}">${esc(x.t)}</span>`).join('')}\n` : '';
    return pm + [5, 4, 3, 2, 1, 0].map(i => `${esc((names[i] + '   ').slice(0, 3))}|${bl.rows[i].map(x => `<span data-c="${x.c}" data-s="${i}">${esc(x.t)}</span>`).join('')}|`).join('\n');
  }).join('\n\n');
  const sp = bpmLadder(o.bpm, o.alvo);
  return `<div class="player" data-pl="${id}">
  <div class="pstage"><div class="pboard">${b.svg}</div>
  <div class="pside"><div class="ppick"></div><p class="ptech">Pronto</p><p class="psub">Aperte Play ou use os botões de passo.</p><p class="pcount mono">0 / ${tl.steps.length}</p><p class="plad small"${o.alvo > o.bpm ? '' : ' hidden'}>${o.alvo > o.bpm ? `Subir BPM sozinho: começa em ${o.bpm} e sobe 5 a cada 3 voltas limpas até ${o.alvo}.` : ''}</p><p class="pfb"></p></div></div>
  <div class="pctl"><button class="primary" data-pplay="${id}">Play</button><button class="ghost sq" data-pstep="${id}" data-d="-1" aria-label="Passo anterior">◀</button><button class="ghost sq" data-pstep="${id}" data-d="1" aria-label="Próximo passo">▶</button>
  <select data-pbpm="${id}" aria-label="Andamento">${sp.map(([v, l]) => `<option value="${v}"${v === o.bpm ? ' selected' : ''}>${l}</option>`).join('')}</select>
  ${o.alvo > o.bpm ? `<label class="inline small" title="Começa no BPM escolhido e sobe 5 BPM a cada 3 voltas limpas seguidas, até o alvo"><input type="checkbox" data-plad="${id}" checked> Subir BPM sozinho</label>` : ''}<label class="inline small"><input type="checkbox" data-ploop="${id}" checked> Repetir</label><label class="inline small"><input type="checkbox" data-phand="${id}" checked> Mão e dedos</label><label class="inline small"><input type="checkbox" data-pcnt="${id}" checked> Contagem</label><label class="inline small"><input type="checkbox" data-pclk="${id}"> Clique junto</label><label class="inline small"><input type="checkbox" data-psyn="${id}" checked> Som do exemplo</label>${MIC_OK ? `<label class="inline small sclab"><input type="checkbox" data-pscore="${id}"> Placar (guitarra ligada)</label>` : ''}
  <button class="ghost" data-copy="${id}">Copiar tab</button></div>
  <div class="pscore" hidden></div>
  <pre class="tab tabhl">${tabh}</pre>
  <p class="tabmeta muted small">Afinação: ${esc(TUNINGS[tuning].nome)} · ${esc(o.sub)}</p></div>`;
}
async function plToggle(P) {
  if (!P) return; PL_LAST = P.id;
  if (P.playing) { plStopSound(P); plStop(P, true); return; }
  if (!plBind(P)) return;
  if (scoreOn(P) && !IN.on) {
    const fb = P.root.querySelector('.pfb'); if (fb) fb.textContent = 'Ligando a entrada de som...';
    const ok = await inStart(IN.dev);
    if (!ok) { if (fb) fb.textContent = inErrTxt(IN.err); return; }
    if (fb) fb.textContent = 'Ouvindo: ' + IN.label;
  }
  plPlay(P);
}
document.addEventListener('change', (e) => {
  const t = e.target; if (!t.dataset) return;
  if (t.dataset.phand) { const P = PL[t.dataset.phand]; if (P) { P.showHand = t.checked; if (P.root && P.fxl) { P.lastIdx = null; drawFrame(P, P.idx, 1, 1); setInfo(P, P.idx); } } return; }
  if (t.dataset.pbpm || t.dataset.plad) { const P = PL[t.dataset.pbpm || t.dataset.plad]; if (P) { P.lad = { n: 0 }; if (P.root) ladShow(P); } return; }
  if (!t.dataset.pscore) return;
  const r = plRoot(t.dataset.pscore); if (!r || !t.checked) return;
  // tocando junto: o app só dá o clique, para não confundir o placar com o som do exemplo
  const syn = r.querySelector('[data-psyn]'), clk = r.querySelector('[data-pclk]'); if (syn) syn.checked = false; if (clk) clk.checked = true;
});
function plRoot(id) { return document.querySelector(`[data-pl="${id}"]`); }
function plBind(P) { P.root = plRoot(P.id); if (!P.root) return false; const hc = P.root.querySelector('[data-phand]'); P.showHand = !hc || hc.checked; P.thumbEl = P.root.querySelector('.hthumb'); P.fxl = P.root.querySelector('.fxl'); P.strs = [...P.root.querySelectorAll('[data-str]')].sort((a, b) => a.dataset.str - b.dataset.str); return true; }
function plStop(P, keep) {
  if (!P) return; if (P.sc && typeof SC !== 'undefined' && SC.P === P) scEnd(P, true); P.playing = false; cancelAnimationFrame(P.raf);
  if (A.out && P.bus) { try { P.bus.gain.setTargetAtTime(0, A.ctx.currentTime, 0.02); } catch (e) { } }
  if (P.root) { const b = P.root.querySelector('[data-pplay]'); if (b) b.textContent = 'Play'; }
  if (!keep && P.root && P.fxl) { P.idx = -1; P.lastIdx = null; drawFrame(P, -1, 0, 0); setInfo(P, -1); }
  if (PL_CUR === P) PL_CUR = null;
}
// Escada de andamento: +5 BPM (próximo degrau do seletor) a cada 3 voltas limpas seguidas; volta com erro zera a contagem.
// Volta limpa: com o placar ligado, 90% ou mais das notas certas e a volta inteira tocada; sem placar, toda volta completa conta.
const LAD_N = 3, LAD_OK = 0.9;
function ladOn(P) { const c = P.root && P.root.querySelector('[data-plad]'); return !!(c && c.checked); }
function ladNext(P, cur) { const vs = [...P.root.querySelector('[data-pbpm]').options].map(o => +o.value).sort((a, b) => a - b); return vs.find(v => v >= cur + 5 && v <= P.alvo) || (cur < P.alvo ? P.alvo : null); }
function ladTxt(P, msg) { const el = P.root && P.root.querySelector('.plad'); if (!el) return; el.hidden = false; el.innerHTML = msg; }
function ladShow(P) {
  if (!ladOn(P)) { ladTxt(P, 'Subir BPM sozinho: desligado.'); return; }
  const cur = +P.root.querySelector('[data-pbpm]').value, L = P.lad || { n: 0 };
  ladTxt(P, L.fim ? `<b>Alvo de ${P.alvo} BPM atingido</b> e registrado no progresso.` : `<b>${cur} BPM</b> · voltas limpas <b>${L.n} de ${LAD_N}</b> · alvo ${P.alvo}${P.sc ? '' : ' <span class="muted">(sem placar ligado, toda volta completa conta)</span>'}`);
}
// fim de uma volta: conta, sobe ou zera; registra o BPM quando completa 3 voltas limpas nele
function ladPass(P, sum) {
  if (!ladOn(P)) return;
  const L = P.lad || (P.lad = { n: 0 }), cur = +P.root.querySelector('[data-pbpm]').value;
  if (L.fim) return;
  const clean = sum ? (sum.full && sum.acc !== null && sum.acc >= LAD_OK) : true;
  if (!clean) { L.n = 0; ladShow(P); ladTxt(P, `Volta com erro (${Math.round((sum.acc || 0) * 100)}% certas): contagem zerada em <b>${cur} BPM</b> · voltas limpas 0 de ${LAD_N}`); return; }
  L.n++;
  if (L.n < LAD_N) { ladShow(P); return; }
  if (typeof ladRecord === 'function') ladRecord(P, cur);
  const nx = cur < P.alvo ? ladNext(P, cur) : null; L.n = 0;
  if (nx) { L.up = nx; ladTxt(P, `<b>${LAD_N} voltas limpas em ${cur} BPM.</b> Registrado. Próxima volta em <b>${nx} BPM</b>, com contagem nova.`); }
  else { L.fim = true; ladShow(P); }
}
function plPlay(P, again, tNext) {
  ac(); if (PL_CUR && PL_CUR !== P) plStop(PL_CUR); if (MET.on) schedStop(); if (!plBind(P)) return;
  const bpm = +P.root.querySelector('[data-pbpm]').value, slot = 60 / bpm / SUBN(P.sub);
  // again 'up': a escada subiu o BPM, então a volta nova ganha 1 compasso de contagem no andamento novo
  const cnt = again === 'up' || (!again && P.root.querySelector('[data-pcnt]').checked), clk = P.root.querySelector('[data-pclk]').checked;
  const beat = 60 / bpm, bar = beat * 4, now = A.ctx.currentTime + 0.08;
  // na repetição a volta começa exatamente no tempo 1 já marcado (tNext); se a aba ficou parada e o tempo passou, recomeça logo
  const base = again && tNext > now ? tNext : now, t0 = base + (cnt ? bar : 0);
  if (!again) { P.lad = { n: 0 }; P.alvo = P.alvo || P.bpm0; }
  // barramento próprio para poder parar o som na hora (na repetição é o mesmo, para a última nota soar até o fim)
  if (!again || !P.bus) { P.bus = A.ctx.createGain(); P.bus.gain.value = 1; P.bus.connect(A.out); }
  if (cnt) for (let i = 0; i < 4; i++) clickTo(P.bus, base + i * beat, i === 0);
  const syn = P.root.querySelector('[data-psyn]'); if (!syn || syn.checked) scheduleSteps(P.tl, P.tuning, t0, slot, makeDrive(P.bus));
  const dur = P.tl.total * slot;
  if (clk) for (let t = 0; t < dur - 0.001; t += beat) clickTo(P.bus, t0 + t, Math.round(t / beat) % 4 === 0);
  // fim da volta: completa o compasso em andamento e conta 1 compasso inteiro (4 cliques) antes de recomeçar no 1
  const rest = Math.max(1, Math.ceil(dur / bar - 1e-6)) * bar, next = t0 + rest + bar;
  const rep = () => P.root && P.root.isConnected && (P.root.querySelector('[data-ploop]').checked || (ladOn(P) && !(P.lad && P.lad.fim)) || (typeof tomCyc === 'function' && P.day && P.blk && !!tomCyc(P.day, P.blk)));
  const restClicks = () => { const n0 = A.ctx.currentTime + 0.02; for (let i = 0; i < 4; i++) { const t = t0 + rest + i * beat; if (t > n0) clickTo(P.bus, t, i === 0); } P.restOn = true; };
  P.restOn = false; if (rep()) restClicks();
  Object.assign(P, { t0, slot, dur, next, ended: false, playing: true }); PL_CUR = P; PL_LAST = P.id;
  if (typeof scBegin === 'function' && IN.on && scoreOn(P)) scBegin(P);
  P.root.querySelector('[data-pplay]').textContent = 'Pausar'; if (!again) ladShow(P);
  const count = (n, txt) => { if (P.lastCnt !== n) { P.lastCnt = n; P.root.querySelector('.ptech').textContent = txt; showCount(n); } };
  const loop = () => {
    if (!P.playing) return;
    const now2 = A.ctx.currentTime, tt = now2 - P.t0;
    if (tt < 0) { count(Math.min(4, Math.floor((tt + bar) / beat) + 1), `Contagem ${Math.min(4, Math.floor((tt + bar) / beat) + 1)} de 4`); P.raf = requestAnimationFrame(loop); return; }
    if (tt >= P.dur + slot * 0.5) {
      if (!P.ended) {
        P.ended = true; P.lastCnt = 0;
        const sum = P.sc && SC.P === P ? scEnd(P, true) : null;
        ladPass(P, sum);
        const gr = sfxGrade(sum); if (gr) sfx(gr);
        // troca de BPM: a subida termina no tempo 1 da contagem no andamento novo
        if (P.lad && P.lad.up && rep()) sfx('bpm', P.next - 0.2);
        if (!rep()) { plStop(P); return; }
        if (!P.restOn) restClicks();
        drawFrame(P, -1, 0, 0); setInfo(P, -1); P.root.querySelector('.ptech').textContent = 'Fim da volta';
        P.root.querySelector('.psub').textContent = P.lad && P.lad.up ? `Pausa de 1 compasso; depois a contagem em ${P.lad.up} BPM.` : 'Pausa de 1 compasso: a próxima volta começa no tempo 1.';
      }
      const r = now2 - (P.t0 + rest);
      if (r >= 0) { const n = Math.min(4, Math.floor(r / beat) + 1); count(n, `Recomeça: ${n} de 4`); }
      if (now2 >= P.next - 0.25) {
        P.lastCnt = 0;
        const up = P.lad && P.lad.up; if (up) { P.root.querySelector('[data-pbpm]').value = String(up); P.lad.up = null; }
        if (typeof tomCycleNext === 'function' && tomCycleNext(P, P.next, up ? 'up' : true)) return;
        P.playing = false; plPlay(P, up ? 'up' : true, P.next); if (up) ladShow(P); return;
      }
      P.raf = requestAnimationFrame(loop); return;
    }
    P.lastCnt = 0;
    const u = tt / slot; let i = P.tl.steps.findIndex(x => u >= x.at && u < x.at + x.slots); if (i < 0) i = P.tl.steps.length - 1;
    const st = P.tl.steps[i], prog = (u - st.at) / st.slots, el = tt - st.at * slot;
    setInfo(P, i); drawFrame(P, i, prog, el); P.idx = i; if (P.sc && SC.P === P) scTick(P);
    P.raf = requestAnimationFrame(loop);
  };
  P.raf = requestAnimationFrame(loop);
}
function plStopSound(P) { if (P.bus) try { P.bus.gain.setTargetAtTime(0, A.ctx.currentTime, 0.015); } catch (e) { } }
// Sons curtos de resultado, sintetizados aqui (nada copiado): vitória (100%), êxito (passou), reprovação e troca de BPM
const SFX_DEF = 0.7;
function sfxVol() { const v = store.settings.sfx; return v === undefined || v === null ? SFX_DEF : +v; }
function sfxGrade(sum) {
  if (!sum || !sum.full || sum.acc === null) return null;                 // sem placar o app não sabe se acertou
  if (sum.acc >= 0.999 && (!sum.bends || sum.bOk === sum.bends)) return 'win';
  return sum.acc >= LAD_OK ? 'pass' : 'fail';                           // mesmo limite da escada de BPM (90%)
}
function sfx(kind, at, force) {
  if (window.__sfxLog) window.__sfxLog.push({ k: kind, at: at || null, now: A.ctx ? A.ctx.currentTime : 0 });
  const vol = sfxVol() || (force ? SFX_DEF : 0); if (!vol) return; ac();
  sfxSynth(kind, A.ctx, A.out, Math.max(at || 0, A.ctx.currentTime + 0.02), vol);
}
function sfxSynth(kind, c, dest, t, vol) {
  const out = c.createGain(); out.gain.value = vol; out.connect(dest);
  // nota com envelope; tipo, filtro passa-baixa opcional e leve desafinação para encorpar
  const note = (f, t1, d, o) => {
    o = o || {}; const g = c.createGain(), pk = o.g || 0.2, at1 = o.a || 0.008;
    g.gain.setValueAtTime(0.0001, t1); g.gain.exponentialRampToValueAtTime(pk, t1 + at1); g.gain.exponentialRampToValueAtTime(0.0001, t1 + d);
    let dst = g;
    if (o.lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 0.8; fl.frequency.setValueAtTime(o.lp[0], t1); fl.frequency.exponentialRampToValueAtTime(o.lp[1], t1 + Math.min(d, 0.12)); fl.frequency.exponentialRampToValueAtTime(o.lp[2] || o.lp[0], t1 + d); fl.connect(g); dst = fl; }
    g.connect(out);
    (o.det || [0]).forEach(dc => { const os = c.createOscillator(); os.type = o.type || 'triangle'; os.frequency.setValueAtTime(f, t1); os.detune.value = dc; if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t1 + (o.glide || d)); os.connect(dst); os.start(t1); os.stop(t1 + d + 0.03); });
  };
  const noise = (t1, d, f0, f1, pk) => {
    const n = Math.ceil(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); src.buffer = b; fl.type = 'bandpass'; fl.Q.value = 1.2;
    fl.frequency.setValueAtTime(f0, t1); fl.frequency.exponentialRampToValueAtTime(f1, t1 + d);
    g.gain.setValueAtTime(0.0001, t1); g.gain.exponentialRampToValueAtTime(pk, t1 + d * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t1 + d);
    src.connect(fl).connect(g).connect(out); src.start(t1); src.stop(t1 + d + 0.02);
  };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  if (kind === 'win') {          // arpejo rápido de metais e acorde maior aberto com brilho: ~0,9 s
    [67, 72, 76].forEach((m, i) => note(hz(m), t + i * 0.07, 0.12, { type: 'sawtooth', g: 0.09, det: [-6, 6], lp: [900, 3200, 1400] }));
    const t2 = t + 0.21;
    [72, 76, 79, 84].forEach(m => note(hz(m), t2, 0.68, { type: 'sawtooth', g: 0.06, a: 0.02, det: [-8, 0, 8], lp: [1200, 4200, 1500] }));
    note(hz(48), t2, 0.5, { type: 'sine', g: 0.32, a: 0.004, to: hz(43), glide: 0.25 });
    [96, 91, 100].forEach((m, i) => note(hz(m), t2 + 0.02 + i * 0.05, 0.3, { type: 'triangle', g: 0.035 }));
  } else if (kind === 'pass') {  // dois sinos subindo uma quarta: ~0,4 s
    note(hz(79), t, 0.26, { type: 'triangle', g: 0.3 }); note(hz(91), t, 0.18, { type: 'sine', g: 0.09 });
    note(hz(84), t + 0.09, 0.32, { type: 'triangle', g: 0.32 }); note(hz(96), t + 0.09, 0.22, { type: 'sine', g: 0.1 });
  } else if (kind === 'fail') {  // duas notas graves descendo meio tom, a segunda caindo: ~0,5 s
    note(hz(57), t, 0.17, { type: 'square', g: 0.26, lp: [700, 1100, 500] });
    note(hz(56), t + 0.17, 0.34, { type: 'square', g: 0.26, lp: [700, 1000, 300], to: hz(53), glide: 0.34 });
  } else if (kind === 'bpm') {   // subida curta que cai no tempo 1 da contagem nova: ~0,3 s
    noise(t, 0.2, 800, 5200, 0.16);
    note(520, t, 0.22, { type: 'sine', g: 0.26, a: 0.12, to: 1560, glide: 0.2 });
    note(hz(88), t + 0.2, 0.12, { type: 'triangle', g: 0.16, a: 0.003 });
  }
  if (c === A.ctx) setTimeout(() => { try { out.disconnect(); } catch (e) { } }, (t - c.currentTime + 1.5) * 1000);
}
function clickTo(out, t, strong) { const c = A.ctx, o = c.createOscillator(), e = c.createGain(); o.type = 'square'; o.frequency.value = strong ? 1760 : 1175; e.gain.setValueAtTime(strong ? 0.35 : 0.22, t); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); o.connect(e).connect(out); o.start(t); o.stop(t + 0.07); }
function plStep(P, d) {
  ac(); if (P.playing) { plStopSound(P); plStop(P, true); }
  if (!plBind(P)) return;
  const n = P.tl.steps.length; P.idx = Math.max(0, Math.min(n - 1, (P.idx < 0 && d < 0 ? 0 : P.idx + d)));
  const st = P.tl.steps[P.idx], bpm = +P.root.querySelector('[data-pbpm]').value, slot = Math.max(0.35, 60 / bpm / SUBN(P.sub)) ;
  setInfo(P, P.idx);
  // toca só este passo e anima
  P.bus = A.ctx.createGain(); P.bus.connect(A.out); P.slot = slot;
  const t0 = A.ctx.currentTime + 0.03;
  // contexto: inclui o passo anterior quando o atual é legato/bend/slide, para soar natural
  const prev = P.tl.steps[P.idx - 1], solo = { steps: [], total: 0 };
  if (['h', 'p', 'b', 'r', 'slide'].includes(st.kind) && prev) { solo.steps.push(Object.assign({}, prev, { at: -prev.slots, vib: false })); }
  solo.steps.push(Object.assign({}, st, { at: 0 })); solo.total = st.slots;
  scheduleSteps(solo, P.tuning, t0, slot, makeDrive(P.bus));
  const startT = A.ctx.currentTime, dur = st.slots * slot;
  cancelAnimationFrame(P.raf);
  const loop = () => { const el = A.ctx.currentTime - startT; drawFrame(P, P.idx, Math.min(1, el / dur), el); if (el < dur + 0.6) P.raf = requestAnimationFrame(loop); };
  P.raf = requestAnimationFrame(loop);
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.pplay) plToggle(PL[t.dataset.pplay]);
  if (t.dataset.pstep) { const P = PL[t.dataset.pstep]; if (P) { PL_LAST = P.id; plStep(P, +t.dataset.d); } }
});

// ---------- Página de técnicas (demonstrações próprias) ----------
const TECNICAS = [
  { id: 'palhetada', nome: 'Palhetada alternada', tab: '3:5 3:5 3:7 3:7 2:5 2:5 2:8 2:8', bpm: 70, sub: 'colcheias', txt: 'Para baixo e para cima, sempre alternando, mesmo ao trocar de corda. A seta mostra a direção de cada palhetada.', src: ['alt'], esc: ['A', 'minPent'] },
  { id: 'economy', nome: 'Economy picking', tab: '6:3 6:5 6:7 5:3 5:5 5:7 4:4 4:5 4:7', bpm: 70, sub: 'tercinas', txt: 'Ao passar para a corda seguinte na mesma direção, a palheta continua o movimento. Repare nas duas setas iguais seguidas na troca de corda.', src: ['econ'], esc: ['G', 'ionian'], pick: 'economy' },
  { id: 'sweep', nome: 'Sweep', tab: '3:14 2:13 1:12 2:13 3:14', bpm: 60, sub: 'tercinas', txt: 'Um único movimento atravessa as cordas, uma nota por corda; cada nota é abafada assim que a próxima soa.', src: ['sweep'], esc: ['A', 'aeolian'], pick: 'sweep' },
  { id: 'hammer', nome: 'Hammer-on', tab: '3:5h7 2:5h8 1:5h8', bpm: 70, sub: 'colcheias', txt: 'Palhete a primeira nota e martele o dedo na casa seguinte com força, sem palhetar de novo. O arco marcado H mostra o movimento.', src: ['hammer'], esc: ['A', 'minPent'] },
  { id: 'pulloff', nome: 'Pull-off', tab: '1:8p5 2:8p5 3:7p5', bpm: 70, sub: 'colcheias', txt: 'Com os dois dedos já apoiados, puxe o dedo de cima levemente para o lado (como uma palhetada com o dedo), fazendo soar a nota de baixo.', src: ['hammer'], esc: ['A', 'minPent'] },
  { id: 'legato', nome: 'Trinado (legato)', tab: '3:5h7p5h7p5h7p5h7', bpm: 70, sub: 'semicolcheias', txt: 'Hammer-ons e pull-offs alternados, só a primeira nota palhetada. Volume igual em todas as notas.', src: ['hammer'], esc: ['A', 'minPent'] },
  { id: 'bend', nome: 'Bend de 1 tom', tab: '3:9 3:7b9 3:9 3:7b9', bpm: 60, sub: 'semínimas', txt: 'Toque a nota-alvo (casa 9) e depois faça o bend da casa 7 até a mesma altura. Nas cordas 1 a 4 a corda é empurrada em direção às graves.', src: ['bend'], esc: ['A', 'minPent'] },
  { id: 'meiotom', nome: 'Bend de ½ tom', tab: '2:6 2:5b6 2:6 2:5b6', bpm: 60, sub: 'semínimas', txt: 'Mesmo princípio, só que até a casa seguinte (½ tom). Exige menos força e mais controle de afinação.', src: ['bend'], esc: ['A', 'aeolian'] },
  { id: 'release', nome: 'Bend e release', tab: '2:8b10r8 3:7b9r7', bpm: 60, sub: 'semínimas', txt: 'Faça o bend, segure no alvo e volte a corda devagar sem palhetar de novo. O ponto volta à posição original.', src: ['bend'], esc: ['A', 'minPent'] },
  { id: 'slide', nome: 'Slide', tab: '3:5/7 3:7/9 2:8/10', bpm: 60, sub: 'colcheias', txt: 'Mantendo a pressão, deslize o dedo para a outra casa; só a primeira nota é palhetada.', src: ['hammer'], esc: ['A', 'minPent'] },
  { id: 'vibrato', nome: 'Vibrato', tab: '3:7~ 2:8~', bpm: 60, sub: 'semínimas', txt: 'Oscile a altura da nota com bends pequenos e regulares, no tempo da música.', src: ['bend'], esc: ['A', 'minPent'] },
  { id: 'tapping', nome: 'Tapping', tab: '1:12t 1:5 1:8 1:12t 1:5 1:8', bpm: 60, sub: 'tercinas', txt: 'A mão direita martela a casa 12 e puxa a corda (pull-off) para a casa 5 presa pela esquerda; depois hammer-on na 8.', src: ['tap'], esc: ['A', 'aeolian'] },
  { id: 'palmmute', nome: 'Palm mute', tab: '6:0m 6:0m 6:0m 6:0m [6:3 5:5] [6:5 5:7]', bpm: 90, sub: 'colcheias', txt: 'A lateral da mão da palhetada encosta nas cordas junto à ponte (faixa marcada PM). Notas curtas e graves; os acordes no fim soam abertos.', src: ['palm'], esc: ['E', 'aeolian'] },
  { id: 'acorde', nome: 'Power chord e palhetada para baixo', tab: '[6:0 5:2 4:2] [6:3 5:5 4:5] [6:5 5:7 4:7] [6:3 5:5 4:5]', bpm: 70, sub: 'semínimas', txt: 'Todas as notas soam juntas numa palhetada para baixo. A seta vertical mostra a varredura das cordas.', src: ['power'], esc: ['E', 'aeolian'] },
  { id: 'skip', nome: 'Pular cordas', tab: '6:5 4:5 6:8 4:7 5:5 3:5 5:7 3:7', bpm: 60, sub: 'colcheias', txt: 'A palheta salta uma corda; a mão esquerda e a palma abafam a corda do meio.', src: ['alt'], esc: ['A', 'minPent'] }
];
const TEC_WORDS = [[/\b(bends?)\b/gi, 'bend'], [/\b(release)\b/gi, 'release'], [/\b(hammer-ons?)\b/gi, 'hammer'], [/\b(pull-offs?)\b/gi, 'pulloff'], [/\b(slides?)\b/gi, 'slide'], [/\b(vibrato)\b/gi, 'vibrato'], [/\b(tapping|tap)\b/gi, 'tapping'], [/\b(palm mute|PM)\b/g, 'palmmute'], [/\b(sweep)\b/gi, 'sweep'], [/\b(economy(?: picking)?)\b/gi, 'economy'], [/\b(legato)\b/gi, 'legato'], [/\b(palhetada alternada)\b/gi, 'palhetada'], [/\b(trinados?)\b/gi, 'legato']];
function linkTec(escaped) { let s = escaped; const used = new Set(); for (const [re, id] of TEC_WORDS) s = s.replace(re, (m) => { if (used.has(id)) return m; used.add(id); return `<a href="#tec-${id}" class="teclink">${m}</a>`; }); return s; }
function viewTecnicas() {
  return `<section class="band"><h1>Técnicas</h1><p class="sub">Cada técnica com demonstração animada e som. Use Play, ou os botões de passo para ver um movimento de cada vez.</p>
  <p class="muted small">Na afinação da sua guitarra: <a href="#ajustes">${esc(TUNINGS[userAfin()].nome)}</a>.</p>
  ${TECNICAS.map(t => { const k1 = afinPara('std'), ad = adaptTab(parseTab(t.tab), 'std', k1), tn = ad ? k1 : 'std', dg = degsFor(t.esc[1]), root = rootFor(t.esc[0], mod12(notePc(t.esc[0]) + (ad ? ad.d : 0)), dg);
    return `<article class="block tec" id="tec-${t.id}"><header><h2>${esc(t.nome)}</h2></header><div class="body"><p>${esc(t.txt)}</p>${playerHtml('tec' + t.id, ad ? ad.evs : parseTab(t.tab), tn, { bpm: t.bpm, alvo: t.bpm, sub: t.sub, pick: t.pick, ctx: { root, map: degreeMap(root, dg) } })}<p class="src">Fonte: ${srcLinks(t.src)}</p></div></article>`; }).join('')}</section>`;
}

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
    if (e.ed) { at = edSteps(e, c, at, steps, pickDir, () => { lastS = null; }); return; }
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

// Passo do editor de frases: duração própria (e.d, em semicolcheias) e técnicas por nota (n.x)
function edSteps(e, c, at, steps, pickDir, reset) {
  const d = e.d || 1;
  if (e.rest || !e.chord.length) { reset(); return at + d; } // pausa: só o tempo passa
  const tags = (x) => ({ ed: true, ghost: !!x.ghost, acc: !!x.acc, stac: !!x.stac, ring: !!x.ring, dead: !!x.dead, harm: x.harm || null, hx: x.hx || 0, pm: !!x.pm, vib: !!x.vib });
  if (e.chord.length > 1) {
    const x = e.chord.reduce((o, n) => Object.assign(o, n.x || {}), {});
    steps.push(Object.assign({ kind: 'chord', notes: e.chord.map(n => ({ s: n.s, f: +n.f })), slots: d, col: c, pick: 'down', at }, tags(x), { vib: false, harm: null })); reset(); return at + d;
  }
  const n = e.chord[0], x = n.x || {}, f = +n.f, base = Object.assign({ s: n.s, f, col: c, at }, tags(x));
  let st;
  if ((x.leg === 'h' || x.leg === 'p') && x.from !== undefined) st = Object.assign(base, { kind: x.leg, from: x.from });
  else if (x.leg === 'sl' && x.from !== undefined) st = Object.assign(base, { kind: 'slide', from: x.from });
  else if (x.tap || x.harm === 'tap') st = Object.assign(base, { kind: 'tap' });
  else st = Object.assign(base, { kind: 'pick', pick: pickDir(n.s) });
  if (!x.bend) { st.slots = d; steps.push(st); return at + d; }
  // bend: ataca, sobe até o alvo e (se pedido) solta de volta, tudo dentro da duração do passo
  const parts = x.rel ? 3 : 2, q = d / parts, tg = f + x.bend;
  st.slots = q; st.vib = false; steps.push(st);
  steps.push(Object.assign({}, base, { kind: 'b', f, amt: x.bend, target: tg, slots: q, at: at + q, vib: !x.rel && !!x.vib }));
  if (x.rel) steps.push(Object.assign({}, base, { kind: 'r', f, amt: x.bend, from: tg, slots: q, at: at + 2 * q, vib: false }));
  return at + d;
}
// casa do harmônico natural -> semitons acima da corda solta
const HARM_NAT = { 12: 12, 7: 19, 19: 19, 5: 24, 24: 24, 4: 28, 9: 28, 16: 28, 3: 31, 15: 31 };
function harmMidi(open, x) { return x.harm === 'nat' ? (HARM_NAT[x.f] === undefined ? null : open + HARM_NAT[x.f]) : open + x.f + (x.hx || 12); }
// timbre de harmônico: quase puro, ataque de sino e cauda longa
function harmVoice(t, midi, endT, out, vol, semi, base) {
  const c = A.ctx, e = c.createGain(), g0 = 0.2 * (vol || 1), end = Math.max(endT, t + 0.9);
  const mk = (type, m, g) => { const o = c.createOscillator(), k = c.createGain(); o.type = type; o.frequency.setValueAtTime(hz(m), t); k.gain.value = g; o.connect(k).connect(e); o.start(t); o.stop(end + 0.1); return o; };
  const os = [mk('sine', midi, 1), mk('triangle', midi, 0.35)]; if (semi) os.push(mk('sawtooth', base, 0.18));
  e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g0, t + 0.003); e.gain.exponentialRampToValueAtTime(g0 * 0.25, t + 0.6); e.gain.exponentialRampToValueAtTime(0.0001, end + 0.08);
  e.connect(out); return { o: os, e };
}
function deadNote(t, out, vol) { noise(t, 0.05, 0.5 * (vol || 1), 900, out); const c = A.ctx, o = c.createOscillator(), e = c.createGain(); o.type = 'triangle'; o.frequency.value = 110; e.gain.setValueAtTime(0.12 * (vol || 1), t); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); o.connect(e).connect(out); o.start(t); o.stop(t + 0.06); }

// Som a partir da linha do tempo (mesmos tempos da animação)
function makeDrive(dest) {
  const c = A.ctx, ws = c.createWaveShaper(), k = 2.2, n = 1024, cv = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cv[i] = Math.tanh(k * x) / Math.tanh(k); }
  ws.curve = cv; const g = c.createGain(); g.gain.value = 0.55; ws.connect(g).connect(dest); return ws;
}
function voice(t, midi, endT, soft, out, vol) {
  const c = A.ctx, o1 = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), e = c.createGain();
  o1.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = 7;
  [o1, o2].forEach(o => o.frequency.setValueAtTime(hz(midi), t));
  f.type = 'lowpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(soft ? 2200 : 3600, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.5);
  const g0 = (soft ? 0.16 : 0.24) * (vol || 1);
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
  // passos do editor têm duração exata: a nota soa até o fim do passo (e dos bends/slides ligados a ela); let ring deixa soar
  const endEd = (i) => { let j = i; while (st[j + 1] && ['slide', 'b', 'r'].includes(st[j + 1].kind) && st[j + 1].ed) j++; const x = st[i], e = t0 + (st[j].at + st[j].slots) * slot; return x.ring ? Math.max(e, t0 + x.at * slot + 2.5) : x.stac ? t0 + (x.at + x.slots * 0.45) * slot : e; };
  const vol = (x) => x.ghost ? 0.4 : x.acc ? 1.7 : 1;
  st.forEach((x, i) => {
    const t = t0 + x.at * slot;
    if (x.ed && x.dead) { deadNote(t, out, vol(x)); cur = null; return; }
    if (x.ed && x.harm && ['pick', 'tap', 'h', 'p'].includes(x.kind)) {
      const m = harmMidi(tm[x.s], x); if (m === null) return;
      cur = harmVoice(t, m, endEd(i), out, vol(x), x.harm === 'semi', tm[x.s] + x.f); cur.m = m; return;
    }
    if (x.ed && x.kind === 'chord') { const end = x.pm ? t + slot * 0.6 : endEd(i); x.notes.forEach((n, k) => voice(t + k * 0.014, tm[n.s] + n.f, end, x.ghost, out, vol(x))); cur = null; return; }
    if (x.ed && ['pick', 'tap', 'h', 'p'].includes(x.kind)) {
      const end = x.pm ? t + Math.min(slot * 0.7, 0.16) : endEd(i);
      cur = voice(t, tm[x.s] + x.f, end, x.kind === 'h' || x.kind === 'p' || x.ghost, out, vol(x)); cur.m = tm[x.s] + x.f;
      if (x.vib) { const l = A.ctx.createOscillator(), lg = A.ctx.createGain(); l.frequency.value = 5.5; lg.gain.value = hz(cur.m) * 0.012; l.connect(lg); cur.o.forEach(o => lg.connect(o.frequency)); l.start(t + slot * 0.8); l.stop(end + 0.05); }
      return;
    }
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
  const start = 0, hi = Math.min(24, Math.max(12, maxF)); void minF; // braço inteiro da casa 0 até pelo menos a 12
  const FW = 62, SH = 30, X0 = start === 0 ? 58 : 40, Y0 = 34, n = hi - start;
  const g = { start, hi, FW, SH, X0, Y0, W: X0 + n * FW + 30, H: Y0 + SH * 5 + 46 };
  g.lx = (k) => X0 + fretX(k, hi, n * FW); g.sy = (s) => Y0 + (5 - s) * SH;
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
  let h = `<svg viewBox="0 -14 ${g.W} ${g.H + 14}" class="fb anim" data-tn="${tuning}" style="max-width:${Math.round(g.W * 1.8)}px" role="img" aria-label="Braço animado">`;
  h += `<rect x="${g.X0}" y="${g.Y0 - 12}" width="${g.lx(g.hi) - g.X0}" height="${g.SH * 5 + 24}" rx="3" class="wood"/>`;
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
  h += `<g class="h3d"></g>`;
  P.forEach(p => { const pc = (tm[p.s] + p.f) % 12; h += `<circle cx="${g.fx(p.f)}" cy="${g.sy(p.s)}" r="11" class="gdot${pc === rp ? ' groot' : rp !== null ? ' ' + degClsSemi((pc - rp + 12) % 12) : ''}"/>`; });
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
// A mão desenhada foi retirada a pedido do usuário (2026-12-17). Fica só o número do dedo junto de cada nota.
function h3dPreload(P) { }
function hand3d(P, i, tips, kind) {
  const hp = P.hand && P.hand[i]; if (!hp || P.showHand === false) return null;
  const g = P.g; let dx = 0, dy = 0, badges = '';
  const act = new Map(); hp.notes.forEach(nt => { if (nt.fin && (!act.has(nt.fin) || nt.s < act.get(nt.fin).s)) act.set(nt.fin, Object.assign({ sup: false }, nt)); });
  (hp.sup || []).forEach(nt => { if (nt.fin && !act.has(nt.fin)) act.set(nt.fin, Object.assign({ sup: true }, nt)); });
  act.forEach(nt => { const t = tips.get(nt.s + ':' + nt.f); if (!t || kind === 'h' || kind === 'p') return; const ex = t.x - g.fx(nt.f), ey = t.y - g.sy(nt.s); if (Math.abs(ex) > Math.abs(dx)) dx = ex; if (Math.abs(ey) > Math.abs(dy)) dy = ey; });
  // número do dedo: no canto de cima à esquerda da bolinha da nota; dedo de apoio do bend fica sobre a corda
  act.forEach((nt, k) => { const x = g.fx(nt.f) + dx - (nt.sup ? 4 : 15), y = g.sy(nt.s) + (nt.sup ? dy * 0.85 : dy - 14); badges += `<g class="f3b${nt.sup ? ' sup' : ''}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${nt.sup ? 7 : 8.5}"/><text x="${x.toFixed(1)}" y="${(y + (nt.sup ? 3.4 : 4)).toFixed(1)}">${k}</text></g>`; });
  return { badges };
}
function h3dImgHtml(r) { return ''; }
function h3dDraw(P, i, tips, kind) { const r = hand3d(P, i, tips, kind); return r ? r.badges : ''; }
function readyHand(P) {
  if (P.showHand === false || !P.hand || !P.hand.length) return { img: '', front: '' };
  const st = P.tl.steps[0], g = P.g, r = hand3d(P, 0, new Map(), st && st.kind);
  const rings = st ? (st.kind === 'chord' ? st.notes : [st]).map(n => `<circle cx="${g.fx(n.f)}" cy="${g.sy(n.s)}" r="15" class="nextring"/>`).join('') : '';
  return { img: h3dImgHtml(r), front: rings + (r ? r.badges : '') };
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
  const xc = /\bon\b/.test(cls) && P._xc ? P._xc : '';
  return `<g class="adot ${cls}${root ? ' root' : ''}${xc}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(scale || 1).toFixed(3)})"><circle r="13"/><text y="4.5">${esc(xc.includes('xdead') ? 'x' : cls.includes('tapd') && !xc.includes('xharm') ? 'T' : noteLabel(P, s, f))}</text></g>`;
}
function drawFrame(P, idx, prog, el) { drawFrameSvg(P, idx, prog, el); orbStep(P, idx, el); }
// técnicas extras dos passos do editor (harmônico, ghost, acento, staccato, let ring, dead note)
function edTags(st) {
  if (!st || !st.ed) return [];
  const t = [];
  if (st.harm) t.push({ nat: 'harmônico natural', tap: 'harmônico tocado (tapped)', art: 'harmônico artificial', pinch: 'pinch harmonic', semi: 'semi-harmônico' }[st.harm]);
  if (st.dead) t.push('dead note'); if (st.ghost) t.push('ghost note'); if (st.acc) t.push('acento'); if (st.stac) t.push('staccato'); if (st.ring) t.push('let ring');
  return t;
}
const ED_HOW = {
  'harmônico natural': 'encoste o dedo de leve exatamente em cima do traste, sem apertar, palhete e tire o dedo.',
  'harmônico tocado (tapped)': 'aperte a nota com a mão esquerda e bata de leve com a direita em cima do traste 12 casas acima.',
  'harmônico artificial': 'aperte a nota; encoste o indicador direito de leve 12 casas acima e palhete com o polegar ou outro dedo.',
  'pinch harmonic': 'palhete com a lateral do polegar raspando a corda logo depois da palheta; mude o ponto perto dos captadores até o agudo aparecer.',
  'semi-harmônico': 'mesmo gesto do pinch, mais leve: soam a nota e o harmônico juntos.',
  'dead note': 'encoste os dedos da mão esquerda na corda sem apertar e palhete: sai só o estalo.',
  'ghost note': 'toque bem fraco, quase escondido.', acento: 'toque mais forte que as outras notas.', staccato: 'toque curto: solte a pressão logo depois de palhetar.', 'let ring': 'deixe soar, sem abafar, enquanto as próximas notas tocam.' };
function drawFrameSvg(P, idx, prog, el) {
  const g = P.g, st = P.tl.steps[idx], fx = P.fxl, strs = P.strs;
  const tg = edTags(st); P._xc = st && st.ed ? (st.harm ? ' xharm' : '') + (st.dead ? ' xdead' : '') + (st.ghost ? ' xghost' : '') + (st.acc ? ' xacc' : '') : '';
  strs.forEach((p, s) => p.setAttribute('d', `M${g.xL} ${g.sy(s)} L${g.xR + 24} ${g.sy(s)}`));
  if (!st) { const r = readyHand(P); h3dDraw(P, 0, new Map(), P.tl.steps[0] && P.tl.steps[0].kind); fx.innerHTML = r.front; return; }
  let h = ''; const tips = new Map(), H = () => h3dDraw(P, idx, tips, st.kind);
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
    fx.innerHTML = h + H() + pmMark; return;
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
  if (tg.length && st.kind !== 'chord') h += `<text x="${x}" y="${y - 24}" class="tlab xtag">${esc(tg.join(' · '))}</text>`;
  fx.innerHTML = h + H() + pmMark;
}
function stepInfo(P, st) {
  if (!st) return { t: 'Pronto', s: 'Aperte Play ou use os botões de passo.' , pick: null };
  const tm = TUNINGS[P.tuning].midi;
  const nome = (s, f) => (P.ctx && P.ctx.map && P.ctx.map[(tm[s] + f) % 12] ? P.ctx.map[(tm[s] + f) % 12].nome : SHARP[(tm[s] + f) % 12]);
  const tg = edTags(st), xt = tg.length ? ' · ' + tg.map(t => `${t}: ${ED_HOW[t]}`).join(' · ') : '';
  const r0 = stepInfo0(P, st, nome); if (xt) { r0.t += ' · ' + tg.join(', '); r0.s += xt; } return r0;
}
function stepInfo0(P, st, nome) {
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
  if (window.__hands) window.__hands.push(hand);
  PL[id] = { id, evs, tuning, tl, hand, g: b.g, ctx: o.ctx, bpm0: o.bpm, alvo: o.alvo || o.bpm, sub: o.sub, idx: -1, playing: false, ex: o.ex, day: o.day, blk: o.blk, prog: o.prog || null };
  // a mão já aparece parada na primeira nota, antes de apertar Play
  const rh = readyHand(PL[id]); b.svg = b.svg.replace('<g class="h3d"></g>', `<g class="h3d">${rh.img}</g>`).replace('<g class="fxl"></g>', `<g class="fxl">${rh.front}</g>`);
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
  ${o.alvo > o.bpm ? `<label class="inline small" title="Começa no BPM escolhido e sobe 5 BPM a cada 3 voltas limpas seguidas, até o alvo"><input type="checkbox" data-plad="${id}" checked> Subir BPM sozinho</label>` : ''}${o.prog ? `<label class="inline small"><input type="checkbox" data-pbase="${id}" checked> Base junto</label>` : ''}<label class="inline small"><input type="checkbox" data-ploop="${id}" checked> Repetir</label><label class="inline small"><input type="checkbox" data-phand="${id}" checked> Número dos dedos</label><label class="inline small"><input type="checkbox" data-pcnt="${id}"${o.mute ? '' : ' checked'}> Contagem</label><label class="inline small"><input type="checkbox" data-pclk="${id}"> Clique junto</label><label class="inline small"><input type="checkbox" data-psyn="${id}" checked> Som do exemplo</label>${MIC_OK ? `<label class="inline small sclab"><input type="checkbox" data-pscore="${id}"> Placar (guitarra ligada)</label>` : ''}
  <button class="ghost" data-copy="${id}">Copiar tab</button></div>
  <div class="pscore" hidden></div>
  <pre class="tab tabhl">${tabh}</pre>
  <p class="tabmeta muted small">Afinação: ${esc(TUNINGS[tuning].nome)} · ${esc(o.sub)}</p>${o.notec ? '' : tecLinksHtml(evs)}</div>`;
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
  // tocando junto: liga o clique; o som do exemplo segue ligado por padrão
  const clk = r.querySelector('[data-pclk]'); if (clk) clk.checked = true; // o som do exemplo continua ligado (desligar é opção)
});
function plRoot(id) { return document.querySelector(`[data-pl="${id}"]`); }
function plBind(P) { P.root = plRoot(P.id); if (!P.root) return false; const hc = P.root.querySelector('[data-phand]'); P.showHand = !hc || hc.checked; P.h3dEl = P.root.querySelector('.h3d'); h3dPreload(P); P.fxl = P.root.querySelector('.fxl'); P.strs = [...P.root.querySelectorAll('[data-str]')].sort((a, b) => a.dataset.str - b.dataset.str); return true; }
function plStop(P, keep) {
  if (!P) return; if (P.sc && typeof SC !== 'undefined' && SC.P === P) scEnd(P, true); P.playing = false; cancelAnimationFrame(P.raf);
  if (typeof pratFlush === 'function') pratFlush(); // o que foi tocado até a pausa já fica salvo
  if (A.out && P.bus) { try { P.bus.gain.setTargetAtTime(0, A.ctx.currentTime, 0.02); } catch (e) { } }
  if (P.root) { const b = P.root.querySelector('[data-pplay]'); if (b) b.textContent = 'Play'; }
  if (!keep && P.root && P.fxl) { P.idx = -1; P.lastIdx = null; drawFrame(P, -1, 0, 0); setInfo(P, -1); }
  if (PL_CUR === P) PL_CUR = null;
  if (P.prog && typeof improStop === 'function') { P.ib = null; improStop(P.prog.join(',')); }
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
  ac(); sfxLoad(); if (PL_CUR && PL_CUR !== P) plStop(PL_CUR); if (!again) stopAll('pl'); else if (MET.on) schedStop(); if (!plBind(P)) return;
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
  // base (bateria + acordes, 1 acorde por compasso) junto com a frase, no mesmo barramento
  const pb = P.root.querySelector('[data-pbase]');
  if (P.prog && pb && pb.checked) { const nb = Math.max(1, Math.ceil(dur / bar - 1e-6)); for (let k = 0; k < nb; k++) { const tb = t0 + k * bar; try { pad(tb, chordMidis(P.prog[k % P.prog.length], 52), bar, P.bus); } catch (e) { } for (let q = 0; q < 4; q++) { const tq = tb + q * beat; if (q % 2 === 0) kick(tq, P.bus); else noise(tq, 0.18, 0.35, 1200, P.bus); noise(tq, 0.04, 0.08, 7000, P.bus); noise(tq + beat / 2, 0.04, 0.06, 7000, P.bus); } } }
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
    const live = (br, bt) => { if (P.prog && P.ib !== br * 8 + bt) { P.ib = br * 8 + bt; improBeat(P.prog.join(','), br, bt); } };
    if (tt < 0) { const cn = Math.min(4, Math.floor((tt + bar) / beat) + 1); count(cn, `Contagem ${cn} de 4`); live(-1, cn - 1); P.raf = requestAnimationFrame(loop); return; }
    if (tt >= P.dur + slot * 0.5) {
      if (!P.ended) {
        P.ended = true; P.lastCnt = 0;
        const sum = P.sc && SC.P === P ? scEnd(P, true) : null;
        ladPass(P, sum);
        if (typeof pratLap === 'function') pratLap(P, sum ? (sum.full && sum.acc !== null && sum.acc >= LAD_OK) : true);
        const gr = sfxGrade(sum); if (gr) sfx(gr);
        // troca de BPM: a subida termina no tempo 1 da contagem no andamento novo
        if (P.lad && P.lad.up && rep()) sfx('bpm', P.next - 0.2);
        if (!rep()) { plStop(P); return; }
        if (!P.restOn) restClicks();
        drawFrame(P, -1, 0, 0); setInfo(P, -1); P.root.querySelector('.ptech').textContent = 'Fim da volta';
        P.root.querySelector('.psub').textContent = P.lad && P.lad.up ? `Pausa de 1 compasso; depois a contagem em ${P.lad.up} BPM.` : 'Pausa de 1 compasso: a próxima volta começa no tempo 1.';
      }
      const r = now2 - (P.t0 + rest);
      if (r >= 0) { const n = Math.min(4, Math.floor(r / beat) + 1); count(n, `Recomeça: ${n} de 4`); live(-1, n - 1); }
      if (now2 >= P.next - 0.25) {
        P.lastCnt = 0;
        const up = P.lad && P.lad.up; if (up) { P.root.querySelector('[data-pbpm]').value = String(up); P.lad.up = null; }
        if (typeof tomCycleNext === 'function' && tomCycleNext(P, P.next, up ? 'up' : true)) return;
        P.playing = false; plPlay(P, up ? 'up' : true, P.next); if (up) ladShow(P); return;
      }
      P.raf = requestAnimationFrame(loop); return;
    }
    P.lastCnt = 0; live(Math.floor(tt / bar), Math.min(3, Math.floor((tt % bar) / beat)));
    const u = tt / slot; let i = P.tl.steps.findIndex(x => u >= x.at && u < x.at + x.slots);
    if (i < 0 && P.tl.steps.some(x => x.at > u)) { // pausa entre notas
      if (P.idx !== -2) { P.idx = -2; P.lastIdx = -2; P.fxl.innerHTML = ''; P.root.querySelector('.ptech').textContent = 'Pausa'; P.root.querySelector('.psub').textContent = 'Silêncio: abafe as cordas e conte o tempo.'; P.root.querySelectorAll('.tabhl .on').forEach(x => x.classList.remove('on')); }
      P.raf = requestAnimationFrame(loop); return;
    }
    if (i < 0) i = P.tl.steps.length - 1;
    const st = P.tl.steps[i], prog = (u - st.at) / st.slots, el = tt - st.at * slot;
    if (P.prog && P.idx !== i && typeof improNote === 'function') improNote(P, i);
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
  const t = Math.max(at || 0, A.ctx.currentTime + 0.02);
  // sons escolhidos pelo usuário: galinha (falha), "airport open" (subiu o BPM), victory (sucesso, 100% ou passou)
  const smp = kind === 'pass' ? 'win' : kind, buf = SFXB.buf[smp];
  if (buf) { const src = A.ctx.createBufferSource(), g = A.ctx.createGain(); src.buffer = buf; g.gain.value = vol * (SFX_GAIN[smp] || 1); src.connect(g); g.connect(A.out); src.start(kind === 'bpm' ? A.ctx.currentTime + 0.02 : t); return; }
  sfxLoad(); sfxSynth(kind, A.ctx, A.out, t, vol);
}
const SFXB = { buf: {}, p: null }, SFX_GAIN = { fail: 1, bpm: 0.5, win: 0.8 }; window.__SFXB = SFXB;
// decodifica os mp3 embutidos uma vez (na primeira vez que o som é preciso, ou quando o player começa)
function sfxLoad() {
  if (SFXB.p || typeof SFX_MP3 === 'undefined' || !A.ctx) return SFXB.p;
  SFXB.p = Promise.all(Object.entries(SFX_MP3).map(async ([k, u]) => { try { const ab = await (await fetch(u)).arrayBuffer(); SFXB.buf[k] = await A.ctx.decodeAudioData(ab); } catch (e) { } }));
  return SFXB.p;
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
// Como fazer (passo a passo, texto próprio) e um vídeo de aula no YouTube por técnica (título como aparece no YouTube)
const TEC_HOW = {
  palhetada: [['Segure a palheta entre o polegar e a lateral do indicador, só a pontinha para fora.', 'O movimento vem do pulso, pequeno, sem levantar a palheta das cordas.', 'Para baixo, para cima, sempre alternando, inclusive ao trocar de corda.', 'Comece devagar com o metrônomo; só suba quando estiver limpo.'], ['3 Tips to NAIL Alternate Picking', 'https://www.youtube.com/watch?v=q8SHmo1-dac']],
  economy: [['Na mesma corda, alterne normalmente.', 'Ao passar para a corda seguinte na direção em que a palheta já está indo, não volte: continue o movimento (duas palhetadas iguais seguidas).', 'Deixe a palheta "cair" na corda seguinte, como um pequeno arrasto.', 'Mantenha o ritmo igual; a troca de corda não pode atrasar.'], null],
  sweep: [['Uma nota por corda; só um dedo apertado de cada vez.', 'A palheta atravessa as cordas num único movimento contínuo, para baixo ou para cima.', 'Solte a pressão do dedo assim que a próxima nota soar, para as notas não embolarem.', 'Comece com 3 cordas e bem devagar; a mão esquerda é que dita o tempo.'], ['How to Sweep Pick: Beginner\'s Guide', 'https://www.youtube.com/watch?v=4zVrb3RMjlw']],
  hammer: [['Palhete a primeira nota.', 'Sem palhetar de novo, bata a ponta do dedo de cima na casa seguinte, com força e rápido, perto do traste.', 'Deixe o dedo lá: a nota nova tem que soar tão alto quanto a palhetada.', 'Use as pontas dos dedos, com o dedo arqueado.'], ['Hammer-ons & Pull-offs | Intermediate Guitar Lesson (JustinGuitar)', 'https://www.youtube.com/watch?v=dYaeIXXyy1Y']],
  pulloff: [['Deixe os dois dedos apoiados: o de baixo já preso na nota de destino.', 'Palhete a nota de cima.', 'Puxe o dedo de cima levemente para o lado (para o chão), como se palhetasse a corda com o dedo.', 'Cuidado para não esbarrar nas cordas vizinhas.'], ['Hammer-ons & Pull-offs | Intermediate Guitar Lesson (JustinGuitar)', 'https://www.youtube.com/watch?v=dYaeIXXyy1Y']],
  legato: [['Palhete só a primeira nota.', 'Alterne hammer-on e pull-off entre as duas casas sem parar.', 'Dedo de baixo fixo; só o de cima trabalha, sempre perto da corda.', 'Volume igual em todas as notas e ritmo regular.'], ['Trill Techniques - How to play a Trill on guitar', 'https://www.youtube.com/watch?v=roOw5uJl8aw']],
  bend: [['Toque antes a nota-alvo (2 casas acima) para gravar o som dela no ouvido.', 'Volte 2 casas e apoie o dedo 3 com os dedos 2 e 1 atrás, na mesma corda, ajudando a empurrar.', 'Gire o pulso (como girar uma maçaneta) e empurre a corda para cima, sem tirar o polegar da borda do braço.', 'Pare exatamente na altura do alvo; abafe as outras cordas com o indicador e a mão direita.'], ['Guitar Bending 101: How to Get Better at String Bends', 'https://www.youtube.com/watch?v=v7hTZgHtI9Q']],
  meiotom: [['Mesma postura do bend de 1 tom, com apoio dos dedos atrás.', 'Empurre bem menos: o alvo é só a casa seguinte.', 'Confira a afinação tocando a nota da casa seguinte antes.', 'Erro comum é passar do ponto; vá devagar até acertar.'], ['Guitar Bending 101: How to Get Better at String Bends', 'https://www.youtube.com/watch?v=v7hTZgHtI9Q']],
  release: [['Faça o bend até o alvo e segure.', 'Sem palhetar de novo, volte a corda devagar até a posição original.', 'A descida é controlada pelo pulso, não solte de uma vez.', 'A nota tem que continuar soando durante toda a volta.'], ['Guitar Bends Lesson - Bend and Release', 'https://www.youtube.com/watch?v=fRtOzYASEG8']],
  slide: [['Palhete a primeira nota.', 'Mantenha a pressão e deslize o mesmo dedo até a casa de destino.', 'Não alivie no meio do caminho, senão a nota morre.', 'Pare exatamente na casa: olhe o destino antes de sair.'], ['How To Play Slides - Hammer Ons - Pull Offs On Guitar Lesson', 'https://www.youtube.com/watch?v=TvXrBT94iLA']],
  vibrato: [['Prenda a nota com firmeza, de preferência com o dedo 3 ou 1.', 'Faça mini-bends seguidos: sobe e volta, movimento vindo do pulso.', 'Mantenha regular, no tempo da música (lento em baladas, mais rápido no rock).', 'Sempre volte para a afinação original entre um movimento e outro.'], ['Vibrato on Guitar', 'https://www.youtube.com/watch?v=i9yDenSMpJk']],
  tapping: [['Prenda a nota de baixo com a mão esquerda.', 'Com o indicador ou médio da mão direita, martele a casa alta (tap).', 'Puxe o dedo da direita para o lado, fazendo soar a nota da esquerda (pull-off).', 'Siga com hammer-on/pull-off da esquerda; abafe as outras cordas com a palma.'], ['Two-Handed Technique (Tapping) — Beginner Guitar Lesson', 'https://www.youtube.com/watch?v=kcZ8ige-60I']],
  palmmute: [['Apoie a lateral da mão da palheta (lado do dedo mindinho) nas cordas, bem em cima da ponte.', 'Muito para frente abafa demais; muito para trás não abafa: ache o meio.', 'Palhete para baixo, firme; o som sai curto e "gordo".', 'Para soar aberto, só levante a mão.'], ['This Is How Rock Guitar Players Palm Mute', 'https://www.youtube.com/watch?v=5H7Q6dSxuQc']],
  acorde: [['Power chord: dedo 1 na tônica (6ª ou 5ª corda) e dedo 3 (ou 3 e 4) duas casas acima nas cordas de baixo.', 'Abafe as cordas que não tocam com a parte de baixo do dedo 1.', 'Palhetadas sempre para baixo, curtas, do cotovelo e pulso juntos.', 'Em velocidade, economize o movimento e relaxe o braço.'], ['Thrash Metal Rhythm Guitar - Down Picking Lesson', 'https://www.youtube.com/watch?v=cFNUyFxepao']],
  skip: [['A palheta pula a corda do meio sem tocá-la.', 'O movimento fica um pouco maior; mire na corda de destino.', 'A palma da mão direita e os dedos da esquerda abafam a corda pulada.', 'Comece devagar alternando a palhetada.'], ['String Skipping Exercise • Easy Guitar Lesson', 'https://www.youtube.com/watch?v=3DbAPtvwmtI']]
};
function tecHowHtml(t) {
  const h = TEC_HOW[t.id]; if (!h) return '';
  const q = encodeURIComponent(t.nome + ' guitar lesson');
  return `<div class="techow"><h3>Como fazer</h3><ol>${h[0].map(x => `<li>${esc(x)}</li>`).join('')}</ol><p class="small">${h[1] ? `▶ Vídeo: <a href="${h[1][1]}" target="_blank" rel="noopener">${esc(h[1][0])}</a> · ` : ''}<a href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">mais vídeos no YouTube</a></p></div>`;
}
// técnicas que aparecem num trecho (para os links "como fazer" em todos os exercícios)
function tecIdsEvs(evs) {
  const ids = new Set();
  (evs || []).forEach(e => { if (e.bar || !e.chord) return; if (e.chord.length > 1) ids.add('acorde'); e.chord.forEach(n => { const f = String(n.f); if (/h/.test(f)) ids.add('hammer'); if (/p/.test(f)) ids.add('pulloff'); if (/r/.test(f)) ids.add('release'); else if (/b/.test(f)) ids.add('bend'); if (/\//.test(f)) ids.add('slide'); if (/~/.test(f)) ids.add('vibrato'); if (/t/.test(f)) ids.add('tapping'); if (/m/.test(f)) ids.add('palmmute'); }); });
  return TECNICAS.filter(t => ids.has(t.id));
}
function tecLinksHtml(evs) { const ts = tecIdsEvs(evs); return ts.length ? `<p class="teclinks small"><span class="muted">Como fazer:</span> ${ts.map(t => `<a href="#tec-${t.id}" class="tecchip">${esc(t.nome)}</a>`).join('')}</p>` : ''; }
function linkTec(escaped) { let s = escaped; const used = new Set(); for (const [re, id] of TEC_WORDS) s = s.replace(re, (m) => { if (used.has(id)) return m; used.add(id); return `<a href="#tec-${id}" class="teclink">${m}</a>`; }); return s; }
function viewTecnicas() {
  return `<section class="band"><h1>Técnicas</h1><p class="sub">Cada técnica com o passo a passo, a animação com o som do exemplo (dá para desligar em "Som do exemplo"; use os botões de passo para ver um movimento de cada vez) e um vídeo de aula.</p>
  <p class="muted small">Na afinação da sua guitarra: <a href="#ajustes">${esc(TUNINGS[userAfin()].nome)}</a>.</p>
  ${TECNICAS.map(t => { const k1 = afinPara('std'), ad = adaptTab(parseTab(t.tab), 'std', k1), tn = ad ? k1 : 'std', dg = degsFor(t.esc[1]), root = rootFor(t.esc[0], mod12(notePc(t.esc[0]) + (ad ? ad.d : 0)), dg);
    return `<article class="block tec" id="tec-${t.id}"><header><h2>${esc(t.nome)}</h2></header><div class="body"><p>${esc(t.txt)}</p>${tecHowHtml(t)}${playerHtml('tec' + t.id, ad ? ad.evs : parseTab(t.tab), tn, { bpm: t.bpm, alvo: t.bpm, sub: t.sub, pick: t.pick, ctx: { root, map: degreeMap(root, dg) }, notec: true })}<p class="src">Fonte: ${srcLinks(t.src)}</p></div></article>`; }).join('')}</section>`;
}

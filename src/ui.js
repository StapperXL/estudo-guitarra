// ===== Interface =====
const PLAN = buildPlan();
const DAYS = PLAN.days;
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fmtDate = (s) => { if (!s) return ''; const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; };

// ---------- Armazenamento (local + nuvem por usuário) ----------
const LS = 'gstudo.v1';
let store = { settings: { min: 40, afin: 'std', rot: 'nota', v: 0 }, days: {} };
try { const s = JSON.parse(localStorage.getItem(LS) || 'null'); if (s && s.days) store = { settings: Object.assign(store.settings, s.settings), days: s.days }; } catch (e) { }
const cloud = { col: null, queue: {}, busy: {}, status: 'local' };
function saveLocal() { try { localStorage.setItem(LS, JSON.stringify(store)); } catch (e) { } }
// cor da função de cada nota (terça, quinta, sétima); as outras ficam brancas
function degCls(gr) { gr = String(gr || ''); return /^[b#]?3$/.test(gr) ? 'dg3' : /^[b#]?5$/.test(gr) ? 'dg5' : /^[b#]?7$/.test(gr) ? 'dg7' : ''; }
function degClsSemi(d) { return d === 3 || d === 4 ? 'dg3' : d >= 6 && d <= 8 ? 'dg5' : d === 10 || d === 11 ? 'dg7' : ''; }
function persist(key) {
  saveLocal();
  if (!cloud.col) return;
  cloud.queue[key] = true; pump(key);
}
async function pump(key) {
  if (cloud.busy[key] || !cloud.queue[key]) return;
  cloud.busy[key] = true; cloud.queue[key] = false;
  const v = key === 'settings' ? store.settings : store.days[key];
  try { await cloud.col.doc(key === 'settings' ? 'settings' : 'd_' + key).set({ k: key, v: JSON.stringify(v || null), ts: Date.now() }); setCloud('nuvem'); }
  catch (e) { setCloud('erro'); }
  cloud.busy[key] = false; if (cloud.queue[key]) pump(key);
}
function setCloud(s) { cloud.status = s; const el = $('#cloud'); if (el) el.textContent = s === 'nuvem' ? 'Progresso salvo na sua conta e sincronizado entre aparelhos' : s === 'erro' ? 'Falha ao salvar na nuvem; salvo neste aparelho' : 'Progresso salvo neste aparelho'; if (typeof renderAuth === 'function') renderAuth(); }
// Junta um documento da nuvem com o que está no aparelho (o mais recente vence)
function mergeDoc(x) {
  if (!x || !x.k) return false;
  let val; try { val = JSON.parse(x.v); } catch (e) { return false; }
  if (!val) return false;
  if (x.k === 'settings') { if ((val.v || 0) > (store.settings.v || 0)) { store.settings = Object.assign(store.settings, val); return true; } return false; }
  if (!store.days[x.k] || (val.ts || 0) > (store.days[x.k].ts || 0)) { store.days[x.k] = val; return true; }
  return false;
}
async function attachCloud(col, label) {
  const snap = await Promise.race([col.get(), new Promise((_, rej) => setTimeout(() => rej(new Error('tempo')), 15000))]);
  const local = JSON.parse(JSON.stringify(store)), remote = new Set();
  for (const doc of snap.docs) { const x = doc.data(); if (x && x.k) { remote.add(x.k); mergeDoc(x); } }
  cloud.col = col; cloud.label = label || 'nuvem'; setCloud('nuvem'); saveLocal();
  // envia o que só existia neste aparelho
  for (const k of Object.keys(local.days)) if (!remote.has(k)) persist(k);
  if (!remote.has('settings') && (local.settings.v || 0) > 0) persist('settings');
  route();
}
async function initCloud() {
  try {
    if (typeof WEB_BUILD !== 'undefined') return initCloudWeb();
    if (!window.claude || !window.claude.use) return;
    const db = await window.claude.use('db'); const user = await window.claude.use('user');
    if (!db || !user) return;
    const uid = await user.id(); if (!uid) return;
    await attachCloud(db.collection('data/users/' + uid));
  } catch (e) { setCloud('local'); }
}

// ---------- Exercícios e progresso ----------
const level = (sem) => 1 + Math.floor((sem - 1) / 12);
function warmEx(id, sem) { const w = WARM[id], L = level(sem); return { id: `W:${id}:n${L}`, nome: `${w.nome}${L > 1 ? ' (nível ' + L + ')' : ''}`, bpm: [w.bpm[0] + (L - 1) * 6, w.bpm[1] + (L - 1) * 8], sub: w.sub }; }
function dayWarm(d) { if (d.main.kind === 'tech' && d.warm === d.main.warm) { const i = WARM_ROT.indexOf(d.warm); return WARM_ROT[(i + 1) % WARM_ROT.length]; } return d.warm; }
function scaleEx(d) { const g = d.main.diag; if (!d.main.seq || g.type === 'map') return null; const s = SEQ_INFO[d.main.seq]; return { id: `S:${g.root}:${g.esc}:${shapeKey(g)}:${d.main.seq}`, nome: `${nomeNota(g.root).split(' ')[0]} ${escNome(g.esc)}, ${s.nome}`, bpm: s.bpm, sub: s.sub }; }
function lickEx(id) { const l = LICKS[id]; return { id: `L:${id}`, nome: l.nome, bpm: l.bpm, sub: l.sub }; }
function chordEx(d) { return { id: `CH:${d.main.afin}:${d.main.nomes.join(',')}`, nome: `Troca de acordes: ${d.main.nomes.join(' → ')}`, bpm: [60, 120], sub: 'semínimas (1 acorde por compasso, depois 2)' }; }
// Escala em mapa (sem desenho fixo) e diagrama do teste de teoria: todas as notas da região, corda por corda
function mapEx(d) { const g = d.main.diag; return { id: `M:${d.id}`, nome: `${nomeNota(g.root).split(' ')[0]} ${escNome(g.esc)}, notas da região corda por corda`, bpm: [60, 100], sub: 'colcheias' }; }
// Treino de ouvido levado para a guitarra: intervalos do dia a partir de 3 notas, ou o riff do dia a partir de 3 notas
function intEx(d) { return { id: `I:${d.main.ear.set.join('.')}`, nome: 'Intervalos do dia na guitarra, a partir de 3 notas', bpm: [60, 100], sub: 'semínimas' }; }
function riffEx(d) { const r = EAR_RIFFS[d.main.ear.id]; return { id: `R:${d.main.ear.id}`, nome: `${r.nome} a partir de 3 notas`, bpm: [Math.round(r.bpm * 0.7 / 5) * 5, r.bpm], sub: 'colcheias' }; }
function exercisesOf(d) {
  const ex = [warmEx(dayWarm(d), d.sem)];
  if (d.main.kind === 'scale') ex.push(scaleEx(d) || mapEx(d));
  if (d.main.kind === 'quiz' && d.main.diag) ex.push(mapEx(d));
  if (d.main.kind === 'ear') ex.push(d.main.ear.mode === 'int' ? intEx(d) : riffEx(d));
  if (d.main.kind === 'tech') ex.push(warmEx(d.main.warm, d.sem));
  if (d.main.kind === 'chords') ex.push(chordEx(d));
  if (d.apply) ex.push(lickEx(d.apply));
  return ex;
}
const EXDEF = {}; DAYS.forEach(d => exercisesOf(d).forEach(e => { if (!EXDEF[e.id]) EXDEF[e.id] = Object.assign({ firstDay: d.id }, e); }));
function lastRecord(exId) {
  let best = null;
  for (const [dayId, rec] of Object.entries(store.days)) {
    const r = rec.bpm && rec.bpm[exId]; if (!r) continue;
    if (!best || r.ts > best.ts) best = Object.assign({ dayId }, r);
  }
  return best;
}
function pendingReview(uptoIdx) {
  const ids = new Set(); DAYS.slice(0, uptoIdx).forEach(d => exercisesOf(d).forEach(e => ids.add(e.id)));
  const out = [];
  for (const id of ids) { const r = lastRecord(id); if (r && r.v < EXDEF[id].bpm[1]) out.push({ ex: EXDEF[id], r }); }
  return out.sort((a, b) => (a.r.v / a.ex.bpm[1]) - (b.r.v / b.ex.bpm[1]));
}
function recordBpm(dayId, exId, v) {
  const rec = store.days[dayId] || (store.days[dayId] = {});
  rec.bpm = rec.bpm || {}; rec.bpm[exId] = { v, at: todayStr(), ts: Date.now() }; rec.ts = Date.now();
  persist(dayId);
}
function setDone(dayId, done) {
  const rec = store.days[dayId] || (store.days[dayId] = {});
  rec.done = done; rec.at = done ? todayStr() : null; rec.ts = Date.now(); persist(dayId);
}
const nextIdx = () => { const i = DAYS.findIndex(d => !(store.days[d.id] && store.days[d.id].done)); return i < 0 ? DAYS.length - 1 : i; };

// ---------- Áudio ----------
const A = { ctx: null };
function ac() { if (!A.ctx) { A.ctx = new (window.AudioContext || window.webkitAudioContext)(); A.out = A.ctx.createGain(); A.out.gain.value = 0.8; A.out.connect(A.ctx.destination); } if (A.ctx.state === 'suspended') A.ctx.resume(); return A.ctx; }
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function blip(t, f, g, d = 0.05) { const c = A.ctx, o = c.createOscillator(), e = c.createGain(); o.frequency.value = f; o.type = 'square'; e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(e).connect(A.out); o.start(t); o.stop(t + d + 0.02); }
function noise(t, d, g, hp, out) { const c = A.ctx, b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; const e = c.createGain(); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(e).connect(out || A.out); s.start(t); }
function kick(t, out) { const c = A.ctx, o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.15); e.gain.setValueAtTime(0.9, t); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(e).connect(out || A.out); o.start(t); o.stop(t + 0.32); }
function pluck(t, m, dur, glide) {
  const c = A.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), e = c.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(hz(m), t);
  if (glide) for (const g of glide) o.frequency.linearRampToValueAtTime(hz(g.m), t + g.at);
  f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(700, t + Math.max(0.2, dur));
  e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(0.28, t + 0.005); e.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
  o.connect(f).connect(e).connect(looseBus()); o.start(t); o.stop(t + dur + 0.3);
}
function pad(t, ms, dur, out) {
  const c = A.ctx;
  ms.forEach((m, i) => { for (const det of [-6, 6]) { const o = c.createOscillator(), f = c.createBiquadFilter(), e = c.createGain(); o.type = i === 0 ? 'triangle' : 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det; f.type = 'lowpass'; f.frequency.value = i === 0 ? 400 : 1400; e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(i === 0 ? 0.12 : 0.035, t + 0.03); e.gain.setValueAtTime(i === 0 ? 0.1 : 0.03, t + dur - 0.08); e.gain.linearRampToValueAtTime(0.0001, t + dur); o.connect(f).connect(e).connect(out || A.out); o.start(t); o.stop(t + dur + 0.05); } });
}
const SUBN = (sub) => /sextina/.test(sub) ? 6 : /semicolcheia/.test(sub) ? 4 : /tercina/.test(sub) ? 3 : /semínima/.test(sub) ? 1 : 2;

// Metrônomo / acompanhamento: um agendador único
const MET = { on: false, bpm: 80, sub: 1, beats: 4, acc: true, vol: 80, next: 0, timer: null, mode: 'click', prog: null, bar: 0, b: 0, s: 0,
  tr: { on: false, ini: 60, alvo: 100, passo: 2, cada: 8 }, mute: { on: false, toca: 2, mudo: 2 }, burst: { on: false, norm: 2, rap: 2, mais: 15 }, countIn: true, pre: 0 };
try { const m = store.settings.met; if (m) { ['sub', 'beats', 'acc', 'vol', 'countIn'].forEach(k => { if (m[k] !== undefined) MET[k] = m[k]; }); if (m.tr) Object.assign(MET.tr, m.tr); if (m.mute) Object.assign(MET.mute, m.mute); if (m.burst) Object.assign(MET.burst, m.burst); if (m.bpm) MET.bpm = m.bpm; } } catch (e) { }
function saveMet() { store.settings.met = { bpm: MET.bpm, sub: MET.sub, beats: MET.beats, acc: MET.acc, vol: MET.vol, countIn: MET.countIn, tr: Object.assign({}, MET.tr), mute: Object.assign({}, MET.mute), burst: Object.assign({}, MET.burst) }; saveLocal(); clearTimeout(saveMet.t); saveMet.t = setTimeout(() => { store.settings.v = Date.now(); persist('settings'); }, 1500); }
const clampBpm = (v) => Math.max(30, Math.min(300, Math.round(+v) || 80));
function schedStart(mode, prog) {
  ac(); stopAll('met'); schedStop(); MET.mode = mode; MET.prog = prog || null; MET.on = true; MET.bar = 0; MET.b = 0; MET.s = 0; MET.pre = MET.countIn ? (mode === 'click' ? MET.beats : 4) : 0; MET.preN = MET.pre;
  if (mode === 'click' && MET.tr.on) MET.bpm = clampBpm(MET.tr.ini);
  A.out.gain.value = MET.vol / 100 * 1.2;
  MET.next = A.ctx.currentTime + 0.08; MET.timer = setInterval(sched, 25); renderMet();
}
function schedStop() { if (typeof pratFlush === "function") pratFlush(); if (MET.timer) clearInterval(MET.timer); MET.timer = null; MET.on = false; lightBeat(-1, false); renderMet(); document.querySelectorAll('[data-bt]').forEach(b => b.textContent = 'Tocar acompanhamento'); document.querySelectorAll('.prog').forEach(p => p.classList.remove('playing')); if (typeof improStop === 'function') improStop(); }
// Explosão de velocidade: alguns compassos mais rápidos alternados com compassos no andamento normal
const inBurst = () => MET.mode === 'click' && MET.burst.on && (MET.bar % (MET.burst.norm + MET.burst.rap)) >= MET.burst.norm;
const curBpm = () => Math.min(300, MET.bpm + (inBurst() ? MET.burst.mais : 0));
const isMuted = () => MET.mode === 'click' && MET.mute.on && (MET.bar % (MET.mute.toca + MET.mute.mudo)) >= MET.mute.toca;
function onBar() {
  if (MET.mode !== 'click' || !MET.tr.on) return;
  if (MET.bpm < MET.tr.alvo && MET.bar % MET.tr.cada === 0) {
    MET.bpm = Math.min(MET.tr.alvo, MET.bpm + MET.tr.passo);
    if (MET.bpm >= MET.tr.alvo) { const t = MET.next; blip(t + 0.001, 2093, 0.25, 0.08); }
    requestAnimationFrame(renderMet);
  }
}
function sched() {
  const c = A.ctx;
  while (MET.next < c.currentTime + 0.12) {
    if (MET.pre > 0) {
      const t = MET.next, n = MET.preN - MET.pre + 1, delay = Math.max(0, (t - c.currentTime) * 1000);
      blip(t, n === 1 ? 2349 : 1976, 0.42, 0.06); setTimeout(() => showCount(n, MET.preN), delay);
      if (MET.mode === 'band') { const key = MET.prog.join(','), bt = n - 1; setTimeout(() => improBeat(key, -1, bt), delay); }
      MET.pre--; MET.next += 60 / MET.bpm; continue;
    }
    const click = MET.mode === 'click', beats = click ? MET.beats : 4, subs = click ? MET.sub : 2;
    if (MET.s >= subs) { MET.s = 0; MET.b++; }
    if (MET.b >= beats) { MET.b = 0; MET.bar++; onBar(); }
    const b = MET.b, s = MET.s, t = MET.next, stepDur = 60 / curBpm() / subs, muted = isMuted();
    if (click) {
      if (!muted) { if (s === 0) blip(t, b === 0 && MET.acc ? 1760 : 1175, b === 0 && MET.acc ? 0.5 : 0.32); else blip(t, 880, 0.12, 0.03); }
    } else {
      const spb = 60 / MET.bpm;
      if (s === 0 && b === 0) { const ch = MET.prog[MET.bar % MET.prog.length]; try { pad(t, chordMidis(ch, 52), spb * 4); } catch (e) { } markChord(MET.bar % MET.prog.length); }
      if (s === 0 && (b === 0 || b === 2)) kick(t);
      if (s === 0 && (b === 1 || b === 3)) noise(t, 0.18, 0.35, 1200);
      noise(t, 0.04, 0.08, 7000);
    }
    if (s === 0) { const bb = b, mm = muted, delay = Math.max(0, (t - c.currentTime) * 1000); setTimeout(() => lightBeat(bb, mm), delay); if (!click) { const key = MET.prog.join(','), br = MET.bar; setTimeout(() => improBeat(key, br, bb), delay); } }
    MET.next += stepDur; MET.s++;
  }
}
function showCount(n, metTotal) {
  const ov = $('#countov'); if (!ov) return;
  ov.textContent = n; ov.classList.remove('go'); void ov.offsetWidth; ov.classList.add('go');
  if (metTotal) { const st = $('#metstat'); if (st) st.textContent = `Contagem ${n} de ${metTotal}`; }
}
function lightBeat(b, muted) {
  const box = $('#beats'); if (!box) return;
  const n = MET.mode === 'click' ? MET.beats : 4;
  if (box.children.length !== n) box.innerHTML = '<i></i>'.repeat(n);
  [...box.children].forEach((el, i) => { el.classList.toggle('on', i === b); el.classList.toggle('mu', !!muted && i === b); });
  renderStat();
}
function markChord(i) { requestAnimationFrame(() => document.querySelectorAll('.prog.playing span').forEach((el, j) => el.classList.toggle('on', j === i))); }

// Tocar tab com timbre de guitarra sintetizado
let tabStopAt = 0;
function playTab(evs, tuning, bpm, sub) {
  ac(); const t0 = A.ctx.currentTime + 0.08, slot = 60 / bpm / SUBN(sub), tm = TUNINGS[tuning].midi; let t = t0;
  for (const e of evs) {
    if (e.bar) continue;
    const parts = e.chord.map(n => ({ s: n.s, toks: n.f.match(/\d+|[hpbr\/~t]/g) || [] }));
    if (e.chord.length > 1) { e.chord.forEach(n => { const f = parseInt(n.f, 10); if (!isNaN(f)) pluck(t + 0.012 * (5 - n.s), tm[n.s] + f, slot * 1.8); }); t += slot; continue; }
    const { s, toks } = parts[0]; let i = 0;
    while (i < toks.length) {
      const f = +toks[i]; if (isNaN(f)) { i++; continue; }
      const glide = []; let j = i + 1, extra = 0;
      while (j < toks.length && /[br\/]/.test(toks[j]) && !isNaN(+toks[j + 1])) { glide.push({ m: tm[s] + (+toks[j + 1]), at: slot * (0.5 + extra) }); extra++; j += 2; }
      const vib = toks[j] === '~';
      pluck(t, tm[s] + f, slot * (1 + extra) + (vib ? slot * 2 : 0), glide);
      t += slot * (1 + extra) + (vib ? slot * 2 : 0);
      i = j; if (toks[i] === '~' || toks[i] === 't') i++;
      if (toks[i] === 'h' || toks[i] === 'p') i++;
    }
  }
  tabStopAt = t;
}
function drone(root, on) {
  ac();
  if (A.drone) { A.drone.forEach(o => { try { o.stop(); } catch (e) { } }); A.drone = null; }
  if (!on) return;
  const m = 40 + ((notePc(root) - 4 + 12) % 12), c = A.ctx;
  A.drone = [m, m + 7, m + 12].map((x, i) => { const o = c.createOscillator(), f = c.createBiquadFilter(), e = c.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(x); f.type = 'lowpass'; f.frequency.value = 600; e.gain.value = i === 0 ? 0.08 : 0.04; o.connect(f).connect(e).connect(A.out); o.start(); return o; });
}

// ---------- Braço da guitarra (SVG) ----------
function fretboard(notes, opts) {
  const { tuning, map, rootName, label = 'nota', fingers, voicing } = opts;
  const tm = TUNINGS[tuning].midi, rp = notePc(rootName), lab = cordaLabels(tuning);
  const fr = notes.map(n => n.f);
  const minF = voicing ? Math.min(...fr.filter(f => f > 0), 99) : Math.min(...fr), maxF = Math.max(...fr, 0);
  // acordes ficam compactos; braços de escala/exercício/música mostram sempre da casa 0 até pelo menos a 12 (ou até a casa mais alta usada)
  let start = voicing ? (maxF <= 4 ? 0 : Math.max(0, (minF === 99 ? 1 : minF) - 1)) : 0;
  const hi = voicing ? Math.max(maxF, start + 4) : Math.min(24, Math.max(12, maxF, opts.hi || 0));
  const FW = 58, SH = 30, X0 = start === 0 || voicing ? 58 : 40, Y0 = 26, n = hi - start, W = X0 + n * FW + 16, H = Y0 + SH * 5 + 44;
  const lx = (k) => voicing ? X0 + (k - start) * FW : X0 + fretX(k, hi, n * FW), sy = (s) => Y0 + (5 - s) * SH;
  let g = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagrama do braço" class="fb" data-tn="${tuning}" data-cap="${opts.capo || 0}" style="max-width:${Math.round(W * 1.8)}px">`;
  g += `<rect x="${X0}" y="${Y0 - 12}" width="${n * FW}" height="${SH * 5 + 24}" rx="3" class="wood"/>`;
  for (let k = start + 1; k <= hi; k++) {
    const cx = (lx(k - 1) + lx(k)) / 2, my = Y0 + SH * 2.5;
    if ([3, 5, 7, 9, 15, 17, 19, 21].includes(k)) g += `<circle cx="${cx}" cy="${my}" r="6" class="inlay"/>`;
    if (k === 12 || k === 24) g += `<circle cx="${cx}" cy="${Y0 + SH * 1.5}" r="6" class="inlay"/><circle cx="${cx}" cy="${Y0 + SH * 3.5}" r="6" class="inlay"/>`;
    if ([1, 3, 5, 7, 9, 12, 15, 17, 19, 21, 24].includes(k) || k === start + 1) g += `<text x="${cx}" y="${H - 8}" class="fnum">${k}</text>`;
  }
  for (let k = start; k <= hi; k++) g += `<line x1="${lx(k)}" x2="${lx(k)}" y1="${Y0 - 12}" y2="${Y0 + SH * 5 + 12}" class="${k === 0 ? 'nut' : 'fret'}"/>`;
  for (let s = 0; s < 6; s++) {
    g += `<line x1="${X0 - (start === 0 ? 30 : 0)}" x2="${lx(hi)}" y1="${sy(s)}" y2="${sy(s)}" class="str" stroke-width="${(0.8 + (5 - s) * 0.32).toFixed(2)}"/>`;
    g += `<text x="${start === 0 || voicing ? 12 : X0 - 22}" y="${sy(s) + 5}" class="sname">${lab[s]}</text>`;
  }
  if (voicing) voicing.forEach((f, s) => { if (f === 'x') g += `<text x="${X0 - 18}" y="${sy(s) + 5}" class="mute">×</text>`; });
  for (const nt of notes) {
    const cx = nt.f === 0 ? X0 - 18 : (lx(nt.f - 1) + lx(nt.f)) / 2, cy = sy(nt.s);
    const pc = nt.midi % 12, info = map[pc] || { nome: SHARP[pc], grau: '?' };
    const isRoot = !opts.noRoot && pc === rp;
    const txt = label === 'grau' ? info.grau : label === 'dedo' ? (fingers && fingers.get(nt) !== undefined ? (fingers.get(nt) === 0 ? 'o' : fingers.get(nt)) : '') : info.nome;
    g += `<g data-k="${nt.s}:${nt.f}" class="dot${isRoot ? ' root' : ' ' + degCls(info.grau)}${opts.dim && opts.dim(nt) ? ' dim' : ''}"><circle cx="${cx}" cy="${cy}" r="12.5"/><text x="${cx}" y="${cy + 4.5}">${esc(txt)}</text></g>`;
  }
  return g + '</svg>';
}

// ---------- Componentes ----------
function tabBlock(evs, tuning, bpm, sub, alvo, opt) {
  opt = opt || {};
  const id = 'p' + Math.random().toString(36).slice(2, 8);
  const ctx = opt.root ? { root: opt.root, map: degreeMap(opt.root, degsFor(opt.esc)) } : null;
  return playerHtml(id, evs, tuning, { bpm, alvo: alvo || bpm, sub, pick: opt.pick, ctx, ex: opt.ex, day: opt.day, blk: opt.blk, prog: opt.prog });
}
const TABS = {};
function bpmSt(exId, alvo) {
  const r = lastRecord(exId);
  return r ? (r.v >= alvo ? `<span class="ok">Alvo atingido: ${r.v} BPM (${fmtDate(r.at)})</span>` : `<span class="below">Último: ${r.v} BPM em ${fmtDate(r.at)}, faltam ${alvo - r.v}</span>`) : '<span class="muted">Sem registro ainda</span>';
}
function bpmRow(ex, dayId) {
  const mine = store.days[dayId] && store.days[dayId].bpm && store.days[dayId].bpm[ex.id];
  return `<div class="bpm" data-ex="${esc(ex.id)}" data-alvo="${ex.bpm[1]}"><div class="bpmnums"><span class="bpmrange"><b>${ex.bpm[0]}</b> → <b>${ex.bpm[1]}</b> BPM · ${esc(ex.sub)}</span><span class="muted small">O Play registra sozinho o BPM em que você fez 3 voltas limpas seguidas.</span></div>
  <form class="rec" data-rec="${esc(ex.id)}" data-day="${dayId}"><label>BPM alcançado <input type="number" inputmode="numeric" min="20" max="320" value="${mine ? mine.v : ''}" required></label><button>Registrar à mão</button></form><div class="st">${bpmSt(ex.id, ex.bpm[1])}</div></div>`;
}
// Registro automático pela escada do player: guarda o maior BPM do dia com 3 voltas limpas e atualiza a tela sem recarregar
function ladRecord(P, v) {
  if (!P.ex || !P.day) return;
  const r = store.days[P.day] && store.days[P.day].bpm && store.days[P.day].bpm[P.ex];
  if (!r || v > r.v) recordBpm(P.day, P.ex, v);
  document.querySelectorAll('.bpm[data-ex]').forEach(el => { if (el.dataset.ex !== P.ex) return; const f = el.querySelector('form.rec'); if (f && f.dataset.day === P.day) f.querySelector('input').value = Math.max(v, r ? r.v : 0); el.querySelector('.st').innerHTML = bpmSt(P.ex, +el.dataset.alvo || P.alvo); });
}
function srcLinks(keys) { return keys.filter(k => SRC[k]).map(k => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a>`).join(' · '); }
function scaleOf(e) { return degsFor(e); }

// ---------- Páginas ----------
function blockMinutes(rev) { const base = rev ? { warm: 6, main: 8, apply: 6, rev: 7, teoria: 4, impro: 9 } : { warm: 7, main: 10, apply: 8, teoria: 5, impro: 10 }; const f = store.settings.min / 40; return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, Math.max(2, Math.round(v * f))])); }

// ---------- Tom (transposição por exercício) ----------
function tomGet(dayId, blk) { const r = store.days[dayId]; return (r && r.tom && r.tom[blk]) || null; }
function tomSet(dayId, blk, v) {
  const rec = store.days[dayId] || (store.days[dayId] = {});
  rec.tom = rec.tom || {};
  if (v) rec.tom[blk] = v; else delete rec.tom[blk];
  rec.ts = Date.now(); persist(dayId);
}
// Junta a mudança ao que já está salvo (null apaga o campo)
function tomPatch(dayId, blk, p) {
  const cur = Object.assign({}, tomGet(dayId, blk) || {}, p);
  Object.keys(cur).forEach(k => { if (cur[k] === null || cur[k] === undefined) delete cur[k]; });
  tomSet(dayId, blk, Object.keys(cur).length ? cur : null);
}
// Afinação da guitarra (Ajustes) e afinação de cada bloco
function syncAfin() { setCustomTuning(store.settings.afinCustom); }
function userAfin() { const k = store.settings.afin; return afinExiste(k) ? k : 'std'; }
// Afinação única (padrão): todo exercício na afinação da guitarra; trocar em qualquer menu troca todos.
// Com "seguir cada exercício", Drop/Open pedem a afinação do exercício na altura da guitarra (afinAuto).
const afinFixa = () => store.settings.afinFixa !== false;
const afinPara = (k0) => afinFixa() ? userAfin() : afinAuto(k0, userAfin());
function blkAfin(st, k0) { return !afinFixa() && st && afinExiste(st.af) ? st.af : afinPara(k0); }
// Apaga as escolhas de afinação feitas por exercício (a afinação passa a ser uma só)
function clearAfOverrides() {
  for (const [id, rec] of Object.entries(store.days)) {
    if (!rec || !rec.tom) continue; let ch = false;
    for (const [b, v] of Object.entries(rec.tom)) if (v && v.af) { delete v.af; ch = true; if (!Object.keys(v).length) delete rec.tom[b]; }
    if (ch) { rec.ts = Date.now(); persist(id); }
  }
}
// Bloco escrito como tab (aquecimento, técnica, lick): adapta à afinação e desloca as casas para o tom escolhido
function tomTab(dayId, blk, origRoot, escala, tab, k0 = 'std') {
  const st = tomGet(dayId, blk) || {}, k1 = blkAfin(st, k0), raw = parseTab(tab);
  const ad = adaptTab(raw, k0, k1) || { evs: raw, moved: 0, d: 0, falhou: true };
  const base = { blk, kind: 'tab', k0, tuning: ad.falhou ? k0 : k1, U: userAfin(), auto: !afinExiste(st.af), af: st.af || '', d: ad.d, moved: ad.moved, falhou: ad.falhou };
  if (!escala) return Object.assign(base, { noKey: true, evs: ad.evs });
  const degs = degsFor(escala), opc = mod12(notePc(origRoot) + ad.d), root0 = rootFor(origRoot, opc, degs), pc = st.pc != null ? st.pc : opc;
  const root = rootFor(origRoot, pc, degs), evs0 = ad.evs;
  const pos = tabShiftOptions(evs0, opc, pc), lo0 = Math.min(...tabFrets(evs0, false));
  let i = st.lo != null ? pos.findIndex(o => o.lo === st.lo) : -1;
  if (i < 0) i = nearestIdx(pos, lo0);
  const k = pos[i].k;
  return Object.assign(base, { origRoot, root0, root, pc, opc, degs, k, evs: shiftTab(evs0, k), pos, posIdx: i, swap: true, openFret: k > 0 && tabFrets(evs0, true).includes(0) });
}
// Diagrama de escala/arpejo: o mesmo desenho na afinação do bloco; no tom novo, em cada região onde cabe
function diagIn(g) {
  const k0 = g.tuning || 'std', k1 = afinPara(k0), d = afinDelta(k0, k1);
  return Object.assign({}, g, { tuning: k1, root: rootFor(g.root, mod12(notePc(g.root) + d), degsFor(g.esc)) });
}
function tomDiag(dayId, blk, g) {
  const st = tomGet(dayId, blk) || {}, k0 = g.tuning || 'std', k1 = blkAfin(st, k0), d = afinDelta(k0, k1);
  const degs = degsFor(g.esc), opc = mod12(notePc(g.root) + d), root0 = rootFor(g.root, opc, degs), pc = st.pc != null ? st.pc : opc;
  const g0 = Object.assign({}, g, { root: root0, tuning: k1 }), root = rootFor(g.root, pc, degs);
  const os = g.type === 'map' ? { lo: g.lo, hi: g.hi } : fretSpan(resolveDiag(g0, k1).notes);
  let pos = diagPositions(g0, k1, root), i = -1;
  if (st.lo != null) i = pos.findIndex(p => p.lo === st.lo);
  if (i < 0 && pc === opc) {
    i = pos.findIndex(p => p.lo === os.lo && p.hi === os.hi);
    if (i < 0) { pos = [...pos, { lo: os.lo, hi: os.hi, diag: g0 }].sort((x, y) => x.lo - y.lo); i = pos.findIndex(p => p.diag === g0); }
    else pos[i] = Object.assign({}, pos[i], { diag: g0 });
  }
  if (i < 0 && pos.length) i = nearestIdx(pos, os.lo);
  const diag = i >= 0 ? pos[i].diag : Object.assign({}, g0, { root });
  return { blk, kind: 'diag', k0, tuning: k1, U: userAfin(), auto: !afinExiste(st.af), af: st.af || '', d, moved: 0, origRoot: g.root, root0, root, pc, opc, degs, diag, pos, posIdx: i };
}
// Acordes: mesmas casas quando a afinação só muda de altura; senão, digitações novas parecidas com as originais
function chordsIn(mm, k1) {
  const k0 = mm.afin, d = afinDelta(k0, k1), uni = uniformDiff(tMidi(k0), tMidi(k1)) !== null, cx = chordsCtx(mm.nomes);
  const root0 = rootFor(cx.root, mod12(notePc(cx.root) + d), cx.degs), src = mm.nomes.map(n => findVoicing(k0, n));
  const names = mm.nomes.map(n => d ? transChord(n, cx.root, root0) : n);
  const vs = uni ? src : names.map((n, j) => genVoicing(n, k1, voiRef(src[j], k0, d)));
  if (vs.some(v => !v)) return null;
  return { k0, tuning: k1, d, cx, root0, names, vs, moved: vs.filter((v, j) => v.join() !== src[j].join()).length };
}
function tomChords(dayId, mm) {
  const st = tomGet(dayId, 'main') || {}, k1 = blkAfin(st, mm.afin);
  let r = chordsIn(mm, k1), falhou = false;
  if (!r) { r = chordsIn(mm, mm.afin); falhou = true; }
  const opc = mod12(notePc(r.cx.root) + r.d), pc = st.pc != null ? st.pc : opc, root = rootFor(r.cx.root, pc, r.cx.degs);
  const all = r.vs.flat().filter(f => f !== 'x'), pos = shiftOptions(Math.min(...all), Math.max(...all), opc, pc);
  const base = { blk: 'main', kind: 'chords', k0: mm.afin, tuning: r.tuning, U: userAfin(), auto: !afinExiste(st.af), af: st.af || '', d: r.d, moved: r.moved, falhou, origRoot: r.cx.root, root0: r.root0, root, pc, opc, degs: r.cx.degs };
  if (!pos.length) { // o bloco todo não cabe deslocado: digitações novas direto no tom escolhido
    const dk = mod12(pc - opc) > 6 ? mod12(pc - opc) - 12 : mod12(pc - opc), names = r.names.map(n => transChord(n, r.root0, root));
    return Object.assign(base, { k: 0, pos: [], posIdx: -1, chords: names.map((n, j) => ({ nome: n, frets: genVoicing(n, r.tuning, voiRef(r.vs[j], r.tuning, dk)) })) });
  }
  let i = st.lo != null ? pos.findIndex(o => o.lo === st.lo) : -1;
  if (i < 0) i = nearestIdx(pos, Math.min(...all));
  const k = pos[i].k;
  return Object.assign(base, { k, pos, posIdx: i, openFret: k > 0 && all.includes(0),
    chords: r.names.map((n, j) => ({ nome: k ? transChord(n, r.root0, root) : n, frets: shiftVoicing(r.vs[j], k) })) });
}
// Improviso: a base acompanha a altura em que as formas do dia soam na sua guitarra
function tomImpro(dayId, im) {
  const st = tomGet(dayId, 'impro') || {}, c = parseChord(im.tom), degs = degsFor(im.esc), U = userAfin(), d = afinDelta('std', U);
  const opc = mod12(notePc(c.root) + d), root0 = rootFor(c.root, opc, degs), pc = st.pc != null ? st.pc : opc, root = rootFor(c.root, pc, degs);
  const t = { blk: 'impro', kind: 'impro', k0: 'std', tuning: U, U, d, origRoot: c.root, root0, root, pc, opc, im };
  if (root !== c.root) t.im = Object.assign({}, im, { tom: transChord(im.tom, c.root, root), prog: im.prog.map(x => transChord(x, c.root, root)) });
  return t;
}
const posLabel = (p) => `casas ${p.lo}–${p.hi}`;
function afinNote(t) {
  if (!t.tuning) return '';
  const p = [], T = (k) => esc(afNm(k));
  if (t.falhou) p.push(`Este exercício não cabe na afinação escolhida; mostrando na afinação em que foi escrito (${esc(TUNINGS[t.k0].nome)}).`);
  else if (t.kind === 'impro') { if (t.d) p.push(`Sua guitarra está em ${T(t.U)}: as formas do dia soam ${deltaTxt(t.d)} do escrito, então a base vem em ${esc(nomeNota(t.root0))}.`); }
  else {
    if (t.tuning !== t.U) { const mud = afinMudancas(t.U, t.tuning); if (mud.length) p.push(`${t.auto ? 'Este exercício pede' : 'Você escolheu'} <b>${esc(TUNINGS[t.tuning].nome)}</b>. Partindo da sua afinação (${T(t.U)}): ${mud.map(m => `${6 - m.s}ª corda ${esc(m.de)} → ${esc(m.para)} (${m.d < 0 ? 'desce' : 'sobe'} ${semiTxt(m.d)})`).join('; ')}.`); }
    if (t.tuning !== t.k0) {
      if (t.moved) p.push(t.kind === 'chords' ? `Digitações refeitas para ${T(t.tuning)} (as originais são de ${T(t.k0)})${t.d ? `; tudo soa ${deltaTxt(t.d)} do escrito` : ''}.` : `Tab refeita para ${T(t.tuning)}: ${t.moved} nota${t.moved > 1 ? 's mudaram' : ' mudou'} de casa ou de corda${t.d ? `; tudo soa ${deltaTxt(t.d)} do escrito` : ' e o som fica igual'}.`);
      else if (t.d) p.push(`Mesmas casas do original (escrito em ${T(t.k0)}); em ${T(t.tuning)} tudo soa ${deltaTxt(t.d)}${t.root0 ? `, em ${esc(nomeNota(t.root0))}` : ''}.`);
    }
  }
  return p.join(' ');
}
function tomNote(t) {
  const p = [], a = afinNote(t);
  if (a) p.push(a);
  if (t.pc != null && t.pc !== t.opc) p.push(`Transposto de ${esc(nomeNota(t.root0))} para <b>${esc(nomeNota(t.root))}</b>.`);
  if (t.k) p.push(`Tudo ${Math.abs(t.k)} casa${Math.abs(t.k) > 1 ? 's' : ''} ${t.k > 0 ? 'acima' : 'abaixo'} ${t.tuning !== t.k0 ? 'da versão na sua afinação' : 'do original'}.`);
  if (t.openFret) p.push(t.kind === 'chords' ? `As cordas soltas viraram notas presas na casa ${t.k}. Atalho: com capotraste na casa ${t.k}, as formas originais soam neste tom (<a href="${SRC.capo[1]}" target="_blank" rel="noopener">capotraste</a>).` : `As cordas soltas do original agora são presas na casa ${t.k}.`);
  if (t.swap && t.root && t.root !== t.origRoot) p.push(`A dica cita as notas como foram escritas; troque assim: ${noteSwap(t.origRoot, t.root, t.degs).map(([x, y]) => `${esc(x)} → ${esc(y)}`).join(', ')}.`);
  return p.length ? `<p class="tomnote">${p.join(' ')}</p>` : '';
}
function afinOpts(sel, extra) {
  return extra + AFIN_GRUPOS.map(([g, nm]) => `<optgroup label="${esc(nm)}">${Object.entries(TUNINGS).filter(([, x]) => x.g === g).map(([k, x]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${esc(x.nome)}</option>`).join('')}</optgroup>`).join('') + (TUNINGS.custom ? `<optgroup label="Personalizada"><option value="custom"${sel === 'custom' ? ' selected' : ''}>${esc(TUNINGS.custom.nome)}</option></optgroup>` : '');
}
function afinSel(t, dayId) {
  const fixa = afinFixa(), ak = afinAuto(t.k0, t.U);
  return `<label class="tomsel afsel"><span>Afinação (vale para todos)</span><select data-tomaf="${t.blk}" data-day="${dayId}">${afinOpts(fixa ? t.U : '', `<option value="auto"${fixa ? '' : ' selected'}>Seguir cada exercício${ak !== t.U ? ` (este pede ${esc(afNm(ak))})` : ''}</option>`)}</select></label>`;
}
const CYC_ORDER = (start) => [...Array(12).keys()].map(i => mod12(start + 5 * i));
function tomBar(t, dayId, cycOk) {
  let h = '<div class="tombar">';
  if (!t.noKey) h += `<label class="tomsel"><span>Tom</span><select data-tom="${t.blk}" data-day="${dayId}" data-opc="${t.opc}">${PC_LABEL.map((l, pc) => `<option value="${pc}"${pc === t.pc ? ' selected' : ''}>${l}${pc === t.opc ? (t.d ? ' · original na sua afinação' : ' · original') : ''}</option>`).join('')}</select></label>`;
  if (t.kind !== 'impro') h += afinSel(t, dayId);
  if (t.pos && t.pos.length > 1) h += `<div class="tompos" role="group" aria-label="Região do braço"><span>Região do braço</span><div class="lblrow">${t.pos.map((p, i) => `<button class="seg${i === t.posIdx ? ' on' : ''}" data-tompos="${t.blk}" data-day="${dayId}" data-pc="${t.pc}" data-lo="${p.lo}" aria-pressed="${i === t.posIdx}">${posLabel(p)}</button>`).join('')}</div></div>`;
  else if (t.pos && t.pos.length === 1) h += `<span class="muted small">${t.pos[0].hi - t.pos[0].lo >= 11 ? 'Braço inteiro, ' + posLabel(t.pos[0]) : posLabel(t.pos[0]) + ': a única região em que cabe num braço de 22 casas'}</span>`;
  if (cycOk && !t.noKey) {
    const cy = tomCyc(dayId, t.blk), nx = mod12(t.pc + 5);
    h += `<label class="inline small tomcyc"><input type="checkbox" data-tomcyc="${t.blk}" data-day="${dayId}" data-pc="${t.pc}"${cy ? ' checked' : ''}> Ciclo de quartas automático</label>`;
    if (cy) h += `<span class="muted small">tom ${CYC_ORDER(cy.start).indexOf(t.pc) + 1} de 12 · próximo: ${PC_LABEL[nx].split(' (')[0]}</span>`;
  }
  return h + '</div>' + tomNote(t);
}
function tomCyc(dayId, blk) { const r = store.days[dayId]; return r && r.cyc && r.cyc[blk] || null; }
function tomCycSet(dayId, blk, v) { const rec = store.days[dayId] || (store.days[dayId] = {}); rec.cyc = rec.cyc || {}; if (v) rec.cyc[blk] = v; else delete rec.cyc[blk]; rec.ts = Date.now(); persist(dayId); }
// Atualiza só o cabeçalho e os blocos pedidos (não para timer nem sessão guiada)
function refreshDay(keys) {
  const i = DAYS.findIndex(d => d.id === (location.hash.slice(1) || DAYS[nextIdx()].id)), idx = i >= 0 ? i : nextIdx();
  const pts = viewDay(idx, true);
  if (PL_CUR && PL_CUR.root && (!keys || keys.some(k => PL_CUR.root.closest('#b-' + k)))) plStop(PL_CUR);
  const hd = $('.dayhead'); if (hd) hd.outerHTML = pts.head;
  pts.blocks.forEach(([k], j) => { if (keys && !keys.includes(k)) return; const el = $(`#b-${k} .body`); if (el) el.innerHTML = pts.bodies[j]; });
  renderSesBtn();
}
// Fim de uma volta do player: sobe uma quarta e continua tocando com as mesmas opções
function tomCycleNext(P, tNext, mode) {
  if (!P.blk || !P.day || !tomCyc(P.day, P.blk)) return false;
  const old = P.root, sel = old && old.closest('.block') && old.closest('.block').querySelector(`[data-tom="${P.blk}"]`);
  if (!sel) return false;
  const opts = {}; old.querySelectorAll('input[type=checkbox]').forEach(c => { opts[Object.keys(c.dataset)[0]] = c.checked; });
  const bpm = old.querySelector('[data-pbpm]').value;
  P.playing = false; cancelAnimationFrame(P.raf); if (P.bus) try { P.bus.gain.setTargetAtTime(0, Math.max(A.ctx.currentTime, (tNext || 0) - 0.02), 0.015); } catch (e) { }
  const opc = +sel.dataset.opc, pc = mod12(+sel.value + 5);
  tomPatch(P.day, P.blk, { pc: pc === opc ? null : pc, lo: null });
  refreshDay([P.blk]);
  const nr = $(`#b-${P.blk} [data-pl]`), NP = nr && PL[nr.dataset.pl]; if (!NP) return true;
  nr.querySelectorAll('input[type=checkbox]').forEach(c => { const k = Object.keys(c.dataset)[0]; if (k in opts) c.checked = opts[k]; });
  const bs = nr.querySelector('[data-pbpm]'); if ([...bs.options].some(o => o.value === bpm)) bs.value = bpm;
  NP.lad = P.lad; NP.alvo = P.alvo;
  plPlay(NP, mode || true, tNext); if (typeof ladShow === 'function') ladShow(NP);
  return true;
}
// Resumo "o que é e para que serve" (o mesmo tema aparece completo só uma vez por dia)
function resumoHtml(r, seen, n, extra) {
  if (!r) return extra ? `<aside class="resumo">${extra}</aside>` : '';
  if (seen.has(r)) return `<aside class="resumo curto"><p><b>Resumo:</b> ${esc(r.t)}, explicado no bloco ${seen.get(r)} acima.</p>${extra || ''}</aside>`;
  seen.set(r, n);
  return `<aside class="resumo"><h4>Resumo: ${esc(r.t)}</h4><p><b>O que é.</b> ${esc(r.o)}</p><p><b>Para que serve.</b> ${esc(r.a)}</p>${extra || ''}<p class="src">Fontes: ${srcLinks(r.src)}</p></aside>`;
}
const TEC_ANCHOR = { bend: 'bend', vibrato: 'vibrato', legato: 'legato', slide: 'slide', tap: 'tapping', palm: 'palmmute' };
function tecsHtml(tab) {
  const ts = tabTecs(tab); if (!ts.length) return '';
  return `<p><b>Técnicas neste trecho.</b> ${ts.map(([, key, nome, desc]) => `<a href="#tec-${TEC_ANCHOR[key || 'slide']}">${nome}</a> (${esc(desc)})`).join('; ')}.</p>`;
}
function mainResumo(d) {
  const mm = d.main;
  if (mm.kind === 'scale') return resumoEsc(mm.diag.esc);
  if (mm.kind === 'tech') return RESUMO.tec[WARM_TEC[mm.warm]];
  if (mm.kind === 'chords') return mm.afin === 'dropD' ? RESUMO.acordes.dropD : mm.afin === 'openD5' ? RESUMO.acordes.openD5 : mm.nomes.every(n => /5$/.test(n)) ? RESUMO.acordes.power : RESUMO.acordes.sus;
  if (mm.kind === 'quiz') return ['campo', 'grau', 'funcao'].includes(mm.quiz.tipo) ? RESUMO.quiz.campo : RESUMO.quiz.tom;
  if (mm.kind === 'ear') return mm.ear.mode === 'int' ? RESUMO.ear.int : RESUMO.ear.riff;
  return null;
}

function viewDay(idx, parts) {
  const d = DAYS[idx], m = MODS[d.mod - 1], rec = store.days[d.id] || {}, afin = store.settings.afin, mins = blockMinutes(d.revisao);
  const seen = new Map(), tz = {};
  const blocks = [];
  // 1 aquecimento
  const wid = dayWarm(d), w = WARM[wid], wex = warmEx(wid, d.sem);
  const tw = tomTab(d.id, 'warm', w.esc && w.esc[0], w.esc && w.esc[1], w.tab); if (!tw.noKey) tz.warm = tw;
  blocks.push(['warm', 'Aquecimento e técnica', mins.warm, () => `${tomBar(tw, d.id, true)}<h3>${esc(wex.nome)}</h3><p>${linkTec(esc(w.dica))}</p>${tabBlock(tw.evs, tw.tuning, wex.bpm[0], wex.sub, wex.bpm[1], { pick: w.pick, root: tw.root, esc: w.esc && w.esc[1], ex: wex.id, day: d.id, blk: 'warm' })}${bpmRow(wex, d.id)}<p class="src">Fonte: ${srcLinks(w.src)}</p>${resumoHtml(RESUMO.tec[WARM_TEC[wid]], seen, 1)}`]);
  // 2 principal
  const mm = d.main;
  const mw = mm.kind === 'tech' && WARM[mm.warm];
  const tm = mm.kind === 'scale' ? tomDiag(d.id, 'main', mm.diag) : mw ? tomTab(d.id, 'main', mw.esc && mw.esc[0], mw.esc && mw.esc[1], mw.tab) : mm.kind === 'chords' ? tomChords(d.id, mm) : null;
  if (tm && !tm.noKey) tz.main = tm;
  blocks.push(['main', mainTitle(d), mins.main, () => mainBody(d, afin, tm) + resumoHtml(mainResumo(d), seen, 2)]);
  // 3 aplicação
  if (d.apply) {
    const l = LICKS[d.apply], lex = lickEx(d.apply), tl = tz.apply = tomTab(d.id, 'apply', l.tom, l.esc, l.tab, l.afin || 'std');
    blocks.push(['apply', 'Aplicação musical', mins.apply, () => `${tomBar(tl, d.id, true)}<h3>${esc(l.nome)}</h3><p class="muted">${esc(nomeNota(tl.root))}, ${esc(escNome(l.esc))}${l.acordes ? ' · acordes ' + l.acordes.map(c => tl.root !== l.tom ? transChord(c, l.tom, tl.root) : c).join(' – ') : ''}</p><p>${linkTec(esc(l.dica))}</p>${aplicHtml(d.apply)}${tabBlock(tl.evs, tl.tuning, l.bpm[0], l.sub, l.bpm[1], { root: tl.root, esc: l.esc, ex: lex.id, day: d.id, blk: 'apply' })}${bpmRow(lex, d.id)}<p class="legend">h = hammer-on · p = pull-off · b = bend até a casa indicada · r = solta o bend · / = slide · ~ = vibrato · t = tapping · PM = palm mute · [ ] = notas juntas. <a href="#tecnicas">Ver todas as técnicas animadas</a></p>${resumoHtml(resumoEsc(l.esc), seen, 3, tecsHtml(l.tab))}`]);
  }
  else blocks.push(['apply', 'Aplicação musical', mins.apply, () => {
    if (mm.kind !== 'ear') return '<p>Hoje a aplicação é o próprio exercício acima.</p>';
    if (mm.ear.mode === 'int') { const ex = intEx(d), tn = userAfin(); return `<p>Depois do treino de ouvido, toque cada intervalo do dia na guitarra a partir de 3 notas diferentes (6ª corda, casas 3, 5 e 8): primeiro a nota grave, depois a do intervalo. Cante antes de tocar.</p>${tabBlock(intEvs(mm.ear.set, tn), tn, ex.bpm[0], ex.sub, ex.bpm[1], { ex: ex.id, day: d.id, blk: 'apply' })}${bpmRow(ex, d.id)}${intMusHtml(mm.ear.set)}`; }
    const ex = riffEx(d), rr = riffRun(mm.ear.id);
    return `<p>Depois de tirar o riff de ouvido, toque-o a partir de 3 notas diferentes (o mesmo desenho 2 e 5 casas acima).</p><details class="later"><summary>Abrir depois do treino de ouvido (mostra a tab)</summary>${tabBlock(rr.evs, rr.tuning, ex.bpm[0], ex.sub, ex.bpm[1], { ex: ex.id, day: d.id, blk: 'apply' })}${bpmRow(ex, d.id)}${aplicHtml(mm.ear.id)}</details>`;
  }]);
  // revisão automática
  if (d.revisao) {
    const pend = pendingReview(idx).slice(0, 6);
    blocks.push(['rev', 'Revisão automática da semana', mins.rev, () => pend.length ? `<p>Exercícios das semanas anteriores que ficaram abaixo do BPM alvo no último registro (os mais distantes do alvo primeiro):</p>${pend.map(p => `<div class="revitem"><h3>${esc(p.ex.nome)}</h3><p class="muted">Visto pela primeira vez em <a href="#${p.ex.firstDay}">${p.ex.firstDay.replace('s', 'semana ').replace('d', ', dia ')}</a></p>${exPlayer(p.ex, d.id)}${bpmRow(p.ex, d.id)}</div>`).join('')}` : `<p>Nada abaixo do alvo até aqui. Use este tempo para tocar o lick da semana no BPM alvo 3 vezes seguidas sem erro.</p>`]);
  }
  // 4 teoria
  const th = T[d.teoria];
  blocks.push(['teoria', 'Teoria rápida', mins.teoria, () => `<h3>${esc(th[0])}</h3><p>${linkTec(esc(th[1]))}</p><p class="src">Fonte: ${srcLinks(th[2])}</p>`]);
  // 5 improviso
  const ti = tz.impro = tomImpro(d.id, d.impro), im = ti.im, q = encodeURIComponent(`${im.estilo} backing track ${im.tom} ${im.bpm} bpm`);
  const nImpro = blocks.length + 1;
  blocks.push(['impro', 'Improviso sobre base', mins.impro, () => `${tomBar(ti, d.id)}<div class="irow"><div class="impro"><div class="kv"><span>Tom</span><b>${esc(im.tom)}</b></div><div class="kv"><span>Escala</span><b>${esc(escNome(im.esc))}</b></div><div class="kv"><span>BPM</span><b>${im.bpm}</b></div><div class="kv"><span>Estilo</span><b>${esc(im.estilo)}</b></div></div>
    <button class="primary" data-bt="${esc(im.prog.join(','))}" data-bpm="${im.bpm}">Tocar acompanhamento</button><a class="btnlink" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener" title="Busca no YouTube; escolha uma faixa no mesmo tom e BPM">Backing track no YouTube</a></div>
    ${d.tarefa ? `<p class="task"><b>Tarefa:</b> ${esc(d.tarefa)}</p>` : `<p>Um acorde por compasso, em loop. Use a escala do dia; termine frases em notas do acorde que está soando.</p>`}
    ${improMapHtml(ti)}${improExamplesHtml(ti)}${IMP_COMO(ti)}${resumoHtml(RESUMO.impro, seen, nImpro)}${resumoHtml(resumoEsc(im.esc), seen, nImpro)}`]);

  // corpo dos blocos (em ordem, para o resumo saber o que já apareceu)
  const bodies = blocks.map(b => b[3]());
  // Tom do dia: aplica o mesmo intervalo a todos os exercícios
  const ref = tz.main || tz.apply || tz.impro;
  const ivs = Object.values(tz).map(t => mod12(t.pc - t.opc)), same = ivs.every(v => v === ivs[0]);
  const anyTom = rec.tom && Object.keys(rec.tom).length;
  const dsel = !anyTom ? '' : same ? String(mod12(ref.opc + ivs[0])) : 'mix';
  const blks = Object.entries(tz).map(([k, t]) => k + ':' + t.opc).join(',');
  const tomDay = `<label class="tomday"><span>Tom do dia</span><select data-tomday="${d.id}" data-ref="${ref.opc}" data-blks="${blks}"><option value=""${dsel === '' ? ' selected' : ''}>Original (${esc(PC_LABEL[ref.opc])})</option>${dsel === 'mix' ? '<option value="mix" selected disabled>Cada exercício num tom</option>' : ''}${PC_LABEL.map((l, pc) => `<option value="${pc}"${dsel === String(pc) ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;

  const head = `<section class="dayhead band"><div class="crumbs"><a href="#plano">Módulo ${m.n}: ${esc(m.nome)}</a><span>Semana ${d.sem} de ${PLAN.weeks.length} · Dia ${d.dia} de 5</span></div>
  <h1>${esc(d.titulo)}</h1><p class="sub">${esc(d.semTitulo)} · ${Object.values(mins).reduce((a, b) => a + b, 0)} min${d.revisao ? ' · dia de revisão' : ''}${ref.root !== ref.origRoot ? ` · <b class="tomtag">tocando em ${esc(nomeNota(ref.root))}</b>` : ''} · guitarra em <a href="#ajustes">${esc(afNm(userAfin()))}</a></p>
  <div class="daynav"><button class="primary" data-ses="">Iniciar sessão guiada</button><button class="ghost" data-go="${idx - 1}" ${idx === 0 ? 'disabled' : ''}>Dia anterior</button><button class="ghost" data-go="${nextIdx()}">Estudo de hoje</button><button class="ghost" data-go="${idx + 1}" ${idx === DAYS.length - 1 ? 'disabled' : ''}>Próximo dia</button>
  <button class="done ${rec.done ? 'is' : ''}" data-done="${d.id}">${rec.done ? 'Feito em ' + fmtDate(rec.at) + ' (desfazer)' : 'Marcar dia como feito'}</button></div>${tomDay}</section>`;
  if (parts) return { head, blocks, bodies };
  let h = head;
  // blocos: faixa colorida por tipo, navegação por abas e opção de ver um bloco por vez (padrão) ou a página inteira
  if (DVIEW.day !== d.id) { DVIEW.day = d.id; const ps = store.days[d.id] && store.days[d.id].pos; DVIEW.i = ps ? (ps.view !== undefined ? ps.view : ps.i || 0) : 0; } // abre no bloco em que você parou
  const mode = dview(), cur = Math.min(DVIEW.i, blocks.length - 1);
  h += `<nav class="bnav" aria-label="Blocos do dia"><div class="bchips">${blocks.map(([k, t, mn], i) => `<button class="bchip${i === cur ? ' on' : ''}" data-bsel="${i}" style="--bc:${BCOL[k]}"><span class="bn">${i + 1}</span><span class="bt">${esc(t)}</span><small>${mn} min</small></button>`).join('')}</div>
  <div class="bmode" role="group" aria-label="Como mostrar os blocos"><button class="seg${mode === 'tabs' ? ' on' : ''}" data-dview="tabs">Um bloco por vez</button><button class="seg${mode === 'all' ? ' on' : ''}" data-dview="all">Página inteira</button></div></nav>`;
  h += `<section class="blocks band mode-${mode}">${blocks.map(([k, t, mn], i) => `<article class="block${i === cur ? ' cur' : ''}" id="b-${k}" data-bi="${i}" style="--bc:${BCOL[k]}"><header class="bband"><span class="bn">${i + 1}</span><h2>${esc(t)}</h2>${k === 'impro' ? `<span class="mins">${mn} min</span><button class="timer" data-timer="${mn}" data-bk="${k}">Iniciar ${mn}:00</button>` : `<span class="mins" data-timer="${mn}">${mn} min</span>`}</header><div class="body">${bodies[i]}</div>
  <footer class="bfoot">${i ? `<button class="ghost" data-bsel="${i - 1}">← ${esc(blocks[i - 1][1])}</button>` : '<span></span>'}${i < blocks.length - 1 ? `<button class="primary" data-bsel="${i + 1}">Próximo: ${esc(blocks[i + 1][1])} →</button>` : `<button class="primary" data-done-go="${d.id}">Terminei o dia</button>`}</footer></article>`).join('')}</section>`;
  return h;
}
// fechar uma aba recolhível (<details>) que tem um player tocando para o som, em qualquer parte do app
document.addEventListener('toggle', (e) => { const d = e.target; if (d && d.tagName === 'DETAILS' && !d.open && typeof PL_CUR !== 'undefined' && PL_CUR && PL_CUR.root && d.contains(PL_CUR.root)) plStop(PL_CUR); }, true);
const BCOL = { warm: '#f5a524', main: '#4c8dff', apply: '#2fbf71', rev: '#a970ff', teoria: '#22b8cf', impro: '#ff5d8f' };
const DVIEW = { day: null, i: 0 };
const dview = () => store.settings.dview === 'all' ? 'all' : 'tabs';
// mostra o bloco i (no modo um por vez esconde os outros; na página inteira rola até ele)
function showBlock(i, scroll) {
  const bs = [...document.querySelectorAll('.blocks .block')]; if (!bs[i]) return; DVIEW.i = i; posView(i);
  bs.forEach((b, j) => b.classList.toggle('cur', j === i));
  document.querySelectorAll('.bchip').forEach((c, j) => c.classList.toggle('on', j === i));
  if (dview() === 'tabs' && PL_CUR && PL_CUR.root && !bs[i].contains(PL_CUR.root)) plStop(PL_CUR);
  if (scroll) { const tg = dview() === 'tabs' ? document.querySelector('.bnav') : bs[i]; if (tg) tg.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
}
function setDview(v) {
  store.settings.dview = v; store.settings.v = Date.now(); persist('settings');
  const sec = document.querySelector('.blocks'); if (sec) { sec.classList.toggle('mode-tabs', v === 'tabs'); sec.classList.toggle('mode-all', v === 'all'); }
  document.querySelectorAll('[data-dview]').forEach(b => b.classList.toggle('on', b.dataset.dview === v));
  showBlock(DVIEW.i, v === 'all');
}
function hdrH() { const hd = document.querySelector('header.top'); document.documentElement.style.setProperty('--hh', (hd ? hd.offsetHeight : 0) + 'px'); }
window.addEventListener('resize', hdrH); setTimeout(hdrH, 0);
function mainTitle(d) { return { scale: 'Escala do dia', tech: 'Técnica principal', chords: 'Acordes e ritmo', quiz: 'Teoria aplicada', ear: 'Treino de ouvido' }[d.main.kind]; }
function diagHtml(g) {
  const r = resolveDiag(g, g.tuning || userAfin());
  const fingers = fingering(r.notes, r.kind === 'nps' ? 'nps' : 'pos');
  const id = 'f' + Math.random().toString(36).slice(2, 8);
  FBS[id] = { notes: r.notes, opts: { tuning: r.tuning, map: r.map, rootName: g.root, fingers } };
  const legend = r.degs.map(dg => `${r.map[(notePc(g.root) + parseDeg(dg).semi) % 12].nome} <small>${dg}</small>`).join(' · ');
  return `<div class="fig"><div class="fighead"><h3>${esc(r.titulo)}</h3><p class="muted">${esc(r.label || '')} · afinação ${esc(TUNINGS[r.tuning].nome)}</p></div>
  ${r.aviso ? `<p class="aviso">${esc(r.aviso)}</p>` : ''}
  <div class="fbwrap" data-fb="${id}">${fretboard(r.notes, Object.assign({ label: store.settings.rot }, FBS[id].opts))}</div>
  <div class="lblrow" role="group" aria-label="Rótulo das notas">${['nota', 'grau', 'dedo'].map(x => `<button class="seg ${store.settings.rot === x ? 'on' : ''}" data-rot="${x}">${x === 'nota' ? 'Notas' : x === 'grau' ? 'Graus' : 'Dedos'}</button>`).join('')}<button class="seg" data-drone="${esc(g.root)}">Drone na tônica</button></div>
  <p class="legend">Notas: ${legend}. Tônica em vermelho.${r.kind === 'map' ? ' Mapa completo da região: sem digitação fixa; os dedos indicam a posição mais próxima.' : ''}</p></div>`;
}
const FBS = {};
// Notas de uma região: corda por corda, da 6ª para a 1ª, casas em ordem (numa caixa isso é a escala subindo)
function mapRun(notes) { return [...notes].sort((a, b) => a.s - b.s || a.f - b.f); }
// Exercício da escala do dia: sequência do desenho; quando o dia é um mapa (ou o desenho não cabe na afinação), a região corda por corda
function scaleRun(d, g) {
  const mm = d.main, r = resolveDiag(g, g.tuning), ex0 = mm.kind === 'scale' ? scaleEx(d) : null;
  if (ex0 && (r.kind !== 'map' || r.seqNotes)) return { ex: ex0, evs: tabFromNotes(seqExercise(r.seqNotes || r.notes, mm.seq)), tuning: r.tuning, title: SEQ_INFO[mm.seq].nome,
    txt: `${mm.seq === 'ascdesc' ? 'Suba e desça o desenho inteiro.' : mm.seq === 'six' ? 'Grupos de 6 notas subindo de 2 em 2 (ideia de agrupamento usada por Tremonti); comece cada grupo com palhetada para baixo.' : 'Mostrado subindo; depois faça descendo, espelhado.'} Palhetada alternada, notas iguais em volume.` };
  const run = mapRun(r.notes), evs = tabFromNotes(run.length <= 24 ? [...run, ...run.slice(0, -1).reverse()] : run);
  return { ex: ex0 || mapEx(d), evs, tuning: r.tuning, title: 'notas da região, corda por corda', txt: `Toque as notas da região ${run.length <= 24 ? 'subindo e descendo' : 'subindo'}, corda por corda, falando o nome (ou o grau) de cada uma. Palhetada alternada.` };
}
// Acordes: 4 palhetadas para baixo por acorde (1 por compasso)
function chordEvs(t) { return t.chords.flatMap(({ frets: fr }) => { const c = { chord: voicingNotes(fr, t.tuning).map(n => ({ s: n.s, f: String(n.f) })) }; return [c, c, c, c, { bar: true }]; }).slice(0, -1); }
// Nota mais perto da casa de referência (para montar intervalos e riffs em outras alturas)
function nearNote(midi, tm, ref) { let best = null; tm.forEach((m, s) => { const f = midi - m; if (f < 0 || f > 22) return; const c = Math.abs(f - ref) * 10 + s; if (!best || c < best.c) best = { s, f, c }; }); return best; }
function intEvs(set, tuning) {
  const tm = TUNINGS[tuning].midi, evs = [];
  [3, 5, 8].forEach((rf, i) => { if (i) evs.push({ bar: true }); set.forEach(semi => { const t = nearNote(tm[0] + rf + semi, tm, rf); evs.push({ chord: [{ s: 0, f: String(rf) }] }); if (t) evs.push({ chord: [{ s: t.s, f: String(t.f) }] }); }); });
  return evs;
}
function riffRun(id) {
  const r = EAR_RIFFS[id], k1 = afinPara(r.afin), ad = adaptTab(parseTab(r.tab), r.afin, k1), evs0 = ad ? ad.evs : parseTab(r.tab), tn = ad ? k1 : r.afin;
  const mx = Math.max(...tabFrets(evs0, false)), out = [];
  [0, 2, 5].filter(k => mx + k <= 22).forEach((k, i) => { if (i) out.push({ bar: true }); out.push(...shiftTab(evs0.filter(e => !e.bar), k)); });
  return { evs: out, tuning: tn };
}
// Player de qualquer exercício pelo id (revisão): refaz as notas a partir do dia em que ele apareceu
function exPlayer(ex, dayId) {
  const fd = DAYS.find(x => x.id === ex.firstDay); if (!fd) return '';
  const o = { ex: ex.id, day: dayId, blk: 'rev' }, k = ex.id.split(':')[0], B = (evs, tn, extra) => tabBlock(evs, tn, ex.bpm[0], ex.sub, ex.bpm[1], Object.assign(o, extra || {}));
  try {
    if (k === 'W') { const wid = ex.id.split(':')[1], w = WARM[wid], t = tomTab(fd.id, dayWarm(fd) === wid ? 'warm' : 'main', w.esc && w.esc[0], w.esc && w.esc[1], w.tab); return B(t.evs, t.tuning, { pick: w.pick, root: t.root, esc: w.esc && w.esc[1] }); }
    if (k === 'L') { const l = LICKS[ex.id.slice(2)], t = tomTab(fd.id, 'apply', l.tom, l.esc, l.tab, l.afin || 'std'); return B(t.evs, t.tuning, { root: t.root, esc: l.esc }); }
    if (k === 'S' || k === 'M') { const g = fd.main.kind === 'scale' ? tomDiag(fd.id, 'main', fd.main.diag).diag : diagIn(fd.main.diag), sr = scaleRun(fd, g); return B(sr.evs, sr.tuning, { root: g.root, esc: g.esc }); }
    if (k === 'CH') { const t = tomChords(fd.id, fd.main); return B(chordEvs(t), t.tuning); }
    if (k === 'I') { const tn = userAfin(); return B(intEvs(fd.main.ear.set, tn), tn); }
    if (k === 'R') { const rr = riffRun(fd.main.ear.id); return B(rr.evs, rr.tuning); }
  } catch (e) { }
  return '';
}
function mainBody(d, afin, t) {
  const mm = d.main;
  if (mm.kind === 'scale') {
    const g = t ? t.diag : mm.diag;
    let h = (t ? tomBar(t, d.id, !!scaleEx(d) && resolveDiag(g, g.tuning).kind !== 'map') : '') + diagHtml(g);
    const sr = scaleRun(d, g);
    h += `<h3>Exercício: ${esc(sr.title)}</h3><p>${sr.txt}${sr.ex.id[0] === 'M' ? ' Depois improvise só com elas sobre o drone.' : ''}</p>${tabBlock(sr.evs, sr.tuning, sr.ex.bpm[0], sr.ex.sub, sr.ex.bpm[1], { root: g.root, esc: g.esc, ex: sr.ex.id, day: d.id, blk: 'main' })}${bpmRow(sr.ex, d.id)}`;
    return h;
  }
  if (mm.kind === 'tech') {
    const w = WARM[mm.warm], ex = warmEx(mm.warm, d.sem), evs = t.evs, wr = t.root;
    let h = `<h3>${esc(ex.nome)}</h3><p>${linkTec(esc(w.dica))}</p>${tabBlock(evs, t.tuning, ex.bpm[0], ex.sub, ex.bpm[1], { pick: w.pick, root: wr, esc: w.esc && w.esc[1], ex: ex.id, day: d.id, blk: 'main' })}${bpmRow(ex, d.id)}`;
    if (w.esc) { const ns = []; const tm = TUNINGS[t.tuning].midi; tabNotes(evs).forEach(n => (n.f.match(/\d+/g) || []).forEach(f => { const k = n.s + ':' + f; if (!ns.find(x => x.k === k)) ns.push({ k, s: n.s, f: +f, midi: tm[n.s] + (+f) }); }));
      const id = 'f' + Math.random().toString(36).slice(2, 8); FBS[id] = { notes: ns, opts: { tuning: t.tuning, map: degreeMap(wr, degsFor(w.esc[1])), rootName: wr, fingers: fingering(ns, 'pos') } };
      h = `<div class="fig"><div class="fighead"><h3>Notas usadas no exercício</h3><p class="muted">${esc(nomeNota(wr))}, ${esc(escNome(w.esc[1]))}</p></div><div class="fbwrap" data-fb="${id}">${fretboard(ns, Object.assign({ label: store.settings.rot }, FBS[id].opts))}</div><div class="lblrow">${['nota', 'grau', 'dedo'].map(x => `<button class="seg ${store.settings.rot === x ? 'on' : ''}" data-rot="${x}">${x === 'nota' ? 'Notas' : x === 'grau' ? 'Graus' : 'Dedos'}</button>`).join('')}</div></div>` + h;
    }
    return tomBar(t, d.id, true) + h + `<p class="src">Fonte: ${srcLinks(w.src)}</p>`;
  }
  if (mm.kind === 'chords') {
    const list = t.chords;
    const cards = list.map(({ nome: n, frets: fr }) => {
      const ns = voicingNotes(fr, t.tuning), c = parseChord(n);
      const id = 'f' + Math.random().toString(36).slice(2, 8); FBS[id] = { notes: ns, opts: { tuning: t.tuning, map: degreeMap(c.root, c.degs), rootName: c.root, voicing: fr, fingers: fingering(ns, 'pos') } };
      return `<div class="chord"><h3>${esc(n)}</h3><p class="muted">${esc(CHORDS[c.q].nome)} · ${fr.map(x => x).join(' ')} · <a href="#acordes-${encodeURIComponent(c.root + c.q)}">todos os voicings</a></p><div class="fbwrap" data-fb="${id}">${fretboard(ns, Object.assign({ label: store.settings.rot }, FBS[id].opts))}</div></div>`;
    }).join('');
    return `${tomBar(t, d.id)}<p class="muted">Afinação: ${esc(TUNINGS[t.tuning].nome)}. Casas da 6ª para a 1ª corda; x = corda abafada.</p><div class="chords">${cards}</div><div class="lblrow">${['nota', 'grau', 'dedo'].map(x => `<button class="seg ${store.settings.rot === x ? 'on' : ''}" data-rot="${x}">${x === 'nota' ? 'Notas' : x === 'grau' ? 'Graus' : 'Dedos'}</button>`).join('')}</div><h3>Exercício</h3><p>Troque entre os acordes: 1 acorde por compasso (4 palhetadas para baixo); quando ficar fácil, 2 por compasso. A mão da palhetada nunca para.</p>${tabBlock(chordEvs(t), t.tuning, chordEx(d).bpm[0], 'semínimas', chordEx(d).bpm[1], { pick: 'down', ex: chordEx(d).id, day: d.id, blk: 'main' })}${bpmRow(chordEx(d), d.id)}<p class="src">Fontes: ${srcLinks(['power', 'sus', 'add', mm.afin === 'dropD' ? 'dropD' : mm.afin === 'openD5' ? 'mrTunings' : 'palm'])}</p>`;
  }
  if (mm.kind === 'quiz') {
    const qs = quiz(mm.quiz, d.sem * 10 + d.dia);
    QUIZ[d.id] = qs;
    let h = '';
    if (mm.diag) { const g = diagIn(mm.diag), sr = scaleRun(d, g); h = diagHtml(g) + `<h3>Prática: ${esc(sr.title)}</h3><p>${sr.txt}</p>${tabBlock(sr.evs, sr.tuning, sr.ex.bpm[0], sr.ex.sub, sr.ex.bpm[1], { root: g.root, esc: g.esc, ex: sr.ex.id, day: d.id, blk: 'main' })}${bpmRow(sr.ex, d.id)}`; }
    h += `<h3>Teste rápido (${qs.length} perguntas)</h3><p class="muted">Gerado e conferido pelo próprio app a partir do campo harmônico.</p><ol class="quiz">${qs.map((q, i) => `<li><p>${esc(q.q)}</p><div class="opts">${q.opts.map(o => `<button class="opt" data-q="${d.id}:${i}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div><p class="fb-q" id="qf-${d.id}-${i}"></p></li>`).join('')}</ol>`;
    if (mm.quiz.tipo === 'campo' || mm.quiz.tipo === 'grau' || mm.quiz.tipo === 'funcao') h += `<div class="tablewrap scroll"><table><thead><tr><th>Grau</th>${ROMAN.map(r => `<th>${r}</th>`).join('')}</tr></thead><tbody>${mm.quiz.tons.slice(0, 3).map(k => `<tr><td>${k} maior</td>${field(k).map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}<tr><td>Função</td>${FUNC.map(f => `<td>${f}</td>`).join('')}</tr></tbody></table></div>`;
    return h;
  }
  if (mm.kind === 'ear') {
    if (mm.ear.mode === 'int') {
      return `<div class="ear" data-set="${mm.ear.set.join(',')}"><p>Ouça e responda. Cante o intervalo antes de clicar. A nota grave muda a cada pergunta.</p>
      <div class="row"><button data-ear="novo">Novo intervalo</button><button class="ghost" data-ear="repete">Repetir</button><label class="inline"><input type="checkbox" id="harm"> Tocar também juntas</label></div>
      <div class="opts">${mm.ear.set.map(s => `<button class="opt" data-int="${s}">${INTERVALS.find(x => x[0] === s)[1]}</button>`).join('')}</div><p class="score" id="earscore">0 de 0</p><p class="fb-q" id="earfb"></p>
      <p class="src">Fontes: ${srcLinks(['interval', 'intRec'])}</p></div>`;
    }
    const r = EAR_RIFFS[mm.ear.id];
    const k1 = afinPara(r.afin), ad = adaptTab(parseTab(r.tab), r.afin, k1), ta = ad ? { kind: 'tab', k0: r.afin, tuning: k1, U: userAfin(), auto: true, d: ad.d, moved: ad.moved } : null;
    const tid = 't' + Math.random().toString(36).slice(2, 8); TABS[tid] = { evs: ad ? ad.evs : parseTab(r.tab), tuning: ad ? k1 : r.afin, bpm: r.bpm, sub: 'colcheias' };
    const an = ta ? afinNote(ta) : '';
    return `${an ? `<p class="tomnote">${an}</p>` : ''}<p>${esc(r.nome)}. Ouça quantas vezes quiser, ache as notas na guitarra e escreva a tab no papel. Só depois revele.</p><div class="row"><button data-play="${tid}" data-tempo="0">Ouvir em ${r.bpm} BPM</button><button class="ghost" data-play="${tid}" data-tempo="h">Ouvir devagar</button><button class="ghost" data-reveal="${tid}">Revelar tab</button></div><div class="reveal" id="rv-${tid}" hidden>${tabBlock(TABS[tid].evs, TABS[tid].tuning, r.bpm, 'colcheias')}</div><p class="src">Fonte: ${srcLinks(['ear'])}</p>`;
  }
  return '';
}
const QUIZ = {};

function viewPlan() {
  const ni = nextIdx(); let wi = 0;
  const done = DAYS.filter(d => store.days[d.id] && store.days[d.id].done).length;
  const exIds = Object.keys(EXDEF), atT = exIds.filter(id => { const r = lastRecord(id); return r && r.v >= EXDEF[id].bpm[1]; }).length;
  let h = `<section class="band"><h1>Plano completo</h1><p class="sub">${PLAN.weeks.length} semanas · ${DAYS.length} sessões · ${done} feitas · ${atT} de ${exIds.length} exercícios no alvo</p>
  <div class="meter"><i style="width:${(done / DAYS.length * 100).toFixed(1)}%"></i></div>`;
  for (const m of MODS) {
    const ws = PLAN.weeks.filter(w => w.mod === m.n);
    h += `<div class="mod"><h2>Módulo ${m.n}: ${esc(m.nome)}</h2><p class="muted">${m.sem} semana${m.sem > 1 ? 's' : ''}</p><div class="weeks">`;
    for (const w of ws) {
      wi = PLAN.weeks.indexOf(w);
      h += `<div class="week"><p><b>Semana ${wi + 1}</b> ${esc(w.titulo)}</p><div class="dots">${w.days.map(d => { const i = DAYS.indexOf(d), ok = store.days[d.id] && store.days[d.id].done; return `<a href="#${d.id}" class="dd ${ok ? 'ok' : ''} ${i === ni ? 'now' : ''} ${d.revisao ? 'rv' : ''}" title="${esc(d.titulo)}">${d.dia}</a>`; }).join('')}</div></div>`;
    }
    h += '</div></div>';
  }
  h += `<p class="muted small">Quadrado preenchido = feito · contorno grosso = estudo de hoje · canto marcado = dia de revisão.</p></section>`;
  return h;
}
function viewReview() {
  const p = pendingReview(DAYS.length);
  return `<section class="band"><h1>Revisão</h1><p class="sub">Tudo o que está abaixo do BPM alvo no último registro. No 5º dia de cada semana, os 6 mais distantes do alvo entram automaticamente na sessão.</p>
  ${p.length ? p.map(x => `<div class="revitem"><h3>${esc(x.ex.nome)}</h3><p class="muted">Último registro: <a href="#${x.r.dayId}">${x.r.dayId.replace('s', 'semana ').replace('d', ', dia ')}</a></p>${exPlayer(x.ex, x.r.dayId)}${bpmRow(x.ex, x.r.dayId)}</div>`).join('') : '<p>Nada pendente. Os exercícios aparecem aqui depois que você registra um BPM abaixo do alvo.</p>'}</section>`;
}
function viewSources() {
  return `<section class="band"><h1>Fontes e método</h1>
  <p>Todo o material (licks, riffs, exercícios, textos) é próprio. Diagramas, tabs e testes são gerados a partir das fórmulas das escalas e da afinação de cada corda; o código confere que toda nota mostrada pertence à escala indicada. Os números de BPM (início e alvo) são parâmetros de treino definidos para este plano, não valores tirados de uma fonte.</p>
  <h2>Por que esta ordem</h2><p>A ordem segue o currículo que você propôs. Duas escolhas de método: (1) técnica aparece todo dia no aquecimento, não só no módulo 6, e (2) revisão intercalada no 5º dia de cada semana, apoiada em estudo com músicos avançados que achou a prática intercalada tão boa ou melhor que a prática em bloco (amostra pequena, resultado não conclusivo).</p>
  <ul class="srcs">${Object.values(SRC).map(s => `<li><a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a></li>`).join('')}</ul></section>`;
}
// Menu de afinação de qualquer exercício ou dos Ajustes: uma afinação para tudo, ou seguir cada exercício
function setAfinModo(modo, k) {
  store.settings.afinFixa = modo !== 'auto'; clearAfOverrides();
  if (modo !== 'auto' && afinExiste(k) && k !== store.settings.afin) { setGuitarAfin(k); return; }
  store.settings.v = Date.now(); persist('settings'); const y = scrollY; route(); scrollTo(0, y);
}
function setGuitarAfin(k) {
  if (!afinExiste(k)) return;
  store.settings.afin = k; store.settings.v = Date.now(); persist('settings');
  if (typeof TN !== 'undefined') { TN.preset = k; lsSet('gstudo.tn.preset', k); }
  const y = scrollY; route(); scrollTo(0, y);
}
function notaOit(v) { const pc = mod12(v), o = Math.floor(v / 12) - 1; return SHARP[pc] === FLAT_NM[pc] ? SHARP[pc] + o : `${FLAT_NM[pc]}${o} / ${SHARP[pc]}${o}`; }
function afinEditor() {
  const m = store.settings.afinCustom || TUNINGS[userAfin()].midi, ds = m.map((x, s) => x - STD_MIDI[s]);
  const rows = m.map((x, s) => { const o = []; for (let v = STD_MIDI[s] + AFIN_MIN; v <= STD_MIDI[s] + AFIN_MAX; v++) o.push(`<option value="${v}"${v === x ? ' selected' : ''}>${notaOit(v)} · ${(A4() * Math.pow(2, (v - 69) / 12)).toFixed(1)} Hz${v === STD_MIDI[s] ? ' (padrão)' : ''}</option>`); return `<label>${6 - s}ª corda <select data-afc="${s}">${o.join('')}</select></label>`; }).join('');
  const w = [];
  if (ds.some(x => x > 2)) w.push(`Corda acima de 1 tom do padrão: a tensão sobe e ela pode arrebentar, principalmente no bend; use corda mais fina (${srcLinks(['sjHigh'])}).`);
  if (ds.some(x => x < -4)) w.push(`Corda mais de 2 tons abaixo do padrão: com o calibre comum ela fica frouxa e trasteja; use cordas mais grossas (${srcLinks(['daddDropC'])}).`);
  return `<h2>Afinação personalizada</h2><p class="muted">Monte qualquer afinação de 6 cordas, corda por corda (de 1 oitava abaixo até 2 tons acima da padrão). Ela aparece em todos os menus como "Personalizada".</p>
  <div class="afedit">${rows}</div>${w.map(x => `<p class="aviso">${x}</p>`).join('')}
  <div class="row"><button class="ghost" data-afcopy="">Copiar a afinação atual da guitarra</button><button data-afset="custom"${store.settings.afin === 'custom' ? ' disabled' : ''}>${store.settings.afin === 'custom' ? 'Em uso na guitarra' : 'Usar a personalizada na guitarra'}</button></div>`;
}
function viewSettings() {
  const s = store.settings, U = userAfin();
  return `<section class="band"><h1>Ajustes</h1>
  <form id="setf" class="settings">
   <label data-noi18n>Idioma / Language <select id="langpref" class="langsel">${LANGS.map(([k, , nm]) => `<option value="${k}"${k === i18nLang() ? ' selected' : ''}>${nm}</option>`).join('')}</select></label>
   <label>Minutos por sessão <select name="min">${[30, 35, 40, 45, 60].map(v => `<option ${v === s.min ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
   <label>Afinação da sua guitarra <select name="afin">${afinOpts(U, '')}</select></label>
   <label>Exercícios de Drop e Open <select name="afmodo"><option value="fixa"${afinFixa() ? ' selected' : ''}>Tocar tudo na afinação da guitarra</option><option value="auto"${afinFixa() ? '' : ' selected'}>Seguir a afinação de cada exercício</option></select></label>
   <label>Sons de resultado e troca de BPM <select name="sfx">${[['0', 'Desligados'], ['0.4', 'Baixo'], ['0.7', 'Médio'], ['1', 'Alto']].map(([v, n]) => `<option value="${v}"${+v === sfxVol() ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
   <label>Tema do braço <select id="temapref"><option value="holo"${n3Tema() === 'holo' ? ' selected' : ''}>Holograma</option><option value="madeira"${n3Tema() === 'madeira' ? ' selected' : ''}>Guitarra de verdade (madeira)</option></select></label>
   <label>Braço da guitarra <select id="n3pref"><option value="1"${n3Want() ? ' selected' : ''}>3D (com profundidade)</option><option value="0"${n3Want() ? '' : ' selected'}>2D (plano)</option></select></label>
   <label>Rótulo das notas <select name="rot">${[['nota', 'Nome da nota'], ['grau', 'Grau'], ['dedo', 'Dedo sugerido']].map(([k, n]) => `<option value="${k}" ${k === s.rot ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  </form>
  <div class="row sfxrow"><span class="muted">Ouvir:</span><button type="button" class="ghost" data-sfxt="win">100% (vitória)</button><button type="button" class="ghost" data-sfxt="pass">Passou</button><button type="button" class="ghost" data-sfxt="fail">Reprovou</button><button type="button" class="ghost" data-sfxt="bpm">Troca de BPM</button></div>
  <p class="muted small">Os sons de 100%, passou (90% ou mais) e reprovou tocam no fim de cada volta quando o placar está ligado (guitarra conectada, no site): sem o placar o app não tem como saber se você acertou. O som de troca de BPM toca quando a escada sobe o andamento, com ou sem placar.</p>
  <p>Tudo segue a afinação da guitarra: diagramas, licks, aquecimentos, acordes, técnicas, treino de ouvido, afinador e placar. Quando a afinação desce ou sobe todas as cordas por igual (Eb, D, C# padrão), as casas ficam iguais às escritas e o app mostra as notas que soam de verdade. Por padrão todos os exercícios ficam na afinação da guitarra (os escritos em Drop ou Open são refeitos para ela), e trocar a afinação no menu de qualquer exercício troca em todos. Se preferir "Seguir a afinação de cada exercício", os de Drop D ou Open D5 pedem essa afinação na altura da sua (com a guitarra em Eb: Drop Db e Open D5 ½ tom abaixo). <span class="src">Fontes: ${srcLinks(['fretjamDown', 'wikiTun'])}</span></p>
  <h2>Afinações do Mark Tremonti</h2><p class="muted">Creed, Alter Bridge e Tremonti. "Entrevista" é a palavra dele; "Ultimate Guitar" é transcrição feita por fãs, útil mas sem confirmação oficial.</p>
  <div class="tablewrap scroll"><table class="aftab"><thead><tr><th>Afinação</th><th>Músicas</th><th>Fonte</th><th></th></tr></thead><tbody>${AFIN_TREMONTI.map(x => `<tr><td><b>${esc(TUNINGS[x.k].curto)}</b><br><span class="mono small">${esc(TUNINGS[x.k].cordas.join(' '))}</span></td><td>${esc(x.musicas)}</td><td class="small">${srcLinks(x.src)}</td><td>${U === x.k ? '<span class="ok small">em uso</span>' : `<button class="chip" data-afset="${x.k}">Usar</button>`}</td></tr>`).join('')}</tbody></table></div>
  ${afinEditor()}
  <p class="src">Fontes das afinações prontas: ${srcLinks(['wikiTun', 'fenderTun', 'fenderOpenC', 'thomannTun', 'mrTunings'])}</p>
  <h2>Cópia de segurança</h2><p id="cloud" class="muted"></p><div class="row"><button id="bk-copy" class="ghost">Copiar meus dados</button><button id="bk-show" class="ghost">Colar dados de backup</button></div>
  <div id="bk-area" hidden><textarea id="bk-text" rows="5" aria-label="Dados de backup"></textarea><button id="bk-load">Carregar backup</button></div><p id="bk-msg" class="muted"></p>${viewShortcuts()}</section>`;
}

// ---------- Roteamento ----------
// Entrada sempre à vista no canto superior direito, com o estado (ligada/desligada)
function inPill() { const el = $('#inpill'); if (!el) return; const on = typeof IN !== 'undefined' && IN.on; el.classList.toggle('on', on); el.classList.toggle('cur', location.hash === '#entrada'); el.innerHTML = `<span class="d"></span>🎸 Entrada<span class="t"> · ${on ? 'ligada' : 'desligada'}</span>`; }
function route() {
  const hsh = location.hash.slice(1) || 'inicio';
  const main = $('#main'); syncAfin(); if (typeof n3TemaBody === 'function') n3TemaBody();
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + hsh || (hsh.startsWith('tec-') && a.getAttribute('href') === '#tecnicas') || (hsh.startsWith('s') && /^s\d+d\d$/.test(hsh) && a.getAttribute('href') === '#hoje')));
  const wasSes = SES.on; if (wasSes) { sesSave(true); SES.on = false; stopTimer(); renderSesBar(); }
  if (typeof pratFlush === 'function') pratFlush();
  stopAll(); musClose(); cloud.dirty = false; if (typeof acdMenuClose === 'function') acdMenuClose(); if (typeof n3Unmount === 'function') n3Unmount(); inPill();
  // Minhas músicas tem metrônomo e contagem próprios: a barra do metrônomo geral some lá
  const nomet = hsh === 'musicas' || hsh.startsWith('musica-'); document.body.classList.toggle('nomet', nomet); document.documentElement.style.setProperty('--mbh', nomet ? '0px' : (($('#metbar') || {}).offsetHeight || 0) + 'px');
  for (const k of Object.keys(PL)) delete PL[k];
  if (hsh === 'plano') main.innerHTML = viewPlan();
  else if (hsh === 'revisao') main.innerHTML = viewReview();
  else if (hsh === 'fontes') main.innerHTML = viewSources();
  else if (hsh === 'tecnicas' || hsh.startsWith('tec-')) { main.innerHTML = viewTecnicas(); if (hsh.startsWith('tec-')) { const el = document.getElementById(hsh); if (el) setTimeout(() => el.scrollIntoView({ block: 'start' }), 30); } }
  else if (hsh === 'musicas' || hsh.startsWith('musica-')) { main.innerHTML = viewMusicas(); musInit(); }
  else if (hsh === 'acordes' || hsh.startsWith('acordes-')) { acdFromHash(hsh); main.innerHTML = viewAcordes(); acdInit(); }
  else if (hsh === 'inicio') { main.innerHTML = viewInicio(); hubInit(); }
  else if (hsh === 'editor') { main.innerHTML = viewEditor(); edInit(); }
  else if (hsh === 'ajustes') { main.innerHTML = viewSettings(); setCloud(cloud.status); }
  else if (hsh === 'entrada') { main.innerHTML = viewEntrada(); inUiLoop(); }
  else if (hsh === 'progresso') { main.innerHTML = viewProgresso(); renderRecList(); }
  else if (hsh === 'afinador') { main.innerHTML = viewAfinador(); inUiLoop(); }
  else { const i = DAYS.findIndex(d => d.id === hsh); main.innerHTML = viewDay(i >= 0 ? i : nextIdx()); }
  stopTimer(); if (wasSes && sesSaved()) startSession(); else renderSesBtn();
  if (typeof posRestore === 'function') posRestore();
}
window.addEventListener('hashchange', () => { route(); if (!location.hash.startsWith('#tec-')) window.scrollTo(0, 0); });

// ---------- Timer dos blocos e sessão guiada ----------
const TM = { id: null, left: 0, btn: null };
const SES = { on: false, i: 0, paused: false, k: -1, plan: [], total: 0 };
const fmtT = (x) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
function stopTimer() { if (TM.id) clearInterval(TM.id); TM.id = null; if (TM.btn && document.body.contains(TM.btn)) { TM.btn.textContent = TM.btn.tagName === 'BUTTON' ? `Iniciar ${TM.btn.dataset.timer}:00` : `${TM.btn.dataset.timer} min`; TM.btn.classList.remove('run'); } TM.btn = null; renderStat(); }
// cronômetro do bloco; left = segundos restantes (para retomar uma sessão pausada)
function startTimer(btn, left) {
  if (SES.on && TM.btn === btn && left === undefined) { sesPause(!SES.paused); return; }
  const same = TM.btn === btn; stopTimer(); if (same && !SES.on) return;
  TM.btn = btn; TM.left = left !== undefined ? left : +btn.dataset.timer * 60; btn.classList.add('run');
  document.querySelectorAll('.block').forEach(b => b.classList.toggle('active', b === btn.closest('.block')));
  TM.tick = () => {
    btn.textContent = btn.tagName === 'BUTTON' ? `${fmtT(TM.left)} · parar` : `${fmtT(TM.left)} restantes`; renderStat(); if (SES.on) { sesSave(); renderSesBar(); sesAuto(); }
    if (TM.left-- <= 0) {
      stopTimer(); btn.textContent = 'Tempo esgotado'; ac(); const t = A.ctx.currentTime; blip(t, 880, 0.4, 0.2); blip(t + 0.25, 1320, 0.4, 0.3);
      if (SES.on) { stopAll(); runBlock(SES.i + 1); }
      else { const nx = btn.closest('.block').nextElementSibling; if (nx) showBlock(+nx.dataset.bi, true); }
    }
  };
  TM.tick(); TM.id = setInterval(TM.tick, 1000);
}
// ---------- Sessão guiada: pausar/retomar, reiniciar bloco, anterior/próximo, parar; guarda onde parou (por dia, no aparelho) ----------
const SES_KEY = 'gstudo.ses';
// Ponto salvo do dia: fica em store.days[dia].pos (no aparelho e na sua conta) e sobrevive a pausar, trocar de página e fechar a janela
function sesGet() { const d = curDayId(), r = d && store.days[d]; if (r && r.pos && r.pos.i !== undefined) return Object.assign({ day: d }, r.pos); try { const o = JSON.parse(localStorage.getItem(SES_KEY) || 'null'); return o && o.day === d ? o : null; } catch (e) { return null; } }
function sesSave(now) {
  const d = curDayId(); if (!d) return; const rec = store.days[d] || (store.days[d] = {});
  rec.pos = Object.assign(rec.pos || {}, { i: SES.i, left: Math.max(0, TM.left), k: Math.max(0, SES.k), n: SES.plan ? SES.plan.length : 1, total: SES.total, at: Date.now() }); rec.ts = Date.now();
  saveLocal(); clearTimeout(sesSave.t); if (now) persist(d); else sesSave.t = setTimeout(() => persist(d), 10000);
}
function sesClear() { try { localStorage.removeItem(SES_KEY); } catch (e) { } const d = curDayId(), r = d && store.days[d]; if (r && r.pos) { delete r.pos; r.ts = Date.now(); persist(d); } }
function curDayId() { const b = $('[data-done]'); return b ? b.dataset.done : null; }
function sesSaved() { const s = sesGet(); return s && s.day === curDayId() ? s : null; }
// mode: undefined = continuar do ponto salvo; 'ex' = voltar ao começo do exercício em que parou; fresh = dia inteiro do zero
function startSession(fresh, mode) {
  stopAll(); const sv = fresh ? null : sesSaved(); SES.on = true; SES.paused = false;
  if (sv && mode === 'ex') { posBpmReset(sv.i, sv.k); runBlock(sv.i, undefined, sv.k || 0); }
  else if (sv) runBlock(sv.i, sv.left); else runBlock(0);
}
function runBlock(i, left, kStart) {
  const bs = [...document.querySelectorAll('.blocks .block')], bl = bs[i];
  if (!bl) { endSession(true); return; }
  SES.i = i; SES.paused = false; showBlock(i, true);
  const chip = bl.querySelector('[data-met][data-alvo]'); if (chip) loadChip(chip, false);
  const tb = bl.querySelector('[data-timer]'); TM.btn = null; SES.k = -1; SES.plan = sesPlan(bl); SES.total = +tb.dataset.timer * 60;
  if (kStart > 0 && SES.plan.length > 1) left = Math.round(SES.total - Math.min(kStart, SES.plan.length - 1) * SES.total / SES.plan.length);
  startTimer(tb, left);
  renderSesBtn(); renderSesBar();
}
function sesPause(p) {
  if (!SES.on) return;
  if (p) { SES.paused = true; if (TM.id) clearInterval(TM.id); TM.id = null; clearTimeout(SES.startT); SES.wait = false; if (window.speechSynthesis) speechSynthesis.cancel(); stopAll(); sesSave(true); if (TM.btn) TM.btn.textContent = `${fmtT(Math.max(0, TM.left))} · pausado`; }
  else { SES.paused = false; SES.k = -1; if (!TM.id && TM.tick) { TM.tick(); TM.id = setInterval(TM.tick, 1000); } }
  renderSesBar(); renderSesBtn();
}
function endSession(done) {
  clearTimeout(SES.startT); SES.wait = false; if (window.speechSynthesis) speechSynthesis.cancel(); const an = $('#sesann'); if (an) an.classList.remove('on');
  if (done) { sesAnnounce('Sessão concluída', 'Boa! Os BPM das voltas limpas já ficaram registrados.', 0); sesSay('Sessão concluída. Mandou bem!'); setTimeout(() => { const a = $('#sesann'); if (a) a.classList.remove('on'); }, 5000); }
  SES.on = false; SES.paused = false; stopTimer(); stopAll(); if (done) sesClear(); renderSesBtn(); renderSesBar();
  const st = $('#sesstat'); if (st && done) st.textContent = 'Sessão concluída. Os BPM das voltas limpas já ficaram registrados; marque o dia como feito.';
}
function renderSesBtn() {
  const b = $('[data-ses]'); if (!b) return; const sv = !SES.on && sesSaved(), n = document.querySelectorAll('.blocks .block').length;
  const exN = sv && sv.n > 1 ? `, exercício ${(sv.k || 0) + 1} de ${sv.n}` : '';
  b.textContent = SES.on ? 'Parar sessão guiada' : sv ? `▶ Continuar de onde parou (bloco ${sv.i + 1} de ${n}${exN}, faltam ${fmtT(sv.left)})` : 'Iniciar sessão guiada'; b.classList.toggle('run', SES.on);
  document.querySelectorAll('[data-ses-zero],[data-ses-ex]').forEach(x => x.remove());
  if (sv) b.insertAdjacentHTML('afterend', `<button class="ghost" data-ses-ex>↺ Voltar só este exercício</button><button class="ghost" data-ses-zero>⟲ Voltar o dia inteiro</button>`);
}
function renderSesBar() {
  let bar = $('#sesbar');
  if (!SES.on) { if (bar) bar.remove(); document.body.classList.remove('ses-on'); return; }
  const bs = [...document.querySelectorAll('.blocks .block')], bl = bs[SES.i]; if (!bl) return;
  if (!bar) { document.body.insertAdjacentHTML('beforeend', `<div id="sesbar" role="region" aria-label="Controles da sessão guiada"><div class="sesinfo"><span class="sesn"></span><b class="sest"></b><span class="sestm"></span></div><div class="sesbtns"><button class="ghost" data-sesc="prev" title="Bloco anterior">⏮</button><button class="primary" data-sesc="pause"></button><button class="ghost" data-sesc="restart" title="Recomeça o bloco atual do zero">↺ Reiniciar bloco</button><button class="ghost" data-sesc="next" title="Próximo bloco">⏭</button><button class="ghost" data-sesc="stop" title="Para e guarda onde você parou">■ Parar</button><label class="inline small"><input type="checkbox" id="ses-voz"${store.settings.sesVoz === false ? '' : ' checked'}> Avisos em voz</label></div></div>`); bar = $('#sesbar'); document.body.classList.add('ses-on'); }
  bar.style.setProperty('--bc', bl.style.getPropertyValue('--bc')); const mb = $('#metbar'); document.documentElement.style.setProperty('--mbh', (mb ? mb.offsetHeight : 0) + 'px');
  bar.querySelector('.sesn').textContent = `Bloco ${SES.i + 1} de ${bs.length}`;
  bar.querySelector('.sest').textContent = bl.querySelector('.bband h2').textContent;
  bar.querySelector('.sestm').textContent = SES.paused ? `pausado em ${fmtT(Math.max(0, TM.left))}` : `${fmtT(Math.max(0, TM.left))} restantes`;
  bar.querySelector('[data-sesc="pause"]').textContent = SES.paused ? '▶ Retomar' : '❚❚ Pausar';
  bar.querySelector('[data-sesc="prev"]').disabled = SES.i === 0;
  bar.classList.toggle('paused', !!SES.paused);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-sesc],[data-ses-zero],[data-ses-ex]'); if (!b) return;
  if (b.hasAttribute('data-ses-zero')) { sesClear(); posBpmReset(); startSession(true); return; }
  if (b.hasAttribute('data-ses-ex')) { startSession(false, 'ex'); return; }
  const c = b.dataset.sesc;
  if (c === 'pause') sesPause(!SES.paused);
  else if (c === 'restart') { stopAll(); runBlock(SES.i); }
  else if (c === 'prev') { stopAll(); runBlock(Math.max(0, SES.i - 1)); }
  else if (c === 'next') { stopAll(); runBlock(SES.i + 1); }
  else if (c === 'stop') { sesSave(true); endSession(false); }
});
// ---------- Piloto automático: dentro de cada bloco, um exercício depois do outro, com aviso antes de cada um ----------
const SES_DICA = {
  warm: 'Mãos relaxadas, pulso solto. Siga a animação e a contagem; o BPM sobe sozinho a cada 3 voltas limpas.',
  main: 'Toque junto com a animação, devagar e limpo. Diga o nome das notas enquanto toca.',
  apply: 'Toque junto com o exemplo. Capriche nas técnicas marcadas na tab.',
  rev: 'Revisão: toque junto e tente chegar no BPM alvo.',
  teoria: 'Leia com calma. Se tiver diagrama, toque as notas na guitarra enquanto lê.',
  impro: 'A base vai tocar em loop. Improvise com a escala do dia e caia numa nota do acorde (as cores do mapa) no tempo 1 de cada troca.'
};
function sesTitle(pl, bl) {
  let n = pl;
  while (n && n !== bl) { let sb = n.previousElementSibling; while (sb) { if (/^H[34]$/.test(sb.tagName)) return sb.textContent.trim(); const hs = sb.querySelectorAll ? sb.querySelectorAll('h3,h4') : []; if (hs.length) return hs[hs.length - 1].textContent.trim(); sb = sb.previousElementSibling; } n = n.parentElement; }
  return '';
}
// passos do bloco: players visíveis (fora de abas fechadas), ou a base no Improviso, ou só leitura
function sesPlan(bl) {
  const key = (bl.id || '').replace('b-', ''), name = bl.querySelector('.bband h2').textContent;
  if (key === 'impro') { const bt = bl.querySelector('[data-bt]'); return [{ kind: 'base', el: bt, title: name, tip: SES_DICA.impro }]; }
  const pls = [...bl.querySelectorAll('.player[data-pl]')].filter(p => !p.closest('details:not([open])') && !p.closest('[hidden]'));
  if (!pls.length) return [{ kind: 'read', title: name, tip: SES_DICA[key] || SES_DICA.teoria }];
  return pls.map(p => ({ kind: 'pl', el: p, id: p.dataset.pl, title: sesTitle(p, bl) || name, tip: SES_DICA[key] || '' }));
}
function sesSay(txt) {
  if (store.settings.sesVoz === false || !window.speechSynthesis) return;
  try { speechSynthesis.cancel(); const lg = i18nVoice(), u = new SpeechSynthesisUtterance(tt(txt)); u.lang = lg; u.rate = 1.05; const v = speechSynthesis.getVoices().find(x => x.lang.toLowerCase().startsWith(lg.slice(0, 2))); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) { }
}
function sesAnnounce(head, body, secs) {
  let a = $('#sesann'); if (!a) { document.body.insertAdjacentHTML('beforeend', '<div id="sesann" role="status" aria-live="polite"><div class="sah"></div><div class="sab"></div><div class="sac"></div></div>'); a = $('#sesann'); }
  a.querySelector('.sah').textContent = head; a.querySelector('.sab').textContent = body; a.classList.add('on');
  let n = secs; const c = a.querySelector('.sac'); c.textContent = n ? `Começa em ${n}…` : '';
  clearInterval(SES.annT); SES.annT = setInterval(() => { n--; if (n > 0) c.textContent = `Começa em ${n}…`; else { clearInterval(SES.annT); a.classList.remove('on'); } }, 1000);
}
// chamado a cada segundo pelo cronômetro: decide qual passo do bloco deve estar ativo e troca quando for a hora
function sesAuto() {
  if (!SES.on || SES.paused || !SES.plan.length) return;
  const n = SES.plan.length, el = SES.total - Math.max(0, TM.left), per = SES.total / n, k = Math.min(n - 1, Math.floor(el / per));
  if (k === SES.k) return;
  SES.k = k; const st = SES.plan[k], bs = document.querySelectorAll('.blocks .block').length;
  stopAll();
  const head = n > 1 ? `Bloco ${SES.i + 1} de ${bs} · Exercício ${k + 1} de ${n}` : `Bloco ${SES.i + 1} de ${bs}`;
  const what = st.kind === 'read' ? `${st.title}` : `${tt('Iniciaremos:')} ${st.title}`, tip = tt(st.tip);
  sesAnnounce(head, `${what}. ${tip}`, st.kind === 'read' ? 6 : 5);
  sesSay(`${n > 1 ? tt('Exercício ' + (k + 1) + '.') + ' ' : ''}${what}. ${tip}`);
  if (st.el) st.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (st.kind === 'read') return;
  SES.wait = true; clearTimeout(SES.startT);
  SES.startT = setTimeout(() => { SES.wait = false; if (!SES.on || SES.paused || SES.plan[SES.k] !== st) return; st.started = true; sesStart(st); }, 5000);
}
function sesStart(st) {
  if (st.kind === 'base') { if (st.el && !MET.on) st.el.click(); return; }
  const b = st.el.querySelector('[data-pplay]'); if (!b || b.textContent.startsWith('Paus')) return;
  const rp = st.el.querySelector('[data-ploop]'); if (rp && !rp.checked) rp.checked = true;
  b.click();
}
document.addEventListener('change', (e) => { if (e.target && e.target.id === 'ses-voz') { store.settings.sesVoz = e.target.checked; saveLocal(); if (!e.target.checked && window.speechSynthesis) speechSynthesis.cancel(); } });
// ---------- Um som por vez: qualquer coisa que começa a tocar para todo o resto ----------
const LOOSE = { bus: null };
function looseBus() { ac(); if (!LOOSE.bus) { LOOSE.bus = A.ctx.createGain(); LOOSE.bus.connect(A.out); } return LOOSE.bus; }
function stopAll(keep) {
  if (keep !== 'pl' && typeof PL_CUR !== 'undefined' && PL_CUR) plStop(PL_CUR);
  if (keep !== 'met' && MET.on) schedStop();
  if (keep !== 'tab' && LOOSE.bus && A.ctx) { const b = LOOSE.bus; LOOSE.bus = null; try { b.gain.setTargetAtTime(0, A.ctx.currentTime, 0.01); setTimeout(() => { try { b.disconnect(); } catch (e) { } }, 300); } catch (e) { } }
  if (keep !== 'drone' && A.drone) { drone(null, false); document.querySelectorAll('[data-drone].on').forEach(x => x.classList.remove('on')); }
  if (keep !== 'ref' && typeof TN !== 'undefined' && TN.refStop) TN.refStop();
  if (keep !== 'mus' && typeof MUS !== 'undefined' && MUS.api) { try { if (MUS.api.playerState === 1) MUS.api.pause(); } catch (e) { } }
}
function loadChip(chip, start) {
  MET.sub = +chip.dataset.sub;
  if (chip.dataset.alvo) { MET.tr.on = true; MET.tr.ini = +chip.dataset.met; MET.tr.alvo = +chip.dataset.alvo; MET.bpm = MET.tr.ini; }
  else { MET.tr.on = false; MET.bpm = +chip.dataset.met; }
  saveMet(); if (start) schedStart('click'); else renderMet();
}

// ---------- Metrônomo (painel fixo) ----------
function renderStat() {
  const el = $('#metstat'); if (!el) return;
  const tr = MET.tr;
  let txt;
  if (MET.on && MET.pre > 0) return;
  if (MET.on && MET.mode === 'click') {
    txt = `Compasso ${MET.bar + 1}`;
    if (tr.on) txt += MET.bpm >= tr.alvo ? ` · alvo ${tr.alvo} atingido` : ` · +${tr.passo} BPM em ${tr.cada - (MET.bar % tr.cada)} compasso${tr.cada - (MET.bar % tr.cada) > 1 ? 's' : ''} (vai para ${Math.min(tr.alvo, MET.bpm + tr.passo)})`;
    if (MET.mute.on) txt += isMuted() ? ' · compasso mudo' : '';
    if (MET.burst.on) { const cyc = MET.burst.norm + MET.burst.rap, pos = MET.bar % cyc; txt += inBurst() ? ` · RÁPIDO ${curBpm()} BPM` : ` · rápido (+${MET.burst.mais}) em ${MET.burst.norm - pos} compasso${MET.burst.norm - pos > 1 ? 's' : ''}`; }
    const bx = $('#beats'); if (bx) bx.classList.toggle('fast', inBurst());
  } else if (MET.on) txt = `Acompanhamento · compasso ${MET.bar + 1}`;
  else txt = tr.on ? `Treinador: ${tr.ini} → ${tr.alvo} BPM, +${tr.passo} a cada ${tr.cada} compassos` : 'Metrônomo parado';
  el.textContent = txt;
  const ss = $('#sesstat');
  if (ss && SES.on && TM.btn) ss.textContent = `Sessão guiada · faixa ${SES.i + 1} de ${document.querySelectorAll('.block').length} · ${fmtT(Math.max(0, TM.left + 1))}`;
  else if (ss && !SES.on && TM.btn) ss.textContent = `Faixa em andamento · ${fmtT(Math.max(0, TM.left + 1))}`;
  else if (ss && !/concluída/.test(ss.textContent)) ss.textContent = '';
}
function renderMet() {
  const b = $('#metbpm'); if (!b) return;
  if (document.activeElement !== b) b.value = MET.bpm;
  const play = $('#metplay'); play.textContent = MET.on && MET.mode === 'click' ? 'Parar' : 'Iniciar'; play.classList.toggle('run', MET.on && MET.mode === 'click');
  $('#metsub').value = MET.sub; $('#metbeats').value = MET.beats;
  $('#mettrbtn').classList.toggle('on', MET.tr.on); $('#mettrbtn').setAttribute('aria-pressed', MET.tr.on);
  const set = (id, v) => { const x = $('#' + id); if (x && document.activeElement !== x) { if (x.type === 'checkbox') x.checked = v; else x.value = v; } };
  set('tr_on', MET.tr.on); set('tr_ini', MET.tr.ini); set('tr_alvo', MET.tr.alvo); set('tr_passo', MET.tr.passo); set('tr_cada', MET.tr.cada);
  set('mu_on', MET.mute.on); set('mu_toca', MET.mute.toca); set('mu_mudo', MET.mute.mudo); set('m_acc', MET.acc); set('m_cnt', MET.countIn); set('m_vol', MET.vol);
  set('b_on', MET.burst.on); set('b_norm', MET.burst.norm); set('b_rap', MET.burst.rap); set('b_mais', MET.burst.mais);
  lightBeat(-1, false);
}


// ---------- Eventos ----------
document.addEventListener('click', (e) => {
  const t = e.target.closest('button, a'); if (!t) return;
  const ds = t.dataset;
  if (ds.go !== undefined) { location.hash = DAYS[+ds.go].id; return; }
  if (ds.bsel !== undefined) { showBlock(+ds.bsel, true); return; }
  if (ds.dview) { setDview(ds.dview); return; }
  if (ds.doneGo) { const b = document.querySelector(`[data-done="${ds.doneGo}"]`); if (b && !b.classList.contains('is')) b.click(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (ds.tompos) { tomPatch(ds.day, ds.tompos, { pc: +ds.pc, lo: +ds.lo }); refreshDay([ds.tompos]); return; }
  if (ds.afset) { setGuitarAfin(ds.afset); return; }
  if (ds.sfxt) { sfx(ds.sfxt, 0, true); return; }
  if (ds.afcopy !== undefined) { store.settings.afinCustom = TUNINGS[userAfin()].midi.slice(); store.settings.v = Date.now(); syncAfin(); persist('settings'); const y = scrollY; route(); scrollTo(0, y); return; }
  if (ds.done) { const r = store.days[ds.done]; setDone(ds.done, !(r && r.done)); route(); return; }
  if (ds.timer) { startTimer(t); return; }
  if (ds.met) { loadChip(t, true); return; }
  if (ds.ses !== undefined) { if (SES.on) { sesSave(true); endSession(false); } else startSession(); return; }
  if (ds.usebpm) { const f = t.closest('form'); f.querySelector('input').value = MET.bpm; f.querySelector('input').focus(); return; }
  if (ds.play) { const x = TABS[ds.play]; if (!x) return; stopAll(); playTab(x.evs, x.tuning, ds.tempo === 'h' ? Math.round(x.bpm * 0.6) : ds.tempo === '1' ? x.alvo : x.bpm, x.sub); return; }
  if (ds.copy) { const x = TABS[ds.copy] || PL[ds.copy]; navigator.clipboard && navigator.clipboard.writeText(renderTabText(x.evs, x.tuning)).then(() => { t.textContent = 'Copiado'; }, () => { t.textContent = 'Não foi possível copiar'; }); return; }
  if (ds.reveal) { const el = $('#rv-' + ds.reveal); el.hidden = !el.hidden; t.textContent = el.hidden ? 'Revelar tab' : 'Esconder tab'; return; }
  if (ds.rot) { store.settings.rot = ds.rot; store.settings.v = Date.now(); persist('settings'); const y = window.scrollY; route(); window.scrollTo(0, y); return; }
  if (ds.drone) { const on = !t.classList.contains('on'); if (on) stopAll('drone'); drone(ds.drone, on); t.classList.toggle('on', on); return; }
  if (ds.bt) { if (MET.on && MET.mode === 'band' && MET.prog.join(',') === ds.bt) { schedStop(); return; } MET.bpm = +ds.bpm; schedStart('band', ds.bt.split(',')); document.querySelectorAll('.prog').forEach(p => p.classList.toggle('playing', p.dataset.prog === ds.bt)); t.textContent = 'Parar acompanhamento'; return; }
  if (ds.q) { const [dayId, i] = ds.q.split(':'), q = QUIZ[dayId][+i], fb = $(`#qf-${dayId}-${i}`); const right = ds.o === q.ans; t.classList.add(right ? 'right' : 'wrong'); fb.textContent = right ? 'Certo.' : `Resposta: ${q.ans}.`; return; }
  if (ds.ear) { earQ(ds.ear === 'novo'); return; }
  if (ds.int) { earA(+ds.int, t); return; }
  if (t.id === 'metplay') { if (MET.on && MET.mode === 'click') schedStop(); else schedStart('click'); return; }
  if (ds.step) { MET.bpm = clampBpm(MET.bpm + +ds.step); if (MET.on && MET.tr.on && MET.bpm >= MET.tr.alvo) MET.tr.on = false; saveMet(); renderMet(); return; }
  if (t.id === 'mettap') { const n = performance.now(); taps = taps.filter(x => n - x < 3000); taps.push(n); if (taps.length > 1) { const iv = (taps[taps.length - 1] - taps[0]) / (taps.length - 1); MET.bpm = clampBpm(60000 / iv); saveMet(); renderMet(); } return; }
  if (t.id === 'mettrbtn') { MET.tr.on = !MET.tr.on; if (MET.tr.on) { $('#metmore').hidden = false; $('#metmorebtn').setAttribute('aria-expanded', 'true'); } saveMet(); renderMet(); return; }
  if (t.id === 'metmorebtn') { const m = $('#metmore'); m.hidden = !m.hidden; t.setAttribute('aria-expanded', String(!m.hidden)); return; }
  if (t.id === 'bk-copy') { navigator.clipboard && navigator.clipboard.writeText(JSON.stringify(store)).then(() => { $('#bk-msg').textContent = 'Dados copiados. Guarde num arquivo de texto.'; }, () => { $('#bk-msg').textContent = 'O navegador não permitiu copiar.'; }); return; }
  if (t.id === 'bk-show') { $('#bk-area').hidden = false; return; }
  if (t.id === 'bk-load') { try { const x = JSON.parse($('#bk-text').value); if (!x.days) throw 0; store.days = Object.assign(store.days, x.days); if (x.settings) store.settings = Object.assign(store.settings, x.settings); Object.keys(x.days).forEach(persist); persist('settings'); $('#bk-msg').textContent = 'Backup carregado.'; } catch (err) { $('#bk-msg').textContent = 'Texto inválido: cole exatamente o que foi copiado.'; } return; }
});
document.addEventListener('input', (e) => { if (e.target.id === 'm_vol') { MET.vol = +e.target.value; if (A.out) A.out.gain.value = MET.vol / 100 * 1.2; saveMet(); } });
document.addEventListener('submit', (e) => {
  const f = e.target; e.preventDefault();
  if (f.dataset.rec) { const v = parseInt(f.querySelector('input').value, 10); if (!v) return; recordBpm(f.dataset.day, f.dataset.rec, v); const y = window.scrollY; route(); window.scrollTo(0, y); }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.classList && t.classList.contains('langsel')) return;
  if (t.dataset && t.dataset.tomaf) { setAfinModo(t.value === 'auto' ? 'auto' : 'fixa', t.value); return; }
  if (t.dataset && t.dataset.afc) { const m = (store.settings.afinCustom || TUNINGS[userAfin()].midi).slice(); m[+t.dataset.afc] = +t.value; store.settings.afinCustom = m; store.settings.v = Date.now(); syncAfin(); persist('settings'); const y = scrollY; route(); scrollTo(0, y); return; }
  if (t.dataset && t.dataset.tom) { const pc = +t.value, b = t.dataset.tom; tomPatch(t.dataset.day, b, { pc: pc === +t.dataset.opc ? null : pc, lo: null }); const c = tomCyc(t.dataset.day, b); if (c) tomCycSet(t.dataset.day, b, { start: pc }); refreshDay([b]); return; }
  if (t.dataset && t.dataset.tomcyc) { tomCycSet(t.dataset.day, t.dataset.tomcyc, t.checked ? { start: +t.dataset.pc } : null); refreshDay([t.dataset.tomcyc]); return; }
  if (t.dataset && t.dataset.tomday) {
    const day = t.dataset.tomday, rec = store.days[day] || (store.days[day] = {});
    if (t.value === '') { const old = rec.tom || {}; rec.tom = {}; Object.entries(old).forEach(([k, v]) => { if (v.af) rec.tom[k] = { af: v.af }; }); }
    else { const iv = mod12(+t.value - +t.dataset.ref), old = rec.tom || {}; rec.tom = {}; t.dataset.blks.split(',').forEach(x => { const [k, opc] = x.split(':'); if (iv) rec.tom[k] = { pc: mod12(+opc + iv) }; }); Object.entries(old).forEach(([k, v]) => { if (v.af) rec.tom[k] = Object.assign(rec.tom[k] || {}, { af: v.af }); }); }
    rec.ts = Date.now(); persist(day); refreshDay(null); return;
  }
  if (t.closest('#setf')) { const fd = new FormData($('#setf')), af = fd.get('afin'); store.settings.min = +fd.get('min'); store.settings.rot = fd.get('rot'); if (fd.get('sfx') !== null) store.settings.sfx = +fd.get('sfx'); const md = fd.get('afmodo'); if (md && (md === 'auto') === afinFixa()) { setAfinModo(md, af); return; } if (af !== store.settings.afin) { setGuitarAfin(af); return; } store.settings.v = Date.now(); persist('settings'); setCloud(cloud.status); }
  if (t.id === 'metbpm') { MET.bpm = clampBpm(t.value); saveMet(); renderMet(); }
  if (t.id === 'metsub') { MET.sub = +t.value; saveMet(); }
  if (t.id === 'metbeats') { MET.beats = +t.value; saveMet(); renderMet(); }
  const num = (v, lo, hi, d) => { v = Math.round(+v); return isNaN(v) ? d : Math.max(lo, Math.min(hi, v)); };
  if (t.id === 'tr_on') MET.tr.on = t.checked;
  if (t.id === 'tr_ini') MET.tr.ini = num(t.value, 30, 300, 60);
  if (t.id === 'tr_alvo') MET.tr.alvo = num(t.value, 30, 300, 100);
  if (t.id === 'tr_passo') MET.tr.passo = num(t.value, 1, 20, 2);
  if (t.id === 'tr_cada') MET.tr.cada = num(t.value, 1, 64, 8);
  if (t.id === 'mu_on') MET.mute.on = t.checked;
  if (t.id === 'mu_toca') MET.mute.toca = num(t.value, 1, 16, 2);
  if (t.id === 'mu_mudo') MET.mute.mudo = num(t.value, 1, 16, 2);
  if (t.id === 'm_acc') MET.acc = t.checked;
  if (t.id === 'm_cnt') MET.countIn = t.checked;
  if (t.id === 'b_on') MET.burst.on = t.checked;
  if (t.id === 'b_norm') MET.burst.norm = num(t.value, 1, 16, 2);
  if (t.id === 'b_rap') MET.burst.rap = num(t.value, 1, 16, 2);
  if (t.id === 'b_mais') MET.burst.mais = num(t.value, 2, 60, 15);
  if (/^(tr_|mu_|m_acc|m_cnt|b_)/.test(t.id)) { if (MET.tr.alvo < MET.tr.ini) MET.tr.alvo = MET.tr.ini; saveMet(); renderMet(); }
});

// Ouvido: intervalos
const EAR = { cur: null, ok: 0, n: 0 };
function earQ(nova) {
  ac(); stopAll(); const box = $(".ear"); if (!box) return;
  if (nova || !EAR.cur) { const set = box.dataset.set.split(',').map(Number); EAR.cur = { i: set[Math.floor(Math.random() * set.length)], r: 45 + Math.floor(Math.random() * 12) }; $('#earfb').textContent = ''; box.querySelectorAll('.opt').forEach(b => b.classList.remove('right', 'wrong')); EAR.answered = false; }
  const t = A.ctx.currentTime + 0.05, { i, r } = EAR.cur;
  pluck(t, r, 0.7); pluck(t + 0.8, r + i, 0.7);
  if ($('#harm') && $('#harm').checked) { pluck(t + 1.8, r, 1); pluck(t + 1.8, r + i, 1); }
}
function earA(i, btn) {
  if (!EAR.cur) { $('#earfb').textContent = 'Clique em "Novo intervalo" primeiro.'; return; }
  if (!EAR.answered) { EAR.n++; if (i === EAR.cur.i) EAR.ok++; EAR.answered = true; }
  btn.classList.add(i === EAR.cur.i ? 'right' : 'wrong');
  $('#earfb').textContent = i === EAR.cur.i ? 'Certo.' : `Era ${INTERVALS.find(x => x[0] === EAR.cur.i)[1]}.`;
  $('#earscore').textContent = `${EAR.ok} de ${EAR.n}`;
}

// ---------- Início ----------
document.body.insertAdjacentHTML('beforeend', '<div id="countov" aria-hidden="true"></div>');
$('#metbar').innerHTML = `<div class="mrow">
<div class="beats" id="beats" aria-hidden="true"></div>
<div class="bpmgroup"><button class="ghost sq" data-step="-5" aria-label="Menos 5 BPM">−5</button><button class="ghost sq" data-step="-1" aria-label="Menos 1 BPM">−1</button>
<label class="bpmlab"><input id="metbpm" type="number" min="30" max="300" value="80" aria-label="BPM"><span>BPM</span></label>
<button class="ghost sq" data-step="1" aria-label="Mais 1 BPM">+1</button><button class="ghost sq" data-step="5" aria-label="Mais 5 BPM">+5</button></div>
<select id="metbeats" aria-label="Fórmula de compasso">${[2, 3, 4, 5, 6, 7].map(n => `<option value="${n}">${n}/4</option>`).join('')}</select>
<select id="metsub" aria-label="Subdivisão"><option value="1">Semínima</option><option value="2">Colcheia</option><option value="3">Tercina</option><option value="4">Semicolcheia</option><option value="6">Sextina</option></select>
<button id="mettap" class="ghost">Tap</button>
<button id="mettrbtn" class="ghost tog" aria-pressed="false">Treinador</button>
<button id="metmorebtn" class="ghost" aria-expanded="false" aria-controls="metmore">Ajustes</button>
<button id="recbtn" class="ghost rec" ${MIC_OK ? '' : 'hidden'} aria-pressed="false" title="Grava só quando você aperta (tecla R)">Gravar</button>
<button id="metplay">Iniciar</button></div>
<div class="mstat"><span id="metstat" aria-live="polite"></span><span id="sesstat"></span></div>
<div id="metmore" hidden>
<fieldset><legend>Treinador de velocidade</legend><label class="ck"><input type="checkbox" id="tr_on"> Ligado</label>
<label>Início <input id="tr_ini" type="number" min="30" max="300"></label><label>Alvo <input id="tr_alvo" type="number" min="30" max="300"></label>
<label>Passo (+BPM) <input id="tr_passo" type="number" min="1" max="20"></label><label>A cada <input id="tr_cada" type="number" min="1" max="64"> compassos</label></fieldset>
<fieldset><legend>Compassos mudos (tempo interno)</legend><label class="ck"><input type="checkbox" id="mu_on"> Ligado</label>
<label>Tocar <input id="mu_toca" type="number" min="1" max="16"> compassos</label><label>Mudo <input id="mu_mudo" type="number" min="1" max="16"> compassos</label></fieldset>
<fieldset><legend>Explosão de velocidade</legend><label class="ck"><input type="checkbox" id="b_on"> Ligado</label>
<label>Normal <input id="b_norm" type="number" min="1" max="16"> compassos</label><label>Rápido <input id="b_rap" type="number" min="1" max="16"> compassos</label><label>Mais <input id="b_mais" type="number" min="2" max="60"> BPM no rápido</label></fieldset>
<fieldset><legend>Som</legend><label class="ck"><input type="checkbox" id="m_cnt"> Contagem de 1 compasso ao iniciar</label><label class="ck"><input type="checkbox" id="m_acc"> Acento no tempo 1</label><label>Volume <input id="m_vol" type="range" min="0" max="100"></label></fieldset>
</div>`;
renderMet(); route(); initCloud();

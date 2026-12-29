// ===== Editor de frases: monta a frase no braço (notas, ritmo e técnicas) e treina com o player do curso =====
// Ideia de interface inspirada em editores de tab; código, textos e frases de exemplo são nossos.
const ED_DUR = [[16, 'Semibreve', '𝅝'], [8, 'Mínima', '𝅗𝅥'], [4, 'Semínima', '♩'], [2, 'Colcheia', '♪'], [1, 'Semicolcheia', '𝅘𝅥𝅯']];
const ED_TEC = [
  ['ring', 'Let ring', 'Deixa a nota soar por baixo das próximas'], ['pm', 'Palm mute', 'Abafa com a lateral da mão direita'], ['dead', 'Dead note', 'Corda abafada: só o estalo'],
  ['stac', 'Staccato', 'Nota curta'], ['acc', 'Acento', 'Nota mais forte'], ['ghost', 'Ghost', 'Nota bem fraca'], ['vib', 'Vibrato', 'Balança a corda depois do ataque'],
  ['h', 'Hammer-on', 'Martela sem palhetar, saindo da nota anterior da mesma corda'], ['p', 'Pull-off', 'Puxa o dedo sem palhetar, saindo da nota anterior da mesma corda'],
  ['sl', 'Slide', 'Desliza da nota anterior da mesma corda'], ['tap', 'Tapping', 'Mão direita martela a nota']];
const ED_HARM = [['nat', 'Natural'], ['tap', 'Tapped'], ['art', 'Artificial'], ['pinch', 'Pinch'], ['semi', 'Semi-harmônico']];
const ED_HX = [[12, 'Oitava'], [19, 'Oitava + quinta'], [24, '2 oitavas'], [28, '2 oitavas + terça']];
const ED_BEND = [[1, '½ tom'], [2, '1 tom'], [3, '1 tom e ½'], [4, '2 tons']];
const ED_LS = 'gstudo.ed';
// frases de exemplo (nossas), para ver cada técnica funcionando
const ED_EX = [
  { nome: 'Exemplo: bend, slide e vibrato', bpm: 70, alvo: 100, steps: [
    { d: 2, notes: [{ s: 3, f: 7 }] }, { d: 2, notes: [{ s: 3, f: 9, x: { leg: 'h' } }] }, { d: 2, notes: [{ s: 2, f: 7 }] }, { d: 2, notes: [{ s: 2, f: 9, x: { leg: 'sl' } }] },
    { d: 4, notes: [{ s: 2, f: 9, x: { bend: 2, rel: true } }] }, { d: 2, notes: [{ s: 1, f: 8 }] }, { d: 2, notes: [{ s: 1, f: 10, x: { leg: 'h' } }] },
    { d: 8, notes: [{ s: 1, f: 10, x: { vib: true } }] }, { d: 4, rest: true, notes: [] }, { d: 4, notes: [{ s: 0, f: 7, x: { pm: true } }] }, { d: 4, notes: [{ s: 0, f: 7, x: { pm: true, acc: true } }] }] },
  { nome: 'Exemplo: harmônicos, ghost e acento', bpm: 70, alvo: 100, steps: [
    { d: 4, notes: [{ s: 2, f: 12, x: { harm: 'nat' } }, { s: 3, f: 12, x: { harm: 'nat' } }, { s: 4, f: 12, x: { harm: 'nat' } }] }, { d: 4, notes: [{ s: 3, f: 7, x: { harm: 'nat', ring: true } }] },
    { d: 4, notes: [{ s: 4, f: 5, x: { harm: 'nat' } }] }, { d: 4, rest: true, notes: [] },
    { d: 2, notes: [{ s: 0, f: 5, x: { acc: true } }] }, { d: 1, notes: [{ s: 0, f: 5, x: { ghost: true } }] }, { d: 1, notes: [{ s: 0, f: 5, x: { ghost: true } }] }, { d: 2, notes: [{ s: 0, f: 7, x: { acc: true, pm: true } }] }, { d: 2, notes: [{ s: 0, f: 0, x: { dead: true } }] },
    { d: 4, notes: [{ s: 0, f: 5, x: { harm: 'pinch', hx: 24, vib: true } }] }, { d: 4, tie: true, notes: [] }] }];
const ED = { ph: null, sel: 0, mode: 'edit', durDef: 4, undo: [], redo: [], clip: null, dirty: true, menu: null, msg: '' };
function edBlank() { return { nome: 'Frase nova', bpm: 80, alvo: 120, steps: [{ d: 4, notes: [] }] }; }
function edLoad() { if (ED.ph) return; try { ED.ph = JSON.parse(localStorage.getItem(ED_LS) || 'null'); } catch (e) { } if (!ED.ph || !Array.isArray(ED.ph.steps) || !ED.ph.steps.length) ED.ph = edBlank(); ED.sel = Math.min(ED.sel, ED.ph.steps.length - 1); }
function edSave() { try { localStorage.setItem(ED_LS, JSON.stringify(ED.ph)); } catch (e) { } }
const edClone = (o) => JSON.parse(JSON.stringify(o));
function edPush() { ED.undo.push(JSON.stringify({ ph: ED.ph, sel: ED.sel })); if (ED.undo.length > 200) ED.undo.shift(); ED.redo = []; }
function edLen(st) { return st.d * (st.dot ? 1.5 : 1) * (st.tri ? 2 / 3 : 1); }
const edCur = () => ED.ph.steps[ED.sel];
function edPrevNote(i, s) { const p = ED.ph.steps[i - 1]; if (!p) return null; if (p.tie) return edPrevNote(i - 1, s); return !p.rest && p.notes.find(n => n.s === s) || null; }
// texto da nota na tab (símbolos comuns de tablatura)
function edTxt(n, x, from) {
  const f = n.f; let b = x.dead ? 'x' : String(f);
  if (x.harm === 'nat') b = `<${f}>`; else if (x.harm) b = f + { art: 'AH', pinch: 'PH', semi: 'SH', tap: 'TH' }[x.harm];
  if (x.ghost) b = `(${b})`;
  if (x.leg && from !== undefined) b = (x.leg === 'sl' ? (f >= from ? '/' : '\\') : x.leg) + b;
  if (x.tap && !x.harm) b += 't';
  if (x.bend) b += 'b' + (f + x.bend) + (x.rel ? 'r' + f : '');
  if (x.vib) b += '~'; if (x.acc) b = '>' + b; if (x.stac) b += '.';
  return b;
}
// frase -> eventos do player (mesmo formato dos exercícios, com duração e técnicas por nota)
function edCompile(ph) {
  const evs = []; let acc = 0, lastEv = null;
  ph.steps.forEach((st, i) => {
    const len = edLen(st);
    if (st.tie && lastEv) { lastEv.d += len; }
    else if (st.rest || !st.notes.length) { lastEv = { ed: true, rest: true, d: len, chord: [] }; evs.push(lastEv); lastEv = null; }
    else {
      lastEv = { ed: true, d: len, chord: st.notes.slice().sort((a, b) => b.s - a.s).map(n => {
        const x = Object.assign({}, n.x || {});
        if (x.leg) { const pn = edPrevNote(i, n.s); if (pn && st.notes.length === 1) x.from = pn.x && pn.x.bend && !pn.x.rel ? pn.f + pn.x.bend : pn.f; else delete x.leg; }
        if (x.harm === 'nat' && HARM_NAT[n.f] === undefined) delete x.harm;
        return { s: n.s, f: String(n.f), t: edTxt(n, x, x.from), x };
      }) };
      evs.push(lastEv);
    }
    const a2 = acc + len; if (Math.floor(a2 / 16 + 1e-6) > Math.floor(acc / 16 + 1e-6) && i < ph.steps.length - 1) evs.push({ bar: true }); acc = a2;
  });
  return evs;
}
// ---------- tela ----------
function viewEditor() {
  edLoad(); const ph = ED.ph, fr = (store.settings.frases || []);
  return `<section class="band"><h1>Editor de frases</h1><p class="sub">Monte uma frase no braço, com ritmo e técnicas, ouça e treine como exercício: o player conta, repete e sobe o BPM sozinho. Enter cria um passo, espaço toca ou pausa, setas trocam de passo, Delete apaga.</p></section>
  <div class="edgrid">
   <div class="block edpal" id="ed-pal"></div>
   <div class="block edinfo"><label class="small muted">Nome</label><input id="ed-nome" value="${esc(tt(ph.nome))}" maxlength="60">
    <div class="row"><label class="inline small">BPM inicial <input type="number" id="ed-bpm" min="30" max="300" value="${ph.bpm}" class="num"></label><label class="inline small">Alvo <input type="number" id="ed-alvo" min="30" max="300" value="${ph.alvo}" class="num"></label></div>
    <p class="small muted" id="ed-sum"></p>
    <div class="row"><button class="primary" data-ed="save">Salvar em Minhas frases</button><button class="ghost" data-ed="new">Frase nova</button></div>
    <div class="edlist">${fr.length ? fr.map((f, i) => `<span class="edchip"><button class="ghost" data-ed="open" data-i="${i}">${esc(f.nome)}</button><button class="ghost sq" data-ed="del" data-i="${i}" aria-label="Apagar ${esc(f.nome)}">×</button></span>`).join('') : '<span class="small muted">Nenhuma frase salva ainda.</span>'}</div>
    <div class="edlist"><span class="small muted">Exemplos:</span>${ED_EX.map((f, i) => `<button class="ghost" data-ed="ex" data-i="${i}">${esc(f.nome.replace('Exemplo: ', ''))}</button>`).join('')}</div></div>
  </div>
  <div class="block edbar">
   <div class="segrow"><button class="ghost" data-ed="clear">Limpar</button><button class="ghost sq" data-ed="undo" title="Desfazer (Ctrl+Z)" aria-label="Desfazer">↶</button><button class="ghost sq" data-ed="redo" title="Refazer (Ctrl+Y)" aria-label="Refazer">↷</button><button class="ghost" data-ed="copy" title="Ctrl+C">Copiar</button><button class="ghost" data-ed="paste" title="Ctrl+V">Colar</button></div>
   <div class="segrow"><button class="ghost" data-ed="delstep" title="Delete">Apagar passo</button><button class="ghost" data-ed="add" title="Enter">+ Passo</button><button class="ghost" data-ed="rest">Pausa</button><button class="ghost" data-ed="tie" title="Liga ao passo anterior: a nota continua soando">Ligadura</button></div>
   <div class="segrow"><button class="seg${ED.mode === 'edit' ? ' on' : ''}" data-ed="mode" data-m="edit">Editar</button><button class="seg${ED.mode === 'exp' ? ' on' : ''}" data-ed="mode" data-m="exp" title="Clique no braço só para ouvir, sem mudar a frase">Explorar</button></div>
   <button class="primary" data-ed="play">▶ Tocar</button></div>
  <p class="small edmsg" id="ed-msg" aria-live="polite"></p>
  <div class="viz edneck"><div class="fbwrap edboard" id="ed-board">${edBoardSvg()}</div></div>
  <div class="block edtl"><div class="edsteps" id="ed-steps"></div></div>
  <div class="block"><h2>Tocar e treinar</h2><div id="ed-player"></div></div>`;
}
function edGeom() { return geom([17]); }
function edBoardSvg() {
  const g = edGeom(), k = userAfin(), lab = cordaLabels(k);
  let h = `<svg viewBox="0 -14 ${g.W} ${g.H + 14}" class="fb edfb" data-tn="${k}" style="max-width:${Math.round(g.W * 1.8)}px" role="img" aria-label="Braço do editor: clique numa casa para pôr a nota no passo">`;
  h += `<rect x="${g.X0}" y="${g.Y0 - 12}" width="${g.lx(g.hi) - g.X0}" height="${g.SH * 5 + 24}" rx="3" class="wood"/>`;
  for (let f = 1; f <= g.hi; f++) { const cx = (g.lx(f - 1) + g.lx(f)) / 2, my = g.Y0 + g.SH * 2.5; if ([3, 5, 7, 9, 15, 17].includes(f)) h += `<circle cx="${cx}" cy="${my}" r="5" class="inlay"/>`; if (f === 12) h += `<circle cx="${cx}" cy="${g.Y0 + g.SH * 1.5}" r="5" class="inlay"/><circle cx="${cx}" cy="${g.Y0 + g.SH * 3.5}" r="5" class="inlay"/>`; h += `<text x="${cx}" y="${g.H - 8}" class="fnum">${f}</text>`; }
  for (let f = 0; f <= g.hi; f++) h += `<line x1="${g.lx(f)}" x2="${g.lx(f)}" y1="${g.Y0 - 12}" y2="${g.Y0 + g.SH * 5 + 12}" class="${f === 0 ? 'nut' : 'fret'}"/>`;
  for (let s = 0; s < 6; s++) { h += `<line x1="${g.xL}" x2="${g.xR + 24}" y1="${g.sy(s)}" y2="${g.sy(s)}" class="str" stroke-width="${(0.8 + (5 - s) * 0.32).toFixed(2)}"/><text x="12" y="${g.sy(s) + 5}" class="sname">${lab[s]}</text>`; }
  for (let s = 0; s < 6; s++) for (let f = 0; f <= g.hi; f++) { const x0 = f === 0 ? g.xL - 6 : g.lx(f - 1), x1 = f === 0 ? g.X0 : g.lx(f); h += `<rect x="${x0}" y="${g.sy(s) - g.SH / 2}" width="${x1 - x0}" height="${g.SH}" class="edhit" data-ec="${s}:${f}"/>`; }
  return h + `<g class="edots"></g></svg>`;
}
function edHas3d() { const b = $('#ed-board'); return !!(b && b._b3 && b._m); }
function edNoteName(s, f) { const m = TUNINGS[userAfin()].midi[s] + f; return (afinOff(TUNINGS[userAfin()].midi) < 0 ? FLAT_NM : SHARP)[m % 12]; }
function edDots() {
  const el = $('#ed-board .edots'); if (!el) return; const g = edGeom(), st = edCur(), i = ED.sel; let h = '';
  // passo anterior apagadinho, para ver o caminho da mão
  let pi = i - 1; while (pi >= 0 && (ED.ph.steps[pi].tie || ED.ph.steps[pi].rest)) pi--;
  const prev = pi >= 0 ? ED.ph.steps[pi] : null;
  const cur = st.tie ? (prev ? prev.notes : []) : st.rest ? [] : st.notes;
  if (prev && prev !== st) prev.notes.forEach(n => { if (!cur.some(c => c.s === n.s && c.f === n.f)) h += `<g class="dot edprev"><circle cx="${g.fx(n.f)}" cy="${g.sy(n.s)}" r="10"/><text x="${g.fx(n.f)}" y="${g.sy(n.s) + 4}">${esc(edNoteName(n.s, n.f))}</text></g>`; });
  cur.forEach(n => { const x = n.x || {}; h += `<g class="dot edon${x.harm ? ' xharm' : ''}${x.dead ? ' xdead' : ''}${x.ghost ? ' xghost' : ''}"><circle cx="${g.fx(n.f)}" cy="${g.sy(n.s)}" r="13"/><text x="${g.fx(n.f)}" y="${g.sy(n.s) + 4.5}">${esc(x.dead ? 'x' : edNoteName(n.s, n.f))}</text></g>`; });
  el.innerHTML = h;
}
function edStepsHtml() {
  const S = ED.ph.steps; let acc = 0, h = '';
  S.forEach((st, i) => {
    const len = edLen(st), w = Math.round(30 + Math.sqrt(len) * 16), du = ED_DUR.find(d => d[0] === st.d);
    const rows = [5, 4, 3, 2, 1, 0].map(s => {
      let t = ''; if (st.tie) { const pn = edPrevNote(i, s); t = pn ? '⌒' : ''; } else if (!st.rest) { const n = st.notes.find(q => q.s === s); if (n) { const pn = edPrevNote(i, s); t = edTxt(n, n.x || {}, n.x && n.x.leg && pn ? pn.f : undefined); } }
      return `<span class="edcell">${esc(t)}</span>`;
    }).join('');
    const pm = !st.rest && st.notes.some(n => n.x && n.x.pm) ? 'PM' : st.notes.some(n => n.x && n.x.ring) ? 'LR' : '';
    h += `<div role="button" tabindex="-1" class="edcol${i === ED.sel ? ' on' : ''}${st.rest ? ' rest' : ''}${st.tie ? ' tie' : ''}" data-ed="sel" data-i="${i}" style="width:${w}px" aria-label="Passo ${i + 1}"><span class="eddur">${du ? du[2] : ''}${st.dot ? '.' : ''}${st.tri ? '³' : ''}${st.rest ? ' pausa' : ''}</span><span class="edpm">${pm}</span>${rows}</div>`;
    const a2 = acc + len; if (Math.floor(a2 / 16 + 1e-6) > Math.floor(acc / 16 + 1e-6)) h += '<span class="edbarline" aria-hidden="true"></span>'; acc = a2;
  });
  return `<div class="edcol edlab" aria-hidden="true"><span class="eddur"></span><span class="edpm"></span>${cordaLabels(userAfin()).slice().reverse().map(n => `<span class="edcell">${esc(n)}</span>`).join('')}</div>` + h;
}
function edPalHtml() {
  const st = edCur(), ns = st.rest || st.tie ? [] : st.notes, has = (k) => ns.length && ns.every(n => n.x && (k === 'h' || k === 'p' || k === 'sl' ? n.x.leg === k : n.x[k]));
  const bend = ns.length && ns[0].x && ns[0].x.bend, harm = ns.length && ns[0].x && ns[0].x.harm;
  return `<div class="edrow"><span class="small muted">Duração</span><div class="segrow">${ED_DUR.map(([d, n, sy]) => `<button class="seg${st.d === d ? ' on' : ''}" data-ed="dur" data-d="${d}" title="${n}">${sy} ${n}</button>`).join('')}<button class="seg${st.dot ? ' on' : ''}" data-ed="dot" title="Ponto: soma metade da duração">Ponto</button><button class="seg${st.tri ? ' on' : ''}" data-ed="tri" title="Tercina: 3 no tempo de 2">Tercina</button></div></div>
  <div class="edrow"><span class="small muted">Técnica${ns.length > 1 ? ' (todas as notas do passo)' : ''}</span><div class="segrow">${ED_TEC.map(([k, n, t]) => `<button class="seg${has(k) ? ' on' : ''}" data-ed="tec" data-k="${k}" title="${esc(t)}"${ns.length ? '' : ' disabled'}>${n}</button>`).join('')}
   <span class="edsel"><select data-ed="bend" aria-label="Bend"${ns.length === 1 ? '' : ' disabled'}><option value="0">Bend</option>${ED_BEND.map(([v, n]) => `<option value="${v}"${bend === v && !ns[0].x.rel ? ' selected' : ''}>Bend ${n}</option><option value="${v}r"${bend === v && ns[0].x.rel ? ' selected' : ''}>Bend ${n} e solta</option>`).join('')}</select></span>
   <span class="edsel"><select data-ed="harm" aria-label="Harmônico"${ns.length ? '' : ' disabled'}><option value="">Harmônico</option>${ED_HARM.map(([v, n]) => `<option value="${v}"${harm === v ? ' selected' : ''}>Harm. ${n}</option>`).join('')}</select>${harm && harm !== 'nat' ? `<select data-ed="hx" aria-label="Soa mais alto">${ED_HX.map(([v, n]) => `<option value="${v}"${(ns[0].x.hx || 12) === v ? ' selected' : ''}>Soa ${n} acima</option>`).join('')}</select>` : ''}</span></div></div>`;
}
function edSum() { const tot = ED.ph.steps.reduce((a, s) => a + edLen(s), 0), bars = tot / 16; return `${ED.ph.steps.length} passo${ED.ph.steps.length === 1 ? "" : "s"} · ${Number.isInteger(bars) ? bars : bars.toFixed(2).replace('.', ',')} compasso${bars > 1 ? 's' : ''} de 4/4 · afinação ${TUNINGS[userAfin()].nome}`; }
function edMsg(t) { ED.msg = t || ''; const m = $('#ed-msg'); if (m) m.textContent = ED.msg; }
function edRender(full) {
  const p = $('#ed-pal'); if (!p) return;
  p.innerHTML = edPalHtml(); $('#ed-steps').innerHTML = edStepsHtml(); $('#ed-sum').textContent = edSum(); edDots();
  const on = $('#ed-steps .edcol.on'); if (on) { const box = $('#ed-steps'), r = on.offsetLeft - box.scrollLeft; if (r < 0 || r > box.clientWidth - on.offsetWidth) box.scrollLeft = on.offsetLeft - box.clientWidth / 3; }
  document.querySelectorAll('[data-ed="mode"]').forEach(b => b.classList.toggle('on', b.dataset.m === ED.mode));
  clearTimeout(ED.pt); if (full) edPlayer(); else ED.pt = setTimeout(edPlayer, 400);
}
// player do curso com a frase compilada (conta, repete, sobe BPM, placar com a guitarra ligada)
function edPlayer() {
  const box = $('#ed-player'); if (!box) return; const P = PL.ed; if (P && P.playing) { ED.dirty = true; return; }
  const evs = edCompile(ED.ph); ED.dirty = false;
  if (!evs.some(e => e.chord && e.chord.length)) { box.innerHTML = '<p class="muted small">Ponha pelo menos uma nota no braço para tocar.</p>'; delete PL.ed; return; }
  const bpm = Math.max(30, Math.min(300, +ED.ph.bpm || 80)), alvo = Math.max(bpm, Math.min(300, +ED.ph.alvo || bpm));
  box.innerHTML = playerHtml('ed', evs, userAfin(), { bpm, alvo, sub: 'semicolcheias', ex: 'frase:' + ED.ph.nome.slice(0, 40) });
}
function edChange(fn, keepPlayer) { edPush(); fn(); edSave(); ED.dirty = true; edRender(); void keepPlayer; }
function edInit() { edLoad(); edRender(true); }
// ---------- ações ----------
function edAddStep(after, st) { const i = after === undefined ? ED.sel : after; ED.ph.steps.splice(i + 1, 0, st || { d: edCur().d || ED.durDef, notes: [] }); ED.sel = i + 1; }
function edBoardClick(s, f) {
  if (ED.mode === 'exp') { if (!edHas3d()) { ac(); pluck(A.ctx.currentTime + 0.01, TUNINGS[userAfin()].midi[s] + f, 0.9); } edMsg(`${edNoteName(s, f)} · ${6 - s}ª corda, ${f ? 'casa ' + f : 'solta'} (Explorar: a frase não muda)`); return; }
  edChange(() => {
    const st = edCur(); if (st.rest || st.tie) { st.rest = false; st.tie = false; st.notes = []; }
    const k = st.notes.findIndex(n => n.s === s);
    if (k >= 0 && st.notes[k].f === f) st.notes.splice(k, 1); // clicar de novo tira a nota
    else if (k >= 0) st.notes[k] = { s, f, x: st.notes[k].x };
    else st.notes.push({ s, f });
    if (!edHas3d()) { ac(); pluck(A.ctx.currentTime + 0.01, TUNINGS[userAfin()].midi[s] + f, 0.7); }
  });
  edMsg(`${edNoteName(s, f)} na ${6 - s}ª corda, ${f ? 'casa ' + f : 'solta'} · passo ${ED.sel + 1}`);
}
function edTec(k) {
  const st = edCur(); if (st.rest || st.tie || !st.notes.length) return;
  if ((k === 'h' || k === 'p' || k === 'sl') && (st.notes.length > 1 || !edPrevNote(ED.sel, st.notes[0].s))) { edMsg('Hammer-on, pull-off e slide saem da nota anterior: ponha antes, na mesma corda, a nota de onde a mão sai.'); return; }
  const leg = k === 'h' || k === 'p' || k === 'sl', on = st.notes.every(n => n.x && (leg ? n.x.leg === k : n.x[k]));
  edChange(() => st.notes.forEach(n => { n.x = n.x || {}; if (leg) { if (on) delete n.x.leg; else { n.x.leg = k; delete n.x.tap; } } else if (on) delete n.x[k]; else { n.x[k] = true; if (k === 'tap') delete n.x.leg; if (k === 'dead') { delete n.x.harm; delete n.x.bend; } } }));
  if (!on && k === 'h') { const pn = edPrevNote(ED.sel, st.notes[0].s); if (pn && pn.f > st.notes[0].f) edMsg('Hammer-on costuma ir para uma casa mais alta; para descer, o comum é pull-off.'); }
}
function edAct(a, el) {
  const S = ED.ph.steps;
  if (a === 'sel') { ED.sel = +el.dataset.i; edRender(); return; }
  if (a === 'dur') { const d = +el.dataset.d; ED.durDef = d; edChange(() => { edCur().d = d; }); return; }
  if (a === 'dot') { edChange(() => { const s = edCur(); s.dot = !s.dot; if (s.dot) s.tri = false; }); return; }
  if (a === 'tri') { edChange(() => { const s = edCur(); s.tri = !s.tri; if (s.tri) s.dot = false; }); return; }
  if (a === 'tec') { edTec(el.dataset.k); return; }
  if (a === 'add') { edChange(() => edAddStep()); edMsg('Passo novo: clique no braço para pôr a nota.'); return; }
  if (a === 'rest') { edChange(() => { const s = edCur(); if (s.notes.length || s.tie) edAddStep(); const c = edCur(); c.rest = true; c.tie = false; c.notes = []; }); return; }
  if (a === 'tie') { if (!ED.sel) { edMsg('A ligadura junta este passo ao anterior; o primeiro passo não tem anterior.'); return; } edChange(() => { const s = edCur(); s.tie = !s.tie; if (s.tie) { s.rest = false; s.notes = []; } }); return; }
  if (a === 'delstep') { edChange(() => { if (S.length > 1) { S.splice(ED.sel, 1); ED.sel = Math.max(0, ED.sel - 1); } else S[0] = { d: S[0].d, notes: [] }; }); return; }
  if (a === 'clear') { edChange(() => { ED.ph.steps = [{ d: ED.durDef, notes: [] }]; ED.sel = 0; }); return; }
  if (a === 'undo' || a === 'redo') { const from = a === 'undo' ? ED.undo : ED.redo, to = a === 'undo' ? ED.redo : ED.undo; if (!from.length) return; to.push(JSON.stringify({ ph: ED.ph, sel: ED.sel })); const o = JSON.parse(from.pop()); ED.ph = o.ph; ED.sel = Math.min(o.sel, ED.ph.steps.length - 1); edSave(); edRender(); return; }
  if (a === 'copy') { ED.clip = edClone(edCur()); edMsg(`Passo ${ED.sel + 1} copiado.`); return; }
  if (a === 'paste') { if (!ED.clip) { edMsg('Nada copiado ainda.'); return; } edChange(() => edAddStep(ED.sel, edClone(ED.clip))); return; }
  if (a === 'mode') { ED.mode = el.dataset.m; edRender(); edMsg(ED.mode === 'exp' ? 'Explorar: clique no braço para ouvir as notas; a frase não muda.' : ''); return; }
  if (a === 'play') { if (ED.dirty && !(PL.ed && PL.ed.playing)) edPlayer(); const P = PL.ed; if (!P) { edMsg('Ponha pelo menos uma nota no braço para tocar.'); return; } plToggle(P); return; }
  if (a === 'new') { edChange(() => { ED.ph = edBlank(); ED.sel = 0; }); edRefreshInfo(); return; }
  if (a === 'ex' || a === 'open') { const src = a === 'ex' ? ED_EX[+el.dataset.i] : (store.settings.frases || [])[+el.dataset.i]; if (!src) return; edChange(() => { ED.ph = edClone(src); ED.sel = 0; }); edRefreshInfo(); edMsg(`Aberta: ${src.nome}. Aperte ▶ Tocar.`); return; }
  if (a === 'save') {
    const L = store.settings.frases = store.settings.frases || [], k = L.findIndex(f => f.nome === ED.ph.nome), o = edClone(ED.ph);
    if (k >= 0) L[k] = o; else L.push(o); store.settings.v = Date.now(); saveLocal(); persist('settings'); edRefreshList(); edMsg(`Salva em Minhas frases: ${ED.ph.nome}.`); return;
  }
  if (a === 'del') { const L = store.settings.frases || [], f = L[+el.dataset.i]; if (!f) return; L.splice(+el.dataset.i, 1); store.settings.v = Date.now(); saveLocal(); persist('settings'); edRefreshList(); edMsg(`Apagada: ${f.nome}.`); return; }
}
function edRefreshInfo() { const n = $('#ed-nome'); if (n) { n.value = tt(ED.ph.nome); $('#ed-bpm').value = ED.ph.bpm; $('#ed-alvo').value = ED.ph.alvo; } }
function edRefreshList() { const v = document.createElement('div'); v.innerHTML = viewEditor(); const a = v.querySelector('.edinfo .edlist'), b = $('.edinfo .edlist'); if (a && b) b.replaceWith(a); }
document.addEventListener('click', (e) => {
  if (!$('#ed-pal')) return;
  const hit = e.target.closest && e.target.closest('[data-ec]'); if (hit) { const [s, f] = hit.dataset.ec.split(':').map(Number); edBoardClick(s, f); return; }
  const b = e.target.closest && e.target.closest('button[data-ed],.edcol[data-ed]'); if (b) { e.preventDefault(); edAct(b.dataset.ed, b); }
});
document.addEventListener('change', (e) => {
  const t = e.target; if (!$('#ed-pal') || !t) return;
  if (t.dataset && t.dataset.ed === 'bend') { const v = t.value, st = edCur(); if (!st.notes.length) return; edChange(() => { const x = st.notes[0].x = st.notes[0].x || {}; if (v === '0') { delete x.bend; delete x.rel; } else { x.bend = parseInt(v, 10); x.rel = /r/.test(v); delete x.dead; } }); return; }
  if (t.dataset && t.dataset.ed === 'harm') {
    const v = t.value, st = edCur();
    if (v === 'nat' && st.notes.some(n => HARM_NAT[n.f] === undefined)) { edMsg('Harmônico natural só soa forte em cima dos trastes 12, 7, 5, 4, 9, 19 e 24 (e um pouco no 3). Mude a casa ou use outro tipo.'); t.value = ''; return; }
    edChange(() => st.notes.forEach(n => { n.x = n.x || {}; if (v) { n.x.harm = v; delete n.x.dead; if (v === 'tap' && !n.x.hx) n.x.hx = 12; if ((v === 'pinch' || v === 'semi') && !n.x.hx) n.x.hx = 24; } else { delete n.x.harm; delete n.x.hx; } })); return;
  }
  if (t.dataset && t.dataset.ed === 'hx') { const v = +t.value; edChange(() => edCur().notes.forEach(n => { n.x = n.x || {}; n.x.hx = v; })); return; }
  if (t.id === 'ed-bpm' || t.id === 'ed-alvo') { edChange(() => { ED.ph.bpm = Math.max(30, Math.min(300, +$('#ed-bpm').value || 80)); ED.ph.alvo = Math.max(ED.ph.bpm, Math.min(300, +$('#ed-alvo').value || ED.ph.bpm)); }); edRefreshInfo(); return; }
});
document.addEventListener('input', (e) => { if (e.target && e.target.id === 'ed-nome') { ED.ph.nome = e.target.value.trim() || 'Frase sem nome'; edSave(); } });
document.addEventListener('keydown', (e) => {
  if (!$('#ed-pal')) return; const tg = e.target; if (tg && (/INPUT|SELECT|TEXTAREA/.test(tg.tagName) || tg.isContentEditable)) return;
  const k = e.key, mod = e.ctrlKey || e.metaKey; let a = null;
  if (mod && (k === 'z' || k === 'Z')) a = e.shiftKey ? 'redo' : 'undo'; else if (mod && (k === 'y' || k === 'Y')) a = 'redo'; else if (mod && (k === 'c' || k === 'C')) a = 'copy'; else if (mod && (k === 'v' || k === 'V')) a = 'paste';
  else if (mod || e.altKey) return;
  else if (k === 'Enter') a = 'add'; else if (k === ' ') a = 'play'; else if (k === 'Delete' || k === 'Backspace') a = 'delstep';
  else if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); ED.sel = Math.max(0, Math.min(ED.ph.steps.length - 1, ED.sel + (k === 'ArrowRight' ? 1 : -1))); edRender(); return; }
  if (!a) return; e.preventDefault(); e.stopImmediatePropagation(); edAct(a, {});
}, true);
window.__ed = { ED, PL, get store() { return store; } };

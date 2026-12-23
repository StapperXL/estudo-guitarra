// ===== Acordes no braço: todos os voicings de um acorde, com dedo e função de cada nota, para ouvir junto ou arpejado =====
// Código próprio. Ideia de recurso inspirada em apps de estudo (ex.: Everpoint, AGPL), sem copiar código.
// Também: braço inteiro clicável para tocar notas e medir intervalos. Funciona em qualquer afinação do app.
const ACD = { root: 'E', q: 'm', inv: false, max: 15, sel: 0, ivA: null, mode: 'nota', list: [], pin: null };
const ACD_FN = { '1': 'T', 'b2': 'b9', '2': '9', 'b3': 'b3', '3': '3', '4': '11', '#4': '#11', 'b5': 'b5', '5': '5', '#5': '#5', 'b6': 'b13', '6': '6', 'bb7': '°7', 'b7': 'b7', '7': '7', '9': '9', '11': '11', '13': '13' };
const FN_TXT = { T: 'Tônica: a nota que dá nome ao acorde; é o "chão" dele.', b3: 'Terça menor: é ela que deixa o acorde menor (som mais escuro).', '3': 'Terça maior: é ela que deixa o acorde maior (som mais aberto).', '5': 'Quinta: dá corpo e estabilidade; é a nota que mais pode ser tirada sem mudar o tipo do acorde.', b5: 'Quinta diminuta: deixa o som tenso, típico do diminuto e do meio-diminuto.', '#5': 'Quinta aumentada: som suspenso, sem repouso.', b7: 'Sétima menor: cor de blues e rock; puxa para o próximo acorde.', '7': 'Sétima maior: som suave e sofisticado.', '°7': 'Sétima diminuta: simétrica, muito tensa.', '9': 'Nona (a 2ª uma oitava acima): dá brilho sem mudar a função.', '11': 'Décima primeira (a 4ª): suspende, tira a terça do foco.', '6': 'Sexta: cor doce, comum no pop e no blues.', b9: 'Nona menor: tensão forte.', '#11': 'Décima primeira aumentada: cor lídia.', b13: 'Décima terceira menor: tensão escura.' };
const IV_NOME = ['uníssono', '2ª menor', '2ª maior', '3ª menor', '3ª maior', '4ª justa', 'trítono', '5ª justa', '6ª menor', '6ª maior', '7ª menor', '7ª maior', 'oitava'];
const acdNames = (k) => afinOff(TUNINGS[k].midi) < 0 ? FLAT_NM : SHARP;
// função de cada classe de nota no acorde (T, 3, 5, b7, 9...)
function acdFnMap(root, q) {
  const rp = notePc(root), m = {};
  CHORDS[q].g.forEach(g => { m[mod12(rp + parseDeg(g).semi)] = ACD_FN[g] || g; });
  return m;
}
const acdCls = (fn) => fn === 'T' ? 'raiz' : /3$/.test(fn) && fn.length <= 2 ? 'g3' : /5$/.test(fn) ? 'g5' : /7$/.test(fn) ? 'g7' : 'gx';
// dedos: pestana com o 1 quando precisa; o resto um dedo por casa, sem passar do 4
function acdFingers(fr) {
  const pr = fr.map((f, s) => f === 'x' || f === 0 ? null : { s, f }).filter(Boolean); if (!pr.length) return fr.map(f => f === 0 ? 0 : null);
  const mn = Math.min(...pr.map(p => p.f)), out = fr.map(f => f === 0 ? 0 : null), atMn = pr.filter(p => p.f === mn);
  let rest = pr, next = 1;
  if (pr.length > 4 || (atMn.length > 1 && pr.length > 3)) { atMn.forEach(p => { out[p.s] = 1; }); rest = pr.filter(p => p.f > mn); next = 2; }
  rest.sort((a, b) => a.f - b.f || a.s - b.s).forEach(p => { const want = Math.max(next, p.f - mn + 1); out[p.s] = Math.min(4, want); next = Math.min(4, want) + 1; });
  return out;
}
// todos os voicings tocáveis: até 4 casas de abertura, no máximo 4 dedos (pestana conta 1), notas essenciais presentes
function acdVoicings(root, q, k, inv, maxF) {
  const t = TUNINGS[k].midi, n = t.length, rp = notePc(root), degs = CHORDS[q].g;
  const pcs = new Set(degs.map(g => mod12(rp + parseDeg(g).semi))), power = q === '5' || q === '5add9';
  const opt5 = degs.length >= 4 && degs.includes('5') ? mod12(rp + 7) : -1, need = [...pcs].filter(p => p !== opt5);
  const out = new Map(), fr = Array(n).fill('x');
  const check = () => {
    const snd = []; for (let i = 0; i < n; i++) if (fr[i] !== 'x') snd.push({ i, f: fr[i], m: t[i] + fr[i] });
    if (snd.length < (power ? 2 : 3)) return;
    const bass = snd.reduce((a, b) => b.m < a.m ? b : a);
    if (!inv && mod12(bass.m) !== rp) return;
    const got = new Set(snd.map(x => mod12(x.m))); if (!need.every(p => got.has(p))) return;
    const pr = snd.filter(x => x.f > 0).map(x => x.f), mn = pr.length ? Math.min(...pr) : 0;
    if (pr.length && Math.max(...pr) - mn > 3) return;
    const mx = pr.length ? Math.max(...pr) : 0, open = snd.some(x => x.f === 0);
    if (open && mx >= 5) return;                                          // corda solta com a mão lá em cima: desconfortável
    const first = snd[0].i, last = snd[snd.length - 1].i, gaps = fr.slice(first, last + 1).filter(f => f === 'x').length;
    if (gaps > 1) return;
    const fg = acdFingers(fr); if (fr.some((f, s) => f !== 'x' && f > 0 && !fg[s])) return;
    const used = new Set(fg.filter(x => x > 0));
    const key = fr.join(',');
    const score = gaps * 3 + (6 - snd.length) * 0.6 + (got.has(opt5) || opt5 < 0 ? 0 : 0.8) + (mod12(bass.m) === rp ? 0 : 1.5) + used.size * 0.15;
    out.set(key, { fr: fr.slice(), fg, pos: open ? 0 : mn, open, low: first, n: snd.length, bassPc: mod12(bass.m), score });
  };
  const rec = (s, lo, hi) => {
    if (s === n) { check(); return; }
    fr[s] = 'x'; rec(s + 1, lo, hi);
    for (let f = 0; f <= maxF; f++) {
      if (!pcs.has(mod12(t[s] + f))) continue;
      if (f > 0) { const nlo = Math.min(lo, f), nhi = Math.max(hi, f); if (nhi - nlo > 3) continue; fr[s] = f; rec(s + 1, nlo, nhi); }
      else { fr[s] = 0; rec(s + 1, lo, hi); }
    }
    fr[s] = 'x';
  };
  rec(0, 99, -1);
  // dos parecidos fica o mais cheio; ordem pela posição no braço
  const L = [...out.values()].filter(v => !(v.n <= 3 && [...out.values()].some(w => w !== v && w.n > v.n && w.fr.every((f, i) => v.fr[i] === 'x' || f === v.fr[i]))));
  L.sort((a, b) => a.pos - b.pos || a.score - b.score || a.low - b.low);
  return L.slice(0, 80);
}
function acdChordName() { return ACD.root + ACD.q; }
function viewAcordes() {
  const k = userAfin(), NM = acdNames(k), fn = acdFnMap(ACD.root, ACD.q);
  ACD.list = acdVoicings(ACD.root, ACD.q, k, ACD.inv, ACD.max); if (ACD.pin) ACD.list = ACD.list.filter(v => v.fr[ACD.pin.s] === ACD.pin.f); if (ACD.sel >= ACD.list.length) ACD.sel = 0;
  const legend = CHORDS[ACD.q].g.map(g => { const pc = mod12(notePc(ACD.root) + parseDeg(g).semi), f = ACD_FN[g] || g; return `<span class="acleg ${acdCls(f)}"><b>${esc(f)}</b> ${NM[pc]}</span>`; }).join('');
  return `<section class="band"><h1>Acordes no braço</h1><p class="sub">Escolha o acorde e veja todos os jeitos de montar (voicings) ao longo do braço, com o dedo e a função de cada nota. Clique para ouvir junto ou arpejado. No braço grande, clique em qualquer casa para ouvir a nota ou medir um intervalo.</p>
  <div class="row acctl">
   <label class="inline">Tônica <select id="ac-root">${NM.map((nm, i) => `<option value="${nm}"${notePc(nm) === notePc(ACD.root) ? ' selected' : ''}>${nm}</option>`).join('')}</select></label>
   <label class="inline">Tipo <select id="ac-q">${Object.entries(CHORDS).map(([q, c]) => `<option value="${q}"${q === ACD.q ? ' selected' : ''}>${esc(NM[notePc(ACD.root)] + q)} · ${esc(c.nome)}</option>`).join('')}</select></label>
   <label class="inline">Até a casa <select id="ac-max">${[12, 15, 17, 22].map(v => `<option${v === ACD.max ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
   <label class="inline small"><input type="checkbox" id="ac-inv"${ACD.inv ? ' checked' : ''}> Inversões (outra nota no baixo)</label>
   <span class="muted small">Afinação: <a href="#ajustes">${esc(TUNINGS[k].nome)}</a></span></div>
  <div class="acleg-row">${legend}</div>
  <div class="viz acneck"><div class="vizh"><h2 id="ac-title"></h2><div class="segrow"><button class="primary" data-acplay="strum">▶ Junto</button><button class="ghost" data-acplay="arp">▶ Arpejado</button><button class="seg${ACD.mode === 'nota' ? ' on' : ''}" data-acmode="nota">Clique toca a nota</button><button class="seg${ACD.mode === 'iv' ? ' on' : ''}" data-acmode="iv">Medir intervalo</button><button class="ghost" data-acview id="ac-view">${n3Want() && n3Ok() ? 'Ver em 2D' : 'Ver em 3D'}</button></div></div>
   <div class="fbwrap" id="ac-neck"></div><p class="small" id="ac-info" role="status"></p></div>
  <div class="viz acconst" id="ac-const"></div>
  <h2>${ACD.list.length} voicing${ACD.list.length === 1 ? '' : 's'} de ${esc(NM[notePc(ACD.root)] + ACD.q)}${ACD.pin ? ` com a ${TUNINGS[k].midi.length - ACD.pin.s}ª corda na casa ${ACD.pin.f} <button class="ghost small" data-acunpin>mostrar todos</button>` : ''}</h2>
  ${ACD.list.length ? `<div class="acgrid">${ACD.list.map((v, i) => acdCard(v, i, k, fn, NM)).join('')}</div>` : '<p class="muted">Nenhum voicing com até 4 dedos nesta afinação e região. Tente "Até a casa" maior ou ligue as inversões.</p>'}
  <p class="src">Funções: T = tônica, 3 = terça, 5 = quinta, 7 = sétima, 9/11/13 = extensões. Dedos: 1 indicador, 2 médio, 3 anelar, 4 mínimo; 0 = corda solta.</p></section>`;
}
function acdCard(v, i, k, fn, NM) {
  const t = TUNINGS[k].midi, mn = v.pos, start = mn <= 1 ? 0 : mn - 1, hi = Math.max(start + 4, ...v.fr.filter(f => f !== 'x'));
  const FW = 30, SH = 22, X0 = 30, Y0 = 20, W = X0 + (hi - start) * FW + 12, H = Y0 + SH * (t.length - 1) + 34, lx = (f) => X0 + (f - start) * FW, sy = (s) => Y0 + (t.length - 1 - s) * SH;
  let g = `<svg viewBox="0 0 ${W} ${H}" class="acmini" role="img" aria-label="Voicing ${i + 1}">`;
  g += `<rect x="${X0}" y="${Y0 - 8}" width="${(hi - start) * FW}" height="${SH * (t.length - 1) + 16}" rx="3" class="wood"/>`;
  for (let f = start; f <= hi; f++) g += `<line x1="${lx(f)}" x2="${lx(f)}" y1="${Y0 - 8}" y2="${Y0 + SH * (t.length - 1) + 8}" class="${f === 0 ? 'nut' : 'fret'}"/>`;
  for (let s = 0; s < t.length; s++) g += `<line x1="${X0}" x2="${lx(hi)}" y1="${sy(s)}" y2="${sy(s)}" class="str"/>`;
  if (start > 0) g += `<text x="${lx(start) + FW / 2}" y="${H - 6}" class="fnum">${start + 1}</text>`;
  v.fr.forEach((f, s) => {
    if (f === 'x') { g += `<text x="${X0 - 16}" y="${sy(s) + 5}" class="mute">×</text>`; return; }
    const pc = mod12(t[s] + f), fnc = fn[pc], cx = f === 0 ? X0 - 15 : (lx(f - 1) + lx(f)) / 2;
    g += `<g class="acd ${acdCls(fnc)}"><circle cx="${cx}" cy="${sy(s)}" r="9.5"/><text x="${cx}" y="${sy(s) + 4}">${f === 0 ? 'o' : v.fg[s]}</text></g>`;
  });
  g += `</svg>`;
  const fns = v.fr.map((f, s) => f === 'x' ? 'x' : fn[mod12(t[s] + f)]).join(' ');
  const bassNm = NM[v.bassPc], inv = v.bassPc !== notePc(ACD.root) ? ` / ${bassNm}` : '';
  return `<button class="accard${i === ACD.sel ? ' on' : ''}" data-acsel="${i}"><span class="ach">${v.pos ? `Casa ${v.pos}` : 'Aberto'}${inv ? ` · baixo ${esc(bassNm)}` : ''}</span>${g}<span class="acf mono">${esc(v.fr.join(' '))}</span><span class="acf mono small">${esc(fns)}</span></button>`;
}
// braço inteiro: todas as notas do acorde (cor pela função), o voicing escolhido em destaque com dedo
function acdNeck() {
  const el = $('#ac-neck'); if (!el) return; acdConst();
  if (n3Want() && n3Ok()) { acdNeck3d(el); return; }
  n3Unmount(); el.classList.remove('n3'); const k = userAfin(), t = TUNINGS[k].midi, NM = acdNames(k), fn = acdFnMap(ACD.root, ACD.q), v = ACD.list[ACD.sel];
  const n = t.length, hi = ACD.max, FW = 52, SH = 30, X0 = 58, Y0 = 22, W = X0 + hi * FW + 16, H = Y0 + SH * (n - 1) + 46, lx = (f) => X0 + f * FW, sy = (s) => Y0 + (n - 1 - s) * SH, fx = (f) => f === 0 ? X0 - 22 : (lx(f - 1) + lx(f)) / 2;
  const lab = cordaLabels(k);
  let g = `<svg viewBox="0 0 ${W} ${H}" class="fb acbig" role="img" aria-label="Braço com as notas do acorde">`;
  g += `<rect x="${X0}" y="${Y0 - 12}" width="${hi * FW}" height="${SH * (n - 1) + 24}" rx="3" class="wood"/>`;
  for (let f = 1; f <= hi; f++) { const cx = (lx(f - 1) + lx(f)) / 2, my = Y0 + SH * (n - 1) / 2; if ([3, 5, 7, 9, 15, 17, 19, 21].includes(f)) g += `<circle cx="${cx}" cy="${my}" r="5" class="inlay"/>`; if (f === 12) g += `<circle cx="${cx}" cy="${my - SH}" r="5" class="inlay"/><circle cx="${cx}" cy="${my + SH}" r="5" class="inlay"/>`; g += `<text x="${cx}" y="${H - 8}" class="fnum">${f}</text>`; }
  for (let f = 0; f <= hi; f++) g += `<line x1="${lx(f)}" x2="${lx(f)}" y1="${Y0 - 12}" y2="${Y0 + SH * (n - 1) + 12}" class="${f === 0 ? 'nut' : 'fret'}"/>`;
  for (let s = 0; s < n; s++) { g += `<line x1="${X0 - 34}" x2="${lx(hi)}" y1="${sy(s)}" y2="${sy(s)}" class="str" stroke-width="${(0.8 + (n - 1 - s) * 0.32).toFixed(2)}"/><text x="10" y="${sy(s) + 5}" class="sname">${lab[s]}</text>`; }
  for (let s = 0; s < n; s++) for (let f = 0; f <= hi; f++) {
    const m = t[s] + f, pc = mod12(m), fnc = fn[pc], on = v && v.fr[s] === f;
    g += `<g class="acn${fnc ? ' ' + acdCls(fnc) + ' in' : ''}${on ? ' on' : ''}" data-acs="${s}" data-acf="${f}"><rect x="${fx(f) - FW / 2 + 2}" y="${sy(s) - SH / 2}" width="${FW - 4}" height="${SH}" class="hitc"/>${fnc || on ? `<circle cx="${fx(f)}" cy="${sy(s)}" r="${on ? 13 : 10}"/><text x="${fx(f)}" y="${sy(s) + 4}">${on ? (f === 0 ? 'o' : v.fg[s]) : esc(fnc)}</text>` : ''}</g>`;
  }
  el.innerHTML = g + '</svg>';
  const tt = $('#ac-title'); if (tt && v) tt.textContent = `${NM[notePc(ACD.root)]}${ACD.q} · ${v.pos ? 'casa ' + v.pos : 'posição aberta'} · ${v.fr.join(' ')}`;
}
// braço 3D: mesmas notas e cores; clique abre o mesmo menu
function acdNeck3d(el) {
  const k = userAfin(), t = TUNINGS[k].midi, NM = acdNames(k), fn = acdFnMap(ACD.root, ACD.q), v = ACD.list[ACD.sel], cells = [];
  for (let s = 0; s < t.length; s++) for (let f = 0; f <= ACD.max; f++) { const fnc = fn[mod12(t[s] + f)], on = !!(v && v.fr[s] === f); if (fnc || on) cells.push({ s, f, cls: acdCls(fnc || 'T'), txt: on ? (f === 0 ? 'o' : String(v.fg[s])) : fnc, on }); }
  el.classList.add('n3'); const tok = acdNeck3d.tok = (acdNeck3d.tok || 0) + 1;
  const tt = $('#ac-title'); if (tt && v) tt.textContent = `${NM[notePc(ACD.root)]}${ACD.q} · ${v.pos ? 'casa ' + v.pos : 'posição aberta'} · ${v.fr.join(' ')}`;
  n3Mount(el, { tune: t, hi: ACD.max, cells, onPick: (s, f, rect) => { acdNote(s, f); if (ACD.mode === 'nota') acdMenu({ getBoundingClientRect: () => rect }, s, f); } }).then(ok => { if (!ok && tok === acdNeck3d.tok) { el.classList.remove('n3'); const b = $('#ac-view'); if (b) b.textContent = 'Ver em 3D'; N3.failed = true; acdNeck(); } });
}
// constelação: cada acorde é uma constelação; acende uma estrela por região do braço estudada (aberto/baixo, meio, alto)
const ACD_REG = [['Até a casa 4', (p) => p <= 4], ['Casas 5 a 9', (p) => p >= 5 && p <= 9], ['Casa 10 em diante', (p) => p >= 10]];
function acdConstData() { const st = store.settings || {}; return st.acdConst || {}; }
function acdConstMark(v) {
  if (!v) return; const nm = ACD.root + ACD.q, r = ACD_REG.findIndex(([, ok]) => ok(v.pos || 0)); if (r < 0) return;
  const all = Object.assign({}, acdConstData()), cur = all[nm] || []; if (cur.includes(r)) return;
  all[nm] = cur.concat(r).sort(); store.settings.acdConst = all; store.settings.v = Date.now(); saveLocal(); persist('settings'); acdConst();
}
function acdConst() {
  const el = $('#ac-const'); if (!el) return; const NM = acdNames(userAfin()), nm = ACD.root + ACD.q, got = acdConstData()[nm] || [], full = got.length === ACD_REG.length;
  const done = Object.values(acdConstData()).filter(a => a.length >= ACD_REG.length).length, tot = 12 * Object.keys(CHORDS).length;
  const gs = CHORDS[ACD.q].g.map(g => ACD_FN[g] || g), N = gs.length, P = gs.map((g, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / N + (i % 2 ? .25 : -.1); return [80 + Math.cos(a) * 52, 64 + Math.sin(a) * 44]; });
  let sv = `<svg viewBox="0 -4 160 140" class="acstar" aria-hidden="true">`;
  P.forEach((p, i) => { const q = P[(i + 1) % N]; if (N > 1) sv += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" class="cl${full ? ' on' : ''}"/>`; });
  P.forEach((p, i) => { sv += `<g class="cs ${acdCls(gs[i])}"><circle cx="${p[0]}" cy="${p[1]}" r="13" class="halo"/><circle cx="${p[0]}" cy="${p[1]}" r="6"/><text x="${p[0]}" y="${p[1] + (p[1] < 64 ? -12 : 22)}">${esc(gs[i])}</text></g>`; });
  sv += '</svg>';
  el.innerHTML = `${sv}<div class="acctx"><h2>Constelação de ${esc(NM[notePc(ACD.root)] + ACD.q)}</h2><p class="small">Cada acorde é uma constelação. Ela fica completa quando você estuda um voicing em cada região do braço: escolha um voicing (clique no card) e ele conta.</p>
   <div class="acreg">${ACD_REG.map(([t], i) => `<span class="${got.includes(i) ? 'on' : ''}">${got.includes(i) ? '★' : '☆'} ${t}</span>`).join('')}</div>
   <p class="acmap">★ Mapa de habilidades: <b>${done}</b> de ${tot} constelações completas</p></div>`;
}
function acdPlay(how, fr) {
  const k = userAfin(), t = TUNINGS[k].midi, v = fr || (ACD.list[ACD.sel] && ACD.list[ACD.sel].fr); if (!v) return;
  stopAll('tab'); ac(); const t0 = A.ctx.currentTime + 0.05, ms = v.map((f, s) => f === 'x' ? null : t[s] + f).filter(m => m !== null);
  ms.forEach((m, i) => how === 'arp' ? pluck(t0 + i * 0.32, m, 0.9) : pluck(t0 + i * 0.025, m, 2.2));
}
function acdNote(s, f) {
  const k = userAfin(), t = TUNINGS[k].midi, NM = acdNames(k), m = t[s] + f, pc = mod12(m), fn = acdFnMap(ACD.root, ACD.q)[pc], info = $('#ac-info');
  ac(); stopAll('tab'); pluck(A.ctx.currentTime + 0.02, m, 1.1);
  const oct = Math.floor(m / 12) - 1, nm = `${NM[pc]}${oct}`, pos = `${(t.length - s)}ª corda, casa ${f}`;
  if (ACD.mode === 'iv') {
    if (!ACD.ivA) { ACD.ivA = { s, f, m, nm }; if (info) info.innerHTML = `Nota 1: <b>${nm}</b> (${pos}). Agora clique na segunda nota.`; acdMark(); return; }
    const a = ACD.ivA, d = Math.abs(m - a.m), simple = d % 12, oc = Math.floor(d / 12), iv = d === 12 ? 'oitava' : IV_NOME[simple] + (oc ? (oc === 1 ? ' + 1 oitava' : ` + ${oc} oitavas`) : '');
    pluck(A.ctx.currentTime + 0.6, a.m, 1.1); pluck(A.ctx.currentTime + 1.2, a.m, 1.4); pluck(A.ctx.currentTime + 1.2, m, 1.4);
    if (info) info.innerHTML = `<b>${a.nm} → ${nm}</b>: ${esc(iv)} (${d} semitons, ${m >= a.m ? 'subindo' : 'descendo'}). Toca a 2ª nota, a 1ª e as duas juntas.`;
    ACD.ivA = null; acdMark(s, f); return;
  }
  if (info) info.innerHTML = `<b>${nm}</b> · ${pos}${fn ? ` · função no ${esc(NM[notePc(ACD.root)] + ACD.q)}: <b>${esc(fn)}</b>` : ' · fora do acorde'}`;
}
function acdMark(s2, f2) { document.querySelectorAll('#ac-neck .acn.mk').forEach(x => x.classList.remove('mk')); const a = ACD.ivA; if (a) { const g = document.querySelector(`#ac-neck [data-acs="${a.s}"][data-acf="${a.f}"]`); if (g) g.classList.add('mk'); } }
function acdInit() { acdNeck(); }
function acdRender() { const y = scrollY; $('#main').innerHTML = viewAcordes(); acdInit(); scrollTo(0, y); }
document.addEventListener('change', (e) => {
  const t = e.target; if (!t.id || !t.id.startsWith('ac-')) return;
  if (t.id === 'ac-root') ACD.root = t.value; else if (t.id === 'ac-q') ACD.q = t.value; else if (t.id === 'ac-max') ACD.max = +t.value; else if (t.id === 'ac-inv') ACD.inv = t.checked; else return;
  ACD.sel = 0; ACD.ivA = null; ACD.pin = null; history.replaceState(null, '', '#acordes-' + encodeURIComponent(ACD.root + ACD.q)); acdRender();
});
document.addEventListener('click', (e) => {
  const c = e.target.closest && e.target.closest('[data-acsel],[data-acplay],[data-acmode],[data-acview],#ac-neck .acn'); if (!c) return;
  if (c.dataset.acsel) { ACD.sel = +c.dataset.acsel; document.querySelectorAll('.accard').forEach((x, i) => x.classList.toggle('on', i === ACD.sel)); acdConstMark(ACD.list[ACD.sel]); acdNeck(); acdPlay('strum'); return; }
  if (c.hasAttribute('data-acview')) { const on = !(n3Want() && n3Ok()); n3SetWant(on); if (on) N3.failed = false; c.textContent = on && n3Ok() ? 'Ver em 2D' : 'Ver em 3D'; acdMenuClose(); acdNeck(); return; }
  if (c.dataset.acplay) { acdPlay(c.dataset.acplay); return; }
  if (c.dataset.acmode) { ACD.mode = c.dataset.acmode; ACD.ivA = null; document.querySelectorAll('[data-acmode]').forEach(x => x.classList.toggle('on', x === c)); acdMark(); const i = $('#ac-info'); if (i) i.textContent = ACD.mode === 'iv' ? 'Clique na primeira nota e depois na segunda.' : ''; return; }
  if (c.dataset.acs !== undefined) { acdNote(+c.dataset.acs, +c.dataset.acf); if (ACD.mode === 'nota') acdMenu(c, +c.dataset.acs, +c.dataset.acf); }
});
// menu da nota clicada: ouvir, o que ela faz no acorde, usar como tônica, voicings que usam esta casa, medir intervalo daqui
function acdMenu(el, s, f) {
  acdMenuClose(); const k = userAfin(), t = TUNINGS[k].midi, NM = acdNames(k), m = t[s] + f, pc = mod12(m), fn = acdFnMap(ACD.root, ACD.q)[pc], r = el.getBoundingClientRect();
  const nm = NM[pc] + (Math.floor(m / 12) - 1), cnt = acdVoicings(ACD.root, ACD.q, k, ACD.inv, ACD.max).filter(v => v.fr[s] === f).length;
  document.body.insertAdjacentHTML('beforeend', `<div id="acpop" role="menu"><div class="aph"><b>${nm}</b> · ${t.length - s}ª corda, casa ${f}</div>
   ${fn ? `<p class="apt"><span class="acleg ${acdCls(fn)}"><b>${esc(fn)}</b></span> ${esc(FN_TXT[fn] || '')}</p>` : `<p class="apt muted">Esta nota não está no ${esc(NM[notePc(ACD.root)] + ACD.q)}.</p>`}
   <button data-apm="ouvir" data-s="${s}" data-f="${f}">▶ Ouvir de novo</button>
   ${fn ? `<button data-apm="pin" data-s="${s}" data-f="${f}">Ver os ${cnt} voicing${cnt === 1 ? '' : 's'} que usam esta casa</button>` : ''}
   <button data-apm="root" data-n="${NM[pc]}">Usar ${NM[pc]} como tônica (${esc(NM[pc] + ACD.q)})</button>
   <button data-apm="iv" data-s="${s}" data-f="${f}">Medir intervalo a partir daqui</button></div>`);
  const p = $('#acpop'), w = p.offsetWidth, h = p.offsetHeight;
  p.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; p.style.top = (r.bottom + h + 8 < innerHeight ? r.bottom + 6 : Math.max(8, r.top - h - 6)) + 'px';
}
function acdMenuClose() { const p = $('#acpop'); if (p) p.remove(); }
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('#acpop [data-apm],[data-acunpin]');
  if (!b) { if (!(e.target.closest && e.target.closest('#acpop,#ac-neck .acn,#ac-neck canvas'))) acdMenuClose(); return; }
  if (b.hasAttribute('data-acunpin')) { ACD.pin = null; ACD.sel = 0; acdRender(); return; }
  const a = b.dataset.apm; acdMenuClose();
  if (a === 'ouvir') { ac(); pluck(A.ctx.currentTime + 0.02, TUNINGS[userAfin()].midi[+b.dataset.s] + +b.dataset.f, 1.1); }
  else if (a === 'pin') { ACD.pin = { s: +b.dataset.s, f: +b.dataset.f }; ACD.sel = 0; acdRender(); const g = document.querySelector('.acgrid'); if (g) g.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if (a === 'root') { ACD.root = b.dataset.n; ACD.pin = null; ACD.sel = 0; history.replaceState(null, '', '#acordes-' + encodeURIComponent(ACD.root + ACD.q)); acdRender(); }
  else if (a === 'iv') { ACD.mode = 'iv'; document.querySelectorAll('[data-acmode]').forEach(x => x.classList.toggle('on', x.dataset.acmode === 'iv')); const s = +b.dataset.s, f = +b.dataset.f, t = TUNINGS[userAfin()].midi, NM = acdNames(userAfin()), m = t[s] + f; ACD.ivA = { s, f, m, nm: NM[mod12(m)] + (Math.floor(m / 12) - 1) }; acdMark(); const i = $('#ac-info'); if (i) i.innerHTML = `Nota 1: <b>${ACD.ivA.nm}</b>. Agora clique na segunda nota.`; }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') acdMenuClose(); });
// abre a página já num acorde: #acordes-Em7, #acordes-C#m ...
function acdFromHash(h) {
  const m = /^acordes-(.+)$/.exec(h); if (!m) return;
  try { const c = parseChord(decodeURIComponent(m[1])); ACD.root = c.root; ACD.q = c.q; ACD.sel = 0; } catch (e) { }
}

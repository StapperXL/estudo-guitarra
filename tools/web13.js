// Teste: sons de resultado (vitória, passou, reprovou) e troca de BPM; ajuste de volume em Ajustes.
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const url = process.argv[2] || 'http://127.0.0.1:8765/';
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = [], out = [];
  await p.addInitScript(() => { const O = window.AudioContext; window.AudioContext = class extends O { constructor(...a) { super(...a); window.__ac = this; } }; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/firebase|config/i.test(m.text())) errs.push('console ' + m.text()); });
  await p.goto(url + '#ajustes'); await p.waitForTimeout(700);
  out.push('ajuste: ' + await p.$eval('#setf [name=sfx]', s => s.value + ' (' + s.options[s.selectedIndex].text + ')'));
  for (const k of ['win', 'pass', 'fail', 'bpm']) await p.click(`[data-sfxt="${k}"]`);
  // cada som renderizado fora do tempo real: pico e duração audível
  const med = await p.evaluate(async () => {
    const r = {};
    for (const k of ['win', 'pass', 'fail', 'bpm']) {
      const oc = new OfflineAudioContext(1, 44100 * 2, 44100), m = oc.createGain(); m.gain.value = 0.8; m.connect(oc.destination);
      sfxSynth(k, oc, m, 0, 0.7); const buf = await oc.startRendering(), x = buf.getChannelData(0);
      let pk = 0, last = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > pk) pk = v; if (v > 0.003) last = i; }
      r[k] = { pico: +pk.toFixed(2), dur_s: +(last / 44100).toFixed(2) };
    }
    r.notas = { cem: sfxGrade({ full: true, acc: 1, bends: 0 }), noventa: sfxGrade({ full: true, acc: 0.92, bends: 0 }), baixo: sfxGrade({ full: true, acc: 0.6, bends: 0 }), bendFora: sfxGrade({ full: true, acc: 1, bends: 2, bOk: 1 }), semPlacar: sfxGrade(null), incompleta: sfxGrade({ full: false, acc: 1 }) };
    return r;
  });
  out.push('sons: ' + JSON.stringify(med));
  // desligado: nenhum som
  await p.selectOption('#setf [name=sfx]', '0'); await p.waitForTimeout(200);
  out.push('salvo: ' + await p.evaluate(() => Object.values(localStorage).map(v => { try { return JSON.parse(v); } catch (e) { return null; } }).find(x => x && x.settings).settings.sfx));
  out.push('desligado: vol = ' + await p.evaluate(() => sfxVol()));
  await p.selectOption('#setf [name=sfx]', '0.7'); await p.waitForTimeout(200);
  // escada: a troca de BPM agenda o som 0,2 s antes do tempo 1 da contagem nova
  await p.evaluate(() => { location.hash = 's1d1'; }); await p.waitForTimeout(800);
  await p.evaluate(() => { window.__sfxLog = []; window.__chg = []; let last = null; setInterval(() => { const e = document.querySelector('#b-warm [data-pbpm]'); if (e && e.value !== last) { if (last !== null) window.__chg.push({ v: e.value, t: window.__ac ? +window.__ac.currentTime.toFixed(2) : null }); last = e.value; } }, 20); });
  const W = '#b-warm';
  const opts = await p.$$eval(`${W} [data-pbpm] option`, o => o.map(x => +x.value)), alvo = opts[opts.length - 1], ini = opts[opts.length - 2];
  await p.selectOption(`${W} [data-pbpm]`, String(ini)); await p.uncheck(`${W} [data-pcnt]`); await p.click(`${W} [data-pplay]`);
  const t0 = Date.now(); let up = false;
  while (Date.now() - t0 < 90000) { await p.waitForTimeout(500); if (+await p.$eval(`${W} [data-pbpm]`, e => e.value) === alvo) { up = true; break; } }
  await p.waitForTimeout(300);
  const ev = await p.evaluate(() => window.__sfxLog), chg = await p.evaluate(() => window.__chg);
  out.push(`escada ${ini}→${alvo}: ${up} em ${Math.round((Date.now() - t0) / 1000)} s; sons: ${JSON.stringify(ev.map(x => x.k + (x.at ? ' em ' + x.at.toFixed(2) : '') + ' (agora ' + x.now.toFixed(2) + ')'))}; troca do BPM no menu: ${JSON.stringify(chg)} (o som deve cair ~0,05 s depois e terminar no tempo 1)`);
  await p.click(`${W} [data-pplay]`).catch(() => { });
  out.push('erros: ' + (errs.length ? errs.join(' | ') : 'nenhum'));
  console.log(out.join('\n')); await b.close();
})();

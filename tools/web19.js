// Teste: sessão guiada no piloto automático (avisos, players começam sozinhos, troca de exercício e de bloco). Usa relógio acelerado.
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 860 } }); const errs = [], out = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/#s3d2'); await p.waitForTimeout(600);
  await p.evaluate(() => localStorage.removeItem('gstudo.ses')); await p.reload(); await p.waitForTimeout(600);
  await p.evaluate(() => { document.querySelectorAll('.blocks [data-timer]').forEach(t => t.dataset.timer = '0.25'); }); // 15 s por bloco
  const snap = async () => p.evaluate(() => { const a = document.querySelector('#sesann'), bar = document.querySelector('#sesbar'); const playing = [...document.querySelectorAll('[data-pplay]')].filter(e => e.textContent.startsWith('Paus')).map(e => e.closest('.block') && e.closest('.block').id); const base = [...document.querySelectorAll('[data-bt]')].some(e => /Parar/.test(e.textContent)); return `${bar ? bar.querySelector('.sesn').textContent + ' ' + bar.querySelector('.sest').textContent : 'sem barra'} | aviso: ${a && a.classList.contains('on') ? a.querySelector('.sah').textContent + ' / ' + a.querySelector('.sab').textContent.slice(0, 70) : '-'} | tocando: ${playing.join(',') || '-'}${base ? ' + base' : ''}`; });
  await p.click('[data-ses]'); let last = '';
  for (let i = 0; i < 85; i++) { const s = await snap(); if (s !== last) { out.push(`${i}s ${s}`); last = s; } await p.waitForTimeout(1000); }
  out.push('erros: ' + (errs.join(' | ') || 'nenhum')); console.log(out.join('\n')); await b.close();
})();

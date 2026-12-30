# Gera as duas versões a partir de src/: o site (docs/, publicado no GitHub Pages) e o app do Claude (build/claude-app.html)
import hashlib, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src') + '/'
WEB_URL = os.environ.get('WEB_URL', 'https://stapperxl.github.io/estudo-guitarra/')
COMMON = ['core.js', 'sfxdata.js', 'content.js', 'resumos.js', 'aplic.js', 'plan.js', 'logic.js', 'transp.js', 'afin.js', 'anim.js', 'input.js', 'musicas.js', 'impro.js', 'acordes.js', 'neck3d.js', 'orbit3d.js', 'editor.js', 'home.js']
EXTRA = [f for f in ['score.js', 'rec.js', 'extras.js'] if os.path.exists(SRC + f)]
rd = lambda f: open(SRC + f, encoding='utf-8').read()
shell = rd('shell.html')

def build(files, head=''):
    code = head + '\n'.join(rd(f) for f in files)
    assert '</script' not in code
    return code

# three.js (MIT) para o braço 3D: vai como arquivo ao lado da página (site e app do Claude)
import shutil
THREE = os.path.join(ROOT, 'vendor', 'three.module.min.js')
for d in ('build', 'docs'):
    os.makedirs(os.path.join(ROOT, d, 'lib'), exist_ok=True); shutil.copy(THREE, os.path.join(ROOT, d, 'lib', 'three.module.min.js'))

# Miniatura da biblioteca de artefatos do Claude (vai como arquivo ao lado da página)
shutil.copy(os.path.join(ROOT, 'vendor', 'thumb.jpg'), os.path.join(ROOT, 'build', 'thumb.jpg'))

# 1) app do Claude
os.makedirs(os.path.join(ROOT, 'build'), exist_ok=True)
code = build(COMMON + EXTRA + ['i18n_dict.js', 'i18n.js', 'prat.js', 'ui.js', 'focus.js'], f"const NO_MIC = true; const WEB_APP_URL = {json.dumps(WEB_URL)};\n")
open(os.path.join(ROOT, 'build', 'claude-app.html'), 'w', encoding='utf-8').write(shell.replace('/*__CODE__*/', code))

# 2) site
code = build(COMMON + EXTRA + ['cloudweb.js', 'i18n_dict.js', 'i18n.js', 'prat.js', 'ui.js', 'focus.js'], f"const WEB_BUILD = true; const WEB_APP_URL = {json.dumps(WEB_URL)};\n")
fonts = ''.join(f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{w};font-display:swap;src:url(fonts/{fn}-latin-{w}-normal.woff2) format('woff2')}}"
                for fam, fn, ws in [('Inter', 'inter', [400, 500, 600, 700]), ('JetBrains Mono', 'jetbrains-mono', [400, 500, 600])] for w in ws)
web = shell
web = re.sub(r'<link rel="preconnect"[^>]*>\s*<link rel="preconnect"[^>]*>\s*<link href="https://fonts\.googleapis\.com[^>]*>', '', web)
assert 'fonts.googleapis' not in web
web = web.replace('<style>', '<style>' + fonts, 1)
headx = ('<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#02030a">'
         '<link rel="icon" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/apple-180.png">'
         '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">'
         '<script src="config.js"></script><script src="fb.js" defer onload="window.__fbl&&window.__fbl()"></script>')
web = web.replace('</head>', headx + '</head>', 1)
sw = "<script>if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));</script>"
web = web.replace('</body>', sw + '</body>', 1)
web = web.replace('/*__CODE__*/', code)
out = os.path.join(ROOT, 'docs') + '/'
open(out + 'index.html', 'w', encoding='utf-8').write(web)
if not os.path.exists(out + 'config.js'):
    open(out + 'config.js', 'w').write('// Configuração pública do Firebase (não é senha). Preenchida na publicação.\nwindow.FIREBASE_CONFIG = null;\n')
manifest = {"name": "Guitar Hero App", "short_name": "Guitar Hero", "start_url": "./", "scope": "./", "display": "standalone",
            "background_color": "#02030a", "theme_color": "#02030a", "lang": "pt-BR",
            "icons": [{"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
                      {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png"},
                      {"src": "icons/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}
open(out + 'manifest.webmanifest', 'w').write(json.dumps(manifest, ensure_ascii=False, indent=1))
files = ['./', 'index.html', 'fb.js', 'config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-180.png', 'lib/three.module.min.js'] + ['fonts/' + f for f in sorted(os.listdir(out + 'fonts'))]
ver = hashlib.sha1(web.encode() + open(out + 'fb.js', 'rb').read()).hexdigest()[:10]
swjs = f"""// Guarda o app no aparelho para abrir sem internet. Página: rede primeiro; demais arquivos: cache primeiro.
const V = 'gstudo-{ver}';
const CORE = {json.dumps(files)};
self.addEventListener('install', e => {{ e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); }});
self.addEventListener('activate', e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); }});
self.addEventListener('fetch', e => {{
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (r.mode === 'navigate' || /(\\/|index\\.html|config\\.js)$/.test(u.pathname)) {{
    e.respondWith(fetch(r, {{ cache: 'no-cache' }}).then(res => {{ const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); return res; }}).catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
    return;
  }}
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {{ if (res.ok) {{ const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }} return res; }})));
}});
"""
open(out + 'sw.js', 'w').write(swjs)
print('artifact', os.path.getsize(os.path.join(ROOT, 'build', 'claude-app.html')), 'web', os.path.getsize(out + 'index.html'), 'sw', ver)

# Pós-processamento das imagens da mão 3D renderizadas pelo hand_batch.py (Blender):
# volta a imagem à altura certa (câmera inclinada 20°), deixa a sombra mais leve, esmaece o punho,
# recorta o que é transparente e grava WebP em docs/hand3d/ + o mapa de recortes em src/hand3d.js.
# Uso: python3 tools/hand3d/post_sprites.py /tmp/bl/sprites/raw
import sys, os, glob, json
from PIL import Image
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
raw = sys.argv[1]; out = os.path.join(ROOT, 'docs', 'hand3d'); os.makedirs(out, exist_ok=True)
SC = 2.0; Y_TOP = -110          # 2 px por unidade do SVG; a imagem começa em y = -110 (1ª corda em y = 0)
boxes = {}
for f in sorted(glob.glob(os.path.join(raw, '*.png'))):
    name = os.path.basename(f)[:-4]
    a = np.array(Image.open(f).convert('RGBA').resize((992, 620), Image.LANCZOS)).astype(np.float32)
    lum = a[..., :3].max(axis=2) / 255.0
    a[..., 3] = np.where((lum < 0.06) & (a[..., 3] < 250), a[..., 3] * 0.55, a[..., 3])
    r = np.arange(a.shape[0])[:, None]; a[..., 3] *= np.clip((r - 52) / 110.0, 0, 1) ** 1.3
    a = a.clip(0, 255).astype(np.uint8); ys, xs = np.where(a[..., 3] > 3)
    x0, x1, y0, y1 = xs.min() & ~1, (xs.max() + 2) & ~1, ys.min() & ~1, (ys.max() + 2) & ~1
    Image.fromarray(a[y0:y1, x0:x1]).save(os.path.join(out, name + '.webp'), 'WEBP', quality=80, method=6)
    boxes[name] = [x0 / SC, y0 / SC + Y_TOP, (x1 - x0) / SC, (y1 - y0) / SC]
js = ('// Gerado por tools/hand3d/post_sprites.py. Mão 3D: modelo WebXR Input Profiles "generic-hand" (licença MIT, (c) 2019 Amazon),\n'
      '// posado e renderizado no Blender. Nome da posição -> [x, y, largura, altura] na imagem de referência (dedo 1 na casa 2).\n'
      f'const HAND3D_P0 = 2;\nconst HAND3D = {json.dumps(boxes, separators=(",", ":"))};\n')
open(os.path.join(ROOT, 'src', 'hand3d.js'), 'w').write(js)
tot = sum(os.path.getsize(os.path.join(out, n + '.webp')) for n in boxes)
print(len(boxes), 'imagens,', round(tot / 1024), 'KB no total')

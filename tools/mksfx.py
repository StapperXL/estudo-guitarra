# Gera src/sfxdata.js com os sons de resultado escolhidos pelo usuário (assets/sfx/*.mp3) embutidos em base64
import base64, json, os
D = os.path.join(os.path.dirname(__file__), '..')
M = {'fail': 'falha-galinha.mp3', 'bpm': 'bpm-airport-open.mp3', 'win': 'sucesso-victory.mp3'}
out = {k: 'data:audio/mpeg;base64,' + base64.b64encode(open(os.path.join(D, 'assets/sfx', f), 'rb').read()).decode() for k, f in M.items()}
open(os.path.join(D, 'src/sfxdata.js'), 'w').write('// Sons de resultado enviados pelo usuário (falha, troca de BPM, sucesso), gerado por tools/mksfx.py\nconst SFX_MP3 = ' + json.dumps(out) + ';\n')

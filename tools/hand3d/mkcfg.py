# Converte as chaves levantadas no app ("dedo:corda:desvio[Bcorda][S]") na lista de poses para o Blender
import json, re, sys
keys = set()
for fn in ['/tmp/bl/handcfg.json', '/tmp/bl/handcfg_std.json']:
    keys |= {k for k, _ in json.load(open(fn))}
# extras sistemáticos: pares na mesma corda (hammer/pull) e bends com apoio em todas as cordas
for s in range(6):
    for a, b in [(1, 2), (1, 3), (1, 4), (2, 3), (2, 4), (3, 4)]: keys.add(f'{a}:{s}:0 {b}:{s}:0')
    keys.add(f'1:{s}:0S 2:{s}:0S 3:{s}:0'); keys.add(f'1:{s}:0S 2:{s}:0'); keys.add(f'2:{s}:0S 3:{s}:0S 4:{s}:0')
    for k in (1, 2, 3, 4): keys.add(f'{k}:{s}:0')
    keys.add(f'1:{s}:-1'); keys.add(f'4:{s}:1')
def norm(key):
    if key == 'idle': return 'idle', {}
    F = {}
    for part in key.split():
        m = re.match(r'(\d):(\d):(-?\d+)(B(\d))?(S)?$', part); k, s, d = int(m[1]), int(m[2]), max(-2, min(1, int(m[3])))
        F[str(k)] = {'s': s, 'd': d}
        if m[5] and int(m[5]) - s >= 2: F[str(k)]['b'] = int(m[5])
    name = '_'.join(f"{k}{v['s']}{'m' if v['d'] < 0 else 'p'}{abs(v['d'])}{'b' + str(v['b']) if 'b' in v else ''}" for k, v in sorted(F.items()))
    return name, F
cf = {}
for k in keys:
    n, F = norm(k); cf[n] = F
out = [{'name': n, 'f': F} for n, F in sorted(cf.items(), key=lambda x: (len(x[1]), x[0]))]
json.dump({'opts': {}, 'cfgs': out}, open('/tmp/bl/cfgs.json', 'w'))
print(len(out), 'poses;', sum(1 for x in out if len(x['f']) <= 1), 'de 1 dedo')

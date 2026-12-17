# Mão 3D em lote: uma imagem por posição de mão (dedos 1-4 em corda/casa, pestana, bend com apoio).
# Modelo WebXR Input Profiles generic-hand (MIT, (c) 2019 Amazon). Unidades em mm; 1 unidade do SVG do app = K mm.
import bpy, sys, json, math, os
from mathutils import Vector, Matrix
J = json.load(open(sys.argv[sys.argv.index('--') + 1])); O = J.get('opts', {}); CFGS = J['cfgs']
K = 0.32; FW = 62 * K; SH = 30 * K; P0 = 2; HS = O.get('hs', 0.86); SX = O.get('sx', 1.0)
def fretX(f): return (f - 0.5) * FW
def strY(s): return (s - 5) * SH
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/tmp/bl/npm/package/dist/profiles/generic-hand/left.glb', bone_heuristic='TEMPERANCE')
for o in list(bpy.data.objects):
    if o.type == 'EMPTY' or o.name.startswith('Icosphere'): bpy.data.objects.remove(o, do_unlink=True)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; hand = [o for o in bpy.data.objects if o.type == 'MESH'][0]
FING = ['index', 'middle', 'ring', 'pinky']
CH = {f: [f'{f}-finger-metacarpal', f'{f}-finger-phalanx-proximal', f'{f}-finger-phalanx-intermediate', f'{f}-finger-phalanx-distal', f'{f}-finger-tip'] for f in FING}
CH['thumb'] = ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip']
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones
for f, ch in CH.items():
    prev = eb['wrist']
    for i, n in enumerate(ch):
        b = eb[n]; b.use_connect = False; b.parent = prev
        if i + 1 < len(ch): b.tail = eb[ch[i + 1]].head.copy()
        else: b.tail = b.head + (b.head - eb[ch[i - 1]].head).normalized() * 0.008
        prev = b
eb['wrist'].tail = eb['middle-finger-metacarpal'].head.copy()
rest = {n: eb[n].head.copy() for n in eb.keys()}
bpy.ops.object.mode_set(mode='OBJECT')
Wp, M2, M1, M4 = rest['wrist'], rest['middle-finger-phalanx-proximal'], rest['index-finger-phalanx-proximal'], rest['pinky-finger-phalanx-proximal']
f_ = (M2 - Wp).normalized(); a_ = (M1 - M4); a_ = (a_ - a_.dot(f_) * f_).normalized(); n_arm = f_.cross(a_)
al = math.radians(O.get('tilt', 45))
Ft = Vector((0, -math.cos(al), math.sin(al))); At = Vector((-1, 0, 0)); At = (At - At.dot(Ft) * Ft).normalized(); Nt = Ft.cross(At)
R = Matrix((Ft, At, Nt)).transposed() @ Matrix((f_, a_, n_arm)).transposed().transposed()
def place(ky, kz, kx=0):
    K0 = Vector((fretX(P0 + 1.5) + kx, ky, kz))
    arm.matrix_world = Matrix.Translation(K0) @ Matrix.Diagonal((SX, 1, 1, 1)) @ R.to_4x4() @ Matrix.Scale(1000 * HS, 4) @ Matrix.Translation(-M2)
    bpy.context.view_layer.update()
MAXC = math.radians(O.get('maxCurl', 150))
def solve(ch, T_arm, ZD, cflex=0.75, abd_max=35, perp=0.0, flat=0.0, step=1):
    Jt = [rest[x].copy() for x in ch[1:]]; L = [(Jt[i + 1] - Jt[i]).length for i in range(3)]
    d = (Jt[3] - Jt[0]).normalized(); ax = d.cross(n_arm).normalized()
    if (Matrix.Rotation(0.3, 3, ax) @ d).dot(n_arm) < 0: ax = -ax
    v = T_arm - Jt[0]; vp = v - v.dot(n_arm) * n_arm; dp = d - d.dot(n_arm) * n_arm
    phi = math.atan2(dp.cross(vp).dot(n_arm), dp.dot(vp)); lim = math.radians(abd_max); phi = max(-lim, min(lim, phi))
    Ra = Matrix.Rotation(phi, 3, n_arm); d2 = (Ra @ d).normalized(); ax2 = (Ra @ ax).normalized()
    tu, tw = v.dot(d2), v.dot(n_arm); zu, zw = ZD.dot(d2), ZD.dot(n_arm); best = None
    for a1 in range(-20, 91, step):
        t1 = math.radians(a1)
        for a2 in range(0, 111, step):
            t2 = math.radians(a2); t3 = cflex * t2; T3 = t1 + t2 + t3
            if T3 > MAXC: continue
            x = L[0] * math.cos(t1) + L[1] * math.cos(t1 + t2) + L[2] * math.cos(T3)
            y = L[0] * math.sin(t1) + L[1] * math.sin(t1 + t2) + L[2] * math.sin(T3)
            e = (x - tu) ** 2 + (y - tw) ** 2 + 1e-9 * (a1 * a1 + a2 * a2) + perp * (1 - (math.cos(T3) * zu + math.sin(T3) * zw)) ** 2 + flat * t2 * t2
            if best is None or e < best[0]: best = (e, t1, t2, t3, (x - tu) ** 2 + (y - tw) ** 2)
    _, t1, t2, t3, e2 = best
    dirs = [(Matrix.Rotation(ang, 3, ax2) @ d2).normalized() for ang in (t1, t1 + t2, t1 + t2 + t3)]
    heads = [Jt[0]]
    for i in range(3): heads.append(heads[-1] + dirs[i] * L[i])
    lat = (v - v.dot(d2) * d2 - v.dot(n_arm) * n_arm).length
    return heads, dirs, math.sqrt(e2 + lat * lat)
def apply(ch, heads, dirs):
    for i in range(4):
        nm = ch[i + 1]; pb = arm.pose.bones[nm]; bone = arm.data.bones[nm]; rr = bone.matrix_local.to_3x3(); rd = (rr @ Vector((0, 1, 0))).normalized()
        dd = dirs[min(i, 2)]; pb.matrix = Matrix.Translation(heads[i]) @ (rd.rotation_difference(dd).to_matrix() @ rr).to_4x4(); bpy.context.view_layer.update()
# pele (tom mais avermelhado nas partes salientes) e unhas presas aos ossos
sub = hand.modifiers.new('sub', 'SUBSURF'); sub.levels = sub.render_levels = 2
mat = bpy.data.materials.new('pele'); mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes['Principled BSDF']
bs.inputs['Roughness'].default_value = 0.48; bs.inputs['Subsurface Weight'].default_value = 0.25; bs.inputs['Subsurface Radius'].default_value = (1.0, 0.35, 0.2); bs.inputs['Subsurface Scale'].default_value = 3.0
geo = nt.nodes.new('ShaderNodeNewGeometry'); ramp = nt.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].position = 0.48; ramp.color_ramp.elements[1].position = 0.56
ramp.color_ramp.elements[0].color = (0.70, 0.45, 0.34, 1); ramp.color_ramp.elements[1].color = (0.72, 0.36, 0.29, 1)
nt.links.new(geo.outputs['Pointiness'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], bs.inputs['Base Color'])
hand.data.materials.clear(); hand.data.materials.append(mat)
for p in hand.data.polygons: p.use_smooth = True
nailm = bpy.data.materials.new('unha'); nailm.use_nodes = True; nn = nailm.node_tree.nodes['Principled BSDF']
nn.inputs['Base Color'].default_value = (0.86, 0.62, 0.56, 1); nn.inputs['Roughness'].default_value = 0.22; nn.inputs['Coat Weight'].default_value = 0.4
place(18, 12); mw = arm.matrix_world
for fname in FING + ['thumb']:
    ch = CH[fname]; dn = ch[-2]; head, tip = mw @ rest[dn], mw @ rest[ch[-1]]
    ax = (tip - head).normalized(); dors = (mw.to_3x3() @ (-n_arm)).normalized(); dors = (dors - dors.dot(ax) * ax).normalized(); side = ax.cross(dors).normalized()
    L = (tip - head).length; wdt = HS * {'index': 5.6, 'middle': 6.0, 'ring': 5.6, 'pinky': 4.8, 'thumb': 7.0}[fname]
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1); o = bpy.context.object; o.name = 'unha_' + fname; o.data.materials.append(nailm)
    for p in o.data.polygons: p.use_smooth = True
    Wm = Matrix.Translation(head + ax * L * 0.62 + dors * 3.4 * HS) @ Matrix((side, ax, dors)).transposed().to_4x4() @ Matrix.Diagonal((wdt / 2, L * 0.36, 0.9 * HS, 1))
    o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = dn; bpy.context.view_layer.update(); o.matrix_world = Wm
# braço: só pega sombra (o resto fica transparente) e esconde o que está atrás dele (polegar)
def box(name, x0, x1, y0, y1, z0, z1):
    bpy.ops.mesh.primitive_cube_add(); o = bpy.context.object; o.name = name
    o.scale = ((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2); o.location = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return o
NX = 8 * FW
box('neck', -40, NX + 40, strY(0) - 12 * K, strY(5) + 12 * K, -1, 0).is_shadow_catcher = True
box('body', -40, NX + 40, strY(0) - 12 * K - 25, strY(5) + 12 * K, -40, -1).is_holdout = True
def area(name, loc, rot, energy, size):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = energy; l.size = size; o = bpy.data.objects.new(name, l); o.location = loc; o.rotation_euler = [math.radians(v) for v in rot]; bpy.context.collection.objects.link(o)
area('key', (-60, 160, 260), (-30, -15, 0), 9e5, 160); area('fill', (260, -80, 200), (20, 40, 0), 2.5e5, 220); area('rim', (80, 260, -40), (-110, 0, 0), 3e5, 120)
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.02, 0.02, 0.025, 1); bpy.context.scene.world = w
cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; co = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(co); scn = bpy.context.scene; scn.camera = co
# câmera oblíqua do ponto de vista de quem toca: acima das cordas graves e do lado do corpo da guitarra, olhando para a mão;
# depois o pós-processamento endireita o plano do braço (mapa afim) para casar com o diagrama do app.
ca, cb = O.get('cam', (0.7, 0.7)); dv = Vector((ca, -cb, 1.0)).normalized()
Yc = Vector((0, 1, 0)); Yc = (Yc - Yc.dot(dv) * dv).normalized(); Xc = Yc.cross(dv).normalized()
co.matrix_world = Matrix((Xc, Yc, dv)).transposed().to_4x4()
XL, XR, YT, YB = O.get('xl', -120), O.get('xr', 560), O.get('ytop', -170), 200
PW = lambda xu, yu: Vector((xu * K, -yu * K, 0))
cor = [(xu, yu) for xu in (XL, XR) for yu in (YT, YB)]; uv = [(PW(*c).dot(Xc), PW(*c).dot(Yc)) for c in cor]
u0, u1 = min(a for a, b in uv), max(a for a, b in uv); v0, v1 = min(b for a, b in uv), max(b for a, b in uv)
co.location = Xc * (u0 + u1) / 2 + Yc * (v0 + v1) / 2 + dv * 500
ppm = O.get('ppu', 1.6) / K; rx, ry = int(round((u1 - u0) * ppm)), int(round((v1 - v0) * ppm))
cam.ortho_scale = max(u1 - u0, v1 - v0); scn.render.resolution_x = rx; scn.render.resolution_y = ry; scn.render.resolution_percentage = O.get('pct', 100)
# mapa afim: pixel da saída (2 px por unidade do app, origem em XL, YT) -> pixel da imagem renderizada
def campx(xu, yu): q = PW(xu, yu); return ((q.dot(Xc) - u0) * rx / (u1 - u0), (v1 - q.dot(Yc)) * ry / (v1 - v0))
o0, ox, oy = campx(XL, YT), campx(XL + 0.5, YT), campx(XL, YT + 0.5)
CAMJ = {'xl': XL, 'ytop': YT, 'w': (XR - XL) * 2, 'h': (YB - YT) * 2, 'affine': [ox[0] - o0[0], oy[0] - o0[0], o0[0], ox[1] - o0[1], oy[1] - o0[1], o0[1]]}
scn.render.engine = 'CYCLES'; scn.cycles.samples = O.get('samples', 32); scn.cycles.use_denoising = True; scn.cycles.device = 'CPU'
scn.cycles.max_bounces = 4; scn.cycles.diffuse_bounces = 2; scn.cycles.glossy_bounces = 2; scn.cycles.transmission_bounces = 2; scn.cycles.transparent_max_bounces = 4; scn.cycles.use_adaptive_sampling = True; scn.cycles.adaptive_threshold = 0.02
bs.subsurface_method = O.get('sss', 'BURLEY')
scn.render.film_transparent = True; scn.view_settings.view_transform = 'AgX'; scn.view_settings.look = 'AgX - Medium High Contrast'
scn.render.image_settings.file_format = 'PNG'; scn.render.image_settings.color_mode = 'RGBA'
# posição da mão conforme a corda mais grave apertada (a mão desce para alcançar as graves e sobe para as agudas)
PL = {0: (6, 8), 1: (12, 10), 2: (18, 12), 3: (22, 14), 4: (26, 16), 5: (29, 18)}
PL.update({int(k): tuple(v) for k, v in O.get('place', {}).items()})
out = O.get('out', '/tmp/bl/sprites/raw'); os.makedirs(out, exist_ok=True); report = {}
json.dump(CAMJ, open(os.path.join(out, '_cam.json'), 'w'))
for cfg in CFGS:
    F = cfg['f']; press = [v for v in F.values()]
    smin = min([v['s'] for v in press], default=None); bar = [v for v in press if v.get('b') is not None]
    def tgt_of(k, v, kx):
        if v.get('b') is not None: return Vector((fretX(P0 + k - 1 + v['d']) + 1.0, strY(v['s']) - 1.5, 2.6)), dict(flat=O.get('flat', 6e-5) / HS ** 2, cflex=0.3)
        return Vector((fretX(P0 + k - 1 + v['d']) + O.get('dx', 2.0), strY(v['s']) + O.get('dy', 2.0), O.get('pz', 2.4))), dict(perp=O.get('perp', 4e-5) / HS ** 2)
    if smin is None: ky, kz, kx = O.get('idleK', (20, 13)) + (0,)
    else:
        # procura a posição da mão (altura dos nós dos dedos e deslocamento ao longo do braço) que deixa todos os dedos na nota
        ky0 = strY(min(v['s'] for v in bar)) + O.get('barReach', 54) if bar else PL[smin][0]
        best = None
        for i in range(17):
            t = i / 16; ky, kz = -4 + 40 * t, 5 + 16 * t
            if bar: kz = O.get('barZ', 6) + 4 * t
            for kx in (-21, -14, -7, 0, 7, 14, 21):
                place(ky, kz, kx); mwi = arm.matrix_world.inverted(); ZD = (mwi.to_3x3() @ Vector((0, 0, -1))).normalized(); c = 0.05 * (ky - ky0) ** 2 + 0.1 * kx * kx
                for k, fname in enumerate(FING, start=1):
                    v = F.get(str(k))
                    if v is None: continue
                    tg, kw = tgt_of(k, v, kx); c += (solve(CH[fname], mwi @ tg, ZD, step=4, **kw)[2] * 1000 * HS) ** 2
                if best is None or c < best[0]: best = (c, ky, kz, kx)
        _, ky, kz, kx = best
    place(ky, kz, kx); mwi = arm.matrix_world.inverted(); ZD = (mwi.to_3x3() @ Vector((0, 0, -1))).normalized()
    for pb in arm.pose.bones: pb.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update(); errs = {}
    for k, fname in enumerate(FING, start=1):
        v = F.get(str(k))
        if v is None:
            if O.get('hover', True):
                sref = min(5, max(0, round(sum(v['s'] for v in press) / len(press)) if press else O.get('idleS', 3)))
                tgt = Vector((fretX(P0 + k - 1) + O.get('dx', 2.0), strY(sref) + O.get('dy', 2.0), O.get('hoverZ', 13))); kw = dict(cflex=O.get('hoverFlex', 0.7), perp=O.get('hoverPerp', 1.5e-5) / HS ** 2)
            else:
                tgt = Vector((fretX(P0 + k - 1) + kx * 0.6, ky - O.get('idleDy', 36), max(kz + O.get('idleDz', -3), O.get('idleZmin', 9)))); kw = dict(cflex=O.get('idleFlex', 0.75), perp=O.get('idlePerp', 1e-5) / HS ** 2)
        else: tgt, kw = tgt_of(k, v, kx)
        heads, dirs, err = solve(CH[fname], mwi @ tgt, ZD, **kw); apply(CH[fname], heads, dirs); errs[k] = round(err * 1000 * HS, 1)
    tch = CH['thumb']; cmc = rest[tch[0]]; q = (rest[tch[-1]] - cmc).rotation_difference(mwi @ Vector((fretX(P0 + 0.5) + kx, -22, -26)) - cmc)
    for nme in tch:
        pb = arm.pose.bones[nme]; rr = arm.data.bones[nme].matrix_local.to_3x3()
        pb.matrix = Matrix.Translation(cmc + q @ (rest[nme] - cmc)) @ (q.to_matrix() @ rr).to_4x4(); bpy.context.view_layer.update()
    report[cfg['name']] = {'err': errs, 'k': [round(ky, 1), round(kz, 1), kx]}
    if not O.get('norender'):
        scn.render.filepath = os.path.join(out, cfg['name'] + '.png'); bpy.ops.render.render(write_still=True)
    print('CFG', cfg['name'], json.dumps(errs), json.dumps([round(ky, 1), round(kz, 1), kx]), flush=True)
json.dump(report, open(os.path.join(out, '_erros.json'), 'w'))

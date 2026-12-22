"""야근령 채색, 뼈대, GLB 저장. blender -b --factory-startup -P tools/ghost_rig.py -- in.npz out.glb [preview.png]"""
import bpy, sys, math
import numpy as np
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; data = np.load(a[0]); rng = np.random.default_rng(3)
bpy.ops.wm.read_factory_settings(use_empty=True)
B = lambda v: Vector((v[0], -v[2], v[1]))                      # 게임 좌표(y 위, -z 정면) -> 블렌더
BONES = {'hips': (None, (0, 1.28, .035), (0, 1.5, .04)), 'spine': ('hips', (0, 1.5, .04), (0, 1.8, .065)), 'chest': ('spine', (0, 1.8, .065), (0, 2.1, .05)),
  'neck': ('chest', (0, 2.1, .05), (0, 2.42, .01)), 'head': ('neck', (0, 2.42, .01), (0, 2.75, -.02)), 'jaw': ('head', (0, 2.47, -.02), (0, 2.25, -.14))}
for s, k in (('L', -1), ('R', 1)):
    BONES |= {f'arm{s}': ('chest', (k * .225, 2.09, .045), (k * .36, 1.38, .06)), f'fore{s}': (f'arm{s}', (k * .36, 1.38, .06), (k * .43, .72, -.03)), f'hand{s}': (f'fore{s}', (k * .43, .72, -.03), (k * .45, .3, -.05)),
      f'thigh{s}': ('hips', (k * .088, 1.24, .035), (k * .115, .7, 0)), f'shin{s}': (f'thigh{s}', (k * .115, .7, 0), (k * .13, .1, .03)), f'foot{s}': (f'shin{s}', (k * .13, .1, .03), (k * .133, .04, -.17))}
arm = bpy.data.objects.new('rig', bpy.data.armatures.new('rig')); bpy.context.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
for n, (p, h, t) in BONES.items():
    e = arm.data.edit_bones.new(n); e.head, e.tail = B(h), B(t)
    if p: e.parent = arm.data.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')

def noise(p, f, s): return (np.sin(p[:, 0] * f + s + 2 * np.sin(p[:, 1] * f * .7)) + np.sin(p[:, 1] * f * 1.3 + 2 * np.sin(p[:, 2] * f + s)) + np.sin(p[:, 2] * f * .9 + p[:, 0] * f * .6)) / 3
def mix(a, b, t): t = np.clip(t, 0, 1)[:, None]; return a * (1 - t) + np.array(b) * t
def paint(n, p):   # 선형 색
    x, y, z = p.T; X = np.abs(x); c = np.ones((len(p), 3)); g = noise(p, 37, 1) * .5 + noise(p, 90, 4) * .4; gore = (.035, .003, .002); rot = (.012, .010, .012)
    if n in ('head', 'arms', 'torso', 'legs'):
        c *= (.155, .135, .118); c = mix(c, (.075, .062, .07), .35 + g * 1.1); c = mix(c, (.03, .022, .045), (np.abs(noise(p, 48, 7)) < .045) * .75)      # 멍과 검은 핏줄
        c = mix(c, rot, (noise(p, 14, 9) - .25) * 2.2)                                                                                              # 썩은 자리
        if n == 'head':
            c = mix(c, (.001, .001, .001), 2.1 - np.sqrt((X - .042) ** 2 + (y - 2.54) ** 2 + ((z + .15) * .55) ** 2) / .026)
            m = np.sqrt((x / .046) ** 2 + ((y - 2.36) / .092) ** 2); c = mix(c, gore, (1.55 + g * .6 - m) * 2 * (z < -.06)); c = mix(c, (.002, .0004, .0004), (z > -.150) * (m < .95) * (z < -.03) * 1.)
            c = mix(c, gore, (np.sin(x * 210 + np.sin(y * 20)) * .5 + .35) * (y < 2.3) * (z < -.0) * 1.2)                                         # 턱에서 목으로 흐른 피
        if n == 'arms': c = mix(c, rot, (1.0 - y) / .45); c = mix(c, gore, (.62 - y) * 3 + g)
        if n == 'torso': c = mix(c, gore, (np.sin(x * 95 + np.sin(y * 14) * 1.5) + .4 + (y - 1.95) * 5) * (z < .0) * (X < .1)); c = mix(c, rot, (np.sin((y + .55 * X) * 128) < -.35) * (y > 1.58) * (y < 2.04) * .55)
        if n == 'legs': c = mix(c, rot, (.35 - y) / .35)
    elif n == 'hair': c *= (.004, .0035, .004)
    elif n == 'shirt': c *= (.20, .18, .14); c = mix(c, (.06, .048, .032), .25 + g * 1.2 + (1.6 - y) * .8); c = mix(c, gore, (noise(p, 15, 5) + g * .9 + .1 - np.abs(X - .08) * 2) * (z < .06) * 2.4)
    elif n == 'tie': c *= (.045, .004, .005); c = mix(c, (.008, .002, .002), g + .3)
    elif n == 'pants': c *= (.012, .012, .014); c = mix(c, (.05, .04, .028), g + (.6 - y) * .6)
    elif n == 'teeth': c *= (.30, .22, .11); c = mix(c, (.05, .012, .005), .35 + g + (np.abs(y - 2.36) - .055) * 14)
    return np.clip(c, 0, 1)
LIMIT = {'head': ['neck', 'head', 'jaw'], 'teeth': ['head', 'jaw'], 'hair': ['head'], 'eyes': ['head'], 'tie': ['spine', 'chest'], 'arms': ['arm', 'fore', 'hand'], 'torso': ['hips', 'spine', 'chest'], 'shirt': ['hips', 'spine', 'chest', 'arm', 'fore'], 'pants': ['hips', 'thigh', 'shin'], 'legs': ['thigh', 'shin', 'foot']}
def weights(n, p):
    if n in ('head', 'teeth'):   # 아래턱은 입 가운데를 경계로 따로 움직인다
        y, z = p[:, 1], p[:, 2]; low = (y < 2.36) * 1. if n == 'teeth' else np.clip((2.41 - y) / .1, 0, 1) * np.clip((-.02 - z) / .05, 0, 1)
        nk = np.zeros(len(p)) if n == 'teeth' else np.clip((2.44 - y) / .14, 0, 1) * (1 - low); return LIMIT['head'], np.stack([nk, (1 - nk) * (1 - low), low], 1)
    names = [b for b in BONES if any(b == l or b[:-1] == l for l in LIMIT[n])]; D = []
    for b in names:
        h, t = np.array(BONES[b][1]), np.array(BONES[b][2]); d = t - h; k = np.clip((p - h) @ d / (d @ d), 0, 1); q = np.linalg.norm(p - h - k[:, None] * d, axis=1)
        if b[-1] in 'LR': q = q + np.where(p[:, 0] * (-1 if b[-1] == 'L' else 1) < -.004, 9, 0)
        if n == 'shirt': q = q * (1 if b[-1] in 'LR' else .55)                    # 몸통은 굵으니 팔보다 우선
        D.append(q)
    w = 1 / np.maximum(np.array(D).T, .004) ** 6; w[w < np.sort(w, 1)[:, [-min(4, len(names))]]] = 0
    return names, w / w.sum(1, keepdims=True)
def material(n, rough, emit=None):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 1
    else: v = m.node_tree.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Color'; m.node_tree.links.new(v.outputs[0], b.inputs['Base Color'])
    return m
skin, cloth, wet = material('skin', .42), material('cloth', .85), material('teeth', .18)
objs = []
def add(n, v, t, budget, mat):
    me = bpy.data.meshes.new(n); me.from_pydata([B(p) for p in v.tolist()], [], t.tolist()); o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    if len(t) > budget: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = budget / len(t); bpy.ops.object.modifier_apply(modifier='d')
    me = o.data; q = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', q); q = q.reshape(-1, 3); p = np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1)
    col = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); col.data.foreach_set('color', np.c_[paint(n, p), np.ones(len(p))].astype('f4').ravel())
    names, w = weights(n, p)
    for j, b in enumerate(names):
        vg = o.vertex_groups.new(name=b)
        for i in np.nonzero(w[:, j] > .01)[0]: vg.add([int(i)], float(w[i, j]), 'REPLACE')
    me.materials.append(mat); me.shade_smooth(); o.select_set(False); objs.append(o)
for n, k, m in [('head', 15000, skin), ('teeth', 3500, wet), ('hair', 99999, material('hair', .5)), ('arms', 9000, skin), ('torso', 7000, skin), ('shirt', 9000, cloth), ('tie', 900, cloth), ('pants', 5000, cloth), ('legs', 5000, skin)]: add(n, data[n + '_v'], data[n + '_t'], k, m)
def balls(n, r, z, mat):
    V, T = [], []
    for s in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=r); o = bpy.context.object; me = o.data; me.calc_loop_triangles(); k = len(V)
        V += [(v.co.x + s * .042, v.co.z + 2.54, -v.co.y + z) for v in me.vertices]; T += [[i + k for i in t.vertices] for t in me.loop_triangles]; bpy.data.objects.remove(o)
    add(n, np.array(V), np.array(T), 9999, mat)
balls('eyes', .0052, -.118, material('eyes', .3, (1, .82, .62)))   # 구멍 깊은 곳의 점 같은 빛
for o in objs: o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); body = objs[0]; body.name = 'ghost'
body.parent = arm; body.modifiers.new('rig', 'ARMATURE').object = arm
print('TRIS', sum(len(p.vertices) - 2 for p in body.data.polygons))
bpy.ops.export_scene.gltf(filepath=a[1], export_format='GLB', export_yup=True, export_animations=False, export_vertex_color='MATERIAL')
if len(a) > 2:
    sc = bpy.context.scene; sc.render.resolution_x, sc.render.resolution_y = 1500, 1000; sc.render.filepath = a[2]
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.03, .035, .04, 1)
    def light(loc, e, s): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector((0, 0, 1.7)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    light((1.6, 3.2, 3), 90, 1); light((-3, 1, 2), 35, 1); light((0, -3, 3.2), 60, 1)
    for x, r in ((-1.05, 0), (.1, 2.4)):
        if x > 0:
            c = arm.copy(); b2 = body.copy(); sc.collection.objects.link(c); sc.collection.objects.link(b2); b2.parent = c; b2.modifiers['rig'].object = c; c.location.x = x; c.rotation_euler.z = r
        else: arm.location.x = x
    big = body.copy(); ar = arm.copy(); sc.collection.objects.link(ar); sc.collection.objects.link(big); big.parent = ar; big.modifiers['rig'].object = ar; ar.scale = (3.4,) * 3; ar.location = (1.45, -.6, -7.25)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.location = (.25, 6.4, 1.45); cam.rotation_euler = (math.pi / 2, 0, math.pi); cam.data.lens = 48; sc.collection.objects.link(cam); sc.camera = cam
    bpy.ops.render.render(write_still=True)

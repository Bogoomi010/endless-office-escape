"""사무 가구 모델링. blender -b --factory-startup -P tools/office.py -- 스캔책상.gltf out.glb [preview.png]
게임 좌표(y 위, 앉는 쪽 +z)로 치수를 적는다. 재질 이름은 src/main.js의 loadModels가 읽는다."""
import bpy, sys, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c, r, m=0):
    x = bpy.data.materials.new(n); x.use_nodes = True; b = next(k for k in x.node_tree.nodes if k.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m; return x
top, metal, fabric, black, screen, cushion, paper, mug, wood = mat('top', (.52, .52, .49), .42), mat('metal', (.32, .33, .34), .38, .3), mat('fabric', (.2, .22, .24), .95), mat('plastic', (.012, .012, .014), .45), mat('screen', (.005, .006, .008), .15), mat('cushion', (.022, .024, .03), .95), mat('paper', (.6, .58, .5), .9), mat('mug', (.35, .05, .04), .3), mat('wood', (.2, .08, .04), .35)
group = []
def done(o, m, bevel=0, seg=2):
    o.data.materials.clear(); o.data.materials.append(m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'
    group.append(o); return o
def box(w, h, d, x, y, z, m, bevel=.004, rx=0, ry=0, rz=0, seg=1):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -z, y), rotation=(rx, -rz, ry)); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False); return done(o, m, bevel, seg)
def cyl(r, h, x, y, z, m, r2=None, n=14, rx=0, ry=0):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h, location=(x, -z, y), rotation=(rx, 0, ry)); return done(bpy.context.object, m)
def pack(name):
    global group
    for o in group:
        bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    for o in group: o.select_set(True)
    bpy.context.view_layer.objects.active = group[0]
    if len(group) > 1: bpy.ops.object.join()
    o = group[0]; o.name = o.data.name = name; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.context.scene.cursor.location = (0, 0, 0); bpy.ops.object.origin_set(type='ORIGIN_CURSOR'); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
    print(name, sum(len(p.vertices) - 2 for p in o.data.polygons)); group = []
# 책상 한 자리: 폭 1.47, z 0(칸막이) ~ .83
box(1.45, .03, .78, 0, .735, .43, top, .006, seg=2)
for x in (-.68, .68):
    box(.045, .70, .045, x, .36, .12, metal); box(.045, .70, .045, x, .36, .74, metal); box(.045, .045, .62, x, .69, .43, metal); box(.05, .02, .66, x, .012, .43, metal)
box(1.3, .04, .04, 0, .69, .12, metal); box(.9, .05, .12, 0, .62, .1, metal); pack('seat')
box(1.44, .54, .03, 0, 1.03, 0, fabric, .008, seg=2); box(1.47, .022, .04, 0, 1.31, 0, metal); box(1.47, .022, .04, 0, .765, 0, metal); pack('screenwall')
box(.03, 1.18, 1.66, 0, .66, 0, fabric, .008); box(.04, .025, 1.7, 0, 1.265, 0, metal); box(.04, .05, 1.7, 0, .035, 0, metal)
for z in (-.84, .84): box(.042, 1.25, .025, 0, .64, z, metal)
pack('sidewall')
# 모니터
box(.60, .355, .022, 0, 1.13, .2, black, .006, rx=.06, seg=2); box(.26, .2, .03, 0, 1.13, .183, black, .012, rx=.06); box(.05, .24, .022, 0, .9, .165, black, .004); box(.24, .012, .17, 0, .757, .19, black, .005); pack('monitor')
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -.2135, 1.133), rotation=(math.pi / 2 + .06, 0, 0)); o = bpy.context.object; o.scale = (.572, .322, 1); done(o, screen); pack('display')
# 책상 위 잡동사니
box(.43, .014, .135, 0, .759, .5, black, .004)
for k in range(5): box(.41, .008, .019, 0, .769, .45 + k * .0245, metal if k == 4 else black, .003)
bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=1, location=(.32, -.52, .752)); o = bpy.context.object; o.scale = (.03, .05, .028); done(o, black)
pack('gear'); box(.19, .43, .42, .6, .235, .33, black, .008); box(.02, .02, .006, .6, .4, .542, metal, 0); pack('tower')
cyl(.04, .095, -.42, .797, .3, mug); cyl(.034, .004, -.42, .842, .3, black)
bpy.ops.mesh.primitive_torus_add(major_radius=.026, minor_radius=.006, major_segments=12, minor_segments=5, location=(-.465, -.3, .8), rotation=(math.pi / 2, 0, 0)); done(bpy.context.object, mug)
for i, (x, z, r) in enumerate([(-.5, .55, .2), (-.48, .56, -.1), (-.51, .54, .45)]): box(.21, .004, .297, x, .7525 + i * .005, z, paper, 0, ry=r)
box(.24, .06, .31, .5, .78, .2, paper, .002, ry=.08); box(.25, .012, .32, .5, .815, .2, mug, .002, ry=.1); pack('clutter')
# 사무 의자: 등이 +z, 원점은 바닥 중심
for k in range(5):
    t = k * math.tau / 5; box(.04, .03, .28, math.sin(t) * .15, .085, math.cos(t) * .15, black, .008, ry=t, rx=0); cyl(.026, .022, math.sin(t) * .28, .028, math.cos(t) * .28, black, n=10, rx=math.pi / 2, ry=t + math.pi / 2)
cyl(.035, .06, 0, .1, 0, black, n=10); cyl(.024, .3, 0, .26, 0, metal, n=10); box(.2, .035, .24, 0, .415, .02, black, .008)
s = box(.49, .085, .48, 0, .475, -.01, cushion, .035, seg=3)
bpy.ops.mesh.primitive_grid_add(x_subdivisions=10, y_subdivisions=8, size=1); o = bpy.context.object
for v in o.data.vertices:
    u, t = v.co.x, v.co.y + .5; w = .23 * (1 - .22 * t ** 3); v.co = Vector((u * 2 * w, -(.245 - .22 * u * u + .07 * math.sin(t * 3) - .03 * math.cos(t * 5) + t * .06), .60 + t * .5 - .05 * (2 * u) ** 4 * t))
d = o.modifiers.new('s', 'SOLIDIFY'); d.thickness = .028; d.offset = 0; done(o, cushion, .008)
box(.06, .42, .02, 0, .6, .305, black, .006, rx=-.08); box(.07, .025, .22, 0, .42, .2, black, .006)
for x in (-.27, .27): box(.03, .2, .04, x, .55, .02, black, .006); box(.055, .025, .25, x, .665, .0, black, .01, seg=2); box(.08, .02, .04, x * .85, .45, .02, black, .004)
pack('chair')
# 회의 탁자
box(2.8, .04, 1.3, 0, .745, 0, wood, .012, seg=3)
for x in (-.95, .95): box(.09, .66, .09, x, .37, 0, metal, .01); box(.1, .03, 1.0, x, .025, 0, metal, .01); box(.08, .03, .9, x, .71, 0, metal, .006)
box(1.9, .05, .04, 0, .68, 0, metal); pack('meeting')
old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=a[0]); new = [o for o in bpy.data.objects if o not in old and o.type == 'MESH']; group = new[:]
for o in new: w = o.matrix_world.copy(); o.parent = None; o.matrix_world = w
pack('olddesk')
d = bpy.data.objects['olddesk']; print('OLD', [tuple(round(c, 2) for c in b) for b in (d.bound_box[0], d.bound_box[6])])
for o in list(bpy.data.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o)
for im in bpy.data.images: 
    if im.size[0] > 1024: im.scale(1024, 1024)
bpy.ops.export_scene.gltf(filepath=a[1], export_format='GLB', export_yup=True, export_animations=False, export_image_format='WEBP', export_image_quality=80)
if len(a) > 2:
    sc = bpy.context.scene; sc.render.resolution_x, sc.render.resolution_y = 1500, 800; sc.render.filepath = a[2]
    O = bpy.data.objects; seat = [O[n] for n in ('seat', 'screenwall', 'monitor', 'display', 'gear', 'tower', 'clutter')]
    def put(o, x, y, r=0): c = o.copy(); sc.collection.objects.link(c); c.location = (x, y, 0); c.rotation_euler.z = r
    for x in (-.74, .74):
        for o in seat: put(o, x, 0)
        put(O['chair'], x, -1.15, .3 * x)
    for x in (-1.47, 0, 1.47): put(O['sidewall'], x, 0)
    put(O['olddesk'], 3.2, .2); put(O['olddesk'], 3.2, 2.6, math.pi); put(O['chair'], 3.1, -1); put(O['meeting'], -3.4, .8)
    for n in ('seat', 'screenwall', 'sidewall', 'monitor', 'display', 'gear', 'tower', 'clutter', 'chair', 'meeting', 'olddesk'): O[n].hide_render = True
    bpy.ops.mesh.primitive_plane_add(size=30); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .37, .4, 1)
    l = bpy.data.lights.new('l', 'AREA'); l.energy = 350; l.size = 3; o = bpy.data.objects.new('l', l); o.location = (2, -4, 5); o.rotation_euler = (.75, 0, .35); sc.collection.objects.link(o)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.location = (.9, -5.6, 2.9); cam.rotation_euler = (1.17, 0, .12); cam.data.lens = 30; sc.collection.objects.link(cam); sc.camera = cam
    bpy.ops.render.render(write_still=True)

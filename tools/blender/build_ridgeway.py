"""Builds the Ridgeway Ring trackside scenery in Blender and exports public/ridgeway-props.glb.

Run:  blender --background --factory-startup --python tools/blender/build_ridgeway.py
Reads tools/ridgeway-track.json (node tools/export-track.mjs ridgeway).
World axes match the game: x east, y north, z up (glTF export converts to y-up).
Objects whose name starts with "rotor" spin in game; "screen" glows.
"""
import bpy, bmesh, json, math, os, random
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
data = json.load(open(os.path.join(ROOT, 'tools', 'ridgeway-track.json')))
road = data['road']                     # [x, y, z, heading, curvature]
N = len(road)
G = data['grid']
rng = random.Random(7)

# ---------------------------------------------------------------- scene reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
collection = bpy.data.collections.new('Ridgeway props')
scene.collection.children.link(collection)

def ground(x, y):
    fx = min(max((x - G['x0']) / G['cell'], 0), G['nx'] - 1.001)
    fy = min(max((y - G['y0']) / G['cell'], 0), G['ny'] - 1.001)
    ix, iy = int(fx), int(fy); u, v = fx - ix, fy - iy
    h = G['heights']; o = iy * G['nx'] + ix
    return (h[o] * (1 - u) + h[o + 1] * u) * (1 - v) + (h[o + G['nx']] * (1 - u) + h[o + G['nx'] + 1] * u) * v

def clearance(x, y):
    return min(math.hypot(p[0] - x, p[1] - y) for p in road[::2])

def frame(i):
    x, y, z, h, k = road[i % N]
    f = Vector((math.sin(h), math.cos(h), 0)); r = Vector((math.cos(h), -math.sin(h), 0))
    return Vector((x, y, z)), f, r, h

# ---------------------------------------------------------------- materials
mats = {}
def mat(name, color, rough=.7, metal=0., emit=None):
    if name in mats: return mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = 1.0
    mats[name] = m
    return m

def srgb(hexcode):
    c = [int(hexcode[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v + .055) / 1.055) ** 2.4 if v > .04045 else v / 12.92 for v in c)

CONCRETE = mat('concrete', srgb('b9b6ad'), .9)
DARK = mat('graphite', srgb('1d2328'), .6)
STEEL = mat('steel', srgb('9aa3a8'), .35, .8)
GLASS = mat('glass', srgb('263a48'), .08, .6)
LIME = mat('lime', srgb('d8ff52'), .5, 0, emit=srgb('6a7d20'))
WHITE = mat('white', srgb('eeeeea'), .6)
RED = mat('red', srgb('d63a2c'), .55)
ORANGE = mat('orange', srgb('f08a24'), .6)
ROOF = mat('roof', srgb('6b4b3a'), .8)
WOOD = mat('barn', srgb('8e3b2c'), .85)
ASPH = mat('pitlane', srgb('3f4345'), .95)
SEATS = [mat('seat_' + c, srgb(c), .6) for c in ('2f6fb5', 'd8ff52', 'e7e7e7', 'c8352b')]
SCREEN = mat('screen', srgb('101820'), .2, 0, emit=srgb('2a8bd8'))

# ---------------------------------------------------------------- mesh helpers
parts = {}   # material -> bmesh, merged per object group to keep draw calls low

def bm_for(group, material):
    key = (group, material.name)
    if key not in parts: parts[key] = (bmesh.new(), material, group)
    return parts[key][0]

def box(group, material, center, size, yaw=0.0, pitch=0.0):
    bm = bm_for(group, material)
    m = Matrix.Translation(center) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(pitch, 4, 'X') @ Matrix.Diagonal((*size, 1))
    bmesh.ops.create_cube(bm, size=1, matrix=m)

def cylinder(group, material, base, height, radius, segs=12, yaw=0.0, top=None, axis=None):
    bm = bm_for(group, material)
    rot = Matrix.Identity(4) if axis is None else axis
    m = Matrix.Translation(base) @ rot @ Matrix.Translation((0, 0, height / 2))
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=radius, radius2=radius if top is None else top, depth=height, matrix=m)

def finish(name_prefix=''):
    objs = []
    for (group, mname), (bm, material, g) in parts.items():
        me = bpy.data.meshes.new(group + '_' + mname)
        bm.to_mesh(me); bm.free()
        for poly in me.polygons: poly.use_smooth = False
        ob = bpy.data.objects.new(group + ('_' + mname if not group.startswith('rotor') else ''), me)
        ob.data.materials.append(material)
        collection.objects.link(ob)
        objs.append(ob)
    parts.clear()
    return objs

def text(group, body, material, loc, yaw, size, depth=.08, align='CENTER'):
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body = body; cu.size = size; cu.extrude = depth
    cu.align_x = align; cu.align_y = 'CENTER'
    ob = bpy.data.objects.new('txt', cu); collection.objects.link(ob)
    ob.rotation_euler = (math.pi / 2, 0, yaw); ob.location = loc
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    me.transform(ob.matrix_world)
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)
    bm = bm_for(group, material); bm.from_mesh(me); bpy.data.meshes.remove(me)

# ---------------------------------------------------------------- pit complex (west of the pit straight)
def pit_complex():
    g = 'pits'
    y0, y1 = -60.0, 150.0
    zc = ground(-30, 45)
    # pit lane slab and building
    box(g, ASPH, Vector((-19, (y0 + y1) / 2, zc - .2)), (7.6, y1 - y0, .42))
    box(g, WHITE, Vector((-15.9, (y0 + y1) / 2, zc + .02)), (.18, y1 - y0, .02))
    depth, x = 16.0, -31.0
    box(g, CONCRETE, Vector((x, (y0 + y1) / 2, zc + 3)), (depth, y1 - y0, 6))           # garages
    box(g, CONCRETE, Vector((x - 1.5, (y0 + y1) / 2, zc - 2)), (depth + 3, y1 - y0, 4))   # foundation
    box(g, GLASS, Vector((x + .6, (y0 + y1) / 2, zc + 8.2)), (depth - 1, y1 - y0 - 2, 4.4))  # hospitality glass
    box(g, DARK, Vector((x - .2, (y0 + y1) / 2, zc + 10.7)), (depth + 3.5, y1 - y0 + 3, .6))   # roof slab
    box(g, DARK, Vector((x + depth / 2 + 1.6, (y0 + y1) / 2, zc + 6.3)), (.5, y1 - y0, 1.3))     # fascia band
    for k in range(int((y1 - y0) / 9)):
        y = y0 + 4.5 + k * 9
        box(g, DARK, Vector((x + depth / 2 + .02, y, zc + 2.4)), (.2, 7, 4.6))          # door recess
        box(g, WHITE if k % 3 else LIME, Vector((x + depth / 2 + .14, y, zc + 2.4)), (.05, 6.6, 4.2))  # roller door
        box(g, STEEL, Vector((x + depth / 2 + .2, y + 4.5, zc + 3)), (.25, .5, 6))
    for k in range(6):
        text(g, 'RIDGEWAY RING' if k % 2 == 0 else 'APEX GT', LIME, Vector((x + depth / 2 + 1.9, y0 + 18 + k * 33, zc + 6.3)), math.pi / 2, 1.0)
    # pit wall with gantries
    box(g, CONCRETE, Vector((-15.6, (y0 + y1) / 2, zc + .6)), (.5, y1 - y0, 1.2))
    for k in range(10):
        y = y0 + 10 + k * 20
        box(g, DARK, Vector((-16.4, y, zc + 2.2)), (1.4, 5, .2))
        box(g, STEEL, Vector((-16.4, y, zc + 1.4)), (.15, .15, 1.6))
    # control tower
    tx, ty = -52.0, 4.0; tz = ground(tx, ty)
    cylinder(g, CONCRETE, Vector((tx, ty, tz - 2)), 22, 4.2, 24)
    cylinder(g, GLASS, Vector((tx, ty, tz + 20)), 4, 7.5, 24, top=8.5)
    cylinder(g, DARK, Vector((tx, ty, tz + 24)), .7, 9.2, 24)
    cylinder(g, STEEL, Vector((tx, ty, tz + 24.7)), 9, .18, 8)
    text(g, 'RR', LIME, Vector((tx + 8.6, ty, tz + 22)), math.pi / 2, 3.0)
    # paddock buildings behind
    for k in range(4):
        px, py = -78.0, -20 + k * 42; pz = ground(px, py)
        box(g, WHITE, Vector((px, py, pz + 2.5)), (22, 30, 7))
        box(g, GLASS, Vector((px + 11.05, py, pz + 3.5)), (.1, 26, 3.2))
        box(g, DARK, Vector((px, py, pz + 6.2)), (23, 31, .4))
    finish()

# ---------------------------------------------------------------- grandstands
def grandstand(name, cx, cy, yaw, width, rows=12, roof=True):
    g = name
    cz = ground(cx, cy)
    fwd = Vector((math.sin(yaw), math.cos(yaw), 0))     # towards the track
    side = Vector((math.cos(yaw), -math.sin(yaw), 0))
    box(g, CONCRETE, Vector((cx, cy, cz - 1)) - fwd * (rows * .45), (width, rows * .9 + 2, 3), yaw=-yaw)
    crowd = mats.get('crowd') or mat('crowd', srgb('777777'), .9)
    for r in range(rows):
        c = Vector((cx, cy, cz + 1 + r * .55)) - fwd * (r * .9)
        box(g, CONCRETE, c - Vector((0, 0, .3)), (width, .9, .6 + r * .0), yaw=-yaw)
        box(g, SEATS[(r // 3) % 4], c + Vector((0, 0, .12)), (width - .6, .5, .3), yaw=-yaw)
        # spectators: little coloured blocks, randomly gapped
        for s in range(int(width / .9)):
            if rng.random() < .35: continue
            p = c + side * (-width / 2 + .45 + s * .9) + Vector((0, 0, .55))
            box('crowd_' + name, SEATS[rng.randrange(4)] if rng.random() < .5 else crowd, p, (.42, .35, .62 + rng.random() * .15), yaw=-yaw)
    back = Vector((cx, cy, cz)) - fwd * (rows * .9 + .5)
    box(g, CONCRETE, back + Vector((0, 0, rows * .55 / 2 + 1.5)), (width, .5, rows * .55 + 4), yaw=-yaw)
    if roof:
        h = rows * .55 + 6.5
        for s in range(5):
            p = back + side * (-width / 2 + 1 + s * (width - 2) / 4)
            box(g, STEEL, p + Vector((0, 0, h / 2)), (.35, .35, h), yaw=-yaw)
        box(g, WHITE, back + fwd * (rows * .45 + 1) + Vector((0, 0, h + .3)), (width + 2, rows * .9 + 4, .35), yaw=-yaw, pitch=-.06)
        text(g, name.replace('_', ' ').upper(), LIME, back + fwd * (rows * .9 + 3.2) + Vector((0, 0, h - .5)), -yaw + math.pi, .9)
    finish()

def stands():
    # main grandstand opposite the pits, if there's room
    placed = []
    for y in (40, 10, 70):
        if clearance(30, y) > 22: grandstand('main_grandstand', 30, y, -math.pi / 2, 80, 14); placed.append('main'); break
    # outside of named corners
    for c in data['named']:
        i = c['i']
        p, f, r, h = frame(i)
        k = road[i][4]
        out = -1 if k > 0 else 1          # outside of the bend
        for dist in (34, 40, 48):
            q = p + r * out * dist
            if clearance(q.x, q.y) > dist - 6:
                yaw = math.atan2(-r.x * out, -r.y * out)   # face back towards the track
                grandstand(c['name'].lower().replace(' ', '_') + '_stand', q.x, q.y, yaw, 46 if c['name'] in ('La Source', 'Parabolica', 'Bus Stop') else 30, 10 if c['name'] in ('La Source', 'Parabolica') else 7, roof=c['name'] in ('La Source', 'Parabolica', 'Bus Stop'))
                placed.append(c['name']); break
    print('grandstands', placed)

# ---------------------------------------------------------------- bridges
def bridge(name, i, label, arch=False):
    g = name
    p, f, r, h = frame(i)
    z = p.z
    span, height = 38.0, 6.8
    for s in (-1, 1):
        base = p + r * s * (span / 2)
        gz = ground(base.x, base.y)
        box(g, CONCRETE, Vector((base.x, base.y, (gz - 2 + z + height) / 2)), (3, 4, z + height - gz + 2), yaw=-h)
        # stairs block
        box(g, CONCRETE, base + r * s * 4 + Vector((0, 0, (z + height) / 2 - (z - gz) / 2 - 1)), (5, 3, z + height - gz), yaw=-h)
    deck = p + Vector((0, 0, height))
    box(g, DARK, deck, (span + 4, 3.6, .9), yaw=-h)
    for s in (-1, 1):
        box(g, STEEL, deck + f * s * 1.7 + Vector((0, 0, .9)), (span + 4, .08, 1.1), yaw=-h)
        text(g, label, LIME if s > 0 else WHITE, deck + f * s * 1.86, -h + (0 if s > 0 else math.pi), 1.15)
    if arch:   # tyre-shaped arch, a nod to the classic bridges over the old circuits
        bm2 = bm_for(g + '_tyre', DARK)
        major, minor = span / 2 + 2, 2.2
        rows = []
        for a in range(33):
            t = math.pi * a / 32
            row = []
            for b in range(12):
                u = 2 * math.pi * b / 12
                local = Vector(((major + minor * math.cos(u)) * math.cos(t), (major + minor * math.cos(u)) * math.sin(t) * .55, minor * math.sin(u)))
                world = p + r * local.x + Vector((0, 0, local.y + height * .2)) + f * local.z
                row.append(bm2.verts.new(world))
            rows.append(row)
        for a in range(32):
            for b in range(12):
                bm2.faces.new((rows[a][b], rows[a][(b + 1) % 12], rows[a + 1][(b + 1) % 12], rows[a + 1][b]))
    finish()

# ---------------------------------------------------------------- marshal posts & corner details
def marshals():
    for n, c in enumerate(data['corners']):
        i = c['start']
        p, f, r, h = frame(i)
        out = -1 if c['sign'] > 0 else 1
        q = p + r * out * 19.5 - f * 6
        if clearance(q.x, q.y) < 17: continue
        z = ground(q.x, q.y)
        g = 'marshal_%d' % n
        box(g, WHITE, Vector((q.x, q.y, z + 1.3)), (2.4, 2.4, 2.6), yaw=-h)
        box(g, ORANGE, Vector((q.x, q.y, z + 2.7)), (2.8, 2.8, .2), yaw=-h)
        cylinder(g, STEEL, Vector((q.x + 1.6, q.y, z)), 5, .05, 6)
        box(g, mats['lime'] if n % 2 else ORANGE, Vector((q.x + 2.1, q.y, z + 4.6)), (1, .04, .7))
    finish()

# ---------------------------------------------------------------- countryside
def turbines():
    placed = 0
    tries = 0
    while placed < 7 and tries < 4000:
        tries += 1
        x = rng.uniform(G['x0'] + 80, G['x0'] + G['nx'] * G['cell'] - 80)
        y = rng.uniform(G['y0'] + 80, G['y0'] + G['ny'] * G['cell'] - 80)
        if clearance(x, y) < 330: continue
        z = ground(x, y)
        g = 'turbine_%d' % placed
        cylinder(g, WHITE, Vector((x, y, z - 2)), 64, 2.2, 16, top=1.1)
        box(g, WHITE, Vector((x, y - 1.5, z + 63.5)), (2.6, 7, 2.6))
        finish()
        # rotor: own object, origin at the hub so the game can spin it about its local axis
        hub = Vector((x, y + 2.2, z + 63.5))
        bm = bm_for('rotor_%d' % placed, WHITE)
        bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=1.3, radius2=.2, depth=2.6, matrix=Matrix.Rotation(-math.pi / 2, 4, 'X'))
        for b in range(3):
            a = b * 2 * math.pi / 3
            m = Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation((0, 0, 15)) @ Matrix.Diagonal((1.6, .35, 28, 1))
            bmesh.ops.create_cube(bm, size=1, matrix=m)
        (ob,) = finish()
        ob.location = hub
        ob.rotation_euler = (0, rng.random() * 6, 0)
        placed += 1
    print('turbines', placed)

def farms():
    placed = 0
    for _ in range(3000):
        if placed >= 14: break
        x = rng.uniform(G['x0'] + 60, G['x0'] + G['nx'] * G['cell'] - 60)
        y = rng.uniform(G['y0'] + 60, G['y0'] + G['ny'] * G['cell'] - 60)
        if clearance(x, y) < 140: continue
        z = ground(x, y); yaw = rng.random() * math.pi
        g = 'farm_%d' % placed
        w, d = rng.uniform(8, 14), rng.uniform(14, 22)
        body = WOOD if rng.random() < .5 else WHITE
        box(g, body, Vector((x, y, z + 2)), (w, d, 6), yaw=yaw)
        # pitched roof as two slabs
        for s in (-1, 1):
            c = Vector((x, y, z + 6.3)) + Vector((math.cos(yaw), -math.sin(yaw), 0)) * s * w / 4
            box(g, ROOF, c, (w / 2 + .8, d + .8, .3), yaw=-yaw if False else yaw, pitch=0)
            ob = None
        cylinder(g, STEEL, Vector((x + w, y, z - 1)), 10, 2.4, 14)       # silo
        cylinder(g, ROOF, Vector((x + w, y, z + 9)), 2, 2.6, 14, top=.2)
        finish()
        placed += 1
    print('farms', placed)

def big_screen():
    for c in data['named']:
        if c['name'] != 'Parabolica': continue
        p, f, r, h = frame(c['i'] + 30)
        q = p + r * 48
        if clearance(q.x, q.y) < 40: q = p - r * 48
        z = ground(q.x, q.y)
        yaw = math.atan2(p.x - q.x, p.y - q.y)
        g = 'screen_tower'
        for s in (-1, 1):
            box(g, STEEL, Vector((q.x, q.y, z + 4)) + Vector((math.cos(yaw), -math.sin(yaw), 0)) * s * 4.5, (.5, .5, 9), yaw=-yaw)
        box(g, DARK, Vector((q.x, q.y, z + 11)), (12.5, .6, 7.2), yaw=-yaw)
        finish()
        bm = bm_for('screen', SCREEN)
        box('screen', SCREEN, Vector((q.x, q.y, z + 11)) + Vector((math.sin(yaw), math.cos(yaw), 0)) * .32, (11.6, .05, 6.4), yaw=-yaw)
        finish()

# ---------------------------------------------------------------- build
pit_complex()
stands()
# Bridge over the Kemmel straight, tyre arch over the Hangar straight
named = {c['name']: c['i'] for c in data['named']}
bridge('kemmel_bridge', named['Eau Rouge'] + 160, 'RIDGEWAY RING')
bridge('hangar_bridge', named['Stavelot'] + 150, 'APEX GT', arch=True)
marshals()
turbines()
farms()
big_screen()

for ob in collection.objects:
    ob.select_set(True)
out = os.path.join(ROOT, 'public', 'ridgeway-props.glb')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=False, export_apply=True, export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'tools', 'blender', 'ridgeway-props.blend'))
print('exported', out, len(collection.objects), 'objects')

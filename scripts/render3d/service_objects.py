"""Renders the 3D objects on the home service cards (Blender Cycles, no paid service).

  python3.13 -m venv v && v/bin/pip install bpy==5.3.1 pillow
  v/bin/python scripts/render3d/service_objects.py OUT_DIR [size] [samples] [name ...]

Writes one transparent PNG per object. All models are built here from primitives.
"""
import math
import sys
import bpy
from mathutils import Vector

out = sys.argv[1]
size = int(sys.argv[2]) if len(sys.argv) > 2 else 960
samples = int(sys.argv[3]) if len(sys.argv) > 3 else 160
only = sys.argv[4:]
R = math.radians


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 10
    s.cycles.transmission_bounces = 8
    s.render.film_transparent = True
    s.cycles.film_transparent_glass = True
    s.render.resolution_x = s.render.resolution_y = size
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.view_settings.exposure = 0.35
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.09, 0.08, 0.075, 1)
    return s


def mat(name, color, metallic=0.0, rough=0.4, coat=0.0, glass=False, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs
    b["Base Color"].default_value = (*color, 1)
    b["Metallic"].default_value = metallic
    b["Roughness"].default_value = rough
    b["Coat Weight"].default_value = coat
    b["Coat Roughness"].default_value = 0.08
    if glass:
        b["Transmission Weight"].default_value = 1
        b["IOR"].default_value = 1.12
    if emit:
        b["Emission Color"].default_value = (*color, 1)
        b["Emission Strength"].default_value = emit
    return m


def materials():
    global GOLD, SATIN, BLACK, GREY, IVORY, GLASS, GLOW
    GOLD = mat("gold", (0.82, 0.6, 0.3), 1, 0.17)
    SATIN = mat("satin", (0.72, 0.53, 0.28), 1, 0.36)
    BLACK = mat("black", (0.022, 0.022, 0.026), 0, 0.34, 0.9)
    GREY = mat("grey", (0.075, 0.075, 0.085), 0.3, 0.38, 0.5)
    IVORY = mat("ivory", (0.8, 0.74, 0.63), 0, 0.42, 0.3)
    GLASS = mat("glass", (1, 0.95, 0.86), 0, 0.02, 0, glass=True)
    GLOW = mat("glow", (1, 0.62, 0.22), 0, 0.5, 0, emit=3.5)


def finish(o, m, bevel=0.0, seg=5, parent=None):
    o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit = bevel, seg, "ANGLE", R(35)
    for p in o.data.polygons:
        p.use_smooth = True
    if bevel:
        o.modifiers.new("n", "WEIGHTED_NORMAL").keep_sharp = True
    if parent:
        o.parent = parent
    return o


def box(sz, loc, m, bevel=0.03, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=[R(a) for a in rot])
    o = bpy.context.object
    o.scale = sz
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, m, bevel, parent=parent)


def cyl(r, h, loc, m, bevel=0.02, rot=(0, 0, 0), parent=None, r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=128, radius1=r, radius2=r if r2 is None else r2, depth=h, location=loc, rotation=[R(a) for a in rot])
    return finish(bpy.context.object, m, bevel, parent=parent)


def torus(r, t, loc, m, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=t, major_segments=160, minor_segments=40, location=loc, rotation=[R(a) for a in rot])
    return finish(bpy.context.object, m, parent=parent)


def ball(r, loc, m, scale=(1, 1, 1), parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=r, location=loc)
    o = bpy.context.object
    o.scale = scale
    return finish(o, m, parent=parent)


def slab(pts, depth, m, loc=(0, 0, 0), bevel=0.03, rot=(0, 0, 0), parent=None):
    """Extrude a counter-clockwise (x, z) outline along y, centred on loc."""
    n = len(pts)
    v = [(x, -depth / 2, z) for x, z in pts] + [(x, depth / 2, z) for x, z in pts]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    f += [((i + 1) % n, i, i + n, (i + 1) % n + n) for i in range(n)]
    me = bpy.data.meshes.new("slab")
    me.from_pydata(v, [], f)
    me.validate()
    o = bpy.data.objects.new("slab", me)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, [R(a) for a in rot]
    return finish(o, m, bevel, parent=parent)


def check(s, depth, m, loc, parent=None, t=0.2):
    """Check mark, about 1 unit wide at s=1."""
    a, b, c = Vector((-0.45, 0.02)), Vector((-0.12, -0.31)), Vector((0.5, 0.36))
    k = t * math.sqrt(0.5)
    d1, d2 = (b - a).normalized(), (c - b).normalized()
    n1, n2 = Vector((-d1.y, d1.x)) * t / 2, Vector((-d2.y, d2.x)) * t / 2

    def meet(p, d, q, e):
        x = d.x * e.y - d.y * e.x
        w = q - p
        return p + d * ((w.x * e.y - w.y * e.x) / x)
    lo, hi = meet(a - n1, d1, b - n2, d2), meet(a + n1, d1, b + n2, d2)
    pts = [a - n1, lo, c - n2, c + n2, hi, a + n1]
    return slab([(p.x * s, p.y * s) for p in pts], depth, m, loc, bevel=0.022 * s, parent=parent)


def rounded(w, h, r, n=10):
    p = []
    for cx, cz, a0 in ((w / 2 - r, -h / 2 + r, -90), (w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180)):
        p += [(cx + r * math.cos(R(a0 + 90 * i / n)), cz + r * math.sin(R(a0 + 90 * i / n))) for i in range(n + 1)]
    return p


def empty(loc=(0, 0, 0), rot=(0, 0, 0)):
    o = bpy.data.objects.new("e", None)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, [R(a) for a in rot]
    return o


def gear(r, depth, m, loc, teeth=10, hole=0.36, rot=(0, 0, 0), parent=None):
    pts = []
    for i in range(teeth):
        for da, k in ((-0.30, 0.80), (-0.19, 1.0), (0.19, 1.0), (0.30, 0.80)):
            a = 2 * math.pi * (i + da) / teeth
            pts.append((r * k * math.cos(a), r * k * math.sin(a)))
    g = slab(pts, depth, m, loc, 0.0, rot, parent)
    c = cyl(r * hole, depth * 3, (0, 0, 0), m, 0, (90, 0, 0), g)
    c.hide_render = True
    md = g.modifiers.new("hole", "BOOLEAN")
    md.operation, md.object, md.solver = "DIFFERENCE", c, "EXACT"
    b = g.modifiers.new("b", "BEVEL")
    b.width, b.segments, b.limit_method, b.angle_limit = 0.03, 4, "ANGLE", R(35)
    g.modifiers.new("n", "WEIGHTED_NORMAL").keep_sharp = True
    return g


def magnifier(r, loc, rot, parent=None):
    e = empty(loc, rot)
    e.parent = parent
    torus(r, r * 0.13, (0, 0, 0), GOLD, (90, 0, 0), e)
    ball(r * 0.96, (0, 0, 0), GLASS, (1, 0.13, 1), e)
    cyl(r * 0.1, r * 0.4, (0, 0, -r * 1.25), GOLD, 0.01, parent=e)
    cyl(r * 0.17, r * 1.0, (0, 0, -r * 1.88), BLACK, 0.05, parent=e)
    cyl(r * 0.185, r * 0.12, (0, 0, -r * 1.42), GOLD, 0.015, parent=e)
    cyl(r * 0.185, r * 0.12, (0, 0, -r * 2.36), GOLD, 0.02, parent=e)
    return e


# ---- the eight objects -------------------------------------------------

def factory():
    box((2.9, 1.9, 0.14), (0, 0, -1.02), GOLD, 0.05)
    x0, w = -1.25, 0.62
    pts = [(x0, -0.95), (x0 + 3 * w, -0.95)]
    for i in (2, 1, 0):
        pts += [(x0 + (i + 1) * w, -0.05), (x0 + i * w, 0.5)] if i == 2 else [(x0 + (i + 1) * w, -0.05), (x0 + i * w, 0.5)]
    slab(pts, 1.45, GREY, (0, 0, 0), 0.03)
    for i in range(3):
        a = math.degrees(math.atan2(0.55, w))
        L = math.hypot(0.55, w)
        box((L * 0.96, 1.56, 0.055), (x0 + (i + .5) * w + 0.02, 0, 0.262), GOLD, 0.018, (0, a, 0))
    for i in range(3):
        box((0.36, 0.05, 0.3), (x0 + (i + .5) * w, -0.74, -0.42), GLOW, 0.02)
        box((0.44, 0.04, 0.38), (x0 + (i + .5) * w, -0.725, -0.42), GOLD, 0.02)
    box((0.66, 1.45, 1.05), (0.97, 0, -0.43), BLACK, 0.04)
    box((0.74, 1.53, 0.07), (0.97, 0, 0.13), GOLD, 0.02)
    box((0.34, 0.06, 0.52), (0.97, -0.74, -0.69), SATIN, 0.02)
    for y, h in ((-0.36, 1.35), (0.34, 1.0)):
        cyl(0.17, h, (0.97, y, 0.15 + h / 2), GREY, 0.02, r2=0.135)
        cyl(0.175, 0.12, (0.97, y, 0.12 + h), GOLD, 0.03)
        torus(0.16, 0.022, (0.97, y, 0.15 + h * 0.6), GOLD)


def sourcing():
    for sx, sy, x, y, m in ((0.8, 0.8, -0.72, 0.35, GREY), (0.8, 0.8, 0.22, 0.45, BLACK), (0.7, 0.7, -0.3, 0.4, SATIN)):
        z = -0.72 if m is not SATIN else 0.05
        box((sx, sy, 0.78 if m is not SATIN else 0.7), (x, y, z), m, 0.05)
        if m is not SATIN:
            box((0.16, sy + 0.02, 0.8), (x, y, z), GOLD, 0.02)
    magnifier(0.86, (0.42, -0.75, 0.3), (0, -38, 14))


def oem():
    box((1.75, 1.45, 1.3), (-0.2, 0.2, -0.42), GREY, 0.05)
    box((0.34, 1.475, 1.325), (-0.2, 0.2, -0.42), GOLD, 0.03)
    box((0.42, 0.03, 0.3), (0.42, -0.535, -0.78), IVORY, 0.012)
    gear(0.86, 0.3, GOLD, (0.62, -0.82, -0.18), 10, rot=(0, 9, 0))
    torus(0.5, 0.03, (0.62, -0.975, -0.18), BLACK, (90, 0, 0))
    gear(0.5, 0.26, BLACK, (-0.45, 0.05, 0.75), 8, rot=(0, 5, 0))
    cyl(0.12, 0.34, (-0.45, 0.05, 0.75), GOLD, 0.02, (90, 0, 0))


def shield(w, h):
    top = [(w * 0.5, h * 0.33), (w * 0.27, h * 0.37), (0, h * 0.5), (-w * 0.27, h * 0.37), (-w * 0.5, h * 0.33)]
    side = []
    for i in range(1, 16):
        t = i / 16
        side.append((-w * 0.5 * math.cos(t * math.pi / 2) ** 0.75, h * 0.33 - h * 0.83 * math.sin(t * math.pi / 2) ** 1.35))
    left = side
    right = [(-x, z) for x, z in reversed(side)]
    return left + [(0, -h * 0.5)] + right + top


def investigation():
    e = empty((-0.28, 0.25, 0.05), (0, -5, 0))
    slab(rounded(1.75, 2.25, 0.12), 0.07, SATIN, (0.16, 0.2, 0.06), 0.02, (0, 5, 0), e)
    slab(rounded(1.75, 2.25, 0.12), 0.08, GREY, (0, 0, 0), 0.025, parent=e)
    box((0.62, 0.06, 0.14), (-0.42, -0.06, 0.8), GOLD, 0.025, parent=e)
    for i, w in enumerate((1.3, 1.3, 1.0, 1.2, 0.8)):
        box((w, 0.05, 0.065), (-0.65 + w / 2 - 0.08, -0.055, 0.45 - i * 0.24), IVORY if i % 2 == 0 else SATIN, 0.02, parent=e)
    s = empty((0.62, -0.5, -0.38), (0, 6, 0))
    slab(shield(1.3, 1.5), 0.2, GOLD, bevel=0.05, parent=s)
    slab(shield(1.02, 1.2), 0.1, BLACK, (0, -0.09, 0.0), 0.03, parent=s)
    check(0.66, 0.12, GOLD, (0, -0.17, -0.01), s, 0.19)


def ship():
    e = empty((0, 0, 0.05), (0, 0, -4))
    e.scale = (1.22, 1, 0.95)
    hw = 0.52
    # hull rings: deck, waterline, keel; pointed bow on -x
    def ring(z, l0, l1, w):
        return [(l1, -w * 0.86, z), (l1 - 0.12, -w, z), (l0 + 0.75, -w, z), (l0 + 0.3, -w * 0.62, z), (l0, 0, z), (l0 + 0.3, w * 0.62, z), (l0 + 0.75, w, z), (l1 - 0.12, w, z), (l1, w * 0.86, z)]

    def hull(z0, z1, a, b, m):
        r = [ring(z0, a[0], a[1], a[2]), ring(z1, b[0], b[1], b[2])]
        n = len(r[0])
        me = bpy.data.meshes.new("hull")
        me.from_pydata(r[0] + r[1], [], [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)])
        o = bpy.data.objects.new("hull", me)
        bpy.context.collection.objects.link(o)
        finish(o, m, 0.025, parent=e)
    hull(-0.98, -0.72, (-1.2, 1.3, hw * 0.86), (-1.32, 1.36, hw * 0.95), GOLD)
    hull(-0.72, -0.2, (-1.32, 1.36, hw * 0.95), (-1.6, 1.42, hw * 1.05), GREY)
    hull(-0.2, -0.13, (-1.64, 1.45, hw * 1.09), (-1.65, 1.46, hw * 1.1), GOLD)
    pal = [GOLD, BLACK, IVORY, GREY, SATIN]
    seq = [0, 1, 4, 2, 3, 0, 1, 4, 0, 3, 2, 1, 4, 0, 1, 3, 0, 2, 1, 4, 3, 0, 1, 2, 4, 0]
    k = 0
    for i, top in enumerate((2, 3, 3, 2)):
        for z in range(top):
            for y in (-0.27, 0.27):
                x, zz, m = -0.88 + i * 0.47, 0.03 + z * 0.29, pal[seq[k % len(seq)]]
                k += 1
                box((0.44, 0.5, 0.265), (x, y, zz), m, 0.014, parent=e)
                for j in range(-3, 4):
                    box((0.018, 0.012, 0.2), (x + j * 0.055, y + (0.253 if y > 0 else -0.253), zz), m, 0.0, parent=e)
    box((0.32, 0.84, 0.94), (1.1, 0, 0.33), IVORY, 0.03, parent=e)
    box((0.36, 1.04, 0.18), (1.09, 0, 0.86), BLACK, 0.03, parent=e)
    box((0.39, 1.08, 0.045), (1.09, 0, 0.97), GOLD, 0.015, parent=e)
    cyl(0.085, 0.24, (1.17, 0, 1.08), GOLD, 0.02, parent=e)


def subscription():
    e = empty((-0.15, 0.1, 0.02), (0, -3, 0))
    slab(rounded(2.2, 2.1, 0.2), 0.34, GREY, bevel=0.05, parent=e)
    slab(rounded(2.2, 0.56, 0.2), 0.37, GOLD, (0, 0, 0.77), 0.05, parent=e)
    for x in (-0.62, 0.62):
        cyl(0.075, 0.5, (x, 0, 1.08), BLACK, 0.03, parent=e)
        cyl(0.08, 0.06, (x, 0, 1.33), GOLD, 0.02, parent=e)
    for r in range(4):
        for c in range(5):
            if r == 3 and c > 2:
                continue
            hot = (r, c) in ((1, 1), (0, 3))
            box((0.25, 0.07, 0.22), (-0.76 + c * 0.38, -0.19, 0.25 - r * 0.33), GOLD if hot else BLACK, 0.04, parent=e)
    s = empty((0.72, -0.55, -0.6), (0, 4, 0))
    cyl(0.62, 0.2, (0, 0, 0), GOLD, 0.05, (90, 0, 0), s)
    torus(0.5, 0.025, (0, -0.1, 0), SATIN, (90, 0, 0), s)
    check(0.62, 0.1, BLACK, (0, -0.13, 0), s, 0.2)


def inspection():
    e = empty((-0.3, 0.3, 0.08), (0, -6, 0))
    slab(rounded(1.8, 2.3, 0.16), 0.14, GREY, bevel=0.04, parent=e)
    slab(rounded(1.5, 1.92, 0.06), 0.05, IVORY, (0, -0.09, -0.1), 0.012, parent=e)
    slab(rounded(0.86, 0.26, 0.08), 0.2, GOLD, (0, -0.1, 1.0), 0.03, parent=e)
    torus(0.15, 0.045, (0, -0.08, 1.2), GOLD, (90, 0, 0), e)
    for i in range(4):
        z = 0.55 - i * 0.4
        slab(rounded(0.27, 0.27, 0.05), 0.05, BLACK, (-0.5, -0.13, z), 0.012, parent=e)
        check(0.27, 0.05, GOLD, (-0.49, -0.18, z), e, 0.24)
        box((0.75 if i % 2 else 0.88, 0.03, 0.08), (0.1 if i % 2 else 0.165, -0.125, z), SATIN, 0.012, parent=e)
    # hard hat
    h = empty((0.55, -0.72, -0.72), (8, 6, 24))
    d = ball(0.66, (0, 0, 0), GOLD, (1, 1.12, 0.92), h)
    bpy.ops.object.select_all(action="DESELECT")
    c = box((3, 3, 2), (0, 0, -1.0), GOLD, 0, parent=h)
    c.hide_render = True
    md = d.modifiers.new("cut", "BOOLEAN")
    md.operation, md.object, md.solver = "DIFFERENCE", c, "EXACT"
    brim = cyl(0.78, 0.07, (0, -0.06, 0.02), GOLD, 0.03, parent=h)
    brim.scale = (0.98, 1.16, 1)
    for x in (-0.2, 0, 0.2):
        t = torus(0.655, 0.05 if x == 0 else 0.032, (x, 0, 0.0), GOLD, (90, 0, 90), h)
        t.scale = (1.12 if x == 0 else 1.07, 0.93 if x == 0 else 0.89, 1)
        m2 = t.modifiers.new("cut", "BOOLEAN")
        m2.operation, m2.object, m2.solver = "DIFFERENCE", c, "EXACT"
    band = cyl(0.675, 0.12, (0, 0, 0.1), BLACK, 0.02, parent=h)
    band.scale = (1, 1.12, 1)


def matching():
    a = torus(0.82, 0.2, (-0.45, 0, 0.12), GOLD, (84, 0, -14))
    b = torus(0.82, 0.2, (0.42, 0.05, -0.12), BLACK, (98, 0, 72))
    for o, m in ((a, BLACK), (b, GOLD)):
        # fine inlay line running around each ring
        t = torus(1.0, 0.028, (0, 0, 0), m)
        t.parent = o
        t.scale = (1.02, 1.02, 1)
    for loc, r, m in (((-1.28, -0.3, 1.05), 0.17, BLACK), ((1.3, -0.3, 0.95), 0.2, GOLD), ((0.1, -0.8, -1.12), 0.13, GOLD), ((-0.95, -0.5, -0.98), 0.09, IVORY)):
        ball(r, loc, m)


OBJECTS = {
    "factory": factory, "sourcing": sourcing, "oem": oem, "investigation": investigation,
    "trade": ship, "subscription": subscription, "inspection": inspection, "matching": matching,
}


def light(loc, sx, sy, power, color, target=(0, 0, 0)):
    d = bpy.data.lights.new("l", "AREA")
    d.shape, d.size, d.size_y, d.energy, d.color = "RECTANGLE", sx, sy, power, color
    o = bpy.data.objects.new("l", d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def studio(s):
    warm, cool = (1, 0.86, 0.68), (0.9, 0.94, 1)
    light((-4.5, -4, 4.5), 3.2, 3.2, 520, warm)       # key
    light((5, -3, 1.5), 0.9, 5, 260, cool)            # right strip
    light((0.5, 4.5, 4), 5, 1.2, 620, warm)           # rim from behind
    light((-5, 2, 0.5), 0.8, 5, 300, warm)            # left edge
    light((0, -6.5, -2.5), 5, 1.0, 70, warm)          # low fill
    c = bpy.data.cameras.new("c")
    c.lens, c.sensor_width = 85, 36
    o = bpy.data.objects.new("c", c)
    bpy.context.collection.objects.link(o)
    o.location = Vector((3.9, -7.9, 3.9))
    o.rotation_euler = (-o.location).to_track_quat("-Z", "Y").to_euler()
    s.camera = o
    # frame every object to the same margin
    bpy.context.view_layer.update()
    pts = []
    dg = bpy.context.evaluated_depsgraph_get()
    for ob in s.objects:
        if ob.type == "MESH" and not ob.hide_render:
            pts += [ob.matrix_world @ Vector(p) for p in ob.evaluated_get(dg).bound_box]
    inv = o.rotation_euler.to_matrix().transposed()
    cam = [inv @ p for p in pts]
    cx = (min(p.x for p in cam) + max(p.x for p in cam)) / 2
    cy = (min(p.y for p in cam) + max(p.y for p in cam)) / 2
    half = max(max(p.x for p in cam) - cx, max(p.y for p in cam) - cy)
    dist = half * 1.08 / (18 / 85) + max(p.z for p in cam) * 0.55
    o.location = o.rotation_euler.to_matrix() @ Vector((cx, cy, dist))


for name, build in OBJECTS.items():
    if only and name not in only:
        continue
    sc = reset()
    materials()
    build()
    studio(sc)
    sc.render.filepath = f"{out}/{name}.png"
    bpy.ops.render.render(write_still=True)
    print("done", name, flush=True)

# A small covered sampan coming towards the reader: upswept lapped hull, arched rattan hood, a lantern hung
# under the front of the hood and one more light inside. Seen from the water, turned a little to one side.
# points[0] is the lantern, points[1] the light inside the hood.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
name, px, samples = sys.argv[-3], int(sys.argv[-2]), int(sys.argv[-1]); SECOND = name == "barge-b"; reset(samples)
hull = material("hull", .22, .5, noise=(2.4, (7, .5, 7), .07, .34), spec=.5); trim = material("trim", .3, .5, noise=(3, (6, .5, 6), .12, .42), spec=.4)
cane = material("cane", .34, .62, noise=(5, (1.4, 6, 1.4), .14, .46), spec=.25); dark = material("dark", .05, .8); iron = material("iron", .05, .4, spec=.6)
cloth = material("cloth", .30, .9, .45, noise=(9, (1, 1, 3), .2, .4)); mat_glass = material("glass", .9, .3, .8)
TURN = math.radians(27 if SECOND else 40); L = 5.6; N = 56
root = bpy.data.objects.new("root", None); bpy.context.collection.objects.link(root)
def own(o): o.parent = root; return o
# t runs from the stern (0) to the prow (1); the prow points at the camera, along -y.
half_ = lambda t: max(.56 * max(0, 1 - abs(2 * min(max(t, 0), 1) - .90) ** 2.5 / 1.32) ** .8, .03)
sheer = lambda t: .27 + .40 * abs(2 * t - 1) ** 2.6 + .30 * max(0, (t - .72) / .28) ** 1.6
keel = lambda t: -.14 + .62 * abs(2 * t - 1) ** 3.6 + .16 * max(0, (t - .80) / .20) ** 1.4
Y = lambda t: L * (.5 - t)
def strip(fa, fb, mat, thick=.02):
    V = [tuple(p) for i in range(N + 1) for p in (fa(i / N), fb(i / N))]; F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(N)]
    o = own(mesh("strip", V, F, mat, True)); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = thick; s.offset = 0; return o
def slab(c, s, mat, rot=(0, 0, 0), bevel=.006):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=rot); o = bpy.context.object; o.scale = s; o.data.materials.append(mat)
    b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 2; return own(o)
def rod(p, q, r, mat, v=8):
    d = Vector(q) - Vector(p); bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d.length * 1.02, vertices=v, location=(Vector(p) + Vector(q)) / 2, rotation=d.to_track_quat("Z", "Y").to_euler())
    o = bpy.context.object; o.data.materials.append(mat); bpy.ops.object.shade_smooth(); return own(o)
P = 5
for sx in (-1, 1):
    for k in range(P):
        def edge(u, out):
            def f(t):
                s = math.sin(u * math.pi / 2); return (sx * (half_(t) * (.36 + .64 * s) + out), Y(t), keel(t) + (sheer(t) - keel(t)) * u)
            return f
        strip(edge(k / P, .013), edge((k + 1) / P + .02, 0), hull)
    strip(lambda t: (sx * (half_(t) - .03), Y(t), sheer(t) + .012), lambda t: (sx * (half_(t) + .05), Y(t), sheer(t) + .012), trim, .045)
strip(lambda t: (-half_(t) * .37, Y(t), keel(t)), lambda t: (half_(t) * .37, Y(t), keel(t)), hull)
slab((0, Y(.86), sheer(.86) - .02), (half_(.86) * 1.55, .34, .026), trim)
for k in range(9):  # the stem: a post that narrows and leans out as it rises
    u = k / 8; slab((0, Y(1.0) - .03 - .10 * u * u, keel(1) - .02 + (sheer(1) - keel(1) + .07) * u), (.085 - .035 * u, .10 - .03 * u, .085), hull, (.28 * u, 0, 0), .022)
# The hood: hoops of bamboo under woven rattan, a little uneven, open at both ends.
R0, H0 = .53, .80; Y0, Y1 = (Y(.47), Y(.17)) if SECOND else (Y(.60), Y(.24))
def hoop(y, r=1.0, dz=0.0):
    return [(math.sin(a) * R0 * r, y, .28 + dz + (math.cos(a) * H0) * r) for a in np.linspace(-1.50, 1.50, 23)]
rows = 15; rng = np.random.default_rng(5)
V, F = [], []
for i in range(rows):
    u = i / (rows - 1); sag = .03 * math.sin(u * math.pi); V += [(x + rng.normal(0, .003), y, z - sag + rng.normal(0, .004)) for x, y, z in hoop(Y0 + (Y1 - Y0) * u)]
for i in range(rows - 1):
    for j in range(22): a = i * 23 + j; F.append((a, a + 1, a + 24, a + 23))
o = own(mesh("hood", V, F, cane, True)); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .022
for u in (0, .33, .66, 1):
    pts = hoop(Y0 + (Y1 - Y0) * u, 1.012)
    for p, q in zip(pts, pts[1:]): rod(p, q, .016 if u in (0, 1) else .010, trim, 7)
for a in np.linspace(-1.3, 1.3, 9):  # battens along the hood
    p = (math.sin(a) * R0 * 1.02, Y0 + .02, .28 + math.cos(a) * H0 * 1.02); rod(p, (p[0], Y1 - .02, p[2] - .01), .008, trim, 6)
# A half-drawn curtain inside the opening, so the light behind it has a shape.
V, F = [], []
for i in range(19):
    u = i / 18; x = -.47 + .34 * u; top = .28 + H0 * math.sqrt(max(0, 1 - (x / R0) ** 2)) - .03
    for j in range(9): v = j / 8; V.append((x + .03 * v * math.sin(u * 9), Y0 + .07 + (.022 + .02 * v) * math.sin(u * 21), top + (.36 - top) * v))
for i in range(18):
    for j in range(8): a = i * 9 + j; F.append((a, a + 1, a + 10, a + 9))
own(mesh("curtain", V, F, cloth, True))
# Cargo that has been a while on the way: a chest, two jars, a folded net.
slab((.16, Y(.66), .27), (.34, .42, .22), trim);
for x, y, r in ((-.17, Y(.70), .10), (.02, Y(.745), .075)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, .22 + r * .7), segments=20, ring_count=12); j = bpy.context.object; j.scale.z = 1.15; j.data.materials.append(hull); bpy.ops.object.shade_smooth(); own(j)
if SECOND:  # crates under a cloth, and a taller jar
    for x, u, s, h in ((.10, .60, .40, .30), (-.18, .66, .28, .22), (.12, .70, .26, .20)): slab((x, Y(u), .20 + h / 2), (s, s * 1.1, h), trim, (0, 0, x))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.13, location=(-.20, Y(.54), .34), segments=24, ring_count=14); j = bpy.context.object; j.scale.z = 1.4; j.data.materials.append(hull); bpy.ops.object.shade_smooth(); own(j)
# The lantern at the mouth of the hood; the second boat carries it on a pole in front.
if SECOND:
    F0 = Vector((-.06, Y(.80) - .20, 1.12)); rod((.04, Y(.78), .30), (.02, Y(.79), 1.46), .018, trim); rod((.02, Y(.79), 1.44), (-.06, Y(.80) - .22, 1.40), .012, trim); rod((-.06, Y(.80) - .20, 1.40), F0 + Vector((0, 0, .13)), .004, iron)
else:
    F0 = Vector((.10, Y0 - .15, .80)); rod((.10, Y0 + .05, 1.09), (.10, Y0 - .15, 1.06), .012, trim); rod((.10, Y0 - .15, 1.06), F0 + Vector((0, 0, .13)), .004, iron)
for z, r in ((.105, .066), (-.105, .064)): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=.02, vertices=24, location=F0 + Vector((0, 0, z))); bpy.context.object.data.materials.append(iron); own(bpy.context.object)
bpy.ops.mesh.primitive_cone_add(radius1=.085, radius2=.018, depth=.06, vertices=24, location=F0 + Vector((0, 0, .145))); bpy.context.object.data.materials.append(iron); own(bpy.context.object)
for k in range(6): a = k * math.pi / 3; slab(F0 + Vector((math.cos(a) * .060, math.sin(a) * .060, 0)), (.006, .006, .21), iron, bevel=.001)
bpy.ops.mesh.primitive_cylinder_add(radius=.046, depth=.18, vertices=20, location=F0); g = bpy.context.object; g.data.materials.append(mat_glass); own(g)
# A tilted steering oar over the stern quarter.
rod((.34, Y(.10), .42), (.98, Y(-.10), 1.02), .017, trim); rod((.34, Y(.10), .42), (.10, Y(.20), .20), .017, trim)
root.rotation_euler = (0, 0, TURN); bpy.context.view_layer.update()
W, H, G = 4.9, 1.75, .10
flame = root.matrix_world @ F0; heart = root.matrix_world @ Vector((.06, Y(.42), .68))
uv = lambda p: ((p.x + W / 2) / W, (p.z + H * G) / H)
def moon(): return [sun((.75, .42, -.62), 3.4), sun((-.2, .8, -.35), .8, 25)]
def warm(): return [point((flame.x, flame.y - .16, flame.z), 5, .05), point((flame.x, flame.y - .5, .15), 2, .3)]
def inner(): return [point(tuple(heart), 16, .10), point(tuple(flame), 3, .045)]
plate(name, W, H, G, px, (moon, warm, inner), [(*uv(flame), 0), (*uv(heart), 0)])

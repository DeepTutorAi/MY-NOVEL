# Stilt house on the canal: steep gable with finials, plank walls, veranda, stairs into the water, lit windows.
# B channel is the light of the windows and the porch lamp on the house itself.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

VARIANTS = {"house-a": dict(seed=5, w=4.9, deep=5.0, floor=1.75, wall=2.3, pitch=1.28, bays=5, lit=(1, 2, 4), porch=2.0, side=1, turn=-26),
            "house-b": dict(seed=9, w=4.0, deep=4.4, floor=1.95, wall=2.15, pitch=1.42, bays=4, lit=(0, 2), porch=2.6, side=-1, turn=24)}
name = sys.argv[sys.argv.index("--") + 1]; px = int(sys.argv[sys.argv.index("--") + 2]); samples = int(sys.argv[sys.argv.index("--") + 3])
v = VARIANTS[name]; r = np.random.default_rng(v["seed"]); reset(samples)
wood = material("wood", .30, .8, noise=(3.0, (6, 6, .5), .13, .44)); plank = material("plank", .30, .8, noise=(3.0, (.5, 6, 6), .13, .44)); dark = material("dark", .2, .85, noise=(4, (6, 6, .6), .08, .3)); thatch = material("thatch", .3, .95, noise=(9, (1, 1, 1), .14, .5))
root = bpy.data.objects.new("root", None); bpy.context.collection.objects.link(root)

def box(c, s, mat, rot=(0, 0, 0), wear=.0):
    x, y, z = (k / 2 for k in s); vs = [(a * x, b * y, d * z) for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)]
    if wear: vs = [tuple(np.array(p) + r.normal(0, wear, 3)) for p in vs]
    o = mesh("b", vs, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat)
    o.location = c; o.rotation_euler = rot; o.parent = root
    if min(s) > .03:
        bv = o.modifiers.new("bv", "BEVEL"); bv.width = min(min(s) * .18, .02); bv.segments = 2
    return o

W, D, Z, H = v["w"], v["deep"], v["floor"], v["wall"]; porch = v["porch"]; x0, x1 = -W / 2, W / 2; yf = -D / 2
# Piles, a little out of true, running down past the waterline.
for x in np.linspace(x0 + .15, x1 - .15, 4):
    for y in (yf - porch + .15, yf + .1, D / 2 - .15):
        box((x + r.normal(0, .03), y, Z / 2 - .6), (.17, .17, Z + 1.5), dark, (r.normal(0, .02), r.normal(0, .02), r.random()))
for y in (yf - porch + .15, yf + .1): box((0, y, Z - .16), (W + .3, .12, .16), dark)
# Floor and veranda planks.
for y in np.arange(yf - porch, D / 2, .19): box((r.normal(0, .03), y + .09, Z), (W + .34, .175, .05), plank, wear=.004)
# Plank walls with window openings on the front.
bay = W / v["bays"]
for i in range(v["bays"]):
    cx = x0 + (i + .5) * bay; door = i == v["bays"] // 2
    lo, hi = (0, 1.95) if door else (.75, 1.72); half = bay * (.36 if door else .31)
    for k, x in enumerate(np.arange(x0 + i * bay, x0 + (i + 1) * bay - .01, .16)):
        c = x + .08
        if abs(c - cx) < half:
            if lo > 0: box((c, yf, Z + lo / 2), (.15, .035, lo), wood, wear=.003)
            box((c, yf, Z + (hi + H) / 2), (.15, .035, H - hi), wood, wear=.003)
        else: box((c, yf, Z + H / 2), (.15, .035, H), wood, wear=.003)
    for sx in (-1, 1): box((cx + sx * half, yf - .03, Z + (lo + hi) / 2), (.07, .09, hi - lo + .1), dark)
    for z in (lo, hi):
        if z: box((cx, yf - .04, Z + z), (half * 2 + .16, .11, .07), dark)
    if not door:
        for q in np.linspace(-half, half, 5)[1:-1]: box((cx + q, yf, Z + (lo + hi) / 2), (.028, .028, hi - lo), dark)
        for sx in (-1, 1): box((cx + sx * (half + .2), yf - .16, Z + (lo + hi) / 2), (.42, .03, hi - lo), wood, (0, 0, sx * r.uniform(.5, .95)))
for sx in (x0, x1):
    for y in np.arange(yf, D / 2, .16): box((sx, y + .08, Z + H / 2), (.035, .15, H), wood, wear=.003)
box((0, D / 2, Z + H / 2), (W, .04, H), wood)
# Steep roof in overlapping courses, with a lower skirt over the veranda.
rise = W / 2 * v["pitch"]; slope = math.atan2(rise, W / 2 + .55); run = math.hypot(rise, W / 2 + .55); top = Z + H + rise
def courses(a, b, y0, y1, n):
    a, b = np.array(a), np.array(b); d = b - a; L = np.linalg.norm(d); ang = math.atan2(d[1], d[0]); mid = (a + b) / 2
    box((mid[0], (y0 + y1) / 2, mid[1] - .05), (L, y1 - y0 - .1, .03), dark, (0, -ang, 0))
    for i in range(n):
        c = a + d * (i + .5) / n; ys = np.arange(y0, y1, .34)
        for y in ys: box((c[0], y + .17, c[1] + .012 * (i % 2)), (L / n * 1.35, .33, .035), thatch, (0, -ang + .10 * (1 if d[0] > 0 else -1), r.normal(0, .015)), wear=.008)
courses((-(W / 2 + .55), Z + H - .42), (0, top), yf - .55, D / 2 + .5, 11); courses((W / 2 + .55, Z + H - .42), (0, top), yf - .55, D / 2 + .5, 11)
# Gable boards and the upswept finials.
for y in (yf - .58,):
    for sx in (-1, 1):
        pts = [np.array([sx * (W / 2 + .66) * (1 - t), Z + H - .46 + (rise + .16) * t - .20 * math.sin(math.pi * t) + .30 * max(0, 1 - t / .13) ** 2]) for t in np.linspace(0, 1, 26)]
        for p, q in zip(pts, pts[1:]): m_ = (p + q) / 2; dd = q - p; box((m_[0], y, m_[1]), (np.linalg.norm(dd) * 1.12, .06, .21), dark, (0, -math.atan2(dd[1], dd[0]), 0))
    box((0, y, top + .30), (.05, .05, .62), dark)
    eave = Z + H - .42; under = lambda x: eave + (W / 2 + .55 - abs(x)) * (top - eave) / (W / 2 + .55)
    for x in np.arange(-W / 2 - .3, W / 2 + .32, .17):
        hh = under(abs(x) + .08) - (Z + H) - .03
        if hh > .06: box((x, yf - .02, Z + H + hh / 2), (.16, .035, hh), wood, wear=.003)
mesh("gable", [(-W / 2 - .42, yf + .03, Z + H - .3), (W / 2 + .42, yf + .03, Z + H - .3), (0, yf + .03, top - .06)], [(0, 1, 2)], dark).parent = root
pz = Z + H - .05
box((0, yf - .1 - porch / 2 - .1, pz - .52), (W + .5, porch + .3, .03), dark, (.30, 0, 0))
for i in range(6):
    yy = yf - .1 - i * (porch + .3) / 6
    for x in np.arange(x0 - .3, x1 + .3, .36): box((x + .18, yy - .2, pz - i * .13), (.35, .52, .03), thatch, (.30, 0, r.normal(0, .015)), wear=.008)
for x in (x0 + .1, x0 + W * .36, x1 - W * .3, x1 - .1): box((x, yf - porch + .15, Z + .72), (.09, .09, 1.46), dark)
# Rail, stairs to the water, a few pots.
gate = v["side"] * W * .22
for x in np.arange(x0, x1, .21):
    if abs(x - gate) > .5: box((x, yf - porch + .1, Z + .36), (.035, .035, .66), dark)
for sx, a, b in ((0, x0, gate - .5), (0, gate + .5, x1)): box(((a + b) / 2, yf - porch + .1, Z + .72), (b - a, .06, .06), plank)
for i in range(9): box((gate, yf - porch - .12 - i * .17, Z - .12 - i * .27), (.86, .22, .045), plank)
for sx in (-1, 1): box((gate + sx * .45, yf - porch - .85, Z / 2 - .28), (.07, .1, 3.1), dark, (math.atan2(1.53, 2.43), 0, 0))
for x in (x0 + .5, x1 - .55, x1 - .95):
    s = r.uniform(.14, .2); bpy.ops.mesh.primitive_uv_sphere_add(radius=s, location=(x, yf - porch + .45, Z + s)); o = bpy.context.object; o.data.materials.append(dark); o.data.shade_smooth(); o.parent = root
lampx = x0 + W * .36
box((lampx, yf - porch * .62, Z + 1.62), (.012, .012, .42), dark); box((lampx, yf - porch * .62, Z + 1.30), (.17, .17, .025), dark); box((lampx, yf - porch * .62, Z + 1.60), (.20, .20, .03), dark)
for q in ((-1, -1), (-1, 1), (1, -1), (1, 1)): box((lampx + q[0] * .075, yf - porch * .62 + q[1] * .075, Z + 1.45), (.014, .014, .29), dark)
for i in range(3): bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=.17 - i * .02, radius2=.05, depth=.42, location=(x1 - .35 - i * .33, yf - .12, Z + 1.55 - i * .12), rotation=(0, 0, 0)); o = bpy.context.object; o.data.materials.append(thatch); o.parent = root
root.rotation_euler = (0, 0, math.radians(v["turn"]))
bpy.context.view_layer.update(); M = np.array(root.matrix_world)
def at(p): return tuple((M @ np.array([*p, 1]))[:3])
h = round((top + .9) / .93, 2); w = round(W * 1.0 + D * .55 + 1.9, 2)
def moon(): world(.035); return [sun((.62, -.5, -.72), 3.2), sun((-.4, .3, -.85), .3, 20)]
def warm(): return [area((-4, -11, .5), (0, 0, 2), 1.2, 900), area((5, -9, .3), (0, 0, 1.2), 1.0, 400)]
def glow():
    L = [point(at((x0 + (i + .5) * bay, yf + .55, Z + 1.35)), 42, .16) for i in range(v["bays"]) if i in v["lit"]]
    L += [point(at((0, 0, Z + 1.5)), 60, .3), point(at((lampx, yf - porch * .62, Z + 1.45)), 30, .05)]; return L
win = [at((x0 + (i + .5) * bay, yf, Z + (1.0 if i == v['bays'] // 2 else 1.24))) for i in v['lit']] + [at((lampx, yf - porch * .62, Z + 1.45))]
plate(name, w, h, .07, px, (moon, warm, glow), [(p[0] / w + .5, p[2] / h + .07, 0) for p in win])

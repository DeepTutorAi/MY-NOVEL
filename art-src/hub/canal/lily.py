# Night water lilies in two plates.
# "lily":  a bed of floating pads, seen twelve degrees above the water. The scene lays this picture flat on the
#          water, W metres wide and D metres deep; an oblique view of a plane is an even squeeze, so it fits exactly.
# "bloom": one open flower, upright card, standing on the water. points[0] is its heart.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
from mathutils import Euler
which, px, samples = sys.argv[-3], int(sys.argv[-2]), int(sys.argv[-1]); reset(samples); rng = np.random.default_rng(23)
TILT = math.radians(12)
flat = kit.camera
def tilted(w, h, ground, p, y=-60):
    c = flat(w, h, ground, p, y); d = 60; up = h * (.5 - ground)
    c.location = (0, -d * math.cos(TILT) - up * math.sin(TILT), d * math.sin(TILT) + up * math.cos(TILT)); c.rotation_euler = (math.pi / 2 - TILT, 0, 0); return c
kit.camera = tilted

if which == "lily":
    W, D = 5.0, 4.4; H = D * math.sin(TILT)
    skins = [material(f"pad{i}", .2, .34, .12, noise=(4 + i, (1, 1, 1), lo, hi), spec=.55) for i, (lo, hi) in enumerate(((.10, .30), (.06, .20), (.16, .40)))]
    for m in skins: m.node_tree.nodes["Bump"].inputs["Strength"].default_value = .18
    def pad(x, y, r, turn, lift, mat):
        n, rings = 72, 9; V, F = [(x, y, .010 + lift)], []
        curl = rng.uniform(.010, .030) * r / .25; ph = rng.uniform(0, 6.28, 3)
        for k in range(1, rings + 1):
            q = k / rings
            for i in range(n + 1):
                a = turn + .13 + (2 * math.pi - .26) * i / n
                out = r * q * (1 + .020 * math.sin(3 * a + ph[0]) + .010 * math.sin(7 * a + ph[1]))
                vein = .0022 * abs(math.sin(a * 8.5)) * (1 - q * .5)
                rim = curl * max(0, (q - .80) / .20) ** 2 * (.7 + .5 * math.sin(2 * a + ph[2]))
                V.append((x + math.cos(a) * out, y + math.sin(a) * out, .010 + lift + rim - vein))
        for i in range(n): F.append((0, 1 + i, 2 + i))
        for k in range(rings - 1):
            for i in range(n): a = 1 + k * (n + 1) + i; F.append((a, a + 1, a + n + 2, a + n + 1))
        o = mesh("pad", V, F, mat, True); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .007
    pads = []
    heart = [(-1.1, .35, 1.25), (.75, -.15, 1.35), (.15, 1.0, .95), (1.75, .85, .6), (-1.9, -.75, .5)]  # clumps, thinning outwards
    for _ in range(9000):
        cx, cy, spread = heart[rng.integers(len(heart))]; a, q = rng.uniform(0, 6.28), spread * rng.random() ** .6
        x, y = cx + math.cos(a) * q, cy + math.sin(a) * q; r = rng.uniform(.10, .30) * (1.05 - .35 * q / spread)
        if abs(x) + r > W / 2 - .08 or abs(y) + r > D / 2 - .10: continue
        if all(math.hypot(x - u, y - v) > (r + s) * .90 for u, v, s in pads): pads.append((x, y, r))
        if len(pads) >= 74: break
    for x, y, r in pads: pad(x, y, r, rng.uniform(0, 6.28), rng.uniform(0, .008), skins[rng.integers(3)])
    def moon(): return [sun((.38, -.70, -.42), 3.4), sun((-.5, .3, -.8), .5, 30)]
    def warm(): return [area((0, -5, 2.2), (0, 0, 0), 1.2, 520)]
    def inner(): return [area((0, 1, 4), (0, 0, 0), 5, 300)]
    print("SIZE pads", len(pads)); plate("lily", W, H, .5, px, (moon, warm, inner), [])
else:
    W, H, G = .66, .44, .10
    petal = material("petal", .82, .5, .5, spec=.2); sepal = material("sepal", .34, .5, .3, spec=.3); gold = material("gold", .9, .5, .4)
    def leaf(az, start, end, length, width, z, mat, sharp=1.0):
        n, m = 18, 8; V, F = [], []; at = Vector((.012, 0, z)); step = length / n
        for i in range(n + 1):
            u = i / n; lean = start + (end - start) * u; w = width * (math.sin(math.pi * min(1, .10 + .90 * u) ** .92)) ** .62 * (1 - .10 * u) if u < 1 else .001
            side = Vector((math.cos(lean), 0, -math.sin(lean)))
            for j in range(m + 1):
                v = j / m * 2 - 1; p = at + Vector((0, v * w * .5, 0)) - side * (w * .34 * v * v); p.rotate(Euler((0, 0, az))); V.append(tuple(p))
            at = at + Vector((math.sin(lean), 0, math.cos(lean))) * step
        for i in range(n):
            for j in range(m): a = i * (m + 1) + j; F.append((a, a + 1, a + m + 2, a + m + 1))
        mesh("leaf", V, F, mat, True)
    z0 = .055
    for k in range(4): leaf(k * math.pi / 2 + .4, 1.05, 1.62, .235, .088, z0 - .006, sepal)
    for n, start, end, length, width in ((9, .92, 1.42, .245, .080), (9, .70, 1.16, .235, .078), (8, .48, .86, .215, .072), (7, .28, .54, .185, .062), (5, .12, .26, .150, .050)):
        turn = rng.uniform(0, 6.28)
        for k in range(n): leaf(turn + 2 * math.pi * k / n + rng.normal(0, .05), start + rng.normal(0, .04), end + rng.normal(0, .06), length * rng.uniform(.94, 1.05), width, z0, petal)
    for k in range(46):
        a, q = rng.uniform(0, 6.28), rng.uniform(.004, .036); tip = .5 * q / .036
        bpy.ops.mesh.primitive_cylinder_add(radius=.0030, depth=.085, vertices=6, location=(math.cos(a) * q, math.sin(a) * q, z0 + .055), rotation=(-math.sin(a) * tip, math.cos(a) * tip, 0)); bpy.context.object.data.materials.append(gold)
    def moon(): return [sun((.45, -.45, -.62), 3.2), sun((-.3, .7, -.5), .55, 25)]
    def warm(): return [area((.3, -2.2, .7), (0, 0, .1), .5, 40)]
    def inner(): return [point((0, 0, z0 + .085), .9, .022)]
    plate("bloom", W, H, G, px, (moon, warm, inner), [(.5, (.14 * math.cos(TILT) + H * G) / H, 0)])

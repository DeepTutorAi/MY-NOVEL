# blender -b --factory-startup -P props.py -- <name> <px wide> <samples>: one piece under five lights (dome, low sun left, sun behind, own lamps, light from within)
import bpy, sys, os, math, numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, "..", "raw"); os.makedirs(RAW, exist_ok=True); sys.path.insert(0, os.path.join(HERE, "..", "..", "canal"))
import kit
name, px, spp = sys.argv[sys.argv.index("--") + 1:][:3]; px = int(px); spp = int(spp)
s = kit.reset(spp); s.cycles.max_bounces = 7; s.cycles.adaptive_threshold = .015; rng = np.random.default_rng(sum(map(ord, name)))

class Heap:
    """Many small solids in one mesh."""
    def __init__(self, mat, smooth=False): self.v, self.f, self.n, self.mat, self.smooth = [], [], 0, mat, smooth
    def add(self, v, f): self.v += [tuple(p) for p in v]; self.f += [tuple(i + self.n for i in q) for q in f]; self.n += len(v)
    def box(self, c, d, turn=0):
        cs, sn = math.cos(turn), math.sin(turn); P = [(x * d[0] / 2, y * d[1] / 2, z * d[2] / 2) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
        self.add([(c[0] + x * cs - y * sn, c[1] + x * sn + y * cs, c[2] + z) for x, y, z in P], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    def rod(self, a, b, r, k=5, r2=None):
        a, b = Vector(a), Vector(b); d = (b - a); q = d.to_track_quat("Z", "Y"); r2 = r if r2 is None else r2
        V = [a + q @ Vector((math.cos(t) * r, math.sin(t) * r, 0)) for t in np.linspace(0, 2 * math.pi, k, endpoint=False)] + [b + q @ Vector((math.cos(t) * r2, math.sin(t) * r2, 0)) for t in np.linspace(0, 2 * math.pi, k, endpoint=False)]
        self.add(V, [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)])
    def path(self, P, r, k=6):
        for a, b in zip(P[:-1], P[1:]): self.rod(a, b, r, k)
    def slab(self, poly, z, t):
        n = len(poly); self.add([(x, y, z) for x, y in poly] + [(x, y, z - t) for x, y in poly], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)])
    def done(self, label="h"): return kit.mesh(label, self.v, self.f, self.mat, self.smooth) if self.n else None

def glow(label, strength):
    m = bpy.data.materials.new(label); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); e = n.new("ShaderNodeEmission"); e.inputs[1].default_value = 0; o = n.new("ShaderNodeOutputMaterial"); m.node_tree.links.new(e.outputs[0], o.inputs[0]); LAMPS.append((label, e, strength)); return m
LAMPS, POINTS, BULBS = [], [], []
def lamp(group, at, watts, r=.15): POINTS.append((group, kit.point(at, watts, r), watts))
def pane(label, clear=.8, rough=.05):
    m = bpy.data.materials.new(label); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear()
    t, g, f, x, o = [n.new(k) for k in ("ShaderNodeBsdfTransparent", "ShaderNodeBsdfGlossy", "ShaderNodeFresnel", "ShaderNodeMixShader", "ShaderNodeOutputMaterial")]
    t.inputs[0].default_value = (clear,) * 3 + (1,); g.inputs["Roughness"].default_value = rough; f.inputs[0].default_value = 1.7
    l.new(f.outputs[0], x.inputs[0]); l.new(t.outputs[0], x.inputs[1]); l.new(g.outputs[0], x.inputs[2]); l.new(x.outputs[0], o.inputs[0]); return m

steel = kit.material("steel", .62, .38, spec=.6); dark = kit.material("dark", .16, .5); stone = kit.material("stone", .42, .75); leaf = kit.material("leaf", .16, .6, translucency=.45); bark = kit.material("bark", .12, .8)
def foliage(H, c, r, n, size):
    p = rng.normal(size=(n, 3)); p /= np.linalg.norm(p, axis=1, keepdims=True); p *= (rng.uniform(.35, 1, (n, 1)) ** .5) * np.array(r); a = rng.normal(size=(n, 3)); b = rng.normal(size=(n, 3)); a /= np.linalg.norm(a, axis=1, keepdims=True); b -= a * (a * b).sum(1, keepdims=True); b /= np.linalg.norm(b, axis=1, keepdims=True)
    k = size * rng.uniform(.6, 1.2, (n, 1)); q = p + np.array(c); V = np.stack([q - a * k - b * k * .5, q + a * k - b * k * .5, q + a * k + b * k * .5, q - a * k + b * k * .5], 1).reshape(-1, 3); H.add(V, [(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3) for i in range(n)])
def tree(T, L, at, h, fairy=None, full=1.):
    x, y, z = at; tips = []
    def grow(p, d, l, r, lv):
        q = p + d * l; T.rod(p, q, r, 5, r * .72)
        if lv == 0: tips.append(q); return
        for _ in range(3 if lv > 1 else 4):
            e = Vector(d) + Vector(rng.normal(0, .55, 3)); e.z = abs(e.z) * .8 + .25; e.normalize(); grow(q, e, l * rng.uniform(.6, .8), r * .62, lv - 1)
    grow(Vector((x, y, z)), Vector((rng.normal(0, .06), rng.normal(0, .06), 1)).normalized(), h * .34, h * .017, 3 if h > 6 else 2)
    for q in tips: foliage(L, q, np.array([1, 1, .8]) * h * .12 * full, int(95 if h > 6 else 40), h * .010 + .035)
    if fairy is not None:
        for q in tips:
            for _ in range(3): c = q + Vector(rng.normal(0, h * .055, 3)); fairy.add([c + Vector(o) * .055 for o in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))], [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)])
    return tips

def bridge():    # a garden walk hung from a slim arch; a rail runs under it
    L = 116; e = lambda x: 1 - (x / L) ** 2; deck = lambda x: 5 - 3.0 * e(x); arch = lambda x: 5.2 + 10.0 * e(x)
    S, D, T, F, G, line, bulb = Heap(steel), Heap(stone), Heap(bark), Heap(kit.material("garden", .34, .6, translucency=.45)), Heap(kit.material("hedge", .30, .7, translucency=.4)), Heap(glow("own", 2.6)), Heap(glow("own", 26)); X = np.arange(-L, L + .1, 2.); lean = lambda x: 3.5 - 1.5 * e(x)
    for sd in (-1, 1):
        S.path([(x, sd * lean(x), arch(x)) for x in X], .40, 8); S.path([(x, sd * 3.6, deck(x) - .35) for x in X], .26); S.path([(x, sd * 3.6, deck(x) + 1.2) for x in X], .05)
        for q in (.3, .6, .9): S.path([(x, sd * 3.6, deck(x) + q) for x in X], .016, 3)
        for x in np.arange(-L + 2, L - 1, 2.): S.rod((x, sd * 3.6, deck(x)), (x, sd * 3.6, deck(x) + 1.2), .03, 4)
        for x in np.arange(-L + 8, L - 7, 4.): S.rod((x, sd * lean(x), arch(x)), (x, sd * 3.6, deck(x)), .06)
        line.path([(x, sd * 3.5, deck(x) + 1.1) for x in X], .024)
    for x in np.arange(-100, 101, 20.): S.rod((x, -lean(x), arch(x)), (x, lean(x), arch(x)), .12)
    for x in X[:-1]:
        D.add([(x, -3.6, deck(x)), (x + 2, -3.6, deck(x + 2)), (x + 2, 3.6, deck(x + 2)), (x, 3.6, deck(x)), (x, -3.6, deck(x) - .55), (x + 2, -3.6, deck(x + 2) - .55), (x + 2, 3.6, deck(x + 2) - .55), (x, 3.6, deck(x) - .55)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (3, 2, 6, 7)])
        S.box((x + 1, 0, (deck(x) + deck(x + 2)) / 2 - 1.0), (2.05, .7, .8))
    for c, w in ((-97, 9), (-71, 12), (-44, 10), (-17, 13), (14, 10), (41, 13), (70, 10), (96, 10)):
        D.box((c, 1.2, deck(c) + .35), (w, 3.0, .7))
        for _ in range(int(w * 2.4)):
            x = c + rng.uniform(-w / 2, w / 2); r = rng.uniform(.55, 1.15); foliage(G, (x, rng.uniform(-.4, 2.4), deck(c) + .8 + r * .55), (r * 1.25, r, r * .95), 260, .085)
        for x in np.linspace(c - w * .34, c + w * .34, 3 if w > 10 else 2): tree(T, F, (x + rng.normal(0, .4), 1.3, deck(c) + .6), rng.uniform(5.6, 8.0), full=1.35)
        for x in np.linspace(c - w * .36, c + w * .36, 3): lamp("own", (x, -5.0, deck(c) + 1.6), 420, .35); lamp("own", (x, -.6, deck(c) + 2.0), 150, .25)
    for x in (-84, -57, -30, -2, 28, 56, 83):
        S.rod((x, -2.6, deck(x)), (x, -2.6, deck(x) + 3.3), .05, 5); z = deck(x) + 3.45; bulb.add([(x + a * .17, -2.6 + b_ * .17, z + c_ * .17) for a, b_, c_ in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))], [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)]); lamp("own", (x, -2.3, z), 170, .2)
    for h in (S, D, T, F, G, line, bulb): h.done()
    return 236, 24, 4.5

def capsule():   # hangs from the rail
    a, b = 11.0, 1.8; pearl = kit.material("pearl", .82, .16, spec=.7); u = np.linspace(0, math.pi, 65); v = np.linspace(0, 2 * math.pi, 49); prof = lambda t: abs(math.sin(t)) ** .42
    P = np.array([[(-math.cos(i) * a, math.cos(j) * b * prof(i), math.sin(j) * b * .94 * prof(i)) for j in v[:-1]] for i in u]); n = 48
    B, W = Heap(pearl, True), Heap(glow("own", 2.2), True); arm = Heap(dark)
    for H, inside in ((B, False), (W, True)):
        H.add(P.reshape(-1, 3), [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(64) for j in range(n) if (-.10 < math.sin(v[j] + .065) < .42 and 7 < i < 57 and i % 7 != 0) == inside])
    for x in (-6.2, 6.2): arm.box((x, 0, b + .35), (2.6, .5, 1.1)); arm.box((x, 0, b + .85), (3.6, 1.1, .35))
    lamp("own", (0, -5, -2.2), 260, 1.8); lamp("own", (-8, -4, 1.4), 120, 1.2); lamp("own", (8, -4, 1.4), 120, 1.2)
    for h in (B, W, arm): h.done()
    return 24, 5.4, 2.3

def crane(S, at, h, jib, ang, turn):
    x, y, z = at; w = .9
    def lattice(a, b, r, w):
        a, b = Vector(a), Vector(b); d = b - a; m = max(2, int(d.length / (w * 2.2))); q = d.to_track_quat("Z", "Y"); C = [Vector((sx * w, sy * w, 0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for i in range(m):
            p0, p1 = a + d * (i / m), a + d * ((i + 1) / m)
            for k in range(4): S.rod(p0 + q @ C[k], p1 + q @ C[k], r, 4); S.rod(p0 + q @ C[k], p1 + q @ C[(k + 1) % 4], r * .6, 3)
    top = z + h; lattice((x, y, z), (x, y, top), .16, w); dx, dy = math.cos(turn), math.sin(turn); e = Vector((x + dx * jib * math.cos(ang), y + dy * jib * math.cos(ang), top + jib * math.sin(ang)))
    lattice((x, y, top), e, .11, .6); lattice((x, y, top), (x - dx * jib * .3, y - dy * jib * .3, top + 1.2), .12, .6); S.box((x - dx * jib * .29, y - dy * jib * .29, top - .6), (4, 2.4, 3.2), turn); S.box((x + dx * 1.8, y + dy * 1.8, top - .6), (2, 1.8, 2.2), turn)
    for q in np.linspace(.12, 1, 7): c = Vector((x, y, top)).lerp(e, q); BULBS.append((c.x, c.y - .8, c.z - .7)); lamp("own", (c.x, c.y - 1.6, c.z - 1.2), 900, .3)
    for q in np.linspace(.2, .95, 4): lamp("own", (x - 1.8, y - 2.2, z + h * q), 700, .3)
    a = (x - dx * 2, y - dy * 2, top + 9); S.rod((x, y, top), a, .2); S.rod(a, e, .05, 3); S.rod(a, (x - dx * jib * .29, y - dy * jib * .29, top + 1), .05, 3); k = e - Vector((dx * 3, dy * 3, 0)); S.rod(k, (k.x, k.y, k.z - 22), .045, 3); S.box((k.x, k.y, k.z - 23), (3.4, 1, 1.4), turn)

def frame(poly, floors, h, full, ragged):
    """Bare floors on columns round a core; the lower ones already have their glass."""
    C, S, D, G, N = Heap(stone), Heap(steel), Heap(dark), Heap(pane("skin", .55, .12)), Heap(pane("net", .5, .6)); inner = Heap(glow("inner", 5))
    for i in range(floors):
        p = poly(i); z = i * h; C.slab(p, z, .42); n = len(p)
        if i == floors - 1: break
        for k in range(0, n, 3): S.rod((p[k][0] * .94, p[k][1] * .94, z), (p[k][0] * .94, p[k][1] * .94, z + h), .28, 5)
        q = poly(i + 1)
        for k in range(n):
            j = (k + 1) % n
            if i < full or (i < full + 7 and ragged(k / n, i)):
                G.add([(*p[k], z), (*p[j], z), (*q[j], z + h - .4), (*q[k], z + h - .4)], [(0, 1, 2, 3)]); S.rod((*p[k], z), (*q[k], z + h), .09, 4)
            elif full + 3 < i < full + 13 and .55 < k / n < .72: N.add([(p[k][0] * 1.03, p[k][1] * 1.03, z), (p[j][0] * 1.03, p[j][1] * 1.03, z), (q[j][0] * 1.03, q[j][1] * 1.03, z + h), (q[k][0] * 1.03, q[k][1] * 1.03, z + h)], [(0, 1, 2, 3)])
            elif rng.random() < .8: S.rod((*p[k], z + 1.1), (*p[j], z + 1.1), .035, 3)
        r = max(abs(x) for x, _ in p)
        for x in np.linspace(-r * .78, r * .78, 4):
            if rng.random() < .97 - .55 * (i / floors) ** 3: at = (x + rng.normal(0, 1), rng.uniform(-7, -4.2) * r / 21, z + h - .9); lamp("inner", at, float(rng.uniform(420, 900)), .35); inner.box((at[0], at[1], z + h - .55), (2.4, .3, .1))
    C.box((0, 1.5, floors * h * .5 + 5), (11, 8, floors * h + 10)); r = max(abs(x) for x, _ in poly(floors - 1))
    for x in (-r * .8, -r * .25, r * .25, r * .8): lamp("own", (x, -9, floors * h + 1.5), 5200, .6)

    return [C, S, D, G, N, inner]

def bulbs():
    H = Heap(glow("own", 60))
    for x, y, z in BULBS: H.box((x, y, z), (.55, .3, .4))
    H.done()

def hizumi():   # the plan is a hull, pointed at both ends
    def poly(i):
        k = 1 - .10 * (i / 27) ** 2; t = np.linspace(0, 2 * math.pi, 48, endpoint=False); return [(22 * k * math.cos(a), 11.5 * k * math.copysign(abs(math.sin(a)) ** 1.25, math.sin(a))) for a in t]
    H = frame(poly, 27, 4., 8, lambda u, i: u > .62 + .05 * (i - 8)); crane(H[1], (6, 1, 108), 24, 34, .62, math.pi * .97); crane(H[1], (-12, -2, 100), 14, 24, .30, .25); bulbs()
    for h in H: h.done()
    return 100, 172, 0

def ruin():     # a round tower that thins to a spire; its woven shell climbs ahead of the floors
    R = lambda z: 19.5 * (1 - .62 * (max(z, 0) / 150) ** 1.35)
    def poly(i): r = R(i * 4.) - 1.1; t = np.linspace(0, 2 * math.pi, 36, endpoint=False); return [(r * math.cos(a), r * math.sin(a)) for a in t]
    H = frame(poly, 25, 4., 7, lambda u, i: u < .85 - .07 * (i - 7)); S = H[1]
    for sgn in (-1, 1):
        for k in range(16):
            a0 = k / 16 * 2 * math.pi; top = 106 + 42 * max(0, math.cos(a0 - 2.2)) ** 1.5 + rng.uniform(-3, 3); P = [(R(z) * math.cos(a0 + sgn * z * .021), R(z) * math.sin(a0 + sgn * z * .021), z) for z in np.arange(0, top, 2.)]; S.path(P, .27, 5)
    for z in np.arange(8, 112, 12.): S.path([(R(z) * math.cos(a), R(z) * math.sin(a), z) for a in np.linspace(0, 2 * math.pi, 49)], .16, 5)
    crane(S, (3, 1, 100), 30, 34, .55, .1); bulbs()
    for z in (108, 122, 136): lamp("own", (-6, -7, z), 2600, .5); lamp("own", (6, -7, z), 1800, .5)
    for h in H: h.done()
    return 100, 172, 0

def glasshouse():
    rib, sk, T, F = Heap(steel), Heap(pane("skin", .93, .03)), Heap(bark), Heap(leaf); base = Heap(stone); line = Heap(glow("own", 6))
    def vault(x0, x1, half, high, step):
        U = np.linspace(0, math.pi, 25); sec = [(-math.cos(u) * half, math.sin(u) ** .82 * high) for u in U]; X = np.arange(x0, x1 + .01, step)
        for i, x in enumerate(X):
            rib.path([(x, y, 1.2 + z) for y, z in sec], .16 if i % 4 == 0 else .07, 5)
            if i + 1 < len(X):
                for (y0, z0), (y1, z1) in zip(sec[:-1], sec[1:]): sk.add([(x, y0, 1.2 + z0), (X[i + 1], y0, 1.2 + z0), (X[i + 1], y1, 1.2 + z1), (x, y1, 1.2 + z1)], [(0, 1, 2, 3)])
        for k in range(2, 24, 3): rib.rod((x0, sec[k][0], 1.2 + sec[k][1]), (x1, sec[k][0], 1.2 + sec[k][1]), .05, 4)
    vault(-34, -11.5, 7.5, 9.5, 1.5); vault(11.5, 34, 7.5, 9.5, 1.5)
    R, HT = 13.5, 21.; A = np.linspace(0, 2 * math.pi, 49); U = np.linspace(0, math.pi / 2, 14); prof = [(R * math.cos(u) ** .8 if u < 1.55 else 0, HT * math.sin(u) ** .95) for u in U]
    for i, a in enumerate(A[:-1]):
        c, sn = math.cos(a), math.sin(a); c2, s2 = math.cos(A[i + 1]), math.sin(A[i + 1]); rib.path([(r * c, r * sn, 1.2 + z) for r, z in prof], .15 if i % 4 == 0 else .06, 5)
        for (r0, z0), (r1, z1) in zip(prof[:-1], prof[1:]): sk.add([(r0 * c, r0 * sn, 1.2 + z0), (r0 * c2, r0 * s2, 1.2 + z0), (r1 * c2, r1 * s2, 1.2 + z1), (r1 * c, r1 * sn, 1.2 + z1)], [(0, 1, 2, 3)])
    for r, z in prof[2:-1:2]: rib.path([(r * math.cos(a), r * math.sin(a), 1.2 + z) for a in A], .06, 4)
    rib.rod((0, 0, 1.2 + HT), (0, 0, HT + 5), .22, 6, .04)
    base.box((0, 0, .6), (71, 17.5, 1.2)); base.box((0, -1, .25), (30, 31, .5)); line.path([(x, -8.9, 1.05) for x in np.linspace(-35, 35, 30)], .05)
    for x in list(np.linspace(-31, -14, 6)) + list(np.linspace(14, 31, 6)): tree(T, F, (x + rng.normal(0, .6), rng.uniform(-3, 3), 1.2), rng.uniform(4.5, 7.5))
    for x, y, h in ((-7, 2, 11), (0, 3, 17), (6.5, 1, 12.5), (-3, -5, 6.5), (4, -6, 6), (9, -4, 7), (-9.5, -3, 7)): tree(T, F, (x, y, 1.2), h)
    for x in np.linspace(-32, 32, 13): lamp("own", (x, rng.uniform(-5, -2), 1.9), 420 if abs(x) > 12 else 900, .3); lamp("own", (x, 2.5, 2.2 + (6 if abs(x) < 12 else 3.5)), 500, .4)
    for x in (-6, 0, 6): lamp("own", (x, -3, 13), 700, .5)
    for h in (rib, sk, T, F, base, line): h.done()
    return 76, 30, 1.2

def lit_tree(seed):
    global rng; rng = np.random.default_rng(seed); T, F, L = Heap(bark), Heap(leaf), Heap(glow("own", 60)); tips = tree(T, F, (0, 0, 0), 9.5, L)
    lamp("own", (0, -1.4, .35), 160, .2); lamp("own", (1.2, .8, .35), 90, .2)
    for q in tips[::4]: lamp("own", tuple(q + Vector((0, -.5, 0))), 9, .1)
    for h in (T, F, L): h.done()
    return 11, 11, .3

W, HH, below = {"bridge": bridge, "capsule": capsule, "hizumi": hizumi, "ruin": ruin, "glasshouse": glasshouse, "tree-a": lambda: lit_tree(4), "tree-b": lambda: lit_tree(9)}[name]()
cd = bpy.data.cameras.new("c"); cam = bpy.data.objects.new("c", cd); bpy.context.collection.objects.link(cam); s.camera = cam
dist = {"bridge": 262, "glasshouse": 250, "hizumi": 600, "ruin": 600, "capsule": 262}.get(name, 240); cd.clip_end = 5000; cd.sensor_width = 36; cd.lens = 36 * dist / W; cd.sensor_fit = "HORIZONTAL"
eye = {"bridge": 0, "hizumi": 30, "ruin": 30}.get(name, 3); cam.location = (0, -dist, eye); cam.rotation_euler = (math.pi / 2, 0, 0); s.render.resolution_x = px; s.render.resolution_y = round(px * HH / W); cd.shift_y = ((HH / 2 - below) - eye) / W
s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_mode = "RGBA"; s.render.image_settings.color_depth = "16"
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); bpy.context.collection.objects.link(sun); sun.data.angle = math.radians(1.2)
def aim(az, el): a, e = math.radians(az), math.radians(el); sun.rotation_euler = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e))).to_track_quat("Z", "Y").to_euler()
wn = s.world.node_tree; sep, mr, tc = [wn.nodes.new(k) for k in ("ShaderNodeSeparateXYZ", "ShaderNodeMapRange", "ShaderNodeTexCoord")]
for i, v in ((1, -.2), (2, .8), (3, .22), (4, 1.)): mr.inputs[i].default_value = v
wn.links.new(tc.outputs["Generated"], sep.inputs[0]); wn.links.new(sep.outputs["Z"], mr.inputs[0]); wn.links.new(mr.outputs[0], wn.nodes["Background"].inputs[0])
used = {g for g, *_ in POINTS} | {g for g, *_ in LAMPS}
only = sys.argv[-1].split("+") if sys.argv[-1][:1].isalpha() and sys.argv[-1] != name else None   # some shares alone, e.g. "leaf"
for share in only or ("sky", "left", "back", "own", "inner", "leaf"):
    if share == "leaf":   # where foliage shows: white leaves, everything else black, glass left as it is
        if not any(m.name.startswith(("leaf", "garden", "hedge")) and m.users for m in bpy.data.materials): continue
        white, black = glow("white", 1), glow("black", 0); LAMPS.append(("leaf", white.node_tree.nodes["Emission"], 1)); s.cycles.samples = 14
        for o in bpy.data.objects:
            if o.type == "MESH":
                for slot in o.material_slots:
                    if slot.material and not slot.material.name.startswith("skin"): slot.material = white if slot.material.name.startswith(("leaf", "garden", "hedge")) else black
    if share in ("own", "inner") and share not in used: continue
    kit.world(1. if share == "sky" else 0); sun.data.energy = 3. if share in ("left", "back") else 0
    if share == "left": aim(-72, 12)
    if share == "back": aim(-4, 5)
    for g, e, k in LAMPS: e.inputs[1].default_value = k if g == share else 0
    for g, o, w in POINTS: o.data.energy = w if g == share else 0; o.hide_render = g != share
    s.render.filepath = p = os.path.join(RAW, f"{name}-{share}.exr"); bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(p); a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a); np.save(p[:-4] + ".npy", a.reshape(im.size[1], im.size[0], -1)[::-1].astype(np.float16)); bpy.data.images.remove(im); os.remove(p); print("done", share, flush=True)
import json; json.dump({"w": W, "h": HH, "below": below}, open(os.path.join(RAW, name + ".json"), "w"))

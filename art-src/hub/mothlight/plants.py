# blender -b --factory-startup -P plants.py -- <name,name,...> [scale of the picture] [scale of the samples]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gkit
from gkit import *
A = sys.argv[sys.argv.index("--") + 1:]; K = float(A[1]) if len(A) > 1 else 1; Q = float(A[2]) if len(A) > 2 else 1
LEAF = (0, .55, .92, 1, .82, .42, .03); PETAL = (.25, .7, 1, .95, .55, .05); BLADE = (1, .95, .85, .68, .42, .04)
def P(name, w, h, ground, px, spp=72, **k): plate(name, w, h, ground, round(px * K), max(12, round(spp * Q)), **k)
def calm(own=False):
    """moonlight for masses of leaves: from a wide source and with more sky, so that crowns read as shapes and not as sparks"""
    sun((.22, -1, -.62), 2.7, 9, "back"); sun((1, .62, -.12), 3.1, 14, "left"); sun((-1, .62, -.12), 3.1, 14, "right"); sun((.05, 1, -.22), 3.1, 14, "front"); bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = .26
def ball(r, n): return unit(r.normal(0, 1, (n, 3)))
def tint(r, col, n, amount=.18, warm=.12):
    c = np.asarray(col, float)[None] * np.exp(r.normal(0, amount, (n, 1))); c[:, 0] *= np.exp(r.normal(0, warm, n)); c[:, 2] *= np.exp(r.normal(0, warm, n)); return c

def tuft(name, seed, w, h, n, tall, width, lean=.35, heads=0):
    r = RNG(seed); g = Geo(); x = r.normal(0, .17, n) * w; y = r.normal(0, .06, n); az = r.random(n) * 6.28; o = np.stack([np.cos(az), np.sin(az) * .6, np.zeros(n)], -1); L = tall * r.uniform(.45, 1.05, n) * (1 - .35 * np.abs(x) / (w * .5)); al = o * r.uniform(.05, lean, (n, 1)) + [0, 0, 1]; al[:, 0] += x / w * .7
    g.blades(np.stack([x, y, np.full(n, -.03)], -1), al, o * -1 + [0, 0, .2], L, width * r.uniform(.6, 1.2, n), BLADE, tint(r, (.075, .125, .05), n), droop=r.uniform(.2, 1.3, n), fold=.35, tipcol=tint(r, (.15, .19, .08), n))
    if heads:
        i = r.integers(0, n, heads); b = np.stack([x[i], y[i], np.zeros(heads)], -1); tip = g.blades(b, al[i] * [.6, .6, 1], o[i], tall * r.uniform(1.0, 1.35, heads), .0016, (1, 1, 1, 1, 1, .8), (.12, .13, .06), droop=.25)
        for t in tip:
            m = 26; q = t + np.stack([r.normal(0, .003, m), r.normal(0, .003, m), -np.linspace(0, .10, m)], -1); g.blades(q, ball(r, m) * [.6, .6, .4] + [0, 0, .8], ball(r, m), .012, .0022, (.4, 1, .1), tint(r, (.26, .24, .15), m))
    g.build("t", leafy("t", .5, .42)); P(name, w, h, .06, 560, 64)

def fern(name, seed, w, h, fronds, length):
    r = RNG(seed); g = Geo()
    for k in range(fronds):
        az = k * 2.4 + r.normal(0, .25); out = np.array([math.cos(az), math.sin(az) * .8, 0]); a = r.uniform(.12, .5); L = length * r.uniform(.75, 1.05); n = 22; p = np.array([r.normal(0, .03), r.normal(0, .03), -.02]); mid = [p.copy()]
        for i in range(n): f = i / n; b = a + 1.35 * f ** 1.6; p = p + (out * math.sin(b) + np.array([0, 0, math.cos(b)])) * L / n; mid.append(p.copy())
        mid = np.array(mid); g.tube(mid, np.linspace(.005, .0012, n + 1), 5, (.10, .085, .04)); m = 38; f = np.linspace(.10, .99, m); i = np.minimum((f * n).astype(int), n - 1); q = mid[i] + (mid[i + 1] - mid[i]) * (f * n - i)[:, None]; t = unit(mid[i + 1] - mid[i]); side = np.array([-math.sin(az), math.cos(az), 0]); up = unit(np.cross(side, t) * -1); c = tint(r, (.115, .20, .055), m, .1)
        for s in (-1, 1):
            ll = L * .20 * np.sin(np.pi * np.minimum(1, f * .80 + .20)) ** .7 * r.uniform(.9, 1.08, m); d = side * s + t * .34 + r.normal(0, .05, (m, 3)); g.blades(q, d, up, ll, L * .0125, (.75, 1, .92, .78, .55, .28, .04), c, droop=.55, fold=.30, curl=-.15, tipcol=c * 1.35); g.blades(q + unit(d) * ll[:, None] * .05, t + d * .4, up, L * .016, L * .006, (.8, 1, .1), c)
    g.build("f", leafy("f", .48, .45)); P(name, w, h, .05, 900, 72)

def leafball(r, g, c, rad, n, size, col, skew=(1, 1, 1), prof=LEAF, out=.75, wide=.42, droop=.4, tipcol=None):
    d = ball(r, n); o3 = r.normal(0, 2.2, 3); lump = np.sin(d @ [3.1, 2.3, 4.0] + o3[0]) * np.sin(d @ [-2.7, 3.9, 2.2] + o3[1]) + .6 * np.sin(d @ [6.1, -5.2, 7.3] + o3[2]); rr = r.uniform(.66, 1.05, (n, 1)) * (1 + .17 * lump[:, None]); b = np.asarray(c) + d * rr * rad * np.asarray(skew); al = d * out + ball(r, n) * .75 + [0, 0, .15]; g.blades(b, al, d + ball(r, n) * .5 + [0, 0, .6], size * r.uniform(.65, 1.2, n), size * wide * r.uniform(.8, 1.1, n), prof, tint(r, col, n), droop=droop, fold=.22, tipcol=tipcol); return b

def hedge(name, seed, w, h, n, size=.045, flowers=0):
    """an old clipped hedge that nobody has cut for a year"""
    r = RNG(seed); g = Geo(); hw, hh = w * .5 - .25, h * .86; m = n; a = np.pi * np.where(r.random(m) < .72, .5 + .5 * r.random(m), r.random(m)); x = r.uniform(-1, 1, m); e = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .5; z = np.sin(a) ** .55
    bump = .09 * np.sin(x * 7 + seed) + .06 * np.sin(x * 17 + a * 5) + .05 * np.sin(a * 11 + x * 9); k = 1 + bump + r.normal(0, .035, m) - np.abs(x) ** 6 * .25; b = np.stack([x * hw + .10 * np.sin(z * 6 + x * 5) , e * .55 * k - r.random(m) ** 3 * .1, z * hh * k * (1 - .5 * np.abs(x) ** 7)], -1); nrm = unit(np.stack([x ** 7, e * 1.4, z ** 3], -1))
    g.blades(b, nrm + ball(r, m) * .8 + [0, 0, .35], nrm + ball(r, m) * .6 + [0, 0, .5], size * r.uniform(.7, 1.2, m), size * .33, LEAF, tint(r, (.055, .095, .045), m, .25), droop=.3, fold=.3)
    s = 150; i = r.integers(0, m, s); i = i[b[i, 2] > hh * .55]; tip = []   # young shoots stand out of the cut
    for q, d in zip(b[i], nrm[i]):
        L = r.uniform(.08, .26); t = np.linspace(0, 1, 6)[:, None]; pts = q + (d * .35 + [r.normal(0, .3), 0, 1.]) * L * t; g.tube(pts, np.linspace(.0025, .001, 6), 4, (.09, .08, .05)); j = 9; f = r.random((j, 1)); g.blades(q + (pts[-1] - q) * f, ball(r, j) + [0, 0, .5], ball(r, j) + [0, 0, 1], size * 1.05, size * .36, LEAF, tint(r, (.10, .16, .06), j)); tip.append(pts[-1])
    if flowers:
        i = r.choice(m, flowers, False)
        for q, d in zip(b[i] + nrm[i] * .05, nrm[i]): j = 16; e2 = ball(r, j); g.blades(np.repeat(q[None], j, 0), unit(d) * .7 + e2, d, .038, .02, PETAL, tint(r, (.62, .52, .56), j, .1), curl=.5)
    leaf = leafy("h", .38, .34, .55); g.build("h", leaf); k2 = Geo(); t = np.linspace(-.80, .80, 12); k2.tube(np.stack([t * hw, t * 0 + .14, np.full(12, hh * .40)], -1), hh * .34 * (1 - np.abs(t) ** 6 * .8), 12, (.012, .016, .010)); o = k2.build("core", plain("core", 1)); P(name, w, h, .04, 1500, 64)

def shrub(name, seed, w, h, lobes, size, n, blossoms=0, col=(.060, .105, .048)):
    """a loose bush: rounded masses of leaves at different heights, long shoots breaking the outline"""
    r = RNG(seed); g, b = Geo(), Geo(); C = []
    for k in range(lobes): x = (k + .5) / lobes * 2 - 1 + r.normal(0, .10); R = r.uniform(.20, .32) * h * (1.15 - .35 * abs(x)); z = h * r.uniform(.30, .74) * (1 - .45 * x * x); C.append((np.array([x * (w * .5 - R - .12), r.uniform(-.3, .3), z]), R)); C.append((np.array([x * (w * .5 - R - .05) + r.normal(0, .1), r.uniform(-.4, .1), h * r.uniform(.10, .26)]), R * .9))
    for c, R in C:
        m = int(n * (R / .4) ** 2); leafball(r, g, c, R, m, size, col, (1.15, .9, .95), out=.9, wide=.32); d = ball(r, 60); b.tube(np.linspace([c[0] * .4, .1, 0], c, 8) + np.array([0, 0, .1]) * np.sin(np.linspace(0, 3.1, 8))[:, None], .010, 5, (.10, .085, .07))
        for q in d[(d[:, 2] > -.05)][:20]:
            L = r.uniform(.16, .52); f = np.linspace(0, 1, 7)[:, None]; a = c + q * R * .9; pts = a + (q * .7 + [0, 0, .7]) * L * f - np.array([0, 0, .25]) * L * f ** 2; b.tube(pts, np.linspace(.003, .001, 7), 4, (.10, .085, .06)); j = 18; t = r.random((j, 1)); g.blades(a + (pts[-1] - a) * t, ball(r, j) + q + [0, 0, .2], ball(r, j) * .5 + [0, 0, 1], size * 1.05, size * .33, LEAF, tint(r, np.array(col) * 1.5, j), droop=.5)
    for k in range(blossoms):
        c, R = C[r.integers(0, len(C))]; d = unit(ball(r, 1)[0] + [0, -.7, .5]); q = c + d * R * r.uniform(.95, 1.08); j = 5; a1 = unit(np.cross(d, [.2, .1, .95])); b1 = np.cross(d, a1); cc = np.array((.76, .74, .70)) * r.uniform(.85, 1.05); S = r.uniform(.022, .034)
        for ring in range(2): t = np.arange(j) * 6.283 / j + ring * .6 + r.random(); o = a1 * np.cos(t)[:, None] + b1 * np.sin(t)[:, None]; g.blades(np.repeat(q[None], j, 0), o + d * (.15 + .5 * ring), -o * .3 + d, S * (1 - .3 * ring), S * .46, (.3, .85, 1, .9, .4), cc, curl=.35, fold=.15)
        g.blades(np.repeat(q[None] + d * .004, 9, 0), ball(r, 9) * .5 + d, ball(r, 9), S * .35, .0012, (1, 1, .8), (.75, .60, .22))
    g.build("s", leafy("s", .40, .38, .5)); b.build("b", plain("b", .8)); P(name, w, h, .04, 1300, 64)

def hydrangea(name, seed, w, h, col):
    r = RNG(seed); g = Geo(); heads = []
    for k in range(30):
        a, z = r.uniform(-1, 1), r.uniform(.25, .74) * h; x = a * w * .42 * math.sqrt(max(.1, 1 - (z / h) ** 3)); heads.append((x, r.uniform(-.35, .1), z))
    for (x, y, z) in heads:
        base = np.array([x * .5, .1, 0]); t = np.linspace(0, 1, 8)[:, None]; g.tube(base * (1 - t) + np.array([x, y, z]) * t + np.array([0, 0, .1]) * np.sin(t * 3.1), .006, 5, (.12, .10, .06)); n = 44; f = r.random((n, 1)) ** .8; b = base * (1 - f) + np.array([x, y, z]) * f; d = ball(r, n) * [1, 1, .4]
        g.blades(b, d + [0, 0, .25], ball(r, n) * .4 + [0, 0, 1], r.uniform(.10, .17, n), .045, LEAF, tint(r, (.07, .13, .055), n), droop=.9, fold=.25)
        m = 620; q = ball(r, m); q = q[q[:, 2] > -.6]; m = len(q); R = r.uniform(.080, .118); c = np.array([x, y, z + .05]) + q * (R * r.uniform(.70, 1.06, (m, 1))) * [1, 1, .80]; q = unit(q + ball(r, m) * .45); cc = tint(r, col, m, .10, .06)
        for j in range(4): a1 = unit(np.cross(q, [.3, .2, .9])); b1 = np.cross(q, a1); th = j * 1.571 + r.random(m) * .4; g.blades(c, a1 * np.cos(th)[:, None] + b1 * np.sin(th)[:, None] + q * .25, q, .0155, .0078, (.35, .9, 1, .5), cc, curl=-.3, fold=.1)
    g.build("hy", leafy("hy", .5, .42)); P(name, w, h, .04, 1000, 72)

def umbel(name, seed, w, h, stems):
    r = RNG(seed); g = Geo()
    for k in range(stems):
        x = r.uniform(-.32, .32) * w; H = h * r.uniform(.6, .93); t = np.linspace(0, 1, 10)[:, None]; b = np.array([x * .5, r.uniform(-.1, .1), -.02]); top = np.array([x + r.normal(0, .06), r.uniform(-.15, .15), H]); pts = b * (1 - t) + top * t + np.array([.05 * r.normal(), 0, 0]) * np.sin(t * 3.1); g.tube(pts, np.linspace(.005, .002, 10), 5, (.10, .13, .06)); ends = [(top, r.uniform(.09, .13))]
        for j in range(r.integers(1, 4)): f = r.integers(4, 8); e = pts[f] + np.array([r.choice([-1, 1]) * r.uniform(.08, .2), r.normal(0, .05), r.uniform(.14, .3)]); g.tube(np.linspace(pts[f], e, 6), .002, 4, (.10, .13, .06)); ends.append((e, r.uniform(.05, .08)))
        for e, R in ends:
            m = 17; a = np.arange(m) * 2.4; q = np.sqrt((np.arange(m) + .5) / m); d = np.stack([np.cos(a) * q, np.sin(a) * q, .95 - q * .35], -1); c = e + d * R
            for z in c: g.tube(np.linspace(e, z, 4), .0009, 3, (.13, .17, .08))
            s = 46; f = np.repeat(c, s, 0) + ball(r, m * s) * [1, 1, .35] * R * .19; g.blades(f, ball(r, m * s) * [1, 1, .3] + [0, 0, .3], np.tile([0, 0, 1.], (m * s, 1)), .0062, .0034, (.5, 1, .8, .2), tint(r, (.70, .72, .66), m * s, .08, .04))
        n = 16; f = r.uniform(.05, .45, n); q = b + (top - b) * f[:, None]; d = ball(r, n) * [1, 1, .3] + [0, 0, .4]
        for a, e in zip(q, d): L = r.uniform(.12, .22); tt = np.linspace(.2, 1, 9)[:, None]; mid = a + unit(e) * tt * L; g.tube(mid, .0014, 3, (.08, .12, .05)); z = np.repeat(mid, 6, 0); g.blades(z, ball(r, len(z)) + unit(e), ball(r, len(z)) + [0, 0, 1], L * .22, L * .035, LEAF, tint(r, (.09, .15, .06), len(z)), droop=.3)
    g.build("u", leafy("u", .5, .5)); P(name, w, h, .03, 1000, 72)

def datura(name, seed, w, h, blooms):
    """the moonflower's plant; the flowers themselves are geometry in the scene, `points` say where they sit and which way they look"""
    r = RNG(seed); g = Geo(); pts_out = []
    def grow(p, d, L, rad, lv):
        n = 7; pts = [p]
        for i in range(n): d = unit(d + r.normal(0, .06, 3) + [0, 0, .06]); p = p + d * L / n; pts.append(p)
        pts = np.array(pts); g.tube(pts, np.linspace(rad, rad * .6, n + 1), 7, (.12, .125, .10)); m = 6 if lv else 8; f = r.uniform(.12, 1, m); q = pts[np.minimum((f * n).astype(int), n)]; a = r.random(m) * 6.28; o = np.stack([np.cos(a), np.sin(a), r.uniform(-.1, .5, m)], -1)
        g.blades(q, o, [0, 0, 1.], .06, .0022, (1, 1, 1, 1), (.12, .13, .08), droop=.2); g.blades(q + unit(o) * .056, o, ball(r, m) * .4 + [0, 0, 1], r.uniform(.12, .20, m), r.uniform(.040, .060, m), (.05, .62, 1, .93, .66, .34, .02), tint(r, (.095, .150, .090), m, .18), droop=r.uniform(.4, 1.7, m), fold=.30, curl=-.12)
        if lv == 2: pts_out.append((*pts[-1], *unit(d * .5 + [0, -.35, .5]))); return
        k = r.random() * 6.28
        for j in range(2): a = k + j * 3.14 + r.normal(0, .35); grow(p, unit(d * .8 + np.array([math.cos(a), math.sin(a) * .8, 0]) * r.uniform(.5, .8)), L * r.uniform(.62, .85), rad * .7, lv + 1)
    stems = 4
    for j in range(stems): a = (j + .5) / stems * 2 - 1; grow(np.array([a * .05, r.normal(0, .03), -.03]), unit(np.array([a * .75 + r.normal(0, .1), r.normal(0, .3), 1.])), h * r.uniform(.30, .40), .009, 0)
    g.build("d", leafy("d", .5, .40, .35)); pts_out.sort(key=lambda p: -p[2]); P(name, w, h, .03, 900, 72, points=[(p[0] / w + .5, p[2] / h + .03, p[1], p[3], p[5], -p[4]) for p in pts_out[:blooms]])

def wisteria(name, seed, w, h, racemes, wood=True):
    r = RNG(seed); g = Geo(); b = Geo(); top = h * .97
    for k in range(5 if wood else 0): t = np.linspace(-.62, .62, 16); y = r.uniform(-.12, .12); b.tube(np.stack([t * w, y + .05 * np.sin(t * 9 + k), top - .05 - .045 * k - .06 * np.cos(t * 5 + k * 1.7)], -1), r.uniform(.010, .026), 7, (.13, .105, .085), .1, r)
    for k in range(racemes):
        x = r.uniform(-.47, .47) * w; L = r.uniform(.30, .62) * min(1, h / 1.1) * (1.1 - abs(x) / w); y = r.uniform(-.2, .2); z0 = top - r.uniform(.04, .32); n = 14; t = np.linspace(0, 1, n); pts = np.stack([x + .02 * np.sin(t * 4 + k), y + .015 * np.cos(t * 5 + k), z0 - t * L], -1); g.tube(pts, np.linspace(.0024, .0008, n), 4, (.14, .16, .09)); m = int(270 * L / .5); f = r.random(m) ** .85; q = np.stack([np.interp(f, t, pts[:, i]) for i in range(3)], -1); a = r.random(m) * 6.28; R = .050 * (1 - f) ** .6 + .006; o = np.stack([np.cos(a), np.sin(a), np.full(m, .12)], -1); c = q + o * R[:, None]
        hue = np.array([[.46, .36, .70]]) * (1 - f[:, None]) + np.array([[.26, .17, .50]]) * f[:, None]; hue = hue * np.exp(r.normal(0, .13, (m, 1))); g.blades(q, o, [0, 0, 1.], R, .0006, (1, 1, 1), (.18, .16, .16)); s = .0150 * (1 - f * .5); al = o + [0, 0, .5]
        g.blades(c, al, -o + [0, 0, .3], s * 1.15, s * .72, (.3, .9, 1, .75, .15), hue * 1.25, curl=-.5, fold=.12); sd = np.stack([-np.sin(a), np.cos(a), np.zeros(m)], -1)
        for z in (-1, 1): g.blades(c, o * .8 + sd * z * .5 - [0, 0, .5], sd * z, s * .95, s * .36, (.4, 1, .9, .2), hue * .8, curl=.4)
    n = int(racemes * 2.6)
    for k in range(n):   # feathered leaves
        x = r.uniform(-.5, .5) * w; q = np.array([x, r.uniform(-.25, .2), top - r.uniform(0, .22)]); a = r.random() * 6.28; d = unit(np.array([math.cos(a), math.sin(a) * .8, r.uniform(-.7, .3)])); L = r.uniform(.17, .27); m = 9; t = np.linspace(.15, 1, m)[:, None]; mid = q + d * t * L - np.array([0, 0, .35]) * t ** 2 * L; g.tube(mid, .0011, 3, (.12, .12, .06)); sd = unit(np.cross(d, [0, 0, 1.]))
        for z in (-1, 1): g.blades(mid, sd * z + d * .5 - [0, 0, .25], [0, 0, 1.], .062, .0135, LEAF, tint(r, (.11, .17, .055), m), droop=.7)
    g.build("w", leafy("w", .5, .5));
    if wood: b.build("b", rugged("b", 14, (1, 1, 1), .01))
    P(name, w, h, 0, 1200, 72)

def tree(name, seed, w, h, H, lean, crown, dens, px, leaf=.085, trunk=1., reach=1.):
    """an old broad tree: short thick trunk, limbs that wander"""
    r = RNG(seed); g = Geo(); b = Geo(); tips = []
    def grow(p, d, L, rad, lv):
        n = max(5, 11 - 2 * lv); pts = [p.copy()]
        for i in range(n): f = (i + 1) / n; d = unit(d + r.normal(0, .12 + .045 * lv, 3) + [0, 0, [.02, .10, .06, -.02, -.12][lv] * (1 if lv < 3 else f)]); p = p + d * L / n; pts.append(p.copy())
        pts = np.array(pts); rr = np.linspace(rad, rad * (.5 if lv == 0 else .22), n + 1)
        if lv == 0: rr[0] *= 1.75; rr[1] *= 1.25
        b.tube(pts, rr, [16, 9, 6, 4, 3][lv], (.115, .10, .085), .07 if lv < 2 else 0, r)
        if lv >= 3: tips.append(pts[1:])
        if lv == 4: return
        for k in range([7, 6, 5, 5][lv]):
            lo = [.55, .25, .18, .1][lv]; f = min(.99, lo + (1 - lo) * (k + r.random() * .9) / [7, 6, 5, 5][lv]); i = int(f * n); q = pts[i] + (pts[min(i + 1, n)] - pts[i]) * (f * n - i); az = k * 2.4 + r.normal(0, .5); tilt = [1.15, .95, .85, .9][lv] + r.normal(0, .18); a = unit(np.cross(d, [.2, .3, .93])); c = np.cross(d, a); nd = d * math.cos(tilt) + (a * math.cos(az) + c * math.sin(az)) * math.sin(tilt)
            if lv == 0: nd = nd * [1.25 * reach, .8, .5] + [0, 0, .12 + .55 * (f - .5)]
            grow(q, nd, L * [.92, .60, .55, .5][lv] * r.uniform(.75, 1.2), rad * [.50, .48, .46, .45][lv], lv + 1)
    grow(np.array([0., 0., -.15]), np.array([lean, 0, 1.]), H * .52, H * .043 * trunk, 0)
    for k in range(7): a = k * .9 + r.normal(0, .2); t = np.linspace(0, 1, 7)[:, None]; R = H * .043 * trunk; q = np.array([math.cos(a), math.sin(a), 0]); b.tube(q * R * (.7 + t * r.uniform(2.2, 3.6)) + np.array([0, 0, .42]) * R * 3 * (1 - t) ** 2.2 - [0, 0, .05], np.linspace(R * .42, R * .08, 7), 7, (.115, .10, .085), .08, r)
    T = np.concatenate(tips); T = T[T[:, 2] > H * .2]; m = int(len(T) * dens); i = r.integers(0, len(T), m); c = T[i] + r.normal(0, .10, (m, 3)); g.blades(c, ball(r, m) * [1, 1, .6] + [0, 0, -.25], ball(r, m) * .7 + [0, 0, 1], leaf * r.uniform(.65, 1.25, m), leaf * .30, (.05, .8, 1, .7, .03), tint(r, (.075, .125, .055), m, .22), droop=.5)
    lo, hi = np.percentile(c[:, 0], [.05, 99.95]); cx = (lo + hi) / 2; w = float(hi - lo + .3); h = float(c[:, 2].max() + .15) / .965; print("T tree", name, "leaves", m, "x", np.percentile(c[:, 0], [1, 99]).round(1), "z", c[:, 2].max().round(1), flush=True)
    g.build("l", leafy("l", .80, .42, .08), at=(-cx, 0, 0)); b.build("b", rugged("b", 5, (1, 1, .2), .05, moss=(.085, .125, .028)), at=(-cx, 0, 0)); gkit.rig = calm; P(name, w, h, .035, px, 64, extra={"foot": round(-cx / w, 4), "tips": [[round(float(q[0] - cx) / w + .5, 3), round(float(q[2]) / h + .035, 3)] for q in T[r.integers(0, len(T), 40)] if abs(q[0] - cx) < w * .46 and q[2] < h * .9]})

JOBS = {
    "tuft-a": lambda n: tuft(n, 1, .9, .50, 170, .34, .0042), "tuft-b": lambda n: tuft(n, 2, .9, .50, 120, .27, .0050, .6), "tuft-c": lambda n: tuft(n, 3, .9, .62, 130, .40, .0036, .4, 11),
    "fern-a": lambda n: fern(n, 4, 1.7, .95, 11, .92), "fern-b": lambda n: fern(n, 9, 1.4, .75, 8, .72),
    "hedge-a": lambda n: hedge(n, 5, 4.2, 1.9, 60000), "hedge-b": lambda n: hedge(n, 15, 3.6, 1.35, 42000, .045, 26),
    "shrub-a": lambda n: shrub(n, 51, 3.4, 2.5, 5, .062, 5200), "shrub-b": lambda n: shrub(n, 63, 2.6, 1.6, 4, .046, 5200, 90), "shrub-c": lambda n: shrub(n, 77, 3.0, 1.9, 5, .080, 2600),
    "hydrangea": lambda n: hydrangea(n, 6, 2.2, 1.45, (.50, .58, .80)), "umbel": lambda n: umbel(n, 7, 1.1, 1.35, 9),
    "datura-a": lambda n: datura(n, 8, 1.0, .95, 12), "datura-b": lambda n: datura(n, 21, 1.0, .85, 12), "datura-c": lambda n: datura(n, 33, .9, .75, 12),
    "wisteria-a": lambda n: wisteria(n, 10, 2.4, 1.25, 40), "wisteria-b": lambda n: wisteria(n, 31, 1.2, 1.35, 18),
    "tree-a": lambda n: tree(n, 11, 0, 0, 9.0, .10, 1, 17, 1850), "tree-b": lambda n: tree(n, 27, 0, 0, 9.6, -.14, 1, 17, 1850),
}
if __name__ == "__main__":
    for n in A[0].split(","): reset(64); JOBS[n](n)

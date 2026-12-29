# Nipa palms at the water's edge, the far bank, and a branch close to the eye.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
name = sys.argv[sys.argv.index("--") + 1]; px, samples = int(sys.argv[-2]), int(sys.argv[-1]); reset(samples)
V, F = [], []
def quadstrip(pts, widths, nrm):
    b = len(V)
    for p, w, n in zip(pts, widths, nrm): V.append(tuple(p - n * w)); V.append(tuple(p + n * w))
    for i in range(len(pts) - 1): F.append((b + 2 * i, b + 2 * i + 1, b + 2 * i + 3, b + 2 * i + 2))
def frond(r, base, az, length, lean, pairs, width, curl=.9):
    """A pinnate palm leaf: arching midrib with drooping leaflets on both sides."""
    out = np.array([math.cos(az), math.sin(az) * .7, 0]); side = np.array([-math.sin(az), math.cos(az), 0]); p = np.array(base, float); n = 20; mid = []
    for i in range(n + 1): f = i / n; a = lean + curl * f ** 1.7; mid.append(p.copy()); p = p + (out * math.sin(a) + np.array([0, 0, math.cos(a)])) * length / n
    mid = np.array(mid); quadstrip(mid, np.linspace(.035, .006, n + 1), [side] * (n + 1))
    for k in range(pairs):
        f = .16 + .83 * k / pairs; i = min(int(f * n), n - 1); q = mid[i] + (mid[i + 1] - mid[i]) * (f * n - i); t = mid[i + 1] - mid[i]; t /= np.linalg.norm(t)
        for s in (-1, 1):
            ll = length * .24 * math.sin(math.pi * min(1, f * .85 + .15)) ** .6 * r.uniform(.8, 1.15); d = side * s * .85 + t * .62 + np.array([0, 0, .25]); d /= np.linalg.norm(d); pts = [q.copy()]; c = q.copy()
            for j in range(5): d = d + np.array([0, 0, -.15 - .05 * j]) + r.normal(0, .02, 3); d /= np.linalg.norm(d); c = c + d * ll / 5; pts.append(c.copy())
            nn = np.cross(d, [0.1, .2, 1.]); nn /= np.linalg.norm(nn) + 1e-9; quadstrip(pts, np.array([.5, 1, .95, .75, .45, .04]) * width, [nn] * 6)
def build(alb=.46, tr=.4, sp=.6):
    me = bpy.data.meshes.new("f"); A = np.array(V, np.float32); Q = np.array(F, np.int32)
    me.vertices.add(len(A)); me.vertices.foreach_set("co", A.ravel()); me.loops.add(len(Q) * 4); me.loops.foreach_set("vertex_index", Q.ravel())
    me.polygons.add(len(Q)); me.polygons.foreach_set("loop_start", np.arange(0, len(Q) * 4, 4, dtype=np.int32)); me.update()
    o = bpy.data.objects.new("f", me); me.materials.append(material("frond", alb, .42, translucency=tr, spec=sp)); bpy.context.collection.objects.link(o); return A
def moon(): world(.035); return [sun((.55, -.72, -.62), 3.2), sun((-.5, -.35, -.8), .35, 20)]
def light(points, r, n, lo, hi, rad=.03):
    return lambda: [point(tuple(points[i] + np.array([0, -.1, 0])), float(r.uniform(lo, hi)), rad) for i in r.integers(0, len(points), n)]
if name.startswith("nipa"):
    a = name.endswith("a"); r = np.random.default_rng(3 if a else 8); H = 4.1 if a else 3.2; w, h = (9.4, 4.6) if a else (6.6, 3.6)
    for k in range(5 if a else 3):
        bx = (k - (2 if a else 1)) * (1.05 if a else .95) + r.normal(0, .2); by = r.normal(0, .5)
        for j in range(r.integers(7, 10)): frond(r, (bx + r.normal(0, .1), by + r.normal(0, .1), -.15), r.random() * 6.28, H * r.uniform(.74, 1.04), r.uniform(.05, .42), 46, .024, r.uniform(.7, 1.25))
    A = build(); up = A[A[:, 2] > h * .3]; pts = [(p[0] / w + .5, p[2] / h + .05, 0) for p in up[r.integers(0, len(up), 60)] if abs(p[0]) < w * .46 and p[2] < h * .9]
    plate(name, w, h, .05, px, (moon, lambda: [area((-3, -8, .7), (0, 0, 1), 1, 700), area((3, -7, .4), (0, 0, .8), 1, 260)], light(up, r, 26, 1, 2.6)), pts)
elif name == "far-bank":
    # A wide belt of crowns and palms seen from afar, thinning out at both ends.
    r = np.random.default_rng(21); w, h = 90.0, 15.0; blobs = []
    for k in range(74):
        x = r.uniform(-41, 41); edge = max(0, 1 - (abs(x) / 42) ** 6); H = r.uniform(3.2, 8.6) * (.55 + .45 * edge) * (1.25 if r.random() < .14 else 1); W = H * r.uniform(.42, .72); y = r.uniform(0, 9)
        lobes = r.integers(7, 13)
        for j in range(lobes):
            g = r.uniform(0, 1); s = H * r.uniform(.13, .27) * (1.15 - .4 * g); c = np.array([x + r.normal(0, W * .42) * (1 - .5 * g), y + r.normal(0, W * .3), H * (.24 + .66 * g)]); m = int(900 * s); u = r.normal(0, 1, (m, 3)); u /= np.linalg.norm(u, axis=1, keepdims=True); q = c + u * r.uniform(.55, 1.12, (m, 1)) * np.array([1.25, 1, .72]) * s; blobs.append(q[q[:, 2] > .1])
        quadstrip([np.array([x, y, -.2]), np.array([x + r.normal(0, .3), y, H * .6])], [.14, .07], [np.array([1., 0, 0])] * 2)
    for k in range(15):  # sugar palms and coconuts stand above the crowns
        x = r.uniform(-38, 38); H = r.uniform(7.5, 12.6); y = r.uniform(1, 8); bend = r.normal(0, .7); c = np.array([x + bend, y, H])
        quadstrip([np.array([x + bend * (i / 8) ** 2, y, H * i / 8]) for i in range(9)], np.linspace(.17, .11, 9), [np.array([1., 0, 0])] * 9)
        for j in range(24): frond(r, c, j * 2.4, r.uniform(2.6, 3.5), r.uniform(.1, 1.75), 22, .045, 1.25)
    P = np.concatenate(blobs); m = len(P); ax = r.normal(0, 1, (m, 3)); ax /= np.linalg.norm(ax, axis=1, keepdims=True); sd = np.cross(ax, r.normal(0, 1, (m, 3))); sd /= np.linalg.norm(sd, axis=1, keepdims=True); S = r.uniform(.07, .16, (m, 1))
    for i in range(m): b = len(V); V.extend((tuple(P[i] - ax[i] * S[i]), tuple(P[i] + sd[i] * S[i] * .6), tuple(P[i] + ax[i] * S[i]), tuple(P[i] - sd[i] * S[i] * .6))); F.append((b, b + 1, b + 2, b + 3))
    A = build(.4, .35, .3); pick = P[r.integers(0, m, 120)]
    plate(name, w, h, .02, px, (moon, lambda: [area((0, -60, 3), (0, 0, 3), 30, 60000)], light(P, r, 60, 8, 22, .1)), [(p[0] / w + .5, p[2] / h + .02, 0) for p in pick if p[2] < h * .9], fade=.16)
elif name == "branch-near":
    # Reaches in from the top right corner and hangs; blurred later as if out of focus.
    r = np.random.default_rng(14); w, h = 3.4, 2.2; tips = []
    def twig(p, d, L, rad, lv):
        n = 12; pts = [p.copy()]; dd = d / np.linalg.norm(d)
        for i in range(n): dd = dd + np.array([0, 0, -.06 - .05 * lv]) + r.normal(0, .06, 3); dd /= np.linalg.norm(dd); p = p + dd * L / n; pts.append(p.copy())
        for ax in (np.array([0, 0, 1.]), np.array([.7, 0, .7])): quadstrip(pts, np.linspace(rad, rad * .25, n + 1), [ax] * (n + 1))
        if lv: tips.extend(pts[2:])
        if lv < 3:
            for k in range([9, 7, 5][lv]): i = r.integers(2, n); twig(pts[i], dd * .7 + r.normal(0, .55, 3) * np.array([1, .4, .8]), L * r.uniform(.36, .58), rad * .45, lv + 1)
    twig(np.array([w / 2 + .25, 0, h * 1.02]), np.array([-1, 0, -.10]), 2.3, .030, 0); twig(np.array([w / 2 + .2, .1, h * .80]), np.array([-1, 0, -.32]), 1.25, .020, 1)
    T = np.array(tips); m = int(len(T) * 2.1); c = T[r.integers(0, len(T), m)] + r.normal(0, .055, (m, 3)); ax = r.normal(0, .6, (m, 3)) + np.array([-.2, 0, -.75]); ax /= np.linalg.norm(ax, axis=1, keepdims=True)
    sd = np.cross(ax, r.normal(0, .4, (m, 3)) + np.array([0, -1., .4])); sd /= np.linalg.norm(sd, axis=1, keepdims=True); S = r.uniform(.034, .058, (m, 1))
    for i in range(m): b = len(V); V.extend(tuple(c[i] + ax[i] * S[i] * a + sd[i] * S[i] * k) for a, k in ((-1, 0), (-.3, .52), (.45, .46), (1.1, 0), (.45, -.46), (-.3, -.52))); F.append((b, b + 1, b + 2, b + 3)); F.append((b, b + 3, b + 4, b + 5))
    build(.5, .45, .5); pts = [(p[0] / w + .5, p[2] / h, 0) for p in T[r.integers(0, len(T), 24)] if 0 < p[2] < h * .95 and p[0] < w * .45]
    plate(name, w, h, 0, px, (moon, lambda: [area((-1.6, -3, -.6), (.6, 0, 1.4), .3, 60)], light(T, r, 14, .15, .45, .02)), pts)

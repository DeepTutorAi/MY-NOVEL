# Lamphu (Sonneratia caseolaris): leaning trunk, spreading limbs, fine drooping twigs, small oval leaves.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def tree(seed, height, lean, spread, droop, density):
    r = np.random.default_rng(seed); V, F, tips = [], [], []
    def tube(pts, rad, sides):
        base = len(V)
        for i, p in enumerate(pts):
            d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; d /= np.linalg.norm(d) + 1e-9
            a = np.cross(d, [0.31, 0.9, 0.2]); a /= np.linalg.norm(a) + 1e-9; b = np.cross(d, a)
            for k in range(sides):
                t = 2 * math.pi * k / sides; V.append(tuple(p + rad[i] * (math.cos(t) * a + math.sin(t) * b)))
        for i in range(len(pts) - 1):
            for k in range(sides): q = base + i * sides; F.append((q + k, q + (k + 1) % sides, q + sides + (k + 1) % sides, q + sides + k))
    def grow(p, d, length, radius, level):
        n = max(4, int(5 + 3 * (3 - level))); pts = [p.copy()]; step = length / n; d = d / np.linalg.norm(d)
        for i in range(n):
            f = (i + 1) / n
            bend = np.array([0, 0, -droop * level * .13 * f if level >= 2 else (.0 if level else .05)]) + r.normal(0, .10 + .05 * level, 3)
            d = d + bend; d /= np.linalg.norm(d); p = p + d * step; pts.append(p.copy())
        tube(pts, np.linspace(radius, radius * (.3 if level == 0 else .14), len(pts)), 9 if level == 0 else 6 if level < 3 else 4)
        if level >= 2: tips.append(np.array(pts[len(pts) // 2 if level == 2 else 0:]))
        if level == 4: return
        kids = [r.integers(8, 10), r.integers(6, 8), r.integers(5, 7), r.integers(4, 6)][level]
        for k in range(kids):
            f = ([.36, .18, .15, .2][level] + (1 - [.36, .18, .15, .2][level]) * (k + r.random() * .8) / kids); f = min(f, .99)
            q = pts[int(f * n)] + (pts[min(int(f * n) + 1, n)] - pts[int(f * n)]) * (f * n % 1)
            az = r.random() * 2 * math.pi + k * 2.4; tilt = [1.12, .85, .8, .9][level] + r.normal(0, .15)
            a = np.cross(d, [.2, .3, .93]); a /= np.linalg.norm(a) + 1e-9; b = np.cross(d, a)
            nd = d * math.cos(tilt) + (a * math.cos(az) + b * math.sin(az)) * math.sin(tilt)
            if level == 0: nd = nd * np.array([spread, .75, .6]) + np.array([0, 0, .16 + .5 * f])
            grow(q, nd, length * ([.86, .56, .52, .5][level]) * r.uniform(.75, 1.2), radius * ([.52, .5, .5, .5][level]), level + 1)
    grow(np.array([0., 0., -.3]), np.array([lean, 0, 1.]), height * .60, height * .026, 0)
    # Leaves along the twigs, facing mostly up and out, a little folded.
    P = np.concatenate([t[1:] for t in tips]); D = np.concatenate([t[1:] - t[:-1] for t in tips]); keep = P[:, 2] > height * .16; P, D = P[keep], D[keep]
    m = int(len(P) * density); idx = r.integers(0, len(P), m); c = P[idx] + r.normal(0, .12, (m, 3)); ax = D[idx] / (np.linalg.norm(D[idx], axis=1, keepdims=True) + 1e-9)
    ax = ax * .5 + r.normal(0, .6, (m, 3)) + np.array([0, 0, -.35]); ax /= np.linalg.norm(ax, axis=1, keepdims=True)
    up = r.normal(0, .55, (m, 3)) + np.array([0, -.15, 1.]); sd = np.cross(ax, up); sd /= np.linalg.norm(sd, axis=1, keepdims=True) + 1e-9
    L = r.uniform(.060, .112, (m, 1)); W = L * r.uniform(.24, .34, (m, 1)); nn = np.cross(sd, ax)
    q = np.stack([c - ax * L * .5, c - ax * L * .1 + sd * W + nn * W * .35, c + ax * L * .28 + sd * W * .8 + nn * W * .3, c + ax * L * .55, c + ax * L * .28 - sd * W * .8 + nn * W * .3, c - ax * L * .1 - sd * W + nn * W * .35], 1).reshape(-1, 3)
    lf = np.arange(m * 6).reshape(m, 6)
    return V, F, q, lf, P

def leaves(Q, LF, mat):
    me = bpy.data.meshes.new("leaves"); n = len(LF)
    me.vertices.add(len(Q)); me.vertices.foreach_set("co", Q.astype(np.float32).ravel())
    me.loops.add(n * 6); me.loops.foreach_set("vertex_index", LF.astype(np.int32).ravel())
    me.polygons.add(n); me.polygons.foreach_set("loop_start", np.arange(0, n * 6, 6, dtype=np.int32)); me.update()
    o = bpy.data.objects.new("leaves", me); me.materials.append(mat); bpy.context.collection.objects.link(o); return o

SPECS = {  # seed, height, lean, spread, droop, density
    "lamphu-a": (11, 10.5, .10, 1.35, 1.1, 21),
    "lamphu-b": (29, 12.0, -.22, 1.15, 1.3, 20),
    "lamphu-c": (47, 8.4, .34, 1.5, 1.0, 21),
}
name = sys.argv[sys.argv.index("--") + 1]; px = int(sys.argv[sys.argv.index("--") + 2]); samples = int(sys.argv[sys.argv.index("--") + 3])
seed, H, lean, spread, droop, dens = SPECS[name]
import time; T0 = time.time()
reset(samples); V, F, Q, LF, P = tree(seed, H, lean, spread, droop, dens)
cx = (np.percentile(P[:, 0], 2) + np.percentile(P[:, 0], 98)) / 2
lo, hi = Q[:, 0].min() - cx, Q[:, 0].max() - cx
w = round(float(2 * max(-lo, hi) + .3), 2); h = round(float(Q[:, 2].max() + .15) / .96, 2)
bark = material("bark", .34, .85, noise=(5, (1, 1, .18), .16, .5)); leaf = material("leaf", .5, .45, translucency=.42, spec=.5)
a = mesh("wood", V, F, bark, True); b = leaves(Q, LF, leaf)
for o in (a, b): o.location.x = -cx
C = P - np.array([cx, 0, 0]); print("T grown", round(time.time() - T0, 1)); print("SIZE", w, h, "leaves", len(LF), "x", C[:, 0].min().round(1), C[:, 0].max().round(1), "z", C[:, 2].max().round(1))
rng = np.random.default_rng(seed + 1); pick = C[rng.integers(0, len(C), 260)]; ground = .04
pts = [((p[0] / w) + .5, p[2] / h + ground, float(np.clip(p[1] / 4, -1, 1))) for p in pick if abs(p[0]) < w * .48 and p[2] < h * .95]
def moon(): world(.035); return [sun((.55, -.72, -.62), 3.2), sun((-.5, -.35, -.8), .35, 20)]
def warm(): return [area((-3.5, -9, .8), (0, 0, H * .45), 1.2, 900), area((4, -8, .5), (0, 0, H * .3), 1.0, 350)]
def inner(): return [point(tuple(p + np.array([0, -.12, 0])), float(rng.uniform(1.2, 3.2)), .03) for p in C[rng.integers(0, len(C), 130)]]
plate(name, w, h, ground, px, (moon, warm, inner), pts)

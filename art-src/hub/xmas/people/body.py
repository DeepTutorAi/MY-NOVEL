# Bodies for the people of the town: plain numpy meshes out of tubes, balls, lathes and boxes, with joints solved from where
# hands and feet have to be. No Blender in here; figures.py turns a finished Body into an object.
import math
import numpy as np

# part: colour of the 3D body (percent, one of a kind, so that a survey can tell it) and the three paints of the small sprites, dark to light
PART = {
    "skin": ((56, 34, 23), "coral peach cream"), "blush": ((60, 29, 21), "mauve coral coral"),
    "red": ((50, 7, 6), "plum red coral"), "white": ((74, 70, 62), "haze mist white"), "teal": ((10, 24, 27), "deep teal aqua"),
    "amber": ((70, 45, 12), "coral amber cream"), "plum": ((15, 6, 14), "night plum mauve"), "boot": ((3, 3, 4), "ink ink night"),
    "coral": ((62, 24, 20), "mauve coral peach"), "mauve": ((30, 11, 19), "plum mauve pinkd"), "pink": ((72, 42, 50), "pinkd pinkm pinkl"),
    "cream": ((72, 60, 38), "peach cream white"), "slate": ((14, 15, 34), "indigo slate peri"), "indigo": ((8, 7, 21), "night indigo slate"),
    "night": ((4, 4, 10), "ink night indigo"), "peri": ((22, 28, 50), "slate peri haze"), "deep": ((3, 10, 17), "night deep teal"),
    "aqua": ((36, 66, 63), "teal aqua white"), "ink": ((2, 2, 3), "ink ink night"), "cat": ((2, 2, 5), "ink ink slate"),
    "wood": ((25, 14, 11), "night plum mauve"), "bread": ((52, 28, 10), "mauve amber cream"), "guitar": ((42, 20, 8), "mauve coral amber"),
    "metal": ((36, 40, 48), "slate haze white"), "flame": ((90, 60, 20), "amber cream white"), "net": ((30, 40, 56), "slate haze haze"),
    "page": ((80, 76, 70), "mist white white"), "fox": ((60, 25, 14), "mauve coral peach"), "bib": ((74, 62, 44), "peach cream cream"),
}
PARTS = list(PART); PI = {p: i for i, p in enumerate(PARTS)}
# limbs: which piece of the body a surface belongs to; the far ones are painted one step darker in side views
TORSO, HEAD, ARM, FARM, LEG, FLEG, HELD, BEARD, HAT, SCARF, SKIRT, PACK, OTHER = range(13)
FAR = (FARM, FLEG)
V = lambda *a: np.array(a, float)
def unit(v): return v / max(1e-9, np.linalg.norm(v))
def rot(axis, deg):
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); m = np.eye(4); i, j = {"x": (1, 2), "y": (2, 0), "z": (0, 1)}[axis]
    m[i, i] = m[j, j] = c; m[i, j] = -s; m[j, i] = s; return m
def move(x=0, y=0, z=0): m = np.eye(4); m[:3, 3] = (x, y, z); return m
def grow(x, y=None, z=None): return np.diag([x, x if y is None else y, x if z is None else z, 1.0])
def pitch(deg): return rot("y", -deg)   # nose up when positive
def lerp(a, b, t): return a + (b - a) * t


class Body:
    """a heap of surfaces; every face knows its part and its limb. x is forward, y is the left-hand side, z is up"""
    def __init__(s, of=None): s.v, s.f, s.p, s.l, s.marks, s.count = (of.v, of.f, of.p, of.l, of.marks, of.count) if of else ([], [], [], [], [], [0]); s.M = of.M.copy() if of else np.eye(4)
    def put(s, P, F, part, limb, paint=None):
        P = np.asarray(P, float); F = np.asarray(F, int); p = np.full(len(F), PI[part])
        if paint: c = P[F].mean(1); p = np.array([PI[x] for x in paint(c, p)]) if callable(paint) else p
        s.v.append(P @ s.M[:3, :3].T + s.M[:3, 3]); s.f.append(F + s.count[0]); s.p.append(p); s.l.append(np.full(len(F), limb)); s.count[0] += len(P)
    def at(s, p): return s.M[:3, :3] @ np.asarray(p, float) + s.M[:3, 3]
    def tube(s, C, R, part, limb, flat=(1, 1), caps=(1, 1), n=12, ref=(0, 1, 0), paint=None):
        """a round body along the points C with radii R; flat squeezes it front to back and side to side"""
        C = np.asarray(C, float); R = np.broadcast_to(np.asarray(R, float), (len(C),)).copy() if np.ndim(R) < 2 else np.asarray(R, float); R = np.stack([R, R], 1) if R.ndim == 1 else R
        T = np.gradient(C, axis=0) if len(C) > 2 else np.repeat((C[-1:] - C[:1]), 2, 0); T = np.array([unit(t) if np.linalg.norm(t) > 1e-9 else V(0, 0, 1) for t in T]); ref = V(*ref); rings = []
        def ring(c, t, r):
            a = ref if abs(ref @ t) < .95 else V(1, 0, 0); v = unit(a - (a @ t) * t); u = np.cross(v, t); q = np.linspace(0, 2 * math.pi, n, endpoint=False)
            return c + np.cos(q)[:, None] * u * r[0] * flat[0] + np.sin(q)[:, None] * v * r[1] * flat[1]
        if caps[0]: rings += [ring(C[0] - T[0] * R[0].mean() * math.sin(a) * caps[0], T[0], R[0] * math.cos(a)) for a in (1.54, 1.15, .75, .35)]
        else: rings += [ring(C[0], T[0], R[0] * .02)]
        rings += [ring(c, t, r) for c, t, r in zip(C, T, R)]
        if caps[1]: rings += [ring(C[-1] + T[-1] * R[-1].mean() * math.sin(a) * caps[1], T[-1], R[-1] * math.cos(a)) for a in (.35, .75, 1.15, 1.54)]
        else: rings += [ring(C[-1], T[-1], R[-1] * .02)]
        P = np.concatenate(rings); F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(rings) - 1) for j in range(n)]; s.put(P, F, part, limb, paint)
    def bone(s, a, b, r0, r1, part, limb, **k): s.tube([a, lerp(V(*a), V(*b), .5), b], [r0, (r0 + r1) / 2, r1], part, limb, **k)
    def ball(s, c, r, part, limb, keep=None, n=18, m=12, paint=None):
        """an egg; keep(x, y, z on the unit ball) leaves out what is not wanted, such as the face in a head of hair"""
        r = np.broadcast_to(np.asarray(r, float), (3,)); A = np.linspace(-math.pi / 2 + .02, math.pi / 2 - .02, m); Q = np.linspace(0, 2 * math.pi, n, endpoint=False)
        U = np.array([(math.cos(a) * math.cos(q), math.cos(a) * math.sin(q), math.sin(a)) for a in A for q in Q]); F = np.array([(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)])
        if keep: c0 = U[F].mean(1); F = F[np.array([bool(keep(*q)) for q in c0])]
        s.put(U * r + np.asarray(c, float), F, part, limb, paint)
    def lathe(s, prof, M, part, limb, n=16, paint=None):
        q = np.linspace(0, 2 * math.pi, n, endpoint=False); P = np.concatenate([np.stack([r * np.cos(q), r * np.sin(q), np.full(n, z)], 1) for r, z in prof]); P = P @ M[:3, :3].T + M[:3, 3]
        s.put(P, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)], part, limb, paint)
    def box(s, size, M, part, limb):
        x, y, z = (k / 2 for k in size); P, F = [], []
        for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
            for g in (-1, 1):
                k = len(P)
                for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))[::g]: q = [0, 0, 0]; q[a], q[b], q[c] = i, j, g; P.append((q[0] * x, q[1] * y, q[2] * z))
                F.append((k, k + 1, k + 2, k + 3))
        s.put(np.array(P) @ M[:3, :3].T + M[:3, 3], F, part, limb)
    def dot(s, p, paint, on=None, size=1, slack=.07): s.marks.append(dict(k="dot", p=s.at(p), paint=paint, on=on, size=size, slack=slack))
    def line(s, a, b, paint, slack=.03, r=.014, part="wood", limb=HELD, fine=None):
        """a thin thing: one pixel wide in the small sprites, a real stick when seen close"""
        s.marks.append(dict(k="line", a=s.at(a), b=s.at(b), paint=paint, slack=slack, r=r, part=part, limb=limb))


def reach(a, b, l1, l2, hint):
    """the joint between two bones that go from a towards b, bent to the side of hint -> joint, end, how much was missing"""
    d = b - a; L = np.linalg.norm(d); m = min(L, (l1 + l2) * .9995); u = unit(d); e = a + u * m; x = (l1 * l1 - l2 * l2 + m * m) / (2 * max(m, 1e-6)); h = math.sqrt(max(0, l1 * l1 - x * x)); hint = V(*hint); q = hint - (hint @ u) * u
    return a + u * x + unit(q) * h, e, L - m

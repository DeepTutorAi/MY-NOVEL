# Under the bridge: a dry arch by the river, a man asleep beside a burning drum, his dog, his cart; the town beyond.
import sys; sys.argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from px import *
SPP = int(sys.argv[0]) if sys.argv else 256; W, H, F, HOR = 512, 307, 442, 173
start(); bpy.context.scene.cycles.device = "CPU"; bpy.context.scene.render.use_persistent_data = True; lib.world((.16, .27, .62), 1.0); r = np.random.default_rng(5); LG = LIGHTS + ["lamp"]
room, cast, near, man, dogc = coll("room"), coll("cast"), coll("near"), coll("man"), coll("dog"); cartc, guitarc, packc, kettlec, bootsc = (coll(n) for n in ("cart", "guitar", "pack", "kettle", "boots"))
MAKE.update({"vault": lambda n: m_course(n, .62, .26, .024, (.2, .16, .15)), "wall": lambda n: m_course(n, .42, .19, .022, (.3, .16, .12)), "slab": lambda n: m_course(n, 1.5, 1.15, .028, (.15, .14, .14)),
    "chalk": lambda n: m_decal(n, "chalk.png", (.80, .82, .84)), "patches": lambda n: m_picture(n, "patches.png"), "ticking": lambda n: m_picture(n, "ticking.png"), "ember": lambda n: m_glow(n, 6), "bulb": lambda n: m_glow(n, 2.1), "lampglass": lambda n: m_glow(n, 5)})
noise2 = lambda x, y, k=1.0: math.sin(x * 2.1 * k + 1.3) * math.cos(y * 1.7 * k + .4) * .5 + math.sin(x * 4.7 * k + y * 3.1 * k) * .3

# ---- the arch
mb = MB(); HW, SP, RISE, Y0, Y1 = 4.2, 1.35, 2.15, -9.6, 3.2; prof = [(-HW, 0), (-HW, .45), (-HW, .9)] + [(-HW * math.cos(a), SP + RISE * math.sin(a)) for a in np.linspace(0, math.pi, 57)] + [(HW, .9), (HW, .45), (HW, 0)]
s = np.concatenate([[0], np.cumsum([math.dist(prof[i], prof[i + 1]) for i in range(len(prof) - 1)])]); ys = np.linspace(Y0, Y1, 40); v, g = [], []
for y in ys:
    for i, (x, z) in enumerate(prof): k = .02 * noise2(s[i], y, 1.6); v.append((x * (1 - k * .5), y, z * (1 - k * .5))); g.append((y, s[i], 0))
n = len(prof); mb.add(v, [[j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i] for j in range(len(ys) - 1) for i in range(n - 1)], "vault", (1, 1, 1), None, g)
# the rim of the arch: cut stones, seen from inside as a thick edge
for i in range(3, n - 4, 3):
    x, z = (prof[i][0] + prof[i + 3][0]) / 2, (prof[i][1] + prof[i + 3][1]) / 2; a = math.degrees(math.atan2(prof[i + 3][1] - prof[i][1], prof[i + 3][0] - prof[i][0])); L = math.dist(prof[i], prof[i + 3]); mb.box(L * .97, .55, .2, T(x, Y1 - .12, z) @ Ry(-a) @ T(0, 0, -.17), "flat", (.19, .175, .185), .02, tint=.22)
mb.obj("arch", room)
# ---- ground, snow at the mouth, the bank
mb = MB(); f = lambda u, v: ((u - .5) * 8.6, Y0 + v * 13.4, .012 * noise2(u * 9, v * 14)); nu, nv = 60, 90; P = [f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; mb.add(P, [[j * 61 + i, j * 61 + i + 1, (j + 1) * 61 + i + 1, (j + 1) * 61 + i] for j in range(nv) for i in range(nu)], "slab", (1, 1, 1), None, [(p[0] * .97 + p[1] * .2, p[1] * .97 - p[0] * .2, 0) for p in P]); mb.obj("ground", room)
steps = [(1.55 + .16 * (k % 2) - .11 * k, 5.6 - .44 * k) for k in range(9)]
def snowh(x, y):
    e = 1.95 + .55 * math.sin(x * 1.25 + .7) + .22 * math.sin(x * 3.3); h = max(0, min(1, (y - e) / 1.5)); h = h * h * (3 - 2 * h) * .24 - (.05 if y < e else 0); h += max(0, (abs(x) - 2.6)) * .32 * max(0, min(1, (y - 1.7) / 1.2)); h += .035 * noise2(x, y, 1.5) * (1 if y > e else 0); h -= max(0, y - 5.7) ** 1.5 * .55
    for a, b in steps: d = math.hypot((x - a) / .1, (y - b) / .17); h -= .085 * max(0, 1 - d * d) if d < 1 and y > e + .2 else 0
    return h
mb = MB(); mb.surf(lambda u, v: ((u - .5) * 17, 1.2 + v * 7.2, snowh((u - .5) * 17, 1.2 + v * 7.2)), 240, 130, None, "snow", (1, 1, 1)); mb.obj("snow", room)
mb = MB()
for i, x in enumerate(np.arange(-5.6, 6.2, 1.38)):
    z = snowh(x, 5.25); mb.box(.2, .2, .62, T(x, 5.25, z - .1) @ Rz(r.uniform(-9, 9)) @ Rx(r.uniform(-4, 4)), "flat", (.12, .125, .145), .02); mb.lathe([(.14, 0), (.15, .04), (.11, .11), (.0, .14)], T(x, 5.25, z + .5), "snow", (1, 1, 1), 12)
    if i: mb.tube([(x - 1.38 * (1 - t), 5.25, z + .40 - .20 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 12)], .026, None, "flat", (.07, .07, .085), 6)
mb.obj("rail", room)
# a street lamp on the bank
LX, LY = 2.62, 6.2; lz = snowh(LX, LY); mb = MB(); mb.lathe([(.13, 0), (.13, .22), (.07, .3), (.05, .5), (.042, 2.75), (.075, 2.8), (.075, 2.86), (.03, 2.9)], T(LX, LY, lz), "flat", (.045, .05, .065), 10); mb.lathe([(.23, 0), (.25, .03), (.05, .2), (.0, .28)], T(LX, LY, lz + 3.33), "flat", (.04, .045, .06), 6)
for a in range(6): mb.tube([(LX + .11 * math.cos(a * math.pi / 3), LY + .11 * math.sin(a * math.pi / 3), lz + 2.9), (LX + .2 * math.cos(a * math.pi / 3), LY + .2 * math.sin(a * math.pi / 3), lz + 3.34)], .014, None, "flat", (.04, .045, .06), 5)
mb.lathe([(.26, 0), (.2, .07), (.06, .22), (.0, .3)], T(LX, LY, lz + 3.36), "snow", (1, 1, 1), 10); mb.obj("post", room)
mb = MB(); mb.lathe([(.07, 0), (.12, .2), (.13, .36), (.0, .4)], T(LX, LY, lz + 2.93), "lampglass", (1, .74, .36), 10); mb.obj("lampglass", room)[0].lightgroup = "lamp"; lamp("POINT", (LX, LY, lz + 3.05), 230, (1, .70, .34), "lamp", .12)

# ---- the old partition with the chalk tree
mb = MB(); top = [(-4.3, 2.55), (-3.75, 2.55), (-3.75, 2.36), (-3.35, 2.36), (-3.35, 2.23), (-2.85, 2.23), (-2.85, 2.02), (-2.5, 2.02), (-2.5, 1.83), (-2.22, 1.83)]
for (x0, z0), (x1, z1) in zip(top[::2], top[1::2]):
    v = [(x0, 1.2, 0), (x1, 1.2, 0), (x1, 1.2, z0), (x0, 1.2, z0), (x0, 1.62, 0), (x1, 1.62, 0), (x1, 1.62, z0), (x0, 1.62, z0)]; mb.add(v, [[0, 1, 2, 3], [3, 2, 6, 7], [1, 5, 6, 2], [4, 0, 3, 7]], "wall", (1, 1, 1), None, [(p[0] + p[1], p[2], 0) for p in v])
mb.obj("partition", room); mb = MB(); q = [(-3.62, 1.19, .42), (-2.66, 1.19, .42), (-2.66, 1.19, 1.79), (-3.62, 1.19, 1.79)]; pass
mb = MB()
# two socks drying by the fire
for x, c, c2 in ((-2.62, (.50, .07, .06), (.74, .70, .62)), (-2.36, (.10, .27, .20), (.70, .52, .20))):
    mb.tube([(x, 1.12, 1.46), (x, 1.11, 1.27), (x, 1.10, 1.19)], [.066, .066, .070], None, "flat", c, 12, flat=(1, .5)); mb.tube([(x - .035, 1.09, 1.165), (x + .05, 1.09, 1.145), (x + .125, 1.09, 1.14), (x + .165, 1.09, 1.145)], [.058, .064, .058, .03], None, "flat", c, 12, flat=(.6, 1)); mb.lathe([(.0, -.05), (.05, 0), (.0, .05)], T(x - .04, 1.075, 1.16), "flat", c2, 10); mb.tube([(x, 1.12, 1.51), (x, 1.12, 1.425)], .078, None, "flat", c2, 12, flat=(1, .55)); mb.tube([(x, 1.15, 1.60), (x, 1.12, 1.50)], .012, None, "flat", (.5, .45, .35), 5)
mb.tube([(-2.72, 1.17, 1.60), (-2.46, 1.15, 1.575), (-2.22, 1.17, 1.60)], .011, None, "flat", (.45, .40, .30), 5)
# on the ledge: a jar with a candle end, a little fir twig in a tin
mb.lathe([(.055, 0), (.06, .02), (.055, .12), (.0, .13)], T(-2.70, 1.4, 2.02), "steel", (.30, .33, .36), 10)
for k in range(9): a = k * 2.4; h = .12 + k * .042; L = .17 * (1 - k / 10); mb.tube([(-3.12, 1.38, 2.23 + h), (-3.12 + math.cos(a) * L, 1.38 + math.sin(a) * L * .7, 2.23 + h - .035)], [.03, .012], None, "flat", (.05, .16, .10), 5)
mb.tube([(-3.12, 1.38, 2.23), (-3.12, 1.38, 2.75)], .014, None, "flat", (.10, .07, .05), 5); mb.lathe([(.07, 0), (.075, .1), (.0, .1)], T(-3.12, 1.38, 2.23), "steel", (.55, .12, .08), 10); mb.lathe([(.0, 0), (.03, .03), (.0, .07)], T(-3.12, 1.38, 2.74), "flat", (.95, .72, .18), 6); mb.obj("ledge", room)

# ---- the string of lights, half of it still working
def hang(a, b, sag, n): return [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t)) for t in np.linspace(0, 1, n)]
line = hang((-2.35, 1.25, 1.95), (.15, 1.5, 3.02), .20, 24) + hang((.15, 1.5, 3.02), (3.42, 1.5, 2.12), .34, 30)[1:]; mb = MB(); mb.tube(line, .011, None, "flat", (.04, .06, .05), 5); mb.tube([(.15, 1.5, 3.02), (.15, 1.5, 3.55)], .014, None, "steel", (.2, .2, .22), 5); mb.tube([(3.42, 1.5, 0), (3.42, 1.5, 2.2)], .035, None, "wood", (.16, .10, .07), 7); mb.obj("wire", room)
cols = [(1, .13, .06), (1, .62, .10), (.10, .85, .25), (.16, .42, 1.0)]; a, b, off = MB(), MB(), MB()
for k, i in enumerate(range(1, len(line) - 1, 2)):
    p = line[i]; dead = k in (4, 5, 11, 17, 21); m = off if dead else (a if k % 2 else b); m.lathe([(.0, -.085), (.036, -.055), (.032, -.012), (.0, 0)], T(*p), "flat" if dead else "bulb", (.12, .13, .14) if dead else cols[k % 4], 8)
a.obj("bulbsa", room)[0].lightgroup = "fairya"; b.obj("bulbsb", room)[0].lightgroup = "fairyb"; off.obj("bulbsoff", room)

# ---- the drum
BX, BY = -1.60, -.12; mb = MB(); mb.lathe([(.285, 0), (.29, .02), (.29, .27), (.305, .29), (.305, .32), (.29, .34), (.29, .57), (.305, .59), (.305, .62), (.29, .64), (.29, .86), (.305, .875), (.305, .90), (.275, .90), (.27, .80), (.0, .80)], T(BX, BY, 0), "rust", (.17, .125, .115), 40); mb.obj("drum", cast)
mb = MB()
for a, z, q in ((-64, .15, .030), (-38, .13, .036), (-12, .17, .034), (14, .12, .036), (40, .16, .032), (62, .13, .028), (-50, .42, .024), (-22, .45, .028), (6, .42, .026), (31, .46, .024)): t = math.radians(a - 90); mb.lathe([(q, 0), (q, .012), (0, .013)], T(BX + .286 * math.cos(t), BY + .286 * math.sin(t), z) @ Rz(a) @ Rx(90), "ember", (1, .33, .05), 9)
mb.lathe([(.268, 0), (.2, .03), (.0, .05)], T(BX, BY, .80), "ember", (1, .30, .04), 20); mb.obj("embers", cast)[0].lightgroup = "fire1"
mb = MB()
for x, y, z, a, t, L in ((-.10, 0, .78, 24, 14, .30), (.10, .04, .78, -32, -18, .28), (.02, -.08, .78, 6, 22, .26)): mb.box(.06, .05, L, T(BX + x, BY + y, z) @ Rz(a) @ Ry(t), "wood", (.09, .055, .04), .006)
mb.obj("logs", cast)
for g, p, w in (("fire1", (BX - .13, BY - .02, 1.02), 74), ("fire2", (BX + .12, BY - .06, 1.10), 74), ("fire3", (BX, BY, 1.36), 62)): lamp("POINT", p, w, (1, .42, .11), g, .10)
# ---- wood to burn, kettle, boots
mb = MB()
for k, (x, y, z, a, t) in enumerate(((-2.62, -.42, .0, 8, 0), (-2.50, -.30, .0, -14, 0), (-2.58, -.36, .09, 30, 0), (-2.40, -.52, .05, 62, 10), (-2.72, -.24, .10, -40, 6), (-2.52, -.40, .17, 4, 0))): mb.box(.82 - .05 * k, .13, .085, T(x, y, z) @ Rz(a) @ Ry(t), "wood", ((.25, .16, .10), (.19, .125, .085), (.30, .21, .135))[k % 3], .008, tint=.3)
mb.obj("firewood", cast); mb = MB()
for x in (-.98, -.70): mb.box(.22, .11, .075, T(x - .02, -.78, 0), "flat", (.30, .13, .09), .008)
mb.lathe([(.10, 0), (.125, .03), (.13, .1), (.10, .17), (.045, .2), (.045, .215), (.0, .235)], T(-.86, -.78, .075), "steel", (.23, .24, .27), 18); mb.tube([(-.75, -.78, .15), (-.68, -.78, .20), (-.65, -.78, .25)], [.024, .017, .013], None, "steel", (.23, .24, .27), 7); mb.tube([(-.86 + .115 * math.cos(q), -.78, .235 + .115 * math.sin(q)) for q in np.linspace(.15, math.pi - .15, 9)], .013, None, "steel", (.10, .09, .09), 6); mb.obj("kettle", kettlec)
for k, (x, y, a) in enumerate(((-2.02, -.66, 12), (-1.80, -.74, -8))): blob(f"boot{k}", [((0, 0, .06), (.17, 0, .05), .062, .055), ((0, 0, .06), (-.005, 0, .25), .062, .066)], .014, 4, (.17, .095, .055), "flat", bootsc).matrix_world = T(x, y, 0) @ Rz(a - 40)
# ---- the bed
mb = MB(); mb.box(2.35, 1.12, .02, T(.36, .02, .004) @ Rz(2.5), "flat", (.34, .235, .145), .002); v = MB(); mb.obj("card", cast)
mb = MB(); mx, my, mh = 1.92, .80, .14; mb.box(mx, my, mh, T(.33, .08, .024) @ Rz(-1), "ticking", (1, 1, 1), .045); o = mb.obj("mattress", cast)[0]
gg = np.array([((q.co.x + .7) / 1.95, (q.co.z) / .17, 0) for q in o.data.vertices], np.float32); o.data.attributes["g"].data.foreach_set("vector", gg.ravel())
pack = blob("pack", [((-.90, .06, .28), (-.50, .06, .27), .125, .135), ((-.86, .16, .27), (-.54, .16, .26), .11, .12), ((-.70, -.10, .24), (-.60, -.10, .24), .07, .07)], .018, 5, (.13, .165, .10), "flat", packc)
# the sleeper's body, only there to give the blanket its shape
bodyc = coll("hidden"); body = blob("body", [((-.34, .06, .32), (.32, .10, .30), .175, .165), ((.32, .10, .30), (.70, -.20, .27), .13, .095), ((.70, -.20, .27), (1.02, .10, .23), .09, .06), ((-.26, .10, .44), (-.10, -.12, .33), .07, .06), ((1.02, .10, .24), (1.14, .02, .24), .06, .05)], .022, 5, (.2, .2, .2), "flat", bodyc)
floor = MB(); floor.box(5, 3, .05, T(.3, 0, -.05), "flat", (1, 1, 1)); fl = floor.obj("fl", bodyc)[0]
from mathutils.bvhtree import BVHTree
def blanket(k):
    """k: how full the chest is, 0..1"""
    b = blob(f"body{k}", [((-.40, .06, .33 + .012 * k), (.30, .10, .31), .185 + .024 * k, .172 + .006 * k), ((.30, .10, .31), (.70, -.16, .28), .135, .10), ((.70, -.16, .28), (1.04, .10, .235), .095, .066), ((1.04, .10, .24), (1.15, .03, .25), .066, .055)], .03, 5, (.2, .2, .2), "flat", bodyc)
    t = BVHTree.FromObject(b, bpy.context.evaluated_depsgraph_get()); nx, ny = 150, 110; X = np.linspace(-.47, 1.30, nx + 1); Y = np.linspace(-.66, .60, ny + 1); Z = np.zeros((ny + 1, nx + 1))
    for j, y in enumerate(Y):
        for i, x in enumerate(X): q = t.ray_cast(Vector((x, y, 2)), Vector((0, 0, -1))); Z[j, i] = q[0].z if q[0] else (.165 if abs(x - .33) < .98 and abs(y - .08) < .42 else .0)
    base = Z.copy(); bpy.data.objects.remove(b)
    for _ in range(34): P = np.pad(Z, 1, mode="edge"); Z = np.maximum(base, (P[:-2, 1:-1] + P[2:, 1:-1] + P[1:-1, :-2] + P[1:-1, 2:]) / 4 - .0011)
    gx, gy = np.gradient(Z, X, axis=1), np.gradient(Z, Y, axis=0); slope = np.clip(np.hypot(gx, gy) / 2.2, 0, 1); XX, YY = np.meshgrid(X, Y); fold = np.sin(XX * 31 + 2.1 * np.sin(YY * 5) + 1.7 * np.sin(XX * 6.5)) * .5 + np.sin(XX * 17 - YY * 9 + 1) * .5
    Z += .017 * fold * (.35 + slope) * np.clip(Z / .12, 0, 1) + .010; hem = .035 * np.sin(XX * 9 + 1) + .02 * np.sin(XX * 23); mb = MB(); P, g = [], []
    for j in range(ny + 1):
        for i in range(nx + 1): e = (1 - j / ny) ** 3; P.append((X[i], Y[j] + hem[j, i] * e + .022 * fold[j, i] * slope[j, i], Z[j, i])); g.append((i / nx, j / ny * .86, 0))
    mb.add(P, [[j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i] for j in range(ny) for i in range(nx)], "patches", (1, 1, 1), None, g); o2 = mb.obj(f"blanket{k}", man)[0]; m = o2.modifiers.new("t", "SOLIDIFY"); m.thickness = .02; m.offset = 1; return o2
blankets = [blanket(k) for k in (0, .5, 1)]
# ---- the dog: lying by the sleeper's feet, head up, watching the fire
def dog(name, tail=0.0, ear=0.0, head=0.0):
    ox, oy = 1.62, -.30; p = lambda x, y, z: (ox + x, oy + y, z); hx, hz = -.30, .43 + head; fawn, dark, pale = (.42, .235, .11), (.17, .085, .045), (.72, .60, .45)
    parts = [(p(.26, .02, .155), p(-.06, .0, .17), .150, .140), (p(-.06, 0, .17), p(-.20, 0, .215), .135, .115), (p(-.18, 0, .22), p(hx + .03, 0, hz - .06), .098, .072), (p(hx + .02, 0, hz), p(hx - .015, 0, hz), .088, .082), (p(hx - .05, 0, hz - .02), p(hx - .155, 0, hz - .035), .056, .040), (p(-.10, -.10, .05), p(-.40, -.12, .035), .046, .036), (p(-.10, .08, .05), p(-.36, .09, .035), .046, .036), (p(.24, -.12, .10), p(.12, -.17, .045), .095, .05), (p(.12, -.17, .045), p(-.02, -.18, .035), .045, .035), (p(.38, .02, .10), p(.52, -.06, .10 + .22 * tail), .042, .038), (p(.52, -.06, .10 + .22 * tail), p(.56, -.14, .16 + .34 * tail), .038, .022)]
    def paint(v, c):
        c = c.copy(); x, z = v[:, 0] - ox, v[:, 2]; c[(x > -.12) & (z > .23) & (x < .4)] = dark; c[(x < hx - .045) & (z > .3)] = pale; c[(x < -.10) & (z > .12) & (z < .33) & (x < -.155)] = pale; c[(x < -.27) & (z < .1)] = pale; c[(x < hx + .06) & (z > hz + .03)] = (.30, .16, .075); c[(x > .53)] = pale; return c
    a = blob(name, parts, .013, 5, fawn, "fur", dogc, paint); mb = MB()
    for y, t in ((-.052, ear), (.05, 0)): mb.lathe([(.040, 0), (.032, .04), (.014, .085), (.0, .105)], T(*p(hx + .035, y, hz + .055)) @ Ry(16 - 44 * t) @ Rx(-y * 260), "fur", dark, 8)
    mb.lathe([(.0, -.022), (.022, 0), (.0, .022)], T(*p(hx - .192, 0, hz - .018)), "flat", (.025, .02, .025), 8); mb.lathe([(.0, -.013), (.013, 0), (.0, .013)], T(*p(hx - .048, -.066, hz + .022)), "flat", (.02, .015, .015), 7); mb.tube([p(-.215 + .02 * math.sin(q), .098 * math.cos(q), .285 + .098 * math.sin(q) * .9) for q in np.linspace(0, 2 * math.pi, 18, endpoint=False)], .024, None, "flat", (.55, .06, .05), 6, closed=True); mb.tube([p(-.275, -.075, .275), p(-.29, -.10, .20)], [.03, .018], None, "flat", (.55, .06, .05), 5, flat=(1, .5)); b = mb.obj(name + "bits", dogc); return [a] + b
dogs = [dog("dog0"), dog("dog1", 1.0, 0, .004), dog("dog2", .25, 1.0, .012)]
# ---- the sleeper: head on the pack, face to the fire
hx, hy, hz = -.69, -.02, .53; h = lambda x, y, z: (hx + x * 1.18, hy + y * 1.18, hz + z * 1.18)
def face(v, c):
    c = c.copy(); d = np.linalg.norm(v - np.array(h(.02, -.14, .0)), axis=1); c[d < .07] = (.60, .29, .21); return c
blob("head", [(h(-.03, 0, 0), h(.05, -.015, 0), .150, .140), (h(.020, -.125, .0), h(.045, -.152, .0), .032, .037), (h(-.02, -.10, .05), h(-.02, -.10, -.05), .035, .035)], .012, 4, (.56, .335, .235), "flat", man, face)
blob("beard", [(h(.125, -.070, .01), h(.20, -.085, -.02), .105, .085), (h(.20, -.09, -.02), h(.29, -.10, -.05), .072, .035), (h(.085, -.120, .045), h(.10, -.110, .085), .042, .03), (h(.085, -.120, -.04), h(.10, -.110, -.085), .042, .03), (h(.03, -.06, .118), h(.11, -.05, .10), .03, .055), (h(.04, -.04, -.11), h(.12, -.05, -.09), .03, .055)], .013, 3, (.66, .655, .665), "fur", man)
mb = MB()
for z in (.05, -.045): mb.tube([h(-.022, -.128, z + .020), h(-.016, -.137, z), h(-.022, -.128, z - .018)], .0085, None, "flat", (.06, .035, .03), 5); mb.tube([h(-.060, -.118, z + .026), h(-.055, -.130, z - .012)], .014, None, "flat", (.70, .69, .69), 5)
mb.obj("eyes", man); ax = Matrix.Translation(h(-.085, .0, 0)) @ Ry(-84) @ S(1.18); mb = MB(); mb.lathe([(.150, -.03), (.158, .0), (.156, .035), (.146, .045)], ax, "flat", (.58, .545, .49), 26); mb.lathe([(.143, .03), (.140, .08), (.118, .15), (.075, .205), (.03, .23), (.0, .235)], ax, "flat", (.46, .055, .05), 26); mb.lathe([(.0, -.045), (.032, -.03), (.045, 0), (.032, .03), (.0, .045)], ax @ T(-.01, 0, .262), "fur", (.62, .585, .53), 12); mb.obj("beanie", man)
blob("arm", [((-.12, -.20, .33), (-.30, -.30, .245), .066, .055)], .014, 4, (.11, .15, .12), "flat", man); blob("hand", [((-.33, -.315, .24), (-.40, -.33, .245), .044, .036), ((-.40, -.33, .25), (-.44, -.31, .262), .022, .016)], .010, 3, (.54, .32, .225), "flat", man)
blob("scarf", [((-.44, .02, .40), (-.42, -.16, .40), .075, .07), ((-.42, -.16, .40), (-.36, -.22, .31), .06, .045)], .014, 4, (.24, .27, .36), "flat", man)
# ---- the cart and what it carries
CX, CY = 2.78, .78; mb = MB()
for y in (-.36, .36):
    c = (CX - .30, CY + y, .40); mb.tube([(c[0] + .38 * math.cos(q), c[1], c[2] + .38 * math.sin(q)) for q in np.linspace(0, 2 * math.pi, 40, endpoint=False)], .030, None, "wood", (.20, .115, .07), 7, closed=True); mb.lathe([(.07, -.05), (.07, .05)], T(*c) @ Rx(90), "steel", (.2, .19, .2), 12)
    for k in range(8): q = k * math.pi / 4 + .2; mb.tube([c, (c[0] + .37 * math.cos(q), c[1], c[2] + .37 * math.sin(q))], .019, None, "wood", (.24, .14, .085), 5)
for z in (.46, .60, .74): mb.box(1.30, .035, .125, T(CX, CY - .31, z), "wood", (.27, .165, .10), .006, tint=.28); mb.box(1.30, .035, .125, T(CX, CY + .31, z), "wood", (.2, .12, .08), .006)
for x in (-.65, .65): mb.box(.035, .62, .40, T(CX + x, CY, .46), "wood", (.23, .14, .09), .006)
for x in (-.60, 0, .60): mb.box(.055, .045, .46, T(CX + x, CY - .338, .43), "wood", (.16, .095, .06), .006)
mb.box(1.3, .6, .04, T(CX, CY, .45), "wood", (.2, .12, .08)); mb.box(.05, .05, .44, T(CX + .52, CY - .2, 0), "wood", (.16, .1, .065)); mb.tube([(CX + .6, CY - .26, .56), (CX + 1.1, CY - .28, .80)], .028, None, "wood", (.22, .13, .08), 6)
mb.tube([(CX - .22, CY - .05, .98), (CX + .34, CY - .10, 1.0)], .115, None, "flat", (.10, .24, .27), 14); [mb.tube([(CX + x + .115 * 0, CY - .06 + .118 * math.cos(q), .985 + .118 * math.sin(q)) for q in np.linspace(0, 2 * math.pi, 16, endpoint=False)], .014, None, "flat", (.35, .25, .14), 5, closed=True) for x in (-.10, .22)]; mb.obj("cart", cartc)
blob("sack", [((CX - .33, CY + .02, .98), (CX - .30, CY + .02, 1.08), .25, .23), ((CX - .30, CY + .02, 1.12), (CX - .27, CY + .02, 1.36), .16, .06), ((CX - .27, CY + .02, 1.38), (CX - .22, CY + .02, 1.47), .055, .085)], .018, 5, (.40, .065, .05), "flat", cartc); mb = MB(); mb.tube([(CX - .272 + .078 * math.cos(q), CY + .02 + .078 * math.sin(q), 1.375) for q in np.linspace(0, 2 * math.pi, 16, endpoint=False)], .018, None, "flat", (.62, .46, .20), 6, closed=True)
mb.obj("rope", cartc); mb = MB()
# a guitar leaning on the wheel
G = T(3.24, .16, .02) @ Ry(-11) @ Rx(-12); mb.lathe([(.0, 0), (.17, .0), (.185, .02), (.185, .085), (.17, .10), (.0, .10)], G @ T(0, .05, .19) @ S(1, 1, .92) @ Rx(90), "wood", (.42, .20, .075), 28); mb.lathe([(.0, 0), (.13, .0), (.142, .02), (.142, .085), (.13, .10), (.0, .10)], G @ T(0, .05, .43) @ Rx(90), "wood", (.42, .20, .075), 26); mb.lathe([(.055, 0), (.055, .012), (0, .013)], G @ T(0, -.052, .36) @ Rx(90), "flat", (.03, .02, .02), 14); mb.box(.052, .035, .58, G @ T(0, -.035, .52), "wood", (.12, .07, .045), .005); mb.box(.082, .03, .15, G @ T(0, -.03, 1.08), "wood", (.09, .05, .035), .005); mb.box(.10, .02, .03, G @ T(0, -.055, .17), "wood", (.08, .045, .03), .004); mb.obj("guitar", guitarc)

# ---- close to the eye: broken bricks, a pipe, dry weeds
mb = MB(); rr = np.random.default_rng(12)
for side in (-1, 1):
    for k in range(16): x = side * rr.uniform(1.30, 2.25); y = -4.6 + rr.uniform(-.5, .4); mb.box(.24, .115, .075, T(x, y, max(0, rr.normal(.05, .06))) @ Rz(rr.uniform(0, 180)) @ Rx(rr.uniform(-28, 28)), "flat", ((.23, .10, .075), (.17, .085, .07), (.20, .19, .19))[k % 3], .008, tint=.3)
    for k in range(26): x = side * rr.uniform(1.25, 2.3); y = -4.4 + rr.uniform(-.4, .3); L = rr.uniform(.22, .62); b = rr.normal(0, .12); mb.tube([(x, y, 0), (x + b * .4, y, L * .55), (x + b, y, L)], [.011, .009, .006], None, "flat", (.26, .19, .10), 4)
mb.obj("rubble", near)

lamp("SUN", (9, 16, 11), 2.6, (.52, .68, 1), "moon", .012, target=(0, 1.0, 0)); camera(F, W, H, HOR, (0, -8.2, 1.15))

# ================ the hours he is awake: people as soft bodies, as the sleeper is
# A person stands in a frame of its own: +x is where they look, +y their left, z up; `turn` 180 looks to the left of the picture.
A3 = lambda *p: np.array(p, float); mix = lambda a, b, t: a + (b - a) * t
TEAL, PLUM, BOOT, SKIN, SKIN2, BEARD, REDCAP = (.11, .15, .12), (.15, .06, .14), (.03, .03, .04), (.56, .335, .235), (.54, .32, .225), (.66, .655, .665), (.46, .055, .05)
NAVY, NIGHT, MAUVE, GOLD, WHITE, CORAL, PALE, TIN = (.08, .07, .21), (.05, .05, .06), (.30, .11, .19), (.62, .46, .20), (.74, .70, .62), (.62, .24, .20), (.72, .60, .45), (.36, .40, .48)
def joint(a, b, l1, l2, hint):
    """the elbow or knee between a and b, bent towards hint; b is drawn in when it is out of reach"""
    a, b, d = A3(*a), A3(*b), A3(*b) - A3(*a); n = min(np.linalg.norm(d), (l1 + l2) * .985); d /= np.linalg.norm(d); b = a + d * n; h = A3(*hint); h = h - d * (h @ d); h /= np.linalg.norm(h); x = (l1 * l1 - l2 * l2 + n * n) / (2 * n); return a + d * x + h * math.sqrt(max(0, l1 * l1 - x * x)), b
class One:
    def __init__(s, name, x, y, turn, c, z=0): s.n, s.c, s.M = name, c, np.array(T(x, y, z) @ Rz(turn)); s.k = 0
    def w(s, p): return tuple(s.M[:3, :3] @ A3(*p) + s.M[:3, 3])
    def blob(s, parts, col, voxel=.014, smooth=4, material="flat", paint=None):
        s.k += 1; return blob(f"{s.n}{s.k}", [(s.w(a), s.w(b), r0, r1) for a, b, r0, r1 in parts], voxel, smooth, col, material, s.c, paint)
    def tubes(s, L, mat="flat"):
        """many thin things in one object: (points, radius, colour)"""
        mb = MB()
        for pts, rad, col in L: mb.tube([s.w(p) for p in pts], rad, None, mat, col, 8)
        s.k += 1; mb.obj(f"{s.n}{s.k}", s.c)
    # ---- the body
    def body(s, hip, lean, coat=TEAL, girth=1.0, hem=.16, knees=None, bend=0):
        """hips to neck; lean in degrees forward, bend adds to it towards the shoulders"""
        a, b = math.radians(lean), math.radians(lean + bend); u, v = A3(math.sin(a), 0, math.cos(a)), A3(math.sin(b), 0, math.cos(b)); s.hip = A3(*hip); s.mid = s.hip + u * .24; s.chest = s.mid + v * .20; s.neck = s.chest + v * .13; s.up = v; g = girth
        P = [(s.hip, s.mid, .185 * g, .195 * g), (s.mid, s.chest, .195 * g, .165 * g), (s.chest + A3(0, .11, .02), s.chest + A3(0, -.11, .02), .115 * g, .115 * g)]
        if knees is not None: P += [(s.hip + A3(0, y, -.02), mix(s.hip, A3(*k), hem / .4) + A3(0, 0, .015), .13 * g, .115 * g) for y, k in zip((.07, -.07), knees)]
        s.blob(P, coat, .015, 5)
    def legs(s, feet, cloth=PLUM, boot=BOOT, bent=(1, 0, .4), l1=.41, l2=.40, only=False):
        K = []
        for y, f in zip((.095, -.095), feet): h = s.hip + A3(0, y, -.03); f = A3(*f); K.append(joint(h, f + A3(0, 0, .09), l1, l2, bent)[0])
        if only: return K
        for y, f, k in zip((.095, -.095), feet, K):
            h = s.hip + A3(0, y, -.03); f = A3(*f); t = f[2] if len(f) > 2 else 0
            s.blob([(h, k, .098, .080), (k, f + A3(0, 0, .15), .078, .062)], cloth); s.blob([(f + A3(-.01, 0, .20), f + A3(-.01, 0, .07), .074, .068), (f + A3(0, 0, .055), f + A3(.15, 0, .045), .062, .056)], boot)
        return K
    def arms(s, hands, coat=TEAL, skin=SKIN2, hint=((-.4, .5, -1), (-.4, -.5, -1)), cuff=None):
        """hands: where the left and the right one are, or None for one that is out of sight"""
        for g, h, e in zip((1, -1), hands, hint):
            if h is None: continue
            a = s.chest + A3(0, .175 * g, .025); el, wr = joint(a, h, .28, .27, e); d = wr - el; d /= np.linalg.norm(d); s.blob([(a, el, .082, .070), (el, wr - d * .02, .068, .056)], coat); s.blob([(wr, wr + d * .055, .046, .040), (wr + d * .05, wr + d * .10, .036, .022)], skin, .010, 3)
            if cuff: s.tubes([([wr - d * .035, wr + d * .005], .062, cuff)])
    # ---- the head, drawn like the sleeper's: k(up, front, side)
    def head(s, pitch=0, yaw=0, who="grandpa", up=.17, fwd=.05, size=1.12, lids=False, laugh=False):
        a, b = math.radians(pitch), math.radians(yaw); F = A3(math.cos(a) * math.cos(b), math.cos(a) * math.sin(b), math.sin(a)); U = A3(-math.sin(a) * math.cos(b), -math.sin(a) * math.sin(b), math.cos(a)); L = np.cross(U, F); o = s.neck + s.up * up * .5 + A3(fwd, 0, up * .5); s.o, s.F, s.U, s.L, s.size = o, F, U, L, size; h = s.h = lambda u, f, l: tuple(o + (U * u + F * f + L * l) * size)
        nose = A3(*s.w(h(-.02, .14, 0)))
        def face(v, c): c = c.copy(); c[np.linalg.norm(v - nose, axis=1) < .078] = (.60, .29, .21); return c
        s.blob([(h(.03, 0, 0), h(-.05, .015, 0), .150, .140), (h(-.02, .125, 0), h(-.045, .152, 0), .032, .037)], SKIN, .012, 4, paint=face)
        eye, brow = (.02, .015, .015), (.70, .69, .69) if who == "grandpa" else (.06, .035, .03)
        if lids: s.tubes([([h(.012, .138, l - .022), h(.022, .146, l), h(.012, .138, l + .022)], .0095, (.06, .035, .03)) for l in (.055, -.055)])
        else: s.tubes([([h(.028, .138, l), h(-.004, .142, l)], .0125, eye) for l in (.060, -.060)])
        s.tubes([([h(.060 + .008 * laugh, .118, l * 1.25), h(.066 + .008 * laugh, .136, l * .7)], .015, brow) for l in (.055, -.055)]); getattr(s, "_" + who)(h, laugh)
    def _lathe(s, prof, col, at, tilt=0, n=26, material="flat"):
        """a shape turned around the head's own upright axis"""
        t = math.radians(tilt); Z = s.U * math.cos(t) - s.F * math.sin(t); X = s.F * math.cos(t) + s.U * math.sin(t); R3 = s.M[:3, :3]; m = np.eye(4); m[:3, 0], m[:3, 1], m[:3, 2] = R3 @ X * s.size, R3 @ s.L * s.size, R3 @ Z * s.size; m[:3, 3] = s.w(at); mb = MB(); mb.lathe(prof, Matrix(m), material, col, n); s.k += 1; mb.obj(f"{s.n}{s.k}", s.c)
    def _grandpa(s, h, laugh):
        j = -.02 * laugh; s.blob([(h(-.125 + j, .070, .01), h(-.20 + j, .085, -.0), .105, .085), (h(-.20 + j, .09, 0), h(-.30 + j, .10, 0), .072, .032), (h(-.085, .120, .040), h(-.105, .110, .085), .042, .03), (h(-.085, .120, -.040), h(-.105, .110, -.085), .042, .03), (h(-.03, .05, .122), h(-.11, .05, .10), .035, .055), (h(-.03, .05, -.122), h(-.11, .05, -.10), .035, .055)], BEARD, .013, 3, "fur")
        if laugh: s.tubes([([h(-.112, .158, -.022), h(-.122, .164, 0), h(-.112, .158, .022)], .013, (.06, .035, .03))])
        s._lathe([(.150, -.03), (.160, .0), (.158, .035), (.146, .045)], (.58, .545, .49), h(.085, 0, 0), 8); s.blob([(h(.115, -.012, 0), h(.175, -.030, 0), .138, .122), (h(.175, -.030, 0), h(.255, -.090, 0), .118, .072), (h(.255, -.090, 0), h(.255, -.175, 0), .068, .040)], REDCAP, .013, 4); s.blob([(h(.238, -.215, 0), h(.232, -.220, 0), .046, .046)], (.62, .585, .53), .012, 2, "fur")
    def _driver(s, h, laugh):
        s.blob([(h(.05, -.02, .115), h(-.05, -.03, .118), .062, .048), (h(.05, -.02, -.115), h(-.05, -.03, -.118), .062, .048), (h(.03, -.09, .07), h(-.03, -.09, .06), .095, .085), (h(.03, -.09, -.07), h(-.03, -.09, -.06), .095, .085)], (.09, .05, .04), .013, 3)
        s.blob([(h(-.072, .150, 0), h(-.090, .135, .062), .026, .016), (h(-.072, .150, 0), h(-.090, .135, -.062), .026, .016)], (.09, .05, .04), .010, 3)
        if laugh: s.tubes([([h(-.112, .138, -.03), h(-.125, .142, 0), h(-.112, .138, .03)], .014, (.06, .035, .03))])
        s._lathe([(.150, -.01), (.156, .0), (.156, .06), (.150, .065)], NIGHT, h(.075, 0, 0), 5); s._lathe([(.150, .06), (.195, .085), (.200, .105), (.16, .125), (.0, .135)], NAVY, h(.075, 0, 0), 5); s.blob([(h(.080, .145, .06), h(.080, .145, -.06), .022, .022), (h(.070, .185, .03), h(.070, .185, -.03), .018, .018)], NIGHT, .011, 3); s._lathe([(.0, -.016), (.018, -.012), (.018, .012), (.0, .016)], GOLD, h(.115, .163, 0), -90, 8)
    def _baker(s, h, laugh):
        s.blob([(h(.06, -.01, .115), h(-.07, -.03, .122), .066, .052), (h(.06, -.01, -.115), h(-.07, -.03, -.122), .066, .052), (h(.03, -.09, .07), h(-.04, -.09, .06), .10, .09), (h(.03, -.09, -.07), h(-.04, -.09, -.06), .10, .09), (h(-.05, -.18, 0), h(-.06, -.19, 0), .07, .07)], (.17, .085, .045), .013, 3); s.tubes([([h(-.085, .136, -.032), h(-.100, .142, 0), h(-.085, .136, .032)], .012 + .004 * laugh, (.40, .06, .05))])
        s._lathe([(.146, -.02), (.152, .0), (.150, .055), (.140, .06)], (.58, .545, .49), h(.085, 0, 0), 6); s.blob([(h(.19, .03, .05), h(.19, .03, -.05), .115, .115), (h(.20, -.05, .06), h(.20, -.05, -.06), .115, .115)], WHITE, .014, 5)

def box(c, x, y, w, d, hh, turn=0, col=(.25, .16, .10)):
    """a wooden crate: four posts and boards with gaps"""
    mb = MB(); M = T(x, y, 0) @ Rz(turn)
    for a in (-1, 1):
        for k in range(3): z = .015 + k * hh / 3; mb.box(w, .022, hh / 3 - .018, M @ T(0, a * d / 2, z), "wood", (col, (.20, .12, .07), (.30, .21, .14))[(k + (a > 0)) % 3], .004); mb.box(.022, d, hh / 3 - .018, M @ T(a * w / 2, 0, z), "wood", col, .004)
        for b in (-1, 1): mb.box(.045, .045, hh, M @ T(a * (w / 2 - .01), b * (d / 2 + .012), 0), "wood", (.16, .095, .06), .004)
    mb.box(w - .02, d - .02, .02, M @ T(0, 0, hh - .02), "wood", col, .004); mb.obj("crate", c)
def cupin(p, hand, tilt=0):
    """a tin cup at a hand; tilt in degrees towards the mouth"""
    a = A3(*p.w(hand)); mb = MB(); f = p.M[:3, 0]; mb.lathe([(.0, 0), (.046, .0), (.054, .115), (.046, .115), (.042, .03)], T(*a) @ Matrix.Rotation(math.radians(-tilt), 4, Vector((-f[1], f[0], 0))) @ T(0, 0, -.045), "steel", TIN, 12); mb.obj("cup", p.c)
def handcup(p, u):
    """hand and cup between knee (0) and mouth (1)"""
    a = p.hip + A3(.30, -.10, .20); b = p.o + p.F * .245 - p.U * .11 - p.L * .05; q = mix(a, b, u) + A3(.05, 0, 0) * math.sin(math.pi * u); return q
SIT = dict(x=-.60, y=-.58, turn=202)          # his crate, right of the drum
VISIT = dict(x=-2.62, y=-.72, turn=-24)       # the driver's box, on the other side
GUEST = dict(x=.66, y=-.42, turn=222)         # the baker, on the mattress's edge
OVER = (.44, 0, .60)                          # his hands towards the fire, seen from himself
def grandpa(name, hands, lean=16, bend=14, pitch=-10, yaw=20, cup=None, laugh=False, lids=False, up=0, seat=True, girth=1.0, turn=None, feet=((.44, .12, 0), (.36, -.12, 0))):
    c = coll(name); p = One(name, SIT["x"], SIT["y"], SIT["turn"] if turn is None else turn, c); hh = .27
    if seat: box(c, SIT["x"], SIT["y"], .40, .36, hh, 14)
    p.hip = A3(0, 0, hh + .13); K = p.legs(feet, only=True); p.body(p.hip + A3(0, 0, up), lean, TEAL, girth, .20, K, bend); p.legs(feet); p.head(pitch, yaw, laugh=laugh, lids=lids)
    if cup is not None: q = handcup(p, cup); cupin(p, q, 55 * max(0, cup - .8) * 5); hands = (hands[0], q - A3(.05, .0, .0))
    p.arms(hands); hands[0] is not None and patch(p, hands[0]); return p
def patch(p, hand):
    """the amber patch on the sleeve that is towards us"""
    g = 1 if p.M[1, 1] < 0 else -1; a = p.chest + A3(0, .175 * g, .025); e, _ = joint(a, hand, .28, .27, (-.4, .5 * g, -1)); q = mix(a, e, .52); o = A3(.25, g, .1); o /= np.linalg.norm(o); o = o - (e - a) * (o @ (e - a)) / ((e - a) @ (e - a)); o /= np.linalg.norm(o); q = q + o * .052
    d = (e - a) / np.linalg.norm(e - a) * .055; c = np.cross(o, d); c = c / np.linalg.norm(c) * .05; p.blob([(q - d - c, q + d - c, .03, .03), (q - d + c, q + d + c, .03, .03), (q - d, q + d, .032, .032)], GOLD, .010, 1)
def driver(name, hands, lean=6, bend=8, pitch=-4, yaw=0, cup=None, laugh=False, lids=False, up=0):
    c = coll(name); p = One(name, VISIT["x"], VISIT["y"], VISIT["turn"], c); hh = .30; box(c, VISIT["x"], VISIT["y"], .38, .36, hh, -10, (.30, .21, .14)); feet = ((.44, .12, 0), (.34, -.13, 0)); p.hip = A3(0, 0, hh + .13); K = p.legs(feet, only=True); p.body(p.hip + A3(0, 0, up), lean, NAVY, .96, .30, K, bend); p.legs(feet, (.05, .05, .06)); p.head(pitch, yaw, "driver", laugh=laugh, lids=lids, up=.19)
    p.blob([(p.neck + A3(.05, .10, -.03), p.neck + A3(.07, -.10, -.03), .066, .066), (p.neck + A3(-.07, .08, 0), p.neck + A3(-.07, -.08, 0), .06, .06), (p.neck + A3(.09, -.09, -.04), p.neck + A3(.11, -.11, -.22), .05, .04)], MAUVE, .013, 3)
    f = p.w; d = p.up; o = np.cross(A3(0, 1, 0), d); mb = MB(); [mb.lathe([(.0, 0), (.021, .0), (.018, .012), (.0, .014)], T(*f(p.hip + d * h + o * .205 + A3(0, -.06, 0))) @ Rz(VISIT["turn"]) @ Ry(90), "flat", GOLD, 8) for h in (.10, .20, .30)]; mb.obj("buttons", c)
    if cup is not None: q = handcup(p, cup); cupin(p, q, 55 * max(0, cup - .8) * 5); hands = (hands[0], q - A3(.05, 0, 0))
    p.arms(hands, NAVY, cuff=GOLD); return p
def baker(name, hands, lean=3, bend=6, pitch=-2, yaw=0, laugh=False, up=0):
    c = coll(name); p = One(name, GUEST["x"], GUEST["y"], GUEST["turn"], c); feet = ((.46, .11, 0), (.40, -.11, 0)); p.hip = A3(0, 0, .31); K = p.legs(feet, only=True); p.body(p.hip + A3(0, 0, up), lean, CORAL, .98, .12, K, bend); p.legs(feet)
    p.blob([(p.hip + A3(0, y, .0), K[i] + A3(.0, y * .2, .02), .165, .145) for i, y in enumerate((.07, -.07))] + [(K[i], K[i] + A3(-.02, 0, -.20), .14, .13) for i in (0, 1)], PLUM, .015, 5)
    p.blob([(p.hip + A3(.10, 0, .07), mix(K[0], K[1], .5) + A3(.03, 0, .09), .135, .13), (p.mid + p.up * .10 + A3(.10, .04, 0), p.hip + A3(.13, .03, .07), .10, .13), (p.mid + p.up * .10 + A3(.10, -.04, 0), p.hip + A3(.13, -.03, .07), .10, .13)], WHITE, .014, 5); p.head(pitch, yaw, "baker", laugh=laugh, size=1.06); p.arms(hands, CORAL); return p

# ---- the dog awake; flipped with -1 it looks to the right
def pup(name, ox, oy, bones, head, tail, face=-1, nose=0, shut=False):
    """bones and tail in metres from (ox, oy); head is its middle; face -1 looks left, 1 right; nose lifts the muzzle"""
    c = coll(name); f = face; p = lambda x, y, z: (ox - f * x, oy + y, z); hx, hy, hz = head; fawn, dark, pale = (.42, .235, .11), (.17, .085, .045), (.72, .60, .45); m = nose
    P = [(p(*a), p(*b), r0, r1) for a, b, r0, r1 in bones] + [(p(hx + .02, hy, hz), p(hx - .015, hy, hz), .088, .082), (p(hx - .05, hy, hz - .02 + m * .3), p(hx - .155, hy, hz - .035 + m), .056, .040)] + [(p(*a), p(*b), r0, r1) for a, b, r0, r1 in tail]; end = tail[-1][1]
    def coat(v, col):
        col = col.copy(); x = (ox - v[:, 0]) * f; z = v[:, 2]; col[(np.hypot(x - hx, z - hz) < .12) & (z > hz + .03)] = (.30, .16, .075); q = (x < hx - .045) & (np.abs(z - hz - m) < .12); col[q] = pale; col[z < .055] = pale; col[np.linalg.norm(np.stack([x - end[0], z - end[2]], 1), axis=1) < .055] = pale; col[(x < hx + .09) & (x > hx - .06) & (z < hz - .10) & (z > hz - .26)] = pale; return col
    blob(name, P, .013, 5, fawn, "fur", c, coat); mb = MB()
    for y, t in ((-.052, .15), (.05, 0)): mb.lathe([(.040, 0), (.032, .04), (.014, .085), (.0, .105)], T(*p(hx + .035, hy + y, hz + .055)) @ Ry(-f * (16 - 44 * t)) @ Rx(-y * 260), "fur", dark, 8)
    mb.lathe([(.0, -.022), (.022, 0), (.0, .022)], T(*p(hx - .192, hy, hz - .018 + m * 1.15)), "flat", (.025, .02, .025), 8)
    if shut: mb.tube([p(hx - .030, hy - .078, hz + .020), p(hx - .055, hy - .070, hz + .014), p(hx - .078, hy - .058, hz + .020)], .008, None, "flat", (.02, .015, .015), 6)
    else: mb.lathe([(.0, -.014), (.014, 0), (.0, .014)], T(*p(hx - .048, hy - .068, hz + .022)), "flat", (.02, .015, .015), 7)
    nx, nz = hx + .075, max(.10, hz - .135); mb.tube([p(nx + .035 * math.sin(q), hy + .095 * math.cos(q), nz + .085 * math.sin(q) * .75) for q in np.linspace(0, 2 * math.pi, 18, endpoint=False)], .026, None, "flat", (.55, .06, .05), 6, closed=True)
    if hz > .25: mb.tube([p(nx - .06, hy - .08, nz - .02), p(nx - .07, hy - .10, nz - .10)], [.03, .018], None, "flat", (.55, .06, .05), 5, flat=(1, .5))
    mb.obj(name + "bits", c)
def lying(name, ox, oy, head=(-.30, 0, .40), tail=0.0, face=-1, nose=0, shut=False):
    hx, hy, hz = head; pup(name, ox, oy, [((.26, .02, .155), (-.06, 0, .17), .150, .140), ((-.06, 0, .17), (-.20, 0, .20), .135, .115), ((-.18, 0, .20), (hx + .04, hy, hz - .06), .098, .072), ((-.10, -.10, .05), (-.40, -.12, .035), .046, .036), ((-.10, .08, .05), (-.36, .09, .035), .046, .036), ((.24, -.12, .10), (.12, -.17, .045), .095, .05), ((.12, -.17, .045), (-.02, -.18, .035), .045, .035)], head, [((.38, .02, .10), (.52, -.06, .10 + .22 * tail), .042, .038), ((.52, -.06, .10 + .22 * tail), (.56, -.14, .16 + .34 * tail), .038, .022)], face, nose, shut)
def sitting(name, ox, oy, head=(-.17, 0, .62), tail=0.0, face=-1, nose=0, shut=False):
    hx, hy, hz = head; pup(name, ox, oy, [((.14, 0, .14), (.02, 0, .26), .150, .135), ((.02, 0, .26), (-.10, 0, .42), .135, .105), ((-.10, 0, .42), (hx + .05, hy, hz - .06), .095, .072), ((-.09, -.07, .36), (-.15, -.08, .06), .055, .036), ((-.09, .07, .36), (-.13, .08, .06), .055, .036), ((-.15, -.08, .04), (-.20, -.08, .035), .036, .034), ((.13, -.10, .13), (-.0, -.14, .06), .095, .05), ((.0, -.14, .045), (-.08, -.14, .035), .042, .034)], head, [((.26, 0, .07), (.42, -.05, .06 + .10 * tail), .042, .038), ((.42, -.05, .06 + .10 * tail), (.52, -.10, .12 + .22 * tail), .038, .022)], face, nose, shut)
def bowing(name, ox, oy, low):
    """the long stretch after a night: front down, hips up"""
    z = mix(.34, .15, low); hd = (-.46, 0, mix(.50, .27, low)); pup(name, ox, oy, [((.24, 0, .40), (.02, 0, mix(.40, .33, low)), .115, .115), ((.02, 0, mix(.40, .33, low)), (-.22, 0, z + .05), .115, .110), ((-.22, 0, z + .05), (hd[0] + .05, 0, hd[2] - .04), .095, .072), ((-.22, -.07, z), (-.30 - .22 * low, -.09, .035), .050, .035), ((-.22, .07, z), (-.28 - .22 * low, .09, .035), .050, .035), ((-.30 - .22 * low, -.09, .035), (-.38 - .22 * low, -.09, .035), .035, .034), ((.27, -.07, .36), (.32, -.08, .18), .080, .045), ((.32, -.08, .18), (.25, -.08, .04), .042, .034), ((.27, .07, .36), (.33, .08, .18), .080, .045), ((.33, .08, .18), (.26, .08, .04), .042, .034)], hd, [((.33, 0, .46), (.42, 0, .58), .040, .036), ((.42, 0, .58), (.36, 0, .70 + .03 * low), .036, .022)], -1, .02 * low, low > .8)

# ---- the figures of every state
c = coll("fold"); mb = MB(); bx, by = .72, .10
for k, col in enumerate((TEAL, REDCAP, (.24, .27, .36))): mb.box(.62 - .014 * k, .46 - .012 * k, .078, T(bx + .008 * (k % 2), by, .168 + k * .080) @ Rz(1.5 * (k % 2)), "flat", col, .034); mb.box(.10, .47 - .012 * k, .080, T(bx - .12 + .2 * (k % 2), by - .002, .168 + k * .080), "flat", GOLD if k == 1 else PALE, .034)
mb.obj("fold", c); blob("pillow", [((bx - .15, by, .50), (bx + .15, by + .01, .50), .105, .105), ((bx - .20, by - .10, .47), (bx + .20, by - .10, .47), .06, .06), ((bx - .20, by + .10, .47), (bx + .20, by + .10, .47), .06, .06)], .016, 5, (.72, .60, .45), "flat", c)
c = coll("bag"); blob("bag", [((1.42, .32, .15), (1.52, .34, .36), .14, .12), ((1.62, .34, .14), (1.58, .34, .34), .13, .11)], .016, 5, (.13, .165, .10), "flat", c)
c = coll("rimkettle"); kx, ky, kz = BX + .17, BY - .17, .90; mb = MB(); mb.lathe([(.10, 0), (.125, .03), (.13, .1), (.10, .17), (.045, .2), (.045, .215), (.0, .235)], T(kx, ky, kz), "steel", (.23, .24, .27), 18); mb.tube([(kx + .11, ky, kz + .075), (kx + .18, ky, kz + .125), (kx + .21, ky, kz + .175)], [.024, .017, .013], None, "steel", (.23, .24, .27), 7); mb.tube([(kx + .115 * math.cos(q), ky, kz + .16 + .115 * math.sin(q)) for q in np.linspace(.15, math.pi - .15, 9)], .013, None, "steel", (.10, .09, .09), 6); mb.obj("rimkettle", c)
c = coll("bottle"); X, Y = -1.62, -.98; mb = MB(); mb.surf(lambda u, v: (X + (u - .5) * .72, Y + (v - .5) * .46, .105 * max(0, 1 - ((u - .5) * 2) ** 2 - ((v - .5) * 2) ** 2) ** .7 - .002), 34, 26, None, "snow", (1, 1, 1)); mb.lathe([(.0, 0), (.050, .0), (.052, .17), (.022, .23), (.020, .31), (.026, .315), (.026, .335), (.0, .34)], T(X, Y + .02, .06) @ Ry(7), "flat", (.05, .16, .10), 14); mb.lathe([(.054, .07), (.054, .14)], T(X, Y + .02, .06) @ Ry(7), "flat", PALE, 14); mb.obj("bottle", c)
c = coll("cake"); X, Y = -.02, -.52; box(c, X, Y, .40, .34, .30, 6); mb = MB(); mb.lathe([(.0, 0), (.19, 0), (.20, .012), (.0, .013)], T(X, Y, .30), "steel", TIN, 22); mb.lathe([(.0, .01), (.15, .01), (.15, .10), (.0, .10)], T(X, Y, .30), "flat", (.42, .20, .08), 22); mb.lathe([(.158, .075), (.158, .115), (.10, .13), (.0, .13)], T(X, Y, .30), "flat", WHITE, 22)
for k in range(6): a = k * math.pi / 3 + .3; mb.lathe([(.0, -.026), (.026, 0), (.0, .026)], T(X + .11 * math.cos(a), Y + .11 * math.sin(a), .445), "flat", (.50, .07, .06), 8)
mb.obj("cake", c)
c = coll("gift"); mb = MB(); x = -2.36; mb.tube([(x, 1.10, 1.49), (x, 1.085, 1.30), (x, 1.08, 1.18)], [.080, .094, .088], None, "flat", (.10, .27, .20), 12, flat=(1, .8)); mb.tube([(x - .035, 1.06, 1.165), (x + .06, 1.06, 1.145), (x + .14, 1.06, 1.14), (x + .185, 1.06, 1.145)], [.066, .078, .072, .035], None, "flat", (.10, .27, .20), 12, flat=(.8, 1)); mb.tube([(x, 1.09, 1.52), (x, 1.09, 1.43)], .092, None, "flat", (.70, .52, .20), 12, flat=(1, .8)); mb.box(.15, .10, .17, T(x + .005, 1.09, 1.50) @ Ry(9), "flat", REDCAP, .008); mb.box(.036, .105, .175, T(x + .005, 1.088, 1.50) @ Ry(9), "flat", WHITE, .004); mb.tube([(x + .03, 1.08, 1.68), (x - .03, 1.07, 1.73), (x + .0, 1.07, 1.69), (x + .08, 1.07, 1.74), (x + .03, 1.08, 1.68)], .013, None, "flat", WHITE, 6); mb.obj("gift", c)

def shawl(p, open_=.0):
    """the blanket round his shoulders, hanging to the ground behind"""
    n = p.neck; h = p.hip; o = p.blob([(n + A3(-.05, .09, -.05), n + A3(-.05, -.09, -.05), .12, .12), (n + A3(-.05, .15, -.10), h + A3(-.02, .25, -.02), .125, .15), (n + A3(-.05, -.15, -.10), h + A3(-.02, -.25, -.02), .125, .15), (n + A3(-.09, 0, -.10), h + A3(-.16, 0, -.05), .15, .20), (h + A3(-.02, .25, -.02), h + A3(.14, .27, -.14), .14, .13), (h + A3(-.02, -.25, -.02), h + A3(.14, -.27, -.14), .14, .13)], (1, 1, 1), .016, 6, "patches"); v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get("co", v); v = v.reshape(-1, 3) if np.allclose(np.array(o.matrix_world), np.eye(4)) else v.reshape(-1, 3) @ np.array(o.matrix_world)[:3, :3].T + np.array(o.matrix_world)[:3, 3]; q = (v - p.M[:3, 3]) @ p.M[:3, :3]; a = np.arctan2(q[:, 1], q[:, 0]); o.data.attributes["g"].data.foreach_set("vector", np.stack([a / (2 * math.pi) + .5, q[:, 2] / 1.05, 0 * a], 1).astype(np.float32).ravel())
W = [("wake0", 14, 20, -12, .0, True), ("wake1", 16, 22, -14, .03, True), ("wake2", 12, 16, 2, .0, False)]
for n, lean, bend, pitch, out, lids in W:
    c = coll(n); p = One(n, -.40, -.36, 202, c); feet = ((.46, .13, 0), (.42, -.10, 0)); p.hip = A3(0, 0, .30); K = p.legs(feet, only=True); p.body(p.hip, lean, TEAL, .95, .16, K, bend); p.legs(feet); p.head(pitch, 0, lids=lids); shawl(p); p.arms(((.56 + out, .10, .52 + out), (.54 + out, -.09, .50 - out)))
for n, low in (("stretch0", 0), ("stretch1", .6), ("stretch2", 1)): bowing(n, 1.02, -.80, low)
def log(p, a, b): mb = MB(); mb.tube([p.w(a), p.w(b)], .042, None, "wood", (.30, .21, .135), 8); mb.obj("log", p.c)
for n, lean, bend, pitch, H0, H1, L in (("light0", 20, 18, -22, (.50, .14, .98), (.50, -.12, 1.02), None), ("light1", 30, 20, -16, (.34, .10, .82), (.58, -.10, 1.05), ((.40, .02, .98), (.80, -.16, 1.10))), ("light2", 34, 22, -20, (.36, .12, .80), (.60, -.08, .99), ((.48, .0, 1.06), (.78, -.10, .90)))):
    c = coll(n); p = One(n, -.86, -.40, 196, c); feet = ((.13, .11, 0), (-.13, -.11, 0)); p.hip = A3(-.06, 0, .78); p.body(p.hip, lean, TEAL, 1.0, .20, p.legs(feet, only=True, bent=(1, 0, .1)), bend); p.legs(feet, bent=(1, 0, .1)); p.head(pitch, 0); p.arms((H0, H1)); patch(p, H0)
    if L: log(p, *L)
grandpa("warm0", ((.48, .09, .66), (.46, -.09, .62))); grandpa("warm1", ((.46, .05, .64), (.45, -.04, .64)), pitch=-13); grandpa("warm2", ((.50, .12, .62), (.49, -.10, .67)), lean=13, pitch=-5, lids=True)
def play(n, strum, fret, head, sway, lids):
    p = grandpa(n, (None, None), 6 + sway, 10, head, 8, lids=lids, turn=246, feet=((.40, .15, 0), (.34, -.15, 0))); G = p.hip + A3(.235, -.05, .17); A = np.array(p.M); u = A3(.10, 1, .36); u /= np.linalg.norm(u); f = A3(1, -.10, .10); f = f - u * (f @ u); f /= np.linalg.norm(f); m = np.eye(4); m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = np.cross(u, f), u, f, G; B = Matrix(A @ m); mb = MB()   # its own frame: y along the neck, z out of the front
    for y, q in ((-.13, .185), (.11, .145)): mb.lathe([(.0, -.05), (q - .012, -.05), (q, -.035), (q, .035), (q - .012, .05), (.0, .05)], B @ T(0, y, 0), "wood", (.42, .20, .075), 28)
    mb.lathe([(.052, .05), (.052, .056), (.0, .057)], B @ T(0, .04, 0), "flat", (.03, .02, .02), 14); mb.box(.050, .54, .03, B @ T(0, .46, .035), "wood", (.12, .07, .045), .004); mb.box(.085, .15, .03, B @ T(0, .79, .028), "wood", (.09, .05, .035), .004); mb.box(.11, .028, .02, B @ T(0, -.16, .05), "wood", (.08, .045, .03), .004); mb.obj("held", p.c)
    hold = G + u * fret + f * .06 - A3(0, 0, .04); p.arms((hold, G + u * -.02 + f * .10 + np.cross(u, f) * strum), hint=((-.1, .6, -1), (-.3, -1, -.2))); patch(p, hold)
play("play0", -.05, .52, -16, 0, True); play("play1", .02, .52, -14, 1.5, True); play("play2", .07, .44, -10, 2.5, True); play("play3", .0, .44, -4, 1, False)
REST = (.32, .11, .52)
grandpa("sip0", (REST, None), 12, 10, -4, 14, cup=0); grandpa("sip1", (REST, None), 8, 6, 14, 14, cup=1, lids=True); grandpa("sip2", ((.50, .20, .72), None), 14, 10, 2, 18, cup=.1); grandpa("sip3", (REST, None), 6, 8, 10, 20, cup=.05, laugh=True, lids=True); grandpa("sip4", (REST, None), 8, 10, 6, 20, cup=.05, laugh=True, lids=True, up=.018)
driver("mate0", (REST, None), cup=0); driver("mate1", (REST, None), 2, 3, 16, cup=1, lids=True); driver("mate2", ((.46, .22, .76), None), 10, 8, 0, 6, cup=.08); driver("mate3", (REST, None), 0, 6, 12, cup=.05, laugh=True, lids=True); driver("mate4", (REST, None), 2, 8, 8, cup=.05, laugh=True, lids=True, up=.018)
baker("guest0", ((.34, .08, .50), (.33, -.08, .49))); baker("guest1", ((.34, .08, .50), (.52, -.10, .56)), 10, 8, -10); baker("guest2", ((.32, .06, .50), (.31, -.06, .50)), 0, 6, 8, laugh=True, up=.012)
lying("rest0", -.26, -1.04, (-.31, -.02, .31)); lying("rest1", -.26, -1.04, (-.40, -.03, .155), 0, shut=True); lying("rest2", -.26, -1.04, (-.30, -.01, .33), .7)
sitting("hark0", .20, -.98); sitting("hark1", .20, -.98, (-.16, 0, .635), .8, nose=.012); sitting("hark2", .20, -.98, (-.19, -.02, .60), 0, shut=True)

# ================ the survey, part by part
CAST = ["cast"]; GEAR = ["cart", "guitar"]; NIGHT_ = ["pack", "kettle", "boots"]; WARMTH = ["bag", "rimkettle", "fold"]
PERSON = {"wake": "wake", "light": "light", "warm": "warm", "play": "play", "sip": "sip", "mate": "mate", "guest": "guest", "stretch": "stretch", "rest": "rest", "hark": "hark"}
def only(lists, k):
    for i, q in enumerate(lists):
        for o in (q if isinstance(q, list) else [q]): o.hide_render = i != k
only(blankets, 0); only(dogs, 0); ALL = [c.name for c in bpy.data.collections if c.name not in ("lights", "room", "cast")]
def stage(*there):
    """who and what is in the hollow while this picture is taken; the rest casts no shadow either"""
    for n in ALL: bpy.data.collections[n].hide_render = n not in there
import time
def go(tag, show, there, box=None): t = time.time(); stage(*there); survey(tag, W0, H, SPP, show, ["fire1", "fire2", "fire3", "moon", "sky", "lamp"], box); print("took", tag, round(time.time() - t, 1), flush=True)
W0 = 512; SLEEP = [*GEAR, *NIGHT_, "man", "dog", "hidden"]; HOME = [*GEAR, *WARMTH]; FIRE = [*HOME, "warm0", "rest0"]; PARTY = [*HOME, "sip0", "mate0", "rest0", "bottle"]; LEFT, MID, RIGHT = (56, 130, 190, 270), (150, 130, 330, 270), (240, 150, 420, 270)
JOBS = {"shell": lambda: go("shell", ("room",), SLEEP), "shell_away": lambda: go("shell_away", ("room",), ["fold"]), "shell_fire": lambda: go("shell_fire", ("room",), FIRE), "shell_party": lambda: go("shell_party", ("room",), PARTY),
    "cast": lambda: go("cast", ("cast",), SLEEP), "cast_away": lambda: go("cast_away", ("cast",), ["fold"]), "cast_fire": lambda: go("cast_fire", ("cast",), FIRE), "cast_party": lambda: go("cast_party", ("cast",), PARTY), "gift": lambda: go("gift", ("gift",), [*SLEEP, "gift"], (120, 100, 190, 200))}
for n in ("cart", "guitar", "pack", "kettle", "boots"): JOBS[n] = lambda n=n: go(n, (n,), SLEEP)
JOBS["fold"] = lambda: go("fold", ("fold",), ["fold"])
for n in ("bag", "rimkettle"): JOBS[n] = lambda n=n: go(n, (n,), FIRE)
for n in ("bottle",): JOBS[n] = lambda n=n: go(n, (n,), PARTY)
JOBS["cake"] = lambda: go("cake", ("cake",), [*HOME, "sip0", "cake", "guest0"])
def man_(k): only(blankets, k); go(f"man{k}", ("man",), SLEEP, (196, 176, 340, 262)); only(blankets, 0)
def dog_(k): only(dogs, k); go(f"dog{k}", ("dog",), SLEEP, (290, 176, 392, 262)); only(dogs, 0)
for k in range(3): JOBS[f"man{k}"] = lambda k=k: man_(k); JOBS[f"dog{k}"] = lambda k=k: dog_(k)
WITH = {"wake": [*GEAR, "pack", "kettle", "boots", "stretch0"], "stretch": [*GEAR, "pack", "kettle", "wake0"], "light": GEAR + ["bag", "fold"], "warm": [*HOME, "rest0"], "play": ["cart", *WARMTH, "hark0"], "sip": [*HOME, "mate0", "rest0", "bottle"], "mate": [*HOME, "sip0", "rest0", "bottle"], "guest": [*HOME, "sip0", "cake"], "rest": [*HOME, "warm0"], "hark": ["cart", *WARMTH, "play0"]}
for n in [c.name for c in bpy.data.collections]:
    g = n.rstrip("0123456789")
    if g in WITH and g != n: JOBS[n] = lambda n=n, g=g: go(n, (n,), [*[q for q in WITH[g] if q.rstrip("0123456789") != g], n], LEFT if g == "mate" else RIGHT if g in ("guest", "stretch") else MID)
want = sys.argv[1].split(",") if len(sys.argv) > 1 else list(JOBS)
for n in JOBS:
    if n in want or n.rstrip("0123456789") in want: JOBS[n]()
if len(want) == len(JOBS): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WIP, "bridge.blend"))

# Everything that stands in the library. Each function writes into a mesh builder in local metres, front along -Y, origin at the bottom.
from lib import *
CANDLES = []  # world position and strength of every flame, for the lamps and the halos
LEATHER = [((.20, .045, .032), 5), ((.115, .035, .028), 4), ((.035, .072, .048), 4), ((.026, .040, .085), 4), ((.13, .072, .034), 6), ((.075, .045, .030), 5), ((.24, .125, .045), 2), ((.38, .29, .175), 2), ((.05, .048, .052), 3), ((.085, .035, .070), 1.5), ((.045, .075, .082), 2)]
def hue(rng): c = rng.choices([c for c, _ in LEATHER], [w for _, w in LEATHER])[0]; k = rng.uniform(1.15, 2.1); return tuple(min(1, x * k * rng.uniform(.92, 1.08)) for x in c)

def book(mb, t, h, d, M, col, rng, lod=1, gilt=None, bands=None, label=None, emblem=None, pages=(.62, .52, .36), bulge=None, skin="leather"):
    """standing, spine towards -Y; the spine is an arc with raised bands, gilt rules, a label and small tools"""
    n = 9 if lod else 4; bulge = min(.011, t * .24) if bulge is None else bulge; bands = rng.choice([0, 3, 4, 5, 5]) if bands is None else bands; gilt = rng.random() < .62 if gilt is None else gilt; hw = t / 2; e = min(.0035, t * .16)
    lv = [(0, -.0015, skin, .8), (.004, 0, skin, .5)]; bz = [h * (i + 1) / (bands + 1) * .97 + h * .012 for i in range(bands)]
    def rule(z, w=.0022): lv.extend([(z, .0002, "gilt", 0), (z + w, .0002, skin, 0)])
    if gilt: rule(.011); rule(.0165, .0014)
    for i, z in enumerate(bz):
        if gilt: rule(z - .0085, .0016)
        lv += [(z - .0045, 0, skin, .2), (z - .0022, .0026, skin, 1), (z + .0022, .0026, skin, .2), (z + .0045, 0, skin, 0)]
        if gilt: rule(z + .0068, .0016)
    if gilt: rule(h - .0185, .0014); rule(h - .0135)
    if not bands and gilt: rule(h * .30); rule(h * .74)
    lv += [(h - .004, 0, skin, .8), (h, -.0018, skin, 1)]; lv.sort(key=lambda q: q[0]); lz = [q[0] for q in lv]
    a = np.radians(np.linspace(-78, 78, n)); ax = np.sin(a) / math.sin(math.radians(78)) * (hw - .0012); ay = .007 - (np.cos(a) - math.cos(a[0])) / (1 - math.cos(a[0])) * (bulge + .007)
    loop = lambda off: [(-hw, d), (-hw, .013), (-hw + .0012, .0075)] + [(x, y - off * math.cos(q) + (0 if off >= 0 else 0)) for x, y, q in zip(ax, ay, a)] + [(hw - .0012, .0075), (hw, .013), (hw, d)]
    k = n + 6; v, f, m, w = [], [], [], []
    for z, off, _, _ in lv: v += [(x, y, z) for x, y in loop(off)]
    lab = label if label is not None else (tuple(c * .28 for c in col) if rng.random() < .55 else None); zl = (bz[-2], bz[-1]) if len(bz) >= 3 else (h * .62, h * .80)
    vc = [np.array(col)] * (len(lv) * k)
    for i in range(len(lv) - 1):
        zm = (lz[i] + lz[i + 1]) / 2
        for j in range(k - 1):
            f.append([i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j]); arc = 3 <= j < k - 4; mm = lv[i][2]; m.append(mm if arc or mm != "gilt" else skin); w.append(lv[i][3] if arc else .12)
    top = len(v); o = loop(0); inner = [(x * (1 - 2 * e / t), min(max(y, .0045 if abs(x) < hw * .98 else .013), d - .003)) for x, y in o]; v += [(x, y, h - .0002) for x, y in inner] + [(x, y, h - .0055) for x, y in inner]; vc += [np.array(col)] * k + [np.array(pages)] * k; L = (len(lv) - 1) * k
    f += [[L + j, L + j + 1, top + j + 1, top + j] for j in range(k - 1)] + [[top + j, top + j + 1, top + k + j + 1, top + k + j] for j in range(k - 1)] + [[top + k + j for j in range(k)]]; m += [skin] * (2 * k - 2) + ["paper"]; w += [.9] * (k - 1) + [0] * k
    g = np.array(v) + rng.uniform(0, 50); mb.add(v, f, m, np.array(vc), M, g, w)
    if lod and lab and t > .02:  # label patch on the arc, with gilt edges and two short gilt lines standing for the title
        lo, hi = zl[0] + .009, zl[1] - .009; idx = list(range(1, n - 1)); q = [(ax[i], ay[i] - .0006, z) for z in (lo, hi) for i in idx]; c = len(idx)
        mb.add(q, [[i, i + 1, c + i + 1, c + i] for i in range(c - 1)], "leather", lab, M)
        for z, th, sh in ((lo + .002, .0018, 1), (hi - .004, .0018, 1), ((lo + hi) / 2 + .004, .0030, .62), ((lo + hi) / 2 - .006, .0026, .46))[:2 if emblem else 4]:
            q = [(ax[i] * sh, ay[i] - .0011 if sh == 1 else ay[n // 2] - .0008, zz) for zz in (z, z + th) for i in idx]; mb.add(q, [[i, i + 1, c + i + 1, c + i] for i in range(c - 1)], "gilt", lab, M)
    if lod and gilt and bands >= 3 and t > .024:  # a small lozenge in the open compartments
        for i in range(len(bz) - 1 if lab else len(bz)):
            zc = (([0] + bz)[i] + bz[i]) / 2; r = min(t * .2, .009); y = ay[n // 2] - .0009; mb.add([(0, y, zc - r * 1.5), (r, y + .0005, zc), (0, y, zc + r * 1.5), (-r, y + .0005, zc)], [[0, 1, 2, 3]], "gilt", col, M)
    if emblem: emblem(mb, M @ T(0, ay[n // 2] - .0016, sum(zl) / 2) @ S(1.3) @ T(0, 0, -.30))

def lying(mb, M, sizes, rng, cols=None, lod=1):
    """a pile, spines towards the reader, each a little off the one below"""
    z = 0
    for i, (t, h, d) in enumerate(sizes):
        book(mb, t, h, d, M @ T(rng.uniform(-.012, .012), rng.uniform(-.01, .012), z + t / 2) @ Rz(rng.uniform(-5, 5)) @ T(-h / 2, 0, 0) @ Ry(90), cols[i] if cols else hue(rng), rng, lod); z += t + .0008
    return z

def row(mb, M, width, clear, rng, lod=1, full=.94):
    """fills one compartment: runs of upright books, one that leans, sometimes a pile, sometimes air"""
    x = rng.uniform(.0, .02); fam = hue(rng); fh = rng.uniform(.62, .9) * clear; lean_ok = True
    while x < width * full:
        r = rng.random()
        if r < .10 and width - x > .24 and lod:  # a pile
            w = rng.uniform(.17, .23); n = rng.randint(2, 5); s = [(rng.uniform(.018, .042), w - i * .008, rng.uniform(.12, .16)) for i in range(n)]
            z = lying(mb, M @ T(x + w / 2 + .01, .02, 0), s, rng, lod=lod); x += w + rng.uniform(.015, .03); continue
        if r < .22: x += rng.uniform(.02, .07)
        n = rng.randint(3, 8); fam = hue(rng); setlike = rng.random() < .3; fh = rng.uniform(.6, .93) * clear; ft = rng.uniform(.022, .045); last = 0
        for i in range(n):
            t = ft if setlike else rng.uniform(.013, .050); h = fh * (1 if setlike else rng.uniform(.80, 1.1)); h = min(h, clear * .955);
            if x + t > width: x = width; break
            book(mb, t, h, rng.uniform(.13, .2), M @ T(x + t / 2, rng.uniform(.012, .034), 0) @ Rz(rng.uniform(-1.6, 1.6)), fam if setlike else hue(rng), rng, lod); x += t + rng.uniform(.0004, .003); last = h
        if x < width * .9 and rng.random() < .6 and last:
            t = rng.uniform(.016, .036); h = min(last * rng.uniform(.8, .98), clear * .9); a = rng.uniform(8, 20)
            if x + h * math.sin(math.radians(a)) + t < width:
                book(mb, t, h, .15, M @ T(x + h * math.sin(math.radians(a)), rng.uniform(.015, .03), 0) @ Ry(-a) @ T(t / 2, 0, 0), hue(rng), rng, lod); x += h * math.sin(math.radians(a)) + t + .01

def candle(mb, M, h=.14, r=.011, power=1.0, rng=R, lean=0):
    """wax with runs and a soft rim, wick, flame; remembers where the flame is"""
    n = 14; a = np.linspace(0, 2 * math.pi, n, endpoint=False); dip = [rng.uniform(.0, .012) for _ in a]; v, c = [], []
    prof = [(1.12, 0), (1.02, .02), (1, .3), (.98, .6), (1, .85), (1.03, .97), (.9, 1.0), (.45, .965)]
    for rr, z in prof:
        for i, q in enumerate(a): zz = z * h - (dip[i] if z > .84 else 0); v.append((r * rr * math.cos(q) * (1 + .05 * math.sin(3 * q + z * 9)), r * rr * math.sin(q), zz)); c.append((max(0, 1 - (h - zz) / .055), 0, 0))
    f = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(len(prof) - 1) for j in range(n)] + [[(len(prof) - 1) * n + j for j in range(n)]]; mb.add(v, f, "wax", np.array(c), M)
    for _ in range(4):
        q = rng.uniform(0, 6.28); l = rng.uniform(.2, .75) * h; p = [(r * 1.02 * math.cos(q + .1 * math.sin(k)), r * 1.02 * math.sin(q), h * .97 - .006 - l * k / 5) for k in range(6)]; mb.tube(p, [.0018, .002, .0017, .0018, .0024, .0030], M, "wax", (.2, 0, 0), 6)
    mb.tube([(0, 0, h * .95), (.0005, 0, h + .004), (.002, 0, h + .010)], .0011, M, "wick", (.02, .015, .012), 5)
    H = .046; pr = [(.0008, 0), (.0042, .10), (.0064, .24), (.0062, .38), (.0046, .55), (.0026, .74), (.0011, .9), (.0001, 1)]; v = [(rr * math.cos(q) + .0022 * z * z, rr * math.sin(q), h + .003 + z * H) for rr, z in pr for q in a]; g = [(z, 0, 0) for _, z in pr for _ in a]
    mb.add(v, [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(len(pr) - 1) for j in range(n)], "flame", (1, 1, 1), M, g); CANDLES.append((*(M @ Vector((0, 0, h + .024))), power))

PAN = [(.004, 0), (.012, .004), (.026, .009), (.030, .014), (.028, .0155), (.014, .012), (.0135, .030), (.0155, .033), (.0125, .034)]
def sconce(mb, M, power=1.0, h=.13):
    """wall candle: back plate, curled arm, pan. Origin on the wall at the plate's centre, arm along -Y"""
    mb.lathe([(.001, .010), (.012, .012), (.020, .008), (.036, .006), (.040, .002), (.040, 0)][::-1], M @ Rx(90) @ S(1, 1.7, 1), seg=20); mb.lathe([(.010, 0), (.011, .006), (.006, .010), (.001, .012)], M @ T(0, -.012, 0) @ Rx(90), seg=14)
    p = [(0, -.012 - .10 * t - .006 * math.sin(t * 6), -.045 * math.sin(t * math.pi * 1.0) + .012 * t) for t in np.linspace(0, 1, 14)]; mb.tube(p, np.linspace(.0062, .0042, 14), M, seg=8)
    cur = [(0, -.05 + .016 * (1 - t) * math.cos(t * 9), -.028 - .016 * (1 - t) * math.sin(t * 9)) for t in np.linspace(0, .9, 18)]; mb.tube(cur, np.linspace(.0034, .0016, 18), M, seg=6)
    q = M @ T(0, -.112, .010); mb.lathe(PAN, q, seg=22); candle(mb, q @ T(0, 0, .014), h, .0105, power)

def candelabrum(mb, M, H=.40, span=.155, power=1.0):
    mb.lathe([(.085, 0), (.088, .006), (.080, .013), (.052, .020), (.028, .034), (.020, .052), (.030, .064), (.018, .078), (.012, .11), (.016, .16), (.022, .19), (.013, .215), (.010, .25), (.012, H * .82), (.021, H * .86), (.013, H * .90), (.010, H * .95), (.016, H)], M, seg=32)
    for sx in (-1, 1):
        p = []
        for t in np.linspace(0, 1, 22): p.append((sx * (span * (1 - (1 - t) ** 1.7)), 0, H * .80 - .085 * math.sin(math.pi * min(1, t * 1.18)) + .06 * t ** 3))
        mb.tube(p, np.linspace(.0072, .0050, 22), M, seg=10); q = p[-1]; cu = [(sx * (.052 + .024 * (1 - t) * math.cos(t * 10)), 0, H * .83 + .024 * (1 - t) * math.sin(t * 10)) for t in np.linspace(0, .92, 24)]; mb.tube(cu, np.linspace(.0040, .0016, 24), M, seg=7)
        mb.lathe(PAN, M @ T(q[0], 0, q[2] - .004) @ S(1.15), seg=24); candle(mb, M @ T(q[0], 0, q[2] + .012), .125 if sx < 0 else .098, .0118, power)
    mb.lathe(PAN, M @ T(0, 0, H - .002) @ S(1.2), seg=24); candle(mb, M @ T(0, 0, H + .014), .15, .0122, power)

def armillary(mb, M, r, wide=.05, tilt=23.4, spin=20, ball=.16, bright="brass", ticks=True, seg=120):
    """rings around a small sun; M puts the centre at the origin"""
    t = r * .018; mb.ring(r, r * wide, t, M @ Rx(90) @ Rx(0), bright, seg=seg); mb.ring(r * .975, r * wide, t, M @ Ry(90) @ Rx(0), bright, seg=seg)
    I = M @ Rz(spin) @ Rx(tilt); mb.ring(r * .93, r * wide * 1.5, t, I, bright, seg=seg); mb.ring(r * .90, r * wide * 2.3, t * .7, I @ Rx(-23.4), bright, seg=seg)
    for z in (.40, -.40): mb.ring(r * .93 * math.sqrt(1 - z * z), r * wide * .7, t, I @ T(0, 0, r * .93 * z), bright, seg=seg)
    for z in (.88, -.88): mb.ring(r * .93 * math.sqrt(1 - z * z), r * wide * .6, t, I @ T(0, 0, r * .93 * z), bright, seg=48)
    mb.ring(r * .86, r * wide * .7, t * .8, I @ Rx(90), bright, seg=seg); mb.ring(r * .86, r * wide * .7, t * .8, I @ Ry(90), bright, seg=seg); mb.tube([(0, 0, -r * 1.05), (0, 0, r * 1.05)], r * .010, I, bright, seg=8)
    if ticks:
        for i in range(72): q = I @ Rx(-23.4) @ Rz(i * 5); mb.box(r * .012, r * .010, r * wide * (1.5 if i % 6 == 0 else .7), q @ T(r * .915, 0, -r * wide * (.75 if i % 6 == 0 else .35)), "oakdark", (.03, .02, .012), bev=.0004)
    b = [(r * ball * math.sin(a), -r * ball * math.cos(a)) for a in np.linspace(.01, math.pi - .01, 14)]; mb.lathe(b, I, "bright", (.85, .58, .24), 24)
def globe_stand(mb, M, r):
    mb.lathe([(.10, 0), (.103, .008), (.09, .018), (.05, .028), (.022, .045), (.016, .07), (.026, .088), (.016, .105), (.012, .14), (.018, .165), (.010, .18)], M, "polish", (.13, .06, .03), 32); c = M @ T(0, 0, .185 + r * 1.06)
    mb.ring(r * 1.10, r * .07, r * .03, c @ Rx(90), a0=150, a1=390, seg=50); armillary(mb, c, r, .055, spin=32, seg=96); return c

def sheet(mb, M, n, w=.21, h=.30, curl=.3, twist=.0, flip=1):
    """one leaf with a soft double curl; the picture sheet-n sits on it"""
    def fn(u, v): x, y = (u - .5) * w, (v - .5) * h; return (x, y, curl * .10 * (math.sin(u * 3.0 + v * 1.3 + twist) * .5 + 1.6 * abs(u - .5) ** 2.4 * 4 * math.cos(v * 2.2 + twist) + (v - .4) ** 2 * .9) + .003)
    k = f"sheet{n}"
    if k not in MAKE: MAKE[k] = lambda nm, n=n: m_image(nm, f"sheet-{n}.png", rough=.9)
    P = [(i / 14, j / 14) for j in range(15) for i in range(15)]; mb.add([fn(*p) for p in P], [[j * 15 + i, j * 15 + i + 1, (j + 1) * 15 + i + 1, (j + 1) * 15 + i] for j in range(14) for i in range(14)], k, (1, 1, 1), M, [(u, v, 0) for u, v in P])

def openbook(mb, M, w, h, cover, thick=.05, rise=.030, pages=("page-l.png", "page-r.png"), glow=("glow-l.png", "glow-r.png"), gk=5.0, corners=True):
    """lies in the XY plane, spine along Y at x = 0, +Z towards the reader; w is one page"""
    def top(s): return thick + rise * (1 - math.exp(-s * 11)) * (1 - .72 * s ** 1.6) - thick * .92 * math.exp(-s * 26)
    for sg, i in ((-1, 0), (1, 1)):
        k = "pg" + pages[i]
        if k not in MAKE: MAKE[k] = lambda nm, i=i: m_image(nm, pages[i], glow=glow[i] if glow else None, glowk=gk, rough=.82)
        nu, nv = 34, 6; P = [(a / nu, b / nv) for b in range(nv + 1) for a in range(nu + 1)]
        for lay, (dz, shr, mt) in enumerate(((0, 1, k), (-.0022, 1.006, "paper"), (-.0045, 1.012, "paper"))):
            v = [(sg * a * w * shr, (b - .5) * h * (1 if lay == 0 else 1.004), top(a) + dz - (.004 * a ** 5 if lay == 0 else 0) + (.012 * max(0, a - .72) * max(0, b - .6) * 9 if lay == 0 and sg > 0 else 0)) for a, b in P]
            q = [[b * (nu + 1) + a, b * (nu + 1) + a + 1, (b + 1) * (nu + 1) + a + 1, (b + 1) * (nu + 1) + a][::sg] for b in range(nv) for a in range(nu)]
            mb.add(v, q, mt, (.62, .52, .36), M, [((.02 + .98 * a if sg > 0 else 1 - .02 - .98 * a), b, 0) for a, b in P] if lay == 0 else None)
        for sy in (-1, 1):  # head and tail of the block, seen as layered leaves
            v = [(sg * a / nu * w * 1.008, sy * h / 2 * 1.001, z) for z in (0, 1) for a in range(nu + 1)]; v = [(x, y, .012 if z == 0 else top(abs(x) / w / 1.008) - .004) for x, y, z in v]
            mb.add(v, [[a, a + 1, nu + 2 + a, nu + 1 + a] for a in range(nu)], "paper", (.60, .50, .34), M, [(x * 2, y, z * .7) for x, y, z in v])
        z1 = top(1) - .006; v = [(sg * w * 1.008, -h / 2, .012), (sg * w * 1.008, h / 2, .012), (sg * w * 1.004, h / 2, z1), (sg * w * 1.004, -h / 2, z1)]; mb.add(v, [[0, 1, 2, 3][::sg]], "paper", (.60, .50, .34), M)
        mb.box(w * 1.05, h * 1.05, .011, M @ T(sg * (w * .525 + .012), 0, 0), "leather", cover, .003)
        if corners:
            for sy in (-1, 1):
                q = M @ T(sg * (w * 1.05 + .012), sy * h * .525, .011); mb.add([(0, 0, .0016), (-sg * .07, 0, .0016), (0, -sy * .07, .0016)], [[0, 1, 2][:: sg * sy]], "brass", (.72, .47, .2), q); mb.box(.004, .072, .015, q @ T(sg * .001, -sy * .034, -.013), "brass", (.72, .47, .2), .001); mb.box(.072, .004, .015, q @ T(-sg * .034, sy * .001, -.013), "brass", (.72, .47, .2), .001)
    mb.box(.05, h * 1.05, .010, M @ T(0, 0, -.002), "leather", tuple(c * .8 for c in cover), .003)

def flyer(mb, M, w, h, cover, beat=32):
    """a small volume on the wing: two boards beating, leaves fanned between them"""
    for sg in (-1, 1):
        B = M @ Ry(-sg * beat); mb.box(w, h, .006, B @ T(sg * w / 2, 0, -.012), "leather", cover, .002); mb.box(w * .9, h * .92, .013, B @ T(sg * w * .46, 0, -.006), "paper", (.62, .52, .36), .003)
        for k in range(4):
            def fn(u, v, k=k, sg=sg): a = math.radians(beat + 6 + k * 13 + 16 * u * (1 - k * .15)); return (sg * u * w * .93 * math.cos(a), (v - .5) * h * .92, u * w * .93 * math.sin(a) + .004)
            P = [(i / 8, j / 2) for j in range(3) for i in range(9)]; mb.add([fn(*p) for p in P], [[j * 9 + i, j * 9 + i + 1, (j + 1) * 9 + i + 1, (j + 1) * 9 + i] for j in range(2) for i in range(8)], "paper", (.64, .54, .38), M)
    mb.box(.022, h, .007, M @ T(0, 0, -.014), "leather", cover, .002)

# --- the bindery
def press(mb, M):
    """old nipping press: oak frame, wooden cheeks, one brass screw, sheets waiting under the platen, sewing threads hanging"""
    o = (.17, .088, .045); mb.box(.50, .27, .055, M, "polish", o, .006); mb.box(.46, .24, .016, M @ T(0, 0, .055), "polish", o, .003)
    for sx in (-1, 1): mb.lathe([(.022, 0), (.022, .02), (.015, .03), (.019, .07), (.016, .14), (.020, .20), (.015, .235), (.022, .245), (.022, .27)], M @ T(sx * .212, 0, .070), "polish", o, 20); mb.lathe([(.013, 0), (.015, .008), (.009, .016), (.012, .024), (.001, .032)], M @ T(sx * .212, 0, .385), seg=16)
    mb.box(.49, .075, .048, M @ T(0, 0, .338), "polish", o, .008); mb.box(.10, .09, .062, M @ T(0, 0, .331), "polish", (.12, .06, .03), .008)
    hx = [(.0125 * math.cos(t), .0125 * math.sin(t), .222 + t * .00155) for t in np.linspace(0, 2 * math.pi * 21, 330)]; mb.tube(hx, .0030, M, seg=5); mb.lathe([(.0115, .222), (.0115, .43)], M, seg=14); mb.lathe([(.020, .212), (.022, .224), (.013, .232)], M, seg=20)
    mb.lathe([(.017, .425), (.020, .433), (.020, .445), (.013, .452), (.007, .456)], M, seg=20); mb.tube([(-.085, 0, .440), (.085, 0, .440)], .0062, M @ Rz(24), seg=10)
    for sx in (-1, 1): mb.lathe([(.001, -.013), (.010, -.009), (.013, 0), (.010, .009), (.001, .013)], M @ Rz(24) @ T(sx * .087, 0, .440), seg=14)
    mb.box(.385, .215, .026, M @ T(0, 0, .196), "polish", (.14, .07, .035), .005); z = .071
    while z < .194:  # the gatherings
        t = R.uniform(.0045, .0085); t = min(t, .1955 - z)
        for sx in (-1, 1): mb.box(.172 + R.uniform(-.004, .003), .20 + R.uniform(-.006, .006), t * .93, M @ T(sx * .090 + R.uniform(-.003, .003), R.uniform(-.006, .003), z) @ Rz(R.uniform(-1.3, 1.3)), "paper", (.62 + R.uniform(-.06, .05), .52, .36), .0014)
        z += t
    for sx in (-1, 1):
        for i in range(3):
            x = sx * .09 + (i - 1) * .045; l = R.uniform(.06, .13); b = R.uniform(-.02, .02); mb.tube([(x, -.103, .185), (x, -.107, .13), (x + b * .2, -.110, .085), (x + b * .5, -.142, .062), (x + b, -.150, .03 - l * .3), (x + b * 1.4, -.152, .01 - l)], .0011, M, "thread", (.55, .42, .28), 5)

def sewing(mb, M):
    """sewing frame with a book not yet finished: violet thread, bare gatherings, the violet board waiting behind"""
    o = (.20, .105, .052); v = (.26, .115, .50); mb.box(.40, .26, .022, M, "polish", o, .005)
    for sx in (-1, 1):
        hx = [(sx * .178 + .0088 * math.cos(t), -.085 + .0088 * math.sin(t), .03 + t * .0011) for t in np.linspace(0, 2 * math.pi * 44, 520)]; mb.tube(hx, .0021, M, "polish", o, 4); mb.lathe([(.0085, .02), (.0085, .37), (.012, .375), (.001, .392)], M @ T(sx * .178, -.085, 0), "polish", o, 12); mb.lathe([(.017, .318), (.020, .324), (.020, .334), (.015, .340)], M @ T(sx * .178, -.085, 0), "polish", (.13, .06, .03), 16)
    mb.box(.40, .024, .020, M @ T(0, -.085, .339), "polish", o, .005); z = .022
    for i in range(13): t = R.uniform(.0065, .0085); mb.box(.27 + R.uniform(-.003, .003), .185, t * .9, M @ T(R.uniform(-.002, .002), .015 + R.uniform(-.002, .002), z) @ Rz(R.uniform(-.8, .8) if i < 11 else R.uniform(-4, 4)), "paper", (.62, .53, .40), .0028); z += t
    for x in (-.10, -.05, .0, .05, .10):
        mb.tube([(x, -.085, .345), (x, -.0835, .13), (x, -.082, .02)], .0016, M, "thread", (.62, .52, .38), 5)
        for k in range(11): mb.tube([(x - .006, -.0805, .027 + k * .0076), (x, -.0865, .029 + k * .0076), (x + .006, -.0805, .027 + k * .0076)], .0015, M, "vthread", (.40, .20, .75), 5)
    mb.tube([(.10, -.086, .108), (.135, -.10, .13), (.155, -.13, .08), (.17, -.145, .024), (.20, -.15, .023)], .0014, M, "vthread", (.40, .20, .75), 5)
    q = M @ T(-.012, .118, .022) @ Rx(-11); mb.box(.262, .012, .335, q, "leather", v, .003); f = q @ T(0, -.0066, 0)
    for x0, x1, z0, z1 in ((-.115, .115, .016, .019), (-.115, .115, .316, .319), (-.115, -.112, .016, .319), (.112, .115, .016, .319), (-.105, .105, .026, .0275), (-.105, .105, .3075, .309), (-.105, -.1035, .026, .309), (.1035, .105, .026, .309)): mb.box(x1 - x0, .0012, z1 - z0, f @ T((x0 + x1) / 2, 0, z0), "gilt", v, .0002)
    for i, (r, dx) in enumerate(((.062, 0), (.050, .005), (.038, .010), (.026, .014), (.014, .017))): mb.ring(r, .002, .0024, f @ T(dx, 0, .215) @ Rx(90), "gilt", v, 60)
def ruinbook(mb, M):
    """the second one: ice-blue boards standing ajar on a block of blank leaves, silver tooling, clamps still on"""
    c = (.16, .32, .46); w, h = .25, .36; mb.box(.30, .20, .018, M @ T(0, .02, 0), "polish", (.18, .09, .045), .004); B = M @ T(0, 0, .018) @ Rz(-16)
    for sg, a in ((-1, 27), (1, 0)):
        q = B @ T(-w / 2, .03, 0) @ Rz(-a if sg < 0 else 0); y = -.036 if sg < 0 else .036; mb.box(w, .009, h, q @ T(w / 2, y, 0), "cloth", c, .002)
        if sg < 0:
            f = q @ T(w / 2, y - .0052, 0)
            for x0, x1, z0, z1 in ((-.066, .110, .018, .021), (-.066, .110, .339, .342), (-.066, -.063, .018, .342), (.107, .110, .018, .342)): mb.box(x1 - x0, .0012, z1 - z0, f @ T((x0 + x1) / 2, 0, z0), "silver", (.62, .74, .86), .0002)
            for i, t in enumerate((.05, .09, .07, .13, .17, .115, .08, .06)): mb.box(.0085, .0012, t, f @ T(-.046 + i * .019, 0, .11), "silver", (.62, .74, .86), .0002)
            dk = (.055, .12, .21); mb.box(.046, .0016, h, q @ T(.023, y - .0052, 0), "leather", dk, .0004); mb.box(.0022, .0012, h, q @ T(.047, y - .0062, 0), "silver", (.62, .74, .86), .0002)
            for z0, sz in ((0, 1), (h, -1)): mb.add([(w, y - .0054, z0), (w - .052, y - .0054, z0), (w, y - .0054, z0 + sz * .052)], [[0, 1, 2][::-sz]], "leather", dk, q); mb.tube([(w - .054, y - .0056, z0 + sz * .001), (w - .001, y - .0056, z0 + sz * .054)], .0011, q, "silver", (.62, .74, .86), 5)
            mb.ring(.040, .002, .0024, f @ T(.022, 0, .25) @ Rx(90), "silver", (.62, .74, .86), 60, 200, 520 - 40)
    for i in range(9): q = B @ T(-w / 2, .012 + i * .0068, 0) @ Rz(-10 + i * 1.3); mb.box(w * .95, .0052, h * .95, q @ T(w * .475, 0, h * .02), "blank", (.60, .64, .66), .0018)
    for z in (.06, .12, .18, .24, .30): mb.tube([(-w / 2 - .003, .0, z), (-w / 2 - .010, .03, z), (-w / 2 - .003, .066, z)], .0030, B, "thread", (.55, .62, .68), 6)
    mb.tube([(-w / 2 - .008, .03, .06), (-w / 2 - .03, -.03, .05), (-w / 2 - .05, -.08, .004), (-w / 2 - .02, -.12, .002)], .0015, B, "ithread", (.45, .75, 1), 5)

def hourglass(mb, M, h=.24):
    for z in (0, h - .014): mb.lathe([(.055, 0), (.058, .004), (.058, .010), (.052, .014)], M @ T(0, 0, z), "polish", (.14, .065, .03), 28)
    for i in range(3): a = i * 2.094 + .5; mb.lathe([(.005, 0), (.0065, .03), (.004, .06), (.0065, h / 2 - .014), (.004, h - .09), (.0065, h - .05), (.005, h - .028)], M @ T(.045 * math.cos(a), .045 * math.sin(a), .014), seg=10)
    p = [(.0, .016), (.030, .018), (.038, .04), (.036, .07), (.020, h * .43), (.0045, h * .5), (.020, h * .57), (.036, h - .07), (.038, h - .04), (.030, h - .018), (.0, h - .016)]; mb.lathe(p, M, "glass", (.8, .9, 1), 28); mb.lathe([(.034, .019), (.035, .028), (.018, .048), (.001, .062)], M, "sand", (.75, .56, .30), 24); mb.lathe([(.004, h * .52), (.017, h * .57), (.026, h * .64), (.001, h * .635)], M, "sand", (.75, .56, .30), 24)
def inkwell(mb, M):
    mb.lathe([(.030, 0), (.034, .006), (.034, .030), (.024, .042), (.013, .046), (.013, .056), (.017, .058), (.016, .062), (.010, .062), (.009, .045), (.0, .04)], M, "glaze", (.025, .04, .075), 24); q = [(.0, .0, .03), (.02, .004, .10), (.055, .008, .19), (.105, .012, .275)]; mb.tube(q, [.0016, .0018, .0016, .0008], M, "paper", (.75, .70, .6), 6)
    for sg in (-1, 1):
        v = []; n = 16
        for i in range(n + 1): t = i / n; x, z = .022 + .083 * t, .105 + .170 * t; w = .016 * math.sin(math.pi * min(1, t * 1.02) ** .6) * (1 + .10 * math.sin(i * 2.1)); v += [(x, .006 + .006 * t, z), (x + sg * w * .85, .006 + .010 * t, z - sg * w * .5 + .006)]
        mb.add(v, [[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2] for i in range(n)], "feather", (.62, .60, .56), M)
def scroll(mb, M, l=.34, r=.022, tie=(.35, .06, .05)):
    mb.tube([(-l / 2, 0, r), (l / 2, 0, r)], r, M, "paper", (.62, .50, .32), 20); mb.tube([((-l / 2) - .002, r * .55 * (1 - t) * math.cos(t * 14), r + r * .55 * (1 - t) * math.sin(t * 14)) for t in np.linspace(0, .9, 30)], .0012, M, "paper", (.35, .25, .14), 4); mb.tube([(0, r * 1.05 * math.cos(a), r + r * 1.05 * math.sin(a)) for a in np.linspace(0, 6.28, 20, endpoint=False)], .0022, M, "cloth", tie, 5, True)
def telescope(mb, M, pitch=28):
    """brass refractor on a folding tripod, tube along +Y (towards the window)"""
    q = M @ T(0, 0, .25) @ Rx(pitch); mb.lathe([(.013, -.16), (.016, -.158), (.016, -.13), (.011, -.128), (.011, -.10), (.0155, -.098), (.0155, .0), (.019, .002), (.019, .012), (.0165, .014), (.0165, .13), (.021, .132), (.021, .20), (.024, .202), (.024, .218), (.020, .218), (.019, .20)], q @ Rx(-90), seg=22); mb.lathe([(.008, .19), (.012, .20), (.012, .225), (.018, .235), (.008, .245)], M, seg=14)
    for a in (20, 140, 265): x, y = math.cos(math.radians(a)), math.sin(math.radians(a)); mb.tube([(.008 * x, .008 * y, .20), (.085 * x, .085 * y, .0)], [.0065, .0045], M, "polish", (.15, .07, .035), 8)

def ladder(mb, M, h, w=.40):
    o = (.24, .135, .065)
    for sx in (-1, 1): mb.box(h, .055, .026, M @ T(sx * w / 2, 0, 0) @ Ry(-90) @ T(h / 2, 0, -.013), "polish", o, .005, 0); mb.lathe([(.034, -.011), (.038, -.008), (.038, .008), (.034, .011)], M @ T(sx * w / 2, 0, .034) @ Ry(90), "bright", (.72, .47, .2), 22)
    n = int(h / .27)
    for i in range(n): z = .20 + i * .27; mb.box(w + .02, .070, .024, M @ T(0, 0, z) @ Rx(0), "polish", o, .005); mb.box(w, .010, .012, M @ T(0, -.036, z + .010), "bright", (.72, .47, .2), .002)
    for sx in (-1, 1): mb.tube([(sx * w / 2, .0, h - .02), (sx * w / 2, .03, h + .035), (sx * w / 2, .085, h + .045), (sx * w / 2, .105, h + .012)], .007, M, "bright", seg=8)
def lantern(mb, M, power=1):
    mb.box(.13, .13, .014, M, "brass", (.72, .47, .2), .003); mb.box(.13, .13, .012, M @ T(0, 0, .20), "brass", (.72, .47, .2), .003)
    for sx in (-1, 1):
        for sy in (-1, 1): mb.box(.010, .010, .19, M @ T(sx * .056, sy * .056, .012), "brass", (.72, .47, .2), .002)
    mb.lathe([(.075, .212), (.05, .235), (.022, .262), (.018, .275), (.004, .28)], M, seg=4); mb.tube([(.03 * math.cos(a), 0, .305 + .03 * math.sin(a)) for a in np.linspace(0, 6.28, 20, endpoint=False)], .003, M, seg=6, closed=True); candle(mb, M @ T(0, 0, .014), .09, .016, power)

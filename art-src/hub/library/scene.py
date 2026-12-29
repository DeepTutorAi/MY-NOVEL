# blender -b --factory-startup -P scene.py -- <view top|stage|mid|end> [width] [samples] [tag]
import sys, os, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props import *
import props
A = sys.argv[sys.argv.index("--") + 1:]; VIEW = A[0]; WID = int(A[1]) if len(A) > 1 else 960; SPP = int(A[2]) if len(A) > 2 else 48; TAG = A[3] if len(A) > 3 else VIEW; t0 = time.time()
# The home page in a window of 1536 x 730 CSS pixels, with four stories: its height, and left, top, width and height of its three windows.
W, H, PH = 1536, 730, 3038; WIN = dict(stage=(228, 408, 1080, 161), mid=(228, 1850, 1080, 175), ground=(228, 2686, 1080, 352))
PX, FLOOR, D = 250.0, PH - 103.0, 7.0   # page pixels per metre at the page's depth, page y of the floor there, distance of the eye
SCROLL = dict(top=0, stage=max(0, WIN["stage"][1] + WIN["stage"][3] / 2 - H / 2), mid=WIN["mid"][1] + WIN["mid"][3] / 2 - H / 2, end=PH - H)[VIEW]; LEDGE = WIN["stage"][1] + WIN["stage"][3] - 28; CARD = WIN["mid"][1] + WIN["mid"][3] + 57; EYE = dict(top=460, stage=460, mid=CARD - 302, end=PH - 603)[VIEW]; DOWN = PH - 3038
def X(px): return (px - 768) / PX
def Z(py): return (FLOOR - py) / PX
ez = Z(EYE)
def at(px, py, y=0.0): k = (D + y) / D; return Vector((X(px) * k, y, ez + (Z(py) - ez) * k))   # what must be seen at this page pixel, y metres behind the page
lo = min(Z(SCROLL + H), ez + (Z(SCROLL + H) - ez) * 2.2) - .5; hi = max(Z(SCROLL), ez + (Z(SCROLL) - ez) * 2.2) + .5   # heights this view can see
s = setup(); rng = random.Random(41)
cd = bpy.data.cameras.new("eye"); cam = bpy.data.objects.new("eye", cd); s.collection.objects.link(cam); s.camera = cam; cam.location = (0, -D, ez); cam.rotation_euler = (math.pi / 2, 0, 0); cd.sensor_width = 36; cd.lens = 36 * D / (W / PX); cd.shift_y = (Z(SCROLL + H / 2) - ez) / (W / PX); cd.clip_end = 80; cd.dof.use_dof = True; cd.dof.focus_distance = D; cd.dof.aperture_fstop = 2.8
OAK, DARK, STONE = (.150, .078, .040), (.085, .043, .023), (.17, .175, .20)

# --- gutters: two bays of a tall case each side, three storeys, facing a little inward
WALLZ, STOREY = Z(452), Z(452) / 3; UP = WALLZ - 9.932
def arch(w, h0, rise, n=16, pointed=1.25):
    """right half and left half of a pointed arch: points from the left springing over the top to the right"""
    r = w * pointed / 1.0; hw = w / 2; cx = r - hw; a1 = math.acos(cx / r); k = rise / (r * math.sin(a1)); L = [(cx - r * math.cos(a), h0 + r * math.sin(a) * k) for a in np.linspace(0, a1, n)]; return L + [(-x, z) for x, z in L[-2::-1]]
def spandrel(mb, w, h0, h1, rise, th, M, m="oak", col=None):
    o = [(-w / 2, h1), (-w / 2, h0)] + arch(w * .985, h0, rise)[1:-1] + [(w / 2, h0), (w / 2, h1)]; n = len(o); v = [(x, y, z) for y in (0, th) for x, z in o]; mb.add(v, [list(range(n)), list(range(n, 2 * n))[::-1]] + [[i, i + n, (i + 1) % n + n, (i + 1) % n] for i in range(n)], m, col or OAK, M, np.array(v)[:, [0, 1, 2]] + R.uniform(0, 60), .1)
CORN = [(0, 0), (-.03, 0), (-.034, .02), (-.050, .030), (-.056, .05), (-.085, .066), (-.092, .088), (-.115, .096), (-.115, .125), (-.105, .13), (0, .13)]
def pilaster(mb, M, h, w=.105, d=.05, m="oak", col=OAK):
    mb.box(w, d, h, M @ T(0, d / 2 - .012, 0), m, col, .004, 2)
    for i in (-1, 0, 1): mb.box(w * .20, .014, h - .62, M @ T(i * w * .29, -.016, .34), m, col, .006, 2)
    for z, k, t in ((0, 1.30, .16), (.16, 1.16, .025), (h - .20, 1.15, .02), (h - .115, 1.22, .035), (h - .08, 1.34, .08)): mb.box(w * k, d + .03 * k, t, M @ T(0, d / 2 - .016 * k, z), m, col, .006, 0)
def case(mb, bk, M, z0, h, width, bays, rng, depth=.30, lod=1, tre=None, shelves=None):
    pw = .105; bw = (width - pw) / bays
    for i in range(bays + 1): pilaster(mb, M @ T(pw / 2 + i * bw, 0, z0), h - .13); mb.box(.026, depth, h - .1, M @ T(pw / 2 + i * bw, depth / 2 + .02, z0), "oakdark", DARK, .002, 2)
    for i in range(bays): mb.box(bw, .02, h, M @ T(pw / 2 + (i + .5) * bw, depth + .02, z0), "oakdark", (.05, .026, .015), .002, 2)
    mb.mould(CORN, width + .10, M @ T(width / 2, 0, z0 + h - .13), "oak", OAK); mb.box(width + .04, .06, .03, M @ T(width / 2, -.01, z0 + h - .16), "oak", OAK)
    n = int(width / .042)
    for i in range(n): mb.box(.022, .018, .026, M @ T((i + .5) * width / n, -.045, z0 + h - .155), "oak", OAK, .003)
    for b in range(bays):
        cx = pw / 2 + (b + .5) * bw; cw = bw - pw; z = z0 + .10; top = z0 + h - .16; mb.box(bw, depth, .10, M @ T(cx, depth / 2, z0), "oak", OAK, .004); q = M @ T(cx, .004, 0); spandrel(mb, cw + .01, top - .20, top, .15, .022, q); ar = arch(cw - .02, top - .20, .14); mb.tube([(x, -.004, zz) for x, zz in ar], .0085, q, "oak", OAK, 8)
        for sx in (-1, 1): mb.ring(.024, .010, .006, q @ T(sx * cw * .40, -.004, top - .045) @ Rx(90), "brass", seg=24); mb.lathe([(.013, 0), (.009, .006), (.001, .010)], q @ T(sx * cw * .40, -.001, top - .045) @ Rx(90), seg=14)
        ps = shelves[b] if shelves else None; k = 0; ztop = top - .19
        while z < ztop - .2:
            p = rng.uniform(.325, .42); p = ztop - z if ztop - z - p < .24 else p; vis = lo < z + p and z < hi
            if vis:
                fil = (tre or {}).get((b, k)); inside = M @ T(cx - cw / 2, .030, z)
                if fil: fil(bk, M @ T(cx, .13, z), cw, p - .03)
                else: row(bk, inside, cw, p - .03, rng, lod)
            z += p; k += 1
            if z < ztop - .1: mb.box(cw + .01, depth, .026, M @ T(cx, depth / 2 + .008, z - .026), "oak", OAK, .003); mb.box(cw, .012, .012, M @ T(cx, .006, z - .036), "oak", OAK, .004)
def t_globe(bk, M, w, h): bk.lathe([(.06, 0), (.062, .008), (.02, .022), (.010, .04), (.012, .06)], M @ T(-w * .2, 0, 0), "polish", (.12, .06, .03), 20); r = min(.10, h * .32); c = M @ T(-w * .2, 0, .065 + r); bk.lathe([(r * math.sin(a), -r * math.cos(a)) for a in np.linspace(.01, 3.13, 18)], c @ Rx(23), "earth", (.13, .17, .15), 30); bk.ring(r * 1.10, .012, .004, c @ Rx(90) @ Rz(0), seg=50); lying(bk, M @ T(w * .22, -.05, 0), [(.035, .19, .14), (.026, .18, .13), (.030, .165, .12)], rng)
def t_glass(bk, M, w, h): hourglass(bk, M @ T(w * .22, -.02, 0), min(.24, h * .8)); row(bk, M @ T(-w / 2, -.1, 0), w * .55, h, rng)
def t_scrolls(bk, M, w, h):
    for i in range(9): q = M @ T(-w * .18 + (i % 4 + (.5 if i // 4 % 2 else 0)) * .058, -.02, (i // 4) * .050) @ Rz(90 + rng.uniform(-6, 6)); scroll(bk, q, .22, .027, rng.choice([(.35, .06, .05), (.06, .12, .3), (.25, .18, .05)]))
    book(bk, .045, h * .8, .15, M @ T(-w * .40, -.09, 0), hue(rng), rng); book(bk, .034, h * .72, .15, M @ T(-w * .33, -.09, 0), hue(rng), rng)
def t_armil(bk, M, w, h): globe_stand(bk, M @ T(w * .12, 0, 0) @ S(.82), min(.105, h * .30)); lying(bk, M @ T(-w * .26, -.05, 0), [(.04, .19, .14), (.028, .175, .13)], rng)
def t_candle(bk, M, w, h): row(bk, M @ T(-w / 2, -.1, 0), w * .56, h, rng); bk.lathe([(.001, 0), (.052, 0), (.056, .010), (.050, .011), (.016, .007), (.015, .028), (.001, .028)], M @ T(w * .26, -.07, 0), seg=28); bk.tube([(.05 + .022 - .022 * math.cos(a), 0, .012 + .02 * math.sin(a)) for a in np.linspace(0, 6, 16)], .004, M @ T(w * .26, -.07, 0) @ Rz(-50), seg=6); candle(bk, M @ T(w * .26, -.07, .012), min(.10, h * .4), .013, .8, rng)
MAKE["earth"] = lambda n: m_plain(n, .35, 0, .6, .0006, 14)
TH = 7; SIDE = {1: T(2.165, .10, 0) @ Rz(-TH)}; SIDE[-1] = S(-1, 1, 1) @ SIDE[1]
TRE = {(1, 2): {(0, 3): t_globe, (1, 5): t_glass}, (-1, 2): {(0, 4): t_glass, (0, 6): t_scrolls}, (1, 1): {(0, 4): t_armil, (0, 1): t_scrolls}, (-1, 1): {(0, 3): t_globe, (0, 1): t_candle}, (1, 0): {(0, 4): t_glass, (0, 1): t_scrolls}, (-1, 0): {(0, 2): t_armil, (0, 5): t_candle}}
def gutters():
    for sd in (1, -1):
        mb, bk = MB(), MB(); M = SIDE[sd]
        for k in range(3):
            if k * STOREY > hi or (k + 1) * STOREY < lo: continue
            case(mb, bk, M, k * STOREY, STOREY, 1.72, 2, random.Random(100 + k * 7 + sd), tre=TRE[(sd, k)]); mb.tube([(-.02, -.135, (k + 1) * STOREY - .30), (1.75, -.135, (k + 1) * STOREY - .30)], .011, M, "bright", seg=10)
            for x in (.05, .86, 1.67): mb.tube([(x, -.02, (k + 1) * STOREY - .30), (x, -.135, (k + 1) * STOREY - .30)], .009, M, seg=8); mb.lathe([(.020, -.006), (.022, 0), (.020, .006)], M @ T(x, -.135, (k + 1) * STOREY - .30) @ Ry(90), seg=14)
        mb.obj(f"gutter-case{sd}", coll("gutter-case")); bk.obj(f"gutter-books{sd}", coll("gutter-books"))
    c = MB()
    for sd, py in ((-1, 640), (1, 772), (-1, 1500), (1, 1700), (-1, 2010), (1, 2235), (-1, 2470), (1, 2560), (-1, 2790), (1, 2860)):
        py += DOWN if py > 2300 else CARD - 2082 if py > 1000 else 0
        if SCROLL - 40 < py < SCROLL + H + 40: sconce(c, SIDE[sd] @ T(.0525, -.036, Z(py)) @ S(1.25), 1.0)
    n0 = len(CANDLES); c.obj("gutter-candles", coll("gutter-candles")); l = MB()
    for x, y, zc, p in CANDLES:   # what the flame gives back from the page side: it lets the light into the shelves
        if abs(x) > 2.0 and y < .1: lamp("POINT", (x + (.10 if x < 0 else -.10) * -3.2, y - .62, zc + .08), 5.2 * p, (1, .55, .22), "candle", .10)
    for sd in (1, -1): lamp("AREA", (sd * 1.7, -2.6, Z(SCROLL) + 1.6), dict(top=20, stage=20, mid=20, end=16)[VIEW], (.42, .62, 1), "moon", (.8, 1.2), (sd * 2.7, 0, Z(SCROLL + H * .62)))
    if VIEW in ("mid", "end"): k = 1 if VIEW == "mid" else 0; sd = -1; q = SIDE[sd] @ T(.50, -.40, k * STOREY + .10 * k); ladder(l, SIDE[sd] @ T(.56, -.49, k * STOREY + (.13 if k else 0)) @ Rx(-6.4), STOREY - .42 - (.13 if k else 0)); l.obj("gutter-ladder", coll("gutter-ladder"))

# --- top of the gutters: ashlar wall with tall windows
def window(mb, M, w, sill, spring, rise, wall, sky, depth=.26):
    """tracery, leading and the sky behind. M: origin at the window's axis on the wall face"""
    top = spring + rise; O = [(-w / 2, sill)] + arch(w, spring, rise, 20) + [(w / 2, sill)]
    for i, (gr, y, r) in enumerate(((.085, -.014, .030), (.040, .045, .026), (.004, .105, .022))): q = [(-w / 2 - gr, sill)] + arch(w + 2 * gr, spring, rise + gr, 20) + [(w / 2 + gr, sill)]; mb.tube([(x, y, z) for x, z in q], r, M, "stone", wall, 10)
    for gr0, y0, gr1, y1 in ((.085, 0, .040, .055), (.040, .055, .004, .115), (.004, .115, -.002, depth)):
        a, b = [[(x, y, z) for x, z in [(-w / 2 - g, sill)] + arch(w + 2 * g, spring, rise + g, 20) + [(w / 2 + g, sill)]] for g, y in ((gr0, y0), (gr1, y1))]; n = len(a); mb.add(a + b, [[i, i + 1, n + i + 1, n + i] for i in range(n - 1)], "stone", wall, M)
    y = .15; hw = w / 2
    def half(z): return hw if z <= spring else max(0, np.interp(z, [p[1] for p in O[1:21]], [-p[0] for p in O[1:21]]))
    mb.box(.026, .05, spring - sill + rise * .18, M @ T(0, y, sill), "stone", wall, .008)
    for sx in (-1, 1): mb.tube([(sx * w / 4 + x, y, z) for x, z in arch(w / 2, spring - .02, rise * .50, 12)], .0125, M, "stone", wall, 8)
    r = w * .20; cz = spring + rise * .50; mb.ring(r, .045, .024, M @ T(0, y, cz) @ Rx(90), "stone", wall, 40)
    for i in range(4): a = math.radians(45 + i * 90); mb.ring(r * .44, .035, .014, M @ T(r * .47 * math.cos(a), y, cz + r * .47 * math.sin(a)) @ Rx(90), "stone", wall, 22)
    z = sill + .13
    while z < spring: mb.box(w, .010, .008, M @ T(0, y, z), "iron", (.05, .05, .055), .002); z += .26
    st = .083; seg = []   # diamond quarries
    for sg in (-1, 1):
        for c in np.arange(-w - 3, w + 3, st):
            P = [(c + sg * t, sill + t * 1.35) for t in np.linspace(0, top - sill, 70)]; ins = [p for p in P if abs(p[0]) < half(p[1]) - .002]
            if len(ins) > 1: seg.append((ins[0], ins[-1]))
    for p, q in seg: L = math.dist(p, q); mb.tube([(p[0], y + .004, p[1]), (q[0], y + .004, q[1])], .0021, M, "iron", (.045, .045, .05), 4)
    mb.box(w + .26, .22, .055, M @ T(0, .02, sill - .055), "stone", tuple(c * 1.1 for c in wall), .012); mb.box(w + .20, .16, .05, M @ T(0, .045, sill - .105), "stone", wall, .010)
    sk = MB(); sw = max(w * 1.75, (top - sill + .5) * .62); z0 = sill - .06; sh = sw / .6; xa = max(-sw / 2, -w * .82); ua = xa / sw + .5; sk.add([(xa, .75, z0), (sw / 2, .75, z0), (sw / 2, .75, z0 + sh), (xa, .75, z0 + sh)], [[0, 1, 2, 3]], sky, (1, 1, 1), M, [(ua, 0, 0), (1, 0, 0), (1, 1, 0), (ua, 1, 0)]); return sk
def topwall():
    for sd in (1, -1):
        mb = MB(); M = SIDE[sd]; ax = (.475, 1.36); w = .50; sill, spring, rise = Z(424), Z(196), .52; z = WALLZ; hh = .165; k = 0
        while z < 13.4 + UP:
            x = -.02 - (k % 2) * .13; gapz = (z + hh / 2)
            while x < 2.2:
                L = R.uniform(.24, .40); a, b = max(x, -.02), min(x + L, 2.2); x = b
                for c in ax:
                    e = w / 2 + .10 if gapz < spring else ((w / 2 + .10) * math.sqrt(max(0, 1 - ((gapz - spring) / (rise + .12)) ** 1.7)) if gapz < spring + rise + .1 else 0)
                    if gapz < sill - .02 or e < .02: continue
                    if a < c - e < b: b2 = c - e; mb.box(b2 - a - .004, .12, hh - .005, M @ T((a + b2) / 2, .06 + R.uniform(-.004, .004), z), "stone", STONE, .009, tint=.22, wear=.2) if b2 - a > .02 else None; a = min(b, c + e)
                    elif c - e <= a < c + e: a = min(b, c + e)
                if b - a > .02: mb.box(b - a - .004, .12, hh - .005, M @ T((a + b) / 2, .06 + R.uniform(-.004, .004), z), "stone", STONE, .009, tint=.22, wear=.2)
            z += hh; k += 1
        for i, c in enumerate(ax): sk = window(mb, M @ T(c, 0, 0), w, sill, spring, rise, STONE, "skymoon" if (sd < 0) == (i == 0) else "skystar"); sk.obj("window-sky", coll("windows"))
        for dx, dy, r in ((-.030, -.02, .040), (.028, -.045, .026), (-.075, .035, .026)):
            pf = [(r * 1.7, 0), (r * 1.7, .06), (r * 1.25, .09), (r * 1.4, .11), (r, .14)] + [(r, .14 + i * .1) for i in range(1, 16)] + [(r * 1.25, 1.70), (r * 1.3, 1.73), (r, 1.76)] + [(r, 1.8 + i * .2) for i in range(1, 10)]; mb.lathe(pf, M @ T(dx, dy, WALLZ), "stone", STONE, 18)
        mb.box(.05, .95, 3.6, M @ T(-.045, .53, WALLZ), "stone", STONE, .01, 1)
        mb.mould(CORN, 1.95, M @ T(.86, .02, Z(60 - 250)), "stone", STONE); mb.obj(f"windows{sd}", coll("windows")); p = MB(); q = M @ T(.475, -.02, sill)
        if sd > 0: telescope(p, q @ T(.02, -.015, .0) @ Rz(-14) @ S(1.0), 34)
        else: lying(p, q @ T(-.13, -.04, 0), [(.036, .20, .15), (.028, .185, .14)], rng); candle(p, q @ T(.13, -.03, 0) @ T(0, 0, .006), .10, .014, .9); p.lathe([(.001, 0), (.045, 0), (.05, .010), (.044, .012), (.001, .006)], q @ T(.13, -.03, 0), seg=26)
        p.obj("window-things", coll("windows"))
        for i, c in enumerate(ax): a = M @ Vector((c, .06, (sill + spring + .3) / 2)); n = M.to_3x3() @ Vector((0, -1, -.35)); lamp("AREA", a, 15, (.42, .62, 1), "moon", (.42, 1.2), a + n)

# --- the far side of the tower: twelve flat walls, galleries, windows, all through haze
CY, AP = 2.5, 3.6; FW = 2 * AP * math.tan(math.radians(15))
def facet(a): return T(0, CY, 0) @ Rz(a) @ T(0, AP, 0)   # a = 0 is the wall straight ahead; local x along it, -Y inward
def far():
    c = coll("far"); variants = []
    for v in range(3):
        mb, bk = MB(), MB(); case(mb, bk, T(-FW / 2 + .02, 0, 0), 0, STOREY, FW - .04, 2, random.Random(900 + v), depth=.28, lod=0) if False else None
        global lo, hi; l0, h0 = lo, hi; lo, hi = -1, 99; case(mb, bk, T(-FW / 2 + .02, 0, 0), 0, STOREY, FW - .04, 2, random.Random(900 + v), depth=.28, lod=0); lo, hi = l0, h0; variants.append(mb.obj(f"far-case{v}", c) + bk.obj(f"far-books{v}", c))
    wm = MB(); STW = (.12, .125, .15); wall = wm.box(FW, .10, .62, T(0, .05, 0), "stone", STW, .01); wm.box(FW, .10, STOREY - 3.02, T(0, .05, 3.02), "stone", STW, .01)
    for sx in (-1, 1): wm.box(FW / 2 - .52, .10, 2.4, T(sx * (FW / 4 + .26), .05, .62), "stone", STW, .01, 2); pilaster(wm, T(sx * (FW / 2 - .05), -.02, 0), STOREY - .1, .12, .08, "stone", STW)
    spandrel(wm, 1.08, 2.25, 3.03, .72, .10, Matrix(), "stone", STW); sk = window(wm, T(0, 0, 0), .98, .62, 2.22, .74, STW, "skystar", .2); wm.mould(CORN, FW, T(0, 0, STOREY - .13), "stone", STW); winv = wm.obj("far-window", c) + sk.obj("far-window-sky", c)
    g = MB(); half = AP - .62; gw = 2 * (AP - .55) * math.tan(math.radians(15)); g.box(FW, .66, .07, T(0, -.31, -.07), "oak", OAK, .01); g.mould([(0, 0), (-.05, .02), (-.06, .06), (-.09, .075), (-.09, .13), (0, .13)], gw + .04, T(0, -.56, -.12), "oak", OAK); g.box(gw, .07, .045, T(0, -.55, .88), "polish", OAK, .012); g.box(gw, .05, .03, T(0, -.55, .06), "oak", OAK, .006)
    for i in range(11): g.lathe([(.016, .09), (.018, .12), (.012, .15), (.026, .27), (.022, .36), (.011, .48), (.014, .55), (.011, .60), (.020, .78), (.012, .84), (.020, .88)], T((i - 5) * gw / 11, -.55, 0), "polish", OAK, 10)
    for sx in (-1, 1): g.box(.085, .085, 1.02, T(sx * gw / 2, -.55, -.02), "polish", OAK, .01, 2); g.lathe([(.02, 0), (.045, .03), (.05, .055), (.035, .09), (.001, .10)], T(sx * gw / 2, -.55, 1.0), "bright", seg=16)
    galv = g.obj("far-gallery", c); kinds = {0: "w", 30: 0, -30: 1, 60: "w", -60: "w", 90: 2, -90: 0}
    for ob in sum(variants, []) + winv + galv: ob.hide_render = True
    for k in range(4):
        z = k * STOREY
        if k == 3: [inst(ob, facet(a) @ T(0, 0, z), c) for a in kinds for ob in galv]; continue
        if z > hi + 1.5 or z + STOREY < lo - .5: continue
        for a, kd in kinds.items():
            if k == 0: kd = {0: 1, 60: 1, -60: 2}.get(a, kd)
            for ob in (winv if kd == "w" else variants[(kd + k) % 3]): o = inst(ob, facet(a) @ T(0, 0, z), c); o.lightgroup = ob.lightgroup
            if k: [inst(ob, facet(a) @ T(0, 0, z), c) for ob in galv]
            if kd == "w": p = facet(a) @ Vector((0, -.1, z + 1.7)); lamp("AREA", p, 34, (.46, .64, 1), "moon", (.8, 1.7), facet(a) @ Vector((0, -2, z + .8)))
    d = MB()
    for k, a, x, dz, pw in ((0, 30, -.93, 1.75, 1), (0, -30, .93, 1.75, 1), (1, 30, -.93, 1.7, 1), (1, -30, .93, 1.7, 1), (0, 0, -.93, 1.75, 1), (2, 30, .0, 1.6, .7), (2, -30, .93, 1.6, .7), (1, 30, .0, 1.7, .8), (1, -30, .0, 1.7, .8)):
        if lo < k * STOREY + dz < hi: sconce(d, facet(a) @ T(x, -.045, k * STOREY + dz) @ S(1.5), pw * 1.6)
    d.obj("far-candles", coll("far-candles"))

# --- dome: ribs over the night, the band of constellations, the great armillary
def dome():
    c = coll("dome"); sp = 10.02 + UP; r = 3.78; m = MB(); m.ring(r, .16, .14, T(0, CY, sp), "stone", STONE, 96, 0, 180); m.ring(r - .06, .05, .16, T(0, CY, sp + .10), "bright", seg=96, a0=0, a1=180); RZ = 1.18
    for i in range(0, 13):
        a = math.radians(i * 15); p = [(r * math.cos(e) * math.cos(a), CY + r * math.cos(e) * math.sin(a), sp + r * RZ * math.sin(e)) for e in np.linspace(0, 1.45, 40)]; m.tube(p, np.linspace(.050, .030, 40), None, "polish", (.16, .10, .07), 8); m.tube([(x * .985, CY + (y - CY) * .985, z - .01) for x, y, z in p], np.linspace(.016, .010, 40), None, "bright", seg=6)
        if i < 12:
            for e in (.20, .43, .68, .95): rr = r * math.cos(e); a0, a1 = i * 15, i * 15 + 15; m.ring(rr, .030, .030, T(0, CY, sp + r * RZ * math.sin(e)), "iron", (.10, .085, .075), 8, a0, a1)
            q = [(a + math.radians(15) * u, .06 + .13 * math.sin(math.pi * min(u, 1 - u) * 1.0) ** .8 * 1.0) for u in np.linspace(0, 1, 15)]; m.tube([(r * .99 * math.cos(e) * math.cos(b), CY + r * .99 * math.cos(e) * math.sin(b), sp + r * RZ * math.sin(e)) for b, e in q], .014, None, "bright", seg=6)
    m.obj("dome-ribs", c); k = MB(); k.add([(-10.5, 13, 6.9 + UP), (10.5, 13, 6.9 + UP), (10.5, 13, 20.0 + UP), (-10.5, 13, 20.0 + UP)], [[0, 1, 2, 3]], "skydome", (1, 1, 1), None, [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)]); k.obj("dome-sky", c)
    b = MB(); zb = at(768, 52, CY + 2.9 - 0).z; rb = 2.9   # band of constellations
    b.ring(rb, .10, .03, T(0, CY, zb), "bright", seg=120, a0=20, a1=160)
    for i in range(-4, 5):
        a = 90 + i * 11.5; q = T(0, CY, zb) @ Rz(a - 90) @ T(0, rb - .03, 0) @ Rx(0); n = 40; th = np.linspace(0, 2 * math.pi, n, endpoint=False); rx, rz = .205, .150; b.add([(rx * math.cos(t), -.01, rz * math.sin(t)) for t in th], [list(range(n))], "medal", (1, 1, 1), q, [((i + 4 + .5 + .5 * math.cos(t)) / 9, .5 + .5 * math.sin(t), 0) for t in th])
        b.tube([(rx * 1.05 * math.cos(t), -.015, rz * 1.05 * math.sin(t)) for t in th], .017, q, "bright", seg=8, closed=True); b.lathe([(.001, -.02), (.020, -.012), (.024, 0), (.020, .012), (.001, .02)], q @ T(0, -.02, rz * 1.12), "bright", seg=14)
    b.obj("dome-band", c); g = MB(); p = at(884, 146, 1.9); rad = 1.14; armillary(g, T(*p) @ Rz(-18), rad, .045, 23.4, 24, .13, "bright", True, 160); g.tube([(p.x, p.y, p.z + rad), (p.x, p.y, p.z + 6)], .012, None, "bright", seg=8); g.obj("armillary", coll("armillary"))
    lamp("AREA", (1.5, 5.5, 16.5 + UP), 700, (.42, .60, 1), "moon", 3, (0, 1.5, 10 + UP)); lamp("AREA", (0, CY - 1, 9.6 + UP), 60, (.30, .48, 1), "moon", 3, (0, CY + 2.4, 12.6 + UP), only=c)
    ar = coll("armillary"); ar.objects.link(bpy.data.objects["dome-band"]); lamp("AREA", (p.x - 1.6, p.y - 2.4, p.z - 1.5), 60, (1, .62, .28), "candle", 1.3, p, only=ar, shine=True); lamp("AREA", (p.x + 2.2, p.y - 1.0, p.z + 1.8), 70, (.42, .62, 1), "moon", 1.6, p, only=ar, shine=True); lamp("AREA", (p.x - 2.4, p.y + 1.4, p.z + 1.2), 50, (.42, .62, 1), "moon", (.5, 2), p, only=ar, shine=True)

# --- strip 1: the ledge with the four volumes and the press
def snow(mb, M):
    for i in range(3): mb.box(.0022, .0012, .034, M @ T(0, 0, .30) @ Ry(i * 60) @ T(0, 0, -.017), "gilt", (.3, .3, .3), .0002)
    for i in range(6): q = M @ T(0, 0, .30) @ Ry(i * 60); [mb.box(.0018, .0012, .008, q @ T(0, 0, .0095) @ Ry(sg * 45), "gilt", (.3, .3, .3), .0002) for sg in (-1, 1)]
def moonm(mb, M): a = np.linspace(.6, 2 * math.pi - .6, 26); o = [(.017 * math.cos(t), 0, .30 + .017 * math.sin(t)) for t in a]; i = [(.006 + .0135 * math.cos(t), 0, .30 + .0135 * math.sin(t)) for t in a]; mb.add(o + i, [[k, k + 1, 27 + k, 26 + k] for k in range(25)], "gilt", (.3, .1, .1), M)
def wave(mb, M):
    for j in range(3): mb.tube([(x, 0, .288 + j * .011 + .0032 * math.sin(x * 420 + j)) for x in np.linspace(-.016, .016, 26)], .0013, M, "gilt", (.05, .2, .15), 5)
def house(mb, M): mb.tube([(-.017, 0, .300), (0, 0, .321), (.017, 0, .300)], .0014, M, "gilt", (.3, .05, .05), 5); mb.tube([(-.012, 0, .303), (-.012, 0, .283), (.012, 0, .283), (.012, 0, .303)], .0014, M, "gilt", (.3, .05, .05), 5); mb.tube([(0, 0, .283), (0, 0, .296)], .0020, M, "gilt", (.3, .05, .05), 5)
def stage():
    c = coll("strip-stage"); mb = MB(); z = Z(LEDGE); L = 4.36; mb.mould([(-.150, 0), (-.156, .010), (-.150, .018), (-.140, .022), (-.150, .028), (-.150, .044), (-.144, .050), (.20, .050), (.20, 0)], L, T(0, 0, z - .050), "polish", (.155, .078, .038)); mb.mould([(-.10, 0), (-.125, .02), (-.128, .035), (.18, .035), (.18, 0)], L, T(0, 0, z - .085), "oak", OAK)
    for x in (-1.93, -.655, .655, 1.93):
        sp = [(0, -.02 - .10 * math.cos(t) * (1 - t / 7), -.045 - .05 * math.sin(t) * (1 - t / 7) - t * .004) for t in np.linspace(-1.2, 4.6, 26)]; mb.tube([(x, y, z - .05 + q) for _, y, q in sp], np.linspace(.017, .007, 26), None, "oak", OAK, 8, flat=(1.7, 1)); mb.box(.05, .20, .035, T(x, .05, z - .115), "oak", OAK, .008)
    mb.tube([(-L / 2, .165, z + .085), (L / 2, .165, z + .085)], .0065, None, "bright", seg=8); [mb.lathe([(.013, 0), (.008, .008), (.005, .03), (.008, .05), (.005, .07), (.010, .085), (.001, .099)], T(x, .165, z), "bright", seg=12) for x in np.linspace(-2.05, 2.05, 13)]
    rr = random.Random(4); vol = [((.30, .285, .30), snow, .078, .425), ((.36, .125, .145), moonm, .088, .445), ((.028, .165, .115), wave, .098, .415), ((.30, .028, .026), house, .084, .435)]; x = X(560) if 0 else X(612)
    for i, (col, em, t, h) in enumerate(vol): q = T(x + t / 2, -.075 + (.012, 0, .006, .01)[i], z) @ Rz((3.5, 0, -2, 1.5)[i]); q = q if i else T(x - .012, -.07, z) @ T(-t / 2, 0, 0) @ Ry(0) @ T(t / 2 + t / 2, 0, 0) @ Rz(3); vb = MB(); book(vb, t, h, .235, q, col, rr, 1, True, 5, tuple(v * .22 for v in col), em); vb.obj(f"volume{i}", coll(f"volume{i}")); x += t + (.020, .016, .014, 0)[i]
    press(mb, T(X(905), -.01, z) @ Rz(-9))
    lying(mb, T(X(332), -.06, z), [(.052, .30, .21), (.040, .285, .20), (.034, .25, .18)], rr, [(.075, .045, .030), (.026, .040, .085), (.20, .125, .05)]); hourglass(mb, T(X(462), -.02, z) @ Rz(20), .27); inkwell(mb, T(X(526), -.075, z) @ S(1.15)); sheet(mb, T(X(500), -.055, z + .001) @ Rz(12), 0, .20, .15, .10)
    b = T(X(768), -.085, z); mb.lathe([(.001, 0), (.060, 0), (.066, .012), (.060, .013), (.018, .008), (.0165, .032), (.001, .032)], b, "bright", seg=32); mb.tube([(.062 + .024 - .024 * math.cos(a), 0, .014 + .022 * math.sin(a)) for a in np.linspace(0, 6, 18)], .0045, b @ Rz(-40), "bright", seg=6); candle(mb, b @ T(0, 0, .014), .125, .0155, 1.5)
    scroll(mb, T(X(1080), -.06, z) @ Rz(8), .36, .024); scroll(mb, T(X(1090), .02, z) @ Rz(-5), .33, .021, (.06, .12, .3)); scroll(mb, T(X(1085), -.022, z + .040) @ Rz(2), .30, .019, (.25, .18, .05)); b = T(X(1168), -.05, z); mb.lathe([(.001, 0), (.055, 0), (.060, .010), (.055, .011), (.016, .007), (.015, .03), (.001, .03)], b, "bright", seg=30); candle(mb, b @ T(0, 0, .012), .075, .0165, .7); lying(mb, T(X(1246), -.05, z), [(.045, .27, .2), (.032, .25, .18)], rr, [(.115, .035, .028), (.035, .072, .048)]); mb.ring(.085, .012, .006, T(X(1246), -.055, z + .077 + .090) @ Rx(80) @ Rz(0), "bright", seg=50); mb.ring(.062, .008, .004, T(X(1246), -.055, z + .077 + .090) @ Rx(80), "bright", seg=50); mb.box(.150, .012, .003, T(X(1246), -.063, z + .077 + .087) @ Ry(32), "bright", (.72, .47, .2), .001); mb.lathe([(.082, 0), (.082, .003)], T(X(1246), -.052, z + .077 + .090) @ Rx(80), "gilt", (.30, .17, .07), seg=40)
    mb.obj("ledge", c)
    lamp("AREA", (X(690), -1.5, z + .75), 14, (1, .66, .36), "candle", (.9, .4), (X(680), 0, z + .16), shine=True); lamp("AREA", (X(1090), -1.4, z + .7), 6.5, (1, .62, .30), "candle", (1.2, .4), (X(1090), 0, z + .10), shine=True); lamp("AREA", (X(400), -1.3, z + .6), 3, (1, .62, .30), "candle", (.8, .4), (X(400), 0, z + .10))
    # moonlight from the upper left, thrown through a barred window
    src = Vector((-2.6, -2.6, z + 2.6)); tgt = Vector((X(700), 0, z + .12)); lamp("SPOT", src, 1000, (.44, .66, 1), "moon", .035, tgt, spot_size=math.radians(24), spot_blend=.35); gb = MB(); f = (tgt - src).to_track_quat("-Z", "Y").to_matrix().to_4x4(); G = Matrix.Translation(src) @ f @ T(0, 0, -.9); [gb.box(.020, 1.0, .004, G @ T(u, 0, 0), "iron", bev=.001) for u in (-.115, 0, .115)]; [gb.box(1.0, .014, .004, G @ T(0, u, 0), "iron", bev=.001) for u in (-.14, -.02, .10)]; o = gb.obj("gobo", coll("lights"))[0]; o.visible_camera = o.visible_glossy = False

# --- strip 2: the reading table
def mid():
    c = coll("strip-mid"); mb = MB(); z = ez - 1.022; TB = (.135, .062, .030); y0, y1 = -.50, .56; xl, xr = -1.98, 2.06
    n = 5
    for i in range(n): w = (y1 - y0) / n; mb.box(xr - xl, w - .0015, .045, T((xl + xr) / 2, y0 + (i + .5) * w, z - .045), "polish", TB, .003, tint=.10, wear=.3)
    mb.mould([(-.012, 0), (-.02, .012), (-.012, .020), (-.028, .030), (-.028, .062), (-.02, .070), (0, .070), (0, 0)], xr - xl + .05, T((xl + xr) / 2, y0, z - .0712), "polish", TB); mb.box(xr - xl - .12, .05, .22, T((xl + xr) / 2, y0 + .06, z - .29), "oak", OAK);
    for x in (xl + .16, -.30, .30, xr - .16): mb.lathe([(.05, 0), (.075, .05), (.05, .12), (.10, .5), (.06, .9), (.045, .95), (.07, 1.0), (.07, 1.1)], T(x, y0 + .12, z - 1.35), "polish", OAK, 24)
    # lectern: turned foot, sloping desk with a ledge
    lx = X(772); s0 = 50; q = T(lx, .12, z); mb.lathe([(.22, 0), (.225, .012), (.20, .026), (.11, .042), (.055, .065), (.045, .09), (.065, .12), (.075, .15), (.050, .19), (.04, .24)], q, "polish", (.17, .082, .040), 40); K = T(lx, -.08, z + .135) @ Rx(s0); mb.box(1.16, .74, .030, K @ T(0, .37, -.030), "polish", (.17, .082, .040), .008); mb.box(1.22, .055, .075, K @ T(0, -.02, -.020), "polish", (.18, .088, .042), .012); mb.box(1.08, .60, .006, K @ T(0, .37, 0), "oak", OAK, .003)
    for sx in (-1, 1): mb.tube([(sx * .60 + .034 * (1 - t) * math.cos(t * 11) * sx, .03 + .034 * (1 - t) * math.sin(t * 11), .02) for t in np.linspace(0, .9, 26)], np.linspace(.011, .004, 26), K, "polish", OAK, 8); mb.box(.040, .74, .05, K @ T(sx * .595, .37, -.035), "polish", OAK, .010, 1)
    openbook(mb, K @ T(0, .345, .004), .535, .665, (.115, .030, .026), .050, .034, gk=3.4); mb.box(.022, .80, .0016, K @ T(.015, .31, .072), "cloth", (.30, .03, .03), .0004); mb.box(.022, .0016, .11, T(lx + .015, -.115, z + .055), "cloth", (.30, .03, .03), .0004)
    candelabrum(mb, T(X(564), .12, z) @ Rz(10), .47, .175, 1.7); globe_stand(mb, T(X(958), .06, z), .205)
    sewing(mb, T(X(478), -.12, z) @ Rz(12) @ S(1.12)); ruinbook(mb, T(X(1080), -.10, z) @ Rz(-6))
    rr = random.Random(9); lying(mb, T(X(338), -.10, z), [(.050, .33, .23), (.040, .31, .21), (.052, .32, .20), (.030, .29, .19), (.046, .30, .2), (.034, .28, .2), (.052, .29, .2), (.028, .26, .18), (.040, .27, .18)], rr); hz = lying(mb, T(X(1212), -.05, z), [(.055, .33, .24), (.042, .30, .21), (.036, .29, .2)], rr, [(.035, .072, .048), (.20, .045, .032), (.075, .045, .030)]); b = T(X(1206), -.05, z + hz); mb.lathe([(.001, 0), (.052, 0), (.058, .010), (.052, .011), (.016, .007), (.015, .03), (.001, .03)], b, "bright", seg=30); candle(mb, b @ T(0, 0, .012), .085, .0165, 1.2)
    sheet(mb, T(X(662), -.36, z + .002) @ Rz(-14), 1, .20, .27, .07); sheet(mb, T(X(694), -.31, z + .004) @ Rz(19), 3, .20, .27, .09, 1); sheet(mb, T(X(905), -.38, z + .002) @ Rz(26), 2, .19, .26, .08, 2); inkwell(mb, T(X(872), -.36, z) @ S(1.1)); scroll(mb, T(X(1000), -.34, z) @ Rz(-9), .32, .021); hourglass(mb, T(X(1150), .16, z), .27); mb.obj("table", c)
    lamp("AREA", K @ Vector((0, .36, .32)), 7, (1, .58, .20), "glow", (.9, .5), K @ Vector((0, .36, 2))); lamp("AREA", K @ Vector((0, .1, .30)), 2.0, (1, .58, .20), "glow", (.8, .3), T(lx, 0, z) @ Vector((0, -.8, 0)))
    lamp("AREA", (lx, -1.6, z + 1.0), 15, (1, .62, .30), "glow", (1.2, .5), K @ Vector((0, .36, 0)), shine=True)
    lamp("POINT", (X(478), -.62, z + .34), 1.1, (.50, .26, 1), "glow", .05); lamp("POINT", (X(1066), -.62, z + .36), .9, (.30, .70, 1), "glow", .04)

# --- strip 3: the floor
def floor():
    c = coll("floor"); mb = MB(); h = 4.2; mb.add([(-h, CY - h, 0), (h, CY - h, 0), (h, CY + h, 0), (-h, CY + h, 0)], [[0, 1, 2, 3]], "floor", (1, 1, 1), None, [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)]); mb.obj("floor", c); p = MB(); rr = random.Random(2)
    for px, py, a, n in ((622, 2838, 24, 1), (1050, 2812, -31, 2), (905, 2872, -14, 0), (452, 2806, 12, 3)): d = D * ez / ((py + DOWN - EYE) / PX); sheet(p, T(X(px) * d / D, d - D, .003) @ Rz(a), n, .36, .50, .035, rr.uniform(0, 3))
    p.obj("floor-sheets", coll("strip-ground")); f = MB()
    for px, py, hh in ((262, 2790, 1.05), (1276, 2796, 1.05)): d = D * ez / ((py + DOWN - EYE) / PX); candelabrum(f, T(X(px) * d / D, d - D, 0) @ Rz(rr.uniform(-25, 25)) @ S(1.55), .62, .17, 1.9)
    for px, py, n, sp in ((345, 2752, 4, .30), (455, 2722, 3, .24), (1090, 2720, 4, .26), (1196, 2750, 3, .30), (612, 2706, 2, .2), (926, 2706, 2, .2)):
        d = D * ez / ((py + DOWN - EYE) / PX); f.lathe([(.001, 0), (.20, 0), (.215, .012), (.20, .016), (.001, .010)], T(X(px) * d / D, d - D, 0), "brass", seg=36)
        for i in range(n): a = i * 6.28 / n + rr.random(); candle(f, T(X(px) * d / D + .105 * math.cos(a), d - D + .105 * math.sin(a), .012), rr.uniform(.09, .30), .030, .8)
    lamp("SPOT", (.5, CY + .4, 8.2), 2600, (.40, .60, 1), "moon", .10, (0, CY - .1, 0), spot_size=math.radians(19), spot_blend=.8)
    lantern(f, SIDE[1] @ T(.36, -.44, 0) @ Rz(20) @ S(1.35), 1.3); lying(f, SIDE[1] @ T(.66, -.34, 0), [(.06, .34, .25), (.05, .32, .24), (.045, .30, .22), (.04, .27, .2), (.05, .28, .2)], rr); lying(f, SIDE[-1] @ T(.24, -.32, 0), [(.055, .32, .24), (.045, .31, .22), (.04, .28, .2)], rr); f.obj("floor-things", coll("strip-ground"))
def flyers():
    m = MB()
    for v, px, py, y, sz, rx, rz, c, beat in (("top", 1450, 566, -.45, 1.15, 28, 35, (.07, .15, .10), 36), ("top", 100, 610, -.5, 1.0, 35, -40, (.38, .09, .06), 30), ("stage", 1448, 640, -.45, 1.1, 28, 35, (.07, .15, .10), 36), ("mid", 1448, 2058, -.5, 1.2, 28, 30, (.05, .08, .18), 34), ("end", 1420, 2430, -.45, 1.15, 30, 40, (.035, .072, .048), 40)):
        py += DOWN if v == 'end' else CARD - 2082 if v == 'mid' else 0
        if v == VIEW: flyer(m, T(*at(px, py, y)) @ Rz(rz) @ Rx(rx) @ S(sz), .12, .18, c, beat)
    for v, px, py, y, a, b, n in (("top", 1330, 640, -.8, 60, 20, 0), ("stage", 84, 736, -.6, 62, 22, 2), ("stage", 1462, 500, -.6, 58, -24, 0), ("mid", 62, 1690, -.6, 60, 24, 1), ("mid", 1395, 1930, -.7, 70, -20, 3), ("end", 204, 2592, -.6, 62, -24, 0)):
        py += DOWN if v == 'end' else CARD - 2082 if v == 'mid' else 0
        if v == VIEW: sheet(m, T(*at(px, py, y)) @ Rz(b) @ Rx(a), n, .17, .24, .5, b)
    if m.v: m.obj("flyers", coll("flyers"))

world((.10, .16, .34), .10); gutters(); far(); flyers()
if VIEW in ("top", "stage"): topwall(); dome(); stage()
if VIEW == "mid": mid()
if VIEW == "end": floor()
for x, y, z, p in CANDLES: lamp("POINT", (x, y - .012, z), 3.2 * p, (1, .56, .22), "candle", .012)
def proj(x, y, z): d = y + D; return ((x * D / d * PX + 768) / W, (FLOOR - (ez + (z - ez) * D / d) * PX - SCROLL) / H, d)
json.dump({"candles": [[*proj(x, y, z), p] for x, y, z, p in CANDLES], "view": VIEW}, open(os.path.join(WIP, TAG + ".json"), "w"))
print("T build", round(time.time() - t0, 1), "faces", sum(len(m.polygons) for m in bpy.data.meshes), "objects", len(bpy.data.objects), "candles", len(CANDLES), flush=True)
if "blend" in A: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "wip", TAG + ".blend"), compress=True)
render(TAG, WID, round(WID * H / W + .01), SPP); print("T all", round(time.time() - t0, 1))

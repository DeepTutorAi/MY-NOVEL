# blender -b --factory-startup -P gutter.py -- <cells|cornice|window0|window1|window2|ladder|sconce|lantern|pile0|pile1,...> [sample factor]
# Pieces of the side walls for any page height: seen straight on by a camera without perspective, turned like the draft's walls,
# lit by three even lights (from the left = candle, from the right = glow, from above = moon) that the shader mixes per candle.
import sys, os
args = sys.argv[sys.argv.index("--") + 1:]; JOBSG = args[0]; KG = args[1] if len(args) > 1 else "1"; sys.argv = sys.argv[:sys.argv.index("--") + 1] + ["dome", KG]   # bake.py builds nothing by itself for these names
__file__ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "bake.py"); code = open(__file__, encoding="utf8").read(); head, tail = code.split("\n# --- the layers that stand in the page column")
exec(compile(head, "bake.py", "exec"), globals())
lo, hi = -99, 99; TILT, YAW = 5.0, 7.0; PW, BW = .105, .8075; CW = BW - PW
def ortho(x0, x1, z0, z1, scale, yaw=YAW, y=0.0):
    """frames local wall metres x0..x1, z0..z1 on the wall's face; the right-hand wall as the reader sees it"""
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; q = Rz(yaw) @ Rx(90 - TILT); cd.type = "ORTHO"; cd.dof.use_dof = False; cd.shift_x = cd.shift_y = 0; w = (x1 - x0) * math.cos(math.radians(yaw)); h = (z1 - z0) * math.cos(math.radians(TILT)); cd.sensor_fit = "HORIZONTAL"; cd.ortho_scale = w
    cam.matrix_world = T(cx, y, cz) @ q @ T(0, 0, 12); return round(w * PX * scale), round(h * PX * scale)
def keys(candle=2.2, moon=1.5):
    for sx, g in ((-1, "candle"), (1, "glow")):
        d = bpy.data.lights.new(g, "SUN"); d.energy = candle; d.angle = math.radians(34); o = bpy.data.objects.new(g, d); coll("lights").objects.link(o); o.lightgroup = g; o.rotation_euler = Vector((-sx * .80, .72, -.12)).to_track_quat("-Z", "Y").to_euler(); o.visible_glossy = True; o.visible_camera = False
    d = bpy.data.lights.new("moon", "SUN"); d.energy = moon; d.angle = math.radians(50); o = bpy.data.objects.new("moon", d); coll("lights").objects.link(o); o.lightgroup = "moon"; o.rotation_euler = Vector((-.15, .75, -.80)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = False
keys(); world((1, 1, 1), .05); meta = {}
def reeds(mb, x, z0, z1): mb.box(PW, .05, z1 - z0, T(x, .013, z0), "oak", OAK, .004, 2); [mb.box(PW * .20, .014, z1 - z0, T(x + i * PW * .29, -.016, z0), "oak", OAK, .006, 2) for i in (-1, 0, 1)]
def shelfstack():
    """three bays of ten shelves, each bay with its own heights, between two more that only throw their shade"""
    mb, bk = MB(), MB(); rng = random.Random(77); Z1 = 3.92; cuts = []
    special = {(1, 1): t_globe, (1, 4): t_scrolls, (1, 8): t_glass, (2, 2): t_armil, (2, 6): t_scrolls, (2, 9): t_candle0, (3, 3): t_glass, (3, 5): t_globe, (3, 8): t_armil}
    for i in range(6): reeds(mb, i * BW, -.5, Z1 + .6); mb.box(.026, .30, Z1 + 1.1, T(i * BW, .17, -.5), "oakdark", DARK, .002, 2)
    for b in range(5):
        cx = (b + .5) * BW; mb.box(BW, .02, Z1 + 1.1, T(cx, .32, -.5), "oakdark", (.05, .026, .015), .002, 2); hs = [rng.uniform(.33, .43) for _ in range(10)]; k = Z1 / sum(hs); z = 0; cut = [0]
        for i, p in enumerate([.38] + [h * k for h in hs] + [.38]):
            z0 = z if i else -.38; mb.box(CW + .01, .30, .026, T(cx, .158, z0 - .026), "oak", OAK, .003); mb.box(CW, .012, .012, T(cx, .006, z0 - .036), "oak", OAK, .004)
            fil = special.get((b, i - 1)) if 0 < i < 11 else None
            if fil: fil(bk, T(cx, .13, z0), CW, p - .03)
            else: row(bk, T(cx - CW / 2, .030, z0), CW, p - .03, rng, 1)
            if i and i < 11: z += p; cut.append(z)
        cuts.append(cut)
    mb.obj("case", coll("cells")); bk.obj("books", coll("cells")); meta["cells"] = dict(bays=cuts[1:4], h=Z1)
def t_candle0(bk, M, w, h): row(bk, M @ T(-w / 2, -.1, 0), w * .98, h, rng)   # its candle is a sprite of its own
def cornice():
    """what closes one storey and starts the next: arch, moulding, rail, plinth"""
    mb = MB(); n = 5; W5 = BW * n; mb.mould(CORN, W5 + 1, T(W5 / 2, 0, -.13), "oak", OAK); mb.box(W5 + 1, .06, .03, T(W5 / 2, -.01, -.16), "oak", OAK); m = int(W5 / .042) + 8
    for i in range(m): mb.box(.022, .018, .026, T((i - 4) * .0425, -.045, -.155), "oak", OAK, .003)
    for i in range(n + 1):
        x = i * BW
        for zz, k, t in ((0, 1.30, .16), (.16, 1.16, .025)): mb.box(PW * k, .05 + .03 * k, t, T(x, .025 - .016 * k, zz), "oak", OAK, .006, 0)
        for zz, k, t in ((-.33, 1.15, .02), (-.245, 1.22, .035), (-.21, 1.34, .08)): mb.box(PW * k, .05 + .03 * k, t, T(x, .025 - .016 * k, zz), "oak", OAK, .006, 0)
        reeds(mb, x, -.60, -.15); reeds(mb, x, .18, .50)
        mb.tube([(x, -.02, -.30 - .17), (x, -.135, -.30 - .17)], .009, None, seg=8); mb.lathe([(.020, -.006), (.022, 0), (.020, .006)], T(x, -.135, -.47) @ Ry(90), seg=14)
    for b in range(n):
        cx = (b + .5) * BW; q = T(cx, .004, 0); mb.box(BW, .30, .10, T(cx, .15, 0), "oak", OAK, .004); spandrel(mb, CW + .01, -.36, -.16, .15, .022, q); ar = arch(CW - .02, -.36, .14); mb.tube([(x, -.004, zz) for x, zz in ar], .0085, q, "oak", OAK, 8)
        for sx in (-1, 1): mb.ring(.024, .010, .006, q @ T(sx * CW * .40, -.004, -.205) @ Rx(90), "brass", seg=24); mb.lathe([(.013, 0), (.009, .006), (.001, .010)], q @ T(sx * CW * .40, -.001, -.205) @ Rx(90), seg=14)
    mb.tube([(-.5, -.135, -.47), (W5 + .5, -.135, -.47)], .011, None, "bright", seg=10); mb.obj("cornice", coll("cornice"))
def windows(kind):
    """a bay of ashlar with a tall window, clear where the sky shows; kind 0 bare, 1 candle and books on the sill, 2 telescope"""
    mb = MB(); n = 3; w = .50; sill, spring, rise = Z(424) - WALLZ, Z(196) - WALLZ, .52; z = 0; hh = .165; k = 0; r2 = random.Random(5); W5 = n * BW
    while z < 2.1:
        x = -.6 - (k % 2) * .13; gapz = z + hh / 2
        while x < W5 + .6:
            L = r2.uniform(.24, .40); a, b = x, x + L; x = b
            for c in [(i + .5) * BW for i in range(n)]:
                e = w / 2 + .10 if gapz < spring else ((w / 2 + .10) * math.sqrt(max(0, 1 - ((gapz - spring) / (rise + .12)) ** 1.7)) if gapz < spring + rise + .1 else 0)
                if gapz < sill - .02 or e < .02: continue
                if a < c - e < b: b2 = c - e; mb.box(b2 - a - .004, .12, hh - .005, T((a + b2) / 2, .06 + r2.uniform(-.004, .004), z), "stone", STONE, .009, tint=.22, wear=.2) if b2 - a > .02 else None; a = min(b, c + e)
                elif c - e <= a < c + e: a = min(b, c + e)
            if b - a > .02: mb.box(b - a - .004, .12, hh - .005, T((a + b) / 2, .06 + r2.uniform(-.004, .004), z), "stone", STONE, .009, tint=.22, wear=.2)
        z += hh; k += 1
    for i in range(n):
        cx = (i + .5) * BW; spandrel(mb, w + .18, spring - .02, 2.2, rise + .07, .10, T(cx, .075, 0), "stone", STONE); mb.box(BW, .10, sill - .06, T(cx, .125, 0), "stone", STONE, .004)
        for sx in (-1, 1): mb.box(BW / 2 - w / 2 - .08, .10, 2.2, T(cx + sx * (BW / 4 + w / 4 + .04), .125, 0), "stone", STONE, .004)
        sk = window(mb, T((i + .5) * BW, 0, 0), w, sill, spring, rise, STONE, "skystar"); sk.__init__()
    for i in range(n + 1):
        for dx, dy, r in ((-.030, -.02, .036), (.028, -.045, .026), (.066, .0, .022)):
            pf = [(r * 1.7, 0), (r * 1.7, .06), (r * 1.25, .09), (r * 1.4, .11), (r, .14)] + [(r, .14 + j * .1) for j in range(1, 16)] + [(r * 1.25, 1.70), (r * 1.3, 1.73), (r, 1.76), (r, 2.2)]; mb.lathe(pf, T(i * BW + dx, dy, 0), "stone", STONE, 18)
    mb.obj("wall", coll("window")); p = MB(); q = T(1.5 * BW, -.02, sill); rr = random.Random(41)
    if kind == 2: telescope(p, q @ T(.02, -.015, 0) @ Rz(-14), 34)
    if kind == 1: lying(p, q @ T(.13, -.04, 0), [(.036, .20, .15), (.028, .185, .14)], rr); candle(p, q @ T(-.13, -.03, .006), .10, .014, .9); p.lathe([(.001, 0), (.045, 0), (.05, .010), (.044, .012), (.001, .006)], q @ T(-.13, -.03, 0), seg=26)
    if p.v: p.obj("things", coll("window"))
    c = Vector((1.5 * BW, .06, (sill + spring + .3) / 2))
    for i in range(n): lamp("AREA", c + Vector(((i - 1) * BW, 0, 0)), 15, (1, 1, 1), "moon", (.42, 1.2), c + Vector(((i - 1) * BW, -1, -.35)))
for j in JOBSG.split(","):
    for c in list(bpy.data.collections):
        if c.name != "lights": [bpy.data.objects.remove(o) for o in list(c.objects)]
    props.CANDLES.clear(); R.seed(7); rng = random.Random(41); box = None
    if j == "cells": shelfstack(); w, h = ortho(BW, 4 * BW, -.036, 3.92 - .036, 1.5); spp = 130; box = (3 * BW, 3.92)
    if j == "cornice": cornice(); w, h = ortho(2 * BW, 3 * BW, -.56, .44, 1.5); spp = 200; box = (BW, 1.0)
    if j.startswith("window"): windows(int(j[-1])); w, h = ortho(BW, 2 * BW, -.03, 1.83, 1.5); spp = 200; box = (BW, 1.86)
    if j == "ladder": m = MB(); ladder(m, T(0, 0, 0) @ Rx(-6.4), 2.90); m.obj("ladder", coll("x")); w, h = ortho(-.27, .27, -.03, 2.96, 1.25, y=.1); spp = 90; box = (.54, 2.99)
    if j == "sconce": m = MB(); sconce(m, S(1.25), 1.0); m.obj("sconce", coll("x")); w, h = ortho(-.10, .10, -.12, .24, 2.0); spp = 200; box = (.20, .36)
    if j == "lantern": m = MB(); lantern(m, Rz(20) @ S(1.35), 1.0); m.obj("lantern", coll("x")); w, h = ortho(-.16, .16, -.05, .50, 1.5); spp = 200; box = (.32, .55)
    if j == "pile0": m = MB(); lying(m, T(0, 0, 0), [(.06, .34, .25), (.05, .32, .24), (.045, .30, .22), (.04, .27, .2), (.05, .28, .2)], random.Random(3)); m.obj("pile", coll("x")); w, h = ortho(-.20, .20, -.05, .29, 1.5); spp = 200; box = (.40, .34)
    if j == "pile1": m = MB(); lying(m, T(0, 0, 0), [(.055, .32, .24), (.045, .31, .22), (.04, .28, .2)], random.Random(6)); m.obj("pile", coll("x")); w, h = ortho(-.20, .20, -.05, .19, 1.5); spp = 200; box = (.40, .24)
    if j == "flyers":
        m = MB()
        for r_, cv in enumerate(((.38, .09, .06), (.05, .12, .20))):
            for c_ in range(8): flyer(m, T(c_ * .36, 0, -r_ * .34) @ Rz(33) @ Rx(30), .12, .18, cv, 16 + 36 * math.cos(c_ / 8 * 2 * math.pi))
        m.obj("flyers", coll("x")); w, h = ortho(-.18, 8 * .36 - .18, -.34 * 1.5, .17, 1.5, yaw=0); spp = 150; box = (8 * .36 / math.cos(math.radians(YAW)), .68)
    if j == "stick": m = MB(); m.lathe([(.001, 0), (.052, 0), (.056, .010), (.050, .011), (.016, .007), (.015, .028), (.001, .028)], None, seg=28); m.tube([(.05 + .022 - .022 * math.cos(a), 0, .012 + .02 * math.sin(a)) for a in np.linspace(0, 6, 16)], .004, Rz(-50), seg=6); candle(m, T(0, 0, .012), .10, .013, .8, rng); m.obj("stick", coll("x")); w, h = ortho(-.10, .10, -.03, .19, 2.0); spp = 200; box = (.20, .22)
    pass_out("g-" + j, w, h, spp); b2 = cam.matrix_world.inverted(); wm = cd.ortho_scale; hm = wm * h / w
    json.dump(dict(css=[w and box[0] * math.cos(math.radians(YAW)) * PX, box[1] * math.cos(math.radians(TILT)) * PX], flames=[[(b2 @ Vector((x, y, z))).x / wm + .5, .5 - (b2 @ Vector((x, y, z))).y / hm] for x, y, z, p in props.CANDLES], **meta.get(j, {})), open(os.path.join(WIP, f"b-g-{j}.json"), "w"))
print("ALL", round(time.time() - t0, 1), "s")

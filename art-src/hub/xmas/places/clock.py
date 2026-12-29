# Behind the great clock face of the church tower: the glass, the works, the bell, and the town far below.
# Pictures: far (hills and roofs seen through the glass), wall (wall, face, window, floor), works (timber, iron, crate).
# Things: the wheels in turning steps, the bell in seven positions, pendulum bob, weight, owl, sleeping pigeon.
import sys, os, math, numpy as np; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from kit import *

CX, CY = 334, 151          # middle of the face
CLEAR, GLASS, RING = 47, 74, 80   # radius of the clear pane, of the milky glass, of the iron ring
FLOOR = 232                # where wall and floor meet
yy, xx = np.mgrid[:H, :W]
dist = np.hypot(xx + .5 - CX, yy + .5 - CY); turn = np.arctan2(yy + .5 - CY, xx + .5 - CX)
NIGHT, LANTERN, LAMPS = 211, 212, 204   # own circuits: the glass after dark, the forgotten lantern; the lamps of the church

# ---------------------------------------------------------------- far below: hills, river, roofs, the big tree of the square
F = Sheet(); r = np.random.default_rng(12)
def hill(base, high, seed, body, rim, tree, share):
    top = base - high * .5 - wobble(W, seed, high * .5, 46)
    for x in range(W): F.rect(x, top[x], x + 1, H, body); F.rect(x, top[x], x + 1, top[x] + 2, rim)
    q = np.random.default_rng(seed); x = 0
    while x < W:
        if q.random() < share:
            tall = int(q.integers(4, 8)); y = int(top[x]) + int(q.integers(0, 5))
            for k in range(tall): F.rect(x - k // 2, y - tall + k, x + k // 2 + 1, y - tall + k + 1, tree)
        x += int(q.integers(2, 6))
hill(170, 11, 5, "haze", "mist", "peri", .5); hill(179, 8, 9, "peri", "mist", "slate", .75)
F.rect(0, 180, W, 184, "slate")
home = lambda: int(r.integers(1, 181)) if r.random() > .06 else int(r.integers(181, 200))
def cottage(x, g, w, h, wall, side, cap):
    """a snowy gable seen from high above: more roof than wall"""
    t = w // 2; F.rect(x, g - h, x + w, g, wall); F.rect(x, g - h, x + 2, g, side)
    for k in range(t + 1): F.rect(x + k - 1, g - h - k, x + w - k + 1, g - h - k + 1, wall); F.rect(x + k - 1, g - h - k, x + k + 1, g - h - k + 1, cap); F.rect(x + w - k - 2, g - h - k, x + w - k + 1, g - h - k + 1, "white")
    for q in range(x + 3, x + w - 2, 4): F.rect(q, g - h + 1, q + 2, g - h + 3, "night", ("cream", "amber", "peach")[int(r.integers(3))], home())
for g, wide, walls, seed in ((190, (8, 12), ("slate", "slate", "mauve", "peri"), 1), (198, (11, 16), ("indigo", "mauve", "slate", "coral", "indigo"), 2), (210, (15, 22), ("plum", "indigo", "mauve", "plum"), 3)):
    F.rect(0, g - 2, W, H, ("peri", "slate", "indigo")[seed - 1]); x = -4
    while x < W:
        w = int(r.integers(*wide))
        if r.random() < .5: cottage(x, g, w, 4 + seed, walls[int(r.integers(len(walls)))], "night", "mist")
        else:
            wall = walls[int(r.integers(len(walls)))]; F.rect(x, g - 5 - seed, x + w, g, wall)
            for k in range(3 + seed): F.rect(x - 1 + k // 2, g - 5 - seed - k, x + w + 1 - k // 2, g - 4 - seed - k, "white" if k else "mist")
            for q in range(x + 2, x + w - 2, 4): F.rect(q, g - 3 - seed, q + 2, g - 1 - seed, "night", ("cream", "amber")[int(r.integers(2))], home())
        x += w + int(r.integers(0, 3))
F.fir(318, 199, 25, seed=4)
for k in range(11): F.px(318 - 5 + (k * 7) % 11, 180 + k * 1.5, "teal", ("red", "amber", "aqua", "cream")[k % 4], 250 + k % 4)
for dx, dy in ((0, -1), (-1, 0), (0, 0), (1, 0), (0, 1)): F.px(318 + dx, 172 + dy, "amber", "cream", 205)

# ---------------------------------------------------------------- the wall, the face and the floor
B = Sheet(); every = np.ones((H, W), bool)
def stones(mask, wide, high, wall, joint, light, share, holes, seed):
    """big calm blocks; most joints left out"""
    row = yy // high; off = (row % 2) * (wide // 2); col = (xx + off) // wide; q = np.random.default_rng(seed); lot = q.random((H // high + 2, W // wide + 3)); gap = q.random(lot.shape)
    B.put(mask, wall); B.put(mask & (lot[row, col] < share), light); B.put(mask & ((yy % high == high - 1) | ((xx + off) % wide == 0)) & (gap[row, col] > holes), joint)
stones(yy < FLOOR, 24, 11, "plum", "night", "mauve", .06, .62, 3)
B.put((yy > 146) & (yy < FLOOR) & (xx > 134) & (xx < 300), "plum")  # plain wall behind the wheels
B.put((yy >= 110) & (yy < 146) & (xx < 262), "plum")  # and behind the birds
# deep arch of cut stone around the face
collar = (dist < RING + 11) & (yy < FLOOR); B.put(collar, "mauve"); seam = np.abs(((turn / (2 * math.pi) * 26) % 1) - .5) > .47
B.put(collar & seam, "plum"); B.put((dist >= RING + 10) & collar, "night"); B.put((dist < RING + 3) & (turn < 2.9) & (turn > .1), "coral")
# iron ring, milky glass, clear pane
B.put(dist < RING, "ink"); B.put((dist < RING - 2) & (dist >= RING - 3), "slate"); B.put(dist < GLASS, "white", "haze", NIGHT)
shine = (dist < GLASS) & (dist > CLEAR); low = ((xx - CX) * .5 + (yy - CY)) > 38
B.put(shine & low, "mist", "peri", NIGHT); B.put(shine & (np.abs(((xx - CX) * .5 + (yy - CY)) - 38) < 2.2) & checker(), "mist", "peri", NIGHT)
for a, b in ((-74, 5), (-64, 2)): B.put(shine & (np.abs((xx - CX) + (yy - CY) * .8 - a) < b), "white", "mist", NIGHT)
B.put((dist < CLEAR + 3), "ink"); B.put(dist < CLEAR, None)
# twelve marks and the thin bars that hold the glass
for n in range(12):
    a = math.radians(n * 30); ux, uy = math.sin(a), -math.cos(a); along = (xx + .5 - CX) * ux + (yy + .5 - CY) * uy; across = np.abs(-(xx + .5 - CX) * uy + (yy + .5 - CY) * ux)
    big = n % 3 == 0; B.put((along > 53) & (along < 69) & (across < (2.6 if big else 1.3)), "ink")
    if big: B.put((along > 56) & (along < 66) & (across < .8), "amber")
# the ledge under the face, snow that came in through a cracked pane
B.rect(CX - 60, FLOOR - 5, CX + 60, FLOOR, "coral"); B.rect(CX - 60, FLOOR - 1, CX + 60, FLOOR, "plum")
# an open window in the thick wall, its sill deep in snow
WX, WY, WW, WH = 98, 152, 26, 40
arch = ((np.hypot((xx + .5 - WX - WW / 2), (yy + .5 - WY - WW / 2)) < WW / 2) | (yy >= WY + WW // 2)) & (xx >= WX) & (xx < WX + WW) & (yy < WY + WH)
wide = ((np.hypot((xx + .5 - WX - WW / 2), (yy + .5 - WY - WW / 2)) < WW / 2 + 5) | (yy >= WY + WW // 2)) & (xx >= WX - 5) & (xx < WX + WW + 5) & (yy < WY + WH)
B.put(wide, "mauve"); B.put(wide & (xx > WX + WW), "coral"); B.put(arch, None); B.rect(WX - 7, WY + WH, WX + WW + 7, WY + WH + 5, "coral"); B.rect(WX - 7, WY + WH + 5, WX + WW + 7, WY + WH + 6, "night")
B.snow(WX - 5, WX + WW + 5, WY + WH, 4, 8, 2.4, "haze")
# the floor: boards that run from side to side, wider the nearer they are
B.rect(0, FLOOR, W, H, "slate"); joints = [FLOOR]; y, step = FLOOR, 4.0
while y < H: y += step; step *= 1.22; joints.append(int(y))
q = np.random.default_rng(6)
for a, b in zip(joints, joints[1:]):
    B.rect(0, b - 1, W, b, "indigo"); x = int(q.integers(0, 90))
    while x < W: B.rect(x, a, x + 1, b, "indigo"); x += int(q.integers(70, 150))
B.rect(0, FLOOR, W, FLOOR + 1, "night")

# ---------------------------------------------------------------- timber, ladder, iron frame of the works, crate
K = Sheet()
def timber(x0, y0, x1, y1, thick, body="plum", light="mauve", dark="ink"):
    """a squared beam from point to point, light on its upper edge"""
    n = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / n, (y1 - y0) / n; along = (xx + .5 - x0) * ux + (yy + .5 - y0) * uy; across = -(xx + .5 - x0) * uy + (yy + .5 - y0) * ux
    if ux < 0 or (ux == 0 and uy > 0): across = -across
    m = (along >= 0) & (along <= n) & (np.abs(across) <= thick / 2); K.put(m, body); K.put(m & (across < -thick / 2 + 1.6), light); K.put(m & (across > thick / 2 - 1.4), dark)
    grain = m & (np.abs(across - thick * .12) < .6) & (((along // 13).astype(int) * 7) % 5 < 2); K.put(grain, "night")
timber(0, 34, W, 34, 18); timber(0, 141, 236, 141, 9); timber(140, 146, 140, FLOOR + 10, 9); timber(146, 172, 172, 146, 6)
K.rect(133, FLOOR + 7, 148, FLOOR + 11, "ink")
# the bed of the works and its iron frame
def iron(x0, y0, x1, y1, t): K.line(x0, y0, x1, y1, "deep", t); K.line(x0, y0, x1, y1, "teal", 1)
timber(166, 243, 296, 243, 9); K.rect(176, 247, 190, 252, "ink"); K.rect(270, 247, 284, 252, "ink")
for x0, x1 in ((172, 178), (286, 240)): iron(x0, 238, x1, 150, 4)
iron(170, 149, 250, 149, 4); iron(176, 196, 264, 196, 3); K.rect(166, 146, 173, 154, "coral", "amber", LAMPS); K.rect(247, 146, 254, 154, "coral", "amber", LAMPS)
K.rect(424, 43, 440, 46, "ink"); K.rect(429, 43, 435, 49, "ink")  # the iron the bell hangs from
# ladder up to the bell
for x in (468, 484): K.rect(x, 0, x + 3, FLOOR + 14, "plum"); K.rect(x, 0, x + 1, FLOOR + 14, "coral")
for y in range(6, FLOOR + 8, 11): K.rect(468, y, 487, y + 2, "mauve"); K.rect(468, y + 2, 487, y + 3, "ink")
# crate with the lantern and the open book
K.rect(92, 218, 130, 246, "mauve"); K.rect(92, 218, 130, 220, "coral"); [K.rect(92, y, 130, y + 1, "plum") for y in (227, 236)]; K.rect(92, 218, 95, 246, "coral"); K.rect(127, 218, 130, 246, "plum"); K.rect(90, 246, 132, 248, "ink")
K.line(96, 221, 126, 244, "plum", 2)
LX, LY = 101, 217
K.rect(LX - 4, LY - 1, LX + 5, LY + 1, "ink"); K.rect(LX - 3, LY - 10, LX + 4, LY - 1, "slate", "amber", LANTERN); K.rect(LX - 1, LY - 8, LX + 2, LY - 2, "haze", "cream", LANTERN); K.rect(LX - 4, LY - 12, LX + 5, LY - 10, "ink"); K.rect(LX - 2, LY - 14, LX + 3, LY - 12, "ink"); K.rect(LX - 1, LY - 17, LX + 2, LY - 16, "ink"); K.px(LX - 2, LY - 15, "ink"); K.px(LX + 2, LY - 15, "ink")
K.stamp(109, 211, letters(["..cccc...cccc..", ".cccccc.cccccc.", ".cfffcccccfffc.", "ccccccccccccccc", "cfffffcccfffffc", "rrrrrrrkrrrrrrr"]))

# lamp light: one wide round on the wall that runs on over the boards; the window and its snow stay cold
def round_light(cx, rx, up, down): return ((xx - cx) / rx) ** 2 + ((yy - FLOOR) / np.where(yy < FLOOR, up, down)) ** 2 < 1
cold = (xx > WX - 8) & (xx < WX + WW + 8) & (yy < WY + WH + 7)
bare = (yy < FLOOR) & ((dist < RING) | ((dist > RING + 11) & (xx > 134)))  # the wall behind the wheels stays in shade, so that they stand out
B.glow(round_light(222, 128, 92, 46), LAMPS, round_light(222, 84, 0.1, 30)); B.g[(B.i == LAMPS) & (cold | bare)] = NONE
K.glow(round_light(222, 140, 88, 60), LAMPS)
near = ((xx - LX) / 46) ** 2 + ((yy - LY + 6) / 36) ** 2 < 1; corner = (xx < 135) & (yy > 198)  # sill and post keep it in its corner
for q in (B, K): q.g[(q.i == LAMPS) & near & corner] = NONE; q.glow(near, LANTERN); q.g[(q.i == LANTERN) & ~corner] = NONE

# ---------------------------------------------------------------- the wheels
STEPS = 4  # turning steps from one tooth to the next
def wheel(teeth, spokes, step, body, light, dark, arm, hub, turn0):
    """a spoked wheel whose pitch radius equals its number of teeth, `step` quarter teeth onward from turn0; light falls from the upper left"""
    R = teeth; n = R + 3; size = 2 * n + 1; out = np.full((size, size), NONE, np.uint8); f = (np.arange(size * 4) + .5) / 4 - n - .5; X, Y = np.meshgrid(f, f)
    rad, ang = np.hypot(X, Y), np.arctan2(Y, X); now = turn0 + step * 2 * math.pi / teeth / STEPS
    tooth = np.cos(teeth * (ang - now)) > -.25 + .5 * (rad - R + 2) / 4
    rim = 6 if teeth > 20 else 4 if teeth > 14 else 3; inner = R - 2 - rim; core = max(3, R * .17)
    near = np.abs(((ang - now) / (2 * math.pi) * spokes + .5) % 1 - .5) * 2 * math.pi / spokes * rad; arms = near < (1.9 if teeth > 20 else 1.2 if teeth > 14 else .9)
    whole = (rad < R - 2) | ((rad < R + 2.2) & tooth); m = whole & ((rad > inner) | arms | (rad < core))
    cover = lambda q: q.reshape(size, 4, size, 4).mean((1, 3)) >= .5
    m, ring = cover(m), cover(rad > inner); g = np.arange(size) - n; gx, gy = np.meshgrid(g, g); rr = np.hypot(gx, gy); side = (gx + gy) / np.maximum(rr, 1)
    out[m] = IX[arm]; out[m & ring] = IX[body]; out[m & ring & (rr < inner + 1.5)] = IX[dark]; out[m & ring & (side > .75)] = IX[dark]
    out[m & (np.abs(rr - (R - 3)) < .6) & (side < -.35)] = IX[light]; out[m & (rr < core)] = IX[hub]; out[rr < core * .45] = IX["ink"]
    return out
# where each stands and which wheel drives it; a tooth of one meets a gap of the other
WHEELS = {"great": dict(at=(246, 196), teeth=36, spokes=6, way=1, look=("amber", "cream", "coral", "coral", "amber")),
          "second": dict(teeth=18, spokes=6, of="great", angle=-140, look=("red", "coral", "mauve", "red", "amber")),
          "third": dict(teeth=12, spokes=4, of="second", angle=166, look=("amber", "cream", "coral", "coral", "red")),
          "barrel": dict(teeth=16, spokes=4, of="great", angle=159, look=("coral", "peach", "mauve", "coral", "amber"))}
things = {}; places = {}
for name, v in WHEELS.items():
    if "of" in v:
        u = WHEELS[v["of"]]; a = math.radians(v["angle"]); reach = u["teeth"] + v["teeth"]; v["at"] = (u["at"][0] + reach * math.cos(a), u["at"][1] + reach * math.sin(a)); v["at"] = tuple(round(k) for k in v["at"])
        a = math.atan2(v["at"][1] - u["at"][1], v["at"][0] - u["at"][0]); v["way"] = -u["way"]; v["turn"] = a + math.pi - (math.pi - u["teeth"] * (a - u["turn"])) / v["teeth"]
    else: v["turn"] = .05
    many = STEPS * v["teeth"] // v["spokes"]
    for k in range(many): things[f"{name}{k}"] = wheel(v["teeth"], v["spokes"], k * v["way"], *v["look"], v["turn"])
    places[name] = [v["at"][0] - v["teeth"] - 3, v["at"][1] - v["teeth"] - 3, many]

# ---------------------------------------------------------------- the bell in seven positions, hung at the middle of its upper edge
def bell(degrees):
    n = 60; f = np.arange(2 * n) - n + .5; X, Y = np.meshgrid(f, np.arange(82) + .5); a = math.radians(degrees); x, y = X * math.cos(a) + Y * math.sin(a), -X * math.sin(a) + Y * math.cos(a)
    out = np.full(X.shape, NONE, np.uint8); half = np.interp(y, [0, 4, 10, 20, 34, 46, 54, 58, 64], [5, 6, 17, 20, 22, 25, 31, 36, 37]); m = (y >= 3) & (y < 64) & (np.abs(x) <= half); u = x / np.maximum(half, 1)
    c = (y > 56) & (y < 73) & (np.abs(x + degrees * .35) < 1.6) | (np.hypot(x + degrees * .35, y - 71) < 5); out[c] = IX["ink"]
    for lo, hi, p in ((-1, -.72, "mauve"), (-.72, -.42, "coral"), (-.42, .1, "amber"), (.1, .5, "coral"), (.5, .82, "mauve"), (.82, 1.1, "plum")): out[m & (u >= lo) & (u < hi)] = IX[p]
    out[m & (np.abs(u + .3) < .07) & (y > 12) & (y < 50)] = IX["cream"]
    for q in (13, 44): out[m & (np.abs(y - q) < .8)] = IX["plum"]
    out[m & (y > 60.5)] = IX["plum"]; out[m & (np.abs(y - 58) < .7) & (u < .3)] = IX["cream"]
    return out
for k in range(7): things[f"bell{k}"] = bell((k - 3) * 8)

# ---------------------------------------------------------------- small things
def disc(rad, paints):
    n = int(rad + 1); g = np.arange(-n, n + 1); gx, gy = np.meshgrid(g, g); rr = np.hypot(gx, gy); out = np.full(gx.shape, NONE, np.uint8)
    out[rr <= rad] = IX[paints[1]]; out[(rr <= rad) & (gx + gy > rad * .6)] = IX[paints[2]]; out[(rr <= rad) & (np.abs(rr - rad * .62) < .6) & (gx + gy < 0)] = IX[paints[0]]; out[(rr <= rad) & (rr > rad - 1) & (gx + gy > 0)] = IX[paints[3]]; return out
# a big wheel right before the eye, cut by the lower edge of the plate
for k in range(24): things[f"fore{k}"] = wheel(54, 9, -k, "night", "slate", "ink", "ink", "night", .02)[:66]
things["bob"] = disc(9.3, ("cream", "amber", "coral", "mauve")); things["cap"] = disc(4.3, ("cream", "amber", "coral", "plum")); things["tail"] = disc(4.3, ("ink", "ink", "ink", "ink"))
w = np.full((28, 13), NONE, np.uint8); w[3:, :] = IX["indigo"]; w[3:, :3] = IX["slate"]; w[3:, 10:] = IX["night"]; w[3:5, :] = IX["amber"]; w[22:24, :] = IX["amber"]; w[24:, 1:12][-1:] = IX["ink"]; w[0:3, 5:8] = IX["ink"]; things["weight"] = w
things["doze"] = letters(["...ssss..", ".sshhhhs.", "shhhhhhhs", "shheehhhe", ".seeeeeee", "...o.o..."])
OWL = ["..mm......mm..", "..mmmmmmmmmm..", ".mmccccccccmm.", ".mcaaaccaaacm.", ".mcakaccakacm.", ".mcaaaooaaacm.", ".mmcccoocccmm.", "..mmccccccmm..", ".mmffcffcffmm.", "mmpcfccfccfpmm", "mmpffcffcffpmm", "mmpcfccfccfpmm", "mmpffcffcffpmm", ".mpcfccfccfpm.", ".mppffcffcppm.", "..mppccccppm..", "...mooccoom...", "....oo..oo...."]
things["owl0"] = letters(OWL); things["owl1"] = letters([*OWL[:3], ".mccccccccccm.", ".mckkkcckkkcm.", ".mccccooccccm.", *OWL[6:]])
things["owl2"] = letters([*OWL[:3], ".aaaccaaacmmm.", ".akaccakacmmm.", ".aaaooaaacmmm.", ".cccooccccmmm.", *OWL[7:]])
things["glide0"] = letters(["mm..............mm", ".mmm...mmm....mmm.", "..mommmcccmmmoom..", "...ooomccccmooo...", "......mcaacm......", ".......cccc.......", "........oo........"])
things["glide1"] = letters([".......mmm........", "......mcccm.......", "...oommccccmmoo...", ".moommmcaacmmmoom.", "mmo....cccc....omm", "m.......oo.......m"])

if __name__ == "__main__":
    props, at = sheet(things, 512)
    write("clock", {"far": F.pack(), "wall": B.pack(), "works": K.pack(), "props": props},
          {"props": at, "wheels": places, "face": [CX, CY], "lantern": [LX, LY - 5], "joints": joints})

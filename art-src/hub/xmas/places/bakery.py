# The back lane behind the bakery: a tall plaster house on the left, the low warm bakehouse on the right, between them a lane that runs
# back to an arch. Pictures: far (roofs and the church), inside (what is seen through the bakery's window and door), lane, near.
import sys, os, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE)); os.chdir(os.path.dirname(HERE))
from kit import *
r = np.random.default_rng(12)
GROUND = 214                                  # where the walls meet the snow
LIGHT, INSIDE, OVEN = 211, 212, 213 # local circuits: light thrown out on the lane, the bakehouse, its fire
WIN = (326, 152, 424, 196); DOOR = (284, 168, 306, GROUND); BULB = ("red", "amber", "aqua", "coral"); DIM = ("plum", "mauve", "deep", "mauve")
M = lambda s, x0, y0, x1, y1: s.poly([(x0, y0), (x1 - 1, y0), (x1 - 1, y1 - 1), (x0, y1 - 1)])

# ---------------------------------------------------------------- far: roofs over the lane and the church
F = Sheet()
top = 126 + wobble(W, 5, 5, 60)
for x in range(W): F.rect(x, top[x], x + 1, 230, "peri"); F.rect(x, top[x], x + 1, top[x] + 3, "haze")
for k in range(70): x = int(r.integers(0, W)); h = int(r.integers(5, 10)); [F.rect(x - q // 2, top[x] + 3 - h + q, x + q // 2 + 1, top[x] + 4 - h + q, "slate") for q in range(h)]
def house(x, y, w, wall, side, home, kind="side"):
    F.rect(x, y, x + w, 230, wall); F.rect(x, y, x + 3, 230, side)
    if kind == "gable":
        for k in range(w // 2 + 2): F.rect(x + k - 1, y - k, x + w - k + 1, y - k + 1, wall); F.rect(x + k - 2, y - k - 1, x + k + 1, y - k + 1, "white"); F.rect(x + w - k - 1, y - k - 1, x + w - k + 2, y - k + 1, "white")
    else:
        for k in range(9): F.rect(x - 2 + k // 2, y - k, x + w + 2 - k // 2, y - k + 1, "white" if k > 1 else "mist")
    for q in range(x + 6, x + w - 5, 8): F.rect(q, y + 7, q + 4, y + 13, "indigo", "cream", home); home += 1
    return home
n = 20
for x, y, w, wall, kind in ((200, 146, 34, "slate", "side"), (232, 139, 24, "mauve", "gable"), (300, 128, 34, "slate", "side"), (336, 124, 26, "mauve", "gable"), (366, 130, 40, "slate", "side"), (408, 126, 24, "slate", "gable"), (456, 128, 36, "mauve", "side"), (494, 124, 28, "slate", "gable"), (524, 130, 40, "slate", "side")): n = house(x, y, w, wall, "indigo", n, kind)
# the church, between the title and the roof of the bakery
cx = 254; F.rect(cx - 9, 118, cx + 9, 230, "slate"); F.rect(cx - 9, 118, cx - 5, 230, "indigo"); F.rect(cx - 10, 116, cx + 10, 119, "white")
for k in range(30): d = int(8.5 * (1 - k / 30)); F.rect(cx - d, 115 - k, cx + d + 1, 116 - k, "slate"); F.rect(cx - d, 115 - k, cx - d // 3, 116 - k, "indigo"); F.rect(cx + d - (2 if k < 14 else 1), 115 - k, cx + d + 1, 116 - k, "white" if k % 8 < 6 else "mist")
F.rect(cx, 80, cx + 1, 87, "indigo"); F.rect(cx - 2, 82, cx + 3, 83, "indigo")
F.put(F.disc(cx + .5, 127.5, 4.5), "mist", "cream", 204); [F.rect(q, 136, q + 3, 143, "night", "amber", 204) for q in (cx - 4, cx + 2)]

# ---------------------------------------------------------------- inside the bakehouse (night: seen only while its lamps burn)
I = Sheet(); lit = lambda x0, y0, x1, y1, off, on: I.rect(x0, y0, x1, y1, off, on, INSIDE)
lit(276, 140, 440, 222, "night", "peach"); lit(276, 140, 440, 160, "ink", "coral"); lit(276, 159, 440, 160, "ink", "mauve")
yy, xx = np.mgrid[:H, :W]; tiles = (yy > 160) & (yy < 222) & (xx > 318) & (xx < 440) & (((yy % 6) == 0) | (((xx + (yy // 6 % 2) * 5) % 10) == 0)); I.put(tiles & (r.random((H // 6 + 1, W // 10 + 2))[yy // 6, (xx + (yy // 6 % 2) * 5) // 10] < .55), "night", "coral", INSIDE)
# the oven: a brick dome with a round mouth
ox, oy = 344, 190
dome = I.disc(ox, 188, 21, 27) & (yy < 222); I.put(dome, "plum", "mauve", INSIDE); I.put(dome & ((yy % 5 == 0) | ((xx + (yy // 5 % 2) * 4) % 8 == 0)), "night", "plum", INSIDE); I.put(I.disc(ox - 3, 186, 17, 23) & ~I.disc(ox, 188, 18, 23) & dome, "mauve", "coral", INSIDE)
mouth = (I.disc(ox, 184, 11, 11) & (yy < 185)) | M(I, ox - 11, 184, ox + 12, 192); I.put(np.roll(mouth, -2, 0) | np.roll(mouth, 2, 1) | np.roll(mouth, -2, 1), "ink", "cream", INSIDE); I.put(mouth, "ink", "red", INSIDE); I.put(I.disc(ox, 187, 8, 7) & (yy < 192), "ink", "amber", INSIDE); core = I.disc(ox + 1, 189, 5, 5) & (yy < 192); I.put(core, "amber", "cream", OVEN); I.put(core & (yy > 188) & (np.abs(xx - ox - 1) < 3), "ink", "cream", INSIDE)
lit(ox - 14, 192, ox + 15, 194, "ink", "plum")
# a blue dresser with the bread of the night; the baker works before it
lit(367, 166, 427, 222, "ink", "deep"); lit(367, 164, 427, 167, "night", "teal"); lit(367, 164, 369, 222, "night", "teal"); lit(394, 166, 395, 200, "night", "teal")
for y in (177, 188):
    lit(369, y, 427, y + 2, "night", "teal")
    for k in range(7):
        x = 371 + k * 8 + (k > 2); c = ("amber", "peach", "amber", "coral")[(k + y) % 4]; lit(x, y - 4, x + 6, y, "plum", c); lit(x + 1, y - 5, x + 5, y - 4, "plum", "cream" if k % 2 else c); lit(x + 5, y - 3, x + 6, y, "plum", "mauve")
# lamp over the table
I.rect(371, 140, 372, 157, "ink"); [I.rect(371 - k, 156 + k // 2, 373 + k, 157 + k // 2, "ink", "deep", INSIDE) for k in range(9)]; lit(366, 161, 378, 163, "plum", "cream"); lit(368, 163, 376, 164, "plum", "white")
# seen through the door: a sack of flour, a coat on a hook
lit(280, 160, 312, 222, "ink", "peach"); lit(280, 160, 289, 222, "ink", "coral"); lit(296, 176, 303, 194, "night", "teal"); lit(297, 194, 302, 197, "night", "deep"); lit(288, 203, 299, 216, "indigo", "cream"); lit(290, 200, 297, 203, "indigo", "cream"); lit(288, 212, 299, 216, "night", "peach"); lit(291, 203, 296, 204, "night", "coral")

# ---------------------------------------------------------------- the lane
L = Sheet()
# the snow on the ground: in shade, brighter where few people walk
L.rect(0, GROUND - 14, W, H, "mist")
a, b = wobble(W, 21, 2, 17), wobble(W, 22, 2, 23)
for x in range(W): L.rect(x, 224 + a[x], x + 1, 246 + b[x], "haze")
for k in range(46): x, y = int(r.integers(0, W)), int(r.integers(222, 248)); L.rect(x, y, x + int(r.integers(5, 17)), y + 1, "mist" if r.random() < .7 else "peri")
for k in range(16): x, y = int(r.integers(0, W)), int(r.integers(250, 300)); L.rect(x, y, x + int(r.integers(10, 30)), y + 1, "white")
# the lane goes back between the houses to an arch
L.put(L.poly([(204, GROUND), (222, 200), (256, 200), (274, GROUND)]), "mist"); L.put(L.poly([(226, GROUND), (234, 200), (246, 200), (254, GROUND)]), "haze")
L.put(L.poly([(204, 0), (222, 60), (222, 201), (204, GROUND + 1)]), "indigo"); [L.line(204, y, 222, 190 + (y - 190) * .72, "night") for y in (150, 174, 198)]
L.rect(222, 150, 256, 201, "indigo"); L.rect(222, 150, 256, 151, "slate"); arch = (L.disc(239, 181, 9.5, 11) & (yy < 182)) | M(L, 230, 181, 249, 201)
L.put(np.roll(arch, 2, 1) | np.roll(arch, -2, 1) | np.roll(arch, -2, 0), "slate"); L.put(arch, "slate", "mauve", 200); L.put(arch & (yy > 193), "haze", "peach", 200); L.rect(234, 180, 236, 196, "peri", "coral", 200); L.rect(241, 182, 246, 194, "peri", "coral", 200); L.rect(242, 184, 245, 188, "night", "cream", 200)
for k in range(9): L.rect(219 + k // 2, 150 - k, 260 - k // 2, 151 - k, "white" if k > 1 else "haze")
L.window(226, 158, 5, 7, "night", "cream", 61, "slate"); L.window(247, 158, 5, 7, "night", "amber", 62, "slate")
# ---- the plaster house
L.rect(0, 0, 204, GROUND, "slate"); L.rect(0, 0, 204, 40, "indigo")
for x0, y0, w, h in ((150, 134, 26, 5), (92, 134, 12, 4), (60, 100, 18, 5), (30, 160, 22, 6), (168, 192, 16, 4)): L.rect(x0, y0, x0 + w, y0 + 1, "peri"); L.rect(x0 + 3, y0 + 1, x0 + w - 5, y0 + h, "peri"); L.rect(x0 + 5, y0 + h - 2, x0 + w - 9, y0 + h - 1, "slate")
L.rect(0, 203, 204, GROUND, "indigo"); L.rect(0, 203, 204, 204, "peri"); [L.rect(x, 204, x + 1, GROUND, "night") for x in range(6, 204, 13)]; L.rect(0, 209, 204, 210, "night")
L.rect(201, 0, 204, GROUND, "peri"); L.rect(0, 143, 204, 146, "peri"); L.rect(0, 146, 204, 147, "indigo"); L.snow(0, 205, 142, 3, 31, 1.4, "haze")
# drainpipe
L.rect(191, 0, 194, 206, "night"); L.rect(191, 0, 192, 206, "indigo"); [L.rect(189, y, 196, y + 2, "ink") for y in (60, 118, 164)]; L.rect(187, 206, 194, 209, "night"); L.icicles(186, 190, 209, 3, 2, .9)
# windows: a neighbour upstairs who stays up, one downstairs
def pane(x, y, w, h, circuit, shutter="mauve"):
    L.rect(x - 2, y - 2, x + w + 2, y + h + 2, "plum"); L.rect(x, y, x + w, y + h, "night", "cream", circuit); L.rect(x, y, x + w, y + 4, "indigo", "amber", circuit); L.rect(x, y + 4, x + 4, y + h, "indigo", "peach", circuit); L.rect(x + w - 4, y + 4, x + w, y + h, "indigo", "peach", circuit)
    L.rect(x + w // 2, y, x + w // 2 + 1, y + h, "plum"); L.rect(x, y + h // 2, x + w, y + h // 2 + 1, "plum")
    for q in (x - 11, x + w + 2): L.rect(q, y - 2, q + 9, y + h + 2, shutter); [L.rect(q + 1, z, q + 8, z + 1, "plum") for z in range(y + 1, y + h, 3)]
    L.rect(x - 4, y + h + 2, x + w + 4, y + h + 4, "peri"); L.snow(x - 4, x + w + 4, y + h + 1, 2, x, 1, "haze"); L.snow(x - 11, x + w + 11, y - 3, 1, x + 3, .8, "haze")
pane(104, 100, 18, 26, 183); pane(154, 162, 20, 25, 58)
L.glow(L.poly([(150, 192), (178, 192), (186, 203), (142, 203)]), 58)
# door, its little roof and the steps
L.rect(100, 160, 126, 204, "plum"); L.rect(103, 163, 123, 204, "mauve"); L.rect(103, 163, 104, 204, "coral"); [L.rect(x, 163, x + 1, 204, "plum") for x in (109, 116)]; L.rect(107, 167, 119, 176, "night", "amber", 57); L.rect(112, 167, 114, 176, "plum"); L.rect(119, 185, 121, 188, "cream")
w_ = L.disc(113.5, 183.5, 5.5) & ~L.disc(113.5, 183.5, 2.6); L.put(w_, "deep"); L.put(w_ & checker(), "teal"); L.rect(112, 188, 116, 190, "amber")
for k in range(7): L.rect(97 + k, 157 - k, 130 - k, 158 - k, "white" if k > 0 else "haze")
L.rect(98, 158, 129, 160, "plum")
for k, (y, d) in enumerate(((204, 0), (209, 4), (214, 8))): L.rect(98 - d, y, 128 + d, y + 6, "peri"); L.rect(98 - d, y + 3, 128 + d, y + 6, "slate"); L.rect(98 - d, y + 5, 128 + d, y + 6, "indigo"); L.snow(98 - d, 107 - d // 2, y, 1, 60 + k, 1, "haze"); L.snow(121 + d // 2, 128 + d, y, 1, 64 + k, 1, "haze")
L.glow(L.poly([(103, 204), (123, 204), (130, 226), (96, 226)]), 57)
# ---- the bakehouse
wall = M(L, 274, 134, W, GROUND); L.bricks(wall, 12, 6, "mauve", "plum", ("coral",), .11, 4, .35); L.rect(274, 208, W, GROUND, "plum"); L.rect(274, 208, W, 209, "mauve"); L.shade(M(L, 274, 134, W, 139)); L.rect(274, 138, 277, GROUND, "plum")
L.put(L.poly([(256, 146), (274, 138), (274, GROUND + 1), (256, 201)]), "plum"); [L.line(256, 190 + (y - 190) * .72, 274, y, "night") for y in (152, 164, 176, 188, 200)]
# its roof under deep snow
edge = wobble(W, 41, 1.6, 21); lo = wobble(W, 42, 2.4, 7)
for x in range(262, W): t = 108 + max(0, (276 - x)) * 1.6 + edge[x]; L.rect(x, t, x + 1, 135 + lo[x], "mist"); L.rect(x, t, x + 1, max(t + 3, 120 + 1.6 * edge[x] + .7 * lo[x]) if x > 270 else 135, "white"); L.rect(x, 135 + lo[x], x + 1, 137 + lo[x], "haze")
for x0, y0, w, c in ((300, 129, 30, "white"), (352, 113, 24, "mist"), (398, 130, 24, "white"), (470, 114, 34, "mist"), (322, 116, 16, "mist"), (512, 130, 30, "white")): L.rect(x0, y0, x0 + w, y0 + 1, c); L.rect(x0 + 6, y0 + 1, x0 + w - 8, y0 + 2, c)
L.icicles(280, W, 138, 4, 8, .10)
# the chimney
ch = M(L, 434, 100, 458, 124); L.bricks(ch, 8, 5, "coral", "mauve", ("peach", "red"), .25, 9); L.shade(M(L, 451, 100, 458, 124)); L.rect(431, 95, 461, 100, "mauve"); L.rect(431, 99, 461, 100, "plum"); L.rect(441, 88, 450, 95, "coral"); L.rect(448, 88, 450, 95, "mauve"); L.rect(440, 87, 451, 89, "plum"); L.snow(431, 441, 95, 3, 3, 1); L.snow(450, 461, 95, 3, 4, 1); L.snow(429, 464, 122, 2, 5, 2, "mist")
# window: stone frame, bars, sill
x0, y0, x1, y1 = WIN; L.rect(x0 - 5, y0 - 5, x1 + 5, y1 + 2, "plum"); L.rect(x0 - 3, y0 - 3, x1 + 3, y1, "coral"); L.rect(x0 - 1, y0 - 1, x1 + 1, y1, "plum"); L.rect(x0, y0, x1, y1, None)
for q in (358, 391): L.rect(q, y0, q + 2, y1, "plum")
L.rect(x0, 163, x1, 165, "plum"); L.rect(x0 - 7, y1, x1 + 7, y1 + 4, "peach"); L.rect(x0 - 7, y1 + 3, x1 + 7, y1 + 5, "mauve")
# door: opening, stone, the leaf standing open towards us
x0, y0, x1, y1 = DOOR; L.rect(x0 - 3, y0 - 4, x1 + 3, y1, "plum"); L.rect(x0 - 2, y0 - 3, x1 + 2, y1, "coral"); L.rect(x0, y0, x1, y1, None); L.rect(x0 - 3, y1 - 1, x1 + 3, y1 + 2, "peri")
# a lamp on the wall by the door, a wreath on the right
L.rect(273, 160, 279, 162, "ink"); L.rect(270, 163, 277, 171, "ink"); L.rect(271, 164, 276, 170, "mist", "cream", 200); L.rect(269, 161, 278, 163, "white")
w_ = L.disc(452.5, 172.5, 9) & ~L.disc(452.5, 172.5, 4.6); L.put(w_, "deep"); L.put(w_ & checker(step=2), "teal"); [L.px(x, y, "red") for x, y in ((446, 168), (458, 170), (447, 177), (456, 179), (452, 165))]; L.rect(450, 180, 456, 182, "red"); L.rect(449, 182, 452, 186, "red"); L.rect(454, 182, 457, 185, "red")
# snow swept up along the walls
def bank(x0, x1, y, deep, seed): L.snow(x0, x1, y, deep, seed, 1.6, "mist")
bank(0, 90, 217, 5, 71); bank(136, 204, 217, 3, 72); bank(318, 560, 216, 3, 73);
# crates to sit on by the warm door, crates by the wall on the right
def crate(s, x, y, w, h, wood="coral", dark="mauve"): s.rect(x, y - h, x + w, y, wood); [s.rect(x, z, x + w, z + 1, dark) for z in range(y - h + 3, y, 4)]; s.rect(x, y - h, x + 2, y, dark); s.rect(x + w - 2, y - h, x + w, y, dark); s.rect(x, y - 1, x + w, y, "plum")
crate(L, 254, 225, 17, 9, "mauve", "plum"); L.rect(256, 216, 269, 217, "coral"); crate(L, 474, 218, 20, 12); crate(L, 480, 206, 16, 11, "mauve", "plum"); L.snow(480, 496, 195, 3, 81, 1.4); crate(L, 498, 219, 22, 14)
# dustbins
for x, w, t in ((180, 13, 199), (194, 12, 201)): L.rect(x, t, x + w, 219, "indigo"); L.rect(x + 2, t, x + 4, 219, "peri"); L.rect(x + w - 3, t, x + w, 219, "night"); [L.rect(x, z, x + w, z + 1, "night") for z in (t + 6, t + 12)]; L.rect(x - 1, t - 2, x + w + 1, t, "night"); L.snow(x - 1, x + w + 1, t - 1, 2, x, .8, "haze")
# the bicycle under the window, snow on everything that holds it
def wheel(cx, cy): q = L.disc(cx + .5, cy + .5, 8.6) & ~L.disc(cx + .5, cy + .5, 7.2); L.put(q, "ink"); [L.line(cx, cy, cx + round(7 * math.cos(v)), cy + round(7 * math.sin(v)), "night") for v in (.5, 1.55, 2.6, 3.65, 4.7, 5.75)]
wheel(142, 211); wheel(166, 211)
for q in ((142, 211, 149, 200), (149, 200, 161, 199), (149, 200, 154, 211), (154, 211, 162, 200), (142, 211, 154, 211), (162, 197, 166, 211)): L.line(*q, "red")
L.line(148, 197, 149, 200, "ink"); L.rect(145, 196, 152, 198, "ink"); L.rect(145, 194, 152, 196, "white"); L.line(162, 194, 162, 199, "ink"); L.rect(159, 193, 166, 194, "ink"); L.rect(160, 192, 166, 193, "white"); L.rect(165, 197, 173, 203, "mauve"); L.rect(165, 195, 173, 197, "white"); [L.rect(x, 202, x + 5, 203, "white") for x in (138, 163)]; L.rect(152, 198, 159, 199, "white")
# ---- wire of coloured bulbs from house to house and along the eave
def wire(x0, y0, x1, y1, sag, every=9, seed=0):
    n = int(abs(x1 - x0))
    for k in range(n + 1):
        t = k / n; x, y = x0 + k, round(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)); L.px(x, y, "ink")
        if k % every == every // 2: j = (k // every + seed) % 4; L.rect(x - 1, y + 1, x + 2, y + 4, DIM[j], BULB[j], 250 + j); L.px(x, y + 4, DIM[j], BULB[j], 250 + j)
wire(202, 134, 277, 139, 9)
for k, x in enumerate(range(277, 540, 52)): wire(x, 139, x + 52, 139, 4, 9, k + 2)
WASH = (203, 153, 273, 151, 4) # the washing line: a bare cord until noon
for k in range(71): t = k / 70; L.px(203 + k, round(153 - 2 * t + 4 * 4 * t * (1 - t)), "ink")
# ---- light: the window and the door lying on the snow, warm bricks round them
def thrown(mask, *steps):
    """light with a clean edge: every paint in the mask gets the twin of WARM1 or WARM2"""
    on = mask & (L.g == NONE)
    for part, t in steps: q = on & part; L.g[q] = table(t)[L.b][q]; L.i[q] = LIGHT
panes = np.zeros((H, W), bool); ground = yy > 215
for q0, q1 in ((326, 357), (361, 390), (394, 424)): f = lambda x, y: 375 + (x - 375) * (1 + (y - 200) / 90) - (y - 200) * .12; panes |= L.poly([(f(q0, 217), 217), (f(q1, 217), 217), (f(q1, 250), 250), (f(q0, 250), 250)])
panes &= ~M(L, 0, 230, W, 233); door = L.poly([(284, 216), (305, 216), (296, 256), (252, 256)]); tail = ((yy > 243) & checker()) | (yy > 247) & (yy % 2 == 0)
thrown((panes | door) & ground & ~tail, (yy < 400, WARM2))
box = lambda d: (np.hypot(np.maximum(np.maximum(WIN[0] - 5 - xx, xx - WIN[2] - 4), 0), np.maximum(np.maximum(WIN[1] - 5 - yy, yy - WIN[3] - 4), 0)) < d) | (np.hypot(np.maximum(np.maximum(DOOR[0] - 3 - xx, xx - DOOR[2] - 2), 0), np.maximum(DOOR[1] - 4 - yy, 0)) < d - 1)
walls = (yy > 142) & (yy < 217) & (xx > 257); thrown(walls & (box(8) | (box(11) & checker())), (walls, WARM1))
L.glow(L.disc(273, 167, 19, 17) & (yy > 141) & (xx > 257), 200)

# ---------------------------------------------------------------- right before the eye: a barrel, milk cans
N = Sheet()
N.rect(66, 240, 104, H, "night"); [N.rect(66, y, 104, y + 2, "ink") for y in (247, 262, 290)]; [N.rect(x, 240, x + 1, H, "ink") for x in range(71, 104, 7)]; N.rect(68, 240, 71, H, "indigo"); N.snow(64, 106, 239, 5, 91, 2, "haze"); N.rect(0, 252, 66, H, "ink"); N.snow(0, 67, 252, 6, 92, 2.4, "haze")
def churn(x, y, w):
    """a milk can"""
    h = w // 2; [N.rect(x + h - d, y + k, x + h + d, y + k + 1, "night") for k, d in enumerate([h // 2 + 2] * 3 + [h // 2] * 5 + [h // 2 + 2, h // 2 + 4, h - 2, h - 1] + [h] * 80)]
    N.rect(x + 3, y + 13, x + 6, H, "slate"); N.rect(x + 6, y + 13, x + 8, H, "indigo"); N.rect(x + w - 6, y + 13, x + w, H, "ink"); N.rect(x, y + 26, x + w, y + 28, "ink"); N.snow(x + h // 2 - 3, x + w - h // 2 + 3, y, 3, x, 1.2, "haze")
churn(446, 239, 22); churn(471, 233, 25); N.rect(494, 262, W, H, "ink"); N.snow(492, W, 262, 6, 95, 2.4, "haze")

# ---------------------------------------------------------------- small things
def draw(w, h, f): s = Sheet(w, h); f(s); return s.b
def shutters(s):
    for q in (0, 33, 66):
        s.rect(q, 0, q + 32, 44, "teal"); s.rect(q, 0, q + 32, 1, "aqua"); s.rect(q + 31, 0, q + 33, 44, "deep"); [s.rect(q + z, 1, q + z + 1, 44, "deep") for z in (7, 15, 23)]; s.rect(q, 8, q + 32, 11, "deep"); s.rect(q, 34, q + 32, 37, "deep")
        h = letters([".pp...pp.", "ppppppppp", "ppppppppp", ".ppppppp.", "..ppppp..", "...ppp...", "....p...."]); s.stamp(q + 11, 18, h)
def awning(s):
    for k in range(18):
        for y in range(11): x = 9 + (k * 6) * 1.0; s.rect(x - y * (9 - k) * .10, y, x + 6 - y * (8 - k) * .10 + .5, y + 1, "red" if k % 2 else "cream")
    for k in range(18): x = int(9 + k * 6 - (9 - k) * 1.0); s.rect(x, 11, x + 6 + (k % 2), 13, "red" if k % 2 else "cream"); s.rect(x + 1, 13, x + 5, 14, "red" if k % 2 else "cream")
    s.rect(9, 0, 117, 1, "plum"); s.snow(12, 108, 2, 2, 5, 1.2, "mist")
def bench(s): s.rect(0, 3, 70, 5, "peach"); s.rect(0, 5, 70, 9, "mauve"); s.rect(0, 5, 70, 6, "plum"); [s.rect(x, 1, x + 6, 3, "cream") or s.rect(x + 1, 0, x + 5, 1, "white") for x in (3, 11, 48)]; s.rect(30, 2, 44, 3, "white")
def flap(s): s.rect(0, 0, 38, 2, "peach"); s.rect(0, 2, 38, 4, "mauve"); [s.rect(x, 4, x + 2, 8 - 0, "plum") for x in (4, 32)]
def leaf(s):
    q = s.poly([(0, 3), (9, 0), (9, 55), (0, 50)]); v = np.mgrid[:s.h, :s.w][1]; s.put(q, "teal"); s.put(q & (v > 7), "deep"); s.put(q & (v == 4), "deep"); s.rect(1, 14, 9, 16, "deep"); s.rect(1, 38, 9, 40, "deep"); s.rect(7, 28, 9, 31, "amber")
def door(s): s.rect(0, 0, 22, 46, "teal"); [s.rect(q, 0, q + 1, 46, "deep") for q in (0, 7, 14, 21)]; s.rect(0, 8, 22, 11, "deep"); s.rect(0, 34, 22, 37, "deep"); s.rect(17, 22, 19, 25, "amber"); s.rect(0, 44, 22, 46, "mist")
def noon():
    """the sun on the snow around midday: one step lighter than the ground"""
    q = L.poly([(292, 217), (452, 217), (520, 262), (330, 262)]); up = np.full(256, NONE, np.uint8); up[[IX["haze"], IX["mist"], IX["peri"]]] = [IX["white"], IX["white"], IX["mist"]]; a = np.where(q & (yy > 216), up[L.b], NONE).astype(np.uint8)[217:262, 290:522]; return a
def pool():
    """the lamp by the door lying on the snow, for the hours when the bakery itself is dark"""
    q = L.disc(270, 224, 46, 11) & (yy > 214); inner = L.disc(270, 223, 32, 7); q &= inner | L.disc(270, 224, 42, 9.5) | checker(); up = np.full(256, NONE, np.uint8); up[[IX[k] for k in ("peri", "haze", "mist", "white")]] = [IX[k] for k in ("coral", "peach", "cream", "cream")]; return np.where(q, up[L.b], NONE).astype(np.uint8)[213:237, 222:320]
LOAF = letters(["..acca..", ".acoaca.", "acoaocaa", "aaaaaaao", "oaaaaaom", ".mmmmmm."]); ROLL = letters([".ff.", "facf", "oaao"]); BUN = letters([".accca.", "acaaaao", "aaaaaao", "oaaaoom", ".mmmmm."])
def wash(kind):
    if kind == 0: return letters(["wwwwwwwwwwwwww", "wwwwwwwwwwwwwg", "wwwwwwwwwwwwwg", "wwwwwwwwwwwwwg", "wwwwwwwwwwwwwg", "wwwwwwwwwwwwwg", "wwwwwwwwwwwwwg", "wwwwwwwwwwwwwg", "wwwwwwwwwwwwwg", "wwwwwwwwwwwwwg", "wwwwwwwwwwwwwg", "gggggggggggggg"])
    if kind == 1: return letters(["oo.rrrr.oo", "orrrrrrrro", "rrrrrrrrrr", "r.rrrrrr.r", "..rrrrrr..", "..rrrrrr..", "..rrrrrr..", "..rrrrrr..", "..rrrrrm.."])
    if kind == 2: return letters(["aaa", "aaa", "caa", "caa", "aaaa", "aaaaa", ".aaaa"])
    if kind == 3: return letters(["ccccccccc", ".ccccccc.", ".ccccccf.", ".ccccccf.", ".ccccccf.", "ccccccccf", "ccccccccf", "cccccccff"])
    return letters(["tttttttt", "tttttttd", "tttttttd", "ttt..ttd", "ttt..ttd", "ttt..ttd", "ttt..ttd", "ttt..ttd", "ttt..ttd", "ddd..ddd"])
small = {"leaf": draw(10, 56, leaf), "door": draw(22, 46, door), "sun": noon(), "pool": pool(), "shutters": draw(98, 44, shutters), "awning": draw(126, 16, awning), "table": draw(70, 9, bench), "flap": draw(38, 8, flap), "loaf": LOAF, "roll": ROLL, "bun": BUN, "crumb": letters(["ff", "oa"]), **{f"wash{k}": wash(k) for k in range(5)}}
props, at = sheet(small)
write("bakery", {"far": F.pack(), "inside": I.pack(), "lane": L.pack(), "near": N.pack(), "props": props}, {"props": at, "window": WIN, "chimney": [445, 85], "clock": [254, 127], "smoke": [[249, 129], [350, 110], [474, 118]]})

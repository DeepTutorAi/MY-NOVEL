# The writer's rented room under the roof. The room is painted once in its daylight colours; the unlit night and the lamp light are made
# from that by tables. Pictures: far (the town outside), ledge (the roof before the window), room (night, with the lamp), day (the same room
# by day, laid over it), near.
import sys, os, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE)); os.chdir(os.path.dirname(HERE))
from kit import *
r = np.random.default_rng(5); yy, xx = np.mgrid[:H, :W]
NEAR_DAY, MID_DAY, FAR_DAY, STOVE = 211, 212, 213, 214 # local circuits: daylight by its distance from the window, the fire in the stove
LAMP = 207; FLOOR = 206; DESK = (220, 306, 188); LAMP_AT = (236, 178)
wx0, wx1, wy0, wy1 = 212, 348, 100, 183             # the window
arch = lambda x: wy0 + 16 * ((x - 279.5) / 68) ** 2  # its bowed upper edge
slope = lambda x: 18 + .76 * abs(x - 280)            # where the wall meets the roof
NIGHT = dict(ink="ink", night="ink", indigo="night", slate="indigo", peri="slate", haze="slate", mist="peri", white="haze", plum="night", mauve="indigo", coral="plum", peach="slate", cream="peri", amber="mauve", red="plum", teal="deep", aqua="teal", deep="night")
RING3 = dict(NIGHT, white="coral", mist="coral", haze="mauve", cream="coral", peach="mauve", coral="plum", mauve="plum", plum="night", amber="coral", red="mauve", slate="plum", peri="mauve", indigo="night")
RING2 = dict(white="cream", mist="peach", haze="coral", cream="peach", peach="coral", coral="mauve", mauve="mauve", plum="plum", amber="amber", slate="mauve", peri="coral", indigo="plum", deep="deep", night="night")
RING1 = dict(white="white", mist="cream", haze="peach", cream="cream", peach="peach", coral="coral", mauve="coral", plum="mauve", slate="coral", peri="peach", indigo="mauve", deep="teal", night="plum")
RING0 = dict(RING1, peach="cream", coral="peach", mauve="peach", plum="coral", teal="aqua")
SUNNY = dict(coral="peach", mauve="coral", peach="cream", cream="white", plum="mauve", red="coral", teal="aqua", deep="teal", mist="white", haze="mist", slate="peri", amber="cream", ink="plum", night="plum", indigo="slate")
BRIGHT = dict(night="indigo", indigo="slate", plum="slate", slate="peri", ink="night", deep="slate", mauve="peri", peri="haze", haze="mist", teal="peri") # moon on the floor
def turn(a, d): t = table({k: d.get(k, k) for k in NAMES}); return np.where(a == NONE, NONE, t[a]).astype(np.uint8)

# ---------------------------------------------------------------- the town outside
F = Sheet()
t = 136 + wobble(W, 3, 6, 46); [F.rect(x, t[x], x + 1, H, "peri") or F.rect(x, t[x], x + 1, t[x] + 3, "haze") for x in range(W)]
for k in range(60): x, h = int(r.integers(180, 380)), int(r.integers(5, 10)); [F.rect(x - q // 2, t[x] + 3 - h + q, x + q // 2 + 1, t[x] + 4 - h + q, "slate") for q in range(h)]
cx = 304; F.rect(cx - 6, 128, cx + 6, H, "slate"); F.rect(cx - 6, 128, cx - 3, H, "indigo"); F.rect(cx - 7, 126, cx + 7, 129, "white")
for k in range(20): d = int(5.5 * (1 - k / 20)); F.rect(cx - d, 125 - k, cx + d + 1, 126 - k, "indigo"); F.rect(cx + d // 2, 125 - k, cx + d + 1, 126 - k, "white") if k % 7 < 5 else None
F.put(F.disc(cx + .5, 134.5, 3), "mist", "cream", 204)
home = 101
for g, lo, hi, walls in ((160, 9, 15, ("slate", "slate", "indigo")), (174, 12, 18, ("indigo", "plum", "indigo")), (196, 18, 25, ("plum", "night", "indigo"))):
    x = 176 + int(r.integers(0, 9))
    while x < 392:
        w = int(r.integers(15, 25)); h = int(r.integers(lo, hi)); y = g - h; c = walls[int(r.integers(3))]; F.rect(x, y, x + w, H, c)
        if r.random() < .5:
            for k in range(w // 2 + 1): F.rect(x + k, y - k, x + w - k, y - k + 1, c); F.rect(x + k - 1, y - k - 1, x + k + 1, y - k + 1, "mist"); F.rect(x + w - k - 1, y - k - 1, x + w - k + 1, y - k + 1, "white")
        else: [F.rect(x - 1 + k // 2, y - k, x + w + 1 - k // 2, y - k + 1, "white" if k > 1 else "mist") for k in range(6)]
        for q in range(x + 4, x + w - 4, 6): F.rect(q, y + 4, q + 3, y + 8, "night", "cream" if r.random() < .7 else "amber", home); home = 101 + (home - 100) % 79
        x += w + int(r.integers(-1, 3))
# ---- the ledge: snow on the roof right before the window, a neighbour's chimney
E = Sheet(); s_ = 180 + wobble(W, 8, 1.6, 24)
for x in range(196, 366): E.rect(x, s_[x], x + 1, 200, "white"); E.rect(x, s_[x] + 2, x + 1, 200, "mist")
E.bricks(M := E.poly([(226, 150), (241, 150), (241, 184), (226, 184)]), 6, 4, "mauve", "plum", ("coral",), .2, 3); E.rect(224, 147, 244, 150, "plum"); E.snow(224, 244, 146, 3, 9, 1, "haze"); E.snow(222, 246, 180, 3, 10, 1.4, "mist"); E.rect(230, 138, 237, 144, "mauve"); E.rect(235, 138, 237, 144, "plum"); E.rect(229, 137, 238, 138, "white")

# ---------------------------------------------------------------- the room by day
R = Sheet()
R.rect(0, 0, W, FLOOR, "mauve")
for x, y in ((k * 16 + (j % 2) * 8, j * 12) for j in range(11, 17) for k in range(36)): R.rect(x, y, x + 1, y + 2, "plum") # a faded wallpaper
R.rect(0, FLOOR - 3, W, FLOOR, "plum"); R.rect(0, FLOOR - 4, W, FLOOR - 3, "coral")
# the roof coming down on both sides
over = yy < 18 + .76 * np.abs(xx - 280); R.put(over, "plum")
for n in range(1, 9): d = np.abs(yy - (18 - n * 27 + .76 * np.abs(xx - 280) * (1 - n * .012))) < .6; R.put(d & over, "night")
beam = over & (yy > 9 + .76 * np.abs(xx - 280)); R.put(beam, "coral"); R.put(beam & (yy > 15.6 + .76 * np.abs(xx - 280)), "mauve"); R.put(beam & (yy < 10 + .76 * np.abs(xx - 280)), "peach")
# floor: boards running towards us, a round rug
R.rect(0, FLOOR, W, H, "coral")
for k in range(-22, 23):
    for y in range(FLOOR, H): R.px(280 + (k * 13 + 6) * (1 + (y - FLOOR) / 110), y, "mauve")
for k in range(44): n = int(r.integers(-20, 21)); y = int(r.integers(FLOOR + 5, H - 6)); q = 1 + (y - FLOOR) / 110; R.rect(280 + (n * 13 + 6) * q, y, 280 + (n * 13 + 19) * q, y + 1, "mauve")
R.rect(0, FLOOR, W, FLOOR + 2, "mauve")
for rx, ry, c in ((74, 17, "plum"), (72, 15.6, "red"), (62, 12.6, "amber"), (59, 11.6, "red"), (36, 6.6, "amber"), (33, 5.8, "deep")): R.put(R.disc(268, 226, rx, ry), c)
# window: frame, bars, sill, curtains
hole = (xx >= wx0) & (xx < wx1) & (yy >= arch(xx)) & (yy < wy1); frame = (xx >= wx0 - 5) & (xx < wx1 + 5) & (yy >= arch(xx) - 5) & (yy < wy1 + 1)
R.put(frame, "cream"); R.put(frame & (yy < arch(xx) - 4), "coral"); R.put(frame & ((xx < wx0 - 4) | (xx >= wx1 + 4)), "coral"); R.put(frame & hole, None)
bars = np.zeros((H, W), bool)
for q in (245, 279, 313): bars |= (xx >= q) & (xx < q + 2)
for q in (128, 155): bars |= (yy >= q) & (yy < q + 2)
R.put(hole & bars, "cream")
for side in (0, 1):
    for y in range(94, wy1):
        wide = 25 - 11 * math.sin(min(1, (y - 94) / 74) * math.pi / 2) ** 2 + (5 * (y - 168) / 15 if y > 168 else 0) # drawn aside and tied
        for k in range(int(wide)): x = 200 + k if side == 0 else 359 - k; R.px(x, y, "deep" if any(abs(k - wide * q) < .55 for q in (.28, .55, .82)) else "teal")
    R.rect(200 if side == 0 else 345, 166, 215 if side == 0 else 360, 169, "amber")
R.rect(196, 91, 364, 93, "plum"); [R.rect(x, 90, x + 3, 94, "amber") for x in (194, 363)]
R.rect(200, wy1, 360, wy1 + 3, "cream"); R.rect(200, wy1 + 3, 360, wy1 + 4, "coral")
# radiator with socks
R.rect(309, 190, 345, 204, "mist"); [R.rect(x, 190, x + 1, 204, "peri") for x in range(312, 345, 4)]; R.rect(308, 189, 346, 191, "white"); R.rect(311, 204, 314, FLOOR + 1, "peri"); R.rect(340, 204, 343, FLOOR + 1, "peri")
SOCK = letters([".rrr", ".ccc", ".rrr", ".rrr", "rrrr", "rrr."]); SOCK2 = letters([".ttt", ".www", ".ttt", ".ttt", "tttt", "ttt."]); R.stamp(313, 189, SOCK); R.stamp(319, 189, SOCK); R.stamp(334, 189, SOCK2)
# desk
x0, x1, y0 = DESK; R.rect(x0 + 4, y0 + 6, x1 - 4, 204, "night"); R.rect(x0, y0 - 2, x1, y0 + 3, "peach"); R.rect(x0, y0 + 3, x1, y0 + 5, "mauve"); R.rect(x0 + 2, y0 + 5, x0 + 6, 210, "mauve"); R.rect(x1 - 26, y0 + 5, x1 - 2, 208, "mauve"); [R.rect(x1 - 24, y, x1 - 4, y + 5, "coral") or R.rect(x1 - 16, y + 2, x1 - 12, y + 3, "amber") for y in (y0 + 7, y0 + 13)]; R.rect(x1 - 26, 208, x1 - 23, 211, "plum"); R.rect(x1 - 5, 208, x1 - 2, 211, "plum")
R.stamp(247, 185, letters(["..wwwwwwwwwww...wwwwwwwww", ".wwwwwwwwwwww..wwwwwwwww.", "wwgggggggggw..wwwwgggwww.", "wwwwwwwwwwww.wwwwwwwwwww."]))
for x, y, w, c in ((285, 183, 15, "red"), (287, 180, 12, "teal"), (285, 177, 13, "amber")): R.rect(x, y, x + w, y + 3, c); R.rect(x + w - 2, y, x + w - 1, y + 3, "cream"); R.rect(x, y + 2, x + w, y + 3, "plum")
R.rect(279, 183, 283, 187, "white"); R.rect(283, 184, 284, 186, "mist")                                   # a cup
R.rect(241, 184, 245, 187, "ink"); R.rect(242, 183, 244, 184, "indigo"); R.line(244, 178, 242, 183, "white") # ink and a quill
# the lamp: brass foot, green shade
lx, ly = LAMP_AT; R.rect(lx - 5, 185, lx + 5, 187, "amber"); R.rect(lx - 1, ly, lx + 1, 185, "coral")
for k in range(8): R.rect(lx - 3 - k * 1.1, ly - 8 + k, lx + 3 + k * 1.1, ly - 7 + k, "teal"); R.px(lx - 1 - k * .7, ly - 8 + k, "aqua")
R.rect(lx - 2, ly - 10, lx + 2, ly - 8, "amber"); shade_ = (yy >= ly - 8) & (yy < ly) & (np.abs(xx - lx + .5) < 12) & (R.b == IX["teal"])
# stove with a kettle, its pipe
R.rect(364, 84, 368, 190, "night"); R.rect(364, 84, 365, 190, "slate"); R.rect(360, 80, 372, 85, "ink"); R.rect(360, 80, 372, 81, "slate"); R.rect(362, 112, 370, 114, "ink"); R.rect(362, 160, 370, 162, "ink"); R.rect(355, 190, 377, 206, "night"); R.rect(353, 188, 379, 191, "ink"); R.rect(355, 191, 357, 206, "indigo"); R.rect(354, 206, 379, 208, "ink"); [R.rect(x, 208, x + 2, 212, "ink") for x in (356, 374)]
R.rect(361, 194, 372, 202, "ink"); FIRE_AT = (361, 195, 372, 201)
R.stamp(354, 178, letters(["....kkk....", "...k...k...", "...rrrrr..r", "..rrrrrrrrr", "..orrrrrrr.", "..orrrrrrr.", "..rrrrrrrr.", "..rrrrrrrr.", "...ppppppp."]))
# books
bx0, bx1, by = 386, 432, 138; R.rect(bx0, by, bx1, 208, "plum"); R.rect(bx0, by, bx0 + 2, 208, "coral"); R.rect(bx1 - 2, by, bx1, 208, "mauve"); R.rect(bx0, by, bx1, by + 2, "coral")
for y in (152, 166, 180, 194, 207):
    R.rect(bx0 + 2, y, bx1 - 2, y + 2, "coral"); x = bx0 + 3
    while x < bx1 - 5:
        w, h, c = int(r.integers(2, 5)), int(r.integers(7, 12)), ("red", "teal", "amber", "cream", "mauve", "deep", "peach", "coral")[int(r.integers(8))]
        if r.random() < .12: [R.rect(x, y - 2 * k - 2, x + 9 - k, y - 2 * k, q) for k, q in enumerate(("teal", "amber", "red"))]; x += 10; continue
        if r.random() < .1: x += 3; continue
        R.rect(x, y - h, x + w, y, c); (R.rect(x, y - h + 2, x + w, y - h + 3, "plum") if w > 2 else None); x += w
for x, y, w, c in ((390, 135, 18, "teal"), (392, 132, 15, "cream"), (391, 129, 16, "red"), (414, 135, 13, "amber"), (415, 132, 11, "mauve")): R.rect(x, y, x + w, y + 3, c); R.rect(x, y + 2, x + w, y + 3, "plum")
for k, (w, c) in enumerate(((20, "deep"), (17, "red"), (19, "cream"), (15, "teal"), (16, "amber"), (12, "red"))): R.rect(388 + (k * 5) % 4, 213 - k * 3, 388 + (k * 5) % 4 + w, 216 - k * 3, c); R.rect(388 + (k * 5) % 4, 215 - k * 3, 388 + (k * 5) % 4 + w, 216 - k * 3, "plum")
# the door
R.rect(440, 163, 464, FLOOR, "coral"); R.rect(442, 165, 462, FLOOR, "deep"); [R.rect(x, 165, x + 1, FLOOR, "night") for x in (448, 455)]; R.rect(442, 174, 462, 176, "night"); R.rect(442, 195, 462, 197, "night"); R.rect(444, 186, 446, 188, "amber")
# papers pinned over the bed, a red thread between them
pins = []
for x, y, w, h, c in ((128, 158, 9, 11, "cream"), (141, 149, 10, 8, "white"), (155, 142, 8, 11, "white"), (143, 162, 8, 11, "white"), (156, 158, 11, 8, "cream"), (170, 146, 9, 11, "white"), (171, 163, 8, 10, "white"), (184, 152, 8, 10, "cream")):
    R.rect(x, y, x + w, y + h, c); [R.rect(x + 2, y + q, x + w - 2 - (q % 3), y + q + 1, "haze") for q in range(3, h - 1, 2)]; R.rect(x, y + h, x + w, y + h + 1, "plum"); pins.append((x + w // 2, y + 1))
R.rect(145, 151, 149, 155, "teal"); R.rect(173, 149, 177, 153, "coral")
for a, b in ((0, 1), (1, 2), (3, 4), (4, 5), (5, 7)): R.line(*pins[a], *pins[b], "red")
[R.rect(x, y, x + 1, y + 1, "ink") for x, y in pins]
# the little fir on a stool
R.rect(188, 199, 206, 202, "coral"); R.rect(188, 201, 206, 202, "mauve"); [R.line(a, 202, b, 212, "mauve", 2) for a, b in ((190, 188), (203, 204))]; R.rect(192, 191, 202, 199, "red"); R.rect(191, 190, 203, 192, "coral"); R.fir(197, 191, 24, "deep", "teal", "teal", "plum", 4)
BULBS = [(194, 187), (200, 186), (196, 181), (200, 179), (194, 177), (198, 173)]; R.rect(196, 165, 199, 166, "amber"); R.rect(197, 164, 198, 168, "amber")
# the bed: patchwork over the side, pillow
R.rect(94, 192, 98, 226, "coral"); R.rect(94, 192, 95, 226, "peach"); R.rect(93, 190, 99, 192, "coral"); R.rect(182, 200, 186, 226, "coral"); R.rect(185, 200, 186, 226, "mauve"); R.rect(181, 198, 187, 200, "coral"); R.rect(98, 208, 182, 224, "coral"); R.rect(98, 215, 182, 216, "mauve"); R.rect(98, 222, 182, 224, "mauve"); R.rect(98, 224, 182, 227, "plum"); R.rect(98, 208, 182, 213, "mist"); R.rect(100, 203, 118, 209, "white"); R.rect(101, 208, 119, 210, "mist"); R.rect(102, 202, 116, 203, "white")
PATCH = ("red", "cream", "teal", "amber", "coral", "deep", "peach", "mauve")
def patch(s, x0, x1, top, low):
    """the blanket: squares of cloth, its upper edge may be a function of x"""
    for x in range(x0, x1):
        t_ = int(top(x))
        for y in range(t_, low): n = (x - x0) // 7; m = (y - t_) // 6; c = PATCH[(n * 3 + m * 5 + (n * m) % 3) % 8]; s.px(x, y, "plum" if (y - t_) % 6 == 5 or (x - x0) % 7 == 6 and (y % 2 == 0) else c)
        s.px(x, t_, "cream" if ((x - x0) // 7) % 2 else "peach")
patch(R, 116, 182, lambda x: 206 + (x % 23 < 9), 222)
# slippers
R.rect(168, 230, 174, 232, "teal"); R.rect(176, 231, 182, 233, "teal")

# ---------------------------------------------------------------- night and lamp light
N_ = Sheet(); N_.b = turn(R.b, NIGHT)
dx, dy = (xx - lx) * .62, (yy - (ly + 6)) * 1.0; far = np.hypot(dx, np.where(dy < 0, dy * 1.9, dy * 1.05)); far = np.where(yy >= FLOOR, np.hypot((xx - 262) * .55, (yy - 200) * 1.45) + 9, far)
far = np.where(over, far + 16, far)                                                    # the roof is turned away from the lamp
under = (xx > x0) & (xx < x1) & (yy > y0 + 4) & (yy < 213); far = np.where(under, far + 30, far) # under the desk
wedge = R.disc(263, 214, 17, 4.5); far = np.where(wedge & (yy >= FLOOR), far + 26, far) # the shadow of him and his chair
far = np.where((xx >= bx1) & (yy < FLOOR), far + 12, far); soft = np.where(checker(), 1.6, -1.6); far = far + soft
bright = np.select([far < 17, far < 34, far < 56, far < 84], [turn(R.b, RING0), turn(R.b, RING1), turn(R.b, RING2), turn(R.b, RING3)], NONE).astype(np.uint8)
on = (bright != NONE) & (N_.b != NONE); N_.g[on] = bright[on]; N_.i[on] = LAMP
N_.put(shade_, "deep", "teal", LAMP); N_.put(shade_ & (yy >= ly - 4), "deep", "aqua", LAMP); N_.rect(lx - 10, ly, lx + 10, ly + 2, "night", "white", LAMP); N_.rect(lx - 3, ly + 2, lx + 3, ly + 3, "night", "cream", LAMP)
for n, (x, y) in enumerate(BULBS): N_.rect(x, y, x + 2, y + 2, "plum", ("amber", "red", "aqua")[n % 3], 250 + n % 4)
fx0, fy0, fx1, fy1 = FIRE_AT; N_.rect(fx0, fy0, fx1, fy1, "ink", "red", STOVE); N_.rect(fx0 + 2, fy0 + 2, fx1 - 2, fy1, "ink", "amber", STOVE); [N_.rect(x, fy0, x + 1, fy1, "ink") for x in (fx0 + 3, fx0 + 7)]
pool = R.disc(366, 214, 24, 6) & (yy > FLOOR) & (N_.g == NONE); N_.g[pool] = turn(R.b, RING3)[pool]; N_.i[pool] = STOVE
# ---- the day laid over it, in three steps from the window
D = Sheet(); away = np.hypot((xx - 280) * .8, yy - 190) + soft; day = R.b
D.g[:] = day; D.i[:] = np.select([away < 74, away < 128], [NEAR_DAY, MID_DAY], FAR_DAY); D.i[D.g == NONE] = 0

# ---------------------------------------------------------------- right before the eye: a pile of books with a cup, the corner of a trunk
B = Sheet()
for k, (x, w) in enumerate(((430, 92), (436, 80), (432, 74), (440, 60))): y = 276 - k * 12; B.rect(x, y, x + w, y + 12, "night" if k % 2 else "ink"); B.rect(x, y, x + w, y + 1, "indigo" if k % 2 else "plum"); B.rect(x + 5, y + 1, x + 7, y + 12, "indigo")
B.rect(448, 230, 460, 240, "indigo"); B.rect(448, 230, 460, 231, "slate"); B.rect(460, 232, 463, 237, "indigo"); B.rect(460, 233, 462, 236, None); B.rect(430, 288, W, H, "ink")
B.rect(0, 243, 118, H, "ink"); B.rect(0, 243, 118, 245, "plum"); B.rect(104, 243, 107, H, "night"); B.rect(60, 243, 63, H, "night"); B.rect(98, 249, 102, 254, "indigo"); B.rect(0, 256, 118, 257, "night")

# ---------------------------------------------------------------- small things, each as it looks by day (0), in lamp light (1) and in the dark (2)
def three(name, art, lamp=RING1): return {f"{name}0": art, f"{name}1": turn(art, lamp), f"{name}2": turn(art, NIGHT)}
BACK = [ # the writer from behind, bent over the page
    ".....kk..kk.......", "....kkkkkkkkk.....", "...kkkkkkkkkkk....", "..kkkkkkkkkkkk....", "...kkkkkkkkkkkk...", "..kkkkkkkkkkkk....", "..fkkkkkkkkkkf....", "...kkkkkkkkkk.....", "..cckkkkkkkkcc....", ".cccccnkkncccccc..", "cccccccccccccccc..", "ccccccccccccccccc.", "cccffffffffffcccc.", "ccfffffffffffffcc.", "ccfffffffffffffccc", "ccfffffffffffffccc", "ccfffffffffffff.cc", ".cfffffffffffff...", "..fffffffffffff...", "..ooooooooooooo..."]
LEAN = [ # leaning back, one hand in the hair
    ".....kkk.kk.......", "...kkkkkkkkk......", "...kkkkkkkkkkcc...", "..kkkkkkkkkkfcc...", "..kkkkkkkkkkkccc..", "..kkkkkkkkkk..cc..", "..fkkkkkkkkf..cc..", "...kkkkkkkk...cc..", "....kkkkkk...ccc..", "..cccffffccccccc..", ".cccccccccccccc...", "cccccccccccccc....", "cccfffffffffcc....", "ccffffffffffcc....", "ccffffffffffcc....", "ccffffffffffcc....", "ccffffffffffcc....", ".cffffffffffcc....", "..fffffffffffc....", "..ooooooooooo....."]
DOWN = [ # asleep with the head on the arms
    "..................", "..................", "..................", "..................", "..................", ".....kk.kkk.......", "...kkkkkkkkkk.....", "..kkkkkkkkkkkk....", "ccckkkkkkkkkkccc..", "cccckkkkkkkkcccccc", "cccccccccccccccccc", ".ccccccccccccccccc", "..cccfffffffcccc..", "..ccfffffffffccc..", "..cffffffffffffc..", "..cffffffffffffc..", "..fffffffffffffc..", "..ffffffffffffff..", "..fffffffffffff...", "..ooooooooooooo..."]
LAMPLIT = dict(k="ink", c="cream", f="coral", o="mauve", n="night"); SHADED = dict(c="slate", f="indigo", o="night", k="ink", n="ink")
def person(rows):
    """from behind; by day the back is in soft shade, by lamp light only the edge towards the lamp is bright"""
    day = letters(rows); dark = np.full(day.shape, NONE, np.uint8); glow = dark.copy()
    for y, q in enumerate(rows):
        for x, c in enumerate(q):
            if c == ".": continue
            left = x == 0 or q[x - 1] == "."; up = y > 0 and rows[y - 1][x] == "."; ink = LAMPLIT.get(c, "peach")
            if c == "k": ink = "coral" if left and y > 1 else "plum" if x < 6 and not up else "ink"
            elif c == "c": ink = "aqua" if x < 5 or up and x < 9 else "teal" if x < 12 else "deep"; day[y, x] = IX["teal"]   # a teal jersey; in cream he looked undressed from behind
            elif c == "f" and y > 9: ink = "teal" if x < 8 else "deep"; day[y, x] = IX["deep"]
            elif c == "o": ink = "mauve"
            glow[y, x] = IX[ink]; dark[y, x] = IX[SHADED.get(c, "mauve")]
    return day, glow, dark
people = {f"{n}{k}": a for n, rows in (("back", BACK), ("lean", LEAN), ("down", DOWN)) for k, a in enumerate(person(rows))}
CHAIR = letters(["mm............mm", "mm............mm", "oooooooooooooooo", "pppppppppppppppp", "mm............mm", "oooooooooooooooo", "pppppppppppppppp", "pp............pp", "pp............pp", "pp............pp"])
def sleeper(up):
    s = Sheet(66, 28); patch(s, 0, 66, lambda x: 12 - up - 5.4 * math.exp(-((x - 14) / 13) ** 2) - 3.6 * math.exp(-((x - 44) / 12) ** 2), 27); return s.b
HEAD = letters(["...kkk.k...", ".kkkkkkkk..", "kkkkkkkkkk.", "kkkkkffff..", ".kkkfkkff..", "..kkfffff.."])
CAT = ["k........k", "kk......kk", "kkkkkkkkkk", "kkkkkkkkkk", "kaakkkkaak", "kaakkkkaak", "kkkkmmkkkk", ".kkkkkkkk.", ".rrrrrrrr.", ".kkkkkkkk.", "kkkkkkkkkk", "kkkkkkkkkk", "kkkkkkkkkk", "kkkkkkkkkk"]; WINK = [q.replace("a", "k") if n == 4 else q.replace("a", "s") if n == 5 else q for n, q in enumerate(CAT)]
def look(rows, tail):
    a = letters([q + "....." for q in rows]); [a.__setitem__((y, x), IX["ink"]) for x, y in ((10, 13), (11, 13), (12, 12), (13, 11 - tail), (13, 10 - tail), (12, 9 - tail))]; return a
def door_open():
    s = Sheet(24, 43); s.rect(2, 2, 22, 43, "night"); s.rect(2, 2, 22, 30, "indigo"); q = s.poly([(16, 2), (23, -2), (23, 46), (16, 42)]); s.put(q, "deep"); return s.b
STOOL = letters(["oooooooooooo", "mmmmmmmmmmmm", ".m........m.", ".m........m.", ".mmmmmmmmmm.", ".m........m.", "mm........mm", "mm........mm"])
def beamed(shift, tab, source):
    """the window lying on the floor and the bed: `shift` is how far the sun has pushed it to the side"""
    q = np.zeros((H, W), bool); f = lambda x, y: 280 + (x - 280) * (1 + (y - 212) / 150) + shift * (y - 190) / 40
    for a, b in ((214, 244), (248, 278), (282, 312), (316, 346)):
        for u, v in ((213, 224), (227, 246)): q |= R.poly([(f(a, u), u), (f(b, u), u), (f(b, v), v), (f(a, v), v)])
    q &= (yy >= FLOOR) & ~((xx > 354) & (yy < 213)) & ~(under & (yy < 212)); a = np.where(q & (source != NONE), turn(source, tab), NONE).astype(np.uint8); x = np.where(q.any(0))[0]; return a[212:247, x[0]:x[-1] + 1], int(x[0])
suns, at_x = {}, []
for n in range(15): a, x = beamed(96 - n * 14, SUNNY, day); suns[f"sun{n}"] = a; at_x.append(x)
moon, moon_x = beamed(-34, BRIGHT, N_.b)
small = {**people, **three("chair", CHAIR, RING1), **three("balla", letters([".ww.", "wwgw", "gwwg", ".gg."])), **three("ballb", letters([".ww..", "wgwww", "wwgwg", ".gggg"])), **three("ballc", letters(["ww.", "wgw", "ggg"])), **three("stool", STOOL, RING2), **three("sleep", sleeper(0), RING2), **three("breath", sleeper(1), RING2), **three("head", HEAD, RING2), **three("open", door_open(), RING3), "pen": letters(["...w", "..w.", ".r..", "r..."]), "cat0": look(CAT, 0), "cat1": look(CAT, 2), "cat2": look(WINK, 0), **suns, "moon": moon}
props, at = sheet(small)
write("room", {"far": F.pack(), "ledge": E.pack(), "room": N_.pack(), "day": D.pack(), "near": B.pack(), "props": props}, {"props": at, "sunX": at_x, "moonX": moon_x, "clock": [304, 134], "chimney": [233, 136]})

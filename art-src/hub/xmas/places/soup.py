# The soup cart at the foot of the river stairs. Far to near: the other bank with the water, the big bridge and the barges,
# the quay with its wall and stairs, the inside of the cart, its counter and roof. The two cart pictures are twice as wide:
# the folded cart under snow, then the open one.
import os, sys, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from kit import *

NEAR_POOL, POOL, WALLS, SNOW = 211, 212, 213, 214   # the place's own circuits: lantern light close by and farther out, nightfall
LINE = 152          # first row of the river
GROUND = 238        # row on which the cart stands
BOARD = 212         # upper edge of the counter
PAD = 40
yy, xx = np.mgrid[:H, :W]
rooms = iter(range(11, 180)); rng = np.random.default_rng(12)


def move(m, dx, dy):
    h, w = m.shape; out = np.zeros_like(m)
    out[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = m[max(0, -dy):h + min(0, -dy), max(0, -dx):w + min(0, -dx)]
    return out


def form(s, m, base, light=None, dark=None, l=2, d=3):
    s.put(m, base)
    if dark: s.put(m & ~move(m, -d, -d), dark)
    if light: s.put(m & ~move(m, l, l), light)


def nightfall(s):
    on = (s.b != NONE) & (s.g == NONE); cold = np.isin(s.b, [IX[k] for k in ("white", "mist", "haze", "aqua")])
    s.g[on] = table({**SHADE1, "plum": "plum"})[s.b][on]; s.i[on & ~cold] = WALLS; s.i[on & cold] = SNOW


def warm(s, mask, circuit, strong=None):
    """lantern light: snow turns to cream and peach, walls one step warmer; the rim is loose"""
    if strong is None: strong = np.zeros_like(mask)
    rim = mask & ~(move(mask, 4, 0) & move(mask, -4, 0) & move(mask, 0, 2) & move(mask, 0, -2)); on = mask & (~rim | checker()) & (s.b != NONE) & (s.g == NONE)
    a = {**WARM1, "white": "peach", "mist": "coral", "haze": "coral", "peri": "mauve"}; b = {**WARM1, "white": "cream", "mist": "peach", "haze": "peach"}
    s.g[on] = np.where(strong, table(b)[s.b], table(a)[s.b])[on]; s.i[on] = circuit


def panes(s, x, y, w, h, frame="cream", lit="cream", circuit=None, off="indigo"):
    s.window(x, y, w, h, off, lit, circuit or next(rooms), frame, frame); s.rect(x - 2, y + h + 1, x + w + 2, y + h + 2, "white")


# ---- the other bank

def bank():
    s = Sheet(); a, b = wobble(W, 3, 8, 70), wobble(W, 4, 4, 30)
    for x in range(W): t = 122 + a[x] - (x - 280) * .02; s.rect(x, t, x + 1, LINE, "haze"); s.rect(x, 134 + b[x], x + 1, LINE, "peri")
    for x in range(0, W, 4): h = 5 + (x * 7) % 7; y = 136 + b[x]; [s.rect(x - k // 2, y - h + k, x + k // 2 + 1, y - h + k + 1, "peri") for k in range(h)]
    x = 150
    while x < W:
        w, h = int(rng.integers(13, 25)), int(rng.integers(9, 19)); wall = ("slate", "slate", "mauve", "indigo", "slate", "coral")[int(rng.integers(6))]; y = LINE - 2 - h
        s.rect(x, y, x + w, LINE, wall); s.rect(x + w - 2, y, x + w, LINE, "indigo" if wall != "indigo" else "night")
        if rng.random() < .5:
            for k in range(w // 2 + 2): s.rect(x - 1 + k, y - k // 1.4, x + w + 1 - k, y - k // 1.4 + 1, wall); s.rect(x - 2 + k, y - k // 1.4 - 1, x + 1 + k, y - k // 1.4 + 1, "white"); s.rect(x + w - 1 - k, y - k // 1.4 - 1, x + w + 2 - k, y - k // 1.4 + 1, "white")
        else: s.rect(x - 1, y - 4, x + w + 1, y, "white"); s.rect(x + 1, y - 5, x + w - 1, y - 4, "white")
        for wy in range(y + 3, LINE - 5, 6):
            for wx in range(x + 3, x + w - 4, 5): s.rect(wx, wy, wx + 2, wy + 3, "night", ("cream", "amber", "cream")[int(rng.integers(3))], next(rooms) % 176 + 1)
        x += w + int(rng.integers(0, 4))
    # the church among them
    s.rect(436, 112, 447, LINE, "slate"); s.rect(444, 112, 447, LINE, "indigo"); [s.rect(441 - k * .4, 92 + k, 442 + k * .4, 93 + k, "indigo") for k in range(18)]; s.rect(434, 109, 449, 112, "white"); s.rect(440, 118, 443, 124, "night", "cream", 204)
    s.rect(0, LINE - 3, W, LINE - 1, "white"); s.rect(0, LINE - 1, W, LINE, "slate")
    halos = []
    for x in range(168, W, 41): s.rect(x, LINE - 13, x + 1, LINE - 3, "ink"); s.rect(x - 1, LINE - 16, x + 2, LINE - 13, "indigo", "cream", 200)
    nightfall(s)
    return s


# ---- the bridge and the barges

SPANS = (24, 102, 156, 194, 221, 241, 256)
deck = lambda x: 105 + (x - 60) * .165
foot = lambda x: 176 - (x - 24) * .088


def barge(s, x0, x1, y, hull, dark, band, deep, cabin):
    """a river barge lying on row y; its cabin stands at one end"""
    m = s.poly([(x0, y - deep), (x0 + 10, y - deep + 4), (x1 - 14, y - deep + 4), (x1, y - deep - 2), (x1 - 5, y - 1), (x0 + 5, y - 1)]); form(s, m, hull, None, dark, 1, 4)
    q = m & (yy - (y - deep + 4) < 2) & (yy - (y - deep + 4) >= 0); s.put(q, band); s.put(m & (yy >= y - 3), "ink")
    s.rect(x0 + 34, y - deep - 2, x1 - 18, y - deep + 4, "plum"); up = wobble(x1 - x0, x0, 1.4, 11)
    for x in range(x0 + 32, x1 - 16): s.rect(x, y - deep - 5 + up[x - x0], x + 1, y - deep, "white"); s.px(x, y - deep, "haze")
    s.rect(x0 + 8, y - deep - 12, x0 + 32, y - deep + 4, cabin[0]); s.rect(x0 + 28, y - deep - 12, x0 + 32, y - deep + 4, cabin[1]); s.rect(x0 + 6, y - deep - 15, x0 + 34, y - deep - 12, "white"); s.rect(x0 + 6, y - deep - 12, x0 + 34, y - deep - 11, "haze")
    for x in (x0 + 11, x0 + 20): s.rect(x - 1, y - deep - 9, x + 6, y - deep - 2, "cream"); s.rect(x, y - deep - 8, x + 5, y - deep - 3, "night", "amber", next(rooms) if x < x0 + 15 else 186)
    s.rect(x0 + 24, y - deep - 21, x0 + 27, y - deep - 15, "ink"); s.rect(x0 + 23, y - deep - 22, x0 + 28, y - deep - 21, "white")
    # what the water keeps of it
    r = np.random.default_rng(x0)
    for k in range(1, deep + 9):
        c = "ink" if k < 3 else dark if k < deep else "indigo"; sway = int(r.integers(-2, 3)); a = 5 + k * .5; n = x0 + a
        while n < x1 - a: w = int(r.integers(9, 26)); s.rect(n + sway, y + k - 1, min(n + w, x1 - a) + sway, y + k, c) if r.random() > k / (deep + 14) else None; n += w + int(r.integers(1, 5))
    return [x0 + 25, y - deep - 23]


def river():
    s = Sheet(); x0, x1 = 0, SPANS[-1]
    wall = (xx <= x1) & (yy >= deck(xx) + 3) & (yy <= foot(xx)); s.put(wall, "slate")
    for a, b in zip(SPANS, SPANS[1:]):
        pier = (b - a) * .15; cx, rx = (a + b) / 2 + pier * .3, (b - a) / 2 - pier; base = foot(cx) - 1; ry = (base - deck(cx)) * .74
        inside = ((xx - cx) / rx) ** 2 + ((yy - base) / ry) ** 2 <= 1; ring = (((xx - cx) / (rx + 2.5)) ** 2 + ((yy - base) / (ry + 2.5)) ** 2 <= 1) & ~inside
        s.put(wall & ring, "peri"); under = wall & inside; s.put(under, "indigo"); s.put(under & ((((xx - cx + pier * .8) / rx) ** 2 + ((yy - base) / (ry * .96)) ** 2) <= 1), None)
        px = xx - (b - pier * .5); s.put(wall & (abs(px) < max(1.5, pier * .55)) & (yy > deck(xx) + 5), "indigo"); s.put(wall & (abs(px + pier * .5) < 1) & (yy > deck(xx) + 5), "peri"); s.put((abs(px) < pier * .8 + 1) & (yy >= foot(b) - 3) & (yy <= foot(b) + 1), "night"); s.put((abs(px) < pier * .8 + 1) & (yy >= foot(b) - 5) & (yy < foot(b) - 3), "white")
    lamps = []
    for x in range(x0, x1): y = deck(x); s.rect(x, y - 2, x + 1, y + 1, "white"); s.rect(x, y + 1, x + 1, y + 3, "indigo"); s.px(x, y + 3, "haze")
    for x in (34, 84, 124, 158, 186, 209, 228, 244): y = deck(x); h = int(17 - x * .042); s.rect(x, y - h, x + 1, y - 1, "ink"); s.rect(x - 1, y - h - 3, x + 2, y - h, "indigo", "cream", 200); s.rect(x - 1, y - h - 4, x + 2, y - h - 3, "white"); lamps.append([x, int(y - h - 2), int(foot(x))])
    # broken reflection
    for x in range(0, x1):
        f = int(foot(x))
        for k in range(1, 26):
            y = f + k; up = f - k * 1.5
            if y < 200 and (x + y * 13) % 29 > k * .5 and 0 < up: v = s.b[int(up), x]; s.px(x, y, "night" if v in (IX["indigo"], IX["night"]) else "indigo") if v != NONE and (y * 7 + x // 9) % 4 else None
    chimneys = [barge(s, 206, 292, 172, "mauve", "plum", "cream", 9, ("peri", "slate")), barge(s, 92, 226, 193, "red", "plum", "cream", 14, ("teal", "deep"))]
    s.rect(196, 154, 198, 180, "ink"); s.rect(134, 158, 136, 180, "ink"); s.line(135, 159, 197, 157, "slate")
    # ice along the bank
    r = np.random.default_rng(8)
    for k in range(34): x, y, w = int(r.integers(0, 420)), int(r.integers(192, 202)), int(r.integers(7, 24)); s.rect(x, y, x + w, y + 2, "white"); s.rect(x + 1, y + 2, x + w - 1, y + 3, "aqua")
    nightfall(s)
    return s, lamps, chimneys


# ---- the quay

def quay(lanterns):
    s = Sheet(); a = wobble(W, 15, 1.4, 17)
    for x in range(W): s.rect(x, 200 + a[x], x + 1, H, "white"); s.rect(x, 200 + a[x], x + 1, 202 + a[x], "mist"); s.px(x, 200 + a[x], "haze")
    for k, (x, y, w) in enumerate(((70, 214, 60), (150, 222, 44), (208, 212, 40), (96, 250, 90), (240, 254, 70), (350, 251, 52), (20, 236, 70), (420, 246, 60), (480, 254, 60), (160, 240, 30))): s.rect(x, y, x + w, y + 1, "mist"); s.rect(x + 9, y + 1, x + w - 14, y + 2, "mist"); s.rect(x + w + 5, y + 2, x + w + 17, y + 3, "haze")
    # houses above the wall
    s.rect(414, 20, 484, 122, "coral"); s.rect(414, 20, 419, 122, "mauve"); s.rect(484, 34, W, 122, "peach"); s.rect(484, 34, 488, 122, "coral")
    for y in (52, 78):
        for x in (428, 447, 466): panes(s, x, y, 9, 13); [s.rect(q, y - 1, q + 3, y + 14, "teal") for q in (x - 5, x + 11)]
    for y in (52, 80):
        for x in (498, 520, 542): panes(s, x, y, 9, 13, "white")
    s.rect(446, 101, 457, 122, "deep"); s.rect(444, 99, 459, 101, "white"); s.rect(448, 103, 455, 109, "night", "amber", 9)
    # the wall of the river and the stairs that come down along it
    m = (xx >= 406) & (yy >= 122) & (yy < 234); s.bricks(m, 14, 8, "mauve", "plum", ("coral", "plum"), .08, 4, .55); s.rect(406, 118, W, 122, "white"); s.rect(406, 122, W, 124, "plum"); s.snow(404, W, 119, 3, 6, 1.6, "haze")
    s.rect(402, 116, 414, 234, "mauve"); s.rect(402, 116, 404, 234, "coral"); s.rect(411, 116, 414, 234, "plum"); s.snow(400, 416, 116, 5, 9, 1, "haze"); s.rect(400, 116, 416, 118, "plum")
    for k in range(13):
        x, y = 418 + k * 8, 234 - k * 8.5; s.rect(x, y, W, y + 9, "plum"); s.rect(x, y - 1, x + 10, y + 2, "white"); s.rect(x, y + 2, x + 9, y + 3, "haze"); s.rect(x + 10, y, x + 11, y + 8, "night")
    for k in range(0, 13, 3): x, y = 420 + k * 8, 234 - k * 8.5; s.rect(x, y - 17, x + 1, y - 1, "ink")
    s.line(418, 216, 520, 108, "ink", 2)
    lamp = s.lamp(458, 118, 30, 220)
    # bench by the water, a stack of firewood under the stairs, posts for the ropes
    s.rect(189, 231, 255, 232, "coral", "coral", WALLS); s.rect(189, 232, 255, 235, "mauve", "mauve", WALLS); s.rect(189, 235, 255, 236, "ink"); [s.rect(x, 236, x + 3, 245, "plum", "plum", WALLS) for x in (195, 246)]; s.rect(188, 245, 258, 246, "mist")
    for x in (170, 262): s.rect(x, 193, x + 8, 206, "ink"); s.rect(x - 1, 193, x + 9, 195, "night"); s.rect(x - 1, 190, x + 9, 193, "white")
    # a rowing boat pulled up for the winter, full of snow
    hull = s.poly([(80, 224), (88, 228), (112, 231), (138, 230), (158, 222), (152, 236), (142, 243), (94, 243), (85, 235)]); form(s, hull, "peach", None, "coral", 1, 4)
    for x in range(80, 159): rows_ = np.where(hull[:, x])[0]; y = rows_.min() if len(rows_) else 0; y and (s.rect(x, y, x + 1, y + 2, "red"), s.rect(x, y + 6, x + 1, y + 7, "coral"))
    a = wobble(W, 91, 1.6, 9)
    for x in range(88, 152): y = np.where(hull[:, x])[0].min(); up = 7 * (1 - ((x - 120) / 33) ** 2); s.rect(x, y - up + a[x] * .6, x + 1, y, "white"); s.px(x, y - up + a[x] * .6, "haze"); s.px(x, y - 1, "mist")
    s.line(98, 220, 146, 233, "mauve", 2); s.rect(143, 231, 152, 236, "mauve"); s.rect(82, 243, 156, 245, "mist"); s.rect(90, 245, 148, 246, "haze")
    s.line(174, 197, 214, 187, "ink"); s.line(262, 197, 226, 189, "ink")
    for j in range(4):
        for k in range(6 - j): x, y = 426 + k * 7 + j * 3, 241 - j * 6; form(s, s.disc(x + 3.5, y, 3.5, 3.4), "coral", "peach", "mauve", 1, 1); s.rect(x + 3, y - 1, x + 4, y + 1, "mauve"); s.rect(x + 1, y - 4, x + 6, y - 3, "white") if j == 3 or k in (0, 5 - j) else None
    s.rect(424, 244, 474, 246, "mist")
    # light: the lamp above the stairs, then the lanterns
    warm(s, (s.disc(459, 120, 40, 7) & (yy > 114)) | (s.disc(459, 124, 34, 26) & (yy >= 122)), 220, s.disc(459, 119, 26, 4))
    wall = (xx >= 402) & (yy < 234)
    if not lanterns: nightfall(s); return s, lamp
    warm(s, s.disc(400, 208, 34, 34) & wall, NEAR_POOL); warm(s, s.disc(326, 246, 116, 21) & ~wall, NEAR_POOL, s.disc(326, 246, 116, 21)); warm(s, s.disc(322, 246, 150, 34) & (yy > 203) & ~wall, POOL)
    kept = s.disc(410, 200, 66, 70) & wall & (s.g == NONE) & (s.b != NONE); s.g[kept] = table({k: SHADE1[k] for k in ("white", "mist", "haze")})[s.b][kept]; s.i[kept] = POOL
    nightfall(s)
    return s, lamp


# ---- the cart

def shelf(s, x0, x1, y):
    s.rect(x0, y, x1, y + 2, "coral"); s.rect(x0, y + 2, x1, y + 3, "ink")


def bowl_stack(s, x, y, n, c, d):
    for k in range(n): s.rect(x - (k == n - 1), y - 2 - k * 2, x + 8 + (k == n - 1), y - k * 2, c); s.rect(x + 1, y - 1 - k * 2, x + 7, y - k * 2, d)


def inside():
    """the back of the open cart: a warm box with shelves"""
    s = Sheet(); s.rect(268, 150, 394, 232, "plum"); s.rect(270, 158, 392, BOARD, "mauve"); s.rect(270, 158, 392, 163, "plum")
    for x in range(280, 392, 10): s.rect(x, 163, x + 1, BOARD, "plum")
    shelf(s, 330, 392, 189); shelf(s, 330, 392, 203)
    for x, n, c, d in ((334, 3, "cream", "peach"), (346, 4, "aqua", "teal"), (358, 2, "cream", "peach"), (370, 3, "white", "mist"), (382, 2, "aqua", "teal")): bowl_stack(s, x, 189, n, c, d)
    for x, c, d, h in ((334, "red", "plum", 7), (341, "amber", "coral", 9), (349, "teal", "deep", 8), (358, "cream", "coral", 6), (366, "red", "plum", 9), (374, "amber", "coral", 7), (383, "cream", "coral", 8)): s.rect(x, 203 - h, x + 5, 203, c); s.rect(x + 4, 203 - h, x + 5, 203, d); s.rect(x + 1, 202 - h, x + 4, 203 - h, "ink")
    for x in (300, 308, 316): s.line(x, 170, x, 182, "ink"); s.rect(x - 1, 181, x + 3, 184, "ink")                       # ladles on their hooks
    s.rect(296, 169, 322, 170, "ink")
    q = np.zeros((H, W), bool); q[163:BOARD, 270:392] = True; lit = q & s.disc(331, 172, 62, 30); lit &= checker() | s.disc(331, 172, 58, 27)
    for a, b in (("mauve", "coral"), ("plum", "mauve"), ("peach", "cream"), ("coral", "peach")): m = lit & (s.b == IX[a]); s.g[m] = IX[b]; s.i[m] = NEAR_POOL
    rest = q & (s.g == NONE); s.g[rest] = s.b[rest]; s.i[rest] = NEAR_POOL
    nightfall(s); return s


def wheel(s, cx, cy, r):
    s.put(s.disc(cx, cy, r) & ~s.disc(cx, cy, r - 2.4), "ink"); [s.line(cx, cy, cx + (r - 2) * math.cos(k * math.pi / 4), cy + (r - 2) * math.sin(k * math.pi / 4), "ink") for k in range(8)]; s.put(s.disc(cx + .5, cy + .5, 2.6), "amber")


def body(s):
    """the box of the cart on its wheels, the same by day and by night"""
    s.rect(272, BOARD + 3, 390, GROUND - 6, "red"); s.rect(272, BOARD + 3, 390, BOARD + 5, "plum"); s.rect(384, BOARD + 5, 390, GROUND - 6, "plum")
    for x in range(272, 386, 19): s.rect(x + 3, BOARD + 7, x + 17, GROUND - 9, "coral"); s.rect(x + 4, BOARD + 8, x + 17, GROUND - 9, "red")
    s.rect(272, GROUND - 6, 390, GROUND - 4, "plum"); wheel(s, 294, GROUND - 10, 11); wheel(s, 368, GROUND - 10, 11)
    s.line(390, 226, 402, 222, "ink", 2)


def folded():
    s = Sheet(); body(s)
    m = s.poly([(266, 216), (270, 204), (284, 196), (312, 191), (350, 190), (380, 195), (393, 204), (397, 216), (380, 219), (362, 216), (340, 219), (318, 216), (296, 219), (280, 216)]); form(s, m, "teal", None, "deep", 1, 4)
    for x in (292, 330, 368): s.line(x, 194, x + 2, 217, "red"); s.rect(x, 217, x + 4, 220, "red")
    top = {x: np.where(m[:, x])[0].min() for x in range(267, 397)}; up = wobble(W, 71, 2.4, 12); lo = wobble(W, 72, 3, 8)
    for x, y in top.items(): e = min(1, (x - 266) / 10, (397 - x) / 10); s.rect(x, y - (6 + up[x]) * e, x + 1, y + 5 + lo[x] * e, "white"); s.px(x, y + 5 + lo[x] * e, "haze")
    s.rect(374, 172, 379, 192, "ink"); s.rect(371, 169, 382, 172, "ink"); s.rect(370, 166, 383, 169, "white")
    for x0, x1 in ((282, 306), (356, 380)): s.snow(x0, x1, GROUND + 1, 2, x0, 1.2, "mist")
    warm(s, s.disc(400, 214, 1, 1), POOL); nightfall(s); return s


def unfolded():
    s = Sheet(); body(s); s.rect(262, BOARD, 400, BOARD + 3, "peach"); s.rect(262, BOARD + 2, 400, BOARD + 3, "coral")
    for x in (268, 390): s.rect(x, 156, x + 4, BOARD, "plum"); s.rect(x, 156, x + 1, BOARD, "coral")
    # canvas roof in broad stripes, under its snow
    m = s.poly([(278, 136), (384, 136), (406, 157), (256, 157)])
    s.put(m, "teal"); k = ((xx - 331) / (0.72 + (yy - 136) * .0135) + 400) // 15 % 2 == 0; s.put(m & k, "deep"); s.put(m & (yy > 153), "deep"); s.put(m & (yy > 153) & k, "night")
    for n in range(10): x = 256 + n * 15; s.put(s.disc(x + 7.5, 157, 7.5, 5) & (yy >= 157), "teal" if n % 2 else "deep")
    up = wobble(W, 81, 1.8, 12); lo = wobble(W, 82, 3, 9)
    for x in range(268, 395): e = min(1, (x - 267) / 12, (395 - x) / 12); y = 136 + max(0, 278 - x, x - 384) * .95; s.rect(x, y - (5 + up[x]) * e, x + 1, y + 5 + lo[x], "white"); s.px(x, y + 5 + lo[x], "haze")
    s.rect(376, 118, 381, 134, "ink"); s.rect(373, 115, 384, 118, "ink"); s.rect(374, 113, 383, 115, "white")
    # the pot on the fire end, bowls ready
    s.rect(274, 196, 300, BOARD, "slate"); s.rect(274, 196, 278, BOARD, "peri"); s.rect(295, 196, 300, BOARD, "night"); s.rect(272, 194, 302, 197, "peri"); s.rect(270, 200, 274, 204, "ink"); s.rect(300, 200, 304, 204, "ink"); s.rect(275, BOARD - 3, 300, BOARD, "ink", "amber", NEAR_POOL)
    bowl_stack(s, 382, BOARD, 3, "cream", "peach")
    for mask in ((yy >= 157) & (yy < 163), (yy >= BOARD) & (yy < 232)):
        for a, b in (("teal", "aqua"), ("deep", "teal"), ("night", "deep"), ("peach", "cream"), ("red", "red"), ("plum", "plum"), ("coral", "coral")): q = mask & (s.b == IX[a]) & (s.g == NONE) & (xx > 257) & (xx < 405); s.g[q] = IX[b]; s.i[q] = NEAR_POOL
    canvas = (yy < 157) & (yy > 135) & np.isin(s.b, [IX["teal"], IX["deep"]]); s.g[canvas] = s.b[canvas]      # the roof keeps its colour at night
    nightfall(s); return s


wide = lambda a, b: np.concatenate([a.pack(), a.pack()[:, -1:].repeat(PAD, 1), b.pack(), b.pack()[:, -1:].repeat(PAD, 1)], 1)


# ---- people and small things

def cook():
    """round, headscarf, sleeves rolled up; seen above the counter, which lies on the last row. The middle is column 16"""
    out = {}; q = np.mgrid[:34, :34][0]
    def draw(left, right, head=0, blink=False, item=None):
        s = Sheet(34, 34); c = 16
        def limb(side, hand):
            sx, sy = c + side * 8, 20; ex, ey = (sx + hand[0]) / 2 + side * 2, max(sy + 4, (hand[1] + sy) / 2 + 2); s.line(sx - 1, sy, ex, ey, "cream", 3); s.line(ex, ey, hand[0], hand[1], "peach", 3)
        if item == "ladle": s.line(left[0] + 1, left[1], left[0] - 4, left[1] + 11, "ink")
        form(s, s.poly([(c - 9, 18), (c - 5, 15), (c + 6, 15), (c + 10, 18), (c + 11, 34), (c - 10, 34)]), "cream", None, "peach", 1, 2)
        s.put(s.poly([(c - 5, 20), (c + 6, 20), (c + 8, 34), (c - 7, 34)]), "teal"); s.rect(c - 5, 15, c - 3, 21, "teal"); s.rect(c + 4, 15, c + 6, 21, "teal"); s.rect(c + 5, 22, c + 7, 34, "deep")
        limb(1, right); limb(-1, left)
        h = c + head; face = s.disc(h + .5, 9.4, 5.8, 6); s.put(face, "peach"); s.put(face & ~s.disc(h - .4, 9, 5.8, 6), "coral")
        s.put(s.disc(h + .5, 6.6, 6.4, 6.2) & (q < 7), "red"); s.rect(h - 6, 6, h + 7, 8, "red"); s.rect(h - 6, 7, h + 7, 8, "plum"); [s.px(h + dx, dy, "cream") for dx, dy in ((-3, 4), (0, 2), (3, 4), (0, 5), (-5, 6), (5, 6))]
        s.rect(h + 6, 7, h + 9, 9, "red"); s.rect(h + 7, 9, h + 9, 12, "plum")
        for d in (-3, 3): s.rect(h + d, 9, h + d + 1, 10 if blink else 11, "ink")
        s.rect(h - 5, 11, h - 3, 12, "coral"); s.rect(h + 4, 11, h + 6, 12, "coral"); s.rect(h - 1, 13, h + 2, 14, "plum"); s.px(h - 2, 12, "plum"); s.px(h + 2, 12, "plum")
        x, y = left
        if item == "lid": s.rect(x - 9, y - 1, x + 12, y + 1, "peri"); s.rect(x - 7, y - 2, x + 10, y - 1, "slate"); s.rect(x, y - 4, x + 3, y - 2, "ink")
        if item == "rag": s.rect(x - 4, 31, x + 6, 34, "white"); s.rect(x - 4, 33, x + 6, 34, "haze")
        if item == "bowl": s.rect(c - 5, 27, c + 7, 30, "aqua"); s.rect(c - 4, 30, c + 6, 32, "teal"); s.rect(c - 4, 26, c + 6, 27, "amber")
        return s.b
    arm = (27, 31)
    out["rest"] = draw((3, 31), arm); out["blink"] = draw((3, 31), arm, blink=True); out["look"] = draw((3, 31), arm, head=-2)
    out["stir0"] = draw((2, 20), arm, head=-1, item="ladle"); out["stir1"] = draw((6, 21), arm, head=-1, item="ladle"); out["lift"] = draw((3, 13), arm, head=-1, item="lid")
    out["wipe0"] = draw((6, 30), arm, item="rag"); out["wipe1"] = draw((13, 30), arm, head=1, item="rag"); out["bowl"] = draw((11, 28), (22, 28), item="bowl")
    return {f"cook-{k}": v for k, v in out.items()}


def cook_outside():
    """the same woman on her feet, from the side: she walks, sweeps, and reaches up with a taper"""
    top = ["....rrrr......", "...rcrrrr.....", "...rrrcrrr....", "..prrrrrrr....", ".rrpfffff.....", ".pr.ffkff.....", "....fffff.....", "....offf......", "...ccccc......", "..ccccccc.....", "..cccccccc....", "..cccccttc....", ".ccccccttd....", ".ccccccttd....", ".ccfcccttd....", "..ffcccttd....", "..pppppttd....", ".pppppppttp...", ".pppppppttp...", ".ppppppppttp..", ".ppppppppppp..", ".ppppppppppp..", ".pppppppppppp.", ".pppppppppppp.", "..pppppppppp.."]
    legs = [["...iii..iii...", "...iii..iii...", "...kk....kk...", "...kkk...kkk..", "...kkkk..kkkk."], ["....iiiii.....", "....iiii......", "....kkkk......", "....kkkkk.....", "....kkkkkk...."], ["...iii..iii...", "..iii....iii..", "..kk.....kkk..", ".kkk......kkk.", "..k.......kkk."]]
    out = {f"cw{n}": letters(top + legs[k]) for n, k in enumerate((0, 1, 2, 1))}
    for n in range(2):
        s = Sheet(34, 32); s.stamp(6, 2, letters(top + legs[1])); x = 22 + n * 5; s.line(15, 13, x - 3, 18, "cream", 3); s.rect(x - 3, 17, x, 20, "peach"); s.line(x - 6, 8, x + 3, 27, "mauve", 1); s.put(s.poly([(x, 26), (x + 5, 26), (x + 8, 32), (x - 2, 32)]), "amber"); s.rect(x, 26, x + 5, 27, "red"); out[f"sweep{n}"] = s.b
    s = Sheet(22, 62); s.stamp(2, 32, letters(top + legs[1])); s.line(11, 42, 15, 32, "cream", 3); s.rect(15, 29, 18, 32, "peach"); s.line(17, 29, 17, 4, "plum"); s.rect(16, 1, 19, 4, "amber"); s.px(17, 0, "cream"); out["reach"] = s.b
    return out


def backs():
    """guests on their stools, from behind: resting, the spoon on its way, bent over the bowl"""
    out = {}
    kinds = dict(driver=("indigo", "night", "night", "cap", "mauve"), writer=("teal", "deep", "ink", "hair", "amber"), p1=("mauve", "plum", "mauve", "hat", "plum"), p2=("teal", "deep", "mauve", "hood", "deep"), p3=("slate", "indigo", "indigo", "beanie", "red"), p4=("amber", "coral", "cream", "beanie", "coral"))
    for who, (coat, dark, head, kind, scarf) in kinds.items():
        for n in range(3):
            s = Sheet(22, 34); c = 10; low = 2 if n == 2 else 0; q = np.mgrid[:34, :22][0]
            s.rect(c - 5, 25, c - 1, 30, "indigo" if coat != "indigo" else "night"); s.rect(c + 2, 25, c + 6, 30, "indigo" if coat != "indigo" else "night"); s.rect(c - 6, 30, c - 1, 32, "ink"); s.rect(c + 2, 30, c + 7, 32, "ink")
            form(s, s.poly([(c - 5, 13 + low), (c - 3, 11 + low), (c + 4, 11 + low), (c + 6, 13 + low), (c + 7, 26), (c - 6, 26)]), coat, None, dark, 1, 3); s.rect(c, 17, c + 1, 26, dark)
            if n == 1: s.line(c + 5, 15, c + 9, 18, coat, 3); s.line(c + 9, 17, c + 7, 11, dark, 2)
            else: s.rect(c + 5, 15 + low, c + 8, 22, dark)
            s.rect(c - 7, 15 + low, c - 4, 22, coat)
            y = low; s.put(s.disc(c + .5, 6 + y, 4.6, 5), "peach");
            s.put(s.disc(c + .5, 5.6 + y, 5, 5.2) & (q < 9 + y), {"writer": "ink", "p1": "plum", "p2": "mauve", "p3": "plum", "p4": "night", "driver": "plum"}[who])
            if kind == "cap": s.rect(c - 5, 1 + y, c + 6, 4 + y, "night"); s.rect(c - 4, y, c + 5, 1 + y, "night"); s.rect(c - 5, 4 + y, c + 6, 5 + y, "ink")
            if kind == "hat": s.rect(c - 6, 5 + y, c + 7, 6 + y, "mauve"); s.put(s.disc(c + .5, 4 + y, 4.6, 4.4) & (q < 5 + y), "mauve"); s.rect(c - 4, 4 + y, c + 5, 5 + y, "coral")
            if kind == "beanie": s.put(s.disc(c + .5, 5 + y, 5, 5) & (q < 6 + y), head); s.rect(c - 5, 5 + y, c + 6, 7 + y, "peach" if head == "cream" else "night"); s.rect(c, y - 1, c + 2, 1 + y, "white" if head == "cream" else "slate")
            if kind == "hood": s.rect(c - 2, y, c + 4, 1 + y, "coral"); s.rect(c + 5, 4 + y, c + 6, 9 + y, "plum")
            if who == "writer": [s.px(c + x, yy_ + y, "ink") for x, yy_ in ((-5, 1), (5, 0), (0, 0), (6, 4), (-6, 5))]
            s.rect(c - 5, 10 + y, c + 6, 12 + y, scarf); s.rect(c + 3, 12 + y, c + 6, 17 + y, scarf) if kind in ("hair",) or who == "p3" else None
            out[f"back-{who}{n}"] = s.b
    s = Sheet(16, 12); s.rect(1, 0, 15, 2, "coral"); s.rect(1, 2, 15, 3, "plum"); s.rect(2, 3, 4, 12, "plum"); s.rect(12, 3, 14, 12, "plum"); s.rect(4, 7, 12, 8, "plum"); out["stool"] = s.b
    return out


def lanterns():
    out = {}; shape = lambda s, c: s.disc(5.5, 7, 5.5, 5)
    for k, (c, d, l, h) in enumerate((("amber", "coral", "cream", "white"), ("red", "plum", "amber", "cream"))):
        for on in range(2):
            s = Sheet(11, 15); m = shape(s, c); s.rect(5, 0, 6, 3, "ink"); s.put(m, l if on else c); s.put(m & ~move(m, -1, -1), c if on else d); s.put(s.disc(5, 7, 2.6, 3), h if on else c); s.rect(3, 2, 8, 3, "ink"); s.rect(3, 11, 8, 12, "ink"); s.rect(5, 12, 6, 15, d); s.b[5][m[5]] = IX[c if on else d]; s.b[9][m[9]] = IX[c if on else d]; out[f"lantern{k}{on}"] = s.b
    return out


def puffs():
    """steam: round clouds in four sizes; thick and warm, thinner, nearly gone"""
    out = {}
    for n, r in enumerate((5, 8, 12, 16)):
        for k, (light, shade) in enumerate((("white", "cream"), ("cream", "peach"), ("pinkl", "pinkm"), ("mist", "haze"))):
            for thin in range(3):
                s = Sheet(r * 3, r * 2 + 1); c = r * 1.5; q = np.mgrid[:s.h, :s.w]
                lobes = [s.disc(c + dx * r, dy * r, rr * r, rr * r * .96) for dx, dy, rr in ((-.1, .78, .74), (-.82, 1.24, .56), (.74, 1.12, .62), (.1, 1.42, .52), (-.45, .95, .6))]; m = np.logical_or.reduce(lobes)
                keep = np.ones_like(m) if thin == 0 else (q[0] + q[1]) % 2 == 0 if thin == 1 else (q[0] % 2 == 0) & ((q[1] + q[0] // 2) % 2 == 0)
                low = m & ~move(m, -max(1, r // 5), -max(1, r // 3)); low |= lobes[2] & ~move(lobes[2], -max(1, r // 5), -max(1, r // 4)) & (q[0] > r)
                s.put(m & keep, light); s.put(low & keep, shade); out[f"puff{n}{k}{thin}"] = s.b
    return out


def bits():
    out = {}
    s = Sheet(66, 7); a = wobble(66, 5, 1.4, 8); [(s.rect(x, 1 + max(0, a[x]), x + 1, 6, "white"), s.px(x, max(0, a[x]), "haze"), s.px(x, 6, "haze")) for x in range(66)]; out["bench-snow"] = s.b[:, :66]
    out["bowl"] = letters([".aaaaaa.", "qqqqqqqq", "tqqqqqqt", ".tttttt."]); out["dogbowl"] = letters([".aaaaaaa.", "rrrrrrrrr", ".ppppppp."]); out["lid"] = letters([".............kkk.............", "......sssssssssssssssss......", "..eeeeeeeeeeeeeeeeeeeeeeeee.."])
    out["sparrow0"] = letters([".mm...", "kmmm..", ".fmmmm", ".ffm..", "..k..."]); out["sparrow1"] = letters(["......", "..mm.m", ".fmmm.", "kfm...", "..k..."])
    for n in range(2):
        s = Sheet(52, 17)
        for k, (x, w, h, c, d) in enumerate(((0, 9, 12, "white", "haze"), (12, 7, 9, "red", "plum"), (22, 10, 13, "aqua", "teal"), (35, 6, 8, "amber", "coral"), (43, 9, 11, "white", "haze"))): sway = (k + n) % 2; s.rect(x, 0, x + w, h - 2, c); s.rect(x + sway, h - 2, x + w + sway, h, c); s.rect(x + w - 2 + sway, 2, x + w + sway, h, d); s.px(x, 0, "ink"); s.px(x + w - 1, 0, "ink")
        out[f"washing{n}"] = s.b
    out["tramlet"] = letters(["..wwwwwwwwwwwwww..", ".rcrccrccrccrccrr.", ".rcrccrccrccrccrr.", ".rrrrrrrrrrrrrrrr.", "...kk........kk..."])
    return out


if __name__ == "__main__":
    far = bank(); mid, lamps, chimneys = river(); dusk, stairlamp = quay(False); near, _ = quay(True)
    props, at = sheet({**cook(), **cook_outside(), **backs(), **lanterns(), **puffs(), **bits()}, 512)
    write("soup", {"bank": far.pack(), "river": mid.pack(), "quay": wide(dusk, near), "inside": wide(Sheet(), inside()), "cart": wide(folded(), unfolded()), "props": props},
          {"props": at, "lamps": lamps, "chimneys": chimneys, "stairlamp": stairlamp, "open": W + PAD})

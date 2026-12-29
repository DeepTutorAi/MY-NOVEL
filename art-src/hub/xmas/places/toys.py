# The toy shop, seen from inside its window. Far to near: the street, the people at the glass, the window with its upper step,
# the things in the middle of the railway, the hill and the village that hide its bends. The three shop pictures are painted
# twice side by side: with the shop's own colours, and as they stand in the dark with only the street's light on their edges.
import os, sys, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from kit import *

SHOP, WALLS, SNOW, FROST = 202, 212, 213, 211
STEP, REAR, FRONT, MIDDLE = 208, 222, 246, 239   # rows: feet of the toys on the upper step, the two tracks, feet of the things between them
PAD = 40
rooms = iter(range(7, 180))


def move(m, dx, dy):
    """a mask shifted without wrapping round"""
    h, w = m.shape; out = np.zeros_like(m)
    out[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = m[max(0, -dy):h + min(0, -dy), max(0, -dx):w + min(0, -dx)]
    return out


def form(s, m, base, light=None, dark=None, l=2, d=3):
    """a body in three flat tones: light along its upper left, dark along its lower right"""
    s.put(m, base)
    if dark: s.put(m & ~move(m, -d, -d), dark)
    if light: s.put(m & ~move(m, l, l), light)


def arc(s, cx, cy, rx, ry, a0, a1, c, thick=1):
    n = int(max(rx, ry) * abs(a1 - a0) * 1.6) + 2
    for k in range(n + 1):
        a = a0 + (a1 - a0) * k / n; x, y = cx + rx * math.cos(a), cy + ry * math.sin(a); s.rect(round(x), round(y), round(x) + thick, round(y) + thick, c)


MOUTH = lambda cx, cy, rx, ry: Sheet().disc(cx, cy, rx + 1, ry + 1) & (np.mgrid[:H, :W][0] <= cy)   # the dark inside a tunnel
LAMP = Sheet().disc(290, 226, 168, 46)


class Shelf(Sheet):
    """a picture of toys; remembers where every toy begins, so that the night can draw its edges"""
    def __init__(s): super().__init__(); s.edge = np.zeros((H, W), bool)
    def toy(s, paint, rim=True):
        t = Sheet(); paint(t); m = t.b != NONE
        s.b[m] = t.b[m]; s.g[m] = t.g[m]; s.i[m] = t.i[m]; s.edge[m] = False
        if rim: side = 1 if np.where(m)[1].mean() < 290 else -1; s.edge |= m & (~move(m, 0, 1) | ~move(m, -side, 0) | (~move(m, 0, 2) & ~move(m, -side, 1)))
    def warm(s, middle):
        """the shop's lamp: cotton and dark wood take its warmth, the toys keep their own colours"""
        q = (s.b != NONE) & (s.g == NONE); one = s.b.copy(); near = one.copy()
        for a, b, c in (("white", "pinkl", "cream"), ("mist", "pinkm", "peach"), ("haze", "pinkm", "peach"), ("peri", "slate", "mauve"), ("night", "night", "plum"), ("plum", "plum", "mauve")): one[s.b == IX[a]] = IX[b]; near[s.b == IX[a]] = IX[c]
        rim = move(middle, 0, 3) & move(middle, 0, -3) & move(middle, 6, 0) & move(middle, -6, 0); pick = rim | (middle & checker())
        s.g[q] = np.where(pick, near, one)[q]; s.i[q] = SHOP


DARK = dict(white="slate", mist="indigo", haze="indigo", peri="indigo", slate="night", indigo="night", night="ink", ink="ink", cream="slate", peach="indigo", coral="plum", mauve="plum", plum="night",
            amber="mauve", red="plum", aqua="teal", teal="deep", deep="night", pinkl="slate", pinkm="mauve", pinkd="plum")


def double(s, shine=None):
    """the picture and its night twin in one wide picture, each with a margin that repeats its edge"""
    day = s.pack(); n = day.copy(); on = s.b != NONE
    n[..., 0][on] = table(DARK)[s.b][on]
    if shine is not None:
        for a, b in (("slate", "haze"), ("indigo", "peri"), ("night", "indigo")): n[..., 0][shine & on & (n[..., 0] == IX[a])] = IX[b]
    n[..., 0][s.edge] = IX["haze"]; n[..., 0][s.edge & np.isin(s.b, [IX[k] for k in ("ink", "night", "plum", "mauve", "deep")])] = IX["peri"]
    keep = on & (s.i == FROST); n[..., 1][~(s.i == FROST)] = NONE; n[..., 2][~(s.i == FROST)] = 0
    return np.concatenate([day, day[:, -1:].repeat(PAD, 1), n, n[:, -1:].repeat(PAD, 1)], 1)


# ---- the street across the glass

def nightfall(s):
    """whatever has no lamp of its own is one tone darker after dark"""
    on = (s.b != NONE) & (s.g == NONE); cold = np.isin(s.b, [IX[k] for k in ("white", "mist", "aqua")])
    s.g[on] = table(SHADE1)[s.b][on]; s.i[on & ~cold] = WALLS; s.i[on & cold] = SNOW


def panes(s, x, y, w, h, frame="cream", lit="cream", circuit=None, off="indigo"):
    s.window(x, y, w, h, off, lit, circuit or next(rooms), frame, frame); s.rect(x - 2, y + h + 1, x + w + 2, y + h + 2, "white")


def street():
    s = Sheet()
    # hill, church and small roofs at the end of the lane
    top = wobble(W, 3, 5, 40)
    for x in range(W): s.rect(x, 146 + top[x], x + 1, 176, "haze")
    for x in range(236, 350, 5): h = 5 + (x * 7) % 6; y = 148 + top[x]; [s.rect(x - k // 2, y - h + k, x + k // 2 + 1, y - h + k + 1, "peri") for k in range(h)]
    s.rect(288, 128, 298, 172, "peri"); s.rect(295, 128, 298, 172, "slate"); s.rect(286, 126, 300, 128, "white")
    for k in range(17): s.rect(293 - k * .36, 109 + k, 293 + k * .36 + 1, 110 + k, "slate" if k > 1 else "amber")
    s.rect(291, 134, 294, 139, "indigo", "cream", 204)
    for x, w, h, c in ((262, 16, 18, "peri"), (300, 20, 22, "slate"), (316, 18, 15, "peri")):
        s.rect(x, 172 - h, x + w, 174, c)
        for k in range(7): s.rect(x - 1 + k, 172 - h - k, x + w + 1 - k, 173 - h - k, "white")
        s.rect(x + 4, 176 - h, x + 6, 179 - h, "indigo", "cream", next(rooms)); s.rect(x + 10, 176 - h, x + 12, 179 - h, "indigo", "amber", next(rooms))
    # left: a low house, blue, with a red door and a striped awning
    s.rect(0, 146, 252, 174, "peri"); s.rect(246, 146, 252, 174, "slate")
    for k in range(17): s.rect(0, 145 - k, 256 - k * .7, 146 - k, "white")
    s.snow(0, 256, 146, 1, 4, 1.8, "haze")
    for x in (12, 60): s.rect(x, 121, x + 9, 134, "mauve"); s.rect(x + 6, 121, x + 9, 134, "plum"); s.rect(x - 1, 118, x + 10, 121, "white")
    s.rect(214, 122, 222, 136, "mauve"); s.rect(220, 122, 222, 136, "plum"); s.rect(213, 119, 223, 122, "white")
    for x in (24, 60): panes(s, x, 154, 9, 11)
    s.rect(100, 153, 150, 172, "slate"); s.rect(102, 156, 148, 170, "indigo", "cream", 202); s.rect(124, 156, 125, 170, "slate")
    for k in range(9): s.rect(98 + k * 6, 151, 104 + k * 6, 156, "red" if k % 2 else "white"); s.rect(99 + k * 6, 156, 103 + k * 6, 157, "red" if k % 2 else "white")
    s.rect(163, 154, 173, 174, "red"); s.rect(165, 156, 171, 162, "indigo", "amber", 202); s.rect(161, 152, 175, 154, "white")
    for x in (184, 204, 226): panes(s, x, 154, 9, 11)
    # right: a tall house of warm brick, then a peach one
    s.rect(338, 120, 432, 174, "coral"); s.rect(338, 120, 343, 174, "mauve")
    for k in range(13): s.rect(334 + k * .8, 119 - k, 436 - k * .5, 120 - k, "white")
    s.snow(334, 436, 120, 1, 9, 1.8, "haze")
    s.rect(352, 100, 361, 112, "mauve"); s.rect(358, 100, 361, 112, "plum"); s.rect(351, 97, 362, 100, "white")
    for y in (126, 146):
        for x in (351, 370, 389, 408): panes(s, x, y, 8, 11, "cream", "cream" if (x + y) % 3 else "amber")
    s.rect(378, 163, 388, 174, "deep"); s.rect(376, 161, 390, 163, "white")
    s.rect(432, 108, W, 174, "haze"); s.rect(432, 108, 437, 174, "peri")
    for k in range(12): s.rect(428 + k * .8, 107 - k, W, 108 - k, "white")
    s.snow(428, W, 108, 1, 12, 1.8, "haze")
    for y in (116, 136, 154):
        for x in (446, 466, 486, 506, 526, 546): panes(s, x, y, 8, 11, "white", "cream" if (x + y) % 4 else "amber")
    # far pavement, road with the marks of sledges, near pavement
    s.rect(0, 174, W, 178, "mist"); s.rect(0, 174, W, 175, "white"); s.rect(0, 178, W, 230, "white"); s.rect(0, 178, W, 179, "haze")
    for y, sd in ((182, 1), (185, 2), (191, 3)):
        e = wobble(W, sd, 1.2, 30)
        for x in range(W):
            if (x * 3 + sd * 41) % 97 < 74: s.px(x, y + round(e[x]), "mist" if sd != 2 else "haze")
    s.rect(0, 193, W, 194, "haze"); s.rect(0, 194, W, 196, "mist")
    halos = [s.lamp(x, 176, 24, 221 + n) for n, x in enumerate((78, 262, 330))]
    for n, x in enumerate((78, 262, 330)): s.glow(s.disc(x + 1, 178, 30, 4.5) & (np.mgrid[:H, :W][0] > 174), 221 + n, s.disc(x + 1, 178, 17, 2.4))
    s.glow(s.poly([(100, 175), (152, 175), (164, 184), (90, 184)]), 202)
    nightfall(s)
    return s, halos


# ---- toys

def horse(t):
    t.line(114, 172, 105, 178, "cream", 4); t.line(105, 178, 103, 190, "cream", 4); t.line(103, 190, 107, 194, "peach", 3)     # tail
    for x0, y0, x1, y1, c in ((120, 184, 115, 203, "mauve"), (146, 184, 151, 203, "mauve"), (116, 183, 107, 202, "coral"), (149, 183, 160, 202, "coral")): t.line(x0, y0, x1, y1, c, 5)
    form(t, t.disc(133, 178, 21, 11), "peach", "cream", "coral", 2, 4)
    form(t, t.poly([(140, 176), (144, 156), (154, 148), (161, 156), (155, 184), (146, 187)]), "peach", None, "coral", 1, 3)
    form(t, t.poly([(147, 151), (155, 145), (163, 148), (172, 158), (172, 164), (167, 166), (159, 162), (151, 165)]), "peach", None, "coral", 1, 2)
    t.put(t.poly([(153, 147), (154, 140), (159, 147)]), "coral")
    for k in range(12): t.rect(150 - k * .75, 145 + k * 3, 155 - k * .75 - (k % 2), 148 + k * 3, "cream")                      # mane
    t.rect(150, 143, 158, 146, "cream"); t.rect(162, 152, 165, 155, "ink"); t.px(162, 152, "white"); t.rect(170, 161, 172, 163, "mauve")
    t.line(160, 146, 166, 164, "red", 2); t.line(164, 157, 150, 168, "red", 1)                                                    # bridle and rein
    form(t, t.poly([(122, 168), (127, 166), (138, 167), (143, 164), (145, 168), (143, 182), (124, 182)]), "red", "coral", "plum", 1, 2); t.rect(124, 180, 143, 182, "amber")
    for q in range(4): arc(t, 134, 172, 44, 36 + q, math.radians(36), math.radians(144), "teal" if q else "aqua", 1)
    for q in (4,): arc(t, 134, 172, 44, 36 + q, math.radians(40), math.radians(140), "deep", 1)


def bear(t):
    form(t, t.disc(190, 193, 14, 15), "mauve", None, "plum", 1, 4); t.put(t.disc(190, 196, 8, 9), "coral")
    for d in (-1, 1): form(t, t.disc(190 + d * 14, 189, 5, 9), "mauve", None, "plum", 1, 2)
    for d in (-1, 1): form(t, t.disc(190 + d * 11, 203, 7, 6), "mauve", None, "plum", 1, 2); t.put(t.disc(190 + d * 11, 203, 4, 3.6), "peach")
    for d in (-1, 1): form(t, t.disc(190 + d * 10, 160, 5.4, 5.4), "mauve", None, "plum", 1, 2); t.put(t.disc(190 + d * 10, 161, 2.6, 2.6), "coral")
    form(t, t.disc(190, 170, 14, 12.4), "mauve", "coral", "plum", 1, 3)
    t.put(t.disc(190, 175, 6.6, 5), "peach"); t.rect(188, 172, 192, 174, "ink"); t.px(189, 174, "ink"); t.rect(189, 175, 191, 177, "plum"); t.rect(187, 177, 193, 178, "plum")
    for d in (-6, 5): t.rect(190 + d - 1, 167, 190 + d + 1, 170, "ink"); t.px(190 + d - 1, 167, "white")
    t.put(t.poly([(190, 184), (180, 180), (180, 188)]), "teal"); t.put(t.poly([(190, 184), (200, 180), (200, 188)]), "teal"); t.rect(188, 182, 192, 187, "aqua"); t.rect(180, 187, 184, 188, "deep"); t.rect(196, 187, 200, 188, "deep")


def dolls_house(t):
    x0, x1, eave = 394, 456, 156
    t.rect(x0, eave, x1, STEP, "peach"); t.rect(x0, eave, x0 + 3, STEP, "cream"); t.rect(x1 - 6, eave, x1, STEP, "coral")
    t.rect(404, 118, 412, 142, "red"); t.rect(409, 118, 412, 142, "plum"); t.rect(403, 116, 413, 119, "cream")
    t.put(t.poly([(x0 + 14, eave), (425, 132), (x1 - 14, eave)]), "peach")
    m = t.poly([(x0 - 6, eave + 1), (415, 124), (435, 124), (x1 + 6, eave + 1)]); form(t, m, "teal", "aqua", "deep", 1, 5)
    for k, y in enumerate(range(130, 155, 6)):
        for x in range(380 + (k % 2) * 5, 470, 10):
            if m[y, min(x, W - 1)] and m[y - 3, min(x, W - 1)]: t.rect(x, y - 3, x + 1, y, "deep")
        t.b[y][m[y] & (t.b[y] == IX["teal"])] = IX["deep"]
    t.put(t.poly([(411, eave), (411, 143), (425, 132), (439, 143), (439, eave)]), "cream"); t.put(t.poly([(413, eave), (413, 144), (425, 135), (437, 144), (437, eave)]), "peach")
    t.rect(420, 143, 430, 153, "cream"); t.rect(420, 143, 430, 153, "coral"); t.rect(421, 144, 429, 152, "night", "amber", SHOP); t.rect(424, 144, 426, 152, "coral");
    t.rect(x0 - 6, eave, x1 + 6, eave + 3, "cream"); t.rect(x0 - 6, eave + 2, x1 + 6, eave + 3, "coral"); t.rect(x0, 181, x1, 183, "cream")
    for x, y, lit, c in ((400, 163, "cream", SHOP), (419, 163, "amber", SHOP), (438, 163, "cream", 183), (400, 187, "amber", SHOP), (438, 187, "cream", SHOP)):
        t.rect(x - 1, y - 1, x + 12, y + 14, "coral"); t.rect(x, y, x + 11, y + 13, "night", lit, c); t.rect(x + 5, y, x + 6, y + 13, "coral"); t.rect(x, y + 5, x + 11, y + 6, "coral"); t.rect(x - 2, y + 13, x + 13, y + 15, "red")
    t.rect(419, 186, 431, STEP, "cream"); t.rect(420, 187, 430, STEP, "red"); t.rect(420, 187, 430, 189, "night", "amber", SHOP); arc(t, 425, 195, 3, 3, 0, 6.3, "teal"); t.px(428, 200, "amber"); t.rect(416, 205, 434, STEP, "mauve")


def paper_tree(x, base, tall, c, d):
    def paint(t):
        for n in range(3):
            y0 = base - tall + n * tall // 4; h = tall // 2 - 1 if n < 2 else tall // 2
            t.put(t.poly([(x, y0), (x - h * (.34 + n * .06), y0 + h), (x + h * (.34 + n * .06), y0 + h)]), c); t.put(t.poly([(x, y0), (x, y0 + h), (x + h * (.34 + n * .06), y0 + h)]), d)
        t.rect(x - 1, base - 3, x + 2, base, "plum"); t.rect(x, base - tall - 2, x + 1, base - tall + 1, "amber")
    return paint


def globe(t):
    cx, cy = 214, 215
    t.put(t.disc(cx, cy, 18, 18), "indigo"); t.put(t.disc(cx, cy, 18, 18) & (np.mgrid[:H, :W][0] > cy + 8), "white"); t.put(t.disc(cx, cy, 18, 18) & (np.mgrid[:H, :W][0] > cy + 13), "mist")
    t.put(t.disc(cx - 8, cy + 8, 11, 7) & t.disc(cx, cy, 18, 18), "slate")                     # the bridge of the town
    t.rect(cx - 14, cy, cx + 14, cy + 2, "white"); t.rect(cx - 15, cy + 2, cx + 15, cy + 9, "peri")
    t.put(t.disc(cx, cy, 18, 18) & (np.mgrid[:H, :W][0] <= cy - 1) & (np.mgrid[:H, :W][0] > cy - 5) & ~t.disc(cx, cy - 6, 16, 5), "slate")
    for d in (-7, 7): m = t.disc(cx + d, cy + 10, 5, 7); t.put(m & (np.mgrid[:H, :W][0] < cy + 9), "night"); t.rect(cx + d - 4, cy + 8, cx + d + 5, cy + 9, "deep")
    t.rect(cx - 8, cy + 6, cx - 6, cy + 8, "amber")
    for d in (-12, 0, 12): t.rect(cx + d, cy - 5, cx + d + 1, cy, "ink"); t.px(cx + d, cy - 6, "cream")
    arc(t, cx, cy, 18, 18, 0, 6.3, "haze"); arc(t, cx, cy, 15, 15, math.radians(190), math.radians(245), "white", 2); t.rect(cx + 9, cy - 12, cx + 11, cy - 10, "white")
    t.put(t.poly([(cx - 14, 232), (cx + 14, 232), (cx + 18, MIDDLE + 1), (cx - 18, MIDDLE + 1)]), "red"); t.rect(cx - 14, 231, cx + 15, 233, "amber"); t.rect(cx + 8, 234, cx + 17, MIDDLE + 1, "plum")


def books(t):
    for y, x0, x1, c, d in ((234, 158, 190, "teal", "deep"), (229, 161, 188, "red", "plum"), (224, 159, 185, "amber", "coral")):
        t.rect(x0, y, x1, y + 5, c); t.rect(x0, y + 4, x1, y + 5, d); t.rect(x1 - 3, y + 1, x1, y + 4, "cream"); t.rect(x0 + 3, y, x0 + 5, y + 5, d)
    form(t, t.disc(171, 217, 7, 7), "red", "coral", "plum", 2, 3); t.rect(164, 216, 178, 219, "cream"); t.rect(168, 211, 170, 213, "white")   # a ball


def soldiers(t):
    for x in (369, 382, 395):
        y = MIDDLE; t.rect(x - 4, y - 1, x + 5, y + 1, "plum"); t.rect(x - 3, y - 9, x + 4, y - 1, "indigo"); t.rect(x, y - 9, x + 1, y - 1, "night"); t.rect(x - 4, y - 18, x + 5, y - 9, "red"); t.rect(x + 3, y - 18, x + 5, y - 9, "plum")
        t.line(x - 3, y - 18, x + 2, y - 11, "cream"); t.line(x + 3, y - 18, x - 2, y - 11, "cream"); t.rect(x - 4, y - 10, x + 5, y - 9, "ink"); t.rect(x - 5, y - 18, x - 4, y - 11, "coral"); t.rect(x + 5, y - 18, x + 6, y - 11, "plum")
        t.rect(x - 3, y - 24, x + 4, y - 18, "peach"); t.px(x - 2, y - 22, "ink"); t.px(x + 2, y - 22, "ink"); t.px(x - 3, y - 20, "coral"); t.px(x + 3, y - 20, "coral"); t.rect(x - 1, y - 20, x + 2, y - 19, "plum")
        t.rect(x - 3, y - 33, x + 4, y - 24, "ink"); t.rect(x - 3, y - 25, x + 4, y - 24, "amber"); t.rect(x - 1, y - 30, x + 2, y - 27, "amber"); t.rect(x, y - 36, x + 1, y - 33, "red")


def kite(t):
    cx, cy = 447, 91
    t.line(cx, 64, cx, cy, "slate"); a, b, c, d = (cx, cy - 20), (cx + 14, cy - 5), (cx, cy + 20), (cx - 14, cy - 5); o = (cx, cy - 5)
    for q, p in (((a, b, o), "red"), ((b, c, o), "amber"), ((c, d, o), "red"), ((d, a, o), "amber")): t.put(t.poly(q), p)
    t.line(*a, *c, "plum"); t.line(*d, *b, "plum")
    px, py = c
    for k in range(1, 15): x = cx + 7 * math.sin(k * .27) * (k / 14); y = cy + 20 + k; t.px(round(x), y, "plum"); (k % 7 == 5) and (t.rect(round(x) - 3, y - 1, round(x) + 4, y + 1, "teal"), t.rect(round(x) - 1, y - 1, round(x) + 2, y + 1, "aqua"))


# ---- the window and its steps

def rails(s, y, x0, x1, gap, tall):
    for x in range(x0, x1, gap): s.rect(x, y + 1, x + gap // 2, y + 1 + tall, "mauve")
    s.rect(x0, y, x1, y + 1, "indigo")


def window():
    s = Shelf()
    # frame: dark wood round one wall of glass
    for x0, x1 in ((0, 100), (464, W)): s.rect(x0, 0, x1, H, "plum")
    s.rect(0, 0, W, 66, "plum"); s.rect(100, 63, 464, 66, "night"); s.rect(97, 66, 100, 200, "night"); s.rect(464, 66, 467, 200, "mauve"); s.rect(94, 60, 97, 200, "mauve"); s.rect(94, 60, 470, 62, "mauve")
    for x0, x1 in ((8, 44), (52, 86), (478, 514), (522, 556)): s.rect(x0, 24, x1, 196, "night"); s.rect(x0 + 2, 26, x1, 196, "mauve"); s.rect(x0 + 2, 26, x1 - 2, 194, "plum")
    # upper step with cotton snow, its front, the lower one
    s.rect(0, 196, W, 200, "night"); s.rect(0, 196, W, 197, "mauve"); s.rect(0, 200, W, 210, "white"); s.rect(0, 200, W, 201, "haze"); s.rect(0, 201, W, 203, "mist")
    s.rect(0, 210, W, 215, "plum"); s.rect(0, 210, W, 211, "mauve"); e = wobble(W, 8, 1.8, 7)
    for x in range(W): s.rect(x, 209, x + 1, 211 + int(1 + e[x]), "white"); s.px(x, 211 + int(1 + e[x]), "mist")
    s.rect(0, 215, W, 262, "plum"); s.rect(0, 215, W, 217, "night")
    for y in (227, 237): s.rect(0, y, W, y + 1, "night"); [s.rect((k * 97 + y * 31) % W, y - 9, (k * 97 + y * 31) % W + 1, y, "night") for k in range(7)]
    for k in range(16): x, y = (k * 83) % 520, 219 + (k * 13) % 26; s.rect(x, y, x + 8 + k % 9, y + 1, "mauve")
    # cotton along both tracks and in drifts round the feet of the toys
    for y0, y1, sd in ((219, 226, 61), (242, 262, 63)):
        a, b = wobble(W, sd, 1.6, 9), wobble(W, sd + 1, 1.6, 7)
        for x in range(W): s.rect(x, y0 + a[x], x + 1, y1 + b[x], "white"); s.px(x, y1 + b[x], "mist")
    for cx, rx in ((176, 24), (214, 30), (333, 24), (382, 26)): s.put(s.disc(cx, MIDDLE + 1, rx, 5), "white"); s.put(s.disc(cx, MIDDLE + 3, rx - 3, 3), "mist"); s.put(s.disc(cx, MIDDLE + 1, rx - 2, 3), "white")
    s.put(MOUTH(143, REAR - 1, 5, 15), "ink"); rails(s, REAR, 151, 440, 6, 2); rails(s, FRONT, 96, 440, 9, 3)
    for paint in (horse, bear, dolls_house, paper_tree(372, STEP, 34, "teal", "deep"), paper_tree(357, STEP, 24, "aqua", "teal")): s.toy(paint)
    s.toy(kite)
    # shadows on the cotton
    for x0, x1, y in ((104, 168, 208), (172, 208, 208), (392, 462, 208), (352, 380, 208)): s.rect(x0, y, x1, y + 1, "haze")
    # frost in the corners of the glass on cold nights
    yy, xx = np.mgrid[:H, :W]; free = s.b == NONE; rough = wobble(W, 5, 5, 5)[xx] + wobble(H, 6, 5, 5)[yy]
    for cx, cy, r in ((100, 200, 46), (464, 200, 40), (464, 66, 30), (100, 66, 26)):
        d = abs(xx - cx) + abs(yy - cy); m = free & (d + rough < r); s.g[m & checker()] = IX["mist"]; s.i[m & checker()] = FROST; m2 = free & (d + rough < r * .5); s.g[m2] = IX["mist"]; s.i[m2] = FROST
    s.warm(LAMP)
    return s


def island():
    s = Shelf()
    s.put(MOUTH(147, FRONT, 8, 20), "ink")
    for paint in (books, globe, soldiers): s.toy(paint)
    for x0, x1 in ((156, 192), (195, 234), (363, 402)): s.rect(x0, MIDDLE + 1, x1, MIDDLE + 2, "mist")
    s.warm(LAMP)
    return s


def paper_house(x, base, w, h, wall, side, roof, lit="cream"):
    if wall == "cream": lit = "amber"
    def paint(t):
        t.rect(x, base - h, x + w, base, wall); t.rect(x + w - 3, base - h, x + w, base, side)
        for k in range(w // 2 + 2): t.rect(x - 2 + k, base - h - k, x + w + 2 - k, base - h - k + 1, roof)
        for k in range(w // 2 + 2): t.px(x - 2 + k, base - h - k, "white"); t.px(x - 1 + k, base - h - k, "white")
        for q in range(x + 3, x + w - 5, 6): t.rect(q, base - h + 4, q + 3, base - h + 8, "night", lit, SHOP); h > 18 and t.rect(q, base - h + 12, q + 3, base - h + 16, "night", lit, SHOP)
    return paint


def hill_and_village():
    s = Shelf(); yy, xx = np.mgrid[:H, :W]
    def hill(t):
        m = t.poly([(20, 262), (34, 236), (52, 226), (64, 208), (78, 202), (90, 194), (104, 192), (114, 195), (124, 199), (136, 201), (143, 203), (143, 222), (147, 224), (147, 262)])
        t.put(m, "slate"); up = wobble(W, 31, 3, 7)
        t.put(m & (yy < 222 + up[xx] + (xx - 90) * .16), "white"); t.put(m & (yy < 222 + up[xx] + (xx - 90) * .16) & ~move(m, -5, -4) & (xx > 92), "mist")
        for q in ((40, 250, 60, 236), (72, 246, 88, 232), (104, 238, 118, 230), (60, 256, 92, 252)): t.line(*q, "indigo", 2)
        for cx, cy, rx, ry in ((143, REAR - 1, 5, 15), (147, FRONT, 8, 20)):       # stone rings round the two mouths
            ring = t.disc(cx, cy, rx + 3, ry + 3) & ~t.disc(cx, cy, rx, ry) & (yy <= cy + 1); t.put(ring, "coral"); t.put(ring & (yy % 4 == 0), "mauve"); t.put(t.disc(cx, cy, rx, ry) & (yy <= cy + 1) & (xx >= cx - 1), None); t.put(ring & (xx < cx - 1), "slate"); t.put(ring & (xx < cx - 1) & (yy < 222), "mist")
        w_ = wobble(W, 41, 2.5, 9); [t.rect(x, 249 + w_[x], x + 1, 262, "white") for x in range(146)]
        for x, y, h in ((74, 214, 14), (90, 207, 11), (118, 214, 13), (56, 238, 15), (131, 212, 10)): t.fir(x, y, h, seed=x)
    s.toy(hill)
    for q in ((420, 236, 16, 20, "cream", "peach", "red"), (438, 236, 18, 26, "coral", "mauve", "teal"), (460, 236, 20, 20, "peach", "coral", "red"), (482, 236, 22, 26, "cream", "peach", "deep")): s.toy(paper_house(*q))
    def church(t):
        t.rect(410, 214, 420, 250, "cream"); t.rect(417, 214, 420, 250, "peach"); [t.rect(415 - k * .45, 200 + k, 415 + k * .45 + 1, 201 + k, "teal") for k in range(14)]; t.rect(414, 196, 415, 201, "amber"); t.rect(413, 219, 416, 224, "night", "amber", SHOP)
    s.toy(church)
    for q in ((406, 253, 18, 13, "red", "plum", "deep"), (426, 253, 16, 15, "peach", "coral", "teal"), (444, 253, 20, 14, "teal", "deep", "red"), (466, 253, 18, 16, "cream", "peach", "plum")): s.toy(paper_house(*q))
    s.toy(lambda t: t.fir(424, 254, 12, seed=3)); s.toy(lambda t: t.fir(443, 254, 10, seed=4))
    # cotton along the edge and the wooden front of the step
    def edge(t):
        a = wobble(W, 51, 2, 11)
        for x in range(W): t.rect(x, 252 + a[x], x + 1, 259, "white"); t.px(x, 251 + a[x], "mist") if x > 172 else None
        t.rect(0, 258, W, H, "plum"); t.rect(0, 258, W, 260, "coral"); t.rect(0, 272, W, 273, "night"); b = wobble(W, 52, 2, 8)
        for x in range(W): t.rect(x, 258, x + 1, 260 + int(1.4 + b[x]), "white"); t.px(x, 260 + int(1.4 + b[x]), "mist")
    s.toy(edge, False)
    s.warm(LAMP)
    return s


# ---- everything that moves

def small(w, h): return Sheet(w, h)


def kid():
    """the child at the glass, from the front; eyes and breath are drawn live"""
    out = {}
    for n in range(2):
        s = small(78, 82); c = 39
        form(s, s.poly([(c - 22, 82), (c - 20, 66), (c - 12, 60), (c + 12, 60), (c + 20, 66), (c + 22, 82)]), "red", "coral", "plum", 1, 3); s.rect(c - 11, 58, c + 12, 63, "plum"); s.rect(c - 11, 58, c + 12, 60, "red")
        for d in (-1, 1):
            s.put(s.poly([(c + d * 16, 82), (c + d * 20, 66), (c + d * 25, 60), (c + d * 34, 62), (c + d * 30, 74), (c + d * 26, 82)]), "red" if d < 0 else "mauve")
        s.put(s.disc(c, 43, 18.6, 17), "peach"); s.put(s.disc(c, 43, 18.6, 17) & ~s.disc(c - 2, 41, 18, 17), "coral")
        for d in (-1, 1): s.put(s.disc(c + d * 18, 45, 3, 4), "coral")
        s.put(s.disc(c, 43, 18.6, 17) & (np.mgrid[:82, :78][0] < 35), "night"); [s.rect(c + x, 35, c + x + 3, 35 + h, "night") for x, h in ((-15, 4), (-10, 2), (-4, 3), (2, 2), (8, 3), (13, 5))]
        for d in (-8, 8): s.rect(c + d - 3, 40, c + d + 3, 47, "white"); s.rect(c + d - 3, 39, c + d + 3, 40, "plum"); s.rect(c + d - 3, 35, c + d + 3, 36, "plum") if n else s.rect(c + d - 2, 36, c + d + 3, 37, "plum")
        for d in (-12, 12): s.put(s.disc(c + d, 51, 4, 2.6), "coral")
        s.put(s.disc(c, 50, 4.2, 3), "coral"); s.rect(c - 2, 49, c + 2, 51, "cream")
        if n: s.put(s.disc(c, 54.5, 5, 5) & (np.mgrid[:82, :78][0] >= 55), "plum"); s.rect(c - 3, 55, c + 3, 56, "white"); s.rect(c - 2, 58, c + 2, 59, "red"); s.px(c - 6, 54, "plum"); s.px(c + 5, 54, "plum")
        else: s.rect(c - 4, 56, c + 5, 57, "plum"); s.px(c - 5, 55, "plum"); s.px(c + 5, 55, "plum")
        form(s, s.disc(c, 27, 20, 19) & (np.mgrid[:82, :78][0] < 30), "aqua", "white", "teal", 2, 4)
        for y in (15, 21): s.b[y][s.b[y] == IX["aqua"]] = IX["teal"]
        s.rect(c - 21, 27, c + 22, 35, "mist"); s.rect(c - 21, 33, c + 22, 35, "haze"); [s.rect(x, 28, x + 1, 35, "haze") for x in range(c - 18, c + 21, 4)]; s.rect(c - 21, 27, c + 22, 28, "white")
        form(s, s.disc(c, 6, 6, 6), "white", None, "haze", 1, 3)
        out[f"kid{n}"] = s.b
    s = small(16, 18); form(s, s.disc(7, 8, 6.5, 8), "amber", "cream", "coral", 1, 2); s.put(s.disc(12.5, 10, 3, 4), "amber"); s.rect(2, 14, 13, 18, "coral"); s.rect(2, 14, 13, 15, "cream"); s.put(s.disc(6.5, 7, 3, 4), "cream"); out["mitten"] = s.b
    s = small(8, 8); s.rect(0, 3, 6, 5, "plum"); s.rect(0, 0, 6, 3, "peach"); s.rect(0, 5, 6, 7, "peach"); out["lid"] = s.b[:7, :6]
    for n, (rx, ry) in enumerate(((5, 3), (9, 5), (13, 7))):
        for k, thin in enumerate((lambda x, y: (x + y) % 2 == 0, lambda x, y: (x % 2 == 0) & (y % 2 == 0))):
            s = small(rx * 2 + 1, ry * 2 + 1); yy, xx = np.mgrid[:s.h, :s.w]; s.put(s.disc(rx + .5, ry + .5, rx, ry) & thin(xx, yy), "white"); out[f"fog{n}{k}"] = s.b
    return out


def grown_up(coat, side, light, hat, brim, skin="peach", shade="coral", umbrella=None):
    """a passer-by who bends towards the glass"""
    s = small(84, 104); c = 42; yy, xx = np.mgrid[:104, :84]
    if umbrella:
        m = s.disc(c, 26, 41, 25) & (yy < 22); form(s, m, umbrella[0], None, umbrella[1], 1, 4); [s.line(c, 1, c + d, 22, umbrella[1]) for d in (-24, 0, 22)]
        for x in range(2, 82, 14): s.put(s.disc(x + 6, 22, 6, 3) & (yy >= 21), None)
        s.rect(c + 17, 20, c + 19, 80, "ink")
    form(s, s.poly([(c - 29, 104), (c - 27, 72), (c - 18, 62), (c - 7, 58), (c + 7, 58), (c + 18, 62), (c + 27, 72), (c + 29, 104)]), coat, light, side, 1, 5); s.rect(c - 1, 64, c + 1, 104, side); [s.rect(c + 3, y, c + 5, y + 2, "amber") for y in (72, 84, 96)]
    s.put(s.disc(c, 43, 14, 16), skin); s.put(s.disc(c, 43, 14, 16) & ~s.disc(c - 2, 42, 14, 16), shade)
    for d in (-1, 1): s.put(s.poly([(c + d * 15, 34), (c + d * 11, 34), (c + d * 12, 56), (c + d * 18, 54)]), "night")
    for d in (-6, 6): s.rect(c + d - 1, 42, c + d + 2, 45, "ink"); s.px(c + d - 1, 42, "white"); s.rect(c + d - 2, 39, c + d + 3, 40, "night")
    for d in (-9, 9): s.put(s.disc(c + d, 48, 3, 2), "coral")
    s.rect(c - 1, 46, c + 2, 48, shade); s.rect(c - 4, 52, c + 5, 53, "plum"); s.px(c - 5, 51, "plum"); s.px(c + 5, 51, "plum")
    form(s, s.poly([(c - 13, 58), (c + 13, 58), (c + 15, 66), (c - 15, 66)]), brim, None, side, 1, 2)
    form(s, s.disc(c, 31, 16, 14) & (yy < 33), hat, None, side, 1, 3); s.rect(c - 21, 32, c + 22, 36, hat); s.rect(c - 21, 35, c + 22, 36, side); s.rect(c - 16, 29, c + 17, 32, brim)
    return s.b


def dog():
    """somebody's dog with its paws on the sill"""
    out = {}
    for n in range(2):
        s = small(44, 46); c = 22; tilt = n * 2
        form(s, s.poly([(c - 12, 46), (c - 10, 30), (c + 10, 30), (c + 12, 46)]), "haze", None, "peri", 1, 3); s.put(s.disc(c, 40, 6, 10), "white")
        for d in (-1, 1): s.put(s.poly([(c + d * 8, 7 + (tilt if d > 0 else 0)), (c + d * 17, 9 + (tilt if d > 0 else 0)), (c + d * 18, 24), (c + d * 13, 26), (c + d * 9, 16)]), "slate")
        form(s, s.disc(c, 17, 13, 12), "haze", None, "peri", 1, 3); s.put(s.disc(c + 6, 14, 6, 6), "slate"); s.put(s.poly([(c - 2, 5), (c + 2, 5), (c + 3, 18), (c - 3, 18)]), "white"); s.put(s.disc(c, 22, 7.6, 6.4), "white")
        for d in (-6, 5): s.rect(c + d, 14, c + d + 2, 17, "ink"); s.px(c + d, 14, "white")
        s.put(s.disc(c, 19.5, 3, 2.2), "ink"); s.rect(c - 1, 22, c + 1, 24, "slate"); s.rect(c - 3, 24, c + 4, 25, "slate"); s.rect(c, 25, c + 3, 29, "coral") if n else None
        s.rect(c - 10, 29, c + 11, 32, "teal"); s.rect(c - 1, 31, c + 2, 34, "amber")
        for d in (-13, 7): form(s, s.disc(c + d + 3, 41, 4, 5), "white", None, "haze", 1, 2)
        out[f"dog{n}"] = s.b
    return out


def train():
    loco = ["....................kkk...", "..mmmmmmmmm.........kkk...", "..pppppppppp....a...kkk...", "...rccccror.....aa..kak...", "...rccccror..rrrrrrrrrrr..", "...rccccror.rrooooooooorr.", "...rrrrrror.rrrrrrrrrrrrrk", "...rrrrrrrrarrrrarrrrarrrk", "...raaaarrrarrrrarrrrarrrk", "...rrrrrrrrarrrrarrrrarrrk", "kkkpppppppppppppppppppppkk", "..kkkkk..kkkk..kkkk..kkkoo", "..kaaak.kkaakkkkaakk.kkkoo", "..kakak.kakkakkakkak.kakk.", "..kaaak.kkaakkkkaakk.kkk..", "...kkk...kkkk..kkkk......."]
    cars = {"a": ["....rr......aa....", "...rrcr..tt.aca...", "..ororcrrttqacaaa.", "..rrrcrrrttqacaaa.", "tttttttttttttttttt", "tqqqqqqqqqqqqqqqqt", "tttttttttttttttttt", "dddddddddddddddddd", "kkkkkkkkkkkkkkkkkk", "..kkkk......kkkk..", "..kaak......kaak..", "...kk........kk..."],
            "b": ["..................", "mmmmmmmmmmmmmmmmmm", ".aaaaaaaaaaaaaaaa.", ".ancnancnancnancna", ".ancnancnancnancna", ".aaaaaaaaaaaaaaaa.", ".oooooooooooooooo.", ".aaaaaaaaaaaaaaaa.", "kkkkkkkkkkkkkkkkkk", "..kkkk......kkkk..", "..kaak......kaak..", "...kk........kk..."],
            "c": ["..................", "mmmmmmmmmmmmmmmmmm", ".rrrrrrrrrrrrrrrr.", ".rncnrncnrncnrncnr", ".rncnrncnrncnrncnr", ".rrrrrrrrrrrrrrrr.", ".pppppppppppppppp.", ".rrrrrrrrrrrrrrrr.", "kkkkkkkkkkkkkkkkkk", "..kkkk......kkkk..", "..kaak......kaak..", "...kk........kk..."]}
    loco_s = ["..............kk..", ".mmmmmm.......kk..", ".pppppp...a...kk..", "..rccr....a...kk..", "..rccrrrrrrrrrrrr.", "..rccrroooooooorrk", "..rrrrrrarrrrarrrk", "kkrrrrrrarrrrarrrk", ".kpppppppppppppppk", ".kakkkaakkaakkkak.", "..k...kk..kk...k.."]
    cars_s = {"a": ["...rc..ta....", "..rrcrtqaaa..", "ttttttttttttt", "tqqqqqqqqqqqt", "ddddddddddddd", "kkkkkkkkkkkkk", "..kak...kak..", "...k.....k..."], "b": ["mmmmmmmmmmmmm", ".aaaaaaaaaaa.", ".cnacnacnacn.", ".aaaaaaaaaaa.", ".ooooooooooo.", "kkkkkkkkkkkkk", "..kak...kak..", "...k.....k..."], "c": ["mmmmmmmmmmmmm", ".rrrrrrrrrrr.", ".cnrcnrcnrcn.", ".rrrrrrrrrrr.", ".ppppppppppp.", "kkkkkkkkkkkkk", "..kak...kak..", "...k.....k..."]}
    return {"loco": letters(loco), "loco-s": letters(loco_s), **{f"car-{k}": letters(v) for k, v in cars.items()}, **{f"car-{k}-s": letters(v) for k, v in cars_s.items()}}


def top():
    """a tin top: four turns of its stripes, two of its wobble, and lying down"""
    out = {}
    def body(s, cx, turn):
        yy, xx = np.mgrid[:s.h, :s.w]; m = s.disc(cx, 14, 12, 7) | (s.poly([(cx - 9, 17), (cx + 9, 17), (cx, 26)])); s.put(m, "red"); band = (yy >= 11) & (yy < 16) & m; s.put(band, "cream")
        phase = (np.arcsin(np.clip((xx - cx) / 12.5, -1, 1)) / math.pi * 6 + turn / 4 * 2) % 2 < 1; s.put(band & phase, "teal"); s.put(m & (yy >= 16) & (yy < 19), "amber"); s.put(m & (yy >= 19) & phase, "mauve"); s.put(m & (yy < 11) & (xx < cx - 3) & (yy > 8), "coral")
        s.rect(cx - 1, 1, cx + 1, 8, "plum"); s.rect(cx - 2, 0, cx + 2, 3, "amber"); s.rect(cx - 1, 25, cx + 1, 28, "ink")
    for n in range(4): s = small(28, 28); body(s, 14, n); out[f"top{n}"] = s.b
    from PIL import Image
    for name, turn, ang in (("topl", 1, 14), ("topr", 2, -14), ("topd", 0, 118)):
        s = small(36, 40); t = small(28, 28); body(t, 14, turn); s.stamp(4, 8, t.b); im = Image.fromarray(s.b).rotate(ang, Image.NEAREST, fillcolor=255); a = np.array(im); rows, cols = np.where((a != 255).any(1))[0], np.where((a != 255).any(0))[0]; out[name] = a[rows[0]:rows[-1] + 1, cols[0]:cols[-1] + 1]
    return out


def jack():
    out = {}
    s = small(28, 22); s.rect(2, 2, 26, 22, "teal"); s.rect(22, 2, 26, 22, "deep"); s.rect(2, 2, 26, 4, "aqua"); s.rect(2, 20, 26, 22, "deep"); star = ["...a...", "...a...", "aaaaaaa", ".aaaaa.", "..aaa..", ".aa.aa.", ".a...a."]; s.stamp(9, 8, letters(star)); s.rect(26, 11, 28, 13, "ink"); s.rect(27, 8, 28, 13, "ink"); out["box"] = s.b
    s = small(28, 5); s.rect(1, 1, 27, 5, "red"); s.rect(1, 1, 27, 2, "coral"); s.rect(22, 2, 27, 5, "plum"); s.rect(12, 0, 16, 1, "amber"); out["shut"] = s.b
    s = small(7, 26); s.rect(3, 0, 7, 25, "red"); s.rect(3, 0, 4, 25, "coral"); s.rect(5, 1, 7, 25, "plum"); out["open"] = s.b
    head = ["..a.....a..", ".rrr...ccc.", ".rrrr.cccc.", "..rrrrcccc.", "..rrrrccc..", "..aaaaaaa..", "..fffffff..", ".ffkfffkff.", ".ffffrffff.", ".offfffffo.", "..fpfffpf..", "..ffpppff..", "...fffff...", "aarraarraar", ".arr.arr.a."]
    out["jack"] = letters(head); out["spring"] = letters([".kk..", "k..kk", "kk..k", ".kk.."])
    return out


def star():
    out = {}
    for n, q in enumerate((1.0, .72, .3)):
        s = small(27, 27); c = 13.5; pts = [(c + math.sin(k * math.pi / 5) * (13 if k % 2 == 0 else 5.4) * q, c - math.cos(k * math.pi / 5) * (13 if k % 2 == 0 else 5.4)) for k in range(10)]
        s.put(s.poly(pts), "amber")
        for k in range(10): s.put(s.poly([(c, c), pts[k], pts[(k + 1) % 10]]), "cream" if k % 2 else "amber")
        out[f"star{n}"] = s.b
    return out


def arm():
    """the shopkeeper's arm, from the lower right to the finger tips at the upper left (0, 4)"""
    out = {}
    for n in range(2):
        s = small(150, 118)
        form(s, s.poly([(46, 24), (62, 12), (150, 84), (150, 118), (118, 118), (52, 44)]), "teal", "aqua", "deep", 2, 6)
        for k in range(5): s.line(74 + k * 15, 26 + k * 12, 68 + k * 13, 40 + k * 15, "deep")
        form(s, s.poly([(38, 24), (54, 6), (64, 14), (48, 40)]), "cream", None, "peach", 1, 3)
        form(s, s.poly([(20, 14), (30, 5), (48, 8), (52, 14), (42, 32), (30, 30)]), "peach", None, "coral", 1, 3)
        d = 0 if n else 4
        s.line(26, 8, 10, 2 - d // 4 + 1, "peach", 5); s.line(10, 3, 2, 6 - d // 2, "peach", 4); s.line(28, 24, 14, 20 + d // 2, "peach", 5); s.line(14, 20 + d // 2, 4, 12 + d, "peach", 4); s.line(27, 14, 14, 9, "coral", 1)
        out[f"arm{n}"] = s.b
    return out


if __name__ == "__main__":
    far, halos = street(); shop = window(); mid = island(); near = hill_and_village()
    yy, xx = np.mgrid[:H, :W]; shine = (yy > 199) & (((xx - 190 + (yy - 200) * 1.1) % 190) < 84) & (xx > 120) & (xx < 460)
    lampost = Sheet(); mast = lampost.lamp(348, 199, 64, 220)
    machine, spinner, box = train(), top(), jack()
    def asleep(a):                                                       # a loose toy in the dark, with the street's light on its upper edge
        n = table(DARK)[a]; n[a == NONE] = NONE; above = np.vstack([np.full((1, a.shape[1]), NONE, np.uint8), a[:-1]]); n[(a != NONE) & (above == NONE)] = IX["peri"]; return n
    dark = {f"{k}-n": asleep(v) for k, v in {**machine, "topd": spinner["topd"], "box": box["box"], "shut": box["shut"], **star()}.items()}
    props, at = sheet({**kid(), **dog(), **machine, **spinner, **box, **star(), **dark, **arm(),
                       "guest1": grown_up("mauve", "plum", "coral", "mauve", "plum"), "guest2": grown_up("teal", "deep", None, "mauve", "plum", umbrella=("coral", "mauve")), "guest3": grown_up("slate", "indigo", "peri", "indigo", "red")}, 512)
    write("toys", {"street": far.pack(), "lamp": lampost.pack(), "shop": double(shop, shine), "isle": double(mid), "front": double(near, shine), "props": props}, {"props": at, "halos": halos, "mast": mast, "night": W + PAD})

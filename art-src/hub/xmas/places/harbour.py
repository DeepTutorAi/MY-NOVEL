# The harbour: far shore, a stone pier with its lighthouse, boats at a jetty, a net shed on the quay. Everything is painted by code.
# The engine's water mirrors only the far plane, so tower, pier and boats bring their own reflections, cut into rows that sway.
import sys, os, math; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from kit import *
LINE = 153                                   # the horizon, first row of the water
VX, FRONT, BACK, WET = 250, 2.44, 3.72, 1.32 # the pier runs to a point on the horizon: column, slopes of its two edges, water below the edge
TX, FOOT, LAMP = 352, 189, 117               # the tower: middle, ground, row of the lamp
MORNING, EVENING = 214, 215                  # local circuits 3 and 4: the low sun on one side or the other
yy, xx = np.mgrid[:H, :W]

# ---- far shore
F = Sheet()
def shore(top, body, lit, tree, seed, share):
    r = np.random.default_rng(seed)
    for x in range(W):
        t = int(top(x))
        if t >= LINE: continue
        F.rect(x, t, x + 1, LINE + 1, body); F.rect(x, t, x + 1, t + 2, lit)
        for y in range(t + 2, min(LINE, t + 8)):
            if (x * 3 + (y - t) * 5) % 13 < 7 - (y - t): F.px(x, y, lit)
    x = 0
    while x < W:
        t = int(top(x)); n = int(r.integers(3, 7))
        if t < LINE - 2 and r.random() < share: y = min(LINE, t + int(r.integers(1, 9))); [F.rect(x - k // 2, y - n + k, x + k // 2 + 1, y - n + k + 1, tree) for k in range(n)]
        x += int(r.integers(2, 6))
w1, w2, w3 = wobble(W, 4, 5, 34), wobble(W, 9, 3, 17), wobble(W, 15, 3, 22)
shore(lambda x: 121 + max(0, x - 60) * .145 + w1[x] + w2[x] * .5, "haze", "mist", "peri", 3, .0)
shore(lambda x: LINE + 7 - max(0, x - 372) * .115 + w3[x], "haze", "mist", "peri", 8, .0)
shore(lambda x: 137 + max(0, x - 90) * .10 + w2[x], "peri", "haze", "slate", 5, .75)
shore(lambda x: LINE + 5 - max(0, x - 430) * .10 + w2[x] * .6, "peri", "haze", "slate", 6, .7)
def hut(x, y, w, h, wall, ids): # a house across the water, a few pixels each way
    F.rect(x, y - h, x + w, y, wall); F.rect(x - 1, y - h - 2, x + w + 1, y - h, "white"); F.rect(x + 1, y - h - 3, x + w - 1, y - h - 2, "white")
    for k, i in enumerate(ids): F.px(x + 1 + k * 2, y - h + 1, "indigo", ("cream", "amber")[k % 2], i)
for a in ((128, LINE, 5, 4, "mauve", (11, 12)), (136, LINE, 7, 5, "slate", (13, 14, 15)), (146, LINE - 1, 5, 4, "coral", (16, 17)), (158, LINE, 6, 4, "slate", (18,)), (171, LINE, 5, 3, "mauve", (19, 20)), (187, LINE, 5, 3, "slate", (21,)), (452, LINE, 5, 3, "mauve", (22, 23)), (463, LINE, 6, 4, "slate", (24, 25)), (476, LINE, 5, 3, "coral", (26,))): hut(*a)
F.rect(152, LINE - 12, 155, LINE, "slate"); F.rect(152, LINE - 13, 155, LINE - 12, "white"); F.px(153, LINE - 15, "slate"); F.px(153, LINE - 14, "slate"); F.px(153, LINE - 10, "indigo", "cream", 204)
for x, y in ((104, 146), (118, 141), (205, 150), (92, 138), (488, 147)): F.px(x, y, "indigo", "amber", 30 + x % 40)

# ---- the pier and the lighthouse
T = Sheet(); pt = lambda k, a, m=1.0: (VX + a * k, LINE + m * k)
K0, K1 = (TX - 14 - VX) / FRONT, 135
stone = np.random.default_rng(5)
top = T.poly([pt(K0, FRONT), pt(K0, BACK), pt(K1, BACK), pt(K1, FRONT)]); wall = T.poly([pt(K0, FRONT), pt(K1, FRONT), pt(K1, FRONT, WET), pt(K0, FRONT, WET)])
back = T.poly([pt(K0 + 2, BACK), pt(K1, BACK), pt(K1, BACK, .70), pt(K0 + 2, BACK, .70)])
T.put(back, "slate"); T.put(top, "white")
k_of = (xx - VX) / FRONT; m_of = np.where(k_of > 1, (yy - LINE) / np.maximum(k_of, 1), 0)
T.put(wall, "plum")
marks = [K0 * 1.062 ** n for n in range(34)]
for c in range(3): # three courses of stone, joints further apart the nearer they are
    lo, hi = 1 + (WET - 1) * c / 3, 1 + (WET - 1) * (c + 1) / 3
    for n in range(len(marks) - 1):
        a, b = marks[n] * (1 + .031 * (c % 2)), marks[n + 1] * (1 + .031 * (c % 2)); q = wall & (k_of >= a) & (k_of < b) & (m_of >= lo) & (m_of < hi)
        if stone.random() < .30: T.put(q, "mauve")
        x = int(VX + FRONT * a); T.put(wall & (xx == x) & (m_of >= lo) & (m_of < hi), "night")
    T.put(wall & (m_of >= hi) & (m_of < hi + .9 / np.maximum(k_of, 1)), "night")
for x in range(int(VX + BACK * (K0 + 2)), W): # snow on the parapet, its shade on the ground behind
    k = (x - VX) / BACK; t = LINE + .70 * k; T.rect(x, t - 3 - k * .02, x + 1, t + 1, "white"); T.rect(x, LINE + k, x + 1, LINE + k * 1.05 + 1, "haze"); T.px(x, t + 1, "mist")
    if int(k * 1.7) % 7 == 0 and x % 3 == 0: T.rect(x, t + 3, x + 1, LINE + k, "indigo")
x, y = pt(K0 + 2, BACK); T.rect(x - 1, y - 14, x + 5, y + 1, "slate"); T.rect(x + 3, y - 14, x + 5, y + 1, "indigo"); T.rect(x - 2, y - 17, x + 6, y - 13, "white")
edge = wobble(W, 21, 1.6, 7)
for x in range(TX - 14, W): # snow hanging over the front edge
    k = (x - VX) / FRONT; y = LINE + k; T.rect(x, y - 1, x + 1, y + 2 + max(0, edge[x]) + k * .02, "white"); T.px(x, y + 2 + max(0, edge[x]) + k * .02, "aqua" if (x // 5) % 3 else "mist")
    w_ = LINE + WET * k; T.rect(x, w_ - 2 - max(0, edge[(x * 2) % W]), x + 1, w_ + 1, "mist"); T.px(x, w_ + 1, "aqua")
for k, a in ((44, 2.8), (47, 3.0), (52, 2.85), (57, 3.05), (63, 2.9), (69, 3.1), (76, 2.95), (84, 3.1)): x, y = pt(k, a); T.rect(x, y, x + 2 + k // 24, y + 1, "mist") # old footprints
for k, a, n in ((50, 3.45, 9), (74, 3.3, 14), (60, 2.62, 8)): x, y = pt(k, a); T.rect(x, y, x + n, y + 1, "mist"); T.rect(x + 3, y + 1, x + n + 4, y + 2, "mist")
def lump(points, body, lit=None, cap=0): # a rock with a bright side and snow
    q = T.poly(points); T.put(q, body); xs = [p[0] for p in points]; mid = sum(xs) / len(xs)
    if lit: T.put(q & (xx < mid - (yy - min(p[1] for p in points)) * .25), lit)
    for x in range(int(min(xs)), int(max(xs)) + 1):
        c = np.where(q[:, x])[0] if x < W else []
        if len(c) and cap: T.rect(x, c[0], x + 1, c[0] + cap + (x * 7 % 3 == 0), "white")
T.put(T.poly([(299, 207), (305, 199), (311, 200), (317, 192), (326, 187), (334, 185), (374, 185), (383, 191), (387, 198), (392, 207)]), "night")
for points, paint in (([(305, 199), (311, 200), (313, 207), (301, 207)], "indigo"), ([(317, 192), (327, 187), (325, 197), (319, 207), (314, 203)], "slate"), ([(327, 187), (338, 188), (334, 199), (325, 197)], "indigo"),
                      ([(341, 192), (352, 193), (347, 207), (337, 207)], "indigo"), ([(341, 192), (345, 193), (340, 207), (336, 207)], "slate"), ([(362, 194), (371, 191), (369, 207), (358, 207)], "indigo"), ([(371, 191), (377, 194), (379, 207), (374, 207)], "indigo")): T.put(T.poly(points), paint)
for points in ([(304, 200), (311, 198), (316, 191), (325, 186), (331, 185), (330, 190), (322, 192), (317, 196), (312, 202), (306, 202)], [(329, 184), (376, 184), (384, 191), (377, 191), (369, 193), (359, 195), (353, 192), (344, 193), (338, 196), (333, 191)], [(326, 199), (333, 198), (331, 202), (327, 202)], [(383, 196), (388, 200), (384, 200)]): T.put(T.poly(points), "white")
for x in range(296, 396): # ice where the rocks meet the water, thicker here and there
    d = int(2 + 2.4 * wobble(W, 27, 1, 6)[x]); T.rect(x, 207 - max(0, d), x + 1, 208, "mist" if (x // 5) % 3 else "white"); T.px(x, 208, "aqua") if d > 0 else None
# the tower: rounded by three tones, five broad rings
top_y, base_y = 126, FOOT; half = lambda y: 7.4 + 4.6 * (y - top_y) / (base_y - top_y)
for y in range(top_y, base_y + 1):
    h_ = half(y); ring = int((y - top_y) / (base_y - top_y + 1) * 5) % 2; bend = lambda u: y + int(1.4 * (1 - u * u))
    for x in range(int(TX - h_), int(TX + h_ + 1)):
        u = (x + .5 - TX) / h_; ring = int((y - 1.5 * math.sqrt(max(0, 1 - u * u)) - top_y + 1) / (base_y - top_y + 1) * 5) % 2
        lit, mid, dark = ("coral", "red", "mauve") if ring else ("white", "white", "mist"); T.px(x, y, ("mauve" if ring else "haze") if u < -.9 else lit if u < -.5 else mid if u < .38 else dark if u < .8 else ("plum" if ring else "haze"))
T.rect(TX - 12, 123, TX + 12, 126, "night"); T.rect(TX - 10, 126, TX + 10, 128, "indigo"); T.rect(TX - 12, 121, TX + 12, 123, "white") # gallery with snow
for x in range(TX - 12, TX + 13, 4): T.rect(x, 116, x + 1, 122, "night")
T.rect(TX - 12, 116, TX + 13, 117, "night")
T.rect(TX - 6, 111, TX + 6, 122, "peri", "cream", 206); T.rect(TX - 2, 111, TX + 3, 121, "haze", "white", 206)
for x in (TX - 6, TX - 3, TX + 3, TX + 5): T.rect(x, 111, x + 1, 122, "night")
for k in range(5): T.rect(TX - 8 + k * 1.5, 110 - k, TX + 8 - k * 1.5, 111 - k, "red" if k else "plum"); T.rect(TX + 2, 110 - k, TX + 8 - k * 1.5, 111 - k, "mauve") if k else None
T.rect(TX - 6, 107, TX + 4, 108, "white"); T.rect(TX - 4, 106, TX + 4, 107, "white"); T.rect(TX - 2, 105, TX + 2, 106, "white"); T.rect(TX - 1, 102, TX, 105, "night")
T.rect(TX - 5, 177, TX + 3, 190, "night"); T.rect(TX - 4, 178, TX + 2, 190, "deep"); T.rect(TX - 3, 180, TX + 1, 183, "night", "amber", 206); T.rect(TX - 6, 175, TX + 4, 177, "white"); T.rect(TX - 7, 189, TX + 5, 191, "mist")
for y in (139, 160): T.rect(TX - 3, y, TX + 1, y + 6, "slate"); T.rect(TX - 2, y + 1, TX, y + 6, "night", "cream", 206); T.rect(TX - 3, y + 6, TX + 1, y + 7, "white")
for x in range(TX - 13, TX + 15): T.rect(x, 188 - (x * 5 % 7 == 0), x + 1, 191, "white")
# lamps along the parapet, in the order the lamplighter walks out: near ones first
pools, lamps = [], []
for n, k in enumerate((79, 65, 53, 43)):
    x, y = pt(k, 3.42); tall = k * .62; T.rect(x, y - tall, x + 1 + (k > 60), y, "ink"); T.rect(x - 1, y - 2, x + 2 + (k > 60), y, "ink"); s_ = 2 if k > 50 else 1
    T.rect(x - s_, y - tall - s_ * 2 - 1, x + s_ + 1, y - tall, "ink"); T.rect(x - s_ + 1, y - tall - s_ * 2, x + s_, y - tall - 1, "mist", "cream", 220 + n); T.rect(x - s_, y - tall - s_ * 2 - 2, x + s_ + 1, y - tall - s_ * 2 - 1, "white")
    lamps.append([round(x), round(y - tall - s_ - 1), round(y)]); pools.append((x, y, k))
posts = []
for k in (47, 58, 72, 90): # bollards on the edge
    x, y = pt(k, FRONT + .14); h_ = k * .13; T.rect(x - h_ * .35, y - h_, x + h_ * .35 + 1, y + 1, "night"); T.rect(x - h_ * .5, y - h_ - 1, x + h_ * .5 + 1, y - h_ + 1, "night"); T.rect(x - h_ * .5, y - h_ - 3, x + h_ * .5 + 1, y - h_ - 1, "white"); posts.append([round(x), round(y - h_ - 3)])
for n, (x, y, k) in enumerate(pools): m = T.disc(x - 3, y + 2, k * .42, k * .13) & np.isin(T.b, (IX["white"], IX["mist"])) & top; T.glow(m, 220 + n, T.disc(x - 1, y + 2, k * .24, k * .075))
T.glow(T.disc(TX - 2, 191, 10, 3) & (yy > 189) & (T.b == IX["white"]), 206)
near_tower = (xx > 300) & (xx < 400) & (yy > 104) & (yy < 206)
T.glow(near_tower & (xx < TX - 3), MORNING); T.glow(near_tower & (xx > TX + 2) & ~(top & (T.b == IX["white"]) & (yy > 191)), EVENING); T.glow(back & (T.b != IX["white"]), EVENING)

# ---- reflections: every column is folded over at its own waterline
DIM = {**SHADE1, "white": "haze", "mist": "peri", "haze": "slate", "cream": "amber", "peach": "coral", "slate": "indigo", "peri": "slate", "indigo": "night", "night": "ink", "plum": "ink", "aqua": "peri"}
def mirror(sheet, wet, on=(), left=0, right=W, deep=90, seed=1, keep=.86, dims=DIM):
    """what stands on a plane, upside down and darker, as rows; `on` lists the circuits that burn"""
    flat = np.where((sheet.g != NONE) & np.isin(sheet.i, on), sheet.g, sheet.b); out = np.full((sheet.h + deep, sheet.w), NONE, np.uint8); r = np.random.default_rng(seed); dim = table(dims)
    for x in range(left, right):
        w_ = wet(x)
        if w_ is None: continue
        for d in range(deep):
            y = int(w_ - 1 - d * 1.15)
            if y >= 0 and w_ + d < out.shape[0] and flat[y, x] != NONE: out[int(w_) + d, x] = dim[flat[y, x]]
    for y in range(out.shape[0]): # the further from the shore the more the water shows through
        d = y - min((wet(x) for x in range(left, right) if wet(x) is not None), default=0); x = left
        while x < right:
            n = int(r.integers(4, 13))
            if r.random() > keep - d * .004: out[y, x:x + n] = NONE
            x += n + int(r.integers(5, 16))
    return out
def strips(name, picture, props, ox=0, oy=0):
    """cuts a reflection into rows; returns [name, column, row, width] for each"""
    rows = []
    for y in range(picture.shape[0]):
        c = np.where(picture[y] != NONE)[0]
        if len(c): key = f"{name}{y}"; props[key] = picture[y:y + 1, c[0]:c[-1] + 1]; rows.append([key, int(c[0]) - ox, y - oy, int(c[-1] - c[0] + 1)])
    return rows
props = {}; wet_t = lambda x: 209 if 298 <= x < 352 else max(209, LINE + WET * (x - VX) / FRONT + 2) if x >= 352 else None
day = mirror(T, wet_t, (), 298, 505, 98, 3); night = mirror(T, wet_t, (206, 220, 221, 222, 223), 298, 505, 98, 3)
towers = {"day": strips("d", day[:306], props), "night": strips("n", night[:306], props)}

# ---- boats, drawn once for each size they are seen at; the waterline is the last row
def boat(q, hull, low, house, roof, small=False):
    b = Sheet(int(74 * q) + 3, int(82 * q) + 3); g = b.h - 1; P_ = lambda pts: b.poly([(x * q, g - y * q) for x, y in pts]); R = lambda x0, y0, x1, y1, c: b.rect(round(x0 * q), round(g - y1 * q), max(round(x0 * q) + 1, round(x1 * q)), max(round(g - y1 * q) + 1, round(g - y0 * q)), c)
    b.put(P_([(4, 14), (20, 12), (44, 12), (58, 15), (70, 21), (61, 0), (8, 0)]), hull); b.put(P_([(5, 4), (64, 5), (61, 0), (8, 0)]), low)
    R(20, 11, 37, 30, house); R(33, 11, 37, 30, "haze" if house == "white" else SHADE1[house]); R(18, 30, 40, 32, roof); R(18, 32, 39, 36, "white")
    if not small: R(20, 11, 21, 30, "mist"); [R(x, 21, x + 4, 27, "night") for x in (22, 28)]; R(34, 21, 36, 27, "indigo")
    else: R(23, 21, 31, 27, "night")
    R(47, 12, 49, 72, "ink"); b.line(48 * q, g - 70 * q, 69 * q, g - 21 * q, "ink"); b.line(48 * q, g - 70 * q, 5 * q, g - 15 * q, "ink"); R(49, 34, 62, 36, "ink")
    if not small:
        R(46, 72, 50, 74, "white"); b.line(48 * q, g - 54 * q, 61 * q, g - 36 * q, "ink"); R(40, 13, 46, 18, "mauve"); R(40, 18, 46, 20, "white"); R(6, 14, 7, 24, "ink"); b.line(6 * q, g - 23 * q, 19 * q, g - 23 * q, "ink")
        for x, h_ in ((14, 12), (30, 11), (45, 12)): m = b.disc(x * q, g - 6 * q, 3.4 * q); b.put(m, "ink"); b.put(b.disc(x * q, g - 6 * q, 1.4 * q), low)
        for k in range(0, 66): y = 14 - min(k, 16) * .12 if k < 40 else 12 + ((k - 40) / 26) ** 1.6 * 9; b.rect((4 + k) * q, g - (y + 2) * q, (5 + k) * q, g - (y - 1) * q, "white"); b.px((4 + k) * q, g - (y - 1) * q, "mist") if k % 5 else None
        R(9, 10, 62, 11, "cream")
    else: R(6, 13, 62, 15, "white")
    return b
def bulbs(q): # along the two stays, as [dx, dy above the water, colour]
    out = []
    for (x0, y0), (x1, y1), n in (((48, 70), (69, 21), 6), ((48, 70), (5, 15), 7)):
        for k in range(1, n): t = k / n; out.append([round((x0 + (x1 - x0) * t) * q), round((y0 + (y1 - y0) * t) * q)])
    return out
fleet = {"home": boat(1, "red", "plum", "white", "teal"), "old": boat(.86, "teal", "deep", "mist", "coral")}
for n, q in enumerate((.72, .52, .36, .22)): fleet[f"home{n + 1}"] = boat(q, "red", "plum", "white", "teal", q < .5)
mirrors, sizes = {}, {}
for n, (name, b) in enumerate(fleet.items()):
    props["boat-" + name] = b.b; sizes[name] = [b.w, b.h]; m = mirror(b, lambda x, h_=b.h: h_, (), 0, b.w, int(b.h * .8), 11 + n, .84, {**DIM, "cream": "slate", "coral": "mauve"}); mirrors[name] = strips("m" + name, m, props, 0, b.h)

# ---- the jetty the boats lie at
J = Sheet(); DECK = 212
for x in range(66, 244, 17): J.rect(x, DECK, x + 4, 226, "plum"); J.rect(x, DECK, x + 1, 226, "mauve"); J.rect(x - 1, 224, x + 5, 226, "mist"); J.px(x - 1, 226, "aqua")
J.rect(40, DECK + 1, 246, DECK + 5, "mauve"); J.rect(40, DECK + 4, 246, DECK + 5, "plum")
for x in range(40, 246, 9): J.rect(x, DECK + 1, x + 1, DECK + 4, "plum")
J.snow(40, 247, DECK, 2, 14, 1.4)
for x in (150, 196, 240): J.rect(x, DECK - 9, x + 4, DECK, "plum"); J.rect(x, DECK - 9, x + 1, DECK, "mauve"); J.rect(x - 1, DECK - 12, x + 5, DECK - 9, "white")
J.rect(228, DECK - 5, 237, DECK, "mauve"); J.rect(228, DECK - 3, 237, DECK - 2, "plum"); J.rect(227, DECK - 7, 238, DECK - 5, "white")
lit = J.disc(140, DECK + 1, 30, 6) & (yy > DECK - 4); J.glow(lit, 200, J.disc(136, DECK + 1, 14, 4))
piles = mirror(J, lambda x: 227, (), 40, 250, 14, 8, .8); jetty = strips("j", piles, props)

# ---- near: the net shed and the quay
N = Sheet(); QUAY = 243; rim = wobble(W, 33, 2.2, 21)
quay = lambda x: QUAY + rim[x] + max(0, x - 262) ** 2 * .012
for x in range(0, 330):
    y = int(quay(x)); N.rect(x, y, x + 1, H, "white"); N.px(x, y, "mist")
    N.rect(x, y + 1, x + 1, y + 2 + max(0, x - 280) // 9, "white" if x < 262 else "mist")
for k in range(26): # drifts
    r = np.random.default_rng(90 + k); x, y, n = int(r.integers(0, 250)), int(r.integers(QUAY + 6, H - 6)), int(r.integers(8, 24)); N.rect(x, y, x + n, y + 1, "mist"); N.rect(x + 4, y + 1, x + n - 3, y + 2, "mist")
SX0, SX1, EAVE = -10, 130, 184
N.planks(SX0, EAVE, SX1, QUAY + 4, "coral", "mauve", 7); N.rect(SX1 - 3, EAVE, SX1, QUAY + 4, "white"); N.rect(SX1 - 3, EAVE, SX1 - 2, QUAY + 4, "mist")
for k in range(48): w_ = 1; y = EAVE - k * .82; N.rect(SX0, y - 1, SX1 + 7 - k * 1.25, y + 1, "white")
for x in range(0, SX1 + 8): d = 2 + max(0, rim[x] * 1.6); N.rect(x, EAVE - 1, x + 1, EAVE + d, "white"); N.px(x, EAVE + d, "aqua" if (x // 5) % 3 else "mist")
for x0, y0, n in ((20, 158, 22), (72, 168, 20), (92, 177, 20), (34, 178, 16)): N.rect(x0, y0, x0 + n, y0 + 1, "mist"); N.rect(x0 + 5, y0 + 1, x0 + n + 3, y0 + 2, "mist")
N.icicles(4, SX1 + 6, EAVE + 3, 5, 4, .34)
N.window(92, 197, 13, 13, "night", "cream", 186, "white", "white"); N.rect(90, 210, 107, 213, "white"); N.rect(90, 213, 107, 214, "mauve")
# a net hung up to dry, with floats
net = N.poly([(48, 196), (82, 196), (81, 236), (66, 231), (49, 237)]); N.put(net & ((xx + yy) % 4 == 0), "deep"); N.put(net & ((xx - yy) % 4 == 0), "deep"); N.rect(47, 195, 83, 196, "ink")
for n, (x, y) in enumerate(((48, 197), (56, 197), (64, 197), (72, 197), (80, 197), (49, 236), (66, 231), (79, 235))): N.rect(x, y, x + 3, y + 3, ("amber", "cream", "red")[n % 3])
# the lamp on the corner of the shed and the light it lays on the snow
N.rect(SX1, 197, SX1 + 7, 198, "ink"); N.rect(SX1 + 4, 198, SX1 + 9, 200, "ink"); N.rect(SX1 + 4, 200, SX1 + 9, 204, "mist", "cream", 200); N.rect(SX1 + 3, 195, SX1 + 10, 197, "white")
N.glow(N.disc(SX1 + 2, 212, 30, 34) & (xx < SX1) & (yy > EAVE + 4), 200, N.disc(SX1 + 4, 206, 15, 18)); N.glow(N.disc(SX1 + 10, QUAY + 5, 52, 9) & (yy >= QUAY - 3), 200, N.disc(SX1 + 8, QUAY + 4, 26, 5))
# life ring
m = N.disc(115, 224, 6); N.put(m, "white"); N.put(m & ((xx > 112) & (xx < 118) ^ (yy > 221) & (yy < 227)), "red"); N.put(N.disc(115, 224, 2.6), "mauve")
# crates, pots, rope, bollards
def crate(x, y, w_, h_, c="mauve"): N.rect(x, y - h_, x + w_, y, c); [N.rect(x, q, x + w_, q + 1, "plum") for q in range(int(y - h_ + 3), int(y), 4)]; N.rect(x + w_ - 1, y - h_, x + w_, y, "plum"); N.rect(x - 1, y - h_ - 3, x + w_ + 1, y - h_, "white")
crate(96, QUAY + 7, 17, 10); crate(99, QUAY - 6, 11, 6, "teal")
quays = []
for x in (160, 210, 260): y = int(quay(x)) + 5; N.rect(x - 4, y - 12, x + 5, y, "ink"); N.rect(x - 4, y - 12, x - 2, y, "indigo"); N.rect(x - 6, y - 14, x + 7, y - 11, "ink"); N.rect(x - 6, y - 18, x + 7, y - 14, "white"); N.rect(x - 5, y - 19, x + 6, y - 18, "white"); N.rect(x - 7, y, x + 8, y + 2, "mist"); quays.append([x, y - 19])
for a, b in ((160, 210), (210, 260)): # a slack chain between them
    for x in range(a + 6, b - 5): t = (x - a - 6) / (b - a - 11); y = quay(a) - 4 + 11 * 4 * t * (1 - t) * .5 + t * (quay(b) - quay(a)); N.px(x, y, "ink" if x % 3 else "slate"); N.px(x, y + 1, "ink")
# a rowing boat asleep upside down, and a coil of rope (only taller windows show them)
m = N.disc(96, 297, 42, 17) & (yy < 297); N.put(m, "teal"); N.put(m & ((yy - 283) % 5 == 0), "deep"); N.put(m & (xx > 122), "deep"); N.put(N.disc(94, 283, 27, 6) & (yy < 286), "white"); N.put(N.disc(94, 283, 27, 6) & (yy == 286), "mist"); N.rect(50, 297, 144, 299, "mist")
for rx, ry, up, c in ((13, 5, 0, "plum"), (12, 4.4, 1, "mauve"), (9, 3.2, 2, "plum"), (8, 2.7, 3, "coral"), (5, 1.7, 3, "ink")): N.put(N.disc(202, 290 - up, rx, ry), c)
prints = [(150, 262), (163, 258), (178, 262), (192, 258), (207, 262), (221, 259)]
for x, y in prints: N.rect(x, y, x + 3, y + 1, "white", "haze", 211)

# ---- things that move on their own
def letters2(a): return letters(a.split("/"))
props.update({
    "ship": letters2(".............k................../..........rr.k................../..........oo.k......k.........../......wwwwwwww......k.........../......fnfnfnfm......k.....w...../wwwwwwffffffffwwwwwwkwwwwwwwwww./iiiiiiiiiiiiiiiiiiiiiiiiiiiiiii./.iniininiininiininiininiininiii../..iiiiiiiiiiiiiiiiiiiiiiiiiiii.../..pppppppppppppppppppppppppppp..."),
    "floe0": letters2("....wwwwwwwwwwwww...../.wwwwwwwwwwwwwwwwwwww./wwwwwggggwwwwwwwwwwwww/.qqqqqqqqqqqqqqqqqqqq."), "floe1": letters2("...wwwwww..../wwwwwwwwwwww./qqqqqqqqqqqqq"), "floe2": letters2(".wwwww./wwwwwww/.qqqqq."), "floe3": letters2("wwww/.qq."),
})
sheet_, at = sheet(props, 512)
write("harbour", {"far": F.pack(), "tower": T.pack(), "jetty": J.pack(), "near": N.pack(), "props": sheet_}, {"props": at, "towers": towers, "mirrors": mirrors, "sizes": sizes, "jetty": jetty, "bulbs": bulbs(1), "lamps": lamps, "posts": posts, "quays": quays})
print(sheet_.shape, lamps, posts, quays)

# The bridge from across the water: the old man's arch left of the middle, the river that mirrors it, a snowy bank before the eye.
import sys, os, numpy as np, math; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE)); os.chdir(os.path.dirname(HERE))
from kit import *
yy, xx = np.mgrid[:H, :W]; R = np.random.default_rng(24)
WL, FLOOR = 206, 197                       # the river's edge at the bridge; the ledge he lives on
DECK = lambda x: 142 + 8 * ((np.asarray(x, float) - 318) / 240) ** 2      # the cornice, a gentle hump
ARCH = {"a": (196, 48, 42, 180), "b": (318, 55, 32, 181), "c": (432, 47, 26, 182)}   # middle, half width, rise, spring line
ARCH["a"] = (196, 48, 26, 180)
LAMPS = (131, 254, 381, 482)               # on the parapet, in the order the lamplighter comes by
def arch(k, dx=0, dy=0, grow=0):
    cx, hw, rise, sp = ARCH[k]; cx += dx; sp += dy; hw += grow; rise += grow; base = FLOOR if k == "a" else WL
    return (np.abs(xx + .5 - cx) < hw) & (yy < base + (0 if not grow else 0)) & ((yy >= sp) | (((xx + .5 - cx) / hw) ** 2 + ((yy + .5 - sp) / rise) ** 2 <= 1))

# ---------------------------------------------------------------- far away: wooded hills and the upper town
def firs(s, line, dark, tip, share, seed, tall=(4, 9)):
    """a wood along a line: single small firs standing on it"""
    r = np.random.default_rng(seed); x = 0
    while x < W:
        x += int(r.integers(4, 11))
        if r.random() > share or x >= W: continue
        h = int(r.integers(*tall)); y = int(line[min(x, W - 1)]) + 1
        for k in range(h): d = ((h - k) // 2) if (h - k) % 4 else (h - k) // 2 - 1; s.rect(x - max(0, d), y - k, x + max(0, d) + 1, y - k + 1, dark)
        if tip: s.px(x, y - h, tip)
def house(s, x, base, w, h, wall, side, roof=7, n=1, r=None, gable=True):
    """a far house with a snow roof; every window has its own lamp"""
    s.rect(x, base - h, x + w, base, wall); s.rect(x + w - max(2, w // 5), base - h, x + w, base, side)
    if gable:
        for k in range(roof): d = int((w / 2 + 1) * (1 - k / roof)); c = x + w // 2; s.rect(c - d, base - h - k, c + d + (w & 1), base - h - k + 1, wall); s.rect(c - d - 1, base - h - k, c - d + 1, base - h - k + 1, "white"); s.rect(c + d - 1 + (w & 1), base - h - k, c + d + 1 + (w & 1), base - h - k + 1, "mist")
    else: s.rect(x - 1, base - h - 3, x + w + 1, base - h, "white"); s.rect(x - 1, base - h, x + w + 1, base - h + 1, "mist")
    for j in range(base - h + 3, base - 3, 6):
        for i in range(x + 2, x + w - 3, 4):
            if r.random() < .72: s.rect(i, j, i + 2, j + 3, "slate" if wall != "slate" else "indigo", ("cream", "amber")[int(r.random() < .3)], int(r.integers(1, 170)))
def far():
    s = Sheet(); r = np.random.default_rng(8); x = np.arange(W)
    back = 131 - 9 * np.exp(-((x - 60) / 70) ** 2) - 20 * np.exp(-((x - 455) / 95) ** 2) + wobble(W, 3, 3, 40); front = 143 - 6 * np.exp(-((x - 90) / 60) ** 2) - 15 * np.exp(-((x - 470) / 80) ** 2) + wobble(W, 5, 2, 30)
    s.put(yy >= back[None], "haze"); firs(s, back, "peri", None, .75, 4, (6, 12)); s.put((yy >= back[None] + 5) & (yy < back[None] + 7) & checker(), "mist"); s.put(yy >= front[None], "peri"); firs(s, front, "slate", None, .55, 6, (7, 14))
    # the upper town on its hill, to the right: houses step up to the church
    for hx, base, w, h, wall, side, g in ((372, 146, 17, 11, "peri", "slate", 1), (392, 143, 15, 13, "slate", "indigo", 1), (411, 140, 18, 11, "peri", "slate", 0), (470, 136, 17, 13, "slate", "indigo", 1), (491, 139, 20, 12, "peri", "slate", 0), (514, 142, 16, 14, "slate", "indigo", 1), (534, 144, 20, 11, "peri", "slate", 1)): house(s, hx, base, w, h, wall, side, w // 2, r=r, gable=g)
    s.rect(432, 124, 462, 146, "peri"); s.rect(456, 124, 462, 146, "slate"); s.put(s.poly([(430, 125), (464, 125), (459, 116), (436, 116)]), "white"); s.rect(430, 125, 464, 126, "mist")
    for i in (441, 447, 453): s.rect(i - 1, 130, i + 1, 138, "slate", "amber", 204)
    s.rect(434, 108, 444, 146, "slate"); s.rect(441, 108, 444, 146, "indigo"); s.put(s.poly([(433, 108), (445, 108), (439, 86)]), "slate"); s.put(s.poly([(439, 108), (445, 108), (439, 86)]), "indigo"); s.line(433, 107, 438, 88, "white"); s.rect(432, 107, 446, 109, "white"); s.rect(437, 112, 441, 116, "haze", "cream", 204); s.rect(439, 82, 440, 87, "indigo"); s.rect(438, 83, 441, 84, "indigo")
    # a few roofs low on the left
    for hx, base, w, h, wall, side, g in ((62, 146, 16, 10, "peri", "slate", 1), (84, 147, 14, 9, "slate", "indigo", 1), (30, 146, 18, 11, "slate", "indigo", 0)): house(s, hx, base, w, h, wall, side, 7, r=r, gable=g)
    return s

# ---------------------------------------------------------------- the bridge
def river_view(s, m, seed):
    """what one sees through an open arch: the far bank with its houses, and the water under them"""
    r = np.random.default_rng(seed); t = Sheet(); x0, x1 = np.where(m.any(0))[0][[0, -1]]; hill = 170 + wobble(W, seed, 3, 14); t.put(yy > 0, "sky4"); t.put(yy >= hill[None] - 6, "haze"); t.put((yy >= hill[None] - 6) & (yy < hill[None] - 4) & checker(), "mist"); firs(t, hill - 6, "peri", None, .7, seed + 1, (5, 9)); x = x0 - 5
    while x < x1 + 5:
        w = int(r.integers(11, 18)); q = int(r.integers(0, 3)); house(t, x, 191, w, int(r.integers(10, 17)), ("peri", "slate", "peri")[q], ("slate", "indigo", "slate")[q], w // 2, r=r, gable=r.random() < .7); x += w + int(r.integers(0, 4))
    for i in range(x0 - x0 % 26 + 8, x1, 26): t.rect(i, 181, i + 1, 191, "ink"); t.rect(i - 1, 179, i + 2, 182, "mist", "cream", 200)
    t.rect(0, 190, W, 192, "white"); t.rect(0, 192, W, 196, "indigo"); t.rect(0, 196, W, WL, "slate")
    for k in range(60): i, j, n = int(r.integers(x0 - 4, x1)), int(r.integers(197, WL)), int(r.integers(3, 11)); t.rect(i, j, i + n, j + 1, ("indigo", "peri", "indigo", "haze")[k % 4])
    for i in range(x0 - x0 % 26 + 8, x1, 26):
        for j in range(197, WL - 1, 2): n = 1 + (j * 7 + i) % 3; t.rect(i - n // 2 + (j % 3) - 1, j, i + n, j + 1, "slate", "amber", 200)
    s.b[m], s.g[m], s.i[m] = t.b[m], t.g[m], t.i[m]
def ring(s, k, thick=7):
    """the cut stones around an arch, each a little different, light on the side of the sky"""
    cx, hw, rise, sp = ARCH[k]; base = FLOOR if k == "a" else WL; band = arch(k, grow=thick) & ~arch(k) & (yy < base); a = np.arctan2((sp - yy - .5) / (rise + 3), (xx + .5 - cx) / (hw + 3)); a = np.where(yy >= sp, 0, a); n = 17; q = np.floor(a / math.pi * n); up = yy < sp; r = np.random.default_rng(len(k) + cx); pick = r.random(64)
    s.put(band, "coral"); s.put(band & up & (pick[np.clip(q, 0, 40).astype(int)] < .25), "peach"); near = arch(k, grow=1) & band; s.put(band & up & (np.abs(a / math.pi * n - np.round(a / math.pi * n)) < .10) & (np.round(a / math.pi * n) > 0), "mauve"); s.put(near, "mauve"); s.put(band & ~up & ((yy - sp) % 8 == 7), "mauve")
    out = arch(k, grow=thick + 1) & ~arch(k, grow=thick) & (yy < base); s.put(out, "plum"); key = (np.abs(xx + .5 - cx) < 4.5) & (yy < sp - rise + 1) & (yy >= sp - rise - thick - 2); s.put(key, "peach"); s.put(key & (np.abs(xx + .5 - cx) > 3.5), "mauve")
def bridge():
    s = Sheet(); d = np.round(DECK(np.arange(W))).astype(int)[None]; body = (yy >= d - 8) & (yy < WL); s.put(body, "mauve"); s.bricks(body & (yy >= d + 4), 16, 7, "mauve", "plum", ("plum",), .07, 7, .42)
    # shade under the cornice, and towards the water
    s.put((yy >= d + 3) & (yy < d + 6), "plum"); s.put((yy == d + 6) & checker(), "plum"); low = body & (yy >= 199) & (yy > d + 10); s.put(low, "plum"); s.put(body & (yy >= 196) & (yy < 199) & checker(), "plum")
    # parapet: panels between posts, coping, snow
    s.put((yy >= d - 8) & (yy < d), "mauve"); s.put((yy >= d - 5) & (yy < d - 1) & ((xx // 1) % 14 > 2), "plum"); s.put((yy == d - 5) & (xx % 14 > 2), "night"); s.put((yy >= d) & (yy < d + 3), "coral"); s.put((yy == d + 2), "mauve"); s.put((yy == d - 7), "coral")
    for x in range(3, W, 14): s.rect(x + 11, int(DECK(x)) + 3, x + 14, int(DECK(x)) + 6, "mauve")
    # piers with cutwaters, their caps and the snow on them
    for cx, half, top in ((254, 9, 163), (381, 8, 164), (489, 9, 166)):
        s.rect(cx - half, top, cx + half, WL, "mauve"); s.rect(cx - half, top, cx - half + 5, WL, "coral"); s.rect(cx + half - 5, top, cx + half, WL, "plum")
        for j in range(top + 7, WL, 8): s.rect(cx - half, j, cx + half - 5, j + 1, "plum")
        for k in range(6): s.rect(cx - half + k, top - k - 1, cx + half - k, top - k, "coral" if k < 1 else "white"); s.rect(cx + k // 2, top - k - 1, cx + half - k, top - k, "mist" if k else "mauve")
        s.rect(cx - half - 1, WL - 4, cx + half + 1, WL, "plum"); s.rect(cx - half - 1, WL - 5, cx + half + 1, WL - 4, "mist")
    for k in "abc": ring(s, k)
    # the two open arches: the inside of the vault on the side that faces us, then the view
    for k, dx in (("b", -7), ("c", -10)):
        s.put(arch(k), "plum"); q = (xx + yy // 7 * 5) % 13; s.put(arch(k) & ((yy % 7 == 0) | (q == 0)), "night"); river_view(s, arch(k) & arch(k, dx, 2), 30 + ord(k)); edge = arch(k) & arch(k, dx + 1, 2) & ~arch(k, dx, 2); s.put(edge, "mauve")
    # the hollow: vault on the left, the old partition at the back
    m = arch("a"); s.put(m, "plum"); s.put(m & ((yy % 7 == 0) | ((xx + yy // 7 * 5) % 13 == 0)), "ink"); back = m & arch("a", 9, 3); s.bricks(back, 12, 5, "plum", "night", ("mauve",), .10, 11, .45); s.put(back & ~arch("a", 8, 3), "night"); s.rect(150, FLOOR - 4, 244, FLOOR, "night"); s.put(m & (yy >= FLOOR - 4) & (yy < FLOOR - 3), "ink")
    s.b[~(yy < WL)] = NONE; s.g[~(yy < WL)] = NONE
    return s
def hollow(s):
    # the ledge: a trodden path under the snow, cut stones over the water
    n = wobble(W, 41, 1.6, 11); left = xx < 262; s.put(left & (yy >= FLOOR) & (yy < WL + 1), "slate"); s.put(left & (yy >= FLOOR + 3) & (yy % 5 == 1), "indigo"); s.put(left & (yy >= FLOOR + 3) & ((xx + (yy // 5) * 9) % 19 == 0), "indigo"); s.put(left & (yy >= FLOOR - 2) & (yy < FLOOR + 3 + n[None]) & ~((xx > 152) & (xx < 240) & (yy < FLOOR)), "white"); s.put(left & (yy >= FLOOR + 2 + n[None]) & (yy < FLOOR + 3 + n[None]), "mist"); s.put(left & (yy == FLOOR) & (xx % 17 > 4) & (xx < 250), "mist")
    s.rect(262, FLOOR - 1, 263, WL, "indigo"); s.icicles(20, 260, FLOOR + 5, 3, 5, .22, "mist", "white")
    for x in (72, 170): s.rect(x, FLOOR + 5, x + 3, FLOOR + 6, "ink"); s.rect(x - 1, FLOOR + 6, x, FLOOR + 8, "ink"); s.rect(x + 3, FLOOR + 6, x + 4, FLOOR + 8, "ink")
    # drum, mattress, firewood, the little twig on the wall
    s.rect(178, 192, 205, 196, "peach"); s.rect(178, 191, 205, 192, "cream"); [s.rect(k, 192, k + 1, 196, "mauve") for k in range(181, 205, 4)]; s.rect(177, 196, 206, 197, "ink")
    for k in range(3): s.rect(228 + k, 194 - 2 * k, 240 - k, 196 - 2 * k, "mauve"); s.rect(228 + k, 195 - 2 * k, 240 - k, 196 - 2 * k, "plum")
    # the fire's light: walls, vault, floor, snow, the pier beside it
    yw = wobble(W, 21, 5, 7)[None]; g = s.disc(213, 190, 42, 40) & arch("a"); s.glow(g, 211, (((xx - 214) / 25) ** 2 + ((yy - 194 + yw) / 27) ** 2 <= 1) & (yy > 160)); ringlight = arch("a", grow=8) & ~arch("a") & s.disc(213, 184, 47, 36) & (yy < FLOOR); s.glow(ringlight, 213, s.disc(214, 180, 30, 30)); s.glow(s.disc(211, 199, 46, 4) & left & (yy >= FLOOR - 2), 211, s.disc(212, 198, 24, 2.6))
    s.rect(211, 186, 218, 197, "ink"); s.rect(212, 186, 214, 197, "night"); s.rect(210, 186, 219, 187, "slate", "amber", 211); s.rect(210, 190, 219, 191, "indigo", "mauve", 211)
    for x, y in ((212, 194), (214, 192), (216, 194), (215, 188), (213, 189)): s.px(x, y, "ink", "amber", 212 + (x + y) % 2)
    # the chalk tree
    T_ = ["........#........", "......#####......", "........#........", ".......#.#.......", "......#...#......", ".....#.....#.....", "....#..o....#....", "...###.....###...", ".....#.....#.....", "....#....a..#....", "...#.........#...", "..#..q........#..", ".####......o####.", "...#.........#...", "..#....a......#..", ".#..........q..#.", "#################", "......#...#......", "......#...#......", "......#...#......"]
    for j, row in enumerate(T_):
        for i, c in enumerate(row):
            if c != "." and arch("a", 6)[165 + j, 221 + i]: s.px(221 + i, 165 + j, "haze" if c == "#" else {"o": "mauve", "a": "mauve", "q": "slate"}[c], "white" if c == "#" else {"o": "red", "a": "amber", "q": "aqua"}[c], 211)
    # half a string of coloured bulbs in the mouth of the arch
    P = [(155 + k, 171 + round(7 * math.sin(math.pi * k / 40) - k * .09)) for k in range(0, 41)] + [(196 + k, 167 + round(6 * math.sin(math.pi * k / 40) + k * .07)) for k in range(0, 41)]
    for k, (x, y) in enumerate(P):
        s.px(x, y, "ink")
        if k % 6 == 3: c = k // 6 % 4; s.rect(x, y + 1, x + 1, y + 3, ("mauve", "slate", "mauve", "deep")[c], ("red", "aqua", "amber", "teal")[c], 250 + c)
def deck_lamps(s):
    at = []
    for k, x in enumerate(LAMPS):
        y = int(DECK(x)) - 8; s.rect(x - 3, y - 1, x + 5, y + 8, "coral"); s.rect(x + 2, y, x + 5, y + 8, "mauve"); at.append(s.lamp(x, y - 1, 15, 220 + k, "ink")); s.glow((s.disc(x + 1, y + 2, 34, 8) & (yy >= y - 2) & (yy < y + 14)), 220 + k, s.disc(x + 1, y + 1, 16, 5))
    return at
def paint_bridge():
    s = bridge(); hollow(s); at = deck_lamps(s); d = lambda x: DECK(x) - 7
    S2 = Sheet(); S2.snow(0, W, d, 3, 9, 1.4)
    keep = (S2.b != NONE) & ~np.any([np.abs(xx - x - 1) < 5 for x in LAMPS], 0); s.b[keep] = S2.b[keep]
    for k, x in enumerate(LAMPS): m = keep & (np.abs(xx - x) < 26); s.g[m] = np.where(S2.b == IX["white"], IX["cream"], IX["peach"])[m]; s.i[m] = 220 + k
    return s, at

# ---------------------------------------------------------------- the bank before the eye
EDGE = lambda x: 236 + 8 * np.sin((np.asarray(x, float) - 60) / 118) + 3 * np.sin(np.asarray(x, float) / 31)
def bank():
    s = Sheet(); x = np.arange(W); e = EDGE(x) + wobble(W, 77, 1.4, 9); s.put(yy >= e[None], "white"); s.put((yy >= e[None] - 1) & (yy < e[None]), "ink"); s.put((yy >= e[None]) & (yy < e[None] + 1.2) & (wobble(W, 4, 1, 7) > .1)[None], "aqua")
    for k, (off, p) in enumerate(((9, "mist"), (17, "mist"), (27, "haze"), (40, "mist"))):
        q = e + off + wobble(W, 90 + k, 4, 38); on = wobble(W, 60 + k, 1, 33) > -.05; s.put((yy >= q[None]) & (yy < q[None] + 1 + k // 2) & on[None], p); s.put((yy >= q[None] + 1 + k // 2) & (yy < q[None] + 3 + k) & on[None] & checker(), p)
    return s
def bollard(s, x, y, tall=13):
    s.rect(x - 3, y - tall, x + 4, y + 1, "night"); s.rect(x - 3, y - tall, x - 1, y + 1, "slate"); s.rect(x - 4, y - tall + 3, x + 5, y - tall + 5, "ink"); s.rect(x - 4, y - tall - 2, x + 5, y - tall, "white"); s.rect(x - 3, y - tall - 4, x + 4, y - tall - 2, "white"); s.rect(x + 2, y - tall - 2, x + 5, y - tall, "mist"); s.rect(x - 5, y, x + 6, y + 2, "mist")
def bench(s, x, y):
    for a in (4, 38): s.rect(x + a, y - 10, x + a + 2, y + 1, "ink"); s.rect(x + a + 5, y - 9, x + a + 7, y + 3, "ink")
    for k in range(3): s.rect(x, y - 21 + 4 * k, x + 46, y - 18 + 4 * k, "coral"); s.rect(x, y - 19 + 4 * k, x + 46, y - 18 + 4 * k, "mauve")
    s.rect(x + 5, y - 21, x + 7, y - 8, "plum"); s.rect(x + 39, y - 21, x + 41, y - 8, "plum"); s.rect(x - 1, y - 9, x + 47, y - 6, "coral"); s.rect(x - 1, y - 7, x + 47, y - 6, "plum"); s.snow(x - 1, x + 47, y - 22, 3, 5, 1.2); s.snow(x, x + 30, y - 10, 2, 8, 1)
def reeds(s, x0, x1, y, seed, many):
    r = np.random.default_rng(seed)
    for k in range(many):
        x = int(r.integers(x0, x1)); n = int(r.integers(14, 34)); lean = r.normal(1.5, 3); base = y + int(r.integers(0, 7)); c = ("coral", "mauve", "peach")[k % 3]
        for j in range(n): s.px(x + round(lean * (j / n) ** 2), base - j, c)
        tx = x + round(lean)
        if k % 2: s.rect(tx, base - n - 5, tx + 2, base - n, "plum"); s.px(tx, base - n - 6, "white"); s.px(tx + 1, base - n - 5, "white")
        elif k % 4 == 0: s.line(x, base - n // 2, x + (4 if lean > 0 else -4), base - n // 2 - 4, c)
    for k in range(7): x = int(r.integers(x0, x1)); s.rect(x - 4, y + 3 + k % 4, x + 5, y + 6 + k % 4, "white")
def rack(s, x, y):
    """poles with a net drying on them"""
    for a in (0, 38): s.rect(x + a, y - 31, x + a + 2, y + 1, "plum"); s.rect(x + a, y - 31, x + a + 1, y, "mauve"); s.rect(x + a - 1, y - 33, x + a + 3, y - 31, "white")
    s.rect(x - 3, y - 28, x + 43, y - 26, "mauve"); s.rect(x - 3, y - 29, x + 43, y - 28, "white")
    for i in range(x + 3, x + 37):
        n = 13 + round(4 * math.sin((i - x) / 6)) + (i - x) // 9
        for j in range(y - 26, y - 26 + n):
            if (i + j) % 5 == 0 or (i - j) % 5 == 0: s.px(i, j, "deep" if (i * 3 + j) % 11 else "teal")
        if (i - x) % 6 == 0: s.rect(i, y - 26 + n, i + 2, y - 24 + n, "coral")
def paint_bank():
    s = bank(); bench(s, 108, 249); lampat = s.lamp(97, 251, 60, 200, "ink"); reeds(s, 448, 492, 243, 3, 30); reeds(s, 58, 82, 241, 5, 16); reeds(s, 516, 556, 246, 9, 20)
    for x in (206, 288, 372): bollard(s, x, round(float(EDGE(x))) + 8)
    for a, b in ((206, 288), (288, 372)):
        ya, yb = float(EDGE(a)) - 1, float(EDGE(b)) - 1
        for k in range(a + 5, b - 4): t = (k - a) / (b - a); y = ya + (yb - ya) * t + 9 * 4 * t * (1 - t) * .9; s.rect(k, y, k + 1, y + 2, "plum"); s.px(k, y, "mauve") if k % 3 else None
    rack(s, 402, 251); on = (yy >= EDGE(np.arange(W))[None]); s.glow(s.disc(98, 256, 74, 13) & on, 200, s.disc(98, 255, 44, 7)); return s, lampat

# ---------------------------------------------------------------- small things that come and go
def small(w, h, f): s = Sheet(w, h); f(s); return s.b
def wheel(s, cx, cy, r, turn=0, rim="ink"): s.put(s.disc(cx, cy, r) & ~s.disc(cx, cy, r - 1.3), rim); [s.line(cx - .5, cy - .5, cx - .5 + (r - 1) * math.cos(a + turn), cy - .5 + (r - 1) * math.sin(a + turn), "plum") for a in np.arange(4) * math.pi / 2]; s.px(cx - .5, cy - .5, "ink")
def cart(full=True, turn=0, rim="ink"):
    def f(s):
        if full: s.put(s.disc(7, 8, 4.5, 5), "red"); s.put(s.disc(6, 7, 2, 3), "coral"); s.rect(6, 1, 9, 3, "red"); s.rect(6, 3, 9, 4, "amber"); s.rect(12, 7, 20, 11, "teal"); s.rect(12, 7, 20, 8, "aqua"); s.rect(14, 7, 15, 11, "deep"); s.rect(18, 7, 19, 11, "deep")
        s.rect(1, 11, 21, 17, "mauve"); s.rect(1, 11, 21, 12, "coral"); s.rect(1, 14, 21, 15, "plum"); s.rect(1, 11, 2, 17, "plum"); s.rect(20, 11, 21, 17, "plum"); s.line(21, 13, 25, 10, "plum"); wheel(s, 9.5, 18.5, 4.6, turn, rim)
    return small(27, 24, f)
def tram(lit):
    def f(s):
        W2 = 86; s.rect(4, 0, W2 - 4, 2, "white"); s.rect(2, 2, W2 - 2, 4, "mist"); s.rect(1, 4, W2 - 1, 29, "red"); s.rect(1, 4, W2 - 1, 6, "cream"); s.rect(1, 17, W2 - 1, 19, "cream"); s.rect(1, 4, 3, 29, "coral"); s.rect(W2 - 3, 4, W2 - 1, 29, "mauve")
        for k in range(7): x = 6 + k * 11; s.rect(x, 7, x + 8, 16, "cream" if lit else "slate"); s.rect(x, 7, x + 8, 8, "amber" if lit else "indigo"); s.rect(x + 8, 7, x + 9, 16, "mauve")
        for k, c in ((1, "indigo"), (2, "plum"), (4, "deep"), (5, "mauve")): x = 8 + k * 11; s.rect(x, 12, x + 4, 16, c); s.rect(x + 1, 9, x + 3, 12, "coral" if lit else "ink")
        s.rect(W2 - 1, 18, W2, 20, "cream" if lit else "mist"); s.rect(78, 11, 82, 16, "indigo"); s.rect(79, 8, 82, 9, "ink"); s.rect(79, 9, 82, 11, "coral")
    return small(86, 29, f)
SLEEPER = ["..................wwr...", "..tttrrrrttttaaiitwffrr.", ".tttorrrrtttaaaiittwwrrw", "ttttorrrrttttaaiittthh.."]
FOLD = ["..cccc..", ".rrttaa.", ".rrttaa.", ".iittrr."]
GUITAR = ["....p", "....p", "...p.", "...p.", ".oo..", ".oko.", "ooo..", "ooo.."]
DUCK = [["...ddd....", "...dddaa..", "....w.....", "h.mmmhh...", "hhhmmmmwwh", ".hhhhhhhh."], ["..ddd.....", "..dddaa...", "...ww.....", "h.mmmhh...", "hhhmmmmwwh", ".hhhhhhhh."], ["..........", "..........", "h...dd....", "hhmddddh..", "hhhmmmmwwh", ".hhhhhhhh."]]
def rowboat(snow):
    def f(s):
        for k in range(9): s.rect(1 + k, 6 + k, 61 - k * .8, 7 + k, "teal" if k < 3 else "deep")
        s.rect(0, 4, 62, 6, "coral"); s.rect(0, 6, 62, 7, "plum"); s.rect(0, 1, 4, 5, "coral"); s.rect(58, 2, 62, 5, "coral"); s.rect(5, 12, 56, 13, "night")
        if snow: s.snow(4, 57, 4, 2, 3, 1.3)
        else: s.rect(4, 3, 58, 4, "plum")
    return small(62, 16, f)
PROPS = {"cart0": cart(True, 0), "cart1": cart(True, .52), "cart2": cart(True, 1.05), "parked": cart(True, .4, "coral"), "tramday": tram(0), "tramlit": tram(1), "sleeper": letters(SLEEPER), "fold": letters(FOLD), "guitar": letters(GUITAR), "duck0": letters(DUCK[0]), "duck1": letters(DUCK[1]), "duck2": letters(DUCK[2]), "boat": rowboat(True), "skiff": rowboat(False)}
def crowd():
    """the whole town from behind, for the last night of the year"""
    import quay_people as Q; out, at = {}, {}
    for n, frames in Q.load("crowd").items():
        for k, (a, ax, ay) in enumerate(frames): out[f"{n}{k}"] = a; at[f"{n}{k}"] = [int(ax), int(ay)]
    return out, at
if __name__ == "__main__":
    f = far(); b, at = paint_bridge(); n, nl = paint_bank(); people, feet = crowd(); props, where = sheet({**PROPS, **people})
    write("quay", {"far": f.pack(), "bridge": b.pack(), "bank": n.pack(), "props": props}, {"props": where, "lamps": at, "near": nl, "feet": feet, "deck": [round(float(DECK(x)), 1) for x in range(0, W, 20)]})

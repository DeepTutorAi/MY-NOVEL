# The hill: a log cabin deep in snow, a long slope, and the whole town in the valley below. Everything is painted by code.
import sys, os, math; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from kit import *
yy, xx = np.mgrid[:H, :W]; DOOR, CABIN, MANOR = 200, 208, 209
FADE = (215, 216, 217, 218)   # local circuits 4 to 7: what falling snow takes away, the far mountains first
SONG = 214                    # local circuit 3: the lantern of the singers
TRACK = 211                   # local circuits 0 to 2: tracks of the sled and of boots
THICK = dict(ink="slate", night="slate", indigo="slate", slate="peri", peri="haze", haze="haze", mist="haze", white="mist", plum="slate", mauve="peri", coral="peri", peach="haze", cream="haze", amber="haze", red="peri", teal="slate", deep="slate", aqua="haze")
PALE = dict(THICK, white="haze", mist="haze", slate="haze", mauve="haze", coral="haze", red="haze")
def veil(s, mask, circuit, to): on = mask & (s.b != NONE) & (s.g == NONE); s.g[on] = table(to)[s.b][on]; s.i[on] = circuit
def along(points, x): return float(np.interp(x, [p[0] for p in points], [p[1] for p in points]))

# ---- mountains: each peak has a bright and a shaded side, parted by a crooked ridge
M = Sheet()
def peak(px, top, left, right, seed, lit="mist", dark="peri", foot=176):
    r = np.random.default_rng(seed); a, b, c = wobble(W, seed, 2.6, 5), wobble(W, seed + 1, 5, 15), wobble(H, seed + 2, 5, 9)
    ridge = np.array([px + (c[y] - c[int(top)]) * min(1, (y - top) / 14) + (y - top) * .22 for y in range(H)])
    for x in range(W):
        d = abs(x - px); t = top + (d / (left if x < px else right)) ** .92 * (foot - top) + (a[x] + b[x]) * min(1, d / 14)
        if t >= foot: continue
        for y in range(int(t), foot):
            sun = x < ridge[y]; M.px(x, y, lit if sun else dark)
            if sun and y - t > 9 and (x + y * 2 + int(a[x] * 3)) % 23 < 3 and y > top + 16: M.px(x, y, "haze")
            if not sun and (y - t) < 2 + a[x]: M.px(x, y, "haze")
    for k in range(9): # spurs of light across the shaded side
        y = int(top + 9 + k * 6); x = int(ridge[min(H - 1, y)]) + int(r.integers(3, 14)); n = int(r.integers(3, 11))
        for q in range(n):
            if 0 <= x + q < W and M.b[y + q // 2, x + q] == IX[dark]: M.rect(x + q, y + q // 2, x + q + 1, y + q // 2 + 2, lit)
for a in ((20, 116, 90, 80, 1), (232, 129, 60, 66, 6), (404, 124, 60, 70, 4), (540, 112, 90, 60, 5), (118, 122, 70, 66, 2), (474, 116, 66, 70, 7), (322, 105, 88, 92, 3), (268, 126, 44, 42, 8)): peak(*a)
veil(M, np.ones((H, W), bool), FADE[0], PALE)

# ---- the valley
V = Sheet()
def ridge_of(y0, amp, seed, body, lit, tree, share, to, tall=(4, 8), bend=lambda x: 0):
    r = np.random.default_rng(seed); w1, w2 = wobble(W, seed, amp, 46), wobble(W, seed + 9, amp * .3, 13); top = [int(y0 + w1[x] + w2[x] + bend(x)) for x in range(W)]
    for x in range(W):
        V.rect(x, top[x], x + 1, to, body); V.rect(x, top[x], x + 1, top[x] + 2, lit)
        for y in range(top[x] + 2, top[x] + 7):
            if (x * 3 + (y - top[x]) * 5) % 11 < 7 - (y - top[x]): V.px(x, y, lit)
    x = 0
    while x < W:
        n = int(r.integers(*tall))
        if r.random() < share: y = top[x] + int(r.integers(1, 9)); [V.rect(x - k // 2, y - n + k, x + k // 2 + 1, y - n + k + 1, tree) for k in range(n)]
        x += int(r.integers(2, 6))
    return top
ridge_of(149, 5, 41, "peri", "haze", "slate", .55, 176, (3, 6)); crest = ridge_of(157, 4, 52, "slate", "peri", "indigo", .8, 180, (4, 9), lambda x: -7 * math.exp(-((x - 412) / 26) ** 2) + 3 * math.exp(-((x - 330) / 50) ** 2))
# the dark house on the ridge across the valley
mx, my = 400, 152
V.rect(mx, my - 9, mx + 22, my + 2, "ink"); V.rect(mx + 3, my - 16, mx + 8, my - 9, "ink"); V.rect(mx + 16, my - 13, mx + 20, my - 9, "ink"); [V.rect(mx + 3 + k // 2, my - 16 - k, mx + 8 - k // 2, my - 15 - k, "ink") for k in range(5)]
for k in range(4): V.rect(mx + 9 + k, my - 9 - k, mx + 16 - k, my - 8 - k, "ink")
V.rect(mx - 1, my - 10, mx + 3, my - 9, "haze"); V.rect(mx + 8, my - 10, mx + 10, my - 9, "haze"); V.rect(mx + 20, my - 10, mx + 23, my - 9, "haze"); V.rect(mx + 16, my - 14, mx + 20, my - 13, "haze"); V.px(mx + 5, my - 21, "ink"); V.rect(mx + 5, my - 14, mx + 7, my - 11, "plum", "red", MANOR); [V.px(mx + q, my - 5, "night") for q in (3, 7, 12, 17)]
for x, n in ((394, 9), (398, 6), (406, 5), (413, 6), (419, 5), (425, 8), (429, 6)): y = my + 4; [V.rect(x - k // 2, y - n + k, x + k // 2 + 1, y - n + k + 1, "indigo") for k in range(n)]
# valley floor, brighter towards us
for x in range(W):
    t = 171 + int(wobble(W, 61, 2.5, 25)[x]); V.rect(x, t, x + 1, 200, "haze"); V.rect(x, 184 + int(wobble(W, 62, 4, 30)[x]), x + 1, H, "mist")
r = np.random.default_rng(17)
for k in range(60): x, y, n = int(r.integers(180, 470)), int(r.integers(174, 246)), int(r.integers(6, 22)); V.rect(x, y, x + n, y + 1, "white" if k % 2 else "haze")
# the river widens on its way to us
MID = [(170, 420), (174, 386), (180, 352), (188, 333), (198, 325), (212, 320), (228, 310), (250, 292)]; WIDE = [(170, 3), (174, 5), (180, 10), (188, 15), (198, 18), (212, 22), (228, 28), (250, 40)]
river = np.zeros((H, W), bool)
for y in range(170, H): c, q = along(MID, y), along(WIDE, y); river[y, int(c - q):int(c + q) + 1] = True
bank = river | np.roll(river, 1, 0) | np.roll(river, 1, 1) | np.roll(river, -1, 1); V.put(bank, "white"); V.put(river, "indigo")
for k in range(60):
    y = int(r.integers(173, 240)); c, q = along(MID, y), along(WIDE, y); n = int(r.integers(2, 3 + max(1, int(q / 4)))); x = int(c + r.uniform(-1, 1) * max(0, q - n)); V.rect(x, y, x + n, y + 1, "slate" if k % 3 else "peri")
# houses in loose rows, some with the gable to us; every window belongs to somebody
smoke, rooms = [], [0]
def home(x, y, w_, h, wall, turned):
    side = SHADE1[wall]; V.rect(x, y - h, x + w_, y, wall); V.rect(x + w_ - max(1, w_ // 4), y - h, x + w_, y, side); V.rect(x - 1, y, x + w_ + 1, y + 1, "haze"); roof = w_ // 2 + 1 if turned else max(2, h // 2 + 1)
    for k in range(roof):
        if turned: V.rect(x + k, y - h - k, x + w_ - k, y - h - k + 1, wall); V.rect(x + k - 1, y - h - k - 1, x + k + 1, y - h - k, "white"); V.rect(x + w_ - k - 1, y - h - k - 1, x + w_ - k + 1, y - h - k, "white")
        else: V.rect(x - 1 + k // 2, y - h - k - 1, x + w_ + 1 - k // 2, y - h - k, "white" if k else "haze")
    for q in range(x + 1, x + w_ - 1, 2):
        for z in range(y - h + 1, y - 1, 2 if h < 6 else 3): rooms[0] = rooms[0] % 180 + 1; V.px(q, z, "night" if wall != "indigo" else "ink", ("cream", "amber", "cream", "peach")[rooms[0] % 4], rooms[0] if r.random() > .05 else 181 + rooms[0] % 18)
    if r.random() < .3 and not turned: q = x + w_ // 3; V.rect(q, y - h - roof - 1, q + 1, y - h - roof + 1, side); smoke.append([q, y - h - roof - 2])
SQUARE = (372, 402, 201, 214)
walls_far, walls_near = ("slate", "slate", "mauve", "indigo", "slate"), ("plum", "mauve", "coral", "indigo", "slate", "mauve", "peach", "plum")
lots = []
for y in (177, 182, 187, 193, 200, 207, 215, 223, 232, 241):
    s_ = (y - 166) / 60; x = 178 + y % 9
    while x < 470:
        w_ = int(r.integers(4, 6) + s_ * 4); h = int(r.integers(2, 4) + s_ * 2.6); at = y + int(r.integers(-1, 3)); taken = river[max(0, y - 4):y + 4, max(0, x - 2):x + w_ + 3].any() or (SQUARE[0] - 3 < x + w_ and x < SQUARE[1] + 3 and SQUARE[2] - 2 < y < SQUARE[3] + 6) or (256 < x + w_ and x < 283 and 186 < y < 204) or (284 < x + w_ and x < 364 and 184 < y < 199)
        # the town thins out into gardens and woods towards its ends
        share = .86 * math.exp(-((x - 322) / 125) ** 4) * (1 if y > 178 else .7); what = r.random()
        if not taken: lots.append((at, x, w_, h, s_, "home" if what < share else "fir" if what < share + .35 * (1 - share) + .05 else ""))
        x += w_ + int(r.integers(1, 3)) + (int(r.integers(3, 8)) if r.random() < .3 else 0)
for y, x, w_, h, s_, what in sorted(lots):
    if what == "home": far = y < 190; home(x, y, w_, h, (walls_far if far else walls_near)[int(r.integers(5 if far else 8))], y > 186 and r.random() < .35)
    elif what == "fir": V.fir(x + 2, y, int(6 + s_ * 6), "deep", "teal", "white", "plum", x)
for y in (179, 185, 191, 204, 212, 220, 229, 238):
    for x in range(204 + y * 7 % 19, 452, 21):
        if np.isin(V.b[y, x - 1:x + 2], (IX["mist"], IX["haze"], IX["white"])).all(): V.rect(x - 1, y, x + 2, y + 1, "mist", "amber", DOOR); V.px(x, y - 2, "slate", "cream", DOOR)
# the church on this side of the river
cx, cy = 266, 198
V.rect(cx, cy - 7, cx + 13, cy, "peach"); V.rect(cx + 10, cy - 7, cx + 13, cy, "coral"); [V.rect(cx - 1 + k, cy - 8 - k, cx + 14 - k * .4, cy - 7 - k, "white") for k in range(4)]
V.rect(cx - 5, cy - 14, cx, cy, "peach"); V.rect(cx - 2, cy - 14, cx, cy, "coral"); [V.rect(cx - 5 + k // 2, cy - 15 - k, cx - k // 2, cy - 14 - k, "deep") for k in range(5)]; V.rect(cx - 3, cy - 24, cx - 2, cy - 18, "deep"); V.rect(cx - 6, cy - 15, cx + 1, cy - 14, "white"); V.px(cx - 3, cy - 25, "amber")
V.rect(cx - 3, cy - 12, cx - 2, cy - 9, "indigo", "cream", 204); [V.rect(cx + 2 + k * 3, cy - 5, cx + 3 + k * 3, cy - 2, "indigo", "amber", 204) for k in range(3)]; V.rect(cx - 4, cy - 3, cx - 2, cy, "plum"); V.rect(cx - 6, cy, cx + 15, cy + 1, "haze")
# the bridge; the old man lives under its first arch
BX, BY, SPAN = 298, 191, 13
V.rect(BX - 6, BY, BX + SPAN * 4 + 6, BY + 7, "slate")
for n in range(4):
    a = BX + n * SPAN + SPAN / 2
    for x in range(int(a - 4), int(a + 5)): t = BY + 7 - round(math.sqrt(max(0, 1 - ((x - a) / 5) ** 2)) * 5); V.rect(x, t, x + 1, BY + 8, "ink" if n == 0 else "night"); V.px(x, t - 1, "peri")
V.rect(BX - 12, BY - 1, BX + SPAN * 4 + 12, BY, "white"); V.rect(BX - 12, BY, BX + SPAN * 4 + 12, BY + 1, "peri"); V.rect(BX - 4, BY + 7, BX + 11, BY + 8, "white")
for x in range(BX - 2, BX + 56, 10): V.rect(x, BY - 4, x + 1, BY - 1, "indigo"); V.px(x, BY - 5, "slate", "cream", DOOR); [V.rect(x - k % 2, BY + 9 + k * 3, x + 1, BY + 10 + k * 3, "slate" if k % 2 else "indigo", "amber", DOOR) for k in range(3) if river[BY + 9 + k * 3, x]]
# the square with its tree
V.rect(SQUARE[0], SQUARE[2], SQUARE[1], SQUARE[3] + 2, "white"); tx, ty = 388, 213; V.fir(tx, ty, 23, "deep", "teal", "teal", "plum", 3)
for k, (dx, dy) in enumerate(((0, -18), (-1, -15), (1, -14), (2, -12), (-2, -11), (0, -10), (-3, -8), (1, -8), (4, -7), (-1, -6), (-4, -5), (2, -5), (0, -4), (5, -3), (-5, -3), (3, -3), (-2, -3))): V.px(tx + dx, ty + dy, "red", ("amber", "cream", "red", "aqua")[k % 4], 250 + k % 4)
V.rect(tx - 1, ty - 22, tx + 2, ty - 20, "amber", "white", 205); V.px(tx, ty - 23, "amber", "cream", 205)
for x, c in ((373, "red"), (396, "coral")): V.rect(x, ty - 4, x + 6, ty + 1, "plum", "amber", 202); V.rect(x - 1, ty - 6, x + 7, ty - 4, c); V.rect(x - 1, ty - 7, x + 7, ty - 6, "white")
V.glow(V.disc(tx, ty + 1, 17, 4) & (V.b == IX["white"]), 205)
veil(V, (yy < 175), FADE[1], PALE); veil(V, (yy >= 175) & (yy < 191), FADE[2], THICK); veil(V, yy >= 191, FADE[3], THICK)

# ---- the slope and the cabin
C = Sheet()
EDGE = [(0, 214), (90, 213), (150, 211), (226, 212), (290, 219), (350, 227), (410, 236), (470, 246), (560, 264)]; roll = wobble(W, 71, 1.8, 27)
top = np.array([along(EDGE, x) + roll[x] for x in range(W)])
def big_fir(s, x, base, tall, seed, dark="deep", light="teal", deep="night", spread=.29):
    """a fir close enough to see its branches bend under the snow"""
    r = np.random.default_rng(seed); s.rect(x - max(1, tall // 40), base - tall // 9, x + max(2, tall // 40 + 1), base, "plum"); n = max(5, tall // 15); step = tall * .88 / (n + .6); cap = max(2, tall / 48)
    for t in range(n, -1, -1): # from the lowest branches up; each layer hides the roots of the one below
        y0 = base - tall + step * t; d = max(2, tall * spread * ((t + .8) / (n + .8)) * r.uniform(.92, 1.1)); thick = step * 1.55; turn = d * (.22 if t % 2 else -.16); jag = wobble(int(2 * d) + 8, seed * 31 + t, tall / 60 + .8, 4)
        for q in range(int(-d), int(d) + 1):
            u = abs(q) / d; yt = y0 + u ** 1.15 * step * 1.15; yb = y0 + thick + jag[int(q + d)] - u * step * .05; j_ = jag[int(q + d)]
            s.rect(x + q, yt, x + q + 1, yb, light if q < turn else dark); s.rect(x + q, yb - max(2, step * .28), x + q + 1, yb, dark if q < turn + d * .3 else deep)
            if j_ > -tall / 110 or t == 0: s.rect(x + q, yt - 1, x + q + 1, yt - 1 + cap + max(0, j_), "white" if q < d * .3 else "mist")
for a in ((50, 218, 124, 5), (111, 214, 100, 9), (82, 218, 128, 6)): big_fir(C, *a)
for x in range(W):
    t = int(top[x]); C.rect(x, t, x + 1, H, "mist"); C.rect(x, t, x + 1, t + 7 + int(2 * roll[(x * 3) % W]), "white")
def drift(x0, y0, n, high, seed): # a long low back of snow, bright above
    w_ = wobble(n + 1, seed, 1.4, 11)
    for k in range(n): u = k / n; e = math.sin(math.pi * u) ** .7; y = y0 + k * .13 + w_[k]; C.rect(x0 + k, y - e * high, x0 + k + 1, y + 1, "white")
for a in ((206, 238, 118, 5, 1), (300, 247, 150, 6, 2), (60, 250, 160, 7, 3), (196, 262, 190, 8, 4), (20, 278, 200, 9, 5), (330, 276, 180, 8, 6)): drift(*a)
for k in range(24): x, y, n = int(r.integers(20, 520)), int(r.integers(236, 300)), int(r.integers(8, 26)); C.rect(x, y + (x - 200) * .02, x + n, y + 1 + (x - 200) * .02, "haze") if k % 3 == 0 and y > 262 else None
# side wall of the cabin, in shade, then the gable with door and window
FLOOR = 219
side = C.poly([(100, 166), (149, 170), (149, FLOOR), (100, 214)]); C.put(side, "plum"); C.put(side & ((yy - ((xx - 100) * .1).astype(int)) % 5 == 0), "ink"); C.put(side & ((yy - ((xx - 100) * .1).astype(int)) % 5 == 1), "mauve")
gable = C.poly([(148, 170), (173, 144), (198, 170), (198, FLOOR), (148, FLOOR)]); C.put(gable, "mauve"); C.put(gable & (yy % 5 == 4), "plum"); C.put(gable & (yy % 5 == 0), "coral")
C.put(gable & (yy < 171) & (yy % 5 != 4), "plum"); C.put(gable & (yy < 171) & (yy % 5 == 4), "night"); C.rect(148, 170, 199, 172, "peach")
for y in range(174, FLOOR - 1, 5):
    for x in (145, 197): C.rect(x, y, x + 5, y + 4, "coral"); C.rect(x + 1, y + 1, x + 4, y + 3, "peach"); C.px(x + 2, y + 1, "coral")
# windows, door, lantern
C.window(116, 184, 10, 10, "night", "amber", CABIN, "coral", "coral"); C.rect(114, 194, 128, 196, "white")
C.window(157, 188, 14, 14, "night", "cream", CABIN, "white", "white"); C.rect(158, 188, 171, 190, "indigo", "amber", CABIN); C.rect(155, 202, 173, 205, "white"); C.rect(155, 205, 173, 206, "plum"); C.rect(153, 187, 156, 203, "teal"); C.rect(172, 187, 175, 203, "teal")
C.rect(160, 198, 163, 202, "plum"); C.rect(160, 195, 162, 198, "red")
C.rect(178, 190, 191, FLOOR, "peach"); C.rect(180, 192, 189, FLOOR, "deep"); C.rect(184, 192, 185, FLOOR, "night"); C.px(187, 207, "amber")
m = C.disc(184.5, 199, 3.8) & ~C.disc(184.5, 199, 1.8); C.put(m, "teal"); C.px(184, 202, "red"); C.px(185, 202, "red"); C.px(182, 197, "aqua"); C.px(187, 199, "aqua")
C.put(C.disc(173, 161, 4), "peach"); C.put(C.disc(173, 161, 3), "night", "amber", CABIN); C.rect(172, 158, 173, 164, "peach")
C.rect(191, 193, 196, 194, "ink"); C.rect(193, 194, 196, 195, "ink"); C.rect(192, 195, 197, 200, "mist", "cream", DOOR); C.rect(192, 200, 197, 201, "ink"); C.rect(191, 192, 198, 193, "white")
# the roof with a winter's snow on it
roof = C.poly([(173, 141), (120, 137), (91, 166), (144, 172)]); C.put(C.poly([(173, 134), (118, 130), (85, 165), (88, 171), (144, 177), (178, 140)]), "white"); C.put(roof, "white"); C.line(119, 130, 171, 134, "mist"); C.line(118, 130, 86, 165, "mist")
for x0, y0, n in ((112, 146, 20), (126, 153, 24), (100, 158, 17), (122, 164, 16)): C.rect(x0, y0, x0 + n, y0 + 1, "mist"); C.rect(x0 + 4, y0 + 1, x0 + n + 3, y0 + 2, "mist")
hang = wobble(W, 77, 2.2, 6)
for x in range(86, 145): y = 168 + (x - 86) * .1; C.rect(x, y, x + 1, y + 4 + max(0, hang[x]), "white"); C.px(x, y + 4 + max(0, hang[x]), "haze"); C.px(x, y + 5 + max(0, hang[x]), "ink")
for k in range(33): # thick snow along both sides of the gable
    y = 139 + k * 1.04; C.rect(173 - k - 3, y - 6, 173 - k + 3, y + 2, "white"); C.rect(173 + k - 3, y - 6, 173 + k + 3, y + 2, "white"); C.rect(173 - k, y + 2, 173 - k + 1, y + 4, "haze"); C.rect(173 + k, y + 2, 173 + k + 1, y + 4, "haze"); C.rect(173 + k + 2, y - 4, 173 + k + 3, y + 2, "mist")
C.icicles(92, 142, 176, 5, 9, .3); C.icicles(200, 207, 175, 4, 8, .6)
C.rect(121, 125, 131, 143, "coral"); C.rect(128, 125, 131, 143, "mauve"); [C.rect(121, y, 131, y + 1, "plum") for y in range(128, 140, 4)]; C.rect(120, 124, 132, 126, "mauve"); C.rect(119, 121, 133, 124, "white"); C.rect(119, 138, 133, 144, "white"); C.rect(123, 139, 130, 140, "mist")
# firewood under the eaves, skis against the wall
for n, y in enumerate(range(200, 219, 4)):
    for x in range(126 + (n % 2) * 2, 146, 4): C.rect(x, y, x + 4, y + 4, "plum"); C.rect(x, y, x + 3, y + 3, ("peach", "coral", "peach")[(x + y) % 3]); C.px(x + 1, y + 1, "mauve")
C.rect(124, 198, 125, 219, "ink"); C.rect(146, 198, 147, 219, "ink"); C.rect(123, 195, 148, 199, "white"); C.rect(125, 199, 146, 200, "haze")
for x, y in ((202, 186), (207, 189)): C.rect(x, y, x + 2, 219, "red"); C.rect(x - 1, y - 3, x + 1, y, "red"); C.rect(x - 1, y - 4, x, y - 2, "coral"); C.rect(x, 201, x + 2, 204, "cream")
# snow against the walls, the step before the door
for x in range(94, 214):
    y = np.interp(x, [94, 100, 148, 176, 193, 213], [214, 213, 218, 219, 219, 218]) - max(0, hang[x]) * (0 if 176 < x < 193 else 1); C.rect(x, y, x + 1, 221 + 6 * math.sin(math.pi * (x - 93) / 122) ** .6 + hang[x] * .5, "white")
C.rect(176, 219, 193, 221, "mauve"); C.rect(176, 221, 193, 222, "plum")
# light on the snow
low = yy > 205; snowy = np.isin(C.b, (IX["white"], IX["mist"]))
def pool(outer, inner, circuit): on = snowy & (inner | (outer & checker())) & (C.g == NONE); C.g[on] = IX["cream"]; C.i[on] = circuit
pool(C.poly([(154, 221), (173, 221), (184, 239), (147, 239)]), C.poly([(157, 221), (170, 221), (179, 235), (152, 235)]), CABIN); pool(C.disc(196, 225, 32, 10) & (yy > 217), C.disc(195, 224, 24, 6) & (yy > 217), DOOR); pool(C.disc(120, 220, 13, 5), C.disc(120, 220, 8, 3), CABIN)
wood = gable & ~((xx >= 177) & (xx < 191) & (yy > 188)); C.glow(C.disc(194, 199, 15, 17) & wood, DOOR, C.disc(194, 198, 7, 8)); C.glow(C.disc(164, 195, 14, 13) & wood & np.isin(C.b, (IX["mauve"], IX["coral"], IX["plum"])), CABIN)
pool(C.disc(256, 233, 30, 7) & (yy > 226), C.disc(256, 233, 21, 4), SONG)
# tracks: a trodden way to the door, and what the sled leaves behind
for k in range(13): x, y = 196 + k * 8.5, 226 + k * 1.2 + (k % 2) * 3 + math.sin(k * .8) * 2; C.rect(x, y, x + 3, y + 1, "haze")
RUN = [(218, 224), (250, 226), (284, 232), (318, 238), (352, 239), (388, 242), (424, 249), (468, 258), (510, 270)]; UP = [(500, 276), (440, 257), (390, 251), (330, 248), (270, 240), (232, 230), (214, 226)]
def smooth(points, n=120):
    p = np.array(points, float); out = []
    for a in range(len(p) - 1):
        p0, p1, p2, p3 = p[max(0, a - 1)], p[a], p[a + 1], p[min(len(p) - 1, a + 2)]
        for t in np.linspace(0, 1, 24, endpoint=False): out.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    out = np.array(out + [p[-1]]); d = np.r_[0, np.cumsum(np.hypot(*np.diff(out, axis=0).T))]; at = np.linspace(0, d[-1], n); return [[round(float(np.interp(q, d, out[:, k])), 1) for k in (0, 1)] for q in at]
run, up = smooth(RUN), smooth(UP)
def track(points, circuit, shift=0, dash=None):
    n = 0
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        for k in range(4):
            x, y = x0 + (x1 - x0) * k / 4, y0 + (y1 - y0) * k / 4 + shift; n += 1
            if dash and n % dash > 1: continue
            if 0 <= int(x) < W and 0 <= int(y) < H and C.b[int(y), int(x)] in (IX["white"], IX["mist"]) and C.g[int(y), int(x)] == NONE: C.px(x, y, NAMES[C.b[int(y), int(x)]], "haze", circuit)
track(run, TRACK); track(run, TRACK, 2); track(up, TRACK + 1, 0, 9); track([(x, y + 5 + 3 * math.sin(x * .03)) for x, y in run], TRACK + 2); track([(x, y + 7 + 3 * math.sin(x * .03)) for x, y in run], TRACK + 2)
# a fence along the edge
posts = []
for n, x in enumerate(range(226, 352, 18)):
    y = int(top[x]) + 5; y2 = int(top[x + 18]) + 5
    if n < 6: C.line(x, y - 9, x + 18, y2 - 9, "plum", 1); C.line(x, y - 5, x + 18, y2 - 5, "plum", 1)
    posts.append([x + 1, y - 14])
for x, y in posts: C.rect(x - 1, y + 2, x + 2, y + 15, "mauve"); C.rect(x + 1, y + 2, x + 2, y + 15, "plum"); C.rect(x - 2, y, x + 3, y + 3, "white"); C.rect(x - 3, y + 14, x + 4, y + 16, "white")

# ---- firs right before us
N = Sheet()
for a in ((548, 300, 210, 31), (470, 296, 158, 32), (508, 316, 176, 33)): big_fir(N, *a)
for x in range(400, W): y = 276 + 40 * max(0, (500 - x) / 100) ** 1.6 + roll[x]; N.rect(x, y, x + 1, H, "white"); N.rect(x, y + 9 + roll[(x * 2) % W] * 2, x + 1, H, "mist")

# ---- animals and the tram, a letter to a pixel
def L(a): return letters(a.split("/"))
props = {
    "tram": L("wwwwwwww/rcrcrcrr/rrrrrrrr"),
    "fox0": L("..........p.p./.........ooo../oo.......okook/cooooooooooocc/.cooooooooo.../....oooooc..../....p.p.p.p.../....p..p..p..."), "fox1": L("..........p.p./.........ooo../oo.......okook/cooooooooooocc/.cooooooooo.../....oooooc..../.....pp..pp.../.....p....p..."),
    "fox2": L("..........p.p./.........ooooo/.........okkoo/ooo......ooco./cooooooooooo../.cooooooooc.../....p.p..pp.../....p.p..pp..."), "fox3": L("........p.p./.......ooo../.......okook/......ooocc./.....oocc.../....ooocc.../coo.oooop.../.coooooop.../...ooopp...."),
    "owl0": L(".p...p./.mmmmm./maamaam/maapaam/.mmpmm./mfofofm/mofofom/mmofomm/.mmmmm./..a.a.."), "owl1": L("..p..p./..mmmmm/..maama/..maapa/..mmmm./.mofofm/mmfofom/mmofomm/.mmmmm./..a.a.."), "owl2": L(".p..p../mmmmm../amaam../apaam../.mmmm../mfofom./mofofmm/mmofomm/.mmmmm./..a.a.."), "owl3": L(".p...p./.mmmmm./mmmmmmm/mppmppm/.mmpmm./mfofofm/mofofom/mmofomm/.mmmmm./..a.a.."),
    "stag0": L("........p.p.p/.........ppp./..........pp./..........mm./.........mmmk/.........mm../.fmmmmmmmm../wmmmmmmmm.../.mmmmmmff.../.mm...mm..../.p.p..p.p.../.p.p..p.p.../.p.p..p.p..."), "stag1": L("............./............./............./............./............./............./.fmmmmmmm..../wmmmmmmmmm.p./.mmmmmmffmmpp/.mm...mm..mm./.p.p..p.p.mmk/.p.p..p.p..../.p.p..p.p...."),
    "doe0": L("........m../........mm./........mmk/.......mm../.fmmmmmm../wmmmmmm.../.mmmmff.../.m...m..../.p.p.pp.../.p.p.pp..."), "doe1": L(".........../.........../.........../.........../.fmmmmm..../wmmmmmmm.../.mmmmffmm../.m...m..mm./.p.p.pp.mmk/.p.p.pp...."),
    "sled": L("ooooooo./p.p..p.p/pppppppp"),
}
sheet_, at = sheet(props, 128)
write("hill", {"mountains": M.pack(), "valley": V.pack(), "cabin": C.pack(), "near": N.pack(), "props": sheet_}, {"props": at, "smoke": smoke[::max(1, len(smoke) // 9)][:9], "chimney": [126, 120], "arch": [BX + SPAN // 2, BY + 5], "deck": BY - 2, "posts": posts, "run": run, "up": up, "edge": [int(v) for v in top], "tree": [tx, ty - 21]})
print(len(smoke), posts)

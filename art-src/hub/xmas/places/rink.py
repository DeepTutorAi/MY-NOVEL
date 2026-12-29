# The pond in the park: the pavilion on the far bank and its light in the ice, the landing with its bench, the snowman's place.
import sys, os, numpy as np, math; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE)); from kit import *
ICE = 178                        # first row of the ice
PAVILION = (346, 174)            # middle and foot of the pavilion
LANTERN = (246, 221)
PARTY = 211                      # own circuit 0: the pavilion's lamps while people skate; 1..4 the marks of the blades
yy, xx = np.mgrid[:H, :W]
def oval(cx, cy, rx, ry): return ((xx + .5 - cx) / rx) ** 2 + ((yy + .5 - cy) / ry) ** 2 <= 1
room = iter(np.random.default_rng(31).permutation(np.arange(1, 181)).tolist())

def fir(s, x, y, tall, dark, light, snow, seed, wide=.3, trunk="plum"):
    """a fir in scalloped tiers with snow on their hems, standing on row y"""
    n = max(3, round(tall / 12)); r = np.random.default_rng(seed); s.rect(x - max(1, tall // 26), y - tall // 9, x + 1 + tall // 26, y, trunk); top, foot = y - tall, y - tall // 14
    for q in reversed(range(n)):
        w_ = tall * wide * (q + 1.1) / (n + .1); a = top + (foot - top) * q / n - (4 if q else 0); b = top + (foot - top) * (q + 1) / n + 2
        for dx in range(int(-w_), int(w_) + 1):
            u = abs(dx) / w_; hem = abs(math.sin((dx + q * 2.3 + seed) * math.pi / (3.4 + tall * .03))); lo = int(b - 2.4 * u * u + hem * min(2.5, tall * .04)); hi = int(a + (b - a - 2) * max(0, (u - .12) / .88))
            for k in range(hi, lo + 1): s.px(x + dx, k, light if dx > w_ * (.15 + .2 * math.sin(k * .8 + q)) else dark)
            if snow and hem > .5 and u > .1 and r.random() < .85: s.rect(x + dx, lo - (1 if hem > .85 and tall > 40 else 0), x + dx + 1, lo + 1, snow if dx > 0 else SHADE1[snow])

def tree(s, x, y, tall, paint, snow, seed, lean=0.0, thick=None):
    """a bare tree; snow lies on the upper side of its branches"""
    r = np.random.default_rng(seed); laid = []
    def limb(x0, y0, ang, long, th, deep):
        n = max(2, int(long)); X, Y = x0, y0
        for k in range(n):
            ang += r.uniform(-.09, .09); X += math.cos(ang); Y -= math.sin(ang); t_ = max(1, round(th * (1 - .45 * k / n))); s.rect(X - t_ / 2, Y, X - t_ / 2 + t_, Y + (1 if t_ < 3 else 2), paint)
            if abs(math.cos(ang)) > .45 and deep and r.random() < .8: laid.append((int(X), int(Y) - 1))
            if deep < 4 and k > n * .35 and r.random() < (.10 if deep else .07): limb(X, Y, ang + r.choice([-1, 1]) * r.uniform(.5, .95), long * r.uniform(.4, .62), max(1, t_ * .6), deep + 1)
        if deep < 4 and long > 5: [limb(X, Y, ang + d + r.uniform(-.15, .15), long * r.uniform(.5, .7), max(1, th * .55), deep + 1) for d in (-.45, .42)]
    limb(x, y, math.pi / 2 + lean, tall * .42, thick or max(2, tall / 14), 0)
    if snow: [s.px(a, b, snow) for a, b in laid]

# ---- the far bank, all on one picture so that the ice can mirror it
far = Sheet(); smoke = []
def hill(y0, amp, seed, body, rim, trees, paint, step=46):
    top = y0 + wobble(W, seed, amp, step); r = np.random.default_rng(seed); x = 0
    for q in range(W): far.rect(q, top[q], q + 1, ICE, body); far.rect(q, top[q], q + 1, top[q] + 3, rim)
    while x < W:
        if r.random() < trees: h = int(r.integers(6, 13)); y = int(top[x]) + int(r.integers(2, 8)); [far.rect(x - k // 3, y - h + k, x + k // 3 + 1, y - h + k + 1, paint) for k in range(h)]
        x += int(r.integers(3, 9))
hill(134, 7, 3, "haze", "mist", .85, "peri"); hill(150, 4, 14, "peri", "haze", .5, "slate")
# a crescent of houses round the park
r = np.random.default_rng(23); x = 92
while x < 486:
    w_ = int(r.integers(13, 20)); bend = 10 * (1 - ((x - 290) / 200) ** 2); g = 171; y = int(151 - bend * .5 + r.integers(-3, 4)); wall = ["slate", "mauve", "peri", "slate", "plum", "peri", "mauve"][int(r.integers(7))] if x < 180 or x > 196 else "coral"; dark = SHADE1[wall]
    far.rect(x, y, x + w_, g, wall); far.rect(x, y, x + 2, g, dark)
    if r.random() < .62: [(far.rect(x + k, y - 1 - k, x + w_ - k, y - k, wall), far.rect(x + k - 1, y - 1 - k, x + k + 1, y - k, "mist"), far.rect(x + w_ - k - 1, y - 1 - k, x + w_ - k + 1, y - k, "white")) for k in range(w_ // 2 + 1)]; peak = y - w_ // 2
    else: [far.rect(x - 1 + k // 2, y - 1 - k, x + w_ + 1 - k // 2, y - k, "white" if k else "mist") for k in range(6)]; peak = y - 6
    if r.random() < .55: q = x + w_ - 6; far.rect(q, peak - 2, q + 3, peak + 5, dark); far.rect(q, peak - 4, q + 3, peak - 2, "white"); smoke.append([q + 1, peak - 5])
    for wy in range(y + 3, g - 3, 7): [far.rect(wx, wy, wx + 3, wy + 4, "night" if wall != "plum" else "ink", ["cream", "amber", "cream", "peach"][int(r.integers(4))], next(room)) for wx in range(x + 3, x + w_ - 3, 5) if r.random() < .8]
    x += w_ + int(r.integers(-1, 6))
for x in range(W): far.rect(x, 168 + 1.5 * math.sin(x * .05) + (x * 7 % 3 == 0), x + 1, ICE, "white"); far.rect(x, 174 + (x * 5 % 7 < 2), x + 1, ICE, "mist")
# trees round the pond
for x, tall, seed in ((36, 64, 1), (62, 84, 2), (92, 62, 3), (112, 76, 4), (134, 50, 5), (150, 38, 6), (404, 40, 7), (420, 58, 8), (440, 74, 9), (462, 60, 10), (486, 84, 11), (512, 66, 12), (540, 78, 13)):
    near = seed % 2 == 0; fir(far, x, 174 if near else 172, tall, "night" if near else "indigo", "deep" if near else "slate", "mist" if near else "haze", seed)
for x, y, tall, seed in ((176, 173, 44, 5), (206, 172, 32, 8), (284, 173, 46, 21), (394, 173, 40, 9)): tree(far, x, y, tall, "indigo", "mist", seed)
# the pavilion: six posts, a tent of a roof with snow on it, bulbs along the eaves, a floor three steps above the bank
px0, py0 = PAVILION; s = far; hw = 31
s.rect(px0 - hw, 140, px0 + hw, py0 - 5, "indigo", "coral", PARTY); s.put((np.abs(xx - px0) < 20) & (yy >= 140) & (yy < py0 - 5), "indigo", "peach", PARTY); s.put(oval(px0, 146, 13, 8) & (yy >= 140), "slate", "cream", PARTY)
for x in range(px0 - hw, px0 + hw): s.px(x, 160, "slate", "plum", PARTY); (s.rect(x, 160, x + 1, py0 - 5, "slate", "mauve", PARTY) if x % 4 == 0 else None)
for q in (-31, -19, -7, 5, 17, 29): s.rect(px0 + q, 138, px0 + q + 2, py0 - 5, "plum")
s.rect(px0 - 6, 158, px0 + 5, py0 - 5, "indigo", "peach", PARTY)
s.rect(px0 - 1, 137, px0 + 1, 143, "ink"); s.rect(px0 - 3, 143, px0 + 3, 147, "haze", "white", PARTY)
for k in range(24): d = 36 - 34 * (k / 23) ** .82; y = 137 - k; s.rect(px0 - d, y, px0 + d, y + 1, "white"); s.rect(px0 - d, y, px0 - d * .38, y + 1, "mist"); s.rect(px0 + d * .5, y, px0 + d * .5 + 1, y + 1, "mist")
s.rect(px0 - 38, 137, px0 + 38, 139, "mist"); s.rect(px0 - 37, 139, px0 + 37, 141, "plum"); s.rect(px0 - 3, 105, px0 + 3, 114, "mauve"); s.rect(px0 - 4, 103, px0 + 4, 106, "white"); s.rect(px0, 97, px0 + 1, 103, "ink"); s.rect(px0 + 1, 97, px0 + 6, 100, "red")
for k, q in enumerate(range(-35, 37, 5)): s.rect(px0 + q, 141 + (k % 2), px0 + q + 2, 143 + (k % 2), "peach", ["amber", "cream", "red", "cream"][k % 4], 250 + k % 4 if k % 2 else 240 + k % 8)
s.rect(px0 - 35, py0 - 5, px0 + 35, py0 - 3, "white"); s.rect(px0 - 35, py0 - 3, px0 + 35, py0 + 1, "plum"); s.rect(px0 - 10, py0 - 3, px0 + 9, py0 - 1, "mist"); s.rect(px0 - 12, py0 - 1, px0 + 11, py0 + 1, "haze")
# strings from the pavilion to the trees
def string(ax, ay, bx, by, sag, first):
    for k in range(bx - ax + 1):
        t = k / (bx - ax); y = ay + (by - ay) * t + sag * 4 * t * (1 - t); s.px(ax + k, y, "ink")
        if k % 9 == 5: q = (k // 9 + first) % 4; day, lit = [("coral", "red"), ("amber", "cream"), ("teal", "aqua"), ("peach", "amber")][q]; s.rect(ax + k, y + 1, ax + k + 2, y + 3, day, lit, 250 + q)
string(286, 140, px0 - 37, 138, 7, 0); string(px0 + 37, 138, 438, 128, 9, 2)
s.glow(oval(px0, py0 + 1, 58, 6) & (yy > py0 - 6), PARTY, oval(px0, py0 + 1, 40, 3))
# a low rail along the far bank where people watch
for x in list(range(196, 306, 9)) + list(range(390, 440, 9)): s.rect(x, 167, x + 1, 174, "night"); s.px(x, 166, "white")
s.rect(196, 169, 306, 170, "night"); s.rect(390, 169, 436, 170, "night")

# ---- what lies on the ice: drifts at its edge, a frosty sheen, scratches, and the marks the skaters leave
ice = Sheet(); r = np.random.default_rng(6); lo = wobble(W, 6, 2.2, 11)
for x in range(W): ice.rect(x, ICE - 2, x + 1, ICE + 1.5 + lo[x], "white"); ice.px(x, ICE + 2 + lo[x], "mist")
for k in range(64):
    y = int(ICE + 5 + 58 * r.random() ** .8); n = int(r.integers(6, 14) * (.6 + (y - ICE) / 34)); x = int(r.integers(40, 520)); ice.rect(x, y, x + n, y + 1, ["haze", "peri", "haze", "mist"][int(r.integers(4))])
    if n > 16: ice.rect(x + 5, y + 1, x + n - 3, y + 2, "peri")
for x, y, a, b in ((212, 189, 17, 1.6), (404, 197, 24, 2.2), (318, 214, 21, 2), (130, 196, 24, 2.4), (462, 214, 26, 3)): ice.put(oval(x, y, a, b), "mist"); ice.put(oval(x - 2, y - .6, a * .8, b * .6), "white")
LOOPS = [(300, 192, 122, 6), (352, 193, 76, 5), (378, 215, 78, 6), (352, 211, 46, 4), (252, 194, 60, 5), (436, 217, 13, 2)]
for n in range(4):
    for cx, cy, a, b in [LOOPS[n], LOOPS[(n + 2) % 4]]:
        for turn in range(2):
            da, db = r.uniform(-9, 9), r.uniform(-2, 2); p0, p1 = r.uniform(0, 6.3), 0; p1 = p0 + r.uniform(1.0, 2.2)
            for p in np.arange(p0, p1, .5 / a):
                x, y = cx + r.uniform(-.2, .2) + (a + da) * math.cos(p), cy + (b + db) * math.sin(p)
                if ice.b[int(y), int(x)] == NONE: ice.px(x, y, None, "haze" if turn == 0 else "peri", PARTY + 1 + n)

# ---- the near bank
bank = Sheet(); e = wobble(W, 9, 1.6, 14)
shore = [222 + 14 * (1 - ((x - 330) / 170) ** 2 if abs(x - 330) < 170 else 0) + e[x] for x in range(W)]
for x in range(W):
    y = shore[x]; bank.rect(x, y, x + 1, H, "mist"); bank.rect(x, y, x + 1, y + 3 + e[x], "white"); bank.rect(x, y - 1, x + 1, y, "peri")
land = bank.b != NONE
low = ~(oval(300, 241, 178 + 6 * np.sin(yy * .8), 22)) & (yy > 231) & land; rim = ~(oval(300, 241, 188 + 6 * np.sin(yy * .8), 25)) & (yy > 231); bank.shade(low & (rim | checker()))
for q in np.random.default_rng(12).integers(0, 10 ** 6, 26): x, y = 60 + int(q) % 440, 240 + int(q) // 440 % 60; n = 7 + int(q) % 15; bank.rect(x, y, x + n, y + 1, "white"); bank.rect(x + 3, y + 1, x + n + 3, y + 2, "haze")
def step(x, y): bank.rect(x, y, x + 3, y + 1, "haze"); bank.px(x + 1, y + 1, "peri")
for k in range(16): step(250 + k * 13, 246 + (k % 2) * 3 + int(2 * math.sin(k * .7)))
# the landing: planks reaching out over the ice, a bench on it, the lantern on its post at the corner
L0, L1, LT = 142, 262, 215
P = [(L0 + 12, LT), (L1 - 4, LT), (L1 + 4, LT + 13), (L0, LT + 13)]; deck = bank.poly(P); bank.put(deck, "mauve")
for x in range(L0 + 14, L1, 8): u = (x - (L0 + L1) / 2) / 58; bank.line(x, LT, x + u * 6, LT + 12, "plum")
bank.put(deck & (yy == LT), "coral"); bank.rect(L0, LT + 13, L1 + 5, LT + 14, "coral"); bank.rect(L0, LT + 14, L1 + 5, LT + 18, "plum"); bank.rect(L0, LT + 18, L1 + 5, LT + 19, "ink")
bank.snow(L0 - 3, L0 + 40, LT + 19, 2, 4, 1.4, under="haze"); bank.snow(L1 - 30, L1 + 9, LT + 19, 2, 9, 1.2, under="haze")
for a, b in ((L0 + 9, L0 + 26), (L1 - 58, L1 - 38)): bank.snow(a, b, LT + 1, 1, a, 1.2)
BENCH = (168, LT + 9)
def bench(x, y, w=52):
    s = bank
    for q in (x + 4, x + w - 7): s.rect(q, y - 21, q + 3, y + 1, "ink")
    for k in range(3): s.rect(x, y - 21 + k * 4, x + w, y - 18 + k * 4, "indigo"); s.rect(x, y - 21 + k * 4, x + w, y - 20 + k * 4, "slate")
    s.rect(x - 1, y - 9, x + w + 1, y - 6, "slate"); s.rect(x - 1, y - 7, x + w + 1, y - 6, "indigo"); s.snow(x, x + 17, y - 9, 1, 3, .8); s.snow(x - 1, x + w + 1, y - 21, 2, 5, 1.2)
bench(*BENCH)
lx, ly = LANTERN; glass = bank.lamp(lx, ly, 46, 220); bank.rect(lx - 1, ly - 40, lx + 9, ly - 39, "ink")
bank.rect(lx + 5, ly - 39, lx + 6, ly - 35, "ink"); bank.rect(lx + 3, ly - 35, lx + 8, ly - 30, "red"); bank.rect(lx + 3, ly - 35, lx + 8, ly - 34, "white")   # a tin cup of matches for whoever comes late
bank.glow(oval(lx - 16, LT + 6, 78, 22), 220, oval(lx - 6, LT + 7, 40, 8))
# a big fir on the left, cut by the edge of the picture
fir(bank, 74, 248, 128, "night", "deep", "mist", 21, .33, "ink"); bank.snow(46, 104, 246, 4, 8, 2, under="haze")
bank.glow(oval(lx - 20, LT - 20, 128, 60) & (xx < 128) & (xx > 84) & (bank.b == IX["deep"]), 220)

# ---- close to the eye: a bare tree reaching in from the right, a drift with dry grass
near = Sheet()
def branch(points, th):
    """a thick bent line, thinner towards its end, with snow lying on it"""
    n = len(points) - 1
    for k in range(n):
        (ax, ay), (bx, by) = points[k], points[k + 1]; m = int(max(abs(bx - ax), abs(by - ay), 1))
        for q in range(m):
            f = (k + q / m) / n; w_ = max(1, round(th * (1 - f * .85))); x, y = ax + (bx - ax) * q / m, ay + (by - ay) * q / m; near.rect(x, y, x + (w_ if abs(by - ay) > abs(bx - ax) else 1), y + max(1, w_), "ink")
            if abs(bx - ax) >= abs(by - ay) and (int(x) * 7) % 11 > 1: near.rect(x, y - 1, x + 1, y, "mist")
near.put(near.poly([(486, 0), (520, 0), (512, 90), (511, 200), (520, 307), (478, 307), (486, 240), (488, 150), (492, 80)]), "ink"); near.put(near.poly([(503, 0), (520, 0), (512, 90), (511, 200), (520, 307), (506, 307), (502, 200), (504, 90)]), "night")
branch([(492, 128), (476, 112), (458, 104), (440, 90), (425, 87), (412, 78)], 6); branch([(458, 104), (446, 106), (434, 113), (424, 113)], 3); branch([(440, 90), (432, 98), (420, 101)], 2); branch([(474, 111), (466, 96), (462, 80), (452, 66)], 3)
branch([(490, 92), (474, 76), (456, 62), (430, 50)], 6)
for x in range(400, W): y = 262 - max(0, x - 420) * .16 + 2 * math.sin(x * .13); near.rect(x, y, x + 1, H, "haze"); near.rect(x, y, x + 1, y + 2, "mist")

# ---- things that come and go
props = {}
def piece(w, h, draw): s = Sheet(w, h); draw(s); return s.b
def ball(s, cx, cy, rad): s.put(s.disc(cx, cy, rad), "white"); s.put(s.disc(cx, cy, rad) & ~s.disc(cx + rad * .28, cy - rad * .3, rad * 1.02), "haze"); s.put(s.disc(cx, cy, rad) & ~s.disc(cx + rad * .14, cy - rad * .16, rad * 1.0) & ~(s.b == IX["haze"]), "mist")
def man(stage):
    def d(s):
        ball(s, 16, 34, 11)
        if stage > 1: ball(s, 16, 21, 8)
        if stage > 2:
            s.line(9, 20, 1, 14, "plum"); s.line(3, 16, 1, 18, "plum"); s.line(23, 20, 31, 15, "plum"); s.line(29, 16, 31, 19, "plum"); ball(s, 16, 11, 6)
            s.rect(9, 5, 23, 7, "ink"); s.rect(12, -3, 20, 5, "ink"); s.rect(12, 3, 20, 5, "red"); s.rect(12, 0, 20, 1, "white"); s.rect(14, 9, 15, 11, "ink"); s.rect(19, 9, 20, 11, "ink"); s.rect(17, 11, 24, 12, "amber"); s.rect(17, 12, 21, 13, "coral")
            s.rect(10, 15, 22, 18, "red"); s.rect(12, 16, 22, 17, "coral"); s.rect(18, 17, 21, 25, "red"); s.rect(18, 24, 21, 25, "cream"); s.rect(15, 21, 16, 22, "ink"); s.rect(15, 25, 16, 26, "ink")
    return piece(33, 45, d)
for n in (1, 2, 3): props[f"man{n}"] = man(n)
for n, rad in enumerate((3, 4.5, 6, 7.5)): props[f"ball{n}"] = piece(16, 16, lambda s: ball(s, 8, 16 - rad, rad))
def cart(s):
    s.rect(2, 4, 40, 7, "mauve"); s.rect(2, 9, 40, 12, "mauve"); s.rect(2, 7, 40, 9, "plum"); s.rect(0, 13, 44, 15, "plum"); s.rect(2, 1, 4, 14, "plum"); s.rect(38, 1, 40, 14, "plum"); s.line(43, 13, 55, 6, "plum", 2); s.rect(37, 15, 39, 27, "plum")
    rim = s.disc(17, 19, 9) & ~s.disc(17, 19, 7.2); s.put(rim, "ink"); s.line(9, 19, 25, 19, "ink"); s.line(17, 11, 17, 27, "ink"); s.line(11, 13, 23, 25, "ink"); s.line(23, 13, 11, 25, "ink"); s.rect(15, 17, 20, 22, "plum")
props["cart"] = piece(58, 29, cart)
props["wood"] = letters([".ooooooooooooom.", "ommmmmmmmmmmmpfp", "pppppppppppppp.."])
props["branch"] = letters(["...........p....", "..p......pp.....", "...pp..pp....pp.", "ppppppppppppp...", "....pp....pp....", "..pp........p..."])
HARE = [["......mm.....", ".....mm......", "....omo......", "...ooooo.....", "...ookoo.....", ".oooooof.....", "oooooooo.....", "wooooooo.....", ".oomoomm....."],
        ["..........mm.", "........mm...", ".......oooo..", "..oooooookoo.", "wooooooooof..", ".oooooooo....", "oo.....oo....", "o........oo.."],
        ["........mm...", ".......mm....", ".......oooo..", "...ooooookoo.", "..ooooooof...", ".wooooooo....", "...oooo......", "....ooo......"]]
for n, rows in enumerate(HARE): props[f"hare{n}"] = letters(rows)
sheet_, at = sheet(props)
write("rink", {"far": far.pack(), "ice": ice.pack(), "bank": bank.pack(), "near": near.pack(), "props": sheet_},
      {"props": at, "smoke": smoke, "ice": ICE, "pavilion": list(PAVILION), "lantern": [LANTERN[0], LANTERN[1]], "glass": glass, "bench": list(BENCH), "loops": LOOPS})

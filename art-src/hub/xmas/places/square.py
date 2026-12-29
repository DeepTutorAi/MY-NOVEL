# The market square: church on the left, a row of warm house fronts, the big fir right of the middle, stalls and a frozen fountain.
import sys, os, numpy as np, math; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE)); from kit import *
BASE = 200                       # the row on which the house fronts stand
TREE = (318, 213)                # foot of the big fir
LAMPS = [(147, 210), (365, 210), (478, 212)]   # street lamps in the order of the lamplighter
STALLS = [(156, 215), (225, 213), (372, 213), (424, 215)]  # left end and foot of each stall
STALL_W, STALL_H = 48, 49
FOUNTAIN = (213, 241)
# circuits of our own: 0 and 1 the lamps that go out at midnight, 3 the tree (it burns all night here), 4..7 the light of each stall
TREE_ON, STALL_ON = 214, 215
LAMP_ON = [220, 211, 212]
yy, xx = np.mgrid[:H, :W]
def oval(cx, cy, rx, ry): return ((xx + .5 - cx) / rx) ** 2 + ((yy + .5 - cy) / ry) ** 2 <= 1
room = iter(np.random.default_rng(12).permutation(np.arange(1, 181)).tolist())

# ---- far: a wooded hill and the roofs of the streets behind
far = Sheet(); smoke = []
def hill(y0, amp, seed, body, rim, trees, tree, to):
    top = y0 + wobble(W, seed, amp, 46); r = np.random.default_rng(seed)
    for x in range(W): far.rect(x, top[x], x + 1, to, body); far.rect(x, top[x], x + 1, top[x] + 3, rim)
    x = 0
    while x < W:
        if r.random() < trees: h = int(r.integers(6, 12)); y = int(top[x]) + int(r.integers(2, 9)); [far.rect(x - k // 3, y - h + k, x + k // 3 + 1, y - h + k + 1, tree) for k in range(h)]
        x += int(r.integers(3, 9))
hill(134, 5, 5, "haze", "mist", .8, "peri", 210); hill(150, 4, 9, "peri", "haze", .6, "slate", 210)
r = np.random.default_rng(4); x = 120
while x < 480:
    w_ = int(r.integers(13, 21)); y = int(r.integers(160, 170)); far.rect(x, y, x + w_, 210, "slate")
    for k in range(8): far.rect(x - 1 + k, y - k, x + w_ + 1 - k, y - k + 1, "mist" if k else "haze")
    for wx in range(x + 3, x + w_ - 3, 6): far.rect(wx, y + 5, wx + 2, y + 8, "indigo", "cream", next(room) if x < 160 else 7)
    x += w_ + 1

# ---- the fronts
town = Sheet()
def window(s, x, y, w=5, h=8, lit="cream", bar=None, off="night", shutter=None):
    c = next(room)
    if shutter: s.rect(x - 3, y, x - 1, y + h, shutter); s.rect(x + w + 1, y, x + w + 3, y + h, shutter)
    s.rect(x, y, x + w, y + h, off, lit, c)
    if bar: s.rect(x + w // 2, y, x + w // 2 + 1, y + h, bar); s.rect(x, y + 3, x + w, y + 4, bar)
    s.rect(x - 1, y + h, x + w + 1, y + h + 1, "white")
def front(x0, x1, eave, wall, dark, kind, seed, cols, rows, trim, shutter=None, shop=None, door="deep"):
    s = town; w = x1 - x0; mid = (x0 + x1) / 2; r = np.random.default_rng(seed)
    s.rect(x0, eave, x1, BASE, wall); s.rect(x0, eave, x0 + 2, BASE, dark)
    if kind == "gable":
        n = int(w * .5)
        for k in range(n + 1): y = eave - 1 - k; s.rect(x0 + k, y, x1 - k, y + 1, wall); s.rect(x0 + k - 3, y, x0 + k + 1, y + 1, "mist"); s.rect(x1 - k - 1, y, x1 - k + 3, y + 1, "white")
        peak = eave - n; s.rect(mid - 1, peak - 2, mid + 2, peak, "white")
    elif kind == "steps":
        n = max(2, int(w * .5 // 6))
        for k in range(n): y = eave - 6 * (k + 1); s.rect(x0 + 6 * k, y, x1 - 6 * k, y + 6, wall); s.rect(x0 + 6 * k, y, x0 + 6 * k + 2, y + 6, dark); s.rect(x0 + 6 * k - 1, y - 2, x0 + 6 * k + 6, y, "white"); s.rect(x1 - 6 * k - 6, y - 2, x1 - 6 * k + 1, y, "white"); s.rect(x0 + 6 * k, y, x0 + 6 * k + 6, y + 1, dark); s.rect(x1 - 6 * k - 6, y, x1 - 6 * k, y + 1, dark)
        s.rect(x0 + 6 * n - 1, eave - 6 * n - 2, x1 - 6 * n + 1, eave - 6 * n, "white"); peak = eave - 6 * n
    else:
        for k in range(16): s.rect(x0 - 2 + k // 2, eave - 1 - k, x1 + 2 - k // 2, eave - k, "mist" if k < 2 else "white")
        for dx in range(x0 + 8, x1 - 10, 15): s.rect(dx - 1, eave - 12, dx + 8, eave - 3, wall); window(s, dx + 1, eave - 11, 5, 6); s.rect(dx - 2, eave - 15, dx + 9, eave - 12, "white"); s.rect(dx - 2, eave - 12, dx + 9, eave - 11, "haze")
        peak = eave - 16
    cx = x0 + int(w * (.22 if seed % 2 else .72)); s.rect(cx, peak - 2 if kind == "roof" else peak + 2, cx + 5, peak + 12 if kind != "roof" else peak + 2, dark) if kind == "roof" else None
    if kind == "roof": s.rect(cx, peak - 7, cx + 5, peak + 1, dark); s.rect(cx - 1, peak - 9, cx + 6, peak - 7, "white"); smoke.append([cx + 2, peak - 10])
    step = (w - 6) / cols; ww = 5
    if kind == "gable" and w > 26: window(s, int(mid) - 2, eave - 9, 5, 7, "amber")
    if kind == "steps": window(s, int(mid) - 2, eave - 10, 5, 7, "peach")
    for q in range(rows):
        y = eave + 5 + q * 15
        for k in range(cols): window(s, int(x0 + 4 + step * k + (step - ww) / 2), y, ww, 8, ["cream", "cream", "amber", "peach"][int(r.integers(4))], bar=trim, shutter=shutter)
    y = eave + 5 + rows * 15 - 2; s.rect(x0, y, x1, y + 1, dark); s.rect(x0, y - 1, x1, y, "white")
    if shop:   # a shop window, a door, an awning with snow on it
        s.rect(x0 + 4, y + 6, x1 - 13, BASE - 4, "indigo", "amber", 202); s.rect(x0 + 4, BASE - 9, x1 - 13, BASE - 4, "night", "cream", 202); [s.rect(q, y + 6, q + 1, BASE - 4, dark) for q in range(x0 + 11, x1 - 14, 8)]
        for q in range(x0 + 2, x1 - 11): s.rect(q, y + 3, q + 1, y + 7 + (1 if (q - x0) % 4 < 2 else 0), shop if (q - x0) // 4 % 2 else "mist")
        s.rect(x0 + 1, y + 1, x1 - 10, y + 3, "white")
    s.rect(x1 - 10, BASE - 17, x1 - 3, BASE, door); s.rect(x1 - 10, BASE - 17, x1 - 3, BASE - 13, "night", "cream", next(room)); s.rect(x1 - 5, BASE - 8, x1 - 4, BASE - 7, "amber")
front(300, 344, 156, "indigo", "night", "gable", 3, 3, 1, None)
front(154, 189, 158, "mauve", "plum", "gable", 1, 3, 1, "coral", shop="teal")
front(224, 263, 160, "slate", "indigo", "steps", 2, 3, 1, "peri", shop="red", door="plum")
front(189, 224, 153, "coral", "mauve", "roof", 5, 3, 1, None, shutter="teal", shop="amber")
front(263, 301, 151, "plum", "ink", "gable", 6, 3, 2, "mauve", door="teal")
front(343, 380, 147, "mauve", "plum", "roof", 8, 3, 2, "coral", door="deep", shop="red")
front(380, 422, 143, "coral", "mauve", "steps", 9, 3, 2, "mauve", shutter="plum", shop="teal")
front(422, 468, 136, "plum", "night", "gable", 10, 4, 3, "mauve", door="teal")
front(468, 512, 150, "slate", "indigo", "roof", 11, 4, 2, None, shop="red"); front(512, 566, 138, "mauve", "plum", "gable", 13, 4, 3, "coral")

# the church: nave to the left, the tower with its clock (the hands are drawn by the hour), the open door and the steps
c = town
for k in range(44): c.rect(-2, 112 + k, 58 + k, 113 + k, "white" if k < 38 else "mist")
c.rect(0, 156, 100, BASE, "slate"); c.rect(0, 154, 101, 156, "indigo")
def pointed(x, y, w, h, off, lit, circuit):
    c.rect(x, y + w // 2, x + w, y + h, off, lit, circuit); [c.rect(x + w // 2 - k, y + k, x + (w + 1) // 2 + k, y + k + 1, off, lit, circuit) for k in range(w // 2)]
for x in range(8, 96, 21): pointed(x - 1, 163, 11, 29, "indigo", "indigo", 0); pointed(x, 165, 9, 26, "night", "amber", 204); c.rect(x + 4, 165, x + 5, 191, "indigo"); c.rect(x, 176, x + 9, 177, "indigo"); c.rect(x - 7, 158, x - 4, BASE, "indigo"); c.rect(x - 8, 157, x - 3, 159, "white")
T0, T1 = 100, 134
c.rect(T0, 88, T1, BASE, "peri"); c.rect(T0, 88, T0 + 7, BASE, "slate"); c.rect(T1 - 3, 88, T1, BASE, "haze")
for k in range(70): d = 18 * (1 - k / 70); y = 85 - k; c.rect(117 - d, y, 117, y + 1, "night"); c.rect(117, y, 117 + d, y + 1, "indigo"); c.rect(117 + d - 2, y, 117 + d + 1, y + 1, "white")
c.rect(T0 - 3, 86, T1 + 3, 89, "white"); c.rect(T0 - 3, 89, T1 + 3, 90, "slate")
c.put(oval(117.5, 104.5, 9.5, 9.5), "indigo"); c.put(oval(117.5, 104.5, 8, 8), "white", "cream", 204)
for a in range(12): c.px(117 + round(6.5 * math.sin(a * math.pi / 6)), 104 - round(6.5 * math.cos(a * math.pi / 6)), "slate", "coral", 204)
c.rect(T0, 118, T1, 119, "slate"); c.rect(T0, 117, T1, 118, "white")
for x in (108, 119): pointed(x, 123, 7, 21, "night", "night", 0); [c.rect(x, y, x + 7, y + 1, "slate") for y in range(129, 144, 3)]
c.rect(T0, 150, T1, 151, "slate"); c.rect(T0, 149, T1, 150, "white")
c.put(oval(117.5, 159.5, 6, 6), "slate"); c.put(oval(117.5, 159.5, 4.6, 4.6), "night", "amber", 204); c.rect(117, 155, 118, 164, "slate"); c.rect(113, 159, 122, 160, "slate")
pointed(107, 169, 21, 29, "slate", "slate", 0); pointed(109, 172, 17, 26, "plum", "amber", 204); c.rect(113, 183, 122, 198, "plum", "cream", 204); c.rect(117, 173, 118, 198, "night", "coral", 204)
# snowy ground along the fronts, and the church steps
for x in range(W): c.rect(x, BASE - 1 + (x * 7 % 5 == 0), x + 1, 214, "white"); c.rect(x, 204, x + 1, 214, "mist")
for k in range(4): y = 197 + k * 3; c.rect(105 - k * 4, y, 130 + k * 4, y + 1, "white"); c.rect(105 - k * 4, y + 1, 130 + k * 4, y + 3, "peri")
c.glow((np.abs(xx - 117) < 6 + (yy - 197) * .7) & (yy >= 197) & (yy < 214), 204, (np.abs(xx - 117) < 5) & (yy < 206))
for a, b in ((158, 176), (193, 211), (228, 250), (384, 409)): c.glow((yy >= BASE) & (yy < 205) & (xx >= a - 2) & (xx < b + 2), 202)

# ---- the square itself: snow, paving in rings round the tree, the fir, the lamps
sq = Sheet(); top = 206 + wobble(W, 3, 1.5, 22)
for x in range(W): sq.rect(x, top[x], x + 1, H, "mist")
dx, dy = xx + .5 - TREE[0], (yy + .5 - TREE[1]) * 3.4; ring = np.hypot(dx, dy); turn = np.arctan2(dy, dx)
course = np.floor(ring / 13); joint = (ring % 13 < 1.0 + np.abs(dy) / 90) | (np.abs(((turn * np.maximum(1, course) * 2.0 + course * .5) % 1) - .02) < .9 / np.maximum(6, ring / np.maximum(1, course) * 1.0) )
stone = np.full((H, W), IX["haze"], np.uint8); stone[joint] = IX["peri"]
lot = np.random.default_rng(8).random((60, 400)); pick = lot[np.clip(course, 0, 59).astype(int), (np.floor(turn * np.maximum(1, course) * 2.0 + course * .5).astype(int)) % 400]; stone[~joint & (pick < .06)] = IX["slate"]; stone[~joint & (pick > .9)] = IX["mist"]
ground = sq.b != NONE
# where people have walked the paving shows through the snow
way = np.full(W, 0.0); mask = np.zeros((H, W), bool)
for y in range(214, H):
    t = (y - 214) / 60; mid = 286 - 46 * math.sin(t * 2.1) + 30 * t; half = 10 + 26 * t; e = 3 * math.sin(y * .7) + 2 * math.sin(y * 1.9); mask[y, int(mid - half + e):int(mid + half + e * .6)] = True
for y in range(217, 224): e = 4 * math.sin(y * 1.3); mask[y, int(150 + e):int(470 - e)] |= True
sq.b[mask & ground] = stone[mask & ground]
edge = mask & ~np.roll(mask, 1, 0) & ground; sq.b[np.roll(edge, -1, 0) & ground] = IX["white"]
for q in np.random.default_rng(21).integers(0, 10 ** 6, 42):   # low drifts and old footprints
    x, y = 60 + int(q) % 450, 226 + int(q) // 450 % 78
    if not mask[y, x]: n = 8 + int(q) % 17; sq.rect(x, y, x + n, y + 1, "white"); sq.rect(x + 3, y + 1, x + n + 4, y + 2, "haze")
tx, ty = TREE
def fir():
    r = np.random.default_rng(5); s = sq; s.put(oval(tx, ty - 1, 39, 6) & ground, "haze"); s.rect(tx - 4, ty - 9, tx + 5, ty + 1, "plum"); s.rect(tx - 4, ty - 9, tx - 1, ty + 1, "night")
    tiers = [(188, 208, 43), (175, 198, 37), (162, 185, 31), (150, 172, 25), (138, 159, 19), (126, 146, 13), (112, 133, 8)]
    for n, (a, b, wide) in enumerate(tiers):
        for x in range(int(-wide), int(wide) + 1):
            u = abs(x) / wide; scallop = abs(math.sin((x + n * 3) * math.pi / (5.4 + .1 * wide))); low = b - 1 - 3.2 * u * u + 2.6 * scallop - 1.5; high = a + (b - a - 3) * max(0, (u - .16) / .84) ** 1.1
            for y in range(int(high), int(low) + 1): s.px(tx + x, y, "teal" if x > wide * (.02 + .12 * math.sin(y * .9 + n)) else "deep")
            if low - high > 3: s.px(tx + x, int(low), "ink" if x < 0 else "deep")
            if scallop > .42 and u > .12 and r.random() < .9: s.rect(tx + x, int(low) - 1 - (scallop > .8), tx + x + 1, int(low), "white" if x > 0 else "mist")
        m = (np.abs(xx - tx) < wide * .8) & (yy > b - 1) & (yy <= b + 1) & np.isin(s.b, [IX["deep"], IX["teal"]]); s.b[m] = np.where(s.b[m] == IX["teal"], IX["deep"], IX["night"])
    return tiers
tiers = fir(); bulbs = []
for n, (a, b, wide) in enumerate(tiers):
    span = wide * .74; y0 = a + (b - a) * .42; k = 0
    for x in np.arange(-span, span + .1, 3.6):
        y = y0 + 3.4 * (1 - (x / span) ** 2) - 1.5 + x * .05; px_, py_ = int(tx + x), int(y); k += 1
        if sq.b[py_, px_] in (IX["deep"], IX["teal"]): sq.px(px_, py_, "peach", "cream", 240 + (k * 3 + n) % 8 if k % 3 else TREE_ON); bulbs.append((px_, py_))
for k, (x, y) in enumerate([(-22, 200), (-4, 203), (15, 199), (28, 202), (-15, 188), (9, 190), (22, 187), (-9, 175), (13, 177), (-3, 164), (10, 165), (-11, 164), (3, 152), (-6, 152), (4, 140)]):
    day, lit = [("red", "red"), ("amber", "cream"), ("aqua", "white")][k % 3]; sq.rect(tx + x, y, tx + x + 3, y + 3, day, lit, TREE_ON); sq.px(tx + x, y, None); sq.b[y, tx + x] = IX["deep"]; sq.px(tx + x + 1, y, "white" if k % 3 != 1 else "cream")
near = np.zeros((H, W), bool)
for x, y in bulbs: near |= oval(x + .5, y + .5, 2.6, 2.1)
g = near & np.isin(sq.b, [IX["deep"], IX["teal"]]) & (sq.g == NONE); sq.g[g] = np.where(sq.b[g] == IX["teal"], IX["aqua"], IX["teal"]); sq.i[g] = TREE_ON
STAR = letters([".....a.....", ".....a.....", "....aca....", "aaaacccaaaa", ".aacccccaa.", "..aacccaa..", "..aacacaa..", ".aaa...aaa.", ".a.......a."]); sq.stamp(tx - 5, 105, STAR)
lamps = []
for (x, y), circuit in zip(LAMPS, LAMP_ON):
    lamps.append(sq.lamp(x, y, 36, circuit)); sq.rect(x - 4, y - 28, x + 6, y - 27, "ink"); sq.rect(x - 3, y - 1, x + 5, y + 1, "white")
# strings of bulbs
def string(ax, ay, bx, by, sag, first):
    n = bx - ax
    for k in range(n + 1):
        t = k / n; y = ay + (by - ay) * t + sag * 4 * t * (1 - t); sq.px(ax + k, y, "ink") if sq.b[int(y), ax + k] == NONE else None
        if k % 11 == 6: q = (k // 11 + first) % 4; day, lit = [("coral", "red"), ("amber", "cream"), ("teal", "aqua"), ("peach", "amber")][q]; sq.rect(ax + k, y + 1, ax + k + 2, y + 4, day, lit, 250 + q); sq.px(ax + k, y + 1, "ink")
string(171, 140, 312, 126, 15, 0); string(324, 126, 444, 112, 17, 2); string(446, 112, 538, 112, 16, 1)
# light on the ground: the tree, each stall, each lamp
far_side = ~(oval(292, 218, 205 + 7 * np.sin(yy * .9), 27)) & (yy > 220) & ground
rim = ~(oval(292, 218, 215 + 7 * np.sin(yy * .9), 30)) & (yy > 220)
sq.shade(far_side & (rim | checker()))
sq.glow(oval(tx, ty + 2, 56, 11) & ground, TREE_ON, oval(tx, ty - 1, 36, 6))
for k, (x, y) in enumerate(STALLS): sq.glow(oval(x + 24, y + 1, 25, 7) & (yy > y - 3), STALL_ON + k, oval(x + 24, y, 18, 3))
for (x, y), circuit in zip(LAMPS, LAMP_ON): sq.glow(oval(x + 1, y + 1, 24, 9) & (yy > y - 5) & ground, circuit, oval(x + 1, y + 1, 12, 4))

# ---- the frozen fountain
fo = Sheet(); fx, fy = FOUNTAIN
fo.put(oval(fx, fy + 1, 36, 4.5), "haze"); fo.put(oval(fx, fy - 9, 31, 5.5), "slate"); fo.put((np.abs(xx + .5 - fx) < 31) & (yy >= fy - 9) & (yy < fy - 2) , "slate"); fo.put(oval(fx, fy - 2, 31, 4.5), "slate")
fo.put((xx < fx - 17) & (fo.b == IX["slate"]) & (yy > fy - 8), "indigo"); fo.put(oval(fx, fy - 10, 32, 5.5), "white"); fo.put(oval(fx, fy - 9.4, 27, 3.6), "peri"); fo.put(oval(fx + 3, fy - 9, 20, 2.2), "aqua"); fo.rect(fx - 12, fy - 10, fx + 1, fy - 9, "white"); fo.rect(fx + 8, fy - 8, fx + 17, fy - 7, "white")
for q in range(-24, 27, 12): fo.rect(fx + q, fy - 3, fx + q + 1, fy + 2, "indigo")
fo.rect(fx - 4, fy - 29, fx + 4, fy - 8, "slate"); fo.rect(fx - 4, fy - 29, fx - 1, fy - 8, "indigo"); fo.put(oval(fx, fy - 28, 16, 4.5) & (yy > fy - 30), "slate"); fo.rect(fx - 16, fy - 30, fx + 16, fy - 28, "peri")
fo.snow(fx - 15, fx + 15, fy - 30, 2, 4, 1.4, under="haze"); fo.rect(fx - 2, fy - 40, fx + 3, fy - 31, "slate"); fo.rect(fx - 2, fy - 40, fx, fy - 31, "indigo"); fo.put(oval(fx + .5, fy - 40, 5, 3), "white"); fo.rect(fx - 4, fy - 39, fx + 5, fy - 38, "mist")
for q, n in zip(range(-15, 16, 2), [6, 9, 12, 8, 14, 17, 7, 0, 0, 8, 16, 12, 15, 9, 11, 5]):
    if n: fo.rect(fx + q, fy - 27, fx + q + 1, fy - 27 + n, "aqua" if q % 4 else "mist"); fo.rect(fx + q + 1, fy - 27, fx + q + 2, fy - 27 + n // 2, "white")
fo.glow(oval(fx + 34, fy - 16, 26, 40), TREE_ON)

# ---- close to the eye: a bench seen from behind on the left, crates and a lantern on the right
nr = Sheet()
def bank(x0, x1, top, seed):
    e = wobble(x1 - x0, seed, 2, 15)
    for k, x in enumerate(range(x0, x1)): y = top(x) + e[k]; nr.rect(x, y, x + 1, H, "haze"); nr.rect(x, y, x + 1, y + 2, "mist"); nr.rect(x, y + 16, x + 1, H, "peri")
bank(0, 216, lambda x: 249 + max(0, x - 120) ** 1.3 * .16, 5); bank(378, W, lambda x: 250 + max(0, 430 - x) ** 1.3 * .14, 8)
def bench(x, y, w):
    for q in (x + 5, x + w - 8): nr.rect(q, y + 2, q + 3, y + 33, "ink"); nr.rect(q - 1, y + 31, q + 4, y + 34, "haze")
    for k in range(3): nr.rect(x, y + k * 6, x + w, y + k * 6 + 4, "plum"); nr.rect(x, y + k * 6, x + w, y + k * 6 + 1, "mauve"); nr.rect(x, y + k * 6 + 4, x + w, y + k * 6 + 5, "ink"); nr.rect(x, y + k * 6 + 1, x + 1, y + k * 6 + 4, "ink")
    nr.rect(x + 1, y + 21, x + w - 1, y + 24, "night"); nr.snow(x - 1, x + w + 1, y, 3, 14, 1.5); nr.snow(x, x + w, y + 21, 1, 17, 1)
BENCH = (100, 230, 58); bench(*BENCH); bench(20, 230, 58)
def crate(x, y, w, h):
    nr.rect(x, y, x + w, y + h, "plum"); [nr.rect(x, k, x + w, k + 1, "ink") for k in range(y + 7, y + h, 8)]; nr.rect(x, y, x + 3, y + h, "night"); nr.rect(x + w - 3, y, x + w, y + h, "mauve"); nr.rect(x, y, x + w, y + 1, "mauve")
crate(452, 231, 40, 32); crate(500, 224, 44, 40); crate(424, 238, 31, 24)
for k in range(9): nr.put(oval(429 + (k % 5) * 5.4 + (k > 4) * 2.6, 237 - (k > 4) * 4, 2.9, 2.6), "coral" if k % 3 == 0 else "amber")
nr.snow(451, 493, 231, 3, 6, 1.8); nr.snow(499, 545, 224, 4, 9, 1.8)
LANTERN = (464, 213); lx, ly = LANTERN
nr.rect(lx - 6, ly, lx + 7, ly + 17, "ink"); nr.rect(lx - 4, ly + 3, lx + 5, ly + 15, "slate", "cream", 201); nr.rect(lx - 1, ly + 7, lx + 2, ly + 15, "peri", "amber", 201); nr.rect(lx, ly + 3, lx + 1, ly + 7, "ink"); nr.rect(lx - 3, ly - 3, lx + 4, ly, "ink"); nr.rect(lx - 1, ly - 6, lx + 2, ly - 3, "ink"); nr.rect(lx - 6, ly - 2, lx + 7, ly, "white")
nr.glow(oval(lx, 236, 40, 22), 201, oval(lx, 231, 15, 8)); nr.glow(oval(LAMPS[0][0] - 2, 234, 34, 15), LAMP_ON[0])

# ---- things that come and go
props = {}
def piece(w, h, draw): s = Sheet(w, h); draw(s); return s.b
AWN = [("red", "white"), ("teal", "white"), ("amber", "white"), ("coral", "white")]
def stall(k, lit):
    a, b = AWN[k]; hut = k in (1, 3)
    def d(s):
        y_, x_ = np.mgrid[:s.h, :s.w]; s.rect(3, 16, 45, 36, "coral" if lit else "plum"); s.rect(3, 16, 45, 20, "mauve" if lit else "night")
        if lit: s.put((np.abs(x_ - 24) < 5 + (y_ - 21) * 1.25) & (y_ > 20) & (y_ < 36), "peach"); s.put((np.abs(x_ - 24) < 3 + (y_ - 21) * .8) & (y_ > 20) & (y_ < 36), "cream")
        ink = "plum" if lit else "mauve"; s.rect(4, 26, 14, 27, ink); s.rect(35, 26, 44, 27, ink)
        if k == 0: [s.rect(q, 23, q + 2, 26, c_) for q, c_ in zip((5, 8, 11, 36, 39, 42), ("red", "teal", "red", "teal", "red", "teal"))]
        if k == 1: [(s.rect(q, 20, q + 1, 22, ink), s.rect(q - 1, 22, q + 2, 25, c_)) for q, c_ in zip((6, 11, 16, 33, 38, 42), ("red", "amber", "aqua", "amber", "red", "aqua"))]
        if k == 2: [s.rect(q, 22, q + 3, 26, c_) for q, c_ in zip((5, 9, 36, 40), ("coral", "amber", "amber", "coral"))]
        if k == 3: [s.rect(q, 21, q + 2, 26, c_) for q, c_ in zip((5, 8, 11, 36, 39, 42), ("teal", "deep", "teal", "deep", "teal", "deep"))]
        s.rect(24, 18, 25, 21, "ink"); s.rect(22, 21, 27, 22, "ink"); s.rect(23, 22, 26, 24, "white" if lit else "peri")
        if hut:   # a small wooden house with a snowy gable and a border in its own colour
            for q in range(17): w_ = 2 + q * 1.4; s.rect(24 - w_, q, 24 + w_, q + 1, "mauve" if k == 1 else "slate"); s.rect(24 - w_ - 1, q, 24 - w_ + 3, q + 1, "mist"); s.rect(24 + w_ - 3, q, 24 + w_ + 1, q + 1, "white")
            s.rect(22, 0, 26, 1, "white"); s.put(((x_ - 23.5) / 3) ** 2 + ((y_ - 10) / 3) ** 2 <= 1, "cream" if lit else a)
            for x in range(1, 47): s.rect(x, 16, x + 1, 18 + (x % 6 in (2, 3, 4)), a if (x // 6) % 2 else b)
            return
        for x in range(0, STALL_W):
            stripe = a if (x // 6) % 2 == 0 else b; low = 19 + (1 if x % 6 in (1, 2, 3, 4) else 0); s.rect(x, 10, x + 1, low, stripe); s.px(x, low - 1, SHADE1[stripe])
        s.snow(0, STALL_W, 10, 3, 30 + k, 1.6)
    return piece(STALL_W, 37, d)
def counter(k, lit):
    def d(s):
        s.rect(2, 0, 4, 15, "ink"); s.rect(44, 0, 46, 15, "ink"); s.rect(1, 5, 47, 15, "mauve"); [s.rect(q, 5, q + 1, 15, "plum") for q in range(7, 46, 7)]; s.rect(0, 4, 48, 6, "peach" if lit else "coral")
        for q in range(2, 46): s.rect(q, 6, q + 1, 7 + int(2.4 * abs(math.sin(q * math.pi / 11))), "teal" if q % 3 else "deep"); s.px(q, 8, "red") if q % 11 == 5 else None
        if k == 0: s.rect(6, 0, 13, 4, "ink"); s.rect(7, 0, 12, 1, "slate"); [s.rect(q, 1, q + 2, 4, "red") for q in (32, 35, 38, 41)]
        if k == 1: s.rect(6, 1, 11, 4, "red"); s.rect(8, 1, 9, 4, "cream"); s.rect(12, 2, 16, 4, "teal"); s.rect(33, 1, 37, 4, "amber"); s.rect(38, 2, 43, 4, "deep")
        if k == 2: [(s.rect(q, 1, q + 4, 4, "coral"), s.px(q + 1, 2, "cream")) for q in (6, 11, 32, 37)]
        if k == 3: [(s.rect(q, 2, q + 7, 4, c_), s.rect(q + 1, 1, q + 6, 2, c_)) for q, c_ in ((5, "amber"), (32, "coral"), (39, "amber"))]
    return piece(STALL_W, 15, d)
for k in range(4):
    for lit in (0, 1): props[f"stall{k}{lit}"] = stall(k, lit); props[f"counter{k}{lit}"] = counter(k, lit)
def bare(s): s.rect(2, 0, 4, 15, "ink"); s.rect(44, 0, 46, 15, "ink"); s.rect(1, 5, 47, 15, "mauve"); [s.rect(q, 5, q + 1, 15, "plum") for q in range(7, 46, 7)]; s.snow(0, 48, 5, 2, 44, 1)
props["bare"] = piece(STALL_W, 15, bare)
props["keep0"] = letters(["..rrr...", ".rrrrr..", "..ffk...", "..fff...", ".ssssss.", "ssssssss", "sswwwwss", "sswwwwss"]); props["keep1"] = letters(["..ttt...", ".ttttt..", ".nffk...", ".nfff...", ".mmmmmm.", "mmmmmmmm", "mmccccmm", "mmccccmm"])
props["keep2"] = letters(["..www...", ".wwwww..", "..ffk...", "..fgg...", ".tttttt.", "tttttttt", "ttwwwwtt", "ttwwwwtt"]); props["keep3"] = letters(["..aaa...", ".aaaaa..", "..kff...", "..fff...", ".iiiiii.", "iiiiiiii", "iimmmmii", "iimmmmii"])
props["presents"] = letters(["...........w.w......................", "............w........a.a............", ".....rr.rr.tttwttt....a......w.w....", "......rrr..tttwttt.mmmammm....w.....", "...aaarraaatttwttt.mmmammm.iiiwiii..", "...aaarraaawwwwwww.aaaaaaa.iiiwiii..", "...rrrrrrrrtttwttt.mmmammm.wwwwwww..", "...aaarraaatttwttt.mmmammm.iiiwiii..", "...aaarraaatttwttt.mmmammm.iiiwiii.."])
props["cart"] = letters(["...............................", "..pppppppppppppppppp........p..", "..mommommommommommomp.....ppp..", "..ppppppppppppppppppppppppp....", "..mommommommommommomp..........", "..pppppppppppppppppp...........", ".......kk..kk.......p..........", "......k.kkkk.k......p..........", ".....k...kk...k.....p..........", ".....kkkkkkkkkk.....p..........", ".....k...kk...k.....p..........", "......k.kkkk.k......p..........", ".......kk..kk.......p.........."])
props["crate"] = letters(["oooooooo", "pmmmmmmp", "oooooooo", "pmmmmmmp", "oooooooo"]); props["balloon"] = letters([".rrr.", "rrorr", "rorrr", "rrrrr", "rrrrr", ".rrr.", "..r.."])
props["sled"] = letters(["ooooooooooo.", ".p...p...p.k", "kkkkkkkkkkk."])
# paving that the sweeper has cleared, cut into pieces with ragged ends that overlap: five lanes, a piece every 16 columns
LANE_Y, LANE_H, LANE_X, TILE, TILES = 225, 6, 132, 16, 21
for lane in range(5):
    for k in range(TILES):
        y, x = LANE_Y + lane * LANE_H, LANE_X + k * TILE; q = np.random.default_rng(lane * 40 + k); tile = stone[y - 1:y + LANE_H + 1, x - 4:x + TILE + 4].copy()
        for row in range(LANE_H + 2): e = 2 if 0 < row < LANE_H + 1 else 5; tile[row, :int(q.integers(0, e + 2))] = NONE; tile[row, TILE + 8 - int(q.integers(0, e + 2)):] = NONE
        props[f"clear{lane}_{k}"] = tile
sheet_, at = sheet(props)
write("square", {"far": far.pack(), "town": town.pack(), "square": sq.pack(), "fountain": fo.pack(), "near": nr.pack(), "props": sheet_},
      {"props": at, "smoke": smoke, "lamps": lamps, "posts": LAMPS, "stalls": STALLS, "tree": list(TREE), "fountain": list(FOUNTAIN), "clock": [117, 104], "lanes": [LANE_X, LANE_Y, LANE_H, TILE, TILES], "lantern": [LANTERN[0], LANTERN[1] + 8], "bench": [BENCH[0], BENCH[1]]})

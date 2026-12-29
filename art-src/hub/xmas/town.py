# The town across the river in the theme's own paints. Far things sit close to the sky's colour, near ones are darker.
# Pictures hold paint numbers (255 = nothing): base, what shines, and a number per window that switches it.
import numpy as np, json, math, os; from pal import *
for d in ("wip", "tex"): os.makedirs(d, exist_ok=True)
W, H, WL = 560, 307, 178; r = np.random.default_rng(24); base = np.full((H, W), 255, np.uint8); glow = np.full((H, W), 255, np.uint8); gid = np.zeros((H, W), np.uint8); smoke = []
def px(x, y, c, g=None, i=0):
    if 0 <= x < W and 0 <= y < H: base[y, x] = IX[c]; glow[y, x] = 255 if g is None else IX[g]; gid[y, x] = i
def rect(x0, y0, x1, y1, c, g=None, i=0):
    for y in range(int(y0), int(y1)):
        for x in range(int(x0), int(x1)): px(x, y, c, g, i)
pick = lambda l: l[int(r.integers(len(l)))]; nid = lambda: int(r.integers(1, 181)) if r.random() > .06 else int(r.integers(181, 200))
def hill(y0, amp, seed, body, lit, trees, tc, step=1.0):
    q = np.random.default_rng(seed); ph = q.uniform(0, 7, 5); top = [int(y0 - amp * (.6 * math.sin(x * .010 * step + ph[0]) + .28 * math.sin(x * .026 * step + ph[1]) + .1 * math.sin(x * .07 * step + ph[2]))) for x in range(W)]
    for x in range(W):
        for y in range(top[x], WL): d = y - top[x]; px(x, y, lit if d < 3 or (d < 9 and (x * 3 + d * 5 + (x // 7) * 2) % 11 < 9 - d) else body)
    x = 0
    while x < W:
        if q.random() < trees:
            h = int(q.integers(5, 10)); y = top[x] + int(q.integers(1, 12))
            for k in range(h):
                for d in range(-(k // 2), k // 2 + 1): px(x + d, y - h + k, tc)
        x += int(q.integers(2, 7))
    return top
def window(x, y, w, h, off, lit=("cream", "cream", "amber", "cream", "peach"), i=None): rect(x, y, x + w, y + h, off, pick(lit), nid() if i is None else i)
def house(x, ground, w, h, wall, side, off, kind, front=False, caps=("white", "mist")):
    x, w, h = int(x), int(w), int(h); y0 = ground - h; rect(x, y0, x + w, ground, wall); rect(x, y0, x + 2, ground, side); L, D = caps
    if kind == "gable":
        t = w // 2 + 1
        for k in range(t): yy = y0 - 1 - k; rect(x + k, yy, x + w - k, yy + 1, wall); rect(x + k - 1, yy, x + k + 1, yy + 1, D); rect(x + w - k - 1, yy, x + w - k + 1, yy + 1, L)
        if w > 12: window(x + w // 2 - 1, y0 - t // 2 + 2, 2, 3, off)
        top = y0 - t
    elif kind == "step":
        t = k = 0
        while w - 2 * k > 4: rect(x + k, y0 - 3 - t, x + w - k, y0 - t, wall); rect(x + k, y0 - 4 - t, x + k + 3, y0 - 3 - t, D); rect(x + w - k - 3, y0 - 4 - t, x + w - k, y0 - 3 - t, L); t += 3; k += 3
        rect(x + k, y0 - 1 - t, x + w - k, y0 - t, L); top = y0 - t
    elif kind == "side":
        t = max(5, int(h * .3))
        for k in range(t): rect(x - 1 + k // 2, y0 - 1 - k, x + w + 1 - k // 2, y0 - k, L if k > 1 else D)
        for q in range(x + 3, x + w - 3, 5): px(q, y0 - 3, D); px(q + 1, y0 - 3, D)
        top = y0 - t
    elif kind == "mansard":
        t = max(6, int(h * .24))
        for k in range(t): rect(x + k // 3, y0 - 1 - k, x + w - k // 3, y0 - k, side if k < t - 2 else L)
        for q in range(x + 3, x + w - 4, 6): window(q, y0 - t + 3, 2, 2, off)
        top = y0 - t
    else: rect(x - 1, y0 - 3, x + w + 1, y0, L); rect(x - 1, y0 - 1, x + w + 1, y0, D); top = y0 - 2
    if kind != "flat" and r.random() < .75:
        q = x + int(w * r.uniform(.18, .3) if r.random() < .5 else w * r.uniform(.66, .8)); yy = top + max(1, int((y0 - top) * .3)); rect(q, yy - 5, q + 3, yy + 2, side); rect(q, yy - 6, q + 3, yy - 5, L)
        if r.random() < .5: smoke.append([q + 1, yy - 7])
    gap = 3; ww = 2; cols = max(1, (w - 3) // (ww + gap)); mx = (w - cols * (ww + gap) + gap) // 2
    for y in range(y0 + 3, ground - (10 if front else 4), 6):
        for k in range(cols): window(x + mx + k * (ww + gap), y, ww, 3, off)
    if front:
        rect(x + 2, ground - 7, x + w - 2, ground - 1, off, pick(["amber", "cream", "cream", "peach", "mist"]), 202); rect(x + w // 2, ground - 7, x + w // 2 + 1, ground - 1, side); a = pick(["red", "teal", "mauve", "red"])
        for xx in range(x + 1, x + w - 1): px(xx, ground - 9, L); px(xx, ground - 8, a if (xx // 2) % 2 else "white")
hill(124, 15, 2, "peri", "haze", .75, "slate", 1.0); t2 = hill(141, 9, 9, "slate", "peri", .8, "indigo", 1.4)
# a cabin on the left hill, one window lit; a manor on the right ridge, two
cx = 186; cy = t2[cx] - 1; rect(cx, cy - 6, cx + 12, cy + 1, "indigo"); [rect(cx - 2 + k, cy - 7 - k, cx + 14 - k, cy - 6 - k, "white" if k else "mist") for k in range(5)]; rect(cx + 7, cy - 5, cx + 10, cy - 2, "night", "amber", 208); rect(cx + 2, cy - 14, cx + 5, cy - 9, "indigo"); smoke.append([cx + 3, cy - 15])
kx = 344; ky = t2[kx + 14] + 2; rect(kx, ky - 12, kx + 32, ky, "indigo"); rect(kx + 11, ky - 17, kx + 21, ky, "indigo")
for q, w_, b in ((kx - 3, 9, 14), (kx + 26, 9, 14), (kx + 10, 12, 17)): rect(q + 1, ky - b, q + w_ - 1, ky, "indigo"); [rect(q + k, ky - b - 1 - k, q + w_ - k, ky - b - k, "mist" if k == 0 else "indigo") for k in range(w_ // 2)]
rect(kx + 15, ky - 11, kx + 17, ky - 7, "night", "red", 209); rect(kx + 29, ky - 9, kx + 31, ky - 6, "night", "amber", 209)
x = -4
while x < W: w_ = int(r.integers(13, 23)); house(x, WL - 2, w_, int(r.integers(20, 34)), pick(["peri", "slate", "peri"]), "slate", "indigo", pick(["gable", "side", "flat", "mansard", "side"]), caps=("mist", "haze")); x += w_ + int(r.integers(-1, 2))
# the church
cx, g = 224, WL - 2; rect(cx - 28, g - 30, cx + 4, g, "slate"); [rect(cx - 29 + k // 2, g - 31 - k, cx + 5 - k // 2, g - 30 - k, "white" if k > 2 else "mist") for k in range(11)]
for q in range(cx - 24, cx - 1, 8): rect(q, g - 23, q + 4, g - 10, "indigo", "amber", 204); rect(q + 1, g - 24, q + 3, g - 23, "indigo", "amber", 204); rect(q + 1, g - 19, q + 3, g - 16, "indigo", "coral", 204)
rect(cx + 2, g - 50, cx + 18, g, "slate"); rect(cx + 2, g - 50, cx + 5, g, "indigo"); rect(cx, g - 52, cx + 20, g - 50, "white")
for k in range(24): d = int((1 - k / 24) * 9); rect(cx + 10 - d, g - 53 - k, cx + 11 + d, g - 52 - k, "indigo"); rect(cx + 10 + d - (1 if k % 4 else 2), g - 53 - k, cx + 11 + d, g - 52 - k, "white" if k % 4 else "mist")
rect(cx + 10, g - 82, cx + 11, g - 76, "white"); rect(cx + 9, g - 81, cx + 12, g - 80, "white")
for yy, xs in ((-46, (9, 10, 11)), (-45, range(8, 13)), (-44, range(8, 13)), (-43, range(8, 13)), (-42, (9, 10, 11))): [px(cx + q, g + yy, "mist", "cream", 204) for q in xs]
px(cx + 10, g - 45, "night"); px(cx + 10, g - 44, "night"); px(cx + 11, g - 44, "night"); [rect(q, g - 36, q + 3, g - 28, "night") for q in (cx + 6, cx + 12)]; rect(cx + 8, g - 11, cx + 13, g - 1, "night", "amber", 204)
x = 4
while x < W:
    w_ = int(r.integers(15, 25))
    if 196 < x + w_ and x < 244: x = 244; continue
    if 252 < x + w_ and x < 326: x = 326; continue
    house(x, WL - 2, w_, int(r.integers(18, 29)), pick(["slate", "indigo", "slate"]), "indigo", "night", pick(["gable", "step", "side", "mansard"])); x += w_ + int(r.integers(0, 3))
x = 0
while x < W:
    w_ = int(r.integers(17, 27))
    if 206 < x + w_ and x < 330: x = 330; continue
    house(x, WL - 3, w_, int(r.integers(13, 21)), pick(["indigo", "night", "indigo", "plum"]), "night", "ink", pick(["gable", "step", "side", "gable"]), True); x += w_ + int(r.integers(0, 4))
for x, col in ((246, "red"), (262, "teal"), (306, "mauve"), (321, "red")): g = WL - 3; rect(x, g - 8, x + 13, g, "night"); rect(x + 1, g - 6, x + 12, g - 2, "plum", "cream", 202); [rect(x - 1 + q, g - 9 - q, x + 14 - q, g - 8 - q, "white" if q > 1 else col) for q in range(4)]
# the tree on the square
tx, g, HT = 292, WL - 3, 62; rect(tx - 2, g - 5, tx + 3, g, "plum")
for k in range(HT - 6):
    y = g - 5 - k; t = k / (HT - 6); tier = (k % 11) / 11; d = int((1 - t) * 20 * (1 - .34 * tier)) + (0 if t > .95 else 1)
    for q in range(-d, d + 1): px(tx + q, y, "white" if tier > .84 and q > -d * .5 and (q * 3 + k) % 5 < 4 else "teal" if q > d * .15 else "deep")
for k in range(96): t = r.random() ** 1.2; y = int(g - 8 - t * (HT - 14)); x = int(tx + r.uniform(-1, 1) * (1 - t) * 17); j = int(r.integers(5)); px(x, y, "deep", ("red", "amber", "aqua", "haze", "cream")[j], 250 + j % 4)
for q in range(4):
    y0 = g - 12 - q * 12; d = int((1 - (12 + q * 12) / HT) * 18)
    for x in range(-d, d + 1):
        if x % 2 == 0: px(tx + x, int(y0 + 3.6 * (1 - (x / max(1, d)) ** 2)), "mauve", "cream", 205)
for dx, dy in ((0, -4), (0, -3), (0, -2), (0, -1), (0, 0), (0, 1), (-1, -1), (1, -1), (-2, -1), (2, -1), (-3, -1), (3, -1), (-1, 0), (1, 0), (-1, 1), (1, 1), (-1, -2), (1, -2)): px(tx + dx, g - HT + dy, "amber", "cream", 205)
# the quay
for x in range(W):
    px(x, WL - 3, "white"); px(x, WL - 2, "white" if (x // 5) % 3 else "mist"); [px(x, y, "night" if (x + (y % 2) * 5) % 11 else "ink") for y in range(WL - 1, WL + 4)]
lamps = [x for x in range(14, W, 34) if abs(x - tx) > 18]
for x in lamps: rect(x, WL - 17, x + 1, WL - 3, "ink"); rect(x - 1, WL - 19, x + 2, WL - 17, "plum", "cream", 200); rect(x - 1, WL - 20, x + 2, WL - 19, "white")
for x, L, c, d in ((168, 28, "red", "plum"), (344, 26, "teal", "deep")):
    for k in range(6): rect(x + k // 2 + (1 if k > 2 else 0), WL + k, x + L - k, WL + 1 + k, "white" if k == 0 else c if k < 3 else d)
    rect(x + 8, WL - 6, x + 18, WL, "cream" if c == "teal" else "peach"); rect(x + 7, WL - 8, x + 19, WL - 6, "white"); [rect(q, WL - 4, q + 2, WL - 2, "night", "amber", 190) for q in (x + 10, x + 14)]; rect(x + 22, WL - 18, x + 23, WL, "ink"); px(x + 22, WL - 19, "red", "red", 251)
np.savez("wip/town.npz", base=base, glow=glow, gid=gid); json.dump({"smoke": [s for s in smoke if 130 < s[0] < 470], "lamps": lamps, "water": WL, "tree": [tx, g]}, open("tex/town.json", "w"))

# Up on the roofs of the town, nobody about but a cat. Across the river stands the bridge of the first place, and under
# its arch burns the same small fire. Two pictures of paint numbers (255 = nothing): far and near; plus what lives there.
import numpy as np, math, json, os; from pal import *
for d in ("wip", "tex", "shots"): os.makedirs(d, exist_ok=True)
W, H = 560, 307; r = np.random.default_rng(77)
class Sheet:
    def __init__(s): s.b = np.full((H, W), 255, np.uint8); s.g = np.full((H, W), 255, np.uint8); s.i = np.zeros((H, W), np.uint8)
    def px(s, x, y, c, g=None, i=0):
        x, y = int(x), int(y)
        if 0 <= x < W and 0 <= y < H: s.b[y, x] = IX[c]; s.g[y, x] = 255 if g is None else IX[g]; s.i[y, x] = i
    def rect(s, x0, y0, x1, y1, c, g=None, i=0): [s.px(x, y, c, g, i) for y in range(int(y0), int(y1)) for x in range(int(x0), int(x1))]
    def line(s, x0, y0, x1, y1, c, w_=1): n = int(max(abs(x1 - x0), abs(y1 - y0), 1)); [s.rect(round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n), round(x0 + (x1 - x0) * k / n) + w_, round(y0 + (y1 - y0) * k / n) + 1, c) for k in range(n + 1)]
    def pack(s): return np.dstack([s.b, s.g, s.i, np.zeros_like(s.i)])
pick = lambda l: l[int(r.integers(len(l)))]; nid = lambda: int(r.integers(1, 181)) if r.random() > .06 else int(r.integers(181, 200)); O = 24 # plate x + 24 = x here
F = Sheet()
# ---- hills over the river
def hill(y0, amp, seed, body, lit, trees, tc, to, step=1.0):
    q = np.random.default_rng(seed); ph = q.uniform(0, 7, 4); top = [int(y0 - amp * (.6 * math.sin(x * .011 * step + ph[0]) + .3 * math.sin(x * .027 * step + ph[1]) + .1 * math.sin(x * .08 * step + ph[2]))) for x in range(W)]
    for x in range(W): F.rect(x, top[x], x + 1, top[x] + 3, lit); [F.px(x, y, lit if y - top[x] < 9 and (x * 3 + (y - top[x]) * 5) % 11 < 9 - (y - top[x]) else body) for y in range(top[x] + 3, to)]
    x = 0
    while x < W:
        if q.random() < trees: h = int(q.integers(5, 11)); y = top[x] + int(q.integers(1, 11)); [F.rect(x - k // 2, y - h + k, x + k // 2 + 1, y - h + k + 1, tc) for k in range(h)]
        x += int(q.integers(2, 7))
    return top
hill(130, 12, 31, "peri", "haze", .7, "slate", 168); t2 = hill(147, 8, 8, "slate", "haze", .85, "indigo", 170, 1.5)
# ---- the river and the old bridge
for y in range(160, 190):
    for x in range(W): F.px(x, y, "indigo" if y > 163 else "slate")
for k in range(70): x, y = int(r.integers(W)), int(r.integers(163, 189)); F.rect(x, y, x + int(r.integers(3, 9)), y + 1, pick(["slate", "slate", "peri"]))
bx0, bx1, dk = 150 + O, 338 + O, 146
for x in range(bx0 - 34, bx1 + 60): c = dk + int(((x - (bx0 + bx1) / 2) / 110) ** 2 * 3); F.rect(x, c, x + 1, c + 2, "white"); F.rect(x, c + 2, x + 1, c + 4, "slate"); F.rect(x, c + 4, x + 1, 168 if bx0 - 8 < x < bx1 + 6 else 160, "indigo")
arches = [(170 + O, 19), (217 + O, 21), (267 + O, 21), (315 + O, 19)]
for n, (cx, hw) in enumerate(arches):
    for x in range(cx - hw, cx + hw + 1):
        e = math.sqrt(max(0, 1 - ((x - cx) / hw) ** 2)); y0 = int(169 - e * 15); [F.px(x, y, "night" if n == 0 else ("slate" if y < 162 else "indigo") if y < 166 else "indigo") for y in range(y0, 171)]; F.px(x, y0 - 1, "peri"); F.px(x, y0, "night" if n else "plum")
for cx, hw in arches: F.rect(cx + hw + 1, 152, cx + hw + 5, 172, "slate"); F.rect(cx + hw + 1, 151, cx + hw + 5, 152, "mist"); F.rect(cx + hw, 170, cx + hw + 6, 173, "night")
F.rect(158 + O, 168, 184 + O, 171, "white")
for x in range(bx0 - 20, bx1 + 40, 27): F.rect(x, dk - 9, x + 1, dk, "night"); F.rect(x - 1, dk - 11, x + 2, dk - 9, "plum", "cream", 200)
# ---- roofs between here and the water
# By day some walls are painted warm; after dusk each goes back to its blue, one group of houses after another (circuits 211 to 214).
day = np.random.default_rng(41); WARM = {"peach": "coral", "coral": "mauve", "mauve": "plum", "plum": "night"}
def house(x, g, w_, h, wall, side, off, kind, caps=("white", "pinkl"), warm=()):
    x, w_, h = int(x), int(w_), int(h); y0 = g - h; L, D = caps; sun = warm[int(day.integers(len(warm)))] if day.random() < .62 else None; dusk = int(day.integers(211, 215)); shutters = day.random() < .4
    lit, dim, on = (sun, WARM[sun], dusk) if sun else (wall, side, 0); night = (wall, on) if sun else (None, 0); F.rect(x, y0, x + w_, g, lit, *night); F.rect(x, y0, x + 3, g, dim, *((side, on) if sun else (None, 0)))
    if kind == "gable":
        t = w_ // 2 + 1
        for k in range(t): yy = y0 - 1 - k; F.rect(x + k, yy, x + w_ - k, yy + 1, lit, *night); F.rect(x + k - 2, yy, x + k + 1, yy + 1, D); F.rect(x + w_ - k - 1, yy, x + w_ - k + 2, yy + 1, L)
        if w_ > 14: F.rect(x + w_ // 2 - 1, y0 - t // 2 + 2, x + w_ // 2 + 2, y0 - t // 2 + 6, off, "cream", nid())
        top = y0 - t
    else:
        t = max(7, int(h * .5)); [F.rect(x - 2 + k // 2, y0 - 1 - k, x + w_ + 2 - k // 2, y0 - k, L if k > 1 else D) for k in range(t)]; [F.rect(q, y0 - 4 - (q % 3), q + 3, y0 - 3 - (q % 3), D) for q in range(x + 3, x + w_ - 4, 7)]; top = y0 - t
    if r.random() < .8: q = x + int(w_ * r.uniform(.2, .75)); F.rect(q, top - 5, q + 4, top + 5, side); F.rect(q, top - 7, q + 4, top - 5, L); smoke.append([q + 2, top - 8]) if r.random() < .55 else None
    cols = max(1, (w_ - 4) // 6); mx = (w_ - cols * 6 + 3) // 2
    for y in range(y0 + 4, g - 3, 8):
        [F.rect(x + mx + k * 6, y, x + mx + k * 6 + 3, y + 4, off, pick(["cream", "cream", "amber", "peach"]), nid()) for k in range(cols)]
        if shutters and h > 11: [F.rect(x + mx + k * 6 + q, y, x + mx + k * 6 + q + 1, y + 4, "teal", "deep", dusk) for k in range(cols) for q in (-1, 3) if x + 3 <= x + mx + k * 6 + q < x + w_]
smoke = []
for g, wide, hh, walls, side, seed, warm in ((197, (16, 27), (9, 17), ("slate", "indigo", "slate"), "indigo", 1, ("mauve", "coral", "peach")), (214, (20, 33), (12, 22), ("indigo", "plum", "indigo"), "night", 2, ("coral", "mauve", "peach", "mauve")), (240, (26, 40), (18, 28), ("plum", "night", "plum"), "ink", 3, ("mauve", "coral", "plum"))):
    x = -6 - seed * 5
    while x < W: w_ = int(r.integers(*wide)); house(x, g, w_, int(r.integers(*hh)), pick(walls), side, "ink" if seed == 3 else "night", pick(["gable", "side", "side", "gable"]), warm=warm); x += w_ + int(r.integers(-1, 3))
    F.rect(0, g, W, H, "night")
# ---- near: this roof
N = Sheet(); RY = 217; ridge = lambda x: RY + int(2.2 * math.sin(x * .045) + 1.2 * math.sin(x * .13 + 1)); X1 = 338 + O
for x in range(0, X1):
    y0 = ridge(x)
    for y in range(y0, H):
        row = (y - RY) // 6; col = (x + (row % 2) * 5) % 10; edge = (y - RY) % 6 == 5 or (col == 0 and (y - RY) % 6 > 1); h = math.sin((x // 10) * 12.9 + row * 78.2) * 43758.5; h -= math.floor(h); N.px(x, y, "plum" if edge else "coral" if h > .86 else "red" if h > .80 else "mauve")
    d = 6 + int(3.2 * math.sin(x * .09 + 2) + 2.4 * math.sin(x * .23)); N.px(x, y0 - 5, "haze"); N.rect(x, y0 - 4, x + 1, y0 + max(2, d), "white"); N.rect(x, y0 + max(2, d), x + 1, y0 + max(2, d) + 2, "aqua" if (x // 6) % 3 else "mist")
for k in range(15): # patches the wind has left
    cx, cy, a = int(r.integers(20, X1 - 24)), int(r.integers(RY + 17, H - 4)), int(r.integers(7, 20))
    for x in range(cx - a, cx + a): e = math.sqrt(max(0, 1 - ((x - cx) / a) ** 2)); t = int(cy - e * 3.4 + math.sin(x * .7)); b = int(cy + e * 2.6); N.rect(x, t, x + 1, b, "white"); N.px(x, b, "aqua")
# chimney
cx, cy0 = 92 + O, 166
for y in range(cy0, RY + 5):
    for x in range(cx, cx + 32): row = (y - cy0) // 5; col = (x + (row % 2) * 5) % 10; q = (y - cy0) % 5 == 4 or col == 0; side = x > cx + 23; h = math.sin((x // 10) * 3.1 + row * 7.7) * 999.7; h -= math.floor(h); N.px(x, y, ("mauve" if not side else "plum") if q else (("peach" if h > .8 else "coral") if not side else "mauve"))
N.rect(cx - 3, cy0 - 5, cx + 35, cy0, "mauve"); N.rect(cx - 3, cy0 - 1, cx + 35, cy0, "plum"); N.rect(cx + 24, cy0 - 5, cx + 35, cy0 - 1, "plum"); [N.rect(q, cy0 - 13, q + 8, cy0 - 5, "coral") or N.rect(q + 6, cy0 - 13, q + 8, cy0 - 5, "mauve") for q in (cx + 4, cx + 19)]
for x in range(cx - 4, cx + 36): t = int(3 + 1.6 * math.sin(x * .5) + math.sin(x * .21)); inside = cx + 4 <= x < cx + 12 or cx + 19 <= x < cx + 27; N.rect(x, cy0 - 5 - t + (0 if not inside else 99), x + 1, cy0 - 4 + (x % 5 == 0), "white")
for q in (cx + 4, cx + 19): N.rect(q - 1, cy0 - 15, q + 9, cy0 - 13, "white"); N.rect(q - 1, cy0 - 13, q + 1, cy0 - 12, "aqua")
for x in range(cx - 2, cx + 34, 4): N.rect(x, cy0, x + 1, cy0 + 1 + (x * 7) % 4, "aqua")
# attic window
ax, ay = 212 + O, 224
for k in range(20): N.rect(ax + 19 - k, ay - 15 + k * .8, ax + 21 + k, ay - 14 + k * .8, "plum"); N.rect(ax + 17 - k, ay - 18 + k * .8, ax + 21 - k, ay - 14 + k * .8, "white"); N.rect(ax + 19 + k, ay - 18 + k * .8, ax + 23 + k, ay - 14 + k * .8, "white"); N.px(ax + 21 + k, ay - 13 + k * .8, "aqua")
N.rect(ax + 2, ay, ax + 38, H, "plum"); N.rect(ax + 5, ay + 2, ax + 35, ay + 27, "mauve"); N.rect(ax + 7, ay + 4, ax + 33, ay + 25, "night", "cream", 183); N.rect(ax + 7, ay + 4, ax + 33, ay + 7, "indigo", "amber", 183); N.rect(ax + 19, ay + 4, ax + 21, ay + 25, "mauve"); N.rect(ax + 7, ay + 13, ax + 33, ay + 14, "mauve")
for k in range(13): N.rect(ax + 27 - k // 3 - (k % 4) // 2, ay + 11 + k, ax + 28 + k // 3 + (k % 4) // 2, ay + 12 + k, "teal"); N.px(ax + 27 + ((k * 5) % 3) - 1, ay + 12 + k, "teal", ("red", "amber", "aqua")[k % 3], 250 + k % 4) if k % 2 else None
N.px(ax + 27, ay + 10, "cream"); N.rect(ax + 9, ay + 21, ax + 17, ay + 25, "plum"); N.rect(ax + 10, ay + 18, ax + 13, ay + 21, "red"); N.rect(ax + 13, ay + 19, ax + 16, ay + 21, "teal"); N.rect(ax + 4, ay + 26, ax + 36, ay + 30, "white"); N.rect(ax + 4, ay + 30, ax + 36, ay + 31, "aqua")
# aerial with a star tied to it
mx = 284 + O; N.rect(mx, 150, mx + 2, ridge(mx), "ink"); [N.rect(mx - q, y, mx + q + 2, y + 1, "ink") or N.rect(mx - q, y - 1, mx + q + 2, y, "white") for y, q in ((158, 12), (166, 9), (174, 6))]; [N.px(mx + dx, 146 + dy, "amber", "cream", 201) for dx, dy in ((0, -4), (1, -4), (0, -3), (1, -3), (-4, -1), (-3, -1), (-2, -1), (-1, -2), (2, -2), (3, -1), (4, -1), (5, -1), (-2, 0), (3, 0), (-1, 0), (2, 0), (-1, 1), (2, 1), (-2, 2), (3, 2), (-3, 3), (4, 3), (0, -2), (1, -2), (0, -1), (1, -1), (0, 0), (1, 0), (-1, -1), (2, -1))]
wire = []
def cable(x0, y0, x1, y1, sag):
    n = abs(x1 - x0)
    for k in range(n + 1): t = k / n; wire.append((x0 + (1 if x1 > x0 else -1) * k, round(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t))))
cable(cx + 32, cy0 - 3, mx, 160, 17); cable(mx + 1, 160, 372 + O, 152, 10); BULB = ("red", "amber", "aqua", "haze"); DIM = ("plum", "mauve", "deep", "indigo")
for k, (x, y) in enumerate(wire):
    N.px(x, y, "ink")
    if k % 13 == 6: j = (k // 13) % 4; [N.px(x + dx, y + dy, DIM[j], BULB[j], 250 + j) for dx, dy in ((0, 1), (-1, 2), (0, 2), (1, 2), (-1, 3), (0, 3), (1, 3), (0, 4))]
# the next house: parapet, water tank, a stair door with a lamp
PX, PY = X1 - 6, 204; N.rect(PX, PY, W, H, "plum")
for y in range(PY + 6, H):
    for x in range(PX, W): row = (y - PY) // 6; col = (x + (row % 2) * 7) % 14; h = math.sin((x // 14) * 5.3 + row * 9.1) * 437.5; h -= math.floor(h); N.px(x, y, "night" if ((y - PY) % 6 == 5 or col == 0) and h > .45 else "mauve" if h > .93 else "plum")
N.rect(PX - 3, PY, W, PY + 6, "mauve"); N.rect(PX - 3, PY + 5, W, PY + 6, "night")
for x in range(PX - 4, W): t = int(5 + 1.8 * math.sin(x * .12) + 1.2 * math.sin(x * .31)); N.px(x, PY - t - 1, "haze"); N.rect(x, PY - t, x + 1, PY + 1, "white"); N.px(x, PY + 1, "aqua" if (x // 5) % 3 else "mist")
tx, ty, tw, th = 356 + O, 142, 46, 38
for q in (tx + 3, tx + tw - 7): N.rect(q, ty + th, q + 4, PY - 3, "ink"); N.rect(q + 3, ty + th, q + 4, PY - 3, "indigo")
N.line(tx + 5, ty + th + 2, tx + tw - 6, PY - 6, "ink", 2); N.line(tx + tw - 6, ty + th + 2, tx + 5, PY - 6, "ink", 2); N.rect(tx - 2, ty + th, tx + tw + 2, ty + th + 3, "ink")
for x in range(tx, tx + tw): t = (x - tx) / tw; c = "mauve" if t < .22 else "coral" if t < .55 else "mauve" if t < .84 else "plum"; N.rect(x, ty, x + 1, ty + th, "plum" if (x - tx) % 6 == 5 else c)
for y in (ty + 8, ty + 20, ty + 32): N.rect(tx, y, tx + tw, y + 1, "ink"); N.rect(tx + 10, y - 1, tx + 22, y, "peach")
for k in range(15): a = int((1 - k / 15) * (tw / 2 + 3)); N.rect(tx + tw // 2 - a, ty - k, tx + tw // 2 + a, ty - k + 1, "white" if k > 0 else "aqua"); N.rect(tx + tw // 2 - a, ty - k, tx + tw // 2 - a + max(1, a // 3), ty - k + 1, "mist") if k > 1 else None
N.rect(tx + tw // 2 - 1, ty - 19, tx + tw // 2 + 1, ty - 14, "ink"); [N.rect(tx + tw - 3 + q, ty + 4, tx + tw - 2 + q, PY - 4, "ink") for q in (0, 5)]; [N.rect(tx + tw - 3, y, tx + tw + 3, y + 1, "ink") for y in range(ty + 7, PY - 5, 5)]
dx, dy = 414 + O, 162; N.rect(dx, dy, W, PY - 3, "mauve"); N.rect(dx, dy, dx + 3, PY - 3, "coral"); N.rect(dx + 9, dy + 12, dx + 27, PY - 3, "night"); N.rect(dx + 11, dy + 14, dx + 25, PY - 3, "deep"); N.rect(dx + 14, dy + 17, dx + 22, dy + 24, "night", "amber", 185); N.rect(dx + 22, dy + 29, dx + 24, dy + 31, "cream"); N.rect(dx + 15, dy + 6, dx + 21, dy + 9, "mist", "cream", 200)
for x in range(dx - 3, W): t = int(6 + 1.5 * math.sin(x * .2) + math.sin(x * .47)); N.rect(x, dy - t, x + 1, dy + 1, "white"); N.px(x, dy + 1, "aqua" if (x // 4) % 3 else "mist")
np.savez("wip/roof.npz", far=F.pack(), near=N.pack()); json.dump(dict(smoke=[s for s in smoke if 90 < s[0] < 470][:16], pots=[[cx + 8, cy0 - 15], [cx + 23, cy0 - 15]], fire=[169, 167], deck=dk, cat=[166, ridge(170 + O) - 17], walk=[int(min(max(ridge(x) - 4, RY + 6 - max(0, abs(x - 132) - 22) * .8), 206 + abs(x - 256.5) * .8 if abs(x - 256.5) < 21 else 999)) for x in range(W)]), open("tex/roof.json", "w"))
if __name__ == "__main__":
    from PIL import Image; C = np.array(RGB + [(255, 0, 255)] * (256 - len(RGB)), np.uint8); im = np.zeros((H, W), np.uint8); yy = np.mgrid[:H, :W][0]; im[:] = np.array([IX[k] for k in ("sky2", "peri", "pinkd", "pinkm")])[np.clip((yy - 78) / 60 * 4, 0, 3).astype(int)]
    for s in (F, N): on = (s.g < 255) & ((s.i == 0) | (s.i % 100 > 30)); v = np.where(on, s.g, s.b); im = np.where(v < 255, v, im)
    Image.fromarray(C[im][72:256, 24 + 64:24 + 448]).resize((1920, 920), Image.NEAREST).save("shots/roof.png")

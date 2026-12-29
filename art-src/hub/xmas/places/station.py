# The railway station: a glazed iron hall seen along the platform, painted through one perspective. Metres: X to the right of the eye,
# Y up from the platform, Z ahead of the eye. Everything that belongs to the hall is projected by at(); see ../PLACES.md for circuits.
import sys, os, json, math, numpy as np; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE)); os.chdir(os.path.dirname(HERE))
from kit import *
F, VX, VY, EYE = 320, 345, 160, 3.2
END, BAY = 57.0, 7.5                    # the hall ends here; distance between two iron ribs
WALL, EAVES, RISE = 12.5, 6.2, 6.0      # half width of the hall, height of its walls, height of the vault over them
EDGE, RAIL, TRACK = -7.7, -.3, -9.5     # platform edge, height of the rails, middle of the track
POSTS = [18.5 + BAY * k for k in range(6)]; POST_X, POST_TOP, ARM = -6.6, 5.2, .95
DUSK = (211, 212)                       # local circuits: snow on the glass turns dark in two steps
FEET, STOVE = 213, 0                    # footprints in the drift; the waiting room is always warm and lit
LAMP0, KEEP, NIGHT = 220, 202, 200
yy, xx = np.mgrid[:H, :W]; px, py = xx + .5 - VX, yy + .5 - VY
at = lambda X, Y, Z: (VX + X * F / Z, VY + (EYE - Y) * F / Z)
quad = lambda s, pts: s.poly([at(*p) for p in pts])
def rows(s, x, y, art): s.stamp(int(x), int(y), letters(art))

# ---- far away: the snowy valley, seen through the open end and the open side
hills = Sheet()
def ridge(y0, amp, seed, body, light, to=H, firs=0, fir="indigo", tall=(5, 10)):
    top = y0 + wobble(W, seed, amp, 46) + wobble(W, seed + 9, amp * .3, 17); q = np.random.default_rng(seed); m = yy >= top[None, :]
    hills.put(m & (yy < to), body); hills.put(m & (yy < top[None, :] + 3), light); hills.put(m & (yy >= top[None, :] + 3) & (yy < top[None, :] + 8) & checker(), light); x = 2
    while x < W and firs:
        if q.random() < firs:
            h = int(q.integers(*tall)); y = int(top[x]) + int(q.integers(1, 7))
            for k in range(h): hills.rect(x - k // 3, y - h + k, x + k // 3 + 1, y - h + k + 1, fir)
        x += int(q.integers(3, 9))
ridge(128, 13, 4, "haze", "mist", firs=0); ridge(143, 7, 12, "peri", "mist", firs=.55, fir="slate")
hills.put(yy >= 158, "white")
for x, y, h, wall, n in ((120, 170, 9, "coral", 11), (136, 168, 8, "mauve", 12), (165, 166, 8, "red", 13), (186, 165, 7, "mauve", 14), (207, 163, 6, "coral", 15), (288, 163, 6, "mauve", 16)):
    w = int(h * 1.5); hills.rect(x, y - h, x + w, y, wall)
    for k in range(w // 2 + 1): hills.rect(x - 1 + k, y - h - k, x + w + 1 - k, y - h - k + 1, "white" if k else "mist")
    hills.window(x + 2, y - h + 2, 2, 3, "night", "cream", n); hills.window(x + w - 5, y - h + 2, 2, 3, "night", "amber", n + 20)
for x, y, h, seed in ((98, 186, 40, 1), (112, 190, 30, 2), (152, 182, 30, 3), (174, 176, 22, 4), (222, 172, 18, 5), (236, 170, 14, 6), (268, 167, 12, 7), (60, 190, 46, 8), (30, 192, 40, 9), (276, 166, 10, 10), (362, 165, 12, 12)): hills.fir(x, y, h, dark="deep", light="teal", seed=seed)
for k in range(26): q = np.random.default_rng(k); x, y = int(q.integers(60, 300)), int(q.integers(170, 212)); hills.rect(x, y, x + int(q.integers(4, 15)), y + 1, "mist")

# ---- the hall
hall = Sheet(); dark = lambda m, day, night, part=0: hall.put(m, day, night, DUSK[part])
# the track beyond the hall
hall.put(quad(hall, [(TRACK - 1.5, RAIL, END), (TRACK - 1.5, RAIL, 700), (TRACK + 1.5, RAIL, 700), (TRACK + 1.5, RAIL, END)]), "peri")
for d in (-.72, .72): a, b = at(TRACK + d, RAIL, END), at(TRACK + d, RAIL, 500); hall.line(a[0], a[1], b[0], b[1], "night")
hall.put(quad(hall, [(EDGE, 0, END), (EDGE, 0, END + 9), (1.6, 0, END + 9), (1.6, 0, END)]), "mist")
mast = [round(v) for v in at(-4.4, 0, 60)]; hall.rect(mast[0], 143, mast[0] + 1, mast[1], "ink"); hall.rect(mast[0] - 1, mast[1] - 1, mast[0] + 2, mast[1] + 1, "ink")
# vault: where each line of sight meets it
def vault():
    A, B, h0 = WALL, RISE, EAVES - EYE; u, v = px / F, -py / F
    a = (u / A) ** 2 + (v / B) ** 2; b = -2 * v * h0 / B ** 2; c = (h0 / B) ** 2 - 1; Z = (-b + np.sqrt(b * b - 4 * a * c)) / (2 * a); Y = v * Z; angle = np.arctan2((Y - h0) / B, u * Z / A); return Z, Y - h0, angle
VZ, over, angle = vault(); roof = (over >= 0) & (VZ < END) & (py < 0); gable = (over >= 0) & (VZ >= END) & (py < 0)
bay = (END - VZ) / BAY; strip = angle / math.pi * 14; row, col = np.floor(bay).astype(int), np.floor(strip).astype(int); R = np.random.default_rng(5); lot = R.random((60, 20)); cell = lot[row % 60, col % 20]
clear = (cell < .42) & (col >= 3) & (col <= 10) & (row < 9)
rough = (np.sin(xx * .7 + col * 2) + np.sin(xx * .31 + yy * .2)) * .05
snowy = roof & ~(clear & ((bay % 1) > .16 + rough) & ((bay % 1) < .9 + rough))
near_ = row >= 3 # the glass over our heads goes dark first
for n, m in enumerate((snowy & near_, snowy & ~near_)): dark(m, "mist", "indigo", n); dark(m & (cell > .72), "haze", "night", n)
def edges(field): return (field != np.roll(field, 1, 1)) | (field != np.roll(field, 1, 0))
hall.put(roof & edges(col) & (py < 0), "slate"); hall.put(roof & ((bay % 1) < .035), "indigo"); hall.put(roof & ((bay % 1) < .10) & ((bay % 1) > .035), "night"); hall.put(roof & edges(row), "night")
# the gable: a fan of iron over the open end, with the clock in the middle
gx, gy = VX, at(0, EAVES - .7, END)[1]; s9 = F / END; fan = np.degrees(np.arctan2(-(yy + .5 - gy), px)); far = np.hypot(px / (WALL * s9), (yy + .5 - gy) / (RISE * s9 + 4))
spoke = gable & (np.abs(((fan + 7.5) % 15) - 7.5) * np.hypot(px, yy + .5 - gy) / 57.3 < .52) & (yy < gy); hall.put(spoke, "indigo"); hall.put(gable & (np.abs(far - .70) < .02) & (yy < gy), "indigo")
rim = gable & (VZ < END + 3.2); hall.put(rim, "night"); hall.rect(VX - WALL * s9, gy - 1, VX + WALL * s9 + 1, gy + 2, "night"); hall.rect(VX - WALL * s9, gy - 2, VX + WALL * s9 + 1, gy - 1, "indigo")
cx, cy, cr = VX, 131, 12
for r_, c, l in ((cr + 1.6, "ink", None), (cr + .2, "indigo", None), (cr - .9, "white", "cream")): hall.put(hall.disc(cx, cy, r_), c, l, NIGHT if l else 0)
for k in range(12): e = k * math.pi / 6; x, y = cx + (cr - 2.6) * math.cos(e) - .5, cy + (cr - 2.6) * math.sin(e) - .5; hall.rect(round(x), round(y), round(x) + 1, round(y) + 1, "slate" if k % 3 else "ink", "plum" if k % 3 else "ink", NIGHT)
for n, ink in ((0, "amber"), (1, "cream"), (2, "amber")): # small lights along the last iron ribs
    Z = END - BAY * n; k = F / Z
    for q in range(1, 30 + n * 6): e = math.pi * q / (30 + n * 6); hall.px(round(VX + WALL * k * math.cos(e)), round(VY - (EAVES - EYE) * k - RISE * k * math.sin(e)) + 1 + (n > 0), "slate", ink, 240 + (q * 3 + n) % 8)
# side walls: a low parapet, iron columns, the open air between them
def side(sign):
    s = np.maximum(px * sign, .01) / WALL; Z = F / s; Y = EYE - py / s; wall = (px * sign > 0) & (Z < END) & (Y < EAVES + .02) & (Y > RAIL); b = (END - Z) / BAY % 1; d = np.abs(b - .5) * BAY
    column = wall & (d > BAY / 2 - .24); arch = wall & (Y > 4.1 + 1.6 * np.sqrt(np.clip(1 - (d / 3.55) ** 2, 0, 1))); hall.put(arch, "night"); hall.put(arch & (Y > EAVES - .28), "indigo"); hall.put(column, "night"); hall.put(column & (b < .5) & (b > .012), "indigo")
    low = wall & (Y < .75); hall.bricks(low & (Y < .75), wide=12, high=5, wall="mauve", joint="plum", picks=("coral",), share=.1, seed=3, holes=.6); hall.put(wall & (Y < 1.02 + .1 * np.sin(Z * 2.1)) & (Y > .66 + .07 * np.sin(Z * 3.3)), "white"); return wall
side(-1); side(1)
# floor
s = np.maximum(py, .01) / EYE; FZ, FX = F / s, px / s; floor = (py > 0) & (FX > EDGE) & (FZ < END + 1); slab = np.floor(FZ / 2.4).astype(int); lane = np.floor((FX + EDGE) / 2.0 + (slab % 2) * .5).astype(int)
hall.put(floor, "slate"); pick = np.random.default_rng(8).random((60, 60)); hall.put(floor & (pick[slab % 60, lane % 60] < .16), "peri"); hall.put(floor & (FZ < 40) & (edges(slab) | edges(lane)), "indigo")
s = np.maximum(py, .01) / (EYE - RAIL); TZ, TX = F / s, px / s; bed = (py > 0) & (TX > -WALL) & ~floor & (TZ < END) & (px / np.maximum(py, .01) * EYE <= EDGE)
hall.put(bed, "indigo"); hall.put(bed & (TZ % 1.15 < .42) & (np.abs(TX - TRACK) < 1.35), "night")
hall.put(bed & (TX < -11.75 + .35 * np.sin(TZ * .9) + .2 * np.sin(TZ * 2.3)), "white"); hall.put(bed & (TX < -11.5 + .35 * np.sin(TZ * .9) + .2 * np.sin(TZ * 2.3)) & (TX >= -11.75 + .35 * np.sin(TZ * .9) + .2 * np.sin(TZ * 2.3)), "mist")
for d in (-.72, .72): hall.put(bed & (np.abs(TX - TRACK - d) < .075) | bed & (np.abs(TX - TRACK - d) * F / TZ < .6), "mist"); hall.put(bed & (TX - TRACK - d < .2) & (TX - TRACK - d >= .075), "ink")
hall.put(floor & (FX < EDGE + .5), "mist"); hall.put(floor & (FX < EDGE + .62) & (FX >= EDGE + .5), "indigo")
hall.put((py > 0) & (px / np.maximum(py, .01) * EYE > EDGE - .12) & (px / np.maximum(py, .01) * EYE <= EDGE) & (FZ < END), "ink")
# snow the wind has carried in: from the open end and over the track to the edge of the platform
drift1 = floor & (FZ > 44 + 3 * np.sin(FX * .9) + 1.5 * np.sin(FX * 2.3)); hall.put(drift1, "mist"); hall.put(floor & (FZ > 47 + 3 * np.sin(FX * .9) + 1.5 * np.sin(FX * 2.3)), "white")
def drift(cx, cz, rx, rz, seed): e = ((FX - cx) / rx) ** 2 + ((FZ - cz) / rz) ** 2 + .16 * np.sin(FX * 2.1 + seed) + .13 * np.sin(FZ * 3 + seed); hall.put(floor & (e < 1.12) & (FX > EDGE + .1), "mist"); m = floor & (e < .9) & (FX > EDGE + .1); hall.put(m, "white"); return m
near = drift(-7.4, 13.3, 2.6, 1.7, 1); drift(-7.6, 29.5, 1.3, 2.2, 4)
for k in range(7): # footprints over the drift
    x, y = at(-7.0 + k * .36, 0, 12.6 + (k % 2) * .5 + k * .1); hall.rect(x, y, x + 3, y + 1, "white", "peri", FEET); hall.rect(x + 1, y + 1, x + 3, y + 2, "white", "haze", FEET)
# light on the floor
def pool(cx, cz, rx, rz, circuit, sheet=hall, X=FX, Z=FZ, on=floor):
    e = ((X - cx) / rx) ** 2 + ((Z - cz) / rz) ** 2; m = on & (e < 1); sheet.glow(m, circuit, e < .5); hot = on & (e < .16) & (sheet.b != IX["indigo"]); sheet.g[hot] = IX["cream"]; sheet.i[hot] = circuit
for n, Z in enumerate(POSTS): pool(POST_X + .7, Z - .2, 3.0, 2.9, LAMP0 + n)

# ---- iron posts with hanging lamps, and what stands between them
posts = Sheet(); lamps = []
for n, Z in reversed(list(enumerate(POSTS))):
    k = F / Z; x, y0 = at(POST_X, 0, Z); top = at(0, POST_TOP, Z)[1]; w = max(1, round(.34 * k)); x = round(x - w / 2); y0 = round(y0); top = round(top); a = ARM * k; ya = round(at(0, 4.85, Z)[1])
    posts.rect(x, top, x + w, y0, "ink" if n < 3 else "night"); posts.rect(x, top, x + max(1, w // 3), y0, "indigo" if n < 3 else "slate") if w > 2 else None
    if w > 2: b = max(2, round(.5 * k)); posts.rect(x - w // 2, y0 - b, x + w + w // 2, y0, "ink"); posts.rect(x - w // 2, y0 - b, x + w // 2, y0 - b + 1, "slate"); posts.rect(x - 1, round(at(0, 1.5, Z)[1]), x + w + 1, round(at(0, 1.5, Z)[1]) + 2, "ink")
    c = x + w / 2; posts.rect(round(c - a), ya, round(c + a) + 1, ya + (2 if k > 15 else 1), "ink" if n < 3 else "night")
    if k > 9:
        for sg in (-1, 1): posts.line(c + sg * a * .62 - (sg < 0), ya, c + sg * w * .5 - (sg < 0), ya + a * .55, "ink")
        posts.rect(c - 1, top - max(2, k * .2), c + 1, top, "ink"); posts.rect(c - 2, top - 1, c + 2, top, "ink")
    lamps.append([round(c - a), round(c + a), ya + 1, k])
lamps = lamps[::-1]
# a wreath on the first post
def wreath(sheet, cx, cy, r, bow="red", seed=1):
    e = np.hypot(xx + .5 - cx, yy + .5 - cy); q = np.random.default_rng(seed); ring = (e < r) & (e > r * .48); sheet.put(ring, "teal"); sheet.put(ring & ((xx + yy > cx + cy + 1)), "deep")
    for k in range(int(r * 1.6)): a = q.uniform(0, 6.28); sheet.px(cx + math.cos(a) * r * .74, cy + math.sin(a) * r * .74, "red" if k % 2 else "amber")
    rows(sheet, cx - 3, cy + r * .55, ["rr.rr", ".rrr.", "rr.rr"]) if r > 5 else sheet.rect(cx - 1, cy + r * .6, cx + 1, cy + r * .6 + 2, bow)
x0, _ = at(POST_X, 0, POSTS[0]); wreath(posts, x0, 172, 7)
# bulbs hanging from post to post
for n in range(len(POSTS) - 1):
    for k in range(0, 41):
        f = k / 40; Z = POSTS[n] + (POSTS[n + 1] - POSTS[n]) * f; x, y = at(POST_X, 4.75 - 1.5 * 4 * f * (1 - f) * .55, Z); posts.px(x, y, "ink")
    m = [7, 5, 3, 2, 2][n]
    for k in range(m): f = (k + .5) / m; Z = POSTS[n] + (POSTS[n + 1] - POSTS[n]) * f; x, y = at(POST_X, 4.75 - 3.3 * f * (1 - f), Z); posts.rect(x, y + 1, x + (2 if n < 1 else 1), y + (3 if n < 2 else 2), ["red", "teal", "mauve", "plum"][(k + n) % 4], ["amber", "aqua", "coral", "cream"][(k + n) % 4], 250 + (k + n) % 4)
# the bench under the first lamp
bx, by = 238, 221
for x in (bx + 2, bx + 17, bx + 32): posts.rect(x, by - 8, x + 2, by, "ink")
posts.rect(bx, by - 18, bx + 36, by - 15, "coral"); posts.rect(bx, by - 13, bx + 36, by - 10, "coral"); posts.rect(bx, by - 18, bx + 36, by - 17, "peach"); posts.rect(bx, by - 13, bx + 36, by - 12, "peach"); posts.rect(bx - 1, by - 8, bx + 37, by - 6, "coral"); posts.rect(bx - 1, by - 6, bx + 37, by - 5, "plum")
for x in (bx + 3, bx + 32): posts.rect(x, by - 19, x + 1, by - 8, "ink")
posts.glow((yy > by - 20) & (yy < by) & (xx >= bx - 1) & (xx < bx + 38), LAMP0)

# ---- the waiting room and the kiosk, on the right
room = Sheet(); G, T = 224, 140; X0 = 377; back = 1.6
front = (xx >= X0) & (yy >= T) & (yy < G)
flank = quad(room, [(back, 0, 16), (back, 4.2, 16), (back, 4.2, END), (back, 0, END)]) & (xx < X0)
room.bricks(front, wide=12, high=6, wall="mauve", joint="plum", picks=("coral", "coral"), share=.12, seed=6, holes=.55); room.put(front & (yy >= 211), "plum"); room.put(front & (yy == 210), "peach")
room.put(flank, "plum"); wz = F * back / np.maximum(px, .5); wy = EYE - py * wz / F
for z0, z1, y0, y1, lit in ((17.5, 19.5, 1.0, 2.9, "cream"), (21.5, 24.5, 1.0, 2.9, "cream"), (28, 31.5, 0, 2.7, "amber"), (37, 45, 1, 2.8, "cream")): room.put(flank & (wz > z0) & (wz < z1) & (wy > y0) & (wy < y1), "night", lit, 181)
room.rect(X0 - 2, T - 3, W, T, "peach"); room.rect(X0 - 2, T, W, T + 2, "coral"); room.put(quad(room, [(back - .1, 4.2, 16), (back - .1, 4.35, 16), (back - .1, 4.35, END), (back - .1, 4.2, END)]) & (xx < X0), "coral"); room.rect(X0, T, X0 + 3, G, "plum"); room.rect(X0 + 1, T + 2, X0 + 2, G, "coral")
# kiosk
kx0, kx1 = 384, 421
room.rect(kx0, 170, kx1, G, "deep"); room.rect(kx0 + 2, 171, kx1 - 2, 197, "night", "cream", KEEP)
for y, ink, lit in ((178, "indigo", "coral"), (186, "indigo", "coral")): room.rect(kx0 + 20, y, kx1 - 3, y + 1, ink, lit, KEEP)
for x, y, h, c, l in ((406, 178, 4, "plum", "red"), (410, 178, 5, "slate", "teal"), (414, 178, 3, "plum", "mauve"), (406, 186, 4, "slate", "coral"), (411, 186, 5, "plum", "red"), (415, 186, 4, "slate", "aqua")): room.rect(x, y - h, x + 3, y, c, l, KEEP)
room.rect(kx0 - 2, 197, kx1 + 2, 200, "peach"); room.rect(kx0 - 2, 199, kx1 + 2, 200, "mauve")
for x in range(kx0 + 2, kx1 - 3, 8): room.rect(x, 203, x + 6, 220, "teal"); room.rect(x, 203, x + 1, 220, "aqua"); room.rect(x, 203, x + 6, 204, "aqua")
room.rect(kx0, 221, kx1, G, "ink")
for x in range(kx0 - 5, kx1 + 5): # awning
    n = (x - kx0 + 5) // 5; e = (x - kx0 + 5) % 5; c = "red" if n % 2 == 0 else "white"; room.rect(x, 160 + (1 if x in (kx0 - 5, kx1 + 4) else 0), x + 1, 171, c); room.rect(x, 171, x + 1, 173 + (1 if 0 < e < 4 else 0), c); room.rect(x, 170, x + 1, 171, "plum" if c == "red" else "haze")
room.rect(kx0 - 4, 159, kx1 + 4, 160, "white")
goods = [(388, ["rr", "rr"]), (392, [".a.", "aaa"]), (396, ["cc", "oo"])]
for x, a in goods: rows(room, x, 195, a)
# the window of the waiting room with its stove
wx0, wx1, wy0, wy1 = 436, 478, 158, 196
room.rect(wx0 - 3, wy0 - 3, wx1 + 3, wy1 + 3, "cream"); room.rect(wx0 - 3, wy1 + 2, wx1 + 3, wy1 + 4, "peach"); room.rect(wx0 - 1, wy0 - 1, wx1 + 1, wy1 + 1, "plum")
room.rect(wx0, wy0, wx1, wy1, "plum", "peach", STOVE); room.rect(wx0, 184, wx1, wy1, "night", "coral", STOVE)
room.rect(wx0, wy0, wx0 + 5, 190, "red"); room.rect(wx1 - 5, wy0, wx1, 190, "red"); room.rect(wx0 + 5, wy0, wx0 + 7, 172, "red"); room.rect(wx1 - 7, wy0, wx1 - 5, 172, "red"); room.rect(wx0 + 3, wy0, wx0 + 4, 190, "plum"); room.rect(wx1 - 3, wy0, wx1 - 2, 190, "plum")
room.rect(462, wy0, 464, 172, "ink"); room.rect(457, 172, 469, 175, "ink"); room.rect(458, 175, 468, 190, "ink"); room.rect(457, 190, 459, 193, "ink"); room.rect(467, 190, 469, 193, "ink"); room.rect(460, 179, 466, 185, "night", "amber", 254); room.rect(461, 180, 465, 184, "red", "red", STOVE); room.rect(462, 181, 464, 183, "amber")
rows(room, 458, 167, ["..tt..", ".tttt.", "ttttt.", ".tttt."])
wreath(room, 429, 184, 5, seed=3)
# door, picture, letter box: seen on wider screens
room.rect(488, 158, 512, G - 1, "plum"); room.rect(490, 160, 510, G - 1, "teal"); room.rect(494, 166, 506, 184, "night", "cream", STOVE); room.rect(499, 166, 501, 184, "teal"); room.rect(493, 190, 507, 216, "deep"); room.rect(505, 196, 508, 198, "amber"); wreath(room, 500, 176, 6, seed=5); room.rect(484, 221, 516, G, "peri")
room.rect(526, 164, 550, 196, "cream"); room.rect(528, 166, 548, 194, "sky3"); room.put((xx >= 528) & (xx < 548) & (yy < 194) & (yy > 182 - 6 * np.sin((xx - 526) * .16)), "white"); room.rect(532, 186, 546, 190, "red")
# garland and bulbs along the cornice
for x in range(X0, W):
    y = T + 4 + round(5 * abs(math.sin((x - X0) / 26 * math.pi))); room.rect(x, y, x + 1, y + 2 + (x * 7) % 2, "teal" if (x * 5) % 3 else "deep")
    if (x - X0) % 7 == 3: n = (x - X0) // 7; room.rect(x, y + 2, x + 2, y + 4, ["red", "amber", "slate", "mauve"][n % 4], ["coral", "cream", "aqua", "amber"][n % 4], 240 + n % 8)
# warm light on this wall: from the awning, from the window, on the floor before them
e1 = ((xx - 402) / 30) ** 2 + ((yy - 188) / 38) ** 2; bright = np.isin(room.b, [IX[c] for c in ("teal", "aqua", "deep", "red", "white", "haze", "cream", "peach")]); room.glow(front & (e1 < 1) & ~bright, KEEP); room.glow(front & (yy > 197) & (yy < 207) & (xx >= kx0) & (xx < kx1), KEEP)
e2 = ((xx - 457) / 36) ** 2 + ((yy - 178) / 33) ** 2; room.glow(front & (e2 < 1) & ~bright & ~((xx >= wx0 - 1) & (xx <= wx1) & (yy >= wy0 - 1) & (yy <= wy1)), STOVE)
for (a, b, c) in ((kx0 + 1, kx1 - 1, KEEP), (wx0, wx1, STOVE)): m = hall.poly([(a, G), (b, G), (b + 10, G + 21), (a - 12, G + 21)]) & floor; hall.glow(m, c, hall.poly([(a, G), (b, G), (b + 3, G + 12), (a - 4, G + 12)]))

# ---- close to the eye: the luggage trolley
def trolley(sh, x, y):
    for cx in (x + 9, x + 41):
        sh.put(sh.disc(cx, y - 6, 6.5), "ink"); sh.put(sh.disc(cx, y - 6, 4.3), None); [sh.line(cx - 4 * math.cos(a), y - 6 - 4 * math.sin(a), cx + 4 * math.cos(a), y - 6 + 4 * math.sin(a), "ink") for a in (0, 1.05, 2.1)]; sh.put(sh.disc(cx, y - 6, 1.5), "amber")
    sh.rect(x, y - 15, x + 51, y - 12, "coral"); sh.rect(x, y - 15, x + 51, y - 14, "peach"); sh.rect(x, y - 12, x + 51, y - 11, "plum"); sh.line(x + 50, y - 14, x + 60, y - 30, "ink", 2); sh.rect(x + 57, y - 32, x + 64, y - 30, "ink")
    sh.rect(x + 2, y - 29, x + 25, y - 15, "mauve"); sh.rect(x + 2, y - 29, x + 25, y - 27, "coral"); sh.rect(x + 2, y - 24, x + 25, y - 23, "plum"); [sh.rect(q, y - 29, q + 2, y - 15, "amber") for q in (x + 6, x + 19)]; sh.rect(x + 12, y - 25, x + 15, y - 22, "cream") # trunk
    sh.rect(x + 27, y - 25, x + 45, y - 15, "teal"); sh.rect(x + 27, y - 25, x + 45, y - 24, "aqua"); sh.rect(x + 33, y - 28, x + 39, y - 27, "ink"); sh.rect(x + 33, y - 28, x + 34, y - 25, "ink"); sh.rect(x + 38, y - 28, x + 39, y - 25, "ink"); [sh.rect(q, y - 25, q + 1, y - 15, "deep") for q in (x + 30, x + 41)] # suitcase
    sh.rect(x + 6, y - 38, x + 19, y - 29, "red"); sh.rect(x + 6, y - 38, x + 19, y - 37, "coral"); sh.rect(x + 11, y - 38, x + 14, y - 29, "cream"); sh.rect(x + 9, y - 40, x + 12, y - 38, "cream"); sh.rect(x + 13, y - 40, x + 16, y - 38, "cream") # present
trolley(room, 312, 243); hall.shade(hall.disc(339, 243, 33, 4.2) & floor & (hall.i == 0))

# ---- the train: a small tank engine and three coaches with cream windows, drawn once for every step of its way in
NEARSIDE, FARSIDE, ENGINE, COACH, STOP_S = -8.0, -11.0, 8.4, 14.4, 22.0
BX, BY, BW, BH = 84, 118, 264, 160       # the part of the plate the train can reach
def train(front):
    """the whole train with the buffers of its engine `front` metres away"""
    t = Sheet(BW, BH); at = lambda X, Y, Z: (VX - BX + X * F / Z, VY - BY + (EYE - Y) * F / Z); yy, xx = np.mgrid[:BH, :BW]; px, py = xx + BX + .5 - VX, yy + BY + .5 - VY; q = lambda pts: t.poly([at(*p) for p in pts]); k0 = F / front
    face = lambda x0, x1, y0, y1, dz: q([(x0, y0, front + dz), (x0, y1, front + dz), (x1, y1, front + dz), (x1, y0, front + dz)])
    flank_ = lambda z0, z1, y0, y1, X=NEARSIDE: q([(X, y0, front + z0), (X, y1, front + z0), (X, y1, front + z1), (X, y0, front + z1)])
    top_ = lambda x0, x1, z0, z1, Y: q([(x0, Y, front + z0), (x1, Y, front + z0), (x1, Y, front + z1), (x0, Y, front + z1)])
    def round_(X, Y, r, dz): cx, cy = at(X, Y, front + dz); k = F / (front + dz); return np.hypot(xx + .5 - cx, yy + .5 - cy) <= max(.6, r * k)
    # coaches: their long side, met by each line of sight
    s_ = np.maximum(-px, .01) / -NEARSIDE; Z_ = F / s_; h = EYE - py / s_; u = Z_ - front - ENGINE; on = (px < 0) & (u > -.4) & (u < 3 * COACH) & (h > RAIL) & (h < 3.95); v = u % COACH; step = Z_ / np.maximum(-px, 1)
    t.put(on, "deep"); t.put(on & (h < .5), "ink"); t.put(on & (h < .4) & (np.abs(np.abs(np.abs(v - COACH / 2) - 4.6) - .85) < .36), "indigo"); t.put(on & (h > 1.12) & (h < 1.27), "amber"); t.put(on & (h > 3.2), "slate"); t.put(on & (h > 3.62), "white"); t.put(on & (h > 3.05) & (h <= 3.2), "night")
    w = (v - .75) % 1.85; pane = on & (h > 1.55) & (h < 2.8) & (v > .75) & (v < COACH - .5); t.put(pane & ((w < 1.32) | (step > .95)), "cream"); t.put(pane & (w < 1.32) & (h < 1.72) & (step <= .95), "peach")
    for d in (3.6, 10.3): m = on & (np.abs(v - d) < .62) & (h > .4) & (h < 3.0) & (step < .8); t.put(m, "teal"); t.put(m & (np.abs(v - d) < .36) & (h > 1.6) & (h < 2.6), "cream")
    t.put(on & ((v < .28) | (v > COACH - .22)) & (h < 3.3), "ink")
    # people behind the panes
    if k0 > 12:
        for d, c in ((1.4, "mauve"), (6.0, "plum"), (7.9, "deep"), (12.2, "mauve"), (15.6, "plum"), (21.6, "mauve")): m = pane & (np.abs(u - d) < .30) & (h < 2.0); t.put(m, c); t.put(pane & (np.abs(u - d) < .2) & (h >= 2.0) & (h < 2.3), "coral")
    # cab
    t.put(flank_(5.8, ENGINE - .2, RAIL, 3.5), "ink"); t.put(flank_(5.8, ENGINE - .2, .6, 3.5), "deep"); t.put(flank_(6.3, 7.7, 1.7, 2.9), "amber"); t.put(flank_(5.8, ENGINE - .2, 1.12, 1.27), "amber")
    t.put(face(FARSIDE, NEARSIDE, 0, 3.4, 5.8), "teal"); t.put(q([(FARSIDE - .1, 3.3, front + 5.8), (FARSIDE + .7, 3.95, front + 5.8), (NEARSIDE - .7, 3.95, front + 5.8), (NEARSIDE + .1, 3.3, front + 5.8)]), "slate")
    t.put(flank_(5.8, ENGINE - .2, 3.35, 3.6, NEARSIDE + .1), "slate"); t.put(q([(FARSIDE + .1, 3.75, front + 5.8), (FARSIDE + .8, 4.3, front + 5.8), (NEARSIDE - .8, 4.3, front + 5.8), (NEARSIDE + .1, 3.72, front + 5.8), (NEARSIDE + .1, 3.52, front + 5.8), (NEARSIDE - .7, 4.0, front + 5.8), (FARSIDE + .7, 4.0, front + 5.8)]), "white")
    for x in (-10.72, -8.92): t.put(face(x, x + .62, 2.35, 3.1, 5.8), "amber")
    # tanks along the boiler
    t.put(face(FARSIDE + .1, NEARSIDE - .1, .6, 2.0, 2.4), "ink")
    for x0, x1 in ((FARSIDE, FARSIDE + .85), (NEARSIDE - .85, NEARSIDE)): t.put(top_(x0, x1, 2.4, 5.8, 2.05), "white"); t.put(face(x0, x1, .8, 2.05, 2.4), "teal"); t.put(face(x0 + .1, x1 - .1, .92, 1.93, 2.4), "deep")
    t.put(flank_(2.4, 5.8, .8, 2.05), "deep"); t.put(flank_(2.7, 5.5, 1.75, 1.84), "amber"); t.put(flank_(2.7, 5.5, 1.0, 1.09), "amber")
    # boiler, dome, chimney
    X, Y, r = TRACK, 2.05, .88; hull = np.zeros((BH, BW), bool)
    for d in np.linspace(5.8, .9, 26): hull |= round_(X, Y, r, d)
    t.put(hull, "night"); lit = np.zeros((BH, BW), bool)
    for d in np.linspace(5.8, .9, 26): lit |= round_(X + .12, Y + .42, r * .5, d)
    t.put(lit & hull, "indigo")
    def upright(dz, y0, y1, r0, paint, cap=None, capr=0):
        (x, a), k = at(X, y1, front + dz), F / (front + dz); b = at(X, y0, front + dz)[1]; t.rect(round(x - r0 * k), round(a), max(round(x - r0 * k) + 1, round(x + r0 * k)), round(b), paint)
        if cap and k > 5: t.rect(round(x - capr * k), round(a), round(x + capr * k), round(a + .22 * k), cap)
        if k > 9: t.rect(round(x - r0 * k), round(a + .22 * k), round(x - r0 * k + max(1, .12 * k)), round(b), "indigo")
    t.put(round_(X, 2.95, .42, 4.0), "amber"); t.put(round_(X + .1, 3.05, .2, 4.0), "cream"); upright(1.6, 2.7, 3.95, .24, "ink", "red", .34)
    # frame, wheels, beam and buffers
    t.put(flank_(0, 5.8, RAIL, .7), "ink"); t.put(flank_(0, 5.8, .68, .86), "red")
    if k0 > 5:
        wheel = lambda d, r: q([(NEARSIDE + .02, .22 + r * math.sin(a), front + d + r * math.cos(a)) for a in np.linspace(0, 6.28, 17)])
        for d in (1.4, 2.85, 4.3): t.put(wheel(d, .56), "coral"); t.put(wheel(d, .42), "plum"); t.put(wheel(d, .14), "coral")
        t.put(flank_(1.2, 4.5, .2, .31, NEARSIDE + .05), "mist")
    t.put(top_(FARSIDE, NEARSIDE, 0, 2.4, .86), "slate"); t.put(q([(TRACK - .75, .86, front + 1.2), (TRACK - .6, 1.6, front + 1.2), (TRACK + .6, 1.6, front + 1.2), (TRACK + .75, .86, front + 1.2)]), "ink"); t.put(top_(FARSIDE + .15, NEARSIDE - .15, .1, .75, .86), "white")
    t.put(round_(X, Y, r, .9), "ink"); t.put(round_(X, Y, r * .84, .9), "slate"); t.put(round_(X, Y, r * .76, .9), "night")
    if k0 > 7: t.put(round_(X, Y, .54, .86), "teal"); t.put(round_(X + .05, Y - .06, .47, .86), "deep"); t.put(round_(X, Y, .29, .86), "night")
    if k0 > 13:
        for n in range(9): a = n * .7; x, y = at(X + .43 * math.cos(a), Y + .43 * math.sin(a), front + .86); t.rect(x - .5, y - .5, x + 1, y + 1, "red" if n % 2 else "amber")
        x, y = at(X, Y - .42, front + .86); t.stamp(int(x) - 4, int(y), letters(["rrr.rrr", "rrrrrrr", ".rr.rr.", "rr...rr"]))
    t.put(face(FARSIDE + .15, NEARSIDE - .15, RAIL + .06, .4, .1), "ink"); t.put(face(FARSIDE, NEARSIDE, .36, .86, 0), "red")
    if k0 > 8: t.put(face(FARSIDE, NEARSIDE, .76, .86, 0), "coral")
    for x in (-10.55, -8.45):
        t.put(round_(x, .58, .27, -.25), "ink")
        if k0 > 9: t.put(round_(x - .04, .62, .17, -.25), "slate")
        t.put(round_(x, 1.1, .2, .05), "ink"); t.put(round_(x, 1.1, .13, 0), "cream")
    if k0 > 9: t.put(q([(FARSIDE + .2, .32, front), (NEARSIDE - .2, .32, front), (NEARSIDE - .5, -.22, front - .2), (TRACK, -.14, front - .5), (FARSIDE + .5, -.22, front - .2)]), "slate"); t.put(q([(FARSIDE + .2, .32, front), (TRACK, .32, front), (TRACK, -.14, front - .5), (FARSIDE + .5, -.22, front - .2)]), "mist"); t.put(face(TRACK - .1, TRACK + .1, .44, .72, -.05), "ink")
    t.put(round_(X, 3.02, .27, .95), "ink"); t.put(round_(X, 3.02, .2, .9), "cream")
    t.b[(py > 0) & (px / np.maximum(py, .01) * EYE > EDGE)] = NONE # the platform hides what lies below its edge
    return t.b
sizes = [*np.geomspace(.9, 3, 14), *np.arange(3.2, 8, .3), *np.arange(8.1, 14, .22), *np.arange(14.1, STOP_S, .15), STOP_S]
props, steps, whole = {}, [], None
for n, k in enumerate(sizes):
    b = train(F / k); m = b != NONE; a0, a1 = np.where(m.any(1))[0][[0, -1]]; b0, b1 = np.where(m.any(0))[0][[0, -1]]; props[f"train{n}"] = b[a0:a1 + 1, b0:b1 + 1]; steps.append([round(float(k), 3), int(b0) + BX, int(a0) + BY]); whole = b
# ---- small things that move
for n, k in enumerate(v[3] for v in lamps): # lamps, hung by their upper edge; "on" and "off"
    w, h = max(3, round(.62 * k) | 1), max(2, round(.42 * k))
    for on in (0, 1):
        a = np.full((h + (2 if n < 3 else 1), w), NONE, np.uint8); a[:, w // 2] = IX["ink"]
        for y in range(1, h): d = round((h - y) * w * .32 / h); a[y, d:w - d] = IX["deep" if n < 3 else "ink"]
        a[h, max(0, w // 5):w - max(0, w // 5)] = IX["cream" if on else "haze"]
        if n < 3: a[h + 1, w // 3:w - w // 3] = IX["cream" if on else "peri"]
        props[f"lamp{n}{'on' if on else 'off'}"] = a
for r in (2, 3, 4, 6, 8, 11, 14, 18, 23): # steam: a few round masses, light above, shade below, a checkered rim; the thin one for steam that dissolves
    n = r * 2 + 8; Y, X = np.mgrid[:n, :n + 6]; big = np.zeros((n, n + 6)); m_ = (n + 6) / 2; blobs = [(m_, n / 2, r * .80), (m_ - r * .55, n / 2 + r * .18, r * .56), (m_ + r * .60, n / 2 + r * .12, r * .52), (m_ + r * .22, n / 2 - r * .34, r * .62), (m_ - r * .30, n / 2 - r * .22, r * .58)]
    e = np.min([np.hypot(X + .5 - x, Y + .5 - y) - z for x, y, z in blobs], 0); top = np.min([np.hypot(X + .5 - x + r * .10, Y + .5 - y + r * .2) - z * .86 for x, y, z in blobs], 0); ck = (X + Y) % 2 == 0
    a = np.full(X.shape, NONE, np.uint8); a[e < 0] = IX["mist"]; a[top < 0] = IX["white"]
    if r > 5: a[(e >= -1.5) & (e < 1.5)] = NONE; a[(e >= -1.5) & (e < 1.5) & ck] = IX["mist"]; a[(np.abs(top) < 1) & (e < -1.5) & ck] = IX["mist"]
    b = np.where(ck & (e < 0), IX["mist"], NONE).astype(np.uint8); m = a != NONE; cut = np.ix_(m.any(1), m.any(0)); props[f"puff{r}"] = a[cut]; props[f"mist{r}"] = b[cut] if (b[cut] != NONE).any() else a[cut]
props["arm0"] = letters(["rrrrrw", "rrrrrw"]); props["arm1"] = letters(["rr....", ".rrr..", "...rrw", ".....w"])
props["shutter"] = letters(["d" * 33] + [r for _ in range(13) for r in ("t" * 33, "d" * 33)][:25])
props["keeper0"] = letters(["..eeee..", ".eeeeee.", ".eeeeeee", "..kfkf..", "..fffff.", "..sfff..", ".tcccct.", "ttccccct", "ttccccct", "ttccccct"])
props["keeper1"] = letters(["........", "..eeee..", ".eeeeee.", ".eeeeeee", "..kfkf..", "..fffff.", ".tsfffct", "ttccccct", "ttcccctt", "ttccccto"])
FOX = {"foxa": ["................o.o.", "................ooo.", "wo.............okook", "wwoo...oooooooooofww", ".wooooooooooooooow..", "..oooooooooooooww...", "......oooooooooo....", "......mk.....mk.....", ".....mk......k.m....", "....k.......k...k..."],
       "foxb": ["................o.o.", "................ooo.", "...............okook", "wo.....oooooooooofww", "wwoooooooooooooow...", "..woooooooooooow....", "......oooooooooo....", ".......km....km.....", ".......km....mk.....", ".......k.k...k.k...."],
       "foxsit": [".........o.o", ".........ooo", "........okook", "........ooww", ".......ooww.", "......ooow..", ".....ooooo..", "wo..oooooo..", "wwoooomokk..", ".wwooookkk.."],
       "foxsa": ["..........o.o", "wo........ook", "wwoooooooofw.", ".woooooooow..", "...ooooooo...", "...k.k..k.k.."], "foxsb": ["..........o.o", "..........ook", "wwoooooooofw.", ".woooooooow..", "...ooooooo...", "....kk...kk.."],
       "foxta": ["......o", "wooooof", "..ooow.", "..k..k."], "foxtb": ["......o", "wooooof", "..ooow.", "...k.k."]}
for k, a in FOX.items(): props[k] = letters(a)

# ---- people of this place only, made from drawings of the shared kit in other clothes: the guard (green coat, red cap), a traveller in
# blue, and the one who comes home on Christmas Eve (teal coat, his things in a suitcase). STATION_KIT names another folder for a trial.
KIT = os.environ.get("STATION_KIT", "people"); people, kit = np.load(KIT + "/people.npy"), json.load(open(KIT + "/people.json"))["poses"]
frames = lambda pose, size: [(people[v:v + h, u:u + w].copy(), ax, ay) for u, v, w, h, ax, ay in kit[pose][size]] if pose in kit else []
own = {}
def dress(name, source, poses, body, head=None, tall=0, sizes="sm"):
    """`body` and `head` change paints below and above row `tall` (for the larger size); boots stay"""
    for size in sizes:
        for pose in poses:
            for n, (a, ax, ay) in enumerate(frames(f"{source}.{pose}", size)):
                c = table(body)[a]; k = round(tall * (1 if size == "m" else .62)) + (3 if pose == "wave" else 0); hat = table(head or {})[a[:k]]; hat[:, :a.shape[1] * 2 // 5 if pose == "wave" else 0] = NONE; c[:k] = np.where(hat != NONE, hat, c[:k]); c[-(5 if size == "m" else 3):] = a[-(5 if size == "m" else 3):]; c[a == NONE] = NONE
                props[f"{name}-{size}-{pose}{n}"] = c; own.setdefault(name, {}).setdefault(size, {}).setdefault(pose, []).append([ax, ay, a.shape[1]])
dress("guard", "driver", ("stand", "walk", "wave"), dict(indigo="deep", night="deep", slate="teal", mauve="cream"), dict(ink="plum", night="red", indigo="red", slate="coral"), 7, "m")
dress("blue", "p1", ("stand", "walk", "sit", "shop"), dict(mauve="slate", plum="indigo", pinkd="peri", coral="red", cream="amber"), dict(mauve="amber", plum="mauve", pinkd="cream"), 7)
dress("home", "p1", ("stand", "walk"), dict(mauve="teal", plum="deep", pinkd="aqua", coral="plum", cream="mauve"), dict(mauve="night", plum="ink", pinkd="slate"), 7)
def embrace(lean):
    """two of the larger figures in each other's arms; the point between their feet is (17, 34)"""
    s = Sheet(36, 36); (a, ax, ay), (b, bx, by) = frames("p1.stand", "m")[0], frames("baker.stand", "m")[0]; him = table(dict(mauve="teal", plum="deep", pinkd="aqua"))[a]; him[:7] = table(dict(mauve="night", plum="ink", pinkd="slate"))[a[:7]]
    him[19:27][np.isin(a[19:27], [IX["coral"], IX["cream"], IX["white"], IX["peach"]])] = IX["teal"]; b = b[:, ::-1]; bx = b.shape[1] - 1 - bx
    s.stamp(20 - bx, 34 - by + lean, b); s.stamp(14 - ax, 34 - ay, him); y = 34 - ay
    s.rect(15, y + 11, 24, y + 13, "teal"); s.rect(15, y + 13, 24, y + 14, "deep"); s.rect(24, y + 11, 26, y + 13, "peach") # his arm round her back
    s.rect(11, y + 15 + lean, 19, y + 17 + lean, "red"); s.rect(9, y + 14 + lean, 11, y + 16 + lean, "peach") # hers round his
    return s.b
props["case"] = letters(["...kkk...", "qqqqqqqqq", "tdtttttdt", "tdtttttdt", "tdtttttdt", "ddddddddd"])
if "p1.stand" in kit and "baker.stand" in kit: props["embrace0"], props["embrace1"] = embrace(0), embrace(1)

if __name__ == "__main__":
    props.setdefault("dot", letters(["k"])); art, where = sheet(props, 512)
    write("station", {"hills": hills.pack(), "hall": hall.pack(), "posts": posts.pack(), "room": room.pack(), "props": art}, {"props": where, "lamps": lamps, "steps": steps, "own": own})
    if len(sys.argv) > 1: # quick look without the engine: night and noon side by side
        from PIL import Image; LOOK = {"noon": "312e55 4a4a7e 6a6fa9 8898cc a4b9e2 c0d3f0 dce9fa fffefa 9fe8e2 35a3aa 35749a 7d4768 bc6780 f08874 ffbb96 ffebc6 ffc35f df4752 ffffff f1edf8 d9def3 6cabe2 8cc4ee b4dcf5 e2f2f8", "night": "1c1836 2d2852 443f7c 5a5f9f 6f80bd 8da4d6 b9cdee fcf9ff 7edcd9 23849a 1d4f72 542b55 994a70 e0696c f7a688 ffe0ab ffb54f d23a50 fddfe9 f6b4c6 e08fae 3a4a90 4b61a6 617dbb 7d9ccd"}
        out = []
        for name, colours in LOOK.items():
            pal_ = np.array([[int(c[k:k + 2], 16) for k in (0, 2, 4)] for c in colours.split()] + [[255, 0, 255]] * 231, np.uint8); im = np.full((H, W), IX["sky2"], np.uint8); im[100:] = IX["sky3"]; im[130:] = IX["sky4"]
            for sh in (hills, hall, *([whole] if len(sys.argv) > 2 else []), posts, room):
                if isinstance(sh, np.ndarray): im[BY:BY + BH, BX:BX + BW][sh != NONE] = sh[sh != NONE]; continue
                a = sh.b.copy(); on = (sh.g != NONE) & ((name == "night") | (sh.i == 0)); a[on] = sh.g[on]; im[a != NONE] = a[a != NONE]
            out.append(pal_[im][60:262, 80:480])
        Image.fromarray(np.vstack(out)).resize((1600, 1616), 0).save(sys.argv[1])

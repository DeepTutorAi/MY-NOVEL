# Inside the tram, looking across the aisle. Outside go hills with the river, houses and what stands by the rails, three pictures
# that repeat sideways. The carriage is one picture three screens wide: by day, with its lamps lit, and asleep in the yard.
import os, sys, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE)); sys.path.insert(0, HERE)
from kit import *
from tram_people import POSES, pose, twice

BAND, DARK, LAMP = 211, 219, 200                # eight strips of light that wander over the seats; the dark outside; street lamps
TOP, SILL = 128, 208                            # rows of the windows
PANES = ((92, 196), (210, 314), (328, 432))     # columns of the three windows; two more lie beyond the edges
PILLARS = (85, 203, 321, 439)
LAPS = 1540                                     # width of the two nearer pictures; the tram stands where they begin
rng = np.random.default_rng(11); rooms = iter(list(range(1, 181)) * 4)


def nightfall(s):
    on = (s.b != NONE) & (s.g == NONE); s.g[on] = table(SHADE1)[s.b][on]; s.i[on] = DARK


def window(s, x, y, w=5, h=7, frame="cream"): s.window(x, y, w, h, "night", ("cream", "cream", "amber")[int(rng.integers(3))], next(rooms), frame, frame); s.rect(x - 1, y + h + 1, x + w + 1, y + h + 2, "white")


def house(s, x, w, top, wall, side, gable, frame="cream", shutter=None):
    s.rect(x, top, x + w, 215, wall); s.rect(x + w - 4, top, x + w, 215, side)
    if gable:
        t = w // 2
        for k in range(t * 2 // 3): i = k * 3 // 2; s.rect(x + i, top - k, x + w - i, top - k + 1, wall)
        for k in range(t * 2 // 3 + 2): i = k * 3 // 2; [s.rect(q - 1, top - k - 2, q + 2, top - k, "white") for q in (x + i - 2, x + w - i + 1)]; [s.px(q, top - k, side) for q in (x + i - 1, x + w - i)]
    else:
        for k in range(10): s.rect(x - 2 + k // 2, top - k, x + w + 2 - k // 2, top - k + 1, "white")
        s.snow(x - 2, x + w + 2, top + 1, 1, x, 1.2, "haze")
    if rng.random() < .7: q = x + int(w * .7); s.rect(q, top - 16, q + 5, top - (8 if not gable else 2), side); s.rect(q - 1, top - 18, q + 6, top - 16, "white"); smoke.append([q + 2, top - 20])
    n = max(1, (w - 8) // 14); gap = (w - 4) / n
    for j in range(2, 200):
        y = top + 6 + (j - 2) * 16
        if y > 196: break
        for k in range(n):
            q = int(x + gap * (k + .5) - 2)
            if shutter: s.rect(q - 3, y, q - 1, y + 7, shutter); s.rect(q + 6, y, q + 8, y + 7, shutter)
            window(s, q, y, frame=frame)


smoke = []
# ---- hills and river -------------------------------------------------------------------------------------------------------------
HILLS = 1120; hl = Sheet(HILLS)
ring = lambda x, *waves: sum(a * math.sin(2 * math.pi * n * x / HILLS + p) for a, n, p in waves)
one = [int(149 + ring(x, (8, 2, 1), (4, 5, 2), (1.5, 13, 0))) for x in range(HILLS)]; two = [int(164 + ring(x, (5, 3, 4), (3, 7, 1), (1, 17, 0))) for x in range(HILLS)]
for x in range(HILLS):
    hl.rect(x, one[x], x + 1, H, "haze"); hl.rect(x, one[x], x + 1, one[x] + 2, "mist"); hl.rect(x, two[x], x + 1, H, "peri"); hl.rect(x, two[x], x + 1, two[x] + 2, "mist")
def firs(line, paint, share, lo, hi, drop):
    for x in range(0, HILLS, 4):
        if rng.random() < share:
            h = int(rng.integers(lo, hi)); y = line[x] + int(rng.integers(1, drop)); [hl.rect(x - k // 2, y - h + k, x + k // 2 + 1, y - h + k + 1, paint) for k in range(h)]
firs(one, "peri", .55, 5, 9, 8); firs(two, "slate", .6, 6, 12, 8)
hl.rect(0, 180, HILLS, 181, "white"); hl.rect(0, 181, HILLS, H, "slate")
for k in range(110): x, y = int(rng.integers(HILLS)), int(rng.integers(183, 206)); hl.rect(x, y, x + int(rng.integers(4, 14)), y + 1, "peri" if rng.random() < .7 else "haze")
for x in range(30, HILLS, 97): # small houses over the water
    hl.rect(x, 172, x + 10, 180, "slate"); [hl.rect(x - 1 + k, 171 - k, x + 11 - k, 172 - k, "white") for k in range(4)]; hl.rect(x + 2, 174, x + 4, 177, "indigo", "cream", next(rooms)); hl.rect(x + 6, 174, x + 8, 177, "indigo", "cream", next(rooms))
nightfall(hl)

# ---- houses ------------------------------------------------------------------------------------------------------------------------
hs = Sheet(LAPS); hs.rect(0, 200, LAPS, H, "white")
# the yard where the tram stands: a shed with arched gates, a carriage asleep in one of them, and a small shelter
hs.rect(40, 160, 306, 210, "mauve"); hs.rect(300, 160, 306, 210, "plum")
for y in range(164, 200, 6): [hs.rect(x + (y // 6 % 2) * 9, y, x + 5 + (y // 6 % 2) * 9, y + 1, "plum") for x in range(44, 296, 23) if rng.random() < .55]
for k in range(16): hs.rect(36 + k, 159 - k, 310 - k, 160 - k, "white")
hs.snow(35, 311, 160, 1, 4, 1.6, "haze"); hs.rect(80, 142, 100, 146, "mist"); hs.rect(230, 149, 262, 150, "mist")
for n, cx in enumerate((66, 118, 170, 236, 284)):
    if n == 4: continue
    hs.put(hs.disc(cx, 180, 19, 15) & (np.mgrid[:H, :LAPS][0] < 181), "peach"); hs.rect(cx - 19, 180, cx + 19, 203, "peach")
    hs.put(hs.disc(cx, 180, 16, 12) & (np.mgrid[:H, :LAPS][0] < 181), "night"); hs.rect(cx - 16, 180, cx + 16, 203, "night")
    if n in (1, 3): # closed gates
        hs.put(hs.disc(cx, 180, 16, 12) & (np.mgrid[:H, :LAPS][0] < 181), "deep"); hs.rect(cx - 16, 180, cx + 16, 203, "deep"); hs.rect(cx, 168, cx + 1, 203, "night"); [hs.rect(cx + q, 178, cx + q + 7, 186, "night", "amber" if n == 1 else None, 183) for q in (-12, 5)]; [hs.line(cx + q, 202, cx + q + 9, 191, "teal") for q in (-13, 4)]
    else: # a sleeping carriage looks out
        hs.rect(cx - 11, 174, cx + 11, 201, "red"); hs.rect(cx - 11, 176, cx + 11, 188, "cream"); hs.rect(cx - 9, 178, cx - 1, 187, "slate"); hs.rect(cx + 1, 178, cx + 9, 187, "slate"); hs.rect(cx - 12, 172, cx + 12, 175, "white"); hs.rect(cx - 2, 191, cx + 2, 195, "mist"); hs.rect(cx - 9, 200, cx + 9, 203, "ink")
hs.rect(60, 202, 306, 204, "mist")
house(hs, 316, 38, 158, "peach", "coral", True, "cream", "teal")
hs.fir(366, 205, 42, "deep", "teal", "white", "plum", 3)
hs.rect(384, 176, 430, 204, "plum"); hs.rect(387, 179, 427, 196, "slate", "peach", LAMP); hs.rect(386, 196, 428, 198, "coral"); hs.snow(380, 434, 177, 5, 5, 1.2, "aqua"); hs.rect(404, 179, 410, 181, "mist", "white", LAMP); [hs.rect(x, 177, x + 2, 205, "ink") for x in (384, 398, 414, 428)]; hs.rect(387, 193, 427, 195, "plum"); hs.rect(386, 197, 428, 204, "plum")
hs.glow(hs.disc(407, 206, 40, 6), LAMP)
house(hs, 440, 52, 150, "coral", "mauve", False, "cream", "teal")
walls = [("coral", "mauve", "teal"), ("peach", "coral", "mauve"), ("mauve", "plum", None), ("slate", "indigo", None), ("cream", "peach", "teal"), ("teal", "deep", None), ("coral", "mauve", "deep"), ("peach", "coral", "teal")]
x = 500; n = 0; last = -1
while x < LAPS - 20:
    if n % 4 == 3: # a gap: firs and a look over the river
        gap = int(rng.integers(46, 78)); [hs.fir(x + 9 + q, 206, int(rng.integers(26, 46)), "deep", "teal", "white", "plum", q + n) for q in range(0, gap - 12, 19) if rng.random() < .6]; x += gap; n += 1; continue
    w = int(rng.integers(30, 58)); w = min(w, LAPS + 36 - x); pick = int(rng.integers(len(walls))); pick = (pick + 1) % len(walls) if pick == last else pick; last = pick; wall, side, sh = walls[pick]
    house(hs, x, w, int(rng.integers(146, 172)), wall, side, rng.random() < .5, "white" if wall in ("slate", "teal") else "peach" if wall in ("mauve", "coral") else "coral" if wall == "cream" else "cream", sh); x += w + int(rng.integers(0, 4)); n += 1
nightfall(hs)

# ---- by the rails --------------------------------------------------------------------------------------------------------------------
nr = Sheet(LAPS); bank = [int(200 + 2.4 * math.sin(2 * math.pi * 6 * x / LAPS) + 1.6 * math.sin(2 * math.pi * 17 * x / LAPS + 1)) for x in range(LAPS)]
LAMPS = [203 + 220 * k for k in range(7)]
def bare(s, x, y, tall, seed):
    q = np.random.default_rng(seed)
    def grow(x, y, a, long, t):
        for k in range(int(long)):
            a += q.uniform(-.1, .1); x += math.cos(a); y += math.sin(a); s.rect(x, y, x + max(1, round(t)), y + 1, "ink" if t < 3 else "plum")
            if t < 2 and abs(math.cos(a)) > .75: s.px(x, y - 1, "white")
        if t > .9: [grow(x, y, a + d, long * .68, t * .62) for d in (-q.uniform(.3, .6), q.uniform(.3, .6))]
    grow(x, y, -math.pi / 2, tall * .4, 4)
for x, kind, size in ((560, "fir", 78), (598, "fir", 60), (742, "bare", 80), (790, "post", 0), (930, "fir", 64), (1010, "bare", 74), (1128, "fir", 84), (1164, "fir", 56), (1210, "post", 0), (1350, "bare", 82), (1440, "fir", 66)):
    if kind == "fir": nr.fir(x, 206, size, "night", "deep", "mist", "ink", x)
    elif kind == "bare": bare(nr, x, 206, size, x)
    else: nr.rect(x, 184, x + 9, 206, "red"); nr.rect(x + 6, 184, x + 9, 206, "mauve"); nr.snow(x - 1, x + 10, 184, 3, 3, .6, "aqua"); nr.rect(x + 2, 188, x + 6, 189, "ink")
for a, b in ((640, 720), (850, 905), (1240, 1320), (1470, 1530)): # fences
    nr.rect(a, 193, b, 194, "plum"); [(nr.rect(q, 189, q + 2, 206, "plum"), nr.rect(q - 1, 187, q + 3, 189, "white")) for q in range(a, b, 11)]
for x in range(LAPS): nr.rect(x, bank[x], x + 1, H, "white"); nr.rect(x, bank[x] + 5, x + 1, H, "mist")
for x in LAMPS: nr.lamp(x, 206, 62, LAMP); nr.rect(x - 1, 170, x + 3, 172, "ink"); nr.glow(nr.disc(x + 1, 203, 26, 5), LAMP)
nightfall(nr)

# ---- the carriage ---------------------------------------------------------------------------------------------------------------------
yy, xx = np.mgrid[:H, :W]
ALL_PANES = ((-26, 78), *PANES)


pane_area = np.zeros((H, W), bool)
for x0, x1 in ALL_PANES: pane_area[TOP:SILL, x0:x1] = True


def carriage(kind):
    s = Sheet(); s.rect(0, 0, W, H, "mauve")
    # ceiling, frieze, the board under the windows
    s.rect(0, 0, W, 78, "peach"); [s.rect(0, y, W, y + 1, "coral") for y in (24, 42, 56, 67)]; s.rect(0, 78, W, 81, "coral"); s.rect(0, 81, W, 82, "plum")
    s.rect(0, 121, W, 122, "plum")
    s.rect(0, 214, W, 240, "plum"); [s.rect(x, 215, x + 1, 240, "ink") for x in range(3, W, 9)]
    for y in range(238, H): s.rect(0, y, W, y + 1, "slate")
    for k, y in enumerate((241, 246, 252, 259, 267, 276)): s.rect(0, y, W, y + 1, "indigo")
    s.rect(0, 238, W, 240, "ink")
    for x0, x1 in ALL_PANES:
        s.rect(x0 - 5, TOP - 5, x1 + 5, SILL + 6, "coral"); s.rect(x0 - 5, TOP - 5, x1 + 5, TOP - 4, "peach"); s.rect(x0 - 2, TOP - 2, x1 + 2, SILL + 1, "plum")
        s.rect(x0 - 7, SILL + 1, x1 + 7, SILL + 4, "peach"); s.rect(x0 - 7, SILL + 4, x1 + 7, SILL + 6, "mauve")
        s.rect(x0, TOP, x1, SILL, None); m = (x0 + x1) // 2
        s.rect(m - 1, TOP, m + 1, SILL, "plum")
        for cx, cy, sx, sy, r in ((x0, SILL, 1, -1, 20), (x1 - 1, SILL, -1, -1, 24), (x0, TOP, 1, 1, 12), (x1 - 1, TOP, -1, 1, 15), (m - 2, SILL, -1, -1, 11), (m + 1, SILL, 1, -1, 9)): # frost creeping out of the corners
            r = int(r * (1.35 if kind == "asleep" else 1))
            for a in range(r):
                for b in range(r):
                    d = a + b + 3 * math.sin(a * 1.7 + cx) + 2 * math.sin(b * 2.3)
                    x, y = cx + a * sx, cy + b * sy - (1 if sy < 0 else 0)
                    if d < r * .45: s.px(x, y, "white")
                    elif d < r * .8 and (a * 2 + b) % 5 < 2: s.px(x, y, "mist")
        for k in range(12): s.rect(m + 22 - k, 144 + k, m + 24 - k, 145 + k, "mist") if kind != "asleep" else None
    # the wall to the driver, with an open doorway and his own window
    s.rect(446, 82, W, 240, "plum"); s.rect(446, 82, 449, 240, "coral"); s.rect(452, 138, 484, 240, "ink"); s.rect(455, 146, 484, 196, "night"); s.rect(455, 146, 484, 147, "coral"); s.rect(455, 196, 484, 199, "coral"); s.rect(476, 199, 478, 214, "amber")
    # heaters under the middle of the windows
    for x0, x1 in ALL_PANES:
        m = (x0 + x1) // 2; s.rect(m - 11, 219, m + 11, 237, "ink"); s.rect(m - 11, 218, m + 11, 219, "slate"); [s.rect(q, 222, q + 2, 234, "slate" if kind == "asleep" else "coral") for q in range(m - 8, m + 9, 4)]
        if kind == "lit": [s.rect(q, 229, q + 2, 234, "amber") for q in range(m - 8, m + 9, 4)]
    # slatted seats, back to back under the pillars: a dark frame, slats with gaps, an arm rest
    before = s.b.copy()
    for c in PILLARS:
        for d in (-1, 1):
            if c == 439 and d > 0: continue
            def bar(a, b, y0, y1, paint): s.rect(*((c + a, y0, c + b) if d > 0 else (c - b, y0, c - a)), y1, paint)
            lean = lambda y: round((y - 172) / 9)
            for y in range(170, 224):
                q = lean(y); bar(3 + q, 6 + q, y, y + 1, "plum"); bar(14 + q, 16 + q, y, y + 1, "mauve")
                if (y - 173) % 8 < 6 and 173 <= y < 219: bar(6 + q, 14 + q, y, y + 1, "peach" if (y - 173) % 8 == 0 else "coral")
            for k in range(6): bar(12, 44 + k // 2, 221 + k, 222 + k, ("peach", "coral", "plum", "peach", "coral", "plum")[k])
            bar(8, 48, 227, 229, "plum"); bar(43, 45, 229, 242, "ink"); bar(10, 12, 229, 242, "ink"); bar(41, 47, 241, 243, "ink"); bar(8, 14, 241, 243, "ink")
            bar(9, 40, 205, 206, "peach"); bar(9, 40, 206, 208, "mauve"); bar(37, 39, 208, 221, "mauve")
            bar(1, 9, 167, 170, "amber"); bar(2, 8, 166, 167, "amber"); bar(2, 8, 169, 170, "coral")
    s.glass = pane_area & (s.b == before)
    # wet prints of boots on the way to the seats
    for k in range(19): x, y = 70 + k * 20, 249 + (k % 2) * 4; s.rect(x + 1, y - 1, x + 6, y, "peri"); s.rect(x, y, x + 7, y + 1, "haze"); s.rect(x + 9, y, x + 12, y + 1, "haze")
    # garland of paper on the plain wall, right and far left of the title
    for a, b in ((-20, 122), (275, 428), (428, 580)):
        for x in range(a, b):
            f = (x - a) / (b - a); y = int(103 + 13 * (1 - (2 * f - 1) ** 2)); s.px(x, y, "ink")
            if (x - a) % 13 == 6: c = ("red", "cream", "teal", "amber")[(x - a) // 13 % 4]; [s.rect(x - 3 + k, y + 1 + k, x + 4 - k, y + 2 + k, c) for k in range(4)]
    # lamps
    for x in (122, 275, 428):
        s.rect(x - 1, 78, x + 2, 86, "amber"); s.rect(x - 4, 85, x + 5, 87, "amber"); s.put(s.disc(x + .5, 92, 6.5, 6), "mist" if kind != "lit" else "white"); s.rect(x - 3, 88, x - 1, 91, "white")
    return s


def slanted(k0, k1, y0=212): return (xx - (yy - y0) * .55 >= k0) & (xx - (yy - y0) * .55 < k1) & (yy >= y0)
SOFT = {"slate": "peri", "indigo": "slate", "plum": "mauve", "mauve": "coral", "coral": "peach", "peach": "cream", "ink": "ink"}
COLD = dict(cream="peri", peach="slate", coral="indigo", mauve="indigo", plum="night", red="plum", amber="mauve", teal="deep", white="haze", mist="peri", haze="slate", peri="slate", slate="indigo", indigo="night", night="ink", aqua="peri")

def swap(s, mask, d): on = mask & (s.b != NONE); s.b[on] = table(d)[s.b][on]

day = carriage("day"); glass = day.glass
for x0, x1 in ALL_PANES: swap(day, slanted(x0 + 6, x1 - 40) & ~glass, SOFT)
lit = carriage("lit"); glass = lit.glass
near = np.zeros((H, W), bool)
for x in (122, 275, 428): near |= lit.disc(x, 92, 44, 30)
swap(lit, near & ~glass & (yy > 81), WARM1); swap(lit, yy >= 238, SHADE1); swap(lit, (yy < 78) & ~near, SHADE1)
for k in range(8):
    zone = slanted(80 + 50 * k, 80 + 50 * k + 40) & ~glass & (yy < 262) & (lit.b != NONE); lit.g[zone] = table(SOFT | {"night": "indigo"})[lit.b][zone]; lit.i[zone] = BAND + k
asleep = carriage("asleep"); glass = asleep.glass; swap(asleep, ~glass, COLD)
for x0, x1 in ALL_PANES:
    for a, b in ((x0 + 2, (x0 + x1) // 2 - 22), ((x0 + x1) // 2 - 18, x1 - 42)):
        q = slanted(a, b); on = q & (asleep.b != NONE) & ~glass; asleep.b[on] = table(dict(ink="night", night="slate", indigo="peri", slate="haze", peri="mist"))[asleep.b][on]
inside = np.concatenate([day.pack(), lit.pack(), asleep.pack()], 1)

# ---- right before the eye: the backs of the seats on this side -------------------------------------------------------------------------
fr = Sheet()
for x0, x1 in ((20, 158), (376, 540)):
    for y in range(243, H): row = (y - 243) % 11; fr.rect(x0, y, x1, y + 1, "ink" if row > 8 else "night")
    fr.rect(x0, 243, x1, 245, "plum"); fr.rect(x0 - 5, 239, x0 + 2, H, "ink"); fr.rect(x1 - 2, 239, x1 + 5, H, "ink")

# ---- people and small things ------------------------------------------------------------------------------------------------------------
props, anchors = {}, {}
def take(name, frames):
    for n in range(frames):
        a = pose(name, n)
        if a is not None: props[f"{name}{n}"] = twice(a); anchors[f"{name}{n}"] = 2 * POSES[name]["m"][n % len(POSES[name]["m"])][4]
take("girl.doze", 2); take("girl.sit", 2); take("driver.back", 2); take("writer.write", 4); take("writer.think", 2); take("writer.sit", 2)
for who in ("p1", "p2", "p3", "p4"): take(f"{who}.sit", 2); take(f"{who}.walk", 6)
for who in ("girl", "writer"): take(f"{who}.walk", 6)
props["grip"] = letters(["..k..", "..k..", ".aaa.", "a...a", "a...a", "a...a", "ccccc"])
CAT = ["..............................", "...................s....s.....", "...................kk..kk.....", "........sssssss....kkkkkkk....", ".....sskkkkkkkkss.kkkkkkkkk...", "...sskkkkkkkkkkkkskkkkkkkkkk..", "..skkkkkkkkkkkkkkkksskkksskk..", "..kkkkkkkkkkkkkkkkkkkkkkkkkk..", ".skkkkkkkkkkkkkkkkrkkkkpkkk...", ".kkkkkkkkkkkkkkkkkrrkkkkkk....", ".kkkkkkkkkkkkkkkkkkrrrrkkkkk..", ".kksskkkkkkkkkkkkkkkkkkkkkkkk.", "..kkkssssssskkkkkkssskksskkk..", "....kkkkkkkkkkkkkkkkkkkkkk...."]
def cat(breath):
    rows = CAT if not breath else [CAT[0], CAT[1], CAT[2].replace("..kk", "..kk"), "......sssssssss....kkkkkkk....", "....skkkkkkkkkks..kkkkkkkkk...", *CAT[5:]]
    return letters(rows)
props["cat0"], props["cat1"] = cat(0), cat(1)
picture, at = sheet(props)
write("tram", {"hills": hl.pack(), "houses": hs.pack(), "near": nr.pack(), "inside": inside, "front": fr.pack(), "props": picture}, {"props": at, "smoke": [[x, y] for x, y in smoke], "lamps": LAMPS, "anchors": anchors})

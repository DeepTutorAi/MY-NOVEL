# The tram stop in the steep old street. Four pictures: the hill, the street that climbs between the houses, the platform with
# its shelter, and what stands before it; the tram itself, its doors and the forgotten scarf are props.
import os, sys, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from kit import *

# circuits: lamps the lamplighter reaches one after another, and the place's own
SHELTER, POST, FOOT, MIDDLE, TOP = 220, 221, 222, 223, 224
DARK1, DARK2, SWEPT = 212, 213, 215  # SWEPT 215, 216, 217
FEET = 226          # row the people on the platform stand on
rooms = iter([n for n in range(1, 181)])
rng = np.random.default_rng(5)


def nightfall(s, mask=None):
    """whatever has no lamp of its own turns one tone darker after dark: walls and wood first, then the snow"""
    on = (s.b != NONE) & (s.g == NONE)
    if mask is not None: on &= mask
    cold = np.isin(s.b, [IX[k] for k in ("white", "mist", "haze", "peri", "aqua")]); s.g[on] = table(SHADE1)[s.b][on]; s.i[on & ~cold] = DARK1; s.i[on & cold] = DARK2


def pool(s, mask, circuit, strong=None):
    """lamp light on snow: white and its shade both turn warm, the dark lines stay dark"""
    if strong is None: strong = np.zeros_like(mask)
    rim = mask & ~(np.roll(mask, 2, 1) & np.roll(mask, -2, 1) & np.roll(mask, 1, 0) & np.roll(mask, -1, 0)); on = mask & (~rim | checker(mask.shape)) & (s.g == NONE)
    for a, b, c in (("white", "cream", "white"), ("mist", "peach", "cream"), ("haze", "peach", "peach"), ("peri", "peach", "peach"), ("slate", "plum", "plum")):
        q = on & (s.b == IX[a]); s.g[q] = np.where(strong, IX[c], IX[b])[q]; s.i[q] = circuit


def dormer(s, x, y, wall, side):
    """a small window house on a roof; x is its left edge, y its sill"""
    s.rect(x, y - 12, x + 14, y, wall); s.rect(x + 11, y - 12, x + 14, y, side); s.window(x + 3, y - 10, 6, 8, "night", "cream", next(rooms), "cream", "cream")
    for k in range(6): s.rect(x - 2 + k, y - 13 - k, x + 16 - k, y - 12 - k, "white")
    s.rect(x - 2, y - 12, x + 16, y - 11, side); s.rect(x + 14, y - 3, x + 20, y, "mist")


def house(s, x0, x1, base, top, wall, side, roof=14, kind="side", cols=3, rows=2, win=(6, 9), first=8, gap=17, frame="cream", shutters=None, side_w=5, side_right=True, cap="white", off="night", lits=("cream", "cream", "amber"), seed=1):
    """a house front with its darker flank, a snowed roof and windows that each have a room of their own"""
    s.rect(x0, top, x1, base, wall)
    fx0, fx1 = (x0, x1 - side_w) if side_right else (x0 + side_w, x1)
    s.rect(fx1 if side_right else x0, top, x1 if side_right else fx0, base, side)
    if kind == "gable":
        mid = (fx0 + fx1) / 2; half = (fx1 - fx0) / 2
        for k in range(roof + 1):
            w_ = half * (1 - k / roof); s.rect(mid - w_, top - k, mid + w_, top - k + 1, wall)
        for k in range(roof + 3):
            w_ = (half + 3) * (1 - k / (roof + 3)); y = top - k + 1
            for d in (-1, 1): x = mid + d * w_; s.rect(x - 2, y - 3, x + 2, y, cap); s.rect(x - 2, y, x + 2, y + 1, side)
    else:
        for k in range(roof):
            inset = int(k * .55); s.rect(x0 - 3 + inset, top - k - 1, x1 + 3 - inset, top - k, cap)
        s.snow(x0 - 3, x1 + 3, top, 1, seed, 1.6, "haze", cap); s.rect(x0, top + 2, x1, top + 3, side)
    span = (fx1 - fx0) / cols
    for j in range(rows):
        for i in range(cols):
            x = int(fx0 + span * (i + .5) - win[0] / 2); y = top + first + j * gap
            if y + win[1] > base - 2: continue
            window(s, x, y, *win, off, lits[int(rng.integers(len(lits)))], frame, shutters)


def window(s, x, y, w, h, off, lit, frame, shutters=None):
    s.window(x, y, w, h, off, lit, next(rooms), frame, frame)
    s.rect(x - 2, y + h + 1, x + w + 2, y + h + 2, "white")
    if shutters: s.rect(x - 4, y, x - 1, y + h, shutters); s.rect(x + w + 1, y, x + w + 4, y + h, shutters)


def chimney(s, x, y, h, paint, w=6): s.rect(x, y - h, x + w, y, paint); s.rect(x - 1, y - h - 2, x + w + 1, y - h, "white"); smoke.append([x + w // 2, y - h - 3])


# ---- the hill behind the town ---------------------------------------------------------------------------------------------------
far = Sheet(); smoke = []
bump = wobble(W, 3, 3, 17)
ridge = [int(np.interp(x, [0, 130, 270, 330, 415, 470, 560], [130, 137, 133, 122, 108, 92, 78]) + bump[x]) for x in range(W)]
for x in range(W):
    far.rect(x, ridge[x], x + 1, 250, "haze"); far.rect(x, ridge[x], x + 1, ridge[x] + 3, "mist")
for x in range(2, W, 4):
    if rng.random() < .7:
        h = int(rng.integers(5, 11)); y = ridge[x] + int(rng.integers(1, 9))
        for k in range(h): far.rect(x - k // 2, y - h + k, x + k // 2 + 1, y - h + k + 1, "peri")
# a chapel on the hill, small and pale
far.rect(272, 122, 286, 140, "peri"); far.rect(276, 112, 282, 124, "peri")
for k in range(10): far.rect(279 - k // 3, 103 + k, 280 + k // 3, 104 + k, "slate")
far.rect(278, 115, 280, 118, "slate", "cream", 204); far.rect(270, 121, 276, 122, "white"); far.rect(282, 121, 288, 122, "white")
for x, y in ((296, 127), (308, 124), (340, 117), (236, 137), (222, 138)):
    far.rect(x, y, x + 11, y + 12, "peri"); far.rect(x + 8, y, x + 11, y + 12, "slate")
    for k in range(5): far.rect(x - 1 + k, y - 1 - k, x + 12 - k, y - k, "white")
    for q in (2, 5): far.rect(x + q, y + 3, x + q + 2, y + 6, "slate", "cream", next(rooms))
nightfall(far)

# ---- the street ----------------------------------------------------------------------------------------------------------------
st = Sheet()
st.rect(0, 200, W, H, "white")
LEFT = lambda y: np.interp(y, [128, 201], [350, 294]); RIGHT = lambda y: np.interp(y, [128, 201], [374, 366])
# houses higher up
house(st, 322, 352, 156, 126, "peri", "slate", 9, "gable", 2, 1, (4, 6), 6, 12, "haze")
house(st, 372, 402, 152, 124, "mauve", "plum", 9, "side", 2, 1, (4, 6), 8, 12, "haze", side_right=False); chimney(st, 390, 118, 6, "plum", 5)
house(st, 286, 330, 178, 142, "mauve", "plum", 14, "gable", 2, 2, (6, 8), 5, 15, "peach"); chimney(st, 296, 134, 8, "plum")
# the stairs between them, flight after flight
y = 202.0
while y > 129:
    t = (y - 128) / 73; step = 1.9 + 2.2 * t; a, b = int(y - step), int(y); l, r = LEFT(y), RIGHT(y)
    landing = any(abs(y - q) < step * .6 for q in (179, 156))
    st.rect(l, a, r, b, "haze"); st.rect(l, a, r, a + max(1, round(step * .5)), "white")
    if landing: st.rect(l - 3, a, r + 2, b + 1, "white"); st.rect(l - 3, b, r + 2, b + 1, "peri")
    y -= step
for y in range(129, 202): # low walls on both sides
    l, r = LEFT(y), RIGHT(y); w_ = 2 + (y - 128) // 24
    st.rect(l - w_, y, l, y + 1, "slate"); st.rect(r, y, r + w_, y + 1, "slate")
    st.px(l - w_, y, "white"); st.px(r + w_ - 1, y, "mist")
mid = lambda y: (LEFT(y) + RIGHT(y)) / 2 + 3
for y in range(131, 197): st.px(mid(y), y - 7 - (y - 128) // 14, "ink")
for y in (196, 186, 176, 167, 158, 150, 143, 137): h = 7 + (y - 128) // 14; st.rect(mid(y), y - h, mid(y) + 1, y, "ink")
st.rect(354, 119, 355, 129, "ink"); st.rect(353, 116, 356, 119, "mist", "cream", TOP)
# nearer houses, left of the stairs
house(st, 30, 134, 202, 138, "coral", "mauve", 15, "side", 4, 3, (7, 10), 9, 19, "peach", "teal"); chimney(st, 58, 128, 9, "mauve", 8)
dormer(st, 88, 136, "coral", "mauve")
house(st, 134, 216, 202, 146, "slate", "indigo", 11, "side", 4, 2, (6, 9), 12, 22, "mist", "indigo"); chimney(st, 196, 138, 6, "indigo", 7)
house(st, 214, 300, 202, 147, "peach", "coral", 13, "side", 4, 2, (7, 10), 12, 23, "cream", "teal", side_w=8); chimney(st, 232, 139, 8, "coral", 7)
for x, y_, n in ((146, 141, 14), (170, 138, 9), (244, 141, 16), (270, 138, 8), (222, 143, 9)): st.rect(x, y_, x + n, y_ + 1, "mist")
st.rect(268, 180, 282, 202, "plum"); st.rect(270, 182, 280, 202, "teal"); st.rect(272, 184, 278, 189, "night", "amber", next(rooms)); st.rect(266, 178, 284, 180, "white")
# right of the stairs
house(st, 374, 444, 202, 128, "coral", "mauve", 15, "gable", 3, 4, (7, 10), 6, 18, "peach", "deep", side_right=False, side_w=7)
house(st, 442, 530, 202, 104, "peach", "coral", 18, "side", 4, 5, (7, 11), 9, 19, "cream", "mauve", side_right=False, side_w=6); dormer(st, 452, 101, "peach", "coral"); dormer(st, 490, 101, "peach", "coral")
house(st, 528, 600, 202, 116, "mauve", "plum", 16, "side", 3, 4, (7, 11), 9, 19, "peach", side_right=False)
# balcony with a rail
st.rect(386, 169, 438, 172, "plum"); st.rect(386, 167, 438, 169, "white")
for x in range(386, 438, 4): st.rect(x, 158, x + 1, 168, "ink")
st.rect(386, 157, 438, 158, "ink")
# a small shop on the ground floor of the tall house, and the door beside the stairs
st.rect(450, 178, 512, 202, "plum"); st.rect(454, 183, 492, 199, "night", "cream", 202); st.rect(472, 183, 473, 199, "plum"); st.rect(497, 183, 508, 202, "deep"); st.rect(499, 185, 506, 193, "night", "amber", 202)
for k, x in enumerate(range(448, 514, 6)): st.rect(x, 174, x + 6, 181, "red" if k % 2 else "cream"); st.rect(x + 1, 181, x + 5, 182, "red" if k % 2 else "cream")
st.rect(447, 171, 515, 174, "white")
for x, h, c in ((457, 6, "red"), (464, 9, "teal"), (476, 7, "coral"), (483, 10, "teal")): st.rect(x, 199 - h, x + 5, 199, "ink", c, 202)
st.rect(391, 181, 404, 202, "plum"); st.rect(393, 183, 402, 202, "red"); st.rect(395, 185, 400, 190, "night", "cream", next(rooms)); st.rect(389, 179, 406, 181, "white")
# lamps on the walls of the stairs
def post(s, x, y, tall, circuit): s.rect(x, y - tall, x + 1, y, "ink"); s.rect(x - 1, y - tall - 5, x + 2, y - tall, "ink"); s.rect(x - 1, y - tall - 4, x + 2, y - tall - 1, "mist", "cream", circuit); s.rect(x - 1, y - tall - 6, x + 2, y - tall - 5, "white")
post(st, 371, 203, 28, FOOT); post(st, 372, 203, 28, FOOT); post(st, 333, 157, 16, MIDDLE)
for cx, cy, rx, ry, c in ((352, 200, 36, 9, FOOT), (336, 160, 15, 7, MIDDLE), (358, 130, 10, 4, TOP)): (pool if ry < 10 else Sheet.glow)(st, st.disc(cx, cy, rx, ry), c, st.disc(cx, cy, rx * .5, ry * .5) if ry < 10 else None)
# the road, the wall foot, the rails the tram runs on
for x in range(0, W):
    if not LEFT(201) - 5 < x < RIGHT(201) + 5: st.rect(x, 201, x + 1, 203 + int(rng.random() < .3), "mist")
for q in (210, 215): st.rect(0, q, W, q + 1, "slate"); st.rect(0, q + 1, W, q + 2, "haze")
nightfall(st)

# ---- the platform ----------------------------------------------------------------------------------------------------------------
pf = Sheet()
front = lambda x: 217 + 31 * max(0, 1 - x / 500) ** 1.5
rough = wobble(W, 8, 1.2, 11)
for x in range(W):
    f = int(front(x) + rough[x] * .4); pf.rect(x, 217, x + 1, H, "white"); pf.rect(x, 217, x + 1, 218, "mist")
    pf.rect(x, f, x + 1, f + 1, "mist"); pf.rect(x, f + 1, x + 1, f + 4, "peri"); pf.rect(x, f + 4, x + 1, f + 5, "haze")
rail = lambda x, k: front(x) + 5 + (4 + 7 * k) * (.35 + .75 * max(0, 1 - x / 560) ** 1.1) + 3 * k * 0
for k in (0, 1):
    for x in range(W): y = int(rail(x, k * 1.4) + 1); pf.px(x, y, "slate"); pf.px(x, y + 1, "haze")
for x0, y0, n in ((250, 252, 26), (330, 246, 18), (420, 250, 30), (140, 262, 30), (300, 262, 40), (380, 236, 12), (470, 238, 20)): pf.rect(x0, y0, x0 + n, y0 + 1, "mist"); pf.rect(x0 + 5, y0 + 1, x0 + n - 8, y0 + 2, "mist")
# the sweeper's work: paving that comes to light in three pieces; under the shelter's roof there is never any snow
def paved(x, y): return "peri" if y in (222, 226) or (x + (y // 4 % 2) * 11) % 22 == 0 else "haze"
for n, (x0, x1) in enumerate(((284, 322), (322, 360), (360, 392))):
    for y in range(221, 230):
        for x in range(x0, x1):
            if y < front(x) - 2: pf.px(x, y, "mist", paved(x, y), SWEPT + n)
for y in range(219, 230):
    for x in range(140, 256): pf.px(x, y, paved(x, y))

# shelter
X0, X1, EAVE = 140, 256, 170
arch = lambda x: 9 * (1 - ((x - 198) / 68) ** 2)
pf.rect(X0 + 3, 202, X1 - 3, 219, "plum")
for x in range(X0 + 3, X1 - 3, 7): pf.rect(x, 203, x + 1, 219, "ink")
pf.rect(X0 + 3, 200, X1 - 3, 203, "coral"); pf.rect(X0 + 3, 219, X1 - 3, 221, "plum")
pf.rect(X0 + 3, 174, 173, 201, "mauve")
for x in range(X0 + 3, 173, 7): pf.rect(x, 174, x + 1, 201, "plum")
for x in (173, 199, 225, 250): pf.rect(x, 172, x + 2, 202, "plum")
pf.rect(173, 181, 251, 182, "plum")
for x0 in (178, 204, 230): # light on the glass
    for k in range(9): pf.rect(x0 + 12 - k, 185 + k, x0 + 14 - k, 186 + k, "mist", "haze", SHELTER)
# timetable: a frame with lines
pf.rect(149, 180, 168, 199, "ink"); pf.rect(150, 181, 167, 198, "cream"); pf.rect(152, 183, 165, 186, "red")
for y in range(188, 197, 2): pf.rect(152, y, 157, y + 1, "slate"); pf.rect(159, y, 165 - (y % 3), y + 1, "slate")
# bench
pf.rect(177, 204, 242, 206, "mauve"); pf.rect(177, 207, 242, 209, "mauve"); pf.rect(177, 204, 242, 205, "coral"); pf.rect(177, 206, 242, 207, "plum"); pf.rect(177, 209, 242, 210, "plum"); pf.rect(176, 214, 243, 216, "coral"); pf.rect(176, 216, 243, 217, "mauve"); pf.rect(176, 217, 243, 218, "plum")
pf.rect(178, 218, 241, 222, "ink")
for x in (180, 208, 237): pf.rect(x, 209, x + 2, 226, "ink")
# posts and the roof
for x in (X0, X1 - 4): pf.rect(x, 168, x + 4, FEET + 1, "plum"); pf.rect(x, 168, x + 1, FEET + 1, "mauve"); pf.rect(x - 1, FEET - 1, x + 5, FEET + 2, "ink")
for x in range(130, 267): t = int(EAVE - arch(x)); pf.rect(x, t, x + 1, 171, "plum"); pf.px(x, 171, "ink"); pf.px(x, 172, "ink")
pf.rect(130, 168, 267, 169, "mauve")
pf.snow(129, 268, lambda x: EAVE - arch(x), 6, 4, 1.8, "aqua"); pf.icicles(132, 266, 173, 5, 6, .33)
# lamp under the roof
pf.rect(197, 173, 199, 176, "ink"); pf.rect(192, 176, 204, 178, "ink"); pf.rect(194, 178, 202, 180, "mist", "white", SHELTER)
# the clock on its post
pf.rect(275, 178, 278, FEET, "ink"); pf.rect(273, FEET - 3, 280, FEET + 1, "ink"); pf.put(pf.disc(276.5, 169.5, 10.5), "ink"); pf.put(pf.disc(276.5, 169.5, 8.5), "white"); pf.b[pf.disc(276.5, 169.5, 8.5)] = IX["white"]
face = pf.disc(276.5, 169.5, 8.5); pf.put(face, "white", "cream", 200)
for a in range(12): pf.px(276.5 + 7.2 * math.sin(a * math.pi / 6), 169.5 - 7.2 * math.cos(a * math.pi / 6), "slate")
pf.snow(268, 286, lambda x: 160 + abs(x - 276.5) ** 2 * .06, 3, 9, .8, "mist")
# the lamp post on the right
pf.lamp(420, 225, 54, POST); pf.rect(418, 196, 424, 198, "ink")
# lamp light
pool(pf, pf.poly([(140, 219), (256, 219), (256, 230), (140, 230)]), SHELTER, pf.disc(198, 224, 46, 7))
pf.glow(pf.poly([(142, 174), (252, 174), (252, 222), (142, 222)]), SHELTER, pf.poly([(180, 176), (216, 176), (230, 203), (168, 203)]))
pool(pf, pf.disc(198, 230, 92, 13), SHELTER, pf.disc(198, 228, 58, 8)); pool(pf, pf.disc(421, 226, 46, 8), POST, pf.disc(421, 225, 24, 4))
nightfall(pf)

# ---- before the platform ----------------------------------------------------------------------------------------------------------
fr = Sheet()
low = wobble(W, 21, 3, 31)
for x in range(W):
    y = int(np.interp(x, [0, 88, 150, 230, 400, 470, 560], [240, 244, 254, 266, 266, 252, 238]) + low[x]); fr.rect(x, y, x + 1, H, "white"); fr.rect(x, y + 7 + int(low[x]), x + 1, H, "mist")
tips = []
def branch(x, y, angle, long, thick, r):
    for k in range(int(long)):
        angle += r.uniform(-.09, .09) + (.05 if x > 122 and math.cos(angle) > 0 else 0) * (-1 if math.sin(angle) < 0 else 1); x += math.cos(angle); y += math.sin(angle)
        if x > 139 or (thick < 6 and y > 190): return
        t = max(1, round(thick * (1 - .35 * k / long))); fr.rect(x - t // 2, y, x - t // 2 + t, y + 1, "ink" if t < 4 else "plum")
        if t >= 4: fr.px(x - t // 2, y, "ink"); fr.px(x - t // 2 + t - 1, y, "mauve")
        if thick < 4 and k % 11 == 7: tips.append((x, y))
        if thick > 1.2 and k > long * .35 and r.random() < .06: branch(x, y, angle + r.choice([-1, 1]) * r.uniform(.5, 1.0), long * r.uniform(.45, .7), thick * .55, r)
    if thick > 1.2: [branch(x, y, angle + d, long * .68, thick * .62, r) for d in (-r.uniform(.3, .55), r.uniform(.3, .55))]
branch(104, 248, -math.pi / 2, 66, 8, np.random.default_rng(7))
wood = fr.b == IX["ink"]
for y in range(1, 235):
    for x in range(1, W - 1):
        if wood[y, x] and fr.b[y - 1, x] == NONE and wood[y, x - 1] and (wood[y, x + 1] or fr.b[y, x + 1] != NONE): fr.px(x, y - 1, "white")
for n, (x, y) in enumerate(tips): c, off = (("red", "mauve"), ("amber", "coral"), ("aqua", "teal"), ("cream", "peach"))[n % 4]; fr.rect(x, y + 1, x + 2, y + 3, off, c, 250 + n % 4)
# the letter box
fr.rect(446, 224, 460, 246, "red"); fr.rect(456, 224, 460, 246, "mauve"); fr.rect(449, 229, 455, 231, "ink"); fr.rect(451, 246, 455, 256, "ink"); fr.snow(444, 462, 224, 4, 3, .8, "aqua")
nightfall(fr)

# ---- the tram --------------------------------------------------------------------------------------------------------------------
TW, TH, DOOR = 188, 64, 84
tr = Sheet(TW, TH)
tr.rect(6, 12, 182, 57, "red"); tr.rect(4, 16, 184, 54, "red")
tr.rect(5, 12, 183, 38, "cream", "peach", 1); tr.rect(4, 38, 184, 40, "cream"); tr.rect(4, 52, 184, 53, "amber"); tr.rect(4, 54, 184, 57, "plum")
tr.rect(2, 9, 186, 12, "plum"); tr.rect(14, 5, 174, 9, "mauve"); [tr.rect(x, 6, x + 7, 8, "plum") for x in range(20, 168, 12)]; tr.rect(1, 8, 15, 10, "white"); tr.rect(173, 8, 187, 10, "white"); tr.snow(13, 175, 4, 2, 7, 1, "mist")
for x in (9, 26, 45, 64, 107, 126, 145, 165): w_ = 14 if x in (9, 165) else 16; tr.rect(x - 1, 15, x + w_ + 1, 37, "mauve", "coral", 1); tr.rect(x, 16, x + w_, 36, "slate", "cream", 1); tr.rect(x, 16, x + w_, 19, "indigo", "amber", 1); [tr.rect(x + 9 - k, 22 + k, x + 11 - k, 23 + k, "peri", "cream", 1) for k in range(7)]
for x in (31, 157): tr.rect(x, 43, x + 1, 50, "coral")
tr.rect(DOOR - 1, 14, DOOR + 21, 57, "plum"); tr.rect(DOOR, 16, DOOR + 20, 57, "night", "peach", 1); tr.rect(DOOR, 46, DOOR + 20, 57, "indigo", "coral", 1); tr.rect(DOOR + 9, 16, DOOR + 10, 57, "amber"); tr.rect(DOOR - 2, 57, DOOR + 22, 60, "ink")
for x in (42, 146):
    tr.put(tr.disc(x, 57.5, 6.5), "ink"); tr.put(tr.disc(x, 57.5, 3), "slate")
tr.rect(20, 57, 64, 59, "ink"); tr.rect(124, 57, 168, 59, "ink"); tr.rect(0, 53, 5, 56, "ink"); tr.rect(183, 53, 188, 56, "ink")
for x in (4, 180): tr.rect(x, 42, x + 4, 46, "mist", "white", 1)
lit = np.where(tr.i == 1, tr.g, tr.b); lit[:12][lit[:12] == IX["white"]] = IX["mist"]
heads = {"head0": ["..kkk..", ".kkkkk.", ".kkkfk.", ".kkkff.", "..kff..", ".ppppp.", "ppppppp", "ppppppp"], "head1": [".iiiii.", "iiiiiii", "..kff..", "..kff..", "...ff..", ".iiiii.", "iiiiiii", "iiiiiii"], "head2": ["...q...", "..qqq..", ".qqqqq.", "..mff..", "...ff..", ".rrrrr.", "rrrrrrr", "rrrrrrr"]}
props = {"tram": tr.b, "tramLit": lit, **{k: letters(v) for k, v in heads.items()},
    "scarf": letters(["....aaaaaa............", "..aacccaaaaaaaaa......", ".aaaaaaaaaccccaaaaa...", ".aaoooaaaaaaaaaaaaaaa.", ".aaaa.ooooaaaaooooooo.", ".aaaa.................", ".aaca.................", "..aaca................", "..rrrr................", "..aaaa................", "..rrrr................", "..aaaa................", "..a.aa................"]),
    "driver": letters(["..iiiiiii.", ".iiiiiaii.", ".nnnnnnnnn", "..kffffk..", "..kffkff..", "...fffff..", "...ffkk...", "..mmmmm...", ".iiiiiii..", "iiiiiiiii.", "iiiiiiaii.", "iiiiiiiii."]),
    "cap": letters([".wwwwwwww.", "wkkkakkkkw", ".wwwwwwww.", "..rrrrrr..", "..mrrrrm.."]), "lantern": letters(["..k..", ".kkk.", ".aca.", ".aca.", ".aaa.", "kkkkk"])}
# small people on the stairs, in three sizes with two steps each
def folk(coat, dark, hat, tall):
    out = []
    for step in (0, 1):
        g = Sheet(7, tall); m = 3 if tall > 7 else 2; body = tall * 6 // 10
        g.rect(2, 0, 2 + m, 1, hat); g.rect(2, 1, 2 + m, max(2, tall // 4), "peach"); g.rect(1 if tall > 9 else 2, max(2, tall // 4), 3 + m if tall > 9 else 2 + m, max(2, tall // 4) + body - 1, coat); g.rect(1 if tall > 9 else 2, max(2, tall // 4), 2 if tall > 9 else 3, max(2, tall // 4) + body - 1, dark)
        g.rect(2, max(2, tall // 4) + body - 1, 3, tall - step, "ink"); g.rect(2 + m - 1, max(2, tall // 4) + body - 1, 2 + m, tall - 1 + step, "ink"); out.append(g.b)
    return out
for name, coat, dark, hat in (("a", "red", "mauve", "cream"), ("b", "teal", "deep", "amber"), ("c", "slate", "indigo", "coral"), ("l", "plum", "ink", "ink")):
    for size, tall in (("L", 15), ("M", 11), ("S", 7)):
        for step, art in enumerate(folk(coat, dark, hat, tall)): props[f"{name}{size}{step}"] = art
people, at = sheet(props)
write("stop", {"far": far.pack(), "street": st.pack(), "platform": pf.pack(), "front": fr.pack(), "props": people}, {"props": at, "smoke": smoke})

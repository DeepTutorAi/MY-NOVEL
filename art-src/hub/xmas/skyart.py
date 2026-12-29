# Clouds: heaped round lumps, lit from the moon's side, flat below, with torn streaks beside them. 255 = nothing.
import numpy as np, math, os; from pal import *; os.makedirs("wip", exist_ok=True)
def lump(a, x, y, rad, floor, tones=("pinkl", "pinkm", "pinkd")):
    h, w_ = a.shape
    for yy in range(int(y - rad), int(y + rad) + 1):
        for xx in range(int(x - rad), int(x + rad) + 1):
            dx, dy = (xx - x) / rad, (yy - y) / rad; d = dx * dx + dy * dy
            if d > 1 or yy > floor(xx) or not (0 <= yy < h): continue
            t = dx * .35 - dy * .85 + (((xx + yy * 2) % 4) - 1.5) * .05; low = (floor(xx) - yy) / 9; a[yy, xx % w_] = IX[tones[0] if t > .02 and low > .45 else tones[1] if t > -.55 and low > .12 else tones[2]]
def bank(a, cx, cy, wide, tall, seed, slope=0.0):
    r = np.random.default_rng(seed); floor = lambda x: cy + slope * (x - cx) + 1.2 * math.sin(x * .3); L = []
    for k in range(int(wide / 5)): u = r.uniform(-1, 1); e = (1 - u * u) ** .7; L.append((cx + u * wide / 2, cy - tall * e * r.uniform(.1, .86), r.uniform(.16, .34) * tall * (.45 + .75 * e) + 2))
    for x, y, q in sorted(L, key=lambda t: t[1]): lump(a, x, y, q, floor)
    for k in range(5):
        s = 1 if r.random() < .5 else -1; x0 = cx + s * wide * r.uniform(.3, .5); n = int(r.uniform(14, 34)); y = cy - r.uniform(-1, 4)
        for i in range(n):
            t = i / n; th = max(1, round(2.6 * (1 - t))); [a.__setitem__((min(a.shape[0] - 1, max(0, int(y + slope * s * i + j))), int(x0 + s * i) % a.shape[1]), IX["pinkm" if j < th - 1 or th == 1 else "pinkd"]) for j in range(th)]
def streak(a, x, y, n, seed):
    r = np.random.default_rng(seed)
    for i in range(n): t = i / n; th = round(3.4 * math.sin(math.pi * min(1, t * 1.05)) * (1 - .4 * t)); [a.__setitem__((int(y - i * .10 + j), int(x + i) % a.shape[1]), IX["pinkl" if j == 0 else "pinkm"]) for j in range(max(1, th))]
far = np.full((200, 720), 255, np.uint8); bank(far, 205, 150, 104, 52, 3, .02); bank(far, 395, 142, 118, 58, 8, -.03); bank(far, 620, 148, 120, 50, 5, .0); bank(far, 60, 146, 96, 44, 12, .02); streak(far, 330, 92, 34, 2); streak(far, 478, 96, 46, 4); streak(far, 120, 92, 38, 6); np.save("wip/clouds.npy", far)

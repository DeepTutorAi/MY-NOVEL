# All pictures the materials use, drawn from numbers. python tex.py
import math, os, random, numpy as np; os.makedirs("tex", exist_ok=True)
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter as gf, zoom
R = random.Random(5); N = np.random.default_rng(5)
def fbm(h, w, base=4, oct=7, k=.55, ax=1.0):
    a = np.zeros((h, w), np.float32); amp = 1; tot = 0
    for o in range(oct):
        n = base * 2 ** o; ny, nx = max(2, int(n * h / w / ax)) + 2, n + 2
        if n > w: break
        g = N.random((ny, nx)).astype(np.float32); z = zoom(g, (h / (ny - 1.5), w / (nx - 1.5)), order=3 if o < 5 else 1)[:h, :w]; a += np.pad(z, ((0, h - z.shape[0]), (0, w - z.shape[1])), "edge") * amp; tot += amp; amp *= k
    a /= tot; return (a - a.min()) / (a.max() - a.min())
def save(a, p): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save("tex/" + p); print(p, a.shape)
def srgb(a): return np.power(np.clip(a, 0, 1), 1 / 2.2)

def sky(name, w, h, moon=None, stars=1.0, milky=0.0, cloud=0.0, top=(.016, .034, .105), low=(.055, .115, .245)):
    y = np.linspace(0, 1, h)[:, None, None]; a = (np.array(top) * (1 - y) + np.array(low) * y).astype(np.float32) * np.ones((h, w, 1), np.float32); f = fbm(h, w, 3, 7)
    if milky:
        yy, xx = np.mgrid[0:h, 0:w] / h; d = (yy - .52) + (xx - w / h / 2) * .42 + (f - .5) * .30; b = np.exp(-(d / .15) ** 2) * milky; dust = fbm(h, w, 5, 7, .62); b2 = b * np.clip(1.25 - 1.5 * np.exp(-(d / .045) ** 2) * dust, .15, 1.3)
        a += b2[..., None] * np.array([.075, .095, .19]) + (b2 * np.clip(dust - .55, 0, 1) * 2)[..., None] * np.array([.16, .10, .17]); dens = .35 + 1.8 * b
    else: dens = np.ones((h, w))
    s = np.zeros((h, w), np.float32)
    for n, lo, hi, sig in ((int(w * h / 900 * stars), .10, .6, .55), (int(w * h / 9000 * stars), .5, 1.8, .8), (int(w * h / 60000 * stars), 3, 11, 1.25)):
        q = np.zeros((h, w), np.float32); ys, xs = N.integers(0, h, n), N.integers(0, w, n); keep = N.random(n) * 1.6 < dens[ys, xs]; q[ys[keep], xs[keep]] = (lo + (hi - lo) * N.random(n) ** 3)[keep] * (2 * math.pi * sig * sig); s += gf(q, sig)
    tint = fbm(h, w, 40, 2)[..., None]; a += s[..., None] * (np.array([.75, .86, 1.0]) * tint + np.array([1, .88, .72]) * (1 - tint))
    if cloud:
        c = np.clip((fbm(h, w, 3, 8, .58, .45) - .5) * 3.4, 0, 1) * cloud; lit = np.array([.10, .16, .27])
        if moon: yy, xx = np.mgrid[0:h, 0:w]; r = np.hypot(xx - moon[0] * w, yy - moon[1] * h) / w; lit = lit[None, None] * (.6 + 3.2 * np.exp(-r[..., None] * 4.2))
        a = a * (1 - c[..., None] * .85) + c[..., None] * lit
    if moon:
        yy, xx = np.mgrid[0:h, 0:w]; r = np.hypot(xx - moon[0] * w, yy - moon[1] * h) / w; a += (np.exp(-r * 9) * .30 + np.exp(-r * 28) * .55)[..., None] * np.array([.55, .74, 1.0]); m = np.clip((moon[2] - r) * w / 1.6 + .5, 0, 1); mar = fbm(h, w, 14, 5)
        a = a * (1 - m[..., None]) + (m * (.70 + .42 * mar) * np.sqrt(np.clip(1.12 - (r / moon[2]) ** 2 * .55, .1, 1)))[..., None] * np.array([1.0, .96, .86])
    save(srgb(a), name)
sky("dome.png", 2400, 1500, None, 1.25, 1.0, 0, (.007, .015, .072), (.018, .044, .15))
sky("win-moon.png", 900, 1500, (.53, .475, .105), .7, 0, .75, (.010, .026, .095), (.034, .085, .21))
sky("win-star.png", 900, 1500, None, 1.0, .5, .55, (.010, .026, .095), (.034, .085, .21))

# --- the floor: R brass, G pale stone, B joints; the picture spans 8.4 m
Z = 4096; C = Z / 2; U = Z / 8.4
def disc(d, r, **k): d.ellipse([C - r * U, C - r * U, C + r * U, C + r * U], **k)
def ringd(d, r, w, fill=255): disc(d, r + w / 2, fill=fill); disc(d, r - w / 2, fill=0)
def P(r, a): return (C + r * U * math.sin(math.radians(a)), C - r * U * math.cos(math.radians(a)))
br, st, jo = [Image.new("L", (Z, Z), 0) for _ in range(3)]; b, s, j = map(ImageDraw.Draw, (br, st, jo))
for r in np.arange(3.05, 6.2, .52):  # paving outside the rose: rings of slabs
    n = max(24, int(r * 9)); o = R.random() * 9; disc(j, r, outline=255, width=4)
    for i in range(n): j.line([P(r, o + i * 360 / n), P(r + .52, o + i * 360 / n)], fill=255, width=4)
disc(j, 3.04, fill=0); disc(s, 2.82, fill=150); disc(s, 2.34, fill=0)
for i in range(36): j.line([P(2.34, i * 10), P(2.82, i * 10)], fill=255, width=3)
for r, w in ((2.86, .062), (2.76, .016), (2.40, .016), (2.31, .040), (1.52, .020), (1.45, .010), (.60, .026)): lay = Image.new("L", (Z, Z), 0); ringd(ImageDraw.Draw(lay), r, w); br.paste(255, mask=lay)
b = ImageDraw.Draw(br)
for i in range(360): b.line([P(2.40, i), P(2.40 + (.12 if i % 10 == 0 else .075 if i % 5 == 0 else .04), i)], fill=255, width=6 if i % 10 == 0 else 3)
for i in range(12):  # twelve small star houses in the pale ring
    a = 15 + i * 30; q = Image.new("L", (Z, Z), 0); d = ImageDraw.Draw(q); x, y = P(2.60, a); d.ellipse([x - .125 * U, y - .125 * U, x + .125 * U, y + .125 * U], fill=255); d.ellipse([x - .108 * U, y - .108 * U, x + .108 * U, y + .108 * U], fill=0); br.paste(255, mask=q); s.ellipse([x - .108 * U, y - .108 * U, x + .108 * U, y + .108 * U], fill=0)
    pt = [(x + R.uniform(-.075, .075) * U, y + R.uniform(-.075, .075) * U) for _ in range(5)]; b.line(pt, fill=230, width=5)
    for u, v in pt: rr = R.uniform(6, 12); b.ellipse([u - rr, v - rr, u + rr, v + rr], fill=255)
def ray(r, a, w, r0=0.0):
    tip, base, l, q = P(r, a), P(r0, a), P(w, a - 45 if r0 == 0 else a - 45), P(w, a + 45); s.polygon([base, l, tip], fill=255); s.polygon([base, q, tip], fill=0); j.polygon([base, q, tip], fill=0)
    b.polygon([base, l, tip, q], fill=0)
    for p in ([base, tip], [l, tip], [q, tip], [base, l], [base, q]): b.line(p, fill=255, width=9)
for i in range(16): ray(1.40, 11.25 + i * 22.5, .20)
for i in range(8): ray(1.86, 22.5 + i * 45, .25)
for i in range(4): ray(2.24, 45 + i * 90, .32)
for i in range(4): ray(2.98, i * 90, .40)
s.ellipse([C - .22 * U, C - .22 * U, C + .22 * U, C + .22 * U], fill=0); b.ellipse([C - .22 * U, C - .22 * U, C + .22 * U, C + .22 * U], fill=255); b.ellipse([C - .185 * U, C - .185 * U, C + .185 * U, C + .185 * U], fill=0)
for i in range(8): b.polygon([P(.17, i * 45), P(.045, i * 45 + 22.5), P(0, 0), P(.045, i * 45 - 22.5)], fill=255)
Image.merge("RGB", (br, st, jo)).save("tex/compass.png")

# --- parchment, hands and drawings
def parch(w, h, edge=.5):
    f = fbm(h, w, 5, 7, .6); g = fbm(h, w, 60, 4); a = np.array([.70, .585, .395]) * (.78 + .30 * f[..., None] + .09 * g[..., None]); y, x = np.mgrid[0:h, 0:w]; e = np.minimum.reduce([x / w, 1 - x / w, y / h, 1 - y / h]); v = np.exp(-e * 22) * edge * (.6 + .8 * f); return a * (1 - v[..., None] * np.array([.55, .72, .9]))
def hand(d, x0, x1, y, h, ink, w, gap=.12):
    """a line of invented letters: loops and strokes, no real script"""
    x = x0
    while x < x1:
        n = R.randint(2, 7)
        for _ in range(n):
            if x > x1: break
            k = R.random(); q = h * R.uniform(.34, .5)
            if k < .35: d.arc([x, y - q, x + q, y], R.uniform(0, 90), R.uniform(200, 340), fill=ink, width=w)
            elif k < .6: d.line([(x + q * .2, y), (x + q * .45, y - h * R.uniform(.5, .95))], fill=ink, width=w); d.arc([x, y - q, x + q, y], 10, 170, fill=ink, width=w)
            else: d.line([(x, y - q), (x + q * .3, y), (x + q * .8, y - q * .8)], fill=ink, width=w)
            x += q * R.uniform(.85, 1.15)
        x += h * R.uniform(.35, .7)
W, H = 1100, 1400
def page(left):
    base = Image.fromarray((srgb(parch(W, H)) * 255).astype(np.uint8)); d = ImageDraw.Draw(base); gl = Image.new("L", (W, H), 0); q = ImageDraw.Draw(gl); ink = (84, 56, 34)
    if left:
        cx, cy, r = W * .5, H * .40, W * .39
        def c(k, w): q.ellipse([cx - r * k, cy - r * k, cx + r * k, cy + r * k], outline=255, width=w)
        for k, w in ((1, 9), (.95, 3), (.82, 5), (.60, 4), (.36, 4), (.10, 6)): c(k, w)
        for i in range(72): a = math.radians(i * 5); k = .87 if i % 6 == 0 else .90; q.line([(cx + r * k * math.sin(a), cy - r * k * math.cos(a)), (cx + r * .95 * math.sin(a), cy - r * .95 * math.cos(a))], fill=255, width=6 if i % 6 == 0 else 3)
        ox, oy, rr = cx + r * .13, cy - r * .17, r * .58; q.ellipse([ox - rr, oy - rr, ox + rr, oy + rr], outline=255, width=6)
        for i in range(12): a = math.radians(i * 30 + 9); q.line([(ox + rr * .88 * math.sin(a), oy - rr * .88 * math.cos(a)), (ox + rr * math.sin(a), oy - rr * math.cos(a))], fill=255, width=4)
        for i in range(8): a = math.radians(i * 45); k = .58 if i % 2 == 0 else .34; q.line([(cx, cy), (cx + r * k * math.sin(a), cy - r * k * math.cos(a))], fill=235, width=5 if i % 2 == 0 else 3)
        a = math.radians(38); q.line([(cx - r * .93 * math.sin(a), cy + r * .93 * math.cos(a)), (cx + r * .93 * math.sin(a), cy - r * .93 * math.cos(a))], fill=255, width=10)
        for _ in range(16): a, k = R.random() * 6.283, R.uniform(.2, .8); x, y, z = cx + r * k * math.sin(a), cy - r * k * math.cos(a), R.uniform(5, 13); q.polygon([(x, y - z * 1.7), (x + z * .4, y - z * .4), (x + z * 1.7, y), (x + z * .4, y + z * .4), (x, y + z * 1.7), (x - z * .4, y + z * .4), (x - z * 1.7, y), (x - z * .4, y - z * .4)], fill=255)
        for i in range(7): hand(d, W * .13, W * (.87 if i < 6 else .55), H * .765 + i * 42, 30, ink, 3)
    else:
        for i in range(4): hand(d, W * .13, W * .87, H * .115 + i * 42, 30, ink, 3)
        def bird(x, y, z, tilt):   # two tapering wings and a short body
            for sg in (-1, 1):
                p = [(t, -math.sin(t * 2.5) * .46 + t * t * .30) for t in np.linspace(0, 1, 16)]; c, v = math.cos(tilt), math.sin(tilt)
                for i in range(15): (a0, b0), (a1, b1) = p[i], p[i + 1]; f = lambda a, b: (x + z * (sg * a * c - b * v), y + z * (sg * a * v + b * c)); q.line([f(a0, b0), f(a1, b1)], fill=255, width=max(2, int(z * .15 * (1 - i / 17))))
            q.line([(x, y - z * .05), (x - z * .16, y + z * .30)], fill=255, width=max(3, int(z * .13)))
        for i in range(9):   # the flock comes up from the gutter, growing as it nears
            t = i / 8; bird(W * (.17 + .66 * t), H * (.66 - .30 * t ** .8) + R.uniform(-16, 16), 22 + 44 * t * R.uniform(.85, 1.1), R.uniform(-.25, .15))
            if i in (3, 5, 6, 7): bird(W * (.17 + .62 * t) + R.uniform(-30, 20), H * (.66 - .30 * t ** .8) + 120 + R.uniform(-15, 25), 18 + 32 * t, R.uniform(-.2, .2))
        q.arc([W * .06, H * .30, W * 1.25, H * 1.10], 186, 268, fill=130, width=3)
        for x, y, z in ((.80, .29, 17), (.66, .335, 9), (.90, .40, 10), (.24, .50, 8), (.38, .43, 7), (.72, .62, 9)): x, y = x * W, y * H; q.polygon([(x, y - z * 1.8), (x + z * .35, y - z * .35), (x + z * 1.8, y), (x + z * .35, y + z * .35), (x, y + z * 1.8), (x - z * .35, y + z * .35), (x - z * 1.8, y), (x - z * .35, y - z * .35)], fill=255)
        for i in range(5): hand(d, W * .13, W * (.87 if i < 4 else .42), H * .80 + i * 42, 30, ink, 3)
    m = np.asarray(gl, np.float32) / 255; soft = m + gf(m, 5) * 1.1 + gf(m, 26) * .9 + gf(m, 90) * .5; k = "l" if left else "r"; base.save(f"tex/page-{k}.png"); g = soft[..., None] * np.array([1, .60, .19]); save(np.power(np.clip(g / 1.9, 0, 1), 1 / 2.2), f"glow-{k}.png")
page(True); page(False)
for n in range(4):
    w, h = 520, 740; im = Image.fromarray((srgb(parch(w, h, .7) * 1.02) * 255).astype(np.uint8)); d = ImageDraw.Draw(im); y = 90; ink = (92, 66, 44)
    if n == 1: d.ellipse([130, 100, 390, 360], outline=ink, width=4); d.ellipse([170, 140, 350, 320], outline=ink, width=3); [d.line([(260, 230), (260 + 130 * math.sin(a), 230 - 130 * math.cos(a))], fill=ink, width=2) for a in np.arange(0, 6.28, .785)]; y = 420
    if n == 2:
        pt = [(120, 150), (200, 220), (300, 180), (360, 270), (430, 240)]; d.line(pt, fill=ink, width=3); [d.ellipse([x - 8, v - 8, x + 8, v + 8], fill=ink) for x, v in pt]; y = 350
    while y < h - 70: hand(d, 62, w - (62 if R.random() < .8 else R.randint(120, 280)), y, 22, ink, 2); y += 31
    im.save(f"tex/sheet-{n}.png")
A = 300; m = Image.new("RGB", (A * 7, A)); g = Image.new("L", (A * 7, A), 0); f = fbm(A, A * 7, 20, 5); m = Image.fromarray((srgb(np.array([.018, .045, .16]) * (.6 + .9 * f[..., None])) * 255).astype(np.uint8)); d = ImageDraw.Draw(g)
for i in range(7):
    k = R.randint(5, 7); pt = [(A * i + A * (.2 + .6 * t / (k - 1)) + R.uniform(-14, 14), A * .5 + math.sin(t * 1.3 + i * 1.7) * A * .17 + R.uniform(-18, 18)) for t in range(k)]; d.line(pt, fill=130, width=4); e = R.randrange(1, k - 1); q = (pt[e][0] + R.uniform(-40, 40), pt[e][1] + R.choice([-70, 70])); d.line([pt[e], q], fill=130, width=4)
    for x, y in pt + [q]: z = R.uniform(6, 13); d.polygon([(x, y - z * 1.6), (x + z * .4, y - z * .4), (x + z * 1.6, y), (x + z * .4, y + z * .4), (x, y + z * 1.6), (x - z * .4, y + z * .4), (x - z * 1.6, y), (x - z * .4, y - z * .4)], fill=255)
m.save("tex/medal.png"); a = np.asarray(g, np.float32) / 255; a = a + gf(a, 7) * .8; save(srgb(a[..., None] * np.array([.95, .72, .36]) / 1.7), "medal-glow.png")

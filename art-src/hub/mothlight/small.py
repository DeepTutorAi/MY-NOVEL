# small.py: packs the moth's pictures into one (paint above, veins below) and makes the moon: slopes and brightness of its near side
import os, numpy as np; [os.makedirs(d, exist_ok=True) for d in ("pack", "peek")]
from PIL import Image
from scipy.ndimage import gaussian_filter
def sheet(fore, hind, extra=None):
    S = Image.new("RGBA", (1484, 1024), (190, 220, 195, 0)); S.paste(fore, (0, 0)); S.paste(hind, (1024, 0))
    if extra: e = extra.resize((1024, 409), Image.LANCZOS); S.paste(e, (0, 615))
    return S.resize((742, 512), Image.LANCZOS)
o = Image.new("RGBA", (742, 1024)); o.paste(sheet(Image.open("out/wing-fore.png"), Image.open("out/wing-hind.png"), Image.open("out/antenna.png")), (0, 0)); o.paste(sheet(Image.open("out/shade-fore.png"), Image.open("out/shade-hind.png")), (0, 512)); o.save("pack/wings.png")
M = 768; R = np.random.default_rng(21); yy, xx = np.mgrid[0:M, 0:M]; X, Y = (xx + .5) / M * 2 - 1, 1 - (yy + .5) / M * 2; r2 = X * X + Y * Y; Z = np.sqrt(np.clip(1 - r2, 0, 1)); P = np.stack([X, Y, Z], -1)
def fbm(seed, slope, lo=2, hi=300): k = np.hypot(*np.meshgrid(np.fft.fftfreq(M) * M, np.fft.fftfreq(M) * M)); a = np.where((k >= lo) & (k < hi), 1 / np.maximum(k, 1) ** slope, 0); f = np.real(np.fft.ifft2(a * np.exp(2j * np.pi * np.random.default_rng(seed).random((M, M))))); return f / f.std()
f1, f2, f3 = fbm(1, 1.9), fbm(2, 1.6, 8), fbm(3, 1.35, 20)
def spot(lon, lat): a, b = np.radians(lon), np.radians(lat); return np.array([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)])
W1, W2, W3, W4 = fbm(11, 2.1), fbm(12, 2.1), fbm(13, 1.5, 9), fbm(14, 1.5, 9); PW = np.stack([X + .052 * W1 + .017 * W3, Y + .052 * W2 + .017 * W4, Z], -1); PW /= np.linalg.norm(PW, axis=-1, keepdims=True)
def away(c, at=P): return np.degrees(np.arccos(np.clip(at @ c, -1, 1)))
# the seas of the near side: longitude, latitude, reach, depth of tone
seas = [(-16, 33, 19, 1), (-40, 40, 11, .8), (17, 28, 11.5, 1), (31, 8.5, 13, 1), (28, 18, 7, .75), (59, 17, 8.2, 1), (51, -8, 11, .95), (40, -3, 8, .8), (35, -15, 7, .85), (-52, 12, 17, .95), (-45, -4, 15, .9), (-57, 28, 13, .85), (-30, 5, 13, .85), (-23, -10, 8, .8), (-17, -21, 11, .9), (-39, -24, 6.8, .95), (4, 13, 6, .7), (3, 3, 4, .5), (-5, 56, 9, .45), (-35, 56, 9, .45), (22, 56, 9, .4), (86, 13, 5, .7), (-3, -2, 5, .35), (-10, 15, 9, .6)]
sea = np.zeros((M, M))
for lon, lat, s, d in seas: k = np.clip((1.36 - away(spot(lon, lat), PW) / s * (1 + .05 * f2)) / .95, 0, 1); k = d * k * k * (3 - 2 * k); sea = 1 - (1 - sea) * (1 - .92 * k)
sea = gaussian_filter(sea, 2.4); tone = .80 + .030 * f1 + .040 * f2 + .032 * f3 - sea * (.41 + .045 * f1 + .030 * f2 - .012 * f3)
h = .0014 * f2 * (1 - .7 * sea) + .0008 * f3 * (1 - .6 * sea); n = 0   # relief in moon radii
for size, count in ((7, 9), (4.2, 34), (2.6, 120), (1.6, 420), (1.0, 900)):
    for _ in range(count):
        c = R.normal(0, 1, 3); c[2] = abs(c[2]); c /= np.linalg.norm(c); px, py = (c[0] + 1) / 2 * M, (1 - c[1]) / 2 * M; w = int(size / 57.3 * M / 2 * 2.6) + 3; a, b, d, e = max(0, int(py) - w), min(M, int(py) + w), max(0, int(px) - w), min(M, int(px) + w)
        if a >= b or d >= e: continue
        s = sea[min(M - 1, int(py)), min(M - 1, int(px))]
        if R.random() < s * .85: continue
        q = np.degrees(np.arccos(np.clip(P[a:b, d:e] @ c, -1, 1))) / size; deep = size / 57.3 * .11 * R.uniform(.5, 1); h[a:b, d:e] += deep * (np.where(q < 1, q ** 2 - 1, 0) * .9 + .45 * np.exp(-((q - 1.02) / .17) ** 2)); tone[a:b, d:e] += .035 * np.exp(-((q - 1.0) / .2) ** 2) * R.uniform(-.3, 1); n += 1
for lon, lat, size, reach, k in ((-11.4, -43.3, 1.7, 70, .36), (-20, 9.6, 1.6, 17, .17), (-38, 8.1, .8, 9, .16), (-47.5, 23.7, .7, 9, .30), (61, -8.9, 2, 16, .12), (47, 16.1, .5, 11, .12), (-9.3, 51.6, 1.7, 5, -.12), (38, -58, 1.2, 15, .10), (17, -72, 1, 14, .10)):
    c = spot(lon, lat); q = away(c); east = np.cross([0, 1, 0], c); east /= np.linalg.norm(east); north = np.cross(c, east); an = np.arctan2(P @ north, P @ east); ph = R.random(6) * 6.28; streak = np.clip(.5 + .30 * np.sin(an * 7 + ph[0]) + .26 * np.sin(an * 13 + ph[1]) + .2 * np.sin(an * 23 + ph[2]) + .16 * f2, 0, 1) ** 1.8; tone += k * (np.exp(-(q / (size * 1.3)) ** 2) + streak * np.exp(-q / reach * 1.9) * np.clip(q / size - .8, 0, 1) * (.8 if k > 0 else 0)); h += np.where(q < size, (q / size) ** 2 - 1, 0) * .0022 + .0012 * np.exp(-((q / size - 1.04) / .16) ** 2)
h = gaussian_filter(h, .7); gy, gx = np.gradient(h, 2 / M); edge = np.clip((1 - np.sqrt(r2)) * 14, 0, 1); ink = lambda g: np.clip(.502 + np.clip(g, -.7, .7) * .42 * edge, 0, 1); tone = np.clip(tone, .16, 1); inside = r2 < 1.0; tone[~inside] = .8
Image.fromarray((np.dstack([ink(-gx), ink(-gy), np.sqrt(tone)]) * 255 + .5).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save("pack/moon.png")
# a look at three phases, as sky.frag.glsl shades them
C = []
for ph in (.5, .36, .14, .06):
    a = ph * 2 * np.pi; S = np.array([np.sin(a), 0, -np.cos(a)]); nx, ny = (ink(-gx) - .502) * 1.5, (ink(-gy) - .502) * 1.5; N = np.stack([X + nx, Y - ny, Z], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True); st = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1)); lit = st(-.02, .16, P @ S) * (.32 + .68 * st(-.05, .5, N @ S)); v = tone * lit * (.62 + .38 * Z ** .45) * .95 * 1.18; v = np.clip(v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14), 0, 1) ** (1 / 2.2) * inside; C.append((np.dstack([v, v * .985, v * .955]) * 255).astype(np.uint8)[::2, ::2])
Image.fromarray(np.hstack(C)).save("peek/moon.jpg", quality=92); print("craters", n)

# Paints the luna moth's wings (Actias luna), its antenna, the moon and a tileable noise. Everything is drawn here by code.
# out/wing.png 1024 x 1024: fore wing in the upper 432 rows, hind wing with its tail below, straight alpha, sRGB colour.
import numpy as np, os, sys; os.makedirs("out", exist_ok=True)
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
R = np.random.default_rng(5)
def spline(P, n=24, closed=True):
    P = np.array(P, float); m = len(P); out = []
    for i in range(m if closed else m - 1):
        g = lambda k: P[k % m] if closed else P[min(max(k, 0), m - 1)]
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); t = np.linspace(0, 1, n, endpoint=False)[:, None]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate(out)
def noise(w, h, s, seed=0):
    return gaussian_filter(np.random.default_rng(seed).normal(0, 1, (h, w)), s, mode="wrap") * s * 3.54
FORE = [(0, .22), (.7, .72), (1.8, 1.38), (3.2, 1.98), (4.6, 2.36), (5.32, 2.30), (5.45, 1.98), (5.18, 1.35), (4.86, .62), (4.62, -.10), (4.36, -.72), (3.9, -.86), (2.7, -.76), (1.3, -.56), (.15, -.32)]
HIND = [(0, .10), (.9, .32), (2.1, .28), (3.1, -.12), (3.62, -.85), (3.58, -1.75), (3.14, -2.62), (2.78, -3.45), (2.72, -4.4), (2.98, -5.6), (3.36, -6.7), (3.62, -7.5), (3.52, -8.02), (3.12, -7.92), (2.72, -7.1), (2.26, -5.9), (1.92, -4.7), (1.66, -3.7), (1.32, -2.9), (.82, -2.05), (.34, -1.2), (.02, -.5)]
SHADE = []   # what a wing keeps back when light stands behind it: veins, edge, eye
def paint(outline, veins, spot, box, size, costa=None):
    S = 2; w, h = size[0] * S, size[1] * S; x0, y1, k = box; k *= S
    px = lambda p: [((x - x0) * k, (y1 - y) * k) for x, y in p]
    m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).polygon(px(spline(outline)), fill=255); A = np.asarray(m, float) / 255; inside = distance_transform_edt(A > .5) / k
    yy, xx = np.mgrid[0:h, 0:w]; X, Y = xx / k + x0, y1 - yy / k; rad = np.hypot(X, Y)
    n1, n2, n3 = noise(w, h, 40, 1), noise(w, h, 9, 2), noise(w, h, 1.3, 3)
    base = np.array([.70, .87, .72]); pale = np.array([.90, .95, .87]); deep = np.array([.52, .76, .66]); an = np.arctan2(Y, X + .6); ln = gaussian_filter(np.random.default_rng(8).normal(0, 1, 4096), 1.6) * 2.6; ln2 = gaussian_filter(np.random.default_rng(9).normal(0, 1, 4096), 9) * 5.5; ix = np.clip((an + 1.75) / 3.5 * 4095, 0, 4095).astype(int); silk = ln[ix] * .5 + ln2[ix] * .5
    t = np.clip(1 - rad / 2.6, 0, 1)[..., None] ** 1.2; C = base * (1 - t) + pale * t; e = np.exp(-inside / .55)[..., None]; C = C * (1 - .35 * e) + deep * .35 * e
    tail = np.clip((-Y - 3) / 4, 0, 1)[..., None]; C = C * (1 - tail * .55) + np.array([.80, .88, .62]) * tail * .55; C *= (1 + .012 * n1 + .010 * n2 + .022 * n3 + .028 * silk * np.clip(rad / 1.5, 0, 1))[..., None]; band = np.exp(-((inside - .62 - .03 * n1) / .05) ** 2)[..., None]; C = C * (1 - .16 * band) + deep * .8 * .16 * band
    v = Image.new("L", (w, h), 0); d = ImageDraw.Draw(v)
    for line, wd in veins: q = px(spline(line, 16, False)); d.line(q, fill=255, width=max(1, round(wd * k)), joint="curve")
    V = np.asarray(v.filter(ImageFilter.GaussianBlur(k * .012)), float) / 255; Vs = gaussian_filter(np.asarray(v, float) / 255, k * .07); C = C * (1 - .20 * np.clip(Vs * 2.0, 0, 1)[..., None]); C = C * (1 - .55 * V[..., None]) + np.array([.90, .93, .76]) * .55 * V[..., None]
    edge = np.exp(-(inside / .045) ** 2)[..., None]; C = C * (1 - edge * .8) + np.array([.84, .74, .52]) * edge * .8
    sx, sy, sr, ang = spot; ca, sa = np.cos(ang), np.sin(ang); U, W = (X - sx) * ca + (Y - sy) * sa, -(X - sx) * sa + (Y - sy) * ca; q = np.hypot(U / 1.35, W) / sr
    def ring(lo, hi, col, a=1): nonlocal C; g = (np.clip((q - lo) / .05, 0, 1) * np.clip((hi - q) / .05, 0, 1) * a)[..., None]; C = C * (1 - g) + np.array(col) * g
    ring(-1, 1.28, (.80, .86, .55), .8); ring(-1, 1.05, (.30, .15, .20)); ring(-1, .88, (.93, .84, .50)); ring(-1, .60, (.62, .80, .72)); ring(-1, .30, (.93, .95, .90), .9)
    g = (np.clip((q - .60) / .08, 0, 1) * np.clip((1.02 - q) / .08, 0, 1) * np.clip(W / sr * 2.2, 0, 1))[..., None]; C = C * (1 - g) + np.array([.26, .14, .24]) * g
    if costa is not None:
        c = Image.new("L", (w, h), 255); ImageDraw.Draw(c).line(px(spline(costa, 24, False)), fill=0, width=1); D = distance_transform_edt(np.asarray(c) > 0) / k; wd = .20 * np.clip(1.15 - X / 6.4, .25, 1); b = np.clip((wd - D) / .05, 0, 1)[..., None]; hair = (1 + .22 * n3)[..., None]
        C = C * (1 - b) + np.array([.42, .20, .30]) * hair * b; b2 = np.clip((wd * .32 - D) / .04, 0, 1)[..., None]; C = C * (1 - b2 * .7) + np.array([.80, .74, .74]) * b2 * .7
        g = np.clip(1 - np.abs((X - sx) * .93 - (Y - sy) * .36) / .055, 0, 1) * (Y > sy + sr * .8) * (D > wd * .6); C = C * (1 - .7 * g[..., None]) + np.array([.42, .20, .30]) * .7 * g[..., None]
    fur = np.clip(1 - rad / .95, 0, 1)[..., None]; C = C * (1 - fur) + np.array([.95, .96, .90]) * fur
    dark = np.clip(.80 * V + .55 * np.exp(-(inside / .05) ** 2) + .8 * np.clip((q - .60) / .1, 0, 1) * np.clip((1.1 - q) / .1, 0, 1), 0, 1)
    if costa is not None: dark = np.maximum(dark, b[..., 0])
    SHADE.append(Image.fromarray((np.dstack([1 - dark] * 3 + [A]) * 255).astype(np.uint8), "RGBA").resize(size, Image.LANCZOS))
    rgb = np.clip(C, 0, 1); known = A > .5; i = distance_transform_edt(~known, return_distances=False, return_indices=True); rgb = rgb[i[0], i[1]]
    im = Image.fromarray((np.dstack([rgb, A]) * 255).astype(np.uint8), "RGBA"); return im.resize(size, Image.LANCZOS)
fv = [([(0, .1), (1.6, 1.0), (3.4, 1.85), (5.2, 2.22)], .030), ([(0, .05), (1.4, .72), (2.9, 1.18)], .034), ([(2.9, 1.18), (4.2, 1.62), (5.36, 1.95)], .024), ([(2.9, 1.18), (4.1, 1.30), (5.22, 1.45)], .024), ([(2.86, .92), (4.0, .92), (5.0, .92)], .024), ([(0, 0), (1.4, .30), (2.75, .55)], .034), ([(2.9, 1.18), (2.80, .86), (2.75, .55)], .026), ([(2.75, .55), (3.8, .46), (4.82, .42)], .024), ([(2.75, .55), (3.6, .12), (4.6, -.20)], .024), ([(2.0, .42), (3.1, -.14), (4.36, -.66)], .024), ([(0, -.1), (1.6, -.32), (3.6, -.80)], .026)]
hv = [([(0, 0), (1.5, .16), (3.1, -.14)], .028), ([(0, 0), (1.0, -.22), (1.9, -.55)], .034), ([(1.9, -.55), (2.8, -.60), (3.6, -.95)], .024), ([(1.9, -.55), (2.8, -1.05), (3.55, -1.78)], .024), ([(1.86, -.85), (2.5, -1.6), (3.1, -2.6)], .024), ([(1.7, -1.05), (2.3, -2.6), (2.5, -4.4), (2.82, -5.8), (3.42, -7.7)], .034), ([(0, 0), (.9, -.55), (1.7, -1.05)], .034), ([(1.9, -.55), (1.86, -.85), (1.7, -1.05)], .026), ([(1.45, -.95), (1.95, -2.6), (2.16, -4.3), (2.52, -5.9), (3.24, -7.6)], .030), ([(0, -.1), (.8, -1.0), (1.5, -2.6), (1.86, -4.2)], .026)]
S = Image.new("RGBA", (1024, 1024)); K = 1024 / 5.7
S.paste(paint(FORE, fv, (3.05, 1.22, .24, .25), (-.12, 2.42, 1024 / 5.7), (1024, 600), [(0, .22), (.7, .72), (1.8, 1.38), (3.2, 1.98), (4.6, 2.36), (5.32, 2.30)]), (0, 0)); S.crop((0, 0, 1024, 600)).save("out/wing-fore.png")
paint(HIND, hv, (2.02, -.98, .25, -.5), (-.12, .42, 1024 / 8.6), (460, 1024)).save("out/wing-hind.png")
SHADE[0].save("out/shade-fore.png"); SHADE[1].save("out/shade-hind.png")
# antenna: a small feather
w, h = 512, 192; a = Image.new("L", (w * 2, h * 2)); d = ImageDraw.Draw(a); ax = spline([(10, 340), (300, 210), (640, 130), (1010, 120)], 60, False)
d.line([tuple(p) for p in ax], fill=255, width=9)
for i in range(6, len(ax) - 2, 4):
    t = ax[i + 1] - ax[i - 1]; t /= np.hypot(*t); f = i / len(ax); L = 125 * np.sin(np.pi * min(1, f * .86 + .1)) ** .7
    for s in (-1, 1): n = np.array([-t[1], t[0]]) * s; q = [ax[i] + (n * u + t * .55 * u ** 1.6) * L for u in np.linspace(0, 1, 7)]; d.line([tuple(p) for p in q], fill=205, width=4)
al = np.asarray(a.resize((w, h), Image.LANCZOS)); Image.fromarray(np.dstack([np.full((h, w), 214, np.uint8), np.full((h, w), 190, np.uint8), np.full((h, w), 140, np.uint8), al])).save("out/antenna.png")
# tileable noise: r soft fbm, g fine fbm, b pebbles (distance to the nearest of many points), a streaks
N = 512
def fbm(lo, octs, seed, sx=1, sy=1):
    f = np.zeros((N, N)); fr = np.random.default_rng(seed)
    kx, ky = np.meshgrid(np.fft.fftfreq(N) * N * sx, np.fft.fftfreq(N) * N * sy); k = np.hypot(kx, ky); amp = np.where((k >= lo) & (k < lo * 2 ** octs), 1 / np.maximum(k, 1) ** 1.75, 0); ph = fr.random((N, N)) * 2 * np.pi; f = np.real(np.fft.ifft2(amp * np.exp(1j * ph))); f = (f - f.mean()) / f.std(); return np.clip(.5 + f * .19, 0, 1)
p = np.random.default_rng(9).random((900, 2)) * N; yy, xx = np.mgrid[0:N, 0:N]; best = np.full((N, N), 1e9)
for q in p: dx = np.abs(xx - q[0]); dy = np.abs(yy - q[1]); dx = np.minimum(dx, N - dx); dy = np.minimum(dy, N - dy); best = np.minimum(best, dx * dx + dy * dy)
Image.fromarray((np.dstack([fbm(2, 5, 1), fbm(14, 5, 2), np.clip(1 - np.sqrt(best) / 14, 0, 1), fbm(4, 6, 3, 1, 7)]) * 255).astype(np.uint8), "RGBA").save("out/noise.png")
# the moon: maria and rays, seen full
M = 640; yy, xx = np.mgrid[0:M, 0:M]; X, Y = (xx - M / 2) / (M / 2 - 6), (M / 2 - yy) / (M / 2 - 6); r = np.hypot(X, Y); Z = np.sqrt(np.clip(1 - r * r, 0, 1)); f1, f2, f3 = noise(M, M, 26, 11), noise(M, M, 8, 12), noise(M, M, 2.2, 13)
maria = np.zeros((M, M))
for x, y, s, a in ((-.32, .42, .30, 1), (.18, .42, .19, .95), (.38, .14, .24, 1), (.62, .26, .11, .9), (.62, -.10, .15, .8), (.42, -.18, .13, .6), (-.50, -.02, .36, .85), (-.22, -.32, .20, .75), (-.55, -.38, .12, .6), (-.05, .12, .16, .4), (.02, .74, .30, .25)): maria = np.maximum(maria, a * np.clip(1.25 - np.hypot(X - x, (Y - y) * 1.1) / s + .16 * f1 + .07 * f2, 0, 1))
maria = np.clip(maria * 1.6, 0, 1); L = .88 + .016 * f1 + .014 * f2 + .012 * f3 - .36 * maria * (1 + .10 * f2)
for x, y, s, b in ((-.12, -.68, .045, .5), (-.36, .10, .035, .4), (-.58, .13, .02, .3), (.1, -.5, .03, .15), (.3, -.62, .04, .12), (-.3, -.5, .03, .1), (.5, .6, .025, .1)):
    q = np.hypot(X - x, Y - y); an = np.arctan2(Y - y, X - x); L += b * np.exp(-(q / s) ** 2) * .4 + b * .22 * np.exp(-q / (s * 8)) * (np.sin(an * 9 + x * 40) * .5 + .5) ** 3 - .25 * b * np.exp(-((q - s) / (s * .25)) ** 2)
L = np.clip(L, 0, 1.1) * (.62 + .38 * Z ** .5); al = np.clip((1 - r) * (M / 2) / 2 + .5, 0, 1); Image.fromarray((np.dstack([np.clip(L, 0, 1)] * 3 + [al]) * 255).astype(np.uint8), "RGBA").save("out/moon.png")
if len(sys.argv) > 1:
    B = Image.new("RGB", (1500, 760), (24, 26, 48)); f = Image.open("out/wing-fore.png"); q = Image.open("out/wing-hind.png"); B.paste(q, (20, 200), q) ; B.paste(f.resize((818, 480)), (20, 20), f.resize((818, 480))); m = Image.open("out/moon.png").resize((420, 420)); B.paste(m, (820, 20), m); a = Image.open("out/antenna.png"); B.paste(a, (900, 480), a); B.paste(Image.open("out/noise.png").convert("RGB").resize((300, 300)), (1190, 455)); B.save("peek/wings.jpg", quality=88)

"""sky.py <out.png> [w h]: a night sky with a quiet Milky Way, made from noise and counted stars.
Stored as sqrt(light / 0.5) in 8 bit, linear light, no large stars (those are drawn live)."""
import sys, numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image

out = sys.argv[1]; W = int(sys.argv[2]) if len(sys.argv) > 2 else 2400; H = int(sys.argv[3]) if len(sys.argv) > 3 else 1700
rng = np.random.default_rng(20261222)

def field(beta, lo, seed):
    r = np.random.default_rng(seed)
    fy = np.fft.fftfreq(H)[:, None] * H; fx = np.fft.rfftfreq(W)[None, :] * W * (H / W)
    f = np.sqrt(fx * fx + fy * fy); f[0, 0] = 1
    amp = 1 / np.power(np.maximum(f, lo), beta); amp[0, 0] = 0
    s = np.fft.irfft2(np.fft.rfft2(r.standard_normal((H, W))) * amp, s=(H, W))
    return ((s - s.mean()) / s.std()).astype(np.float32)

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
u = xx / W; v = yy / H
wx = field(2.3, 2, 1) * 26; wy = field(2.3, 2, 2) * 26

# The band climbs from the lower left to the upper right in a slight bow.
ang = np.deg2rad(-57); cx, cy = 0.46 * W, 0.52 * H
dx = xx + wx * 0.8 - cx; dy = yy + wy * 0.8 - cy
along = (dx * np.cos(ang) + dy * np.sin(ang)) / H
across = (-dx * np.sin(ang) + dy * np.cos(ang)) / H + 0.10 * along ** 2
def warp(a, k): return map_coordinates(a, [yy + wy * k, xx + wx * k], order=1, mode="wrap")
c1 = warp(field(1.7, 5, 3), 0.6); c2 = warp(field(1.35, 12, 4), 0.5); d1 = warp(field(1.75, 6, 5), 0.7); d2 = warp(field(1.45, 14, 6), 0.7)
wide = np.exp(-(across / 0.27) ** 2); core = np.exp(-(across / 0.105) ** 2)
bulge = np.exp(-((along + 0.02) / 0.36) ** 2)
glow = 0.34 * wide * (1 + 0.22 * c1) + core * (0.52 + 0.62 * bulge) * (1 + 0.30 * c1 + 0.18 * c2)
# Dust: a torn dark lane along the middle, with fingers.
rid = 1 - np.abs(d1 * 0.62 + d2 * 0.22)
lane = np.exp(-((across + 0.018 + 0.028 * d1) / 0.050) ** 2)
dust = np.clip(1.25 * lane * (0.72 + 0.5 * d2) + 0.75 * np.clip(rid - 0.35, 0, 1) * np.exp(-(across / 0.17) ** 2), 0, 1.7)
clear = np.exp(-1.35 * dust)
light = np.clip(glow, 0, None) * clear
light = gaussian_filter(light, 2.2)

# Colour: cream in the core, rose where dust thins it, teal and blue outside.
cream = np.array([1.0, 0.86, 0.70]); blue = np.array([0.46, 0.66, 1.0]); rose = np.array([1.0, 0.50, 0.56]); teal = np.array([0.30, 0.78, 0.80])
wc = np.clip(core * (0.35 + 0.65 * bulge), 0, 1)[..., None]
tone = blue * (1 - wc) + cream * wc
haze = np.zeros((H, W, 3), np.float32) + light[..., None] * tone * 0.026
edge = np.clip(core * dust * np.exp(-1.2 * dust) * 1.5, 0, 1)
n1 = warp(field(2.0, 3, 7), 1.0); n2 = warp(field(2.0, 3, 8), 1.0)
haze += (edge * np.clip(0.4 + 0.5 * n1, 0, 2))[..., None] * rose * 0.010
haze += (wide * np.clip(n2 - 0.45, 0, 2))[..., None] * teal * 0.0045
haze += (np.clip(n1 - 0.9, 0, 2) * (1 - core))[..., None] * rose * 0.0028
base = np.array([0.0018, 0.0030, 0.0080]) * (0.75 + 0.55 * v[..., None]) * (1 + 0.10 * n2[..., None])
img = base + haze

# Counted stars: thousands of faint ones, denser in the band and thinned by dust.
dens = np.clip(0.16 + 0.9 * wide + 2.6 * core * (0.7 + 0.5 * bulge), 0, None) * (0.12 + 0.88 * clear) * np.clip(1 + 0.35 * c2, 0.2, 2)
prob = (dens / dens.max()).ravel()
stars = np.zeros((H * W, 3), np.float32)
for n, f0, top in ((620000, 0.0042, 0.04), (60000, 0.016, 0.14), (4200, 0.07, 0.45)):
    pick = rng.random(n * 6) * prob.size
    pick = pick.astype(np.int64); keep = rng.random(pick.size) < prob[pick]; pick = pick[keep][:n]
    flux = np.minimum(f0 * rng.pareto(1.6, pick.size) + f0 * 0.25, top)
    t = rng.random(pick.size)[:, None]
    col = np.where(t < 0.62, np.array([0.80, 0.89, 1.0]), np.where(t < 0.88, np.array([1.0, 0.93, 0.82]), np.array([1.0, 0.76, 0.56])))
    np.add.at(stars, pick, (flux[:, None] * col).astype(np.float32))
stars = stars.reshape(H, W, 3)
stars = np.stack([gaussian_filter(stars[..., k], 0.62) for k in range(3)], -1) * 1.5
img = np.clip(img + stars, 0, None)
q = np.sqrt(np.clip(img / 0.5, 0, 1)) * 255 + (rng.random((H, W, 1)) - 0.5)
Image.fromarray(np.clip(q + 0.5, 0, 255).astype(np.uint8)).save(out)
# A brightened look for the eye
Image.fromarray((np.clip(1 - np.exp(-img * 3.2), 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).resize((W // 2, H // 2), Image.LANCZOS).save(out.replace(".png", "-look.jpg"), quality=90)
print("ok", img.mean(), img.max())

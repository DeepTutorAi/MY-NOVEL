# silk.py: the light inside the rendered cocoon, painted anew: strongest in the middle, threads at the rim, a folded pair of wings with their veins as a shadow in it
import json, os, shutil, numpy as np; os.makedirs("peek", exist_ok=True)
from PIL import Image
from scipy.ndimage import gaussian_filter
for f in ("cocoon-l.png", "cocoon-c.png", "cocoon.json"): os.path.exists("wip/raw-" + f) or shutil.copy("out/" + f, "wip/raw-" + f)
L = np.asarray(Image.open("wip/raw-cocoon-l.png"), float) / 255; C = np.asarray(Image.open("wip/raw-cocoon-c.png"), float) / 255; J = json.load(open("wip/raw-cocoon.json")); H, W = L.shape[:2]; m = H / J["h"]
cx, cy, a, b = W / 2, H - .300 * m, .098 * m, .235 * m; yy, xx = np.mgrid[0:H, 0:W]; r = np.hypot((xx + .5 - cx) / a, (yy + .5 - cy) / b); own = C[..., 3] ** 2; thread = np.clip(own / np.maximum(gaussian_filter(own, 9), 1e-3), .35, 2.2)
def hang(name, box, unit, root, turn, flip, lo, hi):
    """how much light one wing lets through where it hangs; box: left, top, width, height in the wing's units, root in px"""
    im = Image.open(f"out/{name}.png").convert("RGBA"); k = unit * box[2] / im.width; im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); rx, ry = -box[0] * unit, box[1] * unit
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT); rx = im.width - rx
    big = Image.new("RGBA", (1600, 1600)); big.paste(im, (round(800 - rx), round(800 - ry))); big = big.rotate(turn, Image.BICUBIC, center=(800, 800)); q = np.asarray(big, float) / 255; x0, y0 = round(800 - root[0]), round(800 - root[1]); q = q[y0:y0 + H, x0:x0 + W]; v, cov = q[..., 0], q[..., 3]; edge = np.clip(gaussian_filter(cov, 1) - gaussian_filter(cov, 4), 0, 1); return 1 - cov * (1 - (lo + (hi - lo) * v ** 1.6)) - edge * .25
top = cy - .80 * b; T = np.ones((H, W))
for flip in (False, True):
    s = -1 if flip else 1
    T = np.minimum(T, .25 + .75 * hang("shade-hind", (-.12, .42, 3.863, 8.6), 47, (cx + s * 5, top + 95), s * 6, flip, .16, .80))
    T = np.minimum(T, hang("shade-fore", (-.12, 2.42, 5.70, 3.34), 66, (cx + s * 4, top + 6), -s * 76, flip, .13, .74))
T = np.clip(gaussian_filter(T, 1.3), .10, 1); core = np.exp(-(r / .62) ** 2); rim = np.exp(-((r - .97) / .10) ** 2)
light = (.12 + 1.3 * core) * T * (1 + (thread - 1) * (.30 + .75 * np.clip(r, 0, 1) ** 2)) + rim * .16 * thread ** 1.5; inside = np.clip((1.03 - r) / .05, 0, 1); light = np.where(r < 1.03, light * inside, 0) + own * .25 * (1 - inside); light *= L[..., 3] > .02; peak = np.percentile(light[r < .8], 95); light = np.clip(light / peak, 0, 1)
L[..., 3] = np.maximum(L[..., 3], np.clip((.985 - r) / .03, 0, 1)); C[..., 3] = np.sqrt(light); J["glow"] = .52
Image.fromarray((L * 255 + .5).astype(np.uint8)).save("out/cocoon-l.png"); Image.fromarray((C * 255 + .5).astype(np.uint8)).save("out/cocoon-c.png"); json.dump(J, open("out/cocoon.json", "w"))
g = light * (.45 + 1.1 * light) * .62; base = L[..., 0:1] ** 2 * .02; view = np.hstack([(np.clip((base + g[..., None] * np.array(c)) * 1.0, 0, 1) ** (1 / 2.2) * 255 * L[..., 3:4]).astype(np.uint8) for c in ((.6, .3, 1), (.32, .72, 1))]); Image.fromarray(view).save("peek/silk.jpg", quality=92)

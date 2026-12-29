# From the survey of the 3D sketch to parts a painter would fill: for every pixel a ramp, a light level per lamp and a nudge
# (outline, edge light, a few bricks). Nothing here is a finished colour: the page mixes the lamps and picks the paint.
import numpy as np; from scipy import ndimage as nd; from pal import *
LIT = ["fire1", "fire2", "fire3", "moon", "sky", "lamp"]
def load(tag):
    z = np.load(f"wip/{tag}.npz"); return {k: z[k] for k in z.files}
def near(table, a):
    K = np.array(list(table), float); V = np.array([KI[v] for v in table.values()]); d = ((a[..., None, :] - K) ** 2).sum(-1); return V[d.argmin(-1)]
def parts(tag, solid=True):
    z = load(tag); names = [str(n) for n in z["names"]]; cov = z["cov"] > .5; m = z["mat"].round().astype(int); h, w_ = cov.shape; a = np.round(z["alb"] * 100); kind = near(ALB, a); mats = {n: i + 1 for i, n in enumerate(names)}
    for n, k in (("snow", "snow"), ("vault", "vault"), ("wall", "brick"), ("slab", "ground"), ("rust", "drum")):
        if n in mats: kind[m == mats[n]] = KI[k]
    if "patches" in mats: q = m == mats["patches"]; kind[q] = near(PATCH, a[q])
    if "ticking" in mats: q = m == mats["ticking"]; kind[q] = np.where(a[q][:, 0] > 15, KI["pale"], KI["blue"])
    glow = np.zeros((h, w_), np.uint8); e = z["emi"]
    for n, k in (("bulb", 1), ("ember", 2), ("lampglass", 3)):
        if n in mats: glow[(m == mats[n]) & cov] = k
    bulb = glow == 1; glow[bulb] = 10 + np.array([[1, .13, .06], [1, .62, .10], [.10, .85, .25], [.16, .42, 1]])[None].repeat(bulb.sum(), 0).__sub__((e[bulb] / np.maximum(e[bulb].max(-1, keepdims=True), 1e-6))[:, None]).__pow__(2).sum(-1).argmin(-1) if bulb.any() else 0
    L = np.stack([z["L" + n] for n in LIT], -1); out = dict(cov=cov, kind=np.where(cov, kind, 0).astype(np.uint8), glow=glow, dep=np.where(cov, z["dep"], 1e6), nor=z["nor"], brk=z["brk"], jnt=z["jnt"], mat=np.array([""] + names)[np.minimum(m, len(names))])
    # light softened inside one surface only, so that its edges run as long clean curves
    key = kind * 7 + (np.round(z["nor"][..., 0] * 2) * 3 + np.round(z["nor"][..., 2] * 2)).astype(int); S = np.zeros_like(L); N = np.zeros((h, w_, 1), np.float32)
    for dy in range(-2, 3):
        for dx in range(-2, 3): k = np.exp(-(dx * dx + dy * dy) / 4); s = np.roll(key, (dy, dx), (0, 1)) == key; s &= cov & np.roll(cov, (dy, dx), (0, 1)); S += k * s[..., None] * np.roll(L, (dy, dx), (0, 1)); N += k * s[..., None]
    out["L"] = np.where(N > 0, S / np.maximum(N, 1e-6), L); return out
def edges(p, strong):
    """-1 on the shadow side of an outline, +1 along a top edge that catches light"""
    c, d, k = p["cov"], p["dep"], p["kind"].astype(int); n = np.zeros(c.shape, np.int8); sh = lambda a, dy, dx: np.roll(a, (dy, dx), (0, 1))
    far = lambda dy, dx: (sh(d, dy, dx) > d + .16) & c
    n[far(-1, 0) | far(0, 1)] = -1   # what lies below or to the left is farther: the thing's own dark edge
    n[far(1, 0)] = 1 if strong else 0; return n
def bricks(p, name, share, seed, tone=.12):
    """a few bricks picked out of the wall; the rest stays plain"""
    q = (p["mat"] == name) & (p["jnt"] < .5) & p["cov"]; lab = np.zeros(q.shape, int); v = np.round(p["brk"] * 2047).astype(int); n = np.zeros(q.shape, np.int8); r = np.random.default_rng(seed); clump = nd.gaussian_filter(r.random(q.shape), 9); clump = (clump - clump.min()) / np.ptp(clump); out = 0
    for t in np.unique(v[q]):
        l, c = nd.label(q & (v == t))
        for i, sl in enumerate(nd.find_objects(l)):
            m = l[sl] == i + 1
            if m.sum() < 9 or r.random() > share * (.25 + 1.5 * clump[sl].mean()): continue
            s = n[sl]
            if r.random() < tone: s[m] = 1
            else: e = m & ~nd.binary_erosion(m, [[0, 0, 0], [0, 1, 0], [0, 1, 0]], border_value=0); f = m & ~nd.binary_erosion(m, [[0, 0, 0], [0, 1, 1], [0, 0, 0]], border_value=0); s[e | (f & (r.random() < .75))] = -1
    return n

def chalk(p, x0=86, y0=142):
    """the drawing on the old wall, put on at the art's own size"""
    from PIL import Image; a = np.array(Image.open("tex/chalkpx.png")); h, w_ = a.shape; s = (slice(y0, y0 + h), slice(x0, x0 + w_)); on = (a > 0) & (p["mat"][s] == "wall"); k = p["kind"][s]; k[on] = np.array([0, KI["chalk"], KI["red"], KI["mustard"], KI["green"]])[a[on]]; return on.sum()

CUT = {True: (np.log(np.array([.034, .085, .175, .36])), np.log(np.array([.012, .034, .075, .125]))), False: (np.log(np.array([.0060, .024, .075, .200])), np.log(np.array([.004, .012, .030, .070])))}

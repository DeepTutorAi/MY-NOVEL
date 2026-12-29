# python pack.py: every baked layer -> two sheets of colour with coverage and two of light, plus hall.json.
# colour * (moon * m + candle * c + glow * g) gives the picture back; both are stored as square roots of value / 2.5.
import json, math, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
S, W, PAD, TOP = 1.25, 2048, 4, 2.5; C7, C5 = math.cos(math.radians(7)), math.cos(math.radians(5)); out = {}; info = {}
BLANK = dict(dome=(1163, 1365), far1=(462, 1092), far2=(462, 1092))
def load(n):
    if n in BLANK and not os.path.exists(f"wip/b-{n}-alpha.npy"): print("BLANK", n); return [np.full(BLANK[n] + (3,), .01, np.float32) for _ in range(3)] + [np.ones(BLANK[n] + (1,), np.float32)]
    return [np.load(f"wip/b-{n}-{g}.npy").astype(np.float32) for g in ("moon", "candle", "glow", "alpha")]
def size(a, w, h): return np.stack([np.asarray(Image.fromarray(a[..., i]).resize((w, h), Image.LANCZOS)) for i in range(a.shape[-1])], -1)
def lum(a): return a @ np.array([.2126, .7152, .0722], np.float32)
def code(L):
    al = np.clip(L[3], 0, 1); un = np.maximum(al, 1e-3); X = [np.maximum(a, 0) / un for a in L[:3]]; s = sum(X); t = np.maximum(s.max(-1, keepdims=True), 1e-7); col = s / np.sqrt(t); k = np.maximum(lum(col), 1e-7); res = np.stack([lum(x) / k for x in X], -1)
    solid = al[..., 0] > .02
    if not solid.all():   # colour runs on past the edge, so a soft edge never picks up black
        for r in (1.5, 5, 18):
            w = gf(solid.astype(np.float32), r)[..., None]; ok = w[..., 0] > 1e-3
            for a in (col, res):
                b = np.stack([gf(a[..., i] * solid, r) for i in range(3)], -1) / np.maximum(w, 1e-3); q = ~solid & ok; a[q] = b[q]
            solid = solid | ok
    r = lambda a: np.sqrt(np.clip(a / TOP, 0, 1)); return np.concatenate([r(col), al], -1), r(res)
def put(name, col, lig, css, off=(0, 0)): out[name] = (col, lig); info[name] = dict(css=[round(v, 2) for v in css], off=[round(v, 2) for v in off])
def plate(name, src, scale, box=None, trim=True, fix=None, to=S):
    """src was rendered at `scale` px per css px; box is a part of it in css px"""
    L = load(src); h, w = L[0].shape[:2]
    if fix: fix(L)
    x0, y0, x1, y1 = [round(v * scale) for v in box] if box else (0, 0, w, h); L = [a[y0:y1, x0:x1] for a in L]; ox, oy = x0 / scale, y0 / scale
    if trim:
        m = L[3][..., 0] > .004; ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]; a, b, c, d = max(0, ys[0] - 2), min(m.shape[0], ys[-1] + 3), max(0, xs[0] - 2), min(m.shape[1], xs[-1] + 3); L = [q[a:b, c:d] for q in L]; ox += c / scale; oy += a / scale
    h, w = L[0].shape[:2]; css = (w / scale, h / scale); L = [size(q, max(1, round(css[0] * to)), max(1, round(css[1] * to))) for q in L] if to != scale else L; put(name, *code(L), css, (ox, oy))
def picture(name, path, w, h, crop=None, gain=1.0):
    im = Image.open(path).convert("RGB"); im = im.crop(crop) if crop else im; im = im.resize((round(w * S), round(h * S)), Image.LANCZOS); a = np.asarray(im, np.float32) / 255; a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4) * gain; put(name, np.concatenate([np.sqrt(np.clip(a / TOP, 0, 1)), np.ones(a.shape[:2] + (1,), np.float32)], -1), np.full(a.shape, math.sqrt(1 / TOP), np.float32), (w, h))
def turn(L):   # pieces start at the outer edge of a pilaster instead of its middle
    n = round(.0525 * C7 * 250 * 1.5)
    for i in range(4): L[i] = np.roll(L[i], n, 1)
def turn3(L):
    n = round(.0525 * C7 * 250 * 1.5); p = L[0].shape[1] // 3
    for i in range(4): L[i] = np.concatenate([L[i][:, p - n:p], L[i][:, :-n]], 1)
def calm(L):   # the footer's words keep a quiet floor under them
    h, w = L[0].shape[:2]; y = (np.arange(h) / h * 442 + 2596)[:, None, None]; x = np.abs(np.arange(w) / w * 1092 - 546)[None, :, None]; c = lambda v: np.clip(v, 0, 1); f = c((y - 2900) / 90); m = c((575 - x) / 50) * c((y - 2913) / 40); k = (1 - .72 * f * f * (3 - 2 * f)) * (1 - .62 * m)
    for i in range(3): L[i] = L[i] * k
    L[3] = L[3] * np.clip(np.arange(h) / h * 442 / 70, 0, 1)[:, None, None]; L[:3] = [a * np.clip(np.arange(h) / h * 442 / 70, 0, 1)[:, None, None] for a in L[:3]]   # it comes out of the haze behind the last cards
def calmfront(L):
    h, w = L[0].shape[:2]; y = (np.arange(h) / h * 122 + 2916)[:, None, None]; x = np.abs(np.arange(w) / w * 2600 - 1300)[None, :, None]; c = lambda v: np.clip(v, 0, 1); f = c((y - 2900) / 90); m = c((575 - x) / 50) * c((y - 2913) / 40); k = (1 - .72 * f * f * (3 - 2 * f)) * (1 - .62 * m)
    for i in range(3): L[i] = L[i] * k
plate("dome", "dome", 1.25, trim=False, to=1.0); plate("far1", "far1", 1.0, trim=False, to=1.0); plate("far2", "far2", 1.0, trim=False, to=1.0)
plate("ledge", "ledge", 1.5, to=1.5); [plate(f"vol{i}", f"vol{i}", 1.5, to=1.5) for i in range(4)]; plate("table", "table", 1.5, to=1.5); plate("floor", "floor", 1.5, trim=False, fix=calm); plate("front", "front", 1.0, (280, 0, 2320, 122), trim=False, fix=calmfront, to=1.0)
plate("cells", "g-cells", 1.5, trim=False, fix=turn3, to=1.5); plate("cornice", "g-cornice", 1.5, trim=False, fix=turn, to=1.5); [plate(f"window{i}", f"g-window{i}", 1.5, trim=False, fix=turn, to=1.5) for i in range(3)]
plate("ladder", "g-ladder", 1.25, trim=False); plate("sconce", "g-sconce", 2.0, trim=False, to=1.5); plate("lantern", "g-lantern", 1.5, trim=False, to=1.5); plate("pile0", "g-pile0", 1.5, trim=False); plate("pile1", "g-pile1", 1.5, trim=False); plate("flyers", "g-flyers", 1.5, trim=False, to=1.5)
[picture(f"sheet{i}", f"tex/sheet-{i}.png", 130, 185) for i in range(4)]; picture("leaf", "tex/page-r.png", 200, 254); picture("sky-dome", "tex/dome.png", 768, 480, gain=.56); picture("sky-moon", "tex/win-moon.png", 216, 360); picture("sky-star", "tex/win-star.png", 216, 360)
# packer: free places cut in two after each piece; tries a few orders and keeps the tightest
H = 2560
def pack(key, long):
    sheets, place = [], {}
    for n in sorted(out, key=key):
        h, w = out[n][0].shape[:2]; w += PAD * 2; h += PAD * 2; si = 0
        while True:
            if si == len(sheets): sheets.append([(0, 0, W, H)])
            fit = [(min(fw - w, fh - h), i) for i, (x, y, fw, fh) in enumerate(sheets[si]) if w <= fw and h <= fh]
            if fit: break
            si += 1
        x, y, fw, fh = sheets[si].pop(min(fit)[1]); place[n] = (si, x + PAD, y + PAD); wide = (fw - w > fh - h) == long
        sheets[si] += [q for q in ([(x + w, y, fw - w, fh), (x, y + h, w, fh - h)] if wide else [(x + w, y, fw - w, h), (x, y + h, fw, fh - h)]) if q[2] > 8 and q[3] > 8]
    return len(sheets), max(p[2] + out[n][0].shape[0] for n, p in place.items() if p[0] == len(sheets) - 1), place
sh = lambda n: out[n][0].shape
n, _, place = min((pack(k, l) for k in (lambda n: -sh(n)[0], lambda n: -sh(n)[1], lambda n: -sh(n)[0] * sh(n)[1], lambda n: -max(sh(n)[:2]), lambda n: -min(sh(n)[:2])) for l in (True, False)), key=lambda q: q[:2]); sheets = [0] * n
A = [np.zeros((H, W, 4), np.float32) for _ in sheets]; B = [np.zeros((H, W, 3), np.float32) for _ in sheets]
for n, (si, x, y) in place.items():
    c, l = out[n]; h, w = c.shape[:2]; P = ((PAD, PAD), (PAD, PAD), (0, 0)); A[si][y - PAD:y + h + PAD, x - PAD:x + w + PAD] = np.pad(c, P, "edge"); B[si][y - PAD:y + h + PAD, x - PAD:x + w + PAD] = np.pad(l, P, "edge"); info[n].update(s=si, at=[x, y, w, h])
R = lambda v: round(float(v), 2)
flames = {}
def near(tag, x0, y0, ok, size): flames[tag] = [] if not os.path.exists(f"wip/b-{tag}.json") else [[R(px - x0), R(py - y0), R(11.5 * k * size(p)), R(p)] for px, py, k, p in json.load(open(f"wip/b-{tag}.json")) if ok(px, py, k)]
near("dome", 222, 0, lambda x, y, k: k < .76 and abs(x - 768) < 546 and y < 930, lambda p: 1.5); near("ledge", 212, 400, lambda x, y, k: .9 < k < 1.1 and abs(x - 768) < 535 and 400 < y < 656, lambda p: 1); near("table", 212, 1770, lambda x, y, k: .9 < k < 1.1 and abs(x - 768) < 535 and 1770 < y < 2090, lambda p: 1); near("floor", 222, 2596, lambda x, y, k: k < 1.05 and abs(x - 768) < 535 and 2596 < y < 3038, lambda p: 1.55 if p > 1.8 else 1)
for t in ("far1", "far2"):
    if not os.path.exists(f"wip/b-{t}.json"): flames[t] = []; continue
    h, w = np.load(f"wip/b-{t}-alpha.npy").shape[:2]; flames[t] = [[R(u * w), R(v * h), R(11.5 * .557 * 1.5), R(p)] for u, v, p in json.load(open(f"wip/b-{t}.json")) if p > 1.05 and 0 < u < 1 and 0 < v < 1]
shift = .0525 * C7 * 250
for t in ("window1", "sconce", "lantern"): j = json.load(open(f"wip/b-g-{t}.json")); cw, ch = info[t]["css"]; flames[t] = [[R(u * cw + (shift if t == "window1" else 0)), R(v * ch), R(11.5 * dict(sconce=1.25, lantern=1.35).get(t, 1)), 1] for u, v in j["flames"]]
j = json.load(open("wip/b-g-cells.json")); cx, cy, cw, ch = info["cells"]["at"]; cells = []; fancy = {(0, 1), (0, 4), (0, 8), (1, 2), (1, 6), (2, 3), (2, 5), (2, 8)}
for b, cut in enumerate(j["bays"]): cells += [[R(cx + cw * b / 3), R(cy + ch * (1 - cut[i + 1] / j["h"])), R(cw / 3), R(ch * (cut[i + 1] - cut[i]) / j["h"]), R((cut[i + 1] - cut[i]) * C5 * 250), int((b, i) in fancy)] for i in range(10)]
os.makedirs("pack", exist_ok=True); bytes8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
for i in range(len(sheets)): Image.fromarray(bytes8(A[i])).save(f"pack/hall-{i}.png", compress_level=1); Image.fromarray(bytes8(B[i])).save(f"pack/hall-{i}-light.png", compress_level=1)
json.dump(dict(size=[W, H], sheets=len(sheets), plates={n: dict(s=v["s"], at=v["at"], css=v["css"], off=v["off"]) for n, v in sorted(info.items())}, cells=cells, flames=flames), open("pack/hall.json", "w"), separators=(",", ":"))
print("sheets", len(sheets), "used", round(sum(o[0].shape[0] * o[0].shape[1] for o in out.values()) / (W * H), 2), {k: len(v) for k, v in flames.items()}, "cells", len(cells))

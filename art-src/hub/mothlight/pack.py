# pack.py: the plates into sheets of 2048 x 2048 (light + coverage) and 512 x 512 (hue + front light), plus garden.json with their places.
# Things that glow keep their own light at full size: green holds it, blue the light from both sides.
import json, os, numpy as np; os.makedirs("pack", exist_ok=True)
from PIL import Image
S, PAD, Q = 2048, 12, 4
# plan.json: name: [sheet, px of the longer side, name of the rendered plate when it has another one]. The first sheet is all the first view needs.
PLAN = json.load(open("plan.json"))
def place(boxes):
    """maximal free rectangles, best short side first; tries many orders. Returns {name: (x, y)}"""
    dice = np.random.default_rng(4); rules = [lambda b: (-max(b[1:]), -min(b[1:])), lambda b: -b[1] * b[2], lambda b: (-b[2], -b[1]), lambda b: (-b[1], -b[2])] + [lambda b, j=j, e=e: -max(b[1:]) ** e * min(b[1:]) ** (1.6 - e) * j[sum(map(ord, b[0])) % 64] for e, j in ((e, dice.uniform(.7, 1.3, 64)) for e in np.tile([.6, .8, 1, 1.2, 1.4], 60))]
    for turn, key in enumerate(rules):
        free = [(0, 0, S, S)]; out = {}
        for n, w, h in sorted(boxes, key=key):
            fit = [((min(fw - w, fh - h), max(fw - w, fh - h)) if turn % 2 else (y + h, x)) + (x, y) for x, y, fw, fh in free if fw >= w and fh >= h]
            if not fit: break
            _, _, x, y = min(fit); out[n] = (x, y); new = []
            for fx, fy, fw, fh in free:
                if x >= fx + fw or x + w <= fx or y >= fy + fh or y + h <= fy: new.append((fx, fy, fw, fh)); continue
                if x > fx: new.append((fx, fy, x - fx, fh))
                if x + w < fx + fw: new.append((x + w, fy, fx + fw - x - w, fh))
                if y > fy: new.append((fx, fy, fw, y - fy))
                if y + h < fy + fh: new.append((fx, y + h, fw, fy + fh - y - h))
            free = [r for i, r in enumerate(new) if not any(j != i and r[0] >= q[0] and r[1] >= q[1] and r[0] + r[2] <= q[0] + q[2] and r[1] + r[3] <= q[1] + q[3] and (r != q or j < i) for j, q in enumerate(new))]
        else: return out
        last = n
    raise SystemExit(f"sheet full at {last}: {sum(w * h for _, w, h in boxes) / S / S:.2f} of it wanted")
def read(n, size):
    l = Image.open(f"out/{n}-l.png").convert("RGBA"); c = Image.open(f"out/{n}-c.png").convert("RGBA"); j = json.load(open(f"out/{n}.json")); k = min(1, size / max(l.size)) if size else 1
    w, h = [max(Q, round(v * k / Q) * Q) for v in l.size]; f = lambda im, wh: np.stack([np.asarray(im.getchannel(i).resize(wh, Image.BOX if wh[0] * 3 < im.width else Image.LANCZOS), np.float32) / 255 for i in range(4)], -1)
    a = f(l, (w, h));
    if j["own"]: full = f(c, (w, h)); a = np.dstack([a[..., 0], full[..., 3], np.sqrt((a[..., 1] ** 2 + a[..., 2] ** 2) / 2), a[..., 3]])
    return a, f(c, (w // Q, h // Q)), j
sheets = max(p[0] for p in PLAN.values()) + 1; man = {"encoding": "sqrt", "sheets": sheets, "plates": {}}
for s in range(sheets):
    R = {n: read(p[2] if len(p) > 2 else n, p[1]) for n, p in PLAN.items() if p[0] == s}; at = place([(n, a.shape[1] + PAD, a.shape[0] + PAD) for n, (a, _, _) in R.items()]); L = np.zeros((S, S, 4), np.float32); C = np.zeros((S // Q, S // Q, 4), np.float32); L[..., :3] = .3; C[..., :3] = 1 / 3; C[..., 3] = .3; used = 0
    for n, (a, c, j) in R.items():
        x, y = at[n]; x, y = x + PAD // 2 // Q * Q, y + PAD // 2 // Q * Q; h, w = a.shape[:2]; used += h * w
        ed = np.pad(a, ((4, 4), (4, 4), (0, 0)), "edge"); ed[:4, :, 3] = ed[-4:, :, 3] = 0; ed[:, :4, 3] = ed[:, -4:, 3] = 0; y0, x0 = max(0, y - 4), max(0, x - 4); L[y0:y + h + 4, x0:x + w + 4] = ed[y0 - y + 4:, x0 - x + 4:]; C[y // Q:(y + h) // Q, x // Q:(x + w) // Q] = c
        man["plates"][n] = {"s": s, "u": [round(v / S, 6) for v in (x, y, x + w, y + h)], "w": j["w"], "h": j["h"], "ground": j["ground"], "top": j["top"], "own": round(j.get("glow", 0), 4) if j["own"] else 0, "foot": j.get("foot", 0), **{k: j[k] for k in ("hook", "bough") if k in j}, "points": [[round(v, 3) for v in p] for p in j["points"]]}
    Image.fromarray((np.clip(L, 0, 1) * 255 + .5).astype(np.uint8), "RGBA").save(f"pack/garden-{s}.png"); Image.fromarray((np.clip(C, 0, 1) * 255 + .5).astype(np.uint8), "RGBA").save(f"pack/garden-{s}-hue.png"); print("sheet", s, "used %.0f %%" % (100 * used / S / S), len(R), "plates")
json.dump(man, open("pack/garden.json", "w"), separators=(",", ":"))

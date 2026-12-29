# The small sprites of the town's people. Two steps, so that the painting can be tried again and again without Blender:
#   blender -b --factory-startup -P sheet.py -- render m0 s3 ...   poses the puppets on grids, writes wip/<size><page>.npz (part, limb, normal, depth);
#                                                                 `python sheet.py pages` tells who is on which page
#   python sheet.py paint                                          picks the paints, adds the marks, packs people.npy / people.json
import json, math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, "..")]
from body import *
WIP = os.path.join(HERE, "wip"); SIZES = {"s": (20, 8), "m": (32, 5)}   # art pixels for 1.7 m, samples per art pixel along one side
CELL = (240, 280); FOOT = (120, 240); DOWN = 7.0                       # samples per cell, the ground point in it, how far the camera looks down
UNIT = 1.7 / 160 / 1.0                                                 # metres per sample, the same for both sizes
def pages():
    """the same people are always on the same page, so that one page can be made again on its own"""
    import figures as fig
    P = [[]]
    for who in list(fig.OWN) + list(fig.ANIMAL):
        J = [(who, p, i, n, fps) for p, (n, fps) in fig.poses(who).items() for i in range(n)]
        if len(P[-1]) + len(J) > 72: P.append([])
        P[-1] += J
    return P

def render(only):
    import bpy, pickle, figures as fig, px, lib
    os.makedirs(WIP, exist_ok=True); px.WIP = lib.WIP = WIP; s = px.start(); s.cycles.device = "CPU"; mats = lib.NG("puppet"); mats.bsdf(mats.attr("col").outputs["Color"], .9, 0, spec=0)
    for a in ("part", "limb"): o = mats.n("OutputAOV", _aov_name=a); mats.put(o.inputs["Value"], mats.attr(a).outputs["Fac"]); v = s.view_layers[0].aovs.add(); v.name = a; v.type = "VALUE"
    vl = s.view_layers[0]; vl.use_pass_z = vl.use_pass_normal = True; s.cycles.use_denoising = False; s.cycles.samples = 1; s.cycles.use_adaptive_sampling = False; s.render.resolution_percentage = 100
    d = bpy.data.cameras.new("c"); d.type = "ORTHO"; d.clip_end = 100; cam = bpy.data.objects.new("c", d); s.collection.objects.link(cam); s.camera = cam; e = math.radians(DOWN); cam.rotation_euler = (math.pi / 2 - e, 0, 0); up = V(0, math.sin(e), math.cos(e)); fw = V(0, math.cos(e), -math.sin(e))
    for size, (tall, b) in SIZES.items():
        for g, page in enumerate(pages()):
            if only and f"{size}{g}" not in only: continue
            cols = 12; rows = math.ceil(len(page) / cols); W, H = cols * CELL[0], rows * CELL[1]; d.sensor_fit = "HORIZONTAL"; d.ortho_scale = W * UNIT; s.render.resolution_x, s.render.resolution_y = W, H; cam.location = -fw * 20; c = lib.coll("sheet"); marks = []
            for i, (who, p, j, n, fps) in enumerate(page):
                x, y = (i % cols) * CELL[0] + FOOT[0], (i // cols) * CELL[1] + FOOT[1]; at = V(1, 0, 0) * (x - W / 2) * UNIT + up * (H / 2 - y) * UNIT; B = fig.build(who, p, j / n, 1.7 / tall); M = move(*at) @ rot("z", fig.view(who, p) + (360 * j / n if p == "spin" else 0)); fig.mesh(f"{who}.{p}.{j}", B, c, M, mats.m, False)
                def flat(q): q = M[:3, :3] @ np.asarray(q) + M[:3, 3]; return (q[0] / UNIT + W / 2 - x, H / 2 - (q @ up) / UNIT - y, float(q @ fw) + 20)
                marks.append([{**m, **{a: flat(m[a]) for a in ("p", "a", "b") if a in m}} for m in B.marks])
            tag = f"{size}{g}"; A = {"part": "part", "limb": "limb", "cov": "Alpha", "dep": "Depth", "nor": "Normal"}; px._files(tag, None, A); bpy.ops.render.render(write_still=False); R = {k: px._read(tag, k, k != "nor") for k in A}
            np.savez_compressed(os.path.join(WIP, tag + ".npz"), part=np.where(R["cov"] > .5, R["part"].round(), 255).astype(np.uint8), limb=R["limb"].round().astype(np.uint8), dep=R["dep"].astype(np.float32), nor=(R["nor"] * 127).round().astype(np.int8))
            pickle.dump((page, marks), open(os.path.join(WIP, tag + ".pkl"), "wb")); print("PAGE", tag, W, H, len(page), flush=True)
            for o in list(c.objects): me = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)


# ---------------------------------------------------------------- painting
import pal
NONE = 255
TONE = np.array([[pal.IX[w] for w in PART[p][1].split()] for p in PARTS], np.uint8)
LIGHT = unit(V(-.62, -.42, .66)); HIGH = {"white": .52, "teal": .90, "aqua": .97, "amber": .90, "cream": .84, "red": .84, "skin": .80, "coral": .82, "pink": .80, "cat": 2, "page": .6, "peri": .8, "slate": .8, "indigo": .78, "plum": .8, "mauve": .84, "fox": .84}; LOW = {"white": .0, "skin": -.02, "cat": -.9}
WEIGHT = np.ones(32); WEIGHT[PI["skin"]] = 1.15; WEIGHT[PI["blush"]] = 1.1; WEIGHT[PI["boot"]] = 1.25
def shift(a, dy, dx, fill):
    r = np.full_like(a, fill); h, w = a.shape[:2]; r[max(dy, 0):h + min(dy, 0), max(dx, 0):w + min(dx, 0)] = a[max(-dy, 0):h + min(-dy, 0), max(-dx, 0):w + min(-dx, 0)]; return r
N4 = ((0, 1), (0, -1), (1, 0), (-1, 0)); N8 = N4 + ((1, 1), (1, -1), (-1, 1), (-1, -1))
def blocks(a, b): h, w = a.shape[0] // b, a.shape[1] // b; return a[:h * b, :w * b].reshape(h, b, w, b, *a.shape[2:]).swapaxes(1, 2).reshape(h, w, b * b, *a.shape[2:])
def tidy(k, T, keep):
    """a pixel with no equal neighbour takes over what most of its neighbours are; keep(value) says what may stand alone"""
    for _ in range(2):
        same = sum((shift(k, dy, dx, -1) == k).astype(int) for dy, dx in N8)
        for y, x in zip(*np.nonzero((same == 0) & (k >= 0))):
            if keep(k[y, x]): continue
            q = [(k[y + dy, x + dx], y + dy, x + dx) for dy, dx in N4 if 0 <= y + dy < k.shape[0] and 0 <= x + dx < k.shape[1]]; c = [v for v, *_ in q]; best = max(set(c), key=c.count); k[y, x] = best
            if best >= 0: T[y, x] = next(T[i, j] for v, i, j in q if v == best)
    return k, T
def paint(z, cell, b, marks, front):
    x, y = (cell % 12) * CELL[0], (cell // 12) * CELL[1]; S = np.s_[y:y + CELL[1], x:x + CELL[0]]; part, limb, dep, nor = (blocks(z[k][S], b) for k in ("part", "limb", "dep", "nor")); code = np.where(part == 255, -1, part.astype(int) + 32 * limb.astype(int)); h, w = code.shape[:2]; n = b * b
    full = (code >= 0).mean(-1); best = np.full((h, w), -1); score = np.zeros((h, w))
    for c in np.unique(code[code >= 0]): v = (code == c).mean(-1) * WEIGHT[c % 32]; m = v > score; best[m] = c; score[m] = v[m]
    best[full < np.where(np.isin(best // 32, (ARM, FARM)), .34, .46)] = -1; m = (code == best[..., None]) & (best[..., None] >= 0); k = np.maximum(m.sum(-1), 1); D = np.where(best >= 0, np.where(m, dep, 0).sum(-1) / k, 1e6); N = (nor / 127. * m[..., None]).sum(2) / k[..., None]; N /= np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-6); view = V(0, math.cos(math.radians(DOWN)), -math.sin(math.radians(DOWN))); N = np.where((N @ view)[..., None] > 0, -N, N); L = N @ LIGHT
    small = b == 8; hi = np.array([HIGH.get(p, .8) + .04 * small for p in PARTS] + [1] * (32 - len(PARTS)))[best % 32]; lo = np.array([LOW.get(p, .02) for p in PARTS] + [0] * (32 - len(PARTS)))[best % 32]; T = np.where(L > hi, 2, np.where(L < lo, 0, 1))
    mitts = {PI[p] for p in ("amber", "white", "red")}; thin = {PI[p] for p in ("skin", "blush", "metal", "flame", "ink")}; best, T = tidy(best, T, lambda c: c % 32 in thin or (c // 32 in (ARM, FARM) and c % 32 in mitts))
    # tones: a lone light or dark pixel inside a part goes back to the middle; small pieces stay plain
    for t in (0, 2):
        q = T == t; near = sum((shift(q, dy, dx, False) & (shift(best, dy, dx, -1) == best)).astype(int) for dy, dx in N4); T[q & (near == 0)] = 1
    li = np.where(best >= 0, best // 32, -1)
    if not front: far = np.isin(li, FAR); T[far] = np.maximum(T[far] - 1, 0)
    low = np.isin(li, (LEG, FLEG)); low[:FOOT[1] // b] = False; best[low] = -1; li[low] = -1   # no toe below the ground line
    if front: r = FOOT[1] // b - 1; q = (li[r - 1] == LEG) | (li[r - 1] == FLEG); q &= best[r] < 0; best[r, q], T[r, q], li[r, q], D[r, q] = best[r - 1, q], T[r - 1, q], li[r - 1, q], D[r - 1, q]   # flat soles, seen from the front
    r = FOOT[1] // b - 1; toe = (best[r] >= 0) & ((li[r] == LEG) | (li[r] == FLEG))   # a lone pixel under a boot goes, too
    for j in np.nonzero(toe)[0]:
        if not toe[max(j - 1, 0)] and not toe[min(j + 1, w - 1)] and (li[r - 1, max(j - 1, 0):j + 2] >= 0).sum() > 1: best[r, j] = -1; li[r, j] = -1
    gap = (best < 0) & np.logical_and.reduce([shift(best, dy, dx, -1) >= 0 for dy, dx in N4])   # pinholes close with shade
    for i, j in zip(*np.nonzero(gap)): q = max(((D[i + dy, j + dx], i + dy, j + dx) for dy, dx in N4)); best[i, j], li[i, j], D[i, j], T[i, j] = best[q[1:]], li[q[1:]], q[0], 0
    P = np.where(best >= 0, TONE[np.minimum(best % 32, len(PARTS) - 1), T], NONE).astype(np.uint8)
    # where two pieces of one colour meet, the one behind gets a dark edge
    edge = np.zeros((h, w), bool)
    for dy, dx in ((0, 1), (1, 0)): q = shift(P, dy, dx, NONE); l = shift(li, dy, dx, -1); d = shift(D, dy, dx, 1e6); edge |= (best >= 0) & (l >= 0) & (l != li) & (q == P) & (D > d + .012)
    P[edge] = TONE[best[edge] % 32, np.maximum(T[edge] - 1, 0)]
    cat = edge & (best % 32 == PI["cat"]) & (li == TORSO); P[cat] = pal.IX["slate"]   # ink has no darker step: a pale line instead
    out = (P == pal.IX["white"]) & np.logical_or.reduce([shift(P, dy, dx, NONE) == NONE for dy, dx in N4]); P[out] = pal.IX["mist"]   # white things keep an edge in front of snow
    rim = (best % 32 == PI["cat"]) & (best >= 0) & (shift(best, 1, 0, -1) < 0) & (li != OTHER) & (N[..., 2] > .3); rim &= shift(rim, 0, 1, False) | shift(rim, 0, -1, False); P[rim] = pal.IX["slate"]
    part = np.where(best >= 0, best % 32, -1); eyes = []; net = part == PI["net"]; P[net] = np.where(np.add.outer(np.arange(h), np.arange(w)) % 2, pal.IX["haze"], pal.IX["indigo"])[net]
    for m in marks:
        ink = pal.IX["mist" if m["paint"] == "glass" else m["paint"]]
        if m["k"] == "dot":
            X, Y, Z = m["p"]; i, j = int((Y + FOOT[1]) // b), int((X + FOOT[0]) // b)
            if not (0 <= i < h and 0 <= j < w) or Z - m["slack"] > D[i, j]: continue
            if m["on"]:
                ok = [PI[o] for o in m["on"]]
                eye = "skin" in m["on"] and m["paint"] == "ink"
                if eye and small and not front and part[i, j] not in ok and j + 1 < w and part[i, j + 1] == PI["skin"]: j += 1   # hair in the way
                if part[i, j] not in ok: continue
                if eye:
                    if not front and j + 1 < w and part[i, j + 1] not in ok and part[i, j - 1] == PI["skin"]: j -= 1   # room for the nose
                    mine = [e for e in eyes if abs(e[0] - i) < 4 and abs(e[1] - j) < 6]   # the two eyes of one face
                    if front and small and mine and abs(j - mine[0][1]) == 1 and part[i, 2 * j - mine[0][1]] == PI["skin"]: j = 2 * j - mine[0][1]
                    if any(abs(j - q) < 2 for _, q in mine): continue
                    if mine: i = mine[0][0]
                    eyes.append((i, j))
            P[i, j] = ink
            if m["paint"] == "glass":   # round glasses: a pale pixel between two dark ones
                for q in (j - 1, j + 1):
                    if 0 <= q < w and P[i, q] != pal.IX["mist"] and (q > j or part[i, q] == PI["skin"] or part[i, q] == PI["blush"]) and best[i, q] >= 0: P[i, q] = pal.IX["ink"]
        else:
            (x0, y0, z0), (x1, y1, z1) = m["a"], m["b"]; q = ((x0 + FOOT[0]) / b, (y0 + FOOT[1]) / b, (x1 + FOOT[0]) / b, (y1 + FOOT[1]) / b); n = max(1, int(math.ceil(max(abs(q[2] - q[0]), abs(q[3] - q[1])))))
            for e in range(n + 1):
                t = e / n; j, i = int(math.floor(lerp(q[0], q[2], t))), int(math.floor(lerp(q[1], q[3], t)))
                if 0 <= i < h and 0 <= j < w and lerp(z0, z1, t) - m["slack"] < D[i, j]: P[i, j] = ink
    return P

def crop(P, ax, ay): ys, xs = np.nonzero(P != NONE); y, x = ys.min(), xs.min(); return P[y:ys.max() + 1, x:xs.max() + 1], ax - x, ay - y
# coral and cream cloth have the tones of skin and these four looked undressed; the renders on disk still hold the old colours
DRESS = {"baker": ("coral", "red"), "skater1": ("coral", "red"), "p4": ("coral", "amber"), "writer": ("cream", "teal")}
def sprites(only=None):
    """every frame of both sizes -> {size: {who.pose: [(picture, ax, ay), ...]}}, fps"""
    import pickle
    out, rate = {}, {}
    for size, (_, b) in SIZES.items():
        O = out[size] = {}
        for g in range(len(pages())):
            if not os.path.exists(os.path.join(WIP, f"{size}{g}.npz")): print("no page", size, g, "yet"); continue
            z = dict(np.load(os.path.join(WIP, f"{size}{g}.npz"))); page, marks = pickle.load(open(os.path.join(WIP, f"{size}{g}.pkl"), "rb"))
            for i, (who, p, j, n, fps) in enumerate(page):
                import figures as fig
                if only and who not in only: continue
                if who in DRESS: x, y = (i % 12) * CELL[0], (i // 12) * CELL[1]; S = np.s_[y:y + CELL[1], x:x + CELL[0]]; q = z["part"][S]; q[(q == PI[DRESS[who][0]]) & (z["limb"][S] != HELD) & (z["limb"][S] != OTHER)] = PI[DRESS[who][1]]
                P = paint(z, i, b, marks[i], fig.view(who, p) in (90, -90) or p == "spin"); O.setdefault(f"{who}.{p}", []).append(crop(P, FOOT[0] // b, FOOT[1] // b - 1)); rate[f"{who}.{p}"] = fps
    return out, rate

RGB = np.array(pal.RGB + [(0, 0, 0)] * (256 - len(pal.RGB)), np.uint8)
def strip(O, names, bg, zoom, gap=3):
    """rows of poses standing on one line, for looking at"""
    from PIL import Image
    rows = []
    for row in names:
        fr = [f for n in row for f in O.get(n, []) + [None]]; up = max(f[2] + 1 for f in fr if f); dn = max(f[0].shape[0] - f[2] - 1 for f in fr if f); w = sum((f[0].shape[1] + gap) if f else 4 for f in fr) + 4; A = np.full((up + dn + 4, w), pal.IX[bg], np.uint8); x = 3
        for f in fr:
            if f is None: x += 4; continue
            q = f[0]; y = up + 1 - f[2]; S = A[y:y + q.shape[0], x:x + q.shape[1]]; S[q != NONE] = q[q != NONE]; x += q.shape[1] + gap
        rows.append(A)
    W = max(r.shape[1] for r in rows); A = np.concatenate([np.pad(r, ((0, 0), (0, W - r.shape[1])), constant_values=pal.IX[bg]) for r in rows]); return Image.fromarray(RGB[A]).resize((W * zoom, A.shape[0] * zoom), 0)

def birds(O, rate):
    import birds as B
    for name, (fps, d) in B.G.items():
        rate[name] = fps
        for size, frames in d.items(): O[size][name] = [crop(np.array([[NONE if c == "." else pal.IX[B.INK[c]] for c in r] for r in rows.split()], np.uint8), ax, ay) for rows, ax, ay in frames]

def pack(O, wide=1024):
    """shelves, tall ones first; equal pictures share a place"""
    F = [(f[0], (size, n, i)) for size in O for n in O[size] for i, f in enumerate(O[size][n])]; F.sort(key=lambda q: (-q[0].shape[0], -q[0].shape[1])); at, seen, x, y, tall, put = {}, {}, 0, 0, 0, []
    for p, key in F:
        k = (p.shape, p.tobytes())
        if k not in seen:
            h, w = p.shape
            if x + w > wide: x, y, tall = 0, y + tall + 1, 0
            seen[k] = (x, y); put.append((p, x, y)); x += w + 1; tall = max(tall, h)
        at[key] = seen[k]
    A = np.full((y + tall, max(x + p.shape[1] for p, x, _ in put)), NONE, np.uint8)
    for p, x, y in put: A[y:y + p.shape[0], x:x + p.shape[1]] = p
    return A, at
def write():
    O, rate = sprites(); birds(O, rate)
    for o in O.values():
        if "skater1.pair" in o: o["skater2.pair"] = o["skater1.pair"]; rate["skater2.pair"] = rate["skater1.pair"]
    both = set(O["m"]) & set(O["s"]); O = {size: {n: v for n, v in o.items() if n in both} for size, o in O.items()}
    A, at = pack(O); J = {"w": int(A.shape[1]), "h": int(A.shape[0]), "poses": {n: {"fps": rate[n], **{size: [[*at[size, n, i], f[0].shape[1], f[0].shape[0], int(f[1]), int(f[2])] for i, f in enumerate(O[size][n])] for size in SIZES}} for n in O["m"]}}
    np.save(os.path.join(HERE, "people.npy"), A); open(os.path.join(HERE, "people.json"), "w").write(json.dumps(J, separators=(",", ":"))); print("people.npy", A.shape, len(J["poses"]), "poses", sum(len(v["m"]) for v in J["poses"].values()), "frames per size"); return O, rate
def contact(O, rate):
    """everything, for judging: each row at 6x, the ground changing between snow, indigo and mauve; and the walks as a loop"""
    from PIL import Image
    who = list(dict.fromkeys(n.split(".")[0] for n in O["m"])); ims = [strip(O["m"], [[f"{w}.stand" for w in who if f"{w}.stand" in O["m"]]], bg, 6) for bg in ("white", "indigo", "mauve")]
    for size, wide in (("m", 420), ("s", 420)):
        rows, x = [[]], 0
        for n in O[size]:
            w = sum(f[0].shape[1] + 3 for f in O[size][n]) + 4
            if x + w > wide: rows.append([]); x = 0
            rows[-1].append(n); x += w
        ims += [strip(O[size], [r], ("white", "indigo", "mauve")[i % 3], 6) for i, r in enumerate(rows)]
    W = max(i.width for i in ims); C = Image.new("RGB", (W, sum(i.height for i in ims)), pal.P["night"]); y = 0
    for i in ims: C.paste(i, (0, y)); y += i.height
    C.save(os.path.join(HERE, "contact.png"), optimize=True)
    names = [n for n in O["m"] if n.split(".")[1] in ("walk", "run", "push", "carry", "tray", "umbrella", "roll", "skate", "fly")]; fr = []
    for t in range(12):
        rows = []
        for size in ("m", "s"):
            for k in range(0, len(names), 10): A = {n: [O[size][n][t % len(O[size][n])]] for n in names[k:k + 10]}; wide = {n: max(f[1] for f in O[size][n]) for n in A}; rows.append(line(A, wide, {n: max(f[0].shape[1] - f[1] for f in O[size][n]) for n in A}, {n: max(f[2] for f in O[size][n]) for n in A}, ("white", "indigo", "mauve")[(k // 10) % 3]))
        W = max(r.shape[1] for r in rows); fr.append(np.concatenate([np.pad(r, ((0, 0), (0, W - r.shape[1])), constant_values=pal.IX["night"]) for r in rows]))
    q = [Image.fromarray(np.minimum(f, 31).repeat(4, 0).repeat(4, 1), "P") for f in fr]; flat = [c for v in pal.RGB for c in v]
    for i in q: i.putpalette(flat + [0] * (768 - len(flat)))
    q[0].save(os.path.join(HERE, "walks.gif"), save_all=True, append_images=q[1:], duration=145, loop=0)
def line(A, left, right, up, bg):
    H = max(up.values()) + 6; R = np.full((H, sum(left[n] + right[n] + 5 for n in A)), pal.IX[bg], np.uint8); x = 2
    for n, (f,) in A.items(): p, ax, ay = f; y = H - 5 - ay; S = R[y:y + p.shape[0], x + left[n] - ax:x + left[n] - ax + p.shape[1]]; S[p[:S.shape[0]] != NONE] = p[:S.shape[0]][p[:S.shape[0]] != NONE]; x += left[n] + right[n] + 5
    return R

if __name__ == "__main__":
    if "--" in sys.argv and "render" in sys.argv: render(tuple(sys.argv[sys.argv.index("render") + 1:]))
    elif "pages" in sys.argv: [print(i, len(p), *dict.fromkeys(q[0] for q in p)) for i, p in enumerate(pages())]
    elif "paint" in sys.argv: contact(*write())

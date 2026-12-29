# Packs the hollow under the bridge: the far town as a painted picture, everything near as parts whose light moves with the fire.
import sys, os, json, numpy as np; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE)); os.chdir(os.path.dirname(HERE))
from pal import *; from ink import *; from packer import write; import kit, math
W, H, SHIFT = 512, 307, 24   # the parts were surveyed on a plate 512 wide; it lies in the middle of the 560
CUTS = [[.006, .024, .075, .200], [.034, .085, .175, .36], [.004, .012, .030, .070], [.012, .034, .075, .125]]   # things warm, walls warm, things cold, walls cold
BIG = [KI[q] for q in ("vault", "ground", "snow", "brick")]; enc = lambda L: (np.sqrt(np.clip(L / .7, 0, 1)) * 255).round().astype(np.uint8); yy, xx = np.mgrid[:H, :W]
def slices(p, nudge, hide=None):
    c = p["cov"] if hide is None else p["cov"] & ~hide; g = p["glow"]; paint = np.full((H, W), 255, np.uint8); dim = paint.copy(); circuit = np.zeros((H, W), np.uint8)
    for k, (on, off) in enumerate((("red", "plum"), ("amber", "mauve"), ("aqua", "deep"), ("haze", "indigo"))): q = g == 10 + k; paint[q] = IX[on]; dim[q] = IX[off]; circuit[q] = 240 + ((xx[q] // 7) * 3 + k) % 8
    q = g == 2; paint[q] = IX["amber"]; dim[q] = IX["mauve"]; circuit[q] = 211 + (xx[q] // 3 * 5 + yy[q] // 3 * 7) % 3
    q = g == 3; paint[q] = IX["cream"]; dim[q] = IX["mist"]; circuit[q] = 200
    L = enc(p["L"]); a = np.dstack([p["kind"], (nudge + 2) + np.where(np.isin(p["kind"], BIG), 8, 0), paint, np.where(c, 255, 0)]).astype(np.uint8); L = np.minimum(L // 5 * 5 + 2 * (L > 0), 255).astype(np.uint8); return np.stack([a, L[..., :4], np.dstack([L[..., 4], L[..., 5], circuit, dim])]), c   # coarser light packs to half the size
def lay(pieces, wide=1024):
    """name -> (slices, cover, wall); crops each to what it covers and lays them out with a free pixel between"""
    boxes = {}
    for n, (s, c, wall) in pieces.items(): ys, xs = np.where(c); boxes[n] = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    x = y = row = 0; at = {}
    for n in sorted(pieces, key=lambda n: -(boxes[n][3] - boxes[n][1])):
        x0, y0, x1, y1 = boxes[n]; w, h = x1 - x0, y1 - y0
        if x + w > wide: x = 0; y += row + 1; row = 0
        at[n] = [int(v) for v in (x, y, w, h, x0 + SHIFT, y0, pieces[n][2])]; x += w + 1; row = max(row, h)
    out = np.zeros((3, y + row, wide, 4), np.uint8)
    for n, (s, c, wall) in pieces.items(): X, Y, w, h, *_ = at[n]; x0, y0, x1, y1 = boxes[n]; out[:, Y:Y + h, X:X + w] = np.where(c[None, y0:y1, x0:x1, None], s[:, y0:y1, x0:x1], 0)
    return out, at
# colours of the awake people that the sleeper did not need
ALB.update({(8, 7, 21): "navy", (5, 5, 6): "iron", (15, 6, 14): "dark", (3, 3, 4): "iron", (30, 11, 19): "brick", (62, 24, 20): "fawn", (36, 40, 48): "metal", (9, 5, 4): "dark"})
# the hollow is a little different in each state: shadows of what stands there. Outside these boxes the first picture stays.
STATES = {"away": (24, 176, 512, 307), "fire": (40, 128, 512, 307), "party": (40, 128, 512, 307)}
LOOSE = ("cart", "guitar", "pack", "kettle", "boots", "fold", "bag", "rimkettle", "bottle", "cake", "gift")
FIGURES = {"wake": 3, "stretch": 3, "light": 3, "warm": 3, "play": 4, "sip": 5, "mate": 5, "guest": 3, "rest": 3, "hark": 3}
def shell(tag, box=None):
    s = parts(tag); chalk(s); hide = None
    if box: hide = np.ones(s["cov"].shape, bool); hide[box[1]:box[3], box[0]:box[2]] = False
    return *slices(s, np.minimum(edges(s, False) + bricks(s, "vault", .20, 3) + bricks(s, "wall", .42, 5) + np.where((s["mat"] == "slab") & (s["jnt"] > .5), -1, 0), 1).clip(-2, 1), hide), 1
def thing(tag, before=None):
    """what is not a wall; `before` holds the depth of things that hide it"""
    p = parts(tag)
    if tag.startswith("guest"): p["kind"][np.abs(np.round(load(tag)["alb"] * 100) - (62, 24, 20)).max(-1) < 1.5] = KI["red"]   # her blouse in coral looked like bare skin by the fire
    n = edges(p, True); n[(p["kind"] == KI["mustard"]) & (tag.rstrip("0123456789") in FIGURES)] = 1   # the patch and the buttons stay amber
    return *slices(p, n, None if before is None else p["dep"] > before), 0
def kept(tag, make):
    """the finished part of one survey; made again only when the survey is newer (delete wip/parts after a change to the code above)"""
    f = f"wip/parts/{tag}.npz"; os.makedirs("wip/parts", exist_ok=True)
    if not os.path.exists(f) or os.path.getmtime(f) < os.path.getmtime(f"wip/{tag}.npz"): a, c, wall = make(); np.savez_compressed(f, a=a, c=c, wall=wall)
    z = np.load(f); return z["a"], z["c"], int(z["wall"])
def collect():
    P = {"shell": kept("shell", lambda: shell("shell"))}; c = parts("cast"); P["cast"] = kept("cast", lambda: (*slices(c, edges(c, True)), 0)); behind = np.minimum(c["dep"], np.minimum(parts("pack")["dep"], parts("kettle")["dep"])) + .004
    for n, b in STATES.items(): P[f"shell_{n}"] = kept(f"shell_{n}", lambda: shell(f"shell_{n}", b)); P[f"cast_{n}"] = kept(f"cast_{n}", lambda: thing(f"cast_{n}"))
    for t in ("man0", "man1", "man2", "dog0", "dog1", "dog2"): P[t] = kept(t, lambda: thing(t, behind))
    for t in (*LOOSE, *(f"{n}{k}" for n, many in FIGURES.items() for k in range(many))):
        if not os.path.exists(f"wip/{t}.npz"): print("no", t); continue
        P[t] = kept(t, lambda: thing(t, c["dep"] + .004))
    # the sides of the arch once more, to hide whoever walks past the mouth behind them
    s = parts("shell"); wall = P["shell"]
    for n, (x0, x1) in (("jambleft", (150, 200)), ("jambright", (408, 512))): keep = s["cov"] & (s["dep"] < 11.6) & (xx >= x0) & (xx < x1) & (yy > 110) & (yy < 232) & (s["kind"] != KI["snow"]); P[n] = (np.where(keep[None, ..., None], wall[0], 0).astype(np.uint8), keep, 1)
    return P

# ---- what is painted plainly: tracks in the snow, and the walkers beyond the mouth of the arch
def tracks(old):
    """his boots, the dog's paws and one wheel, from the hollow out over the snow to the right; half snowed in when old"""
    s = kit.Sheet(200, 30); r = np.random.default_rng(3); way = lambda t: (4 + 190 * t, 25 - 21 * t ** 1.7)
    for k in range(200):
        x, y = way(k / 200)
        if (k // 9) % (3 if old else 9) or (not old and k % 9 < 7): s.rect(x, y, x + 1, y + 1, "haze" if not old and k < 130 else "mist")
    for k in range(0, 24, 2 if old else 1):
        x, y = way(k / 24 + .01); big = 1 - k / 40; s.rect(x + 2, y - 5 * big - 1 + 2 * (k % 2), x + 2 + round(4 * big), y - 5 * big + 1 + 2 * (k % 2), "mist" if old else "haze")
        if not old: s.px(x + 5, y - 5 * big + 2 * (k % 2), "peri")
        if not old and k % 2: s.rect(x - 1, y + 4 * big, x + 1, y + 4 * big + 1, "haze")
    return s.b
def cart(turn):
    """his cart at the distance of the river bank, handles to the right"""
    s = kit.Sheet(66, 56); s.put(s.disc(15, 17, 10, 12), "red"); s.put(s.disc(11, 15, 4, 7) & s.disc(15, 17, 9, 11), "coral"); s.rect(12, 0, 19, 6, "red"); s.rect(12, 5, 19, 7, "amber"); s.rect(26, 15, 48, 26, "teal"); s.rect(26, 15, 48, 17, "aqua"); s.rect(26, 24, 48, 26, "deep")
    for x in (31, 42): s.rect(x, 15, x + 2, 26, "peach")
    s.rect(2, 26, 50, 40, "mauve"); s.rect(2, 26, 50, 28, "coral"); s.rect(2, 32, 50, 33, "plum"); s.rect(2, 38, 50, 40, "plum")
    for x in (2, 24, 47): s.rect(x, 25, x + 3, 41, "plum")
    s.line(49, 32, 62, 24, "plum", 2); s.rect(44, 40, 46, 52, "plum"); c, w = (17, 42), 13; q = s.disc(*c, w); s.put(q & ~s.disc(*c, w - 2), "ink")
    for k in range(8): a = k * math.pi / 4 + turn; s.line(c[0], c[1], c[0] + (w - 2) * math.cos(a), c[1] + (w - 2) * math.sin(a), "mauve")
    s.put(s.disc(*c, 2.6), "ink"); return s.b
def walkers():
    import quay_people as Q; out, at = {}, {}
    for n, frames in Q.load("walkers").items():
        for k, (a, ax, ay) in enumerate(frames): out[f"{n}{k}"] = a; at[f"{n}{k}"] = [int(ax), int(ay)]
    return out, at
if __name__ == "__main__":
    picture, at = lay(collect()); t = np.load("wip/town.npz"); info = json.load(open("tex/town.json")); ramp = np.array([[r[k] for r in WARM] for k in range(5)] + [[r[k] for r in COLD] for k in range(5)], np.uint8)
    # moving things across the river
    from packer import sheet; import places_letters as Z; far, feet = walkers(); props, where = sheet({**Z.RIVER, **far, "tracks": tracks(False), "oldtracks": tracks(True), **{f"cart{k}": cart(k * .26) for k in range(3)}})
    write("bridge", {"town": np.dstack([t["base"], t["glow"], t["gid"]]).astype(np.uint8), "parts": picture, "ramp": ramp, "props": props}, {"parts": at, "cuts": CUTS, "props": where, "feet": feet, "smoke": [[x - 0, y] for x, y in info["smoke"]], "water": info["water"]}); print(picture.shape, {k: v[:4] for k, v in at.items()})

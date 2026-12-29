# peek.py out.jpg cell-height name[,name...]: plates relit two ways (moon behind; lantern from the left), side by side
import sys, json, numpy as np
from PIL import Image
out, H, names = sys.argv[1], int(sys.argv[2]), sys.argv[3].split(","); cells = []
for n in names:
    l = np.asarray(Image.open(f"out/{n}-l.png").convert("RGBA"), np.float32) / 255; c = np.asarray(Image.open(f"out/{n}-c.png").convert("RGBA"), np.float32) / 255; j = json.load(open(f"out/{n}.json"))
    hue = c[..., :3] * 3; s = l[..., :3] ** 2 * j["top"]; f = c[..., 3:] ** 2 * j.get("glow", j["top"]); a = l[..., 3:]
    for moon, left, right, front in ((1, 0, 0, 0), (.25, 1.2, .1, .25)):
        o = hue * (s[..., :1] * np.array([.55, .72, 1.0]) * 1.5 * moon + s[..., 1:2] * np.array([1, .56, .24]) * left + s[..., 2:3] * np.array([1, .56, .24]) * right + (f * np.array([1, .56, .24]) * front if not j["own"] else f * 1.5))
        g = np.linspace(.2, 1, a.shape[0])[:, None, None] * np.array([.035, .040, .085]); o = o * a + g * (1 - a); o = 1 - np.exp(-o * 3.2)
        im = Image.fromarray((np.clip(o, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)); cells.append(im.resize((round(im.width * H / im.height), H), Image.LANCZOS))
W = min(1900, sum(c.width for c in cells)); rows, x = [[]], 0
for c in cells:
    if x + c.width > 1900 and rows[-1]: rows.append([]); x = 0
    rows[-1].append(c); x += c.width
S = Image.new("RGB", (max(sum(c.width for c in r) for r in rows), H * len(rows)))
for i, r in enumerate(rows):
    x = 0
    for c in r: S.paste(c, (x, i * H)); x += c.width
S.save(out, quality=88)

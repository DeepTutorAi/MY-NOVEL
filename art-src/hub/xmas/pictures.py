# Small flat pictures that lie on things: the chalk tree, the patched blanket, the mattress ticking.
from PIL import Image, ImageDraw; import os, random; os.makedirs("tex", exist_ok=True)
random.seed(3)
def chalk():
    im = Image.new("L", (56, 80), 0); d = ImageDraw.Draw(im); P = [(28, 14), (17, 31), (24, 30), (11, 49), (20, 48), (4, 69)]
    left = P; right = [(56 - x, y) for x, y in P]
    for side in (left, right): d.line(side, fill=230, width=2)
    d.line([(4, 69), (24, 69)], fill=230, width=2); d.line([(32, 69), (52, 69)], fill=230, width=2); d.line([(24, 69), (24, 78)], fill=210, width=2); d.line([(32, 69), (32, 78)], fill=210, width=2)
    for a, b in (((19, 36), (37, 41)), ((14, 52), (42, 57))): d.line([a, ((a[0] + b[0]) // 2, max(a[1], b[1]) + 3), b], fill=170, width=1)
    s = [(28, 1), (30, 6), (35, 6), (31, 9), (33, 14), (28, 11), (23, 14), (25, 9), (21, 6), (26, 6), (28, 1)]; d.line(s, fill=255, width=1)
    p = im.load()
    for y in range(80):
        for x in range(56):
            if p[x, y] and random.random() < .13: p[x, y] = 90
    im.save("tex/chalk.png")
def patches():
    cols = [(52, 78, 92), (122, 88, 44), (112, 44, 40), (78, 86, 96), (140, 124, 98), (58, 76, 58), (96, 62, 78), (44, 54, 84)]; W, H, c = 7, 6, 14; im = Image.new("RGB", (W * c, H * c)); d = ImageDraw.Draw(im); last = {}
    for j in range(H):
        for i in range(W):
            k = random.choice([q for q in range(len(cols)) if q not in (last.get((i - 1, j)), last.get((i, j - 1)))]); last[i, j] = k; a = cols[k]; x, y = i * c, j * c; d.rectangle([x, y, x + c - 1, y + c - 1], fill=a)
            if (i + j) % 3 == 0:
                for q in range(0, c, 4): d.line([(x + q, y), (x + q, y + c - 1)], fill=tuple(int(v * .78) for v in a))
            elif (i * 2 + j) % 5 == 0:
                for q in range(2, c, 5):
                    for r in range(2, c, 5): d.point((x + q, y + r), fill=tuple(min(255, int(v * 1.5)) for v in a))
            for q in range(1, c, 3): d.point((x + q, y), fill=(196, 180, 150)); d.point((x, y + q), fill=(196, 180, 150))
    im.save("tex/patches.png")
def ticking():
    im = Image.new("RGB", (64, 8), (150, 140, 122)); d = ImageDraw.Draw(im)
    for x in range(0, 64, 6): d.line([(x, 0), (x, 7)], fill=(70, 82, 104)); d.point((x + 3, 4), fill=(110, 100, 90))
    im.save("tex/ticking.png")
def chalkpx():
    """the chalk tree at the art's own size: 1 = line, 2..4 = bottle caps"""
    im = Image.new("L", (47, 66), 0); d = ImageDraw.Draw(im); L = [(23, 12), (14, 26), (19, 26), (8, 41), (15, 41), (2, 57)]
    for side in (L, [(46 - x, y) for x, y in L]): d.line(side, fill=1, width=1); d.line([(x + 1, y) for x, y in side], fill=1, width=1)
    d.line([(2, 57), (19, 57)], fill=1); d.line([(27, 57), (44, 57)], fill=1); d.line([(19, 57), (19, 65)], fill=1); d.line([(27, 57), (27, 65)], fill=1)
    for y0, a, b in ((30, 15, 33), (45, 10, 38)):
        for x in range(a, b): t = (x - a) / (b - a); y = y0 + round(3.5 * 4 * t * (1 - t) + 3 * t); im.putpixel((x, y), 1 if x % 3 else 0)
    for x, y in ((23, 0), (23, 1), (22, 2), (24, 2), (23, 2), (18, 4), (19, 4), (20, 4), (21, 4), (25, 4), (26, 4), (27, 4), (28, 4), (20, 6), (21, 5), (25, 5), (26, 6), (21, 7), (25, 7), (20, 9), (26, 9), (21, 8), (25, 8), (22, 8), (24, 8), (19, 10), (27, 10)): im.putpixel((x, y), 1)
    p = im.load()
    for y in range(66):
        for x in range(47):
            if p[x, y] == 1 and random.random() < .09: p[x, y] = 0
    for x, y, c in ((17, 23, 2), (28, 32, 3), (12, 38, 3), (24, 44, 4), (33, 47, 2), (17, 52, 2), (30, 54, 3), (9, 54, 4)): [im.putpixel((x + i, y + j), c) for i in range(2) for j in range(2)]
    im.save("tex/chalkpx.png")
chalk(); patches(); ticking(); chalkpx()

# Pixel drawings of the skin -> SVG data URIs. Every picture is a small grid of letters; each letter is a flat paint.
PAINT = {"k": "#1c1836", "n": "#2d2852", "i": "#443f7c", "s": "#5a5f9f", "p": "#6f80bd", "h": "#8da4d6", "m": "#b9cdee", "w": "#fcf9ff", "a": "#7edcd9", "t": "#23849a", "d": "#1d4f72",
         "u": "#542b55", "v": "#994a70", "c": "#e0696c", "e": "#f7a688", "y": "#ffe0ab", "o": "#ffb54f", "r": "#d23a50"}

def boxes(rows):
    """Few rectangles per paint. Paints lie on each other: an earlier one may run on under the later ones, which cover it."""
    h, w = len(rows), max(map(len, rows)); rows = [r.ljust(w, ".") for r in rows]; flat = "".join(rows).replace(".", "")
    order = sorted(set(flat), key=lambda c: (c != "k", -flat.count(c), c)); out = []
    for i, c in enumerate(order):
        free = set(order[i:]); ok = [[v in free for v in r] for r in rows]; need = {(x, y) for y in range(h) for x in range(w) if rows[y][x] == c}
        while need:
            x, y = min(need, key=lambda p: (p[1], p[0])); best = None      # of the rectangles over this pixel, the one that covers most of what is left
            for y0 in range(y, -1, -1):
                if not ok[y0][x]: break
                l, r = 0, w
                for y1 in range(y0, h):
                    if not ok[y1][x]: break
                    a = x
                    while a > l and ok[y1][a - 1]: a -= 1
                    b = x + 1
                    while b < r and ok[y1][b]: b += 1
                    l, r = max(l, a), min(r, b)
                    if y1 >= y:
                        got = [p for p in need if l <= p[0] < r and y0 <= p[1] <= y1]
                        if best is None or len(got) > len(best[1]): best = ((min(p[0] for p in got), min(p[1] for p in got), max(p[0] for p in got) + 1, max(p[1] for p in got) + 1), got)
            out.append((c, best[0])); need -= set(best[1])
    back = grid(w, h)
    for c, (x0, y0, x1, y1) in out:
        for y in range(y0, y1): back[y][x0:x1] = c * (x1 - x0)
    assert text(back) == rows
    return out, w, h

def uri(rows):
    out, w, h = boxes(rows); paths = {}
    for c, (x0, y0, x1, y1) in out: paths[c] = paths.get(c, "") + f"M{x0} {y0}h{x1 - x0}v{y1 - y0}H{x0}"
    body = "".join(f"%3Cpath fill='%23{PAINT[c][1:]}' d='{d}'/%3E" for c, d in paths.items())
    return f"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {w} {h}' shape-rendering='crispEdges'%3E{body}%3C/svg%3E\")", w, h

def grid(w, h): return [["."] * w for _ in range(h)]
def text(g): return ["".join(r) for r in g]

# --- the title: a two-pixel pen, capitals ten high, small letters seven, all on one line
F = {
 "P": "######. ####### ##...## ##...## ####### ######. ##..... ##..... ##..... ##.....",
 "i": "## ## .. ## ## ## ## ## ## ##",
 "-": ".... .... .... .... .... #### #### .... .... ....",
 "c": "...... ...... ...... .##### ###### ##.... ##.... ##.... ###### .#####",
 "h": "##.... ##.... ##.... #####. ###### ##..## ##..## ##..## ##..## ##..##",
 "a": "...... ...... ...... #####. ###### ....## ###### ##..## ###### .#####",
 "n": "...... ...... ...... #####. ###### ##..## ##..## ##..## ##..## ##..##",
 "D": "#####.. ######. ##..### ##...## ##...## ##...## ##...## ##..### ######. #####..",
 "e": "...... ...... ...... .####. ###### ##..## ###### ##.... ###### .#####",
 "l": "## ## ## ## ## ## ## ## ## ##",
 "r": "..... ..... ..... ##### ##### ##... ##... ##... ##... ##...",
 "t": ".... ##.. ##.. #### #### ##.. ##.. ##.. #### .###",
 " ": "... ... ... ... ... ... ... ... ... ...",
}
def title(word="Pii-chan Dechalert"):
    ink = [""] * 10
    for ch in word:
        for y, r in enumerate(F[ch].split()): ink[y] += r + "."
    w = len(ink[0]) + 1; g = grid(w, 14); X, Y = 1, 2          # one pixel of outline, one line for the snow
    for y in range(10):
        for x, c in enumerate(ink[y]):
            if c == "#": g[y + Y][x + X] = "y" if y < 6 else "o"
    # snow lies on every pixel that has open air above it in the upper half; it is thicker in the middle of a ledge
    fall = [0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 0]
    for y in range(2, 8):
        x = 0
        while x < w:
            if g[y][x] in "yo" and all(g[k][x] == "." for k in range(y)):
                x0 = x
                while x < w and g[y][x] in "yo" and all(g[k][x] in "." for k in range(y)): x += 1
                n = x - x0
                if n >= 2:
                    for q in range(x0, x):
                        g[y][q] = "w"
                        if n == 2 or x0 < q < x - 1: g[y - 1][q] = "w"
                        if n > 2 and fall[q % 17] and y + 1 < 12 and g[y + 1][q] in "yo": g[y + 1][q] = "m"
            else: x += 1
    solid = [[c != "." for c in r] for r in g]
    for y in range(14):
        for x in range(w):
            if not solid[y][x] and any(0 <= y + b < 14 and 0 <= x + a < w and solid[y + b][x + a] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, 1), (1, -1), (-1, -1), (0, -2))): g[y][x] = "k"
    return text(g)

# --- snow that lies on a frame: left end, a stretch that repeats, right end. An empty line above and below keeps the edge of
# one tile from bleeding into the other. The frame begins on line 5 and is two lines thick; the ends lap one pixel over the middle.
def runs(s): return [int(v) for part in s.split() for v, n in [part.split("x")] for _ in range(int(n))]
def snow(tops, feet, ice=()):
    tops, feet = runs(tops), runs(feet); assert len(tops) == len(feet), (len(tops), len(feet)); g = grid(len(tops), 10)
    for x, (t, f) in enumerate(zip(tops, feet)):
        for y in range(t, f + 1): g[y + 1][x] = "w"
        g[f + 1][x] = "m"
    for x, n in ice:
        for k in range(1, n + 1):
            if feet[x] + k < 8: g[feet[x] + k + 1][x] = "a"
    return text(g)
SNOW_L = snow("4x1 3x1 2x2 1x5", "5x1 6x4 5x4", [(3, 1)])
SNOW_M = snow("1x9 2x14 1x12 0x11 1x15 2x16 1x7 2x6 1x6",
              "5x9 6x5 7x2 6x3 5x13 6x10 5x14 6x4 7x3 6x6 5x15 6x5 5x7", [(10, 1), (34, 1), (36, 1), (40, 1), (64, 1), (77, 1), (85, 1), (87, 1)])
SNOW_R = snow("1x4 2x2 3x2 4x1", "5x3 6x5 5x1", [(6, 1)])

ICON = {
 "tree": ["...yy...", "...at...", "..wwtt..", "..attt..", ".wwwttt.", ".aatttt.", "wwwattww", "...uu..."],
 "gift": ["..rr.rr..", ".r..r..r.", "..rrrrr..", "wwwwwwwww", "kttrrttak", "kttrrttak", "kddrrddtk", "kddrrddtk", ".kkkkkkk."],
 "hat":  ["....rrr....", "..rrrrrr...", ".rrrrrrrr..", ".rrrvrrr.ww", "wwwwwwww.ww", "mwwwwwwm..."],
 "man":  ["....kkkk....", "....kkkk....", "...rrrrrr...", "....wwww....", "...wkwwkw...", "...wwoowm...", "....wwwm....", "...rrrrrr...", "u.wwwwrwwm.u", ".uwwkwrwwmu.", "..wwwwwwwm..", "..wwkwwwwm..", "..wwwwwwmm..", "...mmmmmm..."],
 "star": ["....k....", "...kyk...", "...kyk...", "kkkyyokkk", "kyyyyoook", ".kyyyook.", ".kyyyook.", ".kyokyok.", ".kkk.kkk."],
 "lock": ["..kkkkk..", ".khhhhhk.", ".khkkkhk.", "kkkkkkkkk", "kyoooooek", "kyookooek", "kyokkkoek", "kyoooooek", "kkkkkkkkk"],
 "cue":  ["kkkk.....kkkk", "kwwk.....kwwk", "kwwwk...kwwwk", "kkwwwk.kwwwkk", ".kkwwwkwwwkk.", "..kkwwwwwkk..", "...kkwwwkk...", "....kkwkk....", ".....kkk....."],
 "arrow": ["...kkkkk...", "...kyook...", "...kyook...", "kkkkyookkkk", "kyyyyooooek", ".kyyyoooek.", "..kyyooek..", "...kyoek...", "....kok....", ".....k....."],
 # the picker swatch: 18 x 12, a lit cabin under a moon
 "swatch": ["iiiiiiiiiiiiiiiiii", "iiwiiiiiiiiiwwiiii", "iiiiiiiiiiiwwiiiww", "iiiiiwiiiiiwwiiiii", "sssssssssssswwssss", "sstsswwwwwsssssssts"[:18], "stttwwwwwwwssssstt", "sttwwwwwwwwwsssttt", "ttttvvvvvvvsssttttt"[:18], "wtttvoovvrvwwwtttt", "wwuwvoovvrvwwwwuuw", "wwwwwwwwwwwwwwwwww"],
}
if __name__ == "__main__":
    from PIL import Image
    sheets = {"title": title(), "snow_l": SNOW_L, "snow_m": SNOW_M, "snow_r": SNOW_R, **ICON}
    W, y = 900, 8; im = Image.new("RGB", (W, 900), (90, 95, 159))
    for name, rows in sheets.items():
        k = 8 if name != "snow_m" else 8
        for r, row in enumerate(rows):
            for x, c in enumerate(row):
                if c != ".": im.paste(tuple(int(PAINT[c][q:q + 2], 16) for q in (1, 3, 5)), (8 + x * k, y + r * k, 8 + x * k + k, y + r * k + k))
        y += len(rows) * k + 10
        print(name, len(rows[0]), len(rows), len(uri(rows)[0]))
    im.save("shots/art.png")

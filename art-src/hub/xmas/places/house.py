# The apartment house across the street, seen from the window opposite. Pictures: far (hills and town behind the low wing), front (the house,
# with a hole for every window), street (what stands before the house), near (our own window). Rooms and the people at home are props:
# every room is painted once in its lamp light, the other lights (day, dark, one small lamp, television) are made from that by tables.
import sys, os, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE)); os.chdir(os.path.dirname(HERE))
from kit import *
yy, xx = np.mgrid[:H, :W]

# ---------------------------------------------------------------- measures
WIN_W, WIN_H = 42, 27                                   # a window hole
LOW, TALL, SEAM = (100, 174), (268, 342, 416), 241      # left edges of the windows of the low and the tall wing, and where they meet
TOP, MID, FIRST = 103, 140, 177                         # upper edges of the three rows
PAD = 4                                                 # a room is painted this much wider than its hole on every side
DAY, DOOR, KEEPER, FLASH_L, FLASH_R, STEPS = 211, 212, 213, 214, 215, 216
SHOP = (130, 217, 56, 17)
HOLES = {"student": (TALL[0], TOP), "empty": (TALL[1], TOP), "girl": (TALL[2], TOP), "old": (LOW[0], MID), "plants": (LOW[1], MID), "driver": (TALL[0], MID), "baker": (TALL[1], MID), "tv": (TALL[2], MID),
         "kid": (LOW[0], FIRST), "family": (LOW[1], FIRST), "seam": (TALL[0], FIRST), "pair": (TALL[1], FIRST), "train": (TALL[2], FIRST)}

# ---------------------------------------------------------------- the light in a room
def swap(a, d): t = table({k: d.get(k, k) for k in NAMES}); return np.where(a == NONE, NONE, t[a]).astype(np.uint8)
DARK = dict(white="slate", mist="indigo", haze="indigo", peri="indigo", slate="night", indigo="night", night="ink", ink="ink", cream="indigo", peach="indigo", coral="night", mauve="night", plum="ink", amber="plum", red="plum", teal="night", aqua="deep", deep="ink", pinkl="indigo", pinkm="indigo", pinkd="night")
DIM = dict(white="haze", mist="peri", haze="slate", peri="slate", slate="indigo", indigo="night", night="ink", ink="ink", cream="peri", peach="slate", coral="mauve", mauve="plum", plum="night", amber="coral", red="mauve", teal="deep", aqua="teal", deep="night", pinkl="peri", pinkm="slate", pinkd="indigo")
EMBER = dict(white="cream", mist="peach", haze="coral", peri="mauve", slate="plum", indigo="plum", cream="peach", peach="coral", coral="mauve", mauve="plum", aqua="teal", teal="deep", deep="night", pinkl="peach", pinkm="coral", pinkd="mauve", amber="amber")
TV1 = dict(white="white", mist="mist", haze="haze", peri="haze", slate="peri", indigo="slate", night="indigo", ink="night", cream="mist", peach="haze", coral="pinkd", mauve="slate", plum="indigo", amber="pinkm", red="pinkd", teal="teal", aqua="aqua", deep="teal", pinkl="mist", pinkm="haze", pinkd="peri")
TV0 = dict(white="mist", mist="haze", haze="peri", peri="slate", slate="indigo", indigo="night", night="night", ink="ink", cream="peri", peach="slate", coral="mauve", mauve="indigo", plum="night", amber="pinkd", red="mauve", teal="deep", aqua="teal", deep="night", pinkl="haze", pinkm="peri", pinkd="slate")
def small(a, at, r):
    """the room in the dark with one small lamp: a ring of warm shade and a bright middle"""
    y, x = np.mgrid[:a.shape[0], :a.shape[1]]; d = np.hypot(x - at[0] - PAD, (y - at[1] - PAD) * 1.15); c = checker(a.shape)
    out = swap(a, DARK); ring = (d < r) | ((d < r + 2) & c); out[ring] = swap(a, EMBER)[ring]; mid = (d < r * .5) | ((d < r * .5 + 1.5) & c); out[mid] = a[mid]; return out

class Room(Sheet):
    """a sheet whose (0, 0) is the upper left corner of the window hole"""
    def __init__(s, w=WIN_W, h=WIN_H): super().__init__(w + 2 * PAD, h + 2 * PAD); s.hw, s.hh = w, h
    def rect(s, x0, y0, x1, y1, c, *a): super().rect(x0 + PAD, y0 + PAD, x1 + PAD, y1 + PAD, c, *a)
    def px(s, x, y, c, *a): super().px(x + PAD, y + PAD, c, *a)
    def art(s, x, y, rows, flip=False): s.stamp(x + PAD, y + PAD, letters(rows), flip)
    def dot(s, cx, cy, rx, ry, c): s.put(s.disc(cx + PAD, cy + PAD, rx, ry), c)
    def shell(s, wall, foot, floor, stripe=None, line=22, step=6):
        """wall, skirting and floor; `stripe` paints thin upright lines on the wallpaper"""
        s.rect(-PAD, -PAD, s.hw + PAD, line, wall)
        if stripe: [s.rect(x, -PAD, x + 1, line, stripe) for x in range(2, s.hw + PAD, step)]
        s.rect(-PAD, line, s.hw + PAD, line + 1, foot); s.rect(-PAD, line + 1, s.hw + PAD, s.hh + PAD, floor)
    def curtain(s, side, wide, c, fold):
        """a curtain drawn to one side, held by a band"""
        for y in range(-PAD, s.hh + PAD):
            w = wide - (2 if 13 < y < 18 else 1 if 10 < y < 21 else 0)
            for k in range(-PAD, w): s.px(k if side < 0 else s.hw - 1 - k, y, fold if (k % 3 == 2) or y == 15 else c)

ROOMS, SMALL = {}, {}
def room(name, back, front=None, lamp=None, r=17): ROOMS[name] = (back, front or Room(back.hw, back.hh)); SMALL[name] = (lamp, r)

# the old couple: striped paper, a gramophone, a lamp with a fringe
b = Room(); b.shell("peach", "coral", "mauve", "cream", step=5)
b.rect(0, 15, 12, 25, "mauve"); b.rect(0, 15, 12, 16, "coral"); b.rect(5, 17, 6, 24, "plum"); b.px(3, 20, "amber"); b.px(8, 20, "amber")
b.art(1, 5, ["......aaa", "....aaaaa", "...aacaoa", "..aaaaoa.", "..aaao...", "...ao....", "...k.....", "..kkk....", ".ppppppp.", ".ppppppp."])
b.rect(16, 5, 22, 13, "plum"); b.rect(17, 6, 21, 12, "cream"); b.rect(18, 8, 20, 12, "slate"); b.rect(18, 7, 20, 9, "peach"); b.rect(24, 7, 28, 12, "plum"); b.rect(25, 8, 27, 11, "aqua")
b.rect(37, 9, 38, 26, "plum"); b.art(33, 4, ["..www..", ".wwwww.", "wwwwwww", "acacaca"]); b.rect(35, 25, 40, 26, "plum")
f = Room(); f.curtain(1, 4, "red", "mauve"); f.curtain(-1, 3, "red", "mauve"); room("old", b, f, (36, 7), 15)
# the woman with the plants: a cool white room, green in every corner
def pot(s, x, y, kind=0, c="coral"):
    leaf = [["..q..t.", "t.tq.t.", ".ttqtt.", "..ttt..", "...d..."], [".t.q.", "ttqtt", ".dtt.", "..d.."], ["t...t..", "tt.tt.q", ".tdt.qt", "..dtdt.", "..ddd..", "...d..."]][kind]; a = letters(leaf); s.stamp(x + PAD, y - 3 - a.shape[0] + PAD, a); m = x + a.shape[1] // 2; s.rect(m - 2, y - 3, m + 2, y, c); s.rect(m - 2, y - 3, m + 2, y - 2, "peach")
b = Room(); b.shell("mist", "haze", "peri"); b.rect(-4, 13, 13, 14, "coral"); b.rect(-4, 4, 10, 5, "coral"); pot(b, 0, 4, 1); pot(b, 5, 13, 0); pot(b, -1, 13, 1, "amber")
b.rect(27, 6, 35, 14, "slate"); b.rect(28, 7, 34, 13, "cream"); b.rect(29, 10, 33, 13, "teal"); b.px(32, 8, "amber")
b.rect(21, -4, 22, 2, "slate"); b.art(18, 0, ["..tqt..", ".tqtqt.", "taaaaat", "t.aaa.t", "q..t..q", "...q..."])
f = Room(); f.rect(28, 19, 46, 21, "coral"); f.rect(28, 21, 46, 22, "mauve"); f.rect(30, 22, 32, 31, "mauve"); f.rect(39, 22, 41, 31, "mauve"); pot(f, 28, 19, 2, "red"); pot(f, 36, 19, 0, "amber"); f.rect(0, 24, 14, 27, "red"); f.rect(0, 24, 14, 25, "coral")
room("plants", b, f, (32, 8))
# the tram driver: a bed under the coat pegs, a table, a stove
b = Room(); b.shell("cream", "teal", "mauve"); b.rect(-4, 15, 46, 22, "teal"); b.rect(-4, 15, 46, 16, "aqua")
b.rect(1, 3, 13, 4, "plum"); b.rect(17, 4, 29, 11, "plum"); b.rect(18, 5, 28, 10, "mist"); b.rect(19, 6, 27, 9, "red"); [b.rect(x, 6, x + 1, 7, "cream") for x in (20, 22, 24, 26)]; b.px(20, 9, "ink"); b.px(25, 9, "ink")
b.rect(35, 14, 46, 26, "night"); b.rect(35, 14, 46, 15, "slate"); b.rect(37, 18, 41, 22, "amber"); b.rect(38, 19, 40, 22, "red"); b.rect(39, 0, 42, 14, "night"); b.rect(35, 11, 38, 14, "red"); b.px(38, 11, "red"); b.rect(36, 10, 37, 11, "ink")
f = Room(); f.rect(18, 20, 32, 21, "peach"); f.rect(18, 21, 32, 22, "coral"); f.rect(20, 22, 21, 31, "mauve"); f.rect(29, 22, 30, 31, "mauve"); f.rect(24, 18, 27, 20, "white"); f.px(27, 18, "white")
room("driver", b, f, (25, 14))
# the baker: a dresser with cups, a quilt, a round clock
b = Room(); b.shell("amber", "coral", "plum", "cream", step=7); b.rect(0, 4, 11, 25, "mauve"); b.rect(0, 4, 11, 5, "peach"); b.rect(1, 6, 10, 15, "plum"); b.rect(1, 10, 10, 11, "mauve"); [b.rect(x, 7, x + 2, 10, c) for x, c in ((2, "white"), (5, "aqua"), (8, "white"))]; [b.rect(x, 12, x + 2, 15, c) for x, c in ((2, "cream"), (4, "amber"), (7, "red"))]; b.rect(1, 18, 5, 23, "coral"); b.rect(6, 18, 10, 23, "coral")
b.dot(17, 7, 3.6, 3.6, "plum"); b.dot(17, 7, 2.7, 2.7, "white"); b.px(17, 6, "ink"); b.px(17, 7, "ink"); b.px(18, 7, "ink"); b.rect(17, 5, 18, 6, "ink")
b.rect(26, 4, 34, 11, "coral"); b.rect(27, 5, 33, 10, "teal"); b.rect(27, 8, 33, 10, "white"); b.px(30, 6, "amber")
f = Room(); room("baker", b, f, (22, 15), 16)
# the man with the television
b = Room(); b.shell("haze", "slate", "indigo"); b.rect(0, 18, 14, 25, "plum"); b.rect(0, 18, 14, 19, "mauve"); b.rect(5, 4, 6, 9, "ink"); b.rect(8, 3, 9, 9, "ink"); b.rect(1, 9, 13, 18, "plum"); b.rect(2, 10, 10, 17, "white"); b.px(11, 11, "amber"); b.px(11, 13, "cream")
b.rect(19, 4, 26, 10, "slate"); b.rect(20, 5, 25, 9, "peach"); b.rect(20, 7, 25, 9, "coral"); b.rect(39, 8, 40, 26, "indigo"); b.art(36, 3, [".ccccc.", "ccccccc", "ccccccc", "a.a.a.a"])
b.rect(29, 12, 36, 25, "mauve"); b.rect(30, 11, 35, 12, "coral"); b.rect(27, 18, 36, 25, "mauve")
f = Room(); f.rect(24, 19, 33, 21, "coral"); f.rect(24, 21, 33, 27, "mauve"); f.rect(24, 21, 25, 27, "plum"); room("tv", b, f, (39, 6), 14)
# the student: books, a stand, a poster of the moon
b = Room(); b.shell("pinkm", "pinkd", "mauve"); b.rect(33, 0, 46, 25, "plum");
for y, row in ((3, "rcaqwrc"), (10, "tacrwac"), (17, "cqrraot")):
    b.rect(34, y - 2, 46, y + 4, "night"); [b.rect(34 + k * 2 - (k > 4), y - (k % 3 == 1), 35 + k * 2 - (k > 4) + (k % 2), y + 4, LETTER[c]) for k, c in enumerate(row)]
b.rect(3, 3, 13, 15, "indigo"); b.dot(8, 8.5, 3.2, 3.2, "cream"); b.dot(9.4, 7.6, 2.6, 2.6, "indigo"); b.px(4, 5, "white"); b.px(11, 12, "white"); b.px(5, 13, "white")
b.rect(-4, 19, 10, 25, "teal"); b.rect(-4, 18, 10, 19, "aqua"); b.rect(-4, 16, 1, 19, "white")
f = Room(); f.rect(26, 11, 32, 12, "ink"); f.rect(27, 8, 32, 11, "white"); f.px(28, 9, "slate"); f.px(30, 9, "slate"); f.rect(29, 12, 30, 28, "ink"); f.rect(27, 26, 32, 27, "ink"); room("student", b, f, (20, 6))
# the empty flat: a ladder, cans, a bare bulb; the wall is being painted (see house.ts)
b = Room(); b.shell("mist", "haze", "slate")
f = Room(); f.rect(21, -4, 22, 2, "slate"); f.rect(20, 2, 23, 5, "cream"); f.rect(20, 5, 22, 6, "amber")
[f.line(a, 4, c, 28, "coral") for a, c in ((33, 29), (36, 40))]; [f.rect(33 - k // 6, 4 + k, 37 + k // 6, 5 + k, "coral") for k in (0, 5, 10, 15, 20)]
[(f.rect(x, y, x + 5, y + 5, "peri"), f.rect(x, y, x + 5, y + 1, c), f.px(x + 1, y + 1, c)) for x, y, c in ((2, 22, "aqua"), (8, 22, "white"), (5, 17, "coral"))]; room("empty", b, f, (21, 4), 14)
# the girl who works at night: a paper moon of a lamp, a string of lights, her bed
b = Room(); b.shell("pinkl", "pinkm", "pinkd"); b.rect(-4, 17, 17, 26, "white"); b.rect(-4, 19, 17, 26, "aqua"); b.rect(-4, 22, 17, 23, "teal"); b.rect(-4, 14, 0, 26, "coral"); b.dot(11, 16.5, 4, 2, "white")
b.rect(21, -4, 22, 0, "slate"); b.dot(21.5, 3.5, 4.2, 3.6, "white"); b.rect(18, 4, 25, 5, "cream"); b.rect(25, 10, 33, 24, "coral"); b.rect(26, 11, 32, 23, "mist"); b.line(27, 20, 31, 14, "white"); b.rect(35, 6, 45, 7, "coral")
f = Room(); pot(f, 27, 28, 0, "mauve"); room("girl", b, f, (22, 5))
# the kid's bedroom: stars on a dark green wall, a moon lamp by the bed
b = Room(); b.shell("teal", "deep", "mauve"); [b.px(x, y, c) for x, y, c in ((3, 3, "cream"), (12, 7, "aqua"), (19, 2, "cream"), (26, 6, "aqua"), (33, 3, "cream"), (38, 9, "aqua"), (8, 11, "aqua"), (24, 12, "cream"))]
b.rect(0, 15, 10, 16, "coral"); b.rect(0, 23, 10, 24, "coral"); b.rect(0, 15, 1, 27, "coral"); b.rect(9, 15, 10, 27, "coral"); b.art(1, 10, ["..oo....", ".oook...", ".ooo..r.", ".fff.rar", "oooo.rrr"]); b.rect(2, 19, 5, 23, "red"); b.rect(5, 20, 8, 23, "amber")
b.rect(14, 19, 20, 27, "coral"); b.rect(14, 19, 20, 20, "peach"); b.dot(17, 16.5, 2.6, 2.6, "cream"); b.rect(38, 11, 46, 27, "coral"); b.rect(38, 11, 46, 12, "peach"); b.dot(35, 18, 4.5, 2.6, "white"); b.rect(20, 20, 46, 27, "white")
f = Room(); f.rect(20, 21, 38, 28, "red"); f.rect(20, 21, 38, 22, "coral"); [f.rect(x, y, x + 3, y + 3, c) for x, y, c in ((23, 24, "amber"), (30, 23, "aqua"), (34, 25, "cream"))]; f.rect(20, 17, 21, 28, "coral"); f.curtain(-1, 3, "amber", "coral"); room("kid", b, f, (17, 16), 13)
# the family: the table under the lamp, the fir
b = Room(); b.shell("cream", "peach", "coral"); b.rect(-4, 13, 46, 22, "peach"); b.rect(-4, 13, 46, 14, "coral"); b.rect(3, 4, 9, 10, "coral"); b.rect(4, 5, 8, 9, "haze"); b.rect(5, 7, 7, 9, "teal")
b.rect(19, -4, 20, 1, "plum"); b.art(14, 1, ["....rrr....", "..rrrrrrr..", ".rrrrrrrrr.", "...ccccc..."]); b.fir(37, 27, 25, "deep", "teal", "teal", "plum", 3); b.art(35, 0, ["..a..", ".aca.", "..a.."])
f = Room(); f.rect(8, 18, 31, 20, "white"); f.rect(8, 20, 31, 22, "mist"); [f.rect(x, 22, x + 2, 23, "mist") for x in range(9, 31, 5)]; f.rect(10, 22, 11, 31, "mauve"); f.rect(28, 22, 29, 31, "mauve"); room("family", b, f, (19, 5), 15)
# the seamstress
b = Room(); b.shell("aqua", "teal", "slate"); b.rect(33, 2, 46, 25, "teal"); [(b.rect(34, y, 46, y + 5, "deep"), [b.rect(35 + k * 3, y + 1, 37 + k * 3, y + 5, c) for k, c in enumerate(row)]) for y, row in ((3, ("red", "amber", "white")), (10, ("pinkm", "cream", "coral")), (17, ("mauve", "white", "peach")))]
b.rect(19, 4, 27, 10, "white"); b.rect(20, 5, 26, 9, "pinkm"); b.line(21, 8, 24, 6, "red")
b.art(3, 4, ["..kk...", "..ff...", ".rrrr..", "rrrrrr.", ".rrrr..", ".rrrr..", ".cccc..", ".rrrrr.", "rrrrrr.", "rrrrrrr", "rrarrar", "rrrrrrr", "rarrarr", "rrrrrrr", "...k...", "...k...", "...k...", "..kkk.."])
f = Room(); f.rect(17, 20, 32, 21, "coral"); f.rect(17, 21, 32, 22, "mauve"); f.rect(18, 22, 19, 31, "mauve"); f.rect(30, 22, 31, 31, "mauve"); f.art(24, 14, ["kkkkkk.", "kkkkkka", "k...kk.", ".....k.", ".....k.", "kkkkkkk"]); f.rect(18, 18, 24, 20, "red"); f.rect(17, 19, 19, 24, "red"); room("seam", b, f, (27, 12))
# the young pair: a red room, a fir with many bulbs, a sofa
b = Room(); b.shell("coral", "mauve", "mauve"); b.fir(5, 27, 25, "deep", "teal", "teal", "plum", 8); b.art(3, 0, ["..a..", ".aca.", "..a.."])
b.rect(15, 15, 35, 25, "amber"); b.rect(15, 15, 35, 16, "cream"); b.rect(25, 16, 26, 21, "coral"); b.rect(13, 18, 17, 26, "amber"); b.rect(33, 18, 37, 26, "amber"); b.rect(15, 21, 35, 22, "coral"); b.rect(17, 4, 24, 11, "plum"); b.rect(18, 5, 23, 10, "peach"); b.rect(18, 7, 23, 10, "red"); b.rect(27, 5, 32, 10, "plum"); b.rect(28, 6, 31, 9, "white")
b.rect(40, 7, 41, 26, "plum"); b.art(37, 3, [".www..", "wwwwww", "wwwwww", "cccccc"]); room("pair", b, None, (39, 5), 15)
# the man with the railway
b = Room(); b.shell("amber", "coral", "plum"); b.rect(-4, 12, 46, 22, "peach"); b.rect(-4, 12, 46, 13, "coral"); b.rect(2, 2, 12, 9, "coral"); b.rect(3, 3, 11, 8, "aqua"); b.rect(3, 6, 11, 8, "white"); b.rect(5, 5, 9, 7, "ink"); b.px(8, 4, "white"); b.px(9, 3, "white")
b.rect(28, 3, 41, 4, "coral"); [b.art(x, 0, ["rr.r", "rrrr", "k.k."]) for x in (29,)]; b.art(35, 0, ["tt.t", "tttt", "k.k."]); b.rect(20, -4, 21, 1, "plum"); b.art(16, 1, ["..ttttt..", ".ttttttt.", "ccccccccc"])
f = Room(); f.rect(1, 20, 42, 21, "white"); f.rect(1, 21, 42, 23, "teal"); f.rect(1, 23, 42, 24, "deep"); f.rect(4, 24, 6, 31, "plum"); f.rect(37, 24, 39, 31, "plum"); f.art(30, 13, ["....w.....", "...www....", "..wgwwg...", ".wgsswwg..", "wgskkssgg.", "gskkkksgg.", "skkkkkkssg"]); f.fir(6, 20, 8, "deep", "teal", "white", "plum", 2); f.fir(11, 20, 6, "deep", "teal", "white", "plum", 5); room("train", b, f, (20, 4))
# the flower shop
b = Room(56, 17); b.rect(-4, -4, 60, 25, "peach"); b.rect(-4, 5, 60, 6, "coral");
for k, (x, c) in enumerate(((1, "red"), (7, "white"), (13, "pinkm"), (19, "red"), (43, "amber"), (49, "red"))): b.rect(x, 2, x + 4, 5, "mauve"); b.art(x - 1, -2, [".tdt..", "tdttd.", ".tdt.."]); [b.px(x + q, -2 + (q % 2), c) for q in (0, 1, 3)]
f = Room(56, 17); f.rect(-4, 13, 60, 21, "coral"); f.rect(-4, 13, 60, 14, "cream"); f.fir(6, 17, 13, "deep", "teal", "teal", "plum", 4); f.fir(50, 17, 15, "deep", "teal", "teal", "plum", 9)
[(f.rect(x, 10, x + 5, 14, p), f.art(x - 1, 6, [".r.r.r.", "rrarrar", ".trtrt.", ".ttttt."]) if c == "r" else f.art(x - 1, 6, [".w.w.w.", "wwawwaw", ".twtwt.", ".ttttt."])) for x, p, c in ((13, "white", "r"), (38, "teal", "w"))]; room("shop", b, f)

# ---------------------------------------------------------------- the people at home, thirty pixels tall, drawn from joints
HEAD = {  # side view, looking right: H hair, J its lighter side, F face, C cheek, E eye
    "short": [".JHHH..", "JHHHHH.", "HHHFFF.", "HHFFEF.", ".FFFFFC", ".FFFFC.", "..FFC.."],
    "bob": [".JHHH..", "JHHHHH.", "HHHHFF.", "HHHFEF.", "HHHFFFC", "HHHFFC.", ".HHFC.."],
    "bun": ["HH.HH..", "HHHHHH.", ".JHHHF.", ".HHFFF.", ".HHFEFC", "..FFFC.", "..FFC.."],
    "long": [".JHHH..", "JHHHHH.", "HHHHFF.", "HHHFEF.", "HHHFFFC", "HHHFFC.", "HHHFC..", "HHH....", ".HH...."],
    "bald": ["..FFF..", ".FFFFF.", "HFFFFF.", "HHFFEF.", "HFFFFFC", ".FFFHH.", "..FFC.."],
    "beard": [".JHHH..", "JHHHHH.", "HHHFFF.", "HHFFEF.", "HHFHHHC", ".HHHHH.", "..HHH.."],
    "tache": [".JHHH..", "JHHHHH.", "HHHFFF.", "HHFFEF.", ".FFFHHH", ".FFFFC.", "..FFC.."],
    "mop": ["..HHH..", ".JHHHH.", "JHHHHH.", "HHHFFF.", "HHFFEF.", ".FFFFFC", "..FFC.."],
    "cap": [".XXXX..", "XXXXXX.", "XXXXXXX", "HHFFEF.", ".FFFFFC", ".FFFFC.", "..FFC.."]}
FACE = {  # looking out at us
    "short": [".JHHHH.", "JHHHHHH", "HFFFFFH", "FEFFFEF", "FFFFFFF", ".CFFFC.", "..FFF.."],
    "bob": [".JHHHH.", "JHHHHHH", "HHFFFHH", "HEFFFEH", "HFFFFFH", "HCFFFCH", "H.FFF.H"],
    "bun": ["..HHH..", ".JHHHH.", "HHHHHHH", "HFFFFFH", "FEFFFEF", ".CFFFC.", "..FFF.."],
    "long": [".JHHHH.", "JHHHHHH", "HHFFFHH", "HEFFFEH", "HFFFFFH", "HCFFFCH", "H.FFF.H", "H.....H"],
    "bald": [".FFFFF.", "FFFFFFF", "HFFFFFH", "HEFFFEH", "FFFFFFF", ".CHHHC.", "..FFF.."],
    "beard": [".JHHHH.", "JHHHHHH", "HFFFFFH", "FEFFFEF", "HFFFFFH", "HHHHHHH", ".HHHHH."],
    "tache": [".JHHHH.", "JHHHHHH", "HFFFFFH", "FEFFFEF", "FFHHHFF", ".CFFFC.", "..FFF.."],
    "mop": [".JHHHH.", "JHHHHHH", "HHHHHHH", "HFFFFFH", "FEFFFEF", ".CFFFC.", "..FFF.."],
    "cap": [".XXXXX.", "XXXXXXX", "XXXXXXX", "FEFFFEF", "FFFFFFF", ".CFFFC.", "..FFF.."]}
# hair, its light side, face, cheek, top, its shade, its light side, bottom, shade of that, head, wears a skirt
WHO = {
    "oldman": ("white", "white", "peach", "coral", "amber", "coral", "cream", "indigo", "night", "bald", 0),
    "oldwoman": ("mist", "white", "peach", "coral", "teal", "deep", "aqua", "deep", "night", "bun", 1),
    "gardener": ("mauve", "coral", "peach", "coral", "red", "mauve", "coral", "plum", "ink", "bun", 1),
    "mother": ("amber", "cream", "peach", "coral", "teal", "deep", "aqua", "indigo", "night", "long", 1),
    "father": ("ink", "night", "coral", "mauve", "slate", "indigo", "peri", "plum", "ink", "beard", 0),
    "child": ("ink", "night", "peach", "coral", "red", "mauve", "coral", "indigo", "night", "mop", 0),
    "sleepy": ("ink", "night", "peach", "coral", "aqua", "teal", "white", "aqua", "teal", "mop", 0),
    "driver": ("night", "indigo", "peach", "coral", "white", "mist", "white", "indigo", "night", "tache", 0),
    "baker": ("plum", "mauve", "peach", "coral", "coral", "mauve", "peach", "plum", "ink", "bun", 1),
    "girl": ("night", "indigo", "peach", "coral", "amber", "coral", "cream", "deep", "night", "bob", 0),
    "viewer": ("slate", "peri", "peach", "coral", "red", "mauve", "coral", "slate", "indigo", "bald", 0),
    "student": ("red", "coral", "peach", "coral", "indigo", "night", "slate", "slate", "night", "long", 0),
    "seamstress": ("slate", "peri", "coral", "mauve", "plum", "ink", "mauve", "plum", "ink", "bun", 1),
    "he": ("ink", "night", "coral", "mauve", "aqua", "teal", "white", "indigo", "night", "short", 0),
    "she": ("plum", "mauve", "peach", "coral", "red", "mauve", "coral", "red", "mauve", "bob", 1),
    "railman": ("mist", "white", "peach", "coral", "teal", "deep", "aqua", "plum", "ink", "beard", 0),
    "painter": ("coral", "coral", "peach", "coral", "white", "mist", "white", "white", "mist", "cap", 0),
    "florist": ("amber", "cream", "peach", "coral", "teal", "deep", "aqua", "deep", "night", "bob", 1),
    "guest1": ("coral", "peach", "peach", "coral", "teal", "deep", "aqua", "night", "ink", "short", 0),
    "guest2": ("ink", "night", "mauve", "plum", "amber", "coral", "cream", "mauve", "plum", "long", 1),
    "guest3": ("amber", "cream", "peach", "coral", "pinkm", "pinkd", "white", "pinkd", "mauve", "bob", 1),
    "guest4": ("night", "indigo", "peach", "coral", "plum", "ink", "mauve", "slate", "indigo", "short", 0),
    "guest5": ("ink", "night", "mauve", "plum", "white", "mist", "white", "deep", "night", "bun", 1),
    "guest6": ("mist", "white", "peach", "coral", "pinkd", "mauve", "pinkm", "plum", "ink", "bun", 1),
    "guest7": ("peach", "cream", "peach", "coral", "aqua", "teal", "white", "indigo", "night", "bob", 0)}
MID_X, FOOT = 14, 33
class Body(Sheet):
    def __init__(s, who):
        super().__init__(28, 36); s.who = who; h, j, f, c, t, u, v, b, d, s.hair, s.skirt = WHO[who]
        s.ink = dict(H=h, J=j, F=f, C=c, E="ink", X="amber", T=t, U=u, V=v, B=b, D=d)
    def bone(s, points, wide, key):
        for (x0, y0), (x1, y1) in zip(points, points[1:]): s.line(MID_X + x0, FOOT + y0, MID_X + x1, FOOT + y1, s.ink[key], wide)
    def head(s, x, y, rows):
        for j, r in enumerate(rows):
            for k, c in enumerate(r):
                if c != ".": s.px(MID_X + x + k, FOOT + y + j, s.ink[c])
    def arm(s, points, key="V"):
        s.bone(points, 2, key); x, y = points[-1]; s.rect(MID_X + x, FOOT + y, MID_X + x + 2, FOOT + y + 2, s.ink["F"])
    def block(s, x0, y0, x1, y1, key): s.rect(MID_X + x0, FOOT + y0, MID_X + x1, FOOT + y1, s.ink[key])
    def torso(s, lean=0, low=-11, high=-23):
        for y in range(high, low + 1):
            k = round(lean * (low - y) / (low - high)); w = 1 if y == high else 0; s.block(-3 + k + w, y, 2 + k, y + 1, "T"); s.block(2 + k, y, 4 + k - w, y + 1, "U")
    def legs(s, near, far):
        s.bone([(0, -11), *far], 3, "D"); s.bone([(-2, -11), *near], 3, "B"); [s.rect(MID_X + x, FOOT + y, MID_X + x + 5, FOOT + y + 2, "ink") for x, y in (far[-1], near[-1])]
    def gown(s, sway=0):
        for y in range(-12, -3): w = (y + 12) // 3; s.block(-3 - w + min(sway, 0), y, 2 + w // 2, y + 1, "B"); s.block(2 + w // 2, y, 4 + w + max(sway, 0), y + 1, "D")
def side(who, near=((-1, -6), (-2, -2)), far=((1, -6), (1, -2)), arms=(), back=(), lean=0, bob=0, tall=0):
    """standing or walking, seen from the side"""
    s = Body(who); [s.arm(a, "U") for a in back]; s.legs(near, far)
    if s.skirt: s.gown()
    s.torso(lean); s.head(-3 + lean, -30, HEAD[s.hair]); [s.arm(a) for a in arms]; return s
def seat(who, arms=(), back=(), lean=0, low=5):
    """sitting on a chair, seen from the side; the seat is nine pixels high"""
    s = Body(who); [s.arm(a, "U") for a in back]; s.bone([(-2, -10), (4, -10), (5, -3)], 4 if s.skirt else 3, "B"); s.rect(MID_X + 5, FOOT - 2, MID_X + 10, FOOT, "ink")
    for y in range(-20, -7): k = round(lean * (-8 - y) / 12); w = y == -20; s.block(-3 + k + w, y, 2 + k, y + 1, "T"); s.block(2 + k, y, 4 + k - w, y + 1, "U")
    s.head(-3 + lean, -27, HEAD[s.hair]); [s.arm(a) for a in arms]; return s
def front(who, arms=(((-6, -20), (-6, -13)), ((5, -20), (5, -13))), up=0):
    """looking out of the window at us; `up` lifts someone small on a stool"""
    s = Body(who); s.block(-4, -12, 0, 0, "B"); s.block(1, -12, 5, 0, "D"); s.block(0, -12, 1, -8, "B")
    if s.skirt: s.block(-5, -12, 6, -3, "B"); s.block(3, -12, 6, -3, "D")
    s.block(-5, -23, 6, -11, "T"); s.block(-4, -24, 5, -23, "T"); s.block(4, -22, 6, -11, "U"); s.block(-5, -22, -4, -11, "V"); s.head(-3, -31, FACE[s.hair]); [s.arm(a) for a in arms]; return s
def rear(who, arms=(((-6, -20), (-5, -13)), ((5, -20), (4, -13)))):
    """with the back to us, busy at something on the wall"""
    s = front(who, ()); rows = [["H" if c in "FEC" and j < 6 else c for c in r] for j, r in enumerate(FACE[s.hair])]; s.head(-3, -31, ["".join(r) for r in rows])
    [s.bone(a, 2, "V") for a in arms]; return s
def hold(s, x, y, rows): s.stamp(MID_X + x, FOOT + y, letters(rows)); return s
D_ = ((-2, -21), (-4, -16), (-2, -12))  # an arm hanging down
POSES = {
    "stand": lambda w: [side(w, arms=[D_])],
    "walk": lambda w: [side(w, ((-3, -6), (-6, -2)), ((3, -7), (4, -2)), [((-2, -21), (0, -16), (3, -13))]), side(w, ((1, -6), (0, -2)), ((0, -7), (-3, -4)), [((-2, -21), (-5, -17), (-5, -13))])],
    "work": lambda w: [side(w, arms=[((-1, -20), (3, -16), (7, -16 - k))], back=[((1, -20), (4, -15), (8, -14 + k))], lean=1) for k in (0, 1)],
    "mug": lambda w: [hold(side(w, arms=[((-2, -20), (1, -15), (5, -17))]), 6, -19, ["wwr", "ww."]), hold(side(w, arms=[((-2, -20), (2, -18), (3, -22))]), 4, -25, ["wwr", "ww."])],
    "sit": lambda w: [seat(w, [((-2, -18), (0, -13), (4, -12))])],
    "eat": lambda w: [seat(w, [((-2, -18), (2, -14), (7, -14))]), seat(w, [((-2, -18), (2, -15), (4, -20))], lean=1)],
    "read": lambda w: [hold(seat(w, [((-2, -18), (0, -13), (5, -15))]), 5, -19, ["..rr", "wwrr", "wwr.", ".wr."])],
    "knit": lambda w: [hold(seat(w, [((-2, -18), (1, -14), (4, -14 - k))]), 5, -16 - k, ["g.g..", ".ggq.", "qqqqq", ".qqqq"]) for k in (0, 1)],
    "nap": lambda w: [seat(w, [((-2, -18), (0, -12), (3, -11))], lean=-1)],
    "front": lambda w: [front(w)],
    "cheer": lambda w: [front(w, (((-6, -20), (-8, -24), (-7, -29)), ((5, -20), (5, -13)))), front(w, (((-6, -20), (-9, -24), (-9, -28)), ((5, -20), (5, -13))))],
    "back": lambda w: [rear(w), rear(w, (((-6, -20), (-5, -13)), ((5, -20), (6, -15))))],
    "up": lambda w: [side(w, arms=[((-1, -20), (4, -23), (6, -28 + k))], lean=0) for k in (0, 3)],
    "roller": lambda w: [hold(side(w, arms=[((-1, -20), (3, -19 - k // 2), (6, -20 - k))]), 7, -24 - k, ["qqq", "qqq", "s..", "s.."]) for k in (0, 3, 6)],
    "can": lambda w: [hold(side(w, arms=[((-2, -20), (2, -17), (6, -18))], back=[((1, -20), (5, -16))]), 6, -20, ["aaa....", "aaa..aa", "aaaaa.."]) ],
    "wave": lambda w: [side(w, arms=[((-1, -20), (3, -22), (4 + k, -28))]) for k in (0, 2)],
}
def child(make):
    """a child is the same figure six rows shorter: rows of trunk and legs are left out"""
    def cut(s): keep = [y for y in range(36) if y not in (FOOT - 5, FOOT - 7, FOOT - 9, FOOT - 13, FOOT - 15, FOOT - 17)]; b = np.full_like(s.b, NONE); b[36 - len(keep):] = s.b[keep]; s.b = b; return s
    return lambda w: [cut(s) for s in make(w)]
CAST = {"oldman": "stand walk mug sit read nap front cheer", "oldwoman": "stand walk mug sit knit work front cheer", "gardener": "stand walk can work mug read sit front cheer", "mother": "stand walk work sit eat back mug front cheer read", "father": "stand walk sit eat read mug front cheer work", "child": "stand walk sit eat front cheer up", "sleepy": "stand walk sit front cheer",
        "driver": "stand walk eat read mug sit back front", "baker": "stand walk eat mug knit sit work back front", "girl": "stand walk mug sit read back front work", "viewer": "stand walk sit nap mug front cheer", "student": "stand walk mug read sit front cheer", "seamstress": "stand walk work sit mug front cheer eat",
        "he": "stand walk sit read mug eat front cheer work back", "she": "stand walk sit read mug eat front cheer work back", "railman": "stand walk work mug front cheer", "painter": "stand walk roller mug", "florist": "stand walk work front", "guest1": "stand walk mug front cheer", "guest2": "stand walk mug front cheer", "guest3": "stand walk mug front cheer sit", "guest4": "stand walk mug front cheer", "guest5": "front cheer", "guest6": "front cheer", "guest7": "front cheer"}
props, spots = {}, {}
def keep(name, s, ax=MID_X, ay=FOOT):
    """stores a drawing cut to its size, and how far its standing point lies from its corner"""
    on = np.argwhere(s.b != NONE); (y0, x0), (y1, x1) = on.min(0), on.max(0) + 1; props[name] = s.b[y0:y1, x0:x1].copy(); spots[name] = [int(ax - x0), int(ay - y0)]
for who, poses in CAST.items():
    for pose in poses.split():
        make = child(POSES[pose]) if who in ("child", "sleepy") else POSES[pose]; [keep(f"{who}.{pose}.{k}", s) for k, s in enumerate(make(who))]
# two who dance: she turns under his arm, or they sway together
def couple(a, b, k, near=0):
    s = Body(a); t = side(b, arms=[((-1, -20), (3, -18), (6, -17 - k))]); u = side(a, arms=[((-1, -20), (3, -20), (8, -20 - k))]); s.b[:] = NONE
    def lay(q, dx, dy, flip):
        m = q.b[:, ::-1] if flip else q.b
        for y, x in np.argwhere(m != NONE): X, Y = x + dx, y + dy; (0 <= X < 28 and 0 <= Y < 36) and s.b.__setitem__((Y, X), m[y, x])
    lay(u, -5 + near, 0, False); lay(t, 6 - k - near, k, True); s.rect(13, FOOT - 21 - k, 17, FOOT - 19 - k, WHO[a][2]); return s
for n, (a, b) in {"olds": ("oldman", "oldwoman"), "pair": ("he", "she"), "party": ("guest1", "guest3")}.items(): [keep(f"{n}.dance.{k}", couple(a, b, k % 2, 4 * (k == 2))) for k in (0, 1, 2)]
# the student with the cello
for k in range(3):
    s = seat("student", back=[((1, -18), (4, -18), (6, -22))]); [s.put(s.disc(MID_X + 6.5, FOOT + cy, rx, ry), c) for cy, rx, ry, c in ((-7, 5, 5.2, "coral"), (-14, 3.8, 3.6, "coral"), (-7, 3.4, 3.6, "amber"), (-14, 2.4, 2.4, "amber"))]
    s.rect(MID_X + 6, FOOT - 27, MID_X + 7, FOOT - 5, "plum"); s.rect(MID_X + 5, FOOT - 28, MID_X + 8, FOOT - 27, "plum"); s.line(MID_X - 3 + k * 3, FOOT - 9, MID_X + 9 + k * 3, FOOT - 12, "white"); s.arm([(-2, -18), (-3 + k, -13), (0 + k * 2, -11)]); s.rect(MID_X + 5, FOOT - 22, MID_X + 7, FOOT - 20, s.ink["F"]); keep(f"student.cello.{k}", s)
# mother on the edge of the bed with a book, the child listening
s = Body("sleepy"); s.head(-3, -7, HEAD["mop"]); s.b[FOOT:] = NONE; keep("sleepy.pillow.0", s)

# ---------------------------------------------------------------- small things
def thing(name, rows): props[name] = letters(rows)
thing("coat", [".iii.", "iimii", "iimia", "iiiii", "iiina", "iiinn", "iiina", "iiinn", ".iinn"]); thing("cap", [".kkk.", "kkakk", "kkkkkk"]); thing("rose", [".ff.", "ffff", "faff", "ffaf", "ffaf", "ffff", "offf", "offo", ".ff."])
props["rose"] = np.where(props["rose"] == IX["peach"], IX["pinkm"], np.where(props["rose"] == IX["coral"], IX["pinkd"], props["rose"])).astype(np.uint8)
thing("hatwhite", [".www.", "wwwww", ".wwg.", ".ggg."]); thing("bed", ["..................oo", "............wwwww.of", "............wwwwwwof", "ttqttcttqttcttwwwwof", "ttttttctttttqtttttoo", "tqtttcttqttttttcttoo", "ttttttttttcttttttttoo"[:20], "oooooooooooooooooooo", "o..................o"])
thing("bump", ["......tttttt.......", "...tttttttttttt....", ".ttqttcttqttcttt..."]); thing("bump1", ["....tttttttttt.....", ".tttqttcttqttctt...", "tttttttttttttttt..."])
thing("pillowhead", [".pppp.", "ppfff.", "pffff."]); thing("nighthead", [".nnnn.", "nnfff.", "nffff."])
thing("gifts", ["...a.......", ".rrarr.....", ".rrarr.qwqq", ".aaaaa.wwww", ".rrarr.qwqq", ".rrarr.qwqq"]); thing("wrap", ["r..a..", ".rr.wq"])
thing("bread", [".oooo.", "ofofoo", "oooooo"]); thing("bowls", ["ww...ww...ww", "gg...gg...gg"]); thing("soup", ["....kk....", ".ssssssss.", "..ssssss..", "..iiiiii.."])
thing("candle", [".a.", ".c.", ".r.", ".r.", "sss"]); thing("flags", ["r..a..q..c..r..a..q..c..r..a..q..c..r..a..", "rr.aa.qq.cc.rr.aa.qq.cc.rr.aa.qq.cc.rr.aa."]); thing("balloons", [".rr...qq.", "rrrr.qqqq", "rrrr.qqqq", ".rr.a.qq.", "..k.aa.k.", "..k.k..k.", "...kk.k..", "....kk..."])
thing("boxes", ["...ffffff...", "...foaofo...", "...ffaffo...", "ffffffffffff", "foooaoffooaf", "ffffaffffoaf", "ffffffffffff"])
thing("engine", ["k..kk", "rrrrk", "rarrr", "k.k.k"]); thing("wagon", ["cccc", "tttt", "k..k"])
thing("bike", ["............kkk......", "...kkk.......k.......", "....k........r.......", "....rrrrrrrrrr.......", "....r.......rr.......", "..kkrkk....r.kkkk....", ".k..r..k..r.k.r..k...", "k...r...krr.k..r..k..", "k...krrrrk..k...k.k..", "k.......k...k.....k..", ".k.....k.....k...k...", "..kkkkk.......kkk...."]); thing("bikesnow", ["............www......", "...www...............", ".....................", ".....wwwwwwww........"])
thing("bucket", [".t.r.t.", "rtrtrtr", "trtttrt", ".ttrtt.", ".ggggg.", ".gsggs.", "..ggg.."]); thing("bucketw", [".t.w.t.", "wtatwtw", "ttwttat", ".ttwtt.", ".aaaaa.", ".aoaao.", "..aaa.."])
q = Sheet(16, 24); q.fir(8, 23, 22, "deep", "teal", "white", "plum", 6); props["potfir"] = q.b
# the blind the girl draws by day, and the iron shutter of the shop
a = np.full((WIN_H, WIN_W), IX["pinkl"], np.uint8); a[::4] = IX["pinkm"]; a[-3:] = NONE; a[-4] = IX["pinkd"]; props["blind"] = a; a = np.full((SHOP[3], SHOP[2]), IX["slate"], np.uint8); a[::3] = IX["indigo"]; props["shutter"] = a
for n, (back, over) in ROOMS.items():
    for part, sh in (("back", back), ("over", over)):
        if (sh.b == NONE).all(): continue
        looks = {"lamp": sh.b, "day": swap(sh.b, DIM), "dark": swap(sh.b, DARK)}
        if n == "tv": looks |= {"tv1": swap(sh.b, TV1), "tv0": swap(sh.b, TV0)}
        lamp, r = SMALL[n]
        if lamp: looks["small"] = small(sh.b, lamp, r)
        for k, v in looks.items(): props[f"{n}.{part}.{k}"] = v

# ---------------------------------------------------------------- far away, over the roof of the low wing
F = Sheet()
top = 108 + wobble(W, 21, 7, 60) + wobble(W, 5, 2, 17)
for x in range(W): F.rect(x, top[x], x + 1, H, "haze"); F.rect(x, top[x], x + 1, top[x] + 2, "mist")
r = np.random.default_rng(12)
for k in range(46): x, h = int(r.integers(0, 250)), int(r.integers(4, 8)); [F.rect(x - q // 2, top[x] + 3 - h + q, x + q // 2 + 1, top[x] + 4 - h + q, "peri") for q in range(h)]
t2 = 120 + wobble(W, 9, 4, 40); [F.rect(x, t2[x], x + 1, H, "peri") for x in range(W)]
for k in range(34):
    x, h = int(r.integers(0, 250)), int(r.integers(5, 11)); [F.rect(x - q // 2, t2[x] + 4 - h + q, x + q // 2 + 1, t2[x] + 5 - h + q, "slate") for q in range(h)]
home = 60
for x, w, h, c in ((2, 17, 17, "slate"), (22, 13, 22, "mauve"), (42, 20, 15, "slate"), (66, 15, 19, "slate"), (138, 15, 15, "slate"), (158, 12, 19, "mauve"), (174, 20, 14, "slate"), (200, 13, 18, "slate"), (219, 20, 15, "mauve")):
    y = 134 - h; F.rect(x, y, x + w, H, c)
    for k in range(w // 2 + 2): F.rect(x - 1 + k, y - k * .7, x + w + 1 - k, y - k * .7 + 2, c if k > 1 else "white"); F.rect(x - 1 + k, y - k * .7 - 1, x + 1 + k, y - k * .7 + 1, "mist"); F.rect(x + w - k - 1, y - k * .7 - 1, x + w - k + 1, y - k * .7 + 1, "white")
    for k in range(3, w - 3, 5): home += 1; F.rect(x + k, y + 3, x + k + 2, y + 6, "indigo", "cream", home)
cx = 97; F.rect(cx - 5, 96, cx + 6, H, "slate"); F.rect(cx - 5, 96, cx - 2, H, "indigo"); F.rect(cx - 6, 95, cx + 7, 97, "white"); [F.rect(cx - d, 94 - k, cx + d + 1, 95 - k, "slate") for k in range(20) for d in [int(5.5 * (1 - k / 20))]]; [F.rect(cx + d // 2, 94 - k, cx + d + 1, 95 - k, "white") for k in range(0, 19) for d in [int(5.5 * (1 - k / 20))] if k % 6 < 4]
F.put(F.disc(cx + 1, 102.5, 3), "mist", "cream", 204); F.rect(cx, 101, cx + 1, 103, "ink")

# ---------------------------------------------------------------- the house
G = Sheet(); r = np.random.default_rng(4)
EAVE, CROWN, GROUND, FEET = 134, 80, 241, 246
hole = np.zeros((H, W), bool)
# the low wing: coral plaster under a snowed-up roof; the tall wing: mauve plaster up to a stone crown
G.rect(0, EAVE, SEAM, 208, "coral"); G.rect(SEAM, CROWN, W, 208, "mauve"); G.rect(0, 208, W, GROUND, "plum")
def plaster(x0, y0, x1, y1, light, dark, seed, many):
    """a few old patches, so that the wall is a wall and still calm"""
    q = np.random.default_rng(seed)
    for _ in range(many):
        x, y, n = int(q.integers(x0, x1 - 12)), int(q.integers(y0, y1 - 4)), int(q.integers(2, 4)); c = light if q.random() < .6 else dark
        for k in range(n): a = int(q.integers(0, 4)); G.rect(x + a, y + k, x + a + int(q.integers(4, 10)), y + k + 1, c)
plaster(0, 138, SEAM, 206, "peach", "mauve", 3, 11); plaster(SEAM + 4, 92, W, 206, "coral", "plum", 8, 22)
G.shade(np.logical_and(xx >= SEAM - 14, xx < SEAM) & (yy >= EAVE) & (yy < 208) & ((xx >= SEAM - 11) | checker()))    # shadow of the tall wing on the low one
G.rect(SEAM, CROWN, SEAM + 3, 208, "coral"); G.rect(SEAM + 3, CROWN, SEAM + 4, 208, "plum")
for y in range(90, 206, 9): G.rect(SEAM, y, SEAM + 7 + (y // 9 % 2) * 4, y + 7, "coral"); G.rect(SEAM, y + 6, SEAM + 7 + (y // 9 % 2) * 4, y + 7, "plum")
# roof of the low wing
edge = lambda x: 124 + 2.4 * math.sin(x * .021 + 1) + 1.2 * math.sin(x * .07)
for x in range(SEAM): G.rect(x, edge(x), x + 1, EAVE - 3, "white"); G.rect(x, EAVE - 4 + (x * 7 % 23 < 9), x + 1, EAVE - 2, "mist")
for x, y, w in ((30, 128, 11), (140, 129, 9), (166, 127, 13), (205, 129, 8), (70, 129, 7)): G.rect(x, y, x + w, y + 1, "mist")
G.rect(0, EAVE - 2, SEAM, EAVE + 1, "plum")
def chimney(x, y, w, foot, pots, wall="mauve", joint="plum"):
    """a brick chimney with a cap of snow; gives the mouths of its pots"""
    G.bricks((xx >= x) & (xx < x + w) & (yy >= y) & (yy < foot), 8, 4, wall, joint, ("coral", "red"), .3, x, .25); G.rect(x + w - 3, y, x + w, foot, joint); G.rect(x - 1, y, x + w + 1, y + 2, joint); G.snow(x - 1, x + w + 1, y, 3, x, 1.2); out = []
    for p in pots: G.rect(x + p, y - 8, x + p + 5, y - 3, "coral"); G.rect(x + p + 3, y - 8, x + p + 5, y - 3, "mauve"); G.rect(x + p - 1, y - 9, x + p + 6, y - 7, "mauve"); G.rect(x + p, y - 10, x + p + 5, y - 8, "white"); out.append([x + p + 2, y - 11])
    return out
smoke = chimney(114, 110, 20, 127, (2, 12)) + chimney(20, 104, 18, 127, (6,)) + chimney(434, 62, 22, CROWN - 1, (3, 13), "coral", "mauve") + chimney(520, 60, 18, CROWN - 1, (6,), "coral", "mauve")
G.snow(113, 136, 127, 2, 3, 1)
# crown of the tall wing
G.rect(SEAM - 4, CROWN, W, CROWN + 3, "cream"); G.rect(SEAM - 4, CROWN + 2, W, CROWN + 3, "peach"); G.rect(SEAM - 2, CROWN + 3, W, CROWN + 5, "plum"); G.snow(SEAM - 5, W, CROWN - 1, 4, 31, 1.4); [G.rect(x, CROWN + 5, x + 3, CROWN + 7, "peach") for x in range(SEAM + 6, W, 12)]; G.icicles(SEAM, W, CROWN + 3, 3, 9, .12)
# drainpipes, one in the corner of the two wings, one far right
for x in (SEAM - 7, 470): t = EAVE + 1 if x < SEAM else CROWN + 5; G.rect(x, t, x + 3, 238, "slate"); G.rect(x + 2, t, x + 3, 238, "indigo"); [(G.rect(x - 1, y, x + 4, y + 2, "indigo"), G.rect(x - 1, y - 1, x + 4, y, "white")) for y in range(t + 14, 236, 37)]; G.rect(x - 2, 237, x + 3, 240, "indigo")
# a band between the floors above the shops
G.rect(0, 207, W, 210, "peach"); G.rect(0, 209, W, 210, "coral")
def window(x, y, w=WIN_W, h=WIN_H, shutters=None, snow=1, cut=True, tone=("cream", "peach")):
    """frame, sill and a post between the two wings of the window; the glass is a hole"""
    lo, sh = tone; G.rect(x - 2, y - 2, x + w + 2, y + h + 1, lo); G.rect(x - 3, y - 4, x + w + 3, y - 2, sh); G.rect(x - 3, y - 4, x + w + 3, y - 3, "white"); G.rect(x + w + 1, y - 2, x + w + 2, y + h + 1, sh)
    G.rect(x - 4, y + h + 1, x + w + 4, y + h + 4, sh); G.snow(x - 4, x + w + 4, y + h + 1, 1, x + y * 3, .8, "mist")
    if shutters:
        for a in (x - 13, x + w + 4): G.rect(a, y - 2, a + 9, y + h + 2, shutters[0]); [G.rect(a + 2, k, a + 7, k + 1, shutters[1]) for k in range(y + 1, y + h, 3)]; G.rect(a, y + h + 1, a + 9, y + h + 2, shutters[1]); G.rect(a, y - 3, a + 9, y - 2, "white")
    if cut: hole[y:y + h, x:x + w] = True
post = []
for n, (x, y) in HOLES.items(): window(x, y, shutters=("teal", "deep") if x < SEAM else None); post.append((x, y, WIN_W, WIN_H))
# the houses go on to both sides: curtained windows with habits of their own
for k, (x, y) in enumerate(((26, MID), (26, FIRST), (490, TOP), (490, MID), (490, FIRST), (-48, MID), (-48, FIRST))):
    window(x, y, shutters=("teal", "deep") if x < SEAM else None, cut=False); c = 20 + k * 3; G.rect(x, y, x + WIN_W, y + WIN_H, "night", "peach", c); G.rect(x + 12, y, x + 30, y + WIN_H, "indigo", "cream", c)
    for a in range(0, 13, 3): G.rect(x + a, y, x + a + 1, y + WIN_H, "indigo", "coral", c); G.rect(x + WIN_W - 1 - a, y, x + WIN_W - a, y + WIN_H, "indigo", "coral", c)
    G.rect(x + 20, y, x + 22, y + WIN_H, "cream")
# iron balconies before three windows
RAILS = (TALL[2], TOP), (LOW[1], MID), (TALL[1], MID)
for x, y in RAILS:
    b0 = y + WIN_H + 1; G.rect(x - 5, b0, x + WIN_W + 5, b0 + 3, "plum"); G.rect(x - 5, b0 - 1, x + WIN_W + 5, b0 + 1, "white"); G.rect(x - 5, b0 - 9, x + WIN_W + 5, b0 - 8, "ink"); [G.rect(k, b0 - 8, k + 1, b0 - 1, "ink") for k in range(x - 5, x + WIN_W + 6, 4)]; [G.rect(k, b0 - 10, k + 9, b0 - 9, "white") for k in (x - 4, x + 9, x + 25, x + 37)]

# ---- the ground floor: flower shop, front door, the caretaker's window, the passage to the yard
[G.rect(0, y, W, y + 1, "ink") for y in (219, 230)]; [G.rect(x + (12 if y == 219 else 0), y - 10, x + 1 + (12 if y == 219 else 0), y, "ink") for y in (219, 230) for x in range(6, W, 24)]
G.rect(120, 210, 228, GROUND, "deep"); G.rect(120, 210, 122, GROUND, "teal"); G.rect(226, 210, 228, GROUND, "night")
sx, sy, sw, sh = SHOP; G.rect(sx - 2, sy - 2, sx + sw + 2, sy + sh + 2, "teal"); hole[sy:sy + sh, sx:sx + sw] = True; G.rect(sx - 3, sy + sh + 1, sx + sw + 3, sy + sh + 3, "cream"); post.append((sx, sy, sw, sh))
G.rect(196, 217, 216, GROUND, "teal"); G.rect(198, 219, 214, GROUND, "red"); G.rect(200, 221, 212, 233, "night", "cream", 202); G.rect(200, 228, 212, 233, "indigo", "peach", 202); G.rect(200, 235, 212, 239, "mauve"); G.px(211, 235, "amber"); G.put(G.disc(206, 226, 3.4) & ~G.disc(206, 226, 1.7), "teal", "deep", 202); G.px(206, 229, "red")
for x in range(122, 226): k = (x - 122) // 8 % 2; G.rect(x, 210, x + 1, 216 + ((x - 122) % 8 in range(1, 7)), "red" if k else "cream"); G.rect(x, 215, x + 1, 216 + ((x - 122) % 8 in range(1, 7)), "mauve" if k else "peach")
G.snow(121, 227, 210, 2, 44, 1.3)
door = 296; G.rect(door - 4, 209, door + 24, GROUND, "peach"); G.rect(door - 4, 209, door - 2, GROUND, "cream"); G.rect(door - 6, 207, door + 26, 210, "cream"); G.snow(door - 6, door + 26, 208, 2, 13, 1); G.rect(door, 212, door + 20, GROUND, "teal"); G.rect(door + 1, 212, door + 19, 218, "night", "cream", DOOR); G.rect(door + 9, 212, door + 10, GROUND, "deep")
for a in (2, 12): G.rect(door + a, 221, door + a + 6, 229, "deep"); G.rect(door + a, 231, door + a + 6, 238, "deep")
G.put(G.disc(door + 10, 225, 5.2), "deep"); G.put(G.disc(door + 10, 225, 4.4) & ~G.disc(door + 10, 225, 2.2), "aqua"); [G.px(door + 10 + a, 225 + c, "red") for a, c in ((-4, 0), (3, -2), (1, 3), (-2, -3))]; G.rect(door + 8, 228, door + 12, 230, "red"); G.px(door + 17, 230, "amber"); G.rect(door - 4, 240, door + 24, 243, "slate"); G.rect(door - 4, 240, door + 24, 241, "white")
kx, ky = 260, 215; window(kx, ky, 22, 15, cut=False); G.rect(kx, ky, kx + 22, ky + 15, "night", "cream", KEEPER); G.rect(kx, ky, kx + 6, ky + 15, "indigo", "coral", KEEPER); G.rect(kx + 16, ky, kx + 22, ky + 15, "indigo", "coral", KEEPER); G.rect(kx + 8, ky + 9, kx + 13, ky + 15, "ink", "deep", KEEPER); G.rect(kx + 9, ky + 6, kx + 12, ky + 9, "ink", "teal", KEEPER); G.rect(kx + 10, ky, kx + 11, ky + 15, "cream")
ax, aw = 344, 40; arch = (xx >= ax) & (xx < ax + aw) & (yy < GROUND + 1) & (yy >= 211 + 9 * np.abs((xx + .5 - ax - aw / 2) / (aw / 2)) ** 2.4)
ring = (xx >= ax - 3) & (xx < ax + aw + 3) & (yy < GROUND) & (yy >= 208 + 10 * np.abs((xx + .5 - ax - aw / 2) / (aw / 2 + 3)) ** 2.4); G.put(ring, "peach"); G.put(arch, "ink")
yard = arch & (xx >= ax + 9) & (xx < ax + aw - 5) & (yy > 216); G.put(yard, "slate"); G.put(yard & (yy > 233), "mist"); G.put(yard & (yy < 225) & (xx > ax + 24), "peri"); G.rect(ax + 26, 220, ax + 29, 224, "night", "cream", 31); G.fir(ax + 17, 236, 14, "deep", "teal", "white", "plum", 7); [G.px(ax + 17 + a, 236 - c, "teal", p, 240 + k) for k, (a, c, p) in enumerate(((0, 13, "amber"), (-1, 9, "red"), (2, 7, "aqua"), (-2, 5, "amber"), (1, 4, "red")))]
G.put(arch & (yy >= 236) & (yy > 238 - (xx - ax) * .05), "haze"); G.rect(ax + 32, 224, ax + 33, 235, "ink"); G.rect(ax + 31, 222, ax + 34, 225, "mist", "cream", 200)
# steps, boot scraper, a bin with a cap of snow
G.rect(ax + aw + 6, 229, ax + aw + 15, GROUND, "slate"); G.rect(ax + aw + 12, 229, ax + aw + 15, GROUND, "indigo"); G.rect(ax + aw + 5, 227, ax + aw + 16, 229, "indigo"); G.snow(ax + aw + 5, ax + aw + 16, 227, 2, 5, .8)
# lights along the gutter of the low wing
for k, x in enumerate(range(5, SEAM - 4, 8)): G.rect(x, EAVE - 1, x + 2, EAVE + 1, "slate", ("amber", "red", "aqua", "cream")[k % 4], 250 + k % 4)

# ---- the street: trodden snow by the wall, the kerb, the road
G.rect(0, GROUND, W, H, "white"); [G.rect(x, GROUND, x + 1, GROUND + 1 + int(1.6 + wobble(W, 8, 1.4, 11)[x]), "mist") for x in range(W)]; G.rect(door - 4, 240, door + 24, 242, "slate"); G.rect(door - 4, 240, door + 24, 241, "white"); G.rect(door - 6, 242, door + 26, 243, "haze")
G.rect(0, 251, W, 252, "haze"); G.rect(0, 252, W, 253, "mist"); q = np.random.default_rng(2)
for y, c in ((258, "mist"), (259, "haze"), (268, "mist"), (270, "haze"), (284, "mist"), (286, "haze")): [G.rect(x, y, x + int(q.integers(14, 40)), y + 1, c) for x in range(0, W, 34)]
for path, (row, start, step) in enumerate(((244, 3, 8), (248, 0, 9))):   # footprints of two ways that gather through the day
    bend = wobble(W, 40 + path, 1.6, 50)
    for k, x in enumerate(range(start, W, step)):
        if q.random() < .8: y = row + int(round(bend[x])) + k % 2; G.rect(x, y, x + 2, y + 1, "white", "haze", STEPS)
# ---- light on the wall and on the snow
def pool(cx, cy, rx, ry, c): G.glow(G.disc(cx, cy, rx, ry) & (yy >= GROUND), c, G.disc(cx, cy, rx * .55, ry * .55))
LAMPS = (52, 398, 540)
for n, x in enumerate(LAMPS): pool(x + 1, 247, 40, 6.5, 220 + n); G.glow(G.disc(x + 1, 199, 14, 17) & (yy < GROUND), 220 + n, G.disc(x + 1, 199, 8, 10))
fan = lambda x0, x1, spread, y0, y1: (yy >= y0) & (yy < y1) & (xx >= x0 - (yy - y0) * spread) & (xx < x1 + (yy - y0) * spread)
G.glow(fan(sx, sx + sw, 1.2, GROUND, 252), 202, fan(sx + 6, sx + sw - 6, .8, GROUND, 249)); G.glow(fan(200, 212, .9, GROUND, 251), 202)
G.rect(door + 28, 214, door + 32, 219, "ink"); G.rect(door + 29, 215, door + 31, 218, "mist", "cream", 200); G.rect(door + 27, 213, door + 33, 214, "white"); G.glow((G.disc(door + 30, 219, 15, 13) & (yy > 209) & (yy < GROUND)) | (G.disc(door + 14, 243, 24, 4) & (yy >= GROUND)), 200, G.disc(door + 30, 218, 7, 6) | G.disc(door + 14, 243, 13, 2.4))
G.glow(fan(kx + 2, kx + 20, .8, GROUND, 247), KEEPER)
# fireworks light the plaster of the front in turns: every other point of it, one step warmer
for circuit, x0, x1, cx, cy in ((FLASH_L, 0, SEAM, 150, 128), (FLASH_R, SEAM, W, 360, 100)):
    m = (xx >= x0) & (xx < x1) & (yy >= 84) & (yy < 207) & ~hole & (G.g == NONE) & G.disc(cx, cy, 124, 80) & checker() & np.isin(G.b, [IX["coral"], IX["mauve"]]); G.g[m] = table(WARM1)[G.b][m]; G.i[m] = circuit
# ---- glass: by day a little of the sky lies in the upper corner of every pane
for m in (G.b, G.g): m[hole] = NONE
G.i[hole] = 0
for x, y, w, h in post:
    for k, a in enumerate((x, x + w // 2 + 1)):
        band = hole & (xx >= a) & (xx < a + w // 2) & (yy >= y) & (yy < y + h); d = (xx - a) + (yy - y) * .8
        for lo, hi, c in ((4, 8, "mist"), (10, 11, "haze")): m = band & (d >= lo) & (d < hi); G.g[m] = IX[c]; G.i[m] = DAY
    G.rect(x + w // 2, y, x + w // 2 + 1, y + h, "cream" if w == WIN_W else "teal"); [G.rect(a, c, a + 2, c + 1, "white") for a, c in ((x, y + h - 1), (x + w - 2, y + h - 1))]
for x, y in RAILS: b0 = y + WIN_H + 1; G.rect(x, b0 - 9, x + WIN_W, b0 - 8, "ink"); [G.rect(k, b0 - 8, k + 1, b0 - 1, "ink") for k in range(x - 1, x + WIN_W, 4)]; [G.rect(k, b0 - 10, k + 9, b0 - 9, "white") for k in (x - 4, x + 9, x + 25, x + 37)]

# ---------------------------------------------------------------- before the house: the lamps
S = Sheet(); light = []
for n, x in enumerate(LAMPS): S.rect(x, 200, x + 2, 249, "ink"); S.rect(x - 1, 238, x + 3, 249, "ink"); S.rect(x - 2, 247, x + 4, 249, "ink"); S.rect(x - 1, 212, x + 3, 213, "ink"); S.rect(x - 3, 191, x + 5, 201, "ink"); S.rect(x - 2, 192, x + 4, 200, "mist", "cream", 220 + n); S.rect(x + 1, 192, x + 2, 200, "haze", "white", 220 + n); S.rect(x - 4, 189, x + 6, 192, "ink"); S.snow(x - 4, x + 6, 189, 2, x, .6); S.rect(x - 4, 249, x + 7, 250, "haze"); light.append([x + 1, 196])

# ---------------------------------------------------------------- our own window
N = Sheet(); x0, x1, y0 = 50, 511, 42                    # the glass; the frame shows only in large windows
N.rect(0, 0, x0, H, "ink"); N.rect(x1, 0, W, H, "ink"); N.rect(0, 0, W, y0, "ink"); N.rect(x0 - 4, y0 - 4, x0, 254, "plum"); N.rect(x1, y0 - 4, x1 + 4, 254, "plum"); N.rect(x0 - 4, y0 - 4, x1 + 4, y0, "plum"); N.rect(x0 - 1, y0 - 1, x0, 253, "mauve")
N.rect(0, 253, W, 262, "plum"); N.rect(0, 253, W, 254, "mauve"); N.rect(0, 262, W, 264, "ink"); N.rect(0, 264, W, H, "night")
for x in range(20, W, 104): N.rect(x, 270, x + 92, 271, "indigo"); N.rect(x, 270, x + 1, H, "indigo"); N.rect(x + 91, 270, x + 92, H, "ink")
for x in range(228, 324, 8): N.rect(x, 268, x + 7, H, "slate"); N.rect(x + 5, 268, x + 7, H, "indigo"); N.rect(x, 268, x + 5, 269, "peri")
q = np.random.default_rng(6)
def frost(cx, cy, dx, dy, reach):
    """ferns of ice that grow from a corner of the glass"""
    for k in range(11):
        a = (k + .5) / 11 * math.pi / 2; n = reach * (.55 + .45 * q.random()) * (.75 + .25 * abs(math.cos(2 * a))); x, y = cx, cy
        for t in range(int(n)):
            x = cx + dx * math.cos(a) * t; y = cy + dy * math.sin(a) * t
            if not (x0 <= x < x1 and y0 <= y < 253): break
            N.px(x, y, "white" if t < n * .6 else "mist")
            if t % 4 == 2 and t < n - 3: m = max(1, min(7, int((n - t) * .22))); [N.px(X, Y, "mist") for j in range(1, m) for X, Y in ((x + dx * j, y - dy * j), (x - dx * j, y + dy * j)) if x0 <= X < x1 and y0 <= Y < 253]
for x, y, dx, dy, n in ((x1 - 1, y0, -1, 1, 70), (x0, y0, 1, 1, 34), (x1 - 1, 252, -1, -1, 64)): frost(x, y, dx, dy, n)
# a plant in a pot on the left, a cup on the right
def leaf(x, y, dx, dy, n, c, light):
    for t in range(n): f = t / n; w = max(1, round(4.2 * math.sin(math.pi * (f * .85 + .12)))); X = x + dx * t; Y = y + dy * t + f * f * 7; N.rect(X - w / 2, Y, X + w / 2 + 1, Y + 2, c); t % 3 and N.px(X, Y, light)
for x, y, dx, dy, n, c, l in ((101, 236, -.55, -.9, 24, "night", "deep"), (106, 236, .55, -.95, 22, "night", "deep"), (103, 236, -.1, -1.15, 28, "deep", "teal"), (100, 238, -.95, -.55, 20, "deep", "teal"), (107, 238, .95, -.6, 19, "deep", "teal")): leaf(x, y, dx, dy, n, c, l)
for y in range(237, 254): w = 10 - (y - 237) // 4; N.rect(104 - w, y, 104 + w, y + 1, "mauve"); N.rect(104 - w, y, 104 - w + 3, y + 1, "coral"); N.rect(104 + w - 4, y, 104 + w, y + 1, "plum")
N.rect(92, 236, 116, 240, "mauve"); N.rect(92, 236, 97, 240, "coral"); N.rect(92, 236, 116, 237, "coral"); N.rect(112, 237, 116, 240, "plum")
N.rect(436, 240, 450, 254, "red"); N.rect(436, 240, 439, 254, "coral"); N.rect(447, 240, 450, 254, "mauve"); N.rect(436, 240, 450, 241, "peach"); N.rect(438, 241, 448, 242, "ink"); N.rect(450, 243, 454, 245, "red"); N.rect(453, 243, 455, 250, "red"); N.rect(450, 249, 454, 251, "mauve"); N.rect(437, 246, 449, 248, "cream")

at = {}; art, at = sheet(props)
data = {"props": at, "spots": spots, "holes": {k: list(v) for k, v in HOLES.items()}, "shop": list(SHOP), "smoke": smoke, "lamps": light, "door": [door + 10, FEET], "cup": [443, 238],
        "bulbs": {"family": [[37, 5], [34, 9], [39, 11], [36, 14], [33, 17], [40, 17], [37, 20], [42, 22], [32, 23]], "pair": [[5, 5], [2, 9], [7, 11], [4, 14], [1, 17], [8, 17], [5, 20], [10, 22], [0, 23]]}}
if __name__ == "__main__":
    write("house", {"far": F.pack(), "front": G.pack(), "street": S.pack(), "near": N.pack(), "props": art}, data)
    if len(sys.argv) > 1:
        from PIL import Image
        rgb = np.array(RGB + [(60, 90, 90)] * (256 - len(RGB)), np.uint8)
        im = np.full((40 * 6, 52 * 5 + 10), NONE, np.uint8)
        k = 0
        for n in ROOMS:
            for look in ("lamp", "day", "dark", "small"):
                a = props.get(f"{n}.back.{look}"); o = props.get(f"{n}.over.{look}")
                if a is None or n == "shop": continue
                a = a[PAD:-PAD, PAD:-PAD].copy()
                if o is not None: o = o[PAD:-PAD, PAD:-PAD]; a[o != NONE] = o[o != NONE]
                if look != "lamp" and n not in ("kid", "tv", "pair"): continue
                Y, X = divmod(k, 6); k += 1; im[Y * 30:Y * 30 + 27, X * 45:X * 45 + 42] = a if X * 45 + 42 <= im.shape[1] else 0
        Image.fromarray(rgb[im]).resize((im.shape[1] * 6, im.shape[0] * 6), 0).save(sys.argv[1] + "/rooms.png")
        Image.fromarray(rgb[art]).resize((art.shape[1] * 4, art.shape[0] * 4), 0).crop((0, 0, 1024, 2400)).save(sys.argv[1] + "/props.png")
        night = np.where(G.g != NONE, G.g, G.b); Image.fromarray(rgb[night]).resize((1680, 921), 0).save(sys.argv[1] + "/front.png")

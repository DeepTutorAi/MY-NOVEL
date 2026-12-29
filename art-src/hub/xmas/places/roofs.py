# Packs the rooftops: pictures from ../roof.py, small things letter by letter.
import sys, os, json, numpy as np; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE)); os.chdir(os.path.dirname(HERE))
import roof; from packer import write, sheet; from pal import *
z = np.load("wip/roof.npz"); info = json.load(open("tex/roof.json")); K = {".": None, "w": "white", "r": "red", "c": "cream", "k": "ink"}
def letters(rows): return np.array([[255 if K[c] is None else IX[K[c]] for c in q.ljust(max(map(len, rows)), ".")] for q in rows], np.uint8)
KEY = {".": None, "k": "ink", "i": "indigo", "r": "red", "s": "slate", "a": "amber"}
BODY = ["...k.....k......", "...kk...kk......", "...kkkkkkkk.....", "...kkkkkkkki....", "...kkkkkkkki....", "...kkkkkkkki....", "....rrrrrrr.....", "...kkkkkkkki....", "..kkkkkkkkkki...", "..kkkkkkkkkki...", ".kkkkkkkkkkkki..", ".kkkkkkkkkkkki..", ".kkkkkkkkkkkki..", ".kkkkkkkkkkkki..", "..kkkkkkkkkkk..."]
LOOK = ["..k....k........", "..kk..kk........", "..kkkkkkk.......", ".akkkkkkki......", ".kkkkkkkki......", "..kkkkkkkk......"]; EAR = [".........k......", "..kkk...kk......"]
TAIL = [[(11, 13), (12, 14), (13, 15), (13, 16), (14, 17), (14, 18), (13, 19), (12, 20)], [(11, 13), (12, 14), (13, 14), (14, 15), (15, 16), (16, 17), (17, 17), (18, 16)], [(11, 13), (12, 14), (12, 15), (12, 16), (12, 17), (11, 18), (10, 19), (9, 19)]]
def cat(top, tail):
    a = np.full((22, 20), 255, np.uint8); rows = [*top, *BODY[len(top):]] if top else BODY
    for y, r_ in enumerate(rows):
        for x, c in enumerate(r_):
            if KEY[c]: a[y, x] = IX[KEY[c]]
    for x, y in TAIL[tail]: a[y:y + 2, x:x + 2] = IX["ink"]
    return a

cats = {f"cat{n}": cat(top, tl) for n, (top, tl) in enumerate(((None, 0), (None, 1), (None, 2), (LOOK, 0), (LOOK, 2), (EAR, 0)))}
# the cat on its feet: a body in letters, four legs that take turns
WALK = ["..kk..................", ".kk..............k..k.", ".kk..............kkkk.", ".kk.............kkkkkk", "..kk............kkkkak", "..kkk...........kkkkkk", "...kkkkkkkkkkkkkkkkkk.", "....siiiiiiiiikkrrrk..", "....kkkkkkkkkkkkkr....", "....kkkkkkkkkkkkkk....", "....kkkkkkkkkkkkkk....", "....kkkk..kkkkkkk....."]
def pad(rows, high):
    a = np.full((high, max(map(len, rows))), 255, np.uint8)
    for y, q in enumerate(rows):
        for x, c in enumerate(q):
            if KEY[c]: a[y, x] = IX[KEY[c]]
    return a
def walking(n):
    a = pad(WALK, 17)
    for hip, phase, paint in ((7, .5, "night"), (15, 0, "night"), (5, 0, "ink"), (14, .5, "ink")):
        t = 2 * np.pi * (n / 6 + phase); foot = hip + 3.2 * np.cos(t); lift = max(0, -np.sin(t)) * 2.4
        for y in range(10, 17):
            if y <= 16 - lift: x = int(round(hip + (foot - hip) * (y - 10) / 6)); a[y, x:x + 2] = IX[paint]
    return a
CURL = [["......ssssss......", "...sskkkkkkkkk.k.k", "..skkkkkkkkkkkkkkk", ".kkkkkkkkkkkkkkkkk", "kkkkkkkkkkkkrkkkkk", "kkkkkkkkkkkkrrkkk.", "kkkiiiiiiikkkkkkk.", ".kkkkkkkkkkkkkkk.."], ["..................", "....ssssssss...k.k", "..sskkkkkkkkkkkkkk", ".kkkkkkkkkkkkkkkkk", "kkkkkkkkkkkkrkkkkk", "kkkkkkkkkkkkrrkkk.", "kkkiiiiiiikkkkkkk.", ".kkkkkkkkkkkkkkk.."]]
cats |= {f"walk{n}": walking(n) for n in range(6)} | {f"curl{n}": pad(c, 8) for n, c in enumerate(CURL)}
# the washing; three positions in the wind each, the lower rows drift further
K |= {"m": "mist", "h": "haze", "t": "teal", "d": "deep", "a": "amber", "o": "coral", "p": "peri", "f": "peach", "u": "plum", "n": "night", "i": "indigo", "l": "mauve"}
CLOTH = {"johns": ["rrrrrrrrr", "rrrrwrrrr", "rrrrrrrrr", "rrrrwrrrr", "rrrrrrrrr", "rrrr.rrrr", "rrrr.rrrr", "rrr...rrr", "rrr...rrr", "rrr...rrr", "ww.....ww"],
    "sheet": ["wwwwwwwwwwwwwwwwww", *["wwwwwwmwwwwwwmwwww"] * 8, "wwwwwmmwwwwwmmwwww", "aaaaaaaaaaaaaaaaaa", "wwwwwmwwwwwwmwwwww"],
    "jumper": ["ttt.ttttt.ttt", "ttttttttttttt", "ttttttttttttt", "tttcctcctcctt", "dtttttttttttd", ".d.ttttttt.d.", "...ttttttt...", "...ttttttt...", "...ddddddd..."],
    "socks": ["aaa..ooo", "aaa..ooo", "aaa..ooo", "aaa..ooo", "aaaa.oooo", "caaa.wooo"]}
def blown(rows, lean):
    a = letters(rows); out = np.full((a.shape[0], a.shape[1] + 4), 255, np.uint8)
    for y, q in enumerate(a): k = 1 + round(lean * y / len(a) * 1.6); out[y, k:k + len(q)] = q
    return out
washing = {f"{k}{n}": blown(v, n) for k, v in CLOTH.items() for n in range(3)}
# the chimney sweep on his ladder, seen from behind the shoulder, and his round brush
SWEEP = ["...kkkk.....", "..kkkkkk....", "..nnnnnnn...", "..ffnnnn....", "..fffnnn....", "...ffnn.....", "..rrrrrr....", ".kkkkkkkk...", ".kkkkkkkkk..", ".kkkikkkkk..", ".kkkikkkkk..", "..kkkikkkk..", "..kkkkkkkk..", "..aakkkkka..", "..kkkkkkkk..", "..kkkkkkkk..", "..nnnkknnn..", "..nnn..nnn..", "..nnn..nnn..", ".nnn...nnn..", ".nnn...nnn..", ".kkkk..nnn..", ".......nnn..", "......kkkk.."]
things = {**cats, **washing, "sweep": letters(SWEEP), "brush": letters(["k.k.k.k.k", ".kkkkkkk.", "kkkknkkkk", ".kkkkkkk.", "k.k.k.k.k"])}
props, at = sheet({**things, "tramlet": letters(["..wwwwwwwwwwwwww..", ".rcrccrccrccrccrr.", ".rcrccrccrccrccrr.", ".rrrrrrrrrrrrrrrr.", "...kk........kk..."])})
write("roofs", {"far": z["far"][..., :3].astype(np.uint8), "near": z["near"][..., :3].astype(np.uint8), "props": props}, {"props": at, "smoke": info["smoke"], "pots": info["pots"], "fire": info["fire"], "deck": info["deck"], "cat": info["cat"], "walk": info["walk"]})

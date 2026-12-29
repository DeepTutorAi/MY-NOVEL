# A painter's box for the places of the town. Pictures are 560 x 307 paint numbers in three layers: the paint of a pixel, the paint
# it has while its lamp is lit, and which lamp circuit that is. See PLACES.md for circuits and coordinates; ../roof.py is a worked example.
import numpy as np, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); os.chdir(HERE)
from pal import *; from packer import write, sheet
W, H, NONE = 560, 307, 255
# what a paint becomes in warm lamp light, one step and two steps
WARM1 = dict(ink="night", night="plum", indigo="plum", slate="mauve", peri="mauve", haze="coral", mist="peach", white="cream", plum="mauve", mauve="coral", coral="peach", peach="cream", cream="cream", amber="cream", red="coral", deep="teal", teal="aqua", aqua="cream", pinkl="cream", pinkm="peach", pinkd="coral")
WARM2 = {k: WARM1.get(v, v) for k, v in WARM1.items()}
SHADE1 = dict(white="mist", mist="haze", haze="peri", peri="slate", slate="indigo", indigo="night", night="ink", ink="ink", cream="peach", peach="coral", coral="mauve", mauve="plum", plum="ink", amber="coral", red="mauve", aqua="teal", teal="deep", deep="night", pinkl="mist", pinkm="haze", pinkd="peri")
LETTER = {".": None, "k": "ink", "n": "night", "i": "indigo", "s": "slate", "e": "peri", "h": "haze", "g": "mist", "w": "white", "q": "aqua", "t": "teal", "d": "deep", "p": "plum", "m": "mauve", "o": "coral", "f": "peach", "c": "cream", "a": "amber", "r": "red"}
def letters(rows):
    """a small drawing written as rows of letters, one letter per pixel (see LETTER)"""
    return np.array([[NONE if LETTER[c] is None else IX[LETTER[c]] for c in r.ljust(max(map(len, rows)), ".")] for r in rows], np.uint8)
def table(d): t = np.arange(256, dtype=np.uint8); [t.__setitem__(IX[a], IX[b]) for a, b in d.items()]; return t
def checker(shape=(H, W), step=1): yy, xx = np.mgrid[:shape[0], :shape[1]]; return ((xx // step + yy // step) & 1) == 0
def wobble(n, seed, size=1.0, step=9):
    """a slow uneven line of n values around 0, for snow edges, ground and hills"""
    r = np.random.default_rng(seed); k = r.uniform(-1, 1, n // step + 3); x = np.arange(n) / step; i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f); return (k[i] * (1 - f) + k[i + 1] * f) * size
class Sheet:
    def __init__(s, w=W, h=H): s.w, s.h = w, h; s.b = np.full((h, w), NONE, np.uint8); s.g = s.b.copy(); s.i = np.zeros((h, w), np.uint8)
    def pack(s): return np.dstack([s.b, s.g, s.i])
    def put(s, mask, paint, lit=None, circuit=0):
        """paints every pixel of a mask (h x w of bool)"""
        s.b[mask] = NONE if paint is None else IX[paint]; s.g[mask] = NONE if lit is None else IX[lit]; s.i[mask] = circuit
    def px(s, x, y, c, lit=None, circuit=0):
        x, y = int(x), int(y)
        if 0 <= x < s.w and 0 <= y < s.h: s.b[y, x] = NONE if c is None else IX[c]; s.g[y, x] = NONE if lit is None else IX[lit]; s.i[y, x] = circuit
    def rect(s, x0, y0, x1, y1, c, lit=None, circuit=0):
        """from (x0, y0) up to but not including (x1, y1)"""
        x0, x1 = max(0, int(x0)), min(s.w, int(x1)); y0, y1 = max(0, int(y0)), min(s.h, int(y1))
        if x1 > x0 and y1 > y0: s.b[y0:y1, x0:x1] = NONE if c is None else IX[c]; s.g[y0:y1, x0:x1] = NONE if lit is None else IX[lit]; s.i[y0:y1, x0:x1] = circuit
    def line(s, x0, y0, x1, y1, c, thick=1):
        n = int(max(abs(x1 - x0), abs(y1 - y0), 1))
        for k in range(n + 1): x, y = round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n); s.rect(x, y, x + thick, y + thick, c)
    def poly(s, points):
        """mask of a filled polygon, for put()"""
        from PIL import Image, ImageDraw; im = Image.new("1", (s.w, s.h)); ImageDraw.Draw(im).polygon([(float(x), float(y)) for x, y in points], fill=1); return np.array(im)
    def disc(s, cx, cy, rx, ry=None):
        """mask of a filled ellipse"""
        ry = rx if ry is None else ry; yy, xx = np.mgrid[:s.h, :s.w]; return ((xx + .5 - cx) / rx) ** 2 + ((yy + .5 - cy) / ry) ** 2 <= 1
    def stamp(s, x, y, art, flip=False):
        a = art[:, ::-1] if flip else art
        for dy in range(a.shape[0]):
            for dx in range(a.shape[1]):
                if a[dy, dx] != NONE and 0 <= x + dx < s.w and 0 <= y + dy < s.h: s.b[y + dy, x + dx] = a[dy, dx]; s.g[y + dy, x + dx] = NONE; s.i[y + dy, x + dx] = 0
    def snow(s, x0, x1, y, deep=5, seed=1, rough=2.2, under="mist", top="white"):
        """a cap of snow whose upper edge lies about `deep` above row y and whose lower edge hangs unevenly over it; y may be a function of x"""
        f = y if callable(y) else lambda x: y; up = wobble(x1 - x0 + 1, seed, rough * .5, 13); lo = wobble(x1 - x0 + 1, seed + 50, rough, 6)
        for k, x in enumerate(range(int(x0), int(x1))): t, b = int(f(x) - deep - up[k]), int(f(x) + 1 + max(-1, lo[k])); s.rect(x, t, x + 1, b, top); s.px(x, b, under)
    def bricks(s, mask, wide=10, high=6, wall="mauve", joint="plum", picks=("coral", "red"), share=.14, seed=1, holes=.0):
        """courses of brick inside a mask; a few bricks in other paints; `holes` leaves some joints out so that the wall stays calm"""
        yy, xx = np.mgrid[:s.h, :s.w]; row = yy // high; off = (row % 2) * (wide // 2); col = (xx + off) // wide; r = np.random.default_rng(seed); lot = r.random((s.h // high + 2, s.w // wide + 3)); pick = r.integers(0, max(1, len(picks)), lot.shape); s.put(mask, wall); q = lot[row, col]
        for n, p in enumerate(picks): s.put(mask & (q < share) & (pick[row, col] == n), p)
        s.put(mask & ((yy % high == high - 1) | (((xx + off) % wide == 0) & (yy % high > 0))) & (r.random(lot.shape)[row, col] >= holes), joint)
    def planks(s, x0, y0, x1, y1, wall="mauve", joint="plum", wide=6, upright=True, light=None):
        s.rect(x0, y0, x1, y1, wall)
        for k in range(int(x0 if upright else y0), int(x1 if upright else y1), wide): s.rect(k, y0, k + 1, y1, joint) if upright else s.rect(x0, k, x1, k + 1, joint)
        if light: s.rect(x0, y0, x1, y0 + 1, light)
    def window(s, x, y, w, h, off="night", lit="cream", circuit=1, frame=None, cross=None):
        if frame: s.rect(x - 1, y - 1, x + w + 1, y + h + 1, frame)
        s.rect(x, y, x + w, y + h, off, lit, circuit)
        if cross: s.rect(x + w // 2, y, x + w // 2 + 1, y + h, cross); s.rect(x, y + h // 2, x + w, y + h // 2 + 1, cross)
    def fir(s, x, y, tall, dark="deep", light="teal", snow="white", trunk="plum", seed=1):
        """a fir standing on row y"""
        r = np.random.default_rng(seed); s.rect(x - 1, y - max(2, tall // 9), x + 2, y, trunk); base = y - max(1, tall // 10)
        for k in range(tall - tall // 10):
            t = k / tall; tier = (k % max(4, tall // 6)) / max(4, tall // 6); d = int((1 - t) * tall * .30 * (1 - .34 * tier))
            for q in range(-d, d + 1): s.px(x + q, base - k, snow if tier > .8 and q > -d * .5 and r.random() < .8 else light if q > d * .15 else dark)
    def lamp(s, x, y, tall=26, circuit=200, post="ink", cap="white"):
        """a street lamp standing on row y; returns the middle of its light, for a halo"""
        s.rect(x, y - tall, x + 2, y, post); s.rect(x - 1, y - 2, x + 3, y, post); s.rect(x - 2, y - tall - 6, x + 4, y - tall, post); s.rect(x - 1, y - tall - 5, x + 3, y - tall - 1, "mist", "cream", circuit); s.rect(x - 2, y - tall - 8, x + 4, y - tall - 6, cap); return [x + 1, y - tall - 3]
    def icicles(s, x0, x1, y, long=5, seed=1, share=.4, paint="mist", tip="aqua"):
        r = np.random.default_rng(seed)
        for x in range(int(x0), int(x1), 2):
            if r.random() < share: n = int(r.integers(1, long + 1)); s.rect(x, y, x + 1, y + n, paint); s.px(x, y + n, tip)
    def glow(s, mask, circuit, strong=None):
        """lamp light falling on what is already painted: inside the mask every paint gets a warm twin that shows while the circuit is on;
        `strong` is a smaller mask with two steps; the rim of the mask is checkered"""
        if strong is None: strong = np.zeros_like(mask)
        q = mask.copy()
        for _ in range(2): q = q & np.roll(q, 1, 0) & np.roll(q, -1, 0) & np.roll(q, 1, 1) & np.roll(q, -1, 1)
        rim = mask & ~q & checker(mask.shape); on = (q | rim) & (s.b != NONE) & (s.g == NONE); one, two = table(WARM1)[s.b], table(WARM2)[s.b]; s.g[on] = np.where(strong, two, one)[on]; s.i[on] = circuit
    def shade(s, mask):
        """one tone darker, for the shadow side of what is already painted"""
        on = mask & (s.b != NONE); s.b[on] = table(SHADE1)[s.b][on]

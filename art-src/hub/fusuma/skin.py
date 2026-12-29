# python skin.py: writes the interface of the painted rooms, src/styles/_shared/hub-themes/fusuma.css, from skin.css. The
# drawings are made here and go into the style sheet as small SVGs where skin.css names them: @name@.
import math, os, random, re
uri = lambda s: 'url("data:image/svg+xml,' + s.replace("%", "%25").replace("#", "%23").replace("<", "%3C").replace(">", "%3E").replace("url(%23f)", "url%28%23f%29") + '")'
n = lambda v: ("%.1f" % v).rstrip("0").rstrip(".")
svg = lambda w, h, body, extra="": uri(f"<svg xmlns='http://www.w3.org/2000/svg' width='{n(w)}' height='{n(h)}' viewBox='0 0 {n(w)} {n(h)}'{extra}>{body}</svg>")

# ---- silk: one weave and one colour for each story
def asanoha(c, g):
    a = 18; h = a * math.sqrt(3); lines = {}
    for j in range(-1, 3):
        for i in range(-1, 3):
            x, y = (i + (j % 2) / 2) * a, j * h / 2
            for tri in ([(x, y), (x + a, y), (x + a / 2, y + h / 2)], [(x, y), (x + a / 2, y + h / 2), (x - a / 2, y + h / 2)]):
                mid = (sum(p[0] for p in tri) / 3, sum(p[1] for p in tri) / 3)
                for p, q in [(mid, p) for p in tri] + [(tri[0], tri[1]), (tri[1], tri[2]), (tri[2], tri[0])]:
                    if max(p[0], q[0]) >= 0 and min(p[0], q[0]) <= a and max(p[1], q[1]) >= 0 and min(p[1], q[1]) <= h: lines[tuple(sorted((n(u), n(v)) for u, v in (p, q)))] = 1
    return svg(a, h, f"<path fill='{c}' d='M0 0h{a}v{n(h)}H0z'/><path d='{''.join(f'M{p[0]} {p[1]}L{q[0]} {q[1]}' for p, q in lines)}' stroke='{g}' stroke-width='.8'/>")
def seigaiha(c, g):
    r = 10; b = f"<path fill='{c}' d='M0 0h20v10H0z'/>"
    for cx, cy in [(10, 0), (0, 5), (20, 5), (10, 10), (0, 15), (20, 15)]: b += "".join(f"<circle cx='{cx}' cy='{cy}' r='{q}' fill='{c}' stroke='{g}' stroke-width='.8'/>" for q in (r, 7, 4))
    return svg(20, 10, b)
def shippo(c, g):
    s = 16; b = "".join(f"<circle cx='{x}' cy='{y}' r='{n(s / math.sqrt(2))}'/>" for x in (0, s) for y in (0, s)); b += f"<circle cx='8' cy='8' r='{n(s / math.sqrt(2))}' opacity='0'/>"
    return svg(s, s, f"<path fill='{c}' d='M0 0h16v16H0z'/><g fill='none' stroke='{g}' stroke-width='.9'>{b}</g><path fill='{g}' d='M8 6l2 2-2 2-2-2z'/>")
def kikko(c, g):
    r = 9; w = r * math.sqrt(3); h = r * 3; hexa = lambda cx, cy, q: "M" + "L".join(f"{n(cx + q * math.sin(k * math.pi / 3))} {n(cy + q * math.cos(k * math.pi / 3))}" for k in range(6)) + "Z"
    d = "".join(hexa(x, y, q) for x, y in [(0, 0), (w, 0), (w / 2, r * 1.5), (0, h), (w, h)] for q in (r, 4.6)); return svg(w, h, f"<path fill='{c}' d='M0 0h{n(w)}v{h}H0z'/><path d='{d}' fill='none' stroke='{g}' stroke-width='.8'/>")
def yagasuri(c, g):
    return svg(20, 30, f"<path fill='{c}' d='M0 0h20v30H0z'/><path fill='{g}' d='M0 5l5-5v16l-5 5zM10 5L5 0v16l5 5zM10 20l5-5v15h-1l-4 5zM20 20l-5-5v15h1l4 5zM10 -10l5-5v16l-5 5zM20 -10l-5-5v16l5 5z'/>")
SILK = {"lodge": asanoha("#25324f", "#8f9dbb"), "tsukinomi": shippo("#5b3460", "#c79bb6"), "sea": seigaiha("#0f4b50", "#6fb3a6"), "kusabi": yagasuri("#74191f", "#a9524a"), "hizumi": seigaiha("#3a3364", "#9a8fc9"), "ruin": kikko("#2c5168", "#8fbacb")}

# ---- crests, pressed in vermilion beside each title
def crest(body): return svg(48, 48, "<path fill='#a92b1d' d='M4 3.4l19-.9 21 1 .7 19.500-.8 21.300-20 .8-20.300-1L2.900 24z'/><g fill='none' stroke='#f3e4c6' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>" + body + "</g>")
ray = lambda k, a, b: f"M{n(24 + a * math.sin(k))} {n(24 - a * math.cos(k))}L{n(24 + b * math.sin(k))} {n(24 - b * math.cos(k))}"
arm = "".join(ray(k * math.pi / 3, 2, 14) + "".join(f"M{n(24 + 9 * math.sin(k * math.pi / 3))} {n(24 - 9 * math.cos(k * math.pi / 3))}L{n(24 + 12.6 * math.sin(k * math.pi / 3 + q))} {n(24 - 12.6 * math.cos(k * math.pi / 3 + q))}" for q in (-.32, .32)) for k in range(6))
CREST = {
  "lodge": crest(f"<path d='{arm}'/><circle cx='24' cy='24' r='17.500' stroke-width='1.500'/>"),
  "tsukinomi": crest("<circle cx='24' cy='24' r='17.500' stroke-width='1.500'/><path fill='#f3e4c6' stroke='none' d='M28 10a10.500 10.500 0 1 0 6 17 9 9 0 1 1-6-17z'/><path d='M9.500 33q3.600-3.600 7.200 0t7.200 0 7.200 0 7.200 0M14 38q2.500-2.500 5 0t5 0 5 0 5 0' stroke-width='1.700'/>"),
  "sea": crest("<circle cx='24' cy='24' r='17.500' stroke-width='1.500'/><path d='M7.500 19q4 7 8.250 0 4 7 8.250 0 4 7 8.250 0 4 7 8.250 0M10 14q3.500 5.500 7 0 3.500 5.500 7 0 3.500 5.500 7 0 3.500 5.500 7 0' stroke-width='1.800'/><path d='M24 27v5M17 26v3M31 26v3M24 36.500v.5' stroke-width='1.800'/>"),
  "kusabi": crest("<path d='M8 25L24 10l16 15M12.500 25L24 14.600 35.500 25'/><path d='M14 26v12M34 26v12M10 38h28M24 26l4.500 12h-9z' /><path fill='#f3e4c6' stroke='none' d='M24 25.500l3.800 11.500h-7.600z'/>"),
  "hizumi": crest("<circle cx='24' cy='24' r='17'/><circle cx='24' cy='24' r='5'/><path d='" + "".join(ray(k * math.pi / 4 + .2, 5, 17) for k in range(8)) + "'/><circle cx='24' cy='24' r='11' stroke-width='1.300' stroke-dasharray='7 4'/>"),
  "ruin": crest("<path d='M24 7l14.700 8.500v17L24 41 9.300 32.500v-17z'/><path d='M24 15l7.800 4.500v9L24 33l-7.800-4.500v-9zM24 7v8M38.700 15.500l-6.900 4M38.700 32.500l-6.900-4M24 41v-8M9.300 32.500l6.900-4M9.300 15.500l6.900 4' stroke-width='1.500'/><path fill='#f3e4c6' stroke='none' d='M24 20.500l3 3.500-3 3.500-3-3.500z'/>"),
}
petal = "M0 0C-5-3-5-9-1.300-10L0-8.700 1.300-10C5-9 5-3 0 0z"
bloom = lambda x, y, s, f, c="#c4566f": f"<g transform='translate({x} {y}) scale({s})' fill='{f}'>" + "".join(f"<path transform='rotate({k * 72})' d='{petal}'/>" for k in range(5)) + f"<circle r='1.500' fill='{c}'/></g>"
FAN = svg(16, 16, "<path fill='#b5301f' d='M8 14.500L.7 6.300a10.400 10.400 0 0 1 14.600 0z'/><path stroke='#f1cf82' stroke-width='.7' d='M8 14.500L3 4.500M8 14.500L5.800 3.500M8 14.500l2.200-11M8 14.500l5-10' /><path fill='none' stroke='#f1cf82' stroke-width='1' d='M.9 6.300a10.200 10.200 0 0 1 14.200 0'/><circle cx='8' cy='14.300' r='1.100' fill='#e9bf6a'/>")
CRANE = svg(36, 36, "<path fill='#f8f1e4' d='M18 19L3 6l10 17z'/><path fill='#c8372a' d='M18 19L33 5 23 23z'/><path fill='#e8dcc4' d='M13 23l5-4 5 4-5 9z'/><path fill='#d8c6a4' d='M18 19l5 4-5 9z'/><path fill='#fdf8ee' d='M13 23L4 29.500l1-5.500 6-3z'/><path fill='#a92b1d' d='M4 29.500L1 28l4-4z'/><path fill='#e3d4b6' d='M23 23l11-3-9 7z'/><path stroke='#8a6a42' stroke-width='.5' fill='none' d='M18 19v13M18 19L3 6M18 19L33 5'/>")
PETALS = svg(28, 18, "<path fill='#f7c8cf' stroke='#cf7f90' stroke-width='.4' transform='translate(8 16) rotate(62)' d='" + petal + "'/><path fill='#fbe3e4' stroke='#cf7f90' stroke-width='.4' transform='translate(17 17) rotate(-70)' d='" + petal + "'/><path fill='#f3b3be' stroke='#cf7f90' stroke-width='.4' transform='translate(22 17) rotate(38) scale(.8)' d='" + petal + "'/>")
random.seed(4)
fleck = "".join(f"M{random.randint(2, 236)} {int(150 - 146 * random.random() ** 2.3)}l{random.randint(1, 4)} {random.randint(-2, 2)} {random.randint(-1, 1)} {random.randint(1, 3)}-{random.randint(1, 3)} {random.randint(-1, 1)}z" for _ in range(48))
FLECK = svg(240, 152, f"<path fill='#c79636' opacity='.62' d='{fleck}'/>")
fibre = "".join((lambda x, y, a, l, k: f"M{x:.0f} {y:.0f}q{l * math.cos(a) / 2 - k * math.sin(a):.0f} {l * math.sin(a) / 2 + k * math.cos(a):.0f} {l * math.cos(a):.0f} {l * math.sin(a):.0f}")(random.uniform(30, 290), random.uniform(30, 290), random.uniform(0, 6.3), random.uniform(12, 46), random.uniform(-9, 9)) for _ in range(28))
WASHI = svg(320, 320, "<filter id='f' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.021 .026' numOctaves='5' stitchTiles='stitch' seed='6'/><feColorMatrix values='0 0 0 0 .45 0 0 0 0 .30 0 0 0 0 .14 0 0 0 .42 -.13'/></filter><path filter='url(#f)' d='M0 0h320v320H0z'/><path fill='none' stroke='#8a6636' stroke-width='.7' opacity='.17' d='" + fibre + "'/>")
CORD = svg(200, 40, "<path fill='none' stroke='#6d1a16' stroke-width='3.600' d='M34 40L100 7l66 33'/><path fill='none' stroke='#c4463a' stroke-width='1.200' stroke-dasharray='3 2.200' d='M34 39L100 6l66 33'/><circle cx='100' cy='7' r='4.200' fill='#e2b659' stroke='#6b4715'/><circle cx='100' cy='6' r='1.300' fill='#fff1c4'/>")
SEAL = svg(40, 40, "<path fill='#b02d1e' d='M3 2.600l17-.8 17.200 1 .7 16.500-.6 17.700-17.300.9-17-.9L2.200 20z'/><g fill='#f7e9cc' transform='translate(20 21)'>" + "".join(f"<path transform='rotate({k * 72}) translate(0 -1.500) scale(1.250)' d='{petal}'/>" for k in range(5)) + "</g><circle cx='20' cy='21' r='2.300' fill='#b02d1e'/>")
SWATCH = svg(72, 48, "<path fill='#b98a35' d='M0 0h72v48H0z'/><path fill='#d2a64e' d='M0 12h30v7H0zM40 22h32v6H40z'/><path fill='#17233f' d='M0 36q14-9 30-2t42-3v17H0z'/><path fill='none' stroke='#dcb35c' stroke-width='1' d='M0 40q14-8 30-2t42-3M0 44q14-8 30-2t42-3'/><path stroke='#17100c' stroke-width='2' d='M18 0v48M36 0v48M54 0v48'/>" + "".join(bloom(x, y, s, f) for x, y, s, f in [(60, 7, .62, "#fbdfe0"), (68, 14, .6, "#f3b9c3"), (52, 5, .5, "#f7ccd3"), (66, 24, .5, "#fbdfe0"), (6, 7, .55, "#fbdfe0"), (3, 16, .5, "#f3b9c3")]))

DRAWINGS = {"washi": WASHI, "fleck": FLECK, "seal": SEAL, "fan": FAN, "cord": CORD, "petals": PETALS, "crane": CRANE, "swatch": SWATCH, **{f"silk.{k}": v for k, v in SILK.items()}}
DRAWINGS["stories"] = "\n\n".join(f""":root[data-hub-theme="fusuma"] .novel-card-wrapper:is([data-novel-slug="{k}"], [data-upcoming-slug="{k}"]) {{
  --fu-silk: {SILK[k]};
  --fu-crest: {CREST[k]};
}}""" for k in SILK)

here = os.path.dirname(os.path.abspath(__file__))
css = re.sub(r"@([a-z.]+)@", lambda m: DRAWINGS[m[1]], open(os.path.join(here, "skin.css"), encoding="utf-8").read())
out = os.path.join(here, "../../../src/styles/_shared/hub-themes/fusuma.css")
open(out, "w", encoding="utf-8", newline="\n").write(css); print(len(css.encode()) // 1024, "KB")

# Writes fusuma.css: the interface of the painted-rooms theme. Stories are hanging scrolls, panels are paper,
# signs are indigo cloth. Patterns and crests are drawn here and go into the style sheet as small SVGs.
import math, random
uri = lambda s: 'url("data:image/svg+xml,' + s.replace("%", "%25").replace("#", "%23").replace("<", "%3C").replace(">", "%3E") + '")'
n = lambda v: ("%.1f" % v).rstrip("0").rstrip(".")
svg = lambda w, h, body, extra="": uri(f"<svg xmlns='http://www.w3.org/2000/svg' width='{n(w)}' height='{n(h)}' viewBox='0 0 {n(w)} {n(h)}'{extra}>{body}</svg>")

# ---- silk: one weave and one colour for each story
def asanoha(c, g):
    a = 18; h = a * math.sqrt(3); seg = []
    for j in range(-1, 3):
        for i in range(-1, 3):
            x, y = (i + (j % 2) / 2) * a, j * h / 2
            for tri in ([(x, y), (x + a, y), (x + a / 2, y + h / 2)], [(x, y), (x + a / 2, y + h / 2), (x - a / 2, y + h / 2)]):
                cx, cy = sum(p[0] for p in tri) / 3, sum(p[1] for p in tri) / 3
                seg += [f"M{n(cx)} {n(cy)}L{n(p[0])} {n(p[1])}" for p in tri]; seg.append(f"M{n(tri[0][0])} {n(tri[0][1])}L{n(tri[1][0])} {n(tri[1][1])}L{n(tri[2][0])} {n(tri[2][1])}Z")
    return svg(a, h, f"<path fill='{c}' d='M0 0h{a}v{n(h)}H0z'/><path d='{''.join(seg)}' fill='none' stroke='{g}' stroke-width='.8'/>")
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
fleck = "".join(f"<path transform='translate({random.randint(2, 236)} {int(150 - 146 * random.random() ** 2.3)}) rotate({random.randint(0, 90)})' d='M0 0h{n(random.uniform(1, 4.5))}l{n(random.uniform(-1, 1))} {n(random.uniform(1, 4))}h-{n(random.uniform(1, 3))}z'/>" for _ in range(74))
FLECK = svg(240, 152, f"<g fill='#c79636' opacity='.62'>{fleck}</g>")
fibre = "".join((lambda x, y, a, l, k: f"<path d='M{n(x)} {n(y)}q{n(l * math.cos(a) / 2 - k * math.sin(a))} {n(l * math.sin(a) / 2 + k * math.cos(a))} {n(l * math.cos(a))} {n(l * math.sin(a))}'/>")(random.uniform(30, 290), random.uniform(30, 290), random.uniform(0, 6.3), random.uniform(10, 46), random.uniform(-9, 9)) for _ in range(46))
WASHI = svg(320, 320, "<filter id='f' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.021 .026' numOctaves='5' stitchTiles='stitch' seed='6'/><feColorMatrix values='0 0 0 0 .45 0 0 0 0 .30 0 0 0 0 .14 0 0 0 .42 -.13'/></filter><path filter='url(#f)' d='M0 0h320v320H0z'/><g fill='none' stroke='#8a6636' stroke-width='.7' opacity='.17'>" + fibre + "</g>")
CORD = svg(200, 40, "<path fill='none' stroke='#6d1a16' stroke-width='3.600' d='M34 40L100 7l66 33'/><path fill='none' stroke='#c4463a' stroke-width='1.200' stroke-dasharray='3 2.200' d='M34 39L100 6l66 33'/><circle cx='100' cy='7' r='4.200' fill='#e2b659' stroke='#6b4715'/><circle cx='100' cy='6' r='1.300' fill='#fff1c4'/>")
SEAL = svg(40, 40, "<path fill='#b02d1e' d='M3 2.600l17-.8 17.200 1 .7 16.500-.6 17.700-17.300.9-17-.9L2.200 20z'/><g fill='#f7e9cc' transform='translate(20 21)'>" + "".join(f"<path transform='rotate({k * 72}) translate(0 -1.500) scale(1.250)' d='{petal}'/>" for k in range(5)) + "</g><circle cx='20' cy='21' r='2.300' fill='#b02d1e'/>")
SWATCH = svg(72, 48, "<path fill='#b98a35' d='M0 0h72v48H0z'/><path fill='#d2a64e' d='M0 12h30v7H0zM40 22h32v6H40z'/><path fill='#17233f' d='M0 36q14-9 30-2t42-3v17H0z'/><path fill='none' stroke='#dcb35c' stroke-width='1' d='M0 40q14-8 30-2t42-3M0 44q14-8 30-2t42-3'/><path stroke='#17100c' stroke-width='2' d='M18 0v48M36 0v48M54 0v48'/>" + "".join(bloom(x, y, s, f) for x, y, s, f in [(60, 7, .62, "#fbdfe0"), (68, 14, .6, "#f3b9c3"), (52, 5, .5, "#f7ccd3"), (66, 24, .5, "#fbdfe0"), (6, 7, .55, "#fbdfe0"), (3, 16, .5, "#f3b9c3")]))

T = ':root[data-hub-theme="fusuma"]'
per = lambda name: "\n".join(f'{T} .novel-card-wrapper:is([data-novel-slug="{k}"], [data-upcoming-slug="{k}"]) {{ --fu-silk: {SILK[k]}; --fu-crest: {CREST[k]}; }}' for k in SILK)
css = f'''/* Fusuma theme: four painted rooms behind gold sliding doors. Stories are hanging scrolls in silk mounts, panels
   are paper with ink on it, signs are indigo cloth, buttons are pressed in vermilion. Written by skin.py. */
{T},
.hub-page [data-hub-theme-preview="fusuma"] {{
  --hub-bg: #17100c; --hub-ink: #22150c; --hub-muted: #573d28; --hub-faint: #674c34; --hub-line: #6b471f38; --hub-line-strong: #6b471f80;
  --hub-panel: #eadcbd; --hub-panel-strong: #f0e4c9; --hub-accent: #a92b1d; --hub-accent-ink: #932315; --hub-accent-contrast: #fbf0d8;
  --hub-focus: #a92b1d; --hub-focus-halo-color: #fbf0d8;
  --modal-bg: #eadcbd; --modal-border: #6b471f59; --modal-field-bg: #f7eeda; --modal-danger: #932315;
  --modal-ornament: {SILK["kusabi"]} top / auto 12px repeat-x, linear-gradient(#c9973f, #c9973f) 0 12px / 100% 2px no-repeat;
  --fu-paper: {WASHI}, linear-gradient(178deg, #efe2c6, #e6d6b4);
  --fu-lacquer: linear-gradient(180deg, #3b2a22, #120b08 38%, #1c120d 62%, #070403);
}}

{T} {{
  color-scheme: light; --hub-link-hover: #932315; --hub-select-bg: #a92b1d; --hub-select-ink: #fbf0d8; --hub-pool: 0 0 0; --hub-pool-a: 0; --hub-pool-b: 0; --hub-hero-plate: none;
  --hub-hero-ink: #1d0f07; --hub-hero-muted: #38220f; --hub-title-font: "Shippori Mincho B1", var(--font-thai); --hub-title-weight: 600; --hub-title-style: normal; --hub-title-tracking: 0.01em; --hub-title-fill: linear-gradient(180deg, #2b170b, #120904); --hub-title-solid: #1d0f07; --hub-title-glow: drop-shadow(0 1px 0 #ffe9b080); --hub-text-shadow: none;
  --hub-side-bg: #eadcbd; --hub-side-border: #a92b1d; --hub-side-ornament: linear-gradient(90deg, #a92b1d 0 3px, transparent 3px), {FLECK} right bottom / 240px 152px no-repeat, var(--fu-paper);
  --card-radius: 2px; --card-body-bg: #e9dbbc; --card-border: #1a100b; --card-border-hover: #c9973f; --card-shadow: 0 26px 30px -18px #1d0f07b3, 0 3px 8px #1d0f0759; --card-shadow-hover: 0 34px 38px -18px #1d0f07bf, 0 0 0 2px #e6bd67; --card-lift: -4px; --card-media-bg: #2a1c12; --card-accent-share: 30%; --card-media-shade: linear-gradient(#0000, #0000); --card-progress-track: #2a1a10; --card-progress-fill: #a92b1d;
  --card-locked-filter: saturate(0.5) brightness(0.62) sepia(0.25); --card-locked-veil: linear-gradient(#17100c4d, #17100c4d); --card-upcoming-filter: saturate(0.8) brightness(0.86) sepia(0.12); --card-upcoming-veil: linear-gradient(#0000, #0000);
  --card-seal-ink: #fbf0d8; --card-seal-font: var(--font-thai); --card-seal-text: "ยังไม่คลี่ม้วนภาพ"; --card-continue-bg: #a92b1d; --card-continue-border: #7f1c11;
  --resume-bg: #eadcbd; --resume-border: #6b471f66; --resume-ink: #22150c; --resume-action-bg: linear-gradient(180deg, #b93626, #9a2517); --resume-action-border: #6f170d; --resume-action-ink: #fdf3dd; --resume-ornament: {FLECK} right 26px bottom / 240px 152px no-repeat, var(--fu-paper);
  --chip-bg: #d8b987; --chip-border: #5b3a1b; --chip-ink: #22150c; --chip-btn-border: #5b3a1b80; --chip-btn-hover: #fff4d259; --chip-avatar-ring: #a92b1d;
  --window-label-bg: #22335a; --window-label-ink: #f7eedb; --window-label-border: #16223f; --hit-label-bg: #22335a; --hit-label-ink: #f7eedb;
  --modal-overlay: #17100cc7; --modal-blur: 8px; --modal-radius: 3px; --modal-title-font: var(--font-thai);
  --footer-ink: #f3e6cc; --footer-line: #d9a94f8c; --footer-pool: 28 17 12; --footer-pool-a: 0;
}}

{per("")}

/* The sign on the beam, and the seal beside the title. */
{T} .hub-kicker {{ color: #f0dcb4; text-shadow: 0 1px 3px #000; }}
{T} .hub-title-group h1 {{ -webkit-text-stroke: 0.3px #1d0f07; }}
{T} .hub-title-group h1::after {{ display: inline-block; width: 38px; height: 38px; margin-left: 18px; content: ""; vertical-align: 14px; background: {SEAL} center / contain no-repeat; transform: rotate(3deg); }}

/* Name tag and theme button: cypress tags hung on the beam. */
{T} :is(.hub-profile-widget, .hub-theme-btn) {{ border-radius: 5px; background: linear-gradient(90deg, #a92b1d 0 4px, #6d1a16 4px 5px, transparent 5px), repeating-linear-gradient(1.5deg, #8a5c2a1f 0 1px, transparent 1px 5px, #8a5c2a17 5px 6px, transparent 6px 13px), linear-gradient(180deg, #e6cb9a, #cda973); box-shadow: inset 0 1px 0 #fff2cf99, inset 0 -2px 0 #8a5c2a66, 0 6px 12px -4px #000000b3; }}
{T} .hub-theme-btn:hover:not(:disabled) {{ border-color: #a92b1d; background: linear-gradient(90deg, #a92b1d 0 4px, #6d1a16 4px 5px, transparent 5px), linear-gradient(180deg, #f3dcb0, #dbb983); }}
{T} :is(.hub-profile-edit-btn, .hub-profile-settings-btn) {{ border-radius: 3px; }}
{T} .hub-theme-btn-glyph {{ border-color: transparent; border-radius: 0; box-shadow: none; background: {FAN} center / 16px 16px no-repeat; }}
{T} .hub-theme-btn-place {{ color: #4a321d; }}
{T} .hub-side-note {{ border-radius: 0 2px 2px 0; box-shadow: 0 10px 18px -8px #1d0f0799, inset 0 0 0 1px #6b471f40; color: #38220f; }}

/* Start panel and resume card: a handscroll laid open between its two rollers. */
{T} :is(.resume-card, .hub-start) {{ border-radius: 0; box-shadow: 0 16px 22px -12px #1d0f07a6, inset 0 3px 0 -1px #c9973f, inset 0 -3px 0 -1px #c9973f; }}
{T} :is(.resume-card, .hub-start)::before,
{T} :is(.resume-card, .hub-start)::after {{ position: absolute; top: -9px; bottom: -9px; left: -8px; width: 15px; border-radius: 4px; content: ""; background: linear-gradient(180deg, #d9a94f 0 3px, #6b471f 3px 5px, transparent 5px calc(100% - 5px), #6b471f calc(100% - 5px) calc(100% - 3px), #d9a94f calc(100% - 3px)), linear-gradient(90deg, #120a07, #6a4433 34%, #2a1810 62%, #0a0504); box-shadow: 3px 4px 7px #1d0f0780; }}
{T} :is(.resume-card, .hub-start)::after {{ right: -8px; left: auto; }}
{T} .hub-start-kicker {{ color: #932315; }}
{T} .hub-pick-btn {{ border-radius: 3px; box-shadow: inset 0 0 0 2px #fdf3dd2e, 0 4px 8px -3px #1d0f0799; }}
{T} .hub-pick-btn:hover:not(:disabled) {{ background: linear-gradient(180deg, #cb4432, #a92b1d); }}

/* Shelf heading and the label over the window: short indigo cloths with white letters. */
{T} .hub-library-head h2 {{ color: #f7eedb; }}
{T} .hub-library-head::before {{ position: absolute; top: 50%; left: -18px; z-index: -1; width: 9.1rem; height: 50px; content: ""; transform: translateY(-46%); background: linear-gradient(#0b1328, #0b1328) 0 0 / 100% 4px no-repeat, linear-gradient(90deg, transparent calc(33.3% - 1px), #0b1328 0 calc(33.3% + 1px), transparent 0 calc(66.6% - 1px), #0b1328 0 calc(66.6% + 1px), transparent 0) 0 100% / 100% 9px no-repeat, repeating-linear-gradient(90deg, #ffffff08 0 1px, transparent 1px 3px), linear-gradient(180deg, #2c4070, #1f2f55); box-shadow: 0 8px 12px -5px #1d0f0799; }}
{T} .hub-window-label {{ border-radius: 0; background: linear-gradient(#0b1328, #0b1328) 0 0 / 100% 3px no-repeat, linear-gradient(90deg, transparent calc(33.3% - 1px), #0b1328 0 calc(33.3% + 1px), transparent 0 calc(66.6% - 1px), #0b1328 0 calc(66.6% + 1px), transparent 0) 0 100% / 100% 7px no-repeat, linear-gradient(180deg, #2c4070, #1f2f55); box-shadow: 0 8px 12px -5px #1d0f0799; }}

/* A story: a hanging scroll. Cord and nail above, silk around the picture and the paper, roller below. */
{T} .novel-card-wrapper::after {{ position: absolute; bottom: calc(100% - 2px); left: 50%; width: 190px; height: 38px; content: ""; background: {CORD} center / 100% 100% no-repeat; transform: translateX(-50%); filter: drop-shadow(0 3px 2px #1d0f0766); pointer-events: none; }}
{T} .novel-card-wrapper::before {{ position: absolute; top: calc(100% - 5px); right: -13px; left: -13px; z-index: 1; height: 17px; content: ""; background: linear-gradient(180deg, #f6ead0, #cdb488 45%, #8d6f45) left / 11px 100% no-repeat, linear-gradient(180deg, #f6ead0, #cdb488 45%, #8d6f45) right / 11px 100% no-repeat, linear-gradient(90deg, #d9a94f, #d9a94f) 11px 1px / 3px calc(100% - 2px) no-repeat, linear-gradient(90deg, #d9a94f, #d9a94f) calc(100% - 11px) 1px / 3px calc(100% - 2px) no-repeat, var(--fu-lacquer) center / calc(100% - 22px) calc(100% - 2px) no-repeat; border-radius: 4px; box-shadow: 0 12px 14px -6px #1d0f0799; pointer-events: none; }}
{T} .novel-card {{ --card-accent-ink: color-mix(in srgb, var(--novel-accent) 8%, #6f2417); }}
{T} .novel-card::before {{ position: absolute; inset: 0; z-index: 2; padding: 24px 9px 15px; content: ""; background: linear-gradient(180deg, #4a3226, #160d09) top / 100% 6px no-repeat, linear-gradient(90deg, #00000059, transparent 5%, transparent 95%, #00000040), var(--fu-silk); -webkit-mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); pointer-events: none; }}
{T} .novel-card::after {{ position: absolute; inset: 24px 9px 15px; z-index: 2; content: ""; border: 2px solid; border-image: linear-gradient(160deg, #f3d88f, #b07f2f 40%, #e6bd67 70%, #8a5f20) 1; background: linear-gradient(100deg, #b07f2f, #f3d88f 45%, #b98a35) 0 calc(var(--hub-media-h) - 26px) / 100% 6px no-repeat; box-shadow: inset 0 2px 5px #1d0f0766; pointer-events: none; }}
{T} .novel-card-body {{ background: {FLECK} right 11px bottom 17px / 240px 152px no-repeat, var(--fu-paper); }}
{T} .novel-card-media img {{ filter: sepia(0.08) saturate(0.95); }}
{T} .novel-card-footer {{ color: color-mix(in srgb, var(--novel-accent) 10%, #7a2013); }}
{T} .novel-card.is-disabled .novel-card-title {{ color: #22150c; }}

/* The story's crest, pressed on the paper. */
{T} .novel-card-body::before {{ position: absolute; top: 20px; right: 24px; width: 46px; height: 46px; content: ""; background: var(--fu-crest) center / contain no-repeat; transform: rotate(-2deg); opacity: 0.94; }}
{T} .novel-card-wrapper[data-card-finished] .novel-card-body::before {{ width: auto; height: auto; padding: 6px 10px; border: 2px solid #a92b1d; border-radius: 3px; content: "อ่านจบแล้ว" / ""; background: #a92b1d14; color: #932315; font-size: 0.82rem; line-height: 1.3; transform: rotate(-5deg); }}
{T} .novel-card-wrapper[data-chosen] .novel-card-body::after {{ position: absolute; top: -48px; right: 24px; z-index: 3; padding: 5px 12px; border-radius: 2px; content: "ลองเรื่องนี้" / ""; background: linear-gradient(180deg, #2c4070, #1f2f55); color: #f7eedb; font-size: 0.8rem; line-height: 1.4; }}

/* Not open yet: a reed blind let down over the picture, tied with two red cords. */
{T} .novel-card.is-upcoming .novel-card-media::before {{ position: absolute; inset: 0 0 50%; z-index: 1; content: ""; background: linear-gradient(90deg, #a92b1d, #7f1c11) 24% 0 / 5px 100% no-repeat, linear-gradient(90deg, #a92b1d, #7f1c11) 76% 0 / 5px 100% no-repeat, linear-gradient(180deg, transparent calc(100% - 12px), #6b471f calc(100% - 12px) calc(100% - 10px), #c79a55 0 calc(100% - 3px), #4a2f14 0), repeating-linear-gradient(180deg, #d3ae6ce0 0 3px, #8a622ce0 3px 4px, #2a1a0c4d 4px 6px); box-shadow: 0 10px 14px -4px #00000099; }}
{T} .novel-card .upcoming-seal {{ z-index: 3; color: #fbf0d8; font-size: 0; letter-spacing: 0; text-transform: none; text-shadow: none; }}
{T} .novel-card .upcoming-seal::before {{ width: auto; height: auto; padding: 5px 14px; border-radius: 2px; content: var(--card-seal-text) / ""; background: #a92b1d; box-shadow: inset 0 0 0 2px #fdf3dd33, 0 5px 9px -2px #000000a6; font-size: 0.86rem; line-height: 1.4; }}
{T} .novel-card .upcoming-seal::after {{ content: none; }}
{T} .novel-card.is-disabled .novel-card-media::before {{ position: absolute; inset: 0; z-index: 1; content: ""; background: linear-gradient(90deg, #17100c, #17100c) center / 5px 100% no-repeat, repeating-linear-gradient(90deg, #4a321d 0 2px, transparent 2px 58px), repeating-linear-gradient(180deg, #4a321d 0 2px, transparent 2px 48px), linear-gradient(180deg, #f1e3c4d9, #dcc79bd9); }}

/* How far the reader is: a red cord along the lower edge of the picture. */
{T} .novel-card-progress {{ z-index: 3; }}
{T} .novel-card-progress span {{ background: repeating-linear-gradient(115deg, #c4463a 0 4px, #7f1c11 4px 6px); box-shadow: none; }}
{T} .novel-card-continue {{ --card-continue-bg: linear-gradient(180deg, #b93626, #9a2517); --card-continue-border: #6f170d; border-radius: 3px; background: var(--card-continue-bg); border-color: var(--card-continue-border); color: #fdf3dd; box-shadow: 0 4px 8px -3px #1d0f0799; }}
{T} .novel-card-continue:is(:hover, :focus-visible) {{ border-color: #6f170d; background: #c23b2a; }}

/* Small company: fallen petals on a scroll's top, and a folded crane that shows the way. */
{T} .hub-perch {{ background: {PETALS} center bottom / 28px 18px no-repeat; }}
{T} .hub-guide-body {{ border-radius: 0; background: {CRANE} center / 36px 36px no-repeat; filter: drop-shadow(0 4px 3px #1d0f0773); }}

/* Footer: the veranda's boards. */
{T} .hub-footer-row {{ border-top-color: transparent; }}
{T} .hub-footer-row::before {{ inset: -74px -100vw -28px; background: linear-gradient(180deg, #d9a94f8c 0 2px, #00000080 2px 7px, transparent 7px), repeating-linear-gradient(90deg, #00000059 0 2px, transparent 2px 190px), repeating-linear-gradient(1deg, #ffffff06 0 1px, transparent 1px 7px), linear-gradient(180deg, #4a2c1c, #25140c); }}
{T} .hub-footer-next {{ color: #f3e6cc; }}
{T} .hub-footer-next-link {{ color: #fbf0d8; text-decoration-color: #d9a94f; }}
{T} .hub-footer-picker {{ border-radius: 3px; color: #f3e6cc; }}

.hub-theme-swatch[data-swatch="fusuma"] {{ background: {SWATCH} center / 72px 48px no-repeat; }}
'''
open("fusuma.css", "w", encoding="utf-8", newline="\n").write(css); print(len(css.encode()) // 1024, "KB")

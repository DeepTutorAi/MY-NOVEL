# Source of the hub's live backgrounds

The scripts that make the pictures in `public/assets/hub/voyage/`, and the draft of a theme that is not in the site. The site and its
build use nothing from here. Every picture is computed: no photographs, no downloaded material.

| Folder | What it makes | Needs |
|---|---|---|
| `canal/` | the firefly canal: trees, houses, boats, lilies | Blender |
| `library/` | the night library (theme `pages-stars`) | Python, Blender |
| `constellation/` | the night sky behind the silk of light | Python |
| `skyglass/` | clouds, buildings and trees around the glass lift | Blender, with `canal/kit.py` |
| `mothlight/` | the moonlit garden, the moth's wings, the moon | Python, Blender |
| `xmas/` | the December town, and the theme's style sheet | Python; the people and two places also Blender, with `library/lib.py` |
| `fusuma/` | draft: four rooms of painted gold doors, not in the site | Python, Chrome |

How the scenes use these pictures is in `src/plan/hub/voyage-spec.md`. How to draw a new place of the town is in
[`xmas/PLACES.md`](xmas/PLACES.md).

## Setting up

- `pnpm install` in the repository; sharp, puppeteer and esbuild come from there
- Google Chrome
- Python with `pip install numpy scipy pillow`
- Blender 5.3 for the Blender scripts. They render on an NVIDIA card (OptiX), the people and the bridge of the town on the processor.
  `blender.sh` finds Blender in its usual place on Windows or on the PATH; otherwise set `BLENDER` to the program.
- ffmpeg on the PATH, only for films
- on Windows, Git Bash for the lines that start with `bash`

The shipped pictures were made with Python 3.14, numpy 2.4, scipy 1.18, Pillow 12.2 and Blender 5.3.0. Other versions can give files
that differ in a few bytes and look the same.

## Running

Run every command from the folder of its theme. The scripts leave their work in folders that git ignores (`wip`, `out`, `raw`, `plates`,
`pack`, `tex`, `peek`, `shots`); the last step of a theme writes into `public/assets/hub/voyage/`, so `git diff` shows what changed.
Blender renders are not kept here because of their size. Two numbers after a name are the size of the picture and the samples per pixel
that the shipped files were made with; small numbers give a quick look.

### canal

    bash ../blender.sh tree.py lamphu-a 1200 48          also lamphu-b, lamphu-c
    bash ../blender.sh house.py house-a 1080 48          also house-b
    bash ../blender.sh flora.py nipa-a 720 48            also nipa-b 640 48, branch-near 800 48, far-bank 300 40
    bash ../blender.sh barge.py barge 520 48             also barge-b
    bash ../blender.sh lily.py lily 420 32               also bloom 520 32
    bash ../blender.sh bow.py 900 64
    node pack.cjs lamphu-a house-a                       names the plates to pack; the others stay as they are

### library

    python tex.py && python medal9.py                    the pictures on books, windows and medallions
    bash ../blender.sh bake.py dome                      then ledge,vol0,vol1,vol2,vol3   table   floor,front   far1,far2
    bash ../blender.sh gutter.py cells,cornice,ladder,lantern
    bash ../blender.sh gutter.py window0,window1,window2,sconce,stick,pile0,pile1,flyers
    python pack.py && node avif.cjs
    python peek.py dome                                  one layer, lit, as wip/p-dome.jpg

### constellation

    python sky.py sky.png && node avif.cjs

### skyglass

    bash ../blender.sh bl/air.py plain 2048 20           also tall-a 1000 26, tall-b 860 26, roll-a 1536 24, roll-b 1536 24, veil 1536 24
    bash ../blender.sh bl/props.py bridge 2048 28        also glasshouse 1024 40, tree-a 256 40, tree-b 256 40, hizumi 440 40, ruin 440 40,
                                                         capsule 384 32
    python pack_banks.py plain tall-a tall-b roll-a roll-b veil
    python pack_props.py bridge glasshouse tree-a tree-b hizumi ruin capsule
    node export.cjs
    node poster.mjs                                      the still first picture, from the running site (`pnpm dev`)

### mothlight

The two numbers scale the picture and the samples.

    python wings.py                                      first: the garden's things carry the wings
    bash ../blender.sh plants.py datura-a,datura-b 1 .8  also tree-a,tree-b .8 .5   fern-a,fern-b,umbel,hydrangea,shrub-a,shrub-b .8 .6
    bash ../blender.sh props.py bough,rosearch .9 .6     also post,gateleaf .8 .6   lantern 1 .7   bracket 1 1
    bash ../blender.sh live.py pier,cocoon,pavilion,drift-shut,drift-open .9 .5
    bash ../blender.sh live.py grass-a,grass-b,hollow,wisteria .8 .5     and farwood 1 .6
    python silk.py                                       the light in the cocoon; after a new render of it, delete wip/raw-cocoon* first
    python small.py && python pack.py && node avif.cjs   plan.json says which plate lies on which sheet
    python peek.py peek/look.jpg 500 tree-a,tree-b       plates in moonlight and in lantern light

### xmas

See [`xmas/PLACES.md`](xmas/PLACES.md). In short:

    python skyart.py && python town.py && python common.py
    python places/harbour.py                             any place by its name
    node look.mjs still harbour 07:00,12:00,17:50,22:30  the real engine at these hours, in shots/

### fusuma

    python skin.py                                       the interface, as fusuma.css
    node paint.mjs                                       the painted walls, in tex/
    node view.mjs a                                      pictures at the top, the middle and the end of the page, in shots/
    node film.mjs a                                      a film of one scroll through the page

`view.mjs` and `film.mjs` lay the draft over the built site, so run `pnpm build` first. Still to do before it could become a theme: the room
shader takes about seven seconds to compile, the walls are large PNG files, and the phone picture, the picture for reduced motion, the
answers to the mouse and the theme's own key in the picker are missing.

## First pictures

`firefly-poster`, `library-poster` and `garden-poster` are screenshots of the live scene without the interface, made by hand the way
`skyglass/poster.mjs` does it.

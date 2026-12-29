# The December town: how its places are made

Theme `xmas`, "เมืองเล็กปลายธันวา". What the theme does and how the engine works is in section 10 of
`src/plan/hub/voyage-spec.md`. This page is about the pictures: how they should look, and what a new place needs.
Run every command below from this folder.

## Look

- Flat fills, few paints per place (about ten do most of the work), big whole pixels, hard edges. Looks drawn by hand.
- No smooth gradients, no blur, no realistic shading. Tone steps are few; where a soft step is needed, use a small checker or
  short dashes, sparingly. No noise that sparkles.
- Depth comes from tone: far things pale and blue, near things dark and plum. Every place has one clear subject, a quiet area
  for the page title (upper left), and large calm shapes.
- Snow lies on things: caps on roofs, sills, posts, branches, with an uneven lower edge.
- Motion is small and slow. A few things move, most stand still.
- People keep their dignity. The old man is poor, warm and content; never a joke, never miserable.
- No text in the pictures, no real brands, no Thai festival items, no copied characters.

## Paints

`pal.py` holds the only colours (26 names -> hex, as seen at night). Pictures store paint numbers, not colours; the engine swaps
the whole palette through the day, so a picture painted once is right at every hour. Choose a paint by its meaning:

- `ink night indigo slate peri haze mist white`: dark to light shade and distance; `white` is snow in the light, `mist` and
  `haze` are snow in shade
- `plum mauve coral peach cream`: warm walls, wood and skin
- `red amber teal aqua deep`: small bright things
- `sky1..sky4`: only sky, from top to horizon
- `pinkl pinkm pinkd`: only clouds and their light

Never give a person a top in `coral`, `peach` or `cream`: these are the tones of skin, and the figure looks undressed.

## People

The same clothes everywhere, so that a reader knows them again from place to place. The sizes and clothes are the table at the
top of `people/figures.py`; the poses of each person are in `OWN` further down in that file.

| Name | Who | Look |
|---|---|---|
| grandpa | the old man under the bridge | red cap with white trim, white beard, teal coat with an amber patch, plum trousers |
| dog | his dog | fox-coloured, red scarf |
| driver | drives the tram; visits the fire after the last one | long indigo coat with amber buttons, peaked cap, mauve scarf, moustache |
| baker | bakes from three in the morning | white hat and apron, red shirt, plum skirt |
| writer | writes at night in a rented room | messy ink hair, round glasses, teal sweater, slate trousers |
| girl | works the night shift | bob hair, pink coat, long amber scarf, red umbrella |
| kid | builds the snowman, rides the sled | aqua bobble hat, red jacket, indigo trousers, amber mittens |
| sweeper | clears the snow at dawn | peri beanie, amber vest over slate clothes, broom |
| fisher | leaves before light, comes back at dusk | amber oilskin coat and hat, short white beard, deep boots |
| lamplighter | lights the street lamps one by one at dusk | plum long coat, tall ink hat, coral scarf, long pole with a small flame |
| singer1..3 | carol singers | red, teal and cream capes, small open books |
| skater1, skater2 | on the pond | red sweater and white hat; peri sweater and red scarf |
| p1..p4, tot | passers-by | mauve coat and hat with a bag; teal coat with an umbrella; slate coat with presents; mother in an amber coat with a small child in aqua |
| cat | belongs to nobody | black, red collar |
| gull, pigeon | | mist and white; slate and haze |

## Making the pictures

Everything that is painted by code, which is fourteen of the sixteen places, needs only Python:

    python skyart.py                  the clouds                        -> wip/clouds.npy
    python town.py                    the town across the river         -> wip/town.npz, tex/town.json
    python common.py                  clouds and people                 -> common.bin
    python places/<key>.py            one place                         -> <key>.bin
    node look.mjs stills <key,key>    the pictures for phones           -> stills/<key>-<part of the day>.png

The people, the bridge and the quay are posed or modelled in Blender first. `people/people.npy` and `people/people.json` are the
finished sheet and are kept here, so the other places do not need these steps:

    bash ../blender.sh people/sheet.py render               all poses, or a few pages: render m0 s0
    python people/sheet.py paint                            -> people/people.npy, people/people.json
    python people/check.py                                  is every pose there and standing right?
    python pictures.py                                      the drawings that lie on things under the bridge
    bash ../blender.sh bridge.py 256                        the hollow under the bridge, one light at a time; or some parts: 256 shell,cart
    bash ../blender.sh places/quay_people.py render walkers    whoever walks past the arch
    bash ../blender.sh places/quay_people.py render crowd      the town seen from behind at the turn of the year
    python places/bridge.py
    python places/quay.py

The shipped `bridge.bin` was packed before the last change to `places/bridge.py`: made again, it differs in the tone of the coat's patch
while the old man wakes up (540 pixels, one step).

The clothes of the interface (title, snow caps, icons) are drawn in `skin/art.py`; `python skin/build.py` puts them into
`skin/xmas.src.css` and writes `src/styles/_shared/hub-themes/xmas.css`. Edit the source here, not the result.

## A new place

A place is two files:

- `places/<key>.py` paints the pictures with `kit.py` and packs them with `write("<key>", pictures, data)`. `roof.py` with
  `places/roofs.py` and any of the others show how. Use Blender only where it clearly pays.
- `src/scripts/hub/voyage/town/places/<key>.ts` exports `place: PlaceModule` and moves everything that moves. The whole drawing
  interface is `src/scripts/hub/voyage/town/types.ts`; who is where and which lamps burn is in `town-core.ts`.

Then follow section 10.4 of the specification to put it on the tour.

See it with the real engine; the tool loads the module directly, even before it is on the tour:

    node look.mjs still <key> 06:20,08:30,12:00,16:50,17:50,20:00,22:30,00:40
    node look.mjs film <key> 20:00 10

`still` writes one PNG per moment and all of them on one sheet, `shots/<key>.png`. Times can carry a date: `31T23:59:58`, `01T00:03`,
`25T00:40`; without one it is 26 December 2026. The other modes are listed at the top of `look.mjs`. Films need ffmpeg.

### Picture space

- Every picture is 560 wide and 307 high. In a window of 1536 x 730 CSS pixels the reader sees columns 88-472 and rows 73-256; larger
  windows show more on every side, so paint the whole plate, but compose for that window. The camera sways a few pixels, so nothing
  may end at its edge.
- The page's title stands at columns 140-265, rows 82-130, and two small buttons at columns 285-415, rows 84-100. Keep those areas calm
  (sky, plain wall, shade). The subject and the people belong between rows 120 and 250.
- Planes go from far to near, each with a `depth` (0.4 far, 1 middle, 1.2 near, 1.8 right before the eye). At most seven besides the sky.
  Things that must pass behind something need a plane of their own in between; two planes may share one depth.
- A pixel has a paint, optionally a second paint that shows while its lamp circuit is on, and the number of that circuit.
- A picture wider than 560 repeats sideways and can be scrolled with `s.scroll`.

### Lamp circuits

0 always; 1-180 homes (each number is one room with its own habits: give every window its own); 181-199 people who stay up late; 200 street
lamps; 201 fairy lights, steady; 202 shops and stalls; 203 the bakery; 204 church and clock; 205 the big tree; 206 lighthouse; 207 the
writer's lamp; 208 the cabin on the hill; 209 the manor; 210 tram interior; 211-219 the place's own, switched with `s.local(0..8, on)`;
220-229 street lamps the lamplighter lights one after another at dusk (number them in the order he passes; `s.lampRound()` tells how far
he is); 240-247 slowly twinkling bulbs; 250-253 coloured bulbs, one group dark at a time; 254 flicker.

Lamp light on surfaces: `sheet.glow(mask, circuit, strong)` gives everything already painted inside a mask a warm twin that shows only
while the circuit is on. Light pools under lamps, warm windowsills and doorways are what make the nights: use them generously and in
clear shapes. By day the same place must look good with every lamp off.

### Time

The engine applies the palette of the hour: dawn, bright day, low gold sun, rose dusk, blue night, deep night. Never paint a time of day.
Snow must read as snow by day as well (white with blue shade), and the walls must not all be the same blue: use the warm paints for some
of them so that the day has colour. What people do changes with the hours; so should small things: shutters, smoke, bread on the sill,
washing, footprints that appear (local circuits: a pixel whose base is snow and whose lit paint is a footprint), birds by day, a cat at night.

### Motion

`live(s)` is called fifteen times a second and must be a pure function of `s.t`, `s.m` and what `s` tells it: no stored state, no
`Math.random`, no `Date`. `s.beat(seconds, seed)` splits time into stretches with a random number each: use it for everything that happens
now and then. Most things rest most of the time. Figures: `s.figure(plane, who, pose, x, y, { size, flip, shift, shade })`, where x, y is
the ground under them; `s.stroll` sends passers-by across.

`s.here("grandpa")` gives what a person of the town is doing in the place now (the plans in `town-core.ts` list every act that can come up:
handle each of them, and the dog wherever the old man is). During the first and last minute or so of a stay let people walk in or out
instead of appearing (`post.from`, `post.to` against `s.m.hour`). `s.fireworks` belongs in every place with open sky, `s.snow` and
`s.specks` wherever snow can fall, never indoors.

### Before it is done

Ask of every moment: is there one clear subject; do the big shapes read at a glance; is it obvious what each thing is; do near things
stand out from far ones by tone; is there colour by day and glow by night; is any area noisy, empty or muddled; does anything float,
overlap wrongly or end in mid-air? Look at the full-size pictures, not only the sheet, and at people and doors enlarged. Then watch ten
seconds of film.

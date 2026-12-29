# Hub voyages: living scenes behind the home page

New desktop backgrounds for the hub, one for each theme. Sections 1 to 5 describe the canal (`firefly`) and the
parts all scenes share, 6 the library (`pages-stars`), 7 the glass lift (`skyglass`), 8 the silk of light
(`constellation`), 9 the garden walk (`mothlight`), 10 the December town (`xmas`), 11 the painted rooms (`fusuma`). The author's decisions, all of 2026-12-22:

- **Only the background changes.** The home page keeps its old interface and layout exactly: top bar,
  hero, start panel, shelf, cards, scene windows, footer, theme picker. Two trials with their own
  layout (full-screen paintings at every story; a large title over the canal) were set aside.
- Everything a reader could play with in the drawn scene also works on the new one.
- The picture at the top of the page (pier, left crowns, house on the right) is approved; keep it.
- **The page's empty strips are places in the picture.** The old library scene never felt empty because
  every strip between the sections held something. The canal does the same: see section 2.1.
- **Readers choose.** The theme picker offers v1 (the drawn scene) and v2 (the live scene) in the row of every
  theme that has both (`hasV2` in `src/data/hub/themes.ts`); v2 is the default on wide screens.
- **No text explains how to play.** The picker's "try this" lines and the labels that appeared over the
  scene buttons are gone in every theme; the buttons keep their names for screen readers.
- The 2.5D technique may be used for parts of the story pages. That is a later discussion.

"No raster art in backgrounds" of `theme-overhaul-spec.md` does not bind these scenes. Everything else
there holds. Phones, tablets and small windows keep the drawn scene (`CANAL_QUERY`).

## 1. The picture

The reader sits in a wooden sampan drifting down a canal at night, eyes about one metre above the
water. Lamphu trees lean over both banks and thousands of fireflies flash in them, first scattered,
then together. Stilt houses come out of the mist on either bank as the reader scrolls past the cards.

The test for every frame: stop it anywhere and it could hang on a wall. That means one clear subject,
a readable light source, three planes of depth, and large quiet areas.

- **Light, in order of strength:** the moon behind the trees (cool rim, high left), warm practical
  light (boat lantern, house windows), the living light of the fireflies. Nothing is lit by "ambient".
- **Palette:** ink indigo `#070d1c`, deep teal `#0d2a36`, mist `#6f8ea3` at low strength, lantern
  `#ffb765`, firefly `#d8f570` fading to `#7fe08a`. The page stays dark; only light sources are bright.
- **Depth:** every plate fades into mist with distance. No plate may read as a flat black cut-out:
  shape comes from rim light, translucency and haze.
- **Motion:** one leading motion per view. While the reader is still, only water, mist, flashes and
  a slow bob move. No camera shake.
- No Thai festival imagery. No people.

## 2. The journey

`src/scripts/hub/voyage/journey-core.ts`: the boat runs the same share of the canal as the reader has
scrolled of the page, at an even pace, from the pier to the open water.

- `MARKS` are the houses' banks, `LEG_M` the metres between two marks.
- The trees in sight of the pier do not depend on the number of marks (`DRAWS` in `canal-core.ts`).
- The canvas trails scrolling by up to a frame, so nothing in the scene may look attached to a page
  element.

### 2.1 What stands in the scene windows

Sizes are checked on the author's own screen (1536 x 730 CSS px at ratio 1.25) and at 1920 x 1080.

| Window | Picture | How it gets there |
|---|---|---|
| `stage`, under the start panel | the lit house, firefly crowns, the boat's lantern | on a short window the eye looks up until the waterline crosses the window (`pierLift`, `liftFor`) |
| `mid`, "stories on their way" | two covered boats, one per coming story, on their way here | `BARGES` lie past the last house; the eye looks down a little so they float along the lower edge (`bargeLift`) |
| `ground`, behind the footer | a bed of night lilies that open as the boat arrives | `LILIES_AT_THE_END`; a few smaller beds lie along the way |

- The boats give way as the reader scrolls on, one to each side, and pass in the page's gutters.
- A boat shares the lamp slots of the houses (`uHouses`, eight in all), placed anew every frame.
- The lily bed is one plate laid flat on the water, rendered from twelve degrees; flowers are upright
  cards that start narrow and widen as they open.

## 3. Scene (GPU)

WebGL2, one context, no library. World units are metres: x right, y up, water at y = 0, the boat
travels towards -z.

- **Plates** are Blender renders of single objects, placed as upright cards at real depths. Each
  texture stores light, not colour: R = moonlight, G = warm light from the water side, B = light from
  within (firefly glow through leaves; for houses, lit window glass), A = coverage. The shader tints
  and mixes the three, so one plate serves any hour, weather or accent.
  Files: `public/assets/hub/voyage/firefly/*.avif` with `plates.json` (section 5), rendered and packed by the
  scripts in `art-src/hub/canal/`.
- **Water** mirrors the scene through a half-resolution mirrored pass, broken by moving normals,
  darker towards the viewer, with lantern and moon glitter.
- **Mist** is depth fog plus slow noise sheets low over the water; it hides the far end of the canal.
- **Fireflies** are instanced points placed on the plates' canopy points; the flash timing reuses the
  existing synchrony model (`firefly-sync.ts`). They light the leaves (B channel) and the water.
- **Finish:** gentle bloom from bright sources only, filmic tone curve, dithering against banding.
- **Reuse** `world-core.ts` (clock, weather, events), the bus and `Output`. Honour `hub:motion`,
  `hub:modal`, tab visibility and `?hour= ?weather= ?event= ?seed=`; add `?journey=<position>` for
  screenshots. Report `hub:scene` ready, still or failed as the kit does.
- **Tiers:** full; light (lower resolution, fewer lights, no bloom); poster (a still image), which the
  canal shows for reduced motion. The governor must judge by frame interval, since draw time on the main
  thread does not include the GPU.
- **Failure:** without WebGL2, with a broken shader or missing plates, after a lost context or when even the
  light tier is too slow, the drawn scene (v1) takes over (4.1).
- **Budgets:** 45 KB gzip of script, 1.5 MB of images, 120 MB of textures; idle main thread at most
  45 ms/s; p95 frame interval at most 20 ms at 60 Hz on integrated graphics.

## 4. With the page

`canal-play.ts` ties the scene to the page through the kit's bus and output channel.

| Reader | Canal |
|---|---|
| looks at a card | fireflies settle on its frame, its lamp brightens, its colour enters mist and windows |
| looks at a card of a coming story | its boat burns brighter in the story's colour, the other one dims, the houses stay warm |
| presses a card | the fireflies take off |
| picks a story at random | the whole bank flashes, then fireflies settle on the chosen card |
| stage window, tap | the nearest trees answer, one after the other |
| stage window, arrows | the paddle: the boat slides and turns, rings on the water |
| middle window, steady taps | the fireflies take the rhythm; after eight beats the whole bank does |
| open water or sky, click | rings, and the trees around answer; lilies near the touch open and their hearts glow |

- Words without a panel (title, tagline, shelf heading) meet AA: the live scene caps bright things
  behind them (`uWords`), the still picture has its own shade (`FireflyBackground.astro`).
- Pausing on the page freezes the frame on screen. Reduced motion, a pause stored from an earlier visit,
  missing WebGL2 and failures show the still picture (the pier). The window
  buttons then have nothing to move.
- Left out on the canal: the stilts and strips of water that the theme draws under its cards.

### 4.1 v1 and v2

`html[data-hub-v1]` lists the themes the reader keeps on v1 (stored as `piichan-novels:hub-v1`). The head
bridge sets it before the first paint and carries it over soft navigation, the picker changes it, and
each theme's background component reads it in CSS and `two-versions.ts` when it picks the scene to load.
Choosing a version also chooses its theme. A theme that gains a second scene needs `hasV2: true`, a call of
`bindScene` and the same check in its style sheet.

A live scene that cannot run puts its theme into `data-hub-v1` for this visit, so the drawn scene and its page
styles return together. That is not stored: the next visit tries v2 again, and so does choosing v2 in the picker.
Every live scene waits for the page's first paint before it opens the graphics device.

## 5. Plate manifest of the canal

`plates.json` maps a name to `{ file, w, h, ground, points }`: `w` and `h` are the card size in
metres, `ground` is the fraction of the height below the waterline, and `points` are `[u, v, depth]`
canopy positions for fireflies (0..1 from the bottom left, depth -1..1 across the crown).

Names: `lamphu-a`, `lamphu-b`, `lamphu-c`, `nipa-a`, `nipa-b`, `house-a`, `house-b`, `far-bank`,
`branch-near`, `bow`, `barge`, `barge-b`, `lily`, `bloom`. `branch-near` and `bow` are camera-space
pieces: an overhanging branch out of focus, and the prow of the boat with its lantern (its G channel is
the lantern's own light on the wood). The boats' points are the lantern and the light under the hood.
`lily` is the flat bed: `h` is its height in the oblique view, not its depth on the water.
Shaders know `far-bank`, `branch-near` and everything from `barge` on by their place in `PLATES`.

## 6. The library (`pages-stars`)

Approved by the author on 2026-12-22 from four drafts made over the page's real interface.

### 6.1 The picture

A tall round library at night, seen from the reader's chair: an open dome of stars behind ribs, a band of
medallions, a great brass armillary, tall windows, and shelves down both sides of the page to a stone floor
with a compass rose. Light goes from blue at the top to warm at the floor.

| Strip | Picture |
|---|---|
| top | dome, medallions (one figure per story, from `library-book.ts`), armillary, windows in the gutters, the moon in the left one |
| `stage` | a ledge with the four open stories' volumes, a press with sheets still to be bound |
| `mid`, "stories on their way" | a reading table with the great book; the violet book still on its sewing frame is Hizumi, the ice-blue one standing ajar is Ruin |
| `ground` | the compass rose, candles mirrored in the floor |
| gutters | shelves, wall candles, a ladder, flying volumes and loose leaves |

### 6.2 Lying on the page

Unlike the canal, everything here stands beside page elements, so nothing may slip against them.
The canvas lies on a track at the top of the document (`[data-hub-track]`), reaches 72 px past the window
above and below, and is moved with each drawn frame. Between two frames the browser scrolls it with the
page. Farther layers scroll slower (`FAR_RATE`, `BALL_RATE` in `hall-core.ts`).

`layoutHall` places everything for any window width and page length: the walls are built from bays, storeys
and thirty shelves, and always end on the floor; plates of the strips hang on the strips' own boxes.

### 6.3 Light

- Every piece is a Blender render under white light, kept as colour and three shares of light, both as
  square roots of value / 2.5. Pieces with a place of their own (dome, ledge, table, floor) hold moon, candles and
  glow as they really fall there. Pieces of the walls hold light from above, from the left and from the
  right, and the shader mixes these per candle.
- `lamps.frag.glsl` draws a small map of what every candle in sight does. In a strip a candle that is out takes
  its share of the baked candlelight with it.
- The armillary is real geometry (`hall-ball.ts`); loose leaves and the turning leaf are bent grids.
- `hall-night-core.ts` holds hour and weather (clear, rain, snow, the same table as the drawn scene).
- The scene draws thirty times a second while nothing much moves and at the full pace otherwise.

### 6.4 With the page

| Reader | Library |
|---|---|
| looks at a card | its volume rises, its medallion brightens, a leaf slips out of the shelves beside it |
| looks at a coming story | its book on the table glows, the other one dims |
| presses a card | its medallion flares |
| picks a story at random | its volume stands out and a spark flies to the card |
| stage window, tap / arrows | the current story's volume stands out and lets leaves go, which burn into a spark for its medallion / the volumes lean in a wave |
| middle window, tap / arrows | leaves burst from the great book / it turns a leaf |
| a candle, click | goes out or lights again |
| armillary, medallion, shelves, floor, click | it spins faster / its story is named and shown / a volume takes off / light runs over the candles |

Rare events: a draught, a falling star, the night librarian's lantern on the far gallery, lightning in rain.

Reduced motion and a pause show the same scene without time passing; it still scrolls with the page and
answers taps at once. Until the first live frame the track shows `library-poster.avif`, which is 2560 px wide and
centred, so it fits every window. If the scene fails, the drawn library takes its place.

### 6.5 Files

`public/assets/hub/voyage/library/`: two sheets of colour with coverage, two of light, `hall.json` (places,
sizes, flames, shelves; checked by `readHall`) and the poster. The Blender and packing scripts are in
`art-src/hub/library/`.

## 7. The glass lift (`skyglass`)

### 7.1 The picture

A glass lift on the outside of a very tall tower, in a calm city of the future. Scrolling the page is the way
down: from above the clouds, through them, past the towers to a square with water at the foot. One day passes on
the way.

| Strip | Picture |
|---|---|
| top | dawn over a sea of clouds, two broad towers standing out of it, an orbital ring across the sky, the sun between the title and the note beside it |
| `stage` | a mobile of glass vanes, one per story, whose coloured light falls on the clouds |
| `mid`, "stories on their way" | a garden bridge with a capsule running under it, and behind it two unfinished towers: the one lit violet is Hizumi, the ice-blue one is Ruin |
| `ground` | a glasshouse among lit trees, the city upside down in the water |
| gutters | the lift's own corner: post, pane, fittings, two cables, a sliver of its tower; behind them the two broad towers |

### 7.2 The lift and the day

`rideAt` turns the scroll position into a place on the ride, 0 to 1. The middle of the `stage` window is always
0.053, the middle of `mid` 0.68 and the end of the page 1, whatever the length of the page. `ROWS` in
`tower-day.ts` holds the light at eight places; `dayAt` mixes the two around the reader.

| Ride | Height of the eye | Hour |
|---|---|---|
| 0 to 0.053 | 1150 to 1096 m | dawn: deep blue, a thin band of lemon and rose, a small sun |
| 0.16 | 930 m | inside the cloud deck (830 to 935 m): the view closes on all sides and opens again just below |
| 0.29 | 705 m | late afternoon: a low sun from the left, gold on one side of each tower, blue shade on the other |
| 0.48 | 478 m | golden hour |
| 0.68 | 396 m | sunset: amber at the sun, crimson, then violet |
| 0.83 | 270 m | blue hour, windows and stars come on |
| 1 | 3 m | night |

- The canvas is fixed to the window. The lift follows the scroll position with a little weight (`FOLLOW`); the
  mobile stays with its window and is only dragged a little.
- One focal length in css pixels (`FOCAL_CSS`) holds for every window, so a wider or taller window shows more of
  the same view. `horizonAt` keeps the horizon where the page leaves room for it.
- The clock does not set the hour of the scene.

### 7.3 Light and weather

- The towers are real geometry (`tower-city.ts`, one fixed seed). The shader gives each window its own pane,
  lamp and reflection; panes far off are read in larger blocks. Near windows show a room behind the glass.
- Shadows between the towers are worked out once for 33 places of the ride and kept in a small table.
- The sky is drawn by a shader. A small table of it serves reflections and haze.
- Clouds, bridge, capsule, building sites, glasshouse and trees are Blender renders under white light, kept as
  shares: from the sky, from behind, from the left; pieces with lamps also have their own light, the light within
  and a mask of foliage. The shader mixes them for the hour.
- The plain of clouds is one picture under the horizon. Closer than it reaches, the same picture follows again,
  larger, so no window is too tall for it.
- The water mirrors a second, upside-down view of the city, drawn only near the ground and given back above it.
- Weather of the day: clear, cloud sea (banks between the lower roofs), haze or rain. Rain takes light from the
  sun, falls behind the pane, leaves drops on it and rings on the water.
- Light behind words without a panel is held down in the last pass (`finish.glsl`), over a wide, soft edge at the
  top of the page.

### 7.4 The glass

- Breath lies on the pane, thick in the gutters and low down, almost none in the middle. Behind it lamps become
  soft discs, with fine beads in front.
- Moving the pointer wipes it, without pressing. The wiped trace is sharp, its edge is torn, and beads stand along
  both sides. The breath comes back in about half a minute.
- Heavy drops run down, gather others and leave a clear trail. A few run by themselves, more after the clouds and
  in rain. Every drop shows the view upside down.
- `tower-mist.ts` holds breath, drops and strokes; it knows nothing of the GPU.
- Six figures (`tower-figures.ts`) are etched into the vanes and also drawn by lit windows, 21 columns by 27
  storeys, on both broad towers. The breath clears in front of a figure. A story without its own figure gets the wave.

### 7.5 With the page

| Reader | Tower |
|---|---|
| looks at a card | its vane turns to the reader and brightens, windows on both broad towers draw its figure |
| looks at a coming story | the same, and the lights in its unfinished tower climb while the other one dims |
| presses a card | its vane makes a full turn |
| picks a story at random | all vanes flash, a light runs down the cables on the card's side, the windows draw its figure |
| has read more | more windows are lit, the vanes of read stories glow more |
| stage window, tap / arrows | the mobile swings from the touched place / to that side |
| middle window, tap / arrows | the garden lamps flare; if the capsule is out of sight it comes along the bridge |
| sky or city, click | a glint runs over the glass from that place |
| water, click | rings break the reflection |

Rare events: a light that runs along the ring, a second lift with two people, a flock of birds in the afternoon
and evening, a liner coming down from the ring, a shooting star at night, distant lightning in rain. A
counterweight passes when the reader scrolls fast.

### 7.6 Reduced motion, pause and failure

With reduced motion the same scene stands still. It is drawn again when the page scrolls, so the day still passes,
and when the reader looks at a card or taps; the pointer does not wipe. A hidden tab or an open dialog other
than the theme picker stops the frames.

While nothing much moves the scene draws thirty times a second. The lighter tiers leave out the glow round bright
lights and the rooms behind the near windows, and draw fewer pixels.

Until the first live frame the container shows `skyglass-poster.avif`, the top of the ride, centred; the live
scene is only loaded once the browser has painted the page. Sky and towers come first, clouds and renders fade in
behind them. If the scene fails, loses its context, is too slow at the lightest tier or misses one of its
pictures, the drawn tower (v1) takes its place.

### 7.7 Files

`skyglass-voyage.ts` ties page and scene together, `tower-renderer.ts` draws, `tower-play.ts` answers the cards
and buttons, `tower-mobile.ts` moves the vanes; shaders are in `shaders/tower/`. Tests: `tower-core.test.ts` and
`qa/skyglass-e2e.ts`.

`public/assets/hub/voyage/skyglass/`: six pictures of clouds, seven pieces with two pictures each, `plates.json`
(file names, sizes in metres; checked by `readPlates`) and the poster. The Blender and packing scripts are in
`art-src/hub/skyglass/`. `?journey=0..1` holds a place on the page for pictures without the interface.

## 8. The silk of light (`constellation`)

### 8.1 The picture

One body of golden silk light hangs in a night sky and changes its form as the page scrolls: 4096 strands of
128 points, half of them on each side of the page. A strand keeps its side, its lock and its place in the
lock through all forms, so every form turns into the next instead of being replaced by it.

| Place on the page | Form |
|---|---|
| top | an arch of two curtains, a thread falling from its middle into a pool, four small figures in the water (one per story, from `library-book.ts`), a whale |
| `stage` | the silk winds into a spiral on the pool |
| first row of cards | snow crystals on the left; a crescent moon with rails running up to it on the right |
| second row | a whale hanging head down under the surface of a sea on the left; the pointed doorway of a house, its door ajar, on the right |
| `mid`, "stories on their way" | two cloths on a loom with a shuttle between them: the violet one with rings of sound is Hizumi, the ice-blue one with towers under a dome is Ruin |
| row of the coming stories | two long feathers |
| `ground` | a stream that touches the water and becomes a koi, a shore with hills behind it |

### 8.2 Forms and scrolling

- `silk-forms.ts` builds the seven forms for the size of the window. `silk-worker.ts` does this away from the
  page and hands every finished form over at once, beginning with the one the reader is at. Where a worker
  cannot run, `silk-maker.ts` builds in slices of 6 ms on the page.
- `layoutSilk` gives every form its scroll position (`homes`) and places each change where the gap between two
  rows passes the middle of the window (`turns`). A change takes up to 130 px of scrolling, so a pair of figures
  stands complete for nearly as long as its row fills the middle.
- `followJourney` lets the silk follow the reader at no more than 1.3 forms a second from one form to the next,
  and faster when the reader jumps across the page. If a form is not built yet, the silk waits at the last one
  that is.
- `blend.frag.glsl` works out where every point is between two forms; `TURNS` says how freely the strands move.

### 8.3 Lying on the page

The canvas lies on the page as the library's does (6.2). Pool, small figures, loom and shore belong to the
page and move with it exactly. The silk beside the cards and the sky belong to the window and scroll slower
(`rate` in `blend.frag.glsl`, the same rule as `scrollRate` in `silk-core.ts`); while the page scrolls they can
be one frame late.

### 8.4 The whale

The whale in the pool has 704 strands of its own and is about 480 px long. `silk-whale-body.ts` describes its
body, `silk-whale.ts` moves it, and `whale.vert.glsl` lays the strands along a spine of 16 joints.

- It swims an oval round the small spiral, just under the surface, and leaves rings and a thin wake where its
  back touches it.
- The small figures in the pool fade where it passes. It fades out before it reaches the heading of the shelf.
- When the page is scrolled more than 34 px it dives, its flukes last, with drops and a ring. At the top of the
  page it comes up again. If the pool's silk leaves first, the whale fades with it.
- Once in a visit, 30 to 60 s after the page has opened, it leaps clear of the water. It waits until nobody has
  scrolled for 3 s and the pointer is not on a control.

### 8.5 Light and weather

- Strands shine where they lie across the light, as hair does. Shaders draw everything except the Milky Way,
  which is one picture (`sky.avif`).
- The water mirrors the sky, and the silk of the first two forms and the last one.
- `silkNight` holds hour and weather. Dusk and dawn colour the horizon and dim the stars. The day's weather is
  clear, haze, a thin veil of cloud, or a storm with far lightning.
- `finish.frag.glsl` darkens what is bright behind words that have no panel of their own.
- The scene draws thirty times a second while nobody acts and at the full pace otherwise. A slow machine gets
  fewer pixels first, then half the strands and points, no mirrored silk and no glow, at thirty frames a second.

### 8.6 With the page

| Reader | Silk |
|---|---|
| looks at a card | its figure brightens and tightens, the other side dims a little, a thread runs from the figure to the card, the card's own thread is tugged |
| looks at a coming story | the last rows of its cloth are woven, the other cloth dims |
| presses a card | the strands on its side snap taut and flash |
| picks a story at random | all strands gather over the pool into a comet, which flies to the card |
| reads on | loose ends at the story's figure are drawn in, more stars light up in its small figure in the pool |
| moves the pointer through strands, or clicks near them | they swing like plucked strings; beads of light run down them and make rings where they reach water |
| stage window, tap / arrows | a ring, a wave of light up the strands, and the whale comes to that place and breathes light / the silk twists to that side |
| middle window, tap / arrows | the shuttle crosses a cloth and weaves a little of it, which slowly comes undone again / the shuttle crosses on that side |
| pointer over the pool at the top of the page | the whale turns towards it and leans a little |
| star in open sky, click | it is held, and the next star clicked is tied to it; a click on a tied star takes its threads away |
| open sky, click | a falling star |
| water at the end, click | a ring; the koi comes towards it for a few seconds |

The reader's own figures use 252 fixed stars, so they keep their stars in any window. The last 24 threads are
kept in `piichan-novels:hub-stars` and checked by `readThreads`.

Rare events: a draught that turns the silk, a falling star every 5 to 9 s (more on nights with a meteor
shower), a comet on the nights in `COMET_NIGHTS`, lightning in a storm, the whale's leap.

### 8.7 Reduced motion, pause and failure

Reduced motion and a pause show the scene without time passing. Every place on the page still shows its own
form, the whale rests near the surface, a card still lights its figure, and the reader can still tie stars.
Whatever needs time to end (strings, rings, the shuttle, the comet) does not begin, and a pause in the middle
of it leaves the resting picture. After a dialog or another tab the scene goes on from where it was. Until the first live frame the page
shows a plain night gradient; there is no still picture. If the scene fails, the drawn one takes its place.
Without a worker the silk still appears.

### 8.8 Files

`constellation-voyage.ts` mounts the scene, `silk-*.ts` and `shaders/silk/` hold its parts, all in
`src/scripts/hub/voyage/`. `silk-core.test.ts` covers what needs no GPU, and
`src/scripts/hub/qa/constellation-e2e.ts` is the reader's flow. `public/assets/hub/voyage/constellation/` holds
`sky.avif`, made by `art-src/hub/constellation/sky.py`.

## 9. The garden walk (`mothlight`)

### 9.1 The picture

A garden path at night under a large moon, seen at eye height by someone who walks it. Scrolling the page is
the walk: from a stone gate over a small bridge and past a glasshouse to a bough and an open meadow. Blue
moonlight, warm lanterns, pale green luna moths.

| Strip | Picture |
|---|---|
| top | the gate's piers with ivy and wisteria, hedges, the path, the moon in the sky between the title and the note beside it |
| `stage` | a lantern on its post among four flowering plants, one per story on the shelf |
| along the page | a rose arch, a brook with a bridge, a lantern, a glasshouse on the left, trees |
| `mid`, "stories on their way" | the bough of an old tree with two cocoons: the violet one is Hizumi, the ice-blue one is Ruin |
| `ground` | the meadow, whose flowers open from the reader's feet outwards when the reader arrives |

Past the bough comes a fern hollow with glow-worms.

### 9.2 The walk

`garden-core.ts` counts in metres. `WALK` names four places on the path; `stopsOf` puts them at the top of the
page, at the scroll positions where `stage` and `mid` stand in the middle of the window, and at the end of the
page. Between two places the walk runs evenly with the page, so each window shows its own picture at any page
length.

- The reader follows the scroll position with a little weight (`WALK_RATE`), and the eye rises and sinks with
  each step (`STEP_M`).
- The canvas is fixed to the window and trails scrolling, so nothing in the scene may look attached to a page
  element.
- `layoutGarden` places every plant from one fixed seed (`GARDEN_SEED`). What stands in a window is placed by
  hand, the rest is spread along the path. `layStones` lays the paving in small steps while the page stays usable.
- A bloom, a drift of meadow flowers, a lantern and a cocoon are actors: rows of one small table that move, turn
  and light the cards which name them.

### 9.3 Light

- Every plate is a Blender render under white light, kept as four shares of light (from behind, left, right and
  the front), its own glow, its coverage and a small sheet of hues. The shader mixes the shares for the moon and
  for each lantern. The ground, the paving and the sky are drawn by shaders; flowers and moths are bent grids.
- Eight lanterns at most burn in one frame: the reader's own first, then those that matter most from here. The
  first four light paving and ground per pixel, the first two also the plants; the others light a plant only at
  the corners of its card.
- The pointer carries a lantern. It hangs nearer where the pointer is over the ground, and lags behind a quick hand.
- A moth that passes behind the lantern in `stage` throws the shadow of its wings on the garden. Hedge and trees
  lie at many depths, so the shadow is worked out on one plane behind the lantern (`WALL` in `lamps.glsl`), where
  a lit haze also stands (`HAZE_M`).
- `garden-night-core.ts` holds hour, moon phase and weather: dusk and dawn colour the horizon; the moon has its
  real phase, but a thin crescent stays at new moon; the day's weather is clear, mist or rain.
- Solid cores of the plates are drawn from near to far with depth, then paving, ground and sky, then the soft
  edges from far to near in one sorted buffer.
- The scene draws thirty times a second while nothing much moves and at the full pace otherwise. A slow machine
  gets fewer pixels first, then no moon rays, a simpler glow and six moths instead of ten.

### 9.4 With the page

| Reader | Garden |
|---|---|
| looks at a card | up to two moths settle on its frame, its flower opens and glows, its colour enters the air |
| looks at a card of a coming story | its cocoon burns brighter, the other one dims |
| presses a card | the moths on the cards take off, those in the garden scatter |
| picks a story at random | its flower takes light, and up to three moths fly to the card |
| has read a story to the end | its flower stands wide open; those of the others stand almost open, a locked one is a bud |
| moves the pointer | the lantern follows; a slow one draws moths, a fast one frightens them; flowers close to its flame open and stay open |
| stage window, tap / arrows | a flower names its story; elsewhere the lantern turns and a moth passes behind it / the lantern swings |
| middle window, tap / arrows | a cocoon names its story; elsewhere a lantern is hung on the bough or taken down, three at most / cocoons and lanterns swing |
| moon, click | a moth crosses it |
| ground, click | pollen rises, flowers near that place open, moths near it leave |

Words without a panel meet AA: `uWords` in the finishing shader holds back bright things behind them. The colour
under the footer is dark blue instead of the drawn garden's warm one (`--footer-pool`).

### 9.5 Rare events

| Event | What happens | About every |
|---|---|---|
| `wings` | a moth passes slowly behind the lantern in `stage`; its shadow crosses the garden | 50 s, while the window is in sight |
| `gust` | wind goes through leaves and lanterns | 70 s |
| `moonmoth` | a moth crosses the moon | 95 s |
| `meteor` | a falling star, in clear weather only | 170 s |
| `waking` | the light in the violet cocoon stirs, and it trembles | 240 s, while the window is in sight |

`?event=<name>` shows one soon after the page has loaded.

### 9.6 Stillness and failure

Reduced motion and a pause show the same scene without time passing. It still moves with the page and answers
the reader at once: flowers stand open, lanterns hang or are gone. Moths do not fly, so none settles on a card,
and there are no rare events.

Until the first live frame the page shows `garden-poster.avif`. The first picture needs one of the three plate
sheets; the other two follow. Without WebGL2, or if a sheet does not come, or if the scene fails or loses the
graphics card, the drawn garden (v1) takes its place.

### 9.7 Files

- `public/assets/hub/voyage/mothlight/`: three sheets of light and three small ones of hue, `garden.json` (places
  and sizes of the plates, checked by `readGarden`), the wings, the moon and the poster. The Blender and packing
  scripts are in `art-src/hub/mothlight/`.
- `src/scripts/hub/voyage/`: `mothlight-voyage.ts` (the scene), `garden-core.ts` (places, walk, eye),
  `garden-renderer.ts` with `shaders/garden/`, `garden-moths.ts`, `garden-air.ts` (glow-worms, dust, pollen),
  `garden-play.ts` (the page), `garden-night-core.ts`.
- Checks: `garden-core.test.ts`, and `gardenFlow` in `qa/mothlight-e2e.ts`, which `hub-e2e.ts` runs.

## 10. The December town (`xmas`)

A theme for the last days of the year, open from 15 December to 2 January by the Thai calendar. Its row in
`theme-core.mjs` carries the season; outside it the theme is not in the picker, its address and a stored choice are
ignored, and it never enters the weekly rotation. In season, readers on automatic get it, readers with a theme of their
own keep that one and find the town first in the picker. Their earlier choice stays stored and holds again on
3 January. A page that is open when the season ends leaves the theme by itself (`chrome-season.ts`).

### 10.1 The picture

A window into a small pixel-art town that lives by itself; nothing in it asks for a click. The home page opens on it:
in this theme `.hub-overture` fills the first screen, and the shelf begins below. The view stays in one place for
105 seconds, then melts into another place over seven. The tour is a function of the time, so every reader sees the
same place at the same moment; places where something happens come up more often, and two appointments are kept: the
station at seven on Christmas Eve, and the river bank at the turn of the year. There are sixteen places (`PLACES`).

The town keeps Thai time (UTC+7) whatever the reader's own zone is. Morning, evening and night look different, lamps
and windows follow the hour, the moon is the moon of the date, and the people have a day of their own: the old man
under the bridge leaves in the morning, comes back at dusk, and spends the middle of the night asleep, by his fire or
in company. Christmas and the turn of the year have scenes that happen once.

### 10.2 One town, computed

`town-core.ts` holds the town as pure functions of the time: `whereIs` (who is where and what they do), `circuitOn`
(which lamps burn), `weatherAt`, `moonAt`, `tramAt`, `tourAt`. There is no state and no warm-up, so any moment can be
drawn or tested directly. Everything that moves is a function of the same clock. A person is in one place at a time, and
each place shows its part of their day: who sits by the fire at night has pushed the cart along the bank before.

### 10.3 Paint

Pictures hold paint numbers, not colours. `paints.ts` has one palette for each part of the day and mixes them by the
minute, so a picture painted once is right at every hour. A pixel may have a second paint for when its lamp circuit is
lit. Each place is a stack of planes on a plate of 560 x 307 art pixels; the planes are drawn at that size about fifteen
times a second and laid together at the screen's fineness every frame, which keeps the art's pixels whole while the view
sways. One art pixel is about 4 CSS pixels.

The hollow under the bridge also has parts with moving light: they store how strongly each fire and the sky fall on every
pixel, and the shader picks the paint for the lamps of the moment (`lit.frag.glsl`).

### 10.4 A place

A place is an art file and a module in `town/places/` that exports `place: PlaceModule`. `live(stage)` puts figures,
smoke, snow and lights on the planes; `types.ts` describes everything it may use. To add one: name it in `PLACES`, let
`interest` know when it is worth a visit, register it in `places/index.ts`, make its art file and its four stills. A
place whose files cannot be loaded is left out of the tour for ten minutes; most often the network was away for a moment.

### 10.5 Small screens, stillness and failure

Phones, reduced motion, a pause and browsers without WebGL2 get still pictures of the same town (`stills.ts`): the
place of the tour in one of four parts of the day, 480 x 290 pixels each. On a page that is kept still the first picture
stays. `FOCUS` says which part of a picture a narrow window shows.

### 10.6 Files

- `public/assets/hub/voyage/town/`: `common.bin` (clouds, figures), one `.bin` for each place, `stills/`. The scripts
  that paint and pack them are in `art-src/hub/xmas/`; `PLACES.md` there tells how to draw a new place.
- `src/scripts/hub/voyage/town/`: `town-voyage.ts` (the scene), `tour.ts` (stays and changes), `town-core.ts`,
  `paints.ts`, `stage.ts`, `town-renderer.ts` with `shaders/town/`, `art.ts`, `stills.ts`, `places/`.
- Checks: the unit tests beside those files, and `qa/town-e2e.ts`, which sets the reader's clock and looks at the season's
  edges, the change of places, the hours, phones and failures in a real browser.

## 11. The painted rooms (`fusuma`)

A lasting theme with a live scene only, chosen by the author on 2026-12-23 and put on the site on 2026-12-30 with an
interface of its own (11.6). It takes part in the weekly rotation from 4 January 2027.

### 11.1 The picture

Four rooms in a row behind sliding doors of gold leaf, as in an old Japanese palace. Each is painted for a season, with
its own light. Scrolling the page is the way through them; doors slide open ahead of the reader.

| Strip | Picture |
|---|---|
| top | spring: weeping cherry over closed gold doors, morning light; the reader's name tag hangs on the beam |
| `stage` | the doors with their clouds of raised gold, a dark blue stream along the foot of the wall |
| first row of cards | summer: irises, dragonflies, noon |
| second row | autumn: maples, late amber light |
| `mid`, "stories on their way" | the doors between autumn and winter, half open on a gold moon |
| row of the coming stories | winter: pines under snow and camellias on silver leaf, moonlight |
| `ground` | the last doors stand open on Mount Fuji before sunrise, paper lanterns rise over a sea of cloud |

### 11.2 The way

`rooms-core.ts` counts in metres: rooms of 5.2 by 5.2 m, doors of 1.3 by 2.4 m, the eye at 1.44 m. `walkAt` puts three
places on the page: its top, the strip of the coming stories, its end. Doors open between 2.95 and 1.75 m ahead, the
last ones earlier, so never more than two rooms are in sight.

One focal length in css pixels (`FOCAL_CSS`) holds for every window. `viewAt` tilts the view instead: at the top of the
page the beam lies behind the top bar, at its end the mountain stands in the strip over the footer. A taller window
shows more of the floor.

### 11.3 How it is drawn

- Everything but the lamps is flat, so every surface is a strip of four corners with a shader of its own: walls, beams
  and ceiling, floor, the country outside. The first draft asked one shader for all of it, by a ray for each pixel, and
  took five seconds to compile; these take one together.
- The gold is computed: squares of leaf laid askew, clouds in raised gold, wear, a stream with moving lines of gold.
  What is costly in it is worked out once for each wall (`ground.frag.glsl`).
- The plants are pictures: colour with coverage, and the height of the paint. The paint stands 22 mm off the leaf, slides
  against it as the reader moves, throws a shadow away from the candle and shines on its ridges.
- The floor is black lacquer over boards. It shows a second picture of the rooms, drawn upside down at half the size
  without the fine parts (`SKETCH`), and moves and softens it with the distance of what is mirrored.
- Rooms after the first load one after another. A wall without its picture yet is plain gold; the paint fades in.

### 11.4 Light

Paper over the doors and the day behind the reader, two standing paper lamps in each room, and a candle in the reader's
hand that follows the pointer. It is held out towards the next doors, so its light gathers on them. The last pass adds a
soft glow round what is brighter than white paper, and turns light into colour.

### 11.5 With the page

| Reader | Rooms |
|---|---|
| moves the pointer | the candle's light, shadows and glints on the leaf follow it |
| looks at a card | the lamps burn up, the candle takes some of the story's colour, the gold thread of its scroll shines (`--w-glow`) |
| presses a card | a draught goes through the room, its gold thread flashes |
| picks a story at random | light runs over the leaf on both sides of the chosen card |
| `stage` or `mid`, tap / arrows; a wall, click | light runs outwards from that place, pieces of the season and flakes of gold fly up / a draught to that side |
| sky behind the last doors, click | a paper lantern rises from there |
| has read more | more lanterns rise, from 56 up to 90 |
| stays before the mountain | the sky grows lighter |

Rare events: `draught`, about once a minute; `cranes`, a flock that crosses the view of the mountain while it is in sight.
`?event=<name>` shows one soon after the page has loaded.

### 11.6 The interface

By the author's order this theme redraws the interface like the December town does, without touching its layout: stories
are hanging scrolls with a silk weave and a vermilion crest each, panels are handscrolls and paper, signs are indigo
cloth, buttons are pressed in vermilion, the footer is a veranda. A coming story has a reed blind half let down.
A novel without a silk and a crest of its own needs one in `skin.py`.

### 11.7 Small screens, stillness and failure

Phones, reduced motion, a pause and browsers without WebGL2 get still pictures of the same rooms, one for each room and
one for the country outside, which change with the scroll position (`rooms-stills.ts`). There are wide and tall ones; the
first lies in the style sheet of `FusumaBackground.astro` and is also what stands there until the first live frame. The
wide pictures have the scale of the live view, so nothing moves when it takes over.

If the pictures of the first room do not come, the still ones stay. If those of a later room do not, its walls stay
plain gold.

### 11.8 Files

- `public/assets/hub/voyage/fusuma/`: three walls and one picture of heights for each room, `pieces.avif` (petal, maple
  leaf, dragonfly, crane), `fuji.avif`, ten still pictures. The scripts that make them and the style sheet are in
  `art-src/hub/fusuma/`.
- `src/scripts/hub/voyage/`: `fusuma-voyage.ts` (the scene), `rooms-core.ts` (places, eye, what a point shows),
  `rooms-air.ts` (all that flies), `rooms-renderer.ts` with `shaders/rooms/`, `rooms-play.ts` (the page),
  `rooms-stills.ts`.
- Checks: the unit tests beside those files, and `roomsFlow` in `qa/rooms-e2e.ts`, which `hub-e2e.ts` runs.

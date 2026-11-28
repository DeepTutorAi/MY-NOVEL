# Hizumi web assets: results

Status: production pass for `web-asset-brief.md`, run 2026-11-24. All images are proposals for the author. None are referenced by site code.

Brief change during the pass: the newspaper now has an opening and a closing edition. Images #11-#13 were added as priority A, and #2 and #3 moved to priority C. #2 and #3 had already passed QC, so they were kept and not regenerated. The marked ship photo for the closing edition is made in code from #1.

Tool: ChatGPT desktop app, Chat mode, one new chat ("Restate Image Rules") used for every image. Original PNGs are in `C:\Users\super\Downloads` and are not in the repository. Output folder: `public/assets/hizumi/images/web/`.

## 1. Results

QC columns follow brief section 5. "Measured" values come from a sharp script over a 768x432 downscale: `sd` is luminance standard deviation and `edge` is mean gradient energy in the middle 40% of the width, compared with the outer bands. For reference, Tsukinomi `section-01.webp` measures centre sd 26.5 / edge 18.2.

| # | Saved path(s) | Source PNG | QC result | Retries | Still looks wrong |
|---|---|---|---|---|---|
| 1 | `web/press-gala.webp` (1600x1067, grey) | `press-gala.png` 1535x1024 | Pass after 2 edits. Text: edit 1 removed glyph-like marks on the bow and a lit sign panel under the funnel; edit 2 removed letter-like bands on the lifeboats. Monochrome: channel spread max 12, luma P1/P99 23/216, min 3, max 255. | 2 edits | The ship reads dark hull with a white superstructure, while the cover shows a dark navy ship throughout. Acceptable for a press photo; flag for the author. |
| 2 | `web/press-extra.webp` (1600x1067, grey) | `press-extra.png` 1536x1024 | Pass first time. Plain white hull and superstructure, no flag; hawse holes only. Luma P1/P99 17/202. | 0 | None found. |
| 3 | `web/press-rescue.webp` (1600x1067, grey) | `press-rescue.png` 1536x1024 | Pass first time. Two enclosed lifeboats, unmarked; rescue ship small on the horizon; no wreck. | 0 | Blacks are lifted (luma P1 31, min 15), so the tonal range is the softest of the three. The low sun disc is visible near the top. |
| 4 | `web/bg-a-gala-atrium.{webp,avif,jpg}` (1536x864) | `bg-a-gala-atrium.png` 1672x941 | Pass first time. No text; crowd small and blurred; amber with violet columns; cyan 0%. Measured centre sd 14.5 / edge 4.3 vs sides edge 18. | 0 | Violet on the left column is a little stronger than "soft accent". |
| 5 | `web/bg-a-deck2-corridor.{webp,avif,jpg}` (1536x864) | `bg-a-deck2-corridor.png` | Pass first time. Breaker cabinet plain, no labels or stencils; thin violet line under the far door; cyan 0%. Measured centre sd 16.9 / edge 6.9, mean luma 27. | 0 | Ceiling cable tray and pipes cross the top of the centre band (dark, moderate contrast). |
| 6 | `web/bg-a-dawn-sea.{webp,avif,jpg}` (1536x864) | `bg-a-dawn-sea-v2.png` | Pass after 1 edit. First version failed Quiet centre (gold light break and reflections across the middle: centre sd 29, max 224). Edit moved the light to the right third. Measured after edit: centre sd 14.0 / edge 3.7, max 116. | 1 edit | The lifeboat sits on the horizon line rather than visibly on a swell. |
| 7 | `web/bg-b-office.{webp,avif,jpg}` (1536x864) | `bg-b-office.png` | Pass first time. Whiteboard marks unreadable; no signs, labels or legible spines; no people. Measured centre sd 15.9 / edge 4.3. | 0 | Warmer and darker than "desaturated and soft" suggests; may need a lighter grade under the paper column. The whiteboard sits partly inside the middle 40%. |
| 8 | `web/bg-r-harbour.{webp,avif,jpg}` (1536x864) | `bg-r-harbour.png` 1670x941 | Pass with a residual note after 2 edits. Fishing boats clean. Patrol boat: edit 1 returned an A/B pair; both kept letter-like marks, the second one fainter (used as the base). Edit 2 made them fainter again. Measured centre sd 25.1 / edge 6.5, max 131. | 2 edits | At native size, faint grey smudges remain under the patrol boat's bridge windows and on its bow, about 10 x 3 px each. They do not read as text at 100%, but they are the remains of pseudo-lettering. A third edit was not spent because two edits only lightened them. |
| 9 | `web/press-gala-warp.webp` (1600x1067, grey) | `press-gala-warp.png` 1536x1024 | Pass. Edit of the final #1 through the image Edit box: one thin, over-long figure at the bow rail against the sky. Frame check: best alignment offset (0,0) over a +/-4 px search at 768 px; the only structural difference is the figure. Saved at exactly the same size as `press-gala.webp`. | 0 | The edit regenerated fine texture across the whole frame (mean abs diff about 4.8/255 at 768 px, mostly window and light detail). A full-image swap may show slight shimmer; swapping only the loupe area avoids it. |
| 10 | `web/bg-a-promenade-storm.{webp,avif,jpg}` (1536x864) | `bg-a-promenade-storm.png` | Pass first time. Chairs strapped down; wet deck; no rain, lightning, portholes or text; cyan 0% (mean RGB 97/99/108, slate). Measured centre sd 24.1 / edge 8.0, max 170. | 0 | The centre is brighter mid-grey sky (mean luma 119) than the other backgrounds. |
| 11 | `web/press-launch-stage.webp` (1600x1067, grey) | `press-launch-stage.png` 1536x1024 | Pass first time. Plain lectern and blank backdrop; no banner, logo or name card; camera bodies unmarked; executives turned toward the device, faces not readable; foreground press blurred, one flash firing. Luma P1/P99 9/198, channel spread max 6. | 0 | The device reads as a smooth white capsule; nothing marks the room as on board a ship (no windows or ship detail). |
| 12 | `web/press-survivors.webp` (1600x1067, grey) | `press-survivors.png` 1536x1024 | Pass first time. Seen from behind a crowd barrier; stretcher team, foil blankets, ambulance with rear doors open; every figure back-turned or heads down; no writing on vests, helmets, ambulance or police caps; ship not shown. Luma P1/P99 17/218. | 0 | A breakwater lighthouse sits in the background, close to the harbour language of #2 and #8. |
| 13 | `web/press-apology.webp` (1600x1067, grey) | `press-apology.png` 1536x1024 | Pass first time. Three executives bowing deeply, tops of heads to camera, no faces; plain backdrop; white tablecloth; microphones and glasses unmarked; no name cards; two flashes in the foreground. Luma P1/P99 15/225. | 0 | None found. |

Conversion settings: press photographs resized to 1600 px wide, greyscale, WebP quality 85. Backgrounds resized to 1536x864 (cover, centre), WebP quality 82, AVIF quality 50 (effort 4), JPG quality 82 (mozjpeg). The brief did not specify AVIF or JPG quality.

## 2. Skipped or failed

- None skipped. All priority A, B and C images were produced, including the added #11-#13.
- Rejected intermediate: `C:\Users\super\Downloads\bg-a-dawn-sea.png` (first version of #6, failed Quiet centre). It is not converted.

## 3. Final prompts

### Shared setup (sent once, before any image)

```
I am going to ask you for a small set of images for a novel's reader website. DO NOT GENERATE ANY IMAGE YET.

First read the world and the rules below. Then (1) restate the world and the rules in your own words as a short list, and (2) name the risks you see: what your image model is likely to get wrong for each image in the set. Then wait for my go-ahead. I will send one image request at a time.

WORLD
- Genre: modern sci-fi psychological horror, told realistically.
- The ship: the M.V. Shinonome, a modern Japanese luxury cruise-research liner. Dark navy-grey steel hull, tiered superstructure with long rows of balcony glass, pale bridge glass at the top front, radar domes and one mast, lifeboats in davits along the sides. Departs a Tokyo Bay cruise pier in February 2020 (winter).
- A second storyline follows a Tokyo police economic-crime unit on the mainland.
- Era: February 2020 Japan. Modern but NOT futuristic: no holograms, no sci-fi screens or interfaces, no futuristic vehicles or ships.
- Look: cinematic, realistic photography. Colour images live in one world: deep navy steel, warm cabin amber light, a faint violet accent. Muted, quiet, premium. No cyan or teal colour grading.

RULES FOR EVERY IMAGE
1. No legible text, numbers, logos, flags, brand marks or ship names anywhere: hull, lifeboats, signs, papers, whiteboards, screens. Any marks must be blurred or unreadable shapes.
2. People only as small, distant, back-turned or blurred figures. No faces in focus. No identifiable characters.
3. Forbidden motifs: portholes used as a frame, underwater views, water caustics, rain on glass, rain streaks, lightning, CRT scanlines, TV static, cassettes or tape, cyan-dominant grading.
4. Realistic photographic rendering only. Not anime, not illustration, not painterly, not 3D-render look.
5. Background images (16:9, colour): the middle 40% of the width must stay calm, soft and low in contrast, because a column of text will cover it. Put detail and light toward the left and right edges.
6. Press photographs (3:2, black and white): true black and white like a 2020 newspaper wire photo, full tonal range with real blacks and clean whites, no colour tint, no film borders, no caption, no watermark.
7. One single photograph per image: no collage, no frame, no border, no GIF, no animation.

THE SET (I will request them later, one at a time)
[eight one-line summaries of images 1-8, matching brief section 4]

Restate and list the risks now. Do not generate yet.
```

The read-back was correct and needed no corrections.

### 1. press-gala

Generation:

```
Image 1 (3:2 landscape, black and white press photograph):
A newspaper wire photograph from February 2020. A modern luxury cruise liner moored alongside a Tokyo Bay cruise terminal pier at dusk on gala day. Three-quarter view from the quay; the ship fills the right two-thirds of the frame: dark hull, tiered white-and-dark superstructure with long rows of balcony glass, many lit windows, strings of small bulb lights draped from the mast down to the bow and stern along the upper decks. A covered boarding gangway rises from the pier to an opening in the hull; small dark silhouettes of guests in winter coats walk up it, seen from a distance, no faces. Tall pier lamps along the quay, a few waiting figures far off, calm dark harbour water reflecting the lights. Distant Tokyo Bay shoreline with soft city lights. Sky just after sunset, brightest at the horizon.
Photographic and believable, 35mm lens at eye level from the quay, true black and white with deep blacks and clean whites and a full tonal range, natural film grain, no colour tint. No text, ship name, numbers, signs, flags or logos anywhere. No border, no caption, no watermark.
```

Edit 1 (image Edit box):

```
Edit this exact image. Keep the framing, ship, pier, people, lights and tones identical. Only two changes: (1) remove the small white glyph-like marks painted on the dark bow hull near the waterline (they look like the characters 8 and 5); make that hull area plain dark steel. (2) The bright rectangular panel just below the funnel looks like a lit name sign; replace it with plain unlit deck structure. No text, numbers or symbols anywhere. Stay true black and white.
```

Edit 2 (image Edit box):

```
Edit this exact image again. Keep everything identical: framing, ship, pier, people, lights, tones. Only one change: the three lifeboats hanging on the ship's side have small letter-like markings along their hulls. Make those lifeboat hulls plain and unmarked. No text, numbers or symbols anywhere. Stay true black and white.
```

### 2. press-extra

```
Image 2 (3:2 landscape, black and white press photograph):
A newspaper wire photograph from February 2020, taken at night from a harbour breakwater. A white coast patrol vessel, about 40 metres long, with a raised forward wheelhouse and a short mast with radar, heads out past the end of a concrete breakwater into a heavy winter sea. Its bow is rising on a swell and throwing a sheet of white spray over the foredeck. The hull and superstructure are plain white with no lettering, no numbers, no stripes, no emblems and no flag. Its navigation lights and deck floodlights are on. Behind it, across dark water, the harbour: blurred quay lights, a few cranes, and a small lighthouse at the breakwater head. No rain, no lightning.
Photographic and believable, long lens from the breakwater, slight motion blur in the spray, true black and white with deep blacks and clean whites and a full tonal range, natural film grain, no colour tint. No text, numbers, signs, flags or logos anywhere. No border, no caption, no watermark.
```

### 3. press-rescue

```
Image 3 (3:2 landscape, black and white press photograph):
A newspaper wire photograph from February 2020, taken from a helicopter at about 300 metres altitude, looking down at a shallow angle over open sea just after dawn. The sea is calm after a storm: long smooth swells, light texture, no whitecaps. In the lower middle-left third, small at this distance, two enclosed lifeboats (the rounded, fully covered kind used on cruise ships, normally orange, here mid-grey in black and white) float about 50 metres apart, each with a faint wake-free ring of calm water around it. No people visible on top. Far away on the horizon at the right, a large white rescue ship approaches, small in the frame, a little haze around it. Low sun behind thin cloud near the horizon makes a soft bright path on the water. No wreck, no debris, no oil, no aircraft parts in frame.
Photographic and believable, telephoto aerial news photo, true black and white with deep blacks in the swell shadows and clean whites in the sun path, full tonal range, natural film grain, no colour tint. No text, numbers, markings or logos on the boats or ship. No border, no caption, no watermark.
```

### 4. bg-a-gala-atrium

```
Image 4 (16:9 landscape, colour photograph, website reading background):
The Grand Atrium of a modern luxury cruise liner on gala night, February 2020. Camera on an upper balcony tier looking across and slightly down into the open atrium. Four tiers of curved open balconies with glass balustrades and slim brass handrails rise on the LEFT and RIGHT sides of the frame, lit warm amber by small downlights and wall sconces. The MIDDLE of the frame is the open air of the atrium: soft, dim, out-of-focus warm haze with only a faint, low-contrast hint of the far balconies; no chandelier, no bright fixture, no strong line in the middle. Far below, at the bottom edge, a polished marble floor with a small blurred crowd in evening dress, too far and too soft to see any face. A soft violet accent light washes one column or ceiling cove at an edge, subtle. Premium, calm, quiet; nothing is wrong yet.
Photographic and believable, shallow depth of field, gentle film grain, muted warm palette of amber, deep navy shadow and a touch of violet. No cyan or teal. No text, signs, logos, screens or numbers anywhere. No border, no watermark.
```

### 5. bg-a-deck2-corridor

```
Image 5 (16:9 landscape, colour photograph, website reading background):
The aft service corridor on Deck 2 of a modern cruise-research liner, at night, February 2020. Restricted engineering area: narrow, empty, claustrophobic. Eye-level view down a straight corridor of painted steel (off-white walls gone grey, dark grey deck with worn non-slip paint). Overhead: bundled conduits, cable trays and insulated pipes along the ceiling. On the LEFT wall in the foreground, a grey steel electrical breaker cabinet with its door closed, plain, with no labels. Lighting is only dim emergency lights: small warm amber fittings low on the walls at intervals, leaving pools of light on the LEFT and RIGHT walls and deep navy shadow between them. The MIDDLE of the frame stays dark and soft, low contrast: the corridor recedes into gloom, and at the far end a closed watertight steel door shows only a faint, thin violet glow along its bottom edge, small and subtle, not bright. No people. No smoke, no fire, no water.
Photographic and believable, wide lens, slight film grain, muted palette of navy-grey steel, amber and a trace of violet. No cyan or teal light, no fluorescent green. No text, signs, stencils, labels, arrows or numbers anywhere. No border, no watermark.
```

### 6. bg-a-dawn-sea

Generation:

```
Image 6 (16:9 landscape, colour photograph, website reading background):
Open sea at dawn after a winter storm, February 2020. Eye level from low above the water. The storm clouds are breaking up: heavy grey-navy cloud across the top, with a band of soft grey-gold light breaking through near the horizon, slightly off-centre. Long, calm, smooth swells in muted navy-grey, with gentle gold highlights. The MIDDLE of the frame stays soft and low in contrast: hazy horizon, even swell, no sun disc, no bright glare, no strong line. Far off near the RIGHT edge, one small enclosed orange lifeboat (the rounded, fully covered kind from a cruise ship) rides a swell, tiny in the frame, no people visible. Nothing else in the sea: no ships, no debris, no birds. Mood: quiet relief.
Photographic and believable, long lens, gentle film grain, muted palette of navy-grey, grey-gold and a small accent of faded orange. No cyan or teal colour grading. No text, numbers or markings anywhere, including on the lifeboat. No border, no watermark.
```

Edit 1 (image Edit box), the accepted version:

```
Edit this image. The bright gold light break and its gold reflections on the water currently run through the middle of the frame, where a text column will sit. Move the break in the clouds and its gold reflection to the RIGHT third of the frame, near the lifeboat. Make the middle of the frame (sky and sea) soft, even, muted grey-navy with only a gentle warm tint and no bright highlights. Keep the left side dim and calm. Keep the same sea, swell, horizon height, mood, colour palette and the small orange lifeboat at the right edge. No text or markings anywhere. Photographic.
```

### 7. bg-b-office

```
Image 7 (16:9 landscape, colour photograph, website reading background):
A Japanese police investigation office in Tokyo in February 2020, evening, after most staff have gone home. An ordinary government office: grey steel desks pushed together in islands, worn office chairs, desktop PCs with dark monitors (2010s models), wire trays, and tall stacks of paper files and ring binders on the desks. Along the back wall, a wheeled whiteboard with faint, smudged, unreadable marker scribbles and a few blank sheets held by magnets. Fluorescent ceiling panels in rows, about half of them switched off, so pools of soft light fall on the LEFT and RIGHT parts of the room and the MIDDLE of the frame is dimmer, soft and low in contrast. Blinds half-closed on windows at one edge, dusk blue-grey outside. No people.
Photographic and believable, eye-level, slightly soft focus, gentle film grain. Desaturated and soft overall: muted warm greys and paper beige, low contrast, because a light paper-coloured text column will sit over it. No cyan or teal tint, no green fluorescent cast. No legible text anywhere: no signs, posters, labels, file spines, screens, calendars or numbers. No border, no watermark.
```

### 8. bg-r-harbour

Generation:

```
Image 8 (16:9 landscape, colour photograph, website reading background):
Before dawn in February 2020 at a small fishing harbour on one of Japan's Izu islands. View from the end of a concrete quay. On the LEFT, several small Japanese fishing boats (white and pale hulls, short masts, net gear, buoys) moored rafted side by side against the quay, gently rocking. On the RIGHT, at the deepest berth along the outer breakwater and clearly apart from the fishing boats, one white patrol boat about 30 metres long is moored, with no lettering, no numbers, no stripes, no emblem and no flag. Behind it, a small low concrete harbour building with a single lit window (a radio room) glowing warm amber. The MIDDLE of the frame is open dark water and sky, soft and low in contrast: wind ruffling the water surface, a faint first light of deep navy turning to grey along the horizon, dark island hills, no bright lights in the middle. A few quay lamps at the edges. No people. No rain.
Photographic and believable, eye level, gentle film grain, muted palette of deep navy, slate grey and warm amber from the window and lamps. No cyan or teal grading. No text, signs, numbers, registration marks, kanji or logos anywhere, including on boat hulls. No border, no watermark.
```

Edit 1 (image Edit box; returned an A/B pair, candidate 2 used as the base):

```
Edit this exact image. Keep everything identical: framing, fishing boats, quay, hills, sky, water, lights and colours. Only one change: the white patrol boat on the right has small letter-like markings, a thin dark name-plate shape just below its bridge windows and faint marks along the bow hull. Make the patrol boat's superstructure and hull plain white with no markings at all. No text, numbers or symbols anywhere. Photographic.
```

Edit 2 (image Edit box), the accepted version:

```
Edit this exact image. Keep everything identical except the white patrol boat on the right. On that boat: (1) below the row of bridge windows there is still a faint dark strip with letter-like marks; paint it out so that band is smooth plain white paint. (2) Along the forward hull near the bow there are faint small dark marks; paint them out so the hull is smooth plain white. The boat must carry no name, no number, no letters, no symbols anywhere. Do not change the framing, the fishing boats, the building, the lights or the colours.
```

### 9. press-gala-warp (edit of the final #1)

```
Edit this exact image. Keep every pixel of the photograph the same: framing, ship, pier, lights, people, sky, water and tones must stay identical. Add only one thing: a single extra figure standing alone at the railing of the open upper deck near the bow, on the right side of the ship, seen as a dark silhouette against the pale sky. The figure is small, at the same scale as the guests on the gangway, but its silhouette is subtly wrong: slightly too tall and thin, the neck and arms a little too long, the body leaning very slightly out of true, as if the image of it were stretched. Not a monster, no face, no glow; it should be easy to miss at first glance. Stay true black and white. No text anywhere.
```

### 10. bg-a-promenade-storm

```
Image 10 (16:9 landscape, colour photograph, website reading background):
The exterior promenade deck of a modern luxury cruise liner at sea on a winter afternoon, February 2020, as overcast weather turns to storm. Empty, no people. On the LEFT side of the frame: the ship's superstructure wall with a row of large dark windows and a line of teak deck chairs folded and strapped down with webbing against the wall. On the RIGHT side: the white steel railing with a teak handrail, and beyond it a grey, rising sea with whitecaps. The deck boards and steel are wet and darkened, with a dull sheen. The MIDDLE of the frame is mostly heavy grey-navy sky and distant hazy sea, soft and low in contrast, with no bright break in the cloud and no strong lines. Wind is visible only in tight straps and some spray far off.
Photographic and believable, eye level, slight film grain, cold muted palette of slate grey, navy steel and dark wet teak, with a faint warm amber glow from one window at the left edge. No falling rain, no rain on glass, no water droplets on the lens, no lightning, no portholes. No cyan or teal grading. No text, signs, numbers or logos anywhere, including on lifebuoys. No border, no watermark.
```

### 11. press-launch-stage

Preceded in the same message by: "The set has three new press photographs (images 11, 12, 13). Same rules as before, especially: no legible text, logos or banners anywhere; no readable faces; true black and white newspaper wire photo with a full tonal range."

```
Image 11 (3:2 landscape, black and white press photograph):
A newspaper wire photograph from February 2020: the launch of a research technology on board a modern Japanese cruise liner, in the ship's event hall. Taken from the press pit at the foot of a low stage. On the stage: a sleek, smooth, featureless device about two metres tall standing on a plinth, a dark cloth cover being pulled away from it, half revealed. Beside it, two or three executives in dark suits stand at a plain lectern, small in the frame and half-turned toward the device, faces not readable. Plain stage lighting from above, a dark blank backdrop with no banner and no logo. In the foreground, out of focus, the backs of several press photographers holding cameras raised above their heads, one camera flash firing and lighting the stage. Corporate and confident.
Photographic and believable, 35mm lens, true black and white with deep blacks and clean whites and a full tonal range, natural film grain, no colour tint. No text, banners, logos, screens, name cards or numbers anywhere. No border, no caption, no watermark.
```

### 12. press-survivors

```
Image 12 (3:2 landscape, black and white press photograph):
A newspaper wire photograph from February 2020, taken just after dawn at a coastal port's rescue landing area after a ship sinking. Seen from behind a temporary metal crowd barrier at a distance of about 40 metres, long lens. Rescue crew in helmets and life vests carry a stretcher across wet concrete toward an ambulance with its rear doors open. Other survivors walk slowly, wrapped in crinkled foil emergency blankets, supported by crew; all are seen from behind or from the side at a distance, heads down or turned away, no face readable. A few police officers in caps stand by the barrier with their backs to the camera. Harbour light poles and grey overcast sky behind; flat calm water at one edge. The ship is not shown. No wreckage. Sombre and documentary.
Photographic and believable, true black and white with deep blacks and clean whites and a full tonal range, natural film grain, no colour tint. No text anywhere: no writing on vests, helmets, ambulance, barriers, uniforms or signs; no emblems, logos, numbers or flags. No border, no caption, no watermark.
```

### 13. press-apology

```
Image 13 (3:2 landscape, black and white press photograph):
A newspaper wire photograph from February 2020 of a Japanese corporate apology press conference in a hotel function room. Front view from the press seats, slightly above table height. Three male executives in dark suits and plain ties stand side by side behind a long table covered with a white cloth, all three bowing deeply at the same angle, about 45 degrees, hands at their sides, heads down so the tops of their heads face the camera and no face is visible. On the table, a row of several microphones on short stands and a few plain glasses of water. Behind them, a plain blank pale backdrop with no writing, no logo and no banner. In the foreground, the blurred backs of reporters' heads and raised cameras; two camera flashes are firing, throwing hard light and sharp shadows onto the table and the bowing men. Sombre, formal.
Photographic and believable, 50mm lens, true black and white with deep blacks and clean whites and a full tonal range, natural film grain, no colour tint. No text anywhere: no name cards on the table, no writing or logos on the backdrop or microphones, no badges, no numbers. No border, no caption, no watermark.
```

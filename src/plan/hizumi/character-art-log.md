# Hizumi Character Art Log

## Shiraishi Reika

### Character Lock

**Identity.** Shiraishi Reika is a 23-year-old Japanese fourth-year university student. She is slim with ordinary adult proportions. The design uses 157 cm as a height assumption. Her face is a soft oval with slightly full lower cheeks, a gently tapered jaw, a short rounded chin, a small rounded nose, and a small mouth. Her narrow almond eyes have slightly downturned outer corners and heavy upper lids, with thin, nearly straight brows and faint under-eye shading. She carries herself quietly, with her shoulders slightly forward and her arms close to her body.

**Hair and eyes.** Plain straight black hair reaches her collarbones. A long, nearly straight-across fringe lies over the eyes in naturally separated strands. For the v2 trial, a few gaps at eye level are slightly wider and both irises use the same charcoal-gray tone. The rightmost laugh portrait uses two closed eyelid curves.

**Sheet wardrobe and format.** Plain dark gray knit sweater, dark below-knee A-line skirt, black tights, simple flat shoes, and an open dark wool coat. A single clear document folder appears only in the 3/4 Front view. The monochrome sheet has a white background, a left-hand ruler, four full-body views and three lower close-ups. The lower expressions progress from a restrained polite smile to an anxious downward glance and a small genuine laugh.

## Draft v1

[Saved v1 PNG](../../../public/assets/hizumi/images/characters/shiraishi-reika-157cm-draft-v1.png) · 1086 × 1448 px · Built-in ImageGen

### Full Generation Prompt

```text
Create one portrait 3:4 monochrome Japanese light-novel character reference sheet on a pure white page. Use clean fine-to-medium ink contours, delicate facial lines, distinct gray shadow shapes with a few softly blended transitions, restrained gray highlights on near-black hair, and subtle knit and wool texture. Keep the page bright and the clothing folds readable.

Depict the same Shiraishi Reika in all seven drawings. She is a 23-year-old Japanese fourth-year university student, 157 cm, slim with ordinary adult proportions. She has a soft oval face with slightly full lower cheeks, a gently tapered jaw, a short rounded chin, a small rounded nose, and a small mouth. Her narrow almond eyes have slightly downturned outer corners and heavy upper lids, with thin, nearly straight brows and faint under-eye shading.

Her plain, straight black hair falls to the collarbones and is worn loose and unadorned. Her signature is a nearly straight-across fringe of naturally separated strands that falls over both eyes. The tips end around mid-eye level. The strands cover most of each eye, with tiny slivers of iris and lid faintly visible through the narrow gaps. Preserve this fringe shape and length in every applicable view.

Dress her in a plain dark gray knit sweater, a dark below-knee A-line skirt, black tights, simple flat shoes, and a plain dark wool coat worn open. Use distinct grayscale values so the hair, coat, sweater, and skirt read as separate shapes. Keep her shoulders slightly forward and her arms close to her body. In the 3/4 front view only, have her cradle one thin clear document folder with blank paper against her chest, with naturally bent elbows and a readable grip. Keep all clothing and props unmarked.

Place the black serif title “Reika · 157 cm” at the upper left, above the front figure. Put a narrow vertical height ruler along the far left, with even ticks and labels every ten centimeters from 0 through 150, plus a short horizontal marker labeled 157 at her crown. Align 0 with the shoe soles. In the upper section, arrange four equally scaled head-to-toe drawings with matching crown heights and a shared sole baseline. From left to right, place the front view, three-quarter front view, left-facing profile, and back view. Print “Front”, “3/4 Front”, “Side”, and “Back” directly under the corresponding figures in small black serif type.

Across the bottom, place three equal-sized close-ups framed from just above the crown to the upper chest, separated by narrow white gutters. From left to right, show a small closed-mouth polite smile held a little stiffly, an anxious downward glance with lips lightly pressed, and a brief genuine laugh that catches her by surprise, with softly lifted cheeks and lips just parted. Keep the same facial structure, hairstyle, and outfit across the sheet. The title, ruler numerals, and four view labels are the only text on the page.
```

### QC

**FIX for ruler geometry.** The title, major ruler numerals, and four view labels were legible and the only text on the sheet. The 10-to-0 step measured 70 px. The other 10 cm steps measured 46–51 px and the 157 guide was about 7 px below the Front crown.

The full-body lineup and three lower expressions were complete. The narrow eyes, straight fringe and collarbone-length silhouette distinguished Reika from Hina. The Front and 3/4 Front eyes were faint under the hair, and the Side eye was fully covered. The visible hand forms and folder grip were plausible. Occluded digits could not be verified. The user accepted the design and requested matte nose strokes, clearer full-body eyes, and a recalibrated ruler.

## Draft v2

[Saved v2 PNG](../../../public/assets/hizumi/images/characters/shiraishi-reika-157cm-draft-v2.png) · 1086 × 1448 px · Built-in ImageGen local edit of v1 with a coordinate-drawn ruler

### Full Edit Prompt — Retained v1 Retouch

The inputs were the v1 sheet as the edit target and an in-memory placement guide for the ruler. This pass supplied the retained matte nose treatment.

```text
Perform a meticulous local edit of the full monochrome Reika v1 character sheet. Of the two supplied images, the full sheet with Reika and seven drawings is the edit target. The narrow ruler-only diagram is a placement guide for the left ruler on that sheet. Return the edited Reika sheet on its original 1086 × 1448 canvas.

Replace the old ruler completely inside its existing left margin. Treat the ruler-only guide as the new ruler artwork, with its top left positioned at x = 0, y = 65 on the original canvas and its pixels at the original scale. Transfer its black numerals, axis, and tick strokes in place; the guide's white areas do not cover any figure. The horizontal 157 tick must meet the level of the highest Front hair contour (y = 74) and end just to the left of the hair. Retain the existing shared ground line at y = 874. The 0 to 10 distance must match all other 10 cm distances through 150, approximately 51 px each. The 150 to 157 interval is approximately 36 px. Use all labels once: 0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 157. Copy the ruler scale from the guide and remove the displaced old marks.

In just the two small upper faces labeled Front and 3/4 Front, paint a tiny interrupted upper-lid line and a softly darker sliver of iris within an existing narrow opening for each eye. Make both eyes faintly recognizable, the far eye subtler in the turned view. Keep the strands in front of the eyes, the original hair tips and density, and the exact existing eyelid position and gaze. Treat the hair as an untouched layer. Match the restrained, partly hidden eyes in Reika's lower portraits.

On all three bottom portraits, remove the whole shiny gray nose patch and any bright spot on it. Fill the small patch with the local matte skin tone, then indicate the nose at its original position with one short, faint, tapered line or shadow like Hina's simple light-novel nose. Use no dot highlight or gray oval. Give the visible full-body noses the same minimal treatment and keep the profile silhouette. Keep the mouth, blush lines, cheeks, face contours, and every expression as in v1.

Keep all other content registered to the original v1: her face shape, proportions, hair and fringe, all four poses and three expressions, hands, folder, coat, sweater, skirt, tights, shoes, black-and-white finish, size and placement of the seven drawings, gutters, and the white background. Keep the title exactly “Reika · 157 cm” and the four view labels exactly “Front”, “3/4 Front”, “Side”, and “Back” in their present positions. The title, ruler numerals, and four view labels are the only text.
```

### Full Edit Prompt — Fringe and Laugh Revision

The edit target was the retained v1 retouch above. The user requested a trial with a little more visible iris under the fringe and fully closed eyes in the rightmost laugh.

```text
Make a restrained local revision to the supplied Reika design sheet, which is the current edit of v1. Keep the original 1086 × 1448 sheet registration and edit only the small overlap of the front bangs and the eyes. Keep the same Reika, face shape, mouth shapes, posture, wardrobe, hands, folder, pose, linework, grayscale palette and all four full-body and three close-up placements. Keep the newly simplified matte noses.

Thin out a small amount of the foreground fringe directly across each eye by separating a few narrow locks where they overlap the eyes. Keep the long straight fringe silhouette and eye-level length. Keep dark strands in front of both eyes and leave the brows mostly screened. Reveal roughly the lower half of each iris and a sliver of eyelid in the lower-left and lower-middle close-ups, and retain a smaller but recognizable version of those details in both eyes of the upper Front and 3/4 Front figures. In the 3/4 view the far eye can be narrower and dimmer. Keep a subtle near-eye sliver in the profile if its angle allows. Retain the same hair silhouette in the back view. The reveal should be modest and uneven like natural loose strands, with no broad opening or new hairstyle.

Give each visible eye the same natural charcoal-gray iris on both sides, with the same pigment value, dark pupil, thin upper lid and a tiny subdued highlight. Use grayscale only. Keep eye size and shape consistent with the source's tired, narrow almond eyes. Keep the same iris tone between left and right, so differences in cast shadow do not read as different eye colors. Preserve her restrained polite smile in the lower left and downward anxious gaze in the lower middle.

In the bottom-right portrait, Reika's eyes are both fully closed in the same small genuine laugh. Draw two soft closed eyelid curves under the loosened fringe with no visible pupils or whites. Preserve the original mouth opening, cheek shape, and head tilt.

Keep the page white and retain the existing ruler and all text positions. Keep the title exactly “Reika · 157 cm”, the ruler numerals, and the four view labels exactly “Front”, “3/4 Front”, “Side”, and “Back”. These are the only text. Return one edited sheet from the supplied image.
```

### QC

| Check | Result | Readback evidence |
|---|---|---|
| Noses | Pass | All three close-up noses use small matte strokes. The visible full-body nose marks read as minimal. |
| Front and 3/4 Front eyes | Pass | Both views show more distinct eyelid and iris slivers in the existing fringe gaps. The far eye in 3/4 Front reads more faintly. |
| Fringe and close-ups | Pass | The lower-left and middle portraits show more eye detail under the long fringe. The visible irises read as the same charcoal gray, with shading from the strands. The right portrait has two closed eyelids. The Side eye remains obscured by hair in profile. |
| Ruler geometry | Pass | The 157 guide and Front crown are at y=74. The 0 tick meets the ground line at y=874. The 15 decade intervals measure 50.952–50.957 px between raster stroke centers. |
| Text and layout | Pass | The title, ruler numerals, and four view labels are the only text. The four full-body and three close-up drawings retain their v1 positions. |
| Drift against v1 | Pass for visual design | Face outlines, hair length, poses, expression mouths, outfit, hands, and folder placement match v1 on inspection. Fine grayscale texture is slightly softer in parts of the hair and coat. |

**Verdict.** PASS for the v2 draft. The face regions and text were inspected at native resolution, and the full sheet was compared with v1 again. The ruler was verified from the saved pixel rows.

**Ruler trials.** The direct and guide-based ImageGen retouches retained the uneven v1 scale. A separate ruler replacement pass produced a repeated `100` and put `0` above the ground line. The retained retouch was selected for the facial changes and complete text.

**Ruler correction.** The user approved drawing the ruler from the measured pixel coordinates. Tick height follows y = 874 − 800 × cm / 157. The finished ruler uses black serif numerals. The final decoded RGB pixels outside the ruler area matched the last ImageGen output exactly. The v1 PNG retained its original SHA-256.


## Ending draft v1

[Saved Ending draft v1 PNG](../../../public/assets/hizumi/images/characters/shiraishi-reika-157cm-ending-draft-v1.png) · 1086 × 1448 px · Built-in ImageGen · Extra 2, April 2020

The Style 6 crop supplied facial identity and hairstyle. Draft v3 supplied composition, ruler treatment, linework and grayscale finish. The options grid was inspected to confirm Style 6. The ending brief determined the eye values and side, beauty mark, longer hair, posture, expressions and wardrobe. The final prompt is the local correction of the first generated ending candidate (`exec-b6063214-6a38-4050-a495-1f586dee8054.png` in the ImageGen session output).

### Final ImageGen prompt

```text
Perform a precise local correction to a single grayscale Japanese light-novel character sheet of Shiraishi Reika at the end of Hizumi, Extra 2, April 2020. Return the entire corrected portrait 1086 x 1448 sheet. Image 1 is the full generated ending sheet and the sole edit target. Image 2 is the cropped Style 6 face and hair reference only. Image 3 is the earlier v3 line, grayscale and ruler reference only. Work directly from Image 1. Keep the existing composition, zoom, margins, drawing scale, white page, body poses and clothes, charcoal-black hair length past shoulders and long side locks, shadows, linework, and all unmentioned artwork in registration with Image 1. Preserve her adult face shape from Style 6: slim oval defined at the chin, large almond eyes with long upper lashes and subtly downturned outer corners, straight fine brows, small soft matte nose stroke and small soft mouth. Preserve her quiet, tired but recovering expression and more open posture.

Correct only these small zones. First, in the six visible-face drawings, thin the central fringe around the eye line into fine, separated wisps, moving any obstructing strand just off the upper lashes and iris. Retain a delicate see-through fringe across the forehead, tapered central wisps and the long side locks. Keep both eyes fully readable and open wherever the geometry shows both, especially the small Front and 3/4 Front, and the wet-eyed lower-middle portrait. The Side view shows one eye only, fully unobscured by black hair. Preserve pose and anatomy elsewhere. The near eye in 3/4 Front is her anatomical RIGHT (dark brown rendered dark graphite). Its far eye is her anatomical LEFT (pale silver-gray, clearly lighter). Keep the existing rightward three-quarter head turn only as shallow as allows both irises and the small area of her anatomical left lower lip to be seen. The Side view shows her anatomical LEFT, thus its only visible near iris is pale silver-gray. From the front and in the close-ups, page-left iris is dark graphite and page-right iris is pale gray. Both have a dark pupil and dark outer rim, same size and shape when face-on. Keep or clarify these value differences while matching the natural scale of each eye. Keep the bottom row's expressions, left to right: calm small smile, thoughtful with a tiny wet catchlight at the lower lid, genuine soft smile with both eyes open.

Second, make the one small, neat dark beauty mark visibly distinct under her lower lip on her own LEFT side (page RIGHT in Front, 3/4 Front and all three bottom portraits; on the near cheek a little behind the lips in the Side profile). In particular add the unmistakable single dark dot in the tiny upper 3/4 Front face, a little toward page right and slightly below the mouth corner. On the small Front and Side faces, retain the correct dot placement and subtly deepen the dot if needed for legibility. In the three large portraits retain the existing small dark dot position. The Back view remains face-free. Avoid extra marks on clear skin.

Keep the four full-body angles Front, 3/4 Front, nose-left Side and Back, followed by the three lower close-ups. Preserve the off-white knit cardigan, near-white plain blouse, light gray-beige skirt rendered in gray and flat shoes. Preserve the ruler art exactly in place with the common shoe baseline at its 0 mark, evenly spaced 10–150 decade ticks, and 157 aligned with the Front crown. Keep the highest Front hair contour level with the existing y=74 guide line, adjusting a pixel at its top only if needed. No mirror, no new text. The only typography is “Reika · 157 cm”, the existing ruler numbers 0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 157, and the four existing labels “Front”, “3/4 Front”, “Side”, “Back”.
```

### QC pass 1 — native image and detail views

| Zone | Result | Evidence |
| --- | --- | --- |
| Frame and crop | Pass | Four complete head-to-shoe drawings above three head-and-shoulders portraits. Lower cropping is intentional. |
| Views and scale | Pass | Front, three-quarter, nose-left profile and back read distinctly. The shoes use a common ground guide. |
| Face, hair and identity | Pass with small-view limit | Refined oval, tapered chin, almond eyes, fine brows and understated nose and mouth match the Style 6 reference. Thin separated fringe opens the eye area. A few wisps touch the upper eye contours in the smaller views. Long side locks and straight black hair extend past the shoulders. |
| Character and contact | Pass within visible scope | Relaxed shoulders and arms, plausible stance and flat-shoe contact. Occluded digits and far limbs in profile are unverified. |
| Props and wardrobe | Pass | Open pale knit cardigan, white blouse, light-gray long skirt and flats. The optional bag was omitted. No held prop or logo appears. |
| Background and style | Pass | White backdrop, grayscale values and fine dark linework with soft shading and detailed charcoal hair. |
| Expressions | Pass with subtlety limit | Small calm smile, downward thoughtful gaze with small lower-lid highlights, and a warmer open-eyed smile. The middle portrait's eye moisture reads subtly. |
| Ruler | Pass at raster resolution | 0 at the common ground guide. Fifteen 10 cm intervals measure 50.5–51.5 px between tick centers. The 150–157 interval is 35.5 px. The 157 reference stroke and the main Front crown edge both occupy rows y=73–74. |
| Text and extras | Pass | Only the title “Reika · 157 cm”, the ruler numbers 0–150 and 157, and the four view labels. |

| Face view | Iris side and tone | Beauty mark |
| --- | --- | --- |
| Front | Page-left/right anatomical iris reads dark; page-right/left anatomical iris reads lighter. Both eyes are open and discernible. | Small dot below the page-right side of the lower lip. |
| 3/4 Front | Near anatomical right iris reads darker than the far anatomical left iris. Both eyes are discernible at the shallow angle. | Faint dot below and toward the page-right side of the lower lip, visible in the detail view. |
| Side | The one visible iris is on her anatomical left and reads light under a dark lid line. The pupil and rim cannot be evaluated separately with confidence at this scale. | Faint dot below the lip on the visible left side. |
| Back | N/A. Face fully turned away. | N/A. |
| Calm smile close-up | Dark anatomical right and light anatomical left, both open with distinct pupils and outlines. | Clear dot beneath the lower lip on her left. |
| Thoughtful close-up | Dark anatomical right and light anatomical left, both open with distinct pupils and outlines. | Clear dot beneath the lower lip on her left. |
| Genuine smile close-up | Dark anatomical right and light anatomical left, both open with distinct pupils and outlines. | Clear dot beneath the lower lip on her left. |

### QC pass 2 — fresh visual recheck by the same reviewer

| Check | Result | Evidence |
| --- | --- | --- |
| Count and trace | Pass | Seven depictions of one character. Six faces, with both eyes in five, one visible eye in Side, and no visible eye in Back. Six single beauty marks are discernible. Arms, sleeves, hair masses and shoe contact read coherently at sheet size. |
| Angles and continuity | Pass within visible scope | Front and Back are straight-on, 3/4 Front retains a shallow turn, and the left Side presents only its near eye. Wardrobe, proportions and hair length carry across turns. Separation of profile iris rim and pupil is unresolved at native scale. |
| Source and thumbnail comparison | Pass | The four-plus-three arrangement reads at sheet scale. The three bottom portraits share the same hair silhouette and face construction. Light outfit and open posture distinguish the April ending appearance. |
| Editorial review | Pass with recorded limits | No extra text or objects. Enlarged inspection confirms the faint 3/4 Front dot that was unclear in the first generated candidate. Small-view wisps and profile-scale detail limit fine eye-contour verification. |

**Verdict:** Pass for the ending draft at sheet scale, with the small-view eye-detail limits above. One targeted ImageGen repair (R1/3). The eye colors are represented by grayscale values.

## Draft v4

[Saved v4 PNG](../../../public/assets/hizumi/images/characters/shiraishi-reika-157cm-draft-v4.png) · 1086 × 1448 px · Built-in ImageGen

The initial generation used `reika-face-ref-style6.png` for facial geometry and v3 for fringe, wardrobe, poses, placement and ruler. The final call was a targeted edit of the immediately preceding v4 candidate at `C:\Users\super\.codex\generated_images\01a20fad-91af-7451-addb-d74763eaf440\exec-e43c9350-df1d-4128-8dff-9bec8c648df5.png`.

### Final ImageGen Prompt

```text
Edit the attached image and return the entire same 1086 × 1448 grayscale Reika character sheet. Make one small but mandatory visible change. On the third standing figure from the left, the left-facing woman above the label “Side”, ink one sharply defined BLACK beauty spot on the exposed skin under her lower lip. Look closely at her small profile, between nose and chin, at image coordinates approximately (666, 182) measured from the top left. The mouth is near (660, 176). Make a clearly noticeable 2–3 pixel round near-black dot about six pixels below and just inside the profile, visibly surrounded by light skin. This is the same left-side beauty mark already shown in the three large portraits. It must be as clear relative to the small face as the marks in the first and second standing figures. The little dot changes the drawing visibly. Preserve the existing features of this side portrait, including the tiny visible pale-silver left iris under the long black fringe, and keep this profile facing left. The only mark to add is that black dot.

Retain the original full-page composition and all existing other marks: identical v4 Reika facial anatomy, four complete standing views and three chest-up expressions, dark right iris and much lighter left iris with dark pupils and rims in open eyes, the two closed eyes of the laugh, existing mole locations, long fringe partially occluding the eyes, outfits, poses, one folder, white page, and title “Reika · 157 cm”. Preserve the left ruler even 10 cm ticks from 0 through 150 and the exact 157-to-Front-crown alignment. Preserve the only labels “Front”, “3/4 Front”, “Side”, “Back”. Keep the raster registration at the original size, background and overall grayscale drawing. Treat the current pixels outside the one Side beauty mark as fixed. Check that a distinct round dark beauty dot is visible on the top-row Side figure before returning the complete sheet.
```

### QC

#### Pass 1 — Full sheet and face details

| View or check | Result | Evidence |
|---|---|---|
| Front | Pass with detail limit | Dark iris on the viewer's left and lighter iris on the viewer's right. One faint but discernible dot just below the lip on Reika's left. Hair overlap and scale limit confirmation of individual pupil and rim contours. |
| 3/4 Front | Pass with detail limit | The nearer, viewer-left iris reads darker than the farther, viewer-right iris. A small dot lies below and to the viewer's right of the mouth. The folder remains in her arms. Hair overlap and foreshortening limit confirmation of the farther pupil and rim. |
| Side | Pass for location and mark | The visible anatomical left side has one isolated round dot beneath the lower lip, separated from the lip and silhouette by skin. It reads darker and slightly larger than the other small-view marks. The single gray eye sliver is visible beneath the fringe. Its exact pale value, pupil and rim cannot be isolated confidently at this scale. |
| Back | N/A for face | The figure faces away and shows no eyes or mole. |
| Polite smile | Pass | The closed-mouth smile is restrained. The viewer-left iris is dark and viewer-right iris is light, with pupils and rims. One dot lies below the lower lip on the viewer's right. |
| Anxious glance | Pass | The head and gaze point down. The left side of the image shows the darker iris, and the right side shows the lighter iris. One small dot lies below the lip on the viewer's right. |
| Genuine laugh | Pass | Both eyes are closed. Two lash arcs, no visible irises, and one dot below the lower lip on the viewer's right. |
| Facial geometry and fringe | Pass for visual match | Tapered oval, defined chin, longer upper lashes, almond eye openings, matte nose strokes and small mouths follow the Style 6 face crop. The dense v3 fringe still falls across the eyes and leaves narrow openings. |
| Layout, wardrobe and text | Pass | Four head-to-toe views over three chest-up expressions. White page, straight collarbone-length black hair, no accessories, dark knit and open coat, dark skirt, tights and flats. One folder in 3/4 Front. Only the exact title, 17 ruler numbers and four view labels appear. Some coat and hair texture is softer than in v3. |
| Ruler | Fix for strictly equal spacing | All 17 labels appear in sequence. The 157 guide is on raster row 74, aligned with the solid Front crown edge. The antialiased crown edge starts on row 73. The 15 ten-centimeter intervals measure 50.49–51.94 px by sampled stroke centers, against an ideal interval of about 50.96 px. |

#### Pass 2 — Recount and source comparison

| Check | Result | Evidence |
|---|---|---|
| Count and silhouette | Pass | Four standing views, three close-ups, six face marks, one folder and no visible accessories. The standing views and the eye-covering fringe still read like v3 at sheet scale. |
| Sides and expression | Pass with detail limit | The four two-eye views show the same dark-right/light-left mapping where visible. The two frontal close-ups show the contrast most clearly. There is only one exposed eye in profile and neither eye opens in the laughing portrait. The profile spot has a distinct dark center in the native pixels. |
| Ruler and type | Fix for strictly equal spacing | The 157 guide and solid Front crown share y=74. Rechecking the major ticks confirmed slight spacing variation. Title, numerals and view labels are complete, with no extra text. |

**Verdict.** FIX for strict ruler spacing. The saved Draft v4 is the R3/3 candidate and contains the repaired Side mark. The same reviewer performed both passes. The minuscule full-body eye details remain limited by scale and fringe occlusion.

## Shiraishi Shinji draft v1

- Asset: `public/assets/hizumi/images/characters/shiraishi-shinji-168cm-draft-v1.png` (1086 × 1448).
- Status: Draft character design. The sheet uses 168 cm as the working height assumption.
- Sources: `kb/characters/cast_biography.md` §1.4 and `src/content/hizumi/chapters/01.md` lines 35–115 and 193. ImageGen inputs were `shiraishi-reika-157cm-draft-v4.png` for grayscale rendering and sheet layout, and `arai-ryoya-adult-boat-tourist.webp` for adult-male line and tone.
- Generation: Built-in ImageGen. The saved candidate is the initial generation (R0).

### Final ImageGen prompt

```text
Create one new, polished draft character-model sheet for the Japanese light novel Hizumi. The person in all seven drawings is Shiraishi Shinji, Reika's father. This is an original identity designed from the brief. Reference image 1 (Reika sheet) sets the monochrome ink-and-tone rendering and exact sheet arrangement only. Reference image 2 (adult Ryoya) sets the adult-male linework and tone handling only. Do not copy either face, hairstyle, build, costume or pose. The sole family echo in Shinji's face is the slightly downturned outer eye corners described below.

STYLE AND BACKDROP
Portrait page about 3:4, plain clean near-white paper, a Japanese light-novel production reference sheet. Match the Reika sheet's controlled thin ink contours, clean silhouettes, charcoal value blocks and soft grayscale tone transitions. Use Ryoya's precise adult-male contour, fine cloth folds and crisp eye/face lines as a secondary rendering cue. Keep the sheet strictly neutral grayscale. No scenery, decorative borders, panels with frames, gradients behind the figures, logos, watermarks or color accents.

CHARACTER LOCK
Shinji is a 51-year-old Japanese senior electrical and environmental systems technician on a cruise-research liner, a practical, quietly warm single father with understated dry wit. 168 cm for this draft. Broad shoulders, a thick neck, sturdy forearms and thick hands, a solid middle-aged build with a modest soft belly visible in profile. His waist is naturally filled out rather than athletic or strongly tapered, with no exaggerated bulk. He has a broad adult face, slightly loose jawline, visible forehead lines, crow's feet, nasolabial folds, thick brows, and slightly downturned outer eye corners. Short practical dark hair, cropped at the nape and visibly graying at the temples. A straight resting mouth. A faint localized mid-gray tonal change at the nose tip suggests a little flush in grayscale. It should read on the close-ups as soft-edged skin tone, with no hard border or dark cartoon spot. Use the same facial structure, age, hair and proportions in every view.

WARDROBE
One dark navy one-piece work coverall rendered in charcoal gray, sleeves pushed up to mid-forearm, with a clearly blank stitched rectangular name patch on his anatomical left chest (viewer-right in Front). One staff ID card on a light-gray lanyard (the grayscale value of yellow), with a blank card face: no glyphs, marks, photograph, logo, lines or barcode. One small utility tool pouch on his belt, with placement consistent between views. Dark practical work boots. His relaxed uncovered hands are broad and thick, with a few small healed scar strokes across knuckles where the back of a hand is visible. Keep believable finger anatomy and clear wrists.

LAYOUT AND EXACT TEXT
Match the Reika sheet hierarchy. Upper-left black serif title, exactly “Shinji · 168 cm”. Four evenly spaced full-body orthographic renders in one upper row, no overlaps, complete hair and boot silhouettes: “Front”, “3/4 Front”, “Side”, “Back”, in that order with each exact label centered directly below its view. The side is a true left-facing profile. The Front is upright and naturally balanced with arms relaxed beside the torso and the backs of the hands readable. The four views share a single sole baseline and consistent standing scale. Under the labels, place exactly three large head-and-shoulders close-ups with clean gutters, no captions: left straight-faced neutral with level closed mouth, center dry closed half-smile with only one mouth corner rising, right worried frown with brows drawn toward the center and a tense mouth. Keep all three crowns and faces in frame.

Place a narrow ruler at the far left, with its 0 tick at the boot-sole baseline. Draw exactly 17 equally spaced numbered major ticks, ascending from the baseline upward in this precise order: 0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160. Every consecutive interval from 0 through 160 is the same pixel distance. Above 160, place one separate tick labeled “168”, exactly 0.8 of a standard interval above 160. A short horizontal fine guide from 168 ends at the precise top of the Front hair crown. Keep the ruler outside the character silhouettes. The title, four view labels and these ruler numerals are the only text anywhere. No other numbers, writing, or portrait captions.
```

### QC pass 1 — native image

| Zone | Result | Evidence |
| --- | --- | --- |
| Frame and views | Pass | Four complete silhouettes in the requested order share the boot baseline. Three uncaptained head-and-shoulders portraits retain visible crowns and clean gutters. |
| Projection and body | Pass | Front, three-quarter, side and rear turns read at a consistent scale. Broad shoulders and thick neck recur across views. The side silhouette shows a modest soft belly. |
| Face and expression | Pass | Gray temples, forehead creases, crow's feet, nasolabial folds and slightly loose jaw read as early 50s. The close-ups read as neutral, one-corner dry half-smile and worried frown. The nose tip has subtle, soft-edged darker tone. |
| Arms, hands and contact | Pass with detail limit | Visible shoulder-to-wrist contours and relaxed hands read plausibly. The three-quarter near hand shows faint short dorsal marks near the knuckles. Some digit contours overlap or are occluded. Held contact is N/A. |
| Wardrobe and props | Pass | Rolled work-coverall sleeves, boots, right-hip pouch, left-chest stitched patch and light-tone lanyard are present. The patch and card face appear blank at native scale. |
| Background, style and extra content | Pass | Near-white ground, dark workwear values and fine grayscale light-novel linework support the reference layout. Visible text is limited to the title, ruler numerals and four view labels. |
| Height scale | Fix | Labels 0 through 160 in steps of 10 and 168 are present. The 168 guide spans y=72–73 and the first solid front-crown pixels are at y=73. Major intervals from 10–160 measure 44–45.5 px. The 0–10 interval measures 52 px, and the 160–168 interval measures 33.5 px against about 36 px on a linear grid. |

### QC pass 2 — fresh visual and pixel recheck by the same reviewer

| Check | Result | Evidence |
| --- | --- | --- |
| Count and trace | Pass with detail limit | Four figures, three expressions and seven visible hand silhouettes across the standing views. The far-side hand in profile is naturally occluded. Finger counts and exact scar placement are uncertain where contours merge or the marks are faint. |
| Character and wardrobe across views | Pass | Hairline, thick brows, heavy neck and coverall details carry across rotations. The pouch remains on the anatomical right where visible. The blank patch and badge are distinct in the Front and 3/4 Front views. |
| Thumbnail and lettering | Pass | The sheet reads from title and turnaround to expressions. All four view labels and 18 ruler numbers are present, with no added labels or writing. |
| Ruler and selection | Fix | Native-pixel remeasurement confirmed the uneven bottom interval. Three targeted ImageGen corrections did not resolve it. R1 and R2 shifted the first solid crown pixels below the guide; R3 widened the bottom interval to 53 px and shifted the guide below the crown. R0 was selected for its crown-guide alignment and closer overall scale. |

**Verdict.** FIX for strict ruler spacing. The saved image is a draft reviewed at native size and thumbnail size. Three correction attempts were assessed through R3/3.

## Shiraishi Shinji draft v2

- Asset: `public/assets/hizumi/images/characters/shiraishi-shinji-168cm-draft-v2.png` (1086 × 1448).
- Status: Draft character redesign. The visual redesign is present; the height ruler requires correction before use as a measurement reference.
- Sources: `kb/characters/cast_biography.md` §1.4. Shinji v1 supplied the outfit, poses, layout and line and tone. The Akihiro sheet was a negative identity reference. Reika v4 supplied only the slight downward tilt of the outer eye corners.
- Generation: Built-in ImageGen. The saved candidate is R3/3. R3 used the initial v2 output (R0) as its sole visual input.

### Final ImageGen prompt

The R0 prompt established the drawing used as the source for the selected R3 edit.

```text
Edit the first reference into one portrait 3:4 character-model sheet, Shiraishi Shinji draft v2 for the Japanese light novel Hizumi. All seven drawings show the same 51-year-old Japanese man, Reika's father and a senior electrical and environmental systems technician. Redesign his face, hair and build across the entire turnaround and all three expressions. Keep the first reference's outfit, pose direction, page structure, crops, lettering style and finish.

REFERENCE ROLES
Image 1, Shinji v1, is the edit target and sole source for wardrobe, poses, sheet layout, linework and tone. Replace its facial structure, hairstyle and body shape.
Image 2, Tanaka Akihiro, is a negative identity comparison only. Exclude his long lean face, angular jaw, high cheekbones, swept-up spiky dark hair and handsome athletic silhouette. Do not borrow anything else from image 2.
Image 3, daughter Reika, contributes only a faint family resemblance in the gently lowered outer eye corners. Keep Shinji's eyes age-appropriate and considerably smaller and heavier-lidded. Do not copy Reika's hair, wardrobe, facial proportions, marks or expression.

STYLE AND BACKGROUND
Follow v1's clean controlled Japanese light-novel ink outlines, charcoal value blocks, restrained soft grayscale modeling and fine cloth folds. Strict neutral grayscale. Keep the plain near-white ground, substantial separation between the four upper figures, and slim white gutters between the lower close-ups. Preserve the existing page proportions and margins.

CHARACTER LOCK
A familiar, unglamorous working father of about 51, quietly warm and visibly tired. His head is broad and round rather than long, with full fleshy cheeks, low soft cheek contours, a rounded soft jaw, a slight double chin and a short thick neck. Small kind eyes taper slightly downward at the outer corners under heavy upper lids, with actual lower-lid bags, crow's feet and readable fine forehead creases. Medium-thick softly shaped brows. Broad nose with a soft, localized slightly darker gray at the tip to indicate a faint flush in monochrome, without a spot or blush stripes. The resting mouth is a closed, almost straight line. He has a very short, low-profile practical crew cut, closely clipped all around with no long forelock, no swept-up volume and no spikes. Salt-and-pepper black hair is distinctly grayer through the short sides and subtly receded at both temples.

BODY AND OUTFIT
Compact, 168 cm, modestly heavyset with a softly rounded belly, no obesity and no athletic V taper. Make his belly read in the straight Front from the rounded waist silhouette and fabric drape, in 3/4 Front from the front-quarter contour, and in Side from a gentle forward projection above the belt. Give the Back the same filled-out waist, soft broad shoulders and medium, sturdy proportions. His chest is soft, his shoulders broad without defined musculature, his forearms thick and his work-worn hands broad, with a few tiny healed knuckle scars visible where pose and scale allow. Do not pinch the waist or add muscle definition. Retain the v1 dark navy one-piece coverall in charcoal-gray tones, pushed-up sleeves, boots, pockets, belt and small pouch on his anatomical right hip, blank stitched rectangular patch on his anatomical left chest and light lanyard with blank staff card. Both blank fields are smooth empty surfaces with no photo, lines, glyphs, logo or barcode.

LAYOUT, EXPRESSION AND TEXT
Top-left serif title exactly “Shinji · 168 cm”. In the upper row preserve four evenly separated head-to-sole views, in this order, with their labels centered below the shared sole baseline: “Front”, “3/4 Front”, “Side”, “Back”. Match v1's rotation and relaxed hand positions, including the left-facing true profile. The front crown is level with the top height guide. Below the labels place exactly three large uncaptained head-and-shoulders close-ups in v1's framing and angles. Left is neutral with a level straight closed mouth, center is a dry closed half-smile where exactly one mouth corner lifts and the other corner is relaxed and level, right is a worried frown with pinched brows and downcast concern. Keep the same face, age, low crew cut, hairline and neck across every view.

At far left use a linear ruler with exactly seventeen equally spaced major ticks, each 10 cm apart, labeled bottom to top 0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160. Keep 0 directly on the shared boot-sole baseline and make the 0-to-10 gap identical to all other major gaps. Position ticks at y = baseline minus (n / 168) times (baseline minus front-crown y); do not stretch the lowest interval. Put the separate “168” tick exactly 0.8 of one major interval above 160 and draw a thin horizontal guide that meets the top of the Front hair crown. Use a clean, uniform scale and keep numbers out of silhouettes. The title, these ruler numbers and the four view labels are the only text. No close-up captions, icons, signatures, watermark, decorative copy or added objects.
```

The following R3 prompt produced the saved image.

```text
Create a revised print-ready copy of this exact Hizumi character sheet using the image as a reference. The seven character drawings, positions, work coveralls and accessories, crop, three facial expressions, and top-left title “Shinji · 168 cm” are already correct. Recreate them as faithfully as possible. Preserve the shared standing floor line and the four labels “Front”, “3/4 Front”, “Side”, “Back”.

The single change is typographic: at the left, set a new accurate linear scale in the empty strip between the sheet edge and Front's body. Use the ink crown of the Front and the sole baseline as immovable anchor points. Lay out the vertical scale by SUBDIVIDING this exact anchor distance in the ratio 10:10:10:10:10:10:10:10:10:10:10:10:10:10:10:10:8 from bottom to top. As a visual emphasis, the first segment between 0 and 10 must look the same height as 10–20 and 20–30, with 10 distinctly lower than in the supplied picture. Label in order from bottom to top on the left: 0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160. Set “168” at the top of the head, and draw a thin guide that touches the crown without a visible white gap. Keep all marks and labels registered to the new equally spaced grid regardless of their input positions. Set the body of each numeral centered on its own tick. Dark serif type, plain white paper. Only the original title, the eighteen scale numbers and the four view labels may appear.
```

### QC pass 1 — native-size image

| Zone | Result | Evidence |
| --- | --- | --- |
| Frame and crop | Pass | The four standing views show complete crowns, hands and boots. Three large close-ups retain the original head-and-shoulder arrangement and clean gutters. |
| View and proportions | Pass | Front, 3/4 Front, left-facing Side and Back read at consistent standing scale. Front suggests a slight belly through the filled waist and drape above the belt. It becomes clearer at 3/4 and projects gently in Side. Back carries the same filled waist and soft shoulder shape. All four read as modestly heavy without exaggerated bulk or visible muscle definition. |
| Face, hair and age | Pass | Full cheeks, soft jaw, slight double chin, broad nose and short thick neck give a rounder silhouette. Heavy lids, lower-eye bags, crow's feet and forehead lines suggest the early 50s. The low crew cut shows short gray sides and a mildly receding temple line. The faintly downturned outer eye corners carry the intended Reika echo. |
| Expressions and flush | Pass | Neutral rests on a nearly level closed mouth. In the center close-up the viewer-left corner turns up subtly while the opposite corner stays relaxed. The right portrait draws the brows and gaze down into a worried frown. A restrained soft gray value at the nose tip suggests the flush in monochrome. |
| Arms, hands and contact | Pass with detail limit | Shoulder-to-wrist contours follow the relaxed poses and the exposed forearms and hands read as thick. Faint dorsal marks are visible in 3/4 Front. The individual knuckle scars and overlapping or occluded finger tips cannot all be confirmed at sheet scale. Held contact is N/A. |
| Wardrobe and accessories | Pass | One-piece charcoal rendering of the dark navy coverall, pushed-up sleeves, work boots, belt pouch, lanyard and card remain visible where the angle allows. The chest patch and card have blank faces in Front and 3/4 Front. |
| Style, ground and extra content | Pass | Fine linework, dark cloth masses, soft gray modeling and clean near-white ground match the source treatment. The only lettering is “Shinji · 168 cm”, the scale numbers and the four view labels. |
| Ruler | Fix | The numerals 0 through 160 in tens plus 168 appear once each. Zero shares the sole baseline. The 168 guide spans approximately y=72–74, while the first dark Front crown pixels are at y=78. The 0–10 gap is about 52 px and the other 10 cm intervals are about 44–46 px. The 160–168 gap is about 34 px and also does not land the crown at the marked height. |

### QC pass 2 — fresh comparison and pixel recheck by the same reviewer

| Check | Result | Evidence |
| --- | --- | --- |
| Side-by-side identity comparison | Pass | Shinji's face reads broad and soft with full cheeks and a rounded lower jaw. Akihiro has a longer, leaner face with a sharply angled jaw and more pronounced high cheekbones. Shinji's low gray-sided crew cut contrasts with Akihiro's raised, swept, pointed dark hair. Shinji's soft chest, rounded midsection and broad waist contrast with Akihiro's lean, athletic silhouette. The shape differences recur in the standing views and close-ups. |
| Count and trace | Pass with detail limit | Four full figures, three close-ups and seven visible standing-hand silhouettes. The far hand in Side is plausibly occluded. The visible arms track to their own shoulders, the pouch stays on the anatomical right where visible, and the close-ups repeat the same hairline and facial structure. Exact scar and digit details are scale-limited. |
| Thumbnail, expressions and type | Pass | The title, lineup and three expressions read in order. Native-scale recheck confirmed the subtle one-corner smile and empty patch and card. Only the specified title, four labels and eighteen scale numbers are visible. |
| Ruler and selection | Fix | Pixel recheck confirmed both the spacing defect and the crown mismatch. R1, R2 and R3 each targeted the ruler. None resolved either criterion. R3 retains the requested character, wardrobe and sheet arrangement and is the saved draft. |

**Verdict.** FIX for the ruler. Both passes agree. The redesign was reviewed at native and sheet scale against the brief and the supplied references. Exact height cannot be established from the drawing. Repair attempts reached R3/3.

## Takahashi Hina (Hizumi) draft v1

- **Setting:** February 2020, age 23, gala welcome MC aboard the cruise liner.
- **Asset:** `public/assets/hizumi/images/characters/takahashi-hina-162cm-hizumi-draft-v1.png`
- **Generation:** Built-in ImageGen. One workspace deliverable, saved from repair 3 of 3 at 1086 × 1448. SHA-256 `4b634799aaef9241d3229250d33630ddb8629425fde54a31e32d38dc2621db49`.
- **Source scope:** Tsukinomi reunion sheet for Hina identity and proportions. Terrace, beach revision, and glasses-wave color images for the face, visible eyes, wavy hair texture, and small white bow. Reika v4 for monochrome drawing and sheet layout. Cast biography §1.2 and Chapter 01 lines 683–686 and 833–847 for role, gala outfit, props, and backstage context.

### Base generation prompt

```text
Create one original portrait 3:4 Japanese light-novel character turnaround sheet for Hizumi. Subject: Takahashi Hina at age 23 in February 2020, a fourth-year university student working as a cruise-liner booth intern and gala welcome MC. She is the same Hina as in the first four references, one year older than reference 1, with the same slender adult build and 162 cm presentation. Image 1 (hina-adult-reunion) supplies only Hina's identity continuity and full-body proportions. Images 2–4 (terrace, beach, glasses-wave) supply only her face geometry, eyes where visible, natural wavy hair texture and small white bow. The terrace and beach faces are the primary models for the eyes and face. Preserve her soft compact oval, gentle tapered jaw and small softly pointed chin, warm dark almond-shaped eyes with clear dark irises and delicate lifted outer lashes, relaxed fine curved brows, small lightly drawn nose and subtle smile. Her dark brown-black hair has the same off-center sweep and soft wave, pinned smoothly with the swept front sections secured into a compact low chignon at the nape, with no loose strands and no heavy straight fringe. Keep the signature tiny white ribbon-bow clip above and just behind her anatomical left ear, at the side of the updo; this is viewer-right in Front and viewer-left in Back. Show it where that side is visible. Omit eyewear, old outfits, their jewelry, background and color.

Image 5 (Shiraishi Reika v4) supplies only the graphic layout and finish. Use its matching portrait-sheet proportions, white background, serif typesetting, fine understated linework, smooth low-contrast grayscale tone and restrained soft shading, dark matte fabrics with legible seams, hair fine-strand highlights, and no scenery. Do not transfer Reika's facial geometry, beauty mark, eye differences, dense straight fringe, silhouette or clothes. Draw Hina at the same adult proportion consistently in all turns, with a distinctly brighter approachable face, both eyes warm and cleanly visible under a swept forehead, hair off the neck and white bow. Use ONLY neutral grayscale.

Use the Reika v4 layout precisely: serif title at top left, four evenly spaced full-body orthographic-like views from crown to shoe on the shared horizontal baseline, two front views then left profile (nose points left, her left ear is visible), then true back, and a lower row of three large unboxed, evenly spaced head-and-shoulders studies. Each view label is centered directly below its own figure. Close-ups left to right: poised, bright on-stage MC smile with engaged eyes and composed posture; quietly tired backstage look, lower lids and a tiny relaxed parting of the lips suggesting a soft sigh; a genuine warm smile with happily curved eyes and relaxed cheeks. All are the same face and discreet low chignon in the same clothes. Expression studies have no captions.

Gala MC outfit: fitted tailored navy jacket and knee-length pencil skirt rendered in charcoal gray, plain white blouse, sheer nude stockings represented in light gray, black closed-toe high heels. No coat, jewelry, logos or name badge. In BOTH Front and 3/4 Front, a single wireless handheld microphone sits in her anatomical right hand (viewer-left in Front); a small thin stack of blank cue cards sits in her anatomical left hand (viewer-right in Front). Leave visible space between the arms and torso around the props, preserve natural thumb/finger grips, no marks on the cards. Two small adhesive-bandage wraps at the tips of two visible fingers of the left hand; miniature and believable. Side and Back can use relaxed hands and no visible props to show the costume.

Typography whitelist, exactly: title "Hina · 162 cm", figure labels "Front", "3/4 Front", "Side", "Back", and the permitted height values. Height ruler geometry is an actual measured scale: left vertical ruler; its y=0 height is the line the soles of all four figures stand on. Place regular horizontal ruler ticks at exactly 0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160 cm, using equal pixel spacing between adjacent ticks. Seventeen regular labeled ticks with values increasing from bottom to top, and one separate top tick labeled 162. The 162 tick is exactly 1/5 of a 10 cm interval above 160; its thin horizontal crown guide terminates precisely at the top of the Front figure's hair. Construct height geometry from the 0 baseline and crown endpoints before placing the regular ticks: if the baseline is at 60% down the canvas and the crown at 5%, then the pitch is (60%-5%) × 10/162, and 160 is very near 162. The 160 and 162 number labels may stagger horizontally so both fit, but keep their actual tick marks at their correct y positions. Use a narrow ruled gutter with clear readable numbers and a uniform spacing like the Reika layout. Permitted ruler labels only, no skip/duplicate 10 cm steps and no other words, watermark or subtitle. Match Reika's quiet presentation and balanced whitespace.
```

### Final prompt used for the saved candidate

The edit target was the Hina sheet from repair 2. Reika v4 was the second input and supplied ruler and diagram styling.

```text
Precision technical graphics correction to one monochrome Hina character sheet. Image 1 supplies the finished Hina sheet. Preserve all seven Hina drawings, their placement and visual qualities, white bow on her anatomical left, neat low chignon, business suit, blank cue cards, microphone, tiny fingertip bandages, all four view labels and the title Hina · 162 cm. Image 2 supplies the technical design convention for a ruler inset: use the same fine black cross ticks and LEFT-aligned ruler gutter placement as image 2, with numbers on the LEFT side of the vertical line. Render a NEW ruler in that style using Hina's 162 cm height. The ruler must be visually distinct from image 1's old right-labeled ruler, which should be erased completely.

The key two intersections should look like this: at the bottom, a clean L, with 0 printed LEFT of its bottom corner at the soles, with no tick floating above the corner. At the top, a second L rotated vertically, with the 162 label printed just above the top line, and its horizontal line at the maximum height of the Front hair. As a visual guide place ruler axis at x about 73, floor corner at y about 895, and top corner at about y=76 on the 1086x1448 layout. The top 162 horizontal rule should stop when it touches the uppermost hair tip, and the floor line should run under all figures as it does in image 2. The 160 tick sits roughly 10 pixels below the top corner (one fifth of a normal interval), then each 10 cm step is about 51 pixels; place the 17 regular ticks in this evenly spaced sequence. Show every label exactly once: 0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 162. The numbers for 0 and 162 must be tied to the two corner lines. This is the only edit to the sheet. Preserve the four labels Front, 3/4 Front, Side, and Back. No additional type.
```

### QC pass 1

| Zone | Result | Evidence |
| --- | --- | --- |
| Frame and crop | Pass | Four full-height turns with shoes in frame, three unboxed close-ups, title upper left and readable captions. |
| Camera and perspective | Pass for the turnaround | Front, three-quarter front, left profile and back read distinctly. The scale calibration is assessed below. |
| Character | Pass for recognition | Compact oval, gently tapered chin, soft brows and warm dark eyes are consistent with the terrace and beach references. Hina reads distinctly from Reika through the fuller swept forehead, warm expressions and pinned hair. |
| Contact | Pass where visible | The foreground fingers wrap the microphone barrel and rest across the face of the cue cards in both carrying poses. Hidden digits are unconfirmed. |
| Held props | Mixed | Each carrying pose has one wireless mic in Hina's right hand and a thin unlettered card stack in her left. Two separate fingertip plasters cannot be verified at native resolution. |
| Background and text | Pass | Plain pale background with the title, four view labels, and ruler numbers. No visible extra writing, badges, logos or card text. |
| Style | Close visual match | Reika v4's monochrome values, understated outlines, soft fabric tones, serif type and sheet structure carry across. Hina's hair has somewhat stronger highlight and edge contrast. |
| Brief fidelity | Fix | All three intended expressions read. Dark fitted suit, white blouse, pencil skirt, light stockings and closed black heels are visible. The low chignon is tidy and the bow is on the correct anatomical left in Front, three-quarter and Side. Its placement is unconfirmed from Back, where no bow is visible. The ruler fails the geometric requirement. |
| Unrequested changes | Pass | No eyewear, jewelry, insignia, scenery or additional figure. |

### QC pass 2

| Check | Result | Evidence |
| --- | --- | --- |
| Count | Pass for visible objects | Four full figures, three close-ups, two microphones and two card stacks. All labels from 0 to 160 by tens and a separate 162 label appear once. |
| Trace | Mixed | Both carrying figures show plausible shoulder-to-grip paths. The close-ups show the same left-side clip and the Side and Back show the nape chignon. No clear pair of bandage wraps is visible in the native hand-detail inspection. |
| Turnaround geometry | Fix | The 0 tick shares the ground rule at y≈894.5. The 10 tick is at y≈812, creating an 82.5 px bottom interval. Other regular intervals are 45–50 px and the full floor-to-crown span calls for about 50.6 px per 10 cm. The 162–160 interval is 24 px, with an expected value of about 10.1 px. The 162 guide is at y≈85.5 and touches the slope of the Front hair. The crown is at about y=75–78 depending on the dark-pixel threshold. |
| Source comparison | Pass for the character read | The case-specific outfit and pinned waves match the gala brief. The face keeps a recognizable resemblance to the supplied Hina images and reads distinctly from Reika. Drawing style is visually close, with the contrast difference noted above. |
| Thumbnail | Pass for hierarchy | The four turns and three expression studies read in order. The two held props are distinct and the white clip is readable in the large portraits. |
| Editor | Fix | Even ruler pitch and crown alignment remain unmet after the third repair. Native pixels cannot confirm two distinct fingertip plasters. |

Both passes were performed by the same reviewer. Pixel measurements confirm the spacing and crown-placement faults. The absent Back-view bow may be occluded at the side of the head, so the image cannot verify its placement from that view.

**Verdict: FIX — draft retained.** The major ruler fault persists after R3/3. Two fingertip plasters and the clip's visibility from Back remain unconfirmed.

## Draft v5

**Asset.** `public/assets/hizumi/images/characters/shiraishi-reika-157cm-draft-v5.png` (1086 × 1448 PNG). Draft v4 was the edit target and source for the face, rendering and sheet. Draft v1 was supplied only as a reference for eyelid-relative fringe length and coverage.

### Final prompt — built-in ImageGen, R3/3

```text
Edit Image 1 only: Shiraishi Reika Draft v4, 1086 × 1448, original grayscale. Return that same complete image with a minute local overpaint. Treat the input as a flattened source plate, using its pixels directly. Restrict paint to six very small patches where the current fringe ends against the eyes. Preserve the unselected original raster exactly, particularly the lettering and tick-mark strokes across the left ruler, the baseline, the title and the four view labels. Keep each tick at its existing y position. Do not resynthesize the page, type, ruler, clothing or face. Image 2 (v1) is a guide only for fringe coverage relative to the lower eyelids.

Use the existing straight black v4 strands as roots and extend and fill their tips so the fringe hangs in front of most of both eyes. The tips should finish around the lower eyelid, with the same eyelid-relative length as v1 and noticeably denser coverage than v4. Work along the eye bands only: the three leftmost head views at the top, and the left, center and right close-ups along the bottom. Feather with the v4 pencil/ink strand texture, staying above the noses, and keep the original black hair silhouette and its collarbone length. In the bottom-left polite smile and bottom-center downward glance, a fine opening between strands must show a small dark charcoal iris slice on viewer-left (her anatomical RIGHT) and a small, distinctly pale silver-grey iris slice on viewer-right (her anatomical LEFT). The gaps should read as thin slits with most of each original eye occluded. In the three small standing face views, the eyes can be nearly hidden. In the rightmost laugh portrait keep both eyes closed behind the extended fringe and preserve visible fragments of the closed lash arcs.

Keep the refined oval, defined chin, almond eyes and long lashes wherever visible, small nose and mouth, and all six existing lower-lip moles exactly where they were on the anatomical left of the face. Keep all poses, hands, expressions, coat, sweater, skirt, tights, flats, single folder, four standing views, three close-ups, white background, untouched back view, and the title “Reika · 157 cm” and original “Front”, “3/4 Front”, “Side”, “Back” labels. Add no text.
```

### QC

#### Pass 1 — Native-size zone review

| Zone | Result | Evidence |
|---|---|---|
| Frame and layout | Pass visually | Four standing views and three close-ups retain their v4 order, framing and relative placement. |
| Camera and poses | Pass visually | Front, three-quarter, side and back poses read as in v4. The expressions and gaze directions remain distinct. |
| Fringe and eyes | Pass visually | The face-bearing views have denser, longer coverage than v4. Tips fall around the lower eyelids, with a few falling slightly below, close to the level seen in v1. Both open-eye close-ups show under-strand iris fragments, with the darker anatomical right on viewer-left and the pale anatomical left on viewer-right. The standing eyes are largely obscured. The laugh retains two closed lash arcs and shows no irises. |
| Face and marks | Pass visually | The v4 oval, chin, small nose and mouth, and visible lash shapes remain recognizable. A small lower-lip mark appears on Reika's left in all six applicable views, including the profile. The small standing Front mark is faint. Hair occlusion prevents confirming the covered eyelid contours. |
| Contact and props | Pass visually | The front keeps its clasped hands. The three-quarter pose holds the single folder against the torso. |
| Wardrobe and finish | Pass visually | The coat, knit, skirt, tights, shoes, straight collarbone-length silhouette, and grayscale finish read as in v4. |
| Background and text | Pass visually | White page, exact title “Reika · 157 cm”, four existing view labels, and 17 ruler numbers are visible. No extra text was found. |
| Ruler | Fix for exact preservation | The 157 guide remains near raster row 74. Ink-weighted major tick centers differ from v4 by up to about 0.28 px in the sampled strip. Sampled 10 cm intervals range from 50.39 to 51.56 px. V4 already had slight spacing variation. |
| Untouched pixels | Fix | A same-size pixel comparison detects changes beyond the fringe, including title strokes, ruler ink and tonal differences in the back coat and folder. |

#### Pass 2 — Recount and source comparison

| Check | Result | Evidence |
|---|---|---|
| Count, pose and silhouette | Pass visually | A fresh sheet-scale read found four standing views, three close-ups and one folder. The face crops and outer silhouettes read as in v4. |
| Hair, eye sides and marks | Pass visually | Native-size comparisons confirm more lower-eye coverage than v4, close to v1, and two-tone iris fragments in both open-eye portraits. The closed lash arcs are visible in the laugh. The six marks remain on the intended side, with the standing Front mark faint. |
| Retained graphics and pixels | Fix for exact preservation | The ruler numbers, view labels and title stay readable. Rechecking the standing Back garment and ruler against v4 confirms differences outside the intended edits. |

**Verdict.** FIX for exact preservation outside the fringe. The R3/3 draft was selected for its close-to-v1 coverage and readable iris fragments. R0 extended some locks too far below the eyelids. R1 exposed too much of the irises. R2 retained broad gaps in parts of the close-ups. The same reviewer performed both QC passes. Eye details in the tiny standing views remain unconfirmed due to intentional hair occlusion.

## Takahashi Hina (Hizumi) draft v2

- **Setting** — February 2020, everyday exhibition booth reception aboard the ship.
- **Asset** — `public/assets/hizumi/images/characters/takahashi-hina-162cm-hizumi-draft-v2.png`. Built-in ImageGen, initial generation plus three targeted repairs. Saved repair 3 at 1086 × 1448. SHA-256 `ca65f4dca8d9563984a2d4744cb03450b25fcfd75ea011d30918290f456c7e92`.
- **Canon** — Chapter 03 lines 137–139 and 305 establish the reception role, new black polo and chest name badge. Chapter 01 lines 405–413 supports the shared booth polo. The sheet uses the brief's blank badge and pass.
- **Source roles** — The terrace, beach revision, and glasses-wave images supplied face and loose hair only. The adult reunion sheet supplied identity continuity and 162 cm proportions. Reika v4 supplied monochrome rendering and sheet layout. The earlier Hina v1 was inspected for relevant workwear and hands, then translated into prompt direction because the tool accepts at most five image paths. The final edit used the built-in repair 2 output `exec-46ec5d81-7d78-4a67-9a37-17011ab9a26a.png` as image 1 and `shiraishi-reika-157cm-draft-v4.png` as image 2.

### Final ImageGen prompt

```text
Make a production-ready revision of image 1, the portrait Hina character sheet. Image 2 is Reika v4 and defines the exact sheet layout, near-white paper, monochrome rendering, and engineering-ruler design ONLY. All character identity comes from image 1. Preserve the same soft adult Hina, long dark loose wavy hair, swept soft fringe, delicate narrow braid and small white clip on her anatomical left, black polo, totally blank left chest badge, blank lanyard pass, watch, dark trousers, low pumps and optional blank leaflet stack. Keep all four turnarounds and all three different expressions, left to right: warm smile, quietly tired eyes looking aside, eyes-closed genuine laugh. Maintain neutral grayscale throughout.

REDRAFT the entire page ruler as a new evenly ruled graphic in the left margin. It is essential that the long gap above the old baseline DISAPPEARS. Build a fresh scale from the ground line upward, without tracing any ruler or number positions from image 1. Use 16 identical spaces from 0 to 160, plus one short space of one fifth from 160 to 162. Use the near-exact layout of reference 2, approximately 1086 x 1448 pixels with the 0 line at y=884 and the Front hair crown at y=74. It is fine to move and scale the four full-body drawings together as a unit so their shoe soles touch this same y=884 and the highest point of Front hair is exactly at y=74. Keep the lower portrait row in the page proportions of reference 2. The arithmetic is simple: from y=884, rise precisely 50 pixels for each 10 cm. Treat the numbers as this locked placement list. Going UP from bottom: 0=y884, 10=y834, 20=y784, 30=y734, 40=y684, 50=y634, 60=y584, 70=y534, 80=y484, 90=y434, 100=y384, 110=y334, 120=y284, 130=y234, 140=y184, 150=y134, 160=y84, 162=y74. Do not push zero away from the group: it is one ordinary gap from 10. Each number 0–160 appears to the left of the vertical ruler. The 162 number appears above the single horizontal line at y=74. Draw one continuous, thin, perfectly horizontal 162 line from the top of the left ruler to the highest Front crown, at exactly the same height as the top of the hair. There must be no extra lower crown guide. Draw the fine 0 baseline under the soles, as in image 2. Center all regular labels at their own tick height. The measurements are instructions and never printed.

Make the FRONT left hand (the watch hand on page right) easy to read without a detail inset: have it hang naturally beside the hip, rotated subtly toward camera so the thumb and fingertips are separate rather than overlapping edge-on. Put exactly two unmistakable small light gray bandage wraps at the distal tips of her index and middle fingers. Each is a distinct light strip with a visible edge. Empty thumb, ring finger and little finger. Keep both wrists and all the lengths and proportions plausible. On the 3/4 view, two small separate gray wraps may be visible on the left hand beneath the blank leaflets when the fingertips face camera. Keep the quiet neutral gray contours and shading of image 2.

Keep the left-aligned heading exactly “Hina · 162 cm” and the centered view labels, in order, exactly “Front”, “3/4 Front”, “Side”, “Back”. Only those words and approved ruler numbers appear. No expressions captions, decorative letters, logos, marks on the cards or name badge, signatures, scenery or watermarks.
```

### QC pass 1 — Saved image at native resolution

| Check | Observation |
| --- | --- |
| Layout and text | Four full-body views and three uncaptioned close-ups. The serif title reads “Hina · 162 cm”. The four view labels and all required ruler values are present. No extra visible text, logo, or mark inside the badge, pass, or leaflets. All four figures have complete head-to-shoe framing. |
| Uniform and props | Black short-sleeve polo, blank badge on Hina's left chest, separate blank lanyard pass, dark slim trousers, closed-toe low pumps, and one plain wristwatch. The optional blank leaflet stack appears in 3/4 Front. |
| Hands and plasters | Relaxed hand silhouettes and leaflet grip are plausible. Front and 3/4 Front native crops show small band-like marks on the watch-side hand. Two clearly separate plasters specifically on the distal index and middle fingertips cannot be confirmed at native size. Some digits are overlapped. |
| Scale geometry | Sampling the raster from the left gutter gave 160 at y=108.5, 10 at y=871.5, and the 0 baseline at y=943.5. The 15 regular gaps from 160 through 10 measure 50.0–53.0 px. The 10→0 gap measures 72.0 px. The 162 guide is at y=91.5. The first visible Front crown pixels are at approximately y=80, placing the guide about 11.5 px below the crown. The guide-to-160 gap measures 17.0 px. |

### QC pass 2 — Source and continuity comparison

- **Face and hair** — Visually consistent with the colour references in soft compact oval, tapered chin, dark eyes, curved brows and gentle smile. The swept fringe and loose waves extend past both shoulders. The small white bow and fine braid sit on Hina's anatomical left where visible. The waves, open face and accessory distinguish her from Reika.
- **Expressions** — Welcoming open-eyed smile, quiet tired side glance, and eyes-closed open laugh read in the intended order. Uniform and hairstyle carry through the views.
- **Reika v4 comparison** — Visually monochrome with soft shading, a white field, upper-left serif title, left ruler and the same 4-over-3 structure. The dark hair has slightly stronger highlights. The full-body row extends lower than in Reika v4, shifting the expression row down.
- **Verdict — FIX.** The ruler pitch and crown alignment fail the numerical brief after the three targeted repairs. The exact fingertip plaster placement remains unverified. The saved image is a draft candidate.

## Arai Ryoya (Hizumi) draft v1

- Asset: `public/assets/hizumi/images/characters/arai-ryoya-176cm-hizumi-draft-v1.png` (1086 × 1448 PNG).
- Canon checked: `src/plan/hizumi/kb/characters/cast_biography.md` §3.1 item 1 and `src/content/hizumi/chapters/02.md` lines 17–21. The 176 cm value is a sheet assumption supplied in the brief.
- Reference roles: Kusabi adult boat-tourist sheet for Ryoya's identity, younger Ryoya sheet for supporting face continuity, Reika v4 for Hizumi linework, tones, and page layout. Compared separately with the existing Kusabi Nao draft v2. A Hizumi Nao sheet was unavailable at review time.
- Generation: built-in ImageGen. The saved PNG is the initial candidate, selected for its sharper face and garment detail. Two limited ruler edits preserved the 0–10 defect.

### Final prompt used for the saved image

```text
Use case: illustration-story. Create one portrait 3:4 monochrome Japanese light-novel character reference sheet for Arai Ryoya in Hizumi, Tokyo, February 2020, age 28. The working sheet height is 176 cm.

Visual inputs in order. Image 1, adult Kusabi Ryoya, is the primary identity source for face, hair and glasses. Image 2 is the younger Ryoya, for continuity of facial structure only. Image 3, Hizumi Reika v4, supplies the sheet template and rendering style. Build all seven drawings from adult Ryoya's identity. Use Ryoya’s neat dark swept hair with a lifted off-center part, open forehead and short tapered sides, narrow observant eyes under fairly straight dark brows, narrow thin rectangular frames, straight nose, composed straight mouth and a defined tapered lower face. Preserve the adult reference's clean-shaven, youthful masculine profile and recognizable hair silhouette. The neutral face is calm and watchful. His reserve shows in small changes of gaze and mouth. He is a methodical plainclothes economic and financial crime detective with Tokyo MPD Investigation Division 2, a Kusabi survivor and newly married with a child on the way. Carry the composed, orderly look of the adult identity source into every angle.

Match Image 3 closely in canvas proportions, monochrome ink and tone, and page geometry. Fine controlled contours, soft grayscale modeling, deep charcoal silhouettes with readable seams and subtle fabric texture, a near-white sheet background, black serif typography and a thin black shared sole baseline. Put the bold serif title upper left, a narrow ruler along the left edge, four evenly arranged full-body orthographic views across the upper roughly 60 percent, and three equally sized edge-to-edge chest-up portraits with narrow white gutters in the bottom band. Match the unobstructed headroom, margins, straight baseline, and label placements in Image 3. The front and rest of the body are presented at identical scale with whole shoes in frame. Angle sequence left to right is straight Front, genuine 45-degree 3/4 Front facing viewer-right, true Side facing viewer-left, and straight Back.

In each view he wears the same plain white dress shirt, plain dark tie, dark charcoal suit and trousers, black leather dress shoes, and dark wool overcoat worn open. In Front, his right hand holds a small closed notebook and pen together in a readable, simple grip. His left hand is relaxed with a plain wedding band on the left ring finger. In 3/4 Front, his right hand carries a black leather briefcase by its handle at thigh level, with a recognizable light patch of worn abrasion on one lower corner. His other hand rests inside the overcoat pocket, as in chapter 2 when he arrives early at headquarters in winter. Use restrained functional poses. Side and Back show the coat shape clearly, with no extra props.

Bottom portraits left to right: composed neutral looking forward, focused thinking with his own left hand lightly at the chin and a readable slim plain wedding band around the fourth digit, small warm closed-mouth smile with softened eyes as he thinks of home. The thinking pose uses a naturally bent wrist, a supported finger at the chin, and loosely curled fingers. Make grips legible with anatomically plausible joint and thumb placement. The portrait glasses shape, hair silhouette, nose and jaw stay consistent. Leave all three portraits uncaptioned.

Ruler geometry must be an evenly divided drafting scale. Draw it from the common floor baseline at 0 up to the horizontal crown mark at 176. Place the 18 major tick centers for 0 through 170 on a single uniform vertical grid, each exactly one grid interval apart, including the lowest pair 0 and 10. Place 0 on the sole baseline. Use the total 0-to-crown span divided by 17.6 as the major tick interval. Place 170 six tenths of one interval below 176. Place the 176 tick and its horizontal leader exactly at the highest point of the Front hair, touching its crown at that height. Preserve the order from top to bottom: 176 at crown, then 170, 160, 150, 140, 130, 120, 110, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0 at floor. Use shorter unnumbered midpoint ticks in the 10 cm intervals as in Image 3. Exactly one label per major tick.

Permitted printed text only: “Ryoya · 176 cm” at top left, the specified ruler numerals, and “Front”, “3/4 Front”, “Side”, “Back” centered beneath their views. Leave his notebook and briefcase unlettered. Plain backgrounds, no badge, logos, watermark, extra wording, portrait captions, scenery or extra props. Render true black, white and neutral grays.
```

### QC pass 1

| Zone | Result | Evidence/notes |
| --- | --- | --- |
| Frame / crop | ✓ | Four labeled head-to-sole views and three uncaptioned chest-up close-ups. Shoes and held objects fit within the image. |
| Camera / perspective | ✓ | Front, viewer-right 3/4 Front, viewer-left Side and Back read in order. All four share the floor line. |
| Character | ✓ / ยืนยันไม่ได้ | Adult source resemblance is recognizable in the lifted off-center sweep, thin rectangular glasses, straight brows, narrow eyes and tapered jaw. Jacket and open wool coat over white shirt, dark tie and trousers remain consistent. Plain band reads on the ring finger in the middle portrait. That arm appears to originate at his left sleeve. The Front band and obscured digits are unconfirmed at native size. |
| Contact | ✓ / ยืนยันไม่ได้ | Front wrist supports notebook and pen together. The 3/4 grip meets the handle and the other hand is inside the coat pocket. The thinking fingers meet the chin without an obvious broken joint. Hidden fingertips and thumb orientation are unconfirmed. |
| Held props | ✓ | One dark notebook and pen in Front. One black leather briefcase in 3/4 Front with a visibly pale abrasion patch at its lower viewer-left corner. |
| Background | ✓ | Near-white field, no scenery, watermark, logos, badge or visible extra copy. |
| Style | ✓ with variation | Reika v4's grayscale modeling, serif hierarchy, thin contours, dark coat, baseline, 4-over-3 layout and lower gutters are recognizable. Ryoya has stronger hair highlights and the baseline is about 37 px higher on the same-size layout. |
| Brief fidelity | FIX | Composed neutral, chin-hand focus and small warm smile read in order. Ruler labels are complete, but major ticks are not evenly spaced. The 176 leader is visually close to the crown and differs by approximately one raster row under dark-edge sampling. |
| Unrequested changes | ✓ | No extra views, figures, objects or labels observed. |

### QC pass 2

| Check | Result | Evidence/notes |
| --- | --- | --- |
| Count | ✓ / ยืนยันไม่ได้ | Four full-body views, three portraits, one notebook, one pen and one briefcase. No extra limb visible. Pocketed hand and some finger contours remain occluded. |
| Trace | ✓ / ยืนยันไม่ได้ | Front right hand carries the notebook and pen. The 3/4 right hand carries the briefcase while the left arm leads to the pocket. The close-up hand traces to the sleeve on Ryoya's left and the band is visible on the fourth digit. The small Front view provides insufficient detail to confirm a band. |
| Reconstruct 3D | ✓ | Independent orthographic lineup poses on one floor line. Side nose and coat profile, rear seam and turned 3/4 shoulders support the stated angles. Scene depth reconstruction is not applicable to this sheet. |
| Compare sources | ✓ with limits | Ryoya's neater part, glasses, restrained gaze and clean-shaven tapered face carry from the adult source. The available Kusabi Nao sheet shows untamed fringe, earrings, no glasses and a more open expression. The newer Hizumi Nao design was unavailable for comparison. |
| Thumbnail | ✓ | The four views and three expressions remain distinct. Dark silhouettes are separated by blank space. |
| Editor / measured ruler | FIX | In the PNG, grayscale tick-center sampling gives a 47.0 px span for 0–10, compared with 41.0–44.5 px for the other 10 cm spans. The 176-to-170 span is 29.0 px, versus about 26.0 px for six centimeters at this scale. The first dark crown row is y=72 and the first dark leader row is y=73 (zero-based, threshold-sampled). Ruler order and allowed text are legible. |

Both passes were performed by the same reviewer. The native crops support the scuff and the portrait band. They leave the Front band unconfirmed. Verdict **FIX** for exact ruler spacing and crown registration. The two targeted edits (R1/3 and R2/3) left the 0–10 interval at 47.0 and 48.0 px respectively. The initial draft remains the selected asset.

## Amamiya Nao (Hizumi) draft v1

- Asset: `public/assets/hizumi/images/characters/amamiya-nao-180cm-hizumi-draft-v1.png` (1086 × 1448 PNG).
- Scope: February 2020, age 28, gala appearance under the Minase alias. The 180 cm sheet height and blank guest card follow the illustration brief. Canon sources: `kb/characters/cast_biography.md` §1.3 and `src/content/hizumi/chapters/01.md` lines 603–625.
- Visual sources in input order: `nao-amamiya-adult-boat-tourist.webp` (primary identity), `nao-amamiya-draft-v2.png` (younger face only), and `shiraishi-reika-157cm-draft-v4.png` (style and template only). Generated with the built-in image tool. The saved image is R3, based on the R2 ruler replacement.

### Base generation prompt

```text
Create one portrait 3:4 Japanese light-novel character sheet for Amamiya Nao, age 28, in Hizumi (February 2020). The three attached images are role-scoped references, in this order:
1. Kusabi adult Nao boat-tourist sheet: PRIMARY IDENTITY, face, hair and small hoop earrings only.
2. Kusabi younger Nao sheet: SECONDARY facial continuity only. Age him to the man in image 1.
3. Hizumi Reika v4: exact STYLE + SHEET TEMPLATE ONLY, including scale placement, title typography, proportions of both rows and close-up framing. Replace all Reika artwork with Nao. No Reika traits, fashion, name or height. No Kusabi tourist clothes, camera, bag or watch.

Identity: Draw the same recognizable adult man across all seven views. Match the adult reference's lean, slightly angular and gently tapering jaw and chin, strong fairly straight brows, narrow relaxed almond eyes with defined upper lids, straight nose, wide easy grin, short faint moustache and fine chin/jaw stubble. Match the abundant tousled black hair silhouette with airy lifted roots, loose layered waves, a long asymmetric fringe swept to one side across part of one eye, and short nape. Small plain hoop earrings as in the adult reference. Keep his lean tall adult build and subtle fatigue. He is an investigative journalist and a Kusabi survivor playing an ingratiating flirtatious gala guest; faint fatigue and alertness show through when the pose relaxes.

Art direction: copy image 3's monochrome Japanese light-novel ink and tone exactly: fine softly weighted line edges, black/charcoal hair with broad subtle gray highlights, softly modelled grayscale shadows, restrained line texture, clean pale skin and an unframed near-white paper background. Render navy as a dark charcoal value in strictly neutral grayscale, with slightly over-shiny but believable tailored suit fabric and restrained tonal highlights. White dress shirt, intentionally loosened dark necktie, trousers draping normally over both legs, polished dark dress shoes. Styled-messy hair deliberately worked at the mirror. A thin plain lanyard and a simple rectangular guest card with an entirely blank light card face, no letters, no logo, no graphic. Front and 3/4 show the same wardrobe, true back and side follow the garment construction with natural occlusion.

Layout: copy Reika v4's title and two stacked rows. Serif title at top left, verbatim “Nao · 180 cm”. Upper row: slender black ruler at extreme left, then four equal-scale, head-to-shoe turnarounds sharing one horizontal sole baseline, from left to right “Front”, “3/4 Front”, “Side”, “Back”. True front is upright and symmetrical. In 3/4 Front only, his visible hand lightly pinches the stem of one upright clear tall champagne flute, with separate readable fingers, naturally articulated wrist, bowl, narrow stem and a foot; a small shallow remnant is visible at the bottom of the bowl. The other hand hangs loosely. Side is a true left-facing profile; Back is a true rear view. Bottom row: exactly three evenly spaced, large upper-chest close-ups with narrow white gutters, no frames or captions. Left: wide, a little too-friendly toothy guest grin. Center: mask drops, sharp watchful eyes with a closed relaxed mouth. Right: tired real half-smile, relaxed eyelids and a slight lift at one mouth corner. These three gestures must read distinctly while the brow, eyes, nose, jaw, stubble and hairstyle stay anatomically consistent.

Ruler is graphic typesetting, treated as an exact linear scale. Draw 19 labeled horizontal major ticks only. Top to bottom, each value occurs once: 180, 170, 160, 150, 140, 130, 120, 110, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0. First fix a top endpoint at the highest visible point of the Front hair crown and a bottom endpoint at the Front shoe baseline. Divide that identical vertical span into exactly 18 equal gaps, including the 10-to-0 gap. Equivalently, every tick center obeys y(value) = y(180) + (180 − value) × [y(0) − y(180)] / 180. If expressed as percentages of canvas height, use a 5% top endpoint, a 59% bottom endpoint, and exactly 3% per 10 cm: 180 at 5%, 170 at 8%, 160 at 11%, 150 at 14%, 140 at 17%, 130 at 20%, 120 at 23%, 110 at 26%, 100 at 29%, 90 at 32%, 80 at 35%, 70 at 38%, 60 at 41%, 50 at 44%, 40 at 47%, 30 at 50%, 20 at 53%, 10 at 56%, 0 at 59%. Extend a fine horizontal 180 leader to the Front crown and the 0 line across the lineup like the template. All four labels immediately below the shared baseline. Leave a clean gutter before the three portraits. The only printed text anywhere is “Nao · 180 cm”, the ruler values, and “Front”, “3/4 Front”, “Side”, “Back”. No light gray extra copy, watermark, badges with writing, caption, marks, or graphic ornaments.
```

### Final image prompt (R3)

```text
Edit the attached original Nao sheet. Perform a graphic-design correction, isolated to the far-left ruler. The rest of the attached sheet is the reference to preserve: keep the serif title and exact title text, the existing four full-height views and three close-ups, their position, scale and wardrobe, the faces and expressions, the blank badge, flute, the original floor and all four view captions.

Replace the ruler as with a clean printed set of evenly distributed horizontal marks. Work UPWARDS from the existing black floor, setting the 0 tick directly on that line. Set the 10 mark 43 pixels higher. Duplicate this same 43-pixel upward translation seventeen more times, with no enlarged gap near the floor or compressed space at the top. Align labels from bottom upwards: 0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180. The ground-to-crown difference is 774 pixels on the supplied 1086-by-1448 raster; 774 ÷ 18 is 43 pixels. Use the highest visible curl on the FRONT view, near x=195 y=64, as the exact upper limit, and extend a short thin horizontal guide from the 180 mark to that very top hair strand. The 180 line must touch the crown tangentially with all Front hair at or below it. The 90 mark is halfway up at y=451. Use one and the same distance for every adjacent pair of numbers, with the same serif type and clean thin strokes. Erase the old 180 leader and tick positions before placing the fresh ruler. Show no other text. Target the smallest edit that actually changes the scale positions.
```

### QC pass 1 — Visible sheet and native-raster measurements

| Zone | Result | Evidence |
| --- | --- | --- |
| Frame and crop | Pass | Portrait 3:4 sheet with four complete full-body views and three uncaptioned upper-chest close-ups, with clear gutters and no clipped required element. |
| Camera and scale | Major | Front, 3/4 front, left-facing profile and back are readable on one shoe baseline. All 19 ruler labels appear in order. Tick centers sampled at x=84 on the native raster: y=74, 118, 161, 203.5, 246.5, 289, 332.5, 375.5, 417.5, 459.5, 501.5, 542.5, 583.5, 626, 667.5, 708.5, 749.5, 792.5, 837.5 px. Gaps range from 41 to 45 px. The 10→0 gap is 45 px and the 20→10 gap is 43 px. The first visible Front crown strand is at about y=64, about 10 px above the 180 guide. |
| Character and tailoring | Pass | Swept fringe, small hoop earrings, faint moustache and jaw stubble recur in the visible angles. Dark slightly reflective suit, white shirt, slack tie, smooth trouser silhouette and polished shoes are visible. The dark suit value represents navy in monochrome. |
| Contact and hands | Pass for visible grip | In 3/4 Front the gripping arm traces from sleeve and cuff through a plausible wrist to fingers wrapped around the narrow stem. The free hand hangs visibly. Exact counts of occluded digits in the gripping and pocketed hands are unconfirmed. |
| Held props | Pass | One clear champagne flute appears in 3/4 Front only, with a defined rim, bowl, stem and foot. A low meniscus near the lower bowl suggests a small remainder. The liquid volume is unconfirmed. |
| Background and text | Pass | Clean near-white background. Visible badge faces are blank. Printed text is limited to the requested title, scale numbers and four view labels. |
| Style | Close match with visible deviations | Neutral grayscale, soft skin tones, black serif typography and the 4-over-3 organization follow Reika v4. Nao's suit folds have harder tonal edges, and the baseline and close-ups sit higher on the canvas than in Reika v4. |
| Brief and extra elements | Pass, except geometry and style differences above | Three distinct close-ups read as a wide performative grin, a watchful closed-mouth gaze and a tired restrained half-smile. No extra figures, accessories beyond the gala wardrobe, or equipment is exposed at the trouser legs. |

### QC pass 2 — Reference and continuity recheck

| Check | Result | Evidence |
| --- | --- | --- |
| Count and reading order | Pass | Four recurring full-body drawings and three portraits of one subject. One held flute. Three expression beats read in the requested left-to-right order. |
| Face and hair | Pass | The adult reference's swept fringe, broad brow shape, narrow lids, tapered jaw, light facial hair and small hoops carry into the larger portraits. The younger sheet supports the brow, eye and grin continuity. |
| Silhouette, wardrobe and grip | Pass for visible features | The side and rear jacket silhouettes fit the same suit. The shirt and loose tie carry into the close-ups. Crops of the front card and 3/4 hand show a blank card face and a plausible stem grip. Hidden digits remain unconfirmed. |
| Layout and scale | Major | The reference's hierarchy and grayscale treatment carry through, with the baseline and expression row shifted up. The native-raster crown crop shows the 180 leader below the top curl, and the tick centers show unequal pitch. |

Both passes were performed by the same reviewer. The ruler was the confirmed major issue in both passes. The initial R0 guide was 15.5 px below the first visible Front crown pixels. R1 repainted the scale at essentially the same location. R2 explicitly replaced the entire ruler and moved the guide up. R3 laid out from the ground line and retained the improved top position, while the gaps and the 180-to-crown alignment still missed the brief.

**Verdict: FIX at R3/3.** The saved PNG is a draft candidate. The ruler does not satisfy the exact geometry requirement.

## Amamiya Nao (Hizumi) draft v3

- Asset: `public/assets/hizumi/images/characters/amamiya-nao-180cm-hizumi-draft-v3.png` (1086 × 1448 PNG, selected revision R3/3).
- SHA-256: `3633E41486C20D005C96EEDA117463014B3C019CF02D24734DA01CE6219211C9`.
- Scope: Nao as himself at age 28 in cold February sea-weather clothing. Canon: `kb/characters/cast_biography.md` §1.3 (age, work, disguise) and §3.3 (June Extra 3 left-knee brace). The brace is drawn over the left chino leg as the brief's continuity cue for this draft.
- Visual sources in input order: `nao-amamiya-adult-boat-tourist.webp` (primary adult identity and original wardrobe); `nao-amamiya-draft-v2.png` (supporting identity and wardrobe); `amamiya-nao-180cm-hizumi-draft-v1.png` (Hizumi face continuity); `shiraishi-reika-157cm-draft-v4.png` (style and sheet template). All image generation and edits used the built-in ImageGen tool.

### Base generation prompt

```text
Create one finished draft character reference sheet, portrait 3:4, for Amamiya Nao in Hizumi. Draw the 28-year-old investigative journalist as himself for a cold February at sea. The four input images have these strict roles, in order:
1. Kusabi adult boat-tourist Nao: PRIMARY face, age, build and original casual outfit. This is the man to draw.
2. Kusabi Nao draft v2: supporting Nao facial and wardrobe continuity, including the dark straight trousers and worn sneakers. Keep the adult age and stubble of image 1.
3. Hizumi Nao v1: same man in disguise. Match the exact visible facial structure across his three close-ups. Use only his face and identity from this sheet.
4. Hizumi Reika v4: exact drawing style and sheet layout. Copy the reference's title placement and typography, row heights, ruler position, subject spacing, crops, gutters and white paper. Use none of Reika's character design.

CHARACTER. The same lean, tall adult Japanese man across all seven views. Use the reference's gently angular cheek-to-jaw taper and chin, narrow relaxed almond eyes beneath distinct upper lids, strong straight brows, straight nose and wide easy smile. Short fine stubble around the upper lip, chin and jaw. Small plain hoop earrings. Keep the familiar thick dark hair silhouette, airy roots, asymmetric side fall and loose fringe crossing part of one eye, making it look naturally wind-tousled and less deliberately arranged than the gala disguise. The fatigue comes from lid tension and soft shadow, with the underlying face unchanged.

WARDROBE. Keep the original open short-sleeved light button-up with its subtle non-letter abstract pattern over a plain white crew-neck T-shirt. Layer a charcoal matte field jacket over it, visibly open so both inner layers and the shirt pattern can be seen. Dark straight chinos and the adult reference's worn lace-up sneakers without branding. One compact camera on its own cross-body strap, carried at the front near the upper waist, and one compact soft cross-body bag at his left hip with its own shoulder strap. Trace each strap to its actual attachments and carry the same placement through the turnaround. Keep the notebook visibly protruding from a front jacket pocket, with a battered blank cover and bent edge. Subtle low-profile unbranded support brace visibly wraps his anatomical LEFT knee only (viewer's right in Front, viewer's left in Back); place it over the chinos so the side is verifiable. Keep hands naturally relaxed with believable wrists and separate fingers where visible. No object is held in the hands.

STYLE AND LAYOUT. Match Reika v4's monochrome Japanese light-novel sheet, with soft graphite-like tonal edges, subdued highlights on dark hair, smooth light grayscale facial modelling, charcoal fabric with quiet folds, and plain near-white background with no scenery or ornament. Top-left black serif title. Top row four equally scaled, fully visible standing views labelled, left to right, “Front”, “3/4 Front”, “Side”, “Back”; Front upright facing square to us, Side a true left-facing profile. One shared horizontal outsole baseline. Bottom row exactly three equally spaced upper-chest close-ups, tightly cropped to match Reika, with narrow clean white gutters and no frames or captions. Left close-up: spontaneous warm genuine toothy grin. Middle: serious focused investigative gaze and relaxed closed mouth. Right: quiet tired gaze, softer eyelids and subdued mouth, a little older-looking than his disguise without introducing age lines or changing his bone structure.

RULER. Treat the thin black graphic at the far left as a precise linear scale. Place its top endpoint at the very top pixel of the Front hair crown, including any visible flyaway, and its bottom endpoint on the shared shoe baseline. Divide that exact distance into 18 equal intervals. Draw one labeled tick at each division and both endpoints. From top to bottom, exactly 19 labels, each once: 180, 170, 160, 150, 140, 130, 120, 110, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0. If normalized to 1448 pixels high, the preferred layout is crown/tick at y=74, baseline at y=874, gap 44.444 px. Adapt these coordinates proportionately if the canvas is another size. The 10→0 gap is the same as 20→10. The horizontal 180 line touches the highest point of the Front crown without hair above it. The 0 line meets the soles and extends right under the turnaround. Align each label to its tick. Do not add intermediate ticks or numbers. The only printed text is the exact title “Nao · 180 cm”, these ruler numbers, and the four exact view labels. Clothes, shoes, notebook, straps, bag and camera are entirely unlettered and unbranded.
```

### R1 prompt (R0 target and Reika v4 reference)

```text
Precisely edit the first attached 1086 × 1448 monochrome character sheet. It is the only edit target. The second attached image, Reika v4, is a read-only style/template reference. Keep the first image's exact canvas, title “Nao · 180 cm”, four view labels and all seven character poses, pixels and spatial arrangement outside the two small corrections described below. Keep the same head silhouettes, eyes, nose, jaw, stubble, hoop earrings, three expressions, garment layering, blank notebook, sneakers and LEFT knee brace. Preserve the sheet's white paper and typesetting. Do not borrow any ruler markings or character artwork from the Reika reference.

Correction 1 — replace the ruler graphics only. Keep the entire existing shoe baseline fixed at approximately y=838.5 in this exact-size canvas. Keep the Front crown fixed, its highest flyaway at about y=65. Move the top endpoint and its long thin horizontal leader UP to the actual highest hair pixel, and stop the leader at the first point of contact with that strand. Then draw a fresh straight scale obtained by 18 equal subdivisions of the y=65 to y=839 span. This is 43 pixels per step on the 1086×1448 canvas. The complete typeset map, from top to bottom, is: 180 at y=65; 170 at y=108; 160 at y=151; 150 at y=194; 140 at y=237; 130 at y=280; 120 at y=323; 110 at y=366; 100 at y=409; 90 at y=452; 80 at y=495; 70 at y=538; 60 at y=581; 50 at y=624; 40 at y=667; 30 at y=710; 20 at y=753; 10 at y=796; 0 at y=839. Space by the endpoints of the existing artwork, never squeeze any of the ticks together or increase the bottom gap. Use one thin vertical line around x=79, and exactly 19 thin horizontal tick lines. Align each serif numeral to its matching tick, no duplicate numbers or minor ticks. No bold line or extra text. Preserve all subject artwork.

Correction 2 — clarify the straps, keeping camera and bag as separate physical objects with separate straps. The compact camera currently looks like it hangs from two vertical neck-strap legs. Remove those two vertical black neck-strap legs. Replace them with one functional slim diagonal sling from Nao's anatomical right shoulder down to the camera at his anatomical left front lower ribs/upper waist. The shoulder end must continue over the shoulder and the lower end meet the camera's strap lug with no spare loop. Show the same camera sling as naturally visible in the turnaround, including on the back as a slimmer diagonal when not hidden by the jacket or bag strap. Preserve the bag's existing wider strap from his left shoulder to his right hip and its existing bag position, clearly separate from the camera. Preserve the existing blank jacket-pocket notebook and other artwork. No lettering or branding on the objects.

The only printable text remains “Nao · 180 cm”, the 19 ruler numbers, “Front”, “3/4 Front”, “Side”, “Back”. Make the corrections in-place with the rest of the image matched to the first attachment.
```

### R2 prompt (R1 target)

```text
Perform one local graphic-design edit on the attached 1086 by 1448 Nao character sheet. Replace the printed ruler at the far left with a new ruler. Keep the entire illustration, its canvas and row geometry, all four figures and three expressions, the two diagonal equipment straps, three-layer winter clothing, left knee brace, and all title/view-label typography exactly as in the input. Keep the existing baseline y=838 and the existing Front crown at about y=65.

Completely clear the old ruler labels, vertical axis, all old tick marks and top horizontal leader from the left margin below the title. Do not trace the old scale. The new axis sits slightly farther left, at x=72, from the crown y=64 to the shared existing sole baseline y=838. First place a rigid equally spaced grid of horizontal dash centers 43 pixels apart, then typeset the numbers next to the dashes. Use one uniform length for the short dashes, with the top dash continued horizontally right to the highest visible hair strand at the Front crown. The first and last dashes must meet the exact hair and baseline elevations. Keep the old baseline across the figures and join it to the new x=72 axis. Draw the top leader only at the new level, about 10 pixels above the deleted leader.

Raster row coordinates for the 19 dashes at 1086 × 1448, label tied to each dash, top to bottom:
180@64
170@107
160@150
150@193
140@236
130@279
120@322
110@365
100@408
90@451
80@494
70@537
60@580
50@623
40@666
30@709
20@752
10@795
0@838
Dashes, not text baselines, must land on these rows. The 10 dash is the penultimate grid row, exactly one equal division above 0. Type every value exactly once in small right-aligned black serif. The coordinates are production instructions and never printed. The exact existing title “Nao · 180 cm” and the existing “Front”, “3/4 Front”, “Side”, and “Back” view labels stay. No other text, and no edits to the artwork.
```

### Final prompt, R3 (R2 target)

```text
Retouch one print-layout error in the supplied Nao character sheet. Keep every figure, portrait, garment, accessory, view label, and headline. Only the ruler and, if needed, the tiny place where its top hairline touches the Front flyaway are eligible for retouching.

Build a fresh perfectly regular vertical scale in place of the current irregular ruler, like a vector ruler on white paper. At the top, put the 180 line exactly at the topmost Front hair strand (raise the existing leader by the visible gap, approximately 10 pixels). That line must run across the white gap and be tangent to the crown, not intersect halfway up the flyaway. At the bottom, the 0 line remains the full-width horizontal floor line. Use a straight uniform 19-position grid across those exact endpoints: place the 90 dash exactly halfway, subdivide each half into nine equal intervals, then label every dash. In descending order the labels are 180, 170, 160, 150, 140, 130, 120, 110, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0. Keep the ruler at the far left; serif numerals on the left of the spine as before. Copy the new grid spacing mechanically for every dash, so the 10–0 gap equals the 20–10 and 180–170 gaps. Avoid copying any of the old tick positions. Do not add any printed words or marks beyond the required scale. Keep the precise existing title “Nao · 180 cm” and the four existing view labels. Preserve both separately visible diagonal straps and keep all seven likenesses unchanged.
```

### QC pass 1

| Zone | Result | Evidence |
|---|---|---|
| Frame and crop | ✓ for layout structure; spacing differs | Four complete standing views above three unframed upper-chest portraits. The shared baseline sits near y=837–838 versus y=873 in Reika v4 at the same canvas size. |
| Camera and perspective | ✓ | The upper row reads Front, 3/4 Front, left-facing Side, and Back with comparable scales and a common outsole line. |
| Character and anatomy | ✓ for visible anatomy and likeness | The tapered jaw, strong brows, narrow upper lids, straight nose, asymmetric dark forelock, hoop earrings and light stubble closely track Nao v1 and the Kusabi adult sheet. Visible wrists and fingers plausibly follow their sleeves. Overlapping or hidden digits cannot be verified. |
| Interaction and contact | ✓ | Empty hands relax at the sides. Cross-body straps lie against the jacket and follow over the shoulders. The camera is visible at the front; the separate bag reads at the right hip from the rear. Parts of the routing are concealed by fabric. |
| Props and wardrobe | ✓ | The dark open field jacket leaves both the patterned open shirt and plain white T-shirt readable. Dark chinos, worn sneakers, visible blank notebook, compact camera, bag and left knee brace are present. The brace is on the viewer's right in Front and the viewer's left in Back. |
| Background and text | ✓ | Plain near-white background. Visible text consists of the title, the 19 ruler values and the four view labels. No readable prop or clothing text or visible logos. |
| Style | Close match | Reika v4's fine monochrome modelling, subdued gray values, dark hair, serif labels, white background and two-row structure carry through. Nao's layers and straps give his clothing more surface detail. |
| Brief fidelity and ruler | FIX | All 19 numbers are present. The 18 adjacent tick-center gaps range from about 41 to 46.5 px. Specifically, 20–10 is 41.5 px and 10–0 is 46.5 px. The 180 leader is centered at y≈73.5, about 7.5–9 px below the first visible crown strands at y≈65–66. |
| Unrequested elements | ✓ | The three close-ups show an open genuine grin, a direct focused look and a softened tired look. Hair remains very close to the v1 silhouette; the reduction in styling is subtle. |

### QC pass 2

| Check | Result | Evidence |
|---|---|---|
| Count and trace | ✓ for visible evidence | Four full-body views and three portraits depict one character. The Front and Back views show two distinct diagonals: a thinner camera sling and a wider bag strap. The pocket notebook sits within the jacket pocket opening. Visible hand contours and their sleeve continuity are plausible. Hidden digits and strap segments cannot be verified. |
| Turnaround reconstruction | ✓ | Front and Back put the brace on the same anatomical left knee. Camera and bag occupy opposite sides of the body in the unobstructed views. A shared ground line supports the four view orientations. |
| Source and expression comparison | Close match | The close-ups retain the v1 and adult Kusabi facial landmarks under three different expressions. Cheek, nose and forehead contours remain consistent. The softer tired gaze is visibly distinct. |
| Sheet at small scale | ✓ for reading order | The title, turnaround, view labels and three expressions read in order. The overall visual hierarchy follows Reika v4, with a higher row boundary in this file. |
| Editorial check and pixel readback | FIX | A second luminance sample on the other side of the axis found the same uneven scale (40.5–46.5 px gaps; 42.0 px for 20–10 and 46.5 px for 10–0) and reconfirmed the crown offset. The ruler supports the labeled draft height but fails the requested exact spacing and alignment. |

Both passes were performed by the same reviewer. Threshold and sample-column changes account for up to about a pixel of variation in the reported raster positions and leave the ruler finding unchanged. R1 corrected the camera sling; R2 and R3 targeted the inconsistent scale. The final draft uses the latest candidate after three repair attempts. **Verdict: FIX for ruler geometry.** Likeness, wardrobe, visible props and hands, supported text and the overall sheet are suitable for draft review.

## Amamiya Nao (Hizumi) draft v2

- Asset: `public/assets/hizumi/images/characters/amamiya-nao-180cm-hizumi-draft-v2.png` (1086 × 1448 PNG).
- Inputs in order: `amamiya-nao-180cm-hizumi-draft-v1.png` (edit target, layout, typography and style) and `nao-amamiya-adult-boat-tourist.webp` (adult identity only).
- Tool: built-in image generation and editing. Selected the third retry (R3) for the contained middle-portrait gesture and fully visible collar-hung frame.

### Final image prompt (R3)

```text
Perform six small accessory edits on image 1, the exact 1086 × 1448 monochrome character sheet “Nao · 180 cm”. Keep image 1 as the actual base drawing, with the original transparent-looking paper whites, charcoal tones, linework, all seven positions and original crops. Image 2 is an identity-only reference for the same adult Amamiya Nao. Use no costume, composition, props, or artwork from image 2.

Draw the same unbranded early-2020s slim rounded-aviator sunglasses each time: a fine metal wire rim, slender temple, rounded lenses with dark smoke tint and restrained highlights. Fit them normally over the eyes of Front, 3/4 Front and Side and the lower-left persona grin. Preserve all source poses, face anatomy, ear hoops, stubble, styled-messy dark hair, dark slightly shiny navy suit rendered in grayscale, opened collar, loosened tie, lanyard with blank badge, and the single 3/4 Front champagne flute. Leave the entire Back alone.

In the middle close-up only, lower the same sunglasses down the nose so his original sharp and watchful eyes are clearly visible above the lenses. Add a small anatomically natural adjustment gesture close to his cheek, drawn entirely over the existing portrait interior: on the viewer's RIGHT side of his face, a single index fingertip visibly touches the upper outer edge of the frame. The loosely curled remaining fingers and foreshortened wrist rise narrowly alongside the cheek from inside the existing RIGHT shoulder and sleeve. Keep the hand clear of eyes and mouth. Position the whole hand and sleeve comfortably away from both white gutters. Preserve all outer contours and both edges of this portrait. Retain the existing face angle, watchful gaze, hair, earrings, stubble and closed mouth.

In the lower-right close-up keep his tired real half-smile and bare visible eyes. Hang the matching glasses from one folded temple distinctly hooked to the upper open white shirt collar on the viewer's left. Use a diagonal angle so both dark lenses and the complete outer frame sit above the existing bottom crop and both lenses are plainly visible. Fit the frames between the collar fold and tie without altering either garment.

Preserve every part of image 1 outside these small local edit zones exactly. The original four head-to-shoe positions, shared baseline, all three upper-chest close-up placements, left and right gutters, canvas edges and existing portrait silhouettes are locked. Keep the original ruler ticks, numerals and their spacing exactly as printed, the title “Nao · 180 cm”, and labels “Front”, “3/4 Front”, “Side” and “Back” literally in place with original typography. Keep background, print, suit seams, blank cards, flute and all other areas untouched. No new text, logos, ornament or watermark.
```

### QC pass 1 — Source comparison and local edit checks

| Zone | Result | Evidence |
| --- | --- | --- |
| Frame and crop | Visual pass with a small deviation | Same 1086 × 1448 canvas and four-over-three arrangement. The gesture stays inside the middle portrait. At sampled lower rows, the left gutter edges and the middle portrait’s right edge match v1. The right portrait’s left edge shifts 1 px in those rows. |
| Camera and perspective | Pass | Front, 3/4 Front, left-facing Side and Back retain their original orientations. The profile lens and thin temple follow the head turn. |
| Character and tailoring | Visual pass | Hair silhouette, fringe, visible brows and eyes, jaw, hoops and light stubble carry through. The dark grayscale suit, open shirt, loose tie and blank badge remain readable. |
| Interaction and contact | Pass for visible contact | The middle portrait shows a cuff, wrist and relaxed curled fingers. One extended index fingertip touches the outer upper rim on the viewer’s right. Both eyes are visible above the dark lenses. Occluded digit details are unconfirmed. |
| Props | Pass | One champagne flute appears in 3/4 Front, with its bowl, stem and foot visible. Both lenses and the folded temple of the right portrait’s collar-hung frame are visible. |
| Background and text | Visual pass | The title reads “Nao · 180 cm”. All 19 numerals and four view labels are present. No new text or frame logos are visible. At x=84, ruler tick centers differ from v1 by at most 0.5 px. The existing uneven ruler pitch remains. |
| Style | Visual pass | Fine linework, soft grayscale shading, near-white background and charcoal suit values remain close to v1. |
| Brief and expressions | Pass for the accessory edit | The same slim rounded dark-metal frame reads in all six requested places. Left wears it with the persona grin, middle lowers it with eyes visible, and right hangs it at the collar with the tired half-smile intact. |
| Unrequested changes | Fix under the exact-preservation requirement | Difference sampling confirms changes outside the edit regions, including the Back drawing, ruler area, title, and portions of the upper bodies. The generated image preserves the visual design with small geometry and rendering differences. |

### QC pass 2 — Separate visual read and raster recheck by the same reviewer

| Check | Result | Evidence |
| --- | --- | --- |
| Count | Pass | Four turnaround drawings, three portraits, six uses of the glasses, one held flute. The Back has no added accessory. |
| Trace | Pass for visible anatomy | The raised forearm joins the existing right-side sleeve, and the fingertip meets the rim without covering either eye. The stem grip remains readable. Hidden fingers are unconfirmed where occluded. |
| Perspective and placement | Pass | The turnaround temples follow the face angles. The collar-hung frame clears the bottom edge. No between-panel depth reconstruction applies to this sheet. |
| Compare sources | Fix under the exact-preservation requirement | Layout, identity and wardrobe read consistently at sheet scale. At native size, grayscale pixel differences above 8/255 occur in 8,352 of 177,287 sampled Back-region pixels and 1,740 of 18,910 sampled title-region pixels. |
| Thumbnail read | Pass | The grin, watchful look and tired half-smile remain distinct. The dark lenses and narrow white gutters keep the intended reading order. |
| Editorial verdict | Fix for exact source fidelity | Both passes support the intended disguise and gestures. Raster differences outside the accessory regions and a slight gutter shift remain after R3. |

- Retry record: R1 retained the narrowed gutter and low collar placement. R2 brought both collar lenses into view while widening the middle crop. R3 moved the gesture to the viewer’s right within the original center crop and retained both fully visible collar lenses.
- Draft status: accessory and gesture QC pass. Exact preservation QC remains FIX at R3/3. The existing ruler geometry was carried forward within the measured tolerance.

## Saruwatari Yasuhiro draft v1

- Date: 2026-11-25.
- Asset: `public/assets/hizumi/images/characters/saruwatari-yasuhiro-172cm-hizumi-draft-v1.png` (1086 × 1448 PNG).
- Canon: `src/plan/hizumi/kb/characters/cast_biography.md` §3.1 item 2 and `src/content/hizumi/chapters/02.md` lines 121–169. Saruwatari is Ryoya's procedural, evidence-driven unit chief, aged approximately 48–50. The 172 cm height is a draft assumption. Wardrobe choice: three-piece office suit.
- Reference roles: `arai-ryoya-176cm-hizumi-draft-v1.png` supplied the monochrome treatment and layout. `shiraishi-shinji-168cm-draft-v2.png` and `tanaka-akihiro-expressions-176cm-draft.png` were reviewed for identity exclusion. Distinctive visible traits from those exclusion references were summarized in the prompt.
- Generation: built-in image_gen. The saved candidate is R1, derived from R0, with SHA-256 `EFD0F86273723D8B92397CB62BDAE38CF3EE32E5F19ADB1E2F3177E92808134F`.

### Base generation prompt (R0)

```text
Create one finished monochrome Japanese light-novel character reference sheet for Hizumi. Portrait 3:4 aspect ratio. The attached Arai Ryoya sheet supplies only the edition's layout, linework, tone and typography. Follow its composition closely: white paper, bold black serif title at upper left, slender black ruler on the left, four full-length rotations across the upper section on one baseline, their four small serif captions directly beneath, then three equally sized shoulder-up expression portraits across the bottom with narrow white gutters. Reproduce its controlled thin gray-black contours, restrained hair highlight strokes, soft gray and subtle screentone-like shadows, subdued textile grain and black-to-paper-white value hierarchy. Make an original older identity and clean white background.

Saruwatari Yasuhiro is the Tokyo Metropolitan Police Investigation Division 2 economic-crime unit chief, a strictly procedural supervisor who insists on evidence. Depict a lean Japanese man around 48–50, with a long narrow face, hollow cheeks, a tapered bony jaw, steady deep-set eyes, straight narrow nose, and a small firm mouth. Use credible midlife lower-lid folds and facial planes. His jet-black oiled hair is combed sleek and straight backward from an exposed forehead, with tight temples, a compact crown and fine backward comb grooves. Two deep adjacent vertical creases between the eyebrows are his identifier and stay clearly visible in the smile. Stiff upright bearing, chin level, spine vertical and shoulders controlled. His sternness comes from his reserved expression and posture. Keep him visually distinct from Ryoya's youthful fringe, Shinji's rounded broad face and short graying crop, and Akihiro's broad athletic jaw and side-swept tousled forelock.

February 2020 office tailoring: conservative dark navy three-piece suit rendered neutral charcoal in grayscale, crisp white shirt, tight dark knot, thin dark metal-frame rectangular reading glasses, polished black lace-up shoes and a plain wristwatch. The same suit, hair, face, age and body proportions carry across views. Top row exactly left to right: Front, standing rigidly facing the viewer, glasses worn, one hand securing a single plain closed letter-sized file folder against the torso, other hand relaxed; 3/4 Front, face turned slightly toward viewer-right, one bare hand gently holding the removed glasses by one temple around waist level, both eyes unobstructed and no pair on the face; Side, strict left-facing profile, glasses on, chin level and straight back; Back, strict rear view with a straight posture and clean suit seams. Show all shoes, their soles sharing the ruler's zero baseline.

Bottom row exactly three adjacent shoulder-up portraits, left to right: (1) a severe straight-ahead closed-mouth stare visibly over glasses low on the bridge of the nose, (2) glasses fully off and out of frame, thumb and index finger naturally pinching the lower nasal bridge, with the two brow creases still visible above the hand, (3) glasses worn low with a rare thin closed-mouth smile, no teeth, with both deep vertical lines clearly retained. Make all hands and wrist-to-finger connections anatomically plausible and props unambiguous.

The ruler is a precision scale. Place 18 equal-pitch labeled decade ticks, bottom to top: 0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170. Each adjacent gap is exactly one common pitch all the way down, including 10 to 0. After placing this grid, position the separate 172 tick exactly one-fifth of that pitch above the 170 tick. At 172 only, extend a fine horizontal hairline from the left scale to touch the highest pixel of the Front character crown. Put its small 172 numeral to the right of the vertical rule (as in the Ryoya reference) to avoid colliding with 170 on the left. As proportional coordinates for a 1080x1440 sheet, use 0 at y=836 and decade marks upwards at 45 px pitch (10 at 791, 20 at 746, ..., 160 at 116, 170 at 71), thus 172 and the Front crown at y=62. Preserve these ratios at any output size. Every number aligns to its own horizontal tick with even intervals. No supplemental ruler numbers.

The complete text whitelist is the title “Saruwatari · 172 cm”, the ruler numbers above plus 172, and exactly these captions: “Front”, “3/4 Front”, “Side”, “Back”. All portraits are uncaptioned. Keep the file folder blank and use no badges, emblems, watermarks, logos, signatures or readable material anywhere else.
```

### Final image_gen prompt for the saved candidate (R1)

```text
Precise local edit of the attached finished Saruwatari character sheet. Preserve the whole existing 1086×1448 portrait sheet, including title, entire four figures and three expressions, visible 172 crown line and crown contact, their faces, hands, wardrobe, positions, left gutter, background, all captions and the baseline across the page. Redraw only the left ruler's decade number and tick grid between the existing crown guide and baseline, in the original black serif and fine straight rules. The current 172 crown guide is at approximately y=73 and the 0 baseline at y=837. Those are your FIXED endpoints. Keep the same origin x≈77 and same original width. Place all 18 decade marks and their labels at these vertically centered native pixel rows from the top: 0=837, 10=792, 20=748, 30=703, 40=659, 50=614, 60=570, 70=526, 80=481, 90=437, 100=392, 110=348, 120=303, 130=259, 140=215, 150=170, 160=126, 170=81. These rows encode a single repeating pitch of approximately 44.42 pixels, even at 0–10. The row for 170 must be at y=81, very close underneath the existing 172 guide at y=73, separated by approximately 9 pixels (one-fifth of a normal interval); label 170 stays to the left of the vertical ruler and 172 stays to the right, permitting the near-adjacent ticks without text collision. The short 170 tick must be plainly visible to the left of the vertical rule. The 160 tick is roughly y=126. Replace the old ruler's 170 position near y=102. Show exactly one visible centered tick and one legible number for each decade; omit optional unlabeled subdivisions for this precise ruler. Keep the fine full-width horizontal baseline at 0 and the short 172 guide ending at the Front crown. Do not re-layout, rerender, stretch or alter anything else. Output the complete existing sheet with this one ruler correction.
```

### QC pass 1 — Saved PNG at native resolution

| Zone | Result | Evidence |
| --- | --- | --- |
| Layout and camera | Pass | Four full-length views read Front, 3/4 Front, left-facing Side and Back on the shared baseline. Three adjacent shoulder-up portraits sit below the serif view labels. The title, ruler, caption row and lower portrait arrangement follow the Ryoya reference. |
| Canon and apparent age | Visual pass | Oiled black hair sweeps straight back from the forehead. Two deep vertical brow lines remain in the smile. The narrow, hollow-cheeked face, firm mouth and lower-lid folds read as roughly 50. The lean torso and upright spine are clearest in Front and Side. |
| Identity exclusion | Visual pass | The long tapered jaw and sleek dark hair distinguish him from Shinji's rounder, broader face and short graying crop. The exposed forehead, narrower facial silhouette and brow pair distinguish him from Akihiro's side-swept forelock and broader jaw. |
| Wardrobe and props | Visual pass | Three-piece suit, white shirt, tight dark tie, polished shoes and thin dark reading glasses are legible. The plain watch is visible in Side. Front holds one blank closed folder. The 3/4 Front view holds the removed glasses and shows the bare face. The suit is rendered in charcoal tones for the monochrome treatment. |
| Expressions and hands | Visual pass with occlusion | Left gives a severe neutral stare above low frames. Middle is bare-faced and pinches the nasal bridge. Right gives a thin closed-mouth smile with both creases visible. Visible wrist and finger chains and the two prop grips read plausibly. The folder hides parts of the grip, and the nose and hand obscure the far side of the pinch. Those digit contours remain unconfirmed. |
| Style and text | Visual pass | Fine contours, subtle gray shading, dark fabric and white gutters visually follow Ryoya. The saved edit has slightly softer contour contrast. The title reads “Saruwatari · 172 cm.” The four labels and all 19 ruler numerals are legible. No extra lettering, badge or logo is visible. |
| Ruler | FIX | All decade labels and the 172 guide are present. The guide at y≈72.5 meets the Front crown at the same raster row within 1 px. Decade centers span 42–48 px between adjacent marks, including 47 px for 0–10 and 48 px for 160–170. The 170–172 gap is 22 px. With the observed endpoints at y≈72.5 and 836.5, the target pitch is 44.42 px per decade and 8.88 px for the final 2 cm. |

### QC pass 2 — Fresh visual and pixel review by the same reviewer

| Check | Result | Evidence |
| --- | --- | --- |
| Count and trace | Pass for visible details | Recounted four full bodies, three face studies, one closed folder and one held pair of glasses. Traced the Front folder grip, the 3/4 Front frame-temple grip and the middle portrait's wrist-to-nasal-bridge action. No visible anatomy failure. Hidden digit contours remain unconfirmed. |
| Perspective and placement | Pass | The rotations share a ground line and keep the spine upright. The portrait row uses independent shoulder-up crops. Scene-depth reconstruction is not applicable to the turnaround. |
| Source and thumbnail review | Visual pass | The serif hierarchy, grayscale silhouettes and three distinct expressions read at reduced display size. At native size, the hairline, brow pair and narrow face are consistent across the sheet and visibly distinct from the exclusion references. |
| Editorial and pixel review | FIX | Site of the 172 guide checked against the crown again. Ruler ticks were checked through the spine band at x≈78 using several grayscale thresholds and matched to their visible numerals. At threshold 145/255, y centers from 172 down to 0 are 72.5, 94.5, 142.5, 185.5, 229, 272.5, 315.5, 358.5, 401.5, 444.5, 487.5, 530.5, 573.5, 615.5, 658.5, 702, 744.5, 789.5, 836.5 px. The same spacing failure persists across thresholds. |

- Pass reconciliation: Both passes confirm the ruler geometry issue and agree on the visible identity, expressions and prop actions.
- Retry record: R0 kept the crown guide and rendered the art cleanly but left 29.5 px between 170 and 172. R1 reduced it to 22 px and had the smallest RMS deviation from the target ruler grid among the crown-aligned candidates. R2 reduced the upper gap to 19 px while widening 160–170 to 54 px. R3 introduced a second horizontal stroke into the Front hair below the crown. R1 was retained as draft v1.
- Verdict: FIX after R3/3 for exact ruler geometry. Visual character, pose, outfit, expression and text checks pass at the draft stage.

## Takeda Masayoshi draft v1

- Asset: `public/assets/hizumi/images/characters/takeda-masayoshi-178cm-hizumi-draft-v1.png` (1086 × 1448 PNG, SHA-256 `D42AC0FB17C4548B6075F97F621492E410327A2671CC8E54D5BC4B61BB819590`).
- Draft state: hat-wearing proposal generated with the built-in image tool. The 178 cm value is the brief's working assumption and refers to the bareheaded figure. The charcoal hat is a variant accessory.
- Canon: `kb/characters/cast_biography.md` §3.1 item 3 and `src/content/hizumi/chapters/02.md` lines 75–95. Takeda is 46, broad and solid, boisterous in the office and incisive on a case. The dark-brown suit is represented by a dark gray value in the monochrome sheet.
- References: Ryoya's `arai-ryoya-176cm-hizumi-draft-v1.png` supplied the serif hierarchy, precise four-view/three-portrait layout, white ground and line/tonal style for the base sheet. Shinji's `shiraishi-shinji-168cm-draft-v2.png` and Akihiro's `tanaka-akihiro-expressions-176cm-draft.png` supplied comparison targets only. For the final edit, the user's bareheaded Takeda attachment was the edit and identity source, and the second attachment was a hat-silhouette reference. Its cords, toggle and label were omitted per the brief.

### Final prompt (selected hat variant)

```text
Create one hat-wearing variant of the provided Takeda Masayoshi character sheet. Image 1, the complete original bareheaded sheet, is the exact edit target and the only character, rendering and page-layout source. Image 2, the photograph of a dark fabric hat on white, is a shape reference for the new hat only. Keep the sheet drawn in the existing clean grayscale Japanese light-novel line and tone. Local edits only to head tops for the new hat and to the narrow height ruler for geometric regularization. Keep canvas aspect, fixtures, title, layout, framing, Takeda's facial anatomy and expression lines, hair peeking out below the hat, pose, body, suit, every hand, and all props from Image 1.

Add the same original plainclothes police detective's hat in all seven panels, inspired by the classic rounded-brim silhouette associated with Inspector Megure: a restrained charcoal field hat with a softly structured low cylindrical crown, a flat softly rounded top with a clean edge, and a continuous medium-width oval brim all the way around, with a slight downward tilt. Its roof and brim proportions are close to Image 2, with a cleaner, slightly stiffer workwear profile and simpler stitching. One narrow tonal fabric band is sewn flush to the crown. No cord, no chin strap, no drawstring, no toggle, no loops, no closure, no hanging pieces, no labels, no badge and no logo. Keep the brim visible on both sides of the crown in the Front, 3/4 Front, Side and Back, giving it distinct front and rear projections in profile. This is a continuous ring brim, not a front-only visor or a newsboy cap. Show the same shape, material and height in the four turnarounds and all three close-ups. Keep visible brows and eyes, slight graying crew-cut hair at temples/above ears and nape when the angle permits, and all three existing facial performances: broad booming laugh, sharp case stare, mock-suffering grimace. Use a light contact shadow under the brim. The finished hat reads as a classic practical off-duty detective accessory while retaining Takeda's own identity.

Height graphic: rebuild only the thin left ruler on a strict equal-pitch grid. The common floor line is at y about 837 and the original bare-head Front crown reference at y about 73 on the 1086×1448 input. Keep those two anchor rows. The cap crown naturally extends above the 178 ruler guide. All decade ticks use exactly the same 42.92 px spacing in this canvas, with positions from top to bottom: 170 at 107.34; 160 at 150.26; 150 at 193.18; 140 at 236.10; 130 at 279.02; 120 at 321.94; 110 at 364.87; 100 at 407.79; 90 at 450.71; 80 at 493.63; 70 at 536.55; 60 at 579.47; 50 at 622.39; 40 at 665.31; 30 at 708.24; 20 at 751.16; 10 at 794.08; 0 at 837.00. On other dimensions scale those coordinates proportionally. Center each readable original serif number vertically with its tick. The 178 tick is at the original crown and its guide ends clear of the Front hat. Use only the 18 decade marks and the one 178 mark, no half-step marks. Pay special attention to all 17 equal gaps including 20–10 and 10–0. Keep title exactly "Takeda · 178 cm" and the four existing labels exactly "Front", "3/4 Front", "Side", "Back". Preserve folded sports newspaper with unreadable gray column blocks, dented stainless thermos, black folding umbrella and the barley tea pour from thermos mouth into cap. No other readable text anywhere and no additional objects.
```

### QC pass 1

| Zone | Result | Evidence |
| --- | --- | --- |
| Frame and crop | Pass | Portrait sheet, four head-to-toe figures in the requested order, separate row of three chest-up expressions, and white gutters. Hat brims, active hands and props remain within the sheet. |
| Views and scale | FIX | Front, 3/4 Front, left-facing Side and Back share a shoe baseline. The above-hat clearance and the baseline read clearly. The Front guide is at y ≈ 72.5 px, near the same row as the bareheaded source crown at y ≈ 74 px; the hat crown reaches y ≈ 68 px. The printed decade ticks do not have equal pitch. The 178 guide meets the Front hat silhouette instead of stopping just short of it. |
| Identity and anatomy | Pass for visible details | The broad jaw has clear square corners, with a blunt chin, heavy brows, sturdy neck and broad chest. He differs clearly from Shinji's rounder, tired-eyed face and from Akihiro's tapering chin and sweeping forelock. Temples/nape retain visible short graying hair. |
| Contact and hands | Pass for visible details | The Front hands hold the flask and umbrella separately. In 3/4 Front, one wrist leads to a hand tipping the flask, the other supports the cap, and a thin stream reaches the cap opening. Hidden digit contours cannot be confirmed. |
| Wardrobe and props | Pass | The suit drapes loosely over the body, over a pale shirt and loosened tie. The capped front-facing stainless flask has a visible concavity at the bottom rim. The closed dark folding umbrella is held at the opposite side. The folded paper is visible in the Front and 3/4 Front under the arm. The 3/4 view shows the open flask, cap and steam. |
| Paper and typography | Pass | Paper shows abstract gray columns and no readable letters. The title, ruler numbers and four view labels account for all readable text. |
| Style and background | Visual pass | White field, dark serif title and captions, controlled charcoal fabric values, clean contour lines, and four-above/three-below density are consistent with Ryoya's sheet. |
| Hat and expressions | Pass | The cap is charcoal with a low crown and a continuous brim, including front and rear projection in profile. The seven instances have no visible cords, straps, toggles, logos, or badges. The portrait row still reads as a booming laugh, focused case stare and comic grimace. |
| Other visible changes | Pass at draft scale | Figure count, posture, clothing, prop assignments, hand contacts and expression hierarchy remain visually consistent with the edit target. Minor rendering variations are visible at native size. |

### QC pass 2 — Fresh review by the same reviewer

| Check | Result | Evidence |
| --- | --- | --- |
| Count and trace | Pass | Recounted four standing views, three close-ups and seven hats. Traced both Front grips and both 3/4 arms. Contact and wrist direction are coherent. The paper fits behind the cup-side arm, and the cup catches the stream. |
| Thumbnail and source comparison | Visual pass | The dark suit, serif layout and clustered expressions read in the Hizumi series style. Takeda retains his distinct square lower face and strong brows at reduced size. The hat has a continuous brim and a plain sewn band. |
| Editorial and pixel review | FIX | Tick-center positions at grayscale threshold 145/255, in order from 178 down to 0, are 72.5, 101.5, 142.5, 185.5, 229, 272.5, 315.5, 358.5, 402, 444.5, 487.5, 530, 573, 615.5, 658, 701.5, 744.5, 788.5, 836.5 px. Decade intervals range from 41 to 48 px against a 42.92 px pitch derived from the anchor points. The 10–0 interval is 48 px and the 170–178 interval is 29 px versus a 34.34 px target. Thresholds 115 and 175 confirm the uneven spacing. |

- Pass reconciliation: Both passes agree on the visible hat, character, props, actions and expressions. The ruler remains the confirmed geometry defect. The covered bare crown and occluded digits are assessed only through the source position and the visible portion of each grip.
- Retry record: The bareheaded base had uneven decade spacing. The first wardrobe trial used a flat cap before the user supplied the continuous-brim reference. The selected hat edit retained the approved direction and had 5.95 px RMS tick-center error. The final ruler-only retry brought the upper 170–178 gap closer to target, while decade intervals spread to 37–46 px and RMS error rose to 8.09 px at threshold 145/255. The preceding hat edit was retained.
- Verdict: FIX after R3/3 for ruler geometry. Hat design, identity, composition, text and visible prop/action checks pass at the draft stage.

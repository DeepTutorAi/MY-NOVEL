# Hizumi web assets: image brief

Status: brief for one production pass, written 2026-11-23. All results are proposals until the author approves them. Nothing produced here is referenced by site code yet.

Design context: `C:\Users\super\Desktop\test\src\plan\hizumi\web-design-plan.md` (read sections 2, 3.4, 5 and 6 before starting).

## 1. What the images are for

The Hizumi site builds its motion in code (press run, halftone, loupe, track transitions). Images supply only what code cannot draw well:

- source photographs for the home-page newspaper, which code converts to halftone, and
- quiet backgrounds that sit behind the reading column, the way Tsukinomi uses `C:\Users\super\Desktop\test\public\assets\tsukinomi\images\backgrounds\section-01.webp` (1536x864).

Do not request GIFs, animation, video, UI mockups, logos, diagrams, the contents-page ship drawing, or character portraits. Those are out of scope for this pass.

## 2. Look references (read-only)

- `C:\Users\super\Desktop\test\public\assets\hizumi\images\hub-card.webp`: the approved Hizumi cover. Cinematic and realistic: a dark navy steel cruise liner bow-on out of fog, faint violet edge light, amber cabin windows, pale bridge glass. All colour backgrounds must sit in this world.
- `C:\Users\super\Desktop\test\public\assets\tsukinomi\images\backgrounds\section-01.webp`: the role of a reading background (scale, quiet centre). Match the role, not the style.

Story facts to keep consistent: `C:\Users\super\Desktop\test\src\plan\hizumi\kb\worldbuilding\vessel_layout.md` and `machine_and_vessel.md`. The ship is the M.V. Shinonome, a modern luxury cruise-research liner, Tokyo Bay, February 2020.

## 3. Rules for every image

1. No legible text, numbers, logos, flags, brand marks or ship names anywhere in the image. Captions and labels are added by code.
2. No identifiable main characters. Distant, back-turned or blurred figures only. Never show Hina, Reika, Nao, Ryoya or any Kusabi or Tsukinomi character (crossover spoiler rule).
3. No motifs owned by other novels on this site: no portholes used as a frame, no underwater views or water caustics, no rain on glass, no lightning, no CRT scanlines or TV static, no cassette or tape objects, no cyan-dominant grading.
4. Era-correct for February 2020 Japan: modern but not futuristic, no holograms, no sci-fi interfaces.
5. Backgrounds keep the middle 40% of the width calm and low in contrast, because the reading column covers it. Interest goes to the edges.
6. Realistic photographic rendering, not anime or light-novel illustration.

## 4. Image list

Priority A is needed first. Do B after A is accepted. C is optional.

| # | Priority | Output name | Format | Content |
|---|---|---|---|---|
| 1 | A | `press-gala.png` | 3:2, black and white | A 2020 newspaper photograph: the Shinonome alongside a Tokyo Bay cruise pier at dusk on gala day. String lights on the decks, guests boarding up a gangway in small dark silhouettes, pier lamps. Strong tonal range (true blacks and clean whites) because code turns it into halftone. |
| 2 | C | `press-extra.png` | 3:2, black and white | Extra-edition photograph: a white patrol vessel (no lettering, no flag) leaving a breakwater at night into a heavy sea, spray over the bow, harbour lights behind. |
| 3 | C | `press-rescue.png` | 3:2, black and white | Rescue-edition photograph: open sea just after dawn, calm swell, two enclosed orange lifeboats (they read grey in monochrome) seen from a helicopter at a distance, a large white rescue ship approaching on the horizon. No wreck visible. |
| 4 | B | `bg-a-gala-atrium.png` | 16:9, colour | The Grand Atrium on gala night: four open balcony tiers, marble floor, warm amber light with a soft violet accent, a blurred crowd far below. Premium and calm, nothing wrong yet. |
| 5 | B | `bg-a-deck2-corridor.png` | 16:9, colour | Deck 2 aft service corridor at night: painted steel, conduits and cable trays, a breaker cabinet on the left wall, emergency lighting, a faint violet glow under a sealed door at the far end. Claustrophobic, empty. |
| 6 | B | `bg-a-dawn-sea.png` | 16:9, colour | Open sea at dawn after a storm: grey-gold light breaking through cloud, long calm swell, one small orange lifeboat far off at one edge. Quiet relief. |
| 7 | B | `bg-b-office.png` | 16:9, colour | A Japanese police investigation office in 2020 (generic government office): rows of desks with stacked files, a whiteboard with unreadable marks, fluorescent ceiling lights half off, evening. Desaturated and soft, because a light paper column sits over it. |
| 8 | B | `bg-r-harbour.png` | 16:9, colour | Before dawn at a small island fishing harbour in the Izu islands: fishing boats rafted together, one white patrol boat moored apart at the deepest berth, a lit radio-room window, wind on the water. |
| 9 | C | `press-gala-warp.png` | edit of #1 | The same frame as #1, edited through the image's own Edit box, with one extra figure at an upper deck rail whose silhouette is subtly wrong (stretched, out of true). Everything else must stay identical so code can swap the two under a loupe. If the edit shifts the frame, discard it; code will draw the figure instead. |
| 10 | C | `bg-a-promenade-storm.png` | 16:9, colour | Exterior promenade deck on Day 3: overcast turning to storm, empty deck chairs strapped down, wet steel, grey sea. |
| 11 | A | `press-launch-stage.png` | 3:2, black and white | Opening-edition photograph, the research launch on board: a stage in the ship's event hall, a sleek covered device on a plinth being unveiled, executives in dark suits at a lectern seen from the press pit, raised press cameras and flash in the foreground. Corporate and confident. Executives small or half-turned; no legible banner or logo. |
| 12 | A | `press-survivors.png` | 3:2, black and white | Closing-edition photograph: survivors brought ashore at a harbour or heliport after the sinking. Stretchers, foil blankets, rescue crew in helmets and life vests, an ambulance's open rear doors. Seen from behind a barrier at a distance; no faces readable. Sombre, documentary. The ship is not shown. |
| 13 | A | `press-apology.png` | 3:2, black and white | Closing-edition photograph: a Japanese corporate apology press conference. Three executives in dark suits bowing deeply behind a long table with a white cloth and a row of microphones, a blank backdrop, camera flashes from the press. Heads down, so no faces. |

Notes on the closing edition (author direction, 2026-11-23):

- The newspaper appears twice inside the novel: an opening edition about the research launch on board, and a closing edition after the sinking that covers the casualties, the company's apology, and an account that gets parts of the truth wrong, as outsiders would.
- A version of the ship picture with an editorial mark on it is made in code from image #1, so it needs no new image.
- Article text is written separately; images must not contain any text.

## 5. Quality control (apply to every image before saving)

ChatGPT's own checks are tuned to light-novel character art and do not cover these points. Check each one yourself and redo or edit the image when any fails.

| Check | Pass when |
|---|---|
| Text | No letters, digits or symbols that read as text anywhere, including signs, hull, lifeboats and paper. |
| Ship plausibility | Hull, decks, lifeboat davits and funnel make sense; no melted railings or duplicated decks. |
| People | Figures have plausible limbs at the distance shown; no faces in focus. |
| Era | Nothing past 2020 (no holographic screens, no futuristic vehicles). |
| Taken motifs | None of the items in section 3 rule 3. |
| Palette | Colour backgrounds match the cover's world (navy steel, amber, faint violet); no cyan cast. |
| Quiet centre | Backgrounds: the middle 40% has no strong edges or bright highlights. |
| Monochrome | Press photographs are true black and white with a full tonal range. |
| Artefacts | No seams, smears, repeated objects or warped perspective. |

## 6. Saving

- Generated files download to `C:\Users\super\Downloads`.
- Convert with `sharp` (already a project dependency) into `C:\Users\super\Desktop\test\public\assets\hizumi\images\web\`:
  - press photographs: 1600 px wide, WebP quality 85, kept grey;
  - backgrounds: 1536x864, WebP quality 82, plus AVIF and JPG at the same size, as Tsukinomi's background slots do.
- Keep the original PNGs out of the repository.
- Do not overwrite `hub-card.webp` or `hub-card-v2-proposal.webp`.
- Do not edit site code, content, or any file outside `public\assets\hizumi\images\web\` and this brief's results note (section 7). Do not commit.

## 7. Results note

When finished, write `C:\Users\super\Desktop\test\src\plan\hizumi\web-asset-results.md` with:

- one row per image: number, saved path(s), QC result, retries used, anything that still looks wrong;
- images skipped or failed, with the reason;
- the exact final prompt used for each accepted image, so it can be reproduced.

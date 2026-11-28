# Hizumi web design: concept and scope

Status: draft for author review. Written 2026-11-23. No implementation has started.
Phase: this document covers phase 1 (a reader that is unique to Hizumi). Phase 2 ideas are parked in section 12 and stay out of scope until the author opens them.

Inputs read for this draft:

- Story: `src/plan/hizumi/kb/story_concept.md`, `kb/worldbuilding/machine_and_vessel.md`, `kb/worldbuilding/vessel_layout.md`, `work/outline/*`, `work/drafts/chapter_00.md` to `extra_03.md`.
- Site: a code and live-UI audit of Lodge and Tsukinomi (2026-11-23, build of 2026-11-22 served from `dist/`), a code survey of Sea and Kusabi, and the shared modules under `src/components/_shared` and `src/scripts/_shared`.
- Hook reference supplied by the author: "The Harbour Courier", a single-file 1926 broadsheet. Its mechanics: a press run that prints the page column by column, halftone photographs drawn procedurally, a brass loupe that redraws the halftone dots at four times instead of enlarging pixels, a fold that narrows the paper to one story, and a "stop press" control that reprints the page as a later edition with new headlines. Every motion has a reduced-motion path.
- Approved cover: `public/assets/hizumi/images/hub-card.webp`. Hub accent already set to `#A99BFF` in `src/data/_novels.ts:97`.

## 1. Purpose and success criteria

Give Hizumi a reader whose structure, not only its colours, comes from the story: two investigative tracks, five days, and a machine whose resonance warps perception.

Phase 1 is done when:

1. Every chapter and extra can be read by direct link or refresh, with the shared type controls (font size, line height), resume, and prev/next working.
2. The reader shows which track a scene belongs to (ship or mainland) and switches presentation at scene level, not chapter level (section 4).
3. The site's state follows story time (Day 1 to Day 5) instead of the reader's clock.
4. The home page opens with the newspaper hook (section 5.4), skippable, with a still version under reduced motion.
5. No decorative layer covers body text, body text is never distorted, and every motion item has a reduced-motion still.
6. No motif listed as taken in section 3.4 is reused.
7. The defects in section 3.3 are not carried into Hizumi.
8. Tests, type check, build and a screenshot review at desktop and phone width pass for each delivery round.

## 2. Story facts that drive the design

| Fact | Design consequence |
|---|---|
| Modern sci-fi and psychological horror on the cruise-research liner M.V. Shinonome, February 2020. | Contemporary surfaces: ship wayfinding signage, naval-architecture drawings, office paper of 2020. Not candlelit paper, not analogue tape. |
| Two tracks: Track A on the ship (Reika, Hina, Nao), Track B on the mainland (Ryoya and Sōsa Nika, an economic-crime unit). | Two presentation modes that alternate inside chapters. |
| Five days. The AETHEL Core runs in calibrated low power on Day 1; runaway starts between Day 2 evening and Day 3; the 72-hour threshold falls at dawn on Day 5. | Story-time state per scene; progress shown as the runaway clock. |
| 歪み: perception warps under resonance; standing waves in a steel hull. | Visual language of warp, interference and standing waves, applied to chrome and cutscenes only. |
| Track B follows money: shell companies, depreciation ledgers, crate tags, shipping records. | Track B paper is financial and logistics paper: spreadsheets, manifests, highlighter. |
| Prologue is a Coast Guard search-and-rescue log with names and coordinates blacked out. | The redaction stays as written text in the chapter. It is not turned into an animated effect (Sea owns that, section 3.4). |
| Final book of the Tsukinomi, Kusabi, Hizumi trilogy; Hina and Haruto come from Tsukinomi; Extra 3 is a Kusabi reunion. | Cross-novel callbacks are possible later (phase 2). Kusabi pages must not name Hizumi: `src/scripts/kusabi/kusabi-contract.test.ts:38`, `verify-kusabi-dist.ts:28`. |
| Cover: dark navy steel hull in fog, faint violet edge light, amber cabin windows, pale bridge glass. | Palette in section 5.2. |

## 3. Baseline

### 3.1 Shared by Lodge and Tsukinomi (reuse the mechanism, redesign the surface)

- Fixed top bar, single reading column, dark only.
- Chapter-opening cutscene on the shared runner (`src/scripts/_shared/cutscene/`), once per day from 06:00, skippable, `?cutscene=replay`.
- Shared type controls: `ReaderTypeControls.astro`, `ReaderTypeHead.astro`, `src/scripts/_shared/reader-type-core.ts` (font size in 4 steps, line height in 2).
- Music and soundscape in one settings panel (Howler).
- Canvas backdrop that avoids the article rectangle, on `scene-runtime.ts`.
- Local time-of-day theme (the same script copied into both base layouts).
- Resume through `?resume=1` with a block index, excerpt and highlight.
- Secret active-reading timer that unlocks extras; developer key (`dev-key.ts`); characters revealed by chapter.

### 3.2 Signature elements per novel (do not copy)

| Novel | Signature elements |
|---|---|
| Lodge | Paper sheet with red margin, candle progress, guest-records ledger with READ stamp, suspect board with pins, guest book, pencil snow and whiteout, drift level, runes, lamp-pointer cutscene. |
| Tsukinomi | Walkman panel, station-name sign header, split-flap departure board, rail line, route-map characters, train page transition, moon-sea sky, sakura and rain particles, film-frame figures, tape dividers, cassette hiss. |
| Sea | Hanging sea seen from below, WebGL water caustics, strata contents page, sonar and radar sweep, current rail progress, location plate with mono time, mono scene timestamps, porthole cutscene, redacted dossier cutscene with burning bar and stamp, per-grapheme title reveals, cyan `#00E5FF` and copper, pressure-hum, encrypted gate. |
| Kusabi | Cassette tape everywhere (tape shelf, "ม้วนที่", reel counter, "ฟังแล้ว" stamp), Sriracha paper labels, red `#e53935` on near-black, rain with lightning, REC and CAM overlay ending in "NO SIGNAL", CRT scanlines on gallery images, TV-static monitors cutscene, fillable character files, keypad quiz, cassette hiss. |

### 3.3 Defects not to inherit

Verified in source and, where marked, in the browser.

1. Display fonts without Thai glyphs: Lodge headings use Cormorant Garamond; Tsukinomi headings use Noto Serif JP with an unloaded `Noto Serif Thai` fallback (browser: computed `font-family` on `h1`). Sea's display face is also Cormorant. Hizumi must load a display face that covers Thai.
2. `--tsuki-accent` is used by 7 rules and defined nowhere (browser: empty custom property), so some Tsukinomi controls lose their focus outline. `ReaderTypeControls.astro:114-119` falls back to it. Fix in the shared component before Hizumi reuses it.
3. Lodge's settings panel is hidden with `opacity: 0; pointer-events: none` only, stays in the tab order, and Lodge has no skip link (browser: range input `tabIndex` 0 while closed). Hizumi panels use `inert` when closed, plus a skip link.
4. The site 404 renders inside `LodgeChapterLayout` (`src/components/_shared/NotFoundScene.astro:2,16`), so every novel's missing page looks like Lodge (browser: a Tsukinomi URL that does not exist shows the Lodge shell).
5. Gates are client-side only. Lodge's puzzle answer ships in `dist/_astro/*.js` and Tsukinomi's vault JSON is plain. This is spoiler protection only, and Hizumi should state that level explicitly.
6. Lodge, Tsukinomi, Sea and Kusabi each have their own `:audio:enabled` key. Lodge and Tsukinomi write theirs and never read it back. Decide the restore behaviour before building Hizumi audio.

### 3.4 Motifs that are taken

Hizumi's first draft concept used several motifs that other novels already own. They are replaced as follows.

| Motif | Taken by | Hizumi uses instead |
|---|---|---|
| "NO SIGNAL" state, REC clock overlay | Kusabi (`scripts/kusabi/reading/reader.ts:107`) | No signal wording in chrome. The loss of contact is told by the story and by the newspaper edition. |
| CRT scanlines, TV static | Kusabi (`pages/kusabi/extra/index.astro:307`, monitors cutscene) | Moiré interference and standing-wave (Chladni) patterns, and image warp. |
| Animated redaction bar, dossier with stamp | Sea (`scripts/sea/cutscene/scenes/dossier.ts:50`) | Redaction kept as static text in the prologue only; no stamps anywhere. |
| Place plate with mono time, mono scene timestamps | Sea (`components/sea/reading/LocationPlate.astro`) | Track A: ship wayfinding sign (deck pictogram, frame number, arrow) and the runaway clock `T+hh`. Track B: a printed spreadsheet row on light paper. |
| Porthole, underwater caustics, sonar | Sea | The ship seen in naval-architecture line drawing; the sea only as a waterline. |
| Cyan accent | Sea (`#00E5FF`) | Resonance violet `#A99BFF` with steel and amber. |
| Per-grapheme title reveal | Sea | Titles resolve through interference: two offset line patterns come into phase. |
| Cassette, tape, hiss | Tsukinomi, Kusabi | No tape. Ship public-address chime and marine VHF radio for sound. |
| Rain particles, lightning | Tsukinomi, Sea, Kusabi | No weather particles. The storm is carried by sound and, in phase 2, by ship motion. |
| Strata contents going down in bands | Sea | General-arrangement drawing of the ship (decks and frames). The difference has to be checked in the mock. |
| Rubber stamps | Lodge, Sea, Kusabi | Highlighter strokes and printed forms. |

Not used by any novel yet: a light theme, newspaper, halftone, moiré and standing waves, image warp, highlighter, ship wayfinding signage, PA chime, VHF radio.

## 4. Track map (measured from the drafts)

Scenes are split on the existing `* * *` breaks (156 in total: 138 in chapters 0 to 12, 18 in the extras). Track was assigned by place and cast keywords, then every ambiguous or boundary scene was read and corrected by hand.

| File | Scenes, in order (A ship, B mainland, R record, C convergence) |
|---|---|
| chapter_00 (prologue) | R R R R R R (Coast Guard patrol boat and radio room) |
| chapter_01 | A ×16 |
| chapter_02 | B ×8 |
| chapter_03 | A A A B B A A A B B A (corrected during the build: scene 5 is the police room) |
| chapter_04 | B B B B B B B A A A A A A |
| chapter_05 | A ×13 |
| chapter_06 | B ×10, then A A |
| chapter_07 | A ×8 |
| chapter_08 | A ×8 |
| chapter_09 | A ×7, then B |
| chapter_10 | A ×8, then B ×4 |
| chapter_11 | A ×13 |
| chapter_12 | A A A A B B B C C C (corrected during the build: scene 8 is already the convergence) |
| extra_01 | A A, then R ×4 (Hina's memory on the ship, then on land) |
| extra_02 | R ×9 (Reika's recovery on land) |
| extra_03 | R ×3 (reunion in Tokyo) |

The table above is the scene data as built (`src/data/hizumi/scenes.ts`, 156 scenes: 138 in chapters 0 to 12 and 18 in the extras). The sync script splits on the same breaks and fails the build if a chapter's scene count drifts from this data.

Findings:

- Seven of twelve chapters change track inside the chapter. Only chapters 1, 5, 7, 8 and 11 are Track A only, and only chapter 2 is Track B only.
- Track B is about 37 of 132 scenes in chapters 1 to 12 (about 28%).
- Track switches fall on existing scene breaks, so the break is the natural place for the switch transition.
- Several switches are story beats: chapter 4 cuts from the police room to the ship around the dropped call; chapter 9 ends on the mainland while the ship is dark; chapter 12 brings Track B physically to Track A.

Consequence: presentation must switch per scene. This needs a scene marker in the content (section 7).

## 5. Design

### 5.1 Concept

One medium, rendered honestly, with every interaction a real action on that medium. This is the lesson taken from "The Harbour Courier".

- Hook and home: a 2020 Japanese daily newspaper (fictional title). Editions follow the story; the paper reprints as the reader moves through the days.
- Track A, "Shinonome": the ship's own wayfinding signage and general-arrangement drawings. Calm and premium on Day 1, then increasingly warped by resonance.
- Track B, "Ledger": the economic-crime file of 2020. Light paper, spreadsheets, manifests, highlighter. It does not degrade; it accumulates.
- Record mode, for the prologue and extras 2 and 3: neutral, after the fact.

### 5.2 Visual identity (proposal)

| Token role | Track A (Shinonome) | Track B (Ledger) |
|---|---|---|
| Background | deep navy steel, near `#0B0F18` | warm off-white paper, near `#EEEAE1` |
| Surface | brushed steel panel, near `#141B27` with a pale hairline | printed form with grey rules |
| Ink | `#E6ECF2` | `#1E1E1E` |
| Accent | resonance violet `#A99BFF` (hub accent) | highlighter yellow, used as a stroke behind text, not as text colour |
| Data | pale bridge-glass grey-blue, kept desaturated so it does not read as Sea cyan | spreadsheet blue-black |
| Warm light | cabin amber, near `#F0B464`, sparingly | none |

Values are starting points, to be measured for contrast (WCAG AA for body text in both modes).

Typography: body stays IBM Plex Sans Thai Looped for continuity of reading comfort. The display face must cover Thai (open decision 2). Data labels use a monospace with tabular figures for frames, hours and amounts.

### 5.3 Story-time state

- Each scene carries `day` (1 to 5) and optionally `hour`, `deck` and `frame`.
- `data-day` on the body sets the strength of warp in chrome, the runaway clock, and the density of the interference backdrop.
- The reader's local clock is not used, unlike Lodge and Tsukinomi.

### 5.4 The newspaper (home hook and two in-story editions)

Built on the mechanics of the author's reference, re-authored for 2020 and for Thai text. It is not a copy of the reference.

Author direction (2026-11-23): the newspaper appears at the start and again at the end of the novel.

**Opening edition: the research launch.** Placed at chapter 0 or chapter 1 (open decision 4); the same edition is the home-page hook. It reports Seiran Holdings unveiling the AETHEL Core on board the Shinonome as a research and technology launch. It spoils nothing.

**Closing edition: after the sinking.** Placed after chapter 12 is read, before the extras. It is written as outsiders saw the events, without knowing what really happened:

- the sinking and the casualties, illustrated either by survivors brought ashore (no ship shown) or by the earlier ship photograph with an editorial mark on it;
- the company's apology, with a press-conference photograph of executives bowing;
- coverage that gets parts of the truth wrong in a plausible way, so the reader, who knows what happened, sees the distortion. This is 歪み carried from perception into the public record.

Mechanics:

1. Press run: the page prints column by column.
2. Loupe: the reader can inspect the halftone photographs. The dots redraw at magnification. In the closing edition the loupe can show details the official story leaves out.
3. Fold to story: choosing a headline folds the paper down to that article, as in the reference.
4. Stop press: on the home page, a reader who has finished the novel can switch the hook from the opening edition to the closing one. A reader can only print editions they have reached, so the newspaper never spoils.
5. Reduced motion: the page appears printed, the loupe shows a still magnified crop, and editions swap with a short fade.

Content: the article text of both editions has to be written (open decision 4). The images are produced from `src/plan/hizumi/web-asset-brief.md`.

### 5.5 Reader

- Top bar: title mark, contents, characters, settings, and the runaway clock for the current scene.
- Scene header, replacing the plain break:
  - Track A: a ship wayfinding sign (deck pictogram, `DECK 5`, frame number such as `FR 22`, arrow toward the scene's direction) plus `T+31h` once runaway has started.
  - Track B: a printed spreadsheet row on light paper (date, place, file reference).
- Track switch at a scene break: a short transition (under 600 ms) that changes the column from steel to paper or back. On the chapter 4 dropped call, the transition uses an interference collapse instead of a plain swap.
- Progress: the runaway clock across the book. Days 1 and 2 show "calibrated low power"; from the runaway point it counts toward 72 hours, which is reached at the last chapter.
- Scene divider: a short standing-wave line whose amplitude and asymmetry grow with the story day.
- Figures: Track A as general-arrangement crops or deck photographs; Track B as printed attachments with a highlighter mark.
- Body text is never animated, blurred, skewed or colour-split.

### 5.6 Contents page

- Desktop: a general-arrangement drawing of the Shinonome in line art, side elevation with decks and frame numbers, chapters placed where their scenes happen. Read chapters are drawn in; unread ones stay faint. The waterline rises only after the final chapter is read.
- Phone: a two-lane timeline, Day 1 to Day 5, with Track A and Track B lanes.

### 5.7 Characters page

- Ship side: passenger manifest lines and crew ID badges.
- Mainland side: unit roster printed on office paper.
- Reveal by chapter, half-body crops, plain facts, no line-ups (author rule from earlier character pages).
- Must not resemble Kusabi's fillable files or Lodge's pinned board; check in the mock.

### 5.8 Settings panel

- A ship console panel that wraps the shared `ReaderTypeControls`.
- Requires extending `ReaderTypeNovel` in `src/scripts/_shared/reader-type-core.ts:9` (currently `"lodge" | "tsukinomi"`).
- Closed state uses `inert`; Escape and outside click close it; focus returns to the trigger.

### 5.9 Audio

No Hizumi audio assets exist (`public/assets/hizumi/` holds two images). Candidates not used elsewhere: the ship's public-address chime, marine VHF radio chatter, a low beating resonance tone. Avoid hull or pressure hum (Sea) and hiss (Tsukinomi, Kusabi). Open decision 5.

### 5.10 Gates and unlocks

- Reuse the shared developer key and the active-reading timer.
- Extras open as "EPIRB signal received", matching the story's escape beat.
- Unlock notices arrive as a PA chime and a one-line ship announcement.

## 6. Motion graphic map

| Place | Motion | Technique (proposal) | Reduced-motion still |
|---|---|---|---|
| Home hook | Press run, halftone print, loupe, fold to story, edition reprint | Web Animations API and canvas, as in the reference; GSAP is available (dependency used by Sea) if a longer timeline is needed | Printed page, static loupe crop, fade between editions |
| Title reveals | Two offset line patterns slide into phase and the title becomes legible | Canvas or SVG patterns | Title shown plainly |
| Track switch | Steel to paper or paper to steel, under 600 ms | CSS / Web Animations API | Instant swap |
| Chapter 4 dropped call | Interference pattern collapses across the chrome | Canvas | Static frame |
| Scene header | Sign slides in from its arrow direction; spreadsheet row prints | CSS | Static |
| Runaway clock | Hours step as scenes pass | CSS transition | Value only |
| Chapter cutscenes | One mechanic per act, all from the story: tuning the PA microphone at the gala, the dropped call, the 72-hour clock, sand forming standing-wave figures on a plate as the steel hums, the waterline | Shared cutscene runner, canvas | Runner's still mode |
| Backdrop (Track A) | Faint moiré field whose density rises with the day | Canvas on `scene-runtime.ts` | Static texture |

Rules:

- No motion over body text.
- Flashes stay within the WCAG three-flashes limit. Tsukinomi's `scene-measure` tooling can be reused to check this.
- Moiré is low contrast; it is checked for discomfort on screen before approval.
- Motion pauses when the tab is hidden.

## 7. Content markup

Scene metadata has to live in the chapter sources. Proposal, to be approved before any content file is changed:

```md
::scene{track="b" day="3" hour="12" place="คาซุมิงาเซกิ"}
```

The marker goes where `* * *` stands today and is rendered by a Hizumi branch in the rehype pipeline (`astro.config.mjs`, alongside the Tsukinomi, Sea and Kusabi branches at about line 146). The drafts in `src/plan/hizumi/work/drafts/` stay as they are; markers are added when chapters are copied into `src/content/hizumi/`.

## 8. Integration checklist

| Item | Location |
|---|---|
| Content collection for chapters and extras | `src/content.config.ts` |
| Type controls novel union | `src/scripts/_shared/reader-type-core.ts:9` |
| Per-profile storage prefixes | `src/components/_shared/ProfileStorageInterceptor.astro:27-54` |
| Markdown branch (scene marker, dividers, figures) | `astro.config.mjs` |
| Hub entry moves from upcoming to live | `src/data/_novels.ts:88-98`, hub tests in `src/scripts/hub/*.test.ts` |
| Novel-neutral 404 | `src/components/_shared/NotFoundScene.astro` |
| Kusabi must still not name Hizumi | `src/scripts/kusabi/kusabi-contract.test.ts:38` |

## 9. Delivery rounds

Each round ends with screenshots at desktop and phone width for author review before the next round starts.

| Round | Content |
|---|---|
| H0 | Shared fixes: Thai display face rule, `--tsuki-accent` fallback in the shared controls, novel-neutral 404, `inert` pattern for panels. |
| H1 | Skeleton: routes, collection, base and chapter layouts, shared controls, resume, prev/next, Track A and Track B column styles, scene marker rendering. |
| H2 | Identity: story-time state, runaway clock, scene headers, track-switch transition, dividers, figures. |
| H3 | Newspaper component (press run, loupe, fold, stop press), the opening edition as home hook and in chapter 0 or 1, the closing edition after chapter 12; contents drawing and phone timeline. |
| H4 | Characters page, cutscenes, gates and extras, audio if approved. |

## 10. Verification

- Unit and contract tests for scene parsing, track state, runaway clock and edition selection.
- A contract test that the Hizumi build does not use the taken motifs in section 3.4 by name.
- Type check and build.
- Browser check of every chapter at 1440x900 and 375x812: text never covered, focus visible, panels unreachable when closed.
- Reduced-motion run of every motion item.
- Flash and frame-time measurement on the hook, the moiré backdrop and the cutscenes.

## 11. Risks

| Risk | Mitigation |
|---|---|
| Warp and moiré hurt readability or comfort over long chapters. | Effects on chrome and cutscenes only; body text untouched; low-contrast moiré; a motion switch in settings. |
| Photosensitivity. | Flash limits measured; no full-screen flashes; reduced-motion stills. |
| Light Track B paper next to dark Track A is jarring at night. | Short transition; Track B paper tuned warm and dim; author review of a mock before H2. |
| The general-arrangement contents page reads like Sea's strata. | Side elevation with frames and the ship's outline, not horizontal bands; compare both in the mock. |
| The newspaper hook reads as a copy of the reference. | New era, language, layout and story; the loupe gains a story function (the warped figure); the edition logic is tied to reading progress. |
| Display font coverage for Thai. | Choose and test the face in H0. |
| Spoilers through headers, editions or the contents drawing. | Headers show only what the scene states; editions and the drawing follow reading progress. |

## 12. Phase 2 (parked)

Not in scope for phase 1. Listed so the ideas are not lost.

- Reader guide: a "you are here" deck locator per scene; name cards on first mention that respect the reveal-by-chapter rule; a day-and-time ribbon; a glossary for AETHEL terms; a short recap when a reader returns after a gap.
- Immersion ("4D cinema") effects, all opt-in: phone vibration on hull impacts where the platform supports it; a slight list of the page in the sinking chapter; spatial audio for footsteps and hull sounds; audio that cuts out with communications; a lights-out passage (it must differ from Lodge's lamp-pointer cutscene).
- Cross-novel callbacks for readers who finished Tsukinomi or Kusabi, without naming Hizumi on Kusabi pages.

## 13. Open decisions for the author

1. Approve the two-mode concept (Track A steel, Track B paper), including a light mode for Track B.
2. Display font that covers Thai.
3. Approve the scene marker syntax and adding markers when chapters move into `src/content/hizumi/`.
4. Newspaper: the fictional newspaper title; whether the opening edition sits in chapter 0 or chapter 1; who writes the article text of both editions and which parts of the truth the closing edition gets wrong; whether the closing edition shows survivors or the marked ship photograph; whether the home hook plays on every visit or once per day.
5. Audio: none, soundscape only, or music as well; sources for new assets.
6. Whether extras 2 and 3 use record mode or Track B mode.

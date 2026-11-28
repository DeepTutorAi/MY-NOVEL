# Hizumi overnight report (2026-11-24)

Run: 03:01 to the time in the log's last entry, in one session, following `overnight-goal.md`. Details, timestamps and every decision are in `overnight-log.md`. Nothing was committed, pushed or deployed (D11).

## 1. What was built

Hizumi now has its own site at `/hizumi/`, behind a gate, with the drafted text in place.

- **Gate (D10).** Every Hizumi page is encrypted at build time (AES-GCM, key from PBKDF2 of the password) and served inside a boarding-pass gate. The password is the English title, any case or spacing. The key is kept on the device for three days. Five wrong tries lock the form for two hours. Built without `HIZUMI_SITE_PASSWORD`, the gate ships with nothing to open. Sea's seal was generalised into `src/scripts/_shared/seal-core.mjs` and `seal-pages.mjs`; Sea's output and tests are unchanged.
- **Hub (D8).** The Hizumi upcoming card is now a real link to `/hizumi/` with a focus style and pointer cursor; it looks exactly as before. Ruin is unchanged.
- **Content (D3).** `pnpm hizumi:sync` copies the 13 chapters and 3 extras verbatim, adds frontmatter and a scene marker per `* * *` break (156 scenes), and fails if a draft's scene count drifts from `src/data/hizumi/scenes.ts`.
- **Reader.** Each scene is printed on its own medium: Track A a steel panel with a ship wayfinding sign (deck, frame, place, day and time, runaway clock), Track B a ledger sheet with spreadsheet row numbers and a highlighted time cell, the record a cool grey log, the convergence a steel panel. Track changes get an interference seam; chapter 4's first cut from the police room to the ship collapses like a dropped call. Scenes of one track are divided by a short standing wave whose amplitude and bend grow with the story day. The top bar shows the story day and the runaway clock (CAL until Day 2 18:00, then T+hh toward 72 h, with a progress bar). Backgrounds follow D14. Resume, prev/next, progress, the active-reading timer for the extras, and the shared type controls all work.
- **Newspaper (D4).** 京浜日報 / Keihin Nippō (fictional). The launch edition (Mon 17 Feb 2020, morning) prints itself on the home page: a roller passes and the photographs are drawn as 45° halftone in code; a loupe magnifies at 3×, and on the pier photo it shows the warped print. Stories fold out to read. Its lead story is clipped at the top of chapter 1. The aftermath edition (Sat 22 Feb 2020) prints at the end of chapter 12 and, for a reader who has finished it, on the home page behind a stop-press button.
- **Contents.** Desktop: a general-arrangement drawing of the Shinonome with each chapter placed at its deck and frame, read chapters drawn in, the radio link cut after chapter 4 and the sea rising into the hull after chapter 12. Phone: a two-lane Day 1 to Day 5 timeline.
- **Cutscenes (one per act, shared runner).** Act I tuning the PA microphone at the gala; Act II the dropped call; Act III sand forming standing-wave figures on a steel plate; Act IV the waterline rising deck by deck. Each plays once a day from 06:00, can be skipped at any moment, has a still card under reduced motion, and replays with `?cutscene=replay`.
- **Characters.** Ship manifest lines and crew passes, the investigation unit's roster. Only the protagonist is open at first; each card opens when the chapter of that person's first appearance is finished. Portrait frames are labelled placeholders (D13).
- **Extras.** "EPIRB signal received": the extras open after chapter 12 is finished and 9 chapters have been read with real attention; the shared developer key opens them (D12). Each extra has a labelled 16:9 placeholder for its opening picture.
- **Audio (D5).** Procedural, off by default: PA chime, VHF squelch, ringback and the dropped-call beeps, low sea noise, and a beating resonance tone under Track A that quickens as the runaway goes on.
- **Phase 2.**
  - P2a reader guide (on by default): "you are here" card (deck on the ship's side, frame, place, the five days, the time); cards for names and terms on their first mention; a recap card for a reader back after three days or more.
  - P2b immersive mode (opt-in "โหมดดื่มด่ำ", off by default, disabled under reduced motion): vibration on hull impacts where supported; the background lists on Day 5 before dawn; sound cuts when a line or signal drops; the hum panned by frame and muffled by deck; and the reading interaction of this novel, the low-location lighting: in the blackout of Day 4's night the background goes dark and a strip of chevrons runs down the column's left edge, charged by the reading line as it passes and fading slowly after.
  - P2c callbacks: for a reader who finished Tsukinomi or Kusabi, the Hizumi home shows the trilogy line with a tick per book read, and Hina, Ryoya and Nao are marked "คนที่คุณเคยพบใน …" on their cards. Nothing was added to Kusabi or Tsukinomi pages.

## 2. How to view it

```powershell
$env:HIZUMI_SITE_PASSWORD = "Hizumi"; pnpm build
```

Then start the `dist-preview` launch configuration (port 4472) and open http://127.0.0.1:4472/hizumi/ (the browser pane refuses `localhost`). Enter the English title.

After any change to `src/plugins/hizumi-scenes.mjs`, delete `node_modules/.astro/data-store.json` before building: Astro keeps rendered markdown there and does not notice a plugin change (CI builds from a clean checkout, so it is not affected). Useful URLs: `?cutscene=replay` on chapters 1, 4, 6 and 10 replays the act cutscene; the console (top right) has the guide and immersive switches; the developer key in the extras page opens every lock.

## 3. What deploy needs

- Add the repository secret `HIZUMI_SITE_PASSWORD` (value: the English title). The workflow already passes it to the build and runs `pnpm hizumi:verify-dist` after the build. Without the secret the deployed gate has nothing to open.
- Commit and push (not done: D11).

## 4. Decisions

The D-numbers in `overnight-goal.md` were followed as written. New decisions are N1 to N16 in the log; the ones that change what a reader sees:

- N6/N7: two scene tracks corrected after reading (chapter 3 scene 5 is the police room; chapter 12 scene 8 is already the convergence); the chapter 1 clipping sits above scene 1.
- N8: newspaper dates and invented facts (section 6 below).
- N12: the hub link stays in the top bar on phones; Track B rules run under paragraph rows; the hero line breaks between its parts.
- N13: the standing-wave divider (an H2 item missed in the first pass, added before phase 2).
- N14 to N16: phase 2 as described above.
- D14 applied literally after a check: any Track A scene on Day 5 (also chapter 11's scenes after midnight) uses the sea at dawn, dark before five.

## 5. Placeholders and art still needed (D13)

Portraits are 3:4 half-body frames on the characters page; the extras' opening pictures are 16:9 frames above the text. Suggested output folder: `public/assets/hizumi/images/characters/` and `public/assets/hizumi/images/extras/`, WebP. Appearance comes from `src/plan/hizumi/kb/characters/cast_biography.md`; the facts shown on each card are in `src/data/hizumi/characters.ts`. The page wiring for real images is a short follow-up once files exist.

| # | Priority | Output name | Format | Content |
|---|---|---|---|---|
| 1 | A | `characters/shiraishi-reika.webp` | 3:4, colour, half-body | Shiraishi Reika, 23, fourth-year university student, the protagonist (cast_biography 1.1). Plain dark steel-toned background, no other people. |
| 2 | A | `characters/takahashi-hina.webp` | 3:4, colour, half-body | Takahashi Hina, event-agency intern and the launch MC (1.2), in her event staff clothes with the agency pass. |
| 3 | A | `characters/amamiya-nao.webp` | 3:4, colour, half-body | Amamiya Nao, freelance journalist on board under a playboy persona (1.3). |
| 4 | A | `characters/arai-ryoya.webp` | 3:4, colour, half-body | Arai Ryoya, investigator, Sōsa Nika (3.1), office clothes. |
| 5 | B | `characters/shiraishi-shinji.webp` | 3:4, colour, half-body | Shiraishi Shinji, the ship's electrician and ventilation technician (1.4), crew coveralls with a crew pass. |
| 6 | B | `characters/ota-yuichi.webp` | 3:4, colour, half-body | Ota Yuichi, 28, Seiran AETHEL Core technician (2.2), technician's work jacket with the OTA name tag. |
| 7 | B | `characters/saeki-koharu.webp` | 3:4, colour, half-body | Saeki Koharu, event-agency intern (2.1). |
| 8 | B | `characters/yamasaki-ryota.webp` | 3:4, colour, half-body | Yamasaki Ryota, the agency's field supervisor (2.1). |
| 9 | B | `characters/takeda-masayoshi.webp` | 3:4, colour, half-body | Takeda Masayoshi, senior detective, Sōsa Nika (3.1). |
| 10 | B | `characters/kawazura-eri.webp` | 3:4, colour, half-body | Kawazura Eri, junior investigator, Sōsa Nika (3.1). |
| 11 | B | `characters/matsuoka-kengo.webp` | 3:4, colour, half-body | Matsuoka Kengo, senior investigator, Sōsa Nika (3.1). |
| 12 | B | `characters/saruwatari-yasuhiro.webp` | 3:4, colour, half-body | Saruwatari Yasuhiro, inspector and team head, Sōsa Nika (3.1). |
| 13 | B | `characters/hayasaka-kenji.webp` | 3:4, colour, half-body | Hayasaka Kenji, captain of the Shinonome (2.3), uniform. |
| 14 | B | `characters/nakamura-sosuke.webp` | 3:4, colour, half-body | Nakamura Sosuke, first officer (2.3), uniform. |
| 15 | C | `characters/murakami-hiroshi.webp` | 3:4, colour, half-body | Murakami Hiroshi, ship's doctor (2.4). |
| 16 | C | `characters/takai-keisuke.webp` | 3:4, colour, half-body | Takai Keisuke, medical assistant (2.4). |
| 17 | C | `characters/morita-sota.webp` | 3:4, colour, half-body | Morita Sota, passenger, the Moritas' son (2.5). |
| 18 | C | `characters/morita-kanae.webp` | 3:4, colour, half-body | Morita Kanae, passenger, Sota's mother (2.5). |
| 19 | C | `characters/morita-shuji.webp` | 3:4, colour, half-body | Morita Shuji, passenger, Sota's father (2.5). |
| 20 | C | `characters/inoue.webp` | 3:4, colour, half-body | Inoue, housekeeping staff (as drafted from chapter 7). |
| 21 | C | `characters/kuroda.webp` | 3:4, colour, half-body | Kuroda, passenger (as drafted from chapter 7). |
| 22 | C | `characters/sakai.webp` | 3:4, colour, half-body | Sakai, second officer (as drafted from chapter 7), uniform. |
| 23 | B | `extras/extra-01.webp` | 16:9, colour | Extra 1 "ข้างมือ": Hina's view on board in the dark of the last night, and a hospital room after (canon_specification, Extra 1). Quiet centre for the page. |
| 24 | B | `extras/extra-02.webp` | 16:9, colour | Extra 2 "ตีหนึ่ง": Reika's recovery on land after discharge, at one in the morning (Extra 2). |
| 25 | C | `extras/extra-03.webp` | 16:9, colour | Extra 3 "รองเท้าห้าคู่": the five Kusabi survivors meet about four months later (Extra 3); five pairs of shoes at a doorway would carry it without faces. |

Unused generated photos: `press-rescue` (no article slot fits its time of day) and `press-extra` (its patrol boat cannot be named without contradicting canon).

## 6. Newspaper text, for review

All text is in `src/data/hizumi/newspaper.ts`, headed "Draft for author review". Points to decide:

1. Dates: canon gives only "mid-February 2020". The paper sets Day 1 = Monday 17 Feb (fits the weekday hints in chapters 0, 1 and 3); launch edition Mon 17 Feb morning, aftermath Sat 22 Feb morning.
2. Invented so a Day 1 morning paper can show the unveiling: a press preview on board at Harumi on the evening of 16 Feb. If rejected, the launch edition moves to the Day 1 evening or Day 2 morning edition.
3. Casualty figures as of 23:00 on 21 Feb are placeholders (at least 500 rescued, at least 20 dead, several hundred unaccounted for).
4. Not in the paper because outsiders may not have known by press time: the project director's arrest, the captain's death.
5. What the paper gets wrong, each attributed to a source: the cause told as power loss then fire in the storm; AETHEL Core called a low-power comfort device apart from the ship's power; the delay explained as a weather fault in the satellite link; the police search reported as a separate import-document case; the panic put down to storm, darkness and crowding.
6. Names: Seiran Marine Research comes from the drafts and is not in `vocab.md` yet. Chapter 6 places Seiran's head office in "Konan, Shinagawa"; Konan is in Minato ward, so the paper says "ย่านชินางาวะ".

## 7. Verification

Final build at 04:46 (`HIZUMI_SITE_PASSWORD=Hizumi pnpm build`, content cache cleared at 04:32). Baseline was taken at 03:02 before any change.

| Check | Result | Baseline |
|---|---|---|
| `pnpm build` (with the password) | exit 0, "Sealed 20 Hizumi pages." | exit 0 |
| `pnpm check` | 0 errors, 0 warnings, 2 hints (the new hint is `document.write` in Hizumi's gate, as in Sea's) | 0 errors, 0 warnings, 1 hint |
| `pnpm hizumi:test` | 41 of 41 | (new) |
| `pnpm hub:test` | 565 of 565 | 565 of 565 |
| `pnpm hizumi:verify-dist` (password set: every page opened) | OK | (new) |
| `pnpm sea:verify-dist` | OK | OK |
| `pnpm kusabi:verify-dist` | OK (1941 files, 343 text) | failed on the approved hub card; narrowed to Kusabi pages per D9 |
| `pnpm hizumi:e2e` | 17 of 17 (18 of 18 with `--shots`) | (new) |
| `pnpm lodge:e2e http://127.0.0.1:4472` | 28 of 28 | not run |
| `pnpm tsukinomi:e2e http://127.0.0.1:4472` | 16 of 16 | not run |
| `pnpm kusabi:e2e http://127.0.0.1:4472` | 34 of 34 | not run |
| `pnpm hub:e2e http://127.0.0.1:4472` | 1220 passed, 0 failed, 25 skipped | not run |

The lodge, tsukinomi and kusabi suites need `PUPPETEER_EXECUTABLE_PATH` set to the installed Chrome on this machine: their puppeteer has no fallback when its pinned Chrome is not downloaded (environment, not code). One `hub:e2e` check was updated: it read only `data-novel-slug` for "the last card link", and the Hizumi card is now a link with `data-upcoming-slug` (D8); the hub runtime already reads both.

Screenshots (1440×900 and 375×812) are in `.qa/hizumi/`: gate, home, contents, characters, extras, every chapter's top and one scene of each track, the end of chapter 12, and the phase 2 views (`*-p2-*.png`). A reduced-motion pass is part of the e2e.

## 8. Deviations from the plan

- The contents drawing always shows the ship's normal waterline; "the waterline appears only after chapter 12" is read as the sea rising into the hull after chapter 12.
- Plan 5.5 "figures": the drafts contain no images, so there is nothing to style yet.
- On screens up to 720 px the top bar hides the story clock; the guide strip and every scene header carry the day and time instead.
- Hull impacts and dropped lines are found by keywords in the prose (lists in `src/scripts/hizumi/guide-core.ts`), so they are approximate and rate-limited.
- Names are matched by their written words; a family name that two people share is never used.
- `pnpm check` reports one more hint than the baseline: `document.write` in `src/scripts/hizumi/gate.ts`, the same call and hint as Sea's gate.

## 9. Open items for the author

- Review the newspaper text (section 6).
- Portraits and extra pictures (section 5).
- `public/assets/hizumi/images/hub-card-v2-proposal.webp` (committed in 58f85ed) is not used by any page but is copied into the site.
- The site 404 page was left as it is (D7). Recommendation (plan 3.3, item 4): the 404 renders inside `LodgeChapterLayout` (`src/components/_shared/NotFoundScene.astro`), so a missing URL under any novel, `/hizumi/` included, shows the Lodge shell. A novel-neutral 404 there would fix it for every novel at once.
- Approve a commit, then deploy with the secret.

## 10. Files

Changed: `.github/workflows/check.yml`, `astro.config.mjs`, `package.json`, `pnpm-lock.yaml` (two `@fontsource` packages), `src/components/_shared/ProfileStorageInterceptor.astro`, `ReaderTypeControls.astro`, `UpcomingNovelCard.astro`, `src/content.config.ts`, `src/data/_novels.ts`, `src/scripts/_shared/dev-key.ts`, `reader-type-core.ts`, `reader-type.ts`, `src/scripts/hub-ui-contract.test.ts`, `src/scripts/kusabi/verify-kusabi-dist.ts`, `src/scripts/sea/seal-core.mjs`, `seal-pages.mjs`.

New: `src/components/hizumi/`, `src/content/hizumi/` (synced from the drafts), `src/data/hizumi/`, `src/layouts/hizumi/`, `src/pages/hizumi/`, `src/plugins/hizumi-scenes.mjs`, `src/scripts/_shared/seal-core.mjs`, `seal-pages.mjs`, `src/scripts/hizumi/`, `src/styles/hizumi/`, `public/assets/hizumi/images/web/` (from the asset session), and the plan files `src/plan/hizumi/overnight-goal.md`, `overnight-log.md`, `overnight-report.md`, `web-asset-brief.md`, `web-asset-results.md`, `web-design-plan.md`.

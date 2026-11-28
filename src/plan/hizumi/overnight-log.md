# Hizumi overnight log

Status: DONE
Started: 2026-11-24 03:01
Finished: 2026-11-24 05:05
Watchdog cron id: 35cf3952 (recurring 17,37,57 * * * *; deleted at the end of the run)
Start cron id: 7af310d3 (one-shot, already fired)
Commits: not authorized (D11 unchanged; the author did not answer the question before sleeping)
Keep-awake: requested until session_idle

## Next step

None for this run. The author's choices are listed in `overnight-report.md` section 9: newspaper review, art for the 25 placeholders, approval to commit, the `HIZUMI_SITE_PASSWORD` secret before deploy.

## Checklist

- [x] Start: log, watchdog, keep-awake, baseline
- [x] Read sources and existing code patterns
- [x] H0 shared groundwork
- [x] H1 skeleton: content, routes, gate, hub link
- [x] H2 identity
- [x] H3 newspaper and contents
- [x] H4 cutscenes, characters, extras, audio
- [x] Phase 1 verification (section 7)
- [x] P2a reader guide
- [x] P2b immersion
- [x] P2c cross-novel callbacks
- [x] Full verification and screenshots
- [x] Report, Status DONE, delete watchdog, chat report

## Baseline (03:02–03:04, before any change)

| Check | Result |
|---|---|
| `pnpm check` | exit 0: 0 errors, 0 warnings, 1 hint (470 files) |
| `pnpm hub:test` | exit 0: 565 tests, 565 pass |
| `pnpm build` | exit 0, 44 s |
| `pnpm sea:verify-dist` | exit 0, 303 files, OK |
| `pnpm kusabi:verify-dist` | exit 1, pre-existing: `index.html` and `_astro/library-scene.*.js` name the next novel (approved hub card) |

## Decisions made during the run

- N1. Hizumi's id in shared code is `hzm` (storage prefix, `data-hzm-font` attribute, `ReaderTypeNovel`), so shared inline scripts that also run on Kusabi pages never contain the title.
- N2. Scene markers are a `::scene{...}` leaf directive written by the sync script; `src/plugins/hizumi-scenes.mjs` turns each into a header and wraps the scene in `<section class="hz-scene" data-track ...>`. The drafts stay untouched.
- N3. Runaway clock: T0 = Day 2 18:00 (canon "Day 2 evening"); scenes before it read "CAL"; the threshold is 72 h. A scene without a stated time keeps the last stated time of the same day for the clock only (never displayed as stated).
- N4. The seal crypto was moved to `src/scripts/_shared/seal-core.mjs` and `seal-pages.mjs`; Sea's `seal-core.mjs` / `seal-pages.mjs` now delegate with the same salt, iterations and messages (Sea's 10 seal tests pass). Sea's `gate.ts` is untouched. Hizumi's own wrappers are split into a browser-safe `scripts/hizumi/seal-core.mjs` and a Node-only `seal-pages.mjs` (a browser bundle had pulled in `node:fs`).
- N5. Hizumi pages do not use the ClientRouter: sealed pages open through the gate with a full load anyway (as Sea did).
- N6. Track map corrected after the scene agent read the boundary scenes: chapter 3 scene 5 is Track B (police room), chapter 12 scene 8 is already the convergence (C). Plan section 4 now shows the data as built (156 scenes: 138 in chapters 0–12, 18 in the extras).
- N7. The chapter 1 press clipping sits at the top of chapter 1, before scene 1: the lead story only, a fold-out dialog for the full story, and a link to the whole paper on the home page. The full launch edition is on the home page; the aftermath edition prints after chapter 12 and, for a reader who has finished, on the home page behind the stop-press button.
- N8. Newspaper text (helper agent draft, marked "Draft for author review" in `src/data/hizumi/newspaper.ts`): masthead 京浜日報 / Keihin Nippō (fictional; no paper of that name found on the web or in the National Diet Library catalogue). Day 1 = Monday 17 Feb 2020 (fits the weekday hints in chapters 0, 1 and 3). Launch = morning edition, Mon 17 Feb; aftermath = morning edition, Sat 22 Feb. Invented to make the launch edition possible: a press preview on board at Harumi on the evening of 16 Feb (fallback if rejected: move the launch edition to the Day 1 evening or Day 2 morning edition). Casualty figures as of 23:00 on 21 Feb are placeholders. The director's arrest and the captain's death are not in the paper (unclear what outsiders knew by press time). Photos `press-rescue` and `press-extra` are unused.
- N9. Characters page: 22 cards, only people met in chapters 0–12 (extras-only people are not listed); badge codes are invented for the page. The crossover cast's names (Arai Ryoya and Amamiya Nao also appear in Kusabi; Takahashi Hina in Tsukinomi) are legitimately on other novels' pages, so the Hizumi dist guard skips other novels' files when it searches for names and titles.
- N10. The hub card links to `/hizumi/` and keeps its coming-soon look; Ruin is unchanged. Gate password = the English title, from `HIZUMI_SITE_PASSWORD` at build time.
- N11. Verification tools added: `pnpm hizumi:e2e [baseUrl] [--shots] [--only=<text>]` (puppeteer, against a served sealed build; needs `HIZUMI_SITE_PASSWORD`) and `pnpm hizumi:verify-dist` (sealed pages, no story text readable anywhere in dist, only web images under `dist/assets/hizumi`; opens every page when the password is set). CI runs the dist guard after the build.
- N12. Visual fixes from the first screenshot pass: the hub link stays in the top bar on phones (it was hidden under 420 px, leaving no way back to the hub); Track B ledger rules now run under each paragraph row instead of under every text line (the per-line rules cut through glyphs after each paragraph margin); the hero kicker breaks between its three parts only.
- N13. The standing-wave scene divider (plan 5.5, an H2 item missed in the first pass) is now in: a short SVG wave drawn at build time between two scenes of the same track, three loops with fixed ends; its amplitude and a bending second harmonic grow with the story day; it swings in place (nodes fixed) unless motion is off. A change of track keeps its seam instead.
- N14. P2a reader guide (console switch "ตัวช่วยอ่าน", on by default): a "YOU ARE HERE" card in the left margin from 1180 px (a strip under the top bar on narrower screens, shown for 4.5 s on each change of scene) with the ship's decks and the current one lit, the frame, the place, the five days and the time. Name cards on the first mention in a chapter of each person whose card is already open on the characters page (protagonist excluded; a family name two people share is never used to match). Term cards from a term's first chapter. A recap card for a reader back after three days or more (scene, day and time, place, the saved line, a button to the saved place). The data is rendered into each page as JSON, so it stays sealed. With the guide off, the marked names are plain text and leave the tab order.
- N15. P2b immersive mode (console switch "โหมดดื่มด่ำ", off by default; disabled with a note under reduced motion or with the motion switch off): a short vibration on paragraphs that strike the hull (keyword list, on board, at most one per 10 s, where `navigator.vibrate` exists); the background lists 1°–3.5° on board before 05:30 on Day 5 (scaled so the corners stay covered; the text never moves); paragraphs where a call or a signal drops cut the sound (squelch, then 1.6 s of silence; sound must be on; at most one per 20 s); the hum is panned by frame (aft on the left, as on the contents drawing) and muffled by deck. The reading interaction of this novel is the low-location lighting: in the blackout scenes (Track A from chapter 7 scene 2 to chapter 12 scene 1, and extra 1 on board) the background goes dark and a strip of chevrons runs down the left edge of the column; every chevron the reading line sweeps over takes a charge and fades with a 9 s afterglow, so the strip glows where the reader has been and points on. Checked against plan 3.4 (no taken motif) and Lodge's lamp-pointer cutscene (that light follows the pointer over the scene; this one is floor lighting in the margin, charged by reading, never over text).
- N16. P2c callbacks: crossover cast from the KB (Takahashi Hina from Tsukinomi; Arai Ryoya and Amamiya Nao, survivors of Kusabi). A book counts as read by its own rules: Tsukinomi's `chaptersDone` at 18, Kusabi chapter 12 or its epilogue finished. For such a reader the Hizumi home shows the trilogy line with a tick per book read, and the crossover cards (and their name cards) say "คนที่คุณเคยพบใน …". Nothing was added to Kusabi or Tsukinomi pages; Hizumi's scripts import their pure progress modules only.
- N17. Astro keeps rendered markdown in `node_modules/.astro/data-store.json` and does not re-render when only a remark/rehype plugin changes. After a change to `src/plugins/hizumi-scenes.mjs`, that file is deleted before building (done once at 04:32). CI is unaffected: it builds from a clean checkout. The e2e now checks the plugin's output (every scene divider) so a stale build fails.

## Progress

Times below are file modification times or `date` output. Two entries written earlier in this log (03:30, 03:40) were estimates made at 03:11 and are replaced here.

- 03:01 Started. Watchdog 35cf3952 created. Keep-awake granted (session_idle). Worktree: only the untracked Hizumi plan files and `public/assets/hizumi/images/web/`; HEAD 58f85ed.
- 03:08–03:12 H0 and gate plumbing: `verify-kusabi-dist.ts` narrowed to Kusabi pages and the files they load; content collections; shared seal core; `sync-drafts.ts` (`pnpm hizumi:sync`).
- 03:18–03:24 Scene plugin, reader styles, chapter layout, gate page, hub card link.
- 03:29–03:42 Helper agents finished glossary (03:29), characters (03:31), scenes (03:36), newspaper (03:42). Press run, cutscenes, characters and extras pages, audio, unit tests (32). Shared files touched last at 03:33 (`ProfileStorageInterceptor.astro`) and 03:39 (`reader-type-core.ts`).
- 03:41 Build: exit 0, "Sealed 20 Hizumi pages." `kusabi:verify-dist` OK (1937 files), `sea:verify-dist` OK.
- 03:45–03:55 Gate opened in the browser with the password. `hizumi-e2e.ts` and `verify-hizumi-dist.ts` written. First e2e: 11 of 13 checks passed; the two cutscene checks waited for Sea's end state name ("done") instead of the shared runner's ("finished"), fixed in the test. `hizumi:verify-dist` OK (52 needles, 353 files, every page opened with the password).
- 03:55–03:58 Screenshot review of every page at 1440×900 and 375×812 (`.qa/hizumi/`); fixes N12. Rebuilt at 03:59: exit 0, 20 pages sealed.
- 04:00–04:06 Full e2e with screenshots: 13 of 13 passed. `pnpm check`: 0 errors, 0 warnings, 2 hints (the new one is `document.write` in `hizumi/gate.ts`, the same call and the same hint as Sea's gate). `pnpm hub:test`: 565 of 565. Standing-wave divider added (N13); `hizumi:test` 33 of 33.
- 04:06–04:20 Phase 2 written: `data/hizumi/guide.ts`, `components/hizumi/ReadingGuide.astro`, `scripts/hizumi/guide-core.ts`, `guide.ts`, `immersion.ts`, `callbacks-core.ts`, `styles/hizumi/guide.css`; console switches; spatial and comms sound in `audio.ts`; crossover lines on the characters page and the trilogy line on the home page. `hizumi:test` 41 of 41. Build 04:19 exit 0; e2e 17 of 17 (new checks for the guide, the recap, the immersive mode under reduced motion and in the dark, and the callbacks).
- 04:20–04:28 Phase 2 screenshots reviewed. Fixed: the narrow-screen strip showed the ship drawing (the page's `.hz-page svg` rule outranked the hide rule); fast scrolling skipped chevrons (now everything the reading line swept over since the last frame charges); a mouse click on a name opened and closed its card at once (keyboard focus alone opens it now).
- 04:29 Distinctiveness check (goal section 5), home pages side by side at desktop width: Lodge is a charcoal sky with falling snow and a centred serif title; Tsukinomi a violet night with the moon over a station platform; Kusabi a dark brown field with a left-aligned title under a red kicker; Sea a teal underwater sky with a large left-aligned title. Hizumi is the only one with a kanji title resolving through interference over the ship's bow, followed by a light newspaper front page printed in halftone; its reader (steel panels with deck signs, ledger sheets, grey logs) shares no surface with the others. No resemblance at a glance.
- 04:29–04:31 D14 applied literally after a re-read of the goal: any Track A scene on Day 5 (chapter 11's scenes after midnight too) uses the sea at dawn, dark before five (it was chapter-based before). Extras get a labelled 16:9 placeholder for their opening picture (D13 names extra art too). Build 04:30: exit 0; `hizumi:test` 41 of 41; `pnpm check` 0 errors, 0 warnings, 2 hints; `hub:test` 565 of 565; `hizumi:verify-dist`, `sea:verify-dist`, `kusabi:verify-dist` OK.
- 04:31 Found in the browser: the standing-wave dividers were missing from the build although the unit test passed. Cause: Astro's content layer keeps rendered markdown in `node_modules/.astro/data-store.json`, and a change to a remark/rehype plugin alone does not invalidate it. Cleared that cache file and rebuilt (04:33, exit 0); chapter 5 now has its 12 dividers. The e2e scene check now asserts the divider on every scene (decision N17: after changing `src/plugins/hizumi-scenes.mjs`, delete that file before building; CI builds from a clean checkout). Dist guards re-run on this build: all three OK.
- 04:37–04:46 Final e2e on the 04:33 build: 17 of 18; the name card came back after Escape when a hover was still pending (fixed: hiding clears the pending hover). Other suites against the same build: lodge, tsukinomi and kusabi did not start (their puppeteer has no fallback when its pinned Chrome is not downloaded; pre-existing, environment only); `hub:e2e` 1219 passed, 1 failed: its focusCard check picked the last card link by `data-novel-slug`, and the Hizumi card is now a link with `data-upcoming-slug` (D8). The hub runtime already resolves both (`wrappersBySlug`), so only the check was updated to read the slug the same way.
- 04:45–05:00 Rebuild (exit 0). `hizumi:e2e` 17 of 17. With `PUPPETEER_EXECUTABLE_PATH` set to the installed Chrome: `lodge:e2e` 28 of 28, `tsukinomi:e2e` 16 of 16, `kusabi:e2e` 34 of 34. `hub:e2e` 1220 passed, 0 failed, 25 skipped.
- 05:00–05:05 Final `pnpm check`: 0 errors, 0 warnings, 2 hints. `hizumi:test` 41 of 41. Screenshot run with the gate added (`desktop-gate.png`, `phone-gate.png`). Report written (`overnight-report.md`). Owned scratch files removed (`.qa/hizumi/_*.png`, `.qa/hizumi-data-dump.txt`, `.qa/hizumi-scan.txt`). Watchdog deleted. The `dist-preview` server is left running on port 4472.

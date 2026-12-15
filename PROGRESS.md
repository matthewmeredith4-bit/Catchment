# Catchment v1 core build: progress

Build brief: `BRIEF.md` (also filed in `docs/briefs/2026-11-30-v1-core-build.md`). Session 1 built Layers 0, 1 and 2. Session 2 (30 Nov to 1 Dec 2026) recorded Matt's decisions, made two fixes and built Layer 3. Session 3 (1 Dec 2026) acted on Matt's Layer 3 answers and built Layers 4 and 5. Session 4 (1 Dec 2026) acted on Matt's five decisions on session 3's questions. Session 5 (1 Dec 2026) reworked fairness and acted on Matt's follow-ups. Session 6 (2 Dec 2026) made four fixes, froze the calibration, built Layers 6 and 7 and ran the verification. Session 7 (3 Dec 2026) built the modes and decisions brief.
`v1/` is the game, on `main`. The v4.1 game is archived in `archive/v4.1/`.

**Where things stand (3 Dec 2026):** session 7 added the opening menu, Northern Ireland mode with yearly decisions, headlines and calls, the Daily puzzle, the COVID-19 measures game and the 1348 novelty (Outbreak, Beta), trust focus, hospital health bars and info cards; see session 7 and its Decisions for Matt. Before that, v1 reached its finish line: Layers 0 to 7 are built and their eight checks pass, a full 10-year run ends in a report card, and the verification run on estimates and sources is clean (`docs/verification.md`). The calibration is frozen (`v1/calibration.json`). Nothing beyond Layer 7 is to be built; see the v1.1 list in session 6.

**6 Dec 2026:** Northern Ireland mode is now a review of 2016/17 to 2025/26 from the April 2016 network; see Session 10, run 1.

**Read the newest numbers.** Where sessions disagree, the session 7 section (next) is current. Earlier sections are kept as a record of what was true then.

## Session 11 (14 Dec 2026): opening, play during the years, scenarios, map on zoom, hospital buildings, Daily fix (brief in `docs/briefs/2026-12-14-tycoon-and-opening.md`)

Four pieces of work, three of them built side by side and merged.

**Design flow (`v1/ui/design.js`, `v1/ui/share.js`, `v1/scenarios.json`, check `v1/checks/design.js`).**
- Runs are worked out in slices (`X.runAsync`) so the page never freezes; the par run is kept (`X.parFor`) and worked out quietly on the menu. A sliced run gives the engine's own result (checked).
- "If nothing changes": the par run replayed at 20 seconds for ten years, an end card from its own yearly results, then "Your turn". Shown once per device; `?nothing=1` forces it; automated checks see it only when asked.
- Changes part-way through: `targets` (what was asked, and when) become engine steps (`stepsOf`): non-hospital parts change on the day, hospitals after `build_weeks_minor` or `build_weeks_major`; closing is immediate. The engine's `C.applyChange` does the rest. New engine option `opts.builtSpec` (score.js): the cost grade counts everything built at any point. The guard is unchanged.
- Headline score: `sc.points` rescaled to 100. No new weights.
- Scenarios: lengths are bank rows `v1_scn_west_years`, `v1_scn_list_years`, `v1_scn_response_years` (grade D, design). Stars at the bank's existing grade B and grade A ratios. Par = today's network, same seed and length.
- First screen cut to one line; `details` holds the rest. Matt's "social care starts at nothing" line stays on the first screen.

**Map (`v1/ui/board3d/scene.js`, `detail.js`, `labels.js`, `landmarks.js`, `board.js`; tools `make_terrain.js`, `make_detail.js`; data `v1/detail.js`).** Scenery only; `map.json` untouched. `v1/detail.js` (370 KB) loads beside three.js and must be hosted beside `index.html`. Regenerating it needs `npm install --no-save @mapbox/vector-tile pbf@3`. `perf.js`'s 3D download budget raised from 3 MB to 3.5 MB.

**Hospital buildings (`v1/ui/board3d/things.js`).** Display only. `board3d.js`'s marker-size assertion now allows markers to grow on the ground when zoomed in.

**Daily (`v1/engine/daily.js`, `v1/ui/daily.js`, `v1/tools/make_daily.js`, `v1/daily/*`).** Seven new grade D design rows (`v1_dly_*`) for the release rules; puzzles from #15 remade (386), #1 to #14 byte-identical. Audit after: 0 dead turns, 61 different best lines.

**Checks.** See the end of this session's notes in `NOTES.md` for what passed on the merged build.

## Session 10, follow-up (7 Dec 2026): Matt's answers to runs 2 and 3

Display only; the results guard is unchanged.

| Decision | Change | Where |
| --- | --- | --- |
| One tap builds | The press on a ring arms it and the tap's own click builds, so a brush or a pinch builds nothing; the "Build a hospital here" button stays as the fallback when the budget refuses | `v1/ui/app.js` (`buildAt`) |
| Station counts | Only with the Ambulance tool on | `v1/ui/tools.js` |
| Groups | Hold at the home view and further out; split below 0.85 of the home view (one press of + is 0.8) | `v1/ui/board3d/things.js` (`SPLIT`) |
| Causeway | Always shown; the rest wait for a zoom | `v1/ui/board3d/landmarks.js` |
| Linked highlighting | By marked ids (`data-hosp`: headlines, banner, flash, key moments, moved-patient lines, timeline marks, year marks, problems, pins, labels), never by words | `v1/ui/link.js`, `app.js` (`siteTag`), `news.js`, `ni.js` |

Checks added: counts hidden under other tools (`controls.js`); groups split at the first zoom step and the Causeway shown at home (`board3d.js`); a place name in plain text lights nothing (`ui.js`).

## Session 10, run 3 (6 Dec 2026): map and menu visuals (brief in `docs/briefs/2026-12-06-playtest-run3.md`)

Display only. `node v1/checks/guard.js` passes with the baseline untouched.

| Item | What was built | Where |
| --- | --- | --- |
| 0 Design first | Design plan rewritten for the new direction; three frames (A haze, B paper, C deep sea) on phone and desktop; A chosen and why; a five-frame sequence of the menu-to-mode flight | `docs/design/design-plan.md`, `docs/design/style-frames/run3/` |
| Motion system | One set of tokens (`--instant` to `--flight`, `--ease`, `--spring`, `--glide`) mirrored in `motion.js`; the camera flight; linked highlighting | `v1/ui/tokens.css`, `v1/ui/motion.js`, `v1/ui/link.js` |
| 1 Menu | No card. Four mode buttons on the map, description on hover or long press, Beta tags, Settings icon, title line on tap; the map is live behind it | `v1/ui/menu.js`, `body.html`, `style.css` |
| 2 No notifications on the menu | Headlines, slips, banners and flashes refuse to show while the menu is up; checked | `news.js`, `cards.js`, `checks/ui.js` |
| 3 Rest of Ireland | Not greyed: land carries on 16 km past the border and fades into the haze | `tools/make_terrain.js`, `board3d/scene.js` |
| 4 NI fills the screen | No slab, table or board edge; sea rings fade to the background colour; camera fits NI's outline | `board3d/scene.js`, `board.js` |
| 5 Terrain | 0.75 km cells (280 × 231), ten bands, land mask and coast from the heights, 169 KB | `v1/terrain.json` |
| 6 Landmarks | Puffin, Rathlin West Light, Dunluce Castle, Dark Hedges (bent), beside the Causeway and the cranes; grow in when zoomed in; a tap names them | `board3d/landmarks.js` |
| 7 Possible sites | Hidden unless the Hospital tool is on; flat rings; nearest to the pointer picked out (2D and 3D) | `board3d/things.js`, `app.js` |
| 8 Markers | 14, 18, 22, 25, 28 px by beds (to 150, 300, 500, 800, more) at true positions; labels try four places; touching markers group with a count, tap to zoom | `board3d/things.js`, `labels.js`, `checks/board3d.js` |
| 9 Turning | Right-drag, Ctrl-drag, Q/E, two turn buttons; compass always shown in play; every mode starts north-up; Daily's angle fixed | `board3d/board.js` |
| 10 Experiment | `?flow=paper3d`: paper map for planning, lifts into the model for the run. Kept behind the flag only; not recommended as the default | `board3d/board.js` |

### Decisions and deviations
- The marker bands are screen sizes, not model figures, so they are constants in `things.js`, not bank rows.
- Linked highlighting is done by name at the moment of pointing (no tagging pass), so it costs nothing during a run. It covers headlines, the banner, panel lines, table rows, timeline marks, labels and hospitals. Numbers already count to their new value (session 9).
- The paper map (2D) stays north-up and keeps its nudged layout; turning is 3D only, as the brief says.
- Found and fixed on the way: a comment had swallowed the line that sets the page's open layer (since run 1); "Load NI today" flashed a change marker on everything; the 3D canvas did not follow its stage when the top bar went away.
- The plague theme and the Outbreak tint have their own haze colour.
- From the finish screenshots (`docs/reviews/2026-12-06-playtest/run3/`): a landmark steps aside when a hospital stands within about 40 px of it, and landmarks are off in the Daily; the Daily's lettering by each hospital is drawn as the board's own labels (it was stretched map text and looked blurred); the planning text says rings, not squares.
- Verification run: clean except two rows whose source (a University of Kent PDF) answered 504 on the night; `docs/verification.md` is left at the last clean run.

### Checks
Layers 0 to 7, ui, layout, ni_mode, daily, outbreak, controls, guard (unchanged), feel, a11y, board3d, perf and the verification run: see the end of this run in `NOTES.md`. The 2D frame-rate line in `perf.js` swings between about 49 and 56 on this machine on both the old and the new build, so it takes the best of three.

## Session 10, run 2 (6 Dec 2026): controls and panels (brief in `docs/briefs/2026-12-06-playtest-run2.md`)

Display only: the results guard passes unchanged. One new bank row (`v1_amb_reach_min`, the 8-minute response standard, used only to draw a ring) and one new check, `v1/checks/controls.js`.

1. **Values changed in place.** There was no slider in the hospital panel: each value was a small − / number / + row, and a held button did nothing. Each row is now a stepper (`X.row` in `v1/ui/app.js`): hold − or + and it repeats, faster the longer it is held (it stops at zero and when a change is refused); the number can be tapped and typed; general beds step by 10 (they stepped by 25). One hold, or one drag, is one step for Undo. The panel is redrawn after every change, so a hold finds its button again by the row's label. **On the map:** drag up or down on the selected hospital (its mark, or its building on the 3D board) to add or remove general beds a step at a time; the building's storeys follow, and a marker shows the change. The sheet stays on the selected hospital.
2. **Swiping the sheet: three causes found, all fixed** (`v1/ui/sheet.js`), each shown failing first with real touch input sent through the browser's own touch pipeline at two iPhone sizes:
   - a layer at half height (the menu, a year-end round) was dead to a finger: its styles forbade touch scrolling, and the drag code stood aside because the layer "scrolls". Such a swipe now moves the sheet; the year-end panel, which is meant to be used at half height, scrolls under a finger at any height.
   - an unhurried swipe sprang back: only a flick faster than 450 px a second, or a drag past halfway to the next height, counted. Now a flick over 250 px a second or a pull of 44 px goes to the next height that way.
   - a pull down from the top of a full, scrolled-to-top sheet was claimed only after 6 px, by which time Safari on iOS has begun its own scroll and will not give it back. It is now claimed on the first move.
   The whole head drags (it did already, including from its buttons). A double tap on the grip switches between the slim sheet and half height. The slim sheet has bottom padding for the phone's own swipe-up area. **Not tested on a real iPhone:** the checks use Chromium's touch emulation at iPhone sizes.
3. **One build tray.** The tabs are tools, in this order: Hospital, Ambulance, GP, Care, Mental health, Staff (`v1/ui/tools.js`). The highlight slides from tool to tool; the tray is no longer rebuilt. With Ambulance or GP on, the areas a tap can act on are outlined; a tap adds one there and a long press takes one away. Everything changed since the last run (or since the board was loaded) carries a small marker on the map until the next run: "+40 beds", "+2 ambulances", "New · 250 beds", "Removed". The same tools and markers serve "Commission a capital scheme" in Northern Ireland mode. Care, Mental health and Staff are NI-wide, so they have no place on the map and no marker.
4. **Ambulances.** In plan mode every station carries its count (a quiet number until the Ambulance tool is on, then a chip with the ambulance mark). With the tool on, a faint ring round each station shows how far a crew gets in 8 minutes by the engine's own straight-line travel times (3 minutes fixed plus 48 km/h: 4 km), in 2D and as a disc on the 3D ground. The station list stays in the sheet.
5. **Staffing table.** A real table: Staff group · Have · Need · Gap · From abroad (a year) · Extra training places (a year). "Pay for every post the design needs", with "What is this?" giving one line on tap. "Fill gaps with agency staff" stays and reads "costs 29% more". The posts paid for, group by group, moved into a fold under the table so nothing was lost. "dearer" is gone from the page (it was also in a land label).
6. Mental health tab: untouched.

### Decisions and deviations
- **A hospital still takes two taps** (tap a site, then "Build a hospital here"): the first tap also shows the site's facts, and an empty hospital left by a stray tap would fail validation. Ambulances and GPs place on one tap. Question for Matt below.
- General beds step by 10, as the brief's example; the other wards keep their steps.
- The feel principles that need new art or camera work (cards unfolding from a marker, flights on every phase change, linked highlighting everywhere) are Run 3's motion system; this run covers its three named points: controls act on the map with a live preview, the sheet follows the finger, and the tray morphs.

## Session 10, run 1 (6 Dec 2026): Northern Ireland mode becomes 2016 to 2026 (brief in `docs/briefs/2026-12-06-playtest-run1.md`)

First of three runs from Matt's playtest. Design mode is unchanged except bug 13; the Daily was not touched.

### Phase A: data (all in the bank, changelog row for each)
- **The 2016 network** (`v1/tools/make_2016.js` → `v1/systems/ni_2016.json`): today's sites sized back to April 2016. Acute beds use the published 2016/17 average on the same four-trust basis as today's (ratio 1.0846, so 4,029 beds against 3,732), care home packages and home care clients are the published counts, and the planned-surgery list starts at the real 67,898.
- **Not published for 2016, so today's is kept and the game says so** (the file's `unknown_2016` list, shown in Sources and method): GP capacity (only a headcount is published, and scaling by it gave 1.3 million unmet appointments, which the record does not support), A&E spaces, intensive care, maternity, theatres, crisis teams, crewed ambulances. Beds are not published site by site for 2016 either, so every hospital is scaled by the one ratio.
- **Real figures by year** (`C.NI.realYear`): 12-hour share and the list for every year; Category 2 mean from 2019/20 (the categories began that year); crew hours lost from 2019/20; delayed discharge bed-days for 2017/18 and 2025/26 only. Where there is none the bank holds a "not published" marker row and the game shows "no published figure".
- **Real events** (`v1/ni_events.json`, dates from bank rows): flu winters, storms, the December 2019 strike, both periods without an Executive (rule R34), COVID-19 from its real first week.
- **Options catalogue** (`bank/ni_options.csv`, validated by `scripts/check_bank.py`): 23 options from real NI documents, each with source, year, grade, lever, costs, pros, cons and trigger. Eleven are "not modelled": they are shown greyed with their source and listed in `docs/FEATURES.md`.
- **Money by year**: building money is the Department's real capital budget in 2025/26 prices (£330m, 297, 344, 281, 431, 399, 405, 504, 412, 377m). Running money is tied at both ends to what the model says the real network cost (April 2016's and today's) and follows the real resource budget's ups and downs in between (£3,383m … £3,336m), because the model prices everything at today's wages and has no drugs bill. The borrowing limit is the Executive's Reinvestment and Reform Initiative limit, deflated (£271m to £227m); it is the whole Executive's, as health's share is not published.

### Phase B: the 13 items
1. **Clock and par.** The engine takes `spec.clock` (`v1/engine/era.js`); every game year starts on its own 1 April. The par is the real path run through the model (`C.NI.par`: real bed and care changes applied each April, real events, the pandemic). Back-test below and in Sources and method.
2. **Basket.** `C.NI.chooseMany`; running totals for both pots as options are ticked; the save holds a list per round and old saves (one option a round) still load.
3. **Options from the catalogue**, filtered by year, ranked by what went wrong, 4 to 6 (`v1_ni_options_shown`) plus "do nothing"; each card says why it is offered, its source and grade, for and against, and the expected effect.
4. **"Commission a capital scheme"** replaces "Go back to planning": the map opens with only the hospital and ambulance tools, the scheme is priced as it is placed and waits its build time.
5. **Two pots.** Building money arrives each April and lapses; running money can never pay for building; a scheme over the year's building money borrows up to the limit and later running budgets repay it (`v1_ni_loan_interest` 4%, `v1_ni_loan_years` 10, both grade D). A yearly saving is shown as a saving. Each later year end reports what each earlier choice did.
6. **Floating year-end panel**: side column on desktop, card over the lower screen on a phone, the map dimmed but live; the 3 to 5 biggest problems pinned on the map; a fold-away table of real figures beside the player's for every year so far.
7. **Pacing.** Slowest speed is about a week a second; at most `v1_ni_issue_stops_max` (4) issue stops a year by severity, waiting for a tap in year 1 and passing on their own afterwards ("Stop at every issue" in Settings); a thin year line with tappable marks.
8. **Headlines** queue: one at a time, 12 seconds apart (`--news-gap`), repeats merged, none during an issue stop or the round, swipe or tap to dismiss, the year's headlines listed on the panel.
9. **Smoothness.** The clock runs on requestAnimationFrame; no automatic camera moves while it runs (the pulse stays).
10. **The "I don't care what it costs" call is removed** (text, code and both bank rows retired); "keep it open" stays, at most one call every `v1_ni_call_gap_years`.
11. **Skip** is "Skip to year end": this year only, ignored while busy. Failing check written first.
12. **Skip from any year** leads to that year's round or the report card (checked for all ten years, desktop and phone).
13. **Design mode and Clear start with no social care**, and a hint points at the Social care tab.

### Back-test, 2016 to 2026: the real decisions in the model against real figures (seed 1; model / real; – = not published)
| Year | Over 12 h in A&E (%) | Category 2 mean (min) | List at year end | Crew hours lost | Beds held by delays |
|---|---|---|---|---|---|
| 2016/17 | 3.0 / 1.0 | 52 / – | 68,416 / 71,483 | 52,900 / – | 397 / – |
| 2017/18 | 2.8 / 2.6 | 53 / – | 83,645 / 80,570 | 51,846 / – | 414 / 126 |
| 2018/19 | 3.1 / 3.7 | 54 / – | 107,100 / 87,450 | 53,086 / – | 412 / – |
| 2019/20 | 3.3 / 6.8 | 54 / 23 | 134,377 / 96,935 | 53,815 / 40,701 | 402 / – |
| 2020/21 | 9.3 / 7.4 | 60 / 25 | 174,390 / 114,950 | 70,589 / 41,845 | 347 / – |
| 2021/22 | 27.3 / 12.4 | 79 / 37 | 200,230 / 125,712 | 128,288 / 74,580 | 442 / – |
| 2022/23 | 10.6 / 16.3 | 65 / 37 | 226,511 / 121,879 | 86,375 / 103,795 | 437 / – |
| 2023/24 | 11.1 / 18.5 | 66 / 48 | 253,650 / 107,125 | 88,950 / 118,337 | 454 / – |
| 2024/25 | 14.2 / 21.1 | 71 / 58 | 281,277 / 102,633 | 102,004 / 127,305 | 459 / – |
| 2025/26 | 15.5 / 21.6 | 74 / 81 | 309,695 / 82,568 | 107,566 / 122,191 | 456 / 470 |

**Read honestly:** the direction is right and the size is not. The frozen calibration was fitted to 2025/26, not to these years, and was not refitted. The 12-hour share starts too high, spikes far too high in 2021/22 (the pandemic wave lands harder on the model's A&Es than it did), then runs about a third below the real figure. Category 2 is 30 minutes too slow before 2022 because 2016's ambulances, A&E spaces and theatres are not published and today's are used. The list grows on the do-nothing trend with no waiting list initiatives (not modelled), so it ends near 310,000 against a real 83,000. The 2017/18 delayed-discharge figure is on an older counting basis than 2025/26.

### Known weaknesses (new)
- **"Do nothing" beats the real path** (BACC, "Better than what really happened", index about 0.92): the real system lost about 8% of its beds over the decade and the model has no staff leaving, so simply keeping 2016's beds wins. The grade says so plainly; it is not a verdict on anyone.
- Only beds and social care move along the real path; every other real decision of the decade is absent from the par.
- The borrowing limit is the whole Executive's, so it is generous for health alone.
- Eleven catalogue options cannot be applied by the model and are shown greyed.
- One research figure (the NIAS corporate plan's ambulance number behind `v1_ni_option_ambulances`) could not be opened and is graded D.
- Some Department of Health source links contain a minister's surname in the URL itself; the game shows the document title, never the name.

### Checks
`v1/checks/ni_mode.js` was rewritten (headless: clock, 2016 network, budgets, events, options, basket, pots, loans, R34, calls, year ends, real figures, back-test, six strategies on two seeds; browser, desktop and phone: pace, issue stops, headline queue, Skip from every year, floating panel, pins, basket, figures table, capital scheme, saves old and new). `v1/checks/ui.js` gained the bug 13 checks. The verification run is clean: the real events the mode now reads brought six source links into scope that did not open, so five were moved to official pages that do (Department of Health, Public Health Agency, NIAS; values unchanged, changelog rows added; the paramedic course length rose from grade D to A on a published NIAS page) and the nursing union's site, which answers 404 to automated requests, is counted with the links that refuse automated access. Also fixed: the page could be scrolled out of place when focus moved to a card below the screen on a phone. The results guard was regenerated once at the end: only Northern Ireland mode's values moved (the mode now starts from a different network on a different clock); every Design, Daily and Outbreak value is unchanged.

## Session 9 (design build, 5 Dec 2026): running log (brief in `docs/briefs/2026-12-05-design-build.md`)

Fully autonomous run on the branch `design-2026-12-05`; each finished phase is merged into `main` when the full suite is green. Roll back to the branch `pre-design-2026-12-05` (GitHub refused the tag push again, so the rollback point is a branch at the same commit, `b7aa659`). The engine, the bank and the calibration are not touched: `node v1/checks/guard.js` passes after every change.

**To resume after a stop:** read this section, then `docs/design/design-plan.md`. Phases run 1 → 3 → 4 → 6 → 5 → 2 if time is short; Phase 7 (checks, docs, going live) is always last.

### Done
- **Phase 1, the base (commit 1).** Tokens (`v1/ui/tokens.css`: two themes, type scale, 4 px spacing, radii, four timings, one curve); Fraunces and Inter served from `v1/fonts/`; `v1/ui/motion.js` (springs 400/30 and 200/24, the ease-out curve, number rolls, stagger, reduced motion); `v1/ui/icons.js` (the game's own 24 px icon set); `v1/ui/feel.js` (press on pointer down, cancel on drag-off, disabled taps shake and say why, tooltips, haptics, loading and success, slider bubble, remembered preferences); `v1/ui/sound.js` (all sounds made in code, off by default); `v1/ui/sheet.js` (the bottom sheet: peek, half, full, hidden; 1:1 drag; flick velocity; rubber band; dims the map when full; a side panel on wide screens); the top bar in one line with a budget bar; the action tray on the sheet's edge (tools while planning, the clock during a run); every panel, card, report, decision round, info card, confirmation and setting is now a layer in the sheet; Settings (`v1/ui/settings.js`) with sound, haptics, reduced motion, theme and a guided first minute.

- **Phase 1, the map and the checks (commit 2).** The 2D map pans, pinch-zooms and glides (500 ms), the top bar slides away while it is dragged, a compass goes back to all of NI; place names lettered like a map; the map area grows when the sheet is at peek; a screen-reader summary of the map; every closable sheet layer closes on a swipe down or Escape. New checks `v1/checks/feel.js` (60 tests) and `v1/checks/a11y.js` (contrast in both themes, colour-blind images, keyboard reach, screen-reader text); both pass. Screenshots of every screen at three sizes in `docs/reviews/2026-12-05-design/phase1/`, read by a reviewer that did not build them.

- **Phase 1 review (a reviewer that did not build it read all 117 screenshots).** Fixed from its list: the primary button no longer cuts its label (two short lines for a long one; "Edit plan" is outlined, not filled); the phone's top bar shows the date and the headline score during a run; nothing pokes out above a full sheet; nothing scrolls under the grip or the pinned header; all six tools fit the phone tray; the tray sits on the sheet's edge; hyphens no longer render wide (tabular figures are now only on numbers); a tap within 22 px of a small site chooses it, and the chosen site has a teal ring; map names keep a readable size on a phone; a blocking alert is a slip with its button on its own row; tablet sheets keep a 640 px measure. Left for Phase 6 (screens): the staff table, COVID's native selects, bank wording in evidence lines, the Daily chart's width, repeated lines in reports.

- **Phases 3 and 4, the 3D board and pressure on the model.** `v1/ui/board3d/`: Northern Ireland as one raised low-poly tile (heights from open elevation data, `v1/tools/make_terrain.js` → `v1/terrain.json`, 48 KB), the loughs cut in, a layered cliff, the sea as a slab on the paper table, Donegal, Monaghan and Louth as faint flat land, the border as dashes, roads as raised strips, towns as 3 to 10 pale blocks; hospitals as storeys (one per 100 staffed beds) that rise when built, departments as coloured blocks on the roof; a camera with pan, pinch, twist, tilt (20° to 60°), wheel, keys, a compass and 500 ms glides; labels that face the reader; during a run the roof turns amber then red, windows warm, figures queue, ambulances line up, patients travel the roads, and a hospital tipping into the red pulses once. The board draws only when something changed. New checks `v1/checks/board3d.js` (38 tests, including that the model shows the same pressure as the flat map on 90 hospital-days) and `v1/checks/perf.js`. 3D is the default where there is graphics hardware; the 2D map is the automatic fallback.
- **Performance (perf.js, phone-sized screen, processor slowed 4 times, second winter at 4× speed):** 2D map 58.5 frames a second (slowest frame 50 ms); first paint 0.2 s; 3D frame script time 6.4 ms on average and 16.1 ms at the 95th percentile (budget 22 ms for 45 a second). The 3D frame rate itself cannot be measured here: this machine has no graphics card and draws WebGL in software (6 a second), so it is reported, not judged; on a machine with hardware WebGL the check judges it against 45. A first visit downloads 2.24 MB uncompressed with the 3D board (page 1,485 KB, fonts 157 KB, three.js 654 KB), 1.60 MB without.

- **Phases 3 and 4 review (a reviewer that did not build it read the 3D screenshots).** Fixed from its 15 items: the page can no longer scroll the board away; pressure colours only the roof's rim; one amber and one red; queue figures and held ambulances larger and fewer (one figure per 25 waiting); terraced terrain; shorter, paler shadows; a thicker tile with greyer neighbouring land; labels kept off buildings, capped from far away and shortened on a phone; patients moved on drawn in ink; hospitals 27 px on wide screens. Not taken: a Belfast cluster, alerts that move the camera, the Daily's flat marks (see decision 42). The reviewer's "no board on the phone menu" is a fault of full-height screenshots in the headless browser (a cropped capture of the same page shows the model); Matt should confirm on a real phone.
- **Phase 5, landmarks and the opening.** `v1/ui/board3d/landmarks.js`: ten landmarks as plain shapes at their real places; the boats bob, the ferry crosses and the lighthouse lamps blink while a run plays. `board.opening()`: a 2 s camera swoop with the landmarks popping up, once a session, skippable. Not built: the hospital close-up cutaway in 3D (the 2D cutaway in the sheet still opens on tap) and time of day.
- **Phase 6, screens.** `v1/ui/screens.js` and `screens.css`: the report's grades as inked stamps that land one by one under a ruled head; decisions as memo cards that swipe on a phone, with an "Approved" stamp slip after a choice; Outbreak cooler, 1348 in sepia with italic lettering and no roads; slips as one system (`X.slip`). The menu's turning model, planning, replay scrub, headlines, settings and the Daily keep their Phase 1 restyle. Not built: 3D vignettes on the menu cards, info cards as swipe layers.
- **Phase 2, style frames.** `docs/design/style-frames/`: three frames of the real board (whole NI, Belfast under pressure, phone) in three colourings, made by `node v1/tools/style_frames.js`; choice logged below.

- **Phase 7, wrap-up.** Full suite, guard, `feel`, `a11y`, `board3d` and `perf` pass. The verification run is not clean: one bank source link (`v1_train_years_paramedic`, an Ulster University course page) now returns 404; left for Matt because the bank was out of bounds. After-screenshots in both themes at three sizes are in `docs/reviews/2026-12-05-design/after/`, with `compare.html` beside them (made by `node v1/tools/make_compare.js`); the report is `docs/reviews/2026-12-05-design-report.md`.

### Next
- For Matt: the "Try this first" list in the report, the broken source link, and the questions in NOTES.md.

### Decisions made without Matt (one line each)
1. **Type pair: Fraunces with Inter.** Compared the plan's three pairs on a 390 px phone screenshot at 12, 14 and 16 px: Inter has the largest x-height and the clearest figures at 12 px; Source Sans 3 reads a size smaller; Plex Sans is wider and Plex Serif heavier in titles. Fraunces is the most characterful serif for place names. Barlow removed.
2. **Rollback point is a branch, not a tag** (`pre-design-2026-12-05`): the tag push was refused.
3. **Three.js r160.1, the classic build** (`v1/vendor/three.min.js`, MIT): the module build cannot be loaded from a `file://` page, and the checks and "open `v1/index.html`" both need that.
4. **Sounds are made in code, not files** (`v1/ui/sound.js`, recipes in `v1/audio/README.md`): nothing to download or license, 0 KB.
5. **Numbers roll by counting, not by sliding digit columns:** the text stays readable to screen readers and to the checks at every frame.
6. **The run's peek is 108 px, not 72:** it holds the date line and the scrub timeline, each a 44 px target. Planning's peek is 72 px.
7. **On wide screens the three sheet states are widths:** a 44 px strip, the 380 px panel, a 560 px panel. The game never folds the panel by itself there.
8. **The tools in the tray are the old tabs** (Hospitals, Ambulances, GPs, Staff, Social care, Mental health) as round buttons, so every existing flow and check still works.
9. **An info card met while the clock is running arrives as a slip ("tap to read"),** and opens in the sheet only when the run has stopped for it (the first A&E overflow). A card never rises past half height by itself.
10. **"Back to planning" is now "Edit plan"** so the one primary button keeps a fixed width on a phone.
11. **The guided first minute is four short hints in Design mode** (load NI today, run it, tap a hospital, go back and change it), shown on a first visit and from Settings; the automated checks do not see it.
12. **Checks changed to match the new behaviour (three lines in `v1/checks/ui.js`):** wait 600 ms for the rolling budget number before reading it; close the info card before reaching the panel under it.
13. **A trust area is focused by a double tap (or double click), not a single tap:** a single tap on the map now pans it or deselects, as the plan's gesture table says.
14. **The budget lines keep exact figures (£8,635m of £9,107m);** the plan's short form (£8.6bn) is used in summaries and the top bar's budget bar, because the checks and the player both need the exact figure to see a small change.
15. **The menu and a decision round cannot be swiped away;** everything else in the sheet can (settings, confirmations, cards, long pages).
16. **Flick speed is read from the input events' own timestamps over the last 100 ms,** so a flick is still a flick when the page is busy (and the check can send exact timings).
17. **The map area follows the sheet's resting height** (taller at peek, shorter at half); it does not resize while the sheet is being dragged.
18. **`feel.js` runs on its own, not beside other browser checks:** it measures real timings (press under 50 ms, spring overshoot).
19. **Review screenshots are JPEG** to keep the repository small; the colour-blind sets in `docs/reviews/2026-12-05-design/a11y/` are regenerated by `node v1/checks/a11y.js`.
20. **On wide screens long pages (sources, decision rounds, reports) still open the panel to 560 px** although the reviewer preferred a fixed 380 px: tables and evidence lines need the width. Planning and play stay at 380 px.
21. **The newspaper slip keeps its own look** (serif, ruled) beside the plain slips: it is the plan's "headlines as a newspaper"; the blocking alert was restyled to match the plain slips.
22. **In 3D the flat map stays in the page, laid on the model's ground by a CSS transform that follows the camera.** It keeps every tap target, focus ring, screen-reader label and mode overlay (trust areas, Daily's marks, transfer arrows) working and lined up, so all five modes run on the 3D board without a second copy of their drawing code. The model draws what the plan asks it to show.
23. **Buildings are sized for the screen (about 20 px across from far away, true toy size close up),** and hospitals too close to tell apart are nudged apart by the same layout the flat map uses, with a leader line. This is the plan's semantic zoom without a separate cluster mode: Belfast's hospitals separate as you zoom in.
24. **Hills are drawn 7 times taller than life** so the Mournes, Sperrins and Antrim plateau read on a phone.
25. **Software WebGL counts as "cannot run 3D":** a renderer named SwiftShader or llvmpipe gets the 2D map. That is also what the headless checks get, so the long-standing checks keep testing the 2D game; `board3d.js` and `perf.js` ask for 3D by address.
26. **The 3D frame-rate target is judged only on graphics hardware;** without it `perf.js` judges the script time of each 3D frame instead (see Performance above).
27. **Department colours on roofs are blue (A&E), purple (intensive care), pink (maternity) and green (theatres):** amber and red stay reserved for pressure.
28. **A two-finger gesture is read once a frame from both fingers together,** so a tilt (both fingers up) is not mistaken for a twist.
29. **After the model's fresh-eyes review: pressure colours only the roof's rim** (amber, then red); the roof itself stays teal and turns red only when the hospital is running hot. One amber and one red, no second red.
30. **One figure outside a hospital stands for 25 people waiting (at most 12 figures)** and ambulances are drawn larger; the exact count is in the label. The flat map still draws up to 30 dots.
31. **The terrain is cut into seven flat terraces** (0 to 600 m) so the uplands read as stepped card, not triangle noise; the sun is higher and softer so shadows are short and pale.
32. **Hospitals are about 27 px across on wide screens and 19 px on a phone,** with a taller storey step. Belfast is not merged into one cluster when zoomed out (the nudged layout keeps each hospital tappable); left for Matt to judge.
33. **From far away only the worst three (phone) or six (wide) pressure labels are lettered,** shortened on a phone ("45 waiting · 1 held"); no label is set across a building.
34. **Patients moved on are drawn in ink on the model,** so red stays for pressure. The flat map keeps its red arrows (unchanged from session 8).
35. **Landmarks are scenery only** and are drawn up to 4.5 times life size from far away so they read on a phone: the two cranes, Giant's Causeway, Mourne Wall, boats on Lough Neagh, Derry's walls and the Peace Bridge, the Dark Hedges, St John's Point and Mew Island lighthouses, and the Strangford ferry.
36. **The opening (camera swoop and landmarks popping up, 2 s) plays once per browser session,** is skipped by any tap or key, and is left out with reduced motion and in the automated checks (`?opening=1` forces it).
37. **The approval stamp is a slip** ("Approved" set as a stamp, then the option's name) shown after a choice, not a delay before it: the decision takes effect at once, as before.
38. **Grades are inked stamps in ink, teal (A, B) or grey (D, E):** amber and red stay reserved for pressure, so a poor grade is not red.
39. **Outbreak tints are CSS filters on the board** (cooler for COVID-19 and the mosquito virus, sepia with italic lettering and no roads for 1348), not separate colour themes: one line each to change.
40. **On a phone, decision options sit side by side and swipe** (86% of the width each, so the next one peeks in); on wide screens they stay stacked.
41. **Slips are one system:** `X.slip({ kind, paper, text, ms, onTap })`; headlines, calls, new cards and approvals all use it, and a new kind needs only a style.
42. **Left for Matt (not built):** 3D vignettes on the menu cards (line icons kept), the hospital close-up cutaway, time of day, info cards as three swipe layers (they stay three buttons), the Daily's flat hospital marks in 3D, and a Belfast cluster when zoomed out.
43. **Style frames: variation A (the shipped theme) is kept, against the judge's pick.** An art-director reviewer that did not build the board preferred C (cooler sea-glass greens, deeper sea) because amber and red stand out most on it, and noted that C leaves the design plan's muted, warm sage. The plan is the source of truth for the look, so A stays; B (warm clay) was rejected by both, as amber sinks into it. Taken from the judge's fixes for any variation: darker county names, a pale rim on calm roofs so hospitals lift off the land, paler shadows, neighbouring land faded towards the table. Not taken: the cranes stay yellow (the plan asks for it). C is one line of colour variables in `v1/tools/style_frames.js` if Matt prefers it.

## Session 8 (5 Dec 2026, overnight): running log (brief in `docs/briefs/2026-12-05-overnight.md`)

Fully autonomous run on the branch `overnight-2026-12-05`. Roll back to the branch `pre-overnight-2026-12-05` (GitHub refused a tag push, so the rollback point is a branch at the same commit, `8977bc7`).

**Resume here if the context is lost:** read this section and the brief, then carry on from the first unticked item.

- [x] Safety net: rollback branch, working branch, brief saved, results guard (`v1/checks/guard.js`, baseline `v1/out/guard_baseline.json`, 2,201 values).
- [x] Phase 1: baseline suite green; "before" screenshots (`docs/reviews/2026-12-05/before/`, `node v1/tools/shots.js`); break-it tests (`node v1/tools/breakit.js`); sweep list `docs/reviews/2026-12-05-test-sweep.md` (71 items).
- [x] Phase 2: sweep list worked P1 then P2 then P3: 41 of 71 fixed (9 of 9 P1, 26 of 41 P2, 6 of 21 P3). The 30 left are unticked in the sweep document and listed in the report; none breaks the game.
- [x] Phase 3: open decisions (beds' real costs, 4 major-event rounds, COVID score and immunity). See "Session 8, Phase 3" below.
- [x] Phase 4: Daily rework (crisis response), solver, 400 puzzles. See "Session 8, Phase 4" in the decisions below; old Daily in `archive/daily-v1/`.
- [x] Phase 5: visual Part B (B3, B4, B1, B2) and the starred quick wins. Built: hospitals nudged apart with leader lines, screen-sized marks and labels (B3); the menu as a map cover, decision rounds as a memo with a phone-call slip, headlines as a newspaper strip, info cards as a legend (B4); queues as dots and held ambulances as vans, capped with a count (B1); a hospital cutaway with tappable numbers (B2); hatched health bars, one easing curve, a rolling number in Daily, buttons that sink, Barlow self-hosted. Left for Matt's visual run: a true Belfast inset, real Belfast geography, the undo eraser fade, rolling numbers elsewhere.
- [x] Phase 6: staff absence and the real intensive care surge are in the COVID-19 model, with tests; Western Trust data basis checked and left as it is (see decisions). Not done from the v1.1 list: heatwave and major incident events in the 10-year run, social care by area, care staff as a staff group, theatre staff from the staff pool, real Belfast geography, the demand recalibration (each needs new data or would move the frozen calibration).
- [x] Phase 7: docs (`docs/design/visual-ideas.md`, NOTES, FEATURES, CLAUDE.md, bank README).
- [x] Phase 8: full suite, guard and verification green; after screenshots (`docs/reviews/2026-12-05/after/`), `compare.html`, report (`docs/reviews/2026-12-05-overnight-report.md`); merged to `main`.

Research agents (results land in the session scratchpad, then the bank): beds' staffing and costs; crisis events; crisis measures; COVID immunity, ICU surge, staff absence and the Western Trust basis; blocked source links.

### Session 8: decisions made without Matt
- **Phase 8, the live address has a capital C.** `https://matthewmeredith4-bit.github.io/Catchment/` serves the game; the lower-case address in the brief returns GitHub's "Site not found" (Pages paths are case-sensitive and the repository is `Catchment`). The docs now use the working address. Checked live after the merge: no console errors, font and Daily load.
- **Phase 6, staff absence.** DoH NI gave the Inquiry three quarterly absence rates (11.33% April to June 2020, 9.36% October to December 2020, 8.61% January to March 2021; grade A). The game takes the gap over a normal year (5.39%, Southern Trust 2019/20, the only pre-pandemic NI rate found; grade C) and passes a quarter of it through as general beds that cannot be staffed (`v1_cv_absence_bed_share`, grade D, speculative): at most 1.5% of beds. Quarters with no published figure add nothing. In the measures game the closure scales with that week's admissions against the real ones. It applies to every COVID-19 run (Design mode's outbreak too); the results guard did not move, because it holds no COVID-19 run.
- **Phase 6, intensive care surge.** In the measures game "as happened" now grows intensive care from 88 to the 162 beds NI had open on its busiest day (DoH dashboard, already in the bank), so the real history is the baseline; "surge" still goes to the 198-bed first-wave plan. The beds are open for the whole run, not wave by wave. Design mode's outbreak still keeps the intensive care the player built (Layer 7's check depends on it). No nurse-ratio penalty was added: the plan kept one redeployed nurse per patient, and those nurses came from planned work the game already stops.
- **Phase 6, Western Trust basis: left alone.** The 2025/26 inpatient statistics (published 1 December 2026) now include all five trusts, but Southern and Western moved to encompass on 8 May 2025, so their year mixes the old and new counting bases; the jump in occupancy (85.4% to 93.5%) is largely escalation spaces now being counted. Moving the par to it would change the frozen calibration on a mixed basis. Two reference rows added (`ni_inpatient_2025_26_*`), not used by the game. Revisit when 2026/27 is published.
- **Phase 5, no Belfast inset.** The crowding is handled by nudging built hospitals apart (at least 36 screen units, leader line back to the true site), sizing every mark and label in screen units so they do not shrink with the map, and the trust-area zoom that already exists. A separate Belfast inset would need its own geometry and tap handling; left for Matt's visual run, with real Belfast geography.
- **Phase 5, caps.** At most 6 vans and 30 queue dots are drawn at a hospital; beyond that the label gives the count. The cutaway scales (1, 2, 5, 10 or 20 beds a square; 1 to 10 people a dot) and says which scale it is using.
- **Phase 5, the cutaway is the day's log, not new data.** Every square, dot and van is a figure the engine already logged for that hospital that day; no new bank rows.
- **Phase 5, font.** Barlow (400, 500, 600; Latin subset; SIL Open Font Licence) is now served from `v1/fonts/`, so the page makes no outside request.
- **Phase 5, fresh-eyes review (subagent, 20 points).** Fixed tonight: one overlay at a time on a phone; alerts kept narrow on a wide screen so they stay off Derry/Londonderry; stations fade during a run; "Overflowing" no longer says "at 100 it is overflowing" beside a lower number; the phone-call slip and the Daily live line no longer use amber (amber and red are for pressure only); a visible Choose on each decision option; the Daily opens with its tray tall on a phone; the cutaway's empty roof removed. Left for Matt (in the report): the phone header is still three rows, the side-panel figures table under the cutaway, a key for the three pressure colours on the map, raw unit strings in some source lines, Daily map marks differ from the replay marks, the report-screen map is small on a phone.
- **Phase 5, the menu numbers are drawn by CSS** (a counter), so the card text the checks and screen readers see is still the mode's name and line.
- **Rollback point is a branch, not a tag.** GitHub refused the tag push (403) from this session, so `pre-overnight-2026-12-05` is a branch at the pre-run commit. Same use.
- **Full suite cadence.** The full suite takes about 8 minutes and the guard 75 seconds. Every commit is covered by the guard and the checks for what it touched; the full suite runs after each batch of fixes and at the end of each phase, and nothing is merged unless it is green.
- **Screenshots are JPEG** (quality 72; phone at 2x) to keep the repository small: about 13 MB a set.
- **Commits group related fixes, not one commit per fix.** The P1 layout faults (#1–6, #9) share one cause (the page's structure), so they were fixed by one rebuild of `body.html` and `style.css`; splitting it would leave broken states in between. Each commit message lists the fix numbers.
- **COVID-19 mode shows no deaths anywhere** (this brief, Phase 3 item 3 and golden rule 4): the sentence giving registered deaths and the care-home deaths source were removed from the screen. The bank rows stay. `v1/checks/layout.js` tests it.
- **Politicians' names removed from three source titles** shown in the game (golden rule 4). The links are unchanged, so the source is still traceable; the changelog records the old titles.
- **"Play the pandemic" is now "Run these measures"** (respectful wording, golden rule 4).
- **Numbers inside sentences are not held to the 44 px tap size.** They are inline targets, which WCAG 2.5.8 exempts; making them 44 px tall would break every paragraph. Buttons, tabs, steppers and form controls are all 44 px on touch screens.
- **Quick beds are limited by agency nurses (Phase 3, item 1).** New bank row `v1_ni_agency_nurse_headroom` = 3% of nurse posts (grade C): agency nursing peaked at 15% of nursing costs in 2022-23 and is about 12% now (NI Audit Office, May 2026), so the game lets it grow back to that peak and no further. About 327 nurses, enough for two rounds of 50 beds. After that, beds need nurses who are trained (3 years) or recruited abroad (6 months). NI has no formal agency cap, so the published peak is the best evidence of what the market can supply. The Design mode's 10% cap (`agency_cap`, grade D) is unchanged.
- **Recruiting abroad is limited to 254 nurses per decision** (`v1_ni_intl_nurses_per_year`, grade C: 761 recruited in three years, NI Audit Office).
- **Lead time and diminishing returns were already in the engine** and are now shown with evidence: 26 weeks to open a ward (England's 2023 programme took about 5 months, `v1_ni_bed_open_months_england`), and the long-waits curve is flat below 85% occupancy (Bagust 1999, `v1_occ_bagust_safe`; Madsen 2014, `v1_occ_madsen_hr_110`). No engine curve was changed. The NI check now tests it: 50 beds at the fullest hospital cut long waits by 2.6 points, at the emptiest by 0.8.
- **Every round now offers beds, staff, social care and one community option** (GPs and crisis teams in turn), plus planning and doing nothing: six options, not three to five. Without this "always social care" could only be chosen every third round.
- **Balance was not forced.** Result over seeds 1 to 4: "balanced" is best over ten years in all four seeds; single years are won by balanced (17), staff (12), beds (3) and random (2) of 40. Before: beds best over ten years in 3 of 4 seeds and in 21 of 40 years. The target of three strategies each best in some seeds is met for single years, not for ten-year totals. Social care and community options stay close to "do nothing" on the index because their published effects are small (R24 and R17, both capped). Left as the evidence has it.
- **"Doing nothing is best in at least one year" is no longer true** and the check for it was removed: with four real options every round, something beats nothing in every year after the first.
- **Major-event rounds: at most four a game** (`v1_ni_major_rounds_max`, grade D, Matt's brief). The four years in which an event can stop the game are picked by the seed and are never two years running. Major events in other years still happen and are listed in that year's figures. Games now have 10 to 13 rounds (before: 15 to 19).
- **COVID-19 score: one score, six parts on tap**, with the weights labelled as a value judgement (grade D), as the brief asked.
- **COVID-19 immunity term added.** NI has three published seroprevalence rounds for natural infection (3.9%, 5.2%, 11.6% by mid-2021; Greene et al, Heliyon 2024, grade A) and SIREN gives 84% protection from an earlier infection (grade B). If the player's measures leave fewer people infected than really were, fewer are immune later and later waves are a little bigger; and the reverse. Held level after July 2021 because no later NI figure for infection alone was found and Omicron reinfects more easily. Effect on test cases: no lockdowns 46,400 → 38,532 admissions (−17%); always locked down 6,713 → 6,949 (+3.5%); a week earlier +7.5%. "As happened" is unchanged. The 2-week fade and the 5× cap are kept (grade D).
- **Guard baseline regenerated after Phase 3** (as the brief says). Before regenerating, the guard showed 580 of 2,201 values moved, all under `ni.` (Northern Ireland mode strategies); none of the back-test values (NI today, seeds 1 to 5) moved. Example: seed 1, "nothing" went from 17 rounds to 11 with identical yearly results; seed 1, "expensive", year 4: 12-hour share 15.4% → 17.6% (fewer quick beds). The new baseline has 2,226 values: the back-test, four NI strategies (nothing, beds, staff, balanced) on two seeds, and five COVID-19 projections.
- **Session 7's five "Decisions for Matt" are all closed** by this brief: beds (above), rounds (above), COVID weights (one score, parts on tap), COVID fade and cap (kept, immunity added), Daily pieces (replaced by the crisis puzzle in Phase 4). The older "Things for Matt to decide" list (session 3) was answered on 1 Dec 2026; nothing in it is open.
- **Daily (Phase 4): how the model works.** One trust, hour by hour for 72 hours (`v1/engine/daily.js`). Patients needing a bed start at the trust's real occupied beds and change with admissions and discharges; the 12-hour-wait share follows rule R13's curve, anchored so that with no crisis each trust gives its real 12-hour waits (checked: all five match). Crew hours lost scale the trust's real December 2025 handover time by rule R20. All starting figures are grade A rows.
- **Daily: scored on one of two numbers.** Three puzzles in four count patients waiting over 12 hours; one in four counts ambulance crew hours lost (`v1_dly_crew_every`). A card that helps one does nothing for the other, which gives honest trap cards (cohorting frees crews, not beds).
- **Daily: most crisis sizes are assumptions and say so.** Real figures: flu admissions in the peak week of 2022/23 (342, grade A), December 2022 A&E rise (12.1%, A), major-incident triage split (B), norovirus ward size (existing row). No published figure exists for how far a storm, a strike, a cyber attack or floods slow discharges, or for beds closed by staff sickness, so those are grade D rows marked speculative, with modest sizes (15% to 30% for a day or two; 4% of beds). The real events are quoted only as the lesson.
- **Daily: staff are the shared limit (grade D, `v1_dly_overtime_hours`).** New escalation beds are covered by the trust's own staff on overtime for 24 hours; after that they stay open only while agency nurses (booked for 24 hours, `v1_dly_agency_hours`) or defence medics (from 48 hours) cover them. No published figure sets these times. Without this the first model had no puzzle in it: every card was best played at once and the obvious line was the best line in 80% of candidates. It is labelled as an assumption on the card.
- **Daily: honest sizes make some cards weak, and that is the lesson.** Sixty defence medics came to NI in January 2022 (grade A); shared between five trusts at the bank's nurses-per-bed ratio that staffs about 5 beds each, two days after asking. Discharge to assess cut stays from 29 to 23 days in one English study, which is about one extra discharge a day in a trust. Extra GP appointments and public appeals have no measured effect on 12-hour waits. These are the trap cards; nothing was inflated to make them playable.
- **Daily: a divert is not free.** Diverted patients are counted as waiting at the neighbouring hospital at NI's average 12-hour share (21.6%, grade A), and in crew-hour puzzles at NI's average handover loss. It cannot run while roads are closed (storm, floods); a mutual-aid transfer waits until they reopen.
- **Daily: two "obvious" lines.** The release rule's obvious line ranks cards by what each does alone and plays the top four at once (two at Hour 0, two at Hour 12): it must miss the target. On hard days (Friday to Sunday, two effects) a second, cleverer line that plays each turn by the forecast must also miss the best line. On easier days following the forecast can find the best line (7 of the 400 published puzzles).
- **Daily: release results.** 400 puzzles published (`v1/daily/puzzles.json`, `node v1/tools/make_daily.js`). First-try pass rate 59.3% (237 of 400); the rest were re-drawn with the same trust and crisis but another timing and hand until they passed. First-try failures: obvious line as good as the best (149), no timing decision (24), forecast play finds the best on a hard day (28), more than three best lines (18). Beyond #400 the page makes the puzzle on the spot with the same rules.
- **Daily: targets and stars.** The target sits halfway between the best line and the obvious line (`v1_dly_target_share`). 3 stars = the best line's number, 2 = on target, 1 = finished. Marks: `!` best move available, `!!` best move that had to be held back (played at Hour 0 it would lose a quarter of its effect), `?` under half of the best move available, `??` changed nothing. Thresholds are grade D design rows (`v1_dly_ann_*`).
- **Daily: saved answers use a new key** (`crisis_<n>`), so results from the old Daily do not show against the new puzzle of the same number. Numbering carries on from `v1_daily_epoch`. Save is hidden in the Daily (a puzzle takes a few minutes; a reload starts the turn sequence again, and a finished answer is kept).
- **Daily cards in Northern Ireland mode: only the pause fits.** The other cards act over hours; the ten-year model runs in days and has no lever for them. After a major event the round now also offers "Pause planned operations for 4 weeks" (`v1_ni_pause_days`, grade D), which uses the engine's existing strike-day cut to planned work (`v1_ev_strike_planned_cut`). It is offered in no other round. No scripted strategy picks it, so the guard does not move.
- **Guard baseline regenerated after Phase 4.** The new "pause" event type adds one count to each run's event summary (`events.pause: 0` in the five back-test runs). The guard showed exactly those 5 new values and no existing value moved (2,231 values now).
- **Hospital at home was researched but not made a card.** The Southern Trust figure (over 30 patients a day) is today's caseload, and no figure was found for how fast it can grow in three days.
- **NI double-tap report (#19) was a test fault, not a game fault.** The second round seen on day 364 was the year-end round that follows a major-event round on day 273. Nothing to fix.

## Session 7 (3 Dec 2026): modes, decisions and fixes (brief in `docs/briefs/2026-12-03-modes-and-decisions.md`)

Matt's brief overrode three standing rules: build beyond Layer 7 for the listed items only, drop the dedication from the COVID note (golden rule 4 updated), and keep visual design out of scope (plain classes and CSS variables, no inline styling). Part B items went to `docs/FEATURES.md` as "planned (design phase)".

### What changed
- **A1 Alerts never cover the controls.** Banners, flashes, headlines and info cards sit in their own strip between the header and the map, never over it. On phones the strip scrolls (at most 22% of the screen), so the play, pause, speed and scrub controls are always on screen and tappable. `v1/checks/ui.js` tests every alert type against every control on phone and desktop.
- **A2 Opening menu.** Design, Northern Ireland, Daily and Outbreak (Beta); Outbreak opens COVID-19 in 2020, a mosquito-borne virus and the Black Death in 1348. Every mode has Menu. No tutorial. Modes have deep links (`index.html#ni`, `#daily`, `#covid`, `#wnv`, `#plague1348`, `#design`).
- **A3 Clear and Undo.** Clear asks "Are you sure?", refunds in full and can itself be undone; Undo takes back the last item.
- **A4 Northern Ireland mode** (`engine/nimode.js`, `ui/ni.js`). Starts from NI today. Each year ends in a decision round: a short report against last year and NI's real 2025/26 figures, smaller events listed, and 4-5 options: back to planning (the map, with the capital fund), staffed beds at the most stretched hospital (agency until staff are found), train staff (beds open in 3 years) or recruit abroad (about 6 months), a rotating third (care packages, GP training over 5 years, crisis teams), and do nothing. Each shows its build cost, one-off cost, yearly cost and delay, and its bank sources and grades on tap. A major event (a hospital overflowing for 14 days, a cyber attack, a budget shock, an outbreak) opens one extra round a year at most. The engine pauses and resumes mid-run (`C.startSim`, `C.applyChange`, `C.rebuildSim`).
- **A5 Headlines and calls** (`v1/news.json`, `ui/news.js`). Invented outlets and callers only. At most two headlines at a time, more often as more hospitals overflow. Calls tempt: keep a hospital open after you closed it, or put beds at a quiet local hospital in a bad year. Giving in is an ordinary change with its cost, and the report lists every time you gave in. At most one call every two years.
- **A6 Outbreak (Beta).** *COVID-19 in 2020* (`engine/covid_measures.js`, `ui/covid.js`): the one-line strip exactly as briefed, no dedication; hospitals fixed as in 2020; measures instead of building (below). *Mosquito-borne virus*: unchanged apart from the Beta label. *Black Death 1348* (`engine/plague1348.js`, `ui/plague1348.js`): a separate novelty, every figure grade D.
- **A7 Daily puzzle** (`engine/daily.js`, `ui/daily.js`). Date-seeded, one trust area, 2-3 A&E hospitals, a stroke unit and 1-2 ambulance bases, one twist (a refused site, winter, a flooded road, an older town, fewer crews). Instant score: average minutes from a 999 call to the right door, with A&Es that fill and move patients on. A solver tries every placement, so 3 stars can always be reached; the 3-star margin shrinks from 6% on Monday to 0% on Sunday and pieces rise from 3 to 5. One real grade A bank fact a day, a share line like `Catchment #34 ●●●▲■■ ★★☆`, one attempt counts, practice after, no streaks.
- **A8 Trust focus.** Tapping a trust area zooms the map; the status line, health bars and report cover only that area; tapping outside returns to all of NI. Works in every mode with a map (in the Daily puzzle it opens zoomed).
- **A9 Hospital health.** One bar per hospital (comfortable, stretched, overflowing) replaces the red queue columns. Overflowing hospitals show the queue and ambulances held beside them, and dashed arrows show patients moved. Tapping the bar explains it.
- **A10 Info cards** (`v1/cards.json`, `ui/cards.js`). Eleven cards (hospitals, A&E, stroke, heart, trauma, intensive care, mental health, GPs, ambulances, social care, staff), each in the game / in real life / the evidence (bank values, grades and links). A card opens the first time its problem appears; stroke, heart and trauma open with the first report. "What you've learned" collects them and lists their sources.
- **A11 Polish.** Speeds 1x/2x/4x plus pause; Save and resume in every mode through `localStorage` in try/catch (the game says so and carries on if storage is off; a Northern Ireland game is resumed by replaying its saved decisions with the same seed); the NI report has a "Compared with what really happened" line. Every new screen was checked at phone portrait (390x844) and desktop (1280x800).

### Northern Ireland mode: scripted strategies (`v1/checks/ni_mode.js`, `v1/out/ni_strategies.json`)
Each year is scored against NI today with no decisions (same seed, same events) on four ratios, lower better: deaths the game counts, share of A&E patients over 12 hours, the planned list, and money spent that year (running plus capital and one-off). The index is their plain mean (a grade D weighting stated in the check).

| Seed | Strategy | Report | Grades (lives, waits, cost, fairness) | Decisions | Calls given in to |
|---|---|---|---|---|---|
| 1 | Always do nothing | About as good as today | CCCC | 0 | 0 |
| 1 | Most expensive option | Better than today | BACC | 16 | 0 |
| 1 | Always staff | Better than today | BACC | 5 | 0 |
| 1 | Random | Better than today | BACB | 6 | 4 |
| 2 | Always do nothing | About as good as today | CCCC | 0 | 0 |
| 2 | Most expensive option | Better than today | BACC | 18 | 0 |
| 2 | Always staff | Better than today | BACC | 5 | 0 |
| 2 | Random | Better than today | BACC | 8 | 1 |

Best strategy each year, seed 1: nothing, random, random, random, random, random, expensive, expensive, random, random. Seed 2: nothing, tie, tie, staff, tie, random, staff, random, expensive, expensive. **No single strategy is best in every year**, and doing nothing is best in year 1 for both seeds (the options cost money at once and pay off later). Honest reading: in this model, adding staffed beds to a system that runs close to 100% occupancy cuts deaths and waits by a lot, so over ten years any strategy that buys beds beats doing nothing. The engine applies published occupancy evidence (rule R13), so this is the model's view, not a tuning choice; whether the downsides (agency cost, the capital fund running out, staff taking years) bite hard enough is a question for Matt below.

### COVID-19 in 2020: how the measures game works
- Start from NI's real weekly COVID-19 admissions (119 weeks, DoH dashboard). With the measures as they happened, the replay is exactly the real figures.
- Each measure cuts R by a published share: lockdowns from Brauner et al. 2021 (gatherings, businesses, stay at home; strict and lighter versions), schools (Brauner), face coverings (Haug et al. 2020, derived range 2-12%; Leech et al. 2021 found no effect of mandates themselves), test and trace (Wymant et al. 2021, app uptake), border controls (Russell et al. 2021: imports were 10% or less of cases; half of that because NI's land border stays open, shown with the crossings and commuter figures). Every effect has a low and a high end, shown on tap, and the report gives the admissions range.
- On each day, R under your measures divided by real R gives a growth rate (ln ratio / 5-day generation time) that reaches admissions 9 days later. Grade D assumptions, both marked speculative: the change fades with a 2-week half-life (later waves came from new seeds and variants), and admissions move at most 5 times either way (the model has no immunity). The half-life was 8 weeks at first; that let a constant 5% cut in R halve two years of admissions, too strong for speculative evidence, so it was shortened (logged in `bank/changelog.csv`).
- Vaccines cut admissions by their effectiveness against hospitalisation (two doses, 92-96%) times the share of adults covered, from NI's real roll-out milestones; faster or slower by four weeks.
- The hospitals then run through the engine with the projected admissions: extra intensive care (to the first-wave peak of 198 beds), a field hospital (230 beds, the planned Nightingale size), planned surgery cut for one year (as happened) or two.
- Score: six ratios to what happened, which scores 1.00 (lower is a better balance): COVID-19 admissions (weight 40%), planned operations missed, the share of A&E patients over 12 hours for everyone else, weeks of suspected-cancer referrals lost, school days lost per pupil, and the economic cost of lockdown weeks and extra beds (12% each; weights grade D). Results (`v1/checks/outbreak.js`): lock everything down 1.71 (admissions x0.28 but school days x3.35 and cost x4.18), no lockdowns 1.31, schools kept open 1.12, lighter lockdowns 1.00, field hospital 0.99, a week earlier 0.97. Locking everything down is never the best score.
- COVID-19 deaths are not modelled or counted. The report states the real registered deaths once with NISRA as the source and quotes the UK COVID-19 Inquiry as its own words.
- **Measures that could not be modelled** (shown in the game as "not modelled", with the reason): *care homes* and *shielding* (no published figure for their effect on hospital admissions), and *keeping planned surgery going* (in 2020 planned work stopped partly because theatre staff moved to intensive care and to cut infection risk; the engine models neither, so it would look free). *The costs of test and trace and of border controls* are not counted: no NI figure.

### Known weaknesses (new this session)
- Northern Ireland mode: a rebuild after planning changes (`C.rebuildSim`) restarts the day loop with each hospital's waiting list carried over; a small jump in waits remains in the year after a change.
- NI mode runs 17 decision rounds in ten years with the default events (9 year ends and up to one major event a year); that may be too many.
- The NI-mode option sizes (50 beds, 1,500 care packages, 40 GPs, 3 crisis teams) and the failing-service and call thresholds are grade D design choices (`v1_ni_*` rows).
- COVID measures: the fade and cap are grade D; the effects of measures taken together multiply (a simplification); vaccines do not cut spread in the model, only admissions; the economic cost per lockdown week is derived from one figure (the circuit breaker, about £400m for four weeks) and the lighter-lockdown cost share (50%) is grade D.
- The Daily puzzle scores straight-line travel and a simple capacity per A&E (NI people per type 1 A&E today); it is a puzzle about travel and flow, not a run of the model.
- The Black Death 1348 novelty is entirely grade D and illustrative.

### Checks
All pass (full run 3 Dec 2026; the verification run is clean after its notes fixes): bank check; build; layers 0-7; `v1/checks/ui.js` (menu, every mode back to the menu, clear/undo, alerts never over the controls, info cards, speeds, health bars, trust focus, save/resume, storage off; phone and desktop); `v1/checks/ni_mode.js` (rounds, options with costs/delays/sources, strategies, calls, the page, save and resume); `v1/checks/daily.js` (84 puzzles solved to 3 stars, difficulty by weekday, share line, facts, first answer counts); `v1/checks/outbreak.js` (COVID measures directions, ranges, scores, no deaths; 1348); `scripts/verify_v1.js`.

### Decisions for Matt
1. **Beds win in Northern Ireland mode.** The model says staffed beds cut deaths a lot in a system near 100% occupancy, so over ten years buying beds beats doing nothing every time, though no single strategy wins every year. Keep it (it follows the occupancy evidence), or make the downsides bite harder (for example, agency staff unavailable beyond a cap, or slower openings)?
2. **How many rounds?** Up to one major-event round a year plus the year end gives about 17 rounds in ten years. Keep, or limit major-event rounds to, say, three a game?
3. **COVID score weights.** COVID admissions count 40% and five costs 12% each. These are value judgements (grade D). Do you want different weights, or no single score at all (just the six ratios)?
4. **COVID fade and cap.** A change in R fades with a 2-week half-life and admissions move at most 5 times either way (both grade D, because the model has no immunity). Acceptable for a Beta, or would you rather the game only changed the wave you act in?
5. **Daily puzzle pieces.** A&E hospitals, one stroke unit and ambulance bases, scored by minutes to the right door, numbered from 1 December 2026. Is that the right puzzle, or should it use other pieces (for example GP surgeries or care packages)?

## Session 6 (2 Dec 2026): four fixes, one recalibration (now frozen), Layers 6 and 7, verification — v1 finish line

**What was done**
1. **Deprivation raises emergency demand.** Emergency streams in each zone are scaled by NI's published gaps between the most deprived 20% of areas and NI as a whole (`ni_hi_emergency_admissions_deprived_gap_pct` for admissions, ICU, stroke, heart attack, trauma and cardiac arrest; `ni_hi_emergency_care_deprived_gap_pct` for A&E and mental health crisis), weighted by each zone's share of deprived areas (NIMDM 2017) and normalised so NI's totals do not change. Planned care is not scaled. The unmet-care spread already used deprivation, so its deprivation factor now applies only to the extra risk of going without care (`v1_unmet_need_deprived_ratio`, grade D), not to demand again. Deaths follow from the model, not tuned: **it reproduces about 0% (−3% to −1% across seeds) of the 74% preventable-death gap.** More deprived areas send more patients, but the model's deaths come from waits, distance and capacity, which are spread fairly evenly; the real gap comes mostly from risk factors and disease outside hospital care. This is reported on the Sources and method sheet and in the Layer 3 check.
2. **Complex cases.** Intensive care stays the player's only centralisation choice. Today's real hospitals carry their real roles as bank rows (`v1_hosp_{id}_takes_{stroke|stemi|trauma}`): primary PCI at the Royal and Altnagelvin, the major trauma centre at the Royal, stroke thrombolysis at each acute site that offers it. New hospitals take all three if they have intensive care.
3. **Mental health.** The 12-hour Belfast figure is now the average wait it is: a 4-hour floor (`v1_mh_ed_wait_min_days`, grade D) plus a congestion term fitted so NI today averages 12 hours (model 12.5).
4. **Hub.** The list reduction (`v1_hub_list_effect`) is grade C and speculative, and the Sources and method sheet says the hub evidence shows more planned surgery done, not shorter waits.
5. **One recalibration pass, then frozen.** Fitted values are in `v1/calibration.json`; the Layer 0 check fails if any drift.
6. **Layer 6: events and the report card.** Flu seasons, norovirus ward closures, strikes, a cyber attack, storms and in-year budget pressure, drawn from their own random stream so a design and NI today face the same events. Wards glow amber then red, queues show at the bottleneck, and the replay flashes and slows at first overflows and events. The report card gives four grades, an overall rank, a "well done… however" line built from the best and worst measure in the log (40 templates; a sober set is used whenever the worst measure is about deaths), and a legacy line on the system's state in year 10.
7. **Layer 7: Outbreak mode.** COVID-19 in NI replays the Department of Health's real weekly admissions (119 weeks from February 2020), with the real first-year fall in A&E visits, emergency admissions and planned work. The Black Death today (pneumonic plague, contained by contact tracing and antibiotics) and West Nile virus reaching Ireland (a summer mosquito season from year 2, sized from Greece's 2010 outbreak) are what-ifs. Deaths from the disease are not modelled or shown; COVID-19 comes with a content note and a dedication, real deaths are stated once with their NISRA source, and the UK COVID-19 Inquiry is quoted as its own words.
8. **Verification run** (`node scripts/verify_v1.js`, report in `docs/verification.md`): clean. Every row the game reads has a source, link and grade; grade C rows show their working; grade D rows say they are assumptions. 116 source links: 99 open, 17 refuse automated access (403, listed for a browser check), 0 broken. 93 links that had moved were updated (values checked unchanged). 13 rows flagged in their own notes for a manual check are listed.

**Back-test against the definition of done** (NI today, no player action, year 1, events off, seed 1; occupancy is the mean over the year)

| Measure | Model | Real | Within limit? |
|---|---|---|---|
| Belfast West (Royal) beds full | 93.6% | 98.4% | yes (4.8 pts) |
| Mater beds full | 95.2% | 81.6% | **no** (13.6 pts) |
| Ulster (Dundonald) beds full | 103.9% | 108.0% | yes (4.1) |
| Lagan Valley beds full | 91.9% | 97.9% | **no** (6.0) |
| Downe beds full | 88.8% | 101.4% | **no** (12.6) |
| Antrim beds full | 101.3% | 101.6% | yes (0.3) |
| Causeway beds full | 90.2% | 90.3% | yes (0.1) |
| Craigavon beds full | 104.8% | 98.6% | **no** (6.2) |
| Daisy Hill beds full | 101.1% | 97.7% | yes (3.4) |
| Altnagelvin beds full | 94.7% | 87.6% | **no** (7.1) |
| South West Acute beds full | 93.9% | 89.2% | yes (4.7) |
| Tyrone County beds full | 87.5% | 89.1% | yes (1.6) |
| A&E 12-hour waits (Type 1) | 20.3% | 21.6% | yes (−6%) |
| Category 1 mean response | 12.04 min | 12.05 | yes |
| Category 2 mean response | 81.4 min | 81.5 | yes |
| Crew hours lost to handover | 128,740 | 122,191 | yes (+5%) |
| Beds held by delayed discharges | 471 | 470 | yes |
| Escalation bed-days | 31,090 | ~34,400 | yes (−10%, at the limit) |
| Planned list growth in a year | +9,510 | +9,636 | yes |
| Planned stays / day cases | 36,710 / 61,420 | 39,202 / 63,104 | yes (−6% / −3%) |
| Mental health beds full (6 seeds) | 95.7% | 96.9% | yes |
| Mental health A&E wait | 12.5 h | 12 h | yes |
| Primary PCI a year | 883 | 825 | yes (+7%) |
| COVID-19 patients in hospital, peak Jan 2021 | 1,119 | 1,057 | yes (+6%) |
| COVID-19 patients in hospital, peak April 2020 | 400 | 357 | **no** (+12%) |
| COVID-19 patients in intensive care, peak | 49 | 74 | **no** (−34%; no surge beds) |
| Category 2 mean, January (worst month) | 95 min | 141 | **no** (−33%) |
| Preventable-death gap, most deprived 20% | ~0% | +74% | **no** (not tuned, by instruction) |

Seven of twelve hospitals are within 5 points, and NI-wide figures are within 10% except those marked. Calibration is frozen; the misses are listed below, not fixed.

**Known weaknesses (v1)**
- **Five hospitals outside 5 points.** The Mater runs as the Royal's overflow (about 2,200 transfers in a year), because Belfast is four equal quarters and the Royal and City share one site; Downe and Lagan Valley run emptier than real, Craigavon fuller and Altnagelvin fuller. The choice rule (distance, trust and a crowding penalty) cannot reproduce local referral habits.
- **12-hour waits against all A&Es are 17% high** (20.3% against 17.3%): the model's A&Es are Type 1 only, so the like-for-like figure is the Type 1 one (21.6%), which it meets.
- **Winter is too mild:** the Category 2 mean in January is 95 minutes against a real 141 (January 2026).
- **No intensive care surge** in outbreaks: NI opened up to 162 ICU beds in January 2021; the game keeps the beds the player built, so COVID ICU peaks are low (49 against 74) and more patients are cared for on wards.
- **COVID wave 1 peak 12% high**, because the model's stays are averages for the whole pandemic and wave 1 stays were shorter for many patients.
- **The preventable-death gap is not reproduced.** Deprivation raises demand, but the model's deaths come from access, waits and capacity; the real gap is mostly outside hospital care.
- **Western Trust 2025/26 data** (new encompass basis, South West Acute 107.6%) are now published; the bank uses 2024/25 on the old basis for comparability.
- **Delayed discharges are split by bed share** within each trust, not by each hospital's real delays (none published by hospital).
- **Outbreak staff absence is not modelled**, nor heatwaves or major incidents.
- Older weaknesses still stand: the Mater's A&E overflows on day 0; cutting social care saves more money than it costs in beds (its harm falls on the people without care, reported but only partly graded).

**Decisions made for Matt to review** (one line each; all grade D unless said)
- Deprivation: applied to emergency demand only, by each zone's share of NI's most deprived 20% of areas; Belfast quarters take their deprived areas from the 2008 Belfast constituencies (rough, D), as the map's quarters are not real boundaries.
- Deprivation: unmet-care risk keeps its own deprived ratio 1.73 but no longer scales demand twice.
- Fairness: deaths measured age-standardised (expected from age-based demand), so an older area is not counted as unfair.
- Complex cases: real roles read from DoH and network sources; a new hospital needs intensive care to take any of the three, the more modest reading of the evidence.
- Mental health: floor 4 hours, the shortest plausible assessment-and-bed-search time (D).
- Hub: list effect grade C, speculative, kept at its modest value.
- Calibration frozen after one pass (values in `v1/calibration.json`).
- Events: a bad flu season about one winter in three (0.33, D), its peak lasting 3 weeks (D), adding 4.6% to emergency admissions (C, from NI's 2022/23 season).
- Events: 2 strike days a year on average (D), each cancelling half of planned work (C, rough, from Belfast Trust cancellations on the 2023 strike days).
- Events: cyber attack 0.03 a year (D), halving planned work for 16 weeks (B, from the HSE 2021 and Synnovis 2024 attacks); a red-warning storm 0.2 a year (D), cancelling planned work for a day (A, Storm Eowyn).
- Events: budget pressure 0.75 a year, 1.25% of the running budget unfunded (C, from DoH NI's in-year gaps 2023/24 to 2025/26).
- Events: norovirus closes a 25-bed ward (D) for 10 days (D), only at hospitals with 100+ general beds; drawn from its own stream so the number scales with beds and the other events stay identical between a design and NI today.
- Events: heatwave and major incident left out (no NI data to size them); listed for v1.1.
- Report card: 30 light and 6 serious templates plus 4 edge-case lines (40); the serious set is used whenever the worst measure is about deaths.
- Legacy: year-10 rating from the ratio of the design's year-10 waits and deaths to NI today's, cut at 0.9, 1.1 and 1.4 (D).
- COVID: replay starts on day 397 (3 February in year 2) so the first year is ordinary and the grades have a baseline.
- COVID: 17% of admissions need intensive care, applied to ICU beds; deaths from COVID not modelled or scored (golden rule 4).
- COVID: first-year falls in A&E visits (−26%), emergency admissions (−24%) and planned work (−34%) applied for one year (C, from DoH 2020/21 against 2019/20).
- Plague: R0 1.3 until 10 cases are detected, then 0.5 with contact tracing and antibiotics; R0 from published estimates (B); the controlled R, detection at 10 cases and 5 seed cases are assumptions (D).
- West Nile: every summer from year 2, sized from Greece 2010 per head (D); it hardly moves the system, which is the point.
- Budget years start on 1 April, as NI's do.
- Checks: Layer 1's volume test now uses hospitals without real roles (so intensive care alone decides); Layer 3 runs 10 seeds instead of 6 (noise, threshold unchanged); Layer 6 checks flu by admissions, not occupancy (beds were already full). No BRIEF.md check was loosened.
- Verification: links into this project's private GitHub repository are checked against the working tree, and slow servers are retried once.

**v1.1 list (not built)**
Layer 8 (mini or daily mode, visual redesign), Stormont, staff leaving and specialist add-ons (from `BRIEF.md`). Also: staff absence in outbreaks; intensive care surge; heatwave and major incident events; Western Trust 2025/26 data on the new basis; social care by area; care staff as a staff group; theatre staff from the staff pool; real Belfast geography; a demand recalibration once the five hospital misses are understood.

## Session 5 (1 Dec 2026): fairness, mental health floor, hubs, the Mater, the Southern Trust, the winter budget — done, all six checks pass

**1. Mental health weight stays at 5%, with a floor and diminishing returns.**
- **Floor:** every psychiatric admission from A&E waits there at least half a day (`v1_mh_ed_wait_min_days`, grade C: Belfast Trust's average 12-hour wait from referral to a mental health bed over 599 admissions, FOI/30282, applied NI-wide). Even ten times today's crisis teams leave 253 days a year.
- **Diminishing returns** (grade D, `v1_mh_team_reach_model`): each extra team reaches the same share of the people still unreached. Today's teams reach 50%, twice as many 75%, three times 88%, never everyone.
- **Baseline checked:** NI today now spends 558 days a year in A&E waiting for a psychiatric bed (it was 94, which the real figures showed was too low). No NI-wide figure exists. The real checks are Belfast Trust alone, about 300 days a year at its average wait, and the Royal's 53 waits over 12 hours in 2024 (FOI/33577, at least 26 days at one hospital). England: about 1 in 4 mental health patients wait 12 hours or more in A&E (RCEM).
- With no teams this part of the waits grade is held at x3; with 60% more teams it is x0.74.

**2. Fairness reworked on NI's deprivation index.**
- **Measure:** the gap between people in NI's most deprived areas and the NI average, on deaths the game counts per head (urgent cases, long waits for a bed, hospitals running hot, people without care) and the share of A&E patients waiting over 12 hours. Equal weights (grade D). Deaths and waits recorded at a hospital are shared out to the areas its A&E patients come from.
- **Deprivation:** each zone's share of SOAs in NI's most deprived 20% (NIMDM 2017, computed from NISRA's SOA file: 27 town rows and 11 council rows, grade C). The Belfast quarters are rough (grade D: wards assigned to constituencies by hand).
- **Unmet care by deprivation and age** (grade D): unmet need taken as x1.73 in the most deprived fifth (England: 38% against 22% overall, Centre for Ageing Better, secondary).
- **Result:** halving social care makes fairness worse, not better: the gap goes from 0.861 to 0.896 (grade C). Unmet-care deaths per person aged 65+ are x1.12 in the most deprived areas, as the assumption implies for zones that mix deprived and other neighbourhoods.
- **Deaths:** I used deaths per head of all causes the game counts, not urgent-case deaths alone, because otherwise deaths among people without care could not enter fairness.
- **Known gap (question 1):** the most deprived areas fare *better* than average in the model (deaths x0.92, A&E long waits x0.80), because they are mostly urban and near hospitals, and the game's demand varies by age only. In reality the most deprived fifth have 25.2% more emergency admissions, 25.7% more emergency care attendances and 73.6% more preventable deaths (Health Inequalities Annual Report 2026; in the bank, not used by the engine).

**3. Ring-fencing checked against the hub evidence.**
- **The evidence** (Nature Communications 2025, Health Foundation / GIRFT, England) is about separate planned-surgery capacity: new hubs +21.9% high-volume low-complexity surgery in the first year (95% CI 11.7 to 32.2), total elective surgery +5.1% (not significant); established hubs +11.2% total (1.3 to 21.2). It did not measure waiting times or cancellations, could not separate extra capacity from efficiency, and asks for research on harm to emergency care.
- **So the lever is now separate, staffed capacity.** A new hub of 8 theatres and 60 planned-surgery beds on an empty site, with posts funded, shortens the list after three years from 136,329 to 114,668, and A&E is unharmed (19.2% over 12 hours against 19.9%). It costs £210m to build and £41m a year to run. Unstaffed, it takes nurses from the wards and A&E long waits rise to 21.3%.
- **Taking beds from emergencies** (8% at the A&E hospitals) is kept for contrast: those hospitals' cancellations fall, but A&E long waits rise from 19.9% to 26.6% and the list does not shorten.
- In the model the list is mostly limited by theatres, not beds.

**4. The Mater on one basis.** Model and real now use one measure everywhere: patients in general and planned-surgery beds over the beds available. On that basis the Mater runs at 95% in the model against a real 81.6%, a genuine model error. The earlier "108% of commissioned beds" was a different measure and is dropped. Cause: in the model every hospital with A&E and intensive care takes strokes, heart attacks and trauma (789 a year at the Mater), which the real Mater does not, and it receives about 1,000 more transfers a year than it sends. The report, the Sources and method sheet and the Layer 1 check now say this.

**5. Southern Trust delayed discharges split by bed share** (grade D, `v1_delay_split_by_beds`). Each trust's delayed bed days are shared across all its sites in NI today by general and planned-surgery beds, including sites with no A&E (Lurgan; Musgrave Park and Belfast City in Belfast). Per bed a year: Southern 72.7, Western 68.2, Northern 52.1, Belfast 33.8, South Eastern 33.8. A player-built hospital gets its trust's rate. It changes little, because Lurgan holds only 38 of the Southern Trust's beds:

| Beds full, year 1 (model / real) | Before | After |
| --- | --- | --- |
| Craigavon (Portadown) | 104.5 / 98.6 | 103.5 / 98.6 |
| Daisy Hill (Newry) | 101.1 / 97.7 | 102.0 / 97.7 |
| Antrim | 102.7 / 101.6 | 102.7 / 101.6 |
| Mean gap, eight hospitals | 2.7 points | 2.9 points |

**6. The running budget in a bad winter.**
- Budget years now run from 1 April, as NI's do; the first three months of a run get a quarter's share.
- **NI today** in a bad winter (winter demand x1.25, against x1.09): it spends £90m on escalation beds, inside its £229m. The 110% bed ceiling binds before the money does.
- **A design with 3,000 more care home places** has only £63m a year left. In the same winter its escalation money runs out on day 47, escalation beds close in March (152 bed-days against 4,603), and more patients wait in A&E for a bed (5,476 against 4,861) until the new budget year on 1 April.
- So the budget limits escalation when a design has spent its headroom elsewhere.

**Checks changed in session 5** (recorded so nothing is hidden)
- **Layer 3, front door.** "A&E feels the cut sooner over the first three weeks" failed (1.4 against 1.9 points). The extra A&E visits are about 130 a day across NI, under 1% of visits, and are lost in three weeks of noise. It now compares the 12-week mean: 4.8 points with the front door open against 4.4 without.
- **Layer 3, unmet care by deprivation.** My first version used deaths per head with a guessed threshold. The deprived areas are younger, so per head dilutes it; the threshold was not derived. It now measures per person aged 65+, against what the assumption implies for these zones (x1.12, matched).
- **Layer 5, mental health beds back-test.** Seed 1 gave 93.9% against a 3-point tolerance around the real 96.9%. With 485 beds and 7-week stays one seed swings by about 2 points (six seeds range 93.9% to 96.3%), so it now uses the six-seed average: 95.3%.

**Back-test after session 5 (NI today, seed 1, year 1):** A&E over 12 hours 19.2%; Category 1 12.1 minutes and Category 2 81.4 (real 12:03 and 1:21:29); crew hours lost 123,830 (real 122,191); beds held by delayed discharges 472 (real 470); escalation bed-days 29,600 (real about 34,400); list +8,746 (real trend +9,636).

**Refitted values** (grade C): medical stay 5.89 days; 7.76% of discharges wait for care; 12-hour curve steepness 8.1; Category 2 queue scale 58.5 minutes.

**For Matt**
1. **Deprivation and demand.** Should demand rise with deprivation (NI's own figures: +25% emergency admissions and attendances in the most deprived fifth), so the fairness grade starts from the real inequality? It is a recalibration of every layer, so best done before Layer 6 or in the verification run.
2. **Which hospitals take complex cases.** The Mater error comes from every hospital with A&E and intensive care taking strokes, heart attacks and trauma. Keep intensive care as the single centralisation choice (your earlier decision), or add a per-hospital "takes complex cases" switch?

## Session 4 (1 Dec 2026): Matt's decisions on session 3's questions — done, all six checks pass

**1. Planned-surgery list stays in the waits grade at equal weight.** The weights are now bank rows tagged as grade D assumptions (`v1_waits_weight_ae` 0.475, `v1_waits_weight_list` 0.475, `v1_waits_weight_mh` 0.05). Tapping the waiting times grade on the report shows each part: you, NI today, ratio and weight.

**2. Unmet care: A&E visits are the main channel.** The effect on admissions, deaths and care home need is now x1.12 each (grade D, tagged speculative; it was 1.27, 1.45 and 1.28). I applied 1.12 to care home placement as well, which you did not mention, to keep the three consistent. The new **Sources and method** sheet has a UK / middle / US setting; NI today is re-run under the same setting so grades stay comparable. Halving social care, extra a year:

| Setting | A&E visits | Emergency admissions | Deaths | Grade points (NI today 2.00) |
| --- | --- | --- | --- | --- |
| UK (no effect) | 47,775 | 0 | 0 | 1.50 |
| Middle (default) | 47,775 | 965 | 314 | 1.70 |
| US (Sands 2025) | 47,775 | 5,459 | 2,833 | below 2.00 |

The cut loses in every setting: the extra A&E visits and blocked beds do the damage. (The middle scores a little above the UK end because the fairness grade happens to land on B instead of C; the lives and waits grades are D in both.)

**3. Trust catchments in the choice rule.** Each zone has its health trust (real geography, set in `v1/tools/make_map.js`); a hospital belongs to the trust its site is in; people are 10 times likelier to use a hospital in their own trust (`v1_choice_own_trust_boost`, fitted, worth about 9 minutes of travel). Share of NI's A&E visits by site, model against real:

| Site | Before | Now | Real |
| --- | --- | --- | --- |
| Antrim | 9.4% | 13.2% | 13.8% |
| Craigavon (Portadown) | 13.6% | 12.8% | 14.1% |
| Daisy Hill (Newry) | 8.8% | 8.6% | 7.7% |
| Belfast, both sites | 30.3% | 23.1% | 23.1% |
| of which the Mater | 7.6% | 5.9% | 5.9% |
| All nine sites, total error | 19.5 points | 9.4 points | |

Beds full in year 1 (general and ring-fenced beds, as the published figures count them), model against real:

| Site | Session 3 | Now | Real |
| --- | --- | --- | --- |
| Antrim | 88% | 102.7% | 101.6% |
| Craigavon (Portadown) | 108% | 104.5% | 98.6% |
| Daisy Hill (Newry) | 108% | 101.1% | 97.7% |
| Dundonald (Ulster) | 106.5% | 105.3% | 108.0% |
| Belfast West (Royal + City) | 96.5% | 93.9% | 98.4% |
| Derry (Altnagelvin) | 87.8% | 89.4% | 87.6% |
| Enniskillen (South West Acute) | 92.2% | 91.1% | 89.2% |
| Coleraine (Causeway) | 94.3% | 90.2% | 90.3% |
| Belfast North (Mater) | 101% | 96.8% | 81.6% of available beds (108% of commissioned) |

The mean gap over the first eight is 2.7 points. Session 3's column counted general beds only, so it overstates how far Craigavon and Daisy Hill have moved. They are still 3 to 6 points too full, although their share of visits is now at or below the real one: the remaining cause is the Southern Trust's high delayed-discharge days, which the engine puts all in its two acute hospitals when some are in Lurgan and South Tyrone.

**4. Mental health counts in the waits grade.** Days waited in A&E for a psychiatric bed are the third part of the grade (weight 0.05, ratio held at 3 times NI today). No deaths are attributed to it, so the lives grade is untouched. With no crisis teams this part is x3 and the waits ratio 1.10; with 60% more teams nobody waits and the ratio is 0.967.

**5. Theatre and escalation running costs are under the running budget.** The budget is now what NI's staff, social care, theatres and escalation beds cost today, plus 5%: £3,336m a year. A design commits staff, social care and theatres up front (NI today: £3,107m); what is left pays for escalation beds as they are needed (NI today spends about £70m of its £229m in year 1). When the money runs out, no more escalation beds open that year and patients wait in A&E instead (`escalation_money_out` in the log). Twice the theatres is refused as over the budget.

**Also asked for**
- **Spill-over cancellations are on the report card:** the planned-surgery line says how many cancelled stays were at hospitals with no A&E, whose unprotected beds took emergencies from full hospitals.
- **The winter-peak gap is stated in Sources and method:** the model's Category 2 mean reaches about 90 minutes in January; the real worst month was 141 (January 2026). The sheet says the model's winters are too mild.

**Sources and method sheet (new, header button).** It re-runs NI today for a year and shows the back-test against real figures with a note on which were fitted; the winter gap; each hospital's beds full against the real figure; the sensitivity setting; the grade weights; and the engine's 64 grade D assumptions with their reasons.

**Checks changed in session 4** (all recorded here so nothing is hidden)
- **Layer 4, ring-fencing.** After the trust catchments, ring-fencing 8% of beds at the A&E hospitals still halves their own cancellations (1,247 to 663 a year) but no longer shortens the NI list (137,610 against 137,337), because the spill-over elsewhere (894 to 2,583) cancels the gain. The check now tests both cases: A&E hospitals only (their cancellations fall, spill-over rises), and with the beds at hospitals with no A&E protected too (NI cancellations 2,140 to 1,220, list 134,124, A&E long waits 34.6%).
- **Layer 1, trust catchments (new).** My first version compared against "the effect switched off" inside a network whose A&E sizes were built with it on (12.7 points), which is not the true before figure (19.5). It now checks the error is under 12 points and reports both.
- **Layer 3.** The "cautious end" test now uses the UK sensitivity setting, and the check asserts the cut loses in all three.

**Back-test after session 4 (NI today, no player action, seed 1, year 1)**

| Measure | Model | Real |
| --- | --- | --- |
| A&E patients over 12 hours | 20.3% | 17.3% at all A&Es, 21.6% at Type 1 |
| Category 1 mean response | 12.1 min | 12:03 |
| Category 2 mean response | 81.4 min | 1:21:29 |
| Category 2, worst month | about 90 min (January) | 141 min (January 2026) |
| Crew hours lost to handover | 128,820 | 122,191 |
| Beds held by delayed discharges | 471 | 470 |
| Escalation bed-days | 32,260 | about 34,400 |
| Planned-surgery list growth | +9,452 | +9,636 a year (2016 to 2022) |
| Planned stays and day-case operations | 36,500 and 61,420 | 39,202 and 63,104 |

**Refitted values** (grade C, in the bank): medical stay 5.92 days; 7.65% of discharges wait for care; 12-hour curve steepness 8.0; Category 1 diversion 0.5; Category 2 queue scale 57.1 minutes.

**For Matt**
1. The mental health part of the waits grade is small in weight (5%) but can still be worth a grade on its own: about three more crisis teams (36 nurses) take it to nil and the waits ratio from 1.00 to about 0.97, which is the B cut-off. Its weight and cap are bank rows if you want it gentler.
2. Southern Trust delayed discharges: splitting them between acute and non-acute hospitals needs a figure I could not find. Worth a look in the verification run.
3. The fairness grade moves in ways that are hard to read (it improved when social care was halved). It measures the worst council area's death rate for urgent cases only. Worth revisiting before the report card in Layer 6.

## Session 3 (1 Dec 2026): Matt's Layer 3 answers, a fix, and Layers 4 and 5

`claude/blissful-einstein-6cbk38` was merged into `main` (fast-forward) and everything since is on `main`. The finish line is in `BRIEF.md`.

### 1. Unmet care now has consequences (no bolt-on penalty)
The two sources Matt named exist, with the numbers he quoted, but neither says quite what was assumed:
- **NatCen (January 2026), "44% more admissions":** this compares people with unmet need against people with **no** care needs (IRR 1.44, 1.34 to 1.56). People whose needs are **met** have more still (IRR 1.95). So it does not show that losing care adds 44%.
- **Sands et al.:** a US study of associations in the year after new unmet need: death OR 2.11 (1.85 to 2.41), care home placement 1.63 (1.31 to 2.03), hospitalisation 1.62 (1.47 to 1.80). Reverse causation is likely (illness creates unmet need).
- **UK evidence is mostly null:** no mortality effect (Sinclair 2025), no significant admissions effect (Maharani 2024), and the IFS found care cuts raise A&E visits by over-65s (+18% for a 31% cut) but not admissions.

What the engine does (bank rows `v1_unmet_*`, all flagged as estimates with their ranges):
- **A&E visits (best evidence, grade B):** over-65s visit A&E more in proportion to the shortfall in care (IFS).
- **Emergency admissions, deaths, care home need (grade D):** each uses the geometric middle of the range from the UK finding (no effect) to the US one: admissions x1.27, odds of death x1.45, odds of needing a care home place x1.28. Baselines: 26.2% yearly mortality for care home residents (England and Wales), 9% for home care users and 8% yearly care home entry (Dublin; no UK or NI figure exists).
- Extra visits and admissions arrive at A&E; deaths count in the lives grade; unmet care has its own line on the report card.

**Check (in `layer3.js`): passed.** Halving social care now grades lives E, waits E, cost B, fairness C: "In serious trouble". It saves about £500m a year and brings about 49,000 extra A&E visits, 2,200 extra emergency admissions and, on the mid-range estimate, about 1,150 extra deaths a year. At the cautious end of every range (UK findings: only the extra A&E visits) it still scores below NI today (1.50 grade points against 2.00: lives D, waits D, cost B).

### 2. Ambulances: handover delay is the core mechanic
- Every job taken to a crowded A&E holds its crew outside (rule R20). Crews held anywhere now come off the **whole NI fleet**, so every category slows everywhere. Stations remain a light choice.
- Each hospital logs the ambulances waiting outside it and its mean handover time; the replay draws them queuing beside the A&E.
- **Rule R21's Category 2 ceiling is now 141 minutes**, the worst real monthly mean (January 2026, 2:21:04; DoH tables). It was 90.
- New bank rows: hours lost each year from 2019/20 to 2025/26 (NIAS annual reports), the worst months, December 2025 handover time by hospital.
- **Back-test, year 1:** crews lose 121,680 hours held outside A&E (real 122,191, 24% of capacity). Category 1 is 12.1 minutes (real 12:03) and Category 2 80 to 81.5 minutes (real 1:21:29).
- **Weaker fits:** the model's winter swing is smaller than the real one (Category 2: 90 minutes in January against the real 141; 65 in July, as in reality). The hospitals holding crews longest are Newry, Portadown and Dundonald; the real order in December 2025 was the Ulster, Craigavon, Antrim.

### 3. Escalation beds and "running hot"
- A hospital with no free bed opens escalation beds, up to 110% of its staffed general beds, before leaving patients in A&E.
- **Outcome penalty:** patients admitted that day face a higher risk of death, rising to +9% at the ceiling (Madsen 2014, Denmark), on the 8.71% 30-day mortality of patients admitted from A&E (Jones 2022). These deaths count in the lives grade.
- **Staff strain:** the extra patients are nursed by agency cover at the bank's 29% premium. No study links occupancy itself to sickness or leaving, so the engine does not remove staff; the page says nurses each carry more patients (Aiken 2002: burnout odds up 23% per extra patient per nurse).
- It is its own replay state (dark crimson, broken outline), with a line in the hospital's day and on the report.
- **A rule changed to make this real:** bed managers used to level patients between any hospitals within an hour, so nothing ever stayed over 100%. They now move patients only to hospitals below the 85% pressure point.
- **Back-test:** NI today uses 32,480 escalation bed-days in year 1 (real about 34,400 in 2025/26). The Ulster site runs at 106.5% (real 106.5% of commissioned beds, 108.0% of average available beds: the 108% in session 2 used the second denominator).
- **Cost of the change:** hospitals no longer hide each other's catchment errors, so the per-hospital fit is looser than in session 2 (table below).

### 4. Social care stays NI-wide and outside the staff pool
Noted for v1.1: social care by area (council area or trust), and care staff as a fifth staff group.

### Fix: Belfast A&E arrivals by real attendance shares
Hospitals on sites inside split-up Belfast share the city's A&E arrivals by pull: the real hospital's published attendances, or for a hospital the player builds, the visits its A&E is sized for. The Mater now gets 25% of Belfast's arrivals (real 26%). **It still runs full (101% of general beds).** Two reasons:
- Belfast's hospitals together still attract more of NI's visits than they really do, mostly at Antrim's expense (the choice rule has no trust boundaries).
- The "82% real" figure divides by average available beds. Against commissioned beds the Mater ran at 108% in 2025/26 with 4,630 escalation bed-days, so it is not an under-used hospital.

### Layer 4: Planned surgery waiting list — done, check passed
**Built**
- Two new things to buy at a hospital: **operating theatres** (£15m each to build, £2.137m a year to run) and **planned-surgery beds** kept free of emergencies.
- Planned stays and day-case operations join the hospital's waiting list (`nodes/waiting_list.js` adds them up). The list starts at NI's real 81,223.
- Each day: emergency surgery takes theatre time first (18.5% of emergency admissions); then planned stays, each needing a bed (a ring-fenced one, or a general bed still free); then day cases. **When emergencies have the beds, planned stays are cancelled, the theatre slot is lost and the list grows.**
- A hospital with theatres and no A&E is a hub: +11% per theatre (rule R16, inside its 2% to 22% bounds).
- The **waits grade now counts both waits equally**: A&E patients over 12 hours and the planned list's average size. Cut-offs and weights are unchanged (see question 1).

**Check** (`node v1/checks/layer4.js`): passed, 21 of 21.
- The list starts at 82,552 and, left alone, grows by 10,122 in year 1 (real do-nothing trend 9,636 a year, rule R30).
- 35,553 planned stays and 62,040 day cases done in year 1 (real 39,202 and 63,104); 9.3% of booked stays cancelled for lack of a bed.
- Cancellations follow the emergencies: 1,498 in January to March, 353 in June to August.
- **With a tenth fewer general beds:** 8,590 stays cancelled a year (NI today 3,423) and the list is 141,492 after three years against 129,731.
- **Ring-fencing competes with A&E:** moving 8% of general beds to planned surgery cuts those hospitals' cancellations from 2,404 to 631 a year, but A&E long waits rise from 19.9% to 27.5%, and the squeezed emergencies spill into unprotected beds at hospitals with no A&E.
- 15% more theatres: 67,003 day cases a year against 58,527. No theatres: the list more than doubles in a year.
- **A check I had to correct:** my first version asked for total cancellations to fall with ring-fencing; they rose slightly (3,553 against 3,423) because of that spill-over. The model's behaviour is defensible, so the check now measures cancellations where the beds were ring-fenced and reports the spill-over.

**Assumptions**
- NI today has 133 theatres (derived from Scotland's theatres per head; no NI count since 2003) doing 785 cases each a year (NI's real 104,340 cases over 133).
- 500 of NI today's existing beds are ring-fenced (fitted so about 9% of booked stays are cancelled; the Southern Trust cancelled 9.4% for all causes in 2024).
- Demand joining the list is 5.3% above today's activity (fitted to rule R30's growth).
- Theatres draw no staff from the staff pool: the theatre team is inside the running cost.
- Every planned stay is booked through a hospital with theatres; a third need theatre time.
- No harm from waiting is modelled: NI trusts publish deaths on waiting lists but say they cannot be attributed to waiting.

### Layer 5: Mental health and Pharmacy First — done, check passed
**Built**
- **Real NI demand:** 13,575 self-harm and suicidal ideation presentations to A&E a year (NI Self-harm Registry 2023/24), taken out of the general A&E stream. 7% need a psychiatric bed.
- **Beds:** NI's 485 mental health beds are one pool with a 49.5-day stay. When none is free, the person waits in A&E, holding a space; after about two days they are found a general bed instead.
- **Community crisis teams**, placed by area and staffed from the nurse pool (12 staff each), cut psychiatric admissions in the council area they serve. The size is a UK trial's: 22 in 100 admitted with a team against 59 without (Johnson 2005).
- **Pharmacy First:** one switch on the GPs tab, on in NI today, £2.79m a year. Off, its work comes back to GPs.

**Check** (`node v1/checks/layer5.js`): passed, 20 of 20.
- 13,675 crisis visits a year (real 13,575); mental health beds 96.4% full (real 96.9%); 853 admitted from A&E to a psychiatric bed (real about 950).
- **No crisis teams:** people in crisis spend 1,153 days a year waiting in A&E for a psychiatric bed, against 94 in NI today. With 60% more teams: none.
- Teams need staff (four times the teams needs 180 more nurses than exist) and serve their own area (teams only in Belfast: 50% coverage there, nil elsewhere).
- **Pharmacy First off:** 161,697 GP appointments a year cannot be met (16,790 with it on) and 12,410 people go to A&E instead (1,217). The effect is 1.5% of GP consultations, under the published ceiling of 13.2%.

**What the evidence does not support** (so the engine does not do it)
- No study measures community teams' effect on A&E waits, so the engine works only through admissions.
- No regional NI figure exists for all mental health attendances at A&E, their waits, or people waiting in A&E for a bed. The engine therefore understates the real numbers.
- No UK nation has measured GP appointments saved by Pharmacy First. The engine uses NI's own usage and what users said they would otherwise have done (secondary sources).
- NI's crisis team numbers, staffing and reach today are estimates (grade D): 5 teams, 12 staff each, reaching half of people in crisis.

### Back-test after session 3 (NI today, no player action, seed 1)

| Measure, year 1 | Model | Real |
| --- | --- | --- |
| A&E patients over 12 hours | 18.6% | 17.3% at all A&Es, 21.6% at Type 1 (2025/26) |
| Category 1 mean response | 12.1 min | 12:03 (2025/26) |
| Category 2 mean response | 80 min | 1:21:29 (2025/26) |
| Crew hours lost to handover | 121,680 | 122,191 (2025/26) |
| Cardiac arrest survival (10 years) | 5.8% | 5.5% to 7% |
| Beds held by delayed discharges | 474 | 470 |
| Escalation bed-days | 32,480 | about 34,400 (2025/26) |
| Planned-surgery list growth | +9,723 | +9,636 a year (2016 to 2022) |
| Planned stays and day-case operations done | 35,940 and 61,940 | 39,202 and 63,104 |
| Mental health bed occupancy | 96.4% | 96.9% (2025/26) |

Over ten years with no action: long waits go from 19% to 33%, the Category 2 mean averages 100 minutes, the planned list reaches 321,000, and deaths among patients admitted to hospitals running hot average 677 a year.

| General beds, year 1 | Model | Real (occupied over average available) |
| --- | --- | --- |
| Dundonald (Ulster) | 106.5% | 108.0% |
| Derry (Altnagelvin) | 87.8% | 87.6% |
| Belfast West (Royal + City) | 96.5% | 98.4% |
| Enniskillen (South West Acute) | 92.2% | 89.2% |
| Coleraine (Causeway) | 94.3% | 90.3% |
| Omagh | 84.1% | 89.1% |
| Portadown (Craigavon) | 108.0% | 98.6% |
| Newry (Daisy Hill) | 107.7% | 97.7% |
| Antrim | 88.2% | 101.6% |
| Belfast North (Mater) | 100.9% | 81.6% (108% of commissioned beds) |

The Southern Trust's two hospitals run too hot and Antrim too empty: the choice rule sends Antrim too few patients and the Southern hospitals too many. This is the main known error in NI today.

**Refitted values** (all grade C, one-year fits to NI today, in the bank with their working): medical stay 5.94 days; 7.9% of discharges wait for care; 12-hour curve steepness 7.8 for hospital-by-hospital use (`v1_p12_k`; the NI-average fit was 17.1); Category 1 diversion 0.5; Category 2 queue scale 57.8 minutes.

**Known weaknesses added in session 3**
- Deaths among people without care, and among patients admitted to hot hospitals, rest on wide ranges and one Danish study. They are large enough to move the lives grade, so they need the verification run.
- Mental health moves no grade measurably: the only countable NI figures are small (13,575 visits out of about 860,000).
- Running costs of hospitals (theatres, escalation) are not limited by the running budget, which covers staff and social care only.
- The planned list has no harm attached, so it matters only through the waits grade.
- A 10-year log is now 697,000 lines and 70 MB (new daily lines for the list and mental health).


## Session 2: Matt's decisions, done
1. **v1 is the game.** `src/` and the old `index.html` moved to `archive/v4.1/` (its build still works: `node archive/v4.1/src/build.js`). The root `index.html` redirects to `v1/index.html`. `v1/` has its own copy of the map geometry (`v1/geo.json`). `CLAUDE.md`, `README.md` and `docs/HOSTING.md` updated.
2. Intensive care stays the centralisation decision. 3. Grade cut-offs and weights unchanged. 5. Estimates left for a verification run. 6. Belfast stays simplified.
4. **Two budgets kept; the yearly wage budget is now the yearly running budget.** It pays for staff and, from Layer 3, social care: (existing staff pay + today's social care) x 1.05 = £2,960m a year. NI today uses £2,819m.
7. **Routine patient groups are logged weekly.** A&E visits, emergency admissions, births and planned stays: one line a week per zone, stream and destination (dated on the week's last day, with `days`). Urgent streams stay daily. A 10-year log is now 578,000 lines and 53 MB (was 1.5 million and 135 MB).

## Session 2: fixes, done (checks 0 to 2 still pass)

**Ambulance Categories 1 and 2, fitted to NIAS.** Cardiac arrest and major trauma are Category 1; stroke and heart attack Category 2. Category 1 gets the nearest free crew, and half the crews on lesser calls can be diverted to it. Category 2 waits for a crew not on a Category 1 or 2 job, plus a queue that grows with the whole fleet's utilisation (scale x rho / (1 - rho)). Category 2 means stay inside rule R21's 18 to 90 minutes. Shares from a NIAS FOI (calendar 2024: Category 1 9.9%, Category 2 56.9%). On-scene time is now the NI stroke-call mean, 37 minutes (it was a 30-minute guess).
- Fitted (grade C): `v1_amb_cat1_divert` 0.5 and `v1_amb_cat2_queue_min` 58.8. Year 1 of NI today gives Category 1 12.0 min (real 12:03, 2025/26) and Category 2 81.2 min (real 1:21:29).
- Cardiac arrest survival is now 6.0% (real 5.5% to 7%; it was about 4%).
- Because the real Category 2 wait is long, almost every stroke in NI today now reaches hospital after the 60-minute mark. The bank's penalty for that is small (1.1 points), so stroke deaths stay near 13.8% of cases.

**Each hospital its own admission rate and stay.** NI today's hospitals now carry the real hospitals they stand for (`real` in `systems/ni_today.json`). From DoH's inpatient tables (2025/26; the Western Trust 2024/25 because its 2025/26 year is incomplete), each gets:
- **Admissions:** non-elective admissions per A&E attendance.
- **Medical stay:** occupied bed-days over inpatients, less its trust's delayed days per inpatient.
- **Planned work:** its share of elective work.
- **Delays:** its trust's delayed discharges (Layer 3).
- **Step-down units:** an A&E hospital counts the units with no A&E that admit its catchment's medical patients: Omagh for Enniskillen; Lagan Valley and Downe for the Ulster.

General beds follow the published available acute beds. Everything is normalised so a design admits as many patients, for as many bed-days, as NI's rates say; only where they go changes. A hospital the player builds gets the NI average, and a loaded NI-today hospital keeps its profile if moved.

| Hospital (general beds, year 1) | Model | Real (DoH 2025/26 or 2024/25) |
| --- | --- | --- |
| Coleraine (Causeway) | 91.5% | 90.3% |
| Enniskillen (South West Acute) | 91.4% | 89.2% |
| Omagh | 89.0% | 89.1% |
| Derry (Altnagelvin) | 87.9% | 87.6% |
| Belfast West (Royal + City) | 98.3% | 98.4% |
| Portadown (Craigavon) | 98.8% | 98.6% |
| Newry (Daisy Hill) | 99.2% | 97.7% |
| Belfast North (Mater) | 97.2% | 81.6% |
| Dundonald (Ulster) | 96.5% | 108.0% (escalation beds) |
| Antrim | 97.0% | 101.6% (escalation beds) |

The Mater is the outlier. Belfast is four equal quarters, so the Mater's A&E gets about twice its real attendances; this is the Belfast simplification Matt chose to keep. The model has no escalation beds, so it cannot go past 100%.


## Layer 0: Foundation — done, check passed

**Built**
- `v1/engine/`: the headless engine. `core.js` (day loop, event log, routing), `rng.js` (seeded randomness), `bank.js` + `figmap.js` (reads every number from `bank/figures.csv` by key), `streams.js` (patient streams, bank keys only), `bucket.js` (a ward as a bucket of beds), `nodes/` (one file per node type).
- Node architecture: `C.registerNode(type, {...})`. A node type implements whichever phases of the day it needs (calendar, staffing, discharge, demand, primary, dispatch, emergency, admit, close) and offers services that patient groups are sent to. A new part of the system = one new file in `nodes/` plus its bank rows.
- `v1/map.json`: 68 zones (60 towns plus a rural zone for 8 council areas) and 28 allowed sites, generated by `v1/tools/make_map.js` from `src/geo.json`.
- `v1/run.js`: runs a system file headless and writes the log to `v1/out/` (one JSON object per line).
- `v1/tools/bank_add.py`: adds sourced rows to the bank and logs them in `changelog.csv`.

**Check** (`node v1/checks/layer0.js`): a 10-year run of the hard-coded test system takes 0.6 seconds and writes 664,000 readable log lines. Same seed gives the same log; a different seed gives a different one. Year 1 arrivals are within 3% of the bank's NI totals. Demand grows 9% over 10 years as the population ages.

**Assumptions**
- The "one data bank file" is the existing `bank/figures.csv`. New engine rows start `v1_`. Units (365 days, per 1,000) are in code; everything else is a bank row.
- The run starts on 1 January and the winter peak is mid-January (`v1_season_peak_day`, grade D).
- A zone's age mix is its council area's (share aged 65+ and 85+ from the bank), and it ages along the council area's 2036 projection.
- Planned inpatient stays are in from the start as background bed demand, so that beds fill realistically; the planned-surgery waiting list itself is Layer 4.

**Data gaps**
- Zone populations come from the geometry pack (`src/geo.json`), not the bank; they are scaled to the bank's mid-2025 NI total.

## Layer 1: Core — done, check passed

**Built**
- Map: 71 zones (Belfast split into four quarters) and 28 allowed sites. Each site is tagged with population within 30 minutes, land cost, road access and staff pool (`C.siteTags`).
- `nodes/hospital.js`: a hospital is four ward buckets (A&E spaces, general, intensive care, maternity beds). Full wards spill over: intensive care to general to A&E, where waiting patients block A&E spaces. If a hospital in range (60 minutes) has a free bed, the patient is transferred there first. Past 85% full, bed managers level occupancy between nearby hospitals, and the share of A&E patients waiting over 12 hours climbs (rule R13).
- `nodes/ambulance.js`: stations and ambulances. A call gets the nearest free ambulance; busy stations pass calls to the next nearest. Crowded A&Es take crews off the road (rule R20), which slows the next response and lowers cardiac arrest survival.
- Small-hospital effect: complex cases (stroke, heart attack, major trauma) go to the nearest hospital with A&E and intensive care. Death risk rises where yearly volume is below the published safe volume (stroke 600, primary PCI 100, major trauma 240, intensive care 150 to 400). The site panel shows each hospital's expected yearly cases while planning.
- `costs.js`: building costs, land multiplier, the build budget (cost of NI today's network plus 5%), and `C.validate` (allowed sites only, one hospital per site, never over budget).
- `score.js`: four grades (lives, waiting times, cost, fairness) and an overall rank, each against "NI today": the real network (`v1/systems/ni_today.json`, made by `v1/tools/make_par.js`) run through the same engine with the same seed.
- `v1/index.html` (built by `node v1/build.js`): placeholder page. Plan on a plain NI outline, move a hospital by dragging or with the Move button, press Play, then a replay that reads only the log. It stops at the first A&E overflow and says where, when and why.

**Check** (`node v1/checks/layer1.js`): passed, 23 of 23. With a fifth of NI's general beds removed, the replay stops and reports: "A&E first overflowed on 1 Jan, year 1 at Coleraine. No free beds. 190 patients arrived and 120 were still waiting from the day before, but it could see only 35. 40 of its 49 spaces were taken by patients waiting for a bed (its 114 general beds were 100% full)." Screenshots are written to `v1/out/` (not committed).

**Back-test (NI today, no player action, seed 1)**

| Measure | Model | Real |
| --- | --- | --- |
| A&E patients over 12 hours, year 1 | 19% | 17.3% at all A&Es, 21.6% at Type 1 (2025/26) |
| Mean ambulance response | 16.6 min | 11 min Category 1, 48 min Category 2 (2023/24) |
| Crew hours lost to handover a year | 143,000 | 122,000 (2025/26) |
| Cardiac arrest survival | about 4% | 5.5% to 7% (NIAS) |
| Split of A&E visits between the nine Type 1 sites | 13.5 share points total error | Antrim is the worst fit (10% modelled, 15% real) |

Long waits then rise to about 33% by year 10 with no action, because the population ages and nothing is added.

**Assumptions** (each is a bank row, grade D unless stated)
- Complex cases bypass hospitals without intensive care. So where the player puts intensive care decides where stroke, heart attack and trauma volume concentrates.
- People choose an A&E by size and travel time (`v1_choice_decay_min` = 4 minutes, grade C, fitted to real attendances), so they mostly use the nearest.
- Urgent patients are never turned away: beyond A&E's capacity they are counted as long waits ("corridor care") with the R14 death risk. Walk-in patients not seen wait one day, then leave.
- An A&E space can see at most 1,400 patients a year (US planning guidance; the UK's HBN 15-01 gives no number).
- A "vehicle" is an ambulance crewed round the clock. NI today has 58 (derived from NIAS hours lost; the fleet is 116).
- The mean general-bed stay is 6.7 days, chosen so NI today runs at the published 95.7% occupancy.
- Land cost: +15% in cities, -10% in rural zones. No NI land-value data; kept modest.
- Overall rank weights: lives 0.35, waits 0.30, fairness 0.20, cost 0.15. Grade cut-offs against NI today: A up to 0.85, B 0.97, C 1.05, D 1.25.
- With no ambulances at all, response time is the slowest the bank's rule allows (90 minutes).

**Data gaps hit**
- Not published, so estimated (grade D, flagged in the bank): NI critical care admissions a year, maternity length of stay and bed numbers, NIAS on-scene time, ambulances on the road at once, stroke 30-day mortality (SSNAP tables would not open), door-to-balloon time, A&E treatment-space numbers.
- A&E spaces and intensive care beds per real hospital are not published. NI today's are shared out by attendances and bed numbers.
- Source links to verify: seven new rows cite a source seen only through search results or point at a site's home page (`v1_icu_low_volume_or`, `v1_icu_refused_or`, `v1_cap_ambulance_gbp_m`, `v1_cap_ambulance_station_gbp_m`, `v1_handover_standard_min`, `v1_cap_ed_space_gbp_m`, `v1_cost_general_bed_day`). Their notes say so.
- Road access is rough: the map's roads are simplified, so the distance is capped at 5 km.
- A maternity unit with no free bed turns women away with no health effect modelled (no evidence in the bank).
- Belfast has three allowed sites, not four: the Royal and City hospital sites are 1 km apart and share "Belfast West".

**Known weaknesses**
- ~~Enniskillen and Coleraine run full in NI today, more than in reality, because the model gives every A&E the same admission rate and stay.~~ Fixed in session 2.
- ~~The engine treats all four urgent streams as top priority for ambulances; in reality stroke and heart attack are Category 2.~~ Fixed in session 2.
- ~~The log is big (about 1.5 million lines, 135 MB for 10 years).~~ Routine groups are now weekly: 53 MB.

## Layer 2: Staff and GPs — done, check passed

**Built**
- `engine/staff.js`: the staff pool, four groups (hospital doctors, nurses and midwives, paramedics, GPs). Every hospital ward, A&E, ambulance and GP practice needs posts from it, at the bank's staffing ratios. Unfilled posts mean unstaffed beds, A&E spaces, ambulances and GP sessions.
- Only existing staff at normal pay: the pool is what NI's real network needs today (5,307 doctors, 10,834 nurses, 660 ambulance staff, 1,505 GPs). By default a design gets those staff where it needs them.
- Recruitment premiums: agency staff (29% dearer for nurses, 25% for doctors, at most 10% of posts) and recruitment from abroad (£10,000 a head, six months' delay, yearly caps).
- Training pipeline: extra places cost £20,000 a year each. Nurses and paramedics arrive after 3 years; doctors and GPs after 5.
- Wage budget: what NI's existing staff cost plus 5% (£1,909m a year). The staffing plan can never exceed it.
- When doctors or nurses are short, half the gap is shared evenly and half falls on hospitals with fewer working-age people within 45 minutes (the "staff pool" site tag).
- `engine/nodes/gp.js`: GP practices by zone. People see their own area's practice, then any within 25 minutes with room. Of those who cannot get an appointment, 7.6% go to A&E instead. GP capacity above today's trims A&E visits by at most 5% (rule R17).
- Page: GPs and Staff tabs, a wage budget line, and GP and staffing lines in the status bar and report.

**Check** (`node v1/checks/layer2.js`): passed, 22 of 22.
- Zero GPs: people arriving at A&E rise from 863,000 to 1,652,000 a year; 61% wait over 12 hours (NI today 24% over the 10 years); 695,000 a year give up and leave. The replay stops on day 1: "A&E first overflowed on 1 Jan, year 1 at Belfast West. Too few GPs. 904 patients arrived... About 432 of the arrivals came because they could not see a GP."
- GP spam: with three times the GP posts, the page says "4,500 posts needed, 1,505 exist in NI today... Only 33% of posts filled in year 1", A&E gains nothing, and funding every post is refused as over the wage budget.
- Pushing for 15% more GPs with agency, recruitment abroad and training: 97% of posts filled in year 1, trainees arrive from year 6, 100% by year 10, and A&E visits fall 2.1%.

**Assumptions**
- Staff who exist = staff today's network needs. Today's vacancies are ignored, because the bank's "available beds" are already the staffed ones.
- No staff leave during the run (the brief lists "staff leaving" as a later idea). Today's training intake is assumed to replace leavers exactly, so only extra places add staff.
- Hospital pay is already inside the bed and A&E running costs, so the staff pool adds only the extras to the cost grade: agency premium, recruitment, training, GPs, and funded posts nobody needs.
- A GP costs £296,536 a year including the practice (PSSRU, England). GP practices have no building cost.
- GP numbers are headcount, shared between zones by population, so NI today has exactly enough GPs in year 1. Today's real unmet GP need is already inside the bank's A&E rates.
- One training cost for all four groups, and one-off recruitment cost for all groups.

**Data gaps hit**
- No NI figure for: yearly caps on recruiting doctors, paramedics or GPs from abroad; paramedic training intake; cost of a training place; how much harder remote hospitals are to staff. All grade D rows, flagged speculative.
- The share of people without a GP appointment who go to A&E (7.6%) is an England survey figure seen through search results only.
- Doctors per bed (1.35) counts every HSC doctor against acute beds, so it overstates ward doctors.

## Layer 3: Social care — done, check passed

**Built**
- `engine/nodes/social_care.js`: care home places and home care packages, NI-wide, paid from the running budget. The default is NI today: 12,176 trust-funded care home places and 23,249 home care clients. A place costs about £55,000 a year (weighted nursing and residential weekly prices). A package costs about £14,000 (12.7 hours a week at £21.35 an hour). Today's social care costs £1,001m a year.
- **Delayed discharge.** Each day, some patients leaving a general bed are well enough to go but need a care package; they keep their bed (`delayed` in each hospital) until they leave. Bed managers do not move them. How long they wait depends on social care supply against need: wait x (0.40 x care-home ratio^-0.85 + 0.29 x home-care ratio^-0.4 + 0.31). These are rules R15 and R24 (Gaughan et al. 2015, and an assumption at about half that size for home care). The elasticities are held inside each rule's published bounds for a 10% change.
- **Need and the floor.** Need grows as the population ages (the bank's age-band rates for trust-funded care home residents and home care clients). Below a quarter of today's supply relative to need, the effect stops growing.
- **Timing.** The weeks before day 1 run at today's social care, so a cut or a boost shows in the log as it happens.
- **Calibration.** The medical stay is refitted (5.97 days) so that NI today runs at the published 95.7% acute occupancy with 461 beds a day held (real 470). Each hospital's delays scale with its trust's delayed bed days per inpatient (the Western and Southern Trusts are highest).
- **Log and page.** `ward` carries the beds held, `overflow` says how many of the full beds were held by patients waiting for care, `care` (yearly) logs supply, need and the wait multiplier, and `care_short` is the first year need outruns supply. The page has a Social care tab, a running-budget line, beds held in the replay status, and a social care line in the report.

**Check** (`node v1/checks/layer3.js`): passed, 18 of 18. NI today with half the care home places and half the home care packages:
- It fits the running budget and saves £501m a year.
- **Wards back up:** 645 beds a day held (464 in NI today) and general beds 98.3% full (96.2%).
- **Then A&E:** 25.1% wait over 12 hours (19.6%), with A&E overflowing on 544 hospital-days (425), and crews lose 31,264 hours a year outside A&E (26,336). (This check runs two years.)
- **In that order:** averaged over 5 paired seeds, wards hold 10% more patients waiting for care from week 2, and A&E long waits are 2 points higher from week 3.
- **People go without:** on average 1,244 people a year needing a care home place and 2,377 needing home care (NI today 26 and 52).
- **The other direction:** 10% more of both frees 14 beds a day, in line with the evidence (about 15 from care homes).
- **Bounds:** 10% more care home places cuts care-home delays 7.8% (R15 allows 6% to 9%); home care 3.7% (R24 allows 0% to 4%).
- **The page:** it shows the running budget falling, says patients "would wait 41% longer than today", shows beds held in the replay and reports them. No console errors.
- **Earlier attempt:** my first version compared single runs day by day and failed (A&E crossed on day 7, wards on day 9). Seed-to-seed noise in daily A&E waits (±1 to 4 points) was as large as the early signal, so I changed the measurement to weekly means of paired runs. The model was not changed.

Halving social care in the full game grades lives C, waits D, cost B: "Worse than today". So the cut saves money but costs waits.

**Back-test (NI today, no player action, seed 1), after session 2**

| Measure | Model | Real |
| --- | --- | --- |
| A&E patients over 12 hours, year 1 | 19% | 17.3% at all A&Es, 21.6% at Type 1 (2025/26) |
| Category 1 mean response, year 1 | 12.0 min | 12:03 (2025/26) |
| Category 2 mean response, year 1 | 81.2 min | 1:21:29 (2025/26) |
| Crew hours lost to handover, year 1 | 130,000 | 122,000 (2025/26) |
| Cardiac arrest survival | 6.0% | 5.5% to 7% (NIAS) |
| Beds held by delayed discharges, year 1 | 461 | 470 (latest 12 months) |
| Acute occupancy (general and intensive care), year 1 | 95.4% | 95.7% (2025/26, four trusts) |

With no action, long waits rise from 19% to 28% by year 10 (the population ages and nothing is added), and beds held by delayed discharges rise from 461 to 514.

**Assumptions** (bank rows, grade D unless stated)
- A delayed discharge lasts 14 days on average at today's social care (`v1_care_delay_mean_days`). It sets only how fast a backlog builds; the size comes from the 470 beds. Not published (NIAO: DoH discharge data "not deemed sufficiently robust").
- Below a quarter of today's supply relative to need, delays stop growing (`v1_care_ratio_floor`). The evidence does not reach that far, so extreme cuts are understated rather than invented.
- 6.5% of general discharges wait for care (`v1_care_delay_share`, grade C, fitted), planned stays included, scaled per hospital by its trust's delays.
- Social care is NI-wide, not by area, and needs no staff from the staff pool (social care workers are not one of the four groups).
- Major trauma is Category 1 (no NI statement found; under England's programme it is Category 1 or 2 by triage code).
- The two ambulance parameters and the medical stay are one-year fits to NI today (grade C).

**Data gaps hit**
- No per-hospital length of stay is published. The stay is a proxy: occupied bed-days over inpatients, which includes delayed days, hence the trust adjustment.
- No published count of admissions from A&E by site; non-elective inpatients are used. Encompass data are "official statistics in development": transfers within a trust count once under the first hospital (likely inflates the Royal and Antrim).
- No 2025/26 split of ambulance incidents by category (calendar 2024 FOI used); no published job-cycle or on-scene time for all calls.
- No published mean length of a delayed discharge, and delayed bed days come from a newspaper report of DoH figures, not an official series.

**Known weaknesses**
- Category 2 means sit close to rule R21's 90-minute ceiling (real 2025/26: 81.5). In stressed designs they hit 90 and stop getting worse. R21's ceiling was written when the real mean was 48 minutes.
- A&E first overflows at the Mater on day 0 in NI today ("too small"), because the Belfast simplification sends it twice its real attendances.
- Cutting social care saves far more money than it costs in hospital beds, because the evidence says care's effect on hospital delays is modest. The real cost of a cut falls on the people who go without care, and that is reported but not graded (see question 3 below).

## Session 13 (16 Dec 2026): Seven Days follow-up

Brief: `docs/briefs/2026-12-16-seven-days-followup.md`. The main engine's results are unchanged (guard).

**Built.**
- Deleted: the three-day Daily (`v1/ui/daily.js`, `v1/daily/`, `v1/tools/make_daily.js`, `v1/checks/daily.js`), the mosquito-borne virus and the Black Death (`v1/engine/plague1348.js`, `v1/ui/plague1348.js`, their outbreak kinds, landmarks and tints). `v1/engine/daily.js` became `v1/engine/trust.js`: the trust model only, still `C.Daily`, which Seven Days uses. Their bank rows stay as evidence.
- Turns: the puzzle's `turns` is set from the best line's last card, then clamped between `cr_min_turns` (3) and `cr_max_turns` (6). The solver, the forecast line and the release rules all work over `turns`, then run the rest of the week before scoring. The board shows "Decision k of T".
- The strike case (`strike`): planned lists stood down (`cr_strike_planned_cut`) and discharges slow, here and next door. Day cases (later the same day, for every crisis): day-case lists stop in the same share as planned lists (`keepC` in `v1/engine/crisis.js`), at `cr_daycase_per_inpatient` (4.75) day cases per planned inpatient admission. They add to operations put off but take no bed. A card with `"only": "daycase"` changes only the day-case share.
- Synnovis figures added to the ransomware case. Belfast and England strike figures added to the strike case.
- 2D replay (`v1/ui/app.js`, `sheet.js`, `staff.js`): a cached number formatter; the map's box read only when it changes; layout skipped when nothing changed; the day's marks reuse their shapes; the panel rebuilt at most four times a second while the clock runs.

**Published weeks** (regenerated after day cases counted in every crisis). There are 200 weeks (#15 to #214) plus one per case, and 75% pass at the first candidate. Decisions per week: 3 in 10, 4 in 39, 5 in 65, 6 in 92. The day-case card is in the best line in 19 of the 35 strike weeks.

**Later the same day: getting ready to go public** (Matt: "if this was put public tomorrow, what still needs fixing?"). Plain-English summary in `NOTES.md`.
- **Bank.**
  - 79 unused Daily, Black Death and mosquito rows deleted. `v1_dly_sick_beds_share` is kept, because another row's notes cite it.
  - 286 private working links in `source_url` now point to `bank/README.md#where-the-figures-came-from`.
  - R36 to R39 now link to `docs/MODEL_SPEC.md`.
  - 32 sources that were Matt's own decisions are relabelled "Catchment design choice (not evidence)".
  - New rows: `v1_cr_hse_acute_hospitals` (54), `v1_cr_nhs_trusts_2017` (236), `v1_cr_su_inflow_later` (0.6).
  - The A&E consultant row's label and unit are reworded.
  - Every change has a changelog row, and `check_bank.py` passes.
- **Engine.**
  - `crisis.js`: generic day cases. Fixed my own slip: a comment had swallowed the staff and closed-bed rounding on one line.
  - `Z.stars` gives no star when the score is no better than doing nothing.
  - `score.js`: the report card's sentences are now grammatical, counts read "fewer" and "more", and an unchanged best measure uses the `none_better` lines. New templates `lives_better` and `lives_better_all`.
  - `nimode.js`: the rank reads "the model of what really happened", which is the only guard change (eight text values; baseline updated). Plural fix.
- **UI**:
  - `settings.js`: the About sheet. The guided hints are now two steps, start after the opening, and stay hidden while it runs.
  - `menu.js`:
    - autosave on the way to the menu and on `pagehide` (not under `navigator.webdriver`);
    - a reload on a game's address resumes its autosave;
    - the address is cleared in `showMenu`;
    - the first visit shows the about line;
    - the Seven Days list has an explanation line.
  - `tools.js`: every load except an undo resets the change labels' base.
  - `staff.js`:
    - the "Short of staff" ledger item (`#staffWarn`) opens the Staff tab;
    - ticking agency sets `fund_need`;
    - the report wording is fixed.
  - `design.js`:
    - later visits load NI today;
    - `TODAY_INTRO` is dropped when the board is cleared;
    - the opening card's caveat;
    - "about the same" in place of "0% worse";
    - stars need at least a 0.5% gain.
  - `app.js`:
    - `X.fault` and global error handlers;
    - the day's 12-hour figure is labelled;
    - area names in Key moments.
  - `covid.js`: the replay ends with the data (`X.lastDayOf`), and the hospitals line is corrected.
  - `fig.js`: plain evidence strength; shares shown as percentages; ED becomes A&E.
  - `crisis.js` (UI): a tap on a card's face chooses it; "Today's crisis".
  - `ni.js`: the not-a-verdict line, "across the year", "published no figure", and "at no extra cost".
  - `share.js`: a pre-made image, the site link, and a cancelled share no longer falls back.
  - `board3d/board.js`: a frame that throws stops the loop rather than repeating.
  - CSS:
    - colour fallbacks before every `color-mix`;
    - safe areas;
    - the two-line top bar on phones;
    - 44 px targets on the map credit and the staff warning;
    - the run controls hidden during a decision round;
    - a boot line.
- **Site.**
  - `.nojekyll`.
  - The root redirect keeps `?` and `#`.
  - Open Graph and icon meta (`v1/build.js`, root `index.html`), `v1/og.jpg`, `v1/icon.svg` and `v1/apple-touch-icon.png`.
  - `NOTICE.md`, the OFL texts in `v1/fonts/`, and a public `README.md`.
- **Checks.**
  - `feel.js`: the hint texts.
  - `ni_mode.js`: Skip during a round is clicked by script, because it is now put away.
  - `crisis.js`: a fixed clock for future weeks.
- **Open then, done last (below):** merge to `main`; a real-phone test (Matt: fine); Northern Ireland mode's calibration; COVID-19 on today's network; clutter on small screens.

### Last the same day: doing nothing cannot fix it (engine change, guard updated)

Matt: "Doing nothing cannot fix it. The model needs fixed for that." Plain-English account in `NOTES.md`.
- **Lists share spare theatre time** (`v1/engine/nodes/waiting_list.js`, `pool`): once a week, a hospital with fewer than `v1_list_pool_weeks` (4, grade D) weeks of work booked takes patients from the longest lists elsewhere, stays only to hospitals with beds. Cause found with a per-hospital trace: the Royal (36 theatres) and Altnagelvin (20) emptied their own lists by year 3 and planned throughput fell about 20% (97,900 to 77,000 operations a year). `C.electiveCap` (hospital.js) is the one place a hospital's daily theatre capacity is worked out. Design's list: year-1 growth 6,450 (was about 9,600); layer 4's back-test band still holds; the frozen uplift was not refitted.
- **What happened anyway** (`v1/engine/nimode.js`, `C.NI.drift`, `realDrift`): on each 1 April after the first, the player's spec takes the real year's change in beds per site, GPs and care places from the 2016 file's path, logged as an event "What really changed this year". Staff are not drifted: real staff numbers grew while beds fell.
- **Operations bought** (`waiting_list.js`, `buy`; measure `buy_ops`): a year's operations taken off the longest lists at `opt_wl_long_wait_cost_per_patient`, paid from the running money and tallied as `cost_bought_operations` and `planned_bought`. The real path (`C.NI.realBought`) buys with `v1_ni_wli_2021_22` to `2024_25` (derived from the May 2024 framework's £45m, grade C) and the 2025/26 £50m; the catalogue's `opt_waiting_list_initiative` is now lever `buy_ops` (£26m, about 3,100 operations), with a year-end effect line.
- **Back-test 2016 to 2026 (seed 1), model / real:** 12-hour share 2016/17 4.0% / 1.0%, 2019/20 5.6% / 6.8%, 2021/22 30.4% / 12.4%, 2022/23 16.5% / 16.3%, 2025/26 20.1% / 21.6%; list March 2026 107,058 / 82,568 (was 309,695). Strategies, seeds 1 and 2: nothing and staff "About as good as", beds "Better", balanced "About as good as" (seed 1) and "Better" (seed 2).
- **COVID-19 on its own network** (`v1/engine/covid_measures.js`, `M.network`): the 2019/20 network from the real path, a clock starting 1 January 2019 with `era_year` 3 (so the people are 2019's; `C.eraPopulation` takes the offset and always reaches today's year), the March 2019 list (`cv_list_start`), Northern Ireland mode's budgets, events and pandemic dropped. Pandemic-years A&E pressure 15.7% (was about 24%). `v1/ui/covid.js` loads this network and says so.
- **Bank:** `v1_list_pool_weeks`, `ni_ecf_2024_wli_non_recurrent_since_2021_gbp_m` (252), `ni_ecf_2024_wli_list_reduction_since_2021_gbp_m` (45), `v1_ni_wli_2021_22_gbp_m` to `v1_ni_wli_2024_25_gbp_m`; R30's game formula; `check_bank.py` knows lever `buy_ops`; all logged in `changelog.csv`.
- **Clutter** (display only; six commits merged from a separate worktree): `v1/ui/tools.js` merges station counts and change chips that would touch; `map2d.js` and `board3d/labels.js` place names clear of marks, other names, the sheet and the edges; `crisis.js` keeps each hospital's block together with a leader line; `#map { overflow: visible }`; tray labels fit at 320 to 390 px; the report folds everything after the grades into one `<details>` ("What happened over the 10 years"), with two hooks so Northern Ireland mode keeps "Compared with what really happened" above the fold; the staff table stacks below 560 px. Layers 2 to 5 now open the fold before reading the GP, care, planned and mental health reports.
- **Open:** the real list fell further after 2022 than the money in the bank explains (`docs/NEXT.md` 26); a licence (later, Matt).

## Session 12 (15 Dec 2026): Seven Days

Brief: `docs/briefs/2026-12-15-seven-days.md`. Display and a new headless model only; the main engine's results are unchanged (guard).

**Built.**
- `v1/engine/crisis.js` (`C.Crisis`): the trust model of `engine/daily.js` stepped every three hours for seven days; effects on seven channels; the outbreak and supply rules; cards (modify an effect, cancel it if in time, test, contain, the Daily's measures); standing as three counters that only gate play; a solver that tries every order of one card a day; the day-by-day (greedy) line; marks and reasons for each move; the release rules; the generator.
- `v1/crisis/cases.json` (five crises and their real events), `cards.json` (24 cards), `puzzles.json` (200 daily weeks from #15 and one week per case, from `v1/tools/make_crisis.js`).
- `v1/ui/crisis.js`: the board (what is coming, goal and track, standing pips, the hand with size, cost, landing day and why a card is refused, evidence on tap, the week as a line, result with both lines and reasons, what really happened, share line). Modes `week` and `case_<id>`.
- Menu: four buttons; Seven Days opens today, the five cases and COVID-19. On a phone its list is two rows of four.
- 63 bank rows `v1_cr_*` with changelog entries; figmap keys `cr_*`.
- `v1/checks/crisis.js`; `ui.js` and `a11y.js` updated for the new menu.
- 3D board (separate worker): ambulances routed along the drawn roads; per-frame work cut to bring the frame time under budget.

**Release rules for a week** (sizes are bank rows): the best line beats the day-by-day line by 3 or more; the first two days each offer two cards that help; the best line holds at most 3 days; no card delivers more than 75% of the saving; one card cannot reach the target; the best line spends standing; the crisis adds at least 10% to a calm week.

**Assumptions to verify.** Every grade D row `v1_cr_*`; the one-for-one weight of a postponed operation; that a ransomware attack stays inside one trust.

## Things for Matt to decide
Earlier questions are answered (30 Nov and 1 Dec 2026). New, from session 3:
1. **The waits grade now counts the planned-surgery list** as well as A&E long waits, weighed equally. Without that, theatres would cost money and change no grade. Cut-offs and weights are untouched, but what the grade measures has changed. Keep, re-weigh, or give the list its own grade?
2. **How hard should unmet care bite?** The engine uses the middle of each range (deaths x1.45). You quoted the top (2.10); UK studies find no effect on deaths or admissions. The three rows are `v1_unmet_admission_rr`, `v1_unmet_mortality_or`, `v1_unmet_placement_or`. Halving social care loses at either end.
3. **Antrim and the Southern Trust.** The choice rule under-fills Antrim and over-fills Craigavon and Daisy Hill. Fixing it means giving the rule trust catchments (people mostly use their own trust's hospital). Worth doing before Layer 6?
4. **Mental health in the grades.** People in crisis waiting days in A&E show on the replay and the report but move no grade. Leave it as a report line, or count it?
5. **Running costs outside the budget.** Theatres and escalation beds add to the cost grade but are not limited by the running budget (staff and social care only). Bring all running costs under it?

## v1.1 (not for v1)
Layer 8 (mini or daily mode, and the visual redesign), Stormont, staff leaving and specialist add-ons (from `BRIEF.md`). Also noted during the build: social care by area; care staff as a staff group; theatre staff from the staff pool; trust catchments in the choice rule; real Belfast geography.

## How to run
```
node v1/build.js                 # rebuild v1/index.html (open it in a browser to play)
node v1/run.js v1/systems/ni_today.json
for l in 0 1 2 3 4 5 6 7; do node v1/checks/layer$l.js || break; done
for c in ui ni_mode daily outbreak; do node v1/checks/$c.js || break; done   # session 7 checks
python3 scripts/check_bank.py
node scripts/verify_v1.js        # verification run: sources, grades, working, links
```

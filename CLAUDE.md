# Catchment — project guide for Claude Code

Catchment is an educational browser game: the player rebuilds or reforms Northern Ireland's health system on a real NI map. It teaches how the system really works, and it has to be fun, good-looking and defensible all at once. Ward Round (a single-hospital version) is parked. Don't touch it unless asked.

Owner: Matt. Use British English throughout (code comments, UI text, commit messages).

## Golden rules
1. **The data bank is the single source of truth.** The game reads every figure from `bank/`; `v1/engine/figmap.js` only says which bank row each game number uses. No hard-coded numbers in game code. Research updates only the data files, never the logic.
2. **Assumptions follow from the data.** Rough figures are fine, but every effect must trace back to a data entry.
3. **Defensible over fun.** Never change an accurate figure to make the game more fun.
4. **Politically neutral.** Show trade-offs and evidence, never a verdict on a real hospital, trust or party. COVID-19 is in scope (Matt's decision, 29 Nov 2026) as the flagship Outbreak scenario. Handle it, and every real outbreak, with respect: use real NI data with sources; never name politicians, clinicians or patients; quote UK COVID Inquiry findings as the Inquiry's own; never treat deaths as points (no counters, sounds or jokes); open with one short factual line, with no dedication (Matt's decision, 3 Dec 2026); and never say a real hospital or its staff failed.
5. **Keep it cheap to maintain.** Plain HTML/CSS/JS, no heavy build step or paid services. Matt should be able to make small changes later on a standard Pro plan.
6. **Scope discipline.** Fix and finish the core loop before adding modes or features. Matt playtests himself, so don't build persona playtest panels.

## Repo layout
- `bank/`: **the master data bank** (run 1, 27 Nov 2026), and the long-term single source of truth. `figures.csv` (~3,200 sourced figures, incl. the 2016 baseline for Reform mode and real events 2016–2026), `rules.csv` (R01–R38 with min/max effect bounds, tiers, `status` and `game_formula`), `ni_options.csv` (the catalogue of real options Northern Ireland mode offers, each with its source), `changelog.csv` (log every value change here), `README.md` (plain-English guide and mechanic → rule map).
- `docs/FEATURES.md`: **every feature Matt is planning or considering**, with status. Only build an item from it when Matt asks for it by name; then move it into the fix list below. New ideas Matt raises go there, not straight into the fix list.
- `docs/briefs/`: Matt's briefs for each build run, as given.
- `docs/MODEL_SPEC.md`: the model spec for tiers 1–2 (mechanics, rule ids, weekly update order, score formula, badges). `docs/HOSTING.md`: how to host the game free on GitHub Pages.
- `scripts/check_bank.py` + `.github/workflows/catchment-check.yml`: validates `bank/` on every push. Run `python3 scripts/check_bank.py` after any bank edit; it must pass.
- `v1/`: **the game** (since 30 Nov 2026; brief in `BRIEF.md`, progress, assumptions and open decisions in `PROGRESS.md`). A headless engine (`v1/engine/`: day loop `core.js`, one file per node type in `nodes/`) writes an event log; the build-and-replay page (`v1/index.html`, built by `node v1/build.js`) only reads that log. `v1/engine/figmap.js` wires each engine key to its bank row(s), with unit conversions (ids only, never values); a new engine number = a new bank row + a figmap entry. Engine rows in the bank start `v1_`. `v1/geo.json` is the map geometry; `v1/tools/` regenerates `map.json` and `systems/ni_today.json` (NI's real network, the par every grade is measured against). One check per layer in `v1/checks/`, plus `ui.js`, `layout.js`, `ni_mode.js`, `crisis.js` and `outbreak.js` (COVID-19) for the modes, `controls.js` for the build tools and the sheet under a finger, and `guard.js`, which fails if any engine result moves from `v1/out/guard_baseline.json`. Seven Days' crises, cards and published weeks are in `v1/crisis/` (regenerate the weeks with `node v1/tools/make_crisis.js`; `crisis.js` checks them). Seven Days runs on the trust model in `v1/engine/trust.js`. Text the game shows lives in data files: `v1/news.json` (headlines and calls, invented names only) and `v1/cards.json` (info cards).
- `index.html` (root): a redirect to `v1/index.html`.
- `archive/v4.1/`: the old v4.1 game (`src/` and its built page). Kept for reference only; don't change it unless asked.
- `NOTES.md`: what changed, model in plain English, known weaknesses, questions for Matt.
- New or changed figures go in `bank/` with a `changelog.csv` row. Rules the game applies need `status` = on and a `game_formula`.

**Build and test after every change:**
```
python3 scripts/check_bank.py
node v1/build.js
for l in 0 1 2 3 4 5 6 7; do node v1/checks/layer$l.js || break; done   # layers 1+ drive the page with Playwright
for c in ui layout ni_mode outbreak controls design crisis guard; do node v1/checks/$c.js || break; done   # menu and UI, layout and access, Northern Ireland mode, COVID-19, controls and tools, the Design flow, Seven Days, results guard
for c in feel a11y board3d perf; do node v1/checks/$c.js || break; done   # one at a time (they measure real timings): feel, accessibility, the 3D board, performance
node scripts/verify_v1.js   # verification run on sources, grades and links (writes docs/verification.md)
```

## Data bank rules
- Every figure row needs a source, a link and a grade. Every rule lists the figure ids it uses.
- R18 and R19 stay off until the missing NI figures they need are added. Don't invent stand-ins.
- Grades: **A** = published NI figure · **B** = UK/England figure applied to NI · **C** = derived (show the working in `notes`) · **D** = assumption.
- Weak evidence (C/D) is tagged `"speculative": true` and its in-game effect is kept modest.
- In game, every number is tappable and shows its value, source and grade.
- A player action improves outcomes only if published evidence says it would, in roughly the same direction and size.
- Back-test: with no player action, the model should roughly reproduce real recent figures. Report the result honestly in a Sources and method sheet.

## Modes
**The game is the v1 core** (`v1/`, brief in `BRIEF.md`), built layer by layer: build once on the NI map, then a 10-year headless simulation, a replay that reads its log, and four grades (lives, waits, cost, fairness) against NI today. Two budgets: a one-off **build budget** and a **yearly running budget** (staff, and from Layer 3 social care). Layers 0 to 7 are built and v1 is at its finish line (2 Dec 2026); the calibration is frozen in `v1/calibration.json`. **Finish line (in `BRIEF.md`):** v1 is done when Layers 0–7 pass their checks, a full 10-year run ends in a report card, and a verification run on estimates and sources is clean. Do not build beyond Layer 7 except what Matt's briefs list (the 3 Dec 2026 brief added the menu, Northern Ireland mode, Daily and the Outbreak Beta modes; the 15 Dec 2026 brief replaced Daily and Outbreak with Seven Days): Layer 8, Stormont, staff leaving and specialist add-ons are v1.1.

The wider redesign (Survival, Design, Outbreak, Daily modes) lives in the Claude doc "Catchment redesign: fundamentals, modes and development plan"; its **Current plan** tab is the source of truth. Later ideas: see `docs/FEATURES.md`. The v4.1 modes (Rebuild, Reform) are archived in `archive/v4.1/`.

## Done
- [x] One data bank (27 Nov 2026): the game reads `bank/`; `data/` and `gen_data.js` removed.
- [x] v3 fix list 1–9 (27 Nov 2026), see NOTES.md: free planning phase (drag, resize, remove with full refund); two budgets (build budget = capital cost of today's network, leftover → capital fund over 10 years, builds after Start take `build_weeks_*`); overspend → debt with interest, Department ends the run past `debt_floor` (R39); bed slider; default units card with minimum sizes from the smallest real NI site running each unit; town-only placement; guided first turn and first-use tool help; rule bounds enforced where units match; Reform mode v1.
- [x] v4 legibility (27 Nov 2026, brief in `docs/briefs/2026-11-27-legibility.md`), see NOTES.md: patient types as shapes and colours (● emergency ▲ stroke ■ heart ◆ trauma ▬ planned) that travel to the hospital that treats them, with trails, late and stuck patients; independent departments (`svc.u`); a top strip of each type treated in time against NI's real hospitals (par run, `parRun`), tappable to show where it misses; score shown against par; pressure rings grey/amber/red; placement preview; one-type-at-a-time guided start; 1–3 star win condition.

- [x] v4.1 bug fixes (27 Nov 2026), from the review's section K: K1–K13 and K15, see NOTES.md. K14 (pandemic event) waits for Matt.
- [x] v1 core Layers 0–2 (30 Nov 2026), see PROGRESS.md. v1 became the game and v4.1 moved to `archive/v4.1/` (30 Nov 2026).
- [x] v1 session 2 (1 Dec 2026), see PROGRESS.md: running budget (staff + social care); routine patient groups logged weekly; ambulance Categories 1 and 2 fitted to NIAS; each hospital its own admission rate, stay and delays; Layer 3 social care.
- [x] v1 session 3 (1 Dec 2026), see PROGRESS.md: consequences of unmet care; handover delay as the core ambulance mechanic (R21 ceiling 141 min); escalation beds and running hot; Belfast A&E split by real attendances; Layer 4 planned surgery waiting list; Layer 5 mental health crisis teams and Pharmacy First.
- [x] v1 session 4 (1 Dec 2026), see PROGRESS.md: trust catchments in the choice rule; unmet care at x1.12 with a UK / middle / US sensitivity setting; waits grade in three parts with grade D weights, shown on tap; theatre and escalation costs under the running budget; Sources and method sheet (back-test, winter gap, assumptions).
- [x] v1 session 5 (1 Dec 2026), see PROGRESS.md: fairness on NI's deprivation index; mental health floor and diminishing returns; hub-style ring-fencing lever; delayed discharges split by bed share; budget years from 1 April, tested in a bad winter.
- [x] v1 session 6 (2 Dec 2026), see PROGRESS.md: deprivation raises emergency demand; real complex-case roles; mental health floor below the 12-hour average; hub list effect grade C; calibration frozen; Layer 6 events and report card; Layer 7 Outbreak mode (COVID-19, plague, West Nile virus); verification run clean.
- [x] v1 session 7 (3 Dec 2026, brief in `docs/briefs/2026-12-03-modes-and-decisions.md`), see PROGRESS.md: alerts never over the controls; opening menu (Design, Northern Ireland, Daily, Outbreak Beta); Clear with confirm and Undo; Northern Ireland mode with yearly decision rounds, headlines and calls; COVID-19 measures game and the Black Death 1348 novelty; Daily puzzle; trust-area focus; hospital health bars; three-layer info cards and What you've learned; speeds, save/resume and the "compared with what really happened" line. Part B (visual work) is in `docs/FEATURES.md` as planned (design phase).
- [x] v1 session 8 (5 Dec 2026, overnight run, brief in `docs/briefs/2026-12-05-overnight.md`), see PROGRESS.md and `docs/reviews/2026-12-05-overnight-report.md`: test sweep of 71 faults with 41 fixed (all P1); layout check and results guard (`v1/checks/layout.js`, `v1/checks/guard.js`; after a deliberate engine change run `node v1/checks/guard.js --update` and log why); Northern Ireland mode options sized by real staff limits and decision rounds at major events; COVID-19 shows no deaths, has one score, an immunity term, staff absence and the real intensive care surge; Daily reworked as a crisis-response puzzle with a solver (`v1/engine/daily.js`, `v1/daily/`, old one in `archive/daily-v1/`); visual Part B first version (`docs/design/visual-ideas.md`); font served from `v1/fonts/`.
- [x] v1 session 9 (5 Dec 2026, design build, brief in `docs/briefs/2026-12-05-design-build.md`), see PROGRESS.md and `docs/reviews/2026-12-05-design-report.md`: display layer only, engine results unchanged (guard). Feel first in 2D (tokens, fonts, bottom sheet, gestures, motion, `feel.js`, `a11y.js`); the 3D board (`v1/ui/board3d/`, terrain in `v1/terrain.json`, Three.js in `v1/vendor/`) with pressure on the model, landmarks and a once-a-session opening; `board3d.js` and `perf.js` checks; screens (`v1/ui/screens.js`: grade stamps, memo cards, Outbreak tints) and slips as one system (`X.slip`); style frames in `docs/design/style-frames/`.
- [x] v1 session 10, run 1 (6 Dec 2026, brief in `docs/briefs/2026-12-06-playtest-run1.md`), see PROGRESS.md: Northern Ireland mode is a review of 2016/17 to 2025/26 from the April 2016 network (`v1/tools/make_2016.js` → `v1/systems/ni_2016.json`, clock in `v1/engine/era.js`, real events in `v1/ni_events.json`); options from the catalogue `bank/ni_options.csv` (validated by `check_bank.py`), several a round; building money and running money by real year, with loans; floating year-end panel with real figures; slower pacing, issue stops, headline queue; Skip to year end; Design starts with no social care. The par is the real path run through the model; the 2016 to 2026 back-test is in Sources and method.
- [x] v1 session 10, run 2 (6 Dec 2026, brief in `docs/briefs/2026-12-06-playtest-run2.md`), see PROGRESS.md: display only (guard unchanged). Steppers that speed up when held, typed numbers, beds by dragging on a selected hospital; the sheet's swipe fixed (three causes); one tray of tools (`v1/ui/tools.js`) with tap to add and long press to remove for ambulances and GPs, change markers, station counts and the 8-minute reach ring; the staffing table reworded; new check `v1/checks/controls.js`.
- [x] v1 session 10, run 3 (6 Dec 2026, brief in `docs/briefs/2026-12-06-playtest-run3.md`), see PROGRESS.md: display only (guard unchanged). No tile or table: NI's outline fills the screen, the sea fades with distance, land past the border fades out; finer terrain (`v1/tools/make_terrain.js`); the menu is four buttons on the live map with one camera flight into a mode; new landmarks; possible sites as rings only with the Hospital tool on; fixed-size markers by beds band that group with a count; compass and turn buttons; linked highlighting (`v1/ui/link.js`); the experiment `?flow=paper3d`. Frames in `docs/design/style-frames/run3/`.
- [x] v1 session 10, follow-up (7 Dec 2026, Matt's answers to runs 2 and 3), see PROGRESS.md: one tap on a ring builds a hospital; station counts only with the Ambulance tool on; groups split at the first zoom step; the Causeway always shown; linked highlighting by marked ids (`data-hosp`), never by words; the 3D model throughout (`?flow=paper3d` stays an experiment).
- [x] v1 session 11 (14 Dec 2026, brief in `docs/briefs/2026-12-14-tycoon-and-opening.md`), see PROGRESS.md: Design opens with "if nothing changes" (the par run shown fast, then the player's turn); runs worked out in slices; "Change something" part-way through a run with the bank's build times and no refunds (`opts.builtSpec`); one headline score; one-line first screen; short scenarios (`v1/scenarios.json`, menu button) and a share card (`v1/ui/design.js`, `v1/ui/share.js`, check `v1/checks/design.js`); the map redrawn smooth with real roads, rivers, woods, towns and names from OpenStreetMap in three zoom bands (`v1/detail.js` from `v1/tools/make_detail.js`, loaded beside three.js; `v1/ui/board3d/detail.js`); hospitals as buildings with ambulances on the roads; the Daily remade from puzzle #15 (neighbouring trusts modelled, no dead turns).
- [x] v1 session 12 (15 Dec 2026, brief in `docs/briefs/2026-12-15-seven-days.md`), see PROGRESS.md: **Seven Days** takes the place of the Daily and Outbreak buttons (menu: Design, Scenarios, Northern Ireland, Seven Days). One trust, one crisis modelled on a real event anywhere in the world, seven days, one card a day; standing with the Department, staff and the public decides what may be played and never changes a health outcome; score = people delayed (12-hour waits plus operations put off). Engine `v1/engine/crisis.js`, board `v1/ui/crisis.js`, data in `v1/crisis/` (regenerate the weeks with `node v1/tools/make_crisis.js`), check `v1/checks/crisis.js`. COVID-19 is the long case under the same button; the three-day Daily, the mosquito-borne virus and the Black Death are parked behind their links (`#daily`, `#wnv`, `#plague1348`). Ambulances follow the map's real roads and the 3D frame time is back under budget.
- [x] v1 session 13 (16 Dec 2026, brief in `docs/briefs/2026-12-16-seven-days-followup.md`), see PROGRESS.md: the parked modes (three-day Daily, mosquito-borne virus, Black Death) deleted; each Seven Days week takes as many decisions as its best line needs (3 to 6, `cr_min_turns`, `cr_max_turns`), then plays out; operations put off confirmed in the score; a sixth crisis, strike days, with day cases counted and a day-case card; Synnovis figures in the ransomware week; the 2D replay does less work a frame. Later the same day, a review before going public (see NOTES.md): day cases counted in every crisis; unused bank rows deleted and private links replaced; an About and credits sheet, map credit and `NOTICE.md`; plain, neutral wording; autosave; a staff-shortage warning; hints after the opening; fault handling. Still to do: merge to `main` (Matt's decision).

## Current fix list
- [ ] **Five rough prototypes of the core** (Matt asked, 29 Nov 2026): brief in `docs/briefs/2026-11-30-four-prototypes.md`. Built on the `prototypes` branch by five scheduled runs; throwaway tests, not the game. Don't touch the main game for this.

Matt adds items after playtesting; new ideas go in `docs/FEATURES.md` first.

## Known gaps to keep in mind
- v1's known weaknesses, data gaps and estimates to verify are listed per layer in `PROGRESS.md`.
- Belfast is simplified: four equal quarters on the map, and the Royal and City sites share one allowed site (Matt's call, 30 Nov 2026).
- Placement uses allowed sites and straight-line travel times, not road distance (the map's roads are simplified).

## Playable in 30 seconds
- A first-time player knows the goal and their first action within 30 seconds, with no instructions page.
- Guided first minute: one action, see its effect, a second action, then let go. Short in-game hints are welcome but optional.
- The player acts on the map continuously, with no long stretches of watching.
- One clear headline goal and score. Secondary measures stay minimal and appear on tap.

## Visual standard
- Main theme: **a low-poly model of Northern Ireland that fills the screen** (`v1/ui/board3d/`, Three.js kept in `v1/vendor/`): NI's own outline with no tile, table or board edge, the sea fading with distance, hospitals as storeys by beds, pressure shown on the model. The menu is buttons on this live map, never a card. Since 14 Dec 2026 the land is smooth (no terraces or facets) and detail arrives in three zoom bands from OpenStreetMap data (roads, rivers, woods, towns, names), down to street level; hospitals are small buildings. The source of truth for the look is `docs/design/design-plan.md`. The **Ordnance Survey paper map** stays as the second theme and as the 2D fallback for devices that cannot run the model (chosen automatically; `?board=2d` or `?board=3d` forces one). Build themes as blocks of colour variables (`v1/ui/tokens.css`) so more can be added later.
- **Never** use the dark night-time heat-map style. Matt hated it.
- Simple but not overly simplistic. The map fills the screen, with one slim top bar and one action tray.
- Banned: dashboard layouts, stat panels, meter grids, card grids, uppercase micro-labels, generic system fonts, emoji/clip-art icons, decorative gradients, heavy shadows.
- Shadows: only soft, short shadows inside the 3D scene, and subtle shadows on buttons, cards and the sheet.
- Small palette defined as named hex variables per theme. Amber and red reserved for pressure. Check for colour blindness.
- One type pair (Fraunces for titles and place names, Inter for everything else, both in `v1/fonts/`), tabular numbers for figures, simple geometric marks.
- Smooth eased motion at 60fps on a phone. Motion explains what's happening; text explains only on tap.
- Inspired by Mini Metro / Mini Motorways / Islanders / Dorfromantik, but never a copy (no transit lines or Underground styling).

## How to work
- Keep the game runnable by opening `v1/index.html` or a simple local server (`npx serve .`). Keep code split into small, readable modules.
- After each change: run the game, check there are no console errors, and test the change. When a headless browser is available, take mobile-portrait and desktop screenshots and look at them.
- Commit small, focused changes with clear messages and push to GitHub regularly. The repo is the only copy that counts.
- Tick items off the fix list above as they're done, and add new ones Matt raises.
- Keep `NOTES.md` up to date: what changed, how the model works in plain English, back-test result, known weaknesses, and up to 5 questions for Matt.
- If a request conflicts with the golden rules, say so before building.

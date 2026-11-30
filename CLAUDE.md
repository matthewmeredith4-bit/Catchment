# Catchment — project guide for Claude Code

Catchment is an educational browser game: the player rebuilds or reforms Northern Ireland's health system on a real NI map. It teaches how the system really works, and it has to be fun, good-looking and defensible all at once. Ward Round (a single-hospital version) is parked. Don't touch it unless asked.

Owner: Matt. Use British English throughout (code comments, UI text, commit messages).

## Golden rules
1. **The data bank is the single source of truth.** The game reads every figure from `bank/`; `src/figmap.js` only says which bank row each game number uses. No hard-coded numbers in game code. Research updates only the data files, never the logic.
2. **Assumptions follow from the data.** Rough figures are fine, but every effect must trace back to a data entry.
3. **Defensible over fun.** Never change an accurate figure to make the game more fun.
4. **Politically neutral.** Show trade-offs and evidence, never a verdict on a real hospital, trust or party. COVID-19 is in scope (Matt's decision, 29 Nov 2026) as the flagship Outbreak scenario. Handle it, and every real outbreak, with respect: use real NI data with sources; never name politicians, clinicians or patients; quote UK COVID Inquiry findings as the Inquiry's own; never treat deaths as points (no counters, sounds or jokes); add a content note and a dedication; and never say a real hospital or its staff failed.
5. **Keep it cheap to maintain.** Plain HTML/CSS/JS, no heavy build step or paid services. Matt should be able to make small changes later on a standard Pro plan.
6. **Scope discipline.** Fix and finish the core loop before adding modes or features. Matt playtests himself, so don't build persona playtest panels.

## Repo layout
- `bank/`: **the master data bank** (run 1, 27 Nov 2026), and the long-term single source of truth. `figures.csv` (~3,200 sourced figures, incl. the 2016 baseline for Reform mode and real events 2016–2026), `rules.csv` (R01–R38 with min/max effect bounds, tiers, `status` and `game_formula`), `changelog.csv` (log every value change here), `README.md` (plain-English guide and mechanic → rule map).
- `docs/FEATURES.md`: **every feature Matt is planning or considering**, with status. Only build an item from it when Matt asks for it by name; then move it into the fix list below. New ideas Matt raises go there, not straight into the fix list.
- `docs/briefs/`: Matt's briefs for each build run, as given.
- `docs/MODEL_SPEC.md`: the model spec for tiers 1–2 (mechanics, rule ids, weekly update order, score formula, badges). `docs/HOSTING.md`: how to host the game free on GitHub Pages.
- `scripts/check_bank.py` + `.github/workflows/catchment-check.yml`: validates `bank/` on every push. Run `python3 scripts/check_bank.py` after any bank edit; it must pass.
- `src/figmap.js`: wiring from each game key to its bank row(s), with unit conversions (ids only, never values). A new game number = a new bank row + a figmap entry.
- `src/model.js`: the rules (no constants; reads figures by id). `src/ui.js`: map and interface (one `THEMES` object holds every colour). `src/geo.json`: map geometry. `src/style.css`, `src/body.html`: page shell.
- `src/build.js`: builds the page. `src/trial.js`: scripted strategy runs. `src/selftest.js`: checks.
- `index.html` (root): the playable built page; reads `bank/*.csv` at runtime, with a built-in copy of the rows it uses as a fallback. `dist/artifact.html`: the same page for republishing the Claude artifact (not committed).
- `v1/`: **the v1 core build** (started 30 Nov 2026, brief in `BRIEF.md`): a headless engine (`v1/engine/`, node types in `nodes/`) that writes an event log, a placeholder build-and-replay page (`v1/index.html`, built by `node v1/build.js`) and one check per layer (`v1/checks/`). It reads `bank/figures.csv` through `v1/engine/figmap.js`; its rows start `v1_`. Layers 0 to 2 are built; progress, assumptions and open decisions are in `PROGRESS.md`. Separate from the v4.1 game in `src/`.
- `NOTES.md`: what changed, model in plain English, known weaknesses, questions for Matt.
- New or changed figures go in `bank/` with a `changelog.csv` row. Rules the game applies need `status` = on and a `game_formula`.

**Build and test after every change:**
```
python3 scripts/check_bank.py
node src/build.js
node src/trial.js && node src/selftest.js   # selftest needs Playwright: npm i playwright && npx playwright install chromium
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
**Redesign under review (29 Nov 2026):** Matt is reviewing a full redesign with four modes (Survival, Design, Outbreak, Daily), staff teams instead of money in the core modes, and no department cards. The plan lives in the Claude doc "Catchment redesign: fundamentals, modes and development plan"; its **Current plan** tab is the source of truth (version 1 = build-and-review main mode, Daily, and three outbreaks: COVID-19 in NI, the Black Death, a mosquito-borne virus). Don't build any of it until Matt confirms the plan and names a phase. The modes below describe the current v4.1 game.

- **Rebuild** (main): blank NI map. A separate **one-off build budget** (roughly what the system costs to build) and a **yearly running budget**. Build, then survive 10 years of random events.
- **Reform** (next to build): starts from the real ~2015/16 system and is scored against what actually happened.
- Later, not now: see `docs/FEATURES.md` (difficulty tiers, higher-level features, historical scenarios, Sandbox, competitive scoring, daily challenge, themes).

## Done
- [x] One data bank (27 Nov 2026): the game reads `bank/`; `data/` and `gen_data.js` removed.
- [x] v3 fix list 1–9 (27 Nov 2026), see NOTES.md: free planning phase (drag, resize, remove with full refund); two budgets (build budget = capital cost of today's network, leftover → capital fund over 10 years, builds after Start take `build_weeks_*`); overspend → debt with interest, Department ends the run past `debt_floor` (R39); bed slider; default units card with minimum sizes from the smallest real NI site running each unit; town-only placement; guided first turn and first-use tool help; rule bounds enforced where units match; Reform mode v1.
- [x] v4 legibility (27 Nov 2026, brief in `docs/briefs/2026-11-27-legibility.md`), see NOTES.md: patient types as shapes and colours (● emergency ▲ stroke ■ heart ◆ trauma ▬ planned) that travel to the hospital that treats them, with trails, late and stuck patients; independent departments (`svc.u`); a top strip of each type treated in time against NI's real hospitals (par run, `parRun`), tappable to show where it misses; score shown against par; pressure rings grey/amber/red; placement preview; one-type-at-a-time guided start; 1–3 star win condition.

- [x] v4.1 bug fixes (27 Nov 2026), from the review's section K: K1–K13 and K15, see NOTES.md. K14 (pandemic event) waits for Matt.

## Current fix list
- [ ] **Five rough prototypes of the core** (Matt asked, 29 Nov 2026): brief in `docs/briefs/2026-11-30-four-prototypes.md`. Built on the `prototypes` branch by five scheduled runs; throwaway tests, not the game. Don't touch the main game for this.

Matt adds items after playtesting; new ideas go in `docs/FEATURES.md` first.

## Known gaps to keep in mind
- Reform: 12-hour waits start far too high (model ~18% in 2016/17 vs real 1%) because R13 can't explain 2016–2026; the list back-test is good because planned capacity is calibrated to real 2016–2023 growth. Only the Executive gaps are replayed as real events.
- Bounds not enforced where the game's quantity isn't in the rule's effect unit: R02, R04, R05, R07, R15, R21, R24, R26 (see NOTES.md).
- ICU and maternity units are not modelled (no evidence-backed effect in the bank yet).
- Placement uses the 60 largest towns, not road distance (the map's roads are simplified).

## Playable in 30 seconds
- A first-time player knows the goal and their first action within 30 seconds, with no instructions page.
- Guided first minute: one action, see its effect, a second action, then let go. Short in-game hints are welcome but optional.
- The player acts on the map continuously, with no long stretches of watching.
- One clear headline goal and score. Secondary measures stay minimal and appear on tap.

## Visual standard
- Current theme: **Ordnance Survey paper-map look**. Build themes so more can be added later (Mini Metro brights, data journalism, cosy toy model).
- **Never** use the dark night-time heat-map style. Matt hated it.
- Simple but not overly simplistic. The map fills the screen, with one slim top bar and one action tray.
- Banned: dashboard layouts, stat panels, meter grids, card grids, uppercase micro-labels, generic system fonts, emoji/clip-art icons, decorative gradients, heavy shadows.
- Small palette defined as named hex variables per theme. Amber and red reserved for pressure. Check for colour blindness.
- One good typeface, tabular numbers, simple geometric marks.
- Smooth eased motion at 60fps on a phone. Motion explains what's happening; text explains only on tap.
- Inspired by Mini Metro / Mini Motorways / Islanders / Dorfromantik, but never a copy (no transit lines or Underground styling).

## How to work
- Keep the game runnable by opening `index.html` or a simple local server (`npx serve .`). Keep code split into small, readable modules.
- After each change: run the game, check there are no console errors, and test the change. When a headless browser is available, take mobile-portrait and desktop screenshots and look at them.
- Commit small, focused changes with clear messages and push to GitHub regularly. The repo is the only copy that counts.
- Tick items off the fix list above as they're done, and add new ones Matt raises.
- Keep `NOTES.md` up to date: what changed, how the model works in plain English, back-test result, known weaknesses, and up to 5 questions for Matt.
- If a request conflicts with the golden rules, say so before building.

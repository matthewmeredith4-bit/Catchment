# Catchment — project guide for Claude Code

Catchment is an educational browser game: the player rebuilds or reforms Northern Ireland's health system on a real NI map. It teaches how the system really works, and it has to be fun, good-looking and defensible all at once. Ward Round (a single-hospital version) is parked. Don't touch it unless asked.

Owner: Matt. Use British English throughout (code comments, UI text, commit messages).

## Golden rules
1. **The data bank is the single source of truth.** The game reads every figure from `bank/` (until the first job below is done, the game still reads the temporary `data/`). No hard-coded numbers in game code. Research updates only the data files, never the logic.
2. **Assumptions follow from the data.** Rough figures are fine, but every effect must trace back to a data entry.
3. **Defensible over fun.** Never change an accurate figure to make the game more fun.
4. **Politically neutral.** Show trade-offs and evidence, never a verdict on a real hospital, trust or party. Avoid recent politically awkward events (e.g. COVID) as scenarios.
5. **Keep it cheap to maintain.** Plain HTML/CSS/JS, no heavy build step or paid services. Matt should be able to make small changes later on a standard Pro plan.
6. **Scope discipline.** Fix and finish the core loop before adding modes or features. Matt playtests himself, so don't build persona playtest panels.

## Repo layout
- `bank/`: **the master data bank** (run 1, 27 Nov 2026), and the long-term single source of truth. `figures.csv` (~3,200 sourced figures, incl. the 2016 baseline for Reform mode and real events 2016–2026), `rules.csv` (R01–R35 with min/max effect bounds and tiers), `changelog.csv` (log every value change here), `README.md` (plain-English guide and mechanic → rule map).
- `docs/MODEL_SPEC.md`: the model spec for tiers 1–2 (mechanics, rule ids, weekly update order, score formula, badges). `docs/HOSTING.md`: GitHub Pages notes (written for the old repo; adapt paths).
- `scripts/check_bank.py` + `.github/workflows/catchment-check.yml`: validates `bank/` on every push. Run `python3 scripts/check_bank.py` after any bank edit; it must pass.
- `data/`: a **temporary** smaller bank (run 2 rebuilt it from docs because it couldn't reach the repo). The current game reads this one. Its figure ids don't match `bank/`.
  - `data/figures.csv`: `id,label,value,unit,year,grade,source,source_link,rule,notes`. Multi-value figures are pipe-separated.
  - `data/rules.csv`: `id,rule,formula,strength,mechanic,status,evidence,evidence_link,notes`.
- `src/model.js`: the rules (no constants; reads figures by id). `src/ui.js`: map and interface (one `THEMES` object holds every colour). `src/geo.json`: map geometry. `src/style.css`, `src/body.html`: page shell.
- `src/gen_data.js` + `src/build.js`: build the page. `src/trial.js`: scripted strategy runs. `src/selftest.js`: checks.
- `index.html` (root): the playable built page. `dist/`: build output, not committed.
- Never add new figures to `data/`; add them to `bank/` (with a changelog row).

**Build and test after every change:**
```
node src/gen_data.js && node src/build.js
cp dist/catchment/game/index.html index.html
node src/trial.js && node src/selftest.js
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
- **Rebuild** (main): blank NI map. A separate **one-off build budget** (roughly what the system costs to build) and a **yearly running budget**. Build, then survive 10 years of random events.
- **Reform** (next to build): starts from the real ~2015/16 system and is scored against what actually happened.
- Later, not now: difficulty tiers, historical scenarios (e.g. Black Death), Sandbox, competitive scoring for students, a daily ~5-minute challenge.

## First job: one data bank
- [ ] Switch the game to read `bank/` instead of `data/`: map each `data/` figure and rule id to its `bank/` equivalent, keep any `data/` row that has no match by adding it to `bank/` (with its source, grade and a changelog row), update `src/model.js`, `src/gen_data.js`, `src/build.js` and the runtime loader, and handle the extra columns and `min_effect`/`max_effect` bounds. Where the two banks disagree on a value, keep the better-sourced one and log it. Then delete `data/`. The trial runs should give similar scores before and after; explain any big change in `NOTES.md`.

## Current fix list (from Matt's 27 Nov 2026 playtest)
- [ ] Placed items can be moved (and removed) before pressing start.
- [ ] Going over budget must have a real, felt consequence, or be blocked.
- [ ] Stop hospital spam (cost, staffing limits, diminishing returns, or similar, tied to the data).
- [ ] Hospitals only on accessible locations (towns/road access), not anywhere on the map.
- [ ] Hospital sizing by bed count in smaller steps, showing cost and coverage as you size.
- [ ] Each hospital size comes with default units (e.g. A&E). Specialist units (e.g. stroke) are explained upgrades with minimum hospital sizes.
- [ ] Show what a hospital includes and what each unit is worth up front, not buried behind a click.
- [ ] Make it clearer how to play in the first minute (see below).
- [ ] Add a bit more depth. It currently feels slightly too simple.
- [ ] Split the Rebuild budget into build and running budgets.
- [ ] Then start Reform mode.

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

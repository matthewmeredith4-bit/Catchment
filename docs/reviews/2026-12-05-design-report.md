# Design build report, 5 December 2026

Brief: `docs/briefs/2026-12-05-design-build.md`. Plan: `docs/design/design-plan.md`. Running log, with all 43 decisions made without Matt: `PROGRESS.md`, "Session 9". Rollback point: branch `pre-design-2026-12-05` (the tag push was refused, so it is a branch).

## What was built

**Display layer only.** Nothing in `v1/engine/`, `bank/` or `v1/calibration.json` changed. The results guard (2,231 engine values) passed after every change and was never regenerated.

| Phase | Built | Not built |
|---|---|---|
| 1. Feel in 2D | Colour, type, spacing and motion tokens in two themes; Fraunces and Inter served from the repo; the bottom sheet (a side panel on wide screens) with drag and flick; pan, pinch and glide on the map; press, toggle and number-roll motion; reduced motion; sound and haptics off by default; `feel.js` and `a11y.js` checks | A bed slider with a value bubble |
| 2. Style frames | Three frames of the real board in three colourings (`docs/design/style-frames/`, `node v1/tools/style_frames.js`) | Hand-drawn frames: they were made from the built board, after it, because the board came first in the brief's priority order |
| 3. 3D board | Northern Ireland as a raised low-poly tile from open elevation data, cut into terraces; loughs, cliff, sea slab, neighbouring land, border, roads, towns; hospitals as storeys (one per 100 staffed beds) with department blocks on the roof; camera with pan, pinch, twist, tilt, wheel, keys and a compass; labels that face the reader; automatic 2D fallback | A Belfast cluster when zoomed out |
| 4. Pressure on the model | Warm windows; a roof rim that turns amber then red (whole roof red when running hot); one figure per 25 people waiting; held ambulances; patients travelling the roads; a pulse when a hospital tips into red; labels for the worst few. Every value is the one the 2D map shows (checked on six days of a run) | |
| 5. Landmarks and opening | Ten landmarks; boats, ferry and lighthouse lamps move during a run; a 2 s opening, once a session, skippable | Hospital close-up cutaway in 3D (the 2D cutaway still opens on tap); time of day |
| 6. Screens | Grades as inked stamps; decisions as memo cards that swipe on a phone, with an "Approved" slip; Outbreak cooler, 1348 in sepia; slips as one system (`X.slip`); the menu's turning model; planning, replay, headlines, settings and Daily restyled in Phase 1 | 3D vignettes on the menu cards; info cards as three swipe layers; the Daily's hospitals as storeys |
| 7. Wrap-up | Full suite, guard and verification run; screenshots in both themes at three sizes; `compare.html`; this report; docs | |

## Style frame choice

Variation A, the shipped theme (the plan's sage land and pale sea). The independent judge preferred C (cooler greens, deeper sea) because amber and red stand out most on it, and said itself that C leaves the plan's "muted, warm" land. The plan is the source of truth, so A stays, with four of the judge's fixes applied to it. B (warm clay) was rejected by both. Switching is one line of colour variables.

## Performance

Measured by `node v1/checks/perf.js` on a phone-sized screen with the processor slowed four times, through the second winter at 4× speed.

| Measure | Result | Target |
|---|---|---|
| 2D map, frames a second | 58.3 (slowest frame 50 ms) | 55 |
| 3D board, script time a frame | 8.0 ms average, 11.9 ms at the 95th percentile | 22 ms (room for 45 a second) |
| First paint | 0.2 s in both | 2.5 s |
| First visit download | 2.24 MB with the 3D board, 1.60 MB without (uncompressed) | |

**Not measured: the 3D frame rate on real graphics hardware.** This machine has no graphics card and draws WebGL in software at about 7 frames a second, so the check reports that number and judges script time instead. On a real phone the game times its first 40 frames, drops shadows and resolution if they are slow, and falls back to the 2D map if they are still slow.

## Checks at the end

- Bank check, build, Layers 0 to 7, `ui`, `layout`, `ni_mode`, `daily`, `outbreak`, `guard`, `feel`, `a11y`, `board3d` and `perf`: all pass.
- **Verification run (`node scripts/verify_v1.js`): not clean.** One source link is broken: `v1_train_years_paramedic` points to an Ulster University course page that now returns 404. The figure itself is unchanged. I left it, because the bank was out of bounds for this run; it needs a new link and a `changelog.csv` row. The other 154 links open and 20 refuse automated access, as before.

## Things only Matt can check

1. **The 3D board on a real phone.** Every 3D screenshot here was drawn in software. Frame rate, the feel of pinch and twist, and whether the automatic fallback triggers too eagerly are untested on hardware.
2. **The phone menu.** In full-height screenshots from the headless browser the model is missing from the phone menu; a cropped capture of the same page shows it. I believe this is a fault of the capture, not the game, but could not prove it.
3. **Sound and haptics** are off by default and were never heard or felt.

## Reviews by fresh eyes

Three reviewers that did not build the work read the screenshots: Phase 1 (20 items, 13 fixed), the 3D board (15 items, 10 fixed) and the style frames. Still open from them:
- Belfast's hospitals overlap from far away on a phone.
- An alert slip can cover the hospital it is about.
- On a phone the model takes roughly the top half of the screen while the sheet is at half height.
- Colour-blind players tell calm, amber and red apart by colour and by the label, not by shape (the 2D map's hatched bars are hidden in 3D).
- The staff table overflows a narrow phone; the COVID-19 selects are the browser's own; evidence lines use the bank's raw wording.

## Decisions made without Matt

All 43 are in `PROGRESS.md` (Session 9), one line each. The ones most worth a second look:
- 22: in 3D the flat map stays in the page, laid on the model's ground, so every tap target and screen-reader label is shared.
- 25: software WebGL counts as "cannot run 3D" and gets the paper map.
- 29, 30: pressure colours only the roof's rim; one figure stands for 25 people.
- 37: the "Approved" stamp is a slip after the choice, not a pause before it.
- 38: a poor grade is grey, not red (red is reserved for pressure).
- 43: style frame A kept against the judge's pick.

## Try this first (about 10 minutes)

1. Open the game on your phone. Watch the opening; tap to skip it the second time (reload in a new tab).
2. Menu: let the model turn, then open **Design**.
3. Drag with one finger, pinch, twist with two fingers, drag two fingers up to tilt. Tap the compass to go home.
4. Tap **Load NI today**. Look for the cranes in Belfast and the lighthouse at St John's Point.
5. Tap a tall hospital on its building, not its base. Check its panel opens.
6. Press **Play 10 years**, set 4×. Watch rims turn amber then red, figures queue and ambulances wait. Flick the sheet down and up.
7. Let it reach the report. The four grades should land as stamps.
8. Menu → **Northern Ireland**. Play to the first decision; swipe the memo cards; choose one and look for the "Approved" slip.
9. Menu → **Outbreak** → **The Black Death, 1348**: the board should be sepia with no roads. Then COVID-19: slightly cooler.
10. Settings: switch to the paper map and back. Turn on reduced motion on your phone and confirm nothing swoops.

Then open `docs/reviews/2026-12-05-design/compare.html` for before and after, screen by screen.

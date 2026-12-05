# Catchment design build: low-poly 3D model, bottom sheet and premium feel (5 Dec 2026)

You are working on Catchment (repo `matthewmeredith4-bit/Catchment`, branch `main`). Implement the design plan in `docs/design/design-plan.md`. That file is the source of truth for the look and feel. Read it fully before starting, then read `CLAUDE.md`, `PROGRESS.md`, `NOTES.md`, `docs/design/visual-ideas.md` and `docs/reviews/2026-12-05-overnight-report.md`.

**This is a fully autonomous run. Matt will not answer questions.** Never stop to ask, never wait for approval, never end early while work in this brief remains. Where the plan or `CLAUDE.md` says to show Matt something for approval (for example, the style frames), make the best call against the design plan yourself, record it, and carry on. Where you are unsure, research it (web search, documentation of the tools you use, the reference games and sites named in the plan), decide, log the decision, and keep going.

Use the frontend design skill (`anthropic-skills:frontend-design`) if it is available to you.

---

## 0. Rules for this run

1. **The engine and data do not change.** This is a display-layer build. The results guard (`node v1/checks/guard.js`) must pass after every change. Never edit `v1/engine/`, `bank/` or `v1/calibration.json`, except to fix a genuine bug that blocks the display, and log that with before and after numbers.
2. **Golden rules still apply:** British English, politically neutral, invented names in headlines and calls, no death counters, sounds or jokes, and every number can be tapped to show its source and grade.
3. **Cheap to maintain (golden rule 5):** plain HTML, CSS and JavaScript, no framework and no heavy build step. Three.js is allowed. Keep a copy of the library in the repo, for example `v1/vendor/three.module.min.js` plus any add-ons you need. Never load it from a CDN at run time. Note its version and licence in `v1/vendor/README.md`. `node v1/build.js` must still produce the playable page. If the single-file build becomes impractical with 3D assets, it may write a small folder (`index.html` plus assets) that GitHub Pages serves, as long as `npx serve .` and opening `v1/index.html` from a local server both still work. Document the change in `v1/README.md`.
4. **Update `CLAUDE.md`'s Visual standard** to match the new direction. The low-poly tabletop model of NI becomes the main theme. The paper-map look stays as a second theme and as the 2D fallback. Keep the bans (dark heat-map style, emoji and clip art, decorative gradients, uppercase micro-labels, dashboard layouts). Shadows are now allowed only as the soft, short scene shadows and the subtle button and card shadows the plan describes.
5. **Every mode must keep working throughout:** Menu, Design, Northern Ireland, Daily (Beta), and Outbreak (COVID-19, mosquito virus, 1348). Never leave a mode broken on `main`.
6. **Work on the branch `design-2026-12-05`.** After every finished phase, if the full check suite is green, merge the branch into `main` and push, so finished work goes live on GitHub Pages even if the run stops early. Before you start, tag the current `main` as `pre-design-2026-12-05` and push the tag.
7. **Keep a running log** in a new `PROGRESS.md` section, "Session 9 (design build)": what is done, what is next, and every decision you made without Matt, one line each. Commit after every finished item, so the run can resume after a context reset or a stop.
8. **Full check suite after every change:** the build-and-test block in `CLAUDE.md` (bank check, build, layers 0–7, `ui`, `layout`, `ni_mode`, `daily`, `outbreak`, `guard`), plus the new checks below. Never commit with a failing check. If a change can't pass after 3 honest attempts, revert it, log it as "left for Matt" with what you tried, and move on.
9. **Look at your work.** After every visible change, take screenshots at phone portrait 390×844 (touch emulation), tablet 820×1180 and desktop 1440×900. Save them under `docs/reviews/2026-12-05-design/` and look at them. After each phase, have a subagent that didn't build it review the screenshots against `docs/design/design-plan.md` and `CLAUDE.md`. Fix what it flags.

## New checks to add (Phase 1, then keep them green)

- `v1/checks/feel.js` (Playwright):
  - every button gets a pressed state within 50 ms of pointer down;
  - the action fires on release, not on press;
  - dragging off cancels the press;
  - `:focus-visible` rings appear only for the keyboard;
  - tap targets are at least 44×44 px;
  - no element changes width when its label changes;
  - the bottom sheet snaps to peek, half and full, and snaps by flick velocity;
  - Escape and swipe-down close every sheet;
  - `prefers-reduced-motion` turns off the springs, pulses and camera glides.
- `v1/checks/perf.js`:
  - frame rate during the busiest replay, on phone viewport with 4× CPU throttling, in both the 3D and 2D themes;
  - targets: 3D at least 45 fps average, never below 30 fps for more than 1 s, and 2D at least 55 fps;
  - first meaningful paint and total download size (target under about 3 MB, excluding any cached library);
  - record the numbers in `PROGRESS.md`.
- `v1/checks/a11y.js`:
  - contrast of every text style against its background (WCAG AA);
  - colour-blind simulations (deuteranopia, protanopia, tritanopia) of the main screens, saved as images;
  - keyboard reach to every control;
  - a screen-reader summary present for the model.

---

## Phase 1: Feel first, in the current 2D game

Goal: the game feels premium before any 3D exists. Everything built here carries into 3D unchanged. Follow "Layout and navigation", "Premium feel" and "Motion system" in the design plan exactly. Build the parts in this order:

1. **Design tokens.** One file, for example `v1/ui/tokens.css`, holding:
   - colour variables per theme, using the plan's palette for the low-poly theme and the current palette for the paper theme;
   - the type scale (12, 14, 16, 20, 28, 40);
   - spacing on a 4 px grid;
   - radii (12 for buttons, pill for chips);
   - the four motion timings and the one easing curve.

   No hard-coded colours or durations anywhere else.
2. **Type.** Self-host one serif and one sans from the plan's suggested free pairs. Choose the pair that reads best at 12–16 px on a phone screenshot and log why. Use tabular numbers everywhere, sentence case, and map-style place-name lettering.
3. **A small spring and animation helper** (`v1/ui/motion.js`). It provides springs (with the plan's stiffness and damping values), the easing curve, number rolling and list stagger, and respects reduced motion.
4. **Buttons, chips, toggles and sliders**, with every state in the plan's Buttons table and the "Cards, chips and toggles" list:
   - press on pointer down, the action on release, cancel on drag-off;
   - a disabled tap shakes and shows the reason;
   - loading and success states.

   Design one custom icon set on a 24 px grid with one stroke weight, as inline SVG, to replace any existing icons.
5. **The bottom sheet** (`v1/ui/sheet.js`), built exactly as specified:
   - three snap states;
   - 1:1 drag;
   - velocity snapping and rubber-banding;
   - map dimming when full;
   - inner scroll only when full;
   - dismiss from peek;
   - on desktop, a right-hand side panel with the same states;
   - it remembers its height.

   Move every panel, card, report, decision round, info card and setting into the sheet. That includes the large notes under the map that currently can't be minimised.
6. **The top bar and the action tray** as in the plan. The top bar auto-hides while you drag the map on a phone. Alerts become slips under the bar, never over the controls, with at most two at a time.
7. **Numbers:**
   - rolling changes;
   - a one-time ▲ or ▼ flash for the direction;
   - human formatting;
   - a dotted underline on every tappable number, opening the source and grade tag.
8. **Haptics** (`navigator.vibrate`, Android, behind feature detection) at the plan's moments only.
9. **Sound.** Off by default, with a toggle in settings. Make or find soft, tactile, royalty-free sounds (CC0 only; record each source and licence in `v1/audio/README.md`), each under 50 KB, played through the Web Audio API. Add a quiet ambience that rises with pressure. No sound is ever tied to deaths.
10. **Loading and empty states, small touches:**
    - no blank screens;
    - empty states that say what to do next;
    - no accidental text selection or page zoom or bounce on phones;
    - the camera view, sound and sheet height remembered between sessions;
    - tooltips after 400 ms on desktop and on long-press on phones.
11. **Settings sheet:** sound, haptics, reduced motion, theme, and "how to play" (replaying the guided first minute).

Add `feel.js` and `a11y.js` and make them pass. Merge and push when green.

## Phase 2: Style frames, then choose

Render three still frames of the low-poly model as it will look: all of NI at the default tilt, Belfast close up, and a hospital cutaway. Use a quick Three.js scene with the real coastline. Save them to `docs/design/style-frames/`.

Produce two or three variations of each frame. Vary:
- terrain stepping (smooth facets or terraces);
- edge treatment (cliff edge or soft bevel);
- light warmth.

Compare them against the plan's Direction and The world sections. Have a subagent judge them as a demanding art director, choose one direction and log why. Matt will review the frames later. **Don't wait for him.**

## Phase 3: The 3D board

Build the low-poly NI model as a new theme (`v1/ui/board3d/`), driven by the same state and event log as the 2D map. Keep the 2D paper map as the fallback theme, chosen automatically when WebGL is missing or the device is too slow (detect it with a short frame-time probe) and selectable in settings.

1. **Terrain.**
   - Generate the NI tile once, with a tool script in `v1/tools/` that is run offline and whose output is committed.
   - Use the coastline in `v1/geo.json` and open elevation data. Research the best free source, for example the OSNI 50 m DTM (Open Government Licence) or Copernicus GLO-30, and record the source and licence.
   - Exaggerate the height and step it into 4–5 terraces.
   - Cut Lough Neagh, Lough Erne and Strangford Lough in as water.
   - Give the tile a cliff edge, a sea plane and the paper tabletop.
   - Show Donegal, Louth and Monaghan as faint, flat, unplayable land, with the border as a dashed line.
   - Keep the output file small, under about 1 MB.
2. **Towns and roads.** Towns are clusters of pale blocks scaled by the population already in `v1/map.json`. Belfast is the densest. Roads are thin raised strips along the main routes, taken from the existing map data. If routes are missing, add them from open data (for example OpenStreetMap trunk roads, ODbL) as geometry only, and record the source.
3. **Hospitals.**
   - A stack of blocks whose height comes from staffed beds, one storey per 100 beds, rounded.
   - Department blocks on or beside the roof, in the patient-type colours and shapes.
   - GP surgeries, care and crisis teams as single-block markers.
   - Labels that always face the screen.
4. **Camera:**
   - pan, pinch-zoom, two-finger rotate and tilt (20–60°), with momentum;
   - double-tap to focus a trust area;
   - a compass to reset to north-up;
   - smooth 500 ms glides to anything you tap;
   - every desktop and keyboard control in the plan's Gestures table;
   - semantic zoom: Belfast's hospitals cluster when zoomed out and split apart when zoomed in.
5. **Placing and building in 3D:**
   - a ghost preview with a coverage wash and magnetic snapping to allowed sites;
   - an invalid ghost that is greyed out with a reason;
   - buildings rising storey by storey, removal sinking them back, and undo reversing it.
6. **Light:** one soft key light from the top left, ambient fill, and soft, short shadows. Use the plan's palette.
7. **Performance:**
   - instanced meshes for patients, figures and ambulances;
   - level of detail by zoom;
   - pixel ratio capped at 2;
   - frustum culling;
   - no work while paused or off-screen.

   Add `perf.js` and make it pass in both themes.

Make the 3D board the default theme once `perf.js`, `feel.js`, `a11y.js` and all mode checks pass on it. Merge and push.

## Phase 4: Pressure on the model

Build everything in the plan's Hospitals and "Moments that deserve a little more" sections:
- windows warming with occupancy;
- the roof outline going amber, then red;
- one slow pulse when a hospital overflows, plus a camera nudge if it is off screen;
- A&E queues as small figures at the door;
- held ambulances as a row of vans, switching to a count when they overflow;
- patients flowing as small shapes along the roads at simulation speed.

Every visual must read from the event log values that already drive the 2D health bars, so the two themes always agree. Add a check that compares 2D and 3D pressure states at fixed replay times.

## Phase 5: Landmarks, light and polish

1. **Northern Ireland nods** from the plan's table: the Harland & Wolff cranes, the Giant's Causeway, the Mournes (with the wall line), Lough Neagh boats, the Peace Bridge and walls in Derry/Londonderry, the Dark Hedges, two lighthouses, and the Strangford ferry. Place them at real coordinates. Build them from simple low-poly shapes in code. Keep them under 10% of the view, never over a hospital or label, and faded at full-NI zoom when the board is busy.
2. **The opening animation:** the tile rises, water fills, towns pop up, then landmarks. About 2 s, skippable with a tap, and shown once per session.
3. **Hospital close-up:** tapping a struggling hospital swoops the camera in and lifts off the roof as a cutaway, showing A&E with figures, wards with beds (filled, or held by people waiting for care) and ambulances outside. The sheet shows its numbers with sources.
4. **Time of day** (optional; only if `perf.js` still passes): a gentle light shift during runs, never dark.

## Phase 6: Screens restyled

Restyle every screen in the plan's "Screen by screen" section:
- the opening menu (a turning model with mode cards in the sheet, each with a small 3D vignette; tapping a card flies the camera into play);
- planning;
- the run and replay (a scrub timeline on the sheet);
- decision rounds (swipeable memo cards, a preview on the model, an APPROVED stamp);
- headlines and calls;
- info cards in three swipe layers;
- the report card (a typed letter, with grades as stamps);
- the Outbreak modes (a cooler tint; the 1348 manuscript-map restyle);
- the Daily (restyle only, without changing its rules). It keeps its Beta label on the menu card and in the top bar. Matt will redesign the Daily in a separate session;
- settings.

Build the alert slips as one general system that can take more message types later (emails, texts, briefings, social posts), each with its own look, sound and urgency level, so a later immersion pass (`docs/FEATURES.md` section 6) can add content without rebuilding the interface. Don't build that pass now.

## Phase 7: Checks, docs and going live

1. Run the full suite with the new checks, the results guard and `verify_v1.js`, and make sure everything is clean.
2. Take after-screenshots of every screen in both themes and all three viewports. Build `docs/reviews/2026-12-05-design/compare.html`, comparing them with the screenshots from the overnight run.
3. Write `docs/reviews/2026-12-05-design-report.md`, short and in plain English:
   - what was built;
   - the style frame choice and why;
   - the performance numbers;
   - every decision made without Matt;
   - anything left and why.

   End with a **"Try this first" list** of about 10 minutes for Matt.
4. Update `NOTES.md`, `docs/FEATURES.md`, `docs/design/visual-ideas.md` (marking what is now built), the Done list in `CLAUDE.md`, and `v1/README.md`.
5. Merge into `main`, push, and check that `https://matthewmeredith4-bit.github.io/Catchment/` loads the new version after Pages updates (retry for up to 10 minutes).

## Priority if time runs short

Phase 1 → 3 → 4 → 6 → 5 → 2. Phase 2's frames can be a single quick set. Phase 1 alone must leave the game feeling much better. Phase 7 always happens last, whatever else is unfinished.

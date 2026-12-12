Catchment, Run 1 of 3: Northern Ireland mode, 2016 to 2026 (research, logic and bugs)

Read CLAUDE.md and PROGRESS.md first and follow them (golden rules, British English, build-and-test commands). Save this prompt as docs/briefs/2026-12-06-playtest-run1.md before you start. This run is the first working prototype of Northern Ireland mode. Keep it small: same engine, map and screens. Design mode is not changed, except bug 12 below. Daily is out of scope.

Work in two phases. Commit and push after each item. Before fixing a bug, write a failing check that reproduces it (usually v1/checks/ni_mode.js or v1/checks/ui.js).

## What Northern Ireland mode becomes
It is a review of the real system from 2016 to 2026, not a forecast from today. The player starts with NI's network as it was in April 2016. Year 1 is 2016/17 and year 10 is 2025/26. Each year the player meets the decisions that were really on the table, and each year end shows what really happened next to the player's result. The aim is understanding: where the system struggled, which real options existed, and what they would have done. Never give a verdict on a real hospital, trust, party or person. Design mode keeps today's network and the full bank: it is the free sandbox.

## The feel: one fluid, living scene (applies to everything in this run)
Matt wants the game to feel premium, 3D and fluid: everything connected, nothing like solid blocks that swap. Follow these principles in every change you make:
1. **One scene, never a page swap.** The map is always there and never replaced. Menus, decisions, panels and reports are layers over the map that grow out of what you tapped and shrink back into it: a hospital's card unfolds from its marker; a problem's caption is pinned to its place. Nothing appears from nowhere.
2. **The camera tells the story.** Every change of mode or phase is a camera move: menu to game is a flight from the whole of NI down to the play view; a year end pulls back to show the whole year, with its problems pinned; choosing an option flies to where it acts, then returns.
3. **Hands on the map.** Change things on the map itself wherever possible, with a live preview while your finger is down (beds rising as you drag, ambulance reach spreading, catchments redrawing). Panels confirm; the map is where you act.
4. **Everything linked.** Hover or tap anything (a problem, an option, a figure, a headline, a hospital) and its partners light up everywhere else: on the map, in the panel, in the timeline. Numbers count to their new value (tabular figures) rather than jumping.
5. **Physical motion.** Spring-based, interruptible animation that carries the speed of your gesture (map inertia, a flicked sheet, a dragged slider). One set of timing and easing tokens in v1/ui/tokens.css, used everywhere. 60fps on a mid-range phone, and calm under prefers-reduced-motion.
6. **Things arrive in the world.** A decision becomes something on the map: a pin where it will act, which grows into the real change when it arrives (a ward's storeys rising, a station appearing, a care-package glow spreading over an area). Money drains or fills visibly as you choose.
Keep it plain HTML/CSS/JS plus the Three.js already in v1/vendor (no heavy frameworks, golden rule 5). Use the View Transitions API and FLIP-style transitions where the browser supports them, with a simple fallback. Check frame time with checks/perf.js and checks/feel.js after each change; if something can't hold 60fps on a phone, make it simpler rather than slower.

- In Phase B, the decision panel (item 6) is the first place this shows: it grows out of the map at the year end, problems are pins on the map, the basket and money move together with the map, and each chosen option drops a pin where it acts.

## Phase A: research (data only: bank/ and v1/systems/, no logic)
1. The 2016 network: build v1/systems/ni_2016.json from the bank's 2016 baseline (research run 1, about 84 rows dated 2016), using v1/tools/ the same way ni_today.json is made: hospitals, units, beds, ambulance stations, staff, social care. The old v4.1 Reform mode in archive/v4.1/ started from 2016; reuse its mapping where it helps. Add any missing 2016 figures with sources. Where none is published, add a grade D row flagged speculative, or leave it out and say so.
2. Real yearly figures 2016/17 to 2025/26 for the year-end comparison: A&E 12-hour waits (Type 1), Category 2 mean response, delayed discharge beds, waiting list, crew hours lost. Where a year has no published figure, record that, and the game will show "no published figure". Never invent one.
3. Real events by year 2016 to 2026, dated: Stormont collapse 2017 to 2020, pay disputes and strikes, COVID-19 2020 to 2021, major reconfigurations, cyber and winter pressures. Check what the bank already has.
4. The options catalogue: bank/ni_options.csv (validated by scripts/check_bank.py). One row per real option, with these fields:
   - id, plain name, years available
   - source (document, year, section or recommendation, URL), evidence grade
   - the engine lever it uses, or "not modelled"
   - cost figure ids, a pros line and a cons line
   - the trigger (which problem makes it relevant)

   Sources to open and check:
   - Bengoa, Systems Not Structures (2016), and Health and Wellbeing 2026: Delivering Together (primary care multidisciplinary teams, elective care centres, stroke reshaping)
   - Elective Care Framework 2021 and its 2024 update (the bank has ni_ecf_2025_26_* rows; day-procedure centres, ring-fenced capacity)
   - No More Silos 2020 (urgent care centres, phone first, ambulance handover)
   - Power to People 2017, and adult social care reform
   - Mental Health Strategy 2021 to 2031 (crisis services)
   - nursing and midwifery training-place increases, international recruitment, agency staffing controls
   - Pharmacy First, and the stroke reconfiguration consultation (2019)

   Options the engine can't model yet (hospital at home, urgent care centres, elective day-procedure centres) stay in the catalogue marked "not modelled". Add them to docs/FEATURES.md.
5. Money figures by year: the Department of Health's capital budget and resource (running) budget, and Stormont's borrowing limit (Reform and Reinvestment Initiative) for a loan cap.

Log every new row in bank/changelog.csv. Run python3 scripts/check_bank.py; it must pass.

## Phase B: logic and bugs (v1/engine/nimode.js, v1/ui/ni.js, v1/ui/app.js and others)
1. The 2016 to 2026 clock. Northern Ireland mode loads ni_2016.json and labels years 2016/17 to 2025/26. Events come from the Phase A list, on their real dates. The par (what the player is graded against) becomes the real decisions applied in the model, not "NI today, no decisions". Back-test: with the real decisions applied, the model should roughly track the real 2016 to 2026 figures. The calibration is fitted to 2025/26, so early years may drift. Report that honestly in the Sources and method sheet, and never change an accurate figure to close a gap.
2. Several choices per round. No cap: money and staff are the only limits. The player ticks options into a basket that shows running totals (building money, one-off, yearly), then confirms. After each tick, recompute C.NI.options against the spec with the basket applied, so costs stack and options that no longer fit grey out with a reason. Add C.NI.chooseMany. The save holds a list per round, and replaySaved must still read old saves.
3. Grounded options. C.NI.options reads the catalogue instead of the fixed template (agency beds, train or abroad, home care, GPs or mental health, pause, plan, nothing). Each round, filter by year and eligibility. Rank by what went wrong this year (C.NI.yearMetrics against last year and the real figures). Show 4 to 6 options plus "do nothing". Each card shows why it is offered, its source, its pros and cons, and its expected effect from the evidence. "Not modelled" options appear greyed out with their source. Cite the review, never a party or minister.
4. Replace "Go back to planning" with "Commission a capital scheme": a new or rebuilt hospital, unit, emergency department or ambulance station. It is placed on the map, paid from building money, and opens after its real build time (build_weeks_*). The keep_open closure call stays with it.
5. Money, in two pots as in NI's real budget:
   - Building money: a new allocation every 1 April from that year's real capital budget. It lapses if unspent.
   - Running money: that year's real budget for staff, social care and theatres.
   - Loans: up to the real borrowing limit, for a scheme. Repayments come from later running budgets.
   - Running money can never move into building.

   Bug: o.yearly = Math.max(0, R1.cost - R0.cost) hides savings. Show net cost and savings. At the next year end, report what each choice actually did in the run (for example, "your home care packages freed about 40 beds a day, saving about £Xm").
6. The year end makes the problems plain, with the map in view. Replace the bottom-sheet decision screen with a floating panel: about 90% opaque paper, with the map lightly dimmed but still interactive behind it (pan, zoom, tap hospitals). On a phone it is a card over the lower screen; on desktop, a side column. The panel opens with the year's 3 to 5 biggest problems. Each says where, why and how bad, is pinned on the map, and flies there on tap. Each option says which problem it addresses and lights up the places it changes. The figures table folds away underneath, with the real figures for every year.
7. Pacing. Make the slowest speed about one week a second, so a year takes about a minute. Add issue stops: the clock eases to a halt on a significant issue, frames the site and pins a one-line caption. Issues are a first A&E overflow, an event starting, ambulances stacking, a hospital failing and a delayed-discharge peak. Allow at most 3 to 4 stops a year, ranked by severity. Stops wait for a tap in year 1 and carry on by themselves after that (a setting changes this). Add a thin year timeline with a marker per issue that you can tap to look back.
8. News pop-ups (v1/ui/news.js). Show one at a time from a queue, at least about 12 real seconds apart (not sim days), with repeats merged, none during an issue stop, and swipe or tap to dismiss. Every headline is also listed on the year-end panel.
9. Glitchy animation. Profile with checks/perf.js. Run the clock on requestAnimationFrame and draw positions between days, so things glide rather than jump. Make no automatic camera flights (nudge in ui/board3d/things.js) while the clock runs. Update only the parts of the page that change.
10. Remove the "I don't care what it costs" call (news.json calls.local_beds and the caller names it uses, C.NI.call, and retire bank rows v1_ni_call_beds and v1_ni_call_over_share with a changelog entry). Keep keep_open. Bug: the gate g.calls.length * 2 > y is a ratio over the whole game, so after quiet years it allows a call every year. Track the year of the last call instead.
11. Bug: after "Skip to end" it kept skipping every year. Rename the button "Skip to year end" in this mode. It acts on this year only and is ignored while the engine is running (G.busy).
12. Bug: it jumped to year 10 with no report card. Likely cause: X.lastDay() falls back to log.days - 1 when log.until is missing, and the first segment's X.startReplay may drop until. Verify it, fix it, and add a check that Skip from any year leads to that year's decision, or in the last year to the report card.
13. Bug: social care starts at 12,176 in Design (ui/care.js line 5: state.care = C.careToday(D); C.carePlan falls back to today when a spec has no social_care). Design and Clear start at 0 places and 0 packages. Today's figures are used only for NI today's par, and 2016's for Northern Ireland mode. Point the first-run hint at the Social care tab.

## Finish
Run the full check suite from CLAUDE.md. This run changes engine results on purpose: run node v1/checks/guard.js --update once at the end and log why in PROGRESS.md. Take mobile-portrait and desktop screenshots of a full ten-year Northern Ireland game, including a decision round and the report card, and look at them. Update NOTES.md, PROGRESS.md and the CLAUDE.md fix list. Report what is done, what data was missing, the back-test result for 2016 to 2026, and up to 5 questions for Matt.

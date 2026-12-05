# Catchment overnight run: test everything, fix everything, Daily crisis rework, visual pass (5 Dec 2026)

You are working on Catchment (repo `matthewmeredith4-bit/catchment`, branch `main`). Matt has gone to sleep and will not answer anything. **This is a fully autonomous run. Never stop to ask a question, never wait for confirmation and never end the session early while work in this brief remains.** When you are unsure, research it (web search, published sources, the repo's own docs), make the best-evidenced decision, record it, and keep going.

Read `CLAUDE.md`, `BRIEF.md`, `PROGRESS.md`, `NOTES.md`, `docs/FEATURES.md`, `docs/MODEL_SPEC.md` and `docs/briefs/2026-12-03-modes-and-decisions.md` before you start. Follow their rules except where this brief overrides them. Save this brief as `docs/briefs/2026-12-05-overnight.md` in your first commit.

---

## 0. How to work tonight

### Operating rules
1. **No questions, ever.** Where `CLAUDE.md` says to ask Matt or "say so before building", decide yourself and log the decision instead. This override applies to the whole run.
2. **Research instead of guessing.** If a figure, effect size, real event or design choice is uncertain, search for it. Prefer, in order: NI official statistics (DoH NI, NISRA, NIAS, HSC trusts, PHA, NI Audit Office), UK official sources (NHS England, ONS, UKHSA, RCEM, NHS Providers, King's Fund, Nuffield Trust, Health Foundation, UK COVID Inquiry), then peer-reviewed papers. Open every source page you cite. Add what you find to `bank/` (source, URL, table or page, date accessed, grade, `notes`, and a `changelog.csv` row), then use it. If the research is thin, add it as grade D, `"speculative": true`, with a modest effect, and carry on. Never invent a figure without labelling it as an assumption.
3. **Golden rules still apply.** The data bank is the single source of truth. Never change an accurate existing figure to make the game more fun. Stay politically neutral. Use invented names in headlines and calls. Don't count COVID deaths. Use British English.
4. **Log every decision you make for Matt** in a new `PROGRESS.md` section, "Session 8 (5 Dec 2026, overnight): decisions made without Matt". Give one line per decision: what you chose, why, and the source.
5. **Keep a running log so you can resume.** After every finished item, update `PROGRESS.md` (what's done and what's next) and commit. If your context gets compacted, re-read `PROGRESS.md` and this brief and carry on from the next unfinished item.
6. **Use subagents.** Use them for parallel research and for fresh-eyes review of screenshots, where an agent that didn't make the change reviews it. Do the building yourself.
7. **Order of priority if time runs short:** Phase 1 → 2 → 3 → 4 → 5 → 6 → 7. Never leave `main` broken. Phase 8 (final checks, report, merge) always happens last, whatever else is unfinished.

### Safety net (do this first)
- `git tag pre-overnight-2026-12-05 && git push origin pre-overnight-2026-12-05`. Matt can roll back to this.
- Work on the branch `overnight-2026-12-05`. Commit small and often, and push the branch regularly.
- **Results guard.** Before any change, save the engine results for a fixed set of runs to `v1/out/guard_baseline.json`: the NI-today back-test (no player action) for seeds 1–5, the ten-year report-card grades for NI today, and the `ni_mode.js` scripted strategies. Write `v1/checks/guard.js` to compare current results with the baseline. Run it after every change.
  - Phases 1 and 2 (bug fixes) may only move these results if the fix corrects a real engine bug. Log every such case with before and after numbers.
  - Phase 3 changes the NI-mode balance on purpose. After Phase 3, regenerate the baseline and log the new numbers.
  - Visual work (Phases 5 and 6) must never move them.
- **Full check suite after every change** (from `CLAUDE.md`): bank check, build, layers 0–7, `ui`, `ni_mode`, `daily`, `outbreak`, `guard`, then `verify_v1.js` at the end of each phase. Never commit with a failing check. If you can't make a fix pass after 3 honest attempts, revert it, log it as "left for Matt" with what you tried, and move on.
- **Going live:** at the end (Phase 8), if the full suite is green, merge `overnight-2026-12-05` into `main` and push. GitHub Pages serves `main`, so this publishes the game. If something late is still red, revert that item on the branch first, then merge everything that is green.
- After each phase, if the full suite is green, merge the branch into `main` and push, so finished work goes live even if the run stops early.

---

## Phase 1: Baseline and full test sweep

Goal: find every bug, rough edge and inconsistency in every part of the game before fixing anything.

1. Run the full suite and record the baseline. Install Playwright if needed (`npm i --no-save playwright && npx playwright install chromium`).
2. **Screenshot every screen** at three viewports: phone portrait 390×844 (touch emulation on), tablet 820×1180, desktop 1440×900. Save them to `docs/reviews/2026-12-05/before/`.
3. **Scripted full playthroughs**, with screenshots at each step:
   - Menu → each mode → back to the menu.
   - **Design:** place, drag, resize, remove, clear, undo; overspend; spam hospitals; run 10 years at every speed; pause during alerts; scrub the replay; report card; every info card; the Sources and method sheet.
   - **Northern Ireland:** every type of decision round, every option, "go back to planning", headlines and calls, save, reload, resume, trust-area focus.
   - **Daily:** play, submit, see the result, practise again, share line. (This gets reworked in Phase 4, so only log bugs here and don't fix them.)
   - **COVID-19, mosquito virus, 1348:** every measure, full run, score, back to the menu.
4. **Try to break it:**
   - a monkey test (2,000 random taps and drags per mode, on a fixed seed so it can be repeated)
   - double taps
   - resizing and rotating the window mid-run
   - the browser back button
   - reloading mid-run
   - storage blocked
   - very slow CPU (Playwright CPU throttling ×4)
   - 10 years at top speed
   - keyboard-only use
5. **Check it against the standards:**
   - **Visual rules** in `CLAUDE.md`: banned patterns, the palette, one typeface, tabular numbers, nothing overlapping, amber and red only for pressure.
   - **Colour blindness:** simulate deuteranopia, protanopia and tritanopia on key screenshots.
   - **Contrast:** WCAG AA for text.
   - **Tap targets:** at least 44 px.
   - **Performance:** frame rate during the busiest replay on phone and throttled CPU (target 60 fps, floor 30); load time.
   - **Console errors:** none in any mode.
6. **Check content:**
   - Every number can be tapped and shows its value, source and grade.
   - Every source link resolves. Use web fetch, and try to resolve the links `docs/verification.md` lists as blocked. Replace dead links with the same figure from an official mirror or archive.
   - British English throughout.
   - No real names in news or calls.
   - The COVID mode shows no deaths anywhere.
   - Text is consistent across modes.
7. **First 30 seconds:** for each mode, can a first-time player tell the goal and their first action within 30 seconds with no instructions? Note every place where they can't.
8. Write everything to `docs/reviews/2026-12-05-test-sweep.md` as one numbered list. Mark each item **P1** (crash or broken), **P2** (wrong or confusing), **P3** (polish), with steps to reproduce and a screenshot.

## Phase 2: Fix the sweep list

Work through it P1 → P2 → P3, one commit per fix (`Fix #n: …`), with the full suite and the guard after each. Add a regression check for every P1 (in `ui.js` or a new check file). Tick items off in the sweep document.

## Phase 3: Open decisions (decided for Matt tonight)

Matt's steer: he wants it **grounded in reality first**, then **more strategic, more engaging and slightly more impressive**. Apply these decisions, with research where marked.

1. **Beds win every time in Northern Ireland mode → keep beds effective, but make them cost what they really cost.** The occupancy evidence stays. Research and add, with sources:
   - **Staffing.** Each staffed bed needs nurses and doctors from the limited staff pool. Use NI nurse-to-bed and vacancy figures; use the RCN and NI workforce statistics if the bank lacks them.
   - **Lead time.** New beds take months to open, and staff take longer to train than to hire.
   - **Agency staff.** Cap agency fill at a realistic share, and charge the agency premium using NI agency spend figures.
   - **Diminishing returns.** The mortality benefit of extra beds falls once occupancy drops below roughly 85–92%. Check the literature, for example the Bagust et al. occupancy work and RCEM figures, and use what it supports.

   Then rerun the scripted strategies, adding "always beds", "always staff", "always social care", "always GPs/community", "balanced" and "random". **Target:** at least three different strategies each finish best in some seeds or event sequences, and none wins every year. If the evidence can't produce that honestly, leave the evidence as it is and report the result. Don't force the balance.
2. **How many rounds?** Keep a year-end round every year. Cap major-event rounds at **4 per ten-year game**, spaced out by the seed, so each one matters.
3. **COVID score weights: keep a single score.** It's more competitive and shareable. Keep the current weights (admissions 40%, five costs at 12% each), with the six-part breakdown on tap, labelled as a value judgement (grade D).
4. **COVID fade and cap: keep them for the Beta.** If a quick search finds solid NI or UK seroprevalence and vaccination-coverage figures, add a simple immunity term: a share of the population immune from infection and vaccination, which reduces the effective spread. Grade it B or C, keep its effect modest and test it. If not, leave the current fade and cap and document why.
5. **Daily puzzle pieces:** replaced by the crisis format in Phase 4.
6. Any other entries under "Things for Matt to decide" in `PROGRESS.md`: decide each one using the same steer, and log your decisions.

## Phase 4: Catchment Daily rework, crisis response (replaces the current Daily)

The current Daily (placing pieces, a twist, travel-time score) is replaced. Move its code to `archive/daily-v1/`. Keep the date numbering (`v1_daily_epoch`), so the puzzle numbers carry on.

### The idea
Every day, one big disruption hits one area of NI. The player **does not build or rebuild anything**. They respond with a small hand of **temporary crisis measures**, played over a few turns, to get the area's health services through the next 72 hours. It should feel like a **chess puzzle**: everything is visible, nothing is random, there's one best line, the obvious move is often a trap, and timing matters as much as choice. It must be playable by anyone, in under 5 minutes.

Design reference: **Into the Breach**. Every threat is shown before it happens, so the puzzle is pure planning. Show what the crisis will do next turn (a road about to close, the forecast surge) on the map before the player commits.

### Format
- **The board:** one trust area (or part of one), zoomed in on the real map, with its real hospitals, towns, roads and current demand from the bank.
- **The crisis:** one of a library of disruptions, grounded in real events where possible. Research and verify each one, and record the real event, date and source in the bank. Use these candidates, and keep the ones you can verify:
  - North West floods, August 2017 (Derry and Strabane, closed roads)
  - Fermanagh floods, winter 2015/16
  - Storm Éowyn, January 2025 (power cuts across NI, hospitals on generators)
  - the NI Water supply crisis, December 2010
  - Storm Ophelia, October 2017
  - the July 2022 heatwave
  - the December 2022 to January 2023 strike days (nurses and ambulance staff)
  - the winter 2022/23 flu and Strep A surge
  - a major road closure (for example on the A5 or M1)
  - a cyber attack taking records and IT systems offline (use the 2017 WannaCry NHS impact and the 2024 Synnovis pathology attack as UK precedents)
  - a major incident with many casualties at once (use an invented, non-specific scenario; never a real attack)

  Each crisis is a scripted, deterministic timeline over 72 hours: what closes, what surges, when, and by how much, with every effect from the bank.
- **The hand:** 6–8 measure cards drawn from a library of real temporary measures. Use the NHS and HSC escalation frameworks (OPEL/REAP, regional escalation, mutual aid, HSC winter and surge plans) and published evaluations. Candidates:
  - divert ambulances to another hospital
  - hospital ambulance liaison officer / ambulance cohorting
  - open escalation beds
  - cancel or pause planned surgery
  - redeploy staff from another site
  - mutual aid from a neighbouring trust
  - discharge-to-assess / early discharge to step-down beds
  - extended GP out-of-hours / Pharmacy First
  - urgent care or minor injuries pop-up
  - agency or bank staff surge
  - hospital at home / virtual ward
  - mental health crisis team outreach to keep people out of A&E
  - military aid to the civil authorities (MACA) for logistics in a flood or storm
  - generators and fuel priority for power cuts
  - helicopter / air ambulance transfer
  - public messaging ("use A&E only for emergencies")

  **Every card has a real effect, size and source from the bank, and a real cost or knock-on effect.** For example, cancelling surgery adds to the waiting list, diverting overloads the receiving site, redeploying weakens the donor site, and escalation beds are less safe and cost more. Weak evidence is grade D, speculative, with a modest effect.
- **Turns:** 4 turns: Hour 0, Hour 12, Day 2, Day 3. Each turn the player plays 0–2 cards, with at most 4 cards in total. Some cards only work if played before something happens (for example, MACA before the road closes). Some take a turn to start working. Some can only be played once the crisis has started.
- **The goal:** one plain target per puzzle, shown in one line. For example: "Get through 72 hours with no ambulance waiting over 2 hours to hand over", "Keep every A&E below 12-hour waits", or "No hospital runs out of power". Show one number on screen that goes up or down live as the timeline plays.
- **Simulation:** a short deterministic crisis model in `v1/engine/daily.js`, with hourly or 6-hourly steps, reusing engine parts where sensible (handover delay, beds, flow). No random numbers at play time. The puzzle is fully determined by its number.
- **Difficulty:** Monday is easy (1 crisis effect, 6 cards, generous target). Sunday is hard (2 overlapping effects, 8 cards, tight target, at least one trap card).

### The solver (puzzle quality, the most important part)
- Brute-force every legal line (card choice × timing). This is small enough to solve exactly.
- **A puzzle can only be released if:**
  - the best line reaches the target;
  - the most "obvious" line fails or scores clearly worse — that is the greedy line, playing the strongest-looking card first, or "divert everything to the nearest big hospital";
  - the best line is unique, or every equally good line is listed;
  - at least one card is a sensible-looking trap;
  - at least one decision depends on timing.
- Generate and validate puzzles #1 to #400 offline, and save them to `v1/daily/puzzles.json` with their best line(s). Reject and regenerate any puzzle that fails the rules above. Report the pass rate.

### After you submit: the solution and why
- Lay out your moves and the best line side by side, turn by turn, like a chess move list.
- Mark each of your moves like chess analysis: **!** good, **!!** brilliant (matched a non-obvious best move), **?** inaccuracy, **??** blunder.
- For every move, give a one-line "why" **generated from the simulation, not written by hand**: remove that move from the line, re-simulate, and state the difference. For example: "Cancelling planned surgery at Hour 0 freed 38 beds before the surge peaked on Day 2. Without it, handover waits passed 2 hours on Day 2."
- Replay both lines on the map, one after the other or side by side, so the player sees where their version broke.
- Results: 1–3 stars against the best line, one real lesson from the bank about this kind of crisis with its source (ideally the real NI event it's based on), and a spoiler-free share line, e.g. `Catchment Daily #37 🌊 ★★☆ 3 moves`. Emoji are allowed in the share text only.
- One attempt counts. Players can practise after. No streaks or leaderboards.

### Tie-in
Put the measure-card library in a data file (`v1/daily/measures.json`), with effects pointing at bank rows. Northern Ireland mode's major-event rounds should offer the same crisis cards where they fit (for example a storm event), so both modes share one library.

### Check
Rewrite `v1/checks/daily.js`. It must check that:
- all 400 puzzles pass the release rules;
- the play-through matches the solver;
- the "why" lines are generated for every move;
- the screens work on phone and desktop;
- the share line works;
- the first answer is the one that counts.

## Phase 5: Visual Part B (in the current paper-map theme)

Matt will do a separate, bigger visual run later. Tonight, build `docs/FEATURES.md` Part B **in the existing Ordnance Survey paper-map theme**, keeping everything restylable (CSS variables, classes, no inline styling). Read section F below for the direction. Build in this order:

1. **B3 Map crowding.**
   - A Belfast inset box in a corner, like a real OS sheet inset, showing Belfast's hospitals at a larger scale.
   - Semantic zoom: at NI level, nearby sites cluster; zooming or tapping expands them.
   - Labels nudged so nothing overlaps.
   - Fix the real Belfast geography while you're there (the v1.1 note about Mater/Royal misses). Use real site coordinates.
2. **B4 Restyle the new screens** (menu, decision rounds, headlines, calls, health bars, info cards, the new Daily) so they look like part of the map, not web forms.
3. **B1 Queues drawn as people.** Show the A&E queue as small figures lining up outside each hospital, held ambulances as small vans in a row, and moved patients as dots travelling along roads. These must stay readable and fast on a phone; cap the number drawn and add a count when it overflows.
4. **B2 Close-up of a struggling hospital.** Tap an overloaded hospital to open a cutaway: A&E, wards, beds held by people waiting for care, and ambulances outside. Every number in it can be tapped.

Also build the **quick wins** marked ★ in section F. Fresh-eyes review: after each item, a subagent compares the before and after screenshots against `CLAUDE.md`'s visual standard and section F, and you fix what it flags. The results guard must not move.

## Phase 6: Remaining v1.1 items (if time remains)

1. **ICU surge and staff absence in outbreaks:** NI critical-care surge capacity and staff-absence rates during COVID waves. Research them, add to the bank, add to the COVID model with modest effects, and test.
2. **Western Trust data basis:** check whether all trusts now publish on the new basis. If they do, move to it. If not, leave it and note it.
3. Anything else in `PROGRESS.md`'s v1.1 list that needs no new modes.

## Phase 7: Docs

- Save section F as `docs/design/visual-ideas.md`, adding anything you learned tonight. Mark what was built tonight and what is left for Matt's visual run.
- Update `NOTES.md` (what changed, the model in plain English, back-test, known weaknesses).
- Update `docs/FEATURES.md` statuses, `CLAUDE.md`'s Done list (session 8), and `bank/README.md` if new rules were added.

## Phase 8: Final checks, report and going live (always do this)

1. Full suite, guard, `verify_v1.js` clean.
2. Take "after" screenshots of every screen at all three viewports in `docs/reviews/2026-12-05/after/`. Build `docs/reviews/2026-12-05/compare.html`, a simple page showing each before and after pair.
3. Write `docs/reviews/2026-12-05-overnight-report.md`, short and in plain English:
   - what was fixed (counts by P1/P2/P3);
   - what was left and why;
   - every decision made without Matt;
   - every new bank row, with its grade;
   - the Daily solver pass rate and three sample puzzles with their best lines;
   - the NI-mode strategy results before and after Phase 3;
   - anything you wanted to change but the golden rules stopped.

   End with a **"Play this first" checklist** for Matt: about 10 minutes, in order.
4. Merge into `main` and push (see Safety net), then check the live page at `https://matthewmeredith4-bit.github.io/catchment/` loads after Pages updates (wait and retry for up to 10 minutes).
5. Final message in the session: three lines covering what's live, the report path and the top three things for Matt to look at.

---

## F. Visual and interaction direction (for tonight's Part B and Matt's later visual run)

Overall feel: **a beautifully printed map that has come to life.** It should be calm, crafted and warm, not a dashboard or an "AI app". Restraint like Mini Metro, satisfaction like Dorfromantik, honesty like a good data graphic. Items marked ★ are quick wins to build tonight. The rest is for Matt's visual run.

### Look
- **Paper and ink.** Warm paper background with a very faint grain (SVG noise at about 3% opacity), ink-coloured line work, and colour used sparingly. Suggested starting palette, to be refined and colour-blind-checked:
  - paper `#F4EFE4`
  - ink `#2B2A28`
  - secondary ink `#6E6A62`
  - water `#A9CBDA` (deep `#5B8DB0`)
  - land tint `#E6E8D2`
  - roads `#D9A066`
  - calm / capacity `#2F7F7A`
  - amber pressure `#E0A019`
  - red pressure `#C2412D`
- **Type.** One serif for place names, lettered like a real map (small caps for counties, italics for water such as *Lough Neagh*), and one clean humanist sans for the interface with tabular numbers. Self-host free fonts (for example Source Serif and Inter, or IBM Plex Serif and Sans).
- **Marks.** Hospitals as simple geometric symbols sized by beds, like an OS symbol legend. Patient types keep their shapes (● ▲ ■ ◆ ▬). No clip art, emoji or 3D.
- **Pressure is drawn, not written.** Ring thickness, hatching density and queue length show strain. Colour reinforces them but is never the only signal (colour-blind safe).
- ★ **Health bars** as thin ruled bars under each hospital that fill with hatching, turning amber then red, with the exact figure on tap.

### Motion
- ★ **One easing curve everywhere** (ease-out cubic, 180–400 ms). The camera glides when focusing an area. No bounce except a single soft overshoot when placing.
- **Patients move along real road lines**, not straight lines, as small dots that bunch visibly when things back up.
- ★ **Numbers roll** like an odometer when they change, rather than jumping.
- When a hospital tips into red, give one slow pulse. Don't flash continuously.

### Interaction feel (the small things)
- ★ **Buttons:** on press, the button sinks 1–2 px and its ink edge thickens (about 80 ms), then springs back on release. Disabled buttons look printed in faded ink. No glow, gradient or heavy shadow.
- **Placing a hospital:** it snaps to the nearest allowed town with a slight magnetic pull. On drop, the symbol "stamps" down with a tiny ink spread, and its catchment floods out as a soft watercolour wash showing who it now covers. Before you drop, the live preview shows travel-time changes on nearby towns (like Islanders' score preview).
- ★ **Undo:** the last mark is "rubbed out" with a quick eraser fade.
- **Tap any number** to get a small paper tag folding out: value, source and grade stamp (A–D in a small circle, like an inspection stamp).
- **Optional sound, off by default:** pencil scratch on place, paper rustle on cards, a soft bell at year end. **Optional haptics** on Android: a light tick on snap.
- **Guided first minute:** a single hand-drawn pencil circle around the first thing to do, which disappears once it's done.

### Screens
- **Menu:** the cover of a folded OS map: title, a small NI outline, and four modes as legend entries. Not a grid of cards.
- **Decision rounds** (NI mode): two or three paper memos laid on the map ("From: Department of Health"), each showing cost, delay and an evidence-grade stamp. Choosing one stamps it APPROVED.
- **Headlines:** a newspaper strip sliding in from the edge, in a column rule and serif headline, never covering the controls. **Calls:** a small line-drawn handset that rings, with the call transcript as a note.
- **Report card:** a typed letter on Department letterhead (invented) with "Well done… however" and the four grades as rubber stamps.
- **Hospital close-up (B2):** a simple isometric or cutaway line drawing, like an architect's section: A&E, wards and car park with vans, filling with figures.
- **Daily:**
  - the zoomed area map as a "situation board", with the flood spreading turn by turn as a blue wash and closed roads as red dashes;
  - the coming threat shown as a faint outline before it lands (Into the Breach style);
  - cards as a hand of index cards at the bottom, played onto a 4-slot timeline strip;
  - the results screen as an annotated move list (!, ?, ??) next to the best line, with a replay toggle.

### Games worth studying (for feel, never to copy)
- Mini Metro and Mini Motorways: restraint and motion.
- Dorfromantik and Islanders: placement satisfaction and score preview.
- Into the Breach: fully telegraphed threats, which suit the Daily.
- Frostpunk: decisions under pressure and laws with real downsides.
- Two Point Hospital: readable queues.
- Plague Inc.: news ticker pacing.
- Townscaper: tactile joy.
- Wordle and the NYT games: daily ritual and share line.
- Chess.com puzzle review: move annotations and showing the best line.

### Accessibility
- Shapes as well as colours.
- WCAG AA contrast.
- 44 px tap targets.
- A "reduce motion" setting that turns off pulses and flow animation.
- Keyboard access for every control.

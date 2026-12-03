# Catchment — next run: modes, decisions and fixes (3 Dec 2026)

Read `CLAUDE.md`, `BRIEF.md`, `PROGRESS.md` and `docs/FEATURES.md` first and follow their rules, except where this brief overrides them. Save this brief as `docs/briefs/2026-12-03-modes-and-decisions.md`.

**Overrides (Matt's decisions, 3 Dec 2026):**
- Build beyond Layer 7 for the items below. Everything else in "Do not build beyond Layer 7" still stands.
- Golden rule 4: drop the dedication from the COVID content note (see A6). Update rule 4 in `CLAUDE.md` to match. The other parts of rule 4 stay.
- Visual design is out of scope. Matt will redesign the visuals himself later. Build everything below in plain, functional styling that is easy to restyle. Use classes and CSS variables, and avoid inline styling. Don't spend effort on looks.

Work in the order below. After each item, run the full build and test sequence from `CLAUDE.md`. Commit with a clear message and push to `main`. Log every new or changed figure in `bank/` with a source, a grade and a `changelog.csv` row. Don't invent figures. If evidence is missing, leave the option out or mark it `"speculative": true` with a modest effect, and list it in `PROGRESS.md`.

## Part A — build now

**A1. Bug: news alerts cover the pause button.** During a run, the banner or alert at the bottom blocks the Pause button. Alerts must never cover the controls. Put alerts where they can't overlap the play/pause/scrub controls, on both phone and desktop, and add a check for this.

**A2. Opening menu.** The game opens on a clean menu with one card per mode. Each card has a name and one line of description, and there is no tutorial screen.
- Design: Build NI's health system from scratch and run it for 10 years.
- Northern Ireland: Take charge of today's real system. Make a decision each year and deal with the fallout.
- Daily: One five-minute puzzle a day. Same map for everyone.
- Outbreak (Beta): opens a sub-menu with one line per scenario: COVID-19 in 2020, a new mosquito-borne virus, and the Black Death in 1348.
Every mode needs a way back to the menu.

**A3. Clear board (planning stage).** Add a Clear button with an "Are you sure?" confirmation and a full refund. Also add Undo for the last item placed.

**A4. Northern Ireland mode: yearly decision rounds.** Start from NI today, the same as "Load NI today". At the end of every simulated year, pause and show a short report: how each part of the system performed against the previous year and against NI's real figures. Then offer 3–5 options to choose from, for example: go back to planning (build, resize or remove a hospital or unit, showing its cost); hire or train more staff, where training pays off only after a realistic delay; invest in social care or GP capacity; do nothing.
Also trigger a decision round straight after a major event such as an outbreak, a budget shock or a service failing. Only major events count. Smaller events go into the yearly report.
Rules:
- Every option's effect comes from bank rules or figures, with a grade. Each option shows its cost, its delay and its source on tap.
- Every option has a real cost or downside, so no option is obviously right. "Do nothing" must be a reasonable choice in some years.
- "Go back to planning" returns to the map with the build tools. The options are shortcuts that change things on the map. They don't replace the map.
- Add a check that runs scripted strategies (always do nothing, always choose the most expensive option, always choose staff, random). No single strategy should dominate every year. Report the results in `PROGRESS.md`.

**A5. Pressure: headlines and calls (Northern Ireland mode first).** Show short news headlines and "phone calls" that react to how the system is doing.
- Both bad and good: praise for a good year, criticism for a bad one.
- Some pressure should tempt the player into bad choices. For example, a local representative demands that a small hospital stays open, or a headline attacks a sensible closure. If the player gives in, it shows in the results.
- Invented names only. Use invented newspapers and invented representatives. Never name a real politician, outlet, clinician or patient. Base the stories on the kinds of events that really happen in NI.
- Show at most one or two at a time, more often as things get worse. They must never cover the map controls (see A1).
- Keep the text in a data file so it can be edited without touching code.

**A6. Outbreak modes, marked Beta.**
- COVID-19: replace the content note with one short factual line in a small strip that doesn't cover the map: "Replays COVID-19 hospital admissions in Northern Ireland, week by week, February 2020 to May 2022, using published data." No dedication.
- COVID-19 measures: fix the hospitals as they were in 2020, with no building. The player chooses measures that real countries used, taking the list from the Oxford COVID-19 Government Response Tracker. Include: lockdown timing and strictness; school closures; masks; test and trace; protecting care homes; shielding; extra ICU or field hospital capacity; pausing planned surgery; border controls; vaccine rollout speed.
  How each measure works:
  - Effects are ranges, graded B or C, taken from the published estimates of how much each measure worked (for example Brauner et al., Science 2021, and Haug et al., Nature Human Behaviour 2020). Show the range and the source on tap.
  - Include the costs of measures: missed planned treatment and cancer referrals, school days lost and economic cost. "Lock everything down at once" must not be the best strategy.
  - Border controls must show NI's real constraint, the open land border with the Republic of Ireland.
  - Don't count COVID deaths (Matt's decision, 3 Dec 2026). The score is COVID hospital admissions, compared with NI's real weekly admissions, plus the costs listed above. If admissions can't be modelled well enough for a measure, say so in `PROGRESS.md` instead of falling back to deaths.
- Mosquito-borne virus: unchanged apart from the Beta label.
- Black Death: becomes a 1348 historical scenario using medieval methods: religious houses caring for the sick, keeping ships out, fleeing towns, and burying the dead. Label it clearly as a historical novelty with rough figures (grade D, speculative). Keep it short and simple, and don't let it touch the main model's calibration.

**A7. Daily mode.** A puzzle of under five minutes. Everyone gets the same puzzle each day, using a date-based seed.
1. Today's area: one trust area, with its real towns and demand.
2. Today's pieces: a small fixed set, for example 2 hospitals, 1 stroke unit and 4 staff teams.
3. Today's twist: one rule for the day, for example a named hospital closed for repairs, or a winter surge.
4. Place and submit. Scoring is instant, from the travel and flow parts of the engine, with no ten-year run.
5. Result: 1–3 stars against the best answer, found in advance by a solver; one real fact from the bank, with its source; a spoiler-free share line, for example `Catchment #34 ●▲■ ★★☆`.
Difficulty rises from Monday to Sunday. One attempt counts, and players can practise after. No streaks or leaderboards yet. Add a check that every generated puzzle has a solver answer and a 3-star score that can be reached.

**A8. Focus on a trust area.** Tapping one of the five trust areas zooms the map in. Health, queues and the report then show only that area. Tapping outside goes back to the whole of NI. This works in every mode.

**A9. Hospital health and overflow (logic only).** Each hospital needs a single health value, from comfortable through stretched to overflowing, that is easy to read on the map. A plain bar is fine for now. When a hospital overflows, show where its patients go: the queue outside, the ambulances held, and the patients moved to the next hospital. Replace the unlabelled red queue columns with this, and make it tappable to explain what it means. Matt will restyle it as people in the design phase.

**A10. Info cards with three layers.** Every building and service (hospitals, A&E, stroke, heart, trauma, ICU, mental health, GPs, ambulances, social care, staff) gets a card with three layers, each opened one tap at a time:
1. In the game: what it does, in one line with numbers.
2. In real life: one line about real NI figures, from the bank.
3. The evidence: the source link, the grade and a one-line summary of what it found.
Show a card the first time its problem appears on the map, for example the mental health card when someone in crisis is first stuck in A&E. Keep unlocked cards in a "What you've learned" collection that also works as a list of sources. Stay neutral: give facts and trade-offs, never blame. Keep the card text in a data file.

**A11. Smaller polish.**
- Speed controls (1×, 2× and 4×) as well as pause.
- Save and resume a run or a design. Use localStorage wrapped in try/catch, and the game must still work if storage isn't available.
- In Northern Ireland mode, the report card has a "compared with what really happened" line.
- Check every new screen on a phone in portrait as well as on desktop.

## Part B — record for the design phase, don't build
Add these to `docs/FEATURES.md` with status "planned (design phase)":
- Queues drawn as people: dots that queue out of A&E and along the road, getting darker the longer they wait, and moving to the next hospital when one overflows.
- Close-up of a struggling hospital: ambulances lined up, trolleys in the corridor and the waiting room. This is where headlines and calls hit hardest.
- Map crowding: zoom levels, grouping nearby Belfast sites at the overview level, and nudging site positions slightly apart for readability.
- Restyle of the health bars, headlines, decision rounds, menu and info cards to Matt's new visual design.

## Finish
- Update `NOTES.md`, `PROGRESS.md` (with a "Decisions for Matt" list) and the Done list in `CLAUDE.md`.
- End with a short summary for Matt covering: what changed; how to try each mode in 10–15 minutes; known weaknesses; up to 5 questions for him.

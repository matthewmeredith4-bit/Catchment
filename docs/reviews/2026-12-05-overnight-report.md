# Catchment overnight run: report (5 December 2026)

Branch `overnight-2026-12-05`, merged to `main`. Roll back to the branch `pre-overnight-2026-12-05` (commit `8977bc7`) if needed. Brief: `docs/briefs/2026-12-05-overnight.md`. Full log and every decision: `PROGRESS.md`, session 8. Before and after, side by side: `docs/reviews/2026-12-05/compare.html`.

**Live:** <https://matthewmeredith4-bit.github.io/Catchment/> (checked after the merge: commit `751ed2c` deployed, the menu, the font and the Daily load with no errors). The address needs the capital C: the lower-case address in the brief gives GitHub's "Site not found" page, because the repository is named `Catchment`. `docs/HOSTING.md` now gives the right address.

## Play this first (about 10 minutes)

1. **Phone, menu (30 seconds).** Open the game on your phone. The menu is now a map cover. Rotate the phone: nothing should leave the screen.
2. **Daily (3 minutes).** Tap Daily. Read the two threats, pick up to two cards a turn, play four turns. Afterwards read "Your moves" against "The best line" and the one-line lesson, and press Replay the best line. Does it feel like a puzzle with one right idea?
3. **Design, a run (2 minutes).** Menu, Design, Load NI today, Play 10 years at 4×. Watch Belfast: hospitals are nudged apart, bars are hatched when stretched, vans and dots show queues. Tap an overflowing hospital for the cutaway. Is it clear which hospitals are in trouble?
4. **Northern Ireland mode (3 minutes).** Run year 1. The round is a memo: answer the phone call, then Choose. Open Sources on "Open 50 beds": it should show the agency limit and the 26-week lead time. Play on until a major event opens a round and look for "Pause planned operations".
5. **COVID-19 (1 minute).** Outbreak, COVID-19. Check no deaths are mentioned anywhere; run the measures as they happened and open the score's six parts. "As happened" should score 1.00.

## What was done

| Phase | Result |
| --- | --- |
| Safety net | Rollback branch, working branch, results guard (`v1/checks/guard.js`, 2,231 engine values) |
| 1 Test sweep | 71 faults found from 114 screenshots, two fresh-eyes reviews and break-it tests (`docs/reviews/2026-12-05-test-sweep.md`) |
| 2 Fixes | **41 of 71 fixed: 9 of 9 P1, 26 of 41 P2, 6 of 21 P3** |
| 3 Open decisions | Beds sized by real staff limits; four major-event rounds; COVID-19 single score and immunity |
| 4 Daily | Rebuilt as a crisis-response puzzle with a solver; 400 puzzles published |
| 5 Visual Part B | B1, B2, B4 first versions; B3 without a Belfast inset; quick wins; font self-hosted |
| 6 v1.1 items | Staff absence and the real intensive care surge in COVID-19; Western Trust basis checked and left |
| 7 Docs | `docs/design/visual-ideas.md`, NOTES, FEATURES, CLAUDE.md, bank README |
| 8 | Full suite, guard and verification green; after screenshots; this report; merged |

## What was left, and why

**P2 (wrong or confusing), 15 open**
- #10 No goal or score on any planning screen
- #13 No place names and no key on the map
- #24 Info cards take over and go stale
- #25 Old alerts stay up
- #27 "Jump to first A&E overflow" is cut off
- #29 Reloading mid-run loses everything without warning
- #32 Developer text reaches players
- #33 Not every number can be tapped
- #36 COVID-19: the goal is hidden and the measures are a form
- #38 Mosquito virus is indistinguishable from Design
- #39 1348: the map plays no part
- #44 Top bar reflows
- #47 Side panels are walls of text
- #48 Site names are not the hospitals' names
- #50 Source links that refuse automated checks

**P3 (polish), 15 open**
- #52 Contrast: the menu's sub-line is 4.39:1 (needs 4.5); disabled buttons are 2.35:1 (allowed by WCAG, but "Undo" looks broken rather than unavailable). M
- #53 Stepper rows wrap: the "+" drops under the number on long labels; number boxes lack thousands separators ("12176"). `desktop-05`, `desktop-11`
- #54 Buttons touch with no gap: "About hospital beds" and "Build a hospital here"; the info card's three buttons; Menu and Save in the round; Give in and H
- #55 Trust focus: the dashed outline is a straight-sided hull that cuts across the coast and Lough Neagh; no trust name on the map. `desktop-14`
- #56 The map is not fitted to its pane on phone: wide empty bands above and below NI while the panel is starved. `phone-03`
- #57 Clear dialog: buttons 33 px; the grey scrim reads as the dark style for a moment. `phone-06`
- #58 "Save" sits in every header with no visible state, including Daily and the outbreak scenarios
- #59 Header alignment: the Beta chip wraps onto its own line (`phone-36`); the decision round has a different header from every other screen
- #60 Tables are cramped at 390 px: Sources and method's Note column wraps to nine lines; the COVID report's five columns are cut. `phone-13`, `phone-35`
- #62 1348: "Play 1348" stays the primary button after the result with no "try again" cue; five Evidence buttons stack under the options
- #64 The scrub bar's red ticks are unlabelled and bunch at the far left
- #67 Text is inconsistent across modes: "Back to planning" (Design, COVID-19), "Finish planning and carry on" (NI); "A&E" spaces and "ED" in source labels
- #68 Number inputs accept any size; typing a huge number is refused with the budget message, which is right, but the box keeps the refused number until red
- #69 The first-overflow banner pauses the run and needs "Carry on" (71×23 px) each time a new run starts
- #70 The Sources and method sheet opens scrolled to the top but its Close button floats over the first heading on phone

Why: none of these breaks the game. Most are design choices better made by you in the visual run (place names and a key on the map, the phone header, COVID-19's nine drop-downs, the 1348 and mosquito-virus screens, hospital names against site names) or need a decision (a live score while planning, an automatic save against reloads). Several are part fixed and say so in the sweep list.

**Also left**
- A true Belfast inset and real Belfast geography (B3). Nudging and leader lines only.
- From the v1.1 list: heatwave and major-incident events in the 10-year run, social care by area, care staff as a staff group, theatre staff from the staff pool, the demand recalibration. Each needs new data or would move the frozen calibration.
- The five prototypes on the `prototypes` branch were not touched.

## Northern Ireland mode strategies, before and after Phase 3

Scripted strategies over seeds 1 to 4 (`v1/out/ni_strategies_before.json`, `v1/out/ni_strategies_after1.json`). The index is the ten-year mean against doing nothing (lower is better).

| Strategy | Before: index | Before: grades (seeds 1 to 4) | After: index | After: grades |
| --- | --- | --- | --- | --- |
| Do nothing | 1.000 | CCCC CCCC CCCC CCCC | 1.000 | CCCC CCCC CCCC CCCC |
| Always beds | 0.886 | BACC BACC BACC BACC | 0.947 | BBCC BBCC BBCC BBCC |
| Always staff | 0.909 | BACC BACC BACC BBCC | 0.922 | BBCC BBCC BBCC BBCC |
| Always social care | 0.994 | CCCC CCCC BCCC CCCC | 0.977 | BCCC BCCC BCCC BCCC |
| Always community | 1.001 | CCCC CBCC CBCC CCCC | 1.002 | CCCC CCCC CCCC CCCC |
| Balanced | 0.896 | BACC BACC BACC BACC | 0.913 | BBCC BACC BACC BACC |
| Random | 0.908 | BACC BACB BBCC BACB | 0.947 | BBCC BBCB BBCC BBCC |

Before, "always beds" won over ten years in 3 of 4 seeds. After, "balanced" wins in all four; beds fell behind staff because quick beds run out of agency nurses after two rounds. Rounds per game fell from 15 to 19 to 10 to 13. Balance was not forced: community options still do about as much as doing nothing, because that is what the evidence in the bank supports.

## Daily: solver results

- 400 puzzles published (`v1/daily/puzzles.json`); every one is re-solved by the check and passes the release rule (a best line exists, at most three best lines, the obvious line misses the target, at least one card depends on timing).
- **First-try pass rate: 59.3% (237 of 400).** The rest were re-drawn with the same trust and crisis and a different timing or hand until they passed (895 candidates in all). First-try failures: the obvious line did as well as the best (149), no decision depended on timing (24), playing by the forecast found the best line on a hard day (28), more than three best lines (18).

Three samples (cards as card, turn; turns are Hour 0, Hour 12, Day 2, Day 3):

| Puzzle | Trust and crisis | Scored on | Do nothing | Obvious line | Target | Best line |
| --- | --- | --- | --- | --- | --- | --- |
| #5 (5 Dec 2026) | Northern: staff sickness, then a major incident | 12-hour waits | 389 | 199 | 181 | 164: divert and defence medics at Hour 0, agency nurses and escalation beds on Day 2 |
| #6 (6 Dec 2026) | Belfast: major incident and a strike | 12-hour waits | 387 | 213 | 206 | 199: divert and mutual aid at Hour 0, escalation beds at Hour 12, agency nurses on Day 2 |
| #12 (12 Dec 2026) | Northern: major incident and a strike | ambulance crew hours lost | 425 | 224 | 204 | 185: divert and mutual aid at Hour 0, cohorting on Day 2, escalation beds on Day 3 |

## New bank rows (81 new rows, 133 logged changes, all in `bank/changelog.csv` dated 2026-12-05)

| Group | A | B | C | D |
| --- | --- | --- | --- | --- |
| Daily (`v1_dly_`, 59 rows) | 10 | 11 | 2 | 36 |
| COVID-19 (`v1_cv_`, 12 rows) | 6 | 1 | 4 | 1 |
| Northern Ireland mode (`v1_ni_`, 6 rows) | 1 | 0 | 3 | 2 |
| Occupancy evidence (`v1_occ_`, 2 rows) | 0 | 2 | 0 | 0 |
| Reference, not used by the game (2 rows) | 2 | 0 | 0 | 0 |
| **All** | **19** | **14** | **9** | **39** |

The 39 grade D rows are the ones to look at: most are Daily crisis sizes and staff-cover times for which no published figure was found (how far a storm, strike or cyber attack slows discharges; how long overtime can cover escalation beds). Each is marked speculative, says so on tap, and its effect is kept modest. No rule was added to `rules.csv`.

## What the golden rules stopped

- **Defensible over fun.** Balance in Northern Ireland mode was not forced: GP and crisis-team options stay weak because the evidence is weak. In the Daily, defence medics, extra GP appointments and public appeals are honestly small cards; they were not strengthened to make better puzzles. Instead, puzzles that did not work were re-drawn.
- **No invented figures.** Hospital at home was researched and not made a card (no figure for how fast it can grow in three days). Staff absence applies only to the three quarters with a published rate. No nurse-ratio penalty was added to the intensive care surge.
- **Calibration frozen.** The par was not moved to the 2025/26 inpatient statistics, because two trusts are still on a mixed counting basis. The guard never moved except when Phases 3 and 4 added options, and those changes are logged.
- **Neutral and respectful.** COVID-19 shows no deaths anywhere (a check enforces it); three politicians' names were taken out of source titles shown in the game; "Play the pandemic" became "Run these measures".
- **Visual bans.** No dashboards or card grids were added; a reviewer flagged the figures table under the cutaway and "The year in figures" as close to a stat panel, and amber used as decoration in two places (fixed).

## Decisions made without you

All are in `PROGRESS.md` under "Session 8: decisions made without Matt" (about 50 entries). The ones most worth a second look:

1. **Quick beds are capped by agency nurses** at 3% of nurse posts (grade C), then need trained or recruited nurses; recruiting abroad is capped at 254 a decision (grade C).
2. **Major-event rounds: at most four a game** (your brief), never two years running.
3. **COVID-19: one score with six parts on tap**; weights are a labelled value judgement (grade D). An immunity term was added from NI seroprevalence.
4. **Daily staff rule (grade D):** overtime covers new beds for 24 hours, agency nurses for 24 hours, defence medics arrive after 48. This is what makes timing matter, and it is an assumption.
5. **Daily: one puzzle in four is scored on ambulance crew hours**, the rest on 12-hour waits.
6. **Daily in Northern Ireland mode:** only "Pause planned operations for 4 weeks" carried over, after a major event.
7. **No Belfast inset** tonight; nudging and leader lines instead.
8. **"As happened" in COVID-19 now includes the real intensive care surge** (162 beds), open for the whole run.
9. **Staff absence pass-through is 25%** of the gap over a normal year (grade D): at most 1.5% of beds.
10. **Western Trust basis left alone** until 2026/27 is published on one basis.
11. **Rollback point is a branch, not a tag** (GitHub refused the tag push).
12. **The old Daily is archived**, not deleted: `archive/daily-v1/`.

## Top things for Matt

1. Play three Daily puzzles and decide whether the staff-cover rule (decision 4) feels true to you; it is the heart of the puzzle and it is grade D.
2. Look at Belfast on your phone during a run and decide between an inset, real geography, or leaving the nudging.
3. Read the 30 open sweep items and strike the ones you do not care about, so the visual run has a short list.

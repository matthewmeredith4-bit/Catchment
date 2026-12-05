# Catchment test sweep, 5 December 2026 (overnight run, Phase 1)

How this list was made:

- **Baseline:** the full check suite was green before anything changed (bank check, build, layers 0 to 7, `ui`, `ni_mode`, `daily`, `outbreak`; 461 seconds).
- **Screenshots:** every screen at phone 390×844 (touch on), tablet 820×1180 and desktop 1440×900: 38 screens each, in `docs/reviews/2026-12-05/before/` (made by `node v1/tools/shots.js`). Each shot was audited for tap targets under 44 px and sideways overflow (`before/audit.json`).
- **Fresh eyes:** two reviewers who did not build the game looked at every screenshot against the visual standard in `CLAUDE.md` (one for phone, one for desktop and tablet).
- **Break-it tests** (`node v1/tools/breakit.js`, results in `v1/out/breakit.json`): a seeded monkey test (2,000 random taps, drags, button presses and keys per mode, phone and desktop), double taps, resize and rotate mid-run, the back button, reload mid-run, storage blocked, CPU slowed four times, ten years at top speed, keyboard-only use, measured text contrast, and colour-blindness screenshots (`before/breakit/vision-*.jpg`).
- **Content:** spelling, names, COVID deaths, tappable numbers and source links were checked by search and by a link-resolving agent.

Screenshots are named `before/<viewport>-NN-<screen>.jpg`. "Fixed" boxes are ticked in Phase 2; items marked **Phase 4** or **Phase 5** are fixed by the Daily rework or the visual pass rather than one by one.

**Counts:** P1 (crash or broken) 9 · P2 (wrong or confusing) 41 · P3 (polish) 21.

**At the end of the run:** fixed 9 of 9 P1, 26 of 41 P2 and 6 of 21 P3 (41 of 71). The 30 unticked items are listed for Matt in `docs/reviews/2026-12-05-overnight-report.md`.

## What passed

- No console errors in any mode on any viewport during the tour, the double-tap tests, the window tests or with storage blocked.
- No sideways overflow on any screen.
- Storage blocked: every mode still plays and Save says plainly that the browser will not let it save.
- Frame rate: 60 fps on the phone viewport in the busiest part of a replay, and 60 fps with the CPU slowed four times (worst frame 33 ms). Page load under 1 second. Ten years simulate in 5 seconds (22 seconds on the slowed CPU).
- Double taps on Play, Clear, the Clear confirmation, Undo, Submit and the outbreak Play buttons do nothing wrong.
- British spelling throughout the game text. Headlines and calls use invented newspapers and people only.
- No uppercase micro-labels, emoji, gradients, heavy shadows or dark heat-map styling.

## P1: crash or broken

1. [x] **Phone, landscape or a small phone (320 px): the replay controls leave the screen.** Start a run on a phone, rotate to landscape (844×390): the map's height falls to 0 and Pause, Skip and the scrub bar are below the fold. Same at 320×568. `before/breakit/rotate-landscape-replay.jpg`, `small-320-replay.jpg`. **Fixed:** layout rebuilt: the page never scrolls, the map fills its pane, the panel is a tray on phone and tablet; check `layout.js`.
2. [x] **Phone: the result of a run is not on screen.** After Skip to end (Design, Northern Ireland, COVID-19), after Submit (Daily) and after Play 1348, the screen looks the same as before: the report is below the fold with nothing pointing to it. `phone-20-report-card`, `phone-28`, `phone-31`, `phone-35`, `phone-38`. **Fixed:** the tray rises for a report; check `layout.js`.
3. [x] **Phone: the top bar takes five rows (about 200 px, a quarter of the screen)** and up to 325 px in the mosquito-virus mode, where it pushes the panel's tabs half off the bottom. `phone-03`, `phone-36`. **Fixed:** top bar is one row plus a goal line.
4. [x] **Phone: the action panel shows two or three lines and cuts its content mid-sentence**, including the first instruction ("Tap Load NI today to…") and the Build button. `phone-03` to `phone-07`, `phone-10`, `phone-12`, `phone-29`. **Fixed:** tray is 40% of the screen and scrolls.
5. [x] **Tablet: the map is a thumbnail.** The side panel takes 440 of 820 px, so the map is drawn about 360 px wide with empty paper above and below, and site squares are about 6 px. `tablet-03` to `tablet-12`. **Fixed:** tablet uses the tray layout, map full width.
6. [x] **Replay: the map shrinks to a small inset on every viewport.** Alerts and the info card sit above the map and take up to 210 px; the status paragraph takes the bottom. On phone the map is about 230 px wide. `desktop-17`, `phone-15` to `phone-21`. **Fixed:** alerts overlay the top of the map; the status is one line with detail on tap.
7. [x] **Map marks collide in Belfast** on every viewport: five site squares, ambulance triangles and town circles stack within 50 px; in the replay the health bars, arrows and labels print over each other. `desktop-07`, `desktop-17`. *(Phase 5, B3.)* **Fixed in Phase 5:** built hospitals are nudged apart with leader lines and stations fade during a run; a true Belfast inset is left for Matt's visual run.
8. [x] **Staff tab: the "Funded" number is cut off**: 10,894 nurses shows as "1089". `desktop-10`, `tablet-10`. **Fixed:** number boxes sized to their content.
9. [x] **Tap targets: almost every control is under 44 px** on phone and tablet: header buttons 25 px high, tabs 25 px, bed steppers 28×25, speed buttons 35×25, "Carry on" 71×23, checkboxes 13×13, the COVID selects 19 px, source links 16 to 32 px. Site squares on the map are about 6 px on a phone. `before/audit.json`. **Fixed:** 44 px controls on touch screens; inline numbers exempt.

## P2: wrong or confusing

10. [ ] **No goal or score on any planning screen.** The top bar shows two budgets; the four grades against NI today first appear after ten years. Fails "one clear headline goal". `desktop-03`, `desktop-23`, `desktop-36`. **Part fixed:** a goal line under the top bar in every mode; a live score is still to come.
11. [x] **Design, empty board: nothing invites the first tap.** The instruction sits in a column of grey text, the empty sites are faint, and the one dark button is "Play 10 years", which works on an empty map. `desktop-03`, `phone-03`. **Fixed:** the first action (Load NI today) is the strong button on an empty board, and the instruction is one sentence.
12. [x] **Budgets unexplained.** "Running budget: £1,001m of £3,336m a year" on an empty map (it is social care, already committed); "£X of £Y spent" needs subtraction. `desktop-03`. **Fixed:** both budgets can be tapped for what they cover and where the figure comes from; the running budget says what is already committed.
13. [ ] **No place names and no key on the map.** Not one town is labelled; squares, triangles, circles and rings are never explained. `desktop-03` and every map screen.
14. [x] **Northern Ireland mode opens with Design's instructions**: "Tap Load NI today…" (no such button there; the network is loaded). Nothing says a decision comes each year. Same wrong text in the mosquito-virus mode and in NI planning. `desktop-23`, `desktop-27`, `desktop-36`. **Fixed:** each mode has its own opening lines.
15. [x] **Northern Ireland mode, "Go back to planning" on a phone shows no panel**: the tools are below the fold and old headlines and an info card fill the top. `phone-27`. **Fixed:** old headlines and cards are cleared and the panel is a tray.
16. [x] **Capital fund wording contradicts itself**: "Capital fund: £8,674m of £9,107m spent" in the bar against "Capital fund left: £433m" in the round. `phone-23`, `phone-25`. **Fixed:** the bar now says what is left, as the round does.
17. [x] **Decision round: the decision is below the fold.** A seven-row table and three paragraphs come first; on desktop 1.3 options are visible, on phone none. The "Sources" buttons sit between cards and read as belonging to the card below. `desktop-25`, `phone-25`, `desktop-26`. **Fixed:** the options come first, in their own column on desktop; the year's figures follow; Sources sits inside each option.
18. [x] **Decision round table.** "Coloured: better or worse than last year" but nothing is coloured in year 1, and colour is the only signal later; the list (88,879) is compared with "+9,636 a year"; running costs £3,675m sit above a running budget of £3,336m with no explanation; "Deaths the game counts" is the first row. `desktop-25`. **Fixed:** words and arrows replace colour; the list and cost rows are explained; deaths are no longer the first row.
19. [x] **Northern Ireland mode, double tap on an option:** double-tap "Do nothing this year": eight seconds later the decision screen is showing again on day 364 (`v1/out/breakit.json`, `double.niOption`). To investigate: the second tap lands on the controls underneath. **Fixed:** not a fault: the second round was the year-end round after a major-event round (see PROGRESS).
20. [x] **Replay status line is a paragraph of ten or more statistics** that re-wraps every tick (four lines on desktop, nine on phone). No headline measure; nothing is "on tap". `desktop-17`, `phone-15`. **Part fixed:** one headline figure with the rest on tap. **Fixed:** the status is one line (share over 12 hours and hospitals over 100% full); the rest is on tap.
21. [x] **Map labels in the replay are illegible**: "14 waiting, 1 ambulances held" is 8 to 9 px on desktop and 3 to 4 px on phone, sometimes clipped. `desktop-17`. *(Phase 5, B1.)* **Fixed in Phase 5:** labels, bars, vans and dots are sized in screen units, so they stay readable at any map size (still small on the phone report screen).
22. [x] **"Health" runs backwards**: "Overflowing (health 70 of 100, where 100 is overflowing)"; a higher health is worse. `desktop-18`. **Fixed:** now "pressure 70 of 100; at 100 it is overflowing".
23. [x] **Hospital state leans on colour alone** (teal, amber, red fills at 14 px); weak for red-green colour blindness (`before/breakit/vision-deuteranopia-replay.jpg`). *(Phase 5: hatching and ring weight.)* **Fixed in Phase 5:** stretched bars are hatched and overflowing ones solid, so the state reads without colour.
24. [ ] **Info cards take over and go stale.** A full-width card opens above the map, stays through later phases ("Ambulances" still up in planning, "Major trauma" over the final report), and on phone its text is cut by the box. `desktop-17`, `phone-17`, `phone-28`. **Part fixed:** a card no longer opens over a run before its report; old alerts are hidden under a report on phones. **Partly fixed in Phase 5:** on a phone only one overlay shows at a time and on a wide screen cards stay narrow; cards can still outlive their moment.
25. [ ] **Old alerts stay up.** "In-year cost pressures…" from year 1 is still showing in year 10; year-1 headlines persist into planning. `phone-20`, `phone-27`. **Part fixed:** cleared when planning starts.
26. [x] **Report card is squeezed into the side panel with no headline.** "Report: About as good as today" is the same size as any heading; four small grade letters; then a wall of prose. "Lives C 3,945" is a death count under "You" with no "lower is better"; "Fairness 0.92" has no unit. `desktop-20`. **Fixed:** a headline verdict, larger grades and "lower is better".
27. [ ] **"Jump to first A&E overflow" is cut off** at the bottom of the phone screen, and shown disabled without a reason in Northern Ireland mode and COVID-19. `phone-15`, `phone-24`. **Part fixed:** no longer cut off; hidden where it does not apply.
28. [x] **The back button does nothing.** Menu → Design → browser Back: the page stays in Design (the address loses its `#design`). It should return to the menu. **Fixed:** Back returns to the menu.
29. [ ] **Reloading mid-run loses everything without warning.** Design: reload during a replay returns an empty board. Northern Ireland: reload at a decision round returns to "Start year 1" unless Save was pressed. No autosave.
30. [x] **Keyboard: hospital sites and towns cannot be reached.** The map's squares and circles are not focusable, so building needs a pointer. Tab also reaches the header buttons hidden behind the open menu, and Escape does not close the confirmation dialog. The focus ring is the browser's 1 px default. **Fixed:** sites and towns take Tab and Enter; Escape closes the top layer; the screen behind a menu or round is inert.
31. [x] **Real politicians are named in source titles shown in the game**: "(via SDLP MLA Daniel McCrossan)", "Minister Swann opens…", "stroke action plan - Swann". These are citations, but golden rule 4 says never to name politicians. `desktop-22`, `desktop-26`. **Fixed:** three source titles reworded in the bank.
32. [ ] **Developer text reaches players** in Sources lists and What you've learned: "Curve parameter: … occ0: 0.85 parameter (see notes for the formula)", "v1: running cost…", "NIAO, as in cost_agency_vs_bank_nurse_hour_agency", "ED over 12h type1 per cent", "WTE", "GBP million", "1500000" with no separators, "bank/figures.csv", "reduction in R: 42 % reduction in R". `desktop-22`, `desktop-26`, `phone-33`. **Part fixed:** plain labels and units through one shared source line; more to tidy.
33. [ ] **Not every number can be tapped.** Budgets, the status line, the day panel, the report and the decision table are plain text; only some screens (options, measures, info cards) show value, source and grade. The data-bank rule says every number is tappable. **Part fixed:** budgets, report, day panel and decision table now open a tag; status line still plain.
34. [x] **COVID-19 mode states deaths.** The report gives the number of deaths registered with COVID-19 on the certificate (once, with its NISRA source) and the "care homes: not modelled" note cites a deaths-by-place figure. The brief for this run says the COVID mode shows no deaths anywhere. **Fixed:** the sentence and the care-home deaths source are removed.
35. [x] **COVID-19: wrong dates and reused labels.** The replay says "12 Feb, year 2" for a run described as February 2020 to May 2022; "Jump to first A&E overflow" and "Back to planning" are Design's labels; "1 outbreak patients in hospital". `desktop-34`. **Fixed:** real dates (3 Feb 2020 onwards), own labels, and plurals.
36. [ ] **COVID-19: the goal is hidden and the measures are a form.** Nine native drop-downs in the system font, several cut off ("…lighter in th"); nothing says what "better" means until the report; the preview reads "20,504 (what happened: 20,504; … 20,504 to 20,504)". On phone every measure is below the fold under a map that cannot be used. `desktop-32`, `phone-32`, `phone-33`. **Part fixed:** the goal is in the goal line and the score is explained; the measures are still drop-downs (restyled in Phase 5).
37. [x] **"Play the pandemic"** is a flippant label for a mode handled with respect. `desktop-32`. **Fixed:** now "Run these measures".
38. [ ] **Mosquito virus is indistinguishable from Design**: one small grey line mentions West Nile virus; no goal or first action. `desktop-36`. **Part fixed:** own opening lines and goal; a distinct look comes with Phase 5.
39. [ ] **1348: the map plays no part** (a modern map, nothing marked, nothing changes on Play); checkboxes are 13 px; the result is only a table. `desktop-37`, `desktop-38`.
40. [x] **Daily: the key contradicts the map and the rest of the game** (● A&E, ▲ stroke unit, ■ ambulance base, but hospitals are drawn as squares and ▲ is an ambulance station elsewhere); placed pieces cannot be told apart; Submit looks ready before anything is placed; ISO date "Saturday 2026-12-05". `desktop-29` to `desktop-31`. *(Phase 4 replaces this Daily.)*
41. [x] **Daily on a phone: result not visible, twist cut off.** `phone-29`, `phone-31`. *(Phase 4.)*
42. [x] **Red and amber used for things that are not pressure**: red instruction text ("Change the map, then press Finish planning"), red ticks on the timeline, the amber call box, the amber bar on neutral notices. `desktop-27`, `desktop-25`, `desktop-34`. **Fixed:** red and amber kept for pressure.
43. [x] **Native controls break the palette and the one-typeface rule**: the blue scrub slider, blue checkboxes, blue underlined links, drop-downs in Arial. Every replay screen, `desktop-33`. **Fixed:** sliders and tick-boxes take the theme's colour, links the theme's teal, and form controls the page's typeface.
44. [ ] **Top bar reflows**: the trust-focus hint is injected into the bar and pushes buttons into a new order (Play jumps); rarely used buttons (What you've learned, Sources and method, Save) have the same weight as the core actions. `desktop-14`, `tablet-14`. **Part fixed:** rarely used buttons moved to the panel foot.
45. [x] **Northern Ireland mode, year running: blank panel and no next action shown.** `desktop-24`. **Fixed:** the panel names the year, says to tap a hospital and that the year ends with a decision.
46. [x] **Menu wastes the screen and hides the map**: four rows then 55% empty paper; the Outbreak sub-list uses the same cards with no grouping, so it reads as seven modes. `desktop-01`, `desktop-02`. *(Phase 5, B4.)* **Fixed in Phase 5:** the menu is a map cover with the NI sheet on it; the Outbreak list is indented under its row.
47. [ ] **Side panels are walls of text**, worst on Staff (a five-column table, then four sentences repeating it) and GPs ("1,505" five times). `desktop-09`, `desktop-10`.
48. [ ] **Site names are not the hospitals' names**: "Belfast West", "Dundonald (ulster)", "Portadown (craigavon)", and lower-case ids ("rvh, bch", "swah") in Sources and method. `desktop-04`, `desktop-13`.
49. [x] **Replay speeds are not what they say.** At 4× the replay moves about 58 days a second, not 120: each tick redraws the whole panel. (Measured in `breakit.json`, `perf`.) **Fixed:** the clock now follows real time, not the redraw rate.
50. [ ] **Source links that refuse automated checks**: 21 links (mostly journal DOIs) could not be opened by the verification run. Resolved in this sweep where possible; see "Source links" below.

## P3: polish

51. [x] Grammar: "1 ambulances held", "1 outbreak patients", "272" twice in the overflow banner. **Fixed.**
52. [ ] Contrast: the menu's sub-line is 4.39:1 (needs 4.5); disabled buttons are 2.35:1 (allowed by WCAG, but "Undo" looks broken rather than unavailable). Measured; other grey text passes at 4.9:1 or better. **Partly fixed in Phase 5:** the menu's sub-line now sits on the cover band at full contrast; disabled buttons unchanged.
53. [ ] Stepper rows wrap: the "+" drops under the number on long labels; number boxes lack thousands separators ("12176"). `desktop-05`, `desktop-11`.
54. [ ] Buttons touch with no gap: "About hospital beds" and "Build a hospital here"; the info card's three buttons; Menu and Save in the round; Give in and Hold firm.
55. [ ] Trust focus: the dashed outline is a straight-sided hull that cuts across the coast and Lough Neagh; no trust name on the map. `desktop-14`.
56. [ ] The map is not fitted to its pane on phone: wide empty bands above and below NI while the panel is starved. `phone-03`.
57. [ ] Clear dialog: buttons 33 px; the grey scrim reads as the dark style for a moment. `phone-06`.
58. [ ] "Save" sits in every header with no visible state, including Daily and the outbreak scenarios.
59. [ ] Header alignment: the Beta chip wraps onto its own line (`phone-36`); the decision round has a different header from every other screen.
60. [ ] Tables are cramped at 390 px: Sources and method's Note column wraps to nine lines; the COVID report's five columns are cut. `phone-13`, `phone-35`.
61. [x] COVID-19 report: a single weighted score from grade D weights. (Decided in Phase 3: keep the single score, with the six parts on tap and the weights labelled as a value judgement.) **Fixed:** one score, six parts on tap, weights labelled as a value judgement.
62. [ ] 1348: "Play 1348" stays the primary button after the result with no "try again" cue; five Evidence buttons stack under the options.
63. [x] Escape does not close sheets (Sources and method, What you've learned). **Fixed.**
64. [ ] The scrub bar's red ticks are unlabelled and bunch at the far left.
65. [x] The share line is in a system monospace font. **Fixed:** the share line uses the page's typeface.
66. [x] The timeline hint "harder each day from Monday to Sunday" is unexplained. *(Phase 4.)* **Fixed in Phase 4:** the old Daily and its timeline hint are gone.
67. [ ] Text is inconsistent across modes: "Back to planning" (Design, COVID-19), "Finish planning and carry on" (NI); "A&E" spaces and "ED" in source labels.
68. [ ] Number inputs accept any size; typing a huge number is refused with the budget message, which is right, but the box keeps the refused number until redrawn.
69. [ ] The first-overflow banner pauses the run and needs "Carry on" (71×23 px) each time a new run starts.
70. [ ] The Sources and method sheet opens scrolled to the top but its Close button floats over the first heading on phone.
71. [x] The page title is "Catchment" in every mode (no mode name), and there is no favicon. **Fixed:** title names the mode.

## First 30 seconds, by mode

| Mode | Goal and first action clear in 30 seconds? | Why |
| --- | --- | --- |
| Design | No | The first action is half-stated in a text column and cut off on phone; the goal (beat NI today on lives, waits, cost, fairness) is never shown before the report. |
| Northern Ireland | No | The panel shows Design's instructions; nothing says "run a year, then decide". "Start year 1" is the only clue. |
| Daily | Partly | The task is one clear line, but the key contradicts the map and the result is off-screen on phone. Replaced in Phase 4. |
| COVID-19 | Partly | "Choose the measures, then Play" is clear; what counts as better is not, and on phone the measures are below the fold. |
| Mosquito virus | No | Looks like Design with one grey line. |
| 1348 | Yes for the action, weak for the goal | Five tick-boxes and Play are clear; the map plays no part. |

## Monkey test

`node v1/tools/breakit.js` made 2,000 random taps, drags, key presses and scrolls in each of six modes (Design, Northern Ireland, Daily, COVID-19, mosquito virus, 1348) on a phone and on a desktop: 24,000 actions. Result: no console errors, no hangs, and every mode was still usable afterwards (the Menu button worked and a new run could be started). Results are in `v1/out/breakit.json`.

## Source links

The verification run could not open 21 source links (mostly journal DOIs that refuse automated requests). A research pass opened each one by another route (publisher page, PubMed, or the DOI resolver's record): all 21 exist and none is dead. One was wrong: the DOI on `v1_wnv_icu_share` pointed at a different paper and is corrected in the bank (changelog, 5 Dec 2026). The list is in `docs/research/2026-12-05/links_resolved.json`.

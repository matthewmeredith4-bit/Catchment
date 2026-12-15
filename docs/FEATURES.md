# Catchment feature plan

Every feature Matt is planning or considering for Catchment, in one place. Matt decides what gets built and when. Claude Code only builds an item from this list when Matt asks for it by name, then moves it to the build order in `CLAUDE.md`.

**Status:** **Done** = built · **Planned (design phase)** = Matt has decided to do it; design first, then build · **Building** = in the current build order in `CLAUDE.md` · **Partly in** = a simple version already exists in the game · **Idea** = being considered, not decided · **Later** = decided, but for after the core loop works.

**Bank rules:** the rule ids from `bank/rules.csv` a feature would rest on. Anything new must follow the golden rules: evidence from the bank, modest effects for weak evidence, politically neutral.

---

## 1. Core loop fixes: Done (27 Nov 2026)
From Matt's 27 Nov 2026 playtest. All nine built; details in `NOTES.md`.

| # | Feature | Summary |
| --- | --- | --- |
| 1 | Free planning phase | Move, resize and remove anything with a full refund until Start |
| 2 | Two budgets | One-off build pot (roughly NI's estate rebuild cost) plus a yearly running budget from NI's real spend; leftover becomes a small capital fund |
| 3 | Budget that bites | Overspend becomes debt with interest; below a floor the Department steps in and the run ends |
| 4 | Bed slider | About 50 to 800+ beds, live cost and coverage |
| 5 | Default units by size | What a hospital includes, shown up front; specialist units as explained upgrades with minimum sizes |
| 6 | Accessible placement | Only towns on or near main roads; valid spots light up |
| 7 | Guided first turn | Place, resize, add a unit, Start; tools explain themselves on first use |
| 8 | Rule bounds | Enforce each rule's min/max effect from the bank |
| 9 | Reform mode, first version | Real 2015/16 network, scored against what actually happened |

---

## 1b. Departments, Mini Metro style: Done (v4, 27 Nov 2026)
Built in v4 with the legibility brief (`docs/briefs/2026-11-27-legibility.md`): shapes and colours per patient type, patients travel to the hospital that treats them (trails for diversions, red when late, stuck when no unit exists), independent departments shown above each hospital, a tappable top strip against NI's real hospitals, nudges naming the worst type and district. Community care stays a service, not a patient type. Details in `NOTES.md`.

Matt found specialist units confusing and not intuitive: you only learn that stroke patients are going untreated by tapping around. The fix is to make each kind of patient visible on the map, Mini Metro style, and build hospitals out of departments.

**Patients by department.** A few broad departments, not every specialty. Each has its own shape and colour, used for the patient dots, the department icon on a hospital and the tray. Dots travel from towns to a hospital with that department. A dot that can't reach one in time turns red and pulses at its town, so you can *see* where strokes, for example, are going untreated.

| Department | Patients (dot shape) | What it treats | Already in the model |
| --- | --- | --- | --- |
| Emergency (A&E + beds) | circle | everyday emergencies, admissions | yes: R13, R14, R15 |
| Stroke | triangle | strokes, in time within 60 min | yes: R02, R07 |
| Heart | square | major heart attacks, in time within 90 min | yes: R04, R08 |
| Major trauma | diamond | severe injuries | yes: R05 |
| Planned surgery | bar | waiting-list operations | yes: R16, R30 (hubs) |
| Community care | house | people waiting to leave hospital | yes: R15, R24 |
| Later: maternity, ICU | — | — | needs evidence in the bank first |

**Where patients are and where they go (Matt's priority).** It must be obvious at a glance where each type of patient lives and which hospital they end up at. When a patient has to go past their nearest hospital to reach one with the right department (e.g. a stroke patient in Enniskillen sent to Altnagelvin), their dot visibly travels the longer route and the extra distance shows as a thin trail, so diverted patients stand out from those treated locally. Tapping a department highlights all its patients and the towns they come from.

**Hospitals built from departments.** A hospital is a site plus the departments you add to it, each one a click (e.g. a ring of small department icons round the hospital). Every department shows its caseload and whether it meets its minimum size, so the "many small hospitals" problem is visible on the map, not buried in a card. This replaces today's fixed order (stroke, then heart, then trauma).

**Nudges.** One-line prompts when a department is the main problem, e.g. "Strokes in the west aren't reaching a unit in time", tied to the red dots.

**Rules it rests on:** existing R02, R04, R05, R07, R08, R13–R16, R30; no new evidence needed for the first six departments. Needs a model change so each department can be added independently (today the units stack in a fixed order).

---

## 2. Higher-level features: Idea
Suggested on 27 Nov 2026 to add depth through real NI constraints rather than more buttons. Matt wants these in a **higher level of the game** (a harder tier), not the starting level.

### Biggest gains
| Feature | What it adds | Status today | Bank rules |
| --- | --- | --- | --- |
| **Workforce as the real limit** | Beds need staff. Understaffed sites keep beds closed or pay agency rates, and training takes years, so recruiting is a long-term lever. Spreading staff across too many sites leaves every site understaffed, which is an honest brake on hospital spam. | Partly in: consultant rota fill, nurse pool, agency premium | R11, R12, R25, R26, R27 |
| **Minimum safe volumes** | Specialist units (stroke, heart, trauma) only work well above a minimum caseload, so many small units give worse outcomes. Makes "too many small hospitals" something the player feels. | Partly in: stroke speed, heart centre and trauma centre volume thresholds | R05, R07, R08, R09 |
| **Delayed discharge and social care** | Patients fit to leave block beds when no care package is ready. Investing in home and care home capacity frees hospital beds: cheap and non-obvious. | Partly in: community care service frees blocked beds | R15, R23, R24 |
| **Visible pressure on the map** | Patient dots flowing to hospitals, ambulances queuing outside A&E when handovers back up, drive-time catchment shading round each hospital. Motion explains instead of text. | Partly in: demand dots; no ambulance queues or catchment shading yet | R01, R20, R21, R22 |
| **Guided first minute** | Place one hospital, watch its catchment fill, see one number change, then go free. | Done (fix 7) | — |

### Makes it distinctly NI
| Feature | What it adds | Status today | Bank rules |
| --- | --- | --- | --- |
| **Ageing population over the 10 years** | NISRA projections, so a system that works in year 1 creaks by year 8 | Partly in: demand grows by age band to 2036 | R28 |
| **Primary and urgent care levers** | GP capacity, minor injury units and urgent care centres take pressure off A&E | Partly in: urgent care units and GP access | R16a, R17 |
| **Elective hubs** | Protect planned surgery from emergency pressure; ties to waiting lists and NI's day procedure centres | Partly in: planned care hubs | R16, R30 |
| **Cross-border services** | e.g. Altnagelvin treating Donegal patients; a "did you know" moment | Partly in: cross-border heart care event | — |
| **Local opposition to closures** | Closing a local hospital costs money or delay, not a political meter. Shows why reform is hard while staying neutral | Idea | needs new evidence and a rule |

### End-of-game payoff
| Feature | What it adds | Status today |
| --- | --- | --- |
| **Report card** | Your system compared with what actually happened in NI; Reform mode especially needs it | Idea (Reform needs it) |
| **Tappable numbers and Sources sheet** | Every number shows its value, source and grade | Done |

---

## 3. Later: decided, after the core loop
| Feature | Notes |
| --- | --- |
| **Reform mode, full version** | v1 is done (real 2015/16 network, Executive gaps, scored against leaving it alone). Full version: replay more real events from the bank, real budgets, and fix the 12-hour-wait back-test |
| **Difficulty tiers** | Each tier adds infrastructure and levers; the higher-level features in section 2 live here |
| **Historical scenarios** | Now part of the planned Outbreak mode (redesign, 29 Nov 2026): COVID-19 in NI as the flagship (Matt decided to include it), 1918 flu in Belfast, Belfast cholera, 1950s polio, plague, and labelled fictional diseases |
| **Sandbox mode** | Free play with no score |
| **Competitive scoring** | For uni students and young people. Cheap first step: shareable seeds, so everyone plays the same 10 years and compares scores, before any leaderboard |
| **Daily challenge** | Done (5 Dec 2026): a daily crisis-response puzzle, the same for everyone, with a share line. First version (a design puzzle) was session 7 |
| **More visual themes** | Mini Metro brights, data journalism, cosy toy model. Never the dark night-time heat-map look |
| **Test squad** | Matt's 27 Nov idea, scaled down. Run in this order and stop when the answer is clear: (1) **exploit bot**, scripted strategies (spam hospitals, max overspend, do nothing, one giant, even spread) many times across versions, to check lazy play scores worse than thoughtful play; (2) **design critic**, one pass scoring meaningful trade-offs, feedback after each action, rising pressure, mastery and replay, naming the weakest; (3) **bug hunter** in a headless browser (edge cases, moving/removing, zero budget, phone sizes); (4) **accuracy auditor** (figures against the bank and grades, levers in the evidence's direction, Reform back-test); (5) **first-minute tester** (a fresh agent's first 60 seconds); (6) **aesthetics check** against the visual standard. AI testers can't judge fun; Matt stays the judge |
| **Proper playtests** | Real or persona playtests once the core loop is stable (dropped for now; Matt playtests himself) |

---

## 4. Model improvements: Idea
| Improvement | Notes | Bank rules |
| --- | --- | --- |
| Time-benefit curves for stroke and heart attack | Replace the 60/90-minute in-time thresholds with the bank's curves. More accurate, harder to explain on screen | R02, R03, R04 |
| Deprivation and GP continuity | Switch R18 and R19 on once the missing NI figures are in the bank | R18, R19 |
| Urgent care capture | Keep the bank's 0.5 or revisit (was 0.7 in v2) | R16a |
| Better 12-hour-wait rule | The occupancy rule can't explain 2016–2025 12-hour waits: Reform v1 starts at ~18% vs a real 1% | R13 |
| `admit_share` | Find a bank figure for the share of 12-hour waiters who are admitted | R14 |
| ICU and maternity units | Add as specialist units once the bank has evidence for what they change | needs new rules |
| Placement by travel time | Score sites on road travel time instead of the current town-only placement | R01 |

---

*To add an idea: tell Claude (in chat or Claude Code) and it goes in the right section here. To build one: ask for it by name, and it moves into the build order in `CLAUDE.md`.*

---

## Suggested by review (27 Nov 2026): not yet chosen
Each item is from the playtest and genre review: `docs/reviews/2026-11-27-playtest-and-genre-review.md` (see that file for the problem it solves, the game that inspired it and the bugs list K1–K15). **Bugs K1–K13 and K15 were fixed on 27 Nov 2026 (see NOTES.md); K14, the pandemic event, waits for Matt's decision.** Status for every item: **suggested**. Matt chooses; nothing here is in the build order. Effort S/M/L · impact · model (no = UI only; existing = uses rules already on; needs evidence = new bank row or rule first).


**Onboarding and first minute**

- A1: Add a step between 3 and 4: "Strokes in the west aren't reached. Place a second hospital there." Only pulse Start once no type is red · S/high · model: no · suggested
- A2: Spawn emergency circles at towns from the first second, with no hospital, so the problem is visible before the hint · S/high · model: existing · suggested
- A3: Draw towns as small ink ticks or squares with labels; keep circles only for patients · S/med · model: no · suggested
- A4: One big "Play" button (Tier 1); Tier 2, Reform and How to play go under "More ways to play" · S/med · model: no · suggested
- A5: When a type first turns green, give a short celebration line plus a bar animation: "Strokes: ahead of NI" · S/med · model: no · suggested
- A6: Remember that it was finished (localStorage) and offer "Show tips" in Help · S/med · model: no · **partly done** (remembered, with the K8 fix; no "Show tips" button yet)
- A7: Half-height bottom sheet that pans the map so the selected hospital sits above it; departments before the stats · M/high · model: no · suggested
- A8: Round to "1.3m"; lead with the patient type that changes most · S/low · model: no · suggested
- A9: Hint: "Place at least one emergency hospital to start" · S/low · model: no · suggested

**Legibility and feedback**

- B1: Show over 150% as "far over capacity (about 10×)"; rota as words ("fully staffed / thin / gaps"); exact value on tap · S/high · model: no · suggested
- B2: Show "this year so far" against NI's same-week figure, or a 52-week rolling value, so the live and card numbers agree · M/high · model: existing · suggested
- B3: One running number: your 10-year average so far against NI's average so far, used in the bar, the cards and the end screen · S/high · model: existing · suggested
- B4: One decimal at the end; say "level with NI: 0.3 short of ★★" · S/med · model: no · suggested
- B5: A "level" band (±1, alongside `ui_par_band`) and words: "level with NI" · S/med · model: no · suggested
- B6: In set-up, show unserved towns in neutral ink; red only once the run starts or for types the player has been introduced to · S/high · model: no · suggested
- B7: When a yearly score falls, pin the 1–2 biggest causes on the map ("Antrim beds 97% full: +1,800 12-hour waits") · M/high · model: existing · suggested
- B8: Tap the score to get one sentence per part: Front door, Beds, Back door (care), Planned care, Staff, Money, each a word plus an arrow, not a meter grid · M/high · model: existing · suggested
- B9: Ring tap: "Coping / Stretched / Overwhelmed" plus one reason · S/med · model: no · suggested
- B10: Keep R13's 85%, but make amber thin and quiet and red loud; ring tooltip: "NI's hospitals average 95% full" · S/med · model: no · suggested
- B11: Show the change this year against NI's change ("+40k; NI +40k") · S/med · model: existing · suggested
- B12: Money shows "spent 23% of budget: unspent money treats nobody"; amber when under about 80% · S/med · model: no · suggested
- B13: One-line toast when a unit splits volume below its threshold: "Two trauma centres: neither sees 240 a year" · S/high · model: existing (R05, R07, R08) · suggested
- B14: Show labels for the first 10 seconds, or a tiny initial under each shape · S/med · model: no · suggested
- B15: On the phone, drop the date line; show "Y3" in small text under the score · S/med · model: no · **done differently** (K2 fix: the phone bar drops filler words instead)
- B16: Preview the patient type's change ("heart attacks in time 0% → 78%") first, the score second · S/low · model: no · suggested
- B17: Rename and explain on tap: "Value for money: outcome per £ against NI's network" with your £ and theirs · S/med · model: no · suggested

**Core loop and decisions**

- C1: Yearly pick of two levers (e.g. "+150 care packages in the west" v "+10 consultants at Altnagelvin"), placed on the map, drawn only from rules that are on · M/high · model: existing (R15/R24, R11, R16) · suggested
- C2: On-map requests: a struggling hospital raises a small flag ("Antrim asks for 100 winter beds"); tap to accept and pay from the fund · M/high · model: existing (beds, R13) · suggested
- C3: Put event choices on the map: in a flu winter, tap the hospitals you open winter beds at · M/high · model: existing (ev_flu_*) · suggested
- C4: Show debt in the bar once above £0, with "Department steps in at £300m" and the interest paid in each year card · S/high · model: existing (R39) · suggested
- C5: Add this case to the planned exploit bot ("Test squad"); if Matt wants more sting, look for NI break-even duty or Department intervention evidence first · S/med · model: **needs evidence** if R39 changes · suggested
- C6: Place at the largest affordable size (or the minimum) and say so · S/med · model: no · suggested
- C7: Snap to the nearest town within a generous radius; ripple the town to confirm · S/med · model: no · suggested
- C8: Pinch or drag the ring on the map to resize beds (slider stays for accessibility) · M/med · model: no · suggested
- C9: One-step undo (button plus Ctrl-Z) · S/med · model: no · suggested
- C10: Live line in set-up: "5 hospitals · 95% within an hour · smallest stroke unit 188 a year" · S/med · model: existing · suggested
- C11: Toggle on the end card: "Same decade as everyone" (fixed seed) or "New decade" (random seed) · S/high · model: no (seed only) · suggested
- C12: Add "skip to next event or card" · S/low · model: no · suggested
- C13: A one-off "reform card" the player can play once (e.g. reconfigure strokes into fewer hyper-acute units), with its real evidence and a temporary cost · M/high · model: existing (R07) plus **needs evidence** for the transition cost · suggested

**Challenge, pressure and failure**

- D1: Name the tide: the year card shows "Demand is 6% higher than in year 1 (NI's ageing population)", with you and NI both falling · S/high · model: existing (R28) · suggested
- D2: Each year, one region "tips" first (the worst town turns red on the map) with a 1-year warning · M/high · model: existing · suggested
- D3: Visible countdown: "2 more years like this and the Department steps in" · S/high · model: existing (R39) · suggested
- D4: At year 5, show "★★ within reach: 2 points" and which type blocks ★★★ · S/high · model: no · suggested
- D5: Express it in lives: "about 120 fewer avoidable deaths a year than NI's hospitals" (the model's own output) · S/high · model: existing · suggested

**Scoring, stars and replay**

- E1: End headline: "Lives: about X more saved than NI's real hospitals over 10 years"; score underneath · S/high · model: existing · suggested
- E2: A 5-second time-lapse of the map (rings and strip over 10 years) above the stars · M/med · model: no · suggested
- E3: Share line: "Catchment 27 Nov · ●▲■◆ · 59 v NI 54 · ★★" plus a small image card of the map · S/high · model: no · suggested
- E4: Best score and stars per mode in localStorage, shown on the intro · S/med · model: no · suggested
- E5: Show 3 "goals for this decade" before Start (e.g. Nobody waits over a year, Fairest map), ticked live · S/high · model: existing (badges) · suggested
- E6: "Where your points came from" as one line per part in words, with numbers on tap · S/med · model: no · suggested
- E7: Values badges: "Closest to home", "Biggest centres", "Fewest deaths", "Cheapest", so different players chase different, neutral goals · S/med · model: existing · suggested

**Events and narrative**

- F1: Forecast: each year card shows next year's event ("Forecast: industrial action in year 3") so you can prepare · S/high · model: no · suggested
- F2: Make both options cost something different (money v. planned work v. staff), each from the bank · M/med · model: **needs evidence** for any new option effect · suggested
- F3: Gate or word events by your network ("Cross-border heart care" only says "+X for your Derry centre" if you have one) · S/med · model: existing · suggested
- F4: Collapse to score, NI line and one nudge; "Details" expands · S/high · model: no · suggested
- F5: A one-line headline ticker in the hint area ("Antrim ED: 300 waited over 12 hours this week"), from model outputs only, no invented quotes · M/med · model: existing · suggested
- F6: A role-based voice (an unnamed "chief nurse" or "finance director" note, one line per year), never a politician, party or real person · M/med · model: no · suggested
- F7: Ask Matt; if needed, swap for a generic "hard winter" style event or keep it generic and unnamed (it is not named now) · S/med · model: existing · suggested

**Visuals, motion and sound**

- G1: Fit NI's land bounds to the visible area between bar and tray (portrait), not the full canvas · S/high · model: no · **partly done** (K12 fix: the map sits under the strip and the spare space goes to the card; a bigger zoom would crop the coast)
- G2: Label collision: push the label to a free side of the icon; hide minor town labels near a placed site · M/high · model: no · suggested
- G3: Paper card with an ink rule border, the same as the hospital card · S/med · model: no · suggested
- G4: An OS-style map symbol (a bold "H" in a square, or the OS hospital glyph) in theme ink · S/med · model: no · suggested
- G5: "Stamp" animation (scale 1.15 → 1, ink settle) and the catchment ring briefly ripples out · S/med · model: no · suggested
- G6: Optional soft sound: paper tap on place, a two-note chime when a type turns green, a low tone when one turns red. Off by default on first load · M/med · model: no · suggested
- G8: A small ink tick on each bar at NI's value, so the distance to beat is visible · S/high · model: existing (par) · suggested

**Teaching and credibility**

- H1: "You discovered" journal: 1–3 facts unlocked by what happened in your run, each with its source · M/high · model: existing · suggested
- H2: Reform end card: "What NI did": stroke reconfiguration, the 2020 trauma centre, elective hubs, with dates and sources from the bank, no verdicts · M/high · model: existing (bank events) · suggested
- H3: Lead with "you v. left alone"; move the model-v-real 12-hour line into Sources until the "Better 12-hour-wait rule" (FEATURES) is done · S/med · model: no · suggested
- H4: A tap on any year-card delta draws the cause chain (care → beds → waits → deaths) with rule ids · M/med · model: existing (R23) · suggested
- H5: Classroom pack: one-page brief, 5 discussion questions, a fixed seed and an answer sheet · M/med · model: no · suggested
- H6: When a service costs more than it saves, its card says so plainly, with the evidence ("frees 20 beds; costs £17m") · S/med · model: existing · suggested

**Modes**

- I1: Let the capital fund accumulate across years ("saving for…"), and check the 800-bed minimum against the bank: the Royal ran the centre at its real size · M/high · model: **needs evidence** (minimum size row) · suggested
- I2: Reuse the Rebuild end card: stars against "left alone", you · left alone · real rows · S/high · model: existing · suggested
- I3: Show Reform only as points against "left alone" in the bar · S/med · model: no · suggested
- I4: A "decision points" timeline: 3–4 real decision years (2017 stroke review, 2020 trauma, 2022 elective hubs) where the game prompts a choice · M/high · model: existing (bank events) · suggested
- I5: Puzzle scenarios: a fixed network plus a tiny budget ("one stroke unit; get the west green") solved in 2–3 minutes · M/high · model: existing · suggested
- I6: Design: date seed + one constraint (e.g. "£1.6bn build budget" or "no hospital in Belfast") + 3× speed + a share line; one attempt counts · M/high · model: existing; endorses "Daily challenge" · suggested
- I7: "Extreme" rule for the daily: no moving after Start · S/med · model: no · suggested

**Mobile and UX**

- J1: When several sites are under the finger, show a small radial picker or zoom in · M/high · model: no · suggested
- J2: "Peek at map" button (hold) on cards · S/med · model: no · suggested
- J3: 1/2/3 for tools, Space to pause, Esc to close · S/low · model: no · suggested
- J4: Auto-pause when Help, Sources or a tab switch interrupts · S/low · model: no · suggested
- J5: One-time "pinch to zoom into Belfast" hint when the player taps a crowded area · S/low · model: no · suggested

Endorsed existing items (reprioritise, not new): Difficulty tiers (with "Workforce as the real limit" first), Competitive scoring (shared seeds plus a cohort code), Visible pressure on the map (catchment shading as paper-map hatching), More visual themes (Mini Metro brights first), Historical scenarios (start as small puzzle scenarios), Test squad (add the "modest overspend wins" case to the exploit bot), Better 12-hour-wait rule (before Reform leads with real comparisons).

## 5. Part B (visual work): first version built 5 Dec 2026, overnight run

Built in the paper-map theme from the 5 Dec 2026 brief; the standing reference, with what is left for Matt's visual run, is `docs/design/visual-ideas.md`.

- **B1 Queues drawn as marks.** Ambulances held are small vans and A&E queues are dots at each hospital, capped with a count · done (first version)
- **B2 Close-up of a struggling hospital.** Tap a hospital during a run for a cutaway of its day: A&E, wards, beds held by people waiting for care, intensive care, maternity and the vans outside, with tappable numbers · done (first version)
- **B3 Map crowding.** Hospitals nudged apart with leader lines, marks and labels in screen units, stations fade during a run · partly in (a true Belfast inset and real Belfast geography are left for the visual run)
- **B4 Restyle the new screens.** Menu as a map cover, decision round as a memo, headlines as a newspaper strip, info cards, hatched health bars · done (first version)

Also built on 5 Dec 2026: **Daily, crisis response** (replaces the session 7 Daily, which is in `archive/daily-v1/`): one trust, 72 hours, four cards from a hand of six to eight, a solver behind every puzzle, a move-by-move review and a share line; **decision rounds at major events** in Northern Ireland mode (at most four a game); **staff absence and the real intensive care surge** in the COVID-19 model.

Built in session 7 from earlier ideas here: the Daily puzzle (I5, I6: date seed, one twist, share line, one attempt counts) and decision rounds in Northern Ireland mode (close to I4, but every year rather than real decision years).


## 5b. Design build (5 Dec 2026): built

Built from `docs/design/design-plan.md` (brief in `docs/briefs/2026-12-05-design-build.md`); the report is `docs/reviews/2026-12-05-design-report.md`.

- **Feel in 2D** (tokens, type, bottom sheet, gestures, motion, sound and haptics off by default) · done
- **3D board** (low-poly NI, storeys by beds, camera, labels, 2D fallback) · done
- **Pressure on the model** (warm windows, roof rim amber then red, figures waiting, ambulances held, patients on the roads) · done
- **Landmarks and the opening** · done; **hospital cutaway in 3D** and **time of day** · not built
- **Screens** (grade stamps, memo cards with an Approved slip, Outbreak tints, slips as one system) · done; **3D vignettes on the menu**, **info cards as swipe layers**, **Belfast cluster when zoomed out**, **the Daily's hospitals as storeys** · not built
- **Style frames** · done (variation A, the shipped theme, chosen)

## 6. Next after the design build: immersion pass (Matt, 5 Dec 2026): planned

Matt's decision: this comes after the design build (`docs/briefs/2026-12-05-design-build.md`), as its own run. The design build only makes the alert system ready for it.

- **P1 You are the person in charge.** The game opens from the point of view of whoever runs the system: they open their laptop, and the screen zooms to fill the display, becoming the game. The laptop is the frame for everything that follows (inbox, calls, briefings) · planned
- **P2 An inbox that fills up.** Emails from invented Department officials, trust chief executives, journalists and campaigners. Some need a reply by a deadline, some are noise, and ignoring them has a cost · planned
- **P3 Pressure that escalates.** Quiet at first, then more frequent messages, the phone buzzing, overlapping demands and shorter deadlines as the system gets worse · planned
- **P4 Tempting traps.** A local campaign or an angry councillor (invented) pushes a choice that feels right but makes outcomes worse; giving in shows in the results · planned
- **P5 Pressure you can feel.** The ambient sound tightens, a faint tick near deadlines, the light cools slightly in a bad winter; subtle, never the dark style · planned
- **P6 Relief.** When things improve, messages calm down and praise arrives, so the turnaround is felt · planned

Rules: invented names only, no deaths as drama, and every pressure tied to a real figure in the bank.

Daily: marked Beta on the menu and top bar (5 Dec 2026). Matt wants a separate session to redesign each puzzle type deliberately (a recent puzzle gave no move to make).

## Northern Ireland mode: real options the model cannot yet apply (6 Dec 2026)
These are in the options catalogue (`bank/ni_options.csv`) with their sources, and the game shows them greyed out. Each needs an engine lever, and evidence in the bank for its size, before it can be chosen. Status: Idea. Build only when Matt asks for one by name.

| Option | Years it was on the table | Source | What the published evidence gives |
| --- | --- | --- | --- |
| Teams of physios, social workers and mental health staff in GP practices | 2018 to 2026 | Health and Wellbeing 2026: Delivering Together (2016) | West Belfast: 79% of physio, 86% of social work, 88% of mental health contacts managed in primary care (DoH poster 2026); no controlled NI estimate of GP or A&E demand saved |
| Regional day procedure and planned surgery centres | 2018 to 2026 | Elective Care Framework: Funding and Implementation Plan (2025) | Throughput only: about 17,905 patients at the two day procedure centres Oct 2020-Mar 2025 and 31,866 at cataract centres Dec 2019-Mar 2025 (ECF plan 2025); no net effect on list size published |
| Waiting list initiatives: buy extra operations for the longest waits | 2016 to 2026 | Elective Care Framework: Funding and Implementation Plan (2025) | DoH plan: £26m to clear about 3,100 over-4-year treatment waits (2025/26); bank has ni_niao_wl_key_facts_non_recurrent_funding (NIAO) on past non-recurrent rounds |
| Urgent care centres beside A&E | 2020 to 2026 | No More Silos: COVID-19 Urgent and Emergency Care Action Plan (Factsheet 1, July 2022) (2020) | Combined with Phone First: 24% of 231,000 users discharged with advice or to GP (to Apr 2022); no counterfactual, so no measured A&E reduction |
| Phone First: a clinical phone call before going to A&E | 2020 to 2026 | No More Silos: COVID-19 Urgent and Emergency Care Action Plan (Factsheet 1, July 2022) (2020) | See opt_phone_first_advice_share (24% advice/GP); no published NI effect on 4- or 12-hour waits |
| Hospital at home (acute care at home) | 2020 to 2026 | No More Silos: COVID-19 Urgent and Emergency Care Action Plan (Factsheet 1, July 2022) (2020) | no published NI effect size |
| A two-hour limit on ambulance handovers | 2020 to 2026 | No More Silos: COVID-19 Urgent and Emergency Care Action Plan (Factsheet 1, July 2022) (2020) | no published NI effect size; bank rows from NIAO (2025) show handover capacity lost rose from 14% (2019/20) to 25% (2023/24) |
| Fewer, larger hyperacute stroke units | 2019 to 2026 | Reshaping Stroke Care: Saving Lives, Reducing Disability (consultation) (2019) | no published NI effect size; bank has HASU staffing and volume rows (B) |
| Reconfigure small hospitals using the expert panel's criteria | 2016 to 2026 | Systems, Not Structures: Changing Health and Social Care (Expert Panel report) (2016) | no published NI effect size |
| Agency framework: approved suppliers at capped rates | 2022 to 2026 | Reduction in spending on off-contract nurses, midwives and healthcare support workers (DoH news) (2025) | DoH: off-contract spend down £120m since the framework started in May 2023 (to Dec 2025); effect on staffed beds not published |
| Support for unpaid carers | 2017 to 2026 | Power to People: proposals to reboot adult care and support in NI (2017) | no published NI effect size |

## 7. Matt's ideas, 14 Dec 2026 (tycoon look, detail on zoom, "do nothing" opening): Idea

Raised by Matt after the go-live. Nothing here is built; build an item only when Matt asks for it by name.

| Idea | What it is | Model | Status |
|---|---|---|---|
| **"If nothing changes" opening** | The game opens by running today's network forward with no action, fast, on the map: pressure spreads, the year counter runs, then one line of result and "Your turn". The run already exists (the no-action back-test: long waits 19% to about 28% by year 10) | Existing (R28). Ten years is covered by the bank (NISRA projections to 2036); twenty needs new NISRA rows to the 2040s and must be labelled a projection | Idea (Matt) |
| **Detail that arrives as you zoom** | Three zoom bands. Far: NI's shape, counties, hospitals. Middle: main roads, rivers, woods, town shapes, town names. Near: streets, fields, buildings, landmarks such as the Giant's Causeway. Smoother land than now (finer grid, smooth shading). Real shapes from OpenStreetMap (open licence, credit shown) so places are where you expect | Display only | Idea (Matt) |
| **Tycoon look** | Hospitals as recognisable buildings that grow with beds and wings; ambulances drive the roads; patients seen arriving; money and waiting figures tick; a build makes a small scene (scaffold, then open) | Display only | Idea (Matt) |
| **Play during the years** | The player keeps acting while the ten years run (pause, build, move staff), in place of build once then watch. The engine can already pause and take changes (`C.applyChange`) | Existing | Suggested (review 14 Dec) |
| **One headline score** | One number against NI today on screen; the four grades stay on tap | Existing | Suggested |
| **Less text on the first screen** | The planning panel opens with one line and one action; the rest on tap | Display only | Suggested |
| **Short scenarios** | Five-minute set pieces from real NI data ("A winter in the west", "Clear the list") with one goal and a star rating, in place of the full ten years as the only way in | Existing | Suggested |
| **Shareable result** | A result card with the map and score to post | Display only | Suggested |

**Built 14 Dec 2026** (session 11): the "if nothing changes" opening (ten years), detail on zoom, the tycoon look (first version), play during the years, one headline score, the one-line first screen, three short scenarios, the share card. Rows above stay for reference.

## 8. Suggested 14 Dec 2026, on how the game fundamentally works: not yet chosen

| Idea | What it is | Model |
|---|---|---|
| **Staff as the binding constraint** | Staff leaving and vacancy, so money alone stops working and "do nothing" no longer beats the real path | New (v1.1 list) |
| **Flow you can trace** | Tap a queuing ambulance and follow the cause back: full A&E, full wards, beds held, no care place | Existing (R13, R20, R21, R24) |
| **Published targets** | Score against the 4-hour and 12-hour standards and the Category 2 standard as well as NI today | New sourced rows |
| **Evidence grade on every lever** | The A to D grade shown on the option, so "how sure are we?" is part of the choice | Existing |
| **One-page brief of a plan** | What changed, cost, result against doing nothing, sources; and a link that reopens the plan | Existing |
| **Scenario ladder** | One idea per scenario (discharge, consolidation, staffing, hubs, winter), Design opening after | Existing |
| **Dilemmas shown neutrally** | For example a small A&E: outcomes against journeys, both sides sourced | Existing |
| **Two plans side by side** | Compare A and B on the same seed | Existing |
| **Ambulances on the real roads** | Route moving ambulances along the drawn roads (`board.geo.lines`) | Display only |
| **Twenty-year opening** | NISRA projections to the 2040s | New rows |

## 9. One crisis mode in place of Daily and Outbreak (Matt's idea, 15 Dec 2026): Built 15 Dec 2026

**Built as Seven Days** (brief `docs/briefs/2026-12-15-seven-days.md`), with Matt's changes to the design below: one crisis a week, not three threads at once; one card a day, not two; the crises are modelled on real events around the world; no buy-information play except the outbreak's rapid test. See `NOTES.md` and `PROGRESS.md` (session 12). The design as first written follows, for the record.

Matt: combine Daily and Outbreak into one game of unusual outbreaks and infrastructure failures, with political challenges to navigate, where real puzzles have to be thought through to reach a score. Working name **Seven Days**.

**The seat.** The player is the duty lead of one real health trust for one week: seven turns, one a day, about five minutes. The map opens zoomed in on that trust.

**Three threads, dealt together, that get in each other's way.** The puzzle is where they cross.
| Thread | Examples | What it takes away | Already in the game |
|---|---|---|---|
| An outbreak | Norovirus on the wards, a flu peak, a measles cluster, legionella in a hospital's water, one patient with a rare infection who needs an isolation room, a new virus | Beds (closed wards), staff (sickness), and it grows if left | Flu, norovirus, staff sickness (Daily); the outbreak node; West Nile virus |
| Something breaks | Cyber attack, red-warning storm, flooded roads, power or water failure, a ward closed as unsafe, a strike day | A named resource, on a timetable: records, a road to the next hospital, theatres, crews | Cyber, storm, flood, strike, major incident (Daily and Layer 6 events) |
| Permission and pressure | A decision above the trust's limit when no Executive is sitting; a duty to consult before a temporary closure; a request for military aid that takes a day to approve; an overspend that needs the Department | Time and freedom of action, never health directly | The no-Executive periods and budget shocks (Northern Ireland mode) |

**How "political" stays inside golden rule 4.** No parties, no named people, no verdict. Politics is modelled as process and as standing with three audiences: the Department (money and sign-off), staff, and the public served. Standing never changes a health outcome by itself. It only changes what the player is allowed to do and how fast: a sign-off that takes a day when standing is low and arrives the same day when it is high. That keeps "an action improves outcomes only where evidence says so" intact. Sizes that have no published figure are grade D design rows, tagged, and kept small.

**A turn.**
1. The morning line: what changed overnight, on the map.
2. The forecast, drawn as a band, not a line: the storm may land Thursday or Friday; the outbreak may be norovirus or something worse.
3. Play up to two cards from a hand of about eight. Some act today. Some are asked for today and arrive tomorrow (agency staff, military medics, a decision from the Department). Some spend standing (diverting ambulances from a local A&E, cancelling planned operations, compulsory overtime).
4. One card each day can instead buy information: a test result, a site inspection, a call to the neighbouring trust. It narrows the forecast.
5. The day plays out on the map in a few seconds, and each card says what it did.

**What makes it a puzzle and not a quiz.**
- Order matters: a card that arrives tomorrow has to be asked for before it is needed.
- The threads block each other's obvious answers: the flood closes the road, so the divert that solved Monday is gone on Thursday; the closed ward takes the beds the escalation plan relied on.
- Early cost against late damage: closing a ward on day 1 costs beds now and stops the outbreak taking three wards by day 5.
- Standing is a budget: spend it on the one unpopular move that matters.
- The same rules the Daily's generator now enforces: every day has at least two helpful plays, no card does most of the work, the best line is not the obvious one, and a solver proves it.

**Score.** One number: people who waited too long over the week (A&E waits over 12 hours, with cancelled operations and crew hours lost shown on tap), against a target, with one to three stars and "you reached N% of the best possible". If standing with any audience runs out, the week still finishes but the stars are capped.

**Three ways in, one engine.**
- **Today's week**: the same for everyone, seeded by the date, one attempt counts, share line. This is the Daily.
- **Cases**: weeks built on real Northern Ireland events from `v1/ni_events.json`, with sources, for the scenario ladder. Never a verdict on a real hospital or its staff.
- **COVID-19 in 2020** stays as the long case under the same button, unchanged.
West Nile virus becomes the "new virus" thread. The Black Death novelty is parked.

**The menu** goes back to four buttons: Design, Scenarios, Northern Ireland, Seven Days.

**What it teaches.** Resilience is spare capacity nobody wants to pay for; early action is cheaper than late; a trust cannot do some things on its own authority; the neighbour's beds are not free.

**Build notes.** Extend `v1/engine/daily.js` (hourly stock of patients, neighbours' pool, solver) from 72 hours to seven days; add the outbreak thread from the outbreak node's own spread rule at ward scale, and standing as three counters. New bank rows needed, each with a source: ward-closure lengths for norovirus (present), legionella and isolation-room figures, the military aid approval time, the trust's delegated spending limit, the consultation duty. Rows with no published figure are grade D. Size: one overnight run. It would replace the Daily remade on 14 Dec, so that engine work carries over.

**Risks.** Evidence for the standing effects is thin, which is why standing only gates permission and timing. Seven days with three threads is a larger search for the solver than 72 hours with one. It is a new mode while `perf.js` still fails and the fundamentals in section 8 are untouched (golden rule 6).

## 10. Seven Days: what could come next (15 Dec 2026): Ideas, none chosen
- **More crises from the evidence already gathered** (sources checked, not built): a faulty software update that takes GP systems offline (two thirds of NI practices, 19 July 2024); contaminated tap water (Brixham, 2024: 143 cases, 17,000 properties told to boil water); a strike week (Belfast Trust's own counts for 2024); a blood shortage (amber alerts of 2022 and 2024).
- **A forecast drawn as a band**: the storm may land a day early or late. Left out so that every week has one provable best line.
- **Ambulance crew hours** as a second score on some weeks, as the three-day Daily had.
- **A week's ladder**: Monday easy to Sunday hard, by hand size and by whether an Executive is sitting.

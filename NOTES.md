# Catchment notes

## 28 Nov 2026: two fixes from Matt's playtest

- **Tutorial hint showed code.** Tapping a hospital at step 4 of the guided start printed the hint's source ("() => dSVG(...)") instead of the hint. It now shows the hint text.
- **Placed hospitals kept following the pointer.** After placing a service the tool stayed armed, so a ghost hospital followed the mouse and the next click placed another. Now the tool lets go after each placement (pick it again to place another). While a tool is held, the hint says how to cancel: tap the tool again, right-click or press Esc (right-click is new). COVID mode's tools still stay picked, since they only act on hospitals and draw nothing under the pointer.

## 28 Nov 2026: COVID-19 mode, 2020 to 2022 in hindsight, with a solver

Matt changed the no-COVID rule (CLAUDE.md rule 4) and asked for a mode where you handle COVID with hindsight, plus an optimised solution that "solves the game".

### How it plays
- Start from the intro card: **COVID-19: 2020 to 2022, in hindsight**. NI's 9 real emergency hospitals on 2 March 2020, without the major trauma centre (it opens on its real date, 26 Oct 2020); Daisy Hill still takes strokes.
- Each week the real number of COVID patients in NI hospitals arrives (hollow ink rings) and is shared between open hospitals by the emergency patients each serves. The bar shows COVID patients in hospital.
- Three tools in the tray, each a tap on a hospital (also on its card): **pause planned care**, **surge beds** (60 → 120 → 230 → 0) and **close an ED** for now. Paused hospitals show a crossed-out planned bar; surge beds a dashed square.
- "What NI did" appears as hints on the real dates (curtailment, lockdown, Daisy Hill's ED, the Nightingale, restart, second surge plan, trauma centre, vaccines, third surge, restart).
- Two years, with a review card at each (you · NI did · real), then an end card against **what NI did** and **carrying on as normal**, both replayed in the same model.
- Stars: ★ finish without the Department stepping in; ★★ beat both what NI did and carrying on as normal; ★★★ also fewer COVID deaths and fewer avoidable deaths than either.
- **Find the best plan** runs the solver in the browser (about 7 seconds), shows the plan hospital by hospital with its results, and lets you **watch it** play out.

### The model (plain English)
- **R40 the waves.** Weekly COVID inpatients (UK coronavirus dashboard, NI, via Our World in Data) are added to each hospital's bed need in proportion to its share of emergency bed demand.
- **R35 people stayed away.** ED visits −26.2% in 2020/21 and −9.2% in 2021/22; other emergency bed use × 0.792 and × 0.939 (derived from NI occupied beds after taking out COVID and planned patients).
- **R41 planned care.** Planned patients use about 14.5% of acute beds (NI admissions × England lengths of stay). With COVID circulating, precautions cost 15.0% of planned work (2021/22 day cases, no regional pause). Pausing a hospital cuts 63.7% of its planned work (derived from 2020/21's −34.2% day cases and the real pause dates) and frees the elective share of its beds. Planned care hubs (autopilot) pause in proportion to hospital beds paused.
- **R42 crowding and COVID deaths.** COVID patients' odds of death ×1.23 when their hospital is over 85% full and ×0.83 under 45% (Wilde et al. 2021; the study measured intensive care beds, the game uses acute beds). The base death rate is fitted so that NI's real response, replayed, gives NI's real hospital deaths to the end of 2021 (4,036 × 69.9% = 2,821): fitted rate 26.1% (the bank's rough derived figure is 28.7%).
- **R43 surge beds** join the hospital's beds and nurse need and cost the usual bed-day price. Without spare nurses they add little.
- Budget: what the real network costs to run in a normal year plus the usual rise. COVID money is not modelled.

### The solver
A coordinate search over one rule per hospital: pause planned care while COVID patients fill more than θ of its beds (θ = always, 5%, 10%, 15%, 25% or never; restart below θ/2), open surge beds while paused (0, 60, 120, 230: steps of the real Nightingale up to its planned size), and close the ED while NI's COVID inpatients exceed the median or upper quartile of the real wave. It starts from carrying on and from NI's real response, keeps any change that raises the final score, and stops when a sweep finds nothing. 273 plans, about 9 seconds in Node.

| Run | Final score | COVID deaths in hospital | Avoidable deaths | Beds full (yr 1, yr 2) | Planned under a year (yr 2) |
| --- | --- | --- | --- | --- | --- |
| What NI did | 90.0 | 3,329 | 479 | 76.6%, 87.5% | 46% |
| Carrying on as normal | 91.4 | 3,346 | 503 | 77.2%, 88.0% | 48% |
| **Best plan found** | **92.4** | **3,226** | **302** | 75.7%, 83.7% | 39% |

The best plan: pause planned care at the Royal and Craigavon once COVID patients fill 10% of their beds, opening 60 surge beds while paused; at the Mater and South West Acute from 5%; at the Ulster, Causeway and Daisy Hill from 10%; keep Antrim and Altnagelvin running; close no ED. In words: pause where and when the COVID patients are, not everywhere for set dates, and keep every ED open.

### Back-test and honest caveats
- Occupancy, replaying NI's response: 76.6% (year 1) and 87.5% (year 2), against real acute occupancy of 67.3% (2020/21) and 77.7% (2021/22). The model starts too full, because it uses today's beds and demand rolled back to 2020.
- Hospital deaths match by construction (fitted), so they are a calibration, not a test.
- The waiting list reaches 388,054 against a real 374,054 (March 2022), but it hits rule R30's yearly limit in every plan, so it barely differs between plans. The cost of pausing shows in planned patients waiting under a year. Referrals fell in the pandemic, which the model does not know.
- **Carrying on as normal outscores NI's real response in this model.** The main reason is that the model cannot see intensive care, and the main purpose of pausing planned care was to move theatre staff into intensive care. So the model undervalues pausing. That is why the stars need you to beat both, and why the end card says to read the comparison as a lesson about beds and waiting lists, not a verdict.
- The waves are fixed (lockdowns and vaccines are already in them). Staff absence, care homes, testing and hospital-acquired infection are not modelled.
- The DoH NI dashboard reported more inpatients at the peak (869 on 13 Jan 2021) than the UK dashboard series used (532), because of a wider definition. The game uses the lower series.
- Source checks: the waves and admissions series were downloaded and checked. The other new rows (Wilde et al., NISRA, Belfast Trust FOI, Health Foundation, rebuild dates) were checked against search summaries only, because this environment cannot reach those sites. Each such row says so in its notes; please confirm them.
- Rebuild and Reform results are unchanged (Tier 1 par 54.4, five big 59.3, Reform left alone 74.1).

### Tests
`check_bank.py` passes; `trial.js` prints the COVID runs and the solver; `selftest.js` passes (38 checks, including COVID start, tools, a full two-year run, the solver and watching the best plan; no console errors).

### Questions for Matt
1. Shall I add intensive care to COVID mode? It needs NI's critical care beds (baseline and surge), COVID intensive care patients (the series exists) and their outcomes in the bank. It would let pausing planned care show its real purpose.
2. Is "beat both what NI did and carrying on as normal" the right goal, or would you rather score against NI's real response only?
3. Should lockdown timing be a lever? It was an Executive decision, so it is political; the evidence (e.g. a week earlier) is strong but contested.
4. The solver tries one rule per hospital. Do you want a finer week-by-week search (slower, maybe a minute in the browser)?
5. K14: with COVID now allowed, I've kept Rebuild's "novel pandemic" event and its badge as they were. Happy with that?

## 27 Nov 2026: v4.1, bug fixes from the playtest review

Matt asked for the bugs in `docs/reviews/2026-11-27-playtest-and-genre-review.md` (section K) to be fixed. K1–K13 and K15 are fixed; K14 is his call. No figure in the bank changed and no model rule changed, so every trial score is the same as v4 (Tier 1 par 54.4, Tier 2 par 56.1, five big 59.3 / 60.1).

| Bug | Fix |
| --- | --- |
| K1 favicon 404 | The page carries its own small icon, so the browser no longer asks for `/favicon.ico`. |
| K2 phone bar cut to "Se…", "Y…" | On a phone the bar drops filler words ("capital", "left", "of 10", "score ·"): it reads "Year 3", "fund", "a year", "NI 54". In Tier 2 and Reform the phone strip drops its little bars so all five types fit. |
| K3 end bar 45 · NI 44 v card 54 v 54 | After the tenth year the bar shows the final score and NI's final score, the same as the end card. |
| K4 54 v 54 tie | The end card gives the gap to one decimal place ("Just 0.4 points behind NI's real hospitals (53.6 against 54.0), so the second star was missed", or "Level with" / "points ahead of"). |
| K5 Royal hard to tap | A tap picks the emergency hospital first where services crowd together; tapping the same spot again steps through the rest, with a one-line hint. |
| K6 Reform hint stays after Start | The set-up hint clears when the clock starts. |
| K7 placement priced at 300 beds | A new emergency hospital is built at 300 beds or the largest size the money left allows (never below the minimum), with a hint saying so. The placement preview uses the same size. |
| K8 tutorial replays | The guided start runs once and is remembered in the browser (`localStorage`, with a fallback for this visit if storage is blocked). Later games show every patient type from the start, with a one-line reminder of the goal. |
| K9 trauma centre impossible in Reform | A department needs a hospital at least as big as the smallest real NI site running it today. A real hospital that runs that department today (the Royal, for major trauma) can now add it at its own size, as the Royal really did on 26 Oct 2020 (`mtc_opened`). Rebuild is unchanged. |
| K10 "989% full", "rota 195%" | The card leads with one word that matches the ring: **Coping**, **Stretched** (amber, past R13's threshold) or **Overwhelmed** (red, "needs about 836 beds a day but has 300 staffed"). Over 100% on the rota now reads "a full rota (195% of the standard: NI's consultants are shared across fewer emergency departments, so they go further)". |
| K11 town labels under hospitals | Town names are drawn after the services; where a service sits on a town, the name goes underneath it. |
| K12 phone map not fitted | On a tall screen the map sits just under the strip, so all the spare space is at the bottom, where the hospital card opens. The phone card is a little shorter (42% of the screen, or the free space below the map if that is more). |
| K13 set-up score 78, year 1 70 | Before Start, the target in the bar and the strip is NI's real hospitals measured the same way (a calm week before winter and before the year's event), so both numbers are like for like. The year 1 card explains the drop: "Your set-up estimate was 78… NI's real hospitals went from 81 to 69 the same way." |
| K15 same events every run | The first Rebuild in a tier uses the tested seed; each later one draws a new order of events (flu still first). NI's real hospitals are run through the same events, so the target stays fair. |

Checked with `trial.js` (unchanged results), `selftest.js` (all 30 checks pass, no console errors) and a separate run that checks each fix on a phone and on a desktop.

### Questions for Matt
1. **K14:** the "novel pandemic" event and its "Survived the pandemic" badge sit close to the no-COVID rule. Keep them, rename them (e.g. "a severe new infection") or remove them?
2. Happy for every game after the first to have new events? The catch is that two players' scores are only comparable on the same events. The planned daily challenge would fix that with one shared seed a day.

## 27 Nov 2026: v4, making it legible ("am I winning?")

Matt's playtest: the game was hard to read. Fast dots, hospitals that always looked full, no way to tell stroke patients from anyone else, and no way to know whether you were winning. Brief: `docs/briefs/2026-11-27-legibility.md`. This run builds the "Departments, Mini Metro style" item from `docs/FEATURES.md` plus the feedback items in the brief. The model's rules and numbers are unchanged apart from the two points under *Model changes*.

### What changed
1. **Patient types you can see.** Four types at Tier 1, five at Tier 2, each with its own shape and colour: emergency ● (blue), stroke ▲ (violet), heart attack ■ (teal), major trauma ◆ (rose), planned ▬ (ochre, Tier 2). The same shape is used for the moving patients, for the departments shown above each hospital and in the top strip. Colour is never the only cue.
2. **Patients go where they are treated.** A stroke patient travels to the nearest stroke unit, not the nearest hospital. A patient who passes a nearer hospital, or arrives late, leaves a thin trail. Late patients turn red. If no hospital has that department, the patient pulses red at their town. Towns that cannot get a type treated in time show small red outlines beside them, like a crowded Mini Metro station. These appear only once at least one such unit exists, and never while you are choosing where to build, to keep the map clean.
3. **The strip ("am I winning?").** A slim row under the top bar shows each patient type's share treated in time, against **NI's real hospitals in the same year with the same events** (in Reform: the 2016 network left alone). It is green when you are at or above that, amber up to 5 points below (`ui_par_band`, a new grade D display row) and red further below. Tapping a type highlights its hospitals, colours every town by whether it is reached in time, fades the other patients, and says how many a year miss out and where.
4. **A target score.** The score now reads "score · NI 69" and turns green when you are ahead of NI's real hospitals that year, red when behind. The real network is run through the same 10 years (same seed and events) with no player action (`parRun` in `model.js`). Tier 1 par: **54.4**, Tier 2: **56.1**.
5. **Pressure rings mean something.** The ring fills with bed occupancy. It is grey while comfortable, amber from R13's threshold (85%, where 12-hour waits start to climb) and red and pulsing when there are more patients than staffed beds. "Full" is no longer the same as "failing".
6. **Departments added independently.** Stroke, heart attack and trauma can be added in any order, each with its own Add or Remove, its shape, cost, minimum size and a live line: "On your map: heart attacks in time 0% → 78%, about 7 fewer avoidable deaths a year, score +11.4". The tray tool is now **Departments** ("Units" on a phone): tap a hospital to open its card.
7. **Placement preview.** While choosing a town (hover with a mouse, or drag on a phone), the hint shows what a service there would change: score before → after, the patient types it moves, people newly within an hour, build cost, and "over budget" if you cannot afford it.
8. **Guided first minute, one type at a time.** Place a hospital (emergency circles only) → size it (the ring explained) → strokes appear, add a stroke unit → heart attacks and trauma appear, aim for green, Start → "beat NI's real hospitals". Skipping shows everything.
9. **Clear win condition.** The end card gives 1–3 stars: ★ keep it running 10 years (the Department does not step in); ★★ beat NI's real hospitals over the 10 years; ★★★ do that and, in year 10, treat every type in time at least as well as they would. Year cards show "Ahead of / Behind NI's real hospitals", a you · NI row for each type, and a one-line nudge naming the worst type and district (e.g. "Strokes in Mid Ulster are not reaching a stroke unit in time: 64% against 94%").
10. **Intro and How to play** state the goal and give the shape key.

### Model changes
- **Departments are independent.** `svc.u = { stroke, heart, trauma }` replaces the stacked `spec` count (older callers passing `spec: n` are converted). Today's and 2016's real networks now take each site's actual units from the map data rather than assuming a heart centre implies a stroke unit.
- **Specialist running costs.** `cost_spec_heart` (£6.6m) and `cost_spec_trauma` (£15m) are labelled "on top of" the other units, so each is now charged as that unit's own cost. Before, they were read as cumulative totals, and the hospital card's "£4.0m/yr for heart" disagreed with the model. A hospital with all three now costs £24.2m a year in specialist teams (was £15m). Logged in `bank/changelog.csv`. Effect on calibration: today's modelled running cost is £2,918.6m (was £2,906.8m). Trial scores are unchanged to one decimal place.

### Trial scores (final, Tier 1 / Tier 2) against the new target
| Strategy | Tier 1 | Tier 2 | Beats NI's real hospitals? |
| --- | --- | --- | --- |
| NI's real network (par) | 54.4 | 56.1 | — |
| Five big hospitals | 59.3 | 60.1 | yes |
| One giant | 49.6 | 49.6 | no |
| Twenty small | 44.2 | 47.6 | no |
| One default ED | 25.1 | 24.5 | no |

The target is meaningful: a sensible network of a few well-sized hospitals beats it, while spam, one giant site or doing little do not. Reform back-test unchanged (left alone, final 74.1).

### Known weaknesses
- Moving shapes are not to scale. Rare types (strokes are about 1 in 100 emergency visits) are drawn far more often so they can be seen. The Sources sheet and each type's "How this works" say so.
- "Treated in time" for major trauma means "reaches a major trauma centre busy enough to give the survival benefit" (R05). The model has no trauma travel window, so trauma shows 100% as soon as one busy enough centre exists.
- The placement preview covers emergency hospitals, urgent care, hubs, community care and GP access. For departments, the preview is on the hospital card.
- Ward-level detail is still missing: ICU and maternity have no evidence-backed effect yet.
- Everything from v3's list still applies (Reform 12-hour waits, bounds not enforced where units differ, town-only placement).

### Questions for Matt
1. Is "beat NI's real hospitals" the right target, or would you rather a fixed score to aim for?
2. Do the five shape and colour pairs read clearly on your phone? The rose ◆ and brick red are the closest pair.
3. Should the dots be closer to real proportions (fewer strokes) now that the strip carries the numbers?
4. Is the third star (every type at least as good as NI in year 10) too hard, or about right?
5. Next: the small test squad from the brief (exploit bot and design critic first), or another round of your own playtesting?

## 27 Nov 2026: v3, the playtest fixes and Reform mode

All nine items from Matt's 27 Nov playtest are built, tested and pushed, one commit each.

### What changed
1. **Free planning phase.** Before Start, drag any placed service to another town, resize it or remove it. Removing refunds its build cost in full. After Start, services stay put; building costs the capital fund and takes time.
2. **Two budgets.**
   - *Check first (what v2 did):* v2 had no build budget. It turned building costs into a hidden yearly charge (5.5% of the capital cost) added to running costs, and the only budget was today's running cost plus 5%. Matt's three 1,200-bed hospitals broke it mainly because 3,600 beds cost more to **run** (about £2.8bn a year) than today's 3,117 modelled beds; the hidden building charge was only £152m of that.
   - *Now:* a one-off **build budget** of £2.74bn, the capital cost of today's real network at the bank's prices (EDs, beds, urgent care units, hubs). Whatever is left at Start becomes a **capital fund** paid out in equal shares over the 10 years. Builds after Start take `build_weeks_major` (52 weeks; hospitals and hubs) or `build_weeks_minor` (26 weeks; everything else, and extra beds). The **running budget** is today's running cost × `budget_rebuild` (5% headroom), rising 1% a year. Running costs no longer include any building charge.
3. **Budget that bites (R39).** An overspend becomes debt with 5% interest; half the debt is taken off next year's budget; if the debt passes 10% of the yearly budget the Department steps in and the run ends, and the lost years score nothing. This replaced cutting planned work to cover an overspend.
4. **Bed slider.** 50 to 1,200 beds in steps of 25, with live build cost, running cost and people served.
5. **Default units by size.** The hospital card says what it includes (a 24/7 emergency department, its beds, the consultants and nurses it needs) and lists the specialist units up front: what each does, its yearly cost, a live estimate of its effect on your map, and its minimum size. Minimum sizes come from the smallest NI hospital running each unit today (map data): stroke unit 150 beds (South West Acute), heart attack centre 375 (Altnagelvin), major trauma centre 800 (Royal Victoria). ICU and maternity are not added: the bank has no evidence-backed effect for them yet.
6. **Accessible placement.** Services go in towns (the 60 largest settlements, 2021 Census); valid towns light up while placing or moving, and drops snap to the nearest. Road distance is not used because the map's roads are simplified to about ten corridors, which would wrongly exclude towns such as Larne, Newcastle and Limavady.
7. **Learning to play.** Guided first turn: place a hospital, size it, add a stroke unit, press Start. Each tool explains itself the first time it is picked. The How to play card covers towns, the slider, the two budgets and debt.
8. **Rule bounds.** Each rule's `min_effect`/`max_effect` is enforced where the game computes the same quantity: R01 travel minutes, R10 cost per ED visit, R11 consultants per ED, R12 weekly suspension chance, R13 12-hour share, R16a visits avoided, R17 GP effect, R20 ambulance capacity lost, R29 season multiplier, R30 yearly list change. Not enforced where the game uses a different quantity from the bank's effect unit: R02, R04, R07 (game uses in-time thresholds, not outcome curves), R05 (odds multiplier applied once), R15 and R24 (bank unit is care-home-linked delays only), R21 (game shifts journey minutes; bank unit is Category 2 response time), R26 (game uses £ per WTE). Visible effect: a bad network's waiting list can now grow by at most 40,000 a year.
9. **Reform mode, first version.** Start from NI's real 2015/16 network in the bank: nine adult Type 1 EDs at their 2015/16 acute beds, Lagan Valley and Downe (Type 2, limited hours) and the Type 3 sites as urgent care, stroke units and heart attack centres as they were (Daisy Hill keeps its stroke unit; its stroke admissions moved to Craigavon only in May 2023), and no major trauma centre (it opened in October 2020). The real Executive gaps (9 Jan 2017 to 11 Jan 2020, 3 Feb 2022 to 3 Feb 2024) lock new hospitals, closures and bed changes; smaller services can still go ahead (R34 now on). A capital fund of £135m a year: the bank's 2025/26 capital budget scaled to the map's share of spending. Running budget: what the 2016 network costs to run, rising 1% a year. Each year and at the end you see **you · left alone · real** for 12-hour waits and the outpatient list, and your score against the same network left alone.

New bank rows (all grade D, logged in `changelog.csv`): `build_weeks_major`, `build_weeks_minor`, `debt_interest`, `debt_repay_share`, `debt_floor`, `ed_beds_min`, `ed_beds_max`, `ed_beds_step`, `ed_beds_default`. New rule R39. Updated: R38 (two budgets), R34 (on), `budget_rebuild` relabelled as running-budget headroom.

### Reform back-test (the real 2015/16 network left alone)
| Year | 12-hour waits, model | real | Outpatient list, model | real |
| --- | --- | --- | --- | --- |
| 2016/17 | 17.9% | 1.0% | 247,049 | 253,093 |
| 2018/19 | 15.8% | 3.7% | 320,288 | 288,754 |
| 2020/21 | 22.8% | 7.4% | 400,288 | 347,518 |
| 2022/23 | 29.4% | 16.3% | 480,288 | 401,201 |
| 2025/26 | 39.8% | 21.6% | 600,288 | 510,680 |

The list tracks reality within about 15%, because planned capacity is calibrated so that, left alone, it grows by the real 2016–2023 average (26,579 a year). The 12-hour waits do not: they start far too high and end too high, because the bed-occupancy rule (R13) cannot explain the 2016–2026 rise. Scoring against the same model left alone cancels most of that bias, and the real figures are shown beside the model's so players can see the gap.

### Rebuild trial scores (final score, Tier 1 / Tier 2)
Five big hospitals 59.3 / 60.1; one giant 49.6 / 49.6; twenty small 44.2 / 47.6 (and over the build budget at 2,850 vs 2,740); one default ED 25.1 / 24.5. Overspending £680m a year: the Department steps in after year 1 (final 4.7).

### Known weaknesses
- Reform's 12-hour waits (above). Reform replays only the Executive gaps; strikes, the pandemic year, encompass and the hospital network decision are in the bank as dates but not yet in the game. Reform's budget rises 1% a year in real terms rather than following the real (cash) budget series.
- The build budget has no capital cost for specialist units (only running costs), so units are cheap to add before Start.
- In Reform, three community care services cost more than their modest bed effect saves, so they lower the score: that is what the evidence in the bank says, but it may surprise players.
- Placement is town-only; travel-time scoring of sites is a later step.
- 68 of the 154 numbers the game now reads are grade D assumptions (26 A, 18 B, 42 C).

### Questions for Matt
1. Is a 10% debt limit before the Department steps in about right, or should overspending be tolerated longer?
2. In Reform, should hospital changes really be fully locked during the Executive gaps (3 years, then 2), or just slower and more expensive?
3. Should specialist units have a build cost as well as a running cost?
4. Reform v1 skips the pandemic year. Leave it out (politically awkward), or replay it as the real falls in activity?
5. Are 52 weeks to build a hospital mid-run and 26 for smaller services the right pace for a 10-year game?

## Earlier

### 27 Nov 2026: one data bank

The game now reads the master data bank in `bank/`. The temporary run 2 bank (`data/`) and the script that generated it (`src/gen_data.js`) are gone.

### What changed
- **Wiring, not numbers.** `src/figmap.js` says which bank row(s) each game number comes from (for example `nnh` → `curve_deaths_from_long_ed_waits_nnh`). It holds ids and unit conversions only (per cent → share, £ → £m), no values. Age-band figures are read from the six per-band bank rows.
- **74 of the game's 137 numbers** already had an equivalent in the bank and now read it. The other **63** (mostly run 2 assumptions: reaches, event sizes, building costs, badges) were added to `bank/figures.csv` with their source and grade, and logged in `bank/changelog.csv`.
- **Rules.** `bank/rules.csv` gained two columns: `status` (on / off / not used; the game skips anything not "on") and `game_formula` (how the current game applies the rule, which is sometimes simpler than the bank's full formula). The method sheet now shows both.
- **Rule ids now follow the bank.** Run 2 had reused some ids for different things. Agency staff is R26 (was R28), seasons R29, the waiting list R30 (was R29). Three Rebuild-mode rules that had no bank rule were added: **R36** headline score (was R35), **R37** random yearly events (was R34), **R38** Rebuild budget and building charge (was R32).
- **Build.** `node src/build.js` now writes `index.html` at the repo root. The page reads `bank/*.csv` when it opens. A copy of the 186 bank rows it uses is built in as a fallback (for opening the file directly, or as a Claude artifact).
- `scripts/check_bank.py` now checks the two new rule columns. A rule that is on must say how the game applies it.

### Values that changed (the bank's value is now used)
| Game number | Run 2 value | Bank value | Why the bank wins |
| --- | --- | --- | --- |
| Winter bed demand | 1.10 | 1.09 | Bank is derived from NI data (C); run 2's was an assumption (D) |
| Summer bed demand | 0.95 | 0.94 | As above |
| Share of avoidable ED visits an urgent care unit catches | 0.70 | 0.50 | Both assumptions; the bank is the master. Its range is 0.2 to 0.7 |
| ED visits avoided per urgent care attendance | 0.200 | 0.205 | Same study, unrounded |
| ED visits cut per 10 points of GP continuity | 1.30% | 1.26% | Same study, unrounded |
| Health resource budget | £8,410m | £8,409.7m | Unrounded |

### Trial scores before and after (final score, Rebuild mode)
| Strategy | Tier 1 before → after | Tier 2 before → after |
| --- | --- | --- |
| Five big hospitals | 57.1 → 56.7 | 56.3 → 55.9 |
| One giant hospital | 48.9 → 48.5 | 48.5 → 48.1 |
| Twenty small hospitals | 40.6 → 41.2 | 45.8 → 46.4 |
| One default ED | 24.5 → 24.3 | 24.2 → 24.0 |
| Nothing | 0.3 → 0.3 | 0.4 → 0.4 |

Scores move by less than a point. Avoidable deaths rise by about 2 to 6% across strategies. That is mostly the urgent care change: with real NI urgent care units catching fewer patients, the calibration sees about 5% more ED visits (695k → 734k). The 12-hour-wait curve then refits slightly steeper (k 12.7 → 13.9), so every network has a few more long waits. The calibration still reproduces today's 21.6% waiting over 12 hours and 95.4% occupancy (published 95.7%).

### Tests
- `python3 scripts/check_bank.py`: all checks pass.
- `node src/trial.js`: all strategies complete; the bank fits (137 figures, 40 rules).
- `node src/selftest.js` (Playwright; desktop and phone): the page fetches `bank/` at runtime, the tutorial works, numbers open their source, a full 10-year run completes, no overflow, no console errors. Opening `index.html` directly uses the built-in copy without errors.

### How the model works (plain English)
Each week, people across NI create demand by age (ED visits, bed days, strokes, heart attacks, severe injuries, care needs, planned referrals). They go to the nearest services by travel time. Beds fill up. Above 85% full, 12-hour waits climb steeply, and long waits for admitted patients are linked to extra deaths. Specialist patients count as treated in time only if a capable centre is close enough. Care capacity frees beds, urgent care and GP access take a little pressure off EDs, and hubs protect planned care. Rotas, staff, costs and a yearly event shape the 10 years. The score weighs deaths prevented, care in time, staff kept and budget balance, times value for money.

### Known weaknesses
- `admit_share` reads the bank's share of ED attendances admitted (16.1%) but the game uses it as the share of 12-hour waiters admitted. Run 2 made the same approximation. Check whether a better bank row exists.
- Three numbers are in the bank but not read by the model yet: `stroke_death_30`, `stemi_death_30` (the time-gradient curves; the game uses simple in-time thresholds) and `budget_real`.
- Several bank rules are richer than the game: R02 and R04 have time-benefit curves the game reduces to 60- and 90-minute thresholds. The method sheet shows both.
- Badge thresholds differ from the spec. The spec's "Fairest map" uses a 15-minute travel gap; the game uses a 10% outcome gap.
- 61 of the 137 numbers the game uses are grade D assumptions.

### Questions for Matt
1. Happy for the bank's 0.5 urgent care capture (instead of 0.7) to stand? It makes urgent care units a bit less powerful.
2. Should the game move from in-time thresholds to the bank's time-benefit curves for stroke and heart attack? It's more accurate but harder to explain on screen.

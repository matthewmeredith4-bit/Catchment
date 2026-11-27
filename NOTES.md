# Catchment notes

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

# Analysis notes: how the simulation works now (v4.1, 29 Nov 2026)

Written for the optimal-play run (`docs/optimal-play-report.md`). Plain English; rule ids refer to `bank/rules.csv`.

## Is the latest version in the repo?

Yes, as far as the repo can tell. `main` and the session branch both end at `5e89801 Fix review bugs K1–K13 and K15 (v4.1)`, which matches the last item ticked in `CLAUDE.md`. `index.html` rebuilds from `src/` to the same page. If you have a newer local build you haven't pushed, these results describe v4.1, not that build.

## The pieces

- `src/model.js` holds the whole simulation and no drawing code. It already ran in Node (`src/trial.js` uses it), so the "split" for this run is just a thin harness, `sim/core.js`, that builds networks the way the UI does and steps the weeks. `src/ui.js` only draws, takes input and calls the same model functions.
- The only randomness in the model is one seeded generator per run (`mulberry32`, created in `newRun(seed)`). The UI's other `Math.random()` calls only animate the patient dots and never touch the model. The UI picks the seed: the first game in a tier uses `20261127 + tier`, and later games use a random one. This run adds `index.html?seed=N` so a browser game can be replayed exactly.

## One week (`stepWeek`)

1. **Who goes where** (`assign`, recomputed only when the network changes). Travel time comes from straight-line distance (R01: 3 min plus 48 km/h for the first 30 km, then 62 km/h). Emergency patients from each of the 339 population points (60 towns and 279 rural points) are shared among the EDs within 30 minutes of their nearest one. The share is weighted by `(beds + 40) / (minutes + 5)²`, then evened out by bed pressure over 14 rounds. GP access schemes cut ED visits within 25 min (R17, capped at 5%). An urgent care unit within 30 min sees the avoidable visits, and about 1 ED visit is avoided per 5 it sees (R16a). Strokes, heart attacks and major trauma go to the *nearest* unit of that kind, whatever its size.
2. **Rotas** (R11, R26). Nurses needed = beds × 2.44 plus ED staff. Consultants needed = max(12, visits / 4,000) per ED, drawn from a fixed NI pool of 97.5 WTE. Agency staff can add up to 10%.
3. **Beds and 12-hour waits** (R15, R13). Bed demand rises with winter (×1.09), the year's surge, delayed discharges (fewer with more community care) and demographic growth. Occupancy = demand / staffed beds. The 12-hour share rises with the square of occupancy above 85%; its steepness is refitted at load so today's real network gives the published 21.6%.
4. **Ambulances and specialist care** (R21, R02–R08). Full EDs hold ambulances, which lengthens journeys by up to 15 min. Stroke counts as "in time" if the unit is within 60 min. A unit with fewer than 417 strokes a year is slow, so its clot-busting patients also need to be within 35 min. Heart attack: within 90 min of a centre with at least 100 cases a year. Trauma: at a trauma centre with at least 240 cases a year, with no travel limit.
5. **Planned care** (R16, R30). Capacity comes from beds (fewer when occupancy is above 92%) plus planned-care hubs (Tier 2; Tier 1 gets today's hub output on autopilot). The waiting list grows by demand minus capacity, and the median wait sets the share treated within a year.
6. **Money** (R10, R38). ED cost per visit plus **£0.785m a year per bed** (the dominant cost), plus each department's own running cost (stroke £2.6m, heart £6.6m, trauma £15m a year), locums, urgent care, hubs (£1,375 a case), community care (£17.2m) and GP schemes (£4m). The running budget is 1.05 × what today's network costs, rising 1% a year.
7. **Deaths and score** (R14, R36), below.
8. **Rota failures** (R12). An ED below 40% of its share of consultants can lose 24/7 cover at random (up to 2% a week) and then runs as urgent care for 26 weeks. This is the only random draw during a run.

At each year end: nurses grow 1% a year, less a drift if beds run above 92% (R27). Consultants grow 2% a year. An overspend becomes debt at 5% interest, and half the debt is taken from next year's budget. If debt passes 10% of the budget the Department ends the run (R39) and the missing years score 0. Then the next event applies, the budget rises and the capital fund pays out.

## Building (Rebuild)

- **Build budget** = the capital cost of today's real network at the bank's prices: £2,740m. That is £22.5m per ED + £0.75m per bed + £5m per urgent care unit + £25m per hub. Community care, GP schemes and departments cost **nothing** to build. They cost only running money.
- Placement is towns only (the 60 largest), one service of a type per town, beds 50–1,200 in steps of 25. Departments need the bed count of the smallest real NI site that runs one (stroke 150, heart 375, trauma 800).
- Whatever is left at Start is paid out as a capital fund over 10 years. Building after Start takes 52 weeks (EDs, hubs) or 26 weeks (others).

## Score

Each week: `100 × (0.35 × deaths avoided + 0.35 × treated in time + 0.15 × staff + 0.15 × budget) × value for money`.

- *Deaths avoided* = 1 − avoidable deaths / the most the model could produce. Deaths come from 12-hour waits (1 per 82 admitted long-waiters) and from stroke, heart and trauma cases not treated in time.
- *Treated in time* = the plain average of ED in time (visits *avoided by urgent care count as in time*), the share of stroke, heart and trauma cases treated in time, and planned care within a year.
- *Staff* = half nurse fill, half consultant fill (capped). *Budget* = 1 if within budget, falling to 0 at 5% over.
- *Value for money* = (in time ÷ cost) against today's network, clamped to 0.8–1.2.
- The final score is the mean of the 10 yearly means. The maximum possible is 120. Any network with an ED scores at least about 24, because the staff and budget parts are full when the network is small and cheap.

## Events (R37)

There are 10 events and 10 years. **Year 1 is always a flu winter. Years 2–10 are a seeded shuffle of the other 9, so every run sees every event exactly once.** Only the *order* changes between seeds. Together with rota-failure luck, that order is the whole of the randomness, which is why scores vary so little from seed to seed. Four events offer a choice (flu, strike, recruitment failure, care homes), shown on the year card. Until this branch, year 1's flu choice was never offered in the browser, because no card opened before year 1. This branch shows it when Start is first pressed (the one gameplay-facing change in the run, see the report).

## The headless harness (this run)

- `sim/core.js`: `makeEnv(overrides)` loads the bank (optionally scaled, for robustness runs), `runPlan(env, plan, {tier, seed, policy})` runs one game, and `cloneRun` copies a run mid-game. It uses a copyable random generator that gives exactly the model's sequence.
- `sim/policy.js`: event-choice policies (fixed, one-year look-ahead, Monte Carlo rollout).
- `sim/strategies.js`: the scripted bots. `sim/optimise.js`: the plan search. `sim/robustness.js`, `sim/levers.js`, `sim/charts.js`: the report's analyses.
- `npm run sim -- --strategy centralise --seeds 500` prints the score spread and a per-council readout.
- `npm run sim:test` proves Node matches the browser on 3 fixed seeds. Every random draw (rota failures) is identical, and final and yearly scores agree to within 1e-9. They are usually identical to the last digit; the last binary digit can differ between Chromium and Node.

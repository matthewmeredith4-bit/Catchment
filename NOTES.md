# Catchment notes

## 27 Nov 2026: one data bank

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

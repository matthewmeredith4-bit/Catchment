# Catchment v2 model spec (tiers 1 and 2)

Written in run 1 (27 Nov 2026) for run 2 to code against. Every number the
model uses lives in `data/figures.csv`; every relationship lives in
`data/rules.csv`. **The game code must hold no numbers of its own**: it reads
a figure by id and a rule by id. Rule ids below (R01 to R35) are the ids in
`rules.csv`.

## 1. Ground rules

- **Loading.** Fetch the three CSVs at start-up. They are UTF-8 with a
  byte-order mark and quoted fields, so use a proper CSV parser and strip the
  mark. Treat `value` as a number when it parses as one, otherwise as text.
- **Bounds.** After applying a rule, clamp its result to the rule's
  `min_effect` and `max_effect`. No combination of levers may exceed them.
- **Strength.** A rule marked `speculative` shows a "speculative" tag on its
  "why" card. R05a and the R06 overlay are off unless the player turns them on.
- **Inactive rules.** R18 (deprivation) and R19 (continuity and admissions)
  stay switched off until the missing NI figures named in their formulas are
  added to the bank. Do not invent stand-ins.
- **Units of space and time.** Areas are the 60 settlements plus rural grid
  points in the v0 pack JSON (map geometry is not in the bank). One step is
  one week; 52 steps a year; a run is 10 years.
- **Staff.** Four pools: doctors, nurses, allied health professionals, social
  care workers.
- **"Why" card.** Every change in an outcome records the rule id, the figure
  ids used, the size of the change and the source link, for display on tap.

## 2. Mechanics and the rules they use

| Mechanic | Tier | What the player does | Rules |
| --- | --- | --- | --- |
| Demand from population, ageing and seasons | 1 (automatic) | Nothing; it sets the pace | R28, R29 (R18 when active) |
| Travel and catchments | 1 | Chooses where services go | R01 |
| Emergency departments | 1 | Places, closes, sizes and staffs EDs | R06, R10, R11, R12 |
| Minor injury units | 1 | Places and closes units | R16a, R10 |
| Specialist centres: stroke | 1 | Places stroke units and thrombectomy | R02, R03, R07, R11 |
| Specialist centres: heart attack | 1 | Places primary PCI centres | R04, R08, R11 |
| Specialist centres: major trauma | 1 | Places the trauma centre | R05 (R05a optional) |
| Specialist surgery | 1 | Concentrates or spreads complex surgery | R09 |
| Beds and ED waits | 1 | Sets bed numbers per site | R13, R14, R31 |
| Workforce: rotas and retention | 1 | Sets staff numbers per site | R11, R12, R27 (R26 on autopilot) |
| Budget | 1 | One yearly budget | R10, R32, R33 |
| Events | 1 | Responds | R34, R35 |
| Planned care: waiting lists | 1 (automatic), 2 (player) | Tier 2: builds elective hubs | R30, R16 |
| Social care and discharge | 1 (autopilot), 2 (player) | Funds care home beds and home care hours | R15, R24 |
| Flow chain made visible | 2 | Watches referrals, handovers, discharges | R23 |
| Ambulance stations and handovers | 1 (autopilot), 2 (player) | Places stations; sees queues | R20, R21, R22 |
| GP access and continuity | 1 (autopilot), 2 (player) | Invests in practices and federations | R17 (R19 when active) |
| Diagnostic centres | 2 | Places centres | No sourced rule yet: see section 7 |
| Staff pipeline and agency premium | 3 (autopilot at tiers 1 and 2) | Nothing at tiers 1 and 2 | R25, R26 |

**Autopilot defaults at tier 1** (realistic, not generous): care home beds and
home care hours stay at their start values (NI care home beds were 15,872 in
2016 and 15,794 in 2024, so "flat" is what happened); GP continuity change is
zero; ambulance capacity follows R20 and R21 with no new stations; training
places follow the published numbers; unfilled posts are covered by agency
staff at the R26 premium.

## 3. Weekly update order

Run these steps in this order each week. Order matters because each step
feeds the next.

1. **Calendar.** Advance the week. At the start of a year: age the population
   one year along the NISRA projection, set the budget (R33), deliver staff
   whose training has finished (R25), apply yearly retention drift (R27).
2. **Events.** Start or end any event due this week (R34, R35).
3. **Demand.** For each area and age band, weekly demand by type = people x
   rate / 1,000 / 52.18 (R28), times the seasonal multiplier for emergency
   admissions (R29), times any event multiplier (R35).
4. **Primary care.** Apply the GP lever to ED attendances (R17).
5. **Routing.** Send each area's demand to the nearest suitable open service
   by travel time (R01). Minor injury units take their share (R16a).
   Time-critical cases go to the nearest capable centre.
6. **Staffing.** For each service, fill = staff in post / staff required
   (R11). Gaps are covered by agency staff and charged (R26). Roll for
   suspension where fill is under 75% (R12).
7. **Discharge.** Delayed bed days this week from social care capacity
   (R15, R24). Blocked beds = delayed bed days / 7.
8. **Beds.** Occupancy per site = (occupied bed days + delayed bed days) /
   staffed bed days (R23).
9. **ED waits.** 12-hour share from occupancy (R13); 4-hour share from the
   12-hour share (R31).
10. **Ambulances.** Capacity lost to handovers from the 12-hour share (R20);
    response time from capacity lost (R21); patients at risk of harm (R22).
11. **Time-critical outcomes.** Stroke (R02, R03, R07), heart attack (R04,
    R08), major trauma (R05), specialist surgery (R09), using this week's
    travel and response times.
12. **Planned care.** Hubs and non-hub theatres treat patients; cancellations
    rise when occupancy is over 92% (R16). Update the waiting lists (R30).
13. **Harm.** Extra deaths from long waits = admitted patients over 12 hours
    / 82 (R14). Add time-critical deaths from step 11.
14. **Money.** Add the week's running costs (R10, R32) and agency premium
    (R26) to spend.
15. **Score.** Update the running totals in section 4.
16. **Display.** Update the map, queue the "why" cards.

## 4. Headline score

One number, shown as a whole number out of about 1,000.

```
Score = 1000 x (wD x D + wT x T + wS x S + wB x B) x V
```

| Part | Weight (figure id) | Start value | How it is measured |
| --- | --- | --- | --- |
| D: avoidable deaths prevented | 0.35 (`score_weight_deaths`) | 0.5 at par | Deaths from long ED waits (R14) plus heart attack, stroke-unit and trauma deaths (R04, R07, R05), against par |
| T: patients treated in time | 0.35 (`score_weight_treated_in_time`) | 0.5 at par | 0.4 x ED within 4 hours (R31) + 0.3 x time-critical patients inside their window (R02, R03, R04) + 0.3 x planned patients waiting under 52 weeks (R30), against par |
| S: staff retained | 0.15 (`score_weight_staff_retained`) | 0.5 at par | 1 minus the average vacancy rate (R27), against par |
| B: budget balance | 0.15 (`score_weight_budget_balance`) | 1 if balanced | 1 if total spend is at or under budget; falls in a straight line to 0 at 5% over (`score_budget_zero_at_overspend_pct`) |
| V: value for money | multiplier, 0.8 to 1.2 (`score_vfm_min`, `score_vfm_max`) | 1 at par | (outcome per £ for the player) / (outcome per £ at par), where outcome = wD x D + wT x T + wS x S |

**Par** is a second run of the same model with the same map and random seed
and no player action. In Reform 2016, par is the real path: the model is
pinned to the published yearly figures in the bank, so matching what happened
scores D = T = S = 0.5.

**"Against par"** for D, T and S means:

```
component = clamp(0.5 + 0.5 x improvement / cap, 0, 1)
improvement = (player - par) / par     (for deaths: (par - player) / par)
cap = 0.25  (score_improvement_cap)
```

So a 25% improvement on par earns full marks for that part, par earns half,
and a 25% worsening earns nothing. Reform 2016 shows the result as a gap to
reality: `(Score / Score at par - 1)` as a percentage, for example "+12%
better than what actually happened".

The weights are design choices (grade D), stored in `figures.csv` so they can
be changed without touching code. The check script fails if the four weights,
or the three treated-in-time sub-weights, stop summing to 1. Show the weights
on tap.

## 5. Events

- **Reform 2016:** replay every row in `figures.csv` whose id starts `event_`
  and whose date falls in 2016 to 2026, on its real date. The dates and
  sources are facts (mostly grade A). What an event does in the game is a
  design choice: each event row's notes carry a suggestion, labelled as one.
  Defaults: no Executive = major reconfiguration actions locked (R34); strike
  days = planned activity paused for those days; the pandemic year = R35;
  encompass go-live = no model effect, but a note on the "why" card that bed
  counts change basis.
- **Rebuild:** draw from generic versions of the same events (winter surge,
  novel pandemic, strike, budget freeze, period with no government), seeded
  so everyone in a mode and tier gets the same sequence. No real names.
- Rows dated before 2016 are background for the starting network only.

## 6. Badges

Each badge has one clear test, checked at the end of a run.

| Badge | Test |
| --- | --- |
| Nobody waited over a year | No planned-care patient over 52 weeks in the final year (`badge_planned_max_wait_weeks`) |
| Balanced the books | Spend at or under budget in every one of the 10 years |
| Fairest map | Smallest gap in median travel time to an ED between the best- and worst-served districts: under 15 minutes (`badge_fairest_map_gap_min`) |
| Back door open | Delayed discharge bed days at least 25% below par in the final year (`badge_back_door_cut_pct`) |
| Ambulances rolling | Ambulance capacity lost to handovers under 14% in the final year, NI's 2019/20 level (`badge_ambulances_lost_pct`) |
| Golden hours | At least 90% of stroke and heart attack patients reach a capable centre within 60 minutes (`badge_golden_hours_share_pct`) |
| Kept the team | Average vacancy rate under 5% in the final year (`badge_kept_team_vacancy_pct`) |
| Survived the pandemic | Finished a run containing the pandemic event with D at 0.5 or better |
| Beat reality (Reform only) | Final score above par |
| Evidence only | Finished with every speculative option left off |

## 7. Known weaknesses run 2 and run 3 must respect

1. **R13 cannot yet reproduce 2016 to 2026.** Published acute occupancy on the
   old counting basis barely moved (83.7% in 2015/16, 86.2% in 2024/25) while
   12-hour waits rose from 0.6% to 21.1%. The curve is fitted to the one year
   on the new basis (95.7%, 21.6%). Reform mode therefore cannot drive
   12-hour waits from published occupancy alone; run 3 must model effective
   occupancy (beds minus blocked beds, by site) and say so in the Sources sheet.
2. **No delayed-discharge series.** One 12-month figure for 2025/26 and a
   partial 2015/16 figure from a newspaper report. The 2016 start value for
   blocked beds is the least certain input in Reform mode.
3. **Budget is cash, costs are 2024/25 prices.** R33 needs a deflator before
   2016 budgets and today's unit costs are compared; none is in the bank yet.
4. **Diagnostic centres have no rule.** Waiting list figures exist (93,531 in
   March 2016; 231,145 in June 2026) but no sourced effect of a diagnostic
   centre. Build it as a waiting-list sink at tier 2 only if a rule is added
   first.
5. **R21 and R27 are thin.** Keep their effects small and tagged.
6. **Site list for 2016.** The bank has the 2015/16 ED categorisation (10
   Type 1, 3 Type 2, 5 operating Type 3) but per-site beds for 2016 were not
   extracted; run 3 needs them from the DoH legacy data table.

## 8. What run 2 delivers against this spec

Rebuild mode, tiers 1 and 2, steps 1 to 16, the score and badges above, and a
Sources and method sheet that prints the output of `scripts/check_bank.py`
plus a full do-nothing run against the `bt_` targets.

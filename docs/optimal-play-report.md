# Optimal play and evidence check (v4.1, 29 Nov 2026)

Analysis run for Matt's brief of 29 Nov 2026. Everything here can be re-run with the tools in `sim/` (see "How to re-run" at the end). How the simulation works is in `ANALYSIS_NOTES.md`. No bank figure and no model rule was changed.

## Verdict

**The game half works.** There is real strategy in the middle of the range. Tiny-hospital spam fails for the right reason (rotas), a few big hubs beat nine equal hospitals, and specialist units reward thinking about volume. But the top of the range is one dominant recipe that the evidence does not support. The best plan buys every bed the budgets allow, sizes each main hospital to exactly 85% occupancy, and leaves one council with a 50-bed emergency hospital running at about 400% occupancy. That "sacrificial" hospital is worth 5 to 7 points. It is in almost every top plan the search found. It works because the 12-hour-wait rule stops getting worse past a cap, and because the score has no equity term. The model is wrong there, not the player. Three further problems matter: every Tier 2 lever (planned care hubs, community care, GP access) loses points; event choices are worth under half a point; and a near-empty network still scores 25 to 43 out of a par of 55.

## The high score and the best plan

| | Final score (mean) | Spread (sd) | Worst seed | Avoidable deaths, 10 years |
| --- | ---: | ---: | ---: | ---: |
| Optimiser's best plan, Tier 1 (200 held-out seeds) | **73.5** | 0.6 | 72.0 | 2,600 |
| Same search, no hospital under 150 beds | 72.7 | 0.4 | 71.5 | – |
| Optimiser's best plan, Tier 2 | 71.8 | 0.2 | 71.2 | 2,560 |
| Today's layout rebuilt with the same budgets | 66.1 | 1.3 | 63.1 | 3,880 |
| Par: NI's real hospitals, no action | 55.4 | 0.6 | 53.3 | 6,230 |

The best plan scored 73.7 on the 6 seeds it was tuned on and 73.5 on 200 seeds it never saw, so it is not tuned to lucky events.

**What the best Tier 1 plan does, in plain English**

- It builds 6 emergency hospitals with 3,400 beds in total, which is all the build budget buys, plus 6 urgent care units.
- One giant hospital (1,150 beds) holds the only major trauma centre and a stroke unit. It sits in Waringstown, a village of about 4,000 people. Belfast city has no hospital at all.
- Four mid-size hospitals (400 to 675 beds) stand in a ring: outer Lisburn, Newtownards, Broughshane and Dungiven. Four of the six hospitals have stroke units and two have heart attack centres.
- Each of those five hospitals opens at 84% to 87% occupancy, just under the point where 12-hour waits start to climb.
- The sixth is a **50-bed hospital in Omagh at 404% occupancy**, where 90% of patients wait over 12 hours. It is there to soak up the west's demand.
- For events it mostly takes the paid options (always winter beds, usually the others). This is worth about +0.2 points.

**Who pays for it.** Fermanagh and Omagh gets 17% of emergency patients treated in time (53% under par) and 52% of stroke, heart and trauma patients (83% under par). Every other council does better than par. The gap between the best and worst council is 40 points, against 13 for par.

| Council | Best plan: ED in time | Par: ED in time | Best plan: mean travel to an ED | Par |
| --- | ---: | ---: | ---: | ---: |
| Belfast | 88% | 59% | 13 min | 6 min |
| Derry City and Strabane | 76% | 66% | 35 min | 16 min |
| **Fermanagh and Omagh** | **17%** | **53%** | 34 min | 30 min |
| Newry, Mourne and Down | 83% | 51% | 41 min | 25 min |
| Mid Ulster | 73% | 43% | 37 min | 38 min |
| The other six councils | 86–89% | 56–59% | 12–32 min | 13–27 min |

**The ceiling.** The formula's maximum is 120, but nothing near that is reachable. The best plan's parts are: deaths avoided 0.73, treated in time 0.73 (emergency 81%, specialist 95%, planned 41%), staff 0.95, budget 0.97 and value for money ×0.91. Both budgets bind at about 3,400 beds: an extra 50 beds at the largest hospital, even if the build budget allowed them, lose 2.2 points through overspending. Planned care cannot get much past 41% in Tier 1 whatever you do. Six of 14 independent restarts ended between 71.7 and 73.7, so the practical ceiling of v4.1 is about 74.

**How close do human-style strategies get?** Rebuilding today's layout with sensible sizes reaches 66.1, which is 90% of the optimum. A straightforward "four hubs" plan reaches 61.8. Most of the last 7 points come from the sacrificial hospital.

![Final score by strategy](score-by-strategy.svg)

## Baseline strategies (Tier 1, 500 seeds each)

| Strategy | What it builds | Mean | sd | Worst | vs par |
| --- | --- | ---: | ---: | ---: | ---: |
| Do nothing | nothing (Start is disabled in the browser) | 0.0 | 0 | 0.0 | −55.4 |
| Minimum legal build | 1 hospital, 50 beds | 24.7 | 0.0 | 24.7 | −30.7 |
| Random legal plans | 1–15 hospitals, random sizes, units and choices | 43.6 | 11.0 | 24.2 | −11.8 |
| Spam, smallest | 45 hospitals of 50 beds (100 seeds) | 25.0 | 0.0 | 25.0 | −30.4 |
| Spam, mid | 20 equal hospitals (about 150 beds) | 43.5 | 0.3 | 42.6 | −11.9 |
| Centralise | 4 hubs with every unit, 10 urgent care units | 61.8 | 5.1 | 28.7 | +6.4 |
| Dispersed | 9 equal 375-bed hospitals, stroke and heart at each | 49.8 | 1.3 | 45.1 | −5.5 |
| Urgent care everywhere | 4 hubs and 56 urgent care units | 55.0 | 0.5 | 53.9 | −0.4 |
| Today's layout, rebuilt | 8 hospitals, today's units, 5 urgent care units | 66.1 | 1.3 | 63.1 | +10.7 |
| Greedy (best one-step gain) | 1 hospital of 200 beds and 17 urgent care units | 42.5 | 0.2 | 42.0 | −12.8 |
| Community-first (Tier 2) | 6 hospitals, 10 community care, 20 GP schemes, 2 hubs | 41.1 | 0.2 | 40.7 | −14.2 |

Points to note:

- **Spam does not work in v4.1.** You said you'd found it works too well. Tiny-hospital spam scores 25: the consultant pool can't cover 45 rotas, so there are about 158 rota failures a run. Twenty mid-size hospitals score 43.5. If your spam plan was something else, tell me which (question 2). What does work too well is *one* tiny hospital, described below.
- **Centralise is good but risky.** It runs close to the budget line, so in 2% of runs the event order tips it into debt and the Department ends the run (worst case 28.7).
- **"Dispersed, each offers everything" isn't legal.** A trauma centre needs 800 beds, so nine equal hospitals can't have one.
- **Greedy walks into a trap.** Following the in-game preview one step at a time ends at a one-hospital plan with 14,475 avoidable deaths and a value-for-money multiplier of ×1.18. The preview rewards cheapness before it rewards care.
- **Scores barely vary by seed** (sd under 1.5 for most plans). Every run gets all 10 events, and only their order changes.

## Strategy types among the top plans

The top 20 plans from one search are near-copies of each other, so I grouped the end points of the 33 independent restarts (14 Tier 1, 10 Tier 1 with a 150-bed minimum, 9 Tier 2).

| Type | What it looks like | Restarts | Scores |
| --- | --- | ---: | --- |
| A. Regional ring plus a sacrificial hospital | 6–7 hospitals, usually one of 1,100–1,200 beds with trauma, one or two of 50 beds | 8 | 63.8–73.7 |
| B. Wider ring plus sacrificial hospitals | 8–9 hospitals, the same giant, one or two of 50 beds | 7 | 67.4–73.3 |
| C. No tiny hospital | 5–7 hospitals, all properly sized | 4 | 67.2–69.4 |
| D. Many small | 18–44 hospitals | 7 | 25–58 |

(The other 7 restarts were 150-bed-minimum versions of A and B, at 62.9–72.9.)

**This is a dominant strategy.** Every plan above 70 has an undersized hospital taking the overflow. With hospitals under 150 beds banned, the search simply uses 150-bed ones in the same way (72.7). All top plans also share: every bed the budgets allow (3,350–3,425), exactly one trauma centre, 4–5 stroke units, 1–2 heart centres, and no Tier 2 services. What does vary freely is *where* the hospitals go, and that is a warning in itself. The giant hospital turns up in Waringstown, Dromore, Moira, Hillsborough, Larne or Holywood with almost no change in score. Only 2 of the 11 Tier 1 plans above 67 put any hospital in Belfast.

## Exploits

Each test changes one thing in the best Tier 1 plan (100 seeds, same events).

| # | Exploit | Test | Result |
| --- | --- | --- | --- |
| 1 | **Sacrificial hospital.** A 50-bed hospital at 404% occupancy improves the score. | Remove it | −7.0 points, +1,200 deaths |
| | | Make it a safe 300 beds, paid for from the giant | −4.9 points; Fermanagh and Omagh ED in time rises from 17% to 71% |
| 2 | **A trauma centre works from anywhere.** Trauma has no travel limit. | Move it to the westernmost hospital (not legal by size; a travel test only) | 0.0 change; 100% still "in time" |
| 3 | **Near-empty networks score.** Staff and budget parts are full when you build almost nothing. | 1 hospital, 50 beds | 24.7 points with 15,529 deaths |
| | | 1 hospital and 17 urgent care units (greedy) | 42.6 points with 14,475 deaths |
| 4 | **Big hospitals in villages.** A town is only a map position. | Move the giant from Waringstown into Belfast | −3.5 points |
| 5 | **Departments are free and instant.** They cost nothing to build and can be switched on or off mid-run with no delay. | Read from the code (`unitCost`, sheet actions) | A stroke unit is the best-value item in the game |
| 6 | **The set-up preview flatters.** | Best plan: preview 83.5, final 73.4 | Par's preview is flattered too, but greedy play follows the preview into exploit 3 |

What is *not* an exploit: overspending is punished properly. Too many beds or units brings debt, then the Department; one test plan fell from 73 to 19. Stacking is blocked (one service of a type per town). Tiny-hospital spam is punished by rotas.

**Why exploit 1 works.** Three things combine. The 12-hour share stops rising at 60% (`p12_max`). Above that point the "in time" share only falls in proportion to 1/occupancy, so a hospital at 400% is scored as if a tenth of its patients were still fine. A hospital also accepts any load with no diversion. And nothing in the headline score looks at the worst-off council. So the cheapest way to keep five hospitals at 85% is to pour the remaining demand into a sixth.

## Dead levers and levers with no trade-off

| Lever | Finding |
| --- | --- |
| Planned care hubs (Tier 2) | **Dead.** No top plan has one. Adding one: −0.02 points for £163m. |
| Community care (Tier 2) | **Dead.** −0.26 points for £173m, 18 deaths avoided (£9.8m each). |
| GP access (Tier 2) | **Dead.** −0.05 points for £27m. |
| Urgent care units | **Nearly dead.** All of them together are worth +0.4 (Tier 1) to +0.6 (Tier 2). One more: −0.04. |
| Event choices | **Nearly dead.** Best policy against worst: 0.3 to 0.5 points. A Monte Carlo rollout policy gains +0.2 (Tier 1) and +0.4 (Tier 2) over a fixed rule. |
| Holding back build money | **Dead.** Unspent build money buys nothing; holding back 10% of beds costs 15 points. Building during the run never beats building at the start. |
| Total beds | **No trade-off: always the maximum the budgets allow.** Every top plan has 3,350–3,425 beds. |
| Hospital location | **Nearly dead** within the eastern half. See exploit 4. |
| Trauma centre | Always exactly one, at the biggest hospital. This is correct in number but its place does not matter (exploit 2). |

Because all three Tier 2 levers are dead, Tier 2's best plan is a Tier 1 plan. Tier 2 scores slightly lower (71.8 against 73.5) only because Tier 1 gets today's hubs free on autopilot.

## What each lever is worth

![What each lever is worth](lever-value.svg)

Money is build cost plus 10 years of running cost. "Per death" is that money divided by the change in avoidable deaths over 10 years.

| Lever (one change to the best plan) | Score change | Money over 10 years | Points per £100m | £ per avoidable death |
| --- | ---: | ---: | ---: | ---: |
| Keep the smallest stroke unit | +2.5 | £26m | +9.6 | £0.8m |
| Keep the trauma centre | +4.2 | £151m | +2.8 | £1.9m |
| Pay the retention premium (event) | +0.1 | £5m | +2.2 | £0.4m |
| Open winter beds (event) | +0.2 | £12m | +1.6 | £0.2m |
| Keep the smallest heart attack centre | +0.6 | £66m | +0.9 | £5.5m |
| Keep the last 100 beds at the giant | +2.3 | £893m | +0.25 | £1.4m |
| Raise care home fees (event) | 0.0 | £63m | 0.0 | £2.4m |
| One more urgent care unit | −0.04 | £12m | −0.3 | £24m |
| A GP access scheme (Tier 2) | −0.05 | £27m | −0.2 | £2.9m |
| A community care service (Tier 2) | −0.26 | £173m | −0.15 | £9.8m |
| A planned care hub (Tier 2) | −0.02 | £163m | −0.01 | none avoided |

**Compared with the evidence on spending.** Your brief gives the NHS's marginal cost per QALY as roughly £5,000 to £15,000 (Lomas, Martin and Claxton; I could not re-open the paper, see the next section). If an avoided death is worth 5 to 10 QALYs (my assumption, grade D), the NHS margin buys an avoided death for roughly £25,000 to £150,000. The game's levers cost £0.2m to £10m per avoidable death, which is anything from slightly dearer to 400 times dearer. So the game does **not** make health too cheap. The likelier reading is that "avoidable deaths" counts only two narrow things (long emergency waits, and late stroke, heart and trauma care), so most of what beds buy in reality is invisible in the readout. I'd label the in-game number "avoidable deaths from long waits and late specialist care" so nobody reads it as the health return on the whole budget.

The *ordering* is the part to check against evidence, and it is mixed. Specialist units as the best value is plausible. Hubs worth nothing contradicts the bank's own solid-rated rule R16.

## Robustness to uncertain data

Every C- or D-graded bank figure the model reads (146 rows) was moved by −30% and +30%, one at a time. A panel of 11 plans plus par was re-scored each time (5 seeds, Tier 1).

**The winning plan type survives almost everything.** Only two figures change which plan wins, and both need an implausibly large move:

| Figure (grade) | Value | At −30% | At +30% | What changes |
| --- | --- | --- | --- | --- |
| `budget_rebuild` (D), running budget against today's cost | 1.05 | best plan scores 6.3 | 73.8 | With 30% less to run on, every real plan goes bust and the cheap one-hospital plan wins (42.6) |
| `curve_ed_12h_share_vs_occupancy_occ0` (C), where 12-hour waits start | 0.85 | 59.0 | 77.1 | At 1.1 (not realistic), the sacrificial trick stops paying and today's layout rebuilt wins (80.7) |

Figures that move scores most without changing the winner:

| Figure (grade) | Best plan at −30% / +30% | Lead over par changes by |
| --- | --- | ---: |
| `demand_winter_multiplier` (C) 1.09 | +13.8 / 0.0 | 12.8 |
| `score_weight_deaths` (D) 0.35 | −7.1 / +7.1 | 7.2 |
| `score_vfm_min`, `score_vfm_max` (D) | up to +9.5 / −6.8 | 2–3 |
| `score_weight_treated_in_time` (D) 0.35 | −7.0 / +7.0 | 2.6 |
| `agency_cap` (D) 0.10 | −2.4 / +1.0 | 3.4 |
| `travel_rule_speed_first_30km` (C) 48 | −5.2 / 0.0 | 1.4 |
| `curve_ed_12h_share_vs_occupancy_p_max` (C) 0.6 | −2.8 / +1.5 | 1.1 |
| `cost_acute_bed_day_all_in` (C) 2,152 | +1.2 / −1.2 | 2.4 |
| `ed_access_min` (D) 60 | −3.1 / −0.2 | 1.8 |

Cautions. ±30% is far too wide for some figures: the winter multiplier and the 85% threshold are known much more tightly than that. The panel is fixed, so this shows whether the *current* winner still wins, not what a fresh search would find under each change. I did not re-run the search per figure, or the sweep for Tier 2 (see "What I cut").

## Evidence check

**I could not open any source today.** This session's network policy blocks every publisher and DOI host I tried: doi.org, bmj.com, ncbi.nlm.nih.gov, bmcmedicine.biomedcentral.com, valueinhealthjournal.com, health-ni.gov.uk, nuffieldtrust.org.uk and commonwealthfund.org. So the table below rests on two things only, and says which:

- **Bank**: a row or rule in `bank/` that records the source, with its URL and the date it was checked (27 Nov 2026). Grades are the bank's own.
- **Brief**: the summary in your brief, which I have not verified. No table or page number is recorded because I never saw the page.

Nothing below is quoted from memory as if I had read it. To finish this step properly, allow those hosts (question 1) and I'll re-open each source and add the table or page.

| Source | URL | Table or page | Opened 29 Nov 2026? | Grade | Basis |
| --- | --- | --- | --- | --- | --- |
| Morris et al., BMJ 2014 (London and Manchester stroke centralisation) | https://pubmed.ncbi.nlm.nih.gov/25098169/ (bank); doi:10.1136/bmj.g4757 | not recorded | No, blocked | B | Bank R07 (bounds −2.1 to 0 points) and brief (about −1.1 points at 90 days in London) |
| BMJ 2019;364:l1 (follow-up; you cite it as Fulop et al.) | doi:10.1136/bmj.l1 | not recorded | No, blocked | B | Brief only. Please check the first author; I could not |
| Travel distance review, BMC Medicine 2020 | doi:10.1186/s12916-020-01580-3 | not recorded | No, blocked | B | Brief only |
| Knowles et al. 2018 (five English ED closures); Nicholl et al. 2007 | https://pubmed.ncbi.nlm.nih.gov/30070805/ | not recorded | No, blocked | B | Bank R06 (rated speculative) |
| Newgard et al. 2010 (trauma: no link between minutes and death) | https://pubmed.ncbi.nlm.nih.gov/19783323/ | not recorded | No, blocked | B | Bank R05a (rule is off) |
| Moran et al. 2018 (English trauma networks); Sewalt et al. 2018 | https://pubmed.ncbi.nlm.nih.gov/31193723/ | not recorded | No, blocked | B | Bank R05 (rated solid) |
| O'Neill et al. 2017 (heart attack centres: no volume effect above the minimum) | https://pubmed.ncbi.nlm.nih.gov/28320707/ | not recorded | No, blocked | B | Bank R08 (solid) |
| Lomas, Martin and Claxton, Value in Health 2019 | doi:10.1016/j.jval.2019.04.1926 | not recorded | No, blocked | B | Brief only (£5,000–£15,000 per QALY) |
| Bengoa, Systems, Not Structures (DoH NI, Oct 2016) | https://www.health-ni.gov.uk/publications/systems-not-structures-changing-health-and-social-care-full-report | pp. 11, 63, 72 (bank quotes) | No, blocked | A | Bank rows `ni_bengoa_2016_criteria_and_quotes_*`: "The use of the above criteria implies the centralisation of certain services" (p72); stroke units "proved difficult to achieve and sustain in smaller hospitals" (p72) |
| Nuffield Trust, Change or Collapse (2019) | https://www.nuffieldtrust.org.uk/research/change-or-collapse-lessons-from-the-drive-to-reform-health-and-social-care-in-northern-ireland | not recorded | No, blocked | A | Brief only; this report is not in the bank (other Nuffield work is) |
| Mesman et al., Health Policy 2015 | doi:10.1016/j.healthpol.2015.04.005 | not recorded | No, blocked | B | Brief only (volume effects differ by procedure) |
| Commonwealth Fund, Mirror, Mirror 2024 | https://www.commonwealthfund.org/publications/fund-reports/2024/sep/mirror-mirror-2024 | not recorded | No, blocked | B | Brief only (five domains: access, care process, efficiency, equity, outcomes) |
| Elective hubs evaluation, Nature Communications 2025 | https://doi.org/10.1038/s41467-025-60936-6 | not recorded | No, blocked | B | Bank R16 (solid; throughput ×1.02 to ×1.22) |
| Gaughan et al. 2015; Liu et al. 2021 (care capacity and delayed discharge) | https://pmc.ncbi.nlm.nih.gov/articles/PMC4406135 | not recorded | No, blocked | B | Bank R15 (direction only), R24 (speculative; Liu found no consistent effect) |
| Jones et al., EMJ 2022 (deaths from long ED waits) | https://dx.doi.org/10.1136/emermed-2021-211572 | not recorded | No, blocked | B | Bank R14 (direction only) |
| RCEM workforce guidelines for smaller EDs (2023) | https://rcem.ac.uk/ (bank R11 has the full link) | not recorded | No, blocked | B | Bank R11 (solid) |

### What the optimiser learned, against that evidence

| # | The optimiser's finding | Verdict | Why, and what in the model causes it |
| --- | --- | --- | --- |
| 1 | Have exactly one major trauma centre | **Consistent** | Bank R05 (trauma networks and centre volume). NI has one today. |
| 2 | It does not matter where the trauma centre is | **No evidence** | The bank turned the travel rule off (R05a) because the best study found no link between minutes and death. That supports "no fine-grained travel penalty", not "a trauma centre in the far west serves Belfast equally well". Cause: trauma has no travel limit at all. |
| 3 | Have 4–5 stroke units, each big enough to be fast | **Consistent** | Bank R07 (Morris 2014) and your brief. Note the brief's London result was for *all* stroke patients going to hyperacute units; the game's 417-a-year volume rule is a simpler stand-in. |
| 4 | Have 2 heart attack centres, not one per hospital | **Consistent** | Bank R08: no gain above the minimum volume, so more centres only add cost. Matches today's two. |
| 5 | Fewer, bigger general hospitals (6, against 9 today) | **Consistent in direction** | Bank quotes from Bengoa (p72) and rota rule R11. Your brief cites Change or Collapse for the same case. The evidence supports the direction, not the number 6. |
| 6 | Don't spread emergency departments thinly | **Consistent** | Bank R11 and R12: rotas fail. R12's size is speculative. |
| 7 | **Leave one area with a tiny, overwhelmed hospital** | **Contradicted** | Bank R14 says harm rises with long waits; nothing says it levels off. Cause: the `p12_max` cap, the 1/occupancy form of `edInTimeShare`, no diversion from a full hospital, and no equity term. |
| 8 | Longer journeys to a general emergency department are acceptable (up to 60 minutes) | **Consistent, weakly** | Bank R06 (ED closures showed no reliable change in deaths) and your brief's travel review. But `ed_access_min` = 60 is a D-grade assumption, and your brief says heart attack and trauma *are* travel-sensitive. The game applies that for heart attacks (90 minutes) but not trauma. |
| 9 | Build every bed the budgets allow, to sit at 85% occupancy | **Consistent in direction** | Bank R13 (85% threshold). The size of the effect is a C-grade curve fitted to one year, and it drives most of the score. |
| 10 | **Ignore planned care hubs** | **Contradicted** | Bank R16 is rated solid: hubs raise throughput. Cause: a hub adds 10,000 patients a year against a list of 504,537, and planned care is scored on the *level* of the list (share waiting under a year), which barely moves. |
| 11 | Ignore community care | **No evidence either way** | The bank's own rules are weak here (R15 direction only, R24 speculative, one study finding no consistent effect). The game's small effect matches the weak evidence, but it makes the lever pointless to play. Bengoa's wider case for shifting care out of hospital can't be tested by this model. |
| 12 | Ignore GP access | **No evidence** | R17 is direction only and capped at 5%; R18 and R19 are off for missing NI figures. |
| 13 | Urgent care units barely matter | **Consistent** | R16a is speculative: about 1 ED visit avoided per 5 seen. |
| 14 | Put the biggest hospital in a village, not in Belfast | **No evidence; an artefact** | Nothing in the bank ties hospital size to a town's population or workforce. The patient-sharing formula rewards one hospital sitting between population centres. |
| 15 | Event choices hardly matter | **No evidence** | All event sizes are D-grade design choices. |

**Scoring against the five Mirror, Mirror domains (as listed in your brief).** Outcomes are covered (avoidable deaths). Access is covered (treated in time). Efficiency is covered twice (budget and value for money), which is part of why empty networks score. Care process is not covered. **Equity is not in the headline score at all.** It appears only in the "Fairest map" badge, and that is the gap finding 7 walks through. Rural equity is exactly where the best plan does its damage.

### The limits of this check

Matching evidence on stroke, heart and trauma units does not mean the game has found a good health system. The model leaves out:

- **Workforce beyond two pools.** Only emergency consultants and nurses exist. There are no anaesthetists, surgeons, stroke physicians, GPs or social care staff, and no training pipeline. Staff will work anywhere, including a 1,150-bed hospital in a village.
- **Politics and public consent.** Closing or not building a hospital costs nothing. In reality this is the binding constraint, as the bank's Bengoa quotes say.
- **Social care as a system.** It is one elasticity on delayed discharges.
- **Time to build and transition.** Rebuild starts from a blank map with everything open on day one. There is no double running, no moving of services and no disruption.
- **Most of what hospitals do.** Maternity, ICU, cancer, children's services, mental health and diagnostics are absent, so "fewer sites" is tested only against emergency flow and three specialist pathways.
- **Roads.** Travel is straight-line distance. That flatters cross-country journeys, especially around Lough Neagh and in the west.
- **Quality and outcomes beyond deaths.** No disability, no patient experience, no QALYs.
- **Ambulances.** They exist only as a delay that grows with crowding.

## Recommended changes

None of these is made. Each keeps accurate figures as they are and puts the fix in a rule, a cost or a limit. "Expected effect" is my estimate from the tests above, not a re-run.

| # | Change | Evidence for it | Expected effect on scores |
| --- | --- | --- | --- |
| 1 | **Stop a hospital taking more patients than it can hold.** Above a safe occupancy (the bank could carry the figure), send the excess to the next-nearest hospital with its extra travel. Or simply remove the `p12_max` cap's kindness by not dividing by occupancy. | R14: harm rises with long waits. Finding 7. | Best plan falls from about 73.5 to 66–69. The optimum moves to properly sized hospitals in every region. |
| 2 | **Put equity in the headline score.** For example, treated-in-time for the worst council, or the gap, as a fifth part. | Mirror, Mirror's equity domain (brief). The best plan's gap is 40 against par's 13. | Sacrificial plans lose several more points. A fairer, slightly lower-scoring plan wins. Par is hardly touched. |
| 3 | **No points for staff and budget unless patients are treated.** Scale those two parts by treated-in-time, and let value for money only reward plans that at least match par's treated-in-time. | Findings on empty networks; the weights are D-grade. | Minimum build falls from 24.7 to about 1. Greedy's cheap plan falls from 42.6 to about 10. Good plans barely move. |
| 4 | **Score planned care on what the player changes.** Use the list's yearly change against par, not its level. | R16 is solid, yet hubs are dead (finding 10). | Hubs become worth building. Tier 2 becomes a different game from Tier 1. |
| 5 | **Give departments a build time and, if a figure can be sourced, a build cost.** `build_weeks_minor` already exists. | Exploit 5. A capital figure needs research; don't invent one. | Small. Stops free mid-run switching. |
| 6 | **Tie the largest hospital a town can host to something real,** such as its population or travel-to-work area. | Exploit 4. Needs a sourced figure. | Moves giants into cities. About −1 to −3 points for the current best plan. |
| 7 | **Make the preview a full-year estimate** (winter and the year's event included). | Exploit 6; set-up 83.5 against 73.4. | No change to final scores. Removes the trap greedy fell into. |
| 8 | **Make events a draw, not a full set,** for example 6 or 7 of the 10 per run, and make choices bite. | Events are D-grade design. sd is under 1.5 and choices are worth under 0.5. | More spread between runs; choices start to matter. |
| 9 | **Give trauma a travel readout, not a new rule.** Show median minutes to the trauma centre. | R05a is off for good reason, so don't add a penalty the evidence doesn't support. | None on score. Makes finding 2 visible to the player. |
| 10 | **Give unspent build money a use,** or say plainly at Start that it is being left on the table. | Dead lever. | None on the best plans, which spend it all. |

I'd do 1, 2 and 3 first. Together they remove the dominant recipe and the empty-network floor, and I'd expect the top of the table to become "today's layout, improved" at around 66–70, which is defensible.

### One change I did make

Your last line asked for any obvious improvement, while the brief says not to change gameplay. Those pull against each other, so I made exactly one small fix and kept it in its own commit (`72dc596`) so it can be dropped: **year 1's flu choice is now offered when you first press Start.** The model always had an "Open winter beds" option for the year-1 flu winter, but no card opened before year 1, so it could never be taken. It is worth +0.2 points. The same commit adds `index.html?seed=N` so a browser game can be replayed exactly. Everything else is a recommendation only.

## Research next (ranked)

Ranked by how much the figure moves the result, and how weak its grade is.

1. **The 12-hour-wait curve** (`curve_ed_12h_share_vs_occupancy_occ0`, `_k`, `_p_max`; C). It is fitted to one year, it drives most of the score, and its cap creates the main exploit. Wanted: NI or UK trust-level data on 12-hour waits against occupancy, including what happens well above 100%.
2. **`budget_rebuild`** (1.05; D). It decides whether real plans are affordable at all. Tie it to a published figure or state it as a difficulty setting.
3. **Score weights and value-for-money bounds** (all D). They are design choices, but ±30% moves scores by 7 to 10 points. Decide them on purpose, with equity included (recommendation 2).
4. **`ed_access_min`** (60 minutes; D) and trauma travel. Your brief's travel review is the right source; I couldn't open it.
5. **`demand_winter_multiplier`** (1.09; C). Large effect in the sweep, though its real uncertainty is far below ±30%.
6. **`agency_cap`** (0.10; D). Changes how hard staffing bites.
7. **`cost_acute_bed_day_all_in`** (£2,152; C). Beds are nearly the whole running cost, so this sets how many beds every plan can have.
8. **Hub yield and cost** (`hub_yield` C, `hub_pop` D). Only worth doing after recommendation 4.
9. **Travel speeds** (`travel_rule_speed_first_30km`; C) and road distance in the west.
10. **A capital cost for departments and a size limit by town** (not in the bank yet). Needed for recommendations 5 and 6.

## What I cut to keep compute modest

- The plan search ran 10 minutes for Tier 1 (10,699 plans), 6 minutes for the 150-bed-minimum version and 7 minutes for Tier 2 (6,408 plans), each on 4 threads with 6 training seeds. Tier 2 has had less search than Tier 1.
- The search optimises the starting plan only. During the run it only makes event choices. It does not build, resize or switch departments mid-run.
- Smallest-hospital spam ran on 100 seeds, not 500 (each run takes 2 seconds; its sd is 0.01).
- The robustness sweep is Tier 1 only, 5 seeds, with a fixed panel of plans and no re-search per figure.
- The Monte Carlo event policy ran on 40 seeds with 4 rollouts per option.
- Reform mode was not analysed.

## Questions for you

1. **Sources.** Will you allow the blocked hosts in this environment's network settings (or paste the key tables), so I can finish the evidence check with real page references? Until then, treat the "Brief only" rows as unverified.
2. **Which spam plan worked too well for you?** In v4.1 tiny-hospital spam scores 25. If you meant a plan with one or two tiny hospitals among big ones, that is exploit 1. If it was an older build, it has since been fixed by the rota rule.
3. **Equity.** Do you want it in the headline score (recommendation 2), or kept as a badge with the occupancy fix (recommendation 1) doing the work alone?
4. **The year-1 flu choice.** Keep the one change I made, or drop that commit?
5. **Tier 2.** Should I fix how planned care is scored (recommendation 4) before anything else is added to Tier 2, given that all three of its levers currently lose points?

## How to re-run

```
npm run sim -- --strategy centralise --seeds 500      # one bot: score spread and per-council readout (--tier 2, --strategy all)
npm run sim:test                                       # harness against the browser on 3 fixed seeds (needs Playwright)
npm run optimise -- --tier 1 --minutes 10              # plan search; writes docs/data/opt-tier1.json
node sim/levers.js --tier 1                            # lever values
node sim/robustness.js --tier 1                        # ±30% sweep
node sim/extras.js --tier 1                            # exploit tests, event policies, council readout
node sim/charts.js                                     # the two SVG charts
```

Raw results are in `docs/data/`.

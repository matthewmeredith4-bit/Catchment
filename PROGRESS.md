# Catchment v1 core build: progress

Build brief: `BRIEF.md` (also filed in `docs/briefs/2026-11-30-v1-core-build.md`). Session 1 built Layers 0, 1 and 2. Session 2 (30 Nov to 1 Dec 2026) recorded Matt's decisions, made two fixes and built Layer 3.
`v1/` is the game. The v4.1 game is archived in `archive/v4.1/`.

## Session 2: Matt's decisions, done
1. **v1 is the game.** `src/` and the old `index.html` moved to `archive/v4.1/` (its build still works: `node archive/v4.1/src/build.js`). The root `index.html` redirects to `v1/index.html`. `v1/` has its own copy of the map geometry (`v1/geo.json`). `CLAUDE.md`, `README.md` and `docs/HOSTING.md` updated.
2. Intensive care stays the centralisation decision. 3. Grade cut-offs and weights unchanged. 5. Estimates left for a verification run. 6. Belfast stays simplified.
4. **Two budgets kept; the yearly wage budget is now the yearly running budget.** It pays for staff and, from Layer 3, social care: (existing staff pay + today's social care) x 1.05 = £2,960m a year. NI today uses £2,819m.
7. **Routine patient groups are logged weekly.** A&E visits, emergency admissions, births and planned stays: one line a week per zone, stream and destination (dated on the week's last day, with `days`). Urgent streams stay daily. A 10-year log is now 578,000 lines and 53 MB (was 1.5 million and 135 MB).

## Session 2: fixes, done (checks 0 to 2 still pass)

**Ambulance Categories 1 and 2, fitted to NIAS.** Cardiac arrest and major trauma are Category 1; stroke and heart attack Category 2. Category 1 gets the nearest free crew, and half the crews on lesser calls can be diverted to it. Category 2 waits for a crew not on a Category 1 or 2 job, plus a queue that grows with the whole fleet's utilisation (scale x rho / (1 - rho)). Category 2 means stay inside rule R21's 18 to 90 minutes. Shares from a NIAS FOI (calendar 2024: Category 1 9.9%, Category 2 56.9%). On-scene time is now the NI stroke-call mean, 37 minutes (it was a 30-minute guess).
- Fitted (grade C): `v1_amb_cat1_divert` 0.5 and `v1_amb_cat2_queue_min` 58.8. Year 1 of NI today gives Category 1 12.0 min (real 12:03, 2025/26) and Category 2 81.2 min (real 1:21:29).
- Cardiac arrest survival is now 6.0% (real 5.5% to 7%; it was about 4%).
- Because the real Category 2 wait is long, almost every stroke in NI today now reaches hospital after the 60-minute mark. The bank's penalty for that is small (1.1 points), so stroke deaths stay near 13.8% of cases.

**Each hospital its own admission rate and stay.** NI today's hospitals now carry the real hospitals they stand for (`real` in `systems/ni_today.json`). From DoH's inpatient tables (2025/26; the Western Trust 2024/25 because its 2025/26 year is incomplete), each gets:
- **Admissions:** non-elective admissions per A&E attendance.
- **Medical stay:** occupied bed-days over inpatients, less its trust's delayed days per inpatient.
- **Planned work:** its share of elective work.
- **Delays:** its trust's delayed discharges (Layer 3).
- **Step-down units:** an A&E hospital counts the units with no A&E that admit its catchment's medical patients: Omagh for Enniskillen; Lagan Valley and Downe for the Ulster.

General beds follow the published available acute beds. Everything is normalised so a design admits as many patients, for as many bed-days, as NI's rates say; only where they go changes. A hospital the player builds gets the NI average, and a loaded NI-today hospital keeps its profile if moved.

| Hospital (general beds, year 1) | Model | Real (DoH 2025/26 or 2024/25) |
| --- | --- | --- |
| Coleraine (Causeway) | 91.5% | 90.3% |
| Enniskillen (South West Acute) | 91.4% | 89.2% |
| Omagh | 89.0% | 89.1% |
| Derry (Altnagelvin) | 87.9% | 87.6% |
| Belfast West (Royal + City) | 98.3% | 98.4% |
| Portadown (Craigavon) | 98.8% | 98.6% |
| Newry (Daisy Hill) | 99.2% | 97.7% |
| Belfast North (Mater) | 97.2% | 81.6% |
| Dundonald (Ulster) | 96.5% | 108.0% (escalation beds) |
| Antrim | 97.0% | 101.6% (escalation beds) |

The Mater is the outlier. Belfast is four equal quarters, so the Mater's A&E gets about twice its real attendances; this is the Belfast simplification Matt chose to keep. The model has no escalation beds, so it cannot go past 100%.


## Layer 0: Foundation — done, check passed

**Built**
- `v1/engine/`: the headless engine. `core.js` (day loop, event log, routing), `rng.js` (seeded randomness), `bank.js` + `figmap.js` (reads every number from `bank/figures.csv` by key), `streams.js` (patient streams, bank keys only), `bucket.js` (a ward as a bucket of beds), `nodes/` (one file per node type).
- Node architecture: `C.registerNode(type, {...})`. A node type implements whichever phases of the day it needs (calendar, staffing, discharge, demand, primary, dispatch, emergency, admit, close) and offers services that patient groups are sent to. A new part of the system = one new file in `nodes/` plus its bank rows.
- `v1/map.json`: 68 zones (60 towns plus a rural zone for 8 council areas) and 28 allowed sites, generated by `v1/tools/make_map.js` from `src/geo.json`.
- `v1/run.js`: runs a system file headless and writes the log to `v1/out/` (one JSON object per line).
- `v1/tools/bank_add.py`: adds sourced rows to the bank and logs them in `changelog.csv`.

**Check** (`node v1/checks/layer0.js`): a 10-year run of the hard-coded test system takes 0.6 seconds and writes 664,000 readable log lines. Same seed gives the same log; a different seed gives a different one. Year 1 arrivals are within 3% of the bank's NI totals. Demand grows 9% over 10 years as the population ages.

**Assumptions**
- The "one data bank file" is the existing `bank/figures.csv`. New engine rows start `v1_`. Units (365 days, per 1,000) are in code; everything else is a bank row.
- The run starts on 1 January and the winter peak is mid-January (`v1_season_peak_day`, grade D).
- A zone's age mix is its council area's (share aged 65+ and 85+ from the bank), and it ages along the council area's 2036 projection.
- Planned inpatient stays are in from the start as background bed demand, so that beds fill realistically; the planned-surgery waiting list itself is Layer 4.

**Data gaps**
- Zone populations come from the geometry pack (`src/geo.json`), not the bank; they are scaled to the bank's mid-2025 NI total.

## Layer 1: Core — done, check passed

**Built**
- Map: 71 zones (Belfast split into four quarters) and 28 allowed sites. Each site is tagged with population within 30 minutes, land cost, road access and staff pool (`C.siteTags`).
- `nodes/hospital.js`: a hospital is four ward buckets (A&E spaces, general, intensive care, maternity beds). Full wards spill over: intensive care to general to A&E, where waiting patients block A&E spaces. If a hospital in range (60 minutes) has a free bed, the patient is transferred there first. Past 85% full, bed managers level occupancy between nearby hospitals, and the share of A&E patients waiting over 12 hours climbs (rule R13).
- `nodes/ambulance.js`: stations and ambulances. A call gets the nearest free ambulance; busy stations pass calls to the next nearest. Crowded A&Es take crews off the road (rule R20), which slows the next response and lowers cardiac arrest survival.
- Small-hospital effect: complex cases (stroke, heart attack, major trauma) go to the nearest hospital with A&E and intensive care. Death risk rises where yearly volume is below the published safe volume (stroke 600, primary PCI 100, major trauma 240, intensive care 150 to 400). The site panel shows each hospital's expected yearly cases while planning.
- `costs.js`: building costs, land multiplier, the build budget (cost of NI today's network plus 5%), and `C.validate` (allowed sites only, one hospital per site, never over budget).
- `score.js`: four grades (lives, waiting times, cost, fairness) and an overall rank, each against "NI today": the real network (`v1/systems/ni_today.json`, made by `v1/tools/make_par.js`) run through the same engine with the same seed.
- `v1/index.html` (built by `node v1/build.js`): placeholder page. Plan on a plain NI outline, move a hospital by dragging or with the Move button, press Play, then a replay that reads only the log. It stops at the first A&E overflow and says where, when and why.

**Check** (`node v1/checks/layer1.js`): passed, 23 of 23. With a fifth of NI's general beds removed, the replay stops and reports: "A&E first overflowed on 1 Jan, year 1 at Coleraine. No free beds. 190 patients arrived and 120 were still waiting from the day before, but it could see only 35. 40 of its 49 spaces were taken by patients waiting for a bed (its 114 general beds were 100% full)." Screenshots are written to `v1/out/` (not committed).

**Back-test (NI today, no player action, seed 1)**

| Measure | Model | Real |
| --- | --- | --- |
| A&E patients over 12 hours, year 1 | 19% | 17.3% at all A&Es, 21.6% at Type 1 (2025/26) |
| Mean ambulance response | 16.6 min | 11 min Category 1, 48 min Category 2 (2023/24) |
| Crew hours lost to handover a year | 143,000 | 122,000 (2025/26) |
| Cardiac arrest survival | about 4% | 5.5% to 7% (NIAS) |
| Split of A&E visits between the nine Type 1 sites | 13.5 share points total error | Antrim is the worst fit (10% modelled, 15% real) |

Long waits then rise to about 33% by year 10 with no action, because the population ages and nothing is added.

**Assumptions** (each is a bank row, grade D unless stated)
- Complex cases bypass hospitals without intensive care. So where the player puts intensive care decides where stroke, heart attack and trauma volume concentrates.
- People choose an A&E by size and travel time (`v1_choice_decay_min` = 4 minutes, grade C, fitted to real attendances), so they mostly use the nearest.
- Urgent patients are never turned away: beyond A&E's capacity they are counted as long waits ("corridor care") with the R14 death risk. Walk-in patients not seen wait one day, then leave.
- An A&E space can see at most 1,400 patients a year (US planning guidance; the UK's HBN 15-01 gives no number).
- A "vehicle" is an ambulance crewed round the clock. NI today has 58 (derived from NIAS hours lost; the fleet is 116).
- The mean general-bed stay is 6.7 days, chosen so NI today runs at the published 95.7% occupancy.
- Land cost: +15% in cities, -10% in rural zones. No NI land-value data; kept modest.
- Overall rank weights: lives 0.35, waits 0.30, fairness 0.20, cost 0.15. Grade cut-offs against NI today: A up to 0.85, B 0.97, C 1.05, D 1.25.
- With no ambulances at all, response time is the slowest the bank's rule allows (90 minutes).

**Data gaps hit**
- Not published, so estimated (grade D, flagged in the bank): NI critical care admissions a year, maternity length of stay and bed numbers, NIAS on-scene time, ambulances on the road at once, stroke 30-day mortality (SSNAP tables would not open), door-to-balloon time, A&E treatment-space numbers.
- A&E spaces and intensive care beds per real hospital are not published. NI today's are shared out by attendances and bed numbers.
- Source links to verify: seven new rows cite a source seen only through search results or point at a site's home page (`v1_icu_low_volume_or`, `v1_icu_refused_or`, `v1_cap_ambulance_gbp_m`, `v1_cap_ambulance_station_gbp_m`, `v1_handover_standard_min`, `v1_cap_ed_space_gbp_m`, `v1_cost_general_bed_day`). Their notes say so.
- Road access is rough: the map's roads are simplified, so the distance is capped at 5 km.
- A maternity unit with no free bed turns women away with no health effect modelled (no evidence in the bank).
- Belfast has three allowed sites, not four: the Royal and City hospital sites are 1 km apart and share "Belfast West".

**Known weaknesses**
- ~~Enniskillen and Coleraine run full in NI today, more than in reality, because the model gives every A&E the same admission rate and stay.~~ Fixed in session 2.
- ~~The engine treats all four urgent streams as top priority for ambulances; in reality stroke and heart attack are Category 2.~~ Fixed in session 2.
- ~~The log is big (about 1.5 million lines, 135 MB for 10 years).~~ Routine groups are now weekly: 53 MB.

## Layer 2: Staff and GPs — done, check passed

**Built**
- `engine/staff.js`: the staff pool, four groups (hospital doctors, nurses and midwives, paramedics, GPs). Every hospital ward, A&E, ambulance and GP practice needs posts from it, at the bank's staffing ratios. Unfilled posts mean unstaffed beds, A&E spaces, ambulances and GP sessions.
- Only existing staff at normal pay: the pool is what NI's real network needs today (5,307 doctors, 10,834 nurses, 660 ambulance staff, 1,505 GPs). By default a design gets those staff where it needs them.
- Recruitment premiums: agency staff (29% dearer for nurses, 25% for doctors, at most 10% of posts) and recruitment from abroad (£10,000 a head, six months' delay, yearly caps).
- Training pipeline: extra places cost £20,000 a year each. Nurses and paramedics arrive after 3 years; doctors and GPs after 5.
- Wage budget: what NI's existing staff cost plus 5% (£1,909m a year). The staffing plan can never exceed it.
- When doctors or nurses are short, half the gap is shared evenly and half falls on hospitals with fewer working-age people within 45 minutes (the "staff pool" site tag).
- `engine/nodes/gp.js`: GP practices by zone. People see their own area's practice, then any within 25 minutes with room. Of those who cannot get an appointment, 7.6% go to A&E instead. GP capacity above today's trims A&E visits by at most 5% (rule R17).
- Page: GPs and Staff tabs, a wage budget line, and GP and staffing lines in the status bar and report.

**Check** (`node v1/checks/layer2.js`): passed, 22 of 22.
- Zero GPs: people arriving at A&E rise from 863,000 to 1,652,000 a year; 61% wait over 12 hours (NI today 24% over the 10 years); 695,000 a year give up and leave. The replay stops on day 1: "A&E first overflowed on 1 Jan, year 1 at Belfast West. Too few GPs. 904 patients arrived... About 432 of the arrivals came because they could not see a GP."
- GP spam: with three times the GP posts, the page says "4,500 posts needed, 1,505 exist in NI today... Only 33% of posts filled in year 1", A&E gains nothing, and funding every post is refused as over the wage budget.
- Pushing for 15% more GPs with agency, recruitment abroad and training: 97% of posts filled in year 1, trainees arrive from year 6, 100% by year 10, and A&E visits fall 2.1%.

**Assumptions**
- Staff who exist = staff today's network needs. Today's vacancies are ignored, because the bank's "available beds" are already the staffed ones.
- No staff leave during the run (the brief lists "staff leaving" as a later idea). Today's training intake is assumed to replace leavers exactly, so only extra places add staff.
- Hospital pay is already inside the bed and A&E running costs, so the staff pool adds only the extras to the cost grade: agency premium, recruitment, training, GPs, and funded posts nobody needs.
- A GP costs £296,536 a year including the practice (PSSRU, England). GP practices have no building cost.
- GP numbers are headcount, shared between zones by population, so NI today has exactly enough GPs in year 1. Today's real unmet GP need is already inside the bank's A&E rates.
- One training cost for all four groups, and one-off recruitment cost for all groups.

**Data gaps hit**
- No NI figure for: yearly caps on recruiting doctors, paramedics or GPs from abroad; paramedic training intake; cost of a training place; how much harder remote hospitals are to staff. All grade D rows, flagged speculative.
- The share of people without a GP appointment who go to A&E (7.6%) is an England survey figure seen through search results only.
- Doctors per bed (1.35) counts every HSC doctor against acute beds, so it overstates ward doctors.

## Layer 3: Social care — done, check passed

**Built**
- `engine/nodes/social_care.js`: care home places and home care packages, NI-wide, paid from the running budget. The default is NI today: 12,176 trust-funded care home places and 23,249 home care clients. A place costs about £55,000 a year (weighted nursing and residential weekly prices). A package costs about £14,000 (12.7 hours a week at £21.35 an hour). Today's social care costs £1,001m a year.
- **Delayed discharge.** Each day, some patients leaving a general bed are well enough to go but need a care package; they keep their bed (`delayed` in each hospital) until they leave. Bed managers do not move them. How long they wait depends on social care supply against need: wait x (0.40 x care-home ratio^-0.85 + 0.29 x home-care ratio^-0.4 + 0.31). These are rules R15 and R24 (Gaughan et al. 2015, and an assumption at about half that size for home care). The elasticities are held inside each rule's published bounds for a 10% change.
- **Need and the floor.** Need grows as the population ages (the bank's age-band rates for trust-funded care home residents and home care clients). Below a quarter of today's supply relative to need, the effect stops growing.
- **Timing.** The weeks before day 1 run at today's social care, so a cut or a boost shows in the log as it happens.
- **Calibration.** The medical stay is refitted (5.97 days) so that NI today runs at the published 95.7% acute occupancy with 461 beds a day held (real 470). Each hospital's delays scale with its trust's delayed bed days per inpatient (the Western and Southern Trusts are highest).
- **Log and page.** `ward` carries the beds held, `overflow` says how many of the full beds were held by patients waiting for care, `care` (yearly) logs supply, need and the wait multiplier, and `care_short` is the first year need outruns supply. The page has a Social care tab, a running-budget line, beds held in the replay status, and a social care line in the report.

**Check** (`node v1/checks/layer3.js`): passed, 18 of 18. NI today with half the care home places and half the home care packages:
- It fits the running budget and saves £501m a year.
- **Wards back up:** 645 beds a day held (464 in NI today) and general beds 98.3% full (96.2%).
- **Then A&E:** 25.1% wait over 12 hours (19.6%), with A&E overflowing on 544 hospital-days (425), and crews lose 31,264 hours a year outside A&E (26,336). (This check runs two years.)
- **In that order:** averaged over 5 paired seeds, wards hold 10% more patients waiting for care from week 2, and A&E long waits are 2 points higher from week 3.
- **People go without:** on average 1,244 people a year needing a care home place and 2,377 needing home care (NI today 26 and 52).
- **The other direction:** 10% more of both frees 14 beds a day, in line with the evidence (about 15 from care homes).
- **Bounds:** 10% more care home places cuts care-home delays 7.8% (R15 allows 6% to 9%); home care 3.7% (R24 allows 0% to 4%).
- **The page:** it shows the running budget falling, says patients "would wait 41% longer than today", shows beds held in the replay and reports them. No console errors.
- **Earlier attempt:** my first version compared single runs day by day and failed (A&E crossed on day 7, wards on day 9). Seed-to-seed noise in daily A&E waits (±1 to 4 points) was as large as the early signal, so I changed the measurement to weekly means of paired runs. The model was not changed.

Halving social care in the full game grades lives C, waits D, cost B: "Worse than today". So the cut saves money but costs waits.

**Back-test (NI today, no player action, seed 1), after session 2**

| Measure | Model | Real |
| --- | --- | --- |
| A&E patients over 12 hours, year 1 | 19% | 17.3% at all A&Es, 21.6% at Type 1 (2025/26) |
| Category 1 mean response, year 1 | 12.0 min | 12:03 (2025/26) |
| Category 2 mean response, year 1 | 81.2 min | 1:21:29 (2025/26) |
| Crew hours lost to handover, year 1 | 130,000 | 122,000 (2025/26) |
| Cardiac arrest survival | 6.0% | 5.5% to 7% (NIAS) |
| Beds held by delayed discharges, year 1 | 461 | 470 (latest 12 months) |
| Acute occupancy (general and intensive care), year 1 | 95.4% | 95.7% (2025/26, four trusts) |

With no action, long waits rise from 19% to 28% by year 10 (the population ages and nothing is added), and beds held by delayed discharges rise from 461 to 514.

**Assumptions** (bank rows, grade D unless stated)
- A delayed discharge lasts 14 days on average at today's social care (`v1_care_delay_mean_days`). It sets only how fast a backlog builds; the size comes from the 470 beds. Not published (NIAO: DoH discharge data "not deemed sufficiently robust").
- Below a quarter of today's supply relative to need, delays stop growing (`v1_care_ratio_floor`). The evidence does not reach that far, so extreme cuts are understated rather than invented.
- 6.5% of general discharges wait for care (`v1_care_delay_share`, grade C, fitted), planned stays included, scaled per hospital by its trust's delays.
- Social care is NI-wide, not by area, and needs no staff from the staff pool (social care workers are not one of the four groups).
- Major trauma is Category 1 (no NI statement found; under England's programme it is Category 1 or 2 by triage code).
- The two ambulance parameters and the medical stay are one-year fits to NI today (grade C).

**Data gaps hit**
- No per-hospital length of stay is published. The stay is a proxy: occupied bed-days over inpatients, which includes delayed days, hence the trust adjustment.
- No published count of admissions from A&E by site; non-elective inpatients are used. Encompass data are "official statistics in development": transfers within a trust count once under the first hospital (likely inflates the Royal and Antrim).
- No 2025/26 split of ambulance incidents by category (calendar 2024 FOI used); no published job-cycle or on-scene time for all calls.
- No published mean length of a delayed discharge, and delayed bed days come from a newspaper report of DoH figures, not an official series.

**Known weaknesses**
- Category 2 means sit close to rule R21's 90-minute ceiling (real 2025/26: 81.5). In stressed designs they hit 90 and stop getting worse. R21's ceiling was written when the real mean was 48 minutes.
- A&E first overflows at the Mater on day 0 in NI today ("too small"), because the Belfast simplification sends it twice its real attendances.
- Cutting social care saves far more money than it costs in hospital beds, because the evidence says care's effect on hospital delays is modest. The real cost of a cut falls on the people who go without care, and that is reported but not graded (see question 3 below).

## Things for Matt to decide
Session 1's seven items were answered on 30 Nov 2026 (see the top of this file). New:
1. **Rule R21's 90-minute ceiling on Category 2 means.** NI's real mean was 81.5 minutes in 2025/26, so stressed designs pin at 90. Raise the ceiling (it needs a source or a new fit), or keep it as a cautious cap?
2. **Social care by area.** It is NI-wide now. By council area or trust would make where to put care homes a decision too (the bank has delayed bed days by trust).
3. **People who go without care.** The report counts them, but no grade does, so on the four grades a deep social care cut costs waits but saves a lot of money. Should unmet care count somewhere, for example in the waits grade, or as a fifth measure? That would mean touching the grades, which you asked to leave alone for now.
4. **Social care staff.** Should care homes and home care need staff from the staff pool (a fifth group), as the brief's "Real limit: cost; staff" suggests?
5. **Escalation beds.** Real hospitals run past 100% (the Ulster 108%) by opening extra spaces. The model cannot. Add escalation beds with their extra cost and risk, or leave them out?

## How to run
```
node v1/build.js                 # rebuild v1/index.html (open it in a browser to play)
node v1/run.js v1/systems/ni_today.json
node v1/checks/layer0.js && node v1/checks/layer1.js && node v1/checks/layer2.js && node v1/checks/layer3.js
python3 scripts/check_bank.py
```

# Prototype 4: `two-clocks` (turn-based years: firefight or reform)

Built 30 Nov 2026 by a scheduled run, from `docs/briefs/2026-11-30-four-prototypes.md`, section 4. A rough, throwaway test of one core idea. Not the game.

## How to play (three lines)
1. Each turn is one year (2027/28 to 2036/37). Tap cards to spend the year's budget, then press **Run**; the year plays out on the chart in about 16 seconds (**Faster** speeds it up).
2. **Today** cards (○, plum) work at once and are gone next year. **Tomorrow** cards (■, teal) arrive years later and stay for good, and cost less for what they do.
3. Beat the dashed "doing nothing" line. If a whole year averages over 35% of A&E patients waiting 12 hours, the run ends.

## What it tests
Whether the firefighting-versus-reform trade-off, played as yearly turns, is the most compelling core. The moment to feel: in year 1 a Today card bends the line down straight away; at the end of the year the summary says "That help has now gone", and the line bounces back. A Tomorrow card does nothing visible for two to five years (a hollow teal square sits on the timeline at its arrival year, linked by a thin line to the year you bought it), then the line steps down and stays down.

Two numbers above the cards make the two clocks explicit while you choose: **"This year: 12-hour waits X → Y"** (moved mostly by Today cards) and **"Score in 2036/37: A → B"** (moved mostly by Tomorrow cards). A dotted line on the chart shows where your choices lead if you stop now.

## Rules in plain English
- **Budget:** £120m a year to spend on cards. Unspent money is lost (NI departments can't carry much over). Some Tomorrow cards carry upkeep (£5m a year), which comes off every later year's budget.
- **Today cards** (each once a year): Agency staff £40m (+2% staff cover this year); Overtime shifts £20m (+1% cover this year, but −0.3% cover for good as tired staff leave); Extra winter beds £40m (+150 beds Dec–Mar); Buy care-home places £30m (50 fewer beds blocked this year); Waiting-list blitz £60m (40,000 extra treated this year).
- **Tomorrow cards** (each once a year, with lifetime caps): Train more nurses £20m (+1.5% cover after 3 years, max 4); Train more doctors £25m (+1% cover after 5 years, max 3); Home care workforce £30m + £5m/yr (60 fewer beds blocked after 2 years, max 2); GP practice teams £35m + £5m/yr (1.5% fewer emergency admissions after 2 years, max 3); Prevention £20m (demand grows 0.3% a year slower after 4 years, max 2, marked weak evidence); Planned-care hub £50m + £5m/yr (30,000 more treated a year and 30% fewer cancellations after 3 years, max 2); Merge two small hospitals £40m (+2.5% cover after 2 years as rotas combine, −25 public trust at once, max 3).
- **The system each month:** bed occupancy = (patients needing a bed × season + beds blocked by people ready to leave) ÷ (beds × staff cover). The share of A&E patients waiting over 12 hours rises in a straight line with occupancy, calibrated so a quiet year with no action averages NI's real 17.7%. The waiting list grows by NI's net growth each year (rising 3% a year), plus cancellations when occupancy goes over 97%, minus blitzes and hubs.
- **Drift if you do nothing:** demand +1.15% a year, beds blocked +12 a year, staff cover −0.2 points a year. Doing nothing reaches an emergency review around year 7–9.
- **Events:** one a year, shown a year ahead. Years 1–3 are fixed (hard winter, budget freeze, strike) so every player meets the dilemma early; years 4–10 are random from: quieter year, hard winter, early flu, pay deal, strike, budget freeze.
- **Public trust** (starts 50): rises when 12-hour waits fall and the list shrinks, falls when they rise, −10 in any year averaging over 30%, −25 for each merger. Merging needs trust of 25 or more; if trust ever hits zero, mergers are blocked for the rest of the game.
- **Score:** system score = 100 − 12-hour-wait % − list ÷ 30,000 − beds blocked ÷ 40, averaged over the final year, shown against the same score for doing nothing with the same events. The end screen gives one sentence on why, based on how the money was split between the two clocks and when reforms landed.

## Every number used
| Number | Value | Source |
|---|---|---|
| Acute beds | 3,117 | bank `net_beds_avg_available_acute_4trusts` 3,116.6, 2025/26 (A) |
| Staff cover | 92.8% | 100% − bank `ni_hsc_vacancies_31mar2026_rate_pct` 7.2%, 31 Mar 2026 (A) |
| Beds blocked by people ready to leave | 470 a day | bank `ni_delayed_discharge_bed_days_latest_12m_beds_per_day` (A) |
| 12-hour waits at the start | 17.7% | bank `ni_ed_latest_quarter_jul_sep_2026_pct_over_12h_all`, Jul–Sep 2026 (A) |
| Waiting list at the start | 585,760 | bank `bt_waiting_list_outpatient` 504,537 + `bt_waiting_list_inpatient_daycase` 81,223, 30 Jun 2026 (A) |
| List growth if nothing changes | +26,579 a year | bank `bt_waiting_list_outpatient_growth` (C) |
| Demand growth | +1.15% a year | bank `dem_demand_growth_2025_to_2036_pct_acute_bed_days` 13.4% over 11 years (C) |
| Growth in beds blocked | +12 a year | bank `dem_demand_growth_2025_to_2036_pct_domiciliary_care_client` 30.9% over 11 years ≈ 2.5% a year × 470 (C) |
| Winter | ×1.09 Dec–Feb, damped to 60% for bed need | bank `demand_winter_multiplier` (C); the damping is a placeholder (planned work is cut back in winter) |
| Home care cap | 2 cards × 60 = 120 beds | bank `home_care_delay_share` 29% of 470 ≈ 136 delays are waiting for home care (A) |
| Winter beds cost | £40m for 150 beds over ~4 months | bank `cost_acute_bed_day_all_in` £2,152 × 150 × ~120 days ≈ £38.7m (C) |
| Agency premium (why Today staff cost more) | agency nurse £35.67/hr vs bank £27.57; agency ED middle grade ≈ £227k per WTE | bank `cost_agency_vs_bank_nurse_hour_*` (A), `staff_ni_ed_agency_middle_grade_cost_cost_per_agency_wte_gbp` (C); used for direction only |
| Training lags | nurses 3 years, doctors 5 years | length of a nursing degree; medical degree plus foundation is longer, so 5 is generous. Places for scale: bank `ts_nursing_midwifery_training_places_nursing_2025_26` 945, `ni_medical_school_places_total` 306 (A) |
| Strikes | an event type | real NI strikes in the bank, e.g. `event_rcn_strike_dec_2022`, `event_junior_doctors_first_strike` (A); their size here is a placeholder |
| **Placeholders** | | |
| Budget | £120m a year | scale only: the real waiting-list ringfence is £165m a year (`ni_doh_budget_2026_27_draft_waiting_list_ringfence_per_year`, A) |
| Every card's cost and effect size | see the rules above | placeholders, chosen so Today cards are roughly 3–5 times dearer per point of effect over the ten years |
| Patients needing a bed | 2,220 before seasons | tuned so occupancy of staffed beds is about 93%; bank `dem_beds_2425_acute_occupancy_pct` 86.2% of available beds (A) |
| 12-hour waits per point of occupancy | 1.6 points per 1% occupancy | placeholder |
| Staff cover drift | −0.2 points a year | placeholder |
| Overtime burnout | −0.3 points of cover for good | placeholder |
| Strike | −8 points of cover for one month, 8,000 operations cancelled | placeholder |
| Hard winter, early flu, pay deal, budget freeze | ×1.16 winter; +4% Oct–Mar; −£20m and +0.5 points cover; −40% budget | placeholders |
| Emergency review | a year averaging over 35% | placeholder |
| Public trust | all weights | placeholders |

## Choices I made (the brief left these open)
- One chart with five measures (12-hour waits by default; tap a measure to switch) rather than a map, because the brief said "a simple chart or map" and the two clocks are about time.
- Monthly points with winter shading, so winter beds visibly shave the winter peak and a strike shows as a one-month spike.
- Added an emergency-review lose condition, so Today cards have a real job (holding the line until reforms land) rather than being purely worse.
- Upkeep on some Tomorrow cards, so reform also eats future budgets; and lifetime caps, so you can't just buy the same reform ten times.
- Years 1–3 events are fixed so the dilemma arrives at once.
- No bank file is read at runtime: the handful of figures are copied into the page (prototype only; the real game must read `bank/`).

## Known problems
- Staff cover drives almost everything, so staffing cards (agency, training, mergers) feel similar; the doors and the pipeline are invisible.
- 12-hour waits respond in a straight line to occupancy; the real relationship is much steeper near full. Monthly spikes (a strike month) can look alarming even when the yearly average is fine.
- A good mixed strategy reliably beats doing nothing by a wide margin; it may be too easy once you see that Tomorrow cards bought in years 1–2 carry the game.
- The waiting list barely moves the score, so the blitz and the hub feel weak.
- Mergers are abstract (no named hospitals, deliberately) and their staffing gain is a placeholder with no NI evidence yet.
- Tested in headless Chromium (desktop 1280×800 and phone 390×844): no console errors. On a phone you scroll between the chart and the cards.

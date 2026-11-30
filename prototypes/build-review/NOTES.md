# Prototype 5: `build-review` (plan, run, review)

Built 30 Nov 2026 by a scheduled run, from `docs/briefs/2026-11-30-four-prototypes.md`, section 5 (Matt's version 1 idea). A rough, throwaway test of one core idea. Not the game.

## How to play (three lines)
1. **Plan:** tap a piece (Hospital, Bed block, Stroke unit, Clinic), then tap a town or hospital. Or tap "Start from NI's real network". Watch the running cost at the top against the yearly budget. Press **Start**.
2. **Run:** two years play out in about 25 seconds: ● emergencies and ▲ strokes travel to hospitals, queues build at the door (left), ⌂ people waiting for home care pile up (right). Hollow red = late.
3. **Review:** read the short statement (money, then patients against the real network), pick options (open the map to change the network or staff levels, home care, a Today fix, a Tomorrow reform), and run the next two years. Five periods, ten years.

## What it tests
Whether a calmer plan → run → review rhythm, where the money and the results are laid out after each two years, teaches more than real-time play. The key moment: **building more than you can afford to run looks fine during the first two years, then the first review shows the overspend in red and announces staff cuts at every hospital** ("Too much to run: staff will be cut to 79%"). That line updates live as you change things, so you can see what fixes it.

## The rules in plain English
- Two kinds of money, as in real NI: a one-off **build fund** (capital) and a **yearly running budget**. Capital can't pay running costs. Leftover capital carries over, plus £60m new capital each review.
- The yearly budget equals what NI's real network costs to run in this model (£2.61bn) and grows 0.5% a year, while emergencies grow 1.5% a year and the share of patients who need home care grows 2% a year.
- The build fund is the capital cost of the real network plus 12%, so you **can** build more than you can afford to run.
- Every town's ● go to the nearest A&E (straight-line travel time); ▲ go to the nearest stroke unit. More than 60 minutes to A&E, or 45 minutes to a stroke unit, is late.
- In each hospital, patients take a bed for about 5 days; then 12% (rising) need home care and keep the bed until home care takes them. If the queue at the door would wait more than 6 hours, some patients start missing the 12-hour mark; past 18 hours, all do.
- Stroke units seeing fewer than 600 strokes a year are less effective (out of practice); above 1,500 they are overloaded.
- **Overspend:** the first two years always run fully staffed. Any overspend comes off the next budget. If planned running costs are more than the budget, every hospital's staff is cut to what the budget pays for (minimum 50%), which closes beds. Underspend goes back to the Department.
- **Review options:** change the network (in planning, removing refunds in full; after Start there are no refunds, but closing saves running costs); staff each hospital at 80/90/100/110% (110% is agency, which costs 16% more); merge a hospital into its nearest neighbour (£40m capital, saves one A&E's fixed cost, keeps the beds, concentrates strokes); home care (one step per review, five at most, because home care workers take time to recruit); Today: +10% beds for two years at an agency premium; Tomorrow: prevention and GP teams (£40m a year for good; emergencies grow half as fast from four years later; can't be undone).
- **Score:** the average of ● and ▲ treated in time over the last two years, minus 1 point per 1% overspent in that period, against NI's real network run with no changes and no budget limit (the par). The end screen also shows the whole decade.

## Every number used
| Number | Value | Source |
|---|---|---|
| Emergency admissions a year | 151,673 | bank `rate_emergency_admission_acute_ni_total` (C) |
| Stroke admissions a year | 2,812 | bank `rate_stroke_admission_ni_total` (C) |
| Acute beds in the real network | 3,117 | bank `net_beds_avg_available_acute_4trusts` 3,116.6 (A) |
| Running cost per bed | £2,152 a day → £0.79m a year | bank `cost_acute_bed_day_all_in` (C) |
| Capital cost per bed | £525k | average of bank `cost_capital_ulster_asb_cost_per_bed_gbp` £540k and `cost_capital_altnagelvin_north_wing_cost_per_bed_gbp` £510k (A) |
| Capital cost of an A&E | £12m | bank `cost_capital_antrim_ed_cost_gbp_m` (A) |
| Home care cost | £21.35 an hour × 12.7 hours a week | bank `cost_home_care_hour`, `dem_domiciliary_care_2023_hours_per_client` (A) |
| Delayed discharges, real network | about 470 beds a day (model gives 441 in years 1–2) | bank `ni_delayed_discharge_bed_days_latest_12m_beds_per_day` (A); used to tune home care capacity |
| Stroke unit minimum and maximum caseload | 600 and 1,500 a year | bank `curve_specialist_rota_minimums_hyperacute_stroke_v_min` / `v_max` (B) |
| Travel time | 3 min + 48 km/h for the first 30 km straight-line, 62 km/h beyond | bank `travel_rule_*` (C) |
| Stroke in-time limit | 45 minutes | between "ideally 30, no more than 60" in bank `travel_hasu_travel_guideline` (B) |
| Town positions, populations, outline, loughs | Census 2021 settlements | `src/geo.json`, via prototype 1's town list |
| Derived costs | Hospital (A&E + 200 beds): build £117m, run £172m a year. Bed block (50 beds): build £26m, run £39m a year | from the rows above, plus the £15m A&E fixed cost below |
| **Placeholders** | | |
| Real network | 8 sites (Belfast, Castlereagh for the Ulster, Antrim, Craigavon, Newry, Derry, Coleraine, Enniskillen), each with A&E and a stroke unit; beds shared by demand | simplification of NI's type 1 EDs |
| A&E fixed running cost | £15m a year | placeholder |
| Stroke unit | build £4m, run £6m a year | placeholder |
| Clinic | build £6m, run £5m a year; diverts 10% of ● from towns within 16 km | placeholder, grade D, kept modest |
| Days in a bed being treated | 5 | stands for the bank's 6.8-day average stay (`dem_average_length_of_stay_acute_programme_2024_25_days`), part of which is delay |
| Share needing home care | 12%, +2% a year | placeholder sized to the delayed-discharge figure |
| Home care capacity | 36 people a day at the start; +3 per step | tuned to give ~470 delayed beds |
| Weeks of home care per person | 26 → £8m a year per step | placeholder |
| Without home care | a delayed patient finds another way out in about 30 days | placeholder |
| Demand growth | ● 1.5%, ▲ 1.5% a year | placeholder, a little faster than the bank's ~1% |
| Budget growth | 0.5% a year | placeholder (roughly flat real terms) |
| Winter swing | ±12%, peaking in January | placeholder |
| 12-hour waits | none if the queue is under 6 hours' arrivals; all late past 18 hours | placeholder |
| ● in-time limit | 60 minutes travel | placeholder |
| Stroke unit quality | 0.3 + 0.7 × min(1, caseload ÷ 600); × 1,500 ÷ caseload above 1,500 | placeholder (grade D); only 600 and 1,500 come from the bank |
| Staff levels | 80/90/100/110%; 110% costs 116% | placeholder agency premium |
| Today fix | +10% beds for two years at 1.5× cost | placeholder |
| Tomorrow reform | £40m a year; emergency growth halved from four years later | placeholder, grade D |
| New capital | £60m per review; merge £40m | placeholder |
| Build fund | real network's capital cost × 1.12 = £1.97bn | design choice so overbuilding is possible |
| Display | one ● dot = 140 admissions, one ▲ = 12 strokes; one queue dot = 15 people | design choice |
| Time | 2 years ≈ 25 seconds (30 days a second; "Faster" ×4) | the brief |

## Choices made without asking
- **Two-year periods, five reviews.** Long enough to see winter twice, short enough for ten years in ten minutes.
- **The first period is always fully staffed**, so overbuilding never hurts during planning; it hurts at the first review, as the brief asked. The planning bar still turns red as a warning.
- **The cut is automatic and across the board**, as unfilled posts would be. The review says what it will be before you press Run, and updates live as you change things.
- **The par ignores the budget**: the real network is run unchanged with no money limit, so it gets worse each period as demand grows. This makes "beat the real network" achievable but not trivial.
- **Home care is limited to one step per review** (workforce takes time to recruit). Without this limit, home care alone made every queue vanish.
- **Fluid model, not individual patients:** each hospital tracks patients in beds, people waiting for home care and the queue at the door day by day; the dots on the map are a visual sample. This keeps the par and the game on exactly the same rules.
- Tap-to-place only (no dragging). The tray shows build cost · yearly running cost on every piece.

## Testing (30 Nov 2026)
- Headless Chromium (Playwright): desktop 1280×800 and iPhone 13 screenshots of the start, planning, a hospital's details, the run, the review, editing and the end screen. Real clicks for building. No console errors.
- Scripted strategies (score = last two years; par 55):
  - Real network, do nothing: 55 (● in time falls 97% → 32% over the decade; ▲ about 75–78%).
  - Real network + one home care step per review: 68.
  - Same + prevention + trimming beds to fit: 70.
  - Real network + 8 extra bed blocks (overbuilt by £310m a year): first review shows **£601m overspent** and staff cut to **79%**; years 3–4 drop to 49% ● and 61% ▲. Decade 63% ● / 70% ▲ against the real network's 64% / 77%.
  - A blank-map player who builds too little sees "£1.37bn unspent" and 18% of ● in time.

## Known problems
- **The final score only looks at the last two years**, as the brief asked, so an overbuilt player who suffered cuts mid-decade can still edge past par at the end (58 against 55). The decade figures on the end screen show the real cost. A decade-long score may be fairer.
- **"Too many small stroke units" is the top problem on every good review** of the real network, because NI's units each see fewer than 600 strokes a year in this model. That's what the bank's figure says, but it repeats, and it's a live real-world debate; the real game should show it as a trade-off (travel time against caseload), not a verdict.
- Belfast and Castlereagh (the Ulster) overlap on a phone.
- Building a whole network on a blank map takes a few minutes and is fiddly on a phone; most players will use "Start from NI's real network".
- After Start you can't build a new hospital unless you saved capital (£117m each).
- No events (bad winter, strike); winter swing is the only shock.
- Time is not to scale (a 5-day stay is a sixth of a second).

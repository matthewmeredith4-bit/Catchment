# Prototype 2: `doors` (three doors on the map, layers 1 and 2)

Built 30 Nov 2026 by a scheduled run, from `docs/briefs/2026-11-30-four-prototypes.md`, section 2. A rough, throwaway test of one core idea. Not the game.

## How to play (three lines)
1. Patients ● arrive at each hospital's **front door** (left arrow), take a **bed** (the grid), and leave by the **back door** (right arrow). Some turn into ⌂: well enough to leave, but waiting for home care, and they keep their bed.
2. When a label at the top points at a hospital, read the chain ("back door blocked → beds full → front door queuing") and fix the cause: drag a **home care team** near it, a **bed block** onto it, a **GP/clinic** onto a nearby town, or a new **basic hospital**.
3. Survive ten years (one a minute). If a red crisis arc closes round a hospital, the run ends.

## What it tests
Whether showing each hospital as three parts makes the real cause of A&E queues visible: a jammed back door (people waiting for home care) fills the beds, and full beds make the front door queue. The game names the cause and the hospital ("Belfast: back door blocked: 14 ⌂ waiting for home care → beds full → 20 queuing at the front door"). The lesson it should teach: adding beds where the back door is jammed only buys time; home care unjams it, and it's far cheaper to run.

## The rules in plain English
- The map starts with seven basic hospitals at towns with real acute hospitals (Belfast, Antrim, Craigavon, Newry, Derry, Coleraine, Enniskillen). Belfast starts with six bed blocks because it takes about 44% of patients.
- 56 towns produce ● patients in proportion to population. Each goes to its nearest hospital (straight-line distance).
- At the front door a patient takes the first free bed. Waiting more than 3 seconds counts as late (hollow dot); more than 9 seconds, red.
- Treatment takes 5–9 seconds. Then most patients leave at once (a green tick). About 22% (rising each year) become ⌂ and keep their bed until a home care team in reach collects them. If none does within 25 seconds, they find another way out (family, a care home).
- A home care team covers hospitals within 32 km and takes one ⌂ every 2 seconds, longest wait first. You can watch the ⌂ travel from the back door to the team's town. Up to three teams per town.
- A GP/clinic sees about 1 in 7 ● from towns within 16 km, up to a limit, so they never reach the front door.
- Each hospital's back-door arrow turns amber at 2 ⌂ and red when ⌂ hold a fifth of its beds; the front-door arrow turns amber at 3 queuing, red at 8. A queue above 8 fills the crisis arc; a full arc ends the run.
- Two currencies: **staff teams** (a stock: you get one more each year, and removing a piece refunds it) and **yearly running money** (each piece's running cost must fit within the yearly budget). Hospitals and bed blocks are expensive to run; home care and clinics are cheap.
- Each year: demand +4%, the ⌂ share +2.5%, the budget +1%, one new staff team. Demand swings ±12% with the seasons (each year starts in summer; winter peaks mid-year). The season shows in the top bar.
- Score: the share of patients who got into a bed within 3 seconds of reaching the front door. The end screen gives one sentence on the main cause, based on whether long waits happened while ⌂ held a fifth or more of that hospital's beds.

## Every number used
| Number | Value | Source |
|---|---|---|
| Acute beds in NI | ≈3,117 available (four trusts) → 12 bed squares × 25 beds = 300 per basic hospital | bank `net_beds_avg_available_acute_4trusts` (A); 300 ≈ 3,117 ÷ 10 type 1 EDs |
| Bed occupancy target | about 86% | bank `dem_beds_2425_acute_occupancy_pct` 86.2 (A); used to tune the arrival rate |
| Share of beds held by people ready to leave | ≈20% | bank `ni_service_pressures_dashboard_snapshot_medically_optimised_complex_discharge_patients_ni` 534 (A), against ≈2,700 occupied beds; used to set the ⌂ share |
| Delayed discharges, end screen | about 470 beds a day | bank `ni_delayed_discharge_bed_days_latest_12m_beds_per_day` (A) |
| ⌂ share growing faster than admissions | +2.5% a year relative | direction from bank `dem_demand_growth_2025_to_2036_pct_domiciliary_care_client` +30.9% vs `..._emergency_admission_acute` +11.4% (C); speed is a placeholder |
| Running cost: basic hospital | £236m a year | bank `cost_acute_bed_day_all_in` £2,152 (A) × 365 × 300 beds |
| Running cost: bed block | £79m a year | same × 100 beds |
| Running cost: home care team | £10m a year | bank `cost_home_care_hour` £21.35 (A) × `dem_domiciliary_care_2023_hours_per_client` 12.7 h/week (A) × 6 weeks (placeholder) ≈ £1,630 a person; a team clears 30 ⌂ a year on screen, and one ⌂ ≈ 210 people |
| Town positions, populations, outline, loughs | Census 2021 settlements and rural grid | `src/geo.json`, via prototype 1's town list |
| Staff team costs | hospital 2, bed block 1, GP/clinic 1, home care 1 | the brief for hospitals and add-ons; 1 for home care and clinics is a placeholder |
| **Placeholders** | | |
| Arrival rate | 8.6 ● a second across NI | tuned so starting beds run about 85% full with the home care problem fixed |
| Treatment time | 5–9 seconds | stands for the bank's 6.8-day acute average stay (`dem_average_length_of_stay_acute_programme_2024_25_days`), not to scale |
| ⌂ share | 22% of patients at the start | placeholder sized to the 20% of beds above |
| ⌂ fallback | leave after 25 seconds anyway | placeholder |
| Home care team | one ⌂ every 2 seconds, 32 km reach | placeholder |
| GP/clinic | 15% of ● from towns within 16 km, at most 0.6 a second; £8m a year | placeholder, grade D, kept modest |
| Bed block | +4 squares (100 beds), up to 8 per hospital | placeholder |
| Starting staff teams | 28 (22 used by the starter network, 6 free) | placeholder |
| Yearly budget | £2,450m, +1% a year | placeholder: the starter network costs £2,284m, leaving £166m spare |
| Demand growth | +4% a year | placeholder, sped up (the bank projects about 1% a year) |
| Winter swing | ±12% | placeholder |
| Late at the front door | 3 seconds | placeholder |
| Crisis arc | fills when more than 8 queue (0.3% a second per extra patient, up to 12), drains 3.5% a second | placeholder |
| Minimum distance between hospitals | 12 km | design choice, to keep the map readable |
| One year | 60 seconds; 10 years | the brief |

## Choices made without asking
- **Start with a network, not a blank map.** Prototype 1 already tests building the network. Starting with seven real-ish hospitals gets the player to the doors lesson within 25 seconds. You can still add hospitals (once you can afford one) and remove any.
- **One big Belfast hospital** stands in for the Royal, Mater and Ulster. Three separate Belfast hospitals overlapped on a phone screen.
- **⌂ patients stay in their bed** while they wait, as in real life, and the bed squares show them as little houses. The back door's count and colour show how many.
- **Home care costs a staff team as well as money**, because the real limit in NI is home care workers, not only cash. It is still far cheaper to run than a bed block, which follows from the bank's bed-day and home-care-hour costs.
- **The cause label sits at the top of the map** with a dotted line down to the hospital, so it never covers the hospital it's about. It updates live; the hint underneath shows once.
- Nearest hospital by straight line (no roads, no ambulance diversion), so overload stays at one door and is easy to see.
- Drag and tap-to-place both work (tap a piece, then tap a town or hospital). Tap a hospital or a town with pieces to see details and remove things (full refund).

## Testing (30 Nov 2026)
- Headless Chromium (Playwright): desktop 1280×800 and iPhone 13 screenshots at the start, at the first jam, during a drag, with a hospital's details open, and at the end screen. A real mouse drag, tap-to-place and bed-block drag all work. No console errors.
- Do nothing: the first jam (Belfast's back door) appears at about 20–22 seconds, the hint straight after, and the run is lost at about 57–59 seconds. Runs are random, so timings vary a little.
- Scripted strategies over ten game years (two runs each):
  - Home care first, then beds or clinics where queues form, reacting every 2–6 seconds: usually reaches year 10 with 98–100% in time; one run lost in year 9.
  - Same, but reacting only every 15 seconds: one run lost in year 4, one survived. Reaction speed matters.
  - Beds and clinics only, no home care: loses in year 2 or 3 every time, with about 30% of all bed time held by ⌂ patients. This is the lesson the prototype is meant to teach.

## Known problems
- **The score barely moves** (mostly 85–100%) because a run usually ends by crisis before the score drops much. A better headline might be "patient-hours waiting at front doors" or delayed bed days, against a par.
- **Too easy once you get it.** A player who spreads home care early and adds a few bed blocks survives the decade easily. Events (a flu winter, a home care provider pulling out) would add pressure.
- **Belfast dominates.** It takes 44% of patients, so most problems start there. A second Belfast-area hospital would be more realistic but crowds the phone screen.
- **Cramped on a phone.** Bed squares are 4 px, so ● and ⌂ in beds are hard to tell apart; the door arrows and ⌂ count carry the message. No zoom.
- You can't afford a new hospital at the start (£166m spare, £236m needed) until the budget grows or you remove something. That's deliberate but isn't explained.
- The hint shows once per kind of problem; if two problems appear together the second hint waits.
- Time scales are not to scale: a 7-day stay is 7 seconds while a year is 60 seconds.

## Questions for Matt
1. Is the cause label at the top ("back door blocked → beds full → queuing") clear enough, or should the chain be drawn on the hospital itself?
2. Should home care cost staff teams, or only money?
3. Would you rather start from a blank map (as in prototype 1) or from a starter network, as here?

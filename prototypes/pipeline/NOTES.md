# Prototype 3: `pipeline` (no map, just the flow)

Built 30 Nov 2026 by a scheduled run, from `docs/briefs/2026-11-30-four-prototypes.md`, section 3. A rough, throwaway test of one core idea. Not the game.

## How to play (three lines)
1. All of NI is one flow: **Home → GP → A&E → Ward → Home care / care home → Home**, with a **waiting list** feeding planned operations into the ward. Dots are people.
2. Dots queue **in front of** the narrowest stage. Tap **+** under (or, on a phone, inside) that stage to widen it with a staff team; **−** takes a team back. Two new teams arrive each year.
3. Keep the A&E queue under 20 and the waiting list under its limit for 10 years (a minute each). Too long over a limit fills the red crisis ring and ends the run.

## What it tests
Whether flow alone, with no geography, is the clearest way to teach that the A&E queue is usually caused further down the line. The key moment: when home care is full, ⌂ patients who are well enough to leave keep their ward beds; the ward fills; patients admitted from A&E keep their cubicles while they wait for a bed; and the queue appears at the A&E door. Widening A&E then just moves the queue to the ward door, and adding beds just fills them with more ⌂ patients.

## The rules in plain English
- People needing care arrive at **Home**. 30% go straight to A&E; the rest go to a GP. If the GP queue is longer than 2.5 × the number of GP teams, people give up and go to A&E instead.
- **GP**: each team sees one person at a time (about 1.8 s). 75% are sorted and go home, about 12% (rising) are referred to the **waiting list** (■), and the rest are sent to A&E.
- **A&E**: each cubicle treats one person (about 2.5 s). 75% go home. 25% need admitting and **keep their cubicle** (hatched) until a ward bed is free; they're drawn in the queue in front of the Ward.
- **Ward**: emergency patients get beds first (about 20 s stay). Planned patients (■, about 8 s) are admitted by **theatre teams**, one per team every 12 s, but only if a bed is free and nobody in A&E is waiting for one; otherwise the operation is cancelled and the list grows.
- When they're ready to leave, about 30% of emergency patients (rising 1.2 points a year) and 8% of planned patients become ⌂: they need **home care or a care home** and **keep their bed** (hatched) until a care place is free. A care place is busy for about 36 s.
- Each stage's outline turns amber, then red, as the queue in front of it grows. A&E queue dots turn red after 8 s (stands for a 12-hour wait).
- **Seasons**: each year runs April to March. December to February is a winter surge (+30% emergencies), shown in the top bar.
- **Growth**: demand +4% a year, referrals to the list +6% a year, the ⌂ share +1.2 points a year.
- **Staff teams** are the only currency. GP team, A&E cubicle, care place and theatre team cost 1 team each; 2 ward beds cost 2 teams. Start with 3 spare, +2 each April. Removing refunds in full.
- **Crisis**: while the A&E queue is over 20 or the list is over its limit, the crisis ring fills (full after 15 s); it drains at half that speed. A full ring ends the run.
- **Score**: months with both under control, out of 120. The end screen gives one sentence on where the queueing really came from. Queue time is charged to the root cause: an A&E queue while half the cubicles are held by patients waiting for a bed counts against the ward, and a bed queue while ⌂ patients hold beds counts against home care. If most of your widening went to stages with no queue (or to a stage other than the real bottleneck), it says the queue just moved.
- The system runs 20 seconds before you start, so it's already busy at the first frame.

## Every number used
| Number | Value | Source |
|---|---|---|
| A&E attendances | 846,179 a year → each A&E dot ≈ 12,700 attendances | bank `net_ed_attendances_total` 2025/26 (A) |
| Share admitted from A&E | 25% in game | real NI ≈ 16–17%: bank `dem_ed_admitted_share_sept_sep_2025` 0.17, `..._sep_2026` 0.161 (A). Raised so enough dots reach the ward to see the flow |
| Waiting list | ≈585,000 (outpatient 504,537 + inpatient/day case 81,223) = 60 ■ at the start, ≈9,750 people per ■ | bank `bt_waiting_list_outpatient`, `bt_waiting_list_inpatient_daycase`, 30 Jun 2026 (A) |
| List keeps growing if nothing changes | +6% a year referrals vs +4% demand | direction from bank `bt_waiting_list_outpatient_growth` (+26,579 a year net, C); speed is a placeholder |
| Acute beds and occupancy | starting ward runs about 85% full before ⌂ patients | bank `net_beds_avg_available_acute_4trusts` 3,116.6 (A), `dem_beds_2425_acute_occupancy_pct` 86.2 (A); used to tune, not to scale |
| Share of beds held by people ready to leave | ⌂ share 30% of emergency discharges, care place 36 s | sized so ⌂ patients hold roughly 15–20% of beds at the start: bank `ni_delayed_discharge_bed_days_latest_12m_beds_per_day` 470 (A) out of ≈3,117 beds |
| ⌂ share rising | +1.2 points a year | direction from bank `dem_demand_growth_2025_to_2036_pct_domiciliary_care_client` +30.9% vs `..._ed_attendance_all_types` +3.3% (C); speed is a placeholder |
| Ward stay | emergency 20 s, planned 8 s | stands for bank `dem_average_length_of_stay_acute_programme_2024_25_days` 6.8 days (A); not to scale |
| **Placeholders** | | |
| Arrivals | 3 people a second, +4% a year | tuned for legibility (the bank projects ≈1% a year) |
| Straight to A&E | 30% | placeholder |
| GP outcomes | 75% sorted, 12% referred, 13% to A&E | placeholder |
| GP give-up rule | queue > 2.5 × GP teams → go to A&E | placeholder |
| Service times | GP 1.8 s, A&E 2.5 s, care place 36 s | placeholders, tuned so the starting system is: GP ~75% busy, A&E ~50% plus held cubicles, ward ~85%, care ~95% (care is the tightest, as in NI) |
| Theatre teams | 3, each admits one ■ every 12 s | placeholder, roughly balancing referrals at the start |
| Starting stages | 5 GP teams, 6 cubicles, 10 beds, 4 care places, 3 theatre teams | placeholder; relative sizes chosen so the ward is the biggest box |
| Winter surge | +30% emergencies, Dec–Feb | placeholder |
| Staff teams | 3 at the start, +2 a year; costs above | placeholder |
| Limits | A&E queue 20; list 120 ■ (≈1.17m people, double today's) | placeholder |
| Late in A&E | 8 s in the queue | placeholder for a 12-hour wait |
| Crisis ring | fills in 15 s over a limit, drains in 30 s | placeholder |
| One year | 60 s; 10 years | the brief |

## Choices made without asking
- **Staff teams are the only currency**, as in the network prototype. The brief allowed money or staff; one currency keeps the 30-second start simple. Ward beds cost twice as much per step as a care place, which follows the direction of the bank's bed-day vs home-care-hour costs.
- **People waiting to move on are drawn in the queue in front of the next stage**, while the place they still hold is drawn hatched. So the queue always sits in front of the stage that is really full, and the hatched places show why the earlier stage looks full too.
- **Planned operations are cancelled** whenever anyone in A&E is waiting for a bed. That's how ward pressure feeds the waiting list.
- **The hint names where the queue is, not the cause**, and adds that hatched places mean the cause is further along. Finding the real bottleneck is the thing being tested.
- **The waiting list box shows empty outlines up to the limit**, so you can see how close it is to running away.
- On a phone the flow runs top to bottom, with the waiting list on the right and the +/− controls inside each box.
- Ten years at a minute each, as the brief asks; no speed control (Pause only).

## Testing (30 Nov 2026)
- Headless Chromium (Playwright): desktop 1280×800 and iPhone 13 screenshots at the start, at the first queue, in year 3, mid-jam, and at the end screen. Real clicks on + and − work on both; tapping a stage shows a one-line explanation. No console errors.
- Queue moves, checked: in a jam (6 waiting at the A&E door, 5 in A&E waiting for a bed, 6 ⌂ waiting for care), adding 6 cubicles cut the A&E door queue to 1 but the queue for beds grew to 9, and the care queue stayed at 6. The ward box turned red instead of A&E.
- Scripted strategies over ten game years (two runs each; runs are random):
  - Do nothing: lost in year 4–6 (35–70 of 120 months). The end sentence names home care as the cause.
  - Only A&E: lost in year 5–7 (49–82 months), usually because the waiting list ran away.
  - Only beds: lost in year 5–8 (48–107 months).
  - Only home care: lost in year 7–9 (74–104 months); home care alone isn't enough once GPs and the list fall behind.
  - Widen whatever stage has a queue in front of it, every 3 s: usually survives all 120 months (one run lost in year 9).
  - Root-cause order (home care first, then beds, GPs, A&E, theatres), every 3 s or every 15 s: survived all 120 months in every run.

## Known problems
- **Too easy once you see it.** Reacting to the queue every few seconds survives the decade. Events (a flu winter, a care provider closing, a strike) would add pressure.
- **The end sentence is rough.** It charges queue time to a root cause with a simple rule, and sometimes names GPs as the worst queue in a winning run because GP queues come and go every winter.
- **Not to scale in time.** A ward stay is 20 s, a year 60 s. The relative sizes of the stages are tuned for play, not real capacity.
- **Planned care is simplified.** Outpatients, day cases and inpatients are one list, and every planned patient needs a bed.
- **No money.** Running costs and the cheapness of home care compared with beds only show up as team costs.
- **Phone:** the hint covers the top bar for 14 seconds (close it with ✕), and the queue labels in portrait are small.
- With many people in a queue, dots past the space available stack on the last row and the label says how many are off screen.

## Why this matters (one line for Matt)
The A&E queue is where the problem shows, rarely where it starts: watch the hatched places.

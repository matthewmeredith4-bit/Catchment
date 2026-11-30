# Prototype 1: `network` (the network map, layer 1)

Built 30 Nov 2026 by a scheduled run, from `docs/briefs/2026-11-30-four-prototypes.md`, section 1. A rough, throwaway test of one core idea. Not the game.

## How to play (three lines)
1. Drag a **basic hospital** from the tray onto a town (or tap it, then tap a town). Patients ● start flowing to their nearest hospital.
2. Drag **bed blocks** onto busy hospitals and, from year 3, **stroke units** ▲ onto a few of them. Every piece costs staff teams; one new team arrives each year.
3. Keep every hospital's door queue short for ten years. If a red crisis arc closes round a hospital, the run ends.

## What it tests
Whether placing hospitals and add-ons on a real NI map, with staff teams as the only currency, is a clear and engaging core. The key moments: patients travelling to the nearest hospital; the preview before you let go ("Strokes treated in time: 39% → 67%"); strokes piling up red at towns with no stroke unit; and two stroke units close together splitting the patients so both caseload rings stay half empty.

## The rules in plain English
- 56 towns (the 60 largest NI settlements, with ones under 4.5 km apart merged and every rural area added to its nearest town) produce patients in proportion to population.
- Patients go to the **nearest** hospital by estimated road time. Emergencies ● go to any hospital; strokes ▲ only to a hospital with a stroke unit.
- A patient is **in time** if the journey is short enough (● within 60 minutes, ▲ within 45) and they don't wait too long at the door. Late patients show as hollow shapes; patients who miss out fade red.
- Each hospital treats patients at a fixed yearly rate (more with bed blocks). Extra patients queue at its door. When the queue passes 15, the crisis arc fills; a full arc ends the run.
- A stroke unit can take about 1,500 strokes a year. If it sees fewer than 600, its team is out of practice and fewer of its patients are treated in time. The ring round the ▲ shows the caseload against 600 (amber below, green at or above, red over 1,500).
- Strokes start at 2 minutes, the start of year 3 (a hint appears 20 seconds before). Until there is a stroke unit, strokes pile up red at their towns and are lost.
- Demand grows each year and swings with the seasons (each year starts in summer and peaks in winter half-way through). A new staff team arrives at the start of each year.
- The clock doesn't start until your first hospital is placed.
- Tap a hospital to see its load and to remove it or an add-on (teams are refunded in full).
- Score: the share of patients on screen treated in time. The end screen gives one sentence on the biggest cause of misses.

## Every number used
| Number | Value | Source |
|---|---|---|
| Emergency admissions a year | 151,673 | bank `rate_emergency_admission_acute_ni_total` (grade C) |
| Stroke admissions a year | 2,812 | bank `rate_stroke_admission_ni_total` (C) |
| Stroke unit minimum caseload | 600 a year | bank `curve_specialist_rota_minimums_hyperacute_stroke_v_min` (B) |
| Stroke unit maximum caseload | 1,500 a year | bank `curve_specialist_rota_minimums_hyperacute_stroke_v_max` (B) |
| Travel time rule | 3 min + 48 km/h for the first 30 km straight-line, 62 km/h beyond | bank `travel_rule_*` (C) |
| Town positions, populations, outline, loughs | Census 2021 settlements and rural grid | `src/geo.json` |
| Staff team costs | hospital 2, stroke unit 1, bed block 1 | the brief |
| One year | 60 seconds; 10 years | the brief |
| Strokes start | 120 seconds | the brief |
| **Placeholders** | | |
| Hospital capacity | 20,000 emergency admissions a year | placeholder (about the NI total over its 10 type 1 EDs, with some slack) |
| Bed block | +10,000 a year | placeholder |
| Starting staff teams | 26 | placeholder (ten hospitals plus a few add-ons) |
| ● in-time limit | 60 minutes travel | placeholder |
| ▲ in-time limit | 45 minutes travel | placeholder, between the bank's HASU guideline "ideally 30, no more than 60" (`travel_hasu_travel_guideline`, B) |
| Demand growth | 3% a year | placeholder; the bank projects about 1% a year for emergency admissions and 2% for strokes (`dem_demand_growth_2025_to_2036_*`), sped up so ten minutes shows pressure |
| Winter swing | ±10% | placeholder |
| Out-of-practice effect | share treated in time = 0.3 + 0.7 × min(1, caseload ÷ 600) | placeholder (grade D); only the 600 comes from the bank |
| Late at the door | waiting more than 6 seconds | placeholder |
| Stroke queue limit | 6 waiting; extra strokes count as late | placeholder |
| Crisis arc | starts at 15 waiting; fills 0.3% a second per extra patient (capped at 10), drains 3% a second | placeholder |
| Patients with nowhere to go | lost after 7 seconds | placeholder |
| Display scale | one ● = 400 admissions; one ▲ = 40 strokes | design choice: strokes are drawn 10× more often than their real share so they're visible |
| Hospital slots | 3 add-ons each, one stroke unit at most | design choice |

## Choices made without asking
- The clock waits for the first hospital, so nobody loses patients while reading the screen.
- Patients always go to the nearest hospital (no ambulance diversion), so overload stays at one door and is easy to see.
- Strokes that can't be treated don't block emergency beds; they only use the stroke unit.
- Tap-to-place works alongside drag, for phones. After a tap-placement the piece is deselected, so the next tap on a hospital opens its details.
- The score counts patients on screen, so strokes weigh about 10× their real share. The end screen also gives real-world totals.

## Testing (30 Nov 2026)
- Headless Chromium (Playwright): desktop 1280×800 and phone 390×844 screenshots, a real mouse drag from the tray, tap-to-place, tap-to-remove. No console errors.
- Scripted strategies over ten game years (nine hospitals, beds added greedily where load is highest, two to six stroke units): all reach year 10, with 89–97% in time. Emergencies end up near 100%; strokes range from about 20% (one or two units, overloaded) to about 80% (several units).
- A player who does nothing after placing hospitals loses in year 1 or 2, usually at the Belfast-area hospitals.

## Known problems
- **Hard start around Belfast.** Belfast's catchment needs two or three hospitals or several bed blocks in the first minute. The hint points at it, but a first-time player may lose in year 1.
- **Cramped on a phone.** Hospitals in Belfast, Castlereagh and Newtownabbey overlap at 390 px wide and there's no zoom. The map also leaves empty space above and below it in portrait.
- **More stroke units still pays off too often.** The out-of-practice penalty is weak next to the travel-time gain, so six small units can beat three busy ones. That's the opposite of the lesson the brief wants. Strengthening the practice effect would need evidence from the bank first.
- The score is in screen patients, not real ones (see above), and in-time limits are placeholders.
- Seasons aren't labelled on screen. You see the queues grow but nothing says "winter".
- The once-only hints can be missed if two problems appear together.
- No sound, no trails, no art: plain shapes only, as the brief asks.

## Questions for Matt
1. Should a full crisis arc end the run, or just cost score? (It currently ends the run, as the brief says.)
2. Does the caseload ring read clearly, or does it need a number next to it?

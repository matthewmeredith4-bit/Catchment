# Catchment v1 — Core Build Brief

Put this file in the root of the `catchment` repo. Claude Code reads it from there.

## Instructions for this session

Build Catchment layer by layer, following this brief. For this session, build **Layers 0, 1 and 2 only**.

For each layer:
1. Build it.
2. Run that layer's check (listed under Build layers).
3. If the check passes, commit with a clear message and move to the next layer.
4. If a check fails and you cannot fix it after a few honest attempts, stop. Do not start the next layer on a broken one.

Keep a `PROGRESS.md` file updated as you go: what was built, check results, every assumption made, every data gap hit, and anything Matt needs to decide.

Do not ask questions mid-run. Take the most reasonable option, note it in `PROGRESS.md`, and carry on.

## Design principles

1. **Engine runs headless.** The simulation runs with no graphics and outputs a timestamped event log: every patient group, queue, transfer, overflow and death.
2. **Replay reads the log.** The sped-up replay and report card only read that log, so the visuals can be completely redesigned later.
3. **One data bank file.** Every number (costs, bed days, staff, travel times, demand by area, NI data) lives in one data file with its source noted. Balancing never means editing code.
4. **Seeded randomness.** The same seed gives the same run.
5. **Node architecture, nothing hard-coded.** Every part (GP practice, A&E, ward, ambulance station, social care, mental health team) is a node type that takes patients in and passes them on. Adding a new part later means one new node type and one data entry.
6. **Every mechanic must change a decision.** If it doesn't change what the player builds, cut it.
7. **Realism decides balance.** If something is strong in real life, it is strong in the game, limited by its real constraints.
8. **Visuals are placeholder only.** Plain shapes on a plain NI outline.

## Decisions

- Build once, then simulate. No yearly budget reviews yet.
- 10-year simulation, stepping one day at a time. Patients arrive as small groups per area per day from real population and illness rates.
- Score: four grades (lives, waiting times, cost, fairness across regions) plus an overall rank, each measured against how NI performs today.
- Carry-over must-haves from the last playtest: placed items can be moved before pressing play; spending cannot exceed the budget; hospitals only on allowed sites; it is obvious what each hospital includes.

## The system

| Part | Player buys | What it does | Real limit |
| --- | --- | --- | --- |
| Hospital sites | Hospitals on ~25–30 allowed sites | Each site shows tags: population nearby, land cost, road access, staff pool | Fixed site list; build cost |
| Wards | Beds per ward: A&E, general, ICU, maternity | Each ward is a bucket (beds, staff, length of stay). Above ~90% full things slow; when full, patients spill over (ICU to general to A&E) | Beds need staff |
| Ambulances | Stations and fleet size | Response time drives survival for urgent cases | Running cost; crews from staff pool |
| Staff pool | Wage budget split across doctors, nurses, paramedics, GPs | Staffs every other part | Only existing staff; extra via premium agency or international hires; training adds staff from about year 5 |
| GP practices | Practices across areas | Handle part of the demand that would otherwise go to A&E | Only a share of A&E visits are GP-treatable; GPs are scarce |
| Pharmacy First | One policy switch | Takes minor illness off GPs | Small effect |
| Community mental health | Teams across areas | Fewer people in crisis waiting in A&E | Staff and cost |
| Social care | Care home places, home care packages | Lets well patients leave; without it they block beds | Cost; staff |
| Planned surgery | Theatre time, surgical beds | Waiting list grows when emergencies take beds | Competes with A&E |

Map: NI split into roughly 50–80 zones with population and age mix, plus a zone-to-site travel-time table.

## Northern Ireland specifics

- **Small hospitals have real consequences.** Size is a free choice, but outcomes for complex cases (stroke, heart attack, trauma, ICU) drop at low case volumes, scaled to published volume–outcome evidence. The how-to-play notes explain that NI has too many small hospitals (Bengoa review, 2016).
- **Ambulance handover delays.** When A&E is full, crews wait outside before taking the next call.
- **One health and social care budget.** Spending on care packages competes directly with hospitals.
- **Mental health uses real NI data.** Demand reflects NI's higher need than the rest of the UK.

Later ideas, not this build: Stormont collapse as an event or mini-game, staff leaving, cross-border flows.

## Build layers

1. **Layer 0: Foundation.** Headless engine, event log, data bank, seeded randomness.
   Check: a 10-year run with a hard-coded test system finishes in seconds and outputs a readable log.
2. **Layer 1: Core.** NI map, allowed sites with tags, hospitals with ward buckets and spillover, ambulances and travel time, small-hospital volume effects, ambulance handover delays, build budget, basic replay, four-grade score.
   Check: the replay shows where and when A&E first overflowed, and why.
3. **Layer 2: Staff and GPs.** Staff pool, recruitment premiums, training pipeline, GPs absorbing part of A&E demand.
   Check: building zero GPs visibly swamps A&E, and spamming GPs hits the staff limit.
4. Layer 3: Social care (delayed discharge blocks beds).
5. Layer 4: Planned surgery waiting list.
6. Layer 5: Mental health and Pharmacy First.
7. Layer 6: Events and report card.
8. Layer 7: Disease mode (COVID-19 in NI, Black Death, a mosquito-borne virus reaching Ireland).
9. Layer 8: Mini mode (3–5 minutes), then the visual redesign.

## Replay and report card (Layer 6, design now so the log supports it)

- Wards glow amber then red as they fill; queues pile up at the bottleneck. The replay slows or flashes at key moments.
- Report card: four grades, an overall rank, then a "well done... however" line built from the best stat and worst failure in the log, using a bank of 30–40 playful templates.
- Legacy line rates the system left behind at year 10.

## Finish line (added 1 Dec 2026)

v1 is done when Layers 0-7 pass their checks, a full 10-year run ends in a report card, and a verification run on estimates and sources is clean.

Layer 8 (mini/daily mode and visual redesign), Stormont, staff leaving and specialist add-ons are v1.1. Do not build beyond Layer 7.

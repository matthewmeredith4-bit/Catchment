# Catchment v1 core

Headless engine first; the replay only reads the engine's event log.

```
node v1/run.js v1/systems/test.json     # run a system, write v1/out/test.jsonl
node v1/run.js v1/systems/ni_today.json # NI's real network (what the grades are measured against)
node v1/checks/layer0.js                # checks, one per layer (layers 1 to 5 also drive the page; need Playwright)
node v1/build.js                        # rebuild v1/index.html, the playable placeholder page
```

## The event log
One JSON object per line. `d` is the day (0 = 1 January of year 1) and `t` the event type.

| `t` | Meaning | Fields |
| --- | --- | --- |
| `meta` | First line: the system, seed and nodes | |
| `grp` | A patient group arrives. Urgent streams (intensive care, stroke, heart attack, trauma, cardiac arrest) get a line a day; routine streams (A&E visits, emergency admissions, births, planned stays) one line a week per zone, stream and destination, dated on the week's last day | `z` zone, `s` stream, `n` patients, `to` node, `min` travel minutes; `days` (routine only) days covered |
| `volume` | Start of run: expected yearly complex cases at a hospital (drives the small-hospital effect) | `at`, `stroke`, `stemi`, `trauma`, `icu` |
| `ward` | End-of-day state of a hospital | `at`; `ed` [patients, room to see, waiting for a bed, overflow]; `g` [occupied, staffed, held by patients waiting for care]; `i`, `m` [occupied, staffed] for intensive care, maternity; `long` waits over 12 hours; `lost` share of ambulance time lost to handover; `amb` [ambulances waiting outside on average, mean handover minutes]; `hot` patients in escalation beds (over 100%); `mh` people in crisis waiting for a psychiatric bed; `s` [occupied, staffed] planned-surgery beds; `list` [stays, day cases] waiting here; `ops` [planned stays done, day cases done, stays cancelled for no bed] |
| `spill` | A ward was full and patients spilled over | `at`, `from`, `to`, `n` |
| `transfer` | Patients moved to another hospital to find a bed | `from`, `to`, `n` |
| `overflow` | A&E could not see everyone (or maternity had no bed) | `at`, `ward`, `n`, `why` (beds, staff, gp, demand, backlog) and the numbers behind it |
| `left` | Walk-in patients who gave up after a day | `at`, `n` |
| `postponed` | Planned stays put off because beds were full | `at`, `n` |
| `death` | Deaths: by stream (`s`), or `why` for long waits | `at` or `z`, `n`, `min` minutes to treatment |
| `gp` | Daily GP snapshot | `seen`, `unmet` appointments, `to_ae` people who went to A&E instead |
| `staff` | Start of each year, per staff group | `group`, `need`, `funded`, `existing`, `trained`, `international`, `agency`, `have`, `fill` |
| `amb` | Daily ambulance snapshot | `jobs`, `busy` fleet utilisation, `resp1` and `resp2` mean Category 1 and 2 response minutes, `lost_hours`, `lost_share` of NI's ambulance capacity held outside A&E, `waiting` ambulances held on average |
| `list` | Daily: the planned-surgery waiting list, NI-wide | `n` people waiting, `stays_done`, `day_cases_done`, `cancelled_for_beds` |
| `mh` | Daily: mental health | `beds` [occupied, total] NI mental health beds, `waiting_in_ae` people in crisis waiting in A&E for one, `coverage` share of people in crisis a crisis team reaches |
| `care` | Start of each year: social care | `places`, `packages` provided; `need_places`, `need_packages`; `wait_multiplier` how much longer patients wait for care than today; `cost_m`; `without_place`, `without_package` people going without; `extra_ae_visits_by_over_65s` (share), `extra_admissions_a_year`, `extra_deaths_a_year` (estimates of what follows) |
| `first` | The first time something happens (the replay stops at the first A&E overflow) | `what`, `at`, and the overflow numbers |
| `end` | Last line: totals behind the four grades | `summary` |

Firsts logged so far: `escalation_money_out` (the running budget has nothing left for escalation beds this year), `ae_overflow`, `beds_full`, `icu_full`, `crews_waiting`, `gp_swamped`, `staff_short`, `care_short`, `running_hot`, `ops_cancelled`, `mh_waiting`.

`death` lines carry `s` (a stream) or `why`: a long wait for a bed, admitted to a hospital running over 100%, or needed care and went without.

An `overflow` at A&E also carries `beds_waiting_for_care`: how many of the hospital's general beds were held by patients well enough to leave but waiting for a care home place or home care.

## A system file
`nodes` lists the parts: `hospital` (`site`, `wards`: `ed`, `general`, `icu`, `maternity`, `surgical` (ring-fenced planned-surgery beds), `theatres`; optional `real`: the real hospitals it stands for, and `feeds`: step-down units whose admissions start at its A&E, both bank ids from `engine/figmap.js`, which give it its own admission rate, stay, planned work and delayed discharges; without them it gets the NI average), `ambulance_station` (`zone`, `vehicles`), `gp_practice` (`zone`, `gps`), `mh_team` (`zone`, `teams`: community mental health crisis teams). `policies` is optional: `pharmacy_first` true or false (default false). `sensitivity` is optional: `unmet_care` `uk`, `middle` (default) or `us`: which end of the evidence range is used for what going without care does to admissions and deaths. `social_care` is optional: `care_home_places`, `home_care_packages` (default NI today's). `staff` is optional: `funded` posts per group, `agency` true or false, `international` and `training` numbers a year per group. See `systems/ni_today.json`.

## Adding a part of the system
One new file in `engine/nodes/` calling `C.registerNode(type, {...})`, its name added to `engine/index.js`, its numbers added to `bank/figures.csv` and wired in `engine/figmap.js`.

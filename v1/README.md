# Catchment v1 core

Headless engine first; the replay only reads the engine's event log.

```
node v1/run.js v1/systems/test.json     # run a system, write v1/out/test.jsonl
node v1/run.js v1/systems/ni_today.json # NI's real network (what the grades are measured against)
node v1/checks/layer0.js                # checks, one per layer (layer 1 and 2 also drive the page; need Playwright)
node v1/build.js                        # rebuild v1/index.html, the playable placeholder page
```

## The event log
One JSON object per line. `d` is the day (0 = 1 January of year 1) and `t` the event type.

| `t` | Meaning | Fields |
| --- | --- | --- |
| `meta` | First line: the system, seed and nodes | |
| `grp` | A patient group arrives. Urgent streams (intensive care, stroke, heart attack, trauma, cardiac arrest) get a line a day; routine streams (A&E visits, emergency admissions, births, planned stays) one line a week per zone, stream and destination, dated on the week's last day | `z` zone, `s` stream, `n` patients, `to` node, `min` travel minutes; `days` (routine only) days covered |
| `volume` | Start of run: expected yearly complex cases at a hospital (drives the small-hospital effect) | `at`, `stroke`, `stemi`, `trauma`, `icu` |
| `ward` | End-of-day state of a hospital | `at`; `ed` [patients, room to see, waiting for a bed, overflow]; `g`, `i`, `m` [occupied, staffed] for general, intensive care, maternity; `long` waits over 12 hours; `lost` share of ambulance time lost to handover |
| `spill` | A ward was full and patients spilled over | `at`, `from`, `to`, `n` |
| `transfer` | Patients moved to another hospital to find a bed | `from`, `to`, `n` |
| `overflow` | A&E could not see everyone (or maternity had no bed) | `at`, `ward`, `n`, `why` (beds, staff, gp, demand, backlog) and the numbers behind it |
| `left` | Walk-in patients who gave up after a day | `at`, `n` |
| `postponed` | Planned stays put off because beds were full | `at`, `n` |
| `death` | Deaths: by stream (`s`), or `why` for long waits | `at` or `z`, `n`, `min` minutes to treatment |
| `gp` | Daily GP snapshot | `seen`, `unmet` appointments, `to_ae` people who went to A&E instead |
| `staff` | Start of each year, per staff group | `group`, `need`, `funded`, `existing`, `trained`, `international`, `agency`, `have`, `fill` |
| `amb` | Daily ambulance snapshot | `jobs`, `busy`, `resp` mean response minutes, `lost_hours` |
| `first` | The first time something happens (the replay stops at the first A&E overflow) | `what`, `at`, and the overflow numbers |
| `end` | Last line: totals behind the four grades | `summary` |

Firsts logged so far: `ae_overflow`, `beds_full`, `icu_full`, `crews_waiting`, `gp_swamped`, `staff_short`.

## A system file
`nodes` lists the parts: `hospital` (`site`, `wards`: `ed`, `general`, `icu`, `maternity`), `ambulance_station` (`zone`, `vehicles`), `gp_practice` (`zone`, `gps`). `staff` is optional: `funded` posts per group, `agency` true or false, `international` and `training` numbers a year per group. See `systems/ni_today.json`.

## Adding a part of the system
One new file in `engine/nodes/` calling `C.registerNode(type, {...})`, its name added to `engine/index.js`, its numbers added to `bank/figures.csv` and wired in `engine/figmap.js`.

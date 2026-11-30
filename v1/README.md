# Catchment v1 core

Headless engine first; the replay only reads the engine's event log.

```
node v1/run.js v1/systems/test.json     # run a system, write v1/out/test.jsonl
node v1/checks/layer0.js                # Layer 0 check
```

## The event log
One JSON object per line. `d` is the day (0 = 1 January of year 1) and `t` the event type.

| `t` | Meaning | Fields |
| --- | --- | --- |
| `meta` | First line: the system, seed and nodes | |
| `grp` | A patient group arrives | `z` zone, `s` stream, `n` patients, `to` node, `min` travel minutes |
| `ward` | End-of-day state of a ward or hospital | `at`, occupancy and beds |
| `overflow` | Patients a node could not take that day | `at`, `n`, `why` |
| `first` | The first time something happens (the replay jumps here) | `what`, `at` |
| `end` | Last line: totals for the score | `summary` |

More event types are listed here as layers add them.

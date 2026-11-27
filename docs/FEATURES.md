# Catchment feature plan

Every feature Matt is planning or considering for Catchment, in one place. Matt decides what gets built and when. Claude Code only builds an item from this list when Matt asks for it by name, then moves it to the build order in `CLAUDE.md`.

**Status:** **Done** = built · **Building** = in the current build order in `CLAUDE.md` · **Partly in** = a simple version already exists in the game · **Idea** = being considered, not decided · **Later** = decided, but for after the core loop works.

**Bank rules:** the rule ids from `bank/rules.csv` a feature would rest on. Anything new must follow the golden rules: evidence from the bank, modest effects for weak evidence, politically neutral.

---

## 1. Core loop fixes: Done (27 Nov 2026)
From Matt's 27 Nov 2026 playtest. All nine built; details in `NOTES.md`.

| # | Feature | Summary |
| --- | --- | --- |
| 1 | Free planning phase | Move, resize and remove anything with a full refund until Start |
| 2 | Two budgets | One-off build pot (roughly NI's estate rebuild cost) plus a yearly running budget from NI's real spend; leftover becomes a small capital fund |
| 3 | Budget that bites | Overspend becomes debt with interest; below a floor the Department steps in and the run ends |
| 4 | Bed slider | About 50 to 800+ beds, live cost and coverage |
| 5 | Default units by size | What a hospital includes, shown up front; specialist units as explained upgrades with minimum sizes |
| 6 | Accessible placement | Only towns on or near main roads; valid spots light up |
| 7 | Guided first turn | Place, resize, add a unit, Start; tools explain themselves on first use |
| 8 | Rule bounds | Enforce each rule's min/max effect from the bank |
| 9 | Reform mode, first version | Real 2015/16 network, scored against what actually happened |

---

## 1b. Departments, Mini Metro style: Done (v4, 27 Nov 2026)
Built in v4 with the legibility brief (`docs/briefs/2026-11-27-legibility.md`): shapes and colours per patient type, patients travel to the hospital that treats them (trails for diversions, red when late, stuck when no unit exists), independent departments shown above each hospital, a tappable top strip against NI's real hospitals, nudges naming the worst type and district. Community care stays a service, not a patient type. Details in `NOTES.md`.

Matt found specialist units confusing and not intuitive: you only learn that stroke patients are going untreated by tapping around. The fix is to make each kind of patient visible on the map, Mini Metro style, and build hospitals out of departments.

**Patients by department.** A few broad departments, not every specialty. Each has its own shape and colour, used for the patient dots, the department icon on a hospital and the tray. Dots travel from towns to a hospital with that department. A dot that can't reach one in time turns red and pulses at its town, so you can *see* where strokes, for example, are going untreated.

| Department | Patients (dot shape) | What it treats | Already in the model |
| --- | --- | --- | --- |
| Emergency (A&E + beds) | circle | everyday emergencies, admissions | yes: R13, R14, R15 |
| Stroke | triangle | strokes, in time within 60 min | yes: R02, R07 |
| Heart | square | major heart attacks, in time within 90 min | yes: R04, R08 |
| Major trauma | diamond | severe injuries | yes: R05 |
| Planned surgery | bar | waiting-list operations | yes: R16, R30 (hubs) |
| Community care | house | people waiting to leave hospital | yes: R15, R24 |
| Later: maternity, ICU | — | — | needs evidence in the bank first |

**Where patients are and where they go (Matt's priority).** It must be obvious at a glance where each type of patient lives and which hospital they end up at. When a patient has to go past their nearest hospital to reach one with the right department (e.g. a stroke patient in Enniskillen sent to Altnagelvin), their dot visibly travels the longer route and the extra distance shows as a thin trail, so diverted patients stand out from those treated locally. Tapping a department highlights all its patients and the towns they come from.

**Hospitals built from departments.** A hospital is a site plus the departments you add to it, each one a click (e.g. a ring of small department icons round the hospital). Every department shows its caseload and whether it meets its minimum size, so the "many small hospitals" problem is visible on the map, not buried in a card. This replaces today's fixed order (stroke, then heart, then trauma).

**Nudges.** One-line prompts when a department is the main problem, e.g. "Strokes in the west aren't reaching a unit in time", tied to the red dots.

**Rules it rests on:** existing R02, R04, R05, R07, R08, R13–R16, R30; no new evidence needed for the first six departments. Needs a model change so each department can be added independently (today the units stack in a fixed order).

---

## 2. Higher-level features: Idea
Suggested on 27 Nov 2026 to add depth through real NI constraints rather than more buttons. Matt wants these in a **higher level of the game** (a harder tier), not the starting level.

### Biggest gains
| Feature | What it adds | Status today | Bank rules |
| --- | --- | --- | --- |
| **Workforce as the real limit** | Beds need staff. Understaffed sites keep beds closed or pay agency rates, and training takes years, so recruiting is a long-term lever. Spreading staff across too many sites leaves every site understaffed, which is an honest brake on hospital spam. | Partly in: consultant rota fill, nurse pool, agency premium | R11, R12, R25, R26, R27 |
| **Minimum safe volumes** | Specialist units (stroke, heart, trauma) only work well above a minimum caseload, so many small units give worse outcomes. Makes "too many small hospitals" something the player feels. | Partly in: stroke speed, heart centre and trauma centre volume thresholds | R05, R07, R08, R09 |
| **Delayed discharge and social care** | Patients fit to leave block beds when no care package is ready. Investing in home and care home capacity frees hospital beds: cheap and non-obvious. | Partly in: community care service frees blocked beds | R15, R23, R24 |
| **Visible pressure on the map** | Patient dots flowing to hospitals, ambulances queuing outside A&E when handovers back up, drive-time catchment shading round each hospital. Motion explains instead of text. | Partly in: demand dots; no ambulance queues or catchment shading yet | R01, R20, R21, R22 |
| **Guided first minute** | Place one hospital, watch its catchment fill, see one number change, then go free. | Done (fix 7) | — |

### Makes it distinctly NI
| Feature | What it adds | Status today | Bank rules |
| --- | --- | --- | --- |
| **Ageing population over the 10 years** | NISRA projections, so a system that works in year 1 creaks by year 8 | Partly in: demand grows by age band to 2036 | R28 |
| **Primary and urgent care levers** | GP capacity, minor injury units and urgent care centres take pressure off A&E | Partly in: urgent care units and GP access | R16a, R17 |
| **Elective hubs** | Protect planned surgery from emergency pressure; ties to waiting lists and NI's day procedure centres | Partly in: planned care hubs | R16, R30 |
| **Cross-border services** | e.g. Altnagelvin treating Donegal patients; a "did you know" moment | Partly in: cross-border heart care event | — |
| **Local opposition to closures** | Closing a local hospital costs money or delay, not a political meter. Shows why reform is hard while staying neutral | Idea | needs new evidence and a rule |

### End-of-game payoff
| Feature | What it adds | Status today |
| --- | --- | --- |
| **Report card** | Your system compared with what actually happened in NI; Reform mode especially needs it | Idea (Reform needs it) |
| **Tappable numbers and Sources sheet** | Every number shows its value, source and grade | Done |

---

## 3. Later: decided, after the core loop
| Feature | Notes |
| --- | --- |
| **Reform mode, full version** | v1 is done (real 2015/16 network, Executive gaps, scored against leaving it alone). Full version: replay more real events from the bank, real budgets, and fix the 12-hour-wait back-test |
| **Difficulty tiers** | Each tier adds infrastructure and levers; the higher-level features in section 2 live here |
| **Historical scenarios** | e.g. the Black Death. Avoid recent, politically awkward events such as COVID |
| **Sandbox mode** | Free play with no score |
| **Competitive scoring** | For uni students and young people. Cheap first step: shareable seeds, so everyone plays the same 10 years and compares scores, before any leaderboard |
| **Daily challenge** | A daily ~5-minute puzzle, Wordle / LinkedIn games style |
| **More visual themes** | Mini Metro brights, data journalism, cosy toy model. Never the dark night-time heat-map look |
| **Test squad** | Matt's 27 Nov idea, scaled down. Run in this order and stop when the answer is clear: (1) **exploit bot**, scripted strategies (spam hospitals, max overspend, do nothing, one giant, even spread) many times across versions, to check lazy play scores worse than thoughtful play; (2) **design critic**, one pass scoring meaningful trade-offs, feedback after each action, rising pressure, mastery and replay, naming the weakest; (3) **bug hunter** in a headless browser (edge cases, moving/removing, zero budget, phone sizes); (4) **accuracy auditor** (figures against the bank and grades, levers in the evidence's direction, Reform back-test); (5) **first-minute tester** (a fresh agent's first 60 seconds); (6) **aesthetics check** against the visual standard. AI testers can't judge fun; Matt stays the judge |
| **Proper playtests** | Real or persona playtests once the core loop is stable (dropped for now; Matt playtests himself) |

---

## 4. Model improvements: Idea
| Improvement | Notes | Bank rules |
| --- | --- | --- |
| Time-benefit curves for stroke and heart attack | Replace the 60/90-minute in-time thresholds with the bank's curves. More accurate, harder to explain on screen | R02, R03, R04 |
| Deprivation and GP continuity | Switch R18 and R19 on once the missing NI figures are in the bank | R18, R19 |
| Urgent care capture | Keep the bank's 0.5 or revisit (was 0.7 in v2) | R16a |
| Better 12-hour-wait rule | The occupancy rule can't explain 2016–2025 12-hour waits: Reform v1 starts at ~18% vs a real 1% | R13 |
| `admit_share` | Find a bank figure for the share of 12-hour waiters who are admitted | R14 |
| ICU and maternity units | Add as specialist units once the bank has evidence for what they change | needs new rules |
| Placement by travel time | Score sites on road travel time instead of the current town-only placement | R01 |

---

*To add an idea: tell Claude (in chat or Claude Code) and it goes in the right section here. To build one: ask for it by name, and it moves into the build order in `CLAUDE.md`.*

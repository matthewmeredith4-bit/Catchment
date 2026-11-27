# Catchment — next build run brief

**Goal of this run:** make the game *legible*. A player should always be able to see what's wrong, where it is, whether it's getting worse, and whether they're winning. Fix this before adding depth or running playtesters.

Follow the health-game-standards rules (Ordnance Survey paper-map style, minimal chrome, defensible data from the single data bank, British English).

---

## 1. Patient types you can see and tell apart (top priority)

The problem: right now it reads like Mini Metro with one destination. You can't see that stroke, cardiac and other patients exist, where they come from, or whether your system can handle them.

- **A few broad patient types, each with its own shape and colour.** For example: Emergency (circle), Stroke (triangle), Cardiac (square), Maternity (diamond), Planned/Elective (pill). Use 4–5 at most. Pick the final set from the data bank.
- **Patients appear at towns as their shape.** You see a little stroke triangle pop up in Enniskillen, not an anonymous dot.
- **Hospitals show which shapes they accept.** A hospital icon displays the department shapes it has, so you can tell at a glance that one takes circles and triangles while another only takes circles.
- **Patients visibly travel to the nearest hospital that can treat them.** If the nearest one can't treat them, draw the longer journey to the one that can. Long journeys should be obvious on the map and cost outcome points for time-critical types (stroke, cardiac).
- **Unmet demand piles up visibly.** Shapes queue at the town or hospital when nobody can take them, like overcrowded Mini Metro stations, with a countdown ring for time-critical types.
- **Introduce types gradually.** Start with Emergency only. Add Stroke after a short time with a one-line prompt, e.g. "Stroke patients now arriving — they need a stroke unit within 60 min", then the others. Each new type should create a decision.
- **Demand per type in the top strip.** Each shape gets a small health bar (green/amber/red) showing how well that patient type is being handled across the whole system.

## 2. "Am I winning?" feedback

- **One headline score.** For example, % of patients treated in time. Show it large in the slim top bar.
- **Per-type health strip** next to it (see above). This is the stat board, kept minimal. Don't build a dashboard panel.
- **Hospital pressure rings.** A ring around each hospital fills and changes colour against a *safe* level, not just "full": amber at ~85% occupancy, red when queuing or diverting. Being near full should only look bad when it actually causes harm.
- **Clear win condition.** For example, survive 10 years with the headline score above a target, with a 1–3 star result and a short end-of-run summary of what went well and what failed.

## 3. Setup phase that tells you if you're doing the right thing

- Shade the map by travel time to care for each patient type, toggleable by tapping a shape in the top bar.
- Show a live "people not covered" count per type.
- Hovering a placement shows a preview: what it would fix, what it costs to build, and what it costs each year to run.
- Placed hospitals and units can be moved or removed freely before pressing Start.

## 4. Make choices cost something (from Matt's playtest notes)

- **Separate budgets.** Have a one-off build budget, roughly what the system costs to build, and a separate yearly running budget. Overspending must hurt: no building beyond the budget, or a clear penalty.
- **Stop hospital spam.** Running costs, staffing and minimum volumes per unit should make many small hospitals a bad strategy, as the evidence suggests.
- **Placement only on accessible locations**, such as near towns or roads. No hospitals in fields or the sea.
- **Hospital sizing by bed count in smaller steps.** Show cost and coverage for each size. Each size has default departments, and specialist departments are explained upgrades with minimum sizes.
- **Hospital info on tap, not buried.** What it includes, what each department adds, and its cost.

## 5. Also in this run

- Start **Reform mode**: a 2015/16 starting system, scored against what actually happened. Keep it simple and use the same legibility features.
- Push the latest version to the `catchment` GitHub repo.

## Done when

- A first-time player can say within 30 seconds what the goal is and what a triangle patient needs.
- At any moment, a screenshot shows which patient type is struggling and where.
- These strategies all score clearly worse than a sensible build, confirmed with simple scripted runs: spam hospitals, max overspend, do nothing.
- No console errors, and it works in mobile portrait and on desktop.

## After this run (not now)

Run the small test squad: exploit bot plus design critic first, then bug hunter, accuracy auditor, first-minute tester and aesthetics check if needed.

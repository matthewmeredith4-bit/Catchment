# Brief: five rough prototypes of Catchment's core (30 Nov 2026)

Matt asked for this on 29 Nov 2026. Five scheduled runs build one prototype each, on the `prototypes` branch. Matt will play each for about 10 minutes and pick the core the real game is built on. **These are throwaway tests of the fundamentals, not the game.**

## Why
Matt isn't yet convinced by Catchment's fundamentals. The full redesign (four modes, layers, Blueprint) lives in the Claude doc "Catchment redesign: fundamentals, modes and development plan", Fundamentals tab. Before building any of it, we test five different cores side by side. The agreed structure is that the game unlocks in layers: 1 the network, 2 the doors, 3 the pipeline, 4 real NI. Each prototype only needs to show its own core idea.

## Rules for every prototype
- **One self-contained page:** `prototypes/<slug>/index.html`, plain HTML/CSS/JS, with no build step and no external libraries or fonts loaded from the web.
- **Plain shapes only, no art.** Use the paper-map palette loosely, and don't spend time on looks. Shapes carry meaning (● emergency, ▲ stroke, ⌂ waiting to go home), not just colour.
- **Playable in 30 seconds:** one line at the top says the goal; the first action is obvious; a single hint appears when the first problem appears.
- **About 10 minutes of play,** with a clear end: win, lose, or time up. The end screen shows the score and **one sentence on why** things went wrong or right.
- **Numbers:** use real NI figures from `bank/figures.csv` where they're easy to find (population by town, ED attendances, stroke admissions, delayed discharges, rota minimums). Otherwise use rough placeholders, and list every placeholder in the prototype's notes. Exact accuracy doesn't matter here; the relative sizes should be sensible.
- **Map:** where a map is used, reuse town positions and the outline from `src/geo.json` if that's quick; a simplified outline is fine.
- **Don't touch** `src/`, the root `index.html`, `bank/` or the main game. Read-only use of `bank/` and `src/geo.json` is fine.
- **Notes:** add `prototypes/<slug>/NOTES.md`: what it tests, the rules in plain English, every number used and where it came from, known problems, and how to play in three lines.
- **Test:** open the page in a headless browser if Playwright is available. Check there are no console errors and take one desktop and one phone-portrait screenshot, then look at them. If Playwright isn't available, at least check the page parses and runs in Node with a minimal DOM stub, or say so in the notes.
- **British English** throughout.

## The four prototypes

### 1. `network`: the network map (layer 1)
NI map with towns producing patients. Place **basic hospitals** (labelled "Basic hospital: A&E and beds", with empty add-on slots); drag a **stroke unit** add-on onto a hospital, with a preview before letting go ("Strokes treated in time: 0% → 70%"). Staff teams are the only currency: a hospital costs 2 teams, a stroke unit 1, a bed block 1. ● emergencies start at once; ▲ strokes arrive after about 2 minutes, piling up red at towns with nowhere to go, with a hint. Each add-on has a caseload ring; a second stroke unit nearby splits the patients and both rings stay half empty. A hospital over capacity queues patients at its door and fills a crisis arc; a full arc ends the run. Score: patients treated in time. One new staff team arrives every year (about a minute), and demand grows.

### 2. `doors`: three doors on the map (layers 1 and 2)
Same map as `network`, but each hospital visibly shows three parts: **front door** (arrivals), **beds**, **back door** (discharge). ⌂ patients who are well enough to leave need a **home care** place to go home. Pieces: basic hospital, bed block, **GP/clinic** (diverts some ● away from the front door), **home care team** (clears ⌂ from the back door in its area). Two currencies: staff teams, and yearly running money. The key moment to make obvious: a jammed back door fills the beds, which makes the front door queue. The game should point at the real cause ("Antrim's back door is blocked: 12 patients waiting for home care"). Losing: crisis arc as above.

### 3. `pipeline`: no map, just the flow
The whole of NI drawn as one flow: **Home → GP → ED → Ward → Home care / care home → Home**, plus a planned-care waiting list feeding into the ward. Patients flow as dots. Each stage has a capacity you can widen by spending money or staff; widening the wrong stage just moves the queue. Show queues building visibly in front of the bottleneck. Seasonal winter surges. Score: how long you keep the ED queue and the waiting list from growing out of control. This tests whether flow alone (without geography) is the clearest teacher.

### 4. `two-clocks`: turn-based years, firefight or reform
Turn-based. Each turn is one year. You get a budget and split it across two kinds of card:
- **Today** cards: agency staff, overtime, extra winter beds, a waiting-list blitz. They work at once and vanish next year, and cost more for what they do.
- **Tomorrow** cards: train staff (they arrive in 3 to 5 years), home care workforce, GP teams, prevention, merging two small hospitals. Cheaper for what they do, permanent, but slow to pay off.

After you choose, the year plays out in about 20 seconds on a simple chart or map (ED waits, waiting list, delayed discharges, staff). Then the next year starts. Add one event per year (hard winter, budget freeze, strike), shown a year ahead. Run 10 years. Score: final state of the system compared with doing nothing. Show public trust as a simple meter that falls when you merge hospitals and rises when waits improve; if it hits zero, Tomorrow cards that close or merge sites are blocked. This tests whether the firefighting-versus-reform trade-off is the most compelling core.

### 5. `build-review`: plan, run, review (added 30 Nov, Matt's version 1 idea)
Realistic rather than arcade, on the NI map. **Plan phase:** with a build budget, place basic hospitals, add-ons (stroke unit at least), bed blocks and clinics; nothing runs until you press Start. **Run:** one or two years play out at speed (about 20 to 30 seconds), with patients flowing and queues visible. **Review:** the game pauses on a short, clear statement: this period's budget, the running costs of what you built, and how the system performed (patients treated in time, ED queues, delayed discharges). Then it offers a handful of options to pick from or adjust: change staff levels at a hospital, add or remove a service, merge two small hospitals, add home care, or put money into quick fixes (Today) or slow reforms (Tomorrow). Then the next period runs. About 10 years in total. Running costs must matter: building more than you can afford to run should hurt at the first review. Score: system performance at the end compared with NI's real network left alone (a rough comparison is fine). This tests whether a calmer plan-and-review rhythm beats real-time play.

## Delivery for each run
1. Work on the `prototypes` branch (create it from `main` if it doesn't exist; otherwise pull it first). Before pushing, `git pull --rebase origin prototypes` so the four runs don't clash.
2. Commit small, clear commits and push.
3. If an artifact publishing tool is available, publish the page as a private Claude artifact titled "Catchment prototype N: <name>", so Matt can play it on his phone.
4. Finish with a short report: what was built, the artifact link, how to play in three lines, the main known problems, and the one thing Matt should notice when he plays it.

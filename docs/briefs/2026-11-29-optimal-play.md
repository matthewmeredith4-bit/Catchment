# Brief: optimal-play and evidence-check run (29 Nov 2026)

Matt's brief, as given (formatting tidied). Results: `docs/optimal-play-report.md`.

## Goal of this run
Work out how to play the game as well as possible. I want three things from that:

1. Whether the game works: is there real strategy, or one dominant trick?
2. How to improve it: exploits, dead levers, balance problems.
3. Whether the best strategies match what the research says improves real health systems. If the game's best strategy is something the evidence says would harm patients, the model is wrong, not the player.

This run is for analysis. Don't change gameplay, visuals or data-bank figures. Write down any change you think is needed as a recommendation and I'll decide.

## Step 0: Check the repo
- Read the README, the data bank and the simulation code. Tell me if the latest playable version isn't in the repo. If it's missing, stop and ask me rather than rebuilding it.
- Write a short `ANALYSIS_NOTES.md` covering how the simulation step, scoring and random events work right now.

## Step 1: Headless simulation harness
- Split the simulation from the rendering so the game can run thousands of times in Node with no browser. The simulation must give exactly the same results as the browser game (write a test proving this on 3 fixed seeds).
- Make random events seedable.
- Add a command such as `npm run sim -- --strategy <name> --seeds 500` that prints the score and the per-area health readout.

## Step 2: Baseline strategies (scripted bots)
A simple bot for each, each over at least 500 seeds: do nothing / minimum legal build; random legal actions; spam (as many small hospitals as the budget allows; "I've already found this works too well"); centralise; dispersed; primary or community-first; greedy. Report the mean, spread and worst-case score for each.

## Step 3: Search for the high score
- Treat a full Rebuild plan as something to optimise (random-restart hill climbing or a genetic algorithm; a simple Monte Carlo rollout policy for events). No GPU, no machine-learning libraries.
- Score on a fixed set of seeds, then check on held-out seeds.
- Output: the best plan, its score distribution, a plain-English description, the theoretical ceiling, and how close human-style strategies get.
- Group the top 20 plans into 2 to 4 strategy types. If they're all one type, flag it as a dominant strategy.

## Step 4: Exploit and dead-lever audit
- List actions that improve the score in a way that wouldn't happen in reality.
- List levers the best plans never use or always max out.
- For each lever, estimate score gained per £1m and compare with the evidence.

## Step 5: Robustness to uncertain data
- Vary each C- or D-graded input across a plausible range (±30%, or the published interval). Re-run the best plan and the baselines.
- Report which assumptions change the winning strategy, as a ranked "research next" list.

## Step 6: Evidence check of the optimal strategy
Open every source and record the URL, the table or page used, and today's date. Grade A to D. Start with: Morris et al., BMJ 2014 (doi:10.1136/bmj.g4757) and Fulop et al., BMJ 2019 (doi:10.1136/bmj.l1); the NIHR travel-distance review (BMC Medicine 2020, doi:10.1186/s12916-020-01580-3); Lomas, Martin and Claxton, Value in Health 2019; the Bengoa report (2016) and Nuffield Trust, Change or Collapse (2019); Mesman et al., Health Policy 2015; Commonwealth Fund, Mirror, Mirror 2024. Mark each optimiser finding consistent, contradicted or no evidence, and point to the part of the model causing any contradiction. Be honest about what the model leaves out.

## Step 7: Deliverables
- Commit the harness, bots, optimiser and tests to a new branch `analysis/optimal-play`, then open a PR. Don't merge it.
- Write `docs/optimal-play-report.md` (verdict; high score and best plan; strategy-type table; exploits and dead levers; robustness; evidence-check table; recommended changes with evidence and expected effect; "research next"; up to 5 questions).
- Add a simple chart or two as PNG or SVG in `docs/`.

## Rules
- Don't edit accurate figures to make the game more fun or balanced.
- Keep it politically neutral.
- Keep compute modest; if a step would take more than about 20 minutes, scale it down and say what was cut.
- If stuck on something only Matt can decide, write the question in the report and carry on.

Last line of the message: "Make any other obvious improvement to the game to make it more well rounded and enjoyable."

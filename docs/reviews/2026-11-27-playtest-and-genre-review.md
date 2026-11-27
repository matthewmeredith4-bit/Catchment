# Catchment: playtest and genre review (27 Nov 2026)

Reviewed build: `main` at `c2136c4` (v4, legibility). Played in Google Chrome (Playwright) at desktop 1366×800 and iPhone 13 portrait, served from the repo with a local web server. No game code, bank data or model was changed. Screenshots are in `/home/claude/review-shots/` (not committed).

This review has three parts: what actually happened when I played (Part 1), what other games do well and what Catchment can borrow (Part 2), and 89 numbered suggestions (83 new, 6 endorsing items already in FEATURES.md) plus 15 bugs, with a Top 10 and a quick-wins list (Part 3). Ideas already in `docs/FEATURES.md` are referred to by name, not re-suggested.

---

## Summary in five lines

1. **v4 fixed the "what is a stroke patient?" problem.** Shapes, the strip and the NI comparison read well on desktop. The game is now legible during set-up.
2. **The first minute leads you into a bad run.** The guided start ends with one hospital and a pulsing Start button. Following it exactly gives a score of 35 against NI's 69.
3. **After Start there is almost nothing to do.** The ten years are about two minutes of watching plus nine cards. Only four of the ten events offer a choice, and all of them are in a pop-up rather than on the map.
4. **"Am I winning?" is still muddled by numbers that disagree.** The live score swings with the seasons, "NI 69" in the bar is not the "NI 54" you are scored against, and at the end the bar and the end card show different scores. A tie (54 v 54) earns no second star and gets no explanation.
5. **Reform has no winning move I could find.** The real 2020 reform (a major trauma centre at the Royal Victoria) is impossible, and every community or GP lever lowers the score.

---

## Part 1: playtest log

### How I played
Every run was played through the real interface (clicks and drags), not the model. Strategies were based on `src/trial.js`:

| Run | Mode | What I built | Set-up score (NI) | Final (NI 54) | Stars |
| --- | --- | --- | --- | --- | --- |
| Guided start, exactly as told | Rebuild T1 | 1 hospital, 500 beds, stroke unit | 35 (69) | ~34/yr, behind every year | 1 |
| Sensible: 5 hospitals + 6 urgent care | Rebuild T1 | Belfast 1,200 (all units), Derry 475, Craigavon 650, Ballymena 550, Enniskillen 275 | 78 (69) | **54** (tie) | 1 |
| Sensible plus: 5 big, 4 small, 4 urgent care | Rebuild T1 | as above plus Newry, Omagh, Coleraine, Downpatrick | 74 (69) | **59** | 2 |
| Spam, default size | Rebuild T1 | 11 × 300-bed hospitals (build budget ran out) | 56 | 46 | 1 |
| Spam, smallest | Rebuild T1 | 33 × 50-bed hospitals | 26 | 25 | 1 |
| One giant hospital | Rebuild T1 | Belfast 1,200 beds, all units | 40 | 36 | 1 |
| Three giants | Rebuild T1 | Belfast, Derry, Craigavon at 1,200 | 43 | 41 | 1 |
| Over budget | Rebuild T1 | 12 × 900-bed hospitals with all units | build budget stops it after 5 | 49 | 1 |
| Do nothing | Rebuild T1 | nothing | Start stays disabled, no message | n/a | n/a |
| Left alone | Reform | no changes (my tap on Belfast opened a hub, not the Royal) | 109 (as was 93) | +0.0 (76 v 76) | none |
| Reform, community-led | Reform | 3 community care, 2 GP access; tried a major trauma centre at the Royal | 102 | −1.7 (75 v 76) | none |

Console: one error on every desktop load, `Failed to load resource: 404`, which is the browser asking for `/favicon.ico`. No JavaScript errors. No horizontal overflow on the phone.

### The first 30 seconds (desktop)
- **0–5 s.** The intro card is clean and states the goal well: "get every kind of patient to the right hospital in time, and beat the score NI's real hospitals would get." The shape key is a nice touch. However, three equal-weight cards (Tier 1, Tier 2, Reform) make a first-timer choose a difficulty before they know what the game is. (`desk-01-open.png`)
- **5–15 s.** The map is attractive and calm: OS paper, Lough Neagh, A-roads, a dotted border. The hint says "Circles are emergency patients. Tap Emergency hospital below, then a circled town." **But there are no emergency patients on the map yet**, and the only circles are the town markers. So "circles" means two different things in one sentence. (`desk-02-tier1.png`, `desk-03-idle10s.png`: ten seconds of idling changes nothing.)
- **15–30 s.** Hovering Belfast shows a 60-minute ring and a preview: "score 1 → 25 · 0%→3% · 1,261,101 more people within an hour · build £248m". This is good, but the seven-digit number is noise. I knew the goal and my first action by about 20 seconds, which passes the 30-second test, but only because I read the toast carefully.

### The first minute
- Placing Belfast opens the hospital card. It reads: **"Beds 989% full, so 96% wait over 12 hours"** and **"Consultant rota 195% of the standard"**. These are probably correct for one 300-bed site serving 1.9 million people, but they look like bugs and they undermine trust at the moment you are deciding whether to believe the game. (`desk-guided-02-placed.png`)
- The ring turns red and every town fills with red marks. In the first minute **the whole map is red**, so red loses its meaning before it matters.
- Step 2 (slider) works. Step 3 (add a stroke unit) works, and the strip shows stroke going 0% → 54%. That moment of cause and effect is good.
- Step 4 reveals heart and trauma, says "aim for green, then press Start", and **pulses the Start button while the strip is entirely red** and £2.34bn of the build budget is unspent. A first-timer presses it. Year 1 then scores 34 against 69, and the nudge talks about *trauma in Belfast*, the one place that has a hospital. (`desk-guided-05-before-start.png`, `desk-guided-07-running15s.png`)
- On the phone, the hospital card covers about 60% of the screen, so you cannot see the ring the tutorial asks you to watch. The departments (which hold the "Add stroke unit" button) are below the fold. (`phone-guided-02-placed.png`)

### Mid-game: watching
- At 1×, a year takes about 13 seconds, so ten years is roughly 2 minutes plus 9 modal cards. Between cards there is **nothing I needed to do**. Building after Start costs the capital fund and takes 6–12 months, so I never wanted to.
- The live score swings with the seasons. On the phone a good network showed **91** in early summer, then the Year 1 card said **70**. The number you watch is not the number you are judged on.
- "Ahead of / Behind NI's real hospitals" flips on 1–2 point gaps (my sensible run went ahead, ahead, behind, ahead, behind, behind, behind, ahead, ahead). It feels random, not earned.
- **Every run's score falls year after year** (NI's par goes 69 → 66 → 64 → 42 → 58 → … → 46), because demand rises as the population ages. Nothing says so, so it feels like losing whatever you do.
- **Events are identical in every Rebuild run:** flu in year 1, a pandemic in year 4, No Executive in year 6. The seed is fixed (`20261127 + tier`). That is fair and good for a daily challenge, but replays are predictable.
- The year card is good on desktop (you · NI rows, one nudge). On the phone it is two screens long. (`phone-guided-07-running15s.png`)

### End screen
- Sensible run: **54 v 54, one star**. The card does not say whether that is a tie or a near miss. Meanwhile the top bar behind the card says **"45 · NI 44"** in green, which disagrees with the card. (`desk-sensible-c-end.png`)
- The score breakdown ("Avoidable deaths prevented × 0.35: 35%", "Value for money against today's network × 0.85") reads as jargon. Getting a value-for-money penalty for a network that exactly matches NI is confusing.
- "Badges still to win: … Survived the pandemic." A pandemic badge sits awkwardly with the golden rule about avoiding COVID-like scenarios. Matt should decide (see bug list).
- "What your map shows" is the best teaching on the screen ("You ran 5 emergency hospitals; Northern Ireland has 10. 95% of people lived within an hour"). It is at the very bottom, below the fold.
- **Would I replay?** On desktop, yes once, to chase the second star. The card does not say how far I was from it or what to try, and the identical events take away the surprise.

### Strategies: did decisions feel meaningful?
- **Good:** spam, a single giant and "one default" all lose clearly. The build budget is a real limit (a twelfth 900-bed hospital is refused). Adding a second trauma centre in Derry *lowered* trauma from 100% to 77%, because the volume was split. That is a great real lesson, but it happens silently.
- **Weak:** the best result came from running **£56m a year over budget** (59, two stars). The balanced version tied (54, one star). Debt never came near the Department's limit (10% ≈ £300m), so modest overspending is the dominant strategy, and nothing on screen shows debt building up.
- **Weak:** a large running-budget surplus ("£2.32bn left a year" with one hospital) looks like success. Nothing says that unspent money treats nobody.
- **Placement friction:** clicks a few pixels off a town are refused ("Services go in towns"), and the Belfast metro towns are very close together. When you try to add a hospital you can afford at 50 beds, it is refused because the check prices it at the default 300 beds.

### Reform
- The opening is the strongest "real NI" moment in the game: nine EDs, Daisy Hill's stroke unit and the 2016 hub sites. However, the **score of 109 and "as was 93"** use a different scale from Rebuild, and the "Spring 2016" hint stays on screen after Start. (`desk-reform-a-start.png`)
- In Belfast, four sites overlap, so **tapping Belfast opens a planned care hub**. The Royal can only be selected by tapping its exact pixel. Labels such as "Belfast", "Newr(y)" and "Craigavo(n)" are hidden under icons. (`desk-reform2-d-focus.png`)
- **The real reform cannot be made.** A major trauma centre needs 800 beds ("the smallest NI hospital running one today, Royal Victoria"), but the 2016 Royal has 665 beds and taking it to 800 needs £176m against a £136m fund. So the reform NI actually made in 2020 is blocked by a size rule taken from the Royal itself.
- Community care and GP access each *lower* the score (109 → 102 for five services). The bank says this is honest for this model, but the player is never told why, and with no other moves available Reform feels like "do nothing and tie".
- The Reform end card has no stars, no per-type rows and no map recap. It leads with the 12-hour back-test mismatch (40% v 21.6%), which mainly teaches distrust.

### Visual judgement against the standard in CLAUDE.md
- **Meets it:** paper palette, slim top bar, one tray, Barlow with tabular figures, simple geometric shapes, no dark heat map, no meter grid. The desktop set-up screen of a good network (`desk-sensible-a-setup.png`) is genuinely handsome.
- **Misses it:** the hint toast is a heavy near-black slab on a pale paper map. The phone map leaves the bottom quarter as empty sea while labels collide at the top. Red is overused in set-up. The hospital icon (black square with a white cross) reads as a first-aid clip-art icon rather than a map symbol. Nothing moves with any "juice" when you place something.

### Did I learn anything real about NI's health system?
Yes, more than in v3: strokes need a unit within 60 minutes, heart attacks need a centre within 90, trauma needs volume, and 10 EDs is more than a model would choose. The best lessons (volume splitting, the Executive gaps, the delayed-discharge beds, what NI actually did between 2016 and 2026) are buried in cards or not surfaced at all.

---

## Part 2: other games and what to borrow

Sources were checked where linked. Other descriptions come from well-known gameplay.

| Game | What it does exceptionally well | Transferable lesson for Catchment |
| --- | --- | --- |
| **Mini Metro** ([Wikipedia](https://en.wikipedia.org/wiki/Mini_Metro_(video_game))) | Passengers are shapes that need a station of the same shape. Overcrowding is the single, visible failure (a station holds about six; overcrowd too long and the run ends). A weekly upgrade gives you a new asset to place. Modes: Normal, Extreme (no changes), Endless, Creative. | Give the running years a **rhythm of small placements** (a yearly pick of one real lever), and one **visible, slow-building failure** the player can see coming on the map. "Extreme" maps neatly onto a one-shot daily challenge. |
| **Mini Motorways** ([Game Developer](https://gamedeveloper.com/audio/-i-mini-motorways-i-and-the-delicate-art-of-marrying-complexity-and-minimalism)) | Simple rules produce complex results. The devs want the rules "transparent to the player". Shape plus colour, with a colour-blind mode. Failure creeps in as capacity runs out. | Keep each rule one sentence and visible. Make pressure arrive **gradually and spatially** (one region reddening) rather than as a percentage. |
| **Islanders** ([Wikipedia](https://en.wikipedia.org/wiki/Islanders_(video_game))) | Shows the points a building would earn before you place it, with a visible scoring radius. A points gauge unlocks a choice of two new building packs. Placed buildings are permanent. | The placement preview already does this. Borrow the **choice of two packs at milestones** (choose two levers each year) and the **one gauge** that shows progress to the next star. |
| **Dorfromantik** | Quests on tiles ("make this forest 30 big") give extra tiles. The run ends calmly when you run out. Cosy, warm, very little text. | **Visible micro-goals on the map** ("get Fermanagh's strokes to a unit") that reward you. Calm failure that you can see coming. |
| **Townscaper** | No score, pure delight in placement. Every tap makes something lovely happen. | Placement **juice**: a hospital should "stamp" onto the paper with a satisfying settle, and patients should visibly re-route at once. |
| **Two Point Hospital** ([PC Gamer review](https://www.pcgamer.com/two-point-hospital-review/)) | Readable chaos: each problem has a funny, specific cause. Hospital ratings use plain words. Requests from staff give you small jobs. | Describe hospitals in **words** ("Coping", "Stretched", "Overwhelmed"). Give the player **small on-map requests** during the run. Warmth without frivolity. |
| **Theme Hospital** | Queues you can see, a pass/fail target per level, and a ratings report each year. | **Visible queues** at the door make "full" mean something. A small set of targets per level drives the scenario design. |
| **Project Hospital** | Clinical realism (departments, diagnosis paths) for a niche audience. | A warning: realism that is not surfaced becomes homework. Show only the realism the player can act on. |
| **Frostpunk** ([PC Gamer](https://www.pcgamer.com/frostpunk-developers-on-hope-misery-and-the-ultimately-terrifying-book-of-laws)) | Two society meters. The Book of Laws was changed so that players choose when to enact laws rather than having them forced by events. The game does not judge; it asks "Was the city worth it?" | Let the **player trigger** reforms (not just react to events). Keep the verdict-free ending: show the trade-off and let the player judge. Two compact readouts beat a dashboard. |
| **Plague Inc** ([CDC blog](https://blogs.cdc.gov/publichealthmatters/?p=5601)) | The CDC praised it for "a compelling world that engages the public on serious public health topics." A world map with spreading colour and a ticker of headlines. | A **headline ticker** of plain-English consequences makes the model feel alive. Lead with **lives**, not points. |
| **Rebel Inc** ([Wikipedia](https://en.wikipedia.org/wiki/Rebel_Inc._(video_game))) | Funding civic projects raises corruption and inflation, so the "good" action has a cost. Region-by-region control on a map. | Make the "good" levers have visible **counter-pressure** (e.g. more sites dilute staff), shown region by region. Already planned as "Workforce as the real limit". |
| **Democracy 4** ([Positech blog](https://www.positech.co.uk/cliffsblog/?p=5656)) | A web of policies with arrows showing cause and effect. Hover any item to see what drives it. | A **"why did this change?" tap** that draws arrows from causes (beds, care packages) to effects (12-hour waits), using the rule ids. |
| **Cities: Skylines / SimCity** | Info-view overlays (traffic, health coverage) you toggle on top of the city, and agent-level dots. | Catchment's strip tap is a good start. A **catchment overlay** (who goes where) is the most-wanted missing view. Already in FEATURES as "Visible pressure on the map". |
| **Factorio / shapez** | Flow is legible: you can see items queueing, and the production graphs show throughput against demand. | Show **flow against capacity** at a hospital (patients in v. beds) as moving shapes queueing at the door, not as a %. |
| **Into the Breach** ([Game Developer](https://gamedeveloper.com/game-platforms/road-to-the-igf-subset-games-i-into-the-breach-i-)) | Enemy attacks are telegraphed: "every death felt like your own fault", and "it's very clear how or why you failed". | **Telegraph next year's event** (a forecast) and **name the cause of every drop**. This is the single biggest fix for "am I winning?". |
| **Reigns** | Four meters, binary choices, and consequences that arrive later. Very fast, very legible. | Fast **two-option decisions** during the run work if each is one line with its effect previewed. Put them on the map, not in a modal. |
| **Papers, Please** | Rules teach through doing. Each day adds one new rule and the stakes are personal. | **Add one rule per year** (the v4 tutorial already does this for patient types; extend it to the run). |
| **Wordle** ([Game Developer](https://www.gamedeveloper.com/marketing/josh-wardle-reflects-on-the-the-unconventional-road-to-wordle-s-success)) | One puzzle a day, "three minutes of your time a day". The emoji grid "becomes a way in which you can share that story really easily." | **Daily seed + a shareable result line** (shapes and stars, no link clutter). Same puzzle for everyone makes the conversation. |
| **LinkedIn games / NYT games** ([Business Insider](https://businessinsider.nl/linkedin-wants-you-to-compete-against-your-coworkers-and-classmates-with-its-new-wordle-like-puzzle-games/)) | Short daily logic puzzles with streaks and comparison against colleagues or classmates. | **Class or cohort leaderboards** keyed to a shared seed. That fits Matt's student-competition goal without accounts. |
| **Railbound** | Hand-made tiny puzzles with very small piece budgets. Each level teaches one idea. | **Puzzle scenarios**: "Here is NI with 4 hospitals; you have one stroke unit. Turn the strip green." Ideal for a 5-minute daily and for teaching. |
| **Before We Leave** | A no-fail, gentle builder that still has goals. | A **Sandbox** that is calm but still shows the strip. Already planned as "Sandbox mode". |
| **Pandemic (board game)** | An outbreak track and a visible deck give foreseeable escalation. Co-op discussion. | An **escalation track** (demand growth from ageing) shown as a slow-rising marker in the year card. Co-op classroom play. |
| **HFMA NHS operating games** ([HFMA](https://hfma.org.uk/career-development/nhs-operating-games/integrated-health-and-social-care-game)) | Teams of four, each playing a body (acute trust, community, local authority…) to learn "how one organisation's decisions affect others". | A **classroom mode** with roles (hospitals, community care, money) on one map, using the same seed. A strong credibility link for NHS finance audiences. |
| **Budget Hero** ([Wilson Center](https://wilsoncenter.org/article/can-you-balance-the-federal-budget)) | Pick policy cards and see the long-term budget effect, with value badges for what you care about. | **Values-based badges** ("Closest to home", "Fewest deaths", "Fairest map") let players pursue different goals neutrally. |
| **IFS "How would you fund the NHS?"** ([IFS](https://ifs.org.uk/news/how-would-you-fund-nhs)) | A sober slider tool that makes trade-offs between taxes, borrowing and growth explicit. | A **"what it cost" receipt** at the end (taxpayer £ per life saved against NI) keeps the budget lesson neutral. |
| **Crusader Kings III event cards** | Events carry character and history, with options gated by your situation. | Event options should **depend on your map** (e.g. "Open winter beds at Antrim" only if Antrim is red). |

**The three games with the most useful lessons:** Into the Breach (telegraph and name the cause), Mini Metro (a rhythm of small choices plus one visible, slow failure) and Wordle (a daily seed and a shareable line).

---

## Part 3: suggestions

Columns: **Effort** S/M/L · **Impact** low/med/high · **Model?** "no" = UI only; "existing" = uses outputs or rules already in the bank; "**needs evidence**" = needs a new bank row or rule before it can go in.

### A. Onboarding and the first minute
| # | Problem (from playtest or Matt) | Idea | Inspired by | Effort | Impact | Model? |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | The guided start ends with one hospital and a pulsing Start; following it gives 35 v 69 | Add a step between 3 and 4: "Strokes in the west aren't reached. Place a second hospital there." Only pulse Start once no type is red | Mini Metro (first lines are a success) | S | high | no |
| A2 | "Circles are emergency patients", but no patients exist until you build | Spawn emergency circles at towns from the first second, with no hospital, so the problem is visible before the hint | Mini Metro | S | high | existing |
| A3 | Town markers and patients are both circles | Draw towns as small ink ticks or squares with labels; keep circles only for patients | Mini Motorways (houses v. cars) | S | med | no |
| A4 | The intro asks first-timers to pick a tier before they know the game | One big "Play" button (Tier 1); Tier 2, Reform and How to play go under "More ways to play" | Wordle (one thing to do) | S | med | no |
| A5 | No early "I'm good at this" moment | When a type first turns green, give a short celebration line plus a bar animation: "Strokes: ahead of NI" | Townscaper / Mini Motorways juice | S | med | no |
| A6 | The tutorial replays on every Play again | Remember that it was finished (localStorage) and offer "Show tips" in Help | Most mobile games | S | med | no |
| A7 | On the phone the card hides the ring and the Add buttons | Half-height bottom sheet that pans the map so the selected hospital sits above it; departments before the stats | Mini Motorways mobile | M | high | no |
| A8 | Hover preview includes "1,261,101 more people" | Round to "1.3m"; lead with the patient type that changes most | Islanders preview | S | low | no |
| A9 | Nothing explains why Start is disabled with no services | Hint: "Place at least one emergency hospital to start" | Standard UX | S | low | no |

### B. Legibility and feedback ("am I winning?")
| # | Problem | Idea | Inspired by | Effort | Impact | Model? |
| --- | --- | --- | --- | --- | --- | --- |
| B1 | "989% full", "Consultant rota 195%" look like bugs | Show over 150% as "far over capacity (about 10×)"; rota as words ("fully staffed / thin / gaps"); exact value on tap | Two Point Hospital plain words | S | high | no |
| B2 | The live score swings with the seasons (91 in summer, 70 on the card) | Show "this year so far" against NI's same-week figure, or a 52-week rolling value, so the live and card numbers agree | Mini Metro (a steady counter) | M | high | existing |
| B3 | "NI 69" in the bar is not the "NI 54" you're scored against; the end bar shows 45 v 44 while the card shows 54 v 54 | One running number: your 10-year average so far against NI's average so far, used in the bar, the cards and the end screen | Wordle (one number) | S | high | existing |
| B4 | A tie (54 v 54) shows one star with no explanation | One decimal at the end; say "level with NI: 0.3 short of ★★" | Islanders gauge | S | med | no |
| B5 | Ahead and behind flip on 1-point gaps | A "level" band (±1, alongside `ui_par_band`) and words: "level with NI" | — | S | med | no |
| B6 | The whole map is red before any decision matters | In set-up, show unserved towns in neutral ink; red only once the run starts or for types the player has been introduced to | Into the Breach (red = threat) | S | high | no |
| B7 | Score drops are never tied to a place | When a yearly score falls, pin the 1–2 biggest causes on the map ("Antrim beds 97% full: +1,800 12-hour waits") | Into the Breach | M | high | existing |
| B8 | Matt wants a per-part system health readout | Tap the score to get one sentence per part: Front door, Beds, Back door (care), Planned care, Staff, Money, each a word plus an arrow, not a meter grid | Frostpunk (two compact readouts) | M | high | existing |
| B9 | Hospital rings mean "%" not "how am I doing" | Ring tap: "Coping / Stretched / Overwhelmed" plus one reason | Two Point Hospital | S | med | no |
| B10 | Amber rings everywhere in a good network ("always looks full", Matt) | Keep R13's 85%, but make amber thin and quiet and red loud; ring tooltip: "NI's hospitals average 95% full" | Mini Motorways (gradual) | S | med | no |
| B11 | The waiting list is a giant raw number | Show the change this year against NI's change ("+40k; NI +40k") | — | S | med | existing |
| B12 | A huge running surplus looks like success | Money shows "spent 23% of budget: unspent money treats nobody"; amber when under about 80% | Budget Hero | S | med | no |
| B13 | Second trauma centre silently cut trauma from 100% to 77% | One-line toast when a unit splits volume below its threshold: "Two trauma centres: neither sees 240 a year" | Islanders (negative adjacency shown) | S | high | existing (R05, R07, R08) |
| B14 | The phone strip has no labels | Show labels for the first 10 seconds, or a tiny initial under each shape | — | S | med | no |
| B15 | The phone top bar truncates "Set-up" and "Year 3 of 10" to "Se…" and "Y…" | On the phone, drop the date line; show "Y3" in small text under the score | — | S | med | no |
| B16 | Unit previews contradict each other (heart +1.5 at 500 beds, +11.4 after stroke) | Preview the patient type's change ("heart attacks in time 0% → 78%") first, the score second | Islanders | S | low | no |
| B17 | "Value for money × 0.85" with a par-equal network is baffling | Rename and explain on tap: "Value for money: outcome per £ against NI's network" with your £ and theirs | IFS funding tool | S | med | no |

### C. Core loop and decisions
| # | Problem | Idea | Inspired by | Effort | Impact | Model? |
| --- | --- | --- | --- | --- | --- | --- |
| C1 | Nothing to do during the 10 years | **Yearly pick of two levers** (e.g. "+150 care packages in the west" v "+10 consultants at Altnagelvin"), placed on the map, drawn only from rules that are on | Mini Metro weekly upgrade, Islanders packs | M | high | existing (R15/R24, R11, R16) |
| C2 | Building after Start is expensive and slow, so nobody does it | **On-map requests**: a struggling hospital raises a small flag ("Antrim asks for 100 winter beds"); tap to accept and pay from the fund | Two Point Hospital staff requests | M | high | existing (beds, R13) |
| C3 | Events with options are modal and abstract | Put event choices on the map: in a flu winter, tap the hospitals you open winter beds at | Plague Inc, CK3 | M | high | existing (ev_flu_*) |
| C4 | Over-budget runs score best (£56m/yr over → 59, ★★) and debt is invisible | Show debt in the bar once above £0, with "Department steps in at £300m" and the interest paid in each year card | Rebel Inc pressure | S | high | existing (R39) |
| C5 | Modest overspend is the dominant strategy | Add this case to the planned exploit bot ("Test squad"); if Matt wants more sting, look for NI break-even duty or Department intervention evidence first | — | S | med | **needs evidence** if R39 changes |
| C6 | Placement refused at 300 beds when a 50-bed one fits | Place at the largest affordable size (or the minimum) and say so | — | S | med | no |
| C7 | Clicks a few pixels off a town are refused | Snap to the nearest town within a generous radius; ripple the town to confirm | Mini Motorways snapping | S | med | no |
| C8 | The slider is indirect | Pinch or drag the ring on the map to resize beds (slider stays for accessibility) | Mini Motorways direct manipulation | M | med | no |
| C9 | No undo in set-up | One-step undo (button plus Ctrl-Z) | Townscaper (no penalty for trying) | S | med | no |
| C10 | Matt's "close or big" tension is only on the end card | Live line in set-up: "5 hospitals · 95% within an hour · smallest stroke unit 188 a year" | Islanders gauge | S | med | existing |
| C11 | Same events every run | Toggle on the end card: "Same decade as everyone" (fixed seed) or "New decade" (random seed) | Mini Metro daily v. normal | S | high | no (seed only) |
| C12 | Speed options are 1× and 3× only | Add "skip to next event or card" | Frostpunk fast-forward | S | low | no |
| C13 | Players react; they never trigger reform | A one-off **"reform card"** the player can play once (e.g. reconfigure strokes into fewer hyper-acute units), with its real evidence and a temporary cost | Frostpunk Book of Laws | M | high | existing (R07) plus **needs evidence** for the transition cost |

### D. Challenge, pressure and failure
| # | Problem | Idea | Inspired by | Effort | Impact | Model? |
| --- | --- | --- | --- | --- | --- | --- |
| D1 | Every run declines yearly, so it feels like losing whatever you do | Name the tide: the year card shows "Demand is 6% higher than in year 1 (NI's ageing population)", with you and NI both falling | Pandemic escalation track | S | high | existing (R28) |
| D2 | Pressure is not regional | Each year, one region "tips" first (the worst town turns red on the map) with a 1-year warning | Mini Motorways creeping failure | M | high | existing |
| D3 | The debt failure arrives as a surprise ending | Visible countdown: "2 more years like this and the Department steps in" | Mini Metro overcrowd timer | S | high | existing (R39) |
| D4 | The third star is nearly unreachable and opaque | At year 5, show "★★ within reach: 2 points" and which type blocks ★★★ | Islanders gauge | S | high | no |
| D5 | The score gap between good and lazy play feels small (59 v 54 v 46) | Express it in lives: "about 120 fewer avoidable deaths a year than NI's hospitals" (the model's own output) | Plague Inc counter | S | high | existing |
| D6 | Tier 1 has a single difficulty | Endorse "Difficulty tiers" with "Workforce as the real limit" as the first harder rule | Rebel Inc | — | — | FEATURES item |

### E. Scoring, stars and replay
| # | Problem | Idea | Inspired by | Effort | Impact | Model? |
| --- | --- | --- | --- | --- | --- | --- |
| E1 | The headline is abstract points | End headline: "Lives: about X more saved than NI's real hospitals over 10 years"; score underneath | Plague Inc | S | high | existing |
| E2 | The end card is text only | A 5-second time-lapse of the map (rings and strip over 10 years) above the stars | Mini Metro end map | M | med | no |
| E3 | No reason to tell anyone | **Share line**: "Catchment 27 Nov · ●▲■◆ · 59 v NI 54 · ★★" plus a small image card of the map | Wordle | S | high | no |
| E4 | No memory of best runs | Best score and stars per mode in localStorage, shown on the intro | Mini Metro | S | med | no |
| E5 | Badges are only shown after the run | Show 3 "goals for this decade" before Start (e.g. Nobody waits over a year, Fairest map), ticked live | Dorfromantik quests | S | high | existing (badges) |
| E6 | "× 0.35" weights read as jargon | "Where your points came from" as one line per part in words, with numbers on tap | — | S | med | no |
| E7 | Badges reward one value only | Values badges: "Closest to home", "Biggest centres", "Fewest deaths", "Cheapest", so different players chase different, neutral goals | Budget Hero | S | med | existing |
| E8 | Students want to compete | Endorse "Competitive scoring" (shared seeds first); add a cohort code entered on the intro | LinkedIn games | — | — | FEATURES item |

### F. Events and narrative
| # | Problem | Idea | Inspired by | Effort | Impact | Model? |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | Events arrive with no warning | **Forecast**: each year card shows next year's event ("Forecast: industrial action in year 3") so you can prepare | Into the Breach | S | high | no |
| F2 | Event options are always "free v. costs £" | Make both options cost something different (money v. planned work v. staff), each from the bank | CK3, Reigns | M | med | **needs evidence** for any new option effect |
| F3 | Events don't depend on your map | Gate or word events by your network ("Cross-border heart care" only says "+X for your Derry centre" if you have one) | CK3 | S | med | existing |
| F4 | The phone year card is two screens long | Collapse to score, NI line and one nudge; "Details" expands | Reigns brevity | S | high | no |
| F5 | The world feels empty | A one-line headline ticker in the hint area ("Antrim ED: 300 waited over 12 hours this week"), from model outputs only, no invented quotes | Plague Inc news ticker | M | med | existing |
| F6 | No neutral narrative voice | A role-based voice (an unnamed "chief nurse" or "finance director" note, one line per year), never a politician, party or real person | Papers, Please, Frostpunk | M | med | no |
| F7 | The "Survived the pandemic" badge and event are close to COVID | Ask Matt; if needed, swap for a generic "hard winter" style event or keep it generic and unnamed (it is not named now) | Golden rule 4 | S | med | existing |

### G. Visuals, motion and sound
| # | Problem | Idea | Inspired by | Effort | Impact | Model? |
| --- | --- | --- | --- | --- | --- | --- |
| G1 | The phone map leaves the bottom quarter empty while labels collide at the top | Fit NI's land bounds to the visible area between bar and tray (portrait), not the full canvas | Mini Metro mobile | S | high | no |
| G2 | Labels hidden under icons ("Newr", "Craigavo", "Belfast") | Label collision: push the label to a free side of the icon; hide minor town labels near a placed site | OS map cartography | M | high | no |
| G3 | The hint toast is a heavy black slab | Paper card with an ink rule border, the same as the hospital card | OS map legend | S | med | no |
| G4 | The hospital icon reads as first-aid clip art | An OS-style map symbol (a bold "H" in a square, or the OS hospital glyph) in theme ink | OS 1:50,000 legend | S | med | no |
| G5 | Placement has no feel | "Stamp" animation (scale 1.15 → 1, ink settle) and the catchment ring briefly ripples out | Townscaper | S | med | no |
| G6 | Silent game | Optional soft sound: paper tap on place, a two-note chime when a type turns green, a low tone when one turns red. Off by default on first load | Mini Motorways generative audio | M | med | no |
| G7 | No catchment view (who goes where) | Endorse "Visible pressure on the map" (catchment shading) using hatched paper-map fills, never heat-map gradients | Cities: Skylines info views | — | — | FEATURES item |
| G8 | The strip bars do not show the target | A small ink tick on each bar at NI's value, so the distance to beat is visible | Islanders gauge | S | high | existing (par) |
| G9 | Matt likes Mini Metro brights | Endorse "More visual themes" with "Mini Metro brights" first (Matt's stated preference) | — | — | — | FEATURES item |

### H. Teaching and credibility
| # | Problem | Idea | Inspired by | Effort | Impact | Model? |
| --- | --- | --- | --- | --- | --- | --- |
| H1 | The best lessons are silent (volume splits, discharge-blocked beds) | **"You discovered"** journal: 1–3 facts unlocked by what happened in your run, each with its source | Plague Inc's disease notes | M | high | existing |
| H2 | Nobody learns what NI actually did 2016–2026 | Reform end card: "What NI did": stroke reconfiguration, the 2020 trauma centre, elective hubs, with dates and sources from the bank, no verdicts | Frostpunk end log (no judgement) | M | high | existing (bank events) |
| H3 | Reform leads with a back-test that is far off (40% v 21.6%) | Lead with "you v. left alone"; move the model-v-real 12-hour line into Sources until the "Better 12-hour-wait rule" (FEATURES) is done | — | S | med | no |
| H4 | "Why did that change?" requires opening Sources | A tap on any year-card delta draws the cause chain (care → beds → waits → deaths) with rule ids | Democracy 4 | M | med | existing (R23) |
| H5 | Teachers need a reason to use it | Classroom pack: one-page brief, 5 discussion questions, a fixed seed and an answer sheet | HFMA NHS games | M | med | no |
| H6 | Community care and GP access lower the score in Reform with no reason given | When a service costs more than it saves, its card says so plainly, with the evidence ("frees 20 beds; costs £17m") | Budget Hero | S | med | existing |

### I. Modes (Reform, daily challenge, scenarios, competitive)
| # | Problem | Idea | Inspired by | Effort | Impact | Model? |
| --- | --- | --- | --- | --- | --- | --- |
| I1 | The real 2020 reform (major trauma centre at the Royal) is impossible in Reform | Let the capital fund accumulate across years ("saving for…"), and check the 800-bed minimum against the bank: the Royal ran the centre at its real size | Frostpunk long projects | M | high | **needs evidence** (minimum size row) |
| I2 | The Reform end card lacks stars, type rows and a map | Reuse the Rebuild end card: stars against "left alone", you · left alone · real rows | — | S | high | existing |
| I3 | The Reform score scale (109) differs from Rebuild (~70) | Show Reform only as points against "left alone" in the bar | — | S | med | no |
| I4 | Reform offers no obvious move | A "decision points" timeline: 3–4 real decision years (2017 stroke review, 2020 trauma, 2022 elective hubs) where the game prompts a choice | Historical scenarios in Civ, CK3 | M | high | existing (bank events) |
| I5 | No short-form play | **Puzzle scenarios**: a fixed network plus a tiny budget ("one stroke unit; get the west green") solved in 2–3 minutes | Railbound, Into the Breach | M | high | existing |
| I6 | A daily challenge is planned but not designed | Design: date seed + one constraint (e.g. "£1.6bn build budget" or "no hospital in Belfast") + 3× speed + a share line; one attempt counts | Wordle, Mini Metro daily | M | high | existing; endorses "Daily challenge" |
| I7 | Daily runs need to be one-shot to be fair | "Extreme" rule for the daily: no moving after Start | Mini Metro Extreme | S | med | no |
| I8 | Competitive needs to work without accounts | Endorse "Competitive scoring": seed code plus a local leaderboard export (copy text) before any server | LinkedIn games | — | — | FEATURES item |
| I9 | Historical scenarios are planned | Start them as small puzzle-style scenarios (I5 format), not full runs; keep away from COVID | Railbound | — | — | FEATURES item |

### J. Mobile and UX
| # | Problem | Idea | Inspired by | Effort | Impact | Model? |
| --- | --- | --- | --- | --- | --- | --- |
| J1 | Belfast's clustered sites can't be selected (Reform tap opened a hub) | When several sites are under the finger, show a small radial picker or zoom in | Cities: Skylines | M | high | no |
| J2 | The year card blocks the map | "Peek at map" button (hold) on cards | Into the Breach (board always visible) | S | med | no |
| J3 | No keyboard shortcuts on desktop | 1/2/3 for tools, Space to pause, Esc to close | Mini Metro | S | low | no |
| J4 | Opening Help or switching tab does not clearly pause | Auto-pause when Help, Sources or a tab switch interrupts | — | S | low | no |
| J5 | Pinch-zoom is undiscoverable | One-time "pinch to zoom into Belfast" hint when the player taps a crowded area | — | S | low | no |

### K. Bugs found
| # | Bug | Where | Effort |
| --- | --- | --- | --- |
| K1 | Console 404 on every desktop load (browser requests `/favicon.ico`) | index.html | S: add an inline SVG favicon |
| K2 | Phone top bar truncates "Set-up" and "Year x of 10" to "Se…" and "Y…" | top bar, ≤390px | S |
| K3 | End screen: the bar shows 45 · NI 44 while the card shows 54 v 54 | end state | S |
| K4 | Tie (54 v 54) gives one star without saying it was a near miss | end card | S |
| K5 | Reform: tapping Belfast selects the planned care hub; the Royal is reachable only by its exact pixel | site hit-testing | M |
| K6 | Reform: the "Spring 2016" hint stays on screen after Start | hint timing | S |
| K7 | Placement affordability is checked at the default 300 beds, so a cheaper size is refused | placement | S |
| K8 | The guided start replays on every Play again | tutorial state | S |
| K9 | A major trauma centre needs 800 beds "like the Royal", but the 2016 Royal has 665, so the real reform can't be made | Reform, min size | M (bank check) |
| K10 | Hospital card shows 989% full and 195% rota without context | card copy | S |
| K11 | Town labels hidden under hospital icons | map labels | M |
| K12 | Phone map not fitted to the visible area | camera fit | S |
| K13 | Set-up score is optimistic against year 1 (78 v 70), so players feel cheated at the first card | set-up evaluation (season and event not applied) | S: label "before winter" or include year 1's event |
| K14 | "Survived the pandemic" badge/event is close to the no-COVID rule | events | S (Matt to decide) |
| K15 | Every Rebuild run has the same event order (fixed seed) | startGame | S (see C11) |

---

## Top 10 to do next (ranked)

1. **Fix the first minute (A1 + A2 + B6).** Patients visible from second one, a "place a second hospital" step, Start pulses only when no type is red, and no red before it matters.
2. **One honest "am I winning?" number (B3 + B2 + B4 + K3).** A running 10-year average against NI's, used everywhere, with "level" shown honestly.
3. **Give the ten years something to do (C1 + C2).** A yearly pick of two evidence-backed levers and small on-map requests, so the player acts on the map all the way through.
4. **Telegraph and explain (F1 + B7).** Forecast next year's event and pin the cause of every drop on the map. This is the Into the Breach lesson.
5. **Headline in lives and a target on the strip (E1 + D5 + G8).** "About X more lives saved than NI's real hospitals", plus an ink tick at NI's value on each bar.
6. **Make overspending visible and fair (C4 + D3 + C5).** A debt figure in the bar with a countdown. Add the overspend case to the exploit bot, and change R39 only with evidence.
7. **Fix the phone (G1 + A7 + B15 + F4 + K2).** Fit the map, use a half-height card, a short year card and an untruncated bar.
8. **Make Reform playable (I1 + I2 + I4 + J1 + K5 + K9).** A reachable Royal, achievable reforms, real decision points and a proper end card.
9. **Puzzle scenarios leading to the daily challenge (I5 + I6 + E3).** Small hand-made puzzles first; the daily is a seeded one-shot with a share line.
10. **Plain-word cards and the per-part readout (B1 + B9 + B8).** "Coping / Stretched / Overwhelmed" and one sentence per system part, on tap.

## Quick wins (each about an hour or less)
- K1 favicon · K2 / B15 phone bar · K3 / K4 end-screen numbers and tie wording · K6 Reform hint · K7 affordable size · K8 / A6 skip the repeat tutorial
- A3 town marks v. patient circles · A9 "why Start is disabled" · B1 / K10 card wording caps · B5 "level" band · B12 underspend wording · B14 phone strip labels
- B13 volume-split toast · D1 "demand is X% higher" line · D4 "★★ within reach" · F1 next-year forecast · C11 "new decade" toggle · E4 best score · G8 NI tick on the strip bars · H3 move the Reform back-test line

## Notes for Matt
- None of these suggestions needs the dark heat-map style. Catchment shading should use paper-map hatching.
- Model-touching items are flagged. Only C5 (stronger debt sting), C13 (reform transition cost), F2 (new event option effects) and I1 (trauma centre minimum size) need new or checked bank evidence. Everything else uses rules that are already on.
- Biggest single risk: adding mid-run actions (C1, C2) could make good set-ups matter less. Keep the yearly picks small, with effects within the rules' `min_effect`/`max_effect`, and rerun `src/trial.js` so lazy play still loses.

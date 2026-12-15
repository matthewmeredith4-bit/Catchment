# Catchment notes

## 16 Dec 2026, last: doing nothing can no longer fix Northern Ireland

Matt: "The Northern Ireland health system's in a bad way. Doing nothing cannot fix it. The model needs fixed for that." Before this, making no decisions in Northern Ireland mode ranked "Better than the model of what really happened". Three causes, three fixes, all in the engine (the results guard was updated on purpose, see below).

**1. Idle theatres (a model fault, fixed everywhere).** Each hospital kept its own waiting list. The Royal and Altnagelvin, which have the most theatres, cleared their own lists by year 3 and then left theatres idle while other lists grew. So the engine's list grew about three times faster than Northern Ireland's, and fewer planned patients took beds, which made A&E look better than it should in later years. Now, once a week, a hospital with less than 4 weeks of work booked takes the next patients from the longest lists elsewhere, as NI's regional day procedure centres and regional prioritisation do (new row `v1_list_pool_weeks`, grade D for the number). In Design, the list now grows by 6,450 in year 1 (the frozen fit was 9,636 a year, a trend that includes the pandemic; before it, 2016 to 2020, the real list grew about 7,300 a year).

**2. What happened anyway (Northern Ireland mode).** The real path cut about 8% of acute beds and some care places between 2016 and 2026, but a player who did nothing kept 2016's beds. Now, each 1 April, beds at each site, GPs, care home places and home care packages change as they really did that year, in every game, whatever the player decides; the player's changes sit on top. The replay shows it as "What really changed this year". Doing nothing therefore follows what really happened. It cannot undo the decline.

**3. Real money for the list (Northern Ireland mode).** The model of what really happened now buys the operations the real waiting list money bought: about £45m of £252m went on reducing lists from 2021 to 2024 (Updated Elective Care Framework, May 2024, p.4), and £50m in 2025/26. At the bank's £8,387 a patient that is about 1,800 a year for three years and 6,000 in 2025/26. Doing nothing does not get them. The catalogue's "waiting list initiative" option is now playable: £26m buys about 3,100 operations over a year (the 2025/26 plan's figures).

**Result.** Doing nothing now ranks "About as good as the model of what really happened" (the same A&E waits and deaths as the real path, a slightly longer list), seeds 1 and 2. Opening beds or balancing options ranks "Better". The back-test improved: 12-hour A&E waits in 2025/26 are 20.1% in the model against 21.6% real (15.5% before), and the list ends at 107,058 against 82,568 real (309,695 before). Where it still misses is in Sources and method: the model starts 2016/17 with too many 12-hour waits, its 2021/22 is far too high, and the real list fell further after 2022 than the money in the bank explains.

**COVID-19 on the network it met.** The COVID-19 game ran on today's hospitals and people while it said "as they were in 2020", so its A&E pressure read about 24%. It now runs on Northern Ireland's network as it stood before the pandemic (2019/20, from the 2016 file's real path) with the people of 2019 to 2022 (`C.CovidMeasures.network`; a clock can now start later than 2016 with `era_year`). Its pandemic-years A&E pressure is now 15.7%; the real Type 1 figures were 7.4% (2020/21), 12.4% (2021/22) and 16.3% (2022/23). The score is unchanged in kind: every part is a ratio to the same model run with the real measures. No "hypothetical return" version was needed: the real virus, measures and network are all in the bank.

**Clutter on small screens.**
- Ambulance station counts that would touch on screen merge into one badge with the total, and split again as you zoom in. Change markers ("+1 ambulance") group the same way and keep off the counts.
- Place names keep clear of each other, the hospitals, the sheet and the screen's edges; a name that cannot fit is hidden. In the Seven Days close-up, each hospital's name, ring and count stay together and move apart with a thin line back to the site.
- The 2D map runs on to the edges of the screen instead of stopping at a hard frame.
- The tool tray's labels ("Hospital", "Mental health") fit inside their highlight on a phone, down to 320 px.
- The end-of-run report shows the headline, the score and the four grades first; the rest folds under "What happened over the 10 years". On a phone it is about 1.4 screens (was 4).
- The staff table stacks each group (name, then have, need and gap) where it is narrow.

**Checks.** All pass: the bank, layers 0 to 7, ui, layout, Northern Ireland mode, COVID-19, controls, Design, Seven Days, the guard (after its deliberate update), feel, accessibility, the 3D board and performance. The verification run's only two problems are rows citing the University of Kent's unit costs PDF (`v1_cost_gp_year_gbp`, `v1_wage_paramedic_gbp`): Kent's server returned 504 to every page during the run, and the same link passed earlier the same day.

**Done without changes.** Matt tested on his iPhone: the frame rate and the sheet's swipe were fine. The licence and the About sheet wait until the game goes public (Matt).

**Results guard.** Updated on purpose with `node v1/checks/guard.js --update`: 1,675 of 2,398 values moved, all in NI today's ten-year run (five seeds: more planned stays now take beds, so 12-hour waits in year 1 are 20.1% against 19.6% before, nearer the real 21.6%) and Northern Ireland mode's strategies (two seeds: drift and bought operations). The guard does not cover Seven Days or COVID-19; their own checks pass.

## 16 Dec 2026, later: getting ready to go public

From Matt's question: "if this was put public tomorrow, what still needs fixing? Sort that out now." Three reviews: content and licensing, technical, and a first-time player's walkthrough on a phone and a desktop. Their fixes are below; the detail is in `PROGRESS.md` (session 13).

**Day cases, in plain words.** Most planned operations are day cases: the patient goes home the same day and needs no bed overnight. Northern Ireland does about 4.75 of them for every operation that needs a bed (grade C, worked out from published activity). Every Seven Days crisis that stops planned lists now stops day-case lists in the same share, so the score counts them everywhere, not only in the strike. The card "Keep day-case lists going" saves only day cases. The weeks were regenerated.

**The data bank.**
- 79 unused rows from the deleted modes removed, each logged in `changelog.csv`.
- Links to private working files replaced with public ones (286 figure links and rules R36 to R39).
- Sources that were Matt's own decisions now read "Catchment design choice (not evidence)".
- Three numbers that were typed into the game's text now come from the bank.

**The public face.**
- An About and credits sheet: what the game is and is not, that it is independent, that the newspapers are invented, what the grades mean, privacy, and credits and licences.
- An OpenStreetMap credit on the map, `NOTICE.md`, the font licences, an icon, a share preview image and a public `README.md`.

**Neutral, plain wording.**
- No "a service is failing".
- The report card's lines are grammatical ("there were 5% fewer A&E patients waiting over 12 hours").
- No light lines when lives are the best measure.
- Derry/Londonderry.
- Rule ids replaced by plain notes on how strong the evidence is.
- "ED" now reads A&E, and a "0.3 share" reads 30%.
- R, Type 1 A&Es and "running hot" are explained where they appear.

**Robustness.**
- A fault no longer leaves the game stuck: it frees the Play button and says so once.
- Sharing works when the share sheet is cancelled.
- Old saves from removed modes are cleared.
- Fallback colours for older browsers, and safe areas on notched phones.
- A week's link cannot open a future week, and the root address keeps the mode it was given.

**From the first-time player's walkthrough.**
- **The map was buried under "New · 409 beds" labels** after skipping the opening, and in every scenario. Changes are now counted from the board a game starts with.
- **Extra beds or ambulances could quietly make things worse**, because only today's staff exist. The budget line now says "Short of staff: … of posts filled", and tapping it opens Staff. "Fill gaps with agency staff" now also pays for the posts; before, ticking it alone did nothing. The ambulance scenario says new ambulances need paramedics.
- **The hints** now start at the player's turn, after the opening, and stop once the first change is playing.
- **Later visits to Design** start from today's network, like the first. The plan's opening line follows the board.
- **One day or the whole year:** the replay's 12-hour figure now says it is for the day shown, and the year tables say "across the year".
- **Phone top bar:** the figure no longer runs under the settings button.
- **Autosave:** leaving a game for the menu, or closing or reloading the page, keeps it to resume (Design, scenarios, Northern Ireland and COVID-19). The address is cleared on the way back to the menu.
- **Northern Ireland mode:** the rank now reads "Better than the model of what really happened". The report says a better score is not a verdict on real decisions. The "If nothing changes" card says its figures are the model's, not a forecast.
- **The menu:** a first visit shows the one-line description without a tap. The Seven Days list says what its entries are, and "Today" is now "Today's crisis".
- **COVID-19:**
  - The replay ends with the real data, in May 2022.
  - The intensive-care line matches the measure chosen.
  - It no longer claims the hospitals are as they were in 2020.
- **Polish:**
  - Plurals fixed.
  - "0% worse" fixed, and no star for a rounding difference.
  - No Seven Days star for doing no better than nothing.
  - Place names capitalised.
  - Weeks of work rounded.
  - "No published figure" said once.
  - The GP line when nothing was unmet.
  - A choice with no cost says so.
  - Play and Skip are put away during a decision round.
  - The whole face of a Seven Days card chooses it.
  - Settings says when a device shows the flat map.
  - The map credit is a full-size tap target.
  - A "loading the map…" line shows while the page starts.

**Results guard.** Eight values changed, all the Northern Ireland rank's wording (above), so the baseline was updated (`node v1/checks/guard.js --update`). No number moved.

**Checks.**
- All pass: the bank; layers 0 to 7; UI, layout, Northern Ireland mode, COVID-19, controls, Design, Seven Days and the guard (2,311 values); feel, accessibility and the 3D board.
- Performance: the 2D map at 56 frames a second, and the 3D script time at 7 ms on average (12 ms at the 95th percentile).
- Verification: 252 links, none broken. The verification script now checks a link's `#heading` in this repository's own files.
- The stepper number inputs now show the same keyboard focus ring as every other control.

**Still open.**
1. **The live site is the 12 Dec version.** None of this is public until this branch is merged into `main`.
2. **Test on a real phone**: the sheet's swipe on an iPhone and the 3D frame rate. The checks use an emulated phone.
3. **Northern Ireland mode is too easy to "beat".** Even making no decisions ranks "Better than the model of what really happened" (seeds 1 and 2 in the guard). The model's real path overshoots the real waiting list (309,695 against 82,568 by March 2026). This needs a look at the 2016 calibration, not more wording.
4. **COVID-19 runs on today's network and demand**, so its A&E pressure in 2020 reads about 24%, against 6 to 9% in Northern Ireland mode. It is also a form of choices, not seven days of cards like the rest of Seven Days.
5. **Clutter on small screens**:
   - ambulance counts pile up around Belfast;
   - labels overlap in the ransomware close-up;
   - the report runs to about three screens on a phone;
   - the staff table has six columns.
6. **First load:** about 0.5 MB compressed for the page, plus about 0.4 MB for the 3D model. A slow mobile connection waits several seconds.

**Questions for Matt.**
1. Shall I merge this branch into `main` so it goes live?
2. A licence for your own code: MIT (anyone may reuse it with credit), or all rights reserved? The data and map credits are already in `NOTICE.md`.
3. Do you want your name in About? It says "made independently" at the moment.
4. Until Northern Ireland mode is recalibrated, should its rank be hidden, keeping only the four grades?

## 16 Dec 2026: Seven Days follow-up (weeks as long as their cards, the strike, parked modes deleted)

From Matt's message of 16 Dec (`docs/briefs/2026-12-16-seven-days-followup.md`). Detail in `PROGRESS.md` (session 13).

**What changed.**
- **Each week takes as many decisions as its cards need.** The solver's best line sets the count: the day of its last card, plus one. A week never has fewer than three decisions (`v1_cr_min_turns`) or more than six (`v1_cr_max_turns`, so every week leaves at least one card unplayed). Both are grade D design choices. After the last decision, the rest of the week plays out on its own. The board says "You have N decisions, one a day" and marks the last one. "Hold to the end of the week" is gone. Across the 200 published weeks and 6 cases: 3 decisions in 13 weeks, 4 in 40, 5 in 73 and 6 in 80. No best line holds more than one day (`v1_cr_max_holds` = 1).
- **Postponed operations count**, as before. Matt confirmed this on 16 Dec, and the bank row says so.
- **A sixth crisis: strike days**, modelled on resident doctors' strikes in Northern Ireland and England. On the strike days, planned lists are stood down and discharges slow. The lists include day cases: Northern Ireland does 4.75 day cases for every planned inpatient admission (2024/25, grade C). Stood-down day cases count as operations put off but use no overnight bed. Belfast's strike figures (790 outpatient appointments and 64 operations put off) are grade A. England's figures (61,989 rescheduled, 23,001 absent) are grade B.
- **Two strike cards that compete for staff goodwill.** "Agree emergency cover" (a derogation) keeps discharges going and cuts 12-hour waits. "Keep day-case lists going" (consultants run some day-case lists) saves operations without filling a bed. Each costs standing with staff, so most weeks need a briefing to play both. The day-case card is in the best line in 19 of the 35 strike weeks, so whether to play it depends on the week. It replaced "Consultants cover the lists", which brought back inpatient operations into full beds and lost in every week.
- **The ransomware week now uses the Synnovis attack too** (London, 2024): 10,152 outpatient and 1,710 planned procedures put off, and labs at 10% then 30% of normal. All grade B, read in a browser because NHS England's pages refuse automated checks. This clears the blocker from 15 Dec.
- **Parked modes deleted**: the three-day Daily, the mosquito-borne virus and the Black Death, with their pages, checks, tools and data. The trust model the Daily used stays in `v1/engine/trust.js` (still `C.Daily` in code) because Seven Days runs on it. COVID-19 stays as the long case.
- **The 2D replay does less work each frame**: one number formatter, the map's size read only when it changes, hospital nudging worked out only when something changes, the day's marks reused rather than rebuilt, and the side panel rebuilt a few times a second while the clock runs. Display only; the results guard is unchanged.

**Known weaknesses.**
- The number of decisions comes from the solver's best line. A player on another route may still have cards in hand when the decisions run out. That is deliberate: the week rewards timing.
- The strike sizes are assumptions (grade D): the share of lists stood down, how much cover a derogation buys, and how many day-case lists consultants keep going.
- ~~Only the strike stands down day cases.~~ Fixed later the same day: every crisis that stops planned lists now stops day-case lists in the same share (see the section above).
- The ransomware and heat weeks still hit one trust only.

**Questions for Matt.** Both answered later the same day: day cases now count in every crisis, and the unused Daily rows are deleted.

## 15 Dec 2026: Seven Days (one crisis mode in place of Daily and Outbreak)

Built from Matt's two messages of 15 Dec (`docs/briefs/2026-12-15-seven-days.md`). Detail in `PROGRESS.md` (session 12).

**What changed.**
- **Seven Days** is a new mode and the menu's fourth button. Daily and Outbreak have no button any more. You run one real trust through one crisis for seven days, one decision a day, about five minutes.
- **Five crises, each modelled on a real event** and named as such on the board, with its sources: ransomware (Ireland's health service, 2021), a heatwave that takes out the data centres (a London trust, 2022), a red-warning storm (Storm Eowyn and the Spanish blackout, 2025), an unnamed infection spreading on a ward (South Korea, 2015), and a shortage of IV fluid (United States, 2024).
- **Three ways in under the one button**: today's week (the same for everyone, the first answer counts), the five named cases (replayable, stars kept on the menu), and COVID-19 in 2020 as the long case, unchanged.
- **Politics as process.** Each card may cost standing with the Department, staff or the public. A card cannot be played once that standing is spent, and an open briefing rebuilds it. In one week in three no Executive is sitting, and anything needing the Department lands a day later. No parties, no named people, no verdicts.
- **One score: people delayed.** 12-hour A&E waits (here, and next door if patients are sent there) plus planned operations put off, against a goal, with stars and "you reached N% of the best possible".
- **A solver proves every week.** 200 daily weeks are published (#15 to #214), plus one week for each case. In every one, playing each day by the forecast falls short of the best line.
- **Parked, not deleted:** the three-day Daily (`#daily`), the mosquito-borne virus (`#wnv`) and the Black Death (`#plague1348`) still open by link.

**Fixes to the wider game.**
- **Ambulances follow the roads the map draws.** They are routed along the OpenStreetMap road lines (140 of 150 in a normal run; very short trips inside a town still go straight).
- **The 3D frame time is back under budget**: 7.7 to 10.2 ms average and 18.1 to 21.9 ms at the 95th percentile across runs, against 22 ms. It was 28 to 30 ms. Labels are no longer rebuilt and re-measured every day, and held ambulances no longer cast a shadow.
- **The source check has no broken link** (262 links: 234 open, 28 refuse automated checks).
- The page's download size is back inside its budget: the parked Daily ships its first 60 puzzles and makes later ones on the spot.

**Checks.** Bank, layers 0 to 7, ui, layout, ni_mode, daily, outbreak, controls, design, crisis, guard (unchanged, 2,311 values), feel, a11y and board3d pass. `perf.js` fails on its 2D frame-rate lines only (31.5 to 38.6 frames a second against 55, with a dip of over a second). Yesterday's build gives the same on the same machine today (38.6), so this is the test machine, not a change; it is still unmeasured on a real phone.

**The model in plain English.**
- The trust is the Daily's model: patients needing a bed against beds, with each trust's real share of 12-hour waits moved by rule R13 as beds fill. With no crisis and no cards, each trust's week gives its real 12-hour waits (checked).
- A crisis is a short list of effects: extra admissions, extra A&E visits, beds without staff, beds closed, discharges lost, planned admissions that cannot go ahead, roads closed. Two crises have a rule of their own: the outbreak grows each day until contained; the supply runs down until it is gone.
- A card changes one of those from the day it lands. Some have deadlines (cut the network links before the attack spreads; protect the server rooms the day before the peak). One needs another first (cases cannot be nursed together until the test result is back).
- Standing never changes a health number. A briefing treats nobody.

**Where the numbers come from.** 63 new bank rows (`v1_cr_*`), all logged.
- Published figures (grade A or B): the Irish attack (31 of 54 hospitals cancelled services; 48% of hospital applications back after a month), the London trust on paper (71% of planned operations, 68% of tests), the 40.3 degree record, Storm Eowyn's 283,000 customers off, South Korea's 186 cases in 16 hospitals, ward closures of up to 5 days, the IV plant's 60% share and the 40% allocation.
- Assumptions (grade D, tagged, shown as such on each card): how much a rehearsed paper plan saves, how far the attack spreads, the heat surge (5% more admissions), how fast the outbreak grows (50% a day), the trust's stock of IV fluid, and every standing number. These are the weakest part of the mode.

**Known weaknesses.**
- Most card sizes specific to a crisis are assumptions, because the published reviews give what happened, not what a countermeasure would have saved.
- One postponed operation counts the same as one 12-hour wait. That is a value judgement, stated on the board.
- The ransomware and heat weeks treat the attack as hitting one trust. Northern Ireland's record system is shared, so a real attack would probably reach all five.
- The outbreak week has no staff quarantine, which was a large part of the South Korean outbreak.
- The share of the last days with nothing left to play is real: most best lines use four to six cards. "Hold to the end of the week" skips them.
- Not played by a person yet.

**Questions for Matt.**
1. Is seven days with one card a day the right length, or would five days be tighter?
2. Should one postponed operation count the same as one 12-hour wait?
3. Standing starts at 1 with each audience, so a briefing is needed most weeks. Too tight, or right?
4. Which crisis next: the faulty software update (two thirds of NI's GP practices, July 2024), contaminated water, a strike week or a blood shortage? The evidence for each is gathered.
5. The old three-day Daily, the mosquito virus and the Black Death are parked behind links. Delete them, or keep them?

## 14 Dec 2026: the opening, play during the years, scenarios, the map on zoom, hospital buildings, the Daily

Built from Matt's two messages of 14 Dec (`docs/briefs/2026-12-14-tycoon-and-opening.md`). Detail in `PROGRESS.md` (session 11).

**What changed.**
- **"If nothing changes".** The first visit to Design runs Northern Ireland's real network forward ten years with nothing changed, in about 20 seconds on the map, then shows three lines (A&E patients over 12 hours 20% to 32%; the planned-surgery list about 82,000 to 375,000; beds held by people waiting for care 466 to 534) and hands over: fix today's system, or build from scratch. It can be replayed from the planning panel.
- **Play during the years.** "Change something" pauses a run where it is; change the system and carry on. Staff, care, GPs and ambulances change on the day; more beds open after 26 weeks and a hospital on a new site after 52 (the bank's build times); building money already spent is not refunded.
- **One score.** The report leads with one number out of 100 (NI today scores 50); the four grades sit under it. During a run the top bar sets the day's figure beside NI today's for the same day.
- **First screen.** One line and one action; how hospitals work is on tap.
- **Scenarios** (new menu button): A year in the west, Clear the list, Every minute. Today's network, one to three years, one measure, up to three stars.
- **Share.** Every report has a result card (map, score, grades) for the phone's share sheet, or a download.
- **The map.** Smooth land on a 0.5 km grid coloured by height and slope; real roads, railways, rivers, coast, woods, town shapes and 611 place names from OpenStreetMap; three zoom bands down to street level; a hedged field patchwork close up; the Giant's Causeway rebuilt.
- **Hospitals** are buildings (ward tower, door canopy, H sign, A&E bay, wings, helipad) that go up under a crane; ambulances drive the roads; GP surgeries, care homes, home-care cars, crisis bases and staff at the door show when zoomed in or with their tool on.
- **The Daily.** An audit found 289 of 400 puzzles with a turn where no card did anything, and one card winning almost every day. From puzzle #15: one card a turn, the neighbouring trusts modelled so that patients sent next door cost waits there, and a generator that rejects any puzzle with a dead turn. Puzzles #1 to #14 are unchanged.

**Model in plain English.** The main model is unchanged: the results guard holds without being regenerated. Two additions. A run changed part-way counts everything built at any point in its cost grade. The Daily now treats the other four trusts as one pool of beds from their real rows; patients a divert or transfer sends there raise 12-hour waits there by the same rule (R13) and those count against the player.

**Back-test.** Unchanged. The opening is the back-test's own no-action run, shown.

**Known weaknesses.**
- The opening shows ten years, not twenty: the bank's projections stop at 2036. It is likely too kind, because the model has no staff leaving; the end card says so.
- Changes part-way through open instantly at the end of their build time, with no cost phasing; a hospital still being built is drawn as built in planning.
- Moving ambulances follow the game's eleven simplified roads, which are no longer drawn, so close up they cross fields beside the real roads.
- Buildings, trees and fields are generated inside real shapes; care homes, surgeries and crisis bases stand where the population is, not at real addresses.
- Frame rate was measured in a headless browser with software graphics, not on a phone. The 3D download grew from 2.66 MB to about 3.1 MB.
- **`perf.js` fails on the merged build.** The 3D board's script time per frame is over budget at the 95th percentile (28 to 30 ms against 22 ms, on a 4x-slowed processor) with the new map detail; the average is within budget on a quiet machine. The 2D frame-rate line also fails (36 to 52 against 55), as it did before this build. Every other check passes; the guard is unchanged.
- Daily stakes are sometimes small and the trusts are unevenly spread across days. It stays Beta.
- A scenario's whole-NI grades can read oddly beside its stars (they are for all of Northern Ireland over a short run).

**Questions for Matt.**
1. Hospital markers now grow when zoomed in (your 6 Dec rule was the same size at every zoom). Keep?
2. Ten years in the opening, or add NISRA rows to the 2040s for twenty?
3. Should a first-time player be sent straight into the opening without tapping Design?
4. In the Daily, is it right that a divert's extra waits in neighbouring trusts count against you?
5. Five menu buttons now. Park Daily or Outbreak, or keep all five?

## 7 Dec 2026: Matt's answers to runs 2 and 3

**Decided and built.**
- One tap on a ring builds a hospital (Hospital tool on). It can still be moved or removed before Start, and Undo takes it back.
- Station counts show only with the Ambulance tool on.
- Dragging on a hospital changes general beds only; steps stay at 10 general, 2 intensive care, 4 maternity (both already so).
- Phone menu keeps the row of four buttons, with each description on a long press (already so). Frame A stays.
- Hospitals group at the home view and split at the first step of zoom; tapping a count zooms in.
- The Giant's Causeway is always shown; the cranes and the other landmarks still wait for a zoom.
- The 3D model throughout; `?flow=paper3d` stays behind its flag and is not the default.
- Linked highlighting no longer reads the words. Whatever names a hospital is marked with which hospital it is (`data-hosp`), so "County Antrim" in a line of text lights nothing. A trust's name no longer lights its hospitals.

**Left as they are (Matt).** The flaky 2D frame-rate line in `perf.js` and the 504 from the University of Kent source.

**Still open.** Matt will test the sheet's swipe on his iPhone and report separately; it is assumed fixed until then. Viewing on a phone is lower priority for now.

## 6 Dec 2026, run 3: map and menu visuals

Built from `docs/briefs/2026-12-06-playtest-run3.md`. Detail in `PROGRESS.md` (session 10, run 3). The look is written up in `docs/design/design-plan.md`; the frames and the reason for the choice are in `docs/design/style-frames/run3/`.

**What changed.** Only what the game looks like and how it moves. The "tile on a paper table" is gone: Northern Ireland's outline fills the screen, the sea has no edge and fades with distance, and the land across the border fades out instead of being greyed. The terrain is finer (0.75 km, ten height bands) and the blank patches are fixed. The menu has no card: four plain buttons on the live map (bottom on a phone, left on a wide screen), Settings as an icon, and the title's one line on tap. You can drag, turn and zoom the map from the first second. Choosing a mode is one camera flight to north-up. New landmarks (a puffin and the West Light on Rathlin, Dunluce Castle, bent beeches at the Dark Hedges) appear when you zoom in. Possible sites are hidden until the Hospital tool is on, then shown as flat rings. Hospital markers are a fixed size on screen in five bands by beds, sit on their true positions, and group into one marker with a count when they would touch. The compass is always there in play with a turn button either side. Pointing at anything that names a hospital lights that hospital everywhere else (`v1/ui/link.js`).

**Model in plain English.** Unchanged. The results guard passes without being regenerated.

**The experiment (`?flow=paper3d`).** Plan on the paper map, then the map lifts into the model for the run. It works, but I would not make it the default: the run-2 tools (dragging beds on a hospital, the rings, the change markers) now work the same in planning and in the run, and the switch changes the framing just as the player presses Start. It is a dozen lines behind the flag, kept so Matt can try it.

**Known weaknesses.** On a phone held upright Northern Ireland is wider than the screen is, so there is a lot of sea above and below it on the menu. The flight and the frame rate were measured in a headless browser, not on a real phone. Linked highlighting matches hospitals by name in the text, so a county name that is also a hospital's town (Antrim, Armagh, Down is not affected) can light that hospital. The paper map (2D) keeps its own layout and stays north-up. Rathlin is drawn from a coarse outline.

**Questions for Matt.**
1. Menu on a phone: is the row of four buttons along the bottom right, or would you rather a short column so each can show its one-line description without a long press?
2. Frame A (sea fading to pale haze) is built. Would you rather C (deeper sea, more contrast)? See `docs/design/style-frames/run3/`.
3. Hospitals group into one marker with a count when they touch. Around Belfast that is most of the time at the home view. Good, or should Belfast separate sooner?
4. Landmarks show only once you zoom in (always on the menu). Right amount, or should the cranes and the Causeway always show?
5. `?flow=paper3d`: try it. Keep the model throughout (my recommendation), or plan on paper?

## 6 Dec 2026, run 2: controls and panels

Built from `docs/briefs/2026-12-06-playtest-run2.md`. Detail in `PROGRESS.md` (session 10, run 2).

**What changed.** Only how the game is handled. Values are changed in place with steppers that speed up when held, a number you can type, and by dragging up or down on a selected hospital. The planning tabs are one tray of tools (Hospital, Ambulance, GP, Care, Mental health, Staff): with Ambulance or GP on, a tap on the map adds one and a long press takes one away. Every station shows its count, the Ambulance tool shows an 8-minute reach ring, and anything changed since the last run carries a marker ("+40 beds"). The staffing table has plain headers. The bottom sheet now answers a finger properly: three separate faults were found and fixed.

**Model in plain English.** Unchanged. The results guard passes without being regenerated.

**Known weaknesses.** The sheet fixes were tested with touch emulation at iPhone sizes, not on a real iPhone. Station counts make a phone-sized map busy around Belfast. The reach ring is small (4 km), because that is what 8 minutes is in the engine's travel times. Building storeys change every 100 beds, so a small drag changes the marker before the building.

**Questions for Matt.**
1. Does the sheet now swipe properly on your iPhone? If not, where does your finger start and what does the sheet do?
2. A hospital still takes two taps (site, then "Build a hospital here"). Should one tap build it?
3. Station counts are always shown in plan mode, as asked. Too busy on a phone? They could show only with the Ambulance tool on.
4. Should dragging on a hospital change general beds only, or the ward last touched in the sheet?
5. Is 10 the right step for general beds, and should intensive care (2) and maternity (4) keep theirs?

## 6 Dec 2026, run 1: Northern Ireland mode, 2016 to 2026

Built from `docs/briefs/2026-12-06-playtest-run1.md`. The record, with the full back-test table, is `PROGRESS.md` (session 10, run 1).

**What changed.** Northern Ireland mode is now a review of the real system from 2016/17 to 2025/26. It starts from the network of April 2016 (built from the bank), plays the real events on their real dates, and each year end offers real options from a catalogue of 23 (`bank/ni_options.csv`), several at a time, paid from two pots: building money that lapses each year, and running money. A big scheme can borrow and is repaid from later running budgets. The year end is a floating panel over a live map with the biggest problems pinned, and it shows the real figure for every year beside the player's. Pacing is slower (about a week a second), with at most four issue stops a year and headlines one at a time. Bugs 11, 12 and 13 are fixed, each with a check written first. The "I don't care what it costs" call is gone.

**Model in plain English.** The engine is the same; it now has a calendar. The player is graded against "what really happened": the same model given the real changes to beds and social care each April. Nothing was refitted.

**Back-test.** The model of the real path against real figures, 12-hour share in A&E: 3.0% against 1.0% in 2016/17, 3.3% against 6.8% in 2019/20, 27.3% against 12.4% in 2021/22, 15.5% against 21.6% in 2025/26. Direction right, size loose: too high at the start, a pandemic spike that is far too sharp, then about a third too low. Category 2 is about 30 minutes too slow before 2022. The planned-surgery list ends near 310,000 against a real 83,000, because waiting list initiatives are not modelled. All of this is shown in Sources and method.

**What data was missing.** For 2016: beds by hospital, GP capacity (only a headcount), A&E spaces, intensive care, maternity, theatres, crisis teams and crewed ambulances; today's are used and the game says so. By year: Category 2 and crew hours lost before 2019/20, and delayed-discharge bed-days for all but two years; the game shows "no published figure". Health's share of the Executive's borrowing limit is not published.

**Known weaknesses.** Doing nothing scores better than the real path, because the real system lost about 8% of its beds and the model has no staff leaving. Only beds and social care follow the real path. Eleven catalogue options cannot be applied by the model and are greyed.

**Questions for Matt.**
1. "Do nothing" grades as better than what really happened. Is that acceptable until staff leaving is modelled (v1.1), or should the par hold 2016's beds too so the comparison is only about the player's choices?
2. The back-test is loose in the early years because the calibration is frozen on 2025/26. Leave it frozen, or allow one refit against the ten-year series?
3. Waiting list initiatives are the biggest missing lever (the model's list is nearly four times the real one by 2026). Model them next?
4. The borrowing limit is the whole Executive's. Keep it as a ceiling, or assume a share for health (it would be a grade D figure)?
5. Issue stops wait for a tap in year 1 only. Right, or should they always wait?

## 5 Dec 2026: design build (the 3D board and the feel)

Built from `docs/briefs/2026-12-05-design-build.md` against `docs/design/design-plan.md`, without stopping to ask. The record is `PROGRESS.md` (session 9, 43 decisions); the report to read first is `docs/reviews/2026-12-05-design-report.md`, which ends with a ten-minute "Try this first" list.

**What changed.** Only how the game looks and feels. The main theme is now a low-poly tabletop model of Northern Ireland (`v1/ui/board3d/`): hospitals are storeys by beds, pressure shows as warm windows, an amber then red roof rim, figures waiting and ambulances held, and there are ten landmarks and a short opening. The paper map is the second theme and the automatic fallback. Under it: design tokens, two served fonts, a bottom sheet, touch gestures, one motion curve, grade stamps, memo cards, tints for Outbreak, and one system for slips.

**Model in plain English.** Unchanged. The board reads the same event log and the same daily marks as the 2D map; a check compares them on six days of a run.

**Back-test.** Unchanged: the results guard's 2,231 engine values did not move and the guard was not regenerated.

**Known weaknesses.** The 3D frame rate was never measured on graphics hardware (this machine draws WebGL in software). Belfast's hospitals overlap from far away on a phone. In 3D, pressure levels differ by colour and label, not shape. Not built: the 3D hospital cutaway, time of day, menu vignettes, info cards as swipe layers.

**Questions for Matt.**
1. Does the 3D board run smoothly on your phone, and does it ever fall back to the paper map when it should not?
2. Style frames: keep A (the plan's sage) or take C (cooler, pressure stands out more)? See `docs/design/style-frames/`.
3. Should Belfast become one cluster when zoomed out, opening on tap?
4. Is a grey stamp right for a D or E grade, given red is reserved for pressure?
5. Which of the unbuilt items matters most: the 3D cutaway, menu vignettes or time of day?

## 5 Dec 2026: overnight run (test sweep, fixes, Daily rework, visual pass)

Built from Matt's brief (`docs/briefs/2026-12-05-overnight.md`) without stopping to ask. The full record, with every decision made for Matt, is in `PROGRESS.md` (session 8); the report to read first is `docs/reviews/2026-12-05-overnight-report.md`.

**What changed.**
- A test sweep of every screen on phone, tablet and desktop found 71 faults (`docs/reviews/2026-12-05-test-sweep.md`); 41 are fixed, including all 9 that broke the game (controls off screen on small phones, results not visible, a thumbnail map on tablets, clipped numbers, small tap targets). A layout check and a results guard now run with the suite.
- Northern Ireland mode: quick beds are limited by agency nurses and recruiting abroad by the real yearly intake; every round offers beds, staff, social care and one community option; up to four decision rounds open at major events, where planned operations can be paused.
- COVID-19: no deaths are shown anywhere; one score with six parts on tap; an immunity term from the ONS antibody survey; staff absence in the three quarters with a published rate; the real intensive care surge is part of "as happened".
- Daily is now a crisis-response puzzle: one trust as it really is, 72 hours, four cards from a hand of six to eight over four turns, a solver that proves a best answer exists and that the obvious line misses it, a move-by-move review and a share line. 400 puzzles are published; the old Daily is in `archive/daily-v1/`.
- Visual pass: hospitals nudged apart, queues as dots and vans, a cutaway of each hospital's day, hatched health bars, the menu as a map cover, decision rounds as memos, headlines as a newspaper strip, the font served from the repo.

**Model in plain English (new parts).** The Daily runs one trust hour by hour as a stock of patients needing beds: arrivals and discharges from the trust's real figures, with the crisis changing them (more arrivals, closed beds, fewer discharges, blocked roads). The 12-hour-wait number comes from the same occupancy curve as the main game (rule R13), anchored so that a quiet day gives the trust's real figure. Cards add beds, staff or discharges, or send patients elsewhere; staff are the shared limit (overtime lasts a day, agency nurses a day, medics arrive on day three), which is what makes the order matter. In the COVID-19 model, the gap between a pandemic quarter's staff absence and a normal year closes a small share of beds (a quarter of the gap, grade D).

**Back-test.** The main game's back-test is unchanged: the results guard holds 2,231 values from the engine and none moved through the fixes and the visual pass (it was regenerated twice, on purpose, when Phases 3 and 4 added options). The Daily with no crisis reproduces each trust's real 12-hour waits. COVID-19 with the real measures still reproduces the real weekly admissions exactly.

**Known weaknesses.** Most Daily crisis sizes and the staff-cover rules are grade D assumptions and say so on tap. The intensive care surge is open for the whole COVID-19 run, not wave by wave. Belfast is still crowded on a phone and has no inset. The phone header is up to three rows. 30 sweep items are open (none break the game); they are listed in the report.

**Questions for Matt:** in the report, under "Top things for Matt".

## 3 Dec 2026: modes, decisions and fixes

Built from Matt's brief (`docs/briefs/2026-12-03-modes-and-decisions.md`); the full record (what changed, how each new model works, the strategy test, known weaknesses and Decisions for Matt) is in `PROGRESS.md`, session 7. In short: the game opens on a menu (Design, Northern Ireland, Daily, Outbreak Beta). Northern Ireland mode starts from today's system and stops each year for a decision with a short report against last year and NI's real figures; headlines and tempting phone calls come more often as things get worse. The Daily puzzle is a five-minute, date-seeded placement puzzle scored instantly against a solver's best. COVID-19 in 2020 lets you choose the measures (published effect ranges, grades B and C) on top of NI's real weekly admissions, with costs to schools, the economy, planned care and cancer referrals; deaths are never counted, and there is no dedication (golden rule 4 updated). The Black Death in 1348 is a grade D novelty. Also: alerts never cover the controls, Clear asks first and Undo works, tap a trust to zoom in, one health bar per hospital, three-layer info cards with a What you've learned collection, 1x/2x/4x and Save. Visual design was out of scope; the restyle is planned in `docs/FEATURES.md` (Part B).

**Model in plain English (new parts).** Northern Ireland mode pauses the same engine at each year end, applies your choice as a change to the system (beds, staff cohorts that arrive after training, care packages, GPs, crisis teams), and carries on. The COVID game turns each measure into a published cut in R, turns the difference from what really happened into faster or slower growth in admissions, and runs the hospitals through the result.

**Back-test.** Unchanged for the main game (session 6). Northern Ireland mode with no decisions reproduces NI today exactly (grades CCCC); the COVID game with the real measures reproduces the real weekly admissions exactly.

**Known weaknesses and questions for Matt:** see PROGRESS.md, session 7.

## 2 Dec 2026: v1 reaches its finish line

v1 (`v1/`) is the game; its full record (what changed, the model in plain English, the back-test against the definition of done, known weaknesses, decisions for Matt to review and the v1.1 list) is in `PROGRESS.md`, session 6. In short: Layers 0 to 7 are built and pass their checks, a 10-year run ends in a report card with a legacy line, Outbreak mode covers COVID-19 in NI (with a content note and dedication), the Black Death today and West Nile virus, the calibration is frozen, and the verification run on sources and estimates is clean (`docs/verification.md`). The sections below are the archived v4.1 game's record.

## 27 Nov 2026: v4.1, bug fixes from the playtest review

Matt asked for the bugs in `docs/reviews/2026-11-27-playtest-and-genre-review.md` (section K) to be fixed. K1–K13 and K15 are fixed; K14 is his call. No figure in the bank changed and no model rule changed, so every trial score is the same as v4 (Tier 1 par 54.4, Tier 2 par 56.1, five big 59.3 / 60.1).

| Bug | Fix |
| --- | --- |
| K1 favicon 404 | The page carries its own small icon, so the browser no longer asks for `/favicon.ico`. |
| K2 phone bar cut to "Se…", "Y…" | On a phone the bar drops filler words ("capital", "left", "of 10", "score ·"): it reads "Year 3", "fund", "a year", "NI 54". In Tier 2 and Reform the phone strip drops its little bars so all five types fit. |
| K3 end bar 45 · NI 44 v card 54 v 54 | After the tenth year the bar shows the final score and NI's final score, the same as the end card. |
| K4 54 v 54 tie | The end card gives the gap to one decimal place ("Just 0.4 points behind NI's real hospitals (53.6 against 54.0), so the second star was missed", or "Level with" / "points ahead of"). |
| K5 Royal hard to tap | A tap picks the emergency hospital first where services crowd together; tapping the same spot again steps through the rest, with a one-line hint. |
| K6 Reform hint stays after Start | The set-up hint clears when the clock starts. |
| K7 placement priced at 300 beds | A new emergency hospital is built at 300 beds or the largest size the money left allows (never below the minimum), with a hint saying so. The placement preview uses the same size. |
| K8 tutorial replays | The guided start runs once and is remembered in the browser (`localStorage`, with a fallback for this visit if storage is blocked). Later games show every patient type from the start, with a one-line reminder of the goal. |
| K9 trauma centre impossible in Reform | A department needs a hospital at least as big as the smallest real NI site running it today. A real hospital that runs that department today (the Royal, for major trauma) can now add it at its own size, as the Royal really did on 26 Oct 2020 (`mtc_opened`). Rebuild is unchanged. |
| K10 "989% full", "rota 195%" | The card leads with one word that matches the ring: **Coping**, **Stretched** (amber, past R13's threshold) or **Overwhelmed** (red, "needs about 836 beds a day but has 300 staffed"). Over 100% on the rota now reads "a full rota (195% of the standard: NI's consultants are shared across fewer emergency departments, so they go further)". |
| K11 town labels under hospitals | Town names are drawn after the services; where a service sits on a town, the name goes underneath it. |
| K12 phone map not fitted | On a tall screen the map sits just under the strip, so all the spare space is at the bottom, where the hospital card opens. The phone card is a little shorter (42% of the screen, or the free space below the map if that is more). |
| K13 set-up score 78, year 1 70 | Before Start, the target in the bar and the strip is NI's real hospitals measured the same way (a calm week before winter and before the year's event), so both numbers are like for like. The year 1 card explains the drop: "Your set-up estimate was 78… NI's real hospitals went from 81 to 69 the same way." |
| K15 same events every run | The first Rebuild in a tier uses the tested seed; each later one draws a new order of events (flu still first). NI's real hospitals are run through the same events, so the target stays fair. |

Checked with `trial.js` (unchanged results), `selftest.js` (all 30 checks pass, no console errors) and a separate run that checks each fix on a phone and on a desktop.

### Questions for Matt
1. **K14:** the "novel pandemic" event and its "Survived the pandemic" badge sit close to the no-COVID rule. Keep them, rename them (e.g. "a severe new infection") or remove them?
2. Happy for every game after the first to have new events? The catch is that two players' scores are only comparable on the same events. The planned daily challenge would fix that with one shared seed a day.

## 27 Nov 2026: v4, making it legible ("am I winning?")

Matt's playtest: the game was hard to read. Fast dots, hospitals that always looked full, no way to tell stroke patients from anyone else, and no way to know whether you were winning. Brief: `docs/briefs/2026-11-27-legibility.md`. This run builds the "Departments, Mini Metro style" item from `docs/FEATURES.md` plus the feedback items in the brief. The model's rules and numbers are unchanged apart from the two points under *Model changes*.

### What changed
1. **Patient types you can see.** Four types at Tier 1, five at Tier 2, each with its own shape and colour: emergency ● (blue), stroke ▲ (violet), heart attack ■ (teal), major trauma ◆ (rose), planned ▬ (ochre, Tier 2). The same shape is used for the moving patients, for the departments shown above each hospital and in the top strip. Colour is never the only cue.
2. **Patients go where they are treated.** A stroke patient travels to the nearest stroke unit, not the nearest hospital. A patient who passes a nearer hospital, or arrives late, leaves a thin trail. Late patients turn red. If no hospital has that department, the patient pulses red at their town. Towns that cannot get a type treated in time show small red outlines beside them, like a crowded Mini Metro station. These appear only once at least one such unit exists, and never while you are choosing where to build, to keep the map clean.
3. **The strip ("am I winning?").** A slim row under the top bar shows each patient type's share treated in time, against **NI's real hospitals in the same year with the same events** (in Reform: the 2016 network left alone). It is green when you are at or above that, amber up to 5 points below (`ui_par_band`, a new grade D display row) and red further below. Tapping a type highlights its hospitals, colours every town by whether it is reached in time, fades the other patients, and says how many a year miss out and where.
4. **A target score.** The score now reads "score · NI 69" and turns green when you are ahead of NI's real hospitals that year, red when behind. The real network is run through the same 10 years (same seed and events) with no player action (`parRun` in `model.js`). Tier 1 par: **54.4**, Tier 2: **56.1**.
5. **Pressure rings mean something.** The ring fills with bed occupancy. It is grey while comfortable, amber from R13's threshold (85%, where 12-hour waits start to climb) and red and pulsing when there are more patients than staffed beds. "Full" is no longer the same as "failing".
6. **Departments added independently.** Stroke, heart attack and trauma can be added in any order, each with its own Add or Remove, its shape, cost, minimum size and a live line: "On your map: heart attacks in time 0% → 78%, about 7 fewer avoidable deaths a year, score +11.4". The tray tool is now **Departments** ("Units" on a phone): tap a hospital to open its card.
7. **Placement preview.** While choosing a town (hover with a mouse, or drag on a phone), the hint shows what a service there would change: score before → after, the patient types it moves, people newly within an hour, build cost, and "over budget" if you cannot afford it.
8. **Guided first minute, one type at a time.** Place a hospital (emergency circles only) → size it (the ring explained) → strokes appear, add a stroke unit → heart attacks and trauma appear, aim for green, Start → "beat NI's real hospitals". Skipping shows everything.
9. **Clear win condition.** The end card gives 1–3 stars: ★ keep it running 10 years (the Department does not step in); ★★ beat NI's real hospitals over the 10 years; ★★★ do that and, in year 10, treat every type in time at least as well as they would. Year cards show "Ahead of / Behind NI's real hospitals", a you · NI row for each type, and a one-line nudge naming the worst type and district (e.g. "Strokes in Mid Ulster are not reaching a stroke unit in time: 64% against 94%").
10. **Intro and How to play** state the goal and give the shape key.

### Model changes
- **Departments are independent.** `svc.u = { stroke, heart, trauma }` replaces the stacked `spec` count (older callers passing `spec: n` are converted). Today's and 2016's real networks now take each site's actual units from the map data rather than assuming a heart centre implies a stroke unit.
- **Specialist running costs.** `cost_spec_heart` (£6.6m) and `cost_spec_trauma` (£15m) are labelled "on top of" the other units, so each is now charged as that unit's own cost. Before, they were read as cumulative totals, and the hospital card's "£4.0m/yr for heart" disagreed with the model. A hospital with all three now costs £24.2m a year in specialist teams (was £15m). Logged in `bank/changelog.csv`. Effect on calibration: today's modelled running cost is £2,918.6m (was £2,906.8m). Trial scores are unchanged to one decimal place.

### Trial scores (final, Tier 1 / Tier 2) against the new target
| Strategy | Tier 1 | Tier 2 | Beats NI's real hospitals? |
| --- | --- | --- | --- |
| NI's real network (par) | 54.4 | 56.1 | — |
| Five big hospitals | 59.3 | 60.1 | yes |
| One giant | 49.6 | 49.6 | no |
| Twenty small | 44.2 | 47.6 | no |
| One default ED | 25.1 | 24.5 | no |

The target is meaningful: a sensible network of a few well-sized hospitals beats it, while spam, one giant site or doing little do not. Reform back-test unchanged (left alone, final 74.1).

### Known weaknesses
- Moving shapes are not to scale. Rare types (strokes are about 1 in 100 emergency visits) are drawn far more often so they can be seen. The Sources sheet and each type's "How this works" say so.
- "Treated in time" for major trauma means "reaches a major trauma centre busy enough to give the survival benefit" (R05). The model has no trauma travel window, so trauma shows 100% as soon as one busy enough centre exists.
- The placement preview covers emergency hospitals, urgent care, hubs, community care and GP access. For departments, the preview is on the hospital card.
- Ward-level detail is still missing: ICU and maternity have no evidence-backed effect yet.
- Everything from v3's list still applies (Reform 12-hour waits, bounds not enforced where units differ, town-only placement).

### Questions for Matt
1. Is "beat NI's real hospitals" the right target, or would you rather a fixed score to aim for?
2. Do the five shape and colour pairs read clearly on your phone? The rose ◆ and brick red are the closest pair.
3. Should the dots be closer to real proportions (fewer strokes) now that the strip carries the numbers?
4. Is the third star (every type at least as good as NI in year 10) too hard, or about right?
5. Next: the small test squad from the brief (exploit bot and design critic first), or another round of your own playtesting?

## 27 Nov 2026: v3, the playtest fixes and Reform mode

All nine items from Matt's 27 Nov playtest are built, tested and pushed, one commit each.

### What changed
1. **Free planning phase.** Before Start, drag any placed service to another town, resize it or remove it. Removing refunds its build cost in full. After Start, services stay put; building costs the capital fund and takes time.
2. **Two budgets.**
   - *Check first (what v2 did):* v2 had no build budget. It turned building costs into a hidden yearly charge (5.5% of the capital cost) added to running costs, and the only budget was today's running cost plus 5%. Matt's three 1,200-bed hospitals broke it mainly because 3,600 beds cost more to **run** (about £2.8bn a year) than today's 3,117 modelled beds; the hidden building charge was only £152m of that.
   - *Now:* a one-off **build budget** of £2.74bn, the capital cost of today's real network at the bank's prices (EDs, beds, urgent care units, hubs). Whatever is left at Start becomes a **capital fund** paid out in equal shares over the 10 years. Builds after Start take `build_weeks_major` (52 weeks; hospitals and hubs) or `build_weeks_minor` (26 weeks; everything else, and extra beds). The **running budget** is today's running cost × `budget_rebuild` (5% headroom), rising 1% a year. Running costs no longer include any building charge.
3. **Budget that bites (R39).** An overspend becomes debt with 5% interest; half the debt is taken off next year's budget; if the debt passes 10% of the yearly budget the Department steps in and the run ends, and the lost years score nothing. This replaced cutting planned work to cover an overspend.
4. **Bed slider.** 50 to 1,200 beds in steps of 25, with live build cost, running cost and people served.
5. **Default units by size.** The hospital card says what it includes (a 24/7 emergency department, its beds, the consultants and nurses it needs) and lists the specialist units up front: what each does, its yearly cost, a live estimate of its effect on your map, and its minimum size. Minimum sizes come from the smallest NI hospital running each unit today (map data): stroke unit 150 beds (South West Acute), heart attack centre 375 (Altnagelvin), major trauma centre 800 (Royal Victoria). ICU and maternity are not added: the bank has no evidence-backed effect for them yet.
6. **Accessible placement.** Services go in towns (the 60 largest settlements, 2021 Census); valid towns light up while placing or moving, and drops snap to the nearest. Road distance is not used because the map's roads are simplified to about ten corridors, which would wrongly exclude towns such as Larne, Newcastle and Limavady.
7. **Learning to play.** Guided first turn: place a hospital, size it, add a stroke unit, press Start. Each tool explains itself the first time it is picked. The How to play card covers towns, the slider, the two budgets and debt.
8. **Rule bounds.** Each rule's `min_effect`/`max_effect` is enforced where the game computes the same quantity: R01 travel minutes, R10 cost per ED visit, R11 consultants per ED, R12 weekly suspension chance, R13 12-hour share, R16a visits avoided, R17 GP effect, R20 ambulance capacity lost, R29 season multiplier, R30 yearly list change. Not enforced where the game uses a different quantity from the bank's effect unit: R02, R04, R07 (game uses in-time thresholds, not outcome curves), R05 (odds multiplier applied once), R15 and R24 (bank unit is care-home-linked delays only), R21 (game shifts journey minutes; bank unit is Category 2 response time), R26 (game uses £ per WTE). Visible effect: a bad network's waiting list can now grow by at most 40,000 a year.
9. **Reform mode, first version.** Start from NI's real 2015/16 network in the bank: nine adult Type 1 EDs at their 2015/16 acute beds, Lagan Valley and Downe (Type 2, limited hours) and the Type 3 sites as urgent care, stroke units and heart attack centres as they were (Daisy Hill keeps its stroke unit; its stroke admissions moved to Craigavon only in May 2023), and no major trauma centre (it opened in October 2020). The real Executive gaps (9 Jan 2017 to 11 Jan 2020, 3 Feb 2022 to 3 Feb 2024) lock new hospitals, closures and bed changes; smaller services can still go ahead (R34 now on). A capital fund of £135m a year: the bank's 2025/26 capital budget scaled to the map's share of spending. Running budget: what the 2016 network costs to run, rising 1% a year. Each year and at the end you see **you · left alone · real** for 12-hour waits and the outpatient list, and your score against the same network left alone.

New bank rows (all grade D, logged in `changelog.csv`): `build_weeks_major`, `build_weeks_minor`, `debt_interest`, `debt_repay_share`, `debt_floor`, `ed_beds_min`, `ed_beds_max`, `ed_beds_step`, `ed_beds_default`. New rule R39. Updated: R38 (two budgets), R34 (on), `budget_rebuild` relabelled as running-budget headroom.

### Reform back-test (the real 2015/16 network left alone)
| Year | 12-hour waits, model | real | Outpatient list, model | real |
| --- | --- | --- | --- | --- |
| 2016/17 | 17.9% | 1.0% | 247,049 | 253,093 |
| 2018/19 | 15.8% | 3.7% | 320,288 | 288,754 |
| 2020/21 | 22.8% | 7.4% | 400,288 | 347,518 |
| 2022/23 | 29.4% | 16.3% | 480,288 | 401,201 |
| 2025/26 | 39.8% | 21.6% | 600,288 | 510,680 |

The list tracks reality within about 15%, because planned capacity is calibrated so that, left alone, it grows by the real 2016–2023 average (26,579 a year). The 12-hour waits do not: they start far too high and end too high, because the bed-occupancy rule (R13) cannot explain the 2016–2026 rise. Scoring against the same model left alone cancels most of that bias, and the real figures are shown beside the model's so players can see the gap.

### Rebuild trial scores (final score, Tier 1 / Tier 2)
Five big hospitals 59.3 / 60.1; one giant 49.6 / 49.6; twenty small 44.2 / 47.6 (and over the build budget at 2,850 vs 2,740); one default ED 25.1 / 24.5. Overspending £680m a year: the Department steps in after year 1 (final 4.7).

### Known weaknesses
- Reform's 12-hour waits (above). Reform replays only the Executive gaps; strikes, the pandemic year, encompass and the hospital network decision are in the bank as dates but not yet in the game. Reform's budget rises 1% a year in real terms rather than following the real (cash) budget series.
- The build budget has no capital cost for specialist units (only running costs), so units are cheap to add before Start.
- In Reform, three community care services cost more than their modest bed effect saves, so they lower the score: that is what the evidence in the bank says, but it may surprise players.
- Placement is town-only; travel-time scoring of sites is a later step.
- 68 of the 154 numbers the game now reads are grade D assumptions (26 A, 18 B, 42 C).

### Questions for Matt
1. Is a 10% debt limit before the Department steps in about right, or should overspending be tolerated longer?
2. In Reform, should hospital changes really be fully locked during the Executive gaps (3 years, then 2), or just slower and more expensive?
3. Should specialist units have a build cost as well as a running cost?
4. Reform v1 skips the pandemic year. Leave it out (politically awkward), or replay it as the real falls in activity?
5. Are 52 weeks to build a hospital mid-run and 26 for smaller services the right pace for a 10-year game?

## Earlier

### 27 Nov 2026: one data bank

The game now reads the master data bank in `bank/`. The temporary run 2 bank (`data/`) and the script that generated it (`src/gen_data.js`) are gone.

### What changed
- **Wiring, not numbers.** `src/figmap.js` says which bank row(s) each game number comes from (for example `nnh` → `curve_deaths_from_long_ed_waits_nnh`). It holds ids and unit conversions only (per cent → share, £ → £m), no values. Age-band figures are read from the six per-band bank rows.
- **74 of the game's 137 numbers** already had an equivalent in the bank and now read it. The other **63** (mostly run 2 assumptions: reaches, event sizes, building costs, badges) were added to `bank/figures.csv` with their source and grade, and logged in `bank/changelog.csv`.
- **Rules.** `bank/rules.csv` gained two columns: `status` (on / off / not used; the game skips anything not "on") and `game_formula` (how the current game applies the rule, which is sometimes simpler than the bank's full formula). The method sheet now shows both.
- **Rule ids now follow the bank.** Run 2 had reused some ids for different things. Agency staff is R26 (was R28), seasons R29, the waiting list R30 (was R29). Three Rebuild-mode rules that had no bank rule were added: **R36** headline score (was R35), **R37** random yearly events (was R34), **R38** Rebuild budget and building charge (was R32).
- **Build.** `node src/build.js` now writes `index.html` at the repo root. The page reads `bank/*.csv` when it opens. A copy of the 186 bank rows it uses is built in as a fallback (for opening the file directly, or as a Claude artifact).
- `scripts/check_bank.py` now checks the two new rule columns. A rule that is on must say how the game applies it.

### Values that changed (the bank's value is now used)
| Game number | Run 2 value | Bank value | Why the bank wins |
| --- | --- | --- | --- |
| Winter bed demand | 1.10 | 1.09 | Bank is derived from NI data (C); run 2's was an assumption (D) |
| Summer bed demand | 0.95 | 0.94 | As above |
| Share of avoidable ED visits an urgent care unit catches | 0.70 | 0.50 | Both assumptions; the bank is the master. Its range is 0.2 to 0.7 |
| ED visits avoided per urgent care attendance | 0.200 | 0.205 | Same study, unrounded |
| ED visits cut per 10 points of GP continuity | 1.30% | 1.26% | Same study, unrounded |
| Health resource budget | £8,410m | £8,409.7m | Unrounded |

### Trial scores before and after (final score, Rebuild mode)
| Strategy | Tier 1 before → after | Tier 2 before → after |
| --- | --- | --- |
| Five big hospitals | 57.1 → 56.7 | 56.3 → 55.9 |
| One giant hospital | 48.9 → 48.5 | 48.5 → 48.1 |
| Twenty small hospitals | 40.6 → 41.2 | 45.8 → 46.4 |
| One default ED | 24.5 → 24.3 | 24.2 → 24.0 |
| Nothing | 0.3 → 0.3 | 0.4 → 0.4 |

Scores move by less than a point. Avoidable deaths rise by about 2 to 6% across strategies. That is mostly the urgent care change: with real NI urgent care units catching fewer patients, the calibration sees about 5% more ED visits (695k → 734k). The 12-hour-wait curve then refits slightly steeper (k 12.7 → 13.9), so every network has a few more long waits. The calibration still reproduces today's 21.6% waiting over 12 hours and 95.4% occupancy (published 95.7%).

### Tests
- `python3 scripts/check_bank.py`: all checks pass.
- `node src/trial.js`: all strategies complete; the bank fits (137 figures, 40 rules).
- `node src/selftest.js` (Playwright; desktop and phone): the page fetches `bank/` at runtime, the tutorial works, numbers open their source, a full 10-year run completes, no overflow, no console errors. Opening `index.html` directly uses the built-in copy without errors.

### How the model works (plain English)
Each week, people across NI create demand by age (ED visits, bed days, strokes, heart attacks, severe injuries, care needs, planned referrals). They go to the nearest services by travel time. Beds fill up. Above 85% full, 12-hour waits climb steeply, and long waits for admitted patients are linked to extra deaths. Specialist patients count as treated in time only if a capable centre is close enough. Care capacity frees beds, urgent care and GP access take a little pressure off EDs, and hubs protect planned care. Rotas, staff, costs and a yearly event shape the 10 years. The score weighs deaths prevented, care in time, staff kept and budget balance, times value for money.

### Known weaknesses
- `admit_share` reads the bank's share of ED attendances admitted (16.1%) but the game uses it as the share of 12-hour waiters admitted. Run 2 made the same approximation. Check whether a better bank row exists.
- Three numbers are in the bank but not read by the model yet: `stroke_death_30`, `stemi_death_30` (the time-gradient curves; the game uses simple in-time thresholds) and `budget_real`.
- Several bank rules are richer than the game: R02 and R04 have time-benefit curves the game reduces to 60- and 90-minute thresholds. The method sheet shows both.
- Badge thresholds differ from the spec. The spec's "Fairest map" uses a 15-minute travel gap; the game uses a 10% outcome gap.
- 61 of the 137 numbers the game uses are grade D assumptions.

### Questions for Matt
1. Happy for the bank's 0.5 urgent care capture (instead of 0.7) to stand? It makes urgent care units a bit less powerful.
2. Should the game move from in-time thresholds to the bank's time-benefit curves for stroke and heart attack? It's more accurate but harder to explain on screen.

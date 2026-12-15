# Catchment: next tasks (each one short Claude Pro session)

Start a session with: "Repo matthewmeredith4-bit/catchment. Read CLAUDE.md and docs/NEXT.md, do task N only, run the checks CLAUDE.md lists, commit and push to main."

The game is a v1 health-system simulation of Northern Ireland on a 3D map: Design, Scenarios, Northern Ireland 2016–2026 and Seven Days (Beta, with COVID-19 as its long case). Live at https://matthewmeredith4-bit.github.io/Catchment/. Status: frozen after the 12 Dec go-live unless Matt decides otherwise in his project cull.

1. **Play 10 minutes on your phone** (Matt): check the sheet swipe on a real iPhone and add anything wrong to the changes list.
2. **No A&E, no "A&E overflowed".** A hospital with no A&E (Newtownards in 2016) should get a "Wards full" issue stop with its reason, not "A&E overflowed" (`v1/ui/ni.js` around line 67; `v1/ui/app.js` `showBanner`).
3. **COVID-19 result note shown twice.** Show the one-line note once on the COVID-19 result screen.
4. **Daily goal line spacing** on phones (`goalLine` / `goalText`, `v1/ui/daily.js`).
5. **Paper-map fallback still shows green squares** for sites; use the 3D markers' style.
6. **White town houses** on the map are still too plain (the hospital-site buildings are already gone).
7. **Care, Mental health and Staff choices show nothing on the map**: give each a visible change.
8. **Upright phone**: Northern Ireland should fill the screen (sea above and below now).
9. Bigger jobs (one overnight run each, only if Catchment survives the cull): the Daily redesign and the immersion pass (laptop opening, inbox and news pressure, the Mater and the Royal, ICU surge and staff absence in outbreaks).

## After the 14 Dec 2026 build (session 11)

Done from the list above: 6 (town houses), 7 (Care, Mental health and Staff show on the map) and the Daily redesign in 9. Still open: 1, 2, 3, 5, 8.

10. **Play it on a real phone** (Matt): the new map's frame rate was only measured with software graphics.
11. **Ambulances on the real roads**: route them along `board.geo.lines` (they follow the old simplified roads, which are no longer drawn).
12. **Hosting**: `v1/detail.js` must be published beside `v1/index.html`.
13. Ideas not yet chosen: `docs/FEATURES.md`, section 8.
14. **3D frame time**: `perf.js` fails its 3D script-time line at the 95th percentile (28 to 30 ms against 22 ms) since the map detail. Profile `v1/ui/board3d/detail.js` and `labels.js` (611 place names) and bring it back under budget.

Done 15 Dec 2026: 11 (ambulances on the real roads) and 14 (3D frame time, now 18 to 22 ms at the 95th percentile against 22 ms).

15. **Seven Days** (built 15 Dec 2026): play it and say whether one card a day over seven days is the right length, and whether standing reads as fair. More crises are listed in `docs/FEATURES.md`, section 10.
16. ~~Sources a person should open~~: done 16 Dec 2026 (read in a browser; Synnovis and strike figures are in the bank).

## After the 16 Dec 2026 build (session 13)
17. **Seven Days**: play a strike week. Is the choice between emergency cover and day-case lists clear from the cards alone?
18. ~~Day cases in other crises~~: done 16 Dec 2026. Every crisis that stops planned lists stops day-case lists in the same share.
19. **2D frame rate**: the 2D replay now does less work a frame; see NOTES.md for the performance check's result on the test machine. It still needs measuring on a real phone.

## Before going public (16 Dec 2026, later)

Done the same day: 2 (wards full where there is no A&E), 3 (the COVID-19 note shown once), 4 (the Daily is deleted), and the launch review's fixes (see `NOTES.md`).

20. **Go live: merge `claude/keen-gates-yvihyy` into `main`** (Matt's decision). Until then the public site is the 12 Dec version.
21. **A real phone** (Matt): the sheet's swipe on an iPhone, the 3D frame rate, the autosave on reload, and the "Short of staff" line after adding beds.
22. **Northern Ireland mode's calibration**: even making no decisions ranks "Better than the model of what really happened". The model's real path overshoots the real waiting list (309,695 against 82,568 by March 2026). Look at the 2016 path's list growth (rule R30's uplift from a 2016 start) before trusting the rank.
23. **COVID-19 on the 2020 network and demand**: it runs on today's network, so 2020's A&E pressure reads about 24% against 6 to 9% in Northern Ireland mode. Consider the 2019/20 network from `v1/systems/ni_2016.json` plus the real changes to 2020.
24. **Small-screen clutter**:
    - ambulance counts around Belfast;
    - labels in the ransomware close-up;
    - the phone report (about three screens);
    - the six-column staff table.
25. **A licence for Matt's code** (MIT or all rights reserved), and whether About names him.


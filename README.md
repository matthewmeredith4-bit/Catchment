# Catchment

An educational browser game about Northern Ireland's health and social care system, played on a map of Northern Ireland. Every number in the game comes from a sourced, graded data bank, and every number can be tapped to see where it comes from.

**Play:** <https://matthewmeredith4-bit.github.io/Catchment/>

Four ways to play:
- **Design**: change the hospital network and run it for ten years against Northern Ireland today.
- **Scenarios**: short challenges on the same model.
- **Northern Ireland**: rerun 2016 to 2026, choosing each year from options that were really on the table.
- **Seven Days**: get one trust through one crisis modelled on a real event somewhere in the world. COVID-19 in 2020 is the long case.

Catchment runs a simplified model. Its results show what the model gives for a player's choices; they are not forecasts, official figures or advice. It is an independent project and is not made by, linked to or endorsed by the Department of Health, the health and social care trusts, the Northern Ireland Ambulance Service or any other public body. Newspapers, headlines and callers in the game are invented.

**Found a mistake or a wrong figure?** Open an issue: <https://github.com/matthewmeredith4-bit/Catchment/issues>.

## In this repository
- `v1/`: the game. Open `v1/index.html` in a browser (the root `index.html` redirects there). It is built by `node v1/build.js`.
- `bank/`: the data bank, every figure with its source, link and grade. `bank/README.md` explains how to change a figure without any coding.
- `NOTICE.md`: third-party material and its licences (OpenStreetMap, Open Government Licence, fonts, three.js).
- `BRIEF.md`, `PROGRESS.md` and `v1/README.md`: how the model works. `NOTES.md`: what changed, known weaknesses and open questions.
- `CLAUDE.md`: the project rules, layout and checks, for working on it with Claude Code.
- `archive/`: older versions, kept for reference.

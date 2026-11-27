# Catchment v2 game (run 2, 27 Nov 2026)

Rebuild mode, Tiers 1 and 2. Ordnance Survey paper map theme.

- `dist/catchment/game/index.html` is the standalone page for GitHub Pages. Commit it as `catchment/game/index.html`.
- At runtime it reads `../data/figures.csv` and `../data/rules.csv` (the data bank), then `data/*.csv` beside the page, then a snapshot built into the page. It strips the byte-order mark.
- Run 2 could not open the GitHub repo, so `data/figures.csv` and `data/rules.csv` here are a snapshot rebuilt from the v0 data pack and the run 1 notes. Their ids differ from the run 1 bank. Until the two are reconciled, commit these two files as `catchment/game/data/` so edits to them change the game.
- Rebuild after editing source: `node src/gen_data.js && node src/build.js`. Test: `node src/trial.js` and `node src/selftest.js`.
- `src/model.js` holds the rules (no constants), `src/ui.js` the map and interface (one THEMES object holds every colour), `src/geo.json` the map geometry.

# Catchment source

- `figmap.js`: which bank rows each game number reads (ids and unit conversions only).
- `model.js`: the weekly model. Reads numbers by game key and checks rules by id; no constants.
- `ui.js`: map and interface. One `THEMES` object holds every colour. Loads `bank/*.csv` at runtime.
- `geo.json`: map geometry. `style.css`, `body.html`: page shell.
- `build.js`: builds `index.html` at the repo root (and `dist/artifact.html` for the Claude artifact).
- `trial.js`: scripted Rebuild strategies, printed scores. `selftest.js`: headless browser checks (needs Playwright).

Build and test: `node src/build.js && node src/trial.js && node src/selftest.js`, plus `python3 scripts/check_bank.py` after editing the bank.

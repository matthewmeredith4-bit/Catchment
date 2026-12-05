# Daily v1 (archived 5 Dec 2026)

The first Daily puzzle (session 7, 3 Dec 2026): place A&E hospitals, a stroke unit and ambulance bases in one trust area with one twist,
scored on minutes to the right door. Replaced on 5 Dec 2026 by the crisis-response Daily (`v1/engine/daily.js`, `v1/ui/daily.js`,
`v1/daily/`). Kept for reference only; nothing here is built into the game. The puzzle numbering (`v1_daily_epoch` in the bank) carries on.

- `engine_daily.js`: the old model and solver (was `v1/engine/daily.js`).
- `ui_daily.js`: the old screen (was `v1/ui/daily.js`).
- `check_daily.js`: its check (was `v1/checks/daily.js`).

Its design rows in the bank (`v1_daily_*`, grade D) stay in `bank/figures.csv` so this code can still be read against them; only
`v1_daily_epoch` is still used by the game.

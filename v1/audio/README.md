# Catchment sounds

Sound is **off by default** and turned on in Settings.

There are **no audio files** in the game. Every sound is made in the browser with the Web Audio API by `v1/ui/sound.js`: short bursts of filtered noise and soft sine or triangle tones, shaped to sound wooden and tactile. So there is nothing to download (0 KB against the 50 KB a sound limit) and nothing to license.

| Sound | Used for | How it is made |
| --- | --- | --- |
| `click` | any button | 35 ms band-passed noise at 2.4 kHz with a falling 520 Hz triangle tap |
| `tick` | slider round numbers, toggles | 20 ms narrow noise at 3.6 kHz |
| `thunk` | a building lands | a 150 → 70 Hz sine drop with a short noise body |
| `slide` | the sheet snapping | 160 ms noise sweeping 0.9 → 2.6 kHz, like paper |
| `slip` | a headline or message arriving | 140 ms noise sweeping down |
| `stamp` | a decision approved, a grade landing | a 110 → 60 Hz thud with noise |
| `ring` | a call coming in | two quiet two-note rings (620 and 775 Hz) |
| `swell` | a hospital overflowing | a low 98 + 147 Hz swell, under half a second |
| `chime` | a year ending | 660 and 990 Hz, soft |
| `good` | a good result | two rising notes |
| ambience | a run in progress | looped low-passed noise (wind); the filter opens and the level rises slightly with pressure |

Source and licence: written for Catchment on 5 December 2026 as part of the design build. The recipes above are original and are released under CC0 1.0 (public domain) with the rest of this folder.

Rules (from `CLAUDE.md` and the design plan): all sounds are quiet and under half a second; sound is never the only signal for anything; **no sound is ever tied to deaths** or used to score a bad outcome.

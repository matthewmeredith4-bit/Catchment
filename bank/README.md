# The Catchment data bank

This folder is the single source of truth for the game. The game holds no
numbers of its own: it reads everything from the three files here. You can
read, check and change them with nothing more than a web browser.

| File | One row per | What it is for |
| --- | --- | --- |
| `figures.csv` | Fact | Every number or dated event the game uses, with its source and a grade |
| `rules.csv` | Assumption the game makes | How one thing affects another, in plain English, with the evidence behind it |
| `changelog.csv` | Change | A diary of what was changed, when, why and by whom |

All three open in Excel or Google Sheets (File, Open or Import). They are
plain text, comma-separated, with one header row.

`figures.csv` is large (about 3,200 rows), so GitHub shows it as plain text
rather than a neat table. To browse it comfortably, click **Download raw
file** and open it in Excel or Google Sheets. `rules.csv` and `changelog.csv`
are small and GitHub shows them as tables you can search.

## The columns

**figures.csv**

| Column | Meaning |
| --- | --- |
| `id` | A unique short name, lower case with underscores. Rules refer to figures by this name, so never change an id that a rule uses |
| `label` | What the figure is, in words |
| `value` | The number (or a date for events, or text such as a list of hospitals). `not published` means we looked and no figure exists |
| `unit` | What the number counts: people, %, £, minutes and so on. Event rows say `event` |
| `year_or_period` | The year or dates the figure covers |
| `geography` | Northern Ireland, a trust, a hospital, or England/UK where a figure is borrowed |
| `grade` | A, B, C or D (see below) |
| `source_title`, `source_url` | Where it comes from |
| `table_or_page` | Where to look inside the source |
| `date_checked` | When the source was last opened |
| `notes` | Caveats, and the sum for any derived figure |

**rules.csv**

| Column | Meaning |
| --- | --- |
| `id` | R01, R02 and so on |
| `rule_plain_english` | The rule as you would explain it to a friend |
| `formula` | The full sum from the model spec. It ends with "Effect unit:", which says what `min_effect` and `max_effect` are measured in |
| `figure_ids_used` | The figures the rule draws on, separated by semicolons. Each must exist in `figures.csv` |
| `evidence_title`, `evidence_url` | The study or report the rule rests on |
| `strength` | `solid`, `direction only` or `speculative` (see below) |
| `min_effect`, `max_effect` | The smallest and largest result the rule may ever produce. (The current game does not enforce these bounds yet; see the fix list in CLAUDE.md) |
| `mechanic` | The part of the game that uses the rule |
| `tier` | The difficulty tier at which the player first controls it (1, 2 or 3). At lower tiers it runs on autopilot |
| `status` | `on`, `off` or `not used`. The game only applies rules that are `on`, so this is the switch for a rule |
| `game_formula` | How the current game actually applies the rule. Sometimes simpler than `formula` (for example a 60-minute threshold instead of a full time curve). Required when the rule is `on` |

Which bank rows feed which number in the game is set in `src/figmap.js` (ids only, no numbers).

**changelog.csv**: `date`, `file`, `row_id`, `old_value`, `new_value`,
`reason`, `by`.

## Grades and strengths

Every figure has a grade:

| Grade | Meaning |
| --- | --- |
| **A** | A published Northern Ireland figure |
| **B** | A UK, England or international figure applied to NI |
| **C** | Worked out from published figures; the sum is in `notes` |
| **D** | An assumption. Nobody has published this number |

Every rule has a strength:

| Strength | Meaning | What the game does |
| --- | --- | --- |
| **solid** | Good evidence for both the direction and the rough size | Uses it as written |
| **direction only** | Good evidence that it happens; the size is approximate or comes from elsewhere | Uses it, shows the caveat on tap |
| **speculative** | Thin or contested evidence, or an assumption | Shows a "speculative" tag and keeps the effect small |

Ids that start `v1_` are read by the v1 core engine (`v1/`): figures it needed that the bank did not hold, and its design settings. Within those, `v1_dly_` rows belong to the Daily crisis puzzle (added 5 Dec 2026: 59 rows, most of them grade D sizes for crises and cards, each saying so in its notes) and `v1_cv_` rows to the COVID-19 measures game (the same night added the immunity, staff absence and score rows). No rule was added on 5 Dec 2026: the Daily uses R13 and R20 as they stand. Ids that start `event_` are dated real events for Reform mode. Ids that start
`bt_` are back-test targets: real figures the model must roughly reproduce
when the player does nothing. `bt_..._tol_low` and `bt_..._tol_high` are the
lowest and highest values that count as "roughly".

## How to change a value on GitHub's website

1. Go to <https://github.com/matthewmeredith4-bit/catchment> and sign in.
2. Make sure the branch menu (top left) says `main`.
3. Click `bank`, then the file (for example `rules.csv`).
4. Click the **pencil** icon (top right of the file) to edit.
5. Press **Ctrl+F** (Cmd+F on a Mac) and type the row's `id` to jump to it.
6. Change the value. Keep the commas exactly as they are. If a cell contains
   a comma, the whole cell must stay inside "double quotes".
7. Click **Commit changes...** (the green button, top right).
8. Write a few words on what you changed, make sure "Commit directly to the
   `lab/catchment` branch" is selected, and click **Commit changes**.
9. Open `changelog.csv` the same way and add one line at the end:
   `2026-12-01,rules.csv,R15,-0.85,-0.80,Newer study,Matt`
   then commit that too.
10. Click the **Actions** tab. Within a minute or two a run called "Catchment
    data bank check" shows a green tick (all good) or a red cross. Click a
    red cross to read what is wrong, in plain English, for example
    "rules.csv 'R15': figure id 'xyz' is not in figures.csv".

Prefer a spreadsheet? Download the file, edit it in Excel or Google Sheets,
save it as **CSV UTF-8 (comma delimited)**, then on GitHub use **Add file,
Upload files** in the `data` folder to replace it.

Things that break the check, so are worth avoiding:

- two rows with the same `id`;
- a rule that names a figure id which does not exist;
- a grade other than A, B, C or D, or a strength other than the three above;
- `min_effect` larger than `max_effect`;
- the four score weights no longer adding up to 1;
- changing a figure so far that the do-nothing back-test drifts outside its
  tolerance (that is the check doing its job: either the change is wrong, or
  the tolerance or a rule needs a reasoned update).

## Which rule drives which part of the game

| Game mechanic | Rule ids | Strength |
| --- | --- | --- |
| Travel and catchments | R01 | solid |
| Demand: population and ageing | R28 | solid |
| Demand: seasons | R29 | direction only |
| Demand: deprivation (inactive until NI data is added) | R18 | direction only |
| Emergency departments: outcomes, size and cost | R06, R10 | speculative (R06), solid (R10) |
| Minor injury units | R16a | speculative |
| Stroke: time to treatment | R02, R03 | direction only, solid |
| Stroke: unit size | R07 | direction only |
| Heart attack: time and centre size | R04, R08 | direction only, solid |
| Major trauma | R05, R05a | solid, speculative (off by default) |
| Specialist surgery | R09 | solid |
| Workforce: minimum rotas and rota failure | R11, R12 | solid, speculative |
| Workforce: retention | R27 | speculative |
| Workforce: training pipeline (tier 3) | R25 | solid |
| Workforce: agency premium (tier 3) | R26 | solid |
| Beds and ED waits | R13, R14, R31 | direction only |
| Social care and discharge | R15, R24 | direction only, speculative |
| The flow chain (social care to discharge to beds to ED to ambulances) | R23, joining R15, R24, R13, R20, R21 | direction only |
| Ambulance handovers and response | R20, R21, R22 | direction only, speculative, direction only |
| GP access and continuity | R17, R19 | direction only (R19 inactive) |
| Planned care: waiting lists and elective hubs | R30, R16 | direction only, solid |
| Budget and costs | R32, R33, R10, R26 | solid |
| Events (Reform replay, pandemic) | R34, R35 | speculative, solid |
| Headline score | R14, R31, R27, R30 plus the `score_` figures | see `../MODEL_SPEC.md` |

## Where the figures came from

- **The v0 data pack** (27 Nov 2026), migrated in full apart from map
  geometry and long text: about 2,400 rows covering today's network, demand
  rates, evidence, costs, time series and back-test targets. Its figure ids
  begin `net_`, `site_`, `dem_`, `rate_`, `staff_`, `cost_`, `ni_`, `ts_`,
  `curve_`, `travel_`, `pop_` and `bt_`. Their labels are machine-made from
  the pack's field names, so some read a little stiffly.
  The pack itself was a private working file and is not published; rows
  that cite it link here, and each shows its working in its notes.
- **Run 1 research** (27 Nov 2026): the 2016 baseline and yearly paths
  (beds, workforce, GPs, care homes, budget, population, ambulances), the
  dated events, and the evidence for the GP, handover, training and agency
  rules. Every source was opened; a sample of twelve headline figures was
  re-checked independently and all matched.

Known gaps are listed in `../MODEL_SPEC.md`, section 7.

## Checking the bank yourself

Anyone with Python can run the same check GitHub runs:

```
python3 scripts/check_bank.py
```

It needs nothing installed beyond Python itself.

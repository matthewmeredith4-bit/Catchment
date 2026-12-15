#!/usr/bin/env python3
"""Catchment data bank check.

Run from anywhere:  python3 catchment/scripts/check_bank.py

Part 1 validates the three CSV files in bank/.
Part 2 runs a simple do-nothing back-test: it recomputes a handful of headline
numbers from the bank's own figures and rule parameters and checks that each
lands inside the tolerance band stored in the bank (rows whose id starts bt_).

Python standard library only. Exit code 0 = pass, 1 = fail.
"""
import csv
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "..", "bank")

FIG_COLS = ["id", "label", "value", "unit", "year_or_period", "geography", "grade",
            "source_title", "source_url", "table_or_page", "date_checked", "notes"]
RULE_COLS = ["id", "rule_plain_english", "formula", "figure_ids_used", "evidence_title",
             "evidence_url", "strength", "min_effect", "max_effect", "mechanic", "tier",
             "status", "game_formula"]
STATUSES = {"on", "off", "not used"}
LOG_COLS = ["date", "file", "row_id", "old_value", "new_value", "reason", "by"]
GRADES = {"A", "B", "C", "D"}
STRENGTHS = {"solid", "direction only", "speculative"}
TIERS = {"1", "2", "3"}

errors = []
notes = []


def err(msg):
    errors.append(msg)


def load(name, cols):
    path = os.path.join(DATA, name)
    if not os.path.exists(path):
        err(f"{name}: file is missing")
        return []
    with open(path, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        header = reader.fieldnames or []
        missing = [c for c in cols if c not in header]
        if missing:
            err(f"{name}: missing column(s) {missing}")
            return []
        extra = [c for c in header if c not in cols]
        if extra:
            err(f"{name}: unexpected column(s) {extra}")
        rows = list(reader)
    for n, r in enumerate(rows, start=2):
        if None in r:
            err(f"{name} line {n}: more cells than columns (an unquoted comma?)")
    return rows


def num(text):
    try:
        return float(str(text).replace(",", ""))
    except ValueError:
        return None


# ---------------------------------------------------------------- Part 1
figures = load("figures.csv", FIG_COLS)
rules = load("rules.csv", RULE_COLS)
changelog = load("changelog.csv", LOG_COLS)

fig = {}
for n, r in enumerate(figures, start=2):
    i = (r["id"] or "").strip()
    if not i:
        err(f"figures.csv line {n}: empty id")
        continue
    if i in fig:
        err(f"figures.csv line {n}: duplicate id '{i}'")
    fig[i] = r
    if r["grade"] not in GRADES:
        err(f"figures.csv '{i}': grade '{r['grade']}' is not one of A, B, C, D")
    if (r["value"] or "").strip() == "":
        err(f"figures.csv '{i}': value is empty (write 'not published' if there is none)")
    if not (r["source_url"] or "").startswith("http"):
        err(f"figures.csv '{i}': source_url must start with http")
    if not (r["label"] or "").strip():
        err(f"figures.csv '{i}': label is empty")
    if not (r["date_checked"] or "").strip():
        err(f"figures.csv '{i}': date_checked is empty")

rule_ids = set()
for n, r in enumerate(rules, start=2):
    i = (r["id"] or "").strip()
    if not i:
        err(f"rules.csv line {n}: empty id")
        continue
    if i in rule_ids:
        err(f"rules.csv line {n}: duplicate id '{i}'")
    rule_ids.add(i)
    if r["strength"] not in STRENGTHS:
        err(f"rules.csv '{i}': strength '{r['strength']}' must be solid, direction only or speculative")
    if r["status"] not in STATUSES:
        err(f"rules.csv '{i}': status '{r['status']}' must be on, off or not used")
    if r["status"] == "on" and not (r["game_formula"] or "").strip():
        err(f"rules.csv '{i}': a rule that is on needs a game_formula saying how the game applies it")
    if r["tier"] not in TIERS:
        err(f"rules.csv '{i}': tier '{r['tier']}' must be 1, 2 or 3")
    lo, hi = num(r["min_effect"]), num(r["max_effect"])
    if lo is None or hi is None:
        err(f"rules.csv '{i}': min_effect and max_effect must be numbers")
    elif lo > hi:
        err(f"rules.csv '{i}': min_effect ({lo}) is greater than max_effect ({hi})")
    used = [x.strip() for x in (r["figure_ids_used"] or "").split(";") if x.strip()]
    if not used:
        err(f"rules.csv '{i}': figure_ids_used is empty")
    for u in used:
        if u not in fig:
            err(f"rules.csv '{i}': figure id '{u}' is not in figures.csv")
    for col in ("rule_plain_english", "formula", "evidence_title", "mechanic"):
        if not (r[col] or "").strip():
            err(f"rules.csv '{i}': {col} is empty")
    if not (r["evidence_url"] or "").startswith("http"):
        err(f"rules.csv '{i}': evidence_url must start with http")

# The options catalogue for Northern Ireland mode (bank/ni_options.csv): every option names its source, its grade,
# the engine lever it uses (or "not modelled"), the bank rows behind its cost, its pros and cons and what triggers it.
OPT_COLS = ["id", "name", "years_available", "source_title", "source_year", "source_section", "source_url",
            "grade", "lever", "cost_figure_ids", "pros", "cons", "trigger", "effect_evidence", "notes"]
OPT_LEVERS = {"beds_agency", "staff_train_nurses", "staff_intl", "home_care", "care_home_places", "gps_train",
              "mh_teams", "pharmacy_first", "pause_planned", "ring_fence_surgical", "ambulances", "capital_scheme", "buy_ops",
              "not modelled"}
OPT_TRIGGERS = {"ae_long_waits", "ambulance_delays", "delayed_discharge", "waiting_list", "staff_shortage",
                "gp_access", "mental_health_crisis", "budget", "any"}
options = load("ni_options.csv", OPT_COLS)
seen_opt = set()
for n, r in enumerate(options, start=2):
    i = (r["id"] or "").strip()
    if not i:
        err(f"ni_options.csv line {n}: empty id")
        continue
    if i in seen_opt:
        err(f"ni_options.csv line {n}: duplicate id '{i}'")
    seen_opt.add(i)
    for col in ("name", "source_title", "source_year", "source_section", "pros", "cons", "effect_evidence"):
        if not (r[col] or "").strip():
            err(f"ni_options.csv '{i}': {col} is empty")
    if not (r["source_url"] or "").startswith("http"):
        err(f"ni_options.csv '{i}': source_url must start with http")
    if r["grade"] not in GRADES:
        err(f"ni_options.csv '{i}': grade '{r['grade']}' must be A, B, C or D")
    if r["lever"] not in OPT_LEVERS:
        err(f"ni_options.csv '{i}': lever '{r['lever']}' is not an engine lever or 'not modelled'")
    if r["trigger"] not in OPT_TRIGGERS:
        err(f"ni_options.csv '{i}': trigger '{r['trigger']}' is not a known problem")
    yrs = (r["years_available"] or "").split("-")
    if len(yrs) != 2 or not all(y.isdigit() for y in yrs) or not 2016 <= int(yrs[0]) <= int(yrs[1]) <= 2026:
        err(f"ni_options.csv '{i}': years_available must be like 2016-2026, inside 2016 to 2026")
    for u in [x.strip() for x in (r["cost_figure_ids"] or "").split(";") if x.strip()]:
        if u not in fig:
            err(f"ni_options.csv '{i}': cost figure id '{u}' is not in figures.csv")
if options:
    notes.append(f"Options catalogue: {len(options)} options, {sum(1 for r in options if r['lever'] == 'not modelled')} not modelled.")

for n, r in enumerate(changelog, start=2):
    if not (r["date"] or "").strip() or not (r["reason"] or "").strip():
        err(f"changelog.csv line {n}: date and reason are required")
    if r["file"] not in ("figures.csv", "rules.csv", "changelog.csv", "ni_options.csv"):
        err(f"changelog.csv line {n}: file must be figures.csv, rules.csv, changelog.csv or ni_options.csv")
for name in ("figures.csv", "rules.csv", "changelog.csv"):
    if changelog and not any(r["file"] == name for r in changelog):
        err(f"changelog.csv: no entry for {name}")

# The four headline score weights must sum to 1, and so must the three sub-weights.
def weights_sum(ids, what):
    vals = [num(fig[i]["value"]) if i in fig else None for i in ids]
    if None in vals:
        err(f"score weights: missing or non-numeric figure among {ids}")
    elif abs(sum(vals) - 1) > 1e-6:
        err(f"score weights: {what} sum to {sum(vals):.3f}, not 1")


weights_sum(["score_weight_deaths", "score_weight_treated_in_time", "score_weight_staff_retained",
             "score_weight_budget_balance"], "the four headline weights")
weights_sum(["score_time_weight_ed", "score_time_weight_critical", "score_time_weight_planned"],
            "the three treated-in-time sub-weights")

# ---------------------------------------------------------------- Part 2
def v(i):
    """Numeric value of a figure; records an error if missing or not a number."""
    if i not in fig:
        err(f"back-test: figure '{i}' is missing")
        return float("nan")
    x = num(fig[i]["value"])
    if x is None:
        err(f"back-test: figure '{i}' is not a number ('{fig[i]['value']}')")
        return float("nan")
    return x


results = []


def check(name, model, target_id):
    """Compare a recomputed value with a back-test target and its stored band."""
    lo_id, hi_id = target_id + "_tol_low", target_id + "_tol_high"
    target, lo, hi = v(target_id), v(lo_id), v(hi_id)
    if lo > hi:
        err(f"back-test: {lo_id} is greater than {hi_id}")
    ok = lo <= model <= hi
    results.append((name, model, target, lo, hi, ok))
    if not ok:
        err(f"back-test: {name}: model {model:,.2f} is outside {lo:,.2f} to {hi:,.2f} (target {target:,.2f})")


BANDS = ["0_15", "16_44", "45_64", "65_74", "75_84", "85"]


def demand(rate_key):
    """People x yearly rate per 1,000, summed over the six age bands (rule R28)."""
    return sum(v(f"pop_band_2025_{b}") * v(f"rate_{rate_key}_{b}") / 1000 for b in BANDS)


if not errors:
    # 1. Demand from population and rates (R28)
    check("ED attendances, all types (a year)", demand("ed_attendance_all_types"), "bt_ed_attendances_all")
    check("Emergency acute admissions (a year)", demand("emergency_admission_acute"), "bt_emergency_admissions")
    check("Stroke admissions (a year)", demand("stroke_admission"), "bt_stroke_admissions")

    # 2. Occupancy -> 12-hour waits (R13), at the published 2025/26 occupancy
    occ = v("acute_bed_occupancy_pct_2025_26") / 100
    check("Acute bed occupancy, 2025/26 (%)", occ * 100, "bt_acute_bed_occupancy")
    p12 = min(v("curve_ed_12h_share_vs_occupancy_p_max"),
              v("curve_ed_12h_share_vs_occupancy_p0")
              + v("curve_ed_12h_share_vs_occupancy_k") * max(0.0, occ - v("curve_ed_12h_share_vs_occupancy_occ0")) ** 2)
    check("Type 1 patients waiting over 12 hours (%)", p12 * 100, "bt_ed_type1_over_12h_share")
    check("Type 1 patients waiting over 12 hours (count)",
          p12 * v("ts_ed_type1_new_unplanned_total_2025_26"), "bt_ed_type1_over_12h_count")

    # 3. Delayed discharge (R15)
    days = v("ni_delayed_discharge_bed_days_latest_12m_total")
    check("Delayed discharge bed days (a year)", days, "bt_delayed_discharge_bed_days")
    check("Share of delays linked to care home places (%)",
          v("ni_delayed_discharge_bed_days_latest_12m_pct_care_home"), "bt_delayed_discharge_care_home_share")
    blocked = days / 365
    freed = blocked * v("ni_delayed_discharge_bed_days_latest_12m_pct_care_home") / 100 * (
        1 - 1.10 ** v("curve_care_home_capacity_vs_delays_e_care_home_attributable"))
    notes.append(f"Blocked beds a day: {blocked:.0f}. Beds freed by 10% more care home beds (R15): {freed:.1f}.")
    if not (5 <= freed <= 25):
        err(f"back-test: R15 frees {freed:.1f} beds for 10% more care home beds; expected about 15 (5 to 25)")

    # 4. Waiting lists (R30)
    growth = (v("ts_wl_op_total_waiting_2023_03_31") - v("ts_wl_op_total_waiting_2016_03_31")) / 7
    check("Outpatient list growth a year, 2016 to 2023", growth, "bt_waiting_list_outpatient_growth")
    check("First outpatient list, 30 Jun 2026", v("ts_wl_op_total_waiting_2026_06_30"), "bt_waiting_list_outpatient")
    check("Inpatient and day case list, 30 Jun 2026", v("ts_wl_ipdc_total_waiting_2026_06_30"),
          "bt_waiting_list_inpatient_daycase")

    # 5. Four-hour line (R31) and handover line (R20) reproduce the 2025/26 figures roughly
    p4 = v("flow_4h_intercept") + v("flow_4h_slope") * v("ts_ed_over_12h_type1_pct_2025_26")
    actual4 = v("ts_ed_within_4h_type1_pct_2025_26")
    notes.append(f"R31 four-hour share at the 2025/26 12-hour share: {p4:.1f}% (actual {actual4}%).")
    if abs(p4 - actual4) > 5:
        err(f"back-test: R31 gives {p4:.1f}% within 4 hours against {actual4}% actual (allowed gap 5 points)")
    lost = v("flow_handover_capacity_intercept") + v("flow_handover_capacity_slope") * v("ts_ed_over_12h_type1_pct_2025_26")
    actual_lost = v("ni_nias_handover_hours_lost_2025_26_pct_operational_capacity")
    notes.append(f"R20 ambulance capacity lost at the 2025/26 12-hour share: {lost:.1f}% (actual {actual_lost}%).")
    if abs(lost - actual_lost) > 6:
        err(f"back-test: R20 gives {lost:.1f}% capacity lost against {actual_lost}% actual (allowed gap 6 points)")

    # 6. Direction: the 12-hour share must rise from 2015/16 to 2019/20 to 2025/26
    a, b, c = (v("ts_ed_over_12h_type1_pct_2015_16"), v("ts_ed_over_12h_type1_pct_2019_20"),
               v("ts_ed_over_12h_type1_pct_2025_26"))
    if not (a < b < c):
        err("back-test: the 12-hour share series no longer rises 2015/16 -> 2019/20 -> 2025/26")

    # 7. Every remaining back-test target must be present, with a sensible band
    for i, r in fig.items():
        if i.startswith("bt_") and i.endswith("_tol_low"):
            base = i[:-8]
            t, lo, hi = v(base), v(i), v(base + "_tol_high")
            if not (lo <= t <= hi):
                err(f"back-test: target {base} ({t}) is outside its own band {lo} to {hi}")
    present = [i for i in fig if i.startswith("bt_") and "_tol_" not in i]
    notes.append(f"Back-test targets present: {len(present)} "
                 f"({sum(1 for i in present if i + '_tol_low' in fig)} with a numeric band; the rest are direction-only).")
    for must in ("bt_ed_attendances_all", "bt_ed_type1_over_12h_share", "bt_acute_bed_occupancy",
                 "bt_delayed_discharge_bed_days", "bt_waiting_list_outpatient", "bt_stroke_admissions",
                 "bt_thrombectomy_procedures", "bt_primary_pci_patients", "bt_agency_and_locum_spend",
                 "bt_do_nothing_bed_day_growth", "bt_travel_stroke_current_8_units_median_min"):
        if must not in fig:
            err(f"back-test: required target '{must}' is missing from figures.csv")

# ---------------------------------------------------------------- Report
print(f"figures.csv: {len(figures)} rows   rules.csv: {len(rules)} rows   changelog.csv: {len(changelog)} rows")
if figures:
    by_grade = {g: sum(1 for r in figures if r["grade"] == g) for g in sorted(GRADES)}
    print("figures by grade:", ", ".join(f"{g} {n}" for g, n in by_grade.items()))
if rules:
    by_s = {s: sum(1 for r in rules if r["strength"] == s) for s in ("solid", "direction only", "speculative")}
    print("rules by strength:", ", ".join(f"{s} {n}" for s, n in by_s.items()))
if results:
    print("\nDo-nothing back-test (recomputed from the bank):")
    for name, model, target, lo, hi, ok in results:
        print(f"  {'PASS' if ok else 'FAIL'}  {name}: {model:,.1f}  (target {target:,.1f}; allowed {lo:,.1f} to {hi:,.1f})")
for n in notes:
    print("  note:", n)
print("\nThis is a check of the bank, not of the game: the full week-by-week simulation is tested in the build runs.")
if errors:
    print(f"\nFAILED with {len(errors)} problem(s):")
    for e in errors[:60]:
        print("  -", e)
    if len(errors) > 60:
        print(f"  ... and {len(errors) - 60} more")
    sys.exit(1)
print("\nAll checks passed.")

// Wiring between the game and the master data bank (bank/figures.csv). No numbers live here:
// each game key names the bank row(s) it reads, with a unit scale where the bank uses another unit
// (per cent -> share is 0.01, pounds -> £ million is 0.000001). To change a value, edit bank/figures.csv.
//   id: one row        bands: one row per age band (prefix_0_15 ... prefix_85), summed across prefixes
//   sum: rows added     list: rows kept as a list     rule: the bank rule shown when the number is tapped
(function (root) {
'use strict';
const BANDS = ['0_15', '16_44', '45_64', '65_74', '75_84', '85'];
const FIGMAP = {
  "pop_bands": {"bands": ["pop_band_2025"], "rule": "R28"},
  "rate_ed": {"bands": ["rate_ed_attendance_all_types"], "rule": "R28"},
  "rate_bed": {"bands": ["rate_acute_bed_days"], "rule": "R28"},
  "rate_stroke": {"bands": ["rate_stroke_admission"], "rule": "R28"},
  "rate_stemi": {"bands": ["rate_stemi"], "rule": "R28"},
  "rate_trauma": {"bands": ["rate_major_trauma_iss_over_15"], "rule": "R28"},
  "rate_care": {"bands": ["rate_care_home_trust_funded_resident", "rate_domiciliary_care_client"], "rule": "R28"},
  "rate_planned": {"bands": ["rate_new_outpatient_attendance"], "rule": "R28"},
  "tot_ed": {"id": "rate_ed_attendance_all_types_ni_total", "rule": "R28"},
  "tot_bed": {"id": "rate_acute_bed_days_ni_total", "rule": "R28"},
  "tot_stroke": {"id": "rate_stroke_admission_ni_total", "rule": "R28"},
  "tot_stemi": {"id": "rate_stemi_ni_total", "rule": "R28"},
  "tot_trauma": {"id": "rate_major_trauma_iss_over_15_ni_total", "rule": "R28"},
  "tot_care": {"sum": ["rate_care_home_trust_funded_resident_ni_total", "rate_domiciliary_care_client_ni_total"], "rule": "R28"},
  "tot_planned": {"id": "rate_new_outpatient_attendance_ni_total", "rule": "R28"},
  "grow_ed": {"id": "dem_demand_growth_2025_to_2036_pct_ed_attendance_all_types", "scale": 0.01, "rule": "R28"},
  "grow_bed": {"id": "dem_demand_growth_2025_to_2036_pct_acute_bed_days", "scale": 0.01, "rule": "R28"},
  "grow_stroke": {"id": "dem_demand_growth_2025_to_2036_pct_stroke_admission", "scale": 0.01, "rule": "R28"},
  "grow_stemi": {"id": "dem_demand_growth_2025_to_2036_pct_stemi", "scale": 0.01, "rule": "R28"},
  "grow_trauma": {"id": "dem_demand_growth_2025_to_2036_pct_major_trauma_iss_over_15", "scale": 0.01, "rule": "R28"},
  "grow_care": {"id": "dem_demand_growth_2025_to_2036_pct_care_home_trust_funded_resident", "scale": 0.01, "rule": "R28"},
  "grow_planned": {"id": "dem_demand_growth_2025_to_2036_pct_new_outpatient_attendance", "scale": 0.01, "rule": "R28"},
  "season_winter": {"id": "demand_winter_multiplier", "rule": "R29"},
  "season_summer": {"id": "demand_summer_multiplier", "rule": "R29"},
  "travel_base": {"id": "travel_rule_fixed_min", "rule": "R01"},
  "travel_v1": {"id": "travel_rule_speed_first_30km", "rule": "R01"},
  "travel_v2": {"id": "travel_rule_speed_beyond_30km", "rule": "R01"},
  "occ_today": {"id": "acute_bed_occupancy_pct_2025_26", "scale": 0.01, "rule": "R13"},
  "p12_occ0": {"id": "curve_ed_12h_share_vs_occupancy_occ0", "rule": "R13"},
  "p12_p0": {"id": "curve_ed_12h_share_vs_occupancy_p0", "rule": "R13"},
  "p12_k": {"id": "curve_ed_12h_share_vs_occupancy_k", "rule": "R13"},
  "p12_max": {"id": "curve_ed_12h_share_vs_occupancy_p_max", "rule": "R13"},
  "p12_today": {"id": "ts_ed_over_12h_type1_pct_2025_26", "scale": 0.01, "rule": "R13"},
  "admit_share": {"id": "dem_ed_admitted_share_sept_sep_2026", "rule": "R14"},
  "nnh": {"id": "curve_deaths_from_long_ed_waits_nnh", "rule": "R14"},
  "delayed_beds": {"id": "ni_delayed_discharge_bed_days_latest_12m_beds_per_day", "rule": "R15"},
  "beds_occupied": {"id": "beds_occupied", "rule": "R15"},
  "care_elasticity": {"id": "curve_care_home_capacity_vs_delays_e_all_delays", "rule": "R15"},
  "homecare_share": {"id": "homecare_share", "rule": "R24"},
  "care_unit": {"id": "care_unit", "rule": "R15"},
  "care_reach": {"id": "care_reach", "rule": "R15"},
  "miu_avoidable": {"id": "curve_miu_diversion_a_avoidable_share", "rule": "R16a"},
  "miu_capture": {"id": "curve_miu_diversion_c_capture_within_catchment", "rule": "R16a"},
  "miu_new": {"id": "miu_new", "rule": "R16a"},
  "miu_avoid_per_att": {"id": "tammes_miu_substitution", "scale": -1, "rule": "R16a"},
  "miu_reach": {"id": "miu_reach", "rule": "R16a"},
  "gp_per10": {"id": "gp_preferred_gp_pct_effect", "scale": -0.1, "rule": "R17"},
  "gp_cap": {"id": "gp_cap", "rule": "R17"},
  "gp_points": {"id": "gp_points", "rule": "R17"},
  "gp_reach": {"id": "gp_reach", "rule": "R17"},
  "cost_gp": {"id": "cost_gp", "rule": "R17"},
  "ed_access_min": {"id": "ed_access_min", "rule": "R06"},
  "stroke_max": {"id": "curve_stroke_unit_volume_travel_max_min", "rule": "R02"},
  "stroke_slow": {"id": "curve_stroke_unit_volume_dtn_reduction_min", "rule": "R07"},
  "stroke_fastvol": {"id": "stroke_fastvol", "rule": "R07"},
  "stroke_lysis": {"id": "curve_ivt_time_benefit_eligible_share_of_all_strokes", "rule": "R02"},
  "stroke_death_30": {"id": "stroke_death_30", "rule": "R02"},
  "stroke_miss_death": {"id": "stroke_miss_death", "rule": "R07"},
  "stemi_max": {"id": "stemi_max", "rule": "R04"},
  "stemi_minvol": {"id": "curve_ppci_centre_volume_min_ppci_per_year", "rule": "R08"},
  "stemi_death_30": {"id": "curve_stemi_ppci_time_mortality_absolute_per_30min_points_near_baseline", "rule": "R04"},
  "stemi_miss_death": {"id": "stemi_miss_death", "rule": "R04"},
  "mtc_minvol": {"id": "curve_mtc_volume_threshold_iss15_per_year", "rule": "R05"},
  "mtc_odds": {"id": "curve_mtc_volume_or_high_volume", "rule": "R05"},
  "trauma_mortality": {"id": "trauma_mortality", "rule": "R05"},
  "cons_floor": {"id": "curve_ed_minimum_staffing_consultant_floor", "rule": "R11"},
  "cons_per_att": {"id": "curve_ed_minimum_staffing_attendances_per_consultant", "rule": "R11"},
  "cons_pool": {"id": "staff_ni_em_consultant_wte_wte_dcc_equivalent", "rule": "R11"},
  "cons_growth": {"id": "cons_growth", "rule": "R11"},
  "cons_fragile": {"id": "cons_fragile", "rule": "R12"},
  "cons_h0": {"id": "curve_rota_fragility_h0_per_week", "rule": "R12"},
  "rota_weeks": {"id": "rota_weeks", "rule": "R12"},
  "locum_premium": {"id": "locum_premium", "rule": "R12"},
  "locum_from": {"id": "locum_from", "rule": "R12"},
  "nurse_per_bed": {"id": "staff_nurses_per_acute_bed", "rule": "R11"},
  "nurse_per_ed": {"id": "staff_ni_small_ed_actual_staff_nursing_wte", "rule": "R11"},
  "nurse_ed_ref": {"id": "nurse_ed_ref", "rule": "R11"},
  "nurse_vacancy": {"id": "ni_hsc_vacancies_31mar2026_registered_nurses_rate", "scale": 0.01, "rule": "R11"},
  "agency_cap": {"id": "agency_cap", "rule": "R26"},
  "agency_premium": {"id": "agency_premium", "rule": "R26"},
  "nurse_growth": {"id": "nurse_growth", "rule": "R11"},
  "retain_occ": {"id": "retain_occ", "rule": "R27"},
  "retain_drift": {"id": "retain_drift", "rule": "R27"},
  "cost_ed_fixed": {"id": "cost_ed_cost_function_fixed_gbp", "scale": 1e-06, "rule": "R10"},
  "cost_ed_att": {"id": "cost_ed_cost_function_variable_gbp_per_attendance", "rule": "R10"},
  "cost_bed_day": {"id": "cost_acute_bed_day_all_in", "rule": "R10"},
  "cost_ucc_fixed": {"id": "cost_miu_cost_function_fixed_gbp", "scale": 1e-06, "rule": "R16a"},
  "cost_ucc_att": {"id": "cost_miu_cost_function_variable_gbp_per_attendance", "rule": "R16a"},
  "cost_spec": {"list": ["cost_spec_stroke", "cost_spec_heart", "cost_spec_trauma"], "rule": "R11"},
  "cost_hub_case": {"id": "cost_day_case_general_surgery", "rule": "R16"},
  "cost_care_unit": {"id": "cost_care_unit", "rule": "R15"},
  "cap_ed": {"id": "cap_ed", "rule": "R38"},
  "cap_bed": {"id": "curve_capital_cost_per_bed_c_bed_ward_block_gbp", "scale": 1e-06, "rule": "R38"},
  "cap_hub": {"id": "curve_capital_cost_per_bed_elective_hub_gbp_m", "rule": "R38"},
  "cap_ucc": {"id": "cap_ucc", "rule": "R38"},
  "list_today": {"id": "ts_wl_op_total_waiting_2026_06_30", "rule": "R30"},
  "list_growth": {"id": "wl_op_growth_2016_2023_per_year", "rule": "R30"},
  "wait_median": {"id": "ts_wl_op_median_and_95th_weeks_median_2026_03_31", "rule": "R30"},
  "inpatient_share": {"id": "inpatient_share", "rule": "R16"},
  "cancel_from": {"id": "cancel_from", "rule": "R16"},
  "cancel_slope": {"id": "curve_elective_hub_throughput_m_cancellation_slope", "rule": "R16"},
  "hub_yield": {"id": "hub_yield", "rule": "R16"},
  "hub_pop": {"id": "hub_pop", "rule": "R16"},
  "hub_reach": {"id": "hub_reach", "rule": "R16"},
  "handover_lost": {"id": "handover_lost", "rule": "R21"},
  "handover_min_per_pt": {"id": "amb_cat2_slope_min_per_point", "rule": "R21"},
  "handover_cap": {"id": "handover_cap", "rule": "R21"},
  "budget_topup": {"id": "budget_topup", "rule": "R38"},
  "budget_rebuild": {"id": "budget_rebuild", "rule": "R38"},
  "budget_real": {"id": "ni_doh_budget_2025_26_resource_del_gbp_m", "rule": "R38"},
  "w_deaths": {"id": "score_weight_deaths", "rule": "R36"},
  "w_time": {"id": "score_weight_treated_in_time", "rule": "R36"},
  "w_staff": {"id": "score_weight_staff_retained", "rule": "R36"},
  "w_budget": {"id": "score_weight_budget_balance", "rule": "R36"},
  "vfm_min": {"id": "score_vfm_min", "rule": "R36"},
  "vfm_max": {"id": "score_vfm_max", "rule": "R36"},
  "budget_slack": {"id": "score_budget_zero_at_overspend_pct", "scale": 0.01, "rule": "R36"},
  "badge_year_wait": {"id": "badge_year_wait", "rule": "R36"},
  "badge_fair_gap": {"id": "badge_fair_gap", "rule": "R36"},
  "badge_pandemic": {"id": "badge_pandemic", "rule": "R36"},
  "ev_flu_surge": {"id": "ev_flu_surge", "rule": "R37"},
  "ev_flu_beds_cost": {"id": "ev_flu_beds_cost", "rule": "R37"},
  "ev_flu_surge_cut": {"id": "ev_flu_surge_cut", "rule": "R37"},
  "ev_strike_loss": {"id": "ev_strike_loss", "rule": "R37"},
  "ev_strike_settle_loss": {"id": "ev_strike_settle_loss", "rule": "R37"},
  "ev_strike_settle_cost": {"id": "ev_strike_settle_cost", "rule": "R37"},
  "ev_recruit": {"id": "ev_recruit", "rule": "R37"},
  "ev_retention_cost": {"id": "ev_retention_cost", "rule": "R37"},
  "ev_carehomes": {"id": "ev_carehomes", "rule": "R37"},
  "ev_carehomes_cost": {"id": "ev_carehomes_cost", "rule": "R37"},
  "ev_pay": {"id": "ev_pay", "rule": "R37"},
  "ev_noexec_weeks": {"id": "ev_noexec_weeks", "rule": "R37"},
  "ev_pandemic_beds": {"id": "ev_pandemic_beds", "rule": "R37"},
  "ev_pandemic_planned": {"id": "ev_pandemic_planned", "rule": "R37"},
  "xborder_stemi": {"id": "xborder_stemi", "rule": "R08"},
  "build_weeks_major": {"id": "build_weeks_major", "rule": "R38"},
  "build_weeks_minor": {"id": "build_weeks_minor", "rule": "R38"},
  "debt_interest": {"id": "debt_interest", "rule": "R39"},
  "debt_repay_share": {"id": "debt_repay_share", "rule": "R39"},
  "debt_floor": {"id": "debt_floor", "rule": "R39"},
  "ed_beds_min": {"id": "ed_beds_min", "rule": "R11"},
  "ed_beds_max": {"id": "ed_beds_max", "rule": "R11"},
  "ed_beds_step": {"id": "ed_beds_step", "rule": "R11"},
  "ed_beds_default": {"id": "ed_beds_default", "rule": "R11"}
};

// Builds the figure and rule tables the model reads, keyed by game key, from the bank rows.
function resolve(bankFigs, bankRules) {
  const figs = {}, missing = [];
  const row = id => { const r = bankFigs[id]; if (!r) missing.push(id); return r || { value: '' }; };
  const n = v => parseFloat(String(v).replace(/,/g, ''));
  const rnd = v => +v.toPrecision(12);
  Object.keys(FIGMAP).forEach(k => {
    const m = FIGMAP[k]; let ids, value;
    if (m.id) { ids = [m.id]; const v = row(m.id).value; value = m.scale ? String(rnd(n(v) * m.scale)) : v; }
    else if (m.bands) { ids = []; value = BANDS.map(b => rnd(m.bands.reduce((a, p) => { ids.push(p + '_' + b); return a + n(row(p + '_' + b).value); }, 0))).join('|'); }
    else if (m.sum) { ids = m.sum; value = String(rnd(m.sum.reduce((a, id) => a + n(row(id).value), 0))); }
    else { ids = m.list; value = m.list.map(id => row(id).value).join('|'); }
    const r = bankFigs[ids[0]] || {}, many = ids.length > 1;
    figs[k] = { id: k, bank_ids: ids, label: r.label || k, value, unit: r.unit || '', year: r.year_or_period || '', grade: r.grade || '',
      source: r.source_title || '', source_link: r.source_url || '', rule: m.rule || '',
      notes: (many ? 'Built from bank rows ' + ids.join(', ') + '. ' : 'Bank row ' + ids[0] + (m.scale ? ', converted to the game\'s unit' : '') + '. ') + (r.notes || '') };
  });
  const rules = {};
  Object.keys(bankRules).forEach(id => { const r = bankRules[id];
    rules[id] = { id, rule: r.rule_plain_english, formula: r.game_formula || r.formula, spec_formula: r.formula, strength: r.strength, mechanic: r.mechanic,
      status: r.status || 'not used', evidence: r.evidence_title, evidence_link: r.evidence_url, notes: r.game_formula ? '' : 'Not yet in the game.',
      min: parseFloat(r.min_effect), max: parseFloat(r.max_effect), tier: r.tier, figure_ids_used: r.figure_ids_used }; });
  return { figs, rules, missing };
}
// The bank rows the game reads (used by the build to embed a small snapshot).
function bankIds() { const s = {}; Object.keys(FIGMAP).forEach(k => { const m = FIGMAP[k];
  (m.id ? [m.id] : m.bands ? m.bands.reduce((a, p) => a.concat(BANDS.map(b => p + '_' + b)), []) : (m.sum || m.list)).forEach(i => { s[i] = 1; }); }); return Object.keys(s); }
const api = { FIGMAP, resolve, bankIds };
if (typeof module !== 'undefined') module.exports = api; else root.CatchmentBank = api;
})(typeof window !== 'undefined' ? window : globalThis);

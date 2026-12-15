// Wiring from each engine key to its row in bank/figures.csv. Ids only, never values.
//   'id'                       one bank row
//   { id, scale }              one row, converted (per cent -> share is 0.01, pounds -> £m is 1e-6)
//   { id, hms: true }          a time written h:mm:ss, read as minutes
//   { bands: 'prefix' }        six rows, one per age band: prefix_0_15 ... prefix_85
//   { lgd: 'pop_lgd_{}_x' }    eleven rows, one per council area ({} = the area's slug)
// A new engine number = a new bank row + a line here.
(function (C) {
'use strict';
C.FIGMAP = {
  // Seven Days (Matt, 15 Dec 2026): one crisis mode; design rows are grade D, effects point at their evidence rows
  cr_days: 'v1_cr_days', cr_hand: 'v1_cr_hand', cr_stand_start: 'v1_cr_stand_start', cr_cost_small: 'v1_cr_cost_small', cr_cost_big: 'v1_cr_cost_big', cr_brief_gain: 'v1_cr_brief_gain', cr_post_weight: 'v1_cr_post_weight', cr_noexec_delay_days: 'v1_cr_noexec_delay_days', cr_noexec_every: 'v1_cr_noexec_every', cr_max_best_lines: 'v1_cr_max_best_lines', cr_max_holds: 'v1_cr_max_holds', cr_choice_days: 'v1_cr_choice_days', cr_max_card_share: 'v1_cr_max_card_share', cr_first: 'v1_cr_first', cr_min_saving: 'v1_cr_min_saving', cr_hse_hospitals_cancel: 'v1_cr_hse_hospitals_cancel', cr_hse_month1_apps: { id: 'v1_cr_hse_month1_apps', scale: 0.01 }, cr_wannacry_trusts: 'v1_cr_wannacry_trusts', cr_paper_elective_share: { id: 'v1_cr_paper_elective_share', scale: 0.01 }, cr_paper_diag_share: { id: 'v1_cr_paper_diag_share', scale: 0.01 }, cr_gstt_systems: 'v1_cr_gstt_systems', cr_restore_days: 'v1_cr_restore_days', cr_restore_mult: 'v1_cr_restore_mult', cr_paper_mult: 'v1_cr_paper_mult', cr_it_spread_cut: 'v1_cr_it_spread_cut', cr_isolate_notice_days: 'v1_cr_isolate_notice_days', cr_heat_record: 'v1_cr_heat_record', cr_ni_heat_record: 'v1_cr_ni_heat_record', cr_heat_adm_rise: 'v1_cr_heat_adm_rise', cr_heat_att_rise: 'v1_cr_heat_att_rise', cr_cool_notice_days: 'v1_cr_cool_notice_days', cr_heatplan_mult: 'v1_cr_heatplan_mult', cr_heatplan_days: 'v1_cr_heatplan_days', cr_eowyn_customers: 'v1_cr_eowyn_customers', cr_eowyn_sunday: 'v1_cr_eowyn_sunday', cr_iberia_hours: 'v1_cr_iberia_hours', cr_storm_planned_cut: 'v1_cr_storm_planned_cut', cr_storm_staff_share: 'v1_cr_storm_staff_share', cr_sleepover_notice_days: 'v1_cr_sleepover_notice_days', cr_4x4_mult: 'v1_cr_4x4_mult', cr_mers_cases: 'v1_cr_mers_cases', cr_mers_hospitals: 'v1_cr_mers_hospitals', cr_mers_patient_share: { id: 'v1_cr_mers_patient_share', scale: 0.01 }, cr_mers_quarantined: 'v1_cr_mers_quarantined', cr_ob_clear_days: 'v1_cr_ob_clear_days', cr_ob_bay_beds: 'v1_cr_ob_bay_beds', cr_ob_max_wards: 'v1_cr_ob_max_wards', cr_ob_growth: 'v1_cr_ob_growth', cr_ob_known_days: 'v1_cr_ob_known_days', cr_test_lead_days: 'v1_cr_test_lead_days', cr_visit_mult: 'v1_cr_visit_mult', cr_baxter_share: { id: 'v1_cr_baxter_share', scale: 0.01 }, cr_su_inflow: 'v1_cr_su_inflow', cr_su_request_add: 'v1_cr_su_request_add', cr_su_request_days: 'v1_cr_su_request_days', cr_su_conserve_mult: 'v1_cr_su_conserve_mult', cr_su_conserve_days: 'v1_cr_su_conserve_days', cr_su_stock_days: 'v1_cr_su_stock_days', cr_su_em_share: 'v1_cr_su_em_share', cr_su_em_cut: 'v1_cr_su_em_cut', cr_su_triage_share: 'v1_cr_su_triage_share', cr_su_triage_use: 'v1_cr_su_triage_use', cr_noexec_years: 'v1_cr_noexec_years',
  // Daily crisis puzzle (brief 5 Dec 2026, Phase 4): design choices are grade D; effects point at their evidence rows
  dly_v2_from: 'v1_dly_v2_from', dly_turn_cards_v2: 'v1_dly_turn_cards_v2', dly_turn4_hour_v2: 'v1_dly_turn4_hour_v2', dly_min_choices: 'v1_dly_min_choices', dly_max_dead: 'v1_dly_max_dead', dly_min_crisis_rise: 'v1_dly_min_crisis_rise', dly_max_card_share: 'v1_dly_max_card_share', dly_hours: 'v1_dly_hours', dly_turn2_hour: 'v1_dly_turn2_hour', dly_turn3_hour: 'v1_dly_turn3_hour', dly_turn4_hour: 'v1_dly_turn4_hour', dly_max_cards: 'v1_dly_max_cards', dly_turn_cards: 'v1_dly_turn_cards', dly_cards_easy: 'v1_dly_cards_easy', dly_cards_mid: 'v1_dly_cards_mid', dly_cards_hard: 'v1_dly_cards_hard', dly_mid_from_day: 'v1_dly_mid_from_day', dly_hard_from_day: 'v1_dly_hard_from_day', dly_two_effects_from_day: 'v1_dly_two_effects_from_day', dly_target_share: 'v1_dly_target_share', dly_min_gap: 'v1_dly_min_gap', dly_trap_share: 'v1_dly_trap_share', dly_ann_mistake: 'v1_dly_ann_mistake', dly_ann_blunder: 'v1_dly_ann_blunder', dly_ann_brilliant: 'v1_dly_ann_brilliant', dly_crew_every: 'v1_dly_crew_every', dly_flu_peak_week_adm: 'v1_dly_flu_peak_week_adm', dly_mci_casualties: 'v1_dly_mci_casualties', dly_storm_discharge_cut: 'v1_dly_storm_discharge_cut', dly_eowyn_generators: 'v1_dly_eowyn_generators', dly_strike_discharge_cut: 'v1_dly_strike_discharge_cut', dly_strike_procedures: 'v1_dly_strike_procedures', dly_cyber_discharge_cut: 'v1_dly_cyber_discharge_cut', dly_flood_roads_cut: 'v1_dly_flood_roads_cut', dly_flood_discharge_cut: 'v1_dly_flood_discharge_cut', dly_sick_beds_share: 'v1_dly_sick_beds_share', dly_escalation_share: 'v1_dly_escalation_share', dly_escalation_lead_h: 'v1_dly_escalation_lead_h', dly_pause_beds_england: 'v1_dly_pause_beds_england', dly_pause_adm_england: 'v1_dly_pause_adm_england', dly_pause_bed_days: 'v1_dly_pause_bed_days', dly_pause_notice_h: 'v1_dly_pause_notice_h', dly_d2a_days_before: 'v1_dly_d2a_days_before', dly_d2a_days_after: 'v1_dly_d2a_days_after', dly_d2a_lead_h: 'v1_dly_d2a_lead_h', dly_divert_hours: 'v1_dly_divert_hours', dly_cohort_crews: 'v1_dly_cohort_crews', dly_cohort_hours: 'v1_dly_cohort_hours', dly_release_cap_h: 'v1_dly_release_cap_h', dly_release_eds_crowded: 'v1_dly_release_eds_crowded', dly_att_2016: 'v1_dly_att_2016', dly_att_2025: 'v1_dly_att_2025', dly_mutual_patients: 'v1_dly_mutual_patients', dly_mutual_lead_h: 'v1_dly_mutual_lead_h', dly_agency_lead_h: 'v1_dly_agency_lead_h', dly_agency_hours: 'v1_dly_agency_hours', dly_overtime_hours: 'v1_dly_overtime_hours', dly_pause_days: 'v1_ev_storm_days', dly_medics: 'v1_dly_medics', dly_medics_lead_h: 'v1_dly_medics_lead_h',
  dly_ed_winter_rise: { id: 'v1_dly_ed_winter_rise', scale: 0.01 }, dly_mci_admit_share: { id: 'v1_dly_mci_admit_share', scale: 0.01 }, dly_cyber_share_encrypted: { id: 'v1_dly_cyber_share_encrypted', scale: 0.01 }, dly_amb_admission_share: { id: 'v1_dly_amb_admission_share', scale: 0.01 }, dly_amb_arrival_admitted: { id: 'v1_dly_amb_arrival_admitted', scale: 0.01 }, dly_gp_minor_change: { id: 'v1_dly_gp_minor_change', scale: 0.01 }, dly_gp_total_change: { id: 'v1_dly_gp_total_change', scale: 0.01 },
  dly_ni_12h_share: { id: 'ni_ed_2025_26_by_type_type1_pct_12h', scale: 0.01 }, dly_ni_arrivals: 'ni_nias_handover_hours_lost_2025_26_arrivals', dly_ni_hours_lost: 'ni_nias_handover_hours_lost_2025_26_hours_lost',
  // Daily puzzle (grade D design choices)
  daily_ae_easy: 'v1_daily_ae_easy', daily_ae_hard: 'v1_daily_ae_hard', daily_hard_from_day: 'v1_daily_hard_from_day', daily_amb: 'v1_daily_amb', daily_amb_extra_from_day: 'v1_daily_amb_extra_from_day', daily_tol3_monday: 'v1_daily_tol3_monday', daily_tol_step: 'v1_daily_tol_step', daily_tol2_mult: 'v1_daily_tol2_mult', daily_stroke_weight: 'v1_daily_stroke_weight', daily_cap_slack: 'v1_daily_cap_slack', daily_twist_winter: 'v1_daily_twist_winter', daily_twist_slow: 'v1_daily_twist_slow', daily_twist_old: 'v1_daily_twist_old',
  // Black Death 1348 novelty (grade D, separate from the calibration)
  bd_town_pop: 'v1_bd_town_pop', bd_country_pop: 'v1_bd_country_pop', bd_r_town: 'v1_bd_r_town', bd_r_country: 'v1_bd_r_country', bd_coupling: 'v1_bd_coupling', bd_seed: 'v1_bd_seed', bd_weeks: 'v1_bd_weeks', bd_port_delay_weeks: 'v1_bd_port_delay_weeks', bd_flee_share: 'v1_bd_flee_share', bd_flee_seed: 'v1_bd_flee_seed', bd_isolate_effect: 'v1_bd_isolate_effect', bd_pilgrim_effect: 'v1_bd_pilgrim_effect', bd_pilgrim_from_week: 'v1_bd_pilgrim_from_week', bd_pilgrim_to_week: 'v1_bd_pilgrim_to_week', bd_fires_effect: 'v1_bd_fires_effect',
  // COVID measures game (3 Dec 2026 brief, A6)
  cv_seroprev_1: 'v1_cv_seroprev_1', cv_seroprev_2: 'v1_cv_seroprev_2', cv_seroprev_3: 'v1_cv_seroprev_3', cv_seroprev_1_date: 'v1_cv_seroprev_1_date', cv_seroprev_2_date: 'v1_cv_seroprev_2_date', cv_seroprev_3_date: 'v1_cv_seroprev_3_date', cv_reinfection_protection: 'v1_cv_reinfection_protection',
  cv_absence_q2_2020: 'v1_cv_absence_q2_2020', cv_absence_q4_2020: 'v1_cv_absence_q4_2020', cv_absence_q1_2021: 'v1_cv_absence_q1_2021', cv_absence_normal: 'v1_cv_absence_normal', cv_absence_bed_share: 'v1_cv_absence_bed_share',
  cv_replay_week1: 'v1_cv_replay_week1', cv_tl_stayhome1: 'v1_cv_tl_stayhome1', cv_tl_lock1_end: 'v1_cv_tl_lock1_end', cv_tl_circuit_start: 'v1_cv_tl_circuit_start', cv_tl_circuit_end: 'v1_cv_tl_circuit_end', cv_tl_break2_start: 'v1_cv_tl_break2_start', cv_tl_break2_end: 'v1_cv_tl_break2_end', cv_tl_xmas: 'v1_cv_tl_xmas', cv_tl_lock3_end: 'v1_cv_tl_lock3_end', cv_tl_schools1: 'v1_cv_tl_schools1', cv_tl_schools1_end: 'v1_cv_tl_schools1_end', cv_tl_circuit: 'v1_cv_tl_circuit', cv_tl_schools_oct_end: 'v1_cv_tl_schools_oct_end', cv_tl_schools2: 'v1_cv_tl_schools2', cv_tl_schools2_end: 'v1_cv_tl_schools2_end', cv_tl_masks: 'v1_cv_tl_masks', cv_tl_app: 'v1_cv_tl_app', cv_tl_border: 'v1_cv_tl_border', cv_vax_first_date: 'v1_cv_vax_first_date', cv_npi_gath10: 'v1_cv_npi_gath10', cv_npi_gath10_low: 'v1_cv_npi_gath10_low', cv_npi_gath10_high: 'v1_cv_npi_gath10_high', cv_npi_somebiz: 'v1_cv_npi_somebiz', cv_npi_somebiz_low: 'v1_cv_npi_somebiz_low', cv_npi_somebiz_high: 'v1_cv_npi_somebiz_high', cv_npi_mostbiz: 'v1_cv_npi_mostbiz', cv_npi_mostbiz_low: 'v1_cv_npi_mostbiz_low', cv_npi_mostbiz_high: 'v1_cv_npi_mostbiz_high', cv_npi_stayhome: 'v1_cv_npi_stayhome', cv_npi_stayhome_low: 'v1_cv_npi_stayhome_low', cv_npi_stayhome_high: 'v1_cv_npi_stayhome_high', cv_npi_schools: 'v1_cv_npi_schools', cv_npi_schools_low: 'v1_cv_npi_schools_low', cv_npi_schools_high: 'v1_cv_npi_schools_high', cv_mask_mandate_effect: 'v1_cv_mask_mandate_effect', cv_mask_mandate_effect_low: 'v1_cv_mask_mandate_effect_low', cv_mask_mandate_effect_high: 'v1_cv_mask_mandate_effect_high', cv_border_effect: 'v1_cv_border_effect', cv_border_effect_low: 'v1_cv_border_effect_low', cv_border_effect_high: 'v1_cv_border_effect_high', cv_border_crossings: 'v1_cv_border_crossings', cv_border_commuters: 'v1_cv_border_commuters', cv_app_uptake: 'v1_cv_app_uptake', cv_app_uptake_low: 'v1_cv_app_uptake_low', cv_app_uptake_high: 'v1_cv_app_uptake_high', cv_app_extra_uptake: 'v1_cv_app_extra_uptake', cv_generation_days: 'v1_cv_generation_days', cv_lag_days: 'v1_cv_lag_days', cv_effect_halflife_weeks: 'v1_cv_effect_halflife_weeks', cv_max_ratio: 'v1_cv_max_ratio', cv_lockdown_cost_week: 'v1_cv_lockdown_cost_week', cv_light_cost_share: 'v1_cv_light_cost_share', cv_cost_circuit: 'v1_cv_cost_circuit', cv_ve_hosp_pfizer2: 'v1_cv_ve_hosp_pfizer2', cv_ve_hosp_az2: 'v1_cv_ve_hosp_az2', cv_vax_first_800k: 'v1_cv_vax_first_800k', cv_vax_two_70pct: 'v1_cv_vax_two_70pct', cv_vax_adults_90pct: 'v1_cv_vax_adults_90pct', cv_vax_adult_share: 'v1_cv_vax_adult_share', cv_pupils_school: 'v1_cv_pupils_school', cv_school_days_lost: 'v1_cv_school_days_lost', cv_referrals_weeks_factor: 'v1_cv_referrals_weeks_factor', cv_breast_ref_apr20: 'v1_cv_breast_ref_apr20', cv_icu_surge_w1: 'v1_cv_icu_surge_w1', cv_nightingale_beds: 'v1_cv_nightingale_beds', cv_shield_n: 'v1_cv_shield_n', cv_covid_deaths_place: 'v1_cv_covid_deaths_place', cv_adm_fall_2021: 'v1_cv_adm_fall_2021', cv_opd_fall_2021: 'v1_cv_opd_fall_2021', cv_timing_step_days: 'v1_cv_timing_step_days', cv_vax_shift_days: 'v1_cv_vax_shift_days', cv_w_admissions: 'v1_cv_w_admissions', cv_w_other: 'v1_cv_w_other', cv_summer_from_month: 'v1_cv_summer_from_month', cv_summer_to_month: 'v1_cv_summer_to_month', cv_gdp_2020: 'v1_cv_gdp_2020', cv_vax_800k_date: 'v1_cv_vax_800k_date', cv_vax_70pct_date: 'v1_cv_vax_70pct_date', cv_vax_90pct_date: 'v1_cv_vax_90pct_date',
  // run length and calendar
  // Northern Ireland mode (3 Dec 2026): game settings (grade D) and the real figures a year is compared with
  ni_failing_days: 'v1_ni_failing_days', ni_min_days_before_year_end: 'v1_ni_min_days_before_year_end', ni_option_beds: 'v1_ni_option_beds', ni_option_packages: 'v1_ni_option_packages', ni_option_gps: 'v1_ni_option_gps', ni_option_mh_teams: 'v1_ni_option_mh_teams',
  // Northern Ireland mode, 5 Dec 2026: the limits on quick beds and the cap on major-event rounds
  ni_agency_nurse_headroom: 'v1_ni_agency_nurse_headroom', ni_nurse_vacancy_rate: 'v1_ni_nurse_vacancy_rate', ni_intl_nurses_per_year: 'v1_ni_intl_nurses_per_year', ni_bed_open_months_england: 'v1_ni_bed_open_months_england', occ_bagust_safe: 'v1_occ_bagust_safe', occ_madsen_hr_110: 'v1_occ_madsen_hr_110', ni_major_rounds_max: 'v1_ni_major_rounds_max', ni_pause_days: 'v1_ni_pause_days',
  build_weeks_minor: 'build_weeks_minor',
  scn_west_years: 'v1_scn_west_years', scn_list_years: 'v1_scn_list_years', scn_response_years: 'v1_scn_response_years', // short scenarios (ui/design.js)
  // Northern Ireland mode, 6 Dec 2026 (playtest run 1): the 2016 to 2026 clock
  era_years: 'v1_ni_era_years', era_pop_total: 'ni_population_total_mid_2016', era_pop_65: 'ni_population_65plus_mid_2016', era_pop_85: 'ni_population_85plus_mid_2016',
  ni_call_gap_years: 'v1_ni_call_gap_years', ni_loan_interest: 'v1_ni_loan_interest', ni_loan_years: 'v1_ni_loan_years', ni_option_care_places: 'v1_ni_option_care_places', ni_option_ringfence_beds: 'v1_ni_option_ringfence_beds', ni_option_ambulances: 'v1_ni_option_ambulances', build_weeks_major: 'build_weeks_major', ni_options_shown: 'v1_ni_options_shown', ni_issue_stops_max: 'v1_ni_issue_stops_max', amb_reach_min: 'v1_amb_reach_min',
  real_delayed_beds: 'ni_delayed_discharge_bed_days_latest_12m_beds_per_day',
  sim_years: 'v1_sim_years', warmup_days: 'v1_warmup_days',
  season_winter: 'demand_winter_multiplier', season_summer: 'demand_summer_multiplier', season_peak_day: 'v1_season_peak_day',
  // population (R28)
  pop_bands: { bands: 'pop_band_2025' },
  lgd_share_65: { lgd: 'pop_lgd_{}_share_65_plus', scale: 0.01 }, lgd_share_85: { lgd: 'pop_lgd_{}_share_85_plus', scale: 0.01 },
  lgd_growth_total: { lgd: 'pop_lgd_{}_growth_2022_36_total_pct', scale: 0.01 }, lgd_growth_65: { lgd: 'pop_lgd_{}_growth_2022_36_65_plus_pct', scale: 0.01 },
  lgd_growth_85: { lgd: 'pop_lgd_{}_growth_2022_36_85_plus_pct', scale: 0.01 }, pop_growth_span_years: 'v1_pop_growth_span_years',
  // demand rates per 1,000 people a year (R28)
  rate_ed: { bands: 'rate_ed_attendance_all_types' }, rate_emergency_adm: { bands: 'rate_emergency_admission_acute' },
  rate_stroke: { bands: 'rate_stroke_admission' }, rate_stemi: { bands: 'rate_stemi' }, rate_trauma: { bands: 'rate_major_trauma_iss_over_15' },
  rate_planned_inpatient: { bands: 'rate_elective_inpatient_admission' },
  // travel (R01)
  travel_fixed_min: 'travel_rule_fixed_min', travel_speed_near: 'travel_rule_speed_first_30km', travel_break_km: 'travel_rule_break_km', travel_speed_far: 'travel_rule_speed_beyond_30km',
  // choice between providers
  choice_decay_min: 'v1_choice_decay_min', choice_own_trust_boost: 'v1_choice_own_trust_boost', choice_min_share: 'v1_choice_min_share',
  // wards
  los_general: 'v1_los_general_days', transfer_max_min: 'v1_transfer_max_min', los_icu: 'v1_icu_los_days', los_maternity: 'v1_maternity_los_days',
  rate_icu: 'v1_icu_admissions_per_1000', rate_births: 'v1_births_per_1000', rate_ohca: 'v1_ohca_per_1000', rate_ambulance: { bands: 'rate_ambulance_incident' },
  // A&E (R13, R14): long waits as beds fill, deaths from long waits, how many patients a space can see
  p12_occ0: 'curve_ed_12h_share_vs_occupancy_occ0', p12_p0: 'curve_ed_12h_share_vs_occupancy_p0', p12_k: 'v1_p12_k', p12_max: 'curve_ed_12h_share_vs_occupancy_p_max',
  wait_nnh: 'curve_deaths_from_long_ed_waits_nnh', ed_visits_per_space_plan: 'v1_ed_visits_per_space_plan', ed_visits_per_space_max: 'v1_ed_visits_per_space_max',
  // complex cases: time and volume (R02, R04, R05, R07, R08)
  stroke_mortality: 'v1_stroke_mortality_30d', stroke_max_min: 'curve_stroke_unit_volume_travel_max_min', stroke_late_death: 'stroke_miss_death',
  stroke_small_unit_death: { id: 'curve_stroke_unit_volume_centralisation_mortality_90d_points', scale: -0.01 }, stroke_min_volume: 'curve_stroke_unit_volume_min_admissions_nhse_ni',
  stemi_door_to_balloon_min: 'v1_stemi_door_to_balloon_min', stemi_m_min: 'curve_stemi_ppci_time_mortality_m_min', stemi_m_ref: 'curve_stemi_ppci_time_mortality_m_ref_30day',
  stemi_t_ref: 'curve_stemi_ppci_time_mortality_t_ref_min', stemi_rr_30min: 'curve_stemi_ppci_time_mortality_rr_per_30min',
  stemi_low_volume_or: 'curve_ppci_centre_volume_speculative_or_below_minimum', stemi_min_volume: 'curve_ppci_centre_volume_min_ppci_per_year',
  trauma_mortality: 'curve_major_trauma_time_and_mtc_baseline_mortality_iss9plus', trauma_high_volume_or: 'curve_mtc_volume_or_high_volume', trauma_volume: 'curve_mtc_volume_threshold_iss15_per_year',
  icu_mortality: 'v1_icu_mortality', icu_low_volume_or: 'v1_icu_low_volume_or', icu_volume_low: 'v1_icu_volume_low', icu_volume_high: 'v1_icu_volume_high', icu_refused_or: 'v1_icu_refused_or',
  ohca_s0: 'curve_ohca_response_time_s0', ohca_k_per_min: 'curve_ohca_response_time_k_per_min',
  // ambulances and handover (R20)
  amb_scene_min: 'v1_amb_scene_min', amb_conveyed_share: 'v1_amb_conveyed_share', handover_standard_min: 'v1_handover_standard_min',
  amb_cat1_share: 'v1_amb_cat1_share', amb_cat2_share: 'v1_amb_cat2_share', amb_cat2_queue_min: 'v1_amb_cat2_queue_min', amb_rho_cap: 'v1_amb_rho_cap', amb_cat1_divert: 'v1_amb_cat1_divert',
  real_cat1_mean: { id: 'ts_amb_cat1_mean_northern_ireland_2025_26', hms: true }, real_cat2_mean: { id: 'ts_amb_cat2_mean_northern_ireland_2025_26', hms: true },
  handover_intercept: 'flow_handover_capacity_intercept', handover_slope: 'flow_handover_capacity_slope',
  // running costs (R10)
  cost_ed_fixed: 'cost_ed_cost_function_fixed_gbp', cost_ed_visit: 'cost_ed_cost_function_variable_gbp_per_attendance', cost_general_bed_day: 'v1_cost_general_bed_day', cost_icu_bed_day: 'cost_icu_bed_day',
  cost_ambulance_year: 'v1_cost_ambulance_year_gbp_m',
  // building costs and the build budget (R38)
  cap_bed: { id: 'curve_capital_cost_per_bed_c_bed_whole_new_hospital_gbp', scale: 1e-6 }, cap_icu_bed: 'v1_cap_icu_bed_gbp_m', cap_ed_space: 'v1_cap_ed_space_gbp_m',
  cap_ambulance: 'v1_cap_ambulance_gbp_m', cap_ambulance_station: 'v1_cap_ambulance_station_gbp_m', budget_headroom: 'budget_rebuild',
  land_mult_city: 'v1_land_mult_city', land_mult_town: 'v1_land_mult_town', land_mult_rural: 'v1_land_mult_rural', land_city_pop: 'v1_land_city_pop', land_rural_pop: 'v1_land_rural_pop',
  // site tags and grades
  site_reach_min: 'v1_site_reach_min', road_good_km: 'v1_road_good_km', road_fair_km: 'v1_road_fair_km',
  grade_a_ratio: 'v1_grade_a_ratio', grade_b_ratio: 'v1_grade_b_ratio', grade_c_ratio: 'v1_grade_c_ratio', grade_d_ratio: 'v1_grade_d_ratio',
  weight_lives: 'v1_weight_lives', weight_waits: 'v1_weight_waits', weight_cost: 'v1_weight_cost', weight_fairness: 'v1_weight_fairness',
  // staff pool: ratios, pay, agency, international recruitment, training (R11, R25, R26)
  nurses_per_bed: 'staff_nurses_per_acute_bed', nurses_per_icu_bed: 'v1_nurses_per_icu_bed', midwives_per_maternity_bed: 'v1_midwives_per_maternity_bed',
  ed_nurses_ref_wte: 'staff_ni_small_ed_actual_staff_nursing_wte', ed_nurses_ref_visits: 'nurse_ed_ref', doctors_per_bed: 'v1_doctors_per_bed',
  ed_consultant_floor: 'curve_ed_minimum_staffing_consultant_floor', ed_visits_per_consultant: 'staff_ni_em_consultant_wte_attendances_per_wte',
  ed_middle_floor: 'curve_ed_minimum_staffing_tier34_floor', ed_junior_floor: 'curve_ed_minimum_staffing_tier2_floor', paramedics_per_ambulance: 'v1_paramedics_per_ambulance',
  wage_doctors: 'cost_ni_specialty_doctor_full_cost_recommended_with_out_of_hours', wage_nurses: 'cost_band5_nurse_full_cost', wage_paramedics: 'v1_wage_paramedic_gbp', wage_gps: 'v1_cost_gp_year_gbp',
  agency_cap: 'agency_cap', agency_premium_doctors: 'v1_agency_premium_doctors', agency_premium_nurses: 'v1_agency_premium_nurses', agency_premium_paramedics: 'v1_agency_premium_nurses', agency_premium_gps: 'v1_agency_premium_doctors',
  intl_cost: 'v1_intl_cost_gbp', intl_delay_days: 'v1_intl_delay_days', intl_max_doctors: 'v1_intl_max_doctors_year', intl_max_nurses: 'v1_intl_max_nurses_year', intl_max_paramedics: 'v1_intl_max_paramedics_year', intl_max_gps: 'v1_intl_max_gps_year',
  train_years_doctors: 'train_medicine_qub', train_years_nurses: 'train_nursing_degree_ulster', train_years_paramedics: 'v1_train_years_paramedic', train_years_gps: 'v1_train_years_gp',
  train_max_doctors: 'ni_medical_school_places_total', train_max_nurses: 'v1_train_places_nurses', train_max_paramedics: 'v1_train_places_paramedics', train_max_gps: 'v1_train_places_gps',
  train_cost_place_year: 'v1_train_cost_place_year_gbp', staff_review_days: 'v1_staff_review_days', staff_commute_min: 'v1_staff_commute_min', staff_shortage_local_share: 'v1_staff_shortage_local_share',
  // GPs (R17)
  gp_consults_per_person: 'v1_gp_consults_per_person', gp_consults_per_gp: 'v1_gp_consults_per_gp_year', gp_unmet_to_ae_share: 'v1_gp_unmet_to_ae_share', gp_reach_min: 'gp_reach',
  gp_effect_per_capacity: { id: 'gp_preferred_gp_pct_effect', scale: -1 }, gp_effect_cap: { id: 'gp_access_effect_cap_pct', scale: -0.01 }, par_gps: 'v1_par_gps',
  // social care and delayed discharge (R15, R24, R32)
  care_home_places_today: 'dem_care_packages_2024_total', care_home_nursing_today: 'dem_care_packages_2024_nursing', home_care_packages_today: 'dem_domiciliary_care_2023_clients',
  home_care_hours_per_client: 'dem_domiciliary_care_2023_hours_per_client', cost_care_home_week_nursing: 'cost_care_home_week_nursing', cost_care_home_week_residential: 'cost_care_home_week_residential',
  cost_home_care_hour: 'cost_home_care_hour', rate_care_home_resident: { bands: 'rate_care_home_trust_funded_resident' }, rate_home_care_client: { bands: 'rate_domiciliary_care_client' },
  delay_share_care_home: { id: 'bt_delayed_discharge_care_home_share', scale: 0.01 }, delay_share_home_care: { id: 'home_care_delay_share', scale: 0.01 },
  care_home_elasticity: 'curve_care_home_capacity_vs_delays_e_care_home_attributable', home_care_elasticity: 'home_care_delay_elasticity',
  care_ratio_floor: 'v1_care_ratio_floor', care_delay_mean_days: 'v1_care_delay_mean_days', care_delay_share: 'v1_care_delay_share', delay_split_by_beds: 'v1_delay_split_by_beds', delayed_bed_days_today: 'ni_delayed_discharge_bed_days_latest_12m_total',
  // planned surgery: theatres, the waiting list (R16, R30)
  theatre_cases_year: 'v1_theatre_cases_year', par_theatres: 'v1_par_theatres', par_surgical_beds: 'v1_par_surgical_beds', theatre_cases_ni: 'v1_theatre_cases_ni', theatre_cases_elective: 'v1_theatre_cases_elective', day_case_share: 'v1_day_case_share',
  rate_daycase: 'v1_daycase_theatre_per_1000', planned_surgical_share: 'v1_planned_surgical_share', emergency_surgery_share: 'v1_emergency_surgery_share', planned_demand_uplift: 'v1_planned_demand_uplift',
  cost_theatre_year: 'v1_theatre_cost_year_gbp_m', cap_theatre: 'curve_capital_cost_per_bed_per_hub_theatre_gbp_m', hub_gain: 'curve_elective_hub_throughput_g_central', hub_list_effect: 'v1_hub_list_effect', list_start: 'ni_wl_ipdc_latest_total',
  real_planned_stays: 'rate_elective_inpatient_admission_ni_total', real_list_growth: 'wl_ipdc_growth_2016_2022_per_year',
  // mental health and Pharmacy First (Layer 5)
  rate_mh_crisis: 'v1_mh_crisis_ed_per_1000', mh_crisis_ed_year: 'v1_mh_crisis_ed_year', mh_psych_admit_share: 'v1_mh_psych_admit_share', mh_beds: 'v1_mh_beds', mh_admissions_year: 'v1_mh_admissions_year', mh_los_days: 'v1_mh_los_days',
  mh_crisis_team_admit_ratio: 'v1_mh_crisis_team_admit_ratio', mh_coverage_today: 'v1_mh_coverage_today', par_mh_teams: 'v1_par_mh_teams', mh_team_nurses: 'v1_mh_team_nurses', mh_wait_days: 'v1_mh_wait_days', mh_ed_wait_min_days: 'v1_mh_ed_wait_min_days', mh_ed_wait_mean_days: 'v1_mh_ed_wait_mean_days', mh_wait_scale_days: 'v1_mh_wait_scale_days', mh_rvh_over_12h: 'v1_mh_rvh_over_12h_2024', mh_team_reach_model: 'v1_mh_team_reach_model',
  mh_prevalence_vs_england: 'ni_mh_prevalence_vs_england_pct', mh_spend_per_head: 'ni_mh_spend_per_head_gbp',
  pharmacy_first_cost: 'v1_pharmacy_first_cost_gbp_m', pharmacy_first_consults: 'v1_pharmacy_first_consults_year', pharmacy_first_gp_share: 'v1_pharmacy_first_gp_share', pharmacy_gp_ceiling: 'v1_pharmacy_gp_ceiling',
  // report card (Layer 6)
  legacy_strong: 'v1_legacy_strong', legacy_steady: 'v1_legacy_steady', legacy_fragile: 'v1_legacy_fragile',
  // outbreaks (Layer 7)
  covid_weeks: 'v1_covid_weeks', covid_los_days: 'v1_covid_los_days', covid_icu_share: 'v1_covid_icu_share', covid_icu_los_days: 'v1_covid_icu_los_days', covid_start_day: 'v1_covid_start_day',
  covid_ed_change: 'v1_covid_ed_change', covid_admit_change: 'v1_covid_admit_change', covid_planned_change: 'v1_covid_planned_change', covid_deaths_registered: 'v1_covid_deaths_registered', covid_icu_beds_peak: 'v1_covid_icu_beds_peak',
  covid_peak_inpatients_wave1: 'v1_covid_peak_inpatients_wave1', covid_peak_inpatients_autumn2020: 'v1_covid_peak_inpatients_autumn2020', covid_peak_inpatients_jan2021: 'v1_covid_peak_inpatients_jan2021', covid_peak_inpatients_omicron: 'v1_covid_peak_inpatients_omicron',
  covid_peak_icu_wave1: 'v1_covid_peak_icu_wave1', covid_peak_icu_jan2021: 'v1_covid_peak_icu_jan2021',
  plague_r0: 'v1_plague_r0', plague_latent_days: 'v1_plague_latent_days', plague_infectious_days: 'v1_plague_infectious_days', plague_r_controlled: 'v1_plague_r_controlled', plague_detect_cases: 'v1_plague_detect_cases',
  plague_seed_cases: 'v1_plague_seed_cases', plague_icu_share: 'v1_plague_icu_share', plague_los_days: 'v1_plague_los_days', plague_madagascar_cfr: 'v1_plague_madagascar_cfr',
  wnv_neuro_per_100k: 'v1_wnv_neuro_per_100k', wnv_season_start_doy: 'v1_wnv_season_start_doy', wnv_season_peak_doy: 'v1_wnv_season_peak_doy', wnv_season_end_doy: 'v1_wnv_season_end_doy', wnv_icu_share: 'v1_wnv_icu_share', wnv_los_days: 'v1_wnv_los_days',
  // events (Layer 6)
  ev_flu_per_year: 'v1_ev_flu_per_year', ev_flu_admission_rise: 'v1_ev_flu_admission_rise', ev_flu_weeks: 'v1_ev_flu_weeks', ev_noro_bed_days_share: 'v1_ev_noro_bed_days_share', ev_noro_ward_beds: 'v1_ev_noro_ward_beds',
  ev_noro_days: 'v1_ev_noro_days', ev_strike_days_per_year: 'v1_ev_strike_days_per_year', ev_strike_planned_cut: 'v1_ev_strike_planned_cut', ev_cyber_per_year: 'v1_ev_cyber_per_year', ev_cyber_planned_share: 'v1_ev_cyber_planned_share',
  ev_cyber_weeks: 'v1_ev_cyber_weeks', ev_storm_per_year: 'v1_ev_storm_per_year', ev_storm_days: 'v1_ev_storm_days', ev_budget_per_year: 'v1_ev_budget_per_year', ev_budget_unfunded_share: 'v1_ev_budget_unfunded_share',
  // escalation beds: running over 100% (outcome penalty, staff strain)
  escalation_max_share: 'v1_escalation_max_share', hot_mortality_rise: 'v1_hot_mortality_rise', admitted_mortality_30d: 'v1_admitted_mortality_30d', burnout_or_per_patient: 'v1_burnout_or_per_patient',
  // what going without care does (estimates with ranges: see each row's notes)
  unmet_ae_rise: 'v1_unmet_ae_rise', unmet_ae_cut_ref: 'v1_unmet_ae_cut_ref', unmet_admission_rr: 'v1_unmet_admission_rr', unmet_base_admissions: 'v1_unmet_base_admissions',
  unmet_mortality_or: 'v1_unmet_mortality_or', unmet_base_mortality_care_home: 'v1_unmet_base_mortality_care_home', unmet_base_mortality_home_care: 'v1_unmet_base_mortality_home_care',
  unmet_placement_or: 'v1_unmet_placement_or', unmet_base_placement: 'v1_unmet_base_placement',
  unmet_admission_rr_uk: 'v1_unmet_admission_rr_uk', unmet_admission_rr_us: 'v1_unmet_admission_rr_us', unmet_mortality_or_uk: 'v1_unmet_mortality_or_uk', unmet_mortality_or_us: 'v1_unmet_mortality_or_us',
  unmet_placement_or_uk: 'v1_unmet_placement_or_uk', unmet_placement_or_us: 'v1_unmet_placement_or_us',
  waits_weight_ae: 'v1_waits_weight_ae', waits_weight_list: 'v1_waits_weight_list', waits_weight_mh: 'v1_waits_weight_mh', waits_mh_ratio_cap: 'v1_waits_mh_ratio_cap', par_escalation_bed_days: 'v1_par_escalation_bed_days',
unmet_need_deprived_ratio: 'v1_unmet_need_deprived_ratio', ni_hi_emergency_admissions_deprived_gap_pct: 'ni_hi_emergency_admissions_deprived_gap_pct', ni_hi_emergency_care_deprived_gap_pct: 'ni_hi_emergency_care_deprived_gap_pct', ni_hi_preventable_deaths_deprived_gap_pct: 'ni_hi_preventable_deaths_deprived_gap_pct', fair_weight_deaths: 'v1_fair_weight_deaths', fair_weight_waits: 'v1_fair_weight_waits',
    real_cat2_worst_month: 'v1_amb_cat2_worst_month_min', real_lost_hours: 'ni_nias_turnaround_hours_lost_2025_26', real_ed_12h_all: { id: 'ts_ed_over_12h_all_eds_pct_2025_26', scale: 0.01 }, real_ed_12h_type1: { id: 'ts_ed_over_12h_type1_pct_2025_26', scale: 0.01 },
  // NI today (used only to size v1/systems/ni_today.json)
  par_acute_beds: 'v1_par_acute_beds', par_icu_beds: 'v1_par_icu_beds', par_maternity_occupancy: 'v1_par_maternity_occupancy', par_ambulances: 'v1_par_ambulances_24_7'
};
// NI today's real hospitals (used by tools/make_par.js to give each hospital in systems/ni_today.json its `real` list).
// Each real hospital's bank rows: v1_hosp_{id}_acute_beds_available / _acute_beds_occupied / _acute_inpatients /
// _acute_non_elective, and HOSPITAL_ED: its A&E or urgent care attendances (suffixes of ni_ed_attendances_by_site_2025_26_*;
// the children's A&E shares the Royal's site). STEP_DOWN: units with no A&E that admit medical patients from a hospital's catchment.
C.SITE_HOSPITALS = {
  belfast_west: ['rvh', 'bch'], belfast_north: ['mater'], dundonald: ['ulster'], lisburn: ['lvh'], downpatrick: ['downe'], antrim: ['antrim'],
  coleraine: ['causeway'], portadown: ['craigavon'], newry: ['daisyhill'], derry_londonderry: ['altnagelvin'], enniskillen: ['swah'], omagh: ['omagh']
};
C.HOSPITAL_ED = { rvh: ['royal_victoria', 'rbhsc'], mater: ['mater'], ulster: ['ulster'], antrim: ['antrim_area'], causeway: ['causeway'], craigavon: ['craigavon_area'],
  daisyhill: ['daisy_hill'], altnagelvin: ['altnagelvin_area'], swah: ['south_west_acute'], lvh: ['lagan_valley_type_3'], downe: ['downe_type_3'], omagh: ['omagh_uctc'] };
C.STEP_DOWN = { ulster: ['lvh', 'downe'], swah: ['omagh'] };
// Deprivation (NIMDM 2017): zones with a town row of their own (v1_dep_zone_{zone id}); every other zone uses its council area's
// row (v1_dep_lgd_{council slug}). Value: share of the area's SOAs in NI's most deprived 20%.
C.DEP_ZONES = ['derry', 'strabane', 'limavady', 'craigavon', 'newry', 'ballymena', 'coleraine', 'omagh_town', 'larne', 'enniskillen', 'dungannon', 'downpatrick', 'armagh', 'newtownards',
  'carrickfergus', 'newtownabbey', 'banbridge', 'antrim', 'bangor', 'lisburn', 'cookstown', 'magherafelt', 'ballymoney', 'belfast_north', 'belfast_west', 'belfast_south', 'belfast_east'];
// Each real hospital's trust: delayed discharge bed days are published by trust (ni_delayed_discharge_bed_days_latest_12m_by_trust_*).
C.HOSPITAL_TRUST = { rvh: 'belfast', mater: 'belfast', bch: 'belfast', ulster: 'south_eastern', lvh: 'south_eastern', downe: 'south_eastern', antrim: 'northern', causeway: 'northern',
  craigavon: 'southern', daisyhill: 'southern', altnagelvin: 'western', swah: 'western', omagh: 'western' };
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

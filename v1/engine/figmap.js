// Wiring from each engine key to its row in bank/figures.csv. Ids only, never values.
//   'id'                       one bank row
//   { id, scale }              one row, converted (per cent -> share is 0.01, pounds -> £m is 1e-6)
//   { bands: 'prefix' }        six rows, one per age band: prefix_0_15 ... prefix_85
//   { lgd: 'pop_lgd_{}_x' }    eleven rows, one per council area ({} = the area's slug)
// A new engine number = a new bank row + a line here.
(function (C) {
'use strict';
C.FIGMAP = {
  // run length and calendar
  sim_years: 'v1_sim_years',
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
  // wards
  los_general: 'acute_avg_length_of_stay_2025_26'
};
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

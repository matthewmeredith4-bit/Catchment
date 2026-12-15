// One trust's beds and A&E, for Seven Days (engine/crisis.js). Kept from the three-day Daily (5 Dec 2026), which was deleted on
// 16 Dec 2026 (Matt); the namespace C.Daily stays so crisis.js reads it unchanged.
//   Y.base   the trust (or, with `others`, its neighbours as one pool) as it really is: A&E visits, the real 12-hour share,
//            beds, occupied beds, admissions, where the trust sits on rule R13's curve (all grade A rows)
//   Y.size   what one of the Daily's measures would do in this trust, sized from bank rows
//   Y.number / Y.dateOf  the number of a day counted from v1_daily_epoch (Seven Days numbers its weeks this way)
(function (C) {
'use strict';
const DAY = 86400000, Y = C.Daily = {};
Y.epoch = D => Date.parse(D.figures[C.FIGMAP.daily_epoch || 'v1_daily_epoch'].value + 'T00:00:00Z');
Y.number = (D, iso) => Math.floor((Date.parse(iso + 'T00:00:00Z') - Y.epoch(D)) / DAY) + 1;
Y.dateOf = (D, n) => new Date(Y.epoch(D) + (n - 1) * DAY).toISOString().slice(0, 10);
const edHospitals = (D, trust) => Object.keys(C.HOSPITAL_TRUST).filter(h => (!trust || C.HOSPITAL_TRUST[h] === trust) && D.figures['site_' + h + '_t1_att']);
// The trust as it really is (all grade A rows): the week's starting point.
// (`others`: the same sums over every other trust's hospitals, the neighbours a divert or a transfer leans on)
Y.base = function (D, trust, others) { const memo = trust + (others ? '|others' : ''); D._dlyBase = D._dlyBase || {}; if (D._dlyBase[memo]) return D._dlyBase[memo];
  const all = edHospitals(D), own = edHospitals(D, trust), hs = others ? all.filter(h => own.indexOf(h) < 0) : own, sum = (list, f) => list.reduce((a, h) => a + f(h), 0), r = (h, k) => D.row('v1_hosp_' + h + '_' + k);
  const att = sum(hs, h => D.row('site_' + h + '_t1_att')), long = sum(hs, h => D.row('site_' + h + '_t1_12h')), attNI = sum(all, h => D.row('site_' + h + '_t1_att'));
  const beds = sum(hs, h => r(h, 'acute_beds_available')), occ = sum(hs, h => r(h, 'acute_beds_occupied')), nonel = sum(hs, h => r(h, 'acute_non_elective')), inpat = sum(hs, h => r(h, 'acute_inpatients')), nonelNI = sum(all, h => r(h, 'acute_non_elective'));
  const p = long / att, p0 = D.n('p12_p0'), k = D.n('p12_k'), E = nonel / 365, P = (inpat - nonel) / 365;
  const b = { trust, hospitals: hs, att_day: att / 365, p12: p, beds, occupied: occ, fill: occ / beds, adm_day: E, planned_day: P, mu: (E + P) / 24 / occ, flu_share: nonel / nonelNI,
    fill_star: D.n('p12_occ0') + Math.sqrt(Math.max(0, (p - p0) / k)), // where on rule R13's curve this trust really sits
    escalation: others ? 0 : D.row('ni_service_pressures_dashboard_snapshot_escalation_beds_above_funded_' + trust), complex: others ? 0 : D.row('ni_service_pressures_dashboard_snapshot_medically_optimised_complex_discharge_patients_' + trust),
    amb_day: D.n('dly_ni_arrivals') / 365 * att / attNI, handover: sum(hs, h => D.row('site_' + h + '_t1_att') * r(h, 'handover_dec2025_min')) / att,
    ni_lost_min: D.n('dly_ni_hours_lost') * 60 / D.n('dly_ni_arrivals') };
  return (D._dlyBase[memo] = b); };
// What each of the Daily's measures would do in this trust: sizes from the bank, for the card's face and for the model.
Y.size = function (D, trust, id) { const b = Y.base(D, trust);
  if (id === 'escalation') return { beds: Math.round(b.escalation * D.n('dly_escalation_share')), lead: D.n('dly_escalation_lead_h'), hours: D.n('dly_overtime_hours') };
  if (id === 'pause') return { per_day: b.planned_day * D.n('ev_strike_planned_cut'), bed_days: D.n('dly_pause_bed_days'), notice: D.n('dly_pause_notice_h') };
  if (id === 'd2a') return { per_day: b.complex * (1 / D.n('dly_d2a_days_after') - 1 / D.n('dly_d2a_days_before')), lead: D.n('dly_d2a_lead_h') };
  if (id === 'divert') return { hours: D.n('dly_divert_hours'), share: D.n('dly_amb_admission_share'), per_day: b.adm_day * D.n('dly_amb_admission_share') };
  if (id === 'mutual') return { patients: D.n('dly_mutual_patients'), lead: D.n('dly_mutual_lead_h') };
  if (id === 'agency') return { beds: Math.round(b.beds * D.n('ni_agency_nurse_headroom')), lead: D.n('dly_agency_lead_h'), hours: D.n('dly_agency_hours') };
  if (id === 'military') return { beds: Math.round(D.n('dly_medics') / 5 / D.n('nurses_per_bed')), lead: D.n('dly_medics_lead_h') };
  return {}; };
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

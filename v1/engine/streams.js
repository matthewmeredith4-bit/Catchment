// Patient streams: who arrives, how often, and which service they need first. No numbers here, only bank keys.
// rate.plus / rate.minus: age-band rates per 1,000 people a year, added and taken away.
// A rate key is six age-band rows, or one all-ages row where the bank has no age split.
// seasonal: follows the winter/summer swing in emergency admissions (rule R29).
// choice: people pick between providers by size and distance (sim.shares); otherwise the nearest takes them.
// entry: the service the group needs first. A node type that offers that service takes them in.
// dep: emergency demand rises with deprivation (NI Health Inequalities Report: the most deprived fifth's rate against the NI average)
// cat: ambulance response category (1 or 2) for streams that come by ambulance.
// routine: logged as one line a week per zone, stream and destination (the log stays small); urgent streams are logged daily.
(function (C) {
'use strict';
C.STREAMS = [
  { id: 'minor', dep: 'ni_hi_emergency_care_deprived_gap_pct', routine: true, label: 'A&E visit, sent home', rate: { plus: ['rate_ed'], minus: ['rate_emergency_adm', 'rate_mh_crisis'] }, entry: 'ed', choice: true },
  // people in a mental health crisis (self-harm or suicidal thoughts): real NI presentations, taken out of the stream above
  { id: 'mh_crisis', dep: 'ni_hi_emergency_care_deprived_gap_pct', label: 'Mental health crisis', rate: { plus: ['rate_mh_crisis'] }, entry: 'ed', choice: true },
  { id: 'admit', dep: 'ni_hi_emergency_admissions_deprived_gap_pct', routine: true, label: 'Emergency admission', rate: { plus: ['rate_emergency_adm'], minus: ['rate_stroke', 'rate_stemi', 'rate_trauma', 'rate_icu'] }, seasonal: true, entry: 'ed', choice: true },
  { id: 'icu', dep: 'ni_hi_emergency_admissions_deprived_gap_pct', label: 'Critically ill, needs intensive care', rate: { plus: ['rate_icu'] }, seasonal: true, entry: 'ed', choice: true },
  // complex cases go by ambulance to the nearest hospital that takes them (A&E and intensive care, and for today's real hospitals their
  // real role: stroke unit, primary PCI centre, major trauma centre); if there is none, to the nearest A&E
  { id: 'stroke', dep: 'ni_hi_emergency_admissions_deprived_gap_pct', cat: 2, label: 'Stroke', rate: { plus: ['rate_stroke'] }, entry: 'stroke_unit', fallback: 'ed', complex: true },
  { id: 'stemi', dep: 'ni_hi_emergency_admissions_deprived_gap_pct', cat: 2, label: 'Heart attack', rate: { plus: ['rate_stemi'] }, entry: 'heart_centre', fallback: 'ed', complex: true },
  { id: 'trauma', dep: 'ni_hi_emergency_admissions_deprived_gap_pct', cat: 1, label: 'Major trauma', rate: { plus: ['rate_trauma'] }, entry: 'trauma_centre', fallback: 'ed', complex: true },
  { id: 'ohca', dep: 'ni_hi_emergency_admissions_deprived_gap_pct', cat: 1, label: 'Cardiac arrest outside hospital', rate: { plus: ['rate_ohca'] }, entry: 'ohca' },
  { id: 'maternity', routine: true, label: 'Birth', rate: { plus: ['rate_births'] }, entry: 'maternity', choice: true },
  // planned work joins a hospital's waiting list (Layer 4); uplift: more joins the list than NI treats today (rule R30)
  // outbreak patients (Layer 7): no demand of their own here; the outbreak node sends them (nodes/outbreak.js)
  { id: 'outbreak', label: 'Outbreak patient', rate: { plus: [] }, entry: 'ed', choice: true },
  { id: 'planned', routine: true, label: 'Planned inpatient stay', rate: { plus: ['rate_planned_inpatient'] }, entry: 'planned', choice: true, uplift: 'planned_demand_uplift' },
  { id: 'daycase', routine: true, label: 'Day-case operation', rate: { plus: ['rate_daycase'] }, entry: 'daycase', choice: true, uplift: 'planned_demand_uplift' }
];
C.stream = id => C.STREAMS.find(s => s.id === id);
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

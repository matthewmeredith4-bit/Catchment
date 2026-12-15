// Outbreak mode (Layer 7). A system file may name an outbreak ("outbreak": "covid"); NI today is graded
// under the same outbreak. Each day the outbreak produces patients who need a hospital bed (some in intensive care), with
// their own lengths of stay; they go to the A&E people would use, and compete for beds with everyone else.
//  - covid: a replay of NI's real weekly COVID-19 admissions (DoH dashboard), with the real fall in A&E visits and planned work
//    in the first pandemic year (rule R35);
//  (the hypothetical plague and West Nile virus outbreaks were deleted with their modes on 16 Dec 2026, Matt)
// Deaths from the disease itself are not modelled or scored (golden rule 4): the game shows what the outbreak does to the
// system and to everyone else who needs it.
(function (C) {
'use strict';
C.OUTBREAKS = {
  covid: { label: 'COVID-19 in Northern Ireland', real: true }
};
C.outbreakOf = spec => C.OUTBREAKS[spec.outbreak] ? spec.outbreak : null;
// what each outbreak's patients need: share in intensive care, ward stay, intensive care stay (bank keys)
C.outbreakCare = (D, k) => ({ icu: D.n('covid_icu_share'), los: D.n('covid_los_days'), losIcu: D.n('covid_icu_los_days') });
// Staff absence in the real COVID-19 waves (overnight run, 5 Dec 2026): the three quarters DoH NI gave the Inquiry, as the gap
// over a normal year. A modest share of that gap (grade D) becomes general beds that cannot be staffed; the rest was covered
// by redeployment, extra shifts and stopping planned work. Quarters with no published figure add nothing.
const ABSENCE = [['cv_absence_q2_2020', '2020-04-01', '2020-07-01'], ['cv_absence_q4_2020', '2020-10-01', '2021-01-01'], ['cv_absence_q1_2021', '2021-01-01', '2021-04-01']];
C.covidAbsence = function (D, t) { // t = days since the first week of the replay; returns the share of general beds closed
  const day0 = Date.parse(D.figures[C.FIGMAP.cv_replay_week1].value + 'T00:00:00Z'), now = day0 + t * 864e5;
  for (const q of ABSENCE) if (now >= Date.parse(q[1] + 'T00:00:00Z') && now < Date.parse(q[2] + 'T00:00:00Z')) return Math.max(0, D.n(q[0]) - D.n('cv_absence_normal')) / 100 * D.n('cv_absence_bed_share');
  return 0; };
C.registerNode('outbreak', {
  auto: true,
  create(cfg, sim) { const k = C.outbreakOf(sim.spec); sim.ob = { kind: k, mult: {}, planned: 1 }; if (!k) return { kind: null };
    const D = sim.D, node = { kind: k, care: C.outbreakCare(D, k), start: sim.spec.outbreak_start != null ? +sim.spec.outbreak_start : D.n('covid_start_day'), rng: C.makeRng(((sim.spec.seed || 1) * 31337 + 7) >>> 0), E: 0, I: 0, cases: 0, R: 0 };
    if (k === 'covid') { node.weeks = []; const W = D.n('covid_weeks'), ids = Object.keys(D.figures).filter(id => /^v1_covid_adm_week_/.test(id)).sort();
      ids.slice(0, W).forEach(id => node.weeks.push(D.row(id))); }
    return node; },
  ready(node, sim) { if (!node.kind) return; // patients come from each zone in proportion to its age-based emergency demand
    const pop = sim.nodes.find(n => n.type === 'population'), ai = C.STREAMS.findIndex(s => s.id === 'admit'), w = sim.zones.map((z, zi) => pop.def.mean(pop, sim, ai, zi, 0)), t = w.reduce((a, b) => a + b, 0);
    node.share = w.map(v => v / t); node.hosp = sim.nodes.filter(n => n.type === 'hospital'); },
  // new patients today (expected number, NI-wide)
  today(node, sim) { const D = sim.D, d = sim.day, k = node.kind, t = d - node.start;
    if (k === 'covid') { if (t < 0) return 0; const w = Math.floor(t / C.UNITS.daysPerWeek); const m = sim.spec.covid && sim.spec.covid.mult ? (sim.spec.covid.mult[w] != null ? sim.spec.covid.mult[w] : 1) : 1; return w < node.weeks.length ? node.weeks[w] * m / C.UNITS.daysPerWeek : 0; } // the measures game scales each real week (covid_measures.js)
    return 0; },
  calendar(node, sim) { if (!node.kind || sim.warm) return; const D = sim.D, t = sim.day - node.start;
    // the real first pandemic year: fewer A&E visits (in the measures game planned surgery can be kept going, or cut for two years), much less planned work (rule R35)
    const pl = (sim.spec.covid && sim.spec.covid.planned) || 'real', cut = node.kind === 'covid' && t >= 0 && t < C.UNITS.daysPerYear * (pl === 'longer' ? 2 : 1), firstYear = node.kind === 'covid' && t >= 0 && t < C.UNITS.daysPerYear; sim.ob.mult = firstYear ? { minor: D.n('covid_ed_change'), admit: D.n('covid_admit_change') } : {}; sim.ob.planned = cut && pl !== 'kept' ? D.n('covid_planned_change') : 1;
    // staff absence: in the measures game it rises and falls with that week's admissions against the real ones
    let ab = 0; if (node.kind === 'covid' && t >= 0) { const w = Math.floor(t / C.UNITS.daysPerWeek), m = sim.spec.covid && sim.spec.covid.mult && sim.spec.covid.mult[w] != null ? sim.spec.covid.mult[w] : 1; ab = C.covidAbsence(D, t) * m; }
    sim.ob.absent = ab; },
  demand(node, sim) { if (!node.kind || sim.warm) return; const mean = this.today(node, sim); let n = sim.rng.poisson(mean);
    if (n > 0) { sim.tally('outbreak_admissions', n); const per = node.share.map(s => s * n); // to the A&E people would use
      per.forEach((m, zi) => { const k = Math.floor(m) + (sim.rng.next() < m % 1 ? 1 : 0); if (k > 0) sim.sendSplit('ed', { s: 'outbreak', n: k, z: zi }); }); } },
  close(node, sim) { if (!node.kind || sim.warm) return; const ward = node.hosp.reduce((a, h) => a + h.dz.g, 0), icu = node.hosp.reduce((a, h) => a + h.dz.i, 0), wait = node.hosp.reduce((a, h) => a + h.dz.wait, 0);
    sim.tally('outbreak_bed_days', ward + icu + wait); sim.emit('outbreak', { kind: node.kind, in_hospital: ward + icu + wait, in_icu: icu, waiting_for_bed: wait });
    if (ward + icu + wait > 0) sim.first('outbreak_patients', { kind: node.kind });
    node.peak = Math.max(node.peak || 0, ward + icu + wait); node.peakIcu = Math.max(node.peakIcu || 0, icu); sim.outbreakPeak = { in_hospital: node.peak, in_icu: node.peakIcu, cases: node.cases }; }
});
})(typeof module !== 'undefined' ? require('../ns') : window.CatchmentV1);

// Turns a finished run into the numbers behind the four grades, and grades them against NI today
// (the same engine run on the real network, v1/systems/ni_today.json).
(function (C) {
'use strict';
const tot = (sim, k) => (sim.stats[k] || { total: 0 }).total;
C.summarise = function (sim) {
  const D = sim.D, st = sim.stats, years = sim.years, lgds = D.map.lgd.map(l => l.id);
  let popYears = 0; for (let y = 0; y < years; y++) sim.zones.forEach(z => { popYears += z.byYear[y].reduce((a, b) => a + b, 0); });
  const capital = C.capital((sim.opts && sim.opts.builtSpec) || sim.spec, D).total, // builtSpec: everything built at any point of a run changed part-way (Design mode), so closing a hospital never refunds its building
    run = Object.keys(st).filter(k => k.indexOf('cost_') === 0).reduce((a, k) => a + st[k].total, 0);
  const deaths = tot(sim, 'urgent_deaths') + tot(sim, 'deaths_wait') + tot(sim, 'deaths_unmet_care') + tot(sim, 'deaths_running_hot'), seen = tot(sim, 'ed_seen');
  const rate = l => { const c = (st.urgent_cases || { byLgd: {} }).byLgd[l] || 0, d = (st.urgent_deaths || { byLgd: {} }).byLgd[l] || 0; return c ? d / c : 0; };
  const overall = tot(sim, 'urgent_cases') ? tot(sim, 'urgent_deaths') / tot(sim, 'urgent_cases') : 0, by = {}; let worst = null;
  lgds.forEach(l => { by[l] = +rate(l).toFixed(4); if (!worst || by[l] > by[worst]) worst = l; });
  const m = k => tot(sim, 'cases_' + k) ? +(tot(sim, 'minutes_' + k) / tot(sim, 'cases_' + k)).toFixed(1) : null;
  const totals = {}; Object.keys(st).sort().forEach(k => { totals[k] = Math.round(st[k].total * 100) / 100; });
  return {
    system: sim.spec.name, seed: sim.spec.seed || 1, years,
    lives: { deaths_per_year: +(deaths / years).toFixed(1), urgent_deaths: tot(sim, 'urgent_deaths'), wait_deaths: tot(sim, 'deaths_wait'), unmet_care_deaths: tot(sim, 'deaths_unmet_care'), running_hot_deaths: tot(sim, 'deaths_running_hot'), by_stream: ['stroke', 'stemi', 'trauma', 'ohca', 'icu'].reduce((o, k) => { o[k] = tot(sim, 'deaths_' + k); return o; }, {}) },
    waits: { long_wait_share: tot(sim, 'ed_load') ? +(tot(sim, 'ed_long') / tot(sim, 'ed_load')).toFixed(4) : 1, visits: seen, long_waits: tot(sim, 'ed_long'), left_unseen: tot(sim, 'ed_left'), from_no_gp: tot(sim, 'ed_from_no_gp'), overflow_days: tot(sim, 'ed_overflow_days'), by_year: (st.ed_long || { byYear: [] }).byYear.map((v, y) => +(v / Math.max(1, st.ed_load.byYear[y])).toFixed(3)) },
    cost: { per_head_per_year: Math.round((capital + run) * 1e6 / popYears), build: Math.round(capital), running_per_year: Math.round(run / years), parts: Object.keys(st).filter(k => k.indexOf('cost_') === 0).reduce((o, k) => { o[k.slice(5)] = Math.round(st[k].total / years); return o; }, {}) },
    fairness: C.fairness(sim, { worst_area: (D.map.lgd.find(l => l.id === worst) || {}).name, urgent_death_rate_by_area: by, overall_urgent_rate: +overall.toFixed(4) }),
    response: { cat1_mean_min: +(tot(sim, 'amb_resp1_sum') / sim.days).toFixed(1), cat2_mean_min: +(tot(sim, 'amb_resp2_sum') / sim.days).toFixed(1), crew_hours_lost_per_year: Math.round(tot(sim, 'amb_lost_hours') / years), minutes_to_treatment: { stroke: m('stroke'), stemi: m('stemi'), trauma: m('trauma'), ohca: m('ohca') } },
    care: { delayed_beds: +(tot(sim, 'delayed_bed_days') / sim.days).toFixed(1), delayed_by_year: (st.delayed_bed_days || { byYear: [] }).byYear.map(v => Math.round(v / sim.daysPerYear)),
      without_care_home_place: Math.round(tot(sim, 'care_unmet_ch') / years), without_home_care: Math.round(tot(sim, 'care_unmet_hc') / years), extra_ae_visits_per_year: Math.round(tot(sim, 'ed_from_unmet_care') / years), extra_admissions_per_year: Math.round(tot(sim, 'adm_from_unmet_care') / years), extra_deaths_per_year: +(tot(sim, 'deaths_unmet_care') / years).toFixed(1), cost_per_year: Math.round(tot(sim, 'cost_social_care') / years) },
    mental_health: { crisis_visits_per_year: Math.round(tot(sim, 'mh_crisis_visits') / years), psychiatric_admissions_from_ae_per_year: Math.round(tot(sim, 'mh_psych_admissions') / years), waiting_in_ae_on_average: +(tot(sim, 'mh_wait_days') / sim.days).toFixed(2),
      days_waited_in_ae_per_year: Math.round(tot(sim, 'mh_wait_days') / years), moved_to_general_bed_per_year: Math.round(tot(sim, 'mh_to_general_bed') / years), bed_occupancy: sim.mh ? +(tot(sim, 'mh_bed_days') / sim.days / sim.mh.beds.beds).toFixed(3) : null, coverage: sim.mh ? +(sim.mh.cover || 0).toFixed(3) : null },
    pharmacy_first: !!(sim.spec.policies || {}).pharmacy_first,
    outbreak: sim.ob && sim.ob.kind ? { kind: sim.ob.kind, label: C.OUTBREAKS[sim.ob.kind].label, admissions: Math.round(tot(sim, 'outbreak_admissions')), peak_in_hospital: (sim.outbreakPeak || {}).in_hospital || 0, peak_in_icu: (sim.outbreakPeak || {}).in_icu || 0, icu_refused: Math.round(tot(sim, 'outbreak_icu_refused')), cases: (sim.outbreakPeak || {}).cases || 0 } : null,
    events: Object.keys(C.EVENTS || {}).reduce((o, k) => { o[k] = tot(sim, 'events_' + k); return o; }, {}),
    sensitivity: C.sensitivity(sim.spec), budget: (function () { const R = C.runningPlan(sim.spec, D); return { running: R.budget, committed: Math.round(R.cost), escalation_per_year: Math.round(tot(sim, 'cost_escalation_beds') / years), escalation_money_ran_out: !!sim.firsts.escalation_money_out }; })(),
    planned: (function () { const w = sim.waitingList || { start: 0, ends: [], last: 0 }, done = tot(sim, 'planned_done') + tot(sim, 'daycase_done');
      return { list_start: Math.round(w.start), list_end: Math.round(w.last || 0), list_by_year: w.ends, list_mean: Math.round(tot(sim, 'list_days') / sim.days), stays_per_year: Math.round(tot(sim, 'planned_done') / years), day_cases_per_year: Math.round(tot(sim, 'daycase_done') / years),
        cancelled_for_beds_per_year: Math.round(tot(sim, 'planned_postponed') / years), cancelled_at_hospitals_without_ae_per_year: Math.round(tot(sim, 'planned_postponed_no_ae') / years), emergency_operations_per_year: Math.round(tot(sim, 'emergency_ops') / years), weeks_to_clear_at_end: done ? +((w.last || 0) / (done / sim.days * C.UNITS.daysPerWeek)).toFixed(1) : null }; })(),
    hot: { bed_days_per_year: Math.round(tot(sim, 'hot_bed_days') / years), hospital_days_per_year: Math.round(tot(sim, 'hot_days') / years), deaths_per_year: +(tot(sim, 'deaths_running_hot') / years).toFixed(1) },
    gps: { seen_per_year: Math.round(tot(sim, 'gp_seen') / years), could_not_get_appointment_per_year: Math.round(tot(sim, 'gp_unmet') / years), went_to_ae_instead_per_year: Math.round(tot(sim, 'gp_to_ae') / years) },
    staff: (sim.nodes.find(n => n.type === 'staff_pool') || {}).fill,
    firsts: sim.firsts, totals
  };
};
// Fairness: how people in NI's most deprived areas fare against the NI average (NIMDM 2017), on two measures:
//  - deaths the game counts (urgent cases, long waits for a bed, hospitals running hot, people without care), age-standardised;
//  - the share of A&E patients waiting over 12 hours.
// Deaths and waits recorded at a hospital are shared out to the areas its A&E patients come from. "Most deprived" weights each
// zone by its share of SOAs in NI's most deprived 20%. gap = 1 means the most deprived fare like everyone else.
C.fairness = function (sim, extra) {
  const D = sim.D, st = sim.stats, Z = sim.zones, zs = k => (st[k] || { byZone: {} }).byZone, pop = Z.map(z => z.pop);
  const eds = sim.nodes.filter(n => n.type === 'hospital' && n.ed.spaces > 0), from = {}; // A&E patients' zones, for each hospital
  eds.forEach(h => { from[h.id] = Z.map((z, zi) => { const x = sim.shares('ed', zi).find(q => q.node === h); return x ? pop[zi] * x.w : 0; }); const t = from[h.id].reduce((a, b) => a + b, 0) || 1; from[h.id] = from[h.id].map(v => v / t); });
  const byHosp = k => { const v = zs(k), out = Z.map(() => 0); eds.forEach(h => { const n = (v[h.zone] || 0) / eds.filter(x => x.zone === h.zone).length; from[h.id].forEach((f, zi) => { out[zi] += n * f; }); }); return out; };
  const byPatient = k => Z.map((z, zi) => zs(k)[zi] || 0);
  const add = (a, b) => a.map((v, i) => v + b[i]);
  let deaths = ['deaths_stroke', 'deaths_stemi', 'deaths_trauma', 'deaths_ohca', 'deaths_unmet_care'].map(byPatient).reduce(add);
  deaths = ['deaths_icu', 'deaths_wait', 'deaths_running_hot'].map(byHosp).reduce(add, deaths);
  const ls = eds.map(h => { const l = zs('ed_long')[h.zone] || 0, n = zs('ed_load')[h.zone] || 0; return n ? l / n : 0; });
  const longZ = Z.map((z, zi) => sim.shares('ed', zi).reduce((a, x) => a + x.w * (ls[eds.indexOf(x.node)] || 0), 0));
  const wd = Z.map(z => z.dep * z.pop), W = wd.reduce((a, b) => a + b, 0), P = pop.reduce((a, b) => a + b, 0);
  // Deaths are compared age-standardised, as NI's published inequality figures are: each zone's expected deaths are NI's deaths shared
  // by its age-based emergency demand (people's ages only, no deprivation), so a younger area is not made to look healthier.
  const popN = sim.nodes.find(n => n.type === 'population'), ai = C.STREAMS.findIndex(x => x.id === 'admit'), exp = Z.map(z => z.byYear[0].reduce((a, v, k) => a + v * popN.rates[ai][k], 0)), E = exp.reduce((a, b) => a + b, 0), Dt = deaths.reduce((a, b) => a + b, 0);
  const smrDep = Dt > 0 ? deaths.reduce((a, d, zi) => a + d * Z[zi].dep, 0) / Z.reduce((a, z, zi) => a + exp[zi] / E * Dt * z.dep, 0) : 1;
  const rateDep = deaths.reduce((a, d, zi) => a + d * Z[zi].dep, 0) / W, rateNi = Dt / P;
  const longDep = longZ.reduce((a, l, zi) => a + l * wd[zi], 0) / W, longNi = longZ.reduce((a, l, zi) => a + l * pop[zi], 0) / P;
  const gd = smrDep, gw = longNi > 0 ? longDep / longNi : 1, wD = D.n('fair_weight_deaths'), wW = D.n('fair_weight_waits');
  return Object.assign({ gap: +((gd * wD + gw * wW) / (wD + wW)).toFixed(3), deaths_gap: +gd.toFixed(3), preventable_gap_reproduced: +((gd - 1) / (D.n('ni_hi_preventable_deaths_deprived_gap_pct') / 100)).toFixed(3), long_wait_gap: +gw.toFixed(3), deaths_per_100k_deprived: +(rateDep * 1e5 / sim.years).toFixed(1), deaths_per_100k_ni: +(rateNi * 1e5 / sim.years).toFixed(1),
    long_wait_share_deprived: +longDep.toFixed(4), long_wait_share_ni: +longNi.toFixed(4) }, extra);
};
const GRADES = ['A', 'B', 'C', 'D', 'E'];
// Each measure is graded on its ratio to NI today (lower is better): the cut-offs are bank rows.
C.score = function (s, par, D) {
  const cuts = ['grade_a_ratio', 'grade_b_ratio', 'grade_c_ratio', 'grade_d_ratio'].map(k => D.n(k));
  const grade = r => { const i = cuts.findIndex(c => r <= c); return GRADES[i < 0 ? 4 : i]; };
  const one = (label, mine, theirs, unit) => { const r = theirs > 0 ? mine / theirs : (mine > 0 ? 9 : 1); return { label, you: mine, ni_today: theirs, unit, ratio: +r.toFixed(3), grade: grade(r) }; };
  const g = { lives: one('Lives', s.lives.deaths_per_year, par.lives.deaths_per_year, 'deaths a year among urgent cases, long waits, overfull wards and people without the care they need'),
    waits: one('Waiting times', s.waits.long_wait_share, par.waits.long_wait_share, 'share of A&E patients waiting over 12 hours'),
    cost: one('Cost', s.cost.per_head_per_year, par.cost.per_head_per_year, '£ per person per year, building included'),
    fairness: one('Fairness', s.fairness.gap, par.fairness.gap, 'how NI\'s most deprived areas fare against the NI average: deaths (age-standardised) and A&E long waits') };
  // Waiting times is three waits, each as a ratio to NI today: A&E patients over 12 hours, the planned-surgery waiting list
  // (its average size over the run), and days waited in A&E for a psychiatric bed. The weights are bank rows, tagged as assumptions.
  if (s.planned && par.planned && par.planned.list_mean > 0) { const rl = s.planned.list_mean / par.planned.list_mean, m0 = par.mental_health.days_waited_in_ae_per_year, m1 = s.mental_health.days_waited_in_ae_per_year;
    const rm = Math.min(D.n('waits_mh_ratio_cap'), m0 > 0 ? m1 / m0 : (m1 > 0 ? D.n('waits_mh_ratio_cap') : 1)), W = { ae: D.n('waits_weight_ae'), list: D.n('waits_weight_list'), mh: D.n('waits_weight_mh') };
    const r = (g.waits.ratio * W.ae + rl * W.list + rm * W.mh) / (W.ae + W.list + W.mh);
    g.waits.parts = { ae_over_12_hours: { ratio: g.waits.ratio, you: s.waits.long_wait_share, ni_today: par.waits.long_wait_share, weight: W.ae }, planned_list: { ratio: +rl.toFixed(3), you: s.planned.list_mean, ni_today: par.planned.list_mean, weight: W.list },
      psychiatric_bed_waits: { ratio: +rm.toFixed(3), you: m1, ni_today: m0, weight: W.mh } };
    g.waits.ratio = +r.toFixed(3); g.waits.grade = grade(r); g.waits.unit = 'A&E patients over 12 hours, the planned-surgery list, and days waited in A&E for a psychiatric bed'; }
  const pts = Object.keys(g).reduce((a, k) => a + (4 - GRADES.indexOf(g[k].grade)) * D.n('weight_' + k), 0); // weighted grade points, 4 = all A
  const rank = pts >= 3.5 ? 'Outstanding' : pts >= 2.75 ? 'Better than today' : pts >= 2 ? 'About as good as today' : pts >= 1 ? 'Worse than today' : 'In serious trouble';
  return { grades: g, points: pts, rank };
};
// The report card's words (Layer 6), built from the run's log against NI today's: the measure that most beat NI today and the one
// that most fell short fill a template from v1/report_templates.json; the legacy line compares year 10 with NI today's year 10.
C.REPORT_MEASURES = [
  { key: 'ae', count: true, what: 'A&E patients waiting over 12 hours', get: s => s.waits.long_wait_share },
  { key: 'cat2', words: ['shorter', 'longer'], what: 'Category 2 ambulance waits', get: s => s.response.cat2_mean_min },
  { key: 'list', words: ['shorter', 'longer'], what: 'the planned-surgery waiting list', get: s => s.planned.list_mean },
  { key: 'held', count: true, what: 'beds held by patients well enough to leave', get: s => s.care.delayed_beds },
  { key: 'unmet', count: true, what: 'people going without the care they need', get: s => s.care.without_care_home_place + s.care.without_home_care },
  { key: 'mh', count: true, what: 'days people in a mental health crisis waited in A&E for a bed', get: s => s.mental_health.days_waited_in_ae_per_year },
  { key: 'hot', count: true, what: 'days hospitals ran over 100% full', get: s => s.hot.hospital_days_per_year },
  { key: 'cost', words: ['lower', 'higher'], what: 'the cost per person', get: s => s.cost.per_head_per_year },
  { key: 'fair', words: ['narrower', 'wider'], what: 'the gap between the most deprived areas and the rest', get: s => s.fairness.gap },
  { key: 'lives', count: true, what: 'deaths among people the system was there for', get: s => s.lives.deaths_per_year, serious: true }
];
C.reportCard = function (s, par, D, seed) {
  const T = D.templates, pick = (list, k) => list[((seed || 1) * 2654435761 + k * 40503) % list.length >>> 0], pct = r => Math.round(Math.abs(r - 1) * 100);
  const rows = C.REPORT_MEASURES.map(m => { const you = m.get(s), them = m.get(par); return Object.assign({}, m, { you, them, ratio: them > 0 ? you / them : (you > 0 ? 9 : 1) }); }).filter(r => isFinite(r.ratio));
  const sorted = rows.slice().sort((a, b) => a.ratio - b.ratio), best = sorted[0], worst = sorted[sorted.length - 1];
  // counts read "there were 5% fewer A&E patients waiting over 12 hours"; levels read "the cost per person was 5% lower"
  const say = r => { const same = Math.abs(r.ratio - 1) < 0.005, vs = ' than with NI today\'s network';
    if (r.count) return same ? 'there were as many ' + r.what + ' as with NI today\'s network' : 'there were ' + pct(r.ratio) + '% ' + (r.ratio < 1 ? 'fewer ' : 'more ') + r.what + vs;
    const verb = /^the /.test(r.what) ? ' was ' : ' were ', w = r.words || ['lower', 'higher'];
    return r.what + verb + (same ? 'the same as with NI today\'s network' : pct(r.ratio) + '% ' + (r.ratio < 1 ? w[0] : w[1]) + vs); };
  const kind = rows.every(r => Math.abs(r.ratio - 1) < 0.005) ? 'same' : best.ratio >= 0.995 /* an unchanged measure never "shone" */ ? 'none_better' : worst.ratio <= 1.005 ? (best.serious && T.lives_better_all ? 'lives_better_all' : 'none_worse') : worst.serious ? 'serious' : best.serious && T.lives_better ? 'lives_better' : 'light', line = /* deaths are never the subject of a light line */ pick(T[kind], 1).replace('{best}', say(best)).replace('{worst}', say(worst));
  // legacy: year 10 against NI today's year 10
  const y10 = (o, k) => { const a = k === 'ae' ? o.waits.by_year : k === 'list' ? o.planned.list_by_year : k === 'held' ? o.care.delayed_by_year : null; return a && a.length ? a[a.length - 1] : null; };
  const ratios = ['ae', 'list', 'held'].map(k => { const a = y10(s, k), b = y10(par, k); return a != null && b > 0 ? a / b : null; }).filter(v => v != null).concat([s.response.cat2_mean_min / par.response.cat2_mean_min]);
  const L = ratios.reduce((a, b) => a + b, 0) / ratios.length, rating = L < D.n('legacy_strong') ? 'strong' : L <= D.n('legacy_steady') ? 'steady' : L <= D.n('legacy_fragile') ? 'fragile' : 'trouble';
  const ae10 = y10(s, 'ae'), pae10 = y10(par, 'ae');
  const legacy = T.legacy[rating] + ' In year 10, ' + Math.round(ae10 * 100) + '% of A&E patients wait over 12 hours (NI today\'s network: ' + Math.round(pae10 * 100) + '%), the planned-surgery list is ' + Math.round(y10(s, 'list')).toLocaleString('en-GB') + ' (' + Math.round(y10(par, 'list')).toLocaleString('en-GB') + '), and ' + y10(s, 'held') + ' beds a day are held by patients waiting for care (' + y10(par, 'held') + ').';
  return { line, kind, best: { key: best.key, ratio: +best.ratio.toFixed(3) }, worst: { key: worst.key, ratio: +worst.ratio.toFixed(3) }, legacy, legacy_rating: rating, legacy_ratio: +L.toFixed(3) };
};
// Run a design and NI today with the same seed, and grade one against the other.
C.play = function (spec, D, opts) {
  const errs = C.validate(spec, D); if (errs.length && !(opts && opts.force)) return { errors: errs };
  const res = C.simulate(spec, D, opts), parRes = C.simulate(Object.assign({}, D.par, { seed: spec.seed || 1, sensitivity: spec.sensitivity, outbreak: spec.outbreak }), D, { keep: () => false }); // NI today under the same sensitivity setting and outbreak // NI today under the same sensitivity setting
  res.par = parRes.summary; res.score = C.score(res.summary, parRes.summary, D); res.card = D.templates ? C.reportCard(res.summary, parRes.summary, D, spec.seed || 1) : null; res.errors = errs; return res;
};
C.printSummary = function (s, score) {
  const f = s.firsts.ae_overflow, yr = d => 'day ' + d + ' (year ' + (Math.floor(d / 365) + 1) + ')';
  console.log('lives     ', s.lives.deaths_per_year, 'deaths a year', JSON.stringify(s.lives.by_stream), 'long waits', s.lives.wait_deaths);
  console.log('waits     ', (s.waits.long_wait_share * 100).toFixed(1) + '% over 12 hours; by year', s.waits.by_year.map(v => Math.round(v * 100)).join(' '));
  console.log('cost      ', '£' + s.cost.per_head_per_year, 'per head a year; build £' + s.cost.build + 'm, running £' + s.cost.running_per_year + 'm a year', JSON.stringify(s.cost.parts));
  console.log('fairness  ', 'gap', s.fairness.gap, '(deaths x' + s.fairness.deaths_gap + ', A&E long waits x' + s.fairness.long_wait_gap + ' in the most deprived areas against NI)');
  console.log('ambulances', 'Category 1', s.response.cat1_mean_min, 'min, Category 2', s.response.cat2_mean_min, 'min mean response;', s.response.crew_hours_lost_per_year, 'crew hours lost a year;', JSON.stringify(s.response.minutes_to_treatment));
  if (s.planned) console.log('planned   ', 'list', s.planned.list_start, '->', s.planned.list_end, 'by year', s.planned.list_by_year.join(' '), ';', s.planned.stays_per_year, 'stays and', s.planned.day_cases_per_year, 'day cases a year;', s.planned.cancelled_for_beds_per_year, 'cancelled for beds a year;', s.planned.weeks_to_clear_at_end, 'weeks to clear');
  if (s.care) console.log('social care', s.care.delayed_beds, 'beds a day held by patients waiting for care; by year', s.care.delayed_by_year.join(' '), '; going without: care home', s.care.without_care_home_place, 'home care', s.care.without_home_care, '; £' + s.care.cost_per_year + 'm a year');
  console.log('A&E first overflowed:', f ? yr(f.d) + ' at ' + f.at + ' because: ' + C.whyText(f) : 'never');
  if (score) console.log('GRADES', Object.keys(score.grades).map(k => k + ' ' + score.grades[k].grade + ' (x' + score.grades[k].ratio + ')').join(', '), '->', score.rank);
};
// The reason for an A&E overflow, in a sentence, from the overflow event in the log.
C.whyText = function (o) {
  const base = o.arrivals + ' patients arrived' + (o.waiting_from_yesterday ? ' and ' + o.waiting_from_yesterday + ' were still waiting from the day before' : '') + ', but it could see only ' + o.can_see + '. ';
  const parts = [];
  if (o.blocked_by_bed_waits) parts.push(o.blocked_by_bed_waits + ' of its ' + o.spaces + ' spaces were taken by patients waiting for a bed (its ' + o.general_beds + ' general beds were ' + Math.round(o.general_fill * 100) + '% full' + (o.beds_waiting_for_care ? ', ' + o.beds_waiting_for_care + ' of them held by patients well enough to leave but waiting for a care home place or home care' : '') + ').');
  if (o.waiting_for_psychiatric_bed) parts.push((o.waiting_for_psychiatric_bed === 1 ? '1 person in a mental health crisis was' : o.waiting_for_psychiatric_bed + ' people in a mental health crisis were') + ' waiting in A&E for a psychiatric bed: Northern Ireland\'s mental health beds were full.');
  if (o.staffed_spaces < o.spaces) parts.push('Only ' + o.staffed_spaces + ' of its ' + o.spaces + ' spaces had staff.');
  if (o.from_no_gp) parts.push('About ' + o.from_no_gp + ' of the arrivals came because they could not see a GP.');
  if (o.why === 'demand' || o.why === 'gp') parts.push('Even with every space free and staffed it could see only ' + o.could_see_if_clear + ' a day' + (o.why === 'demand' ? ': the department is too small for the people who rely on it.' : '.'));
  if (o.why === 'backlog') parts.push('It was still clearing a backlog from busier days.');
  const head = { mh: 'No psychiatric beds. ', beds: 'No free beds. ', staff: 'Not enough staff. ', gp: 'Too few GPs. ', demand: 'Too small. ', backlog: 'Backlog. ' }[o.why];
  return head + base + parts.join(' ');
};
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);
// Hospital health (A9): one value from a day's 'ward' line in the log, 0 (empty) to 1 (badly overflowing), and a level:
// 0 comfortable (beds below the fill where long waits start, rule R13's p12_occ0), 1 stretched (fuller than that),
// 2 overflowing (A&E cannot see everyone, patients wait in A&E for a bed, or the hospital is over 100% on escalation beds).
(function (C) {
'use strict';
C.hospitalHealth = function (D, w) {
  const occ0 = D.n('p12_occ0'), beds = w.g[1] || 0, fill = beds > 0 ? w.g[0] / beds : 0, queue = (w.ed[2] || 0) + (w.ed[3] || 0), vans = Math.round((w.amb || [0])[0]);
  const over = queue > 0 || (w.hot || 0) > 0 || (beds > 0 && fill >= 1);
  const level = over ? 2 : fill >= occ0 ? 1 : 0;
  const value = level === 2 ? 2 / 3 + Math.min(1, (queue + (w.hot || 0)) / Math.max(10, w.ed[1] || 10)) / 3 : level === 1 ? 1 / 3 + (fill - occ0) / (1 - occ0) / 3 : Math.min(1, fill / occ0) / 3;
  return { level, value: Math.min(1, Math.max(0, value)), fill, queue, vans };
};
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

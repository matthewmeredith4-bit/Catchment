// The staff pool: doctors, nurses, paramedics and GPs. Every other part of the system needs staff from it.
// Only the staff Northern Ireland has today exist at normal pay. Beyond that: agency staff (dearer, capped),
// international recruits (a one-off cost, arriving after a delay) and extra training places (years to arrive).
(function (C) {
'use strict';
C.GROUPS = ['doctors', 'nurses', 'paramedics', 'gps'];
C.GROUP_LABEL = { doctors: 'Hospital doctors', nurses: 'Nurses and midwives', paramedics: 'Paramedics', gps: 'GPs' };
const zero = () => ({ doctors: 0, nurses: 0, paramedics: 0, gps: 0 });
// Posts one part of the system needs, from the bank's staffing ratios.
C.nodeNeed = function (n, D) {
  const r = zero();
  if (n.type === 'hospital') { const w = n.wards || {}, B = (w.general | 0) + (w.surgical | 0), I = w.icu | 0, M = w.maternity | 0, S = w.ed | 0, visits = S * D.n('ed_visits_per_space_plan');
    r.nurses = B * D.n('nurses_per_bed') + I * D.n('nurses_per_icu_bed') + M * D.n('midwives_per_maternity_bed') + visits * D.n('ed_nurses_ref_wte') / D.n('ed_nurses_ref_visits');
    r.doctors = (B + I + M) * D.n('doctors_per_bed') + (S > 0 ? Math.max(D.n('ed_consultant_floor'), visits / D.n('ed_visits_per_consultant')) + D.n('ed_middle_floor') + D.n('ed_junior_floor') : 0); }
  else if (n.type === 'ambulance_station') r.paramedics = (n.vehicles || 0) * D.n('paramedics_per_ambulance');
  else if (n.type === 'gp_practice') r.gps = +n.gps || 0;
  else if (n.type === 'mh_team') r.nurses = (+n.teams || 0) * D.n('mh_team_nurses');
  return r;
};
C.staffNeed = function (spec, D) { const t = zero(); (spec.nodes || []).forEach(n => { const r = C.nodeNeed(n, D); C.GROUPS.forEach(g => { t[g] += r[g]; }); }); return t; };
// Staff who exist in NI today = what today's network needs (its available beds are, by definition, staffed).
C.staffExisting = D => D._existing || (D._existing = C.staffNeed(D.par, D));
C.wage = (D, g) => D.n('wage_' + g) / 1e6; // £m per whole-time post per year
// The player's staffing plan, filled in with defaults: fund the posts the design needs up to the staff who exist, no agency, no extras.
// `day` (optional, default 0) matters only for cohorts (Northern Ireland mode's decisions, spec.staff.cohorts): one intake of
// trainees or one round of recruitment abroad, decided on a day. Their posts are funded once they arrive, and a training intake
// costs its places each year while it trains.
C.cohortArrives = (D, c) => c.day + (c.kind === 'train' ? D.n('train_years_' + c.group) * C.UNITS.daysPerYear : D.n('intl_delay_days'));
C.staffPlan = function (spec, D, day) {
  day = day || 0;
  const s = spec.staff || {}, need = C.staffNeed(spec, D), existing = C.staffExistingOf(spec, D), cohorts = s.cohorts || [], P = { need, existing, funded: {}, intl: {}, train: {}, agency: !!s.agency, lines: [], cost: 0, cohorts };
  // fund_need: every post the design needs is funded (filled by agency where it can)
  C.GROUPS.forEach(g => { const arrived = cohorts.reduce((a, c) => a + (c.group === g && day >= C.cohortArrives(D, c) ? c.n : 0), 0);
    P.funded[g] = s.funded && s.funded[g] !== undefined ? +s.funded[g] : s.fund_need ? need[g] : Math.min(need[g], existing[g] + arrived); P.intl[g] = (s.international || {})[g] | 0; P.train[g] = (s.training || {})[g] | 0;
    const pay = P.funded[g] * C.wage(D, g), gap = Math.max(0, P.funded[g] - existing[g] - arrived), ag = P.agency ? Math.min(gap, D.n('agency_cap') * P.funded[g]) * C.wage(D, g) * D.n('agency_premium_' + g) : 0;
    const training = cohorts.reduce((a, c) => a + (c.group === g && c.kind === 'train' && day >= c.day && day < C.cohortArrives(D, c) ? c.n * D.n('train_cost_place_year') / 1e6 : 0), 0);
    const extra = P.intl[g] * D.n('intl_cost') / 1e6 + P.train[g] * D.n('train_cost_place_year') / 1e6 + training;
    P.lines.push({ g, pay, agency: ag, extra }); P.cost += pay + ag + extra; });
  P.budget = C.runningBudgetOf(spec, D, day); return P; // the yearly running budget, shared with social care (nodes/social_care.js)
};
// Staff a group has on a given day: existing, plus trained cohorts, plus international arrivals, plus agency, up to the posts funded.
C.staffSupply = function (P, D, g, day) {
  const year = Math.max(0, day) / C.UNITS.daysPerYear, trained = P.train[g] * Math.max(0, Math.floor(year - D.n('train_years_' + g)) + 1) * (year >= D.n('train_years_' + g) ? 1 : 0);
  const intl = day >= D.n('intl_delay_days') ? P.intl[g] * (Math.floor((day - D.n('intl_delay_days')) / C.UNITS.daysPerYear) + 1) : 0;
  const co = (P.cohorts || []).reduce((a, c) => a + (c.group === g && day >= C.cohortArrives(D, c) ? c.n : 0), 0);
  const own = P.existing[g] + trained + intl + co, agency = P.agency ? Math.max(0, Math.min(P.funded[g] - own, D.n('agency_cap') * P.funded[g])) : 0;
  return { existing: P.existing[g], trained, international: intl, cohorts: co, agency, have: Math.min(P.funded[g], own + agency) };
};
C.validateExtra = function (spec, D, errs) {
  const P = C.staffPlan(spec, D);
  (spec.nodes || []).forEach(n => { if (n.type === 'gp_practice' && !D.map.zones.find(z => z.id === n.zone)) errs.push('"' + n.zone + '" is not a zone on the map.'); });
  C.GROUPS.forEach(g => { if (!(P.funded[g] >= 0)) errs.push('Funded ' + g + ' must be zero or more.');
    if (P.intl[g] > D.n('intl_max_' + g)) errs.push('At most ' + D.n('intl_max_' + g) + ' ' + g + ' a year can be recruited from abroad.');
    if (P.train[g] > D.n('train_max_' + g)) errs.push('At most ' + D.n('train_max_' + g) + ' extra training places a year for ' + g + ' (double today\'s intake).'); });
  const R = C.runningPlan(spec, D); if (R.cost > R.budget + 1e-6) errs.push('Staff (£' + Math.round(R.staff) + 'm), social care (£' + Math.round(R.care) + 'm) and theatres (£' + Math.round(R.theatres) + 'm) cost £' + Math.round(R.cost) + 'm a year but the running budget is £' + R.budget + 'm.');
  const K = C.carePlan(spec, D); if (!(K.care_home_places >= 0) || !(K.home_care_packages >= 0)) errs.push('Care home places and home care packages must be zero or more.');
};

C.registerNode('staff_pool', {
  auto: true,
  create(cfg, sim) { return { plan: C.staffPlan(sim.spec, sim.D), next: -1e9, fill: zero(), paid: 0 }; },
  ready(node, sim) { const tags = {}; C.siteTags(sim.D).forEach(t => { tags[t.id] = t.staff_pool; });
    node.hosp = sim.nodes.filter(n => n.type === 'hospital').map(h => ({ h, need: C.nodeNeed({ type: 'hospital', wards: h.wards }, sim.D), pool: Math.max(1, tags[h.id]) })); },
  calendar(node, sim) {
    const D = sim.D, perDay = 1 / C.UNITS.daysPerYear; let P = node.plan;
    // Each year, what the running budget has left after staff, social care and theatres is the money for escalation beds.
    // Budget years run from 1 April, as NI's do; the run starts on 1 January, so the first three months get a quarter's share.
    const fy = C.UNITS.financialYearStartDoy;
    if (!sim.warm && ((sim.day === sim.startDay && !sim.money) || sim.doy === fy)) { const R = C.runningPlan(sim.spec, D, sim.day), part = sim.day === sim.startDay && sim.doy !== fy ? ((fy - sim.doy + C.UNITS.daysPerYear) % C.UNITS.daysPerYear) / C.UNITS.daysPerYear : 1;
      sim.money = { left: R.left_for_escalation * part, start: R.left_for_escalation * part }; if (sim.day > 0) sim.emit('budget', { year_from: '1 April', escalation_money_m: Math.round(R.left_for_escalation) }); }
    if (sim.day >= node.next) { node.next = sim.day < sim.startDay ? sim.startDay : sim.day + D.n('staff_review_days'); node.sup = {};
      if ((node.plan.cohorts || []).length) P = node.plan = C.staffPlan(sim.spec, D, Math.max(0, sim.day));
      C.GROUPS.forEach(g => { const s = node.sup[g] = C.staffSupply(P, D, g, sim.day); node.fill[g] = P.need[g] > 0 ? Math.min(1, s.have / P.need[g]) : 1; });
      // Hospitals: a shortage is not shared evenly. Sites with fewer working-age people in reach are harder to staff.
      node.hosp.forEach(x => { x.f = 1; });
      ['doctors', 'nurses'].forEach(g => { const short = P.need[g] - Math.min(P.need[g], node.sup[g].have); if (short <= 0) return; const w = node.hosp.reduce((a, x) => a + x.need[g] / x.pool, 0);
        const local = D.n('staff_shortage_local_share'), even = short / P.need[g];
        node.hosp.forEach(x => { if (x.need[g] > 0) x.f = Math.min(x.f, Math.max(0, 1 - (1 - local) * even - local * short * (x.need[g] / x.pool) / w / x.need[g])); }); });
      node.hosp.forEach(x => { const h = x.h; h.ed.staffed = h.ed.spaces * x.f; h.general.staffed = Math.max(0, h.general.beds * x.f - (h.closedBeds || 0)); /* closed wards (events) stay closed */ h.icu.staffed = h.icu.beds * x.f; h.maternity.staffed = h.maternity.beds * x.f; h.surgical.staffed = h.surgical.beds * x.f; h.staffFill = x.f; });
      sim.nodes.forEach(n => { if (n.type === 'ambulance_station') n.crewed = n.vehicles * node.fill.paramedics; else if (n.type === 'gp_practice') n.fill = node.fill.gps; else if (n.type === 'mh_team') n.fill = node.fill.nurses; });
      const yearStart = sim.day >= 0 && sim.doy < D.n('staff_review_days');
      C.GROUPS.forEach(g => { const s = node.sup[g]; if (yearStart) sim.emit('staff', { group: g, need: Math.round(P.need[g]), funded: Math.round(P.funded[g]), existing: Math.round(s.existing), trained: s.trained, international: s.international, agency: Math.round(s.agency), have: Math.round(s.have), fill: +node.fill[g].toFixed(3) });
        if (node.fill[g] < 1 - 1e-9) sim.first('staff_short', { group: g, need: Math.round(P.need[g]), have: Math.round(s.have), existing: Math.round(s.existing), funded: Math.round(P.funded[g]) }); });
    }
    // Costs beyond normal pay (normal pay for staffed beds, A&Es and ambulances is already in their running costs):
    // the agency premium, recruiting from abroad, training places, GPs (their cost includes the practice), and funded posts nobody needs.
    let c = 0; C.GROUPS.forEach(g => { const s = node.sup[g], w = C.wage(D, g);
      c += s.agency * w * D.n('agency_premium_' + g) * perDay + P.train[g] * D.n('train_cost_place_year') / 1e6 * perDay + P.intl[g] * D.n('intl_cost') / 1e6 * perDay;
      c += (g === 'gps' ? s.have : Math.max(0, s.have - P.need[g])) * w * perDay; });
    // cohorts: a training intake costs its places while it trains; recruiting abroad is paid on the day it is decided
    (P.cohorts || []).forEach(k => { if (k.kind === 'train' && sim.day >= k.day && sim.day < C.cohortArrives(D, k)) c += k.n * D.n('train_cost_place_year') / 1e6 * perDay; else if (k.kind === 'intl' && sim.day === k.day) c += k.n * D.n('intl_cost') / 1e6; });
    sim.tally('cost_staff_extras_and_gps', c);
  }
});
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

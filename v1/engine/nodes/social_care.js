// Social care: care home places and home care packages, paid from the yearly running budget.
// Patients who are well enough to leave hospital but need a care package wait in their bed until one is free
// ("delayed discharge"). The shorter social care is against need, the longer they wait, so beds back up, then A&E.
//
// How long they wait follows the bank's evidence, not a queue that runs away:
//   wait multiplier = share_ch x (care home supply / need)^e_ch + share_hc x (home care supply / need)^e_hc + share_other
// with supply and need relative to NI today. e_ch (rule R15) and e_hc (rule R24) are kept inside each rule's published
// effect bounds for a 10% change. Need grows as the population ages (bank age-band rates). Below a floor the evidence
// says nothing, so the effect stops growing there.
(function (C) {
'use strict';
// NI today's provision, the default when a design says nothing.
C.careToday = D => ({ care_home_places: D.n('care_home_places_today'), home_care_packages: D.n('home_care_packages_today') });
C.carePlan = function (spec, D) { const s = spec.social_care || {}, t = C.careToday(D);
  return { care_home_places: s.care_home_places !== undefined ? +s.care_home_places : t.care_home_places, home_care_packages: s.home_care_packages !== undefined ? +s.home_care_packages : t.home_care_packages }; };
// £m a year: a care home place at the weighted nursing/residential weekly price; a home care package at the average hours a week.
C.careCost = function (plan, D) { const weeks = C.UNITS.daysPerYear / C.UNITS.daysPerWeek, nurse = D.n('care_home_nursing_today') / D.n('care_home_places_today');
  const place = (nurse * D.n('cost_care_home_week_nursing') + (1 - nurse) * D.n('cost_care_home_week_residential')) * weeks, pkg = D.n('home_care_hours_per_client') * D.n('cost_home_care_hour') * weeks;
  const ch = plan.care_home_places * place / 1e6, hc = plan.home_care_packages * pkg / 1e6; return { care_homes: ch, home_care: hc, total: ch + hc, per_place: place, per_package: pkg }; };
// The yearly running budget: what NI's existing staff and today's social care cost, plus the same headroom as the build budget.
C.runningBudget = D => Math.round((C.GROUPS.reduce((a, g) => a + C.staffExisting(D)[g] * C.wage(D, g), 0) + C.careCost(C.careToday(D), D).total) * D.n('budget_headroom'));
C.runningPlan = function (spec, D) { const staff = C.staffPlan(spec, D), care = C.careCost(C.carePlan(spec, D), D);
  return { staff: staff.cost, care: care.total, cost: staff.cost + care.total, budget: C.runningBudget(D) }; };
// Elasticity used, held so that a 10% rise in supply changes delays by no more than the rule's bounds (effect unit: % change).
C.careElasticity = function (D, key, rule) { const e = D.n(key), R = D.rules[rule] || {}, lo = parseFloat(R.min_effect), hi = parseFloat(R.max_effect);
  if (isNaN(lo) || isNaN(hi)) return e; const eff = Math.max(lo, Math.min(hi, (Math.pow(1.1, e) - 1) * 100)); return Math.log(1 + eff / 100) / Math.log(1.1); };
// How much longer delayed patients wait, for given supply-to-need ratios (1 = NI today).
C.careMultiplier = function (D, rCh, rHc) { const f = D.n('care_ratio_floor'), sCh = D.n('delay_share_care_home'), sHc = D.n('delay_share_home_care');
  return sCh * Math.pow(Math.max(f, rCh), C.careElasticity(D, 'care_home_elasticity', 'R15')) + sHc * Math.pow(Math.max(f, rHc), C.careElasticity(D, 'home_care_elasticity', 'R24')) + (1 - sCh - sHc); };

C.registerNode('social_care', {
  auto: true,
  create(cfg, sim) { const D = sim.D, plan = C.carePlan(sim.spec, D), cost = C.careCost(plan, D);
    const need = y => { const p = sim.zones.reduce((a, z) => { z.byYear[y].forEach((v, b) => { a[b] += v; }); return a; }, [0, 0, 0, 0, 0, 0]), dot = r => r.reduce((a, v, b) => a + v * p[b], 0) / C.UNITS.perThousand;
      return { ch: dot(D.bands('rate_care_home_resident')), hc: dot(D.bands('rate_home_care_client')) }; };
    const node = { plan, cost, need, base: need(0), today: C.careToday(D), year: -1, mult: 1 }; sim.care = node; return node; },
  calendar(node, sim) {
    // The weeks before day 1 run at NI today's social care: the design's levels take over on day 1, so a cut (or a boost)
    // shows in the log as it happens: delays build up over the following weeks, wards fill, then A&E.
    const key = sim.warm ? 'warm' : sim.year; if (node.year === key) return; node.year = key;
    const D = sim.D, n = node.need(Math.max(0, sim.year)), T = node.today, P = sim.warm ? T : node.plan;
    node.ratio = { ch: (P.care_home_places / n.ch) / (T.care_home_places / node.base.ch), hc: (P.home_care_packages / n.hc) / (T.home_care_packages / node.base.hc) };
    node.mult = C.careMultiplier(D, node.ratio.ch, node.ratio.hc);
    // people the bank's rates say need care, beyond what is provided (scaled so NI today provides exactly what was needed in year 1)
    node.unmet = { ch: Math.max(0, n.ch * T.care_home_places / node.base.ch - P.care_home_places), hc: Math.max(0, n.hc * T.home_care_packages / node.base.hc - P.home_care_packages) };
    if (!sim.warm) sim.emit('care', { places: P.care_home_places, packages: P.home_care_packages, need_places: Math.round(n.ch * T.care_home_places / node.base.ch), need_packages: Math.round(n.hc * T.home_care_packages / node.base.hc),
      wait_multiplier: +node.mult.toFixed(3), cost_m: Math.round(node.cost.total) });
    if (node.unmet.ch + node.unmet.hc >= 1) sim.first('care_short', { without_care_home_place: Math.round(node.unmet.ch), without_home_care: Math.round(node.unmet.hc) });
  },
  close(node, sim) { const perDay = 1 / C.UNITS.daysPerYear;
    sim.tally('cost_social_care', node.cost.total * perDay); sim.tally('care_unmet_ch', node.unmet.ch * perDay); sim.tally('care_unmet_hc', node.unmet.hc * perDay);
    node.held = sim.nodes.reduce((a, h) => a + (h.type === 'hospital' ? h.delayed : 0), 0); sim.tally('delayed_bed_days', node.held);
  }
});
})(typeof module !== 'undefined' ? require('../ns') : window.CatchmentV1);

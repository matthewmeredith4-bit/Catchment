// Changing a system part-way through a run (Northern Ireland mode's decisions, and the outbreak measures).
// A run started with C.startSim pauses between days. Then:
//  - C.applyChange(h, spec) changes staff, social care, GP practices, crisis teams, ambulances and policies in place: the
//    patients in beds and on lists carry on as they are.
//  - when the hospitals themselves change (built, resized or removed), the run is rebuilt: a new run of the new system
//    starts on the same day, warms its wards for the usual warm-up weeks, and carries over everything the grades and the
//    replay need (the running totals, firsts, money left this year, the waiting list, social care need that built up,
//    mental health beds, the outbreak and any event still going on). The replay shows the new hospitals from that day.
(function (C) {
'use strict';
const hospKey = spec => JSON.stringify((spec.nodes || []).filter(n => n.type === 'hospital').map(n => [n.site, n.wards]).sort((a, b) => a[0] < b[0] ? -1 : 1));
C.networkChanged = (a, b) => hospKey(a) !== hospKey(b);
const PARTS = { gp_practice: ['primary_care', 'gps'], mh_team: ['mental_health', 'teams'], ambulance_station: ['ambulance_service', 'vehicles'] };
C.applyChange = function (h, spec) {
  if (C.networkChanged(h.sim.spec, spec)) return C.rebuildSim(h, spec);
  const sim = h.sim, D = sim.D, old = sim.spec, day = sim.next, auto = t => sim.nodes.find(n => n.type === t);
  sim.spec = spec;
  // parts placed by area: change their size, add new ones
  Object.keys(PARTS).forEach(type => { const [svc, field] = PARTS[type];
    const want = {}; (spec.nodes || []).forEach(n => { if (n.type === type) want[n.zone] = n; });
    sim.nodes.filter(n => n.type === type).forEach(n => { const w = want[sim.zones[n.zone].id]; n[field] = w ? +w[field] || 0 : 0; if (type === 'ambulance_station') n.crewed = n[field]; delete want[sim.zones[n.zone].id]; });
    Object.keys(want).forEach(z => sim.addNode(C.nodeTypes[type], want[z]));
    const s = auto(svc); if (s && s.def.ready) s.def.ready(s, sim); });
  // staff: a new plan, reviewed on the next day
  const sp = auto('staff_pool'); sp.plan = C.staffPlan(spec, D, Math.max(0, day)); sp.next = day; sp.def.ready(sp, sim);
  // social care: new levels, recalculated on the next day (without counting the year's growth in need twice)
  const sc = auto('social_care'); sc.plan = C.carePlan(spec, D); sc.cost = C.careCost(sc.plan, D); sc.recalc = true;
  // money: what the change commits for the rest of this budget year comes out of the money left for escalation beds
  if (sim.money) { const fy = C.UNITS.financialYearStartDoy, Y = C.UNITS.daysPerYear, rest = ((fy - (day % Y) + Y) % Y || Y) / Y;
    sim.money.left -= (C.runningPlan(spec, D, day).cost - C.runningPlan(old, D, day).cost) * rest; }
  return h;
};
C.rebuildSim = function (h, spec) {
  const old = h.sim, D = old.D, day = old.next;
  const opts = Object.assign({}, old.opts, { startDay: day, events: h.events, beforeReady: null, afterWarm: null, onDay: old.opts.onDay });
  opts.afterWarm = sim => {
    sim.stats = old.stats; sim.firsts = old.firsts; sim.money = old.money; sim.outbreakPeak = old.outbreakPeak;
    const pick = (t, s) => [old.nodes.find(n => n.type === t), s.nodes.find(n => n.type === t)];
    let [a, b] = pick('social_care', sim); if (a && b) { b.extraNeed = a.extraNeed; b.year = a.year; b.mult = a.mult; b.ratio = a.ratio; b.unmet = a.unmet; b.effects = a.effects; }
    [a, b] = pick('mental_health', sim); if (a && b) b.beds.occ = Math.min(b.beds.beds, a.beds.occ);
    [a, b] = pick('outbreak', sim); if (a && b && a.kind) ['E', 'I', 'cases', 'R', 'controlDay', 'peak', 'peakIcu', 'cv'].forEach(k => { if (a[k] !== undefined) b[k] = a[k]; });
    [a, b] = pick('events', sim); if (a && b) { b.resume = day; }
    [a, b] = pick('waiting_list', sim); if (a && b) { b.start = a.start; b.ends = a.ends.slice(); b.last = a.last; b.orphan = a.orphan;
      // each hospital that stays keeps its own list; the lists of hospitals that closed go to the hospitals with theatres
      const was = {}, now = sim.nodes.filter(n => n.type === 'hospital'); old.nodes.filter(n => n.type === 'hospital').forEach(x => { was[x.id] = x.list; });
      let free = [0, 0]; Object.keys(was).forEach(id => { if (!now.some(x => x.id === id)) { free[0] += was[id].stay; free[1] += was[id].day; } });
      now.forEach(x => { const w = was[x.id]; x.list.stay = w ? w.stay : 0; x.list.day = w ? w.day : 0; if (w && x.theatres <= 0) { free[0] += w.stay; free[1] += w.day; x.list.stay = 0; x.list.day = 0; } });
      const fresh = now.filter(x => x.theatres > 0 && !was[x.id]), to = fresh.length ? fresh : now.filter(x => x.theatres > 0), T = to.reduce((q, x) => q + x.theatres, 0);
      if (T) to.forEach(x => { x.list.stay += Math.round(free[0] * x.theatres / T); x.list.day += Math.round(free[1] * x.theatres / T); }); else b.orphan += free[0] + free[1]; }
  };
  const nh = C.startSim(spec, D, opts);
  h.sim = nh.sim; h.runTo = nh.runTo; h.finish = nh.finish; h.rebuilt = (h.rebuilt || 0) + 1;
  return h;
};
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

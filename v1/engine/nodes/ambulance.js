// Ambulance stations and the service that dispatches them.
// Response time for a zone = the drive from the nearest station that has a free ambulance. The busier a station
// (jobs x job length / crewed ambulances), the more often the call falls to the next nearest one.
// Handover delays (rule R20) take crews off the road while they wait outside a crowded A&E.
// Calls come in two urgent categories (NIAS). Category 1 (cardiac arrest, and in the engine major trauma) gets the nearest
// free crew, where a share of crews on lesser calls can be diverted (that share fitted to NIAS 2025/26). Category 2 (stroke, heart attack) waits for a
// crew to come free: the nearest one not on a Category 1 or 2 job, plus a queue that grows as the whole fleet fills
// (scale x rho / (1 - rho), the scale fitted to NIAS 2025/26). Category 2 means stay inside rule R21's bounds.
(function (C) {
'use strict';
C.registerNode('ambulance_station', {
  create(cfg, sim) { const zi = sim.zoneIndex(cfg.zone), z = sim.zones[zi], v = cfg.vehicles | 0;
    const node = { id: 'amb_' + z.id, name: z.name + ' ambulance station', lon: z.lon, lat: z.lat, zone: zi, vehicles: v, crewed: v, busy: 0 };
    node.mins = sim.minsFrom(z.lon, z.lat); node.describe = () => v + ' ambulances'; return node; }
});
C.registerNode('ambulance_service', {
  auto: true,
  create(cfg, sim) {
    const node = { stations: [], resp: [], resp2: [], mins: sim.zones.map(() => 0), year: -1 };
    sim.response = (z, cat) => cat === 2 ? node.resp2[z] : node.resp[z];
    sim.offer('ohca', node);
    // Cardiac arrest: survival falls with every minute until help arrives (bank curve_ohca_response_time).
    node.receive = (g, sm) => { const D = sm.D, p = D.n('ohca_s0') * Math.exp(-D.n('ohca_k_per_min') * node.resp[g.z]), deaths = g.n - sm.rng.binomial(g.n, p);
      sm.tally('cases_ohca', g.n, g.z); sm.tally('urgent_cases', g.n, g.z); sm.tally('minutes_ohca', node.resp[g.z] * g.n, g.z);
      if (deaths) { sm.tally('deaths_ohca', deaths, g.z); sm.tally('urgent_deaths', deaths, g.z); sm.emit('death', { z: sm.zones[g.z].id, s: 'ohca', n: deaths, min: Math.round(node.resp[g.z]) }); } };
    return node;
  },
  ready(node, sim) {
    node.stations = sim.nodes.filter(n => n.type === 'ambulance_station' && n.vehicles > 0);
    node.rank = sim.zones.map((z, zi) => node.stations.slice().sort((a, b) => a.mins[zi] - b.mins[zi]));
    const R = sim.D.rules.R21 || {}; node.worst = parseFloat(R.max_effect); node.best2 = parseFloat(R.min_effect); // Category 2 mean bounds (rule R21); the slowest is also used when nobody is free
  },
  staffing(node, sim) {
    const D = sim.D, Z = sim.zones, rate = node.rate || (node.rate = D.bands('rate_ambulance').map(v => v / C.UNITS.perThousand / C.UNITS.daysPerYear));
    if (node.year !== sim.year) { node.year = sim.year; node.jobs = Z.map(z => z.byYear[sim.year].reduce((a, p, b) => a + p * rate[b], 0)); }
    const conv = D.n('amb_conveyed_share'), scene = D.n('amb_scene_min'), hstd = D.n('handover_standard_min');
    node.stations.forEach(s => { s.work = 0; s.lostW = 0; s.jobs = 0; });
    let jobs = 0;
    Z.forEach((z, zi) => { const s = node.rank[zi][0], j = node.jobs[zi]; jobs += j; if (!s) return; let edMin = 0, lost = 0; const sh = sim.shares('ed', zi); sh.forEach(x => { edMin += x.w * x.node.mins[zi]; lost += x.w * x.node.lost; });
      s.work += j * (s.mins[zi] + scene + (sh.length ? conv * (edMin + hstd) : 0)); s.lostW += j * lost; s.jobs += j; });
    let lostHours = 0, busy = 0;
    node.stations.forEach(s => { const lost = s.jobs ? s.lostW / s.jobs : 0, avail = s.crewed * (1 - lost) * C.UNITS.hoursPerDay * C.UNITS.minPerHour;
      s.busy = avail > 0 ? Math.min(1, s.work / avail) : 1; lostHours += s.crewed * lost * C.UNITS.hoursPerDay; busy += s.busy; });
    // fleet-wide utilisation: all the work, against the crew time left after handover delays
    let work = 0, avail = 0; node.stations.forEach(st => { work += st.work; avail += st.crewed * (1 - (st.jobs ? st.lostW / st.jobs : 0)) * C.UNITS.hoursPerDay * C.UNITS.minPerHour; });
    const rho = avail > 0 ? Math.min(work / avail, D.n('amb_rho_cap')) : D.n('amb_rho_cap'), queue = D.n('amb_cat2_queue_min') * rho / (1 - rho);
    const c1 = D.n('amb_cat1_share'), c12 = c1 + D.n('amb_cat2_share'), b1 = c1 + (1 - c1) * (1 - D.n('amb_cat1_divert'));
    const nearest = (zi, share) => { let p = 1, r = 0; for (const st of node.rank[zi]) { const b = st.busy * share; r += p * (1 - b) * st.mins[zi]; p *= b; if (p < 1e-4) break; } return r + p * node.worst; };
    let s1 = 0, s2 = 0, pop = 0;
    Z.forEach((z, zi) => { node.resp[zi] = nearest(zi, b1); node.resp2[zi] = Math.max(node.best2, Math.min(node.worst, nearest(zi, c12) + queue));
      s1 += node.resp[zi] * z.pop; s2 += node.resp2[zi] * z.pop; pop += z.pop; });
    node.snap = { jobs: Math.round(jobs), stations: node.stations.length, busy: +rho.toFixed(3), resp1: +(s1 / pop).toFixed(1), resp2: +(s2 / pop).toFixed(1), lost_hours: Math.round(lostHours) };
  },
  close(node, sim) {
    const D = sim.D, crewed = node.stations.reduce((a, s) => a + s.crewed, 0);
    sim.tally('cost_ambulances', crewed * D.n('cost_ambulance_year') / C.UNITS.daysPerYear); sim.tally('amb_resp1_sum', node.snap.resp1); sim.tally('amb_resp2_sum', node.snap.resp2); sim.tally('amb_lost_hours', node.snap.lost_hours);
    sim.emit('amb', node.snap);
    if (node.snap.lost_hours > 0 && sim.nodes.some(n => n.type === 'hospital' && n.day && n.day.unseen + n.day.corridor > 0)) sim.first('crews_waiting', { hours_lost_today: node.snap.lost_hours });
  }
});
})(typeof module !== 'undefined' ? require('../ns') : window.CatchmentV1);

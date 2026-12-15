// The headless simulation loop. No graphics: it steps one day at a time and writes an event log.
// Everything a replay or report card shows must come from that log.
(function (C) {
'use strict';
const km = (aLon, aLat, bLon, bLat) => Math.hypot((aLon - bLon) * 111.32 * Math.cos((aLat + bLat) / 2 * Math.PI / 180), (aLat - bLat) * 110.57);
C.km = km;
// Rule R01: travel minutes from straight-line distance.
C.travelMin = (D, d) => { const brk = D.n('travel_break_km'); return D.n('travel_fixed_min') + 60 * (Math.min(d, brk) / D.n('travel_speed_near') + Math.max(d - brk, 0) / D.n('travel_speed_far')); };

// Population of every zone in every simulated year, by age band. Zone sizes come from the map; the age mix and
// its growth come from the bank's council-area rows (NISRA estimates and 2036 projections).
// Share of a zone's people in NI's most deprived 20% (NIMDM 2017): the town's own row, or its council area's.
C.zoneDeprivation = function (D, z) { const own = C.DEP_ZONES.indexOf(z.id) >= 0, l = D.map.lgd.find(x => x.id === z.lgd);
  return D.row(own ? 'v1_dep_zone_' + z.id : 'v1_dep_lgd_' + l.slug); };
C.buildZones = function (D, years, spec) {
  const era = C.clock(spec);
  const ni = D.bands('pop_bands'), niTot = ni.reduce((a, b) => a + b, 0), mapTot = D.map.zones.reduce((a, z) => a + z.pop, 0);
  const u65 = ni[0] + ni[1] + ni[2], mid = ni[3] + ni[4], span = D.n('pop_growth_span_years');
  const slug = {}; D.map.lgd.forEach(l => { slug[l.id] = l.slug; });
  return D.map.zones.map((z, i) => {
    const s = slug[z.lgd], pop = z.pop * niTot / mapTot, s65 = D.lgd('lgd_share_65', s), s85 = D.lgd('lgd_share_85', s);
    const gT = Math.pow(1 + D.lgd('lgd_growth_total', s), 1 / span), g65 = Math.pow(1 + D.lgd('lgd_growth_65', s), 1 / span), g85 = Math.pow(1 + D.lgd('lgd_growth_85', s), 1 / span);
    const byYear = [];
    for (let y = 0; y <= years; y++) {
      const T = pop * Math.pow(gT, y), P65 = pop * s65 * Math.pow(g65, y), P85 = pop * s85 * Math.pow(g85, y), U = T - P65, M = P65 - P85;
      byYear.push([U * ni[0] / u65, U * ni[1] / u65, U * ni[2] / u65, M * ni[3] / mid, M * ni[4] / mid, P85]);
    }
    if (era) { const e = C.eraPopulation(D, years, y => byYear[y], era.era_year | 0); return { i, id: z.id, name: z.name, lgd: z.lgd, trust: z.trust, dep: C.zoneDeprivation(D, z), lon: z.lon, lat: z.lat, spread: z.spread_km, pop, byYear: e.byYear }; }
    return { i, id: z.id, name: z.name, lgd: z.lgd, trust: z.trust, dep: C.zoneDeprivation(D, z), lon: z.lon, lat: z.lat, spread: z.spread_km, pop, byYear };
  });
};

// A run that can pause. C.startSim sets a run up (and warms its wards); h.runTo(day) steps it to the start of that day; h.finish()
// ends it and adds the summary. C.simulate is the whole thing in one go. Northern Ireland mode pauses at each year end, changes the
// system (C.applyChange, or C.rebuildSim when the hospitals change) and carries on.
C.simulate = function (spec, D, opts) { const h = C.startSim(spec, D, opts); h.runTo(h.sim.days); return h.finish(); };
C.startSim = function (spec, D, opts) {
  opts = opts || {};
  const years = opts.years || D.n('sim_years'), daysPerYear = C.UNITS.daysPerYear, days = opts.days || Math.round(years * daysPerYear), startDay = opts.startDay || 0;
  const events = opts.events || [], keep = opts.keep || (() => true), sink = opts.sink || (e => { events.push(e); });
  const sim = { D, spec, opts, years, days, daysPerYear, day: 0, year: 0, doy: 0, rng: C.makeRng(((spec.seed || 1) + startDay * 7919) >>> 0), nodes: [], byId: {}, providers: {}, stats: {}, events, firsts: {}, startDay };
  sim.zones = C.buildZones(D, years, spec); const era = C.clock(spec); sim.doy0 = era ? era.doy0 | 0 : 0; sim.todayIdx = era ? Math.max(0, D.n('era_years') - (era.era_year | 0)) : 0; // todayIdx: the year whose people are NI today's
  sim.site = id => { const s = D.map.sites.find(x => x.id === id); if (!s) throw new Error('Unknown site "' + id + '". Hospitals can only go on the allowed sites in v1/map.json.'); return s; };
  sim.zoneIndex = id => { const i = sim.zones.findIndex(z => z.id === id); if (i < 0) throw new Error('Unknown zone "' + id + '"'); return i; };
  // Travel minutes from every zone to a point (R01). The zone's own spread stops a zone-centre site scoring zero.
  sim.minsFrom = (lon, lat, extraKm) => sim.zones.map(z => C.travelMin(D, Math.hypot(km(z.lon, z.lat, lon, lat), z.spread) + (extraKm || 0)));
  // One line of the event log. d = day number (0 = first day), t = event type; the rest depends on the type.
  sim.emit = (t, o) => { const e = Object.assign({ d: sim.day, t }, o); if (keep(e)) sink(e); return e; };
  // The first time something happens is worth a line of its own (the replay jumps to these).
  sim.first = (what, o) => { if (sim.warm || sim.firsts[what]) return; sim.firsts[what] = Object.assign({ d: sim.day }, o); sim.emit('first', Object.assign({ what }, o)); };
  // Running totals for the score: by year and by council area.
  sim.tally = (key, n, zone) => { if (!n) return; const s = sim.stats[key] || (sim.stats[key] = { total: 0, byYear: new Array(years).fill(0), byLgd: {}, byZone: {} }); if (zone !== undefined) s.byZone[zone] = (s.byZone[zone] || 0) + n;
    s.total += n; s.byYear[Math.min(sim.year, years - 1)] += n; if (zone !== undefined) { const l = sim.zones[zone].lgd; s.byLgd[l] = (s.byLgd[l] || 0) + n; } };
  sim.offer = (service, node) => { (sim.providers[service] = sim.providers[service] || []).push(node); sim._rank = {}; sim._share = {}; };
  // Providers of a service, nearest first, for one zone. Nodes that offer a service carry node.mins (minutes from each zone).
  sim._rank = {};
  sim.ranked = (service, zone) => { const r = sim._rank[service] || (sim._rank[service] = []);
    return r[zone] || (r[zone] = (sim.providers[service] || []).slice().sort((a, b) => a.mins[zone] - b.mins[zone])); };
  // Pass a patient group on to the nearest provider of a service. Returns the node that took it, or null.
  sim.send = (service, group) => { const list = sim.ranked(service, group.z); if (!list.length) { sim.tally('unmet_' + group.s, group.n, group.z); return null; }
    const node = list[0]; group.min = node.mins[group.z]; node.receive(group, sim, service); return node; };

  // Choice between providers: people mostly use the nearest, but a bigger unit a little further away draws some of them.
  // Share is in proportion to size x exp(-minutes / decay), dropping options that would get only a sliver.
  sim._share = {};
  sim.shares = (service, zone) => { const r = sim._share[service] || (sim._share[service] = []); if (r[zone]) return r[zone];
    const decay = D.n('choice_decay_min'); const own = D.n('choice_own_trust_boost'), zt = sim.zones[zone].trust; // people mostly use their own health trust's hospitals
    let list = (sim.providers[service] || []).map(n => ({ node: n, w: (n.size[service] || 0) * Math.exp(-n.mins[zone] / decay) * (n.trust && n.trust === zt ? own : 1) })).filter(x => x.w > 0);
    // Providers pooled in a city the map has simplified (node.pool) share whatever that city draws in proportion to their pull
    // (node.pull[service]): where the patients really go, not which made-up quarter of the city is nearest.
    const pools = {}; list.forEach(x => { if (x.node.pool && x.node.pull && x.node.pull[service] > 0) (pools[x.node.pool] = pools[x.node.pool] || []).push(x); });
    Object.keys(pools).forEach(k => { const g = pools[k]; if (g.length < 2) return; const W = g.reduce((a, x) => a + x.w, 0), P = g.reduce((a, x) => a + x.node.pull[service], 0); g.forEach(x => { x.w = W * x.node.pull[service] / P; }); });
    let sum = list.reduce((a, x) => a + x.w, 0); list.forEach(x => { x.w /= sum; }); list.sort((a, b) => b.w - a.w);
    const kept = list.filter((x, i) => i === 0 || x.w >= D.n('choice_min_share')); sum = kept.reduce((a, x) => a + x.w, 0); kept.forEach(x => { x.w /= sum; });
    return (r[zone] = kept); };
  // Split a patient group between providers by those shares. Returns [[node, patients], ...].
  sim.sendSplit = (service, group) => { const list = sim.shares(service, group.z), out = []; if (!list.length) { sim.tally('unmet_' + group.s, group.n, group.z); return out; }
    let left = group.n, rest = 1;
    for (let i = 0; i < list.length && left > 0; i++) { const x = list[i], n = i === list.length - 1 ? left : sim.rng.binomial(left, Math.min(1, x.w / rest)); rest -= x.w; left -= n;
      if (n) { const g = { s: group.s, n, z: group.z, min: x.node.mins[group.z], extra: group.extra ? Math.round(group.extra * n / group.n) : 0 }; x.node.receive(g, sim, service); out.push([x.node, n, g.min]); } }
    return out; };

  // Build the nodes: automatic ones first (every run has them), then what the system file lists.
  const add = (def, cfg) => { const node = def.create(cfg || {}, sim); node.type = def.type; node.def = def;
    if (node.id) { if (sim.byId[node.id]) throw new Error('Two nodes share the id "' + node.id + '"'); sim.byId[node.id] = node; } sim.nodes.push(node); return node; };
  sim.addNode = add;
  Object.keys(C.nodeTypes).forEach(t => { if (C.nodeTypes[t].auto) add(C.nodeTypes[t], (spec.settings || {})[t]); });
  (spec.nodes || []).forEach(cfg => { const def = C.nodeTypes[cfg.type]; if (!def) throw new Error('Unknown node type "' + cfg.type + '"'); add(def, cfg); });
  if (opts.beforeReady) opts.beforeReady(sim);
  sim.nodes.forEach(n => { if (n.def.ready) n.def.ready(n, sim); });

  sim.day = startDay; sim.emit('meta', { system: spec.name || 'unnamed', seed: spec.seed || 1, days, years, zones: sim.zones.length, from_day: startDay || undefined, nodes: sim.nodes.filter(n => n.id).map(n => ({ id: n.id, type: n.type, name: n.name, lon: n.lon, lat: n.lat, has: n.describe ? n.describe() : undefined })) });
  const step = d => { sim.day = d; const dd = Math.max(0, d); sim.year = Math.min(years - 1, Math.floor(dd / daysPerYear)); sim.doy = (((d + sim.doy0) % daysPerYear) + daysPerYear) % daysPerYear;
    for (const ph of C.phases) for (const n of sim.nodes) if (n.def[ph]) n.def[ph](n, sim); };
  sim.step = step;
  // Warm-up: run the weeks before the first day unlogged, so wards start full of patients rather than empty.
  const realKeep = sim.emit; sim.emit = (t, o) => o; sim.warm = true;
  for (let d = startDay - Math.round(D.n('warmup_days')); d < startDay; d++) step(d);
  sim.emit = realKeep; sim.warm = false; sim.stats = {}; sim.firsts = {};
  if (opts.afterWarm) opts.afterWarm(sim);
  sim.next = startDay;
  const h = { sim, events,
    // step until the start of day `to` (days before it are done)
    runTo(to) { to = Math.min(to, days); while (sim.next < to) { step(sim.next); sim.next++; if (opts.onDay && opts.onDay(sim) === 'pause') break; } return sim.next; },
    finish() { sim.day = days - 1;
      sim.nodes.forEach(n => { if (n.def.finish) n.def.finish(n, sim); });
      const summary = C.summarise ? C.summarise(sim) : { stats: sim.stats, firsts: sim.firsts };
      sim.emit('end', { summary });
      return { events, summary, sim }; } };
  return h;
};
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

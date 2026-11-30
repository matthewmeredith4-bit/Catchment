// Where patients come from. Each day every zone produces small groups of patients for every stream,
// from its population by age band and the bank's illness rates (rule R28), with the seasonal swing (R29).
(function (C) {
'use strict';
C.registerNode('population', {
  auto: true,
  create(cfg, sim) {
    const D = sim.D, B = C.BANDS.length, perYear = C.UNITS.daysPerYear;
    // a rate key is either six age-band rows or one all-ages row
    const read = k => C.FIGMAP[k].bands ? D.bands(k) : new Array(B).fill(D.n(k));
    const rates = C.STREAMS.map(s => { const r = new Array(B).fill(0);
      (s.rate.plus || []).forEach(k => read(k).forEach((v, b) => { r[b] += v; })); (s.rate.minus || []).forEach(k => read(k).forEach((v, b) => { r[b] -= v; }));
      return r.map(v => Math.max(0, v) / C.UNITS.perThousand / perYear); });
    const w = D.n('season_winter'), su = D.n('season_summer');
    return { rates, seasonMid: (w + su) / 2, seasonAmp: (w - su) / 2, peak: D.n('season_peak_day'), means: null, meanYear: -1, mult: {} };
  },
  // Expected patients a day for a stream from a zone in a year (before the seasonal swing). Used by planners too.
  mean(node, sim, streamIdx, zone, year) { const b = sim.zones[zone].byYear[year], r = node.rates[streamIdx]; let m = 0; for (let i = 0; i < b.length; i++) m += b[i] * r[i]; return m; },
  demand(node, sim) {
    if (node.meanYear !== sim.year) { node.meanYear = sim.year; node.means = C.STREAMS.map((s, si) => sim.zones.map((z, zi) => this.mean(node, sim, si, zi, sim.year))); }
    const season = node.seasonMid + node.seasonAmp * Math.cos(2 * Math.PI * (sim.doy - node.peak) / sim.daysPerYear);
    C.STREAMS.forEach((s, si) => { const k = (s.seasonal ? season : 1) * (node.mult[s.id] || 1);
      const gp = s.id === 'minor' ? sim.primary : null; // no GP appointment -> some come to A&E; spare GP capacity -> a few fewer do
      for (let z = 0; z < sim.zones.length; z++) { const base = node.means[si][z] * k, mean = gp ? base * (1 - gp.cut[z]) + gp.extra[z] : base, n = sim.rng.poisson(mean); if (!n) continue;
        const extra = gp && gp.extra[z] > 0 ? Math.round(n * gp.extra[z] / mean) : 0;
        sim.tally('arrivals_' + s.id, n, z);
        const svc = (sim.providers[s.entry] || []).length || !s.fallback ? s.entry : s.fallback;
        if (s.choice) { sim.sendSplit(svc, { s: s.id, n, z, extra }).forEach(x => sim.emit('grp', { z: sim.zones[z].id, s: s.id, n: x[1], to: x[0].id, min: Math.round(x[2]) })); continue; }
        const g = { s: s.id, n, z }, to = sim.send(svc, g);
        sim.emit('grp', { z: sim.zones[z].id, s: s.id, n, to: to ? to.id || to.type : null, min: to ? Math.round(g.min) : null }); } });
  }
});
})(typeof module !== 'undefined' ? require('../ns') : window.CatchmentV1);

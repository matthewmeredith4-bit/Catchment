// Where patients come from. Each day every zone produces small groups of patients for every stream,
// from its population by age band and the bank's illness rates (rule R28), with the seasonal swing (R29).
(function (C) {
'use strict';
C.registerNode('population', {
  auto: true,
  create(cfg, sim) {
    const D = sim.D, B = C.BANDS.length, perYear = C.UNITS.daysPerYear;
    const rates = C.STREAMS.map(s => { const r = new Array(B).fill(0);
      if (s.rate.all) r.fill(D.n(s.rate.all));
      else if (s.rate.band) r[C.BANDS.indexOf(s.rate.band)] = D.n(s.rate.key);
      else { (s.rate.plus || []).forEach(k => D.bands(k).forEach((v, b) => { r[b] += v; })); (s.rate.minus || []).forEach(k => D.bands(k).forEach((v, b) => { r[b] -= v; })); }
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
      for (let z = 0; z < sim.zones.length; z++) { const n = sim.rng.poisson(node.means[si][z] * k); if (!n) continue;
        sim.tally('arrivals_' + s.id, n, z);
        const g = { s: s.id, n, z }, to = sim.send(s.entry, g);
        sim.emit('grp', { z: sim.zones[z].id, s: s.id, n, to: to ? to.id : null, min: to ? Math.round(g.min) : null }); } });
  }
});
})(typeof module !== 'undefined' ? require('../ns') : window.CatchmentV1);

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
    return { week: C.UNITS.daysPerWeek, wk: {}, rates, seasonMid: (w + su) / 2, seasonAmp: (w - su) / 2, peak: D.n('season_peak_day'), means: null, meanYear: -1, mult: C.STREAMS.reduce((o, s) => { if (s.uplift) o[s.id] = D.n(s.uplift); return o; }, {}) };
  },
  // Expected patients a day for a stream from a zone in a year (before the seasonal swing). Used by planners too.
  mean(node, sim, streamIdx, zone, year) { const b = sim.zones[zone].byYear[year], r = node.rates[streamIdx]; let m = 0; for (let i = 0; i < b.length; i++) m += b[i] * r[i]; return m * this.depFactor(node, sim, streamIdx, zone); },
  // Emergency demand rises with deprivation: in each zone, its share of people in NI's most deprived fifth use emergency care at
  // (1 + gap) x the NI average (bank ni_hi_*_deprived_gap_pct), the rest at a rate that keeps NI's total unchanged (weighted by each
  // zone's expected demand in year 1). Planned work and births are not changed.
  depFactor(node, sim, si, zone) { const s = C.STREAMS[si]; if (!s.dep) return 1; const F = node.depFac || (node.depFac = {});
    if (!F[si]) { const g = sim.D.n(s.dep) / 100, r = node.rates[si], base = sim.zones.map(z => z.byYear[0].reduce((a, p, k) => a + p * r[k], 0)), tot = base.reduce((a, b) => a + b, 0), dep = base.reduce((a, v, zi) => a + v * sim.zones[zi].dep, 0);
      const rest = (tot - (1 + g) * dep) / (tot - dep); F[si] = sim.zones.map(z => z.dep * (1 + g) + (1 - z.dep) * rest); }
    return F[si][zone]; },
  demand(node, sim) {
    if (node.meanYear !== sim.year) { node.meanYear = sim.year; node.means = C.STREAMS.map((s, si) => sim.zones.map((z, zi) => this.mean(node, sim, si, zi, sim.year)));
      // over-65s: their A&E visits (sent home) by zone, and each zone's share of NI's over-65s (for the effects of unmet care, nodes/social_care.js)
      const mi = C.STREAMS.findIndex(s => s.id === 'minor'), OLD = [3, 4, 5]; node.oldMinor = sim.zones.map(z => OLD.reduce((a, b) => a + z.byYear[sim.year][b] * node.rates[mi][b], 0));
      // Unmet care is commoner in deprived areas (bank v1_unmet_need_deprived_ratio, an assumption): the most deprived fifth x the ratio,
      // the rest scaled so NI's total is unchanged. Each zone's people going without care = its over-65s x that factor.
      const rr = sim.D.n('unmet_need_deprived_ratio'), rest = (1 - 0.2 * rr) / 0.8, fac = z => z.dep * rr + (1 - z.dep) * rest;
      const old = sim.zones.map(z => OLD.reduce((a, b) => a + z.byYear[sim.year][b], 0) * fac(z)), tot = old.reduce((a, b) => a + b, 0); node.oldShare = old.map(v => v / tot);
      node.oldMinor = node.oldMinor.map((v, zi) => v * fac(sim.zones[zi]) / (old.reduce((a, b) => a + b, 0) / sim.zones.reduce((a, z) => a + OLD.reduce((x, b) => x + z.byYear[sim.year][b], 0), 0))); }
    const care = sim.care ? sim.care.effects : null;
    const season = node.seasonMid + node.seasonAmp * Math.cos(2 * Math.PI * (sim.doy - node.peak) / sim.daysPerYear);
    C.STREAMS.forEach((s, si) => { const k = (s.seasonal ? season : 1) * (node.mult[s.id] || 1) * ((sim.ev && sim.ev.mult[s.id]) || 1) * ((sim.ob && sim.ob.mult[s.id]) || 1); /* events (a flu peak); an outbreak (fewer A&E visits in the first COVID year) */
      const gp = s.id === 'minor' ? sim.primary : null; // no GP appointment -> some come to A&E; spare GP capacity -> a few fewer do
      for (let z = 0; z < sim.zones.length; z++) { const base = node.means[si][z] * k, unmet = !care ? 0 : s.id === 'minor' ? node.oldMinor[z] * care.ae_rise : s.id === 'admit' ? care.admissions_day * node.oldShare[z] : 0;
        if (unmet) sim.tally(s.id === 'minor' ? 'ed_from_unmet_care' : 'adm_from_unmet_care', unmet, z);
        const mean = (gp ? base * (1 - gp.cut[z]) + gp.extra[z] : base) + unmet, n = sim.rng.poisson(mean); if (!n) continue;
        const extra = gp && gp.extra[z] > 0 ? Math.round(n * gp.extra[z] / mean) : 0;
        sim.tally('arrivals_' + s.id, n, z);
        const svc = (sim.providers[s.entry] || []).length || !s.fallback ? s.entry : s.fallback;
        const log = (to, k, min) => this.log(node, sim, s, z, to, k, min);
        if (s.choice) { sim.sendSplit(svc, { s: s.id, n, z, extra }).forEach(x => log(x[0].id, x[1], x[2])); continue; }
        const g = { s: s.id, n, z }, to = sim.send(svc, g);
        log(to ? to.id || to.type : null, n, to ? g.min : null); } });
    if (sim.day >= 0 && (sim.day + 1) % node.week === 0) this.flush(node, sim);
  },
  // Urgent groups get a log line each; routine groups are added up and logged once a week per zone, stream and destination.
  log(node, sim, s, z, to, n, min) {
    if (!s.routine) { sim.emit('grp', { z: sim.zones[z].id, s: s.id, n, to, min: min === null ? null : Math.round(min) }); return; }
    if (sim.warm) return; const k = z + '|' + s.id + '|' + to, w = node.wk[k] || (node.wk[k] = { z, s: s.id, to, n: 0, min });
    w.n += n;
  },
  // The weekly line is dated on the week's last day; days = how many days it covers (7, or fewer at the end of the run).
  flush(node, sim) { const days = sim.day % node.week + 1;
    Object.keys(node.wk).forEach(k => { const w = node.wk[k]; sim.emit('grp', { z: sim.zones[w.z].id, s: w.s, n: w.n, to: w.to, min: w.min === null ? null : Math.round(w.min), days }); });
    node.wk = {}; },
  finish(node, sim) { if (Object.keys(node.wk).length) this.flush(node, sim); }
});
})(typeof module !== 'undefined' ? require('../ns') : window.CatchmentV1);

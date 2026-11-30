// Finds the travel-time decay for the choice rule that best reproduces real attendances at NI's Type 1 A&Es.
// Run: node v1/tools/fit_choice.js   then put the best value in bank row v1_choice_decay_min.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine');
const geo = JSON.parse(fs.readFileSync(path.join(__dirname, '../../src/geo.json'), 'utf8')), D = C.loadDataFromDisk();
const real = {}; geo.sites.forEach(s => { if (s[9] !== 'Type 1') return; let best = null, bd = 1e9; D.map.sites.forEach(a => { const d = C.km(a.lon, a.lat, s[4], s[5]); if (d < bd) { bd = d; best = a; } }); real[best.id] = (real[best.id] || 0) + s[10]; });
const tot = Object.values(real).reduce((a, b) => a + b, 0), fig = D.figures.v1_choice_decay_min, keepV = fig.value;
let best = null;
for (const tau of [3, 4, 6, 8, 10, 12, 15, 20, 30]) {
  fig.value = String(tau); const sim = C.simulate(D.par, D, { days: 1, keep: () => false }).sim; const got = {};
  sim.zones.forEach((z, zi) => sim.shares('ed', zi).forEach(x => { got[x.node.id] = (got[x.node.id] || 0) + z.pop * x.w; }));
  const gt = Object.values(got).reduce((a, b) => a + b, 0); let err = 0; const row = Object.keys(real).map(k => { const m = got[k] / gt, r = real[k] / tot; err += Math.abs(m - r); return k.slice(0, 8) + ' ' + Math.round(m * 100) + '/' + Math.round(r * 100); });
  console.log('decay', tau, 'min: total share error', (err * 100).toFixed(1), 'points |', row.join(' '));
  if (!best || err < best.err) best = { tau, err };
}
fig.value = keepV; console.log('best:', best.tau, 'minutes (model/real share of visits shown per site)');

// Finds the travel-time decay and own-trust boost for the choice rule that best reproduce real A&E attendances by site.
// Run: node v1/tools/fit_choice.js   then put the best values in bank rows v1_choice_decay_min and v1_choice_own_trust_boost.
// Real visits to minor injury and urgent care units are counted with the A&E the engine sends those people to.
'use strict';
const C = require('../engine'), D = C.loadDataFromDisk(), att = k => D.row('ni_ed_attendances_by_site_2025_26_' + k);
const real = { belfast_west: att('royal_victoria') + att('rbhsc'), belfast_north: att('mater'), dundonald: att('ulster') + att('lagan_valley_type_3') + att('downe_type_3'), antrim: att('antrim_area') + att('mid_ulster_miu'),
  coleraine: att('causeway'), portadown: att('craigavon_area') + att('south_tyrone_miu'), newry: att('daisy_hill'), derry_londonderry: att('altnagelvin_area'), enniskillen: att('south_west_acute') + att('omagh_uctc') };
const tot = Object.values(real).reduce((a, b) => a + b, 0), fd = D.figures.v1_choice_decay_min, fb = D.figures.v1_choice_own_trust_boost, keep = [fd.value, fb.value];
let best = null;
for (const tau of [3, 4, 5, 6, 8, 10, 12]) for (const boost of [1, 2, 4, 8, 12, 20, 30, 50, 100]) {
  fd.value = String(tau); fb.value = String(boost); const sim = C.simulate(D.par, D, { days: 1, keep: () => false }).sim, got = {};
  sim.zones.forEach((z, zi) => sim.shares('ed', zi).forEach(x => { got[x.node.id] = (got[x.node.id] || 0) + z.pop * x.w; }));
  const gt = Object.values(got).reduce((a, b) => a + b, 0); let err = 0; const row = Object.keys(real).map(k => { const m = got[k] / gt, r = real[k] / tot; err += Math.abs(m - r); return k.slice(0, 8) + ' ' + (m * 100).toFixed(1) + '/' + (r * 100).toFixed(1); });
  if (process.argv[2] === 'all' || boost === 1 && tau === 4) console.log('decay', tau, 'boost', boost, 'error', (err * 100).toFixed(1), '|', row.join(' '));
  if (!best || err < best.err) best = { tau, boost, err, row };
}
fd.value = keep[0]; fb.value = keep[1];
console.log('best: decay', best.tau, 'minutes, own-trust boost', best.boost, '; total share error', (best.err * 100).toFixed(1), 'points (model/real % of visits)\n', best.row.join(' '));

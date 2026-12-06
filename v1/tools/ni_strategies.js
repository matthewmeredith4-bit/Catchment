// Northern Ireland mode, 2016 to 2026: scripted strategies (overnight run, 5 Dec 2026; several choices a round, 6 Dec 2026).
//   node v1/tools/ni_strategies.js [seeds, default 1,2,3,4] [label]
// Plays each strategy over each seed and prints, for every year, an index against what Northern Ireland really did (the par: same seed and
// events): the plain mean of four ratios, lower is better (deaths the game counts, share of A&E patients over 12 hours, the
// planned waiting list, money spent that year). The weighting is a grade D choice, stated here and in the check.
// Writes v1/out/ni_strategies[_label].json. Used by v1/checks/ni_mode.js and by the overnight report.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine');
const can = x => x.ok && x.modelled && x.kind !== 'scheme' && x.kind !== 'nothing';
const pick = (o, test) => o.find(x => can(x) && test(x)) || o.find(x => x.kind === 'nothing');
const ORDER = ['beds', 'staff', 'care', 'community'];
const isKind = k => x => k === 'community' ? (x.kind === 'gp' || x.kind === 'mh' || x.kind === 'measure') : k === 'staff' ? (x.kind === 'staff' || x.kind === 'train' || x.kind === 'intl') : x.kind === k;
const STRATS = {
  nothing: () => o => o.find(x => x.kind === 'nothing'),
  beds: () => o => pick(o, isKind('beds')),
  staff: () => o => pick(o, isKind('staff')),
  care: () => o => pick(o, isKind('care')),
  community: () => o => pick(o, isKind('community')),
  balanced: () => { let i = 0; return o => { for (let k = 0; k < ORDER.length; k++) { const c = o.find(x => can(x) && isKind(ORDER[(i + k) % ORDER.length])(x)); if (c) { i = (i + k + 1) % ORDER.length; return c; } } return o.find(x => x.kind === 'nothing'); }; },
  random: seed => { const rng = C.makeRng(20261205 + seed); return o => { const ok = o.filter(x => (can(x) || x.kind === 'nothing')); return ok[Math.floor(rng.next() * ok.length)]; }; },
  // several choices a round: the first two that fit this year's money
  many: () => o => o.filter(can).slice(0, 2)
};
function play(D, name, seed) {
  const g = C.NI.start(D, { seed }), choose = STRATS[name](seed); let rounds = 0, events = 0; const optCounts = [];
  while (!C.NI.done(g)) { const st = C.NI.run(g); if (C.NI.done(g)) break; if (st.kind === 'event') events++; const o = C.NI.options(g); optCounts.push(o.length); rounds++;
        const c = choose(o); if (Array.isArray(c)) C.NI.chooseMany(g, c.map(x => x.id)); else C.NI.choose(g, c); }
  return { g, res: C.NI.finish(g), rounds, events, optCounts };
}
const index = (g, parSim, y) => { const a = C.NI.yearMetrics(g.h.sim, y), b = C.NI.yearMetrics(parSim, y), r = (x, z) => z > 0 ? x / z : 1;
  return (r(a.deaths, b.deaths) + r(a.long_wait_share, b.long_wait_share) + r(a.list_end, b.list_end) + r(a.running_cost_m + (g.capSpent[y] || 0), b.running_cost_m)) / 4; };
function runAll(D, seeds, names) { names = names || Object.keys(STRATS); const rows = [];
  seeds.forEach(seed => names.forEach(name => { const t0 = Date.now(), r = play(D, name, seed), idx = []; for (let y = 0; y < r.g.years; y++) idx.push(+index(r.g, r.res.parSim, y).toFixed(3));
    const sc = r.res.score; rows.push({ seed, name, rank: sc.rank, grades: Object.values(sc.grades).map(x => x.grade).join(''), ratios: Object.values(sc.grades).map(x => +x.ratio.toFixed(3)), rounds: r.rounds, events: r.events, optCounts: r.optCounts,
      decisions: r.g.decisions.filter(d => d.id !== 'nothing').length, idx, mean: +(idx.reduce((a, b) => a + b, 0) / idx.length).toFixed(3), secs: +((Date.now() - t0) / 1000).toFixed(1) }); }));
  // who is best: each year of each seed, and over the ten years of each seed
  const yearWins = {}, seedWins = {}; names.forEach(n => { yearWins[n] = 0; seedWins[n] = 0; });
  seeds.forEach(seed => { const rs = rows.filter(r => r.seed === seed); for (let y = 0; y < rs[0].idx.length; y++) { const s = rs.slice().sort((a, b) => a.idx[y] - b.idx[y]); if (s[0].idx[y] < s[1].idx[y] - 1e-9) yearWins[s[0].name]++; }
    const s = rs.slice().sort((a, b) => a.mean - b.mean); seedWins[s[0].name]++; });
  return { seeds, rows, yearWins, seedWins };
}
function print(R) { console.log('Northern Ireland mode strategies (index: mean of four ratios to what Northern Ireland really did; lower is better)');
  R.rows.forEach(r => console.log('  seed ' + r.seed + ' ' + r.name.padEnd(10) + r.rank.padEnd(24) + r.grades + '  mean ' + r.mean.toFixed(3) + '  years ' + r.idx.map(v => v.toFixed(2)).join(' ') + '  (' + r.rounds + ' rounds, ' + r.events + ' major events, ' + r.secs + 's)'));
  console.log('  best over ten years, by seed: ' + JSON.stringify(R.seedWins)); console.log('  best single years (of ' + R.seeds.length * 10 + '): ' + JSON.stringify(R.yearWins)); }
module.exports = { STRATS, play, index, runAll, print };
if (require.main === module) { const D = C.loadDataFromDisk(), seeds = (process.argv[2] || '1,2,3,4').split(',').map(Number), label = process.argv[3];
  const R = runAll(D, seeds); print(R); const out = path.join(__dirname, '../out'); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'ni_strategies' + (label ? '_' + label : '') + '.json'), JSON.stringify(R, null, 1)); }

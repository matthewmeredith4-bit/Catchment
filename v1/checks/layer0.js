// Layer 0 check: a 10-year run with the hard-coded test system finishes in seconds and writes a readable log;
// the same seed gives the same run, and a different seed gives a different one.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), C = require('../engine');
const spec = JSON.parse(fs.readFileSync(path.join(__dirname, '../systems/test.json'), 'utf8')), D = C.loadDataFromDisk();
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const run = seed => { const h = crypto.createHash('sha1'); let n = 0; const t0 = Date.now(), lines = [];
  const res = C.simulate(Object.assign({}, spec, { seed }), D, { sink: e => { const s = JSON.stringify(e); h.update(s); n++; if (n <= 4 || e.t === 'first' || e.t === 'overflow' && lines.length < 9) lines.push(s); } });
  return { hash: h.digest('hex'), n, secs: (Date.now() - t0) / 1000, res, lines }; };
const a = run(spec.seed), b = run(spec.seed), c = run(spec.seed + 1);
ok(a.res.sim.days === 3650, 'ran 10 years, one day at a time (' + a.res.sim.days + ' days)');
ok(a.secs < 10, 'finished in seconds (' + a.secs.toFixed(1) + 's, ' + a.n.toLocaleString('en-GB') + ' events)');
ok(a.hash === b.hash, 'same seed, same run (log hash ' + a.hash.slice(0, 10) + ')');
ok(a.hash !== c.hash, 'different seed, different run');
ok(D.check().length === 0, 'every engine number came from bank/figures.csv (' + D.bankIds().length + ' rows read)');
const arr = a.res.sim.stats, yr = k => Math.round(arr[k].byYear[0]);
// planned work joining the waiting list is today's activity plus the uplift that makes the real list grow (Layer 4, rule R30)
const real = { minor: 846177 - 151673, admit: 151673 - 2812 - 883 - 500, planned: Math.round(39202 * D.n('planned_demand_uplift')) };
Object.keys(real).forEach(k => ok(Math.abs(yr('arrivals_' + k) / real[k] - 1) < 0.03, 'year 1 ' + k + ' arrivals ' + yr('arrivals_' + k).toLocaleString('en-GB') + ' within 3% of the bank total ' + real[k].toLocaleString('en-GB')));
ok(arr.arrivals_admit.byYear[9] > arr.arrivals_admit.byYear[0] * 1.05, 'demand grows as the population ages (admissions year 10 / year 1 = ' + (arr.arrivals_admit.byYear[9] / arr.arrivals_admit.byYear[0]).toFixed(2) + ')');
ok(!!a.res.sim.firsts.overflow, 'the log records overflow (first on day ' + (a.res.sim.firsts.overflow || {}).d + ' at ' + (a.res.sim.firsts.overflow || {}).at + ')');
// the calibration is frozen for v1 (v1/calibration.json): the fitted bank values must not drift
const cal = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../calibration.json'), 'utf8')).frozen, drift = Object.keys(cal).filter(id => (D.figures[id] || {}).value !== cal[id]);
ok(drift.length === 0, 'the calibration is frozen: ' + Object.keys(cal).length + ' fitted values match v1/calibration.json' + (drift.length ? ' (changed: ' + drift.join(', ') + ')' : ''));
console.log('\nA few lines of the log:\n' + a.lines.map(l => '  ' + (l.length > 230 ? l.slice(0, 230) + ' ...' : l)).join('\n'));
console.log(fails ? '\nLayer 0 check FAILED' : '\nLayer 0 check passed');
process.exit(fails ? 1 : 0);

// Results guard (overnight run, 5 Dec 2026): the engine's results for a fixed set of runs, compared with a saved baseline.
//   node v1/checks/guard.js            compare with v1/out/guard_baseline.json; fails on any difference
//   node v1/checks/guard.js --update   write a new baseline (only after an intended engine change; log the before and after)
// Runs: NI today with no player action for seeds 1-5 (ten years: summary, grades and report-card rank), and the
// Northern Ireland mode scripted strategies (nothing, beds, staff, balanced) for seeds 1 and 2, and the COVID-19 projection.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine'), D = C.loadDataFromDisk();
const FILE = path.join(__dirname, '../out/guard_baseline.json'), update = process.argv.includes('--update');
const round = v => typeof v === 'number' ? +v.toPrecision(9) : v;
const flat = (o, pre, out) => { Object.keys(o || {}).forEach(k => { const v = o[k], key = pre ? pre + '.' + k : k; if (v && typeof v === 'object') flat(v, key, out); else out[key] = round(v); }); return out; };
const now = {};
for (const seed of [1, 2, 3, 4, 5]) { const r = C.play(Object.assign({}, D.par, { seed }), D, { keep: () => false });
  flat({ summary: r.summary, grades: Object.keys(r.score.grades).map(k => r.score.grades[k].grade).join(''), rank: r.score.rank, points: r.score.points }, 'backtest.seed' + seed, now); }
// Northern Ireland mode: four of the scripted strategies in v1/tools/ni_strategies.js, seeds 1 and 2
const S = require('../tools/ni_strategies');
for (const seed of [1, 2]) for (const name of ['nothing', 'beds', 'staff', 'balanced']) { const r = S.play(D, name, seed), g = r.g, res = r.res, years = []; for (let y = 0; y < 10; y++) years.push(C.NI.yearMetrics(g.h.sim, y));
  flat({ rounds: r.rounds, decisions: g.decisions.map(d => d.id).join(','), grades: Object.keys(res.score.grades).map(k => res.score.grades[k].grade).join(''), rank: res.score.rank, years }, 'ni.seed' + seed + '.' + name, now); }
// COVID-19 measures: the projection of admissions for a few sets of choices (no engine run needed)
{ const M = C.CovidMeasures, w = c => Object.assign(M.REAL(), c), sets = { real: {}, none: { lockdown: 'none' }, always: { lockdown: 'always', schools: 'every' }, early: { timing: '-1' }, faster: { vaccine: 'faster' } };
  Object.keys(sets).forEach(k => { const P = M.project(D, w(sets[k])), cs = M.costs(D, w(sets[k])); flat({ total: P.total, peak: P.peak, strictWeeks: cs.strictWeeks, termDays: cs.termDays, econ: cs.econ }, 'covid.' + k, now); }); }
if (update || !fs.existsSync(FILE)) { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(now, null, 0).replace(/,"/g, ',\n"')); console.log('guard: baseline written (' + Object.keys(now).length + ' values)'); process.exit(0); }
const base = JSON.parse(fs.readFileSync(FILE, 'utf8')), keys = Array.from(new Set(Object.keys(base).concat(Object.keys(now)))), diff = keys.filter(k => base[k] !== now[k]);
if (diff.length) { console.log('guard: ' + diff.length + ' of ' + keys.length + ' values moved'); diff.slice(0, 40).forEach(k => console.log('  ' + k + ': ' + base[k] + ' -> ' + now[k])); console.log('\nResults guard FAILED'); process.exit(1); }
console.log('guard: all ' + keys.length + ' values match the baseline\nResults guard passed');

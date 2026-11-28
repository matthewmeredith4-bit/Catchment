// Headless check of the model: calibration against today's network, then three Rebuild strategies in each tier.
const fs = require('fs'), path = require('path'), CM = require('./model.js');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, 'geo.json')));
const CB = require('./figmap.js'), rd = f => CM.parseCSV(fs.readFileSync(path.join(__dirname, '../bank/' + f), 'utf8'));
const bank = CB.resolve(rd('figures.csv'), rd('rules.csv')); if (bank.missing.length) throw new Error('bank is missing ' + bank.missing.join(', '));
const figs = bank.figs, rules = bank.rules;
console.log('bank fits', CM.bankFits(figs, rules), Object.keys(figs).length, Object.keys(rules).length);
const M = CM.makeModel(figs, rules), W = M.makeWorld(D), B = M.calibrate(W, D);
const f = (v, d = 1) => v.toFixed(d);
console.log('TODAY budget', f(B.budget), 'p12 replay', f(B.backtest.p12 * 100), 'occ', f(B.backtest.occ * 100), 'delayed', f(B.backtest.delayed, 0), 'edAtt', f(B.backtest.edAtt, 0), 'kFit', f(B.kFit), 'time', f(B.R.time * 100), 'score', f(B.R.score), 'deaths', f(B.R.deaths, 0), 'max', f(B.R.deathsMax, 0), 'consFill', f(B.R.consFill, 2));
const unused = Object.keys(figs).filter(k => !M.used[k]); console.log('figures not read by the model:', unused.join(' '));
function trial(name, tier, spec) { const run = M.newRun(W, tier, 20261127 + tier); spec.forEach(s => run.net.push(M.svc(s[0], W.px(s[1]), W.py(s[2]), s[3] || {})));
  run.dirty = true; const R0 = M.runEval(run); M.start(run); let guard = 0; while (!run.done && guard++ < 600) M.stepWeek(run);
  const F = M.finalScore(run), y = run.years;
  console.log(name.padEnd(22), 'T' + tier, 'build', f(M.capitalSpent(run), 0) + '/' + f(run.capBudget, 0), 'start free', f(R0.free, 0), 'score0', f(R0.score), '| Y1', f(y[0].score), 'Y5', f(y[4].score), 'Y10', f(y[9].score), 'FINAL', f(F.score), 'time', f(F.time * 100), 'deaths', f(F.deaths, 0), 'sD', f(F.sDeaths, 2), 'sS', f(F.sStaff, 2), 'sB', f(F.sBudget, 2), 'vfm', f(F.vfm, 2), 'p12 Y10', f(y[9].p12 * 100), 'list', f(y[9].list, 0), 'badges', F.badges.filter(b => b.won).map(b => b.k).join(','), 'rota', run.log.length, 'events', run.events.map(e => e.k).join(' '));
}
const five = [['ed', -5.95, 54.59, { beds: 1250, spec: 3 }], ['ed', -7.29, 54.985, { beds: 480, spec: 2 }], ['ed', -6.41, 54.44, { beds: 650, spec: 1 }], ['ed', -6.25, 54.8, { beds: 560, spec: 1 }], ['ed', -7.5, 54.45, { beds: 260, spec: 1 }],
  ['ucc', -6.35, 54.18], ['ucc', -6.65, 55.12], ['ucc', -5.7, 54.32], ['ucc', -6.76, 54.5], ['ucc', -5.67, 54.65], ['ucc', -7.3, 54.6]];
const t2 = [['hub', -5.97, 54.57], ['hub', -6.04, 54.5], ['hub', -7.29, 54.6], ['hub', -6.6, 54.75], ['hub', -6.35, 54.18], ['hub', -5.7, 54.6], ['hub', -6.65, 55.12], ['care', -5.93, 54.6], ['care', -6.4, 54.44], ['care', -7.3, 54.99], ['gp', -5.93, 54.6], ['gp', -6.4, 54.44]];
[1, 2].forEach(t => {
  trial('five big', t, five.concat(t === 2 ? t2 : []));
  trial('one giant', t, [['ed', -5.95, 54.59, { beds: 3200, spec: 3 }]]);
  trial('twenty small', t, Array.from({ length: 20 }, (_, i) => ['ed', D.settle[i][3], D.settle[i][4], { beds: 160, spec: i < 3 ? 1 : 0 }]));
  trial('one default ED', t, [['ed', -5.95, 54.59, { beds: 300 }]]);
  trial('nothing', t, []);
});
// Par: NI's real network run through the same years and events. The target a player must beat.
[1, 2].forEach(t => { const p = M.parRun(W, D, t, 20261127 + t); console.log('PAR (NI real network) T' + t, 'FINAL', f(p.final), 'yearly', p.years.map(y => Math.round(y.score)).join(' ')); });
// R39 check: a network that overspends every year should be stopped by the Department
{ const run = M.newRun(W, 1, 7); for (let i = 0; i < 14; i++) run.net.push(M.svc('ed', W.px(D.settle[i][3]), W.py(D.settle[i][4]), { beds: 300, spec: i < 2 ? 2 : 0 }));
  run.dirty = true; const R0 = M.runEval(run); M.start(run); let g = 0; while (!run.done && g++ < 600) M.stepWeek(run);
  console.log('overspender: start free', f(R0.free, 0), 'ended', run.ended || 'ran 10 years', 'after', run.years.length, 'years, debt', f(run.debt, 0), 'final', f(M.finalScore(run).score)); }
// Reform mode: the real 2015/16 network left alone, against what actually happened
{ const run = M.newReform(W, D, 1, 2016); const real = run.real;
  console.log('REFORM start network: EDs', run.net.filter(s => s.type === 'ed').length, 'beds', run.net.filter(s => s.type === 'ed').reduce((a, s) => a + s.beds, 0), 'UCCs', run.net.filter(s => s.type === 'ucc').length, 'fund/yr', f(run.fund, 0), 'locks', JSON.stringify(run.locks));
  console.log('year      model p12  real p12   model list  real list');
  run.baseline.forEach((y, i) => console.log(M.reformYearLabel(i + 1).padEnd(9), (100 * y.p12).toFixed(1).padStart(8), real.p12[i + 1].toFixed(1).padStart(9), fmtN(y.list).padStart(12), fmtN(real.list[i + 1]).padStart(10)));
  console.log('do-nothing final score', f(run.baseFinal)); }
function fmtN(v) { return Math.round(v).toLocaleString('en-GB'); }
{ const run = M.newReform(W, D, 2, 2016); [[-5.93, 54.6], [-6.4, 54.44], [-7.3, 54.99]].forEach(c => run.net.push(M.svc('care', W.px(c[0]), W.py(c[1]))));
  run.dirty = true; M.start(run); let g = 0; while (!run.done && g++ < 600) M.stepWeek(run);
  console.log('REFORM + 3 community care: final', f(M.finalScore(run).score), 'vs left alone', f(run.baseFinal), '| ended', run.ended || 'ran 10 years'); }
// COVID mode (R35, R40 to R43): NI's real hospitals and the real waves, March 2020 to February 2022
if (M.hasCovid()) { const C = M.covidCalibrate(W, D), sh = (name, o) => console.log(('COVID ' + name).padEnd(22), 'FINAL', f(o.final), 'yearly', o.years.map(y => f(y.score)).join(' '),
    'covid deaths', f(o.F.covDeaths, 0), 'avoidable', f(o.F.deaths, 0), 'occ', o.years.map(y => f(y.occ * 100)).join(' '), 'planned', o.years.map(y => f(y.planned, 2)).join(' '), 'list', f(o.F.list, 0), 'money', o.years.map(y => f(y.free, 0)).join(' '));
  console.log('COVID fit: hospital death rate', f(C.p, 3), '(bank', P_(C.fit.pBank) + ') so the real response gives', f(C.fit.target, 0), 'hospital deaths to Dec 2021; real list 2020-22', C.list.map(fmtN).join(' '));
  sh('what NI did', C.real); sh('carry on as normal', C.none);
  const t0 = Date.now(), S = M.covidSolveNow(W, D, 3); sh('best plan found', { final: S.score, years: S.years, F: S.F });
  console.log('COVID solver:', S.n, 'plans in', ((Date.now() - t0) / 1000).toFixed(1) + 's; plan', JSON.stringify(S.best)); }
function P_(v) { return v.toFixed(3); }

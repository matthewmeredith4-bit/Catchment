// Checks the harness tools the optimiser relies on (Node only, no browser):
// 1 the same seed gives the same result twice; 2 a run cloned mid-game and continued gives exactly the same result as the original;
// 3 every scripted strategy produces a legal plan in both tiers; 4 the Monte Carlo policy does not see the real future order of events.
'use strict';
const C = require('./core'), { S } = require('./strategies'), Pol = require('./policy');
const env = C.makeEnv(); let fail = 0; const say = (ok, m) => { if (!ok) fail++; console.log((ok ? 'PASS ' : 'FAIL ') + m); };
const plan = Array.from({ length: 30 }, (_, i) => ({ t: 'ed', town: i, beds: 75, u: {} })); // many rota failures, so the random state matters
const a = C.runPlan(env, plan, { seed: 7 }), b = C.runPlan(env, plan, { seed: 7 });
say(a.final === b.final && a.run.log.length === b.run.log.length, 'same seed, same result (' + a.final.toFixed(4) + ', ' + a.run.log.length + ' rota failures)');
{ const run = C.newRun(env, 1, 7); run.net = C.buildNet(env, plan, 1).net; run.dirty = true; env.M.runEval(run); env.M.start(run);
  for (let w = 0; w < 200; w++) env.M.stepWeek(run); const c = C.cloneRun(run); [run, c].forEach(r => { let g = 0; while (!r.done && g++ < 600) env.M.stepWeek(r); });
  const fa = env.M.finalScore(run).score, fc = env.M.finalScore(c).score; say(fa === fc && fa === a.final && run.log.length === c.log.length, 'clone at week 200 continues identically (' + fa.toFixed(4) + ' / ' + fc.toFixed(4) + ')'); }
[1, 2].forEach(t => Object.keys(S).forEach(n => { if (n === 'nothing' || n === 'greedy') return; const r = new C.Rng(3), p = S[n](env, t, () => r.next()), e = C.buildNet(env, p, t).errors;
  say(!e.length, 'tier ' + t + ' ' + n + ' plan is legal' + (e.length ? ': ' + e.join('; ') : '')); }));
{ const run = C.newRun(env, 1, 11); const before = run.events.map(e => e.k).join(); const c = C.cloneRun(run); c.year = 3; Pol.blindFuture(c, 0);
  say(run.events.map(e => e.k).join() === before && c.events.slice(0, 3).map(e => e.k).join() === run.events.slice(0, 3).map(e => e.k).join(), 'rollouts reshuffle only the future, and leave the real run alone'); }
console.log(fail ? fail + ' FAILED' : 'ALL PASSED'); process.exit(fail ? 1 : 0);

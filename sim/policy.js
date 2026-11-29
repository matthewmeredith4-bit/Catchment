// Event-choice policies for the harness. A policy is (run, env) -> option index, asked when a year's event offers options.
//   first / second / alternate : fixed rules (sim/core.js)
//   fixed(map)                  : a fixed answer per event, e.g. { strike: 1, carehomes: 1 }
//   myopic                      : looks one year ahead (clones the run, tries each option, keeps the better year score)
//   mc({ k })                   : Monte Carlo rollout to the end of the run. It does not peek at the real future: in each rollout the
//                                 years still to come get a fresh random order of the remaining events and fresh rota luck.
'use strict';
const C = require('./core');

function stepToEnd(env, run, pol) { let g = 0; while (!run.done && g++ < 600) { const r = env.M.stepWeek(run); if (r === 'year' && run.ev && run.ev.opts) { const i = pol(run, env); if (i) env.M.chooseOption(run, i); } } return env.M.finalScore(run).score; }
function stepToYearEnd(env, run) { const y = run.years.length; let g = 0; while (!run.done && run.years.length === y && g++ < 60) env.M.stepWeek(run); return run.years[run.years.length - 1].score; }

// Replace what this rollout knows of the future with a fresh draw: shuffle the events of the years after this one, reseed rota luck.
function blindFuture(run, salt) { const g = new C.Rng((run.seed * 7919 + run.year * 104729 + salt * 15485863) | 0, 3);
  const rest = run.events.slice(run.year); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(g.next() * (i + 1)), x = rest[i]; rest[i] = rest[j]; rest[j] = x; }
  run.events = run.events.slice(0, run.year).concat(rest); run.rng = g; run.rnd = () => g.next(); }

const nOpts = run => (run.ev && run.ev.opts ? run.ev.opts().length : 1);
const fixed = map => run => (run.ev && map[run.ev.k] != null ? map[run.ev.k] : 0);
const myopic = (run, env) => { let best = 0, bs = -1e9; for (let i = 0; i < nOpts(run); i++) { const c = C.cloneRun(run); if (i) env.M.chooseOption(c, i); const s = stepToYearEnd(env, c); if (s > bs + 1e-9) { bs = s; best = i; } } return best; };
function mc(o) { o = o || {}; const k = o.k || 6, inner = o.inner || C.POLICIES.first;
  const pol = (run, env) => { let best = 0, bs = -1e9; const n = nOpts(run);
    for (let i = 0; i < n; i++) { let s = 0; for (let r = 0; r < k; r++) { const c = C.cloneRun(run); blindFuture(c, r); if (i) env.M.chooseOption(c, i); s += stepToEnd(env, c, inner); }
      s /= k; if (s > bs + 1e-9) { bs = s; best = i; } }
    (pol.log = pol.log || []).push([run.ev.k, best]); return best; };
  return pol; }
function byName(name) { if (typeof name === 'function') return name; if (!name || C.POLICIES[name]) return C.POLICIES[name || 'first'];
  if (name === 'myopic') return myopic; if (name === 'mc') return mc(); if (name.startsWith('fixed:')) { const m = {}; name.slice(6).split(',').forEach(kv => { const [k, v] = kv.split('='); m[k] = +v; }); return fixed(m); }
  throw new Error('unknown policy ' + name); }
module.exports = { stepToEnd, stepToYearEnd, blindFuture, fixed, myopic, mc, byName };

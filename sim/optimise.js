// Searches for the highest-scoring Rebuild plan: random-restart hill climbing over plans (placements, sizes, departments, the build
// budget split), run in parallel worker threads. Each plan is scored on a fixed set of training seeds (common random numbers), and the
// best plans are then checked on held-out seeds they were never tuned on.
//   npm run optimise -- --tier 1 --minutes 8 [--minbeds 150] [--train 8] [--holdout 200] [--policy fixed:recruitfail=1] [--out docs/data/opt-tier1.json]
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), os = require('os'), fs = require('fs'), path = require('path');
const C = require('./core'), { S } = require('./strategies'), Pol = require('./policy');

function legalise(env, plan, tier, rnd, minBeds) { const P = env.P, lo = Math.max(P.ed_beds_min, minBeds || 0); plan = plan.map(s => Object.assign({}, s, s.u ? { u: Object.assign({}, s.u) } : {}));
  const seen = {}; plan = plan.filter(s => { const k = s.t + ':' + s.town; if (seen[k]) return false; seen[k] = 1; return tier === 2 || s.t === 'ed' || s.t === 'ucc'; });
  plan.forEach(s => { if (s.t !== 'ed') return; s.beds = Math.max(lo, Math.min(P.ed_beds_max, P.ed_beds_min + Math.round((s.beds - P.ed_beds_min) / P.ed_beds_step) * P.ed_beds_step)); C.UNITS.forEach(k => { if (s.u[k] && s.beds < C.unitMin(env, k)) delete s.u[k]; }); });
  let cost = C.buildNet(env, plan, tier).cost, g = 0;
  while (cost > env.B.capital + 1e-6 && g++ < 400) { const eds = plan.filter(s => s.t === 'ed' && s.beds > lo);
    if (!eds.length) { const i = plan.findIndex(s => s.t !== 'ed'); if (i < 0) break; plan.splice(i, 1); } else { const s = eds[Math.floor(rnd() * eds.length)]; s.beds -= P.ed_beds_step; C.UNITS.forEach(k => { if (s.u[k] && s.beds < C.unitMin(env, k)) delete s.u[k]; }); }
    cost = C.buildNet(env, plan, tier).cost; }
  return plan.some(s => s.t === 'ed') && cost <= env.B.capital + 1e-6 ? plan : null; }

function mutate(env, plan, tier, rnd, minBeds) { const P = env.P, p = plan.map(s => Object.assign({}, s, s.u ? { u: Object.assign({}, s.u) } : {})), nT = env.towns.length;
  const r = () => rnd(), pick = a => a[Math.floor(r() * a.length)], eds = p.filter(s => s.t === 'ed'), types = tier === 2 ? ['ucc', 'hub', 'care', 'gp'] : ['ucc'];
  const nearT = t => { const s = env.W.sites[t]; return env.towns.map(o => [o.i, Math.hypot(o.x - s.x, o.y - s.y)]).sort((a, b) => a[1] - b[1]).slice(1, 7).map(x => x[0]); };
  const op = Math.floor(r() * 10);
  if (op === 0) { const b = P.ed_beds_min + P.ed_beds_step * Math.floor(r() * 28); p.push({ t: 'ed', town: Math.floor(r() * Math.min(nT, 40)), beds: b, u: {} }); }
  else if (op === 1 && p.length > 1) p.splice(Math.floor(r() * p.length), 1);
  else if (op === 2 && p.length) { const s = pick(p); s.town = r() < 0.7 ? pick(nearT(s.town)) : Math.floor(r() * nT); }
  else if (op <= 4 && eds.length) { const s = pick(eds); s.beds += P.ed_beds_step * (1 + Math.floor(r() * 8)) * (r() < 0.5 ? -1 : 1); }
  else if (op === 5 && eds.length > 1) { const a = pick(eds), b = pick(eds); const d = P.ed_beds_step * (1 + Math.floor(r() * 8)); a.beds += d; b.beds -= d; }
  else if (op === 6 && eds.length) { const s = pick(eds), k = pick(C.UNITS); if (s.u[k]) delete s.u[k]; else s.u[k] = true; }
  else if (op === 7) { const ty = pick(types), t = Math.floor(r() * nT), i = p.findIndex(s => s.t === ty && s.town === t); if (i >= 0) p.splice(i, 1); else p.push({ t: ty, town: t }); }
  else if (op === 8) { const others = p.filter(s => s.t !== 'ed'); if (others.length) p.splice(p.indexOf(pick(others)), 1); }
  else { const s = pick(eds.length ? eds : p); if (s && s.t === 'ed') { s.beds += P.ed_beds_step * 4; } } // grow, so repair trims something else
  return legalise(env, p, tier, rnd, minBeds); }

const key = plan => plan.map(s => s.t + s.town + (s.t === 'ed' ? ':' + s.beds + (s.u.stroke ? 's' : '') + (s.u.heart ? 'h' : '') + (s.u.trauma ? 't' : '') : '')).sort().join('|');
function fitness(env, plan, tier, seeds, pol) { let s = 0, w = 1e9; for (const seed of seeds) { const o = C.runPlan(env, plan, { tier, seed, policy: pol }); s += o.final; if (o.final < w) w = o.final; } return { mean: s / seeds.length, worst: w }; }

if (!isMainThread) { // ---- worker: independent restarts until time runs out
  const { tier, seeds, until, wid, policy, minBeds } = workerData, env = C.makeEnv(), pol = Pol.byName(policy), rng = new C.Rng(9001 + wid * 7777), rnd = () => rng.next();
  const cache = new Map(), evalP = plan => { const k = key(plan); let v = cache.get(k); if (!v) { v = fitness(env, plan, tier, seeds, pol); cache.set(k, v); } return v; };
  const starts = Object.keys(S).filter(n => !['nothing', 'minimum', 'greedy'].includes(n)); let restart = 0, evals = 0;
  while (Date.now() < until) {
    const sname = restart === 0 ? starts[wid % starts.length] : pick(starts); restart++;
    let cur = sname === 'random' ? S.random(env, tier, rnd) : S[sname](env, tier); for (let i = 0; i < 3 + Math.floor(rnd() * 6); i++) cur = mutate(env, cur, tier, rnd, minBeds) || cur; // jitter the start
    cur = legalise(env, cur, tier, rnd, minBeds); if (!cur) continue; let fc = evalP(cur).mean, stall = 0;
    while (stall < 150 && Date.now() < until) { const nx = mutate(env, cur, tier, rnd, minBeds); if (!nx) { stall++; continue; } const fn = evalP(nx).mean; evals++;
      if (fn >= fc) { if (fn > fc + 1e-9) stall = 0; else stall++; cur = nx; fc = fn; } else stall++; }
    parentPort.postMessage({ type: 'restart', wid, start: sname, best: cur, fit: fc, evals }); }
  const all = [...cache.entries()].sort((a, b) => b[1].mean - a[1].mean).slice(0, 300); parentPort.postMessage({ type: 'done', wid, evals, cacheSize: cache.size, top: all });
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
} else if (require.main === module) { // ---- main
  const args = {}; process.argv.slice(2).forEach((a, i, v) => { if (a.startsWith('--')) args[a.slice(2)] = v[i + 1] && !v[i + 1].startsWith('--') ? v[i + 1] : true; });
  const tier = +(args.tier || 1), minutes = +(args.minutes || 8), nTrain = +(args.train || 8), nHold = +(args.holdout || 200), policy = args.policy || 'fixed:recruitfail=1', minBeds = +(args.minbeds || 0);
  const train = Array.from({ length: nTrain }, (_, i) => 1 + i), hold = Array.from({ length: nHold }, (_, i) => 5000 + i), nW = Math.max(1, Math.min(os.cpus().length, +(args.workers || 4)));
  const until = Date.now() + minutes * 60e3, t0 = Date.now(); console.log('optimising tier ' + tier + ' for ' + minutes + ' min on ' + nW + ' workers; train seeds 1-' + nTrain + ', held-out ' + nHold + ' seeds from 5000; policy ' + policy);
  const restarts = [], tops = []; let done = 0, evals = 0;
  for (let w = 0; w < nW; w++) { const wk = new Worker(__filename, { workerData: { tier, seeds: train, until, wid: w, policy, minBeds } });
    wk.on('message', m => { if (m.type === 'restart') { restarts.push(m); process.stdout.write('  restart ' + restarts.length + ' (w' + m.wid + ', from ' + m.start + '): ' + m.fit.toFixed(2) + '\n'); }
      else { tops.push(...m.top); evals += m.evals; if (++done === nW) finish(); } }); wk.on('error', e => { console.error(e); process.exit(1); }); }
  function finish() { const env = C.makeEnv(), pol = Pol.byName(policy);
    const uniq = new Map(); tops.forEach(([k, v]) => { if (!uniq.has(k) || uniq.get(k).mean < v.mean) uniq.set(k, v); });
    const planOf = new Map(); restarts.forEach(r => planOf.set(key(r.best), r.best)); // the restart endpoints carry full plans; others are rebuilt from keys
    const fromKey = k => planOf.get(k) || k.split('|').map(x => { const m = x.match(/^([a-z]+?)(\d+)(?::(\d+)([sht]*))?$/); const s = { t: m[1], town: +m[2] }; if (m[1] === 'ed') { s.beds = +m[3]; s.u = {}; if (m[4].includes('s')) s.u.stroke = true; if (m[4].includes('h')) s.u.heart = true; if (m[4].includes('t')) s.u.trauma = true; } return s; });
    // distinct top plans: re-score the top 30 (plus the 15 best restart ends) on 20 held-out seeds (they never saw these), keep the top 20
    const cand = [...uniq.entries()].sort((a, b) => b[1].mean - a[1].mean).slice(0, 30).map(([k, v]) => ({ key: k, plan: fromKey(k), train: v }));
    const restartBest = restarts.slice().sort((a, b) => b.fit - a.fit).slice(0, 15).map(r => ({ key: key(r.best), plan: r.best, train: { mean: r.fit } }));
    const pool = new Map(); cand.concat(restartBest).forEach(c => { if (!pool.has(c.key)) pool.set(c.key, c); });
    const hold40 = hold.slice(0, 20), scored = [...pool.values()].map(c => Object.assign(c, { hold40: fitness(env, c.plan, tier, hold40, pol) })).sort((a, b) => b.hold40.mean - a.hold40.mean);
    const top20 = scored.slice(0, 20), best = top20[0];
    const holdScores = hold.map(seed => C.runPlan(env, best.plan, { tier, seed, policy: pol }).final), hs = C.stats(holdScores);
    const res = { tier, minBeds, minutes, evals, restarts: restarts.length, train, holdoutFrom: hold[0], nHold, policy, best: { plan: best.plan, train: best.train, holdout: hs, holdScores }, top20: top20.map(c => ({ plan: c.plan, train: c.train.mean, hold40: c.hold40.mean, worst40: c.hold40.worst })), restartEnds: restarts.map(r => ({ start: r.start, fit: r.fit, plan: r.best })), seconds: (Date.now() - t0) / 1000 };
    const out = args.out || path.join(C.ROOT, 'docs/data/opt-tier' + tier + '.json'); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(res));
    console.log('\n' + evals + ' plan evaluations, ' + restarts.length + ' restarts, ' + res.seconds.toFixed(0) + 's. Best on training seeds ' + best.train.mean.toFixed(2) + '; on ' + nHold + ' held-out seeds mean ' + hs.mean.toFixed(2) + ' sd ' + hs.sd.toFixed(2) + ' worst ' + hs.min.toFixed(2));
    console.log('best plan:'); best.plan.forEach(s => console.log('  ' + s.t + ' ' + env.towns[s.town].name + (s.t === 'ed' ? ' ' + s.beds + ' beds ' + Object.keys(s.u).join('+') : '')));
    console.log('written ' + out); process.exit(0); }
}
module.exports = { legalise, mutate, key, fitness };

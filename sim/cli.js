// npm run sim -- --strategy <name|all> --seeds 500 [--tier 1|2] [--policy first|second|alternate|myopic|mc|fixed:strike=1,...] [--start 1000] [--json file]
// Prints the final score spread for each strategy over the seeds, the score parts, and the per-council readout (averaged over seeds and weeks).
'use strict';
const C = require('./core'), { S } = require('./strategies'), Pol = require('./policy'), fs = require('fs');
const args = {}; process.argv.slice(2).forEach((a, i, v) => { if (a.startsWith('--')) args[a.slice(2)] = v[i + 1] && !v[i + 1].startsWith('--') ? v[i + 1] : true; });
const tier = +(args.tier || 1), nSeeds = +(args.seeds || 100), start = +(args.start || 1000), names = !args.strategy || args.strategy === 'all' ? Object.keys(S) : String(args.strategy).split(',');
const env = C.makeEnv(), f = (v, d = 1) => (v == null ? '-' : v.toFixed(d));
const out = {}, parScores = []; for (let s = 0; s < nSeeds; s++) parScores.push(C.par(env, tier, start + s));
const ps = C.stats(parScores); console.log('PAR (NI real hospitals, no action) tier ' + tier + ': mean ' + f(ps.mean) + ' sd ' + f(ps.sd, 2) + ' min ' + f(ps.min) + ' max ' + f(ps.max));
for (const name of names) { if (!S[name]) { console.log('unknown strategy ' + name + '; have: ' + Object.keys(S).join(', ')); continue; }
  const t0 = Date.now(), scores = [], parts = { sDeaths: 0, time: 0, sStaff: 0, sBudget: 0, vfm: 0, deaths: 0, rota: 0, ended: 0 }; let lgd = null, plan0 = null;
  for (let s = 0; s < nSeeds; s++) { const seed = start + s, rng = new C.Rng(seed * 31 + 7), plan = name === 'random' ? S[name](env, tier, () => rng.next()) : (plan0 = plan0 || S[name](env, tier));
    if (!plan.some(x => x.t === 'ed')) { scores.push(0); continue; }
    const pol = name === 'random' ? (() => { const r = new C.Rng(seed); return run => Math.floor(r.next() * run.ev.opts().length); })() : Pol.byName(args.policy || (name === 'greedy' ? 'myopic' : 'first'));
    const o = C.runPlan(env, plan, { tier, seed, policy: pol, keepLgd: true }); scores.push(o.final);
    parts.sDeaths += o.F.sDeaths; parts.time += o.F.time; parts.sStaff += o.F.sStaff; parts.sBudget += o.F.sBudget; parts.vfm += o.F.vfm; parts.deaths += o.F.deaths; parts.rota += o.run.log.length; parts.ended += o.ended ? 1 : 0;
    if (!lgd) lgd = o.lgd.map(l => Object.assign({}, l, { ed: 0, tc: 0, s: 0, travel: 0, strokeMiss: 0, heartMiss: 0, traumaMiss: 0, edMiss: 0 }));
    o.lgd.forEach((l, i) => { for (const k of ['ed', 'tc', 's', 'travel', 'strokeMiss', 'heartMiss', 'traumaMiss', 'edMiss']) lgd[i][k] += l[k] / nSeeds; }); }
  const st = C.stats(scores), n = scores.filter(x => x > 0).length || 1; for (const k in parts) parts[k] /= n;
  const p = plan0 || [];
  console.log('\n' + name.toUpperCase() + ' tier ' + tier + ' | ' + nSeeds + ' seeds from ' + start + ' | ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
  if (plan0) console.log('  plan: ' + p.filter(x => x.t === 'ed').length + ' EDs (' + p.filter(x => x.t === 'ed').reduce((a, x) => a + x.beds, 0) + ' beds), ' + ['ucc', 'hub', 'care', 'gp'].map(t => p.filter(x => x.t === t).length + ' ' + t).join(', ') + '; units: ' + C.UNITS.map(k => k + ' ' + p.filter(x => x.u && x.u[k]).length).join(', ') + '; build £' + f(C.buildNet(env, p, tier).cost, 0) + 'm of £' + f(env.B.capital, 0) + 'm');
  console.log('  FINAL mean ' + f(st.mean) + '  sd ' + f(st.sd, 2) + '  worst ' + f(st.min) + '  p5 ' + f(st.p5) + '  median ' + f(st.median) + '  best ' + f(st.max) + '  | vs par ' + (st.mean - ps.mean >= 0 ? '+' : '') + f(st.mean - ps.mean));
  console.log('  parts (10-year means): deaths-avoided ' + f(parts.sDeaths, 3) + '  in-time ' + f(parts.time, 3) + '  staff ' + f(parts.sStaff, 3) + '  budget ' + f(parts.sBudget, 3) + '  value-for-money x' + f(parts.vfm, 3) + '  | avoidable deaths over 10 years ' + f(parts.deaths, 0) + '  rota failures ' + f(parts.rota, 1) + '  runs ended by the Department ' + f(100 * parts.ended, 0) + '%');
  if (lgd) { console.log('  council                               ED in time  stroke/heart/trauma in time  mean travel to ED (min)  misses a year (stroke/heart/trauma)');
    lgd.forEach(l => console.log('  ' + l.name.padEnd(38) + f(100 * l.ed).padStart(6) + '%' + f(100 * l.tc).padStart(18) + '%' + f(l.travel, 0).padStart(22) + '        ' + [l.strokeMiss, l.heartMiss, l.traumaMiss].map(v => f(v, 0)).join(' / '))); }
  out[name] = { tier, seeds: nSeeds, start, stats: st, parts, lgd, plan: plan0, scores }; }
if (args.json) fs.writeFileSync(args.json, JSON.stringify({ par: ps, parScores, out }, null, 1));

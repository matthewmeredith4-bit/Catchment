// The report's one-off experiments on the optimiser's best plan: per-council readout, event policies, and exploit tests.
//   node sim/extras.js [--tier 1] [--seeds 100]   -> docs/data/extras-tier1.json
'use strict';
const C = require('./core'), { S } = require('./strategies'), Pol = require('./policy'), fs = require('fs'), path = require('path');
const args = {}; process.argv.slice(2).forEach((a, i, v) => { if (a.startsWith('--')) args[a.slice(2)] = v[i + 1] && !v[i + 1].startsWith('--') ? v[i + 1] : true; });
const tier = +(args.tier || 1), nS = +(args.seeds || 100), seeds = Array.from({ length: nS }, (_, i) => 8000 + i), env = C.makeEnv(), P = env.P;
const opt = JSON.parse(fs.readFileSync(path.join(C.ROOT, 'docs/data/opt-tier' + tier + '.json'), 'utf8')), best = opt.best.plan, fixed = Pol.fixed({ recruitfail: 1 });
const name = t => env.towns[t].name.replace(/ \(.*/, ''), f = (v, d = 1) => v.toFixed(d), out = {};
const cp = p => p.map(s => Object.assign({}, s, s.u ? { u: Object.assign({}, s.u) } : {}));

function run(plan, o) { o = o || {}; const sc = [], parts = { sDeaths: 0, time: 0, sStaff: 0, sBudget: 0, vfm: 0, deaths: 0, gap: 0, ed: 0, tc: 0, planned: 0, st: 0, he: 0, trIn: 0, p12: 0, occ: 0 }; let lgd = null, last = null;
  (o.seeds || seeds).forEach(seed => { const r = C.runPlan(env, plan, { tier, seed, policy: o.policy || fixed, keepLgd: true, allowIllegal: true }); sc.push(r.final); last = r;
    ['sDeaths', 'time', 'sStaff', 'sBudget', 'vfm', 'deaths', 'gap'].forEach(k => { parts[k] += r.F[k]; }); ['ed', 'tc', 'planned', 'st', 'he', 'trIn', 'p12', 'occ'].forEach(k => { parts[k] += r.run.years.reduce((a, y) => a + y[k], 0) / r.run.years.length; });
    if (!lgd) lgd = r.lgd.map(l => ({ name: l.name, ed: 0, tc: 0, s: 0, travel: 0 })); r.lgd.forEach((l, i) => { ['ed', 'tc', 's', 'travel'].forEach(k => { lgd[i][k] += l[k]; }); }); });
  const n = sc.length; for (const k in parts) parts[k] /= n; lgd.forEach(l => { ['ed', 'tc', 's', 'travel'].forEach(k => { l[k] /= n; }); });
  return { stats: C.stats(sc), parts, lgd, last }; }
const line = (label, r, base) => console.log(label.padEnd(64) + f(r.stats.mean, 2).padStart(7) + (base ? ((r.stats.mean - base.stats.mean >= 0 ? ' (+' : ' (') + f(r.stats.mean - base.stats.mean, 2) + ')').padStart(10) : ''.padStart(10)) + '  deaths/10y ' + f(r.parts.deaths, 0) + '  ED ' + f(100 * r.parts.ed, 0) + '% tc ' + f(100 * r.parts.tc, 0) + '% (st ' + f(100 * r.parts.st, 0) + ' he ' + f(100 * r.parts.he, 0) + ' tr ' + f(100 * r.parts.trIn, 0) + ') planned ' + f(100 * r.parts.planned, 0) + '%  budget ' + f(r.parts.sBudget, 2) + ' vfm ' + f(r.parts.vfm, 2) + ' gap ' + f(100 * r.parts.gap, 0));
const slim = r => ({ stats: r.stats, parts: r.parts, lgd: r.lgd });

// 1 the best plan, par and the real-like rebuild, with the per-council readout
const B = run(best), realNet = () => ({ net: env.M.realNetwork(env.W, env.D).filter(s => tier === 2 || s.type !== 'hub') });
const parR = (() => { const sc = [], parts = { deaths: 0, gap: 0 }; let lgd = null; seeds.forEach(seed => { const r = C.runPlan(env, realNet(), { tier, seed, keepLgd: true }); sc.push(r.final); parts.deaths += r.F.deaths / nS; parts.gap += r.F.gap / nS;
  if (!lgd) lgd = r.lgd.map(l => ({ name: l.name, ed: 0, tc: 0, s: 0, travel: 0 })); r.lgd.forEach((l, i) => { ['ed', 'tc', 's', 'travel'].forEach(k => { lgd[i][k] += l[k] / nS; }); }); }); return { stats: C.stats(sc), parts, lgd }; })();
const RL = run(S.reallike(env, tier));
console.log('BEST PLAN tier ' + tier + ': ' + best.map(s => s.t + ' ' + name(s.town) + (s.t === 'ed' ? ' ' + s.beds + (Object.keys(s.u).length ? ' ' + Object.keys(s.u).join('+') : '') : '')).join('; '));
line('best plan (fixed event rule)', B); line('today\'s layout rebuilt (reallike)', RL, B); console.log('par (NI real hospitals, no action)'.padEnd(64) + f(parR.stats.mean, 2).padStart(7) + '  deaths/10y ' + f(parR.parts.deaths, 0) + ' gap ' + f(100 * parR.parts.gap, 0));
console.log('\ncouncil'.padEnd(40) + 'best: ED in time / specialist in time / travel min     par: ED / specialist / travel');
B.lgd.forEach((l, i) => console.log(l.name.padEnd(40) + (f(100 * l.ed, 0) + '% / ' + f(100 * l.tc, 0) + '% / ' + f(l.travel, 0)).padEnd(52) + f(100 * parR.lgd[i].ed, 0) + '% / ' + f(100 * parR.lgd[i].tc, 0) + '% / ' + f(parR.lgd[i].travel, 0)));
// occupancy of each ED in a calm week at the start
{ const s0 = C.setupScore(env, best, tier), net = C.buildNet(env, best, tier).net, r0 = C.newRun(env, tier, 1); r0.net = net; r0.dirty = true; const R = env.M.runEval(r0); out.eds = [];
  console.log('\nEDs in the best plan (calm week before Start; set-up score ' + f(s0.score) + '):'); net.filter(s => s.type === 'ed').forEach((e, i) => { const h = R.h[e.id], pl = best.filter(s => s.t === 'ed')[i]; out.eds.push({ town: name(pl.town), beds: e.beds, occ: h.occ, p12: 1 - h.inTime, att: h.att, strokes: h.strokes, stemi: h.stemi, trauma: h.trauma, consFill: h.fill, u: Object.keys(e.u) });
    console.log('  ' + name(pl.town).padEnd(28) + String(e.beds).padStart(5) + ' beds  occupancy ' + f(100 * h.occ, 0).padStart(4) + '%  over 12h ' + f(100 * (1 - h.inTime), 0).padStart(3) + '%  visits ' + f(h.att, 0).padStart(7) + '  strokes ' + f(h.strokes, 0) + ' heart ' + f(h.stemi, 0) + ' trauma ' + f(h.trauma, 0) + '  ' + Object.keys(e.u).join('+')); }); }
out.best = slim(B); out.par = parR; out.reallike = slim(RL); out.bestPlan = best.map(s => Object.assign({ name: name(s.town) }, s));

// 2 event policies on the best plan
console.log('\nEVENT POLICIES on the best plan'); const pols = { 'always the free option': C.POLICIES.first, 'always the paid option': C.POLICIES.second, 'fixed: pay retention only': fixed, 'fixed: winter beds + retention': Pol.fixed({ flu: 1, recruitfail: 1 }), 'one-year look-ahead': Pol.myopic }; out.policies = {};
for (const k in pols) { const r = run(best, { policy: pols[k] }); out.policies[k] = r.stats; line('  ' + k, r, B); }
{ const mcSeeds = seeds.slice(0, Math.min(nS, 40)), mcp = Pol.mc({ k: 4 }), r = run(best, { policy: mcp, seeds: mcSeeds }), rf = run(best, { seeds: mcSeeds }); out.policies['Monte Carlo rollout (4 rollouts an option, 40 seeds)'] = r.stats; out.policies['fixed, same 40 seeds'] = rf.stats;
  const tally = {}; mcp.log.forEach(([e, c]) => { tally[e] = tally[e] || [0, 0]; tally[e][c]++; }); out.mcChoices = tally;
  line('  Monte Carlo rollout (40 seeds)', r, rf); console.log('    choices [free, paid]: ' + JSON.stringify(tally)); }

// 3 exploit tests (each against the best plan, same seeds)
console.log('\nEXPLOIT TESTS'); out.tests = {}; const test = (k, label, plan, note) => { const r = run(plan); out.tests[k] = Object.assign(slim(r), { label, note, d: r.stats.mean - B.stats.mean, legal: !C.buildNet(env, plan, tier).errors.length }); line('  ' + label, r, B); return r; };
const eds = best.filter(s => s.t === 'ed'), tiny = eds.filter(s => s.beds <= 100), biggest = eds.slice().sort((a, b) => b.beds - a.beds)[0];
if (tiny.length) { test('noTiny', 'remove the tiny ED(s) (' + tiny.map(s => name(s.town) + ' ' + s.beds).join(', ') + ')', best.filter(s => tiny.indexOf(s) < 0), 'frees build money that is left unspent');
  test('tinyTo300', 'make the tiny ED(s) a safe 300 beds, paid for from the largest', (() => { const p = cp(best); let need = 0; p.forEach(s => { if (s.t === 'ed' && s.beds <= 100) { need += 300 - s.beds; s.beds = 300; } }); const b = p.find(s => s.t === 'ed' && s.town === biggest.town); b.beds -= need; C.UNITS.forEach(k => { if (b.u[k] && b.beds < C.unitMin(env, k)) delete b.u[k]; }); return p; })(), 'budget-neutral'); }
{ const tr = eds.find(s => s.u.trauma), far = eds.filter(s => s !== tr).sort((a, b) => env.W.sites[a.town].x - env.W.sites[b.town].x)[0]; // the westernmost other ED
  if (tr && far) test('traumaFar', 'move the trauma centre to the westernmost ED (' + name(far.town) + ', ' + far.beds + ' beds)', (() => { const p = cp(best); delete p.find(s => s.t === 'ed' && s.town === tr.town).u.trauma; p.find(s => s.t === 'ed' && s.town === far.town).u.trauma = true; return p; })(), far.beds < C.unitMin(env, 'trauma') ? 'below the minimum size, so not legal in the browser: shown only to test travel' : 'legal'); }
test('allUnits', 'put every unit at every ED its size allows', cp(best).map(s => s.t === 'ed' ? Object.assign(s, { u: Object.assign({}, s.u, s.beds >= C.unitMin(env, 'stroke') ? { stroke: true } : {}, s.beds >= C.unitMin(env, 'heart') ? { heart: true } : {}) }) : s), 'departments cost nothing to build');
test('noUcc', 'remove every urgent care unit', best.filter(s => s.t !== 'ucc'), '');
test('hold10', 'hold back 10% of the beds (money left in the capital fund, never spent)', cp(best).map(s => { if (s.t === 'ed' && s.beds >= 400) { s.beds = Math.round(s.beds * 0.9 / 25) * 25; C.UNITS.forEach(k => { if (s.u[k] && s.beds < C.unitMin(env, k)) delete s.u[k]; }); } return s; }), '');
{ const belfast = C.townByName(env, 'Belfast'); const p = cp(best), b = p.find(s => s.t === 'ed' && s.town === biggest.town); if (!p.some(s => s.t === 'ed' && s.town === belfast)) { b.town = belfast; test('toBelfast', 'move the largest hospital (' + name(biggest.town) + ') into Belfast', p, 'legal'); } }
test('cheap', 'the cheap plan greedy finds (1 ED + urgent care)', S.greedy(env, tier), 'value-for-money multiplier at its cap');
fs.writeFileSync(path.join(C.ROOT, 'docs/data/extras-tier' + tier + '.json'), JSON.stringify(out, (k, v) => (k === 'last' ? undefined : v), 1));

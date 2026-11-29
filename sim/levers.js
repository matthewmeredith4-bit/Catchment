// Marginal value of each lever: start from a plan, make one small change, and measure the change in final score and in avoidable deaths
// against the change in money (build cost + 10 years of running cost), averaged over seeds with common random numbers.
//   node sim/levers.js --plan docs/data/opt-tier1.json --tier 1 --seeds 40 [--out docs/data/levers-tier1.json]
'use strict';
const C = require('./core'), Pol = require('./policy'), fs = require('fs'), path = require('path');
const args = {}; process.argv.slice(2).forEach((a, i, v) => { if (a.startsWith('--')) args[a.slice(2)] = v[i + 1] && !v[i + 1].startsWith('--') ? v[i + 1] : true; });
const tier = +(args.tier || 1), nS = +(args.seeds || 40), seeds = Array.from({ length: nS }, (_, i) => 7000 + i), env = C.makeEnv(), P = env.P;
const base = JSON.parse(fs.readFileSync(args.plan || path.join(C.ROOT, 'docs/data/opt-tier' + tier + '.json'), 'utf8')).best.plan, pol = Pol.byName(args.policy || 'fixed:recruitfail=1');

function measure(plan, polX) { let s = 0, d = 0, money = 0, cap = 0, ok = 0; for (const seed of seeds) { const o = C.runPlan(env, plan, { tier, seed, policy: polX || pol, allowIllegal: true });
  s += o.final; d += o.F.deaths; money += o.run.years.reduce((a, y) => a + y.cost, 0); cap = o.buildCost; ok++; } return { score: s / ok, deaths: d / ok, run10: money / ok, cap, total: cap + money / ok }; }
const b = measure(base); const rows = [];
const eds = base.map((s, i) => [s, i]).filter(([s]) => s.t === 'ed');
const largest = eds.slice().sort((a, b2) => b2[0].beds - a[0].beds)[0][1], smallest = eds.slice().sort((a, b2) => a[0].beds - b2[0].beds)[0][1];
const freeTown = ty => env.towns.find(t => !base.some(s => s.t === ty && s.town === t.i) && !base.some(s => s.t === 'ed' && s.town === t.i)).i;
const edit = (fn) => { const p = base.map(s => Object.assign({}, s, s.u ? { u: Object.assign({}, s.u) } : {})); fn(p); return p; };
function lever(name, plan, note, polX) { const m = measure(plan, polX), dm = m.total - b.total;
  rows.push({ lever: name, note, dScore: m.score - b.score, dDeaths: m.deaths - b.deaths, dCap: m.cap - b.cap, dRun10: m.run10 - b.run10, dTotal: dm, scorePerM: dm ? (m.score - b.score) / dm : null, costPerDeath: (m.deaths - b.deaths) < 0 ? dm / -(m.deaths - b.deaths) : null, legal: !C.buildNet(env, plan, tier).errors.length }); }
// beds: the build budget is spent, so test both directions; +beds is shown over budget (legal only if something else is cut)
lever('+100 beds at the largest ED', edit(p => { p[largest].beds = Math.min(P.ed_beds_max, p[largest].beds + 100); }), 'over the build budget unless paid for elsewhere');
lever('-100 beds at the largest ED', edit(p => { p[largest].beds -= 100; }), '');
lever('-100 beds at the smallest ED', edit(p => { p[smallest].beds = Math.max(P.ed_beds_min, p[smallest].beds - 100); C.UNITS.forEach(k => { if (p[smallest].u[k] && p[smallest].beds < C.unitMin(env, k)) delete p[smallest].u[k]; }); }), '');
lever('close the smallest ED (refund its beds to the largest)', edit(p => { const s = p[smallest]; p.splice(smallest, 1); const li = p.indexOf(base[largest]) >= 0 ? p.indexOf(base[largest]) : p.findIndex(x => x.t === 'ed' && x.town === base[largest].town); p[li] = Object.assign({}, p[li], { beds: Math.min(P.ed_beds_max, p[li].beds + Math.floor((s.beds * P.cap_bed + P.cap_ed) / P.cap_bed / 25) * 25) }); }), 'budget-neutral');
lever('add a 150-bed ED in the largest town without one', edit(p => { p.push({ t: 'ed', town: freeTown('ed'), beds: 150, u: {} }); }), 'over the build budget unless paid for elsewhere');
lever('add an urgent care unit', edit(p => { p.push({ t: 'ucc', town: freeTown('ucc') }); }), '');
const uccs = base.filter(s => s.t === 'ucc'); if (uccs.length) lever('remove one urgent care unit', edit(p => { p.splice(p.indexOf(p.find(s => s.t === 'ucc')), 1); }), '');
C.UNITS.forEach(k => { const withU = eds.filter(([s]) => s.u[k]), without = eds.filter(([s]) => !s.u[k] && s.beds >= C.unitMin(env, k));
  if (without.length) lever('add a ' + k + ' unit (largest eligible ED without one)', edit(p => { p[without.sort((a, c) => c[0].beds - a[0].beds)[0][1]].u[k] = true; }), '');
  if (withU.length) lever('drop a ' + k + ' unit (smallest ED with one)', edit(p => { delete p[withU.sort((a, c) => a[0].beds - c[0].beds)[0][1]].u[k]; }), ''); });
if (tier === 2) { lever('add a planned care hub', edit(p => { p.push({ t: 'hub', town: freeTown('hub') }); }), ''); lever('add community care', edit(p => { p.push({ t: 'care', town: freeTown('care') }); }), ''); lever('add a GP access scheme', edit(p => { p.push({ t: 'gp', town: freeTown('gp') }); }), '');
  ['hub', 'care', 'gp'].forEach(ty => { if (base.some(s => s.t === ty)) lever('remove one ' + ty, edit(p => { p.splice(p.indexOf(p.find(s => s.t === ty)), 1); }), ''); }); }
// event choices: always take the paid option for one event
[['flu', 'open winter beds in the year-1 flu winter'], ['strike', 'settle the strike early'], ['recruitfail', 'pay the retention premium'], ['carehomes', 'raise care home fees']].forEach(([k, label]) => {
  const map = { recruitfail: 1 }; map[k] = k === 'recruitfail' ? 0 : 1; const name = k === 'recruitfail' ? 'do NOT pay the retention premium' : label;
  if (k === 'flu') { let s = 0, d = 0, money = 0; for (const seed of seeds) { const o = C.runPlan(env, base, { tier, seed, policy: Pol.fixed({ flu: 1, recruitfail: 1 }), year1Choice: true }); s += o.final; d += o.F.deaths; money += o.run.years.reduce((a, y) => a + y.cost, 0); }
    const dm = money / nS - b.run10; rows.push({ lever: label, note: 'offered from this branch on', dScore: s / nS - b.score, dDeaths: d / nS - b.deaths, dCap: 0, dRun10: dm, dTotal: dm, scorePerM: dm ? (s / nS - b.score) / dm : null, costPerDeath: (d / nS - b.deaths) < 0 ? dm / -(d / nS - b.deaths) : null, legal: true }); return; }
  lever(name, base, 'event choice', Pol.fixed(map)); });
const out = { tier, seeds: nS, base: b, rows }; fs.writeFileSync(args.out || path.join(C.ROOT, 'docs/data/levers-tier' + tier + '.json'), JSON.stringify(out, null, 1));
const f = (v, d = 2) => (v == null ? '-' : v.toFixed(d));
console.log('base plan: score ' + f(b.score) + ', avoidable deaths over 10 years ' + f(b.deaths, 0) + ', build £' + f(b.cap, 0) + 'm, running £' + f(b.run10, 0) + 'm over 10 years');
console.log('lever'.padEnd(58) + 'Δscore  Δdeaths  Δ£m(10y)  score/£100m  £m per death avoided');
rows.forEach(r => console.log(r.lever.padEnd(58) + f(r.dScore).padStart(6) + f(r.dDeaths, 0).padStart(9) + f(r.dTotal, 0).padStart(10) + (r.scorePerM == null ? '-' : f(100 * r.scorePerM, 3)).padStart(13) + (r.costPerDeath == null ? '-' : f(r.costPerDeath, 3)).padStart(12)));

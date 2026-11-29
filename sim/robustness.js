// Robustness to uncertain data: every bank figure the model reads with grade C (derived) or D (assumption) is moved by ±30%
// (one at a time), and a fixed panel of plans is re-scored: the optimiser's best plan, other top plans, the scripted strategies and par.
// Reports how much each figure moves the best plan's score, its lead over par, and whether a different plan would win.
//   node sim/robustness.js --tier 1 --seeds 6 --range 0.3 [--plans docs/data/opt-tier1.json] [--out docs/data/robust-tier1.json]
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), fs = require('fs'), path = require('path'), os = require('os');
const C = require('./core'), { S } = require('./strategies'), Pol = require('./policy');
// figures that only steer the interface, the slider or Reform mode, so moving them says nothing about a Rebuild strategy
const SKIP = new Set(['ed_beds_min', 'ed_beds_max', 'ed_beds_step', 'ed_beds_default', 'badge_year_wait', 'badge_fair_gap', 'badge_pandemic', 'ui_par_band', 'hospitals_with_acute_beds_2015_16']);

function panel(env, tier, opt) { const P = [['best', opt.best.plan]]; const seen = new Set([JSON.stringify(opt.best.plan)]);
  opt.top20.forEach((t, i) => { const k = JSON.stringify(t.plan); if (!seen.has(k) && P.length < 4) { seen.add(k); P.push(['top' + (i + 1), t.plan]); } });
  ['reallike', 'centralise', 'dispersed', 'spam20', 'uccspam', 'minimum'].concat(tier === 2 ? ['community'] : []).forEach(n => P.push([n, S[n](env, tier)]));
  P.push(['greedy', S.greedy(env, tier)]); return P; }
function scorePanel(env, plans, tier, seeds, pol) { const out = {}; plans.forEach(([n, p]) => { let s = 0; seeds.forEach(seed => { s += C.runPlan(env, p, { tier, seed, policy: pol, allowIllegal: true }).final; }); out[n] = s / seeds.length; });
  let par = 0; seeds.forEach(seed => { par += C.par(env, tier, seed); }); out.par = par / seeds.length; return out; }

if (!isMainThread) { const { jobs, plans, tier, seeds, policy } = workerData, pol = Pol.byName(policy);
  jobs.forEach(j => { const env = C.makeEnv(j.id ? { [j.id]: j.mult } : {}); parentPort.postMessage({ j, res: scorePanel(env, plans, tier, seeds, pol) }); }); parentPort.postMessage({ done: true });
} else if (require.main === module) {
  const args = {}; process.argv.slice(2).forEach((a, i, v) => { if (a.startsWith('--')) args[a.slice(2)] = v[i + 1] && !v[i + 1].startsWith('--') ? v[i + 1] : true; });
  const tier = +(args.tier || 1), nS = +(args.seeds || 6), range = +(args.range || 0.3), seeds = Array.from({ length: nS }, (_, i) => 9000 + i), policy = args.policy || 'fixed:recruitfail=1';
  const env = C.makeEnv(), opt = JSON.parse(fs.readFileSync(args.plans || path.join(C.ROOT, 'docs/data/opt-tier' + tier + '.json'), 'utf8')), plans = panel(env, tier, opt);
  // the bank rows behind the game keys the model actually read, graded C or D
  const ids = []; Object.keys(env.figs).forEach(k => { if (!env.M.used[k]) return; env.figs[k].bank_ids.forEach(id => { const r = env.bankFigs[id]; if (r && (r.grade === 'C' || r.grade === 'D') && !SKIP.has(id) && !isNaN(parseFloat(r.value)) && ids.indexOf(id) < 0) ids.push(id); }); });
  const jobs = [{ id: null, mult: 1 }]; ids.forEach(id => { jobs.push({ id, mult: 1 - range }, { id, mult: 1 + range }); });
  const nW = Math.min(os.cpus().length, 4), res = []; let done = 0; const t0 = Date.now();
  console.log(ids.length + ' C/D figures x 2 directions, ' + plans.length + ' plans + par, ' + nS + ' seeds, ' + nW + ' workers');
  for (let w = 0; w < nW; w++) { const wk = new Worker(__filename, { workerData: { jobs: jobs.filter((_, i) => i % nW === w), plans, tier, seeds, policy } });
    wk.on('message', m => { if (m.done) { if (++done === nW) finish(); return; } res.push(m); if (res.length % 40 === 0) console.log('  ' + res.length + '/' + jobs.length + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + 's)'); }); wk.on('error', e => { console.error(e); process.exit(1); }); }
  function finish() { const base = res.find(r => !r.j.id).res, names = plans.map(p => p[0]), win = r => names.reduce((a, n) => (r[n] > r[a] ? n : a), names[0]);
    const rows = ids.map(id => { const lo = res.find(r => r.j.id === id && r.j.mult < 1).res, hi = res.find(r => r.j.id === id && r.j.mult > 1).res, fr = env.bankFigs[id];
      return { id, grade: fr.grade, label: fr.label, value: fr.value, lo, hi, dBestLo: lo.best - base.best, dBestHi: hi.best - base.best, swing: Math.abs(hi.best - lo.best),
        leadSwing: Math.abs((hi.best - hi.par) - (lo.best - lo.par)), winLo: win(lo), winHi: win(hi), parSwing: Math.abs(hi.par - lo.par) }; });
    rows.sort((a, b) => b.swing + b.leadSwing - (a.swing + a.leadSwing));
    const out = { tier, range, seeds: nS, plans: plans.map(p => ({ name: p[0], plan: p[1] })), base, baseWinner: win(base), rows, seconds: (Date.now() - t0) / 1000 };
    fs.writeFileSync(args.out || path.join(C.ROOT, 'docs/data/robust-tier' + tier + '.json'), JSON.stringify(out, null, 1));
    console.log('\nbaseline: ' + names.map(n => n + ' ' + base[n].toFixed(1)).join(', ') + ', par ' + base.par.toFixed(1) + '; winner ' + win(base));
    console.log('figure (grade)'.padEnd(64) + 'best -30%/+30%   lead-over-par swing   winner -30% / +30%');
    rows.slice(0, 30).forEach(r => console.log((r.id + ' (' + r.grade + ')').padEnd(64) + (r.dBestLo.toFixed(1) + '/' + r.dBestHi.toFixed(1)).padStart(12) + r.leadSwing.toFixed(1).padStart(14) + '        ' + r.winLo + ' / ' + r.winHi));
    const changed = rows.filter(r => r.winLo !== win(base) || r.winHi !== win(base)); console.log('\nfigures that change the winning plan: ' + (changed.map(r => r.id + ' (' + (r.winLo !== win(base) ? '-: ' + r.winLo : '') + (r.winHi !== win(base) ? ' +: ' + r.winHi : '') + ')').join(', ') || 'none'));
    console.log(((Date.now() - t0) / 1000).toFixed(0) + 's'); process.exit(0); }
}
module.exports = { panel, scorePanel };

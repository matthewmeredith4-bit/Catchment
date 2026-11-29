// Headless Catchment: the same model the browser runs (src/model.js + src/figmap.js + bank/*.csv), with no rendering.
// Nothing here changes a rule or a figure. It only builds a network the way the UI does, steps the weeks, and reads the results.
//
//   const C = require('./core'); const env = C.makeEnv();          // load the bank, world and calibration once
//   const out = C.runPlan(env, plan, { tier: 1, seed: 20261128 });   // one 10-year Rebuild run
//
// A plan is a list of services: { t: 'ed'|'ucc'|'hub'|'care'|'gp', town: <index into env.towns>, beds, u: { stroke, heart, trauma } }.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const CM = require(path.join(ROOT, 'src/model.js')), CB = require(path.join(ROOT, 'src/figmap.js'));
const UNITS = ['stroke', 'heart', 'trauma'];

let RAW = null;
function rawBank() { if (!RAW) { const rd = f => CM.parseCSV(fs.readFileSync(path.join(ROOT, 'bank', f), 'utf8'));
  RAW = { figs: rd('figures.csv'), rules: rd('rules.csv'), geo: JSON.parse(fs.readFileSync(path.join(ROOT, 'src/geo.json'), 'utf8')) }; } return RAW; }

// overrides: { bankId: multiplier } (robustness runs). Values with '|' are scaled element by element.
function makeEnv(overrides) {
  const raw = rawBank(); let figs = raw.figs;
  if (overrides && Object.keys(overrides).length) { figs = Object.assign({}, raw.figs);
    for (const id in overrides) { const r = figs[id]; if (!r) throw new Error('no bank row ' + id); const m = overrides[id];
      figs[id] = Object.assign({}, r, { value: String(r.value).split('|').map(v => String(+v * m)).join('|') }); } }
  const res = CB.resolve(figs, raw.rules); if (res.missing.length) throw new Error('bank missing ' + res.missing.join(', '));
  const M = CM.makeModel(res.figs, res.rules), D = raw.geo, W = M.makeWorld(D), B = M.calibrate(W, D);
  W.sites = W.pts.filter(p => p.town); // exactly as src/ui.js: services go in the 60 largest towns
  const towns = W.sites.map((p, i) => ({ i, name: p.name, lgd: p.lgd, pop: p.pop25, x: p.x, y: p.y }));
  return { M, W, D, B, P: M.P, towns, figs: res.figs, rules: res.rules, bankFigs: figs, overrides: overrides || {} };
}

const unitMin = (env, k) => env.B.specMin[UNITS.indexOf(k) + 1];
// Turns a plan into services, checking the same limits the UI applies (towns only, one of a type per town, bed range and step,
// unit minimum sizes, Tier 1 tools, and the build budget). Returns { net, cost, errors }.
function buildNet(env, plan, tier) { const { M, P, W } = env, errors = [], net = [], seen = {};
  plan.forEach((s, i) => { const p = W.sites[s.town]; if (!p) { errors.push(i + ': no such town'); return; }
    if (tier === 1 && !(s.t === 'ed' || s.t === 'ucc')) { errors.push(i + ': ' + s.t + ' is Tier 2 only'); return; }
    const key = s.t + ':' + s.town; if (seen[key]) { errors.push(i + ': two of ' + s.t + ' in one town'); return; } seen[key] = 1;
    const o = {}; if (s.t === 'ed') { const b = s.beds == null ? P.ed_beds_default : s.beds;
      if (b < P.ed_beds_min || b > P.ed_beds_max || (b - P.ed_beds_min) % P.ed_beds_step) errors.push(i + ': beds ' + b + ' off the slider');
      o.beds = b; o.u = {}; UNITS.forEach(k => { if (s.u && s.u[k]) { if (b < unitMin(env, k)) errors.push(i + ': ' + k + ' needs ' + unitMin(env, k) + ' beds'); o.u[k] = true; } }); }
    net.push(M.svc(s.t, p.x, p.y, o)); });
  const run = { net }; const cost = M.capitalSpent(run); if (cost > env.B.capital + 1e-6) errors.push('build cost ' + cost.toFixed(0) + ' over ' + env.B.capital.toFixed(0));
  return { net, cost, errors }; }

// Event policy: (run, env, ctx) -> option index (0 = first option, the free one). Called once at the start of each year whose event has options,
// which is where the browser shows the year card (and, for year 1, the card shown when Start is first pressed).
const POLICIES = {
  first: () => 0,
  second: () => 1,
  alternate: (run) => run.year % 2, // what src/selftest.js clicks: option (years shown % 2)
};

// Runs one 10-year Rebuild. opts: tier, seed, policy (fn or name), live(run, env) called every week before the step (in-play actions),
// keepLgd (accumulate the per-council readout), year1Choice: false (skip year 1's choice, as the browser did before 29 Nov 2026).
function runPlan(env, plan, opts) { opts = opts || {}; const { M } = env, tier = opts.tier || 1, seed = opts.seed == null ? 20261127 + tier : opts.seed;
  const run = newRun(env, tier, seed); const b = Array.isArray(plan) ? buildNet(env, plan, tier) : { net: plan.net, errors: [] };
  if (b.errors.length && !opts.allowIllegal) throw new Error('illegal plan: ' + b.errors.join('; '));
  run.net = b.net; run.dirty = true; const R0 = M.runEval(run); M.start(run);
  const pol = typeof opts.policy === 'function' ? opts.policy : POLICIES[opts.policy || 'first'];
  const lg = opts.keepLgd ? env.W.lgdList.map(() => ({ ed: 0, tc: 0, s: 0, t: 0, stMiss: 0, heMiss: 0, trMiss: 0, edMiss: 0, n: 0 })) : null;
  const ask = () => { if (run.ev && run.ev.opts) { const i = pol(run, env, { seed, tier, plan }); if (i) M.chooseOption(run, i); } };
  if (opts.year1Choice !== false) ask(); // the browser offers year 1's choice when the clock first starts
  let g = 0; while (!run.done && g++ < 600) { if (opts.live) opts.live(run, env);
    const r = M.stepWeek(run);
    if (lg) run.R.lg.forEach((o, i) => { const L = lg[i]; L.n++; L.ed += o.ed; L.tc += o.tc; L.s += o.s; L.t += o.t; L.stMiss += o.stMiss / 52; L.heMiss += o.heMiss / 52; L.trMiss += o.trMiss / 52; L.edMiss += o.edMiss / 52; });
    if (r === 'year') ask(); }
  const F = M.finalScore(run);
  const out = { seed, tier, final: F.score, F, years: run.years.map(y => y.score), ended: run.ended, setup: R0.score, buildCost: b.cost || 0, run };
  if (lg) out.lgd = lg.map((L, i) => ({ name: env.W.lgdList[i].name, ed: L.ed / L.n, tc: L.tc / L.n, s: L.s / L.n, travel: L.t / L.n, strokeMiss: L.stMiss, heartMiss: L.heMiss, traumaMiss: L.trMiss, edMiss: L.edMiss }));
  return out; }

// A random-number generator whose state can be copied, so a run can be cloned mid-game (for Monte Carlo rollouts).
// It produces exactly the sequence of src/model.js's mulberry32; newRun has already drawn 8 numbers to shuffle the events.
function Rng(seed, skip) { this.a = seed | 0; for (let i = 0; i < (skip || 0); i++) this.next(); }
Rng.prototype.next = function () { let a = this.a = this.a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function newRun(env, tier, seed) { const run = env.M.newRun(env.W, tier, seed), g = new Rng(seed, env.M.EVENTS.length - 2); run.rng = g; run.rnd = () => g.next(); return run; }
// A full copy of a run in progress (services, staff, money, years so far, the random state). The copy re-derives who goes where on its next week.
function cloneRun(run) { const c = Object.assign({}, run); c.net = run.net.map(s => Object.assign({}, s, { u: Object.assign({}, s.u) }));
  c.years = run.years.slice(); c.acc = run.acc && Object.assign({}, run.acc); c.log = run.log.slice(); c.events = run.events.slice();
  c.A = null; c.R = null; c.dirty = true; c.flash = null; c.opened = null; const g = new Rng(0); g.a = run.rng.a; c.rng = g; c.rnd = () => g.next(); return c; }

// The setup-screen score (one calm week, what the in-game preview shows). Cheap: one assign + one evaluate.
function setupScore(env, plan, tier) { const b = buildNet(env, plan, tier || 1); if (b.errors.length) return { score: -1, errors: b.errors };
  const run = env.M.newRun(env.W, tier || 1, 1); run.net = b.net; run.dirty = true; const R = env.M.runEval(run); return { score: R.score, R, cost: b.cost }; }

// Par: NI's real hospitals with no player action (what the game shows as the target)
function par(env, tier, seed) { return env.M.parRun(env.W, env.D, tier, seed).final; }

// The real network as a plan in town terms, nearest town for each real site (for reference strategies)
function nearestTown(env, lon, lat) { const x = env.W.px(lon), y = env.W.py(lat); let b = 0, bd = 1e9; env.W.sites.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; b = i; } }); return b; }
function townByName(env, name) { const i = env.W.sites.findIndex(p => p.name.toLowerCase().startsWith(name.toLowerCase())); if (i < 0) throw new Error('no town ' + name); return i; }

function stats(xs) { const n = xs.length, m = xs.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) * (b - m), 0) / Math.max(1, n - 1));
  const s = xs.slice().sort((a, b) => a - b), q = p => s[Math.min(n - 1, Math.max(0, Math.round(p * (n - 1))))];
  return { n, mean: m, sd, min: s[0], p5: q(0.05), median: q(0.5), p95: q(0.95), max: s[n - 1] }; }
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

module.exports = { newRun, cloneRun, Rng, makeEnv, buildNet, runPlan, setupScore, par, nearestTown, townByName, stats, mulberry, POLICIES, UNITS, unitMin, ROOT };

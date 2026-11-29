// Scripted Rebuild strategies (bots). Each returns a plan (see sim/core.js) for a tier; random ones take a seeded rng.
// Every plan is legal in the browser: towns only, one of a type per town, slider steps, unit minimum sizes, within the build budget.
'use strict';
const C = require('./core');

// Spread the build budget left after fixed items across EDs as beds, by weight (default: the population nearest each ED).
function sizeBeds(env, edTowns, fixedCap, weights, frac) { const P = env.P, n = edTowns.length; if (!n) return [];
  weights = weights || catchmentPop(env, edTowns); const wsum = weights.reduce((a, b) => a + b, 0);
  let avail = (env.B.capital * (frac == null ? 1 : frac)) - fixedCap - n * P.cap_ed;
  const beds = weights.map(w => Math.max(P.ed_beds_min, Math.min(P.ed_beds_max, Math.floor(avail * w / wsum / P.cap_bed / P.ed_beds_step) * P.ed_beds_step)));
  let left = avail - beds.reduce((a, b) => a + b, 0) * P.cap_bed, order = weights.map((w, i) => i).sort((a, b) => weights[b] - weights[a]), guard = 0;
  while (left >= P.ed_beds_step * P.cap_bed - 1e-9 && guard++ < 1000) { let moved = false; for (const i of order) if (beds[i] < P.ed_beds_max && left >= P.ed_beds_step * P.cap_bed - 1e-9) { beds[i] += P.ed_beds_step; left -= P.ed_beds_step * P.cap_bed; moved = true; } if (!moved) break; }
  while (left < -1e-9) { const i = beds.indexOf(Math.max.apply(null, beds)); if (beds[i] <= P.ed_beds_min) break; beds[i] -= P.ed_beds_step; left += P.ed_beds_step * P.cap_bed; }
  return beds; }
function catchmentPop(env, towns) { const W = env.W, w = towns.map(() => 0); W.pts.forEach(p => { let b = 0, bd = 1e9; towns.forEach((t, i) => { const s = W.sites[t], d = Math.hypot(p.x - s.x, p.y - s.y); if (d < bd) { bd = d; b = i; } }); w[b] += p.pop25; }); return w; }
// every unit the size allows; trauma only where asked (one major trauma centre is the evidence-backed pattern)
function unitsFor(env, beds, o) { o = o || {}; const u = {}; if (o.stroke !== false && beds >= C.unitMin(env, 'stroke')) u.stroke = true; if (o.heart !== false && beds >= C.unitMin(env, 'heart')) u.heart = true; if (o.trauma && beds >= C.unitMin(env, 'trauma')) u.trauma = true; return u; }
function edPlan(env, towns, fixedCap, opt) { opt = opt || {}; const beds = opt.beds || sizeBeds(env, towns, fixedCap, opt.weights, opt.frac);
  return towns.map((t, i) => ({ t: 'ed', town: t, beds: beds[i], u: opt.units ? opt.units(i, beds[i]) : unitsFor(env, beds[i], { trauma: i === 0 }) })); }
const T = (env, names) => names.map(n => C.townByName(env, n));
const CORE9 = ['Belfast', 'Derry', 'Craigavon', 'Antrim', 'Bangor', 'Newry', 'Coleraine', 'Omagh', 'Enniskillen'];

const S = {
  nothing: () => [],
  minimum: env => [{ t: 'ed', town: C.townByName(env, 'Belfast'), beds: env.P.ed_beds_min, u: {} }],
  // as many smallest hospitals as the build budget allows, in the largest towns
  spam: env => { const P = env.P, n = Math.min(env.towns.length, Math.floor(env.B.capital / (P.cap_ed + P.ed_beds_min * P.cap_bed))); return env.towns.slice(0, n).map(t => ({ t: 'ed', town: t.i, beds: P.ed_beds_min, u: {} })); },
  // a mid-size variant: 20 hospitals of equal size in the largest towns, stroke units where big enough
  spam20: env => { const towns = env.towns.slice(0, 20).map(t => t.i); return edPlan(env, towns, 0, { weights: towns.map(() => 1), units: (i, b) => unitsFor(env, b, { heart: false }) }); },
  // a few large hubs with every specialist department, urgent care units in the next largest towns as the access layer
  centralise: (env, tier) => { const hubs = T(env, ['Belfast', 'Derry', 'Craigavon', 'Antrim']), ucc = T(env, ['Newry', 'Coleraine', 'Omagh', 'Enniskillen', 'Ballymena', 'Bangor', 'Dungannon', 'Downpatrick', 'Magherafelt', 'Strabane']);
    const extra = tier === 2 ? T(env, ['Lisburn', 'Ballymena', 'Omagh']).map(t => ({ t: 'hub', town: t })) : [];
    const fixedCap = ucc.length * env.P.cap_ucc + extra.length * env.P.cap_hub;
    return edPlan(env, hubs, fixedCap).concat(ucc.map(t => ({ t: 'ucc', town: t })), extra); },
  // many mid-size local hospitals, each offering every department its size allows, all the same size
  dispersed: env => { const P = env.P, need = C.unitMin(env, 'heart'), n = Math.floor(env.B.capital / (P.cap_ed + need * P.cap_bed)), towns = T(env, CORE9.concat(['Ballymena', 'Dungannon', 'Downpatrick'])).slice(0, n);
    return edPlan(env, towns, 0, { weights: towns.map(() => 1), units: (i, b) => unitsFor(env, b, {}) }); },
  // primary and community first (Tier 2): fewer hospital beds, money moved to community care, GP access, urgent care and hubs
  community: (env, tier) => { if (tier !== 2) return S.centralise(env, 1);
    const eds = T(env, ['Belfast', 'Derry', 'Craigavon', 'Antrim', 'Newry', 'Enniskillen']), care = T(env, ['Belfast', 'Derry', 'Craigavon', 'Antrim', 'Newry', 'Enniskillen', 'Coleraine', 'Omagh', 'Bangor', 'Lisburn']);
    const gp = env.towns.slice(0, 20).map(t => t.i), ucc = T(env, ['Coleraine', 'Omagh', 'Ballymena', 'Bangor', 'Dungannon', 'Downpatrick']), hubs = T(env, ['Lisburn', 'Ballymena']);
    const fixedCap = ucc.length * env.P.cap_ucc + hubs.length * env.P.cap_hub;
    return edPlan(env, eds, fixedCap, { frac: 0.85 }).concat(ucc.map(t => ({ t: 'ucc', town: t })), hubs.map(t => ({ t: 'hub', town: t })), care.map(t => ({ t: 'care', town: t })), gp.map(t => ({ t: 'gp', town: t }))); },
  // urgent care spam: the centralised hospitals plus an urgent care unit in every other town
  uccspam: (env, tier) => { const base = S.centralise(env, tier).filter(s => s.t !== 'ucc'), used = new Set(base.filter(s => s.t === 'ed').map(s => s.town));
    const ucc = env.towns.filter(t => !used.has(t.i)).map(t => t.i), eds = base.filter(s => s.t === 'ed').map(s => s.town);
    const fixedCap = ucc.length * env.P.cap_ucc + base.filter(s => s.t === 'hub').length * env.P.cap_hub;
    return edPlan(env, eds, fixedCap).concat(ucc.map(t => ({ t: 'ucc', town: t })), base.filter(s => s.t === 'hub')); },
  // a copy of today's real layout in town terms (nearest town to each real Type 1 site, today's units), beds rescaled to the budget
  reallike: (env, tier) => { const sites = env.D.sites.filter(r => r[9] === 'Type 1'), seen = new Set(), eds = [], u = [];
    sites.forEach(r => { const t = C.nearestTown(env, r[4], r[5]); if (seen.has(t)) return; seen.add(t); eds.push([t, r[7], { stroke: r[14] === true, heart: r[17] === true, trauma: r[19] === 'MTC' }]); });
    const ucc = []; env.D.sites.filter(r => r[9] === 'Type 3').forEach(r => { const t = C.nearestTown(env, r[4], r[5]); if (!seen.has(t) && ucc.indexOf(t) < 0) ucc.push(t); });
    const hubs = tier === 2 ? [] : [];
    const beds = sizeBeds(env, eds.map(e => e[0]), ucc.length * env.P.cap_ucc, eds.map(e => e[1]));
    return eds.map((e, i) => ({ t: 'ed', town: e[0], beds: beds[i], u: Object.fromEntries(Object.entries(e[2]).filter(([k, v]) => v && beds[i] >= C.unitMin(env, k))) })).concat(ucc.map(t => ({ t: 'ucc', town: t })), hubs); },
  // random legal plan
  random: (env, tier, rng) => { const P = env.P, plan = [], used = {}; let cap = env.B.capital; const pick = () => Math.floor(rng() * env.towns.length);
    const nEd = 1 + Math.floor(rng() * 15); for (let i = 0; i < nEd; i++) { const t = pick(); if (used['ed' + t]) continue; const maxB = Math.min(P.ed_beds_max, Math.floor((cap - P.cap_ed) / P.cap_bed / P.ed_beds_step) * P.ed_beds_step); if (maxB < P.ed_beds_min) break;
      const b = P.ed_beds_min + P.ed_beds_step * Math.floor(rng() * ((Math.min(maxB, 900) - P.ed_beds_min) / P.ed_beds_step + 1)); const u = {}; C.UNITS.forEach(k => { if (b >= C.unitMin(env, k) && rng() < 0.5) u[k] = true; });
      used['ed' + t] = 1; cap -= P.cap_ed + b * P.cap_bed; plan.push({ t: 'ed', town: t, beds: b, u }); }
    const types = tier === 2 ? ['ucc', 'hub', 'care', 'gp'] : ['ucc']; const nO = Math.floor(rng() * 15);
    for (let i = 0; i < nO; i++) { const ty = types[Math.floor(rng() * types.length)], t = pick(), c = ty === 'ucc' ? P.cap_ucc : ty === 'hub' ? P.cap_hub : 0; if (used[ty + t] || c > cap) continue; used[ty + t] = 1; cap -= c; plan.push({ t: ty, town: t }); }
    if (!plan.some(s => s.t === 'ed')) plan.push({ t: 'ed', town: 0, beds: P.ed_beds_default, u: {} }); return plan; },
  // greedy: from nothing, repeatedly take the single change with the best gain in the set-up score (the in-game preview), until none helps
  greedy: (env, tier) => greedyPlan(env, tier),
};
const CANDIDATE_TOWNS = 30;
function greedyPlan(env, tier) { const P = env.P; let plan = [], cur = 0; const towns = env.towns.slice(0, CANDIDATE_TOWNS).map(t => t.i);
  const spent = p => C.buildNet(env, p, tier).cost, score = p => { const s = C.setupScore(env, p, tier); return s.errors ? -1 : s.score; };
  for (let step = 0; step < 80; step++) { const cands = [], left = env.B.capital - spent(plan);
    towns.forEach(t => { if (!plan.some(s => s.t === 'ed' && s.town === t) && P.cap_ed + P.ed_beds_default * P.cap_bed <= left) cands.push(plan.concat([{ t: 'ed', town: t, beds: P.ed_beds_default, u: {} }]));
      (tier === 2 ? ['ucc', 'hub', 'care', 'gp'] : ['ucc']).forEach(ty => { const c = ty === 'ucc' ? P.cap_ucc : ty === 'hub' ? P.cap_hub : 0; if (!plan.some(s => s.t === ty && s.town === t) && c <= left) cands.push(plan.concat([{ t: ty, town: t }])); }); });
    plan.forEach((s, i) => { if (s.t !== 'ed') { cands.push(plan.filter((x, j) => j !== i)); return; }
      [100, -100].forEach(d => { const b = s.beds + d; if (b >= P.ed_beds_min && b <= P.ed_beds_max && (d < 0 || d * P.cap_bed <= left)) cands.push(plan.map((x, j) => j === i ? Object.assign({}, x, { beds: b, u: Object.fromEntries(Object.entries(x.u).filter(([k]) => b >= C.unitMin(env, k))) }) : x)); });
      C.UNITS.forEach(k => { if (!s.u[k] && s.beds >= C.unitMin(env, k)) cands.push(plan.map((x, j) => j === i ? Object.assign({}, x, { u: Object.assign({}, x.u, { [k]: true }) }) : x)); if (s.u[k]) cands.push(plan.map((x, j) => j === i ? Object.assign({}, x, { u: Object.fromEntries(Object.entries(x.u).filter(([kk]) => kk !== k)) }) : x)); }); });
    let best = null, bs = cur; cands.forEach(c => { const v = score(c); if (v > bs + 1e-6) { bs = v; best = c; } }); if (!best) break; plan = best; cur = bs; }
  return plan; }

module.exports = { S, sizeBeds, catchmentPop, unitsFor, edPlan, greedyPlan, CORE9 };

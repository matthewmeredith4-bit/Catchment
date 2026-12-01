// Builds v1/systems/ni_today.json: NI's real network, as the engine's parts, for the four grades to be measured against.
// Run: node v1/tools/make_par.js   (after make_map.js). Sizes come from the bank and from the real sites in v1/geo.json.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine');
const p = f => path.join(__dirname, f), geo = JSON.parse(fs.readFileSync(p('../geo.json'), 'utf8'));
const D = C.loadData(C.parseCSV(fs.readFileSync(p('../../bank/figures.csv'), 'utf8')), JSON.parse(fs.readFileSync(p('../map.json'), 'utf8')));
D.par = { nodes: [] }; // nothing to compare with yet
const share = (total, weights) => { // split a whole number by weights, largest remainder
  const sum = weights.reduce((a, b) => a + b, 0), raw = weights.map(w => sum ? total * w / sum : 0), out = raw.map(Math.floor); let left = total - out.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r - out[i], i]).sort((a, b) => b[0] - a[0]).forEach(x => { if (left-- > 0) out[x[1]]++; }); return out; };
// each real site -> the nearest allowed site (two Belfast sites share one)
const at = {}; const MATERNITY = ['rvh', 'craigavon', 'daisyhill', 'ulster', 'antrim', 'swah', 'altnagelvin']; // the seven obstetric units (AIMS Journal, July 2023)
geo.sites.forEach(s => { let best = null, bd = 1e9; D.map.sites.forEach(a => { const d = C.km(a.lon, a.lat, s[4], s[5]); if (d < bd) { bd = d; best = a; } });
  const h = at[best.id] = at[best.id] || { site: best.id, beds: 0, att: 0, mat: 0 }; h.beds += s[6] || 0; if (s[9] === 'Type 1') h.att += s[10] || 0; if (MATERNITY.includes(s[0])) h.mat += s[6]; });
const H = Object.values(at).filter(h => h.beds > 0);
const ni = D.bands('pop_bands'), pop = ni.reduce((a, b) => a + b, 0), visits = D.bands('rate_ed').reduce((a, r, i) => a + r * ni[i] / 1000, 0);
const icu = share(D.n('par_icu_beds'), H.map(h => h.att ? h.beds : 0));
const matTotal = Math.round(D.n('rate_births') * pop / 1000 * D.n('los_maternity') / 365 / D.n('par_maternity_occupancy')), mat = share(matTotal, H.map(h => h.mat));
// General beds: shared by each site's published average available acute beds (bank v1_hosp_* rows); sites with no
// such row (Musgrave Park, Ards, Lurgan) by their beds in the geometry pack, scaled to the same basis.
const acute = H.map(h => { const hs = C.SITE_HOSPITALS[h.site]; return hs ? hs.reduce((a, x) => a + D.row('v1_hosp_' + x + '_acute_beds_available'), 0) : null; });
const k = acute.reduce((a, v, i) => a + (v === null ? 0 : v), 0) / H.reduce((a, h, i) => a + (acute[i] === null ? 0 : h.beds), 0);
const general = share(D.n('par_acute_beds') - D.n('par_icu_beds') - matTotal, H.map((h, i) => acute[i] === null ? h.beds * k : acute[i]));
// A&E spaces are not published. First guess: split by real attendances. Then size each department for the visits the
// engine's choice rule actually sends it, so NI today is not short of A&E space just because Belfast is one zone on the map.
let ed = share(Math.round(visits / D.n('ed_visits_per_space_plan')), H.map(h => h.att));
for (let pass = 0; pass < 2; pass++) { const probe = { nodes: H.map((h, i) => ({ type: 'hospital', site: h.site, wards: { ed: ed[i], general: general[i], icu: icu[i], maternity: mat[i] } })) }, sim = C.simulate(probe, D, { days: 1, keep: () => false }).sim, got = {};
  sim.zones.forEach((z, zi) => sim.shares('ed', zi).forEach(x => { got[x.node.id] = (got[x.node.id] || 0) + z.pop * x.w; }));
  ed = share(Math.round(visits / D.n('ed_visits_per_space_plan')), H.map(h => got[h.site] || 0)); }
// Theatres: NI's derived total (bank v1_par_theatres) shared by each hospital's real work: elective inpatients for planned
// theatre cases and non-elective inpatients for emergency surgery (bank v1_hosp_* rows); sites with no rows at the NI average per bed.
const prof = H.map(h => C.realProfile(D, C.SITE_HOSPITALS[h.site])), elAll = prof.reduce((a, p) => a + (p ? p.inpat - p.nonel : 0), 0), neAll = prof.reduce((a, p) => a + (p ? p.nonel : 0), 0);
const elCases = D.n('theatre_cases_elective'), emCases = D.n('theatre_cases_ni') - elCases, bedsWith = H.reduce((a, h, i) => a + (prof[i] ? h.beds : 0), 0);
const thW = H.map((h, i) => prof[i] ? (prof[i].inpat - prof[i].nonel) / elAll * elCases + prof[i].nonel / neAll * emCases : h.beds / bedsWith * (elCases + emCases));
const theatres = share(D.n('par_theatres'), thW);
// Ring-fenced planned-surgery beds: part of each A&E hospital's existing beds (not extra ones), shared like its theatres.
// The NI total is fitted (bank v1_par_surgical_beds); hospitals with no A&E need none, since no emergency can take their beds.
const surgical = share(D.n('par_surgical_beds'), H.map((h, i) => ed[i] > 0 ? thW[i] : 0)).map((v, i) => Math.min(v, general[i]));
// real: the real hospitals each one stands for (their admission rate, stay and planned work come from the bank);
// feeds: step-down units with no A&E whose medical admissions start at this hospital's A&E
const nodes = H.map((h, i) => { const real = C.SITE_HOSPITALS[h.site], feeds = real ? [].concat.apply([], real.map(r => C.STEP_DOWN[r] || [])) : [];
  return Object.assign({ type: 'hospital', site: h.site, wards: { ed: ed[i], general: general[i] - surgical[i], icu: icu[i], maternity: mat[i], surgical: surgical[i], theatres: theatres[i] } }, real ? { real } : {}, feeds.length ? { feeds } : {}); });
// ambulances: one divisor-method share-out of the crewed fleet across zones by population; zones that get none have no station
const Z = D.map.zones, veh = Z.map(() => 0); for (let k = 0; k < D.n('par_ambulances'); k++) { let b = 0, bv = -1; Z.forEach((z, i) => { const v = z.pop / (2 * veh[i] + 1); if (v > bv) { bv = v; b = i; } }); veh[b]++; }
Z.forEach((z, i) => { if (veh[i]) nodes.push({ type: 'ambulance_station', zone: z.id, vehicles: veh[i] }); });
// GPs: today's headcount shared between zones by population (decimals allowed: these are averages, not people)
const zp = Z.reduce((a, z) => a + z.pop, 0); Z.forEach(z => nodes.push({ type: 'gp_practice', zone: z.id, gps: +(D.n('par_gps') * z.pop / zp).toFixed(3) }));
// mental health crisis teams: today's (estimated) number shared between zones by population; Pharmacy First is on in NI today
Z.forEach(z => nodes.push({ type: 'mh_team', zone: z.id, teams: +(D.n('par_mh_teams') * z.pop / zp).toFixed(4) }));
// social care: today's trust-funded care home places and home care clients (the bank's rows, via C.careToday)
const spec = { name: 'Northern Ireland today', policies: { pharmacy_first: true }, social_care: C.careToday(D), note: 'Generated by v1/tools/make_par.js from the bank and the real hospital sites. Do not edit by hand.', seed: 1, nodes };
fs.writeFileSync(p('../systems/ni_today.json'), JSON.stringify(spec, null, 1));
console.log(nodes.filter(n => n.type === 'hospital').map(n => n.site + ' ' + JSON.stringify(n.wards)).join('\n'));
console.log('stations', nodes.filter(n => n.type === 'ambulance_station').length, 'A&E spaces', ed.reduce((a, b) => a + b, 0), 'maternity beds', matTotal);

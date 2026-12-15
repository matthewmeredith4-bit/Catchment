// COVID-19 measures game (brief 3 Dec 2026, A6), Beta. Northern Ireland's hospitals are fixed as they were in 2020; the player
// chooses the measures instead. The model starts from the real weekly COVID-19 admissions (DoH dashboard) and asks how they
// would have changed under different measures:
//  - each measure reduces R by a published share (Brauner et al. 2021, Haug et al. 2020, Leech et al. 2021, Wymant et al. 2021,
//    Russell et al. 2021; every figure in bank/ with its range and grade);
//  - on each day, the ratio of the player's R to the real R is (1 - player's reduction) / (1 - real reduction). Infections grow
//    by ln(ratio) / generation time a day, reaching admissions a lag later; the change fades with a half-life (a new wave has
//    new seeds) and is capped at a ratio either way (the model has no immunity or behaviour change; grade D, speculative);
//  - vaccines cut admissions by their effectiveness against hospitalisation times the share of adults covered;
//  - planned surgery, extra intensive care and a field hospital change the hospital side, run through the engine.
// Costs: missed planned care and A&E waits over 12 hours for everyone else (engine), suspected-cancer referrals, school days lost and the economic cost of lockdown weeks.
// COVID-19 deaths are not modelled or counted (golden rule 4). Care homes and shielding are listed but not modelled: no
// published figure says how much each changed hospital admissions. Keeping planned surgery going is left out too: its cost (staff
// moved to intensive care, infection risk) is not in the engine, so it would look free.
(function (C) {
'use strict';
const DAY = 86400000, clone = o => JSON.parse(JSON.stringify(o));
const M = C.CovidMeasures = {};
M.MEASURES = [
  { id: 'lockdown', name: 'Lockdowns: how strict', keys: ['cv_npi_gath10', 'cv_npi_mostbiz', 'cv_npi_somebiz', 'cv_npi_stayhome', 'cv_lockdown_cost_week', 'cv_light_cost_share'],
    options: [['real', 'As happened: strict in spring 2020 and winter 2020/21, lighter in the autumn'], ['strict', 'Strict every time (stay at home, most businesses closed)'], ['light', 'Lighter every time (small gatherings only, some businesses closed)'], ['none', 'No lockdowns'], ['always', 'Lock down strictly from March 2020 to the end']] },
  { id: 'timing', name: 'Lockdowns: when they start', keys: ['cv_timing_step_days', 'cv_generation_days', 'cv_lag_days'], options: [['-1', 'A week earlier'], ['0', 'As happened'], ['1', 'A week later'], ['2', 'Two weeks later']] },
  { id: 'schools', name: 'Schools', keys: ['cv_npi_schools', 'cv_school_days_lost', 'cv_pupils_school'], options: [['real', 'As happened: closed March to June 2020, two weeks in October 2020, January to March 2021'], ['open', 'Kept open'], ['every', 'Closed for every lockdown']] },
  { id: 'masks', name: 'Face coverings', keys: ['cv_mask_mandate_effect'], refs: ['v1_cv_mask_mandate'], options: [['real', 'As happened: required from July 2020'], ['early', 'Required from the first lockdown (March 2020)'], ['none', 'Never required']] },
  { id: 'trace', name: 'Test and trace', keys: ['cv_app_uptake', 'cv_app_extra_uptake'], refs: ['v1_cv_haug_tracing'], options: [['real', 'As happened'], ['strong', 'Stronger: more people use the contact-tracing app']] },
  { id: 'border', name: 'Border controls', keys: ['cv_border_effect', 'cv_border_crossings', 'cv_border_commuters'], refs: ['v1_cv_cta'], options: [['real', 'As happened'], ['restrict', 'Restrict arrivals by sea and air (the land border stays open)']] },
  { id: 'icu', name: 'Extra intensive care and a field hospital', keys: ['covid_icu_beds_peak', 'cv_icu_surge_w1', 'cv_nightingale_beds'], options: [['real', 'As happened: intensive care grew to the most beds NI had open on one day'], ['surge', 'Surge intensive care to the full first-wave plan'], ['field', 'Surge intensive care to the full plan and open a field hospital']] },
  { id: 'planned', name: 'Planned surgery', keys: ['covid_planned_change', 'cv_adm_fall_2021'], options: [['real', 'As happened: cut sharply in the first pandemic year'], ['longer', 'Cut for two years instead of one']] },
  { id: 'vaccine', name: 'Vaccine roll-out', keys: ['cv_vax_first_date', 'cv_vax_first_800k', 'cv_vax_two_70pct', 'cv_ve_hosp_pfizer2', 'cv_ve_hosp_az2', 'cv_vax_shift_days'], options: [['real', 'As happened (first dose 8 December 2020)'], ['faster', 'Four weeks faster (a what-if: supply set the real pace)'], ['slower', 'Four weeks slower']] }
];
M.NOT_MODELLED = [
  { id: 'carehomes', name: 'Care homes', keys: [], why: 'Care homes were hit hard by the pandemic, but no published figure says how much protecting them changed hospital admissions, so the game cannot model it.' },
  { id: 'kept', name: 'Keeping planned surgery going', keys: ['cv_adm_fall_2021'], why: 'In 2020 planned work stopped partly because theatre and recovery staff were moved to intensive care, and to cut the risk of infection in hospital. The game models neither, so keeping planned surgery going would look free when it was not. It is left out.' },
  { id: 'shielding', name: 'Shielding', keys: ['cv_shield_n'], why: 'About 80,000 people were advised to shield. No published figure gives the effect of shielding on admissions, so the game cannot model it.' }
];
M.REAL = () => { const c = {}; M.MEASURES.forEach(m => { c[m.id] = m.options[m.id === 'timing' ? 1 : 0][0]; }); return c; };
// dates in the bank are ISO strings; the model counts days from the first week of the real data
const date = (D, key) => Date.parse(D.figures[C.FIGMAP[key]].value + 'T00:00:00Z');
const rel = (D, key) => Math.round((date(D, key) - date(D, 'cv_replay_week1')) / DAY);
const pct = (D, key, band) => D.n(band === 'mid' ? key : key + '_' + band) / 100;
const combine = rs => 1 - rs.reduce((a, r) => a * (1 - r), 1);
function setting(D, c, band) { // everything the day loop needs, for one set of choices
  const W = D.n('covid_weeks'), T = W * 7, b = band || 'mid', step = D.n('cv_timing_step_days') * +(c.timing || 0);
  const strict = combine([pct(D, 'cv_npi_gath10', b), pct(D, 'cv_npi_mostbiz', b), pct(D, 'cv_npi_stayhome', b)]), light = combine([pct(D, 'cv_npi_gath10', b), pct(D, 'cv_npi_somebiz', b)]);
  const realWin = [[rel(D, 'cv_tl_stayhome1'), rel(D, 'cv_tl_lock1_end'), 2], [rel(D, 'cv_tl_circuit_start'), rel(D, 'cv_tl_circuit_end'), 1], [rel(D, 'cv_tl_break2_start'), rel(D, 'cv_tl_break2_end'), 1], [rel(D, 'cv_tl_xmas'), rel(D, 'cv_tl_lock3_end'), 2]];
  const lk = c.lockdown, win = lk === 'none' ? [] : lk === 'always' ? [[rel(D, 'cv_tl_stayhome1') + step, T, 2]] : realWin.map(w => [Math.min(w[0] + step, w[1] - 1), w[1], lk === 'strict' ? 2 : lk === 'light' ? 1 : w[2]]);
  const realSch = [[rel(D, 'cv_tl_schools1'), rel(D, 'cv_tl_schools1_end')], [rel(D, 'cv_tl_circuit'), rel(D, 'cv_tl_schools_oct_end')], [rel(D, 'cv_tl_schools2'), rel(D, 'cv_tl_schools2_end')]];
  const sch = c.schools === 'open' ? [] : c.schools === 'every' ? win.map(w => [w[0], w[1]]) : realSch;
  const maskFrom = c.masks === 'none' ? Infinity : c.masks === 'early' ? rel(D, 'cv_tl_stayhome1') : rel(D, 'cv_tl_masks');
  const trace = c.trace === 'strong' ? D.n('cv_app_uptake' + (b === 'mid' ? '_low' : '_' + b)) / 100 * D.n('cv_app_extra_uptake') : 0; // the low end is the central value: speculative, kept modest
  const border = c.border === 'restrict' ? pct(D, 'cv_border_effect', b) : 0, borderFrom = rel(D, 'cv_tl_stayhome1');
  const vshift = c.vaccine === 'faster' ? -D.n('cv_vax_shift_days') : c.vaccine === 'slower' ? D.n('cv_vax_shift_days') : 0;
  return { W, T, strict, light, win, sch, maskFrom, trace, traceFrom: rel(D, 'cv_tl_app'), border, borderFrom, vshift, school: pct(D, 'cv_npi_schools', b), mask: pct(D, 'cv_mask_mandate_effect', b) };
}
const inWin = (ws, t) => ws.find(w => t >= w[0] && t < w[1]);
function summer(D, t) { const m = new Date(date(D, 'cv_replay_week1') + t * DAY).getUTCMonth() + 1; return m >= D.n('cv_summer_from_month') && m <= D.n('cv_summer_to_month'); }
const weekday = (D, t) => { const w = new Date(date(D, 'cv_replay_week1') + t * DAY).getUTCDay(); return w > 0 && w < 6; };
function reduction(D, s, t) { const lw = inWin(s.win, t), rs = [];
  if (lw) rs.push(lw[2] === 2 ? s.strict : s.light);
  if (inWin(s.sch, t) || summer(D, t)) rs.push(s.school); // in the summer holidays schools are shut either way
  if (t >= s.maskFrom) rs.push(s.mask); if (s.trace && t >= s.traceFrom) rs.push(s.trace); if (s.border && t >= s.borderFrom) rs.push(s.border);
  return combine(rs); }
// share of adults protected against hospital admission, from the real roll-out milestones (piecewise straight lines)
function coverage(D, t) { const adults = D.map.zones.reduce((a, z) => a + z.pop, 0) * D.n('cv_vax_adult_share');
  const pts = [[rel(D, 'cv_vax_first_date'), 0], [rel(D, 'cv_vax_800k_date'), Math.min(1, D.n('cv_vax_first_800k') / adults)], [rel(D, 'cv_vax_70pct_date'), D.n('cv_vax_two_70pct') / 100], [rel(D, 'cv_vax_90pct_date'), D.n('cv_vax_adults_90pct') / 100]];
  if (t <= pts[0][0]) return 0; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); return pts[pts.length - 1][1]; }
// share of people already infected in the real pandemic, from NI's three seroprevalence rounds (straight lines between
// them, from zero at the start, and held level after the last round: there is no later NI figure for infection alone)
function infected(D, t) { const pts = [[0, 0], [rel(D, 'cv_seroprev_1_date'), D.n('cv_seroprev_1') / 100], [rel(D, 'cv_seroprev_2_date'), D.n('cv_seroprev_2') / 100], [rel(D, 'cv_seroprev_3_date'), D.n('cv_seroprev_3') / 100]];
  if (t <= 0) return 0; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); return pts[pts.length - 1][1]; }
// qualitative bank rows (no number) shown beside a measure's sources: each measure's refs list holds their ids
// The projection: weekly admissions under the player's measures, against the real ones
// Immunity (5 Dec 2026): if the player's measures mean fewer or more people were infected than really were, fewer or more
// are immune later. The share infected follows the real one, scaled by the player's infections so far against the real
// ones; an earlier infection protects by cv_reinfection_protection. opts.noImmunity switches the term off (for the check).
M.project = function (D, c, band, opts) {
  const s = setting(D, c, band), r = setting(D, M.REAL(), band), Tg = D.n('cv_generation_days'), lag = Math.round(D.n('cv_lag_days')), decay = Math.pow(0.5, 1 / (D.n('cv_effect_halflife_weeks') * 7)), cap = Math.log(D.n('cv_max_ratio'));
  const ve = (D.n('cv_ve_hosp_pfizer2') + D.n('cv_ve_hosp_az2')) / 200;
  const ids = Object.keys(D.figures).filter(id => /^v1_covid_adm_week_/.test(id)).sort().slice(0, s.W), real = ids.map(id => D.row(id));
  const delta = []; for (let t = 0; t < s.T; t++) delta.push(Math.log((1 - reduction(D, s, t)) / (1 - reduction(D, r, t))) / Tg);
  const prot = opts && opts.noImmunity ? 0 : D.n('cv_reinfection_protection') / 100; let lm = 0, cumYou = 0, cumReal = 0; const mult = [], adm = [];
  for (let w = 0; w < s.W; w++) { let sum = 0; for (let k = 0; k < 7; k++) { const t = w * 7 + k, iReal = infected(D, t - lag), iYou = Math.min(0.9, iReal * (cumReal > 0 ? cumYou / cumReal : 1));
      const imm = prot ? Math.log((1 - prot * iYou) / (1 - prot * iReal)) / Tg : 0;
      lm = Math.max(-cap, Math.min(cap, lm * decay + (t - lag >= 0 ? delta[t - lag] : 0) + imm)); cumYou += real[w] / 7 * Math.exp(lm); cumReal += real[w] / 7;
      const v = (1 - ve * coverage(D, t - lag - s.vshift)) / (1 - ve * coverage(D, t - lag)); sum += Math.exp(lm) * v; }
    mult.push(sum / 7); adm.push(real[w] * sum / 7); }
  return { real, adm, mult, total: adm.reduce((a, b) => a + b, 0), realTotal: real.reduce((a, b) => a + b, 0), peak: Math.max(...adm), realPeak: Math.max(...real), s };
};
// The costs that do not need the engine: lockdown weeks, school days, cancer referrals
M.costs = function (D, c) { const s = setting(D, c);
  let strict = 0, light = 0, term = 0; for (let t = 0; t < s.T; t++) { const w = inWin(s.win, t); if (w) { if (w[2] === 2) strict++; else light++; } if (inWin(s.sch, t) && weekday(D, t) && !summer(D, t)) term++; }
  return { strictWeeks: strict / 7, lightWeeks: light / 7, termDays: term, econ: (strict / 7) * D.n('cv_lockdown_cost_week') + (light / 7) * D.n('cv_lockdown_cost_week') * D.n('cv_light_cost_share'),
    referralWeeks: (strict / 7 + light / 14) * (1 - D.n('cv_referrals_weeks_factor')) }; };
// The hospital side: NI's 2020 network, with the projected admissions, planned surgery and any extra beds, run through the engine
// The network COVID-19 met: Northern Ireland's as it stood before the pandemic, from the 2016 file's real path (beds at each
// site, GPs, care places), with the people of those years. The run starts on 1 January of the year before the first week of
// real data (day covid_start_day), so its first year is 2019; NI-mode-only parts (its budgets, events and pandemic) are dropped.
M.network = function (D, seed) { const k = D.ni2016.clock, start = new Date(D.figures[C.FIGMAP.cv_replay_week1].value + 'T00:00:00Z').getUTCFullYear() - Math.floor(D.n('covid_start_day') / C.UNITS.daysPerYear), from = start - k.start;
  const s = C.NI.realSpec(D, from, seed); ['budget', 'locks', 'events', 'outbreak', 'outbreak_start', 'measures'].forEach(x => { delete s[x]; });
  s.clock = { start, doy0: 0, era_year: from }; s.list_start = D.n('cv_list_start'); s.name = 'Northern Ireland before COVID-19'; return s; };
M.spec = function (D, c, seed, mult) { const spec = M.network(D, seed); spec.name = 'COVID-19 measures'; spec.seed = seed || 1; spec.outbreak = 'covid'; spec.covid = { mult: mult || null, planned: c.planned || 'real' };
  const H = spec.nodes.filter(n => n.type === 'hospital');
  // intensive care: as happened it grew to the most beds open on one day (DoH dashboard); the full plan went further
  { const now = H.reduce((a, h) => a + (h.wards.icu || 0), 0), extra = Math.max(0, D.n(c.icu === 'surge' || c.icu === 'field' ? 'cv_icu_surge_w1' : 'covid_icu_beds_peak') - now); let left = extra;
    H.filter(h => h.wards.icu > 0).forEach((h, i, arr) => { const add = i === arr.length - 1 ? left : Math.round(extra * h.wards.icu / now); h.wards.icu += add; left -= add; }); }
  if (c.icu === 'field') { const big = H.slice().sort((a, b) => b.wards.general - a.wards.general)[0]; big.wards.general += D.n('cv_nightingale_beds'); }
  spec.staff = Object.assign({}, spec.staff, { agency: true, fund_need: true }); return spec; };
M.years = D => Math.ceil((D.n('covid_start_day') + D.n('covid_weeks') * 7) / C.UNITS.daysPerYear);
// share of A&E patients waiting over 12 hours in the pandemic years (from the year the replay starts)
const longWaits = (res, D) => { const st = res.sim.stats, y0 = Math.floor(D.n('covid_start_day') / C.UNITS.daysPerYear), sum = k => ((st[k] || {}).byYear || []).slice(y0).reduce((a, b) => a + b, 0); return sum('ed_load') ? sum('ed_long') / sum('ed_load') : 0; };
const plannedDone = res => { const st = res.sim.stats, t = k => (st[k] && st[k].total) || 0; return t('planned_done') + t('daycase_done'); };
const cache = {};
function baseline(D, seed) { const k = 's' + seed; if (cache[k]) return cache[k];
  const yrs = M.years(D), none = C.simulate(M.network(D, seed), D, { years: yrs, keep: () => false }), real = C.simulate(M.spec(D, M.REAL(), seed, null), D, { years: yrs, keep: () => false });
  return (cache[k] = { none: plannedDone(none), real: plannedDone(real), realLong: longWaits(real, D) }); }
// Play: run the engine, then score against what happened. Score parts are ratios to the real pandemic (1 = as happened).
M.play = function (D, c, opts) { opts = opts || {}; const seed = opts.seed || 1, P = M.project(D, c), lo = M.project(D, c, 'low'), hi = M.project(D, c, 'high');
  const spec = M.spec(D, c, seed, P.mult), yrs = M.years(D), res = C.simulate(spec, D, { years: yrs, keep: opts.keep || (() => false) }), B = baseline(D, seed);
  const cost = M.costs(D, c), cr = M.costs(D, M.REAL()), real = M.spec(D, M.REAL(), seed, null);
  const extraMoney = C.capital(spec, D).total - C.capital(real, D).total + (C.runningPlan(spec, D, 0).cost - C.runningPlan(real, D, 0).cost) * P.s.T / C.UNITS.daysPerYear;
  const missed = Math.max(0, B.none - plannedDone(res)), missedReal = Math.max(1, B.none - B.real);
  const parts = {
    admissions: { you: P.total, real: P.realTotal, ratio: P.total / P.realTotal, low: Math.min(lo.total, hi.total), high: Math.max(lo.total, hi.total), keys: ['covid_weeks'] },
    planned: { you: missed, real: missedReal, ratio: missed / missedReal, keys: ['covid_planned_change'] },
    pressure: { you: longWaits(res, D), real: B.realLong, ratio: B.realLong > 0 ? longWaits(res, D) / B.realLong : 1, keys: ['real_ed_12h_type1'] },
    referrals: { you: cost.referralWeeks, real: cr.referralWeeks, ratio: cost.referralWeeks / cr.referralWeeks, keys: ['cv_breast_ref_apr20', 'cv_referrals_weeks_factor'] },
    schools: { you: cost.termDays * D.n('cv_school_days_lost') / cr.termDays, real: D.n('cv_school_days_lost'), ratio: cost.termDays / cr.termDays, keys: ['cv_school_days_lost', 'cv_pupils_school'] },
    economy: { you: cost.econ + Math.max(0, extraMoney), real: cr.econ, ratio: (cost.econ + Math.max(0, extraMoney)) / cr.econ, keys: ['cv_cost_circuit', 'cv_lockdown_cost_week', 'cv_light_cost_share'] } };
  const wa = D.n('cv_w_admissions'), wo = D.n('cv_w_other'), index = wa * parts.admissions.ratio + wo * (parts.planned.ratio + parts.pressure.ratio + parts.referrals.ratio + parts.schools.ratio + parts.economy.ratio);
  const verdict = index < 0.95 ? 'Better balance than what happened' : index > 1.05 ? 'Worse balance than what happened' : 'About the same as what happened';
  return { res, P, parts, index, verdict, cost, extraMoney, choice: c, spec }; };
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

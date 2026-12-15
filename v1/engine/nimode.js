// Northern Ireland mode, 2016 to 2026 (playtest run 1, 6 Dec 2026). A review of the real system, not a forecast: the game
// starts from NI's network as it was in April 2016 (v1/systems/ni_2016.json, made from the bank by v1/tools/make_2016.js),
// year 1 is 2016/17 and year 10 is 2025/26. Real events happen on their real dates. At each year end the player meets the
// options that were really on the table (bank/ni_options.csv), ticks as many as money and staff allow, and the next year
// plays. The par every grade is measured against is what NI really did: the real changes to the network, year by year,
// run through the same model with the same seed and events.
//
// Everything here is headless, so the checks can play scripted strategies; the page (ui/ni.js) shows the same rounds.
// Every option's effect comes from the engine (bank rules and figures): this file only says what each lever changes in the
// system file, what it costs (bank figures) and how long it takes (bank figures).
(function (C) {
'use strict';
const clone = o => JSON.parse(JSON.stringify(o)), Y = 365;
const hospitals = spec => (spec.nodes || []).filter(n => n.type === 'hospital');
const fmtK = v => Math.round(v).toLocaleString('en-GB');
const siteName = (D, id) => (D.map.sites.find(s => s.id === id) || { name: id }).name, zoneName = (D, id) => (D.map.zones.find(z => z.id === id) || { name: id }).name;
C.NI = {};
C.NI.label = (D, y) => C.yearLabel(D.ni2016, y);
// the date of a day of the game: day 0 is 1 April 2016
C.NI.date = function (D, d) { const k = D.ni2016.clock, Y = C.UNITS.daysPerYear, y = Math.floor(d / Y), t = new Date(Date.UTC(k.start + y, 3, 1 + (d - y * Y))); /* every game year starts on its own 1 April (the model's year has no leap day) */ return t.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][t.getUTCMonth()] + ' ' + t.getUTCFullYear(); };
// the system the game starts from: the 2016 file without the real path (the par keeps the path; the player makes their own)
C.NI.startSpec = function (D, seed) { const s = clone(D.ni2016); delete s.path; delete s.bank_rows; delete s.unknown_2016; delete s.note; s.name = 'Northern Ireland 2016 to 2026 (your decisions)'; s.seed = seed || 1; return s; };
C.NI.start = function (D, opts) {
  opts = opts || {};
  const spec = C.NI.startSpec(D, opts.seed);
  const g = { D, spec, decisions: [], pending: [], calls: [], gaveIn: [], rounds: 0, years: D.n('sim_years'), log: [], hosp: {}, streak: {}, failing: [], capSpent: {}, borrowed: {}, loans: [], lastCallYear: null, applied: [], keepAll: !!opts.keepAll };
  // the log the replay reads (everything but the patient groups), and what the rounds need from each hospital's year
  const sink = e => { if (e.t === 'grp') return; if (g.keepAll || e.t !== 'death') g.log.push(e);
    if (e.t !== 'ward') return; const y = Math.floor(e.d / Y), H = C.hospitalHealth(D, e), k = y + ':' + e.at, a = g.hosp[k] || (g.hosp[k] = { at: e.at, y, days: 0, fill: 0, over: 0, held: 0, vans: 0, list: 0, cancelled: 0, long: 0, load: 0 });
    a.days++; a.fill += H.fill; if (H.level === 2) a.over++; a.held += e.g[2] || 0; a.vans += (e.amb || [0])[0]; a.list = (e.list || [0, 0])[0] + (e.list || [0, 0])[1]; a.cancelled += (e.ops || [0, 0, 0])[2]; a.long += e.long; a.load += e.ed[0];
    g.streak[e.at] = H.level === 2 ? (g.streak[e.at] || 0) + 1 : 0; if (g.streak[e.at] === D.n('ni_failing_days')) g.failing.push({ d: e.d, at: e.at }); };
  g.h = C.startSim(spec, D, { sink, keep: () => true });
  return g;
};
C.NI.day = g => g.h.sim.next;
C.NI.done = g => C.NI.day(g) >= g.h.sim.days;
// the budget year a day falls in (game years are budget years: each starts on 1 April)
const yearOf = (g, day) => Math.max(0, Math.min(g.years - 1, Math.floor(day / Y)));
// What happened anyway. Each 1 April the network changes as Northern Ireland's really did that year (the 2016 file's
// "path": beds at each site, GPs, care home places and home care packages), whatever the player decides; the player's own
// changes sit on top. Doing nothing therefore follows the real path, as the par does: it cannot undo the real decline.
C.NI.drift = function (D, spec, y) { const now = C.NI.realSpec(D, y), was = C.NI.realSpec(D, y - 1), s = clone(spec), site = (q, at) => q.nodes.find(n => n.type === 'hospital' && n.site === at);
  s.nodes.forEach(n => { if (n.type === 'hospital') { const a = site(now, n.site), b = site(was, n.site); if (a && b) ['general', 'surgical'].forEach(k => { const d = (a.wards[k] | 0) - (b.wards[k] | 0); if (d) n.wards[k] = Math.max(0, (n.wards[k] | 0) + d); }); } });
  const gps = q => q.nodes.reduce((a, n) => a + (n.type === 'gp_practice' ? +n.gps : 0), 0), r = gps(now) / gps(was);
  if (r !== 1) s.nodes.forEach(n => { if (n.type === 'gp_practice') n.gps = +(n.gps * r).toFixed(3); });
  s.social_care = Object.assign({}, s.social_care); ['care_home_places', 'home_care_packages'].forEach(k => { const d = (now.social_care[k] || 0) - (was.social_care[k] || 0); if (d) s.social_care[k] = Math.max(0, (s.social_care[k] || 0) + d); });
  return s; };
// The real year's changes, once, on the first day of each game year after the first.
// Returns the event the replay shows (or null).
function realDrift(g, now) { const y = Math.floor(now / Y); if (now % Y || y < 1 || (g.drifted | 0) >= y) return null; g.drifted = y;
  const D = g.D, a = C.NI.realSpec(D, y), b = C.NI.realSpec(D, y - 1), beds = q => hospitals(q).reduce((t, h) => t + (h.wards.general | 0) + (h.wards.surgical | 0), 0), sc = k => (a.social_care[k] || 0) - (b.social_care[k] || 0);
  g.spec = C.NI.drift(D, g.spec, y);
  const say = (n, one, many) => n === 0 ? null : fmtK(Math.abs(n)) + (n < 0 ? ' fewer ' : ' more ') + (Math.abs(n) === 1 ? one : many), parts = [say(beds(a) - beds(b), 'hospital bed', 'hospital beds'), say(sc('care_home_places'), 'care home place', 'care home places'), say(sc('home_care_packages'), 'home care package', 'home care packages')].filter(Boolean);
  return { d: now, name: 'real_path', label: 'What really changed this year', text: 'As in reality, ' + C.NI.label(D, y) + ' starts with ' + (parts.length ? parts.join(', ').replace(/, ([^,]*)$/, ' and $1') : 'no change to beds or care places') + ' across Northern Ireland. This happens whatever you decide; your own changes come on top.', until: now }; }
// Run to the next year end, stopping on the way only for changes that were waiting (a ward opening, recruits arriving).
C.NI.run = function (g) {
  const end = (Math.floor(C.NI.day(g) / Y) + 1) * Y;
  for (;;) { const now = C.NI.day(g); if (now >= end || C.NI.done(g)) break;
    const drift = realDrift(g, now), due = g.pending.filter(p => p.day <= now); if (due.length) due.forEach(p => { g.spec = p.apply(clone(g.spec)); g.pending.splice(g.pending.indexOf(p), 1); g.applied.push({ d: now, label: p.label, id: p.id }); });
    if (drift || due.length) C.applyChange(g.h, g.spec); if (drift) g.h.sim.emit('event', drift);
    g.h.runTo(Math.min(end, ...g.pending.map(p => Math.max(p.day, now + 1)))); }
  g.lastStop = { kind: C.NI.done(g) ? 'end' : 'year', d: C.NI.day(g) }; return g.lastStop;
};
// ---- what happened in a year, from the running totals (all from the engine's log)
C.NI.yearMetrics = function (sim, y) { const st = sim.stats, by = k => (st[k] && st[k].byYear[y]) || 0;
  const cost = Object.keys(st).filter(k => k.indexOf('cost_') === 0).reduce((a, k) => a + st[k].byYear[y], 0);
  return { year: y + 1, deaths: Math.round(by('urgent_deaths') + by('deaths_wait') + by('deaths_unmet_care') + by('deaths_running_hot')), long_wait_share: by('ed_load') ? +(by('ed_long') / by('ed_load')).toFixed(4) : 0,
    list_end: (sim.waitingList.ends[y] != null ? sim.waitingList.ends[y] : Math.round(sim.waitingList.last || 0)), cat2_min: +(by('amb_resp2_sum') / Y).toFixed(1), delayed_beds: Math.round(by('delayed_bed_days') / Y), mh_days: Math.round(by('mh_wait_days')),
    crew_hours_lost: Math.round(by('amb_lost_hours')), hot_bed_days: Math.round(by('hot_bed_days')), running_cost_m: Math.round(cost), planned_done: Math.round(by('planned_done') + by('daycase_done')), bought: Math.round(by('planned_bought')), gp_unmet: Math.round(by('gp_unmet')) }; };
// ---- NI's real figure for each measure in each year (bank ids only; a year with no published figure gives null, and the
// game says "no published figure": nothing is ever filled in)
const fyId = y => (2016 + y) + '_' + String(2017 + y).slice(2);
C.NI.REAL = {
  long_wait_share: { ids: y => ['ts_ed_over_12h_type1_pct_' + fyId(y)], conv: v => v / 100 },
  cat2_min: { ids: y => ['ts_amb_cat2_mean_northern_ireland_' + fyId(y), 'real_amb_cat2_mean_' + fyId(y), 'real_amb_cat2_mean_' + fyId(y) + '_nias'], hms: true },
  delayed_beds: { ids: y => y === 9 ? ['ni_delayed_discharge_bed_days_latest_12m_total'] : ['delayed_discharge_bed_days_' + fyId(y), 'real_delayed_discharge_bed_days_' + fyId(y)], conv: (v, id) => /bed_days/.test(id) ? v / Y : v },
  list_end: { ids: y => ['ts_wl_ipdc_total_waiting_' + (2017 + y) + '_03_31'] },
  crew_hours_lost: { ids: y => ['ni_nias_turnaround_hours_lost_' + fyId(y), 'real_nias_turnaround_hours_lost_' + fyId(y)] }
};
const hms = v => { const p = String(v).split(':').map(Number); return p.length === 3 && p.every(x => !isNaN(x)) ? p[0] * 60 + p[1] + p[2] / 60 : parseFloat(v); };
// the bank row behind a year's building money or borrowing limit (for tap-a-number)
C.NI.moneyRow = (kind, y) => kind === 'capital' ? (y >= 9 ? 'money_doh_capital_del_2025_26_outturn' : 'doh_capital_del_' + fyId(y)) : y <= 7 ? 'money_rri_annual_limit_pre_2024' : 'money_rri_annual_limit_2024_25';
C.NI.realYear = function (D, y) { const out = {};
  Object.keys(C.NI.REAL).forEach(k => { const R = C.NI.REAL[k]; out[k] = { v: null, id: null };
    for (const id of R.ids(y)) { const r = D.figures[id]; if (D.used) D.used[id] = 1; if (!r) continue; const v = R.hms ? hms(r.value) : parseFloat(String(r.value).replace(/,/g, '')); if (isNaN(v)) { out[k] = { v: null, id }; continue; } out[k] = { v: R.conv ? R.conv(v, id) : v, id }; break; } });
  return out; };
// every bank row Northern Ireland mode reads by id (so the page carries them and a missing row is caught at load)
C.NI.bankIds = function (D) { const ids = (D.ni2016.bank_rows || []).slice(); for (let y = 0; y < D.n('sim_years'); y++) Object.keys(C.NI.REAL).forEach(k => C.NI.REAL[k].ids(y).forEach(id => { if (D.figures[id]) ids.push(id); }));
  (D.options || []).forEach(o => String(o.cost_figure_ids || '').split(';').map(s => s.trim()).filter(Boolean).forEach(id => { if (D.figures[id]) ids.push(id); })); return ids; };
// ---- hospitals by how stretched they were this year
const yearRows = (g, y) => Object.values(g.hosp).filter(a => a.y === y && hospitals(g.spec).some(n => n.site === a.at));
C.NI.stretched = function (g, y) { const rows = yearRows(g, y).filter(a => hospitals(g.spec).some(n => n.site === a.at && (n.wards.ed | 0) > 0)).map(a => ({ at: a.at, fill: a.fill / a.days, over: a.over / a.days }));
  return rows.sort((a, b) => (b.over - a.over) || (b.fill - a.fill)); };

// ---- money: two pots, as in NI's real budget (the 2016 file carries each year's real figures, in today's prices)
//  building money: a new allocation every 1 April; what is not spent lapses. A scheme may borrow up to the year's limit.
//  running money: that year's budget for staff, social care and theatres, less repayments on what was borrowed.
// Running money can never be moved into building.
C.NI.loanPayment = (D, p) => { const r = D.n('ni_loan_interest'), n = D.n('ni_loan_years'); return p * r / (1 - Math.pow(1 + r, -n)); };
C.NI.money = function (g, day) { const D = g.D, y = yearOf(g, day == null ? C.NI.day(g) : day), B = g.spec.budget, cap = B.capital[y], spent = g.capSpent[y] || 0, borrowed = g.borrowed[y] || 0;
  const R = C.runningPlan(g.spec, D, day == null ? C.NI.day(g) : day);
  return { year: y, label: C.NI.label(D, y), capital: cap, capitalSpent: spent, capitalLeft: Math.max(0, cap + borrowed - spent), loanLimit: B.loan_limit[y], borrowed, loanLeft: Math.max(0, B.loan_limit[y] - borrowed),
    running: R.budget, runningCost: R.cost, runningLeft: R.budget - R.cost, repayments: g.loans.reduce((a, l) => a + (y > l.year && y <= l.year + D.n('ni_loan_years') ? l.payment : 0), 0), locked: C.NI.locked(g, day == null ? C.NI.day(g) : day) }; };
// no Executive (rule R34): big changes to hospitals cannot be approved between the real collapse and restoration dates
C.NI.locked = (g, day) => (g.spec.locks || []).some(l => day >= l[0] && day < l[1]);
// pay for building: this year's building money first, then a loan (schemes only) up to the limit
function payCapital(g, day, amount, mayBorrow) { const D = g.D, y = yearOf(g, day), M = C.NI.money(g, day); if (amount <= 0) return true;
  let need = amount - M.capitalLeft; if (need > 1e-6) { if (!mayBorrow || need > M.loanLeft + 1e-6) return false;
    g.borrowed[y] = (g.borrowed[y] || 0) + need; const pay = C.NI.loanPayment(D, need); g.loans.push({ year: y, amount: need, payment: pay });
    // repayments come out of every later year's running money
    g.spec.budget = clone(g.spec.budget); for (let k = y + 1; k < g.spec.budget.running.length && k <= y + D.n('ni_loan_years'); k++) g.spec.budget.running[k] = Math.round((g.spec.budget.running[k] - pay) * 100) / 100; }
  g.capSpent[y] = (g.capSpent[y] || 0) + amount; return true; }
const canPay = (g, day, amount, mayBorrow) => { const M = C.NI.money(g, day); return amount <= M.capitalLeft + (mayBorrow ? M.loanLeft : 0) + 1e-6; };

// Nurses still to be found from agencies if every change on the way arrives: the posts the system will need, less the staff
// who exist and every intake already trained or recruited. Quick beds are limited by what the agency market can supply.
C.NI.agencyRoom = function (g, spec) { const D = g.D; let s = clone(spec || g.spec); g.pending.forEach(p => { s = p.apply(s); });
  const have = C.staffExistingOf(s, D).nurses, need = C.staffNeed(s, D).nurses, own = have + ((s.staff || {}).cohorts || []).reduce((a, c) => a + (c.group === 'nurses' ? c.n : 0), 0);
  return { used: Math.max(0, need - own), room: D.n('ni_agency_nurse_headroom') * have }; };

// ---- the year's problems: where, why and how bad (the year-end panel opens with the worst three to five, pinned on the map)
C.NI.problems = function (g, y) { const D = g.D, sim = g.h.sim, m = C.NI.yearMetrics(sim, y), p = y > 0 ? C.NI.yearMetrics(sim, y - 1) : null, real = C.NI.realYear(D, y), rows = yearRows(g, y), out = [];
  const top = (key, per) => rows.slice().sort((a, b) => (per ? b[key] / b.days - a[key] / a.days : b[key] - a[key]))[0];
  const trend = (a, b) => b == null || !b ? 0 : (a - b) / Math.abs(b), pc = v => (v * 100).toFixed(1) + '%';
  // how bad: against NI's real figure for the year where one is published, and against last year
  const sev = (now, k, prev) => { const r = real[k].v; return Math.max(0, (r ? now / r : 1) + Math.max(0, trend(now, prev))); };
  const st = C.NI.stretched(g, y)[0];
  if (st && m.long_wait_share > 0) out.push({ id: 'ae_long_waits', at: st.at, where: siteName(D, st.at), value: m.long_wait_share, prev: p && p.long_wait_share, real: real.long_wait_share, sev: sev(m.long_wait_share, 'long_wait_share', p && p.long_wait_share),
    title: pc(m.long_wait_share) + ' of A&E patients waited over 12 hours', why: siteName(D, st.at) + ' averaged ' + Math.round(st.fill * 100) + '% full and overflowed on ' + Math.round(st.over * 100) + '% of days: patients wait in A&E when there is no bed to move them to.' });
  const dl = top('held', true); if (dl && m.delayed_beds > 0) out.push({ id: 'delayed_discharge', at: dl.at, where: siteName(D, dl.at), value: m.delayed_beds, prev: p && p.delayed_beds, real: real.delayed_beds, sev: sev(m.delayed_beds, 'delayed_beds', p && p.delayed_beds),
    title: fmtK(m.delayed_beds) + ' beds a day held by patients waiting for care', why: 'Most at ' + siteName(D, dl.at) + ' (' + fmtK(dl.held / dl.days) + ' a day): people well enough to leave wait for a care home place or care at home.' });
  const am = top('vans', true); if (am && m.crew_hours_lost > 0) out.push({ id: 'ambulance_delays', at: am.at, where: siteName(D, am.at), value: m.crew_hours_lost, prev: p && p.crew_hours_lost, real: real.crew_hours_lost, sev: sev(m.crew_hours_lost, 'crew_hours_lost', p && p.crew_hours_lost),
    title: fmtK(m.crew_hours_lost) + ' ambulance crew hours lost outside A&E', why: 'Worst at ' + siteName(D, am.at) + ': crews wait to hand patients over to a full A&E and cannot answer the next call. Category 2 calls took ' + m.cat2_min.toFixed(0) + ' minutes on average.' });
  const wl = top('list'), listPrev = p ? p.list_end : sim.waitingList.start || g.spec.list_start; if (wl) out.push({ id: 'waiting_list', at: wl.at, where: siteName(D, wl.at), value: m.list_end, prev: listPrev, real: real.list_end, sev: sev(m.list_end, 'list_end', listPrev),
    title: fmtK(m.list_end) + ' people waiting for planned surgery', why: 'The longest list is at ' + siteName(D, wl.at) + ' (' + fmtK(wl.list) + ').' + (rows.reduce((a, r) => a + r.cancelled, 0) ? ' ' + (rows.reduce((a, r) => a + r.cancelled, 0) === 1 ? '1 operation was cancelled' : fmtK(rows.reduce((a, r) => a + r.cancelled, 0)) + ' operations were cancelled') + ' because emergencies had the beds.' : '') });
  if (m.mh_days > 0) { const z = C.NI.mhShort(g); out.push({ id: 'mental_health_crisis', zone: z.id, where: z.name, value: m.mh_days, prev: p && p.mh_days, real: { v: null, id: null }, sev: 0.6 + Math.max(0, trend(m.mh_days, p && p.mh_days)),
    title: fmtK(m.mh_days) + ' days waited in A&E for a psychiatric bed', why: 'People in a mental health crisis wait in A&E when no psychiatric bed is free. Crisis team cover is thinnest around ' + z.name + '.' }); }
  if (m.gp_unmet > 0) { const zs = C.NI.gpShort(g), z = zs[0]; out.push({ id: 'gp_access', zone: z, where: zoneName(D, z), value: m.gp_unmet, prev: p && p.gp_unmet, real: { v: null, id: null }, sev: 0.5 + Math.max(0, trend(m.gp_unmet, p && p.gp_unmet)),
    title: fmtK(m.gp_unmet) + ' GP appointments could not be given', why: 'Fewest GPs for their people around ' + zs.map(q => zoneName(D, q)).join(', ') + '. Some of those patients go to A&E instead.' }); }
  const AR = C.NI.agencyRoom(g); if (AR.used > 0) out.push({ id: 'staff_shortage', where: 'All of Northern Ireland', value: AR.used, prev: null, real: { v: null, id: null }, sev: 0.4 + AR.used / Math.max(1, AR.room),
    title: fmtK(AR.used) + ' nursing posts filled by agency staff', why: 'There are more funded posts than nurses. Agency staff cost ' + Math.round(D.n('agency_premium_nurses') * 100) + '% more an hour, and agencies can supply about ' + fmtK(AR.room) + ' in all.' });
  const M = C.NI.money(g); if (M.runningLeft < 0) out.push({ id: 'budget', where: 'All of Northern Ireland', value: -M.runningLeft, prev: null, real: { v: null, id: null }, sev: 1 + (-M.runningLeft) / M.running * 10,
    title: 'Running costs are £' + fmtK(-M.runningLeft) + 'm over the budget', why: 'Staff, social care and theatres cost more than this year\'s running money. Nothing is left for escalation beds in winter.' });
  out.sort((a, b) => b.sev - a.sev); return out.slice(0, 5); };

// ---- the options: the catalogue (bank/ni_options.csv) says which real options existed, when, and where each comes from;
// LEVERS says what each one changes in the model. An option the engine has no lever for stays in the list, greyed out.
const bedsNeed = (D, beds) => ({ nurses: Math.round(beds * D.n('nurses_per_bed')), doctors: Math.round(beds * D.n('doctors_per_bed')) });
const addBeds = (site, beds) => spec => { const h = hospitals(spec).find(n => n.site === site); if (h) h.wards.general += beds; return spec; };
const inYears = (row, year) => { const m = String(row.years_available || '').match(/(\d{4})\D+(\d{4})/); return !m || (year >= +m[1] && year <= +m[2]); };
const LEVERS = {
  beds_agency(g, x) { const D = g.D, beds = D.n('ni_option_beds'), need = bedsNeed(D, beds), AR = x.agency, at = x.at, name = x.name;
    return { kind: 'beds', places: [at], name: 'Open ' + beds + ' beds at ' + name + ', staffed by agency', line: 'The ward takes about ' + D.n('build_weeks_minor') + ' weeks to open and needs ' + need.nurses + ' nurses. Agency staff fill the posts at ' + Math.round(D.n('agency_premium_nurses') * 100) + '% more an hour. Agencies can supply about ' + fmtK(AR.room) + ' more nurses in all; ' + fmtK(Math.min(AR.room, AR.used)) + ' are already taken.' + x.quiet,
      delay: D.n('build_weeks_minor') + ' weeks', keys: ['cap_bed', 'build_weeks_minor', 'ni_bed_open_months_england', 'agency_premium_nurses', 'ni_agency_nurse_headroom', 'nurses_per_bed', 'occ_bagust_safe', 'occ_madsen_hr_110'], rules: ['R13'], capital: beds * D.n('cap_bed'), agencyNurses: need.nurses,
      later: { days: D.n('build_weeks_minor') * 7, label: beds + ' beds open at ' + name + ' (agency staff)', change: spec => { addBeds(at, beds)(spec); spec.staff = Object.assign({}, spec.staff, { agency: true, fund_need: true }); return spec; } } }; },
  staff_train_nurses(g, x) { const D = g.D, beds = D.n('ni_option_beds'), need = bedsNeed(D, beds), at = x.at, name = x.name;
    return { kind: 'staff', places: [at], name: 'Train ' + need.nurses + ' more nurses: ' + beds + ' beds open at ' + name + ' when they qualify', line: 'One extra intake. Nurses take ' + D.n('train_years_nurses') + ' years to train; the beds open then, with ' + need.doctors + ' doctors recruited from abroad in the meantime. No agency premium.' + x.quiet,
      delay: D.n('train_years_nurses') + ' years', keys: ['train_years_nurses', 'train_cost_place_year', 'intl_cost', 'intl_delay_days', 'cap_bed', 'occ_bagust_safe'], rules: ['R13'], capital: beds * D.n('cap_bed'),
      oneOffRunning: need.nurses * D.n('train_cost_place_year') * D.n('train_years_nurses') / 1e6 + need.doctors * D.n('intl_cost') / 1e6,
      cohorts: [{ group: 'nurses', kind: 'train', n: need.nurses }, { group: 'doctors', kind: 'intl', n: need.doctors }], later: { days: D.n('train_years_nurses') * Y, label: beds + ' beds open at ' + name + ' (trained nurses qualified)', change: addBeds(at, beds) } }; },
  staff_intl(g, x) { const D = g.D, beds = D.n('ni_option_beds'), need = bedsNeed(D, beds), at = x.at, name = x.name, n = Math.min(need.nurses, D.n('ni_intl_nurses_per_year'));
    return { kind: 'staff', places: [at], name: 'Recruit ' + n + ' nurses and ' + need.doctors + ' doctors from abroad: ' + beds + ' beds open at ' + name + ' when they arrive', line: 'Recruits arrive after about ' + Math.round(D.n('intl_delay_days') / 30) + ' months, at a one-off cost of £' + fmtK(D.n('intl_cost')) + ' each; then they are paid like everyone else.' + x.quiet,
      delay: Math.round(D.n('intl_delay_days') / 30) + ' months', keys: ['intl_cost', 'intl_delay_days', 'ni_intl_nurses_per_year', 'cap_bed', 'occ_bagust_safe'], rules: ['R13'], capital: beds * D.n('cap_bed'), oneOffRunning: (n + need.doctors) * D.n('intl_cost') / 1e6,
      cohorts: [{ group: 'nurses', kind: 'intl', n }, { group: 'doctors', kind: 'intl', n: need.doctors }], later: { days: D.n('intl_delay_days'), label: beds + ' beds open at ' + name + ' (recruits arrived)', change: addBeds(at, beds) } }; },
  home_care(g, x) { const D = g.D, pk = D.n('ni_option_packages'), dl = x.delayedAt;
    return { kind: 'care', places: dl ? [dl] : [], name: 'Fund ' + fmtK(pk) + ' more home care packages', line: 'Patients well enough to leave hospital wait less for care at home, which frees beds without building any (kept within what the evidence supports). Paid every year from now on.', delay: 'at once',
      keys: ['cost_home_care_hour', 'home_care_hours_per_client', 'home_care_elasticity'], rules: ['R24'], change: spec => { spec.social_care = Object.assign({}, C.carePlan(spec, D)); spec.social_care.home_care_packages += pk; return spec; } }; },
  care_home_places(g, x) { const D = g.D, n = D.n('ni_option_care_places'), dl = x.delayedAt;
    return { kind: 'care', places: dl ? [dl] : [], name: 'Fund ' + fmtK(n) + ' more care home places', line: 'Patients waiting in hospital for a care home place leave sooner (kept within what the evidence supports). Paid every year from now on.', delay: 'at once',
      keys: ['cost_care_home_week_nursing', 'cost_care_home_week_residential', 'care_home_elasticity'], rules: ['R15'], change: spec => { spec.social_care = Object.assign({}, C.carePlan(spec, D)); spec.social_care.care_home_places += n; return spec; } }; },
  gps_train(g) { const D = g.D, gps = D.n('ni_option_gps'), zones = C.NI.gpShort(g);
    return { kind: 'gp', zones, name: 'Train ' + gps + ' more GPs for the areas with the fewest', line: 'GPs take ' + D.n('train_years_gps') + ' years to train. More GP capacity trims A&E visits a little (rule R17, capped).', delay: D.n('train_years_gps') + ' years',
      keys: ['train_years_gps', 'train_cost_place_year', 'wage_gps', 'gp_effect_cap'], rules: ['R17'], oneOffRunning: gps * D.n('train_cost_place_year') * D.n('train_years_gps') / 1e6, cohorts: [{ group: 'gps', kind: 'train', n: gps }],
      later: { days: D.n('train_years_gps') * Y, label: gps + ' new GPs start work', change: spec => { const each = gps / zones.length; zones.forEach(z => { const n = spec.nodes.find(q => q.type === 'gp_practice' && q.zone === z); if (n) n.gps = +n.gps + each; else spec.nodes.push({ type: 'gp_practice', zone: z, gps: each }); }); spec.staff = Object.assign({}, spec.staff, { fund_need: true }); return spec; } } }; },
  mh_teams(g) { const D = g.D, teams = D.n('ni_option_mh_teams'), nurses = Math.round(teams * D.n('mh_team_nurses')), z = C.NI.mhShort(g);
    return { kind: 'mh', zones: [z.id], name: 'Set up ' + teams + ' more mental health crisis teams around ' + z.name, line: 'Crisis teams treat people at home, so fewer wait in A&E for a psychiatric bed. ' + nurses + ' nurses recruited from abroad; the teams start when they arrive.', delay: Math.round(D.n('intl_delay_days') / 30) + ' months',
      keys: ['mh_crisis_team_admit_ratio', 'mh_team_nurses', 'intl_cost'], rules: [], oneOffRunning: nurses * D.n('intl_cost') / 1e6, cohorts: [{ group: 'nurses', kind: 'intl', n: nurses }],
      later: { days: D.n('intl_delay_days'), label: teams + ' crisis teams start around ' + z.name, change: spec => { const n = spec.nodes.find(q => q.type === 'mh_team' && q.zone === z.id); if (n) n.teams = +n.teams + teams; else spec.nodes.push({ type: 'mh_team', zone: z.id, teams }); spec.staff = Object.assign({}, spec.staff, { fund_need: true }); return spec; } } }; },
  pharmacy_first(g) { const D = g.D; if ((g.spec.policies || {}).pharmacy_first) return null;
    return { kind: 'gp', zones: [], name: 'Start Pharmacy First in community pharmacies', line: 'Pharmacists treat everyday conditions, which frees some GP appointments. Costs about £' + D.n('pharmacy_first_cost').toFixed(1) + 'm a year.', delay: 'at once',
      keys: ['pharmacy_first_cost', 'pharmacy_first_consults', 'pharmacy_gp_ceiling'], rules: [], yearlyExtra: D.n('pharmacy_first_cost'), change: spec => { spec.policies = Object.assign({}, spec.policies, { pharmacy_first: true }); return spec; } }; },
  pause_planned(g, x) { const D = g.D, days = D.n('ni_pause_days'); if (!x.crisis) return null;
    return { kind: 'measure', places: [], name: 'Pause non-urgent planned operations for ' + Math.round(days / 7) + ' weeks', line: 'Planned operations fall by ' + Math.round(D.n('ev_strike_planned_cut') * 100) + '% for ' + days + ' days, which frees beds and staff for emergencies. Every operation put off stays on the waiting list.', delay: 'at once',
      keys: ['ni_pause_days', 'ev_strike_planned_cut', 'dly_pause_adm_england', 'dly_pause_beds_england'], rules: [], change: spec => { spec.measures = (spec.measures || []).concat([{ type: 'pause', start: x.day, days }]); return spec; } }; },
  buy_ops(g, x) { const D = g.D, m = D.n('ni_option_wli_gbp_m'), each = D.n('wli_cost_per_patient'), n = Math.round(m * 1e6 / each);
    return { kind: 'measure', places: [], name: 'Buy about ' + fmtK(n) + ' extra operations for the longest waits', line: 'Extra theatre sessions and independent-sector operations over the next year, paid once from this year\'s running money (£' + m + 'm, about £' + fmtK(each) + ' a patient). It treats people already waiting but adds no lasting capacity, so the list grows back once the money is spent.', delay: 'over the next year',
      keys: ['ni_option_wli_gbp_m', 'wli_cost_per_patient'], rules: ['R30'], oneOffRunning: m, change: spec => { spec.measures = (spec.measures || []).concat([{ type: 'buy_ops', start: x.day, days: Y, n }]); return spec; } }; },
  ring_fence_surgical(g, x) { const D = g.D, n = D.n('ni_option_ringfence_beds'), at = x.cancelAt; if (!at) return null; const h = hospitals(g.spec).find(q => q.site === at); if (!h || h.wards.general < n * 2) return null;
    return { kind: 'planned', places: [at], name: 'Keep ' + n + ' beds at ' + siteName(D, at) + ' for planned surgery only', line: 'Emergencies can no longer take these beds, so fewer operations are cancelled. The same ' + n + ' beds are lost to emergency patients, so A&E waits there can rise. No new building.', delay: 'at once',
      keys: ['hub_gain', 'hub_list_effect'], rules: ['R16'], change: spec => { const q = hospitals(spec).find(k => k.site === at); if (q && q.wards.general >= n) { q.wards.general -= n; q.wards.surgical = (q.wards.surgical | 0) + n; } return spec; } }; },
  ambulances(g) { const D = g.D, n = D.n('ni_option_ambulances'), crew = Math.round(n * D.n('paramedics_per_ambulance')), z = C.NI.ambShort(g); if (!z) return null;
    return { kind: 'ambulance', zones: [z.id], name: 'Crew ' + n + ' more ambulances at ' + z.name, line: n + ' ambulances on the road round the clock need ' + crew + ' paramedics, who take ' + D.n('train_years_paramedics') + ' years to train. More crews answer calls sooner, but do not shorten the wait outside a full A&E.', delay: D.n('train_years_paramedics') + ' years',
      keys: ['cap_ambulance', 'cost_ambulance_year', 'paramedics_per_ambulance', 'train_years_paramedics', 'train_cost_place_year'], rules: ['R20', 'R21'], capital: n * D.n('cap_ambulance'), oneOffRunning: crew * D.n('train_cost_place_year') * D.n('train_years_paramedics') / 1e6, cohorts: [{ group: 'paramedics', kind: 'train', n: crew }],
      later: { days: D.n('train_years_paramedics') * Y, label: n + ' more ambulances crewed at ' + z.name, change: spec => { const s = spec.nodes.find(q => q.type === 'ambulance_station' && q.zone === z.id); if (s) s.vehicles = (s.vehicles | 0) + n; else spec.nodes.push({ type: 'ambulance_station', zone: z.id, vehicles: n }); spec.staff = Object.assign({}, spec.staff, { fund_need: true }); return spec; } } }; },
  capital_scheme(g, x) { const D = g.D, lock = C.NI.locked(g, x.day);
    return { kind: 'scheme', places: [], name: 'Commission a capital scheme', line: 'A new or rebuilt hospital, unit, emergency department or ambulance station. You place it on the map; it is paid from building money and opens after its build time (' + D.n('build_weeks_minor') + ' weeks for a ward, unit or station, ' + D.n('build_weeks_major') + ' for a new hospital or emergency department).' + (lock ? ' There is no Executive, so a new hospital or emergency department, or closing one, cannot be approved; wards, units and stations can.' : ''), delay: D.n('build_weeks_minor') + ' to ' + D.n('build_weeks_major') + ' weeks',
      keys: ['cap_bed', 'cap_ed_space', 'cap_ambulance_station', 'build_weeks_minor', 'build_weeks_major'], rules: ['R34'], capital: 0 }; }
};
C.NI.LEVERS = LEVERS;
// which year's problem each kind of problem is: used to say why an option is offered
const PROBLEM_NAME = { ae_long_waits: 'long A&E waits', ambulance_delays: 'ambulances held outside A&E', delayed_discharge: 'beds held by patients waiting for care', waiting_list: 'the planned-surgery waiting list', staff_shortage: 'staff shortages', gp_access: 'GP appointments', mental_health_crisis: 'mental health crisis waits', budget: 'the budget', any: 'the whole system' };
C.NI.PROBLEM_NAME = PROBLEM_NAME;
// the ledger: the parts of a game that a decision changes before the engine is told (so a basket can be tried on a copy)
const ledger = g => Object.assign({}, g, { spec: clone(g.spec), pending: g.pending.slice(), capSpent: Object.assign({}, g.capSpent), borrowed: Object.assign({}, g.borrowed), loans: g.loans.slice(), decisions: g.decisions.slice(), virtual: true });
// one option built against a ledger: its lever's change, its costs (net: a saving shows as a saving) and whether it fits
function buildOne(g, row, x, problems) { const D = g.D, day = x.day, lever = LEVERS[row.lever];
  const src = { title: row.source_title, year: row.source_year, section: row.source_section, url: row.source_url, grade: row.grade };
  const prob = problems.find(p => p.id === row.trigger), base = { id: row.id, lever: row.lever, source: src, pros: row.pros, cons: row.cons, effect: row.effect_evidence, trigger: row.trigger, problem: prob ? prob.id : null,
    why: prob ? 'Offered because of ' + PROBLEM_NAME[prob.id] + ': ' + prob.title.charAt(0).toLowerCase() + prob.title.slice(1) + '.' : row.trigger === 'any' || !row.trigger ? 'On the table every year.' : 'On the table this year; ' + (PROBLEM_NAME[row.trigger] || row.trigger) + ' was not among this year\'s worst problems.', costIds: String(row.cost_figure_ids || '').split(';').map(s => s.trim()).filter(Boolean) };
  if (!lever) return Object.assign(base, { kind: 'not_modelled', name: row.name, line: 'A real option, but the model has no lever for it yet, so it cannot be chosen.', delay: '', keys: [], rules: [], capital: 0, oneOffRunning: 0, yearly: 0, ok: false, modelled: false, whyNot: 'Not modelled yet.', places: [] });
  const made = lever(g, x); if (!made) return null; const o = Object.assign(base, made, { modelled: true, catalogueName: row.name });
  o.capital = o.capital || 0; o.oneOffRunning = o.oneOffRunning || 0; o.places = o.places || []; o.zones = o.zones || [];
  if (o.kind === 'scheme') { o.yearly = 0; o.ok = true; o.whyNot = ''; return o; }
  // net yearly cost once it has fully arrived (five years on): negative = a saving
  const after = C.NI.preview(g, o), R0 = C.runningPlan(g.spec, D, day + Y * 5), R1 = C.runningPlan(after, D, day + Y * 5), M = C.NI.money(g, day);
  o.yearly = R1.cost - R0.cost + (o.yearlyExtra || 0);
  const noAgency = o.agencyNurses && x.agency.used + o.agencyNurses > x.agency.room + 1e-6, noBuild = !canPay(g, day, o.capital, false), noRun = o.yearly > 0 && R1.cost + (o.yearlyExtra || 0) > R1.budget + 1e-6, noOnce = o.oneOffRunning > Math.max(0, M.runningLeft) + 1e-6 && o.oneOffRunning > 0;
  o.ok = !noAgency && !noBuild && !noRun && !noOnce;
  o.whyNot = o.ok ? '' : noAgency ? 'Agencies have no more nurses to give: train or recruit instead.' : noBuild ? 'Not enough building money left this year (£' + fmtK(M.capitalLeft) + 'm).' : noRun ? 'The running money is fully committed.' : 'Not enough running money left this year for the one-off cost.';
  return o; }
// what the levers need to know about the year just ended
function context(g) { const D = g.D, day = C.NI.day(g), y = Math.max(0, Math.floor((day - 1) / Y)), worst = C.NI.stretched(g, y), at = worst.length ? worst[0].at : (hospitals(g.spec).find(h => (h.wards.ed | 0) > 0) || hospitals(g.spec)[0]).site, fill = worst.length ? worst[0].fill : 1, safe = D.n('occ_bagust_safe') / 100, rows = yearRows(g, y);
  const by = (k, per) => { const r = rows.slice().sort((a, b) => (per ? b[k] / b.days - a[k] / a.days : b[k] - a[k]))[0]; return r && r[k] > 0 ? r.at : null; }, obNode = g.h.sim.nodes.find(n => n.type === 'outbreak');
  return { day, y, at, name: siteName(D, at), agency: C.NI.agencyRoom(g), delayedAt: by('held', true), cancelAt: by('cancelled'),
    // a hospital that is not very full gains little from more beds (the engine's own curve; the line says so)
    quiet: fill < safe ? ' ' + siteName(D, at) + ' averaged ' + Math.round(fill * 100) + '% full this year: below about ' + D.n('occ_bagust_safe') + '% extra beds change little.' : '',
    crisis: !!(obNode && obNode.kind && day >= obNode.start - 30 && day <= obNode.start + Y) }; } // a pause is on the table as the pandemic arrives and through its first year
function build(g, problems) { const D = g.D, x = context(g), year = D.ni2016.clock.start + yearOf(g, x.day);
  problems = problems || C.NI.problems(g, x.y); const rank = id => { const i = problems.findIndex(p => p.id === id); return i < 0 ? 99 : i; };
  const rows = (D.options || []).filter(r => inYears(r, year)), all = rows.map(r => buildOne(g, r, x, problems)).filter(Boolean);
  // one card per lever (the catalogue row whose trigger is this year's worse problem), ranked by what went wrong
  const seen = {}, modelled = all.filter(o => o.modelled && o.kind !== 'scheme').sort((a, b) => rank(a.trigger) - rank(b.trigger)).filter(o => !seen[o.lever] && (seen[o.lever] = 1));
  const greyed = all.filter(o => !o.modelled).sort((a, b) => rank(a.trigger) - rank(b.trigger)), scheme = all.find(o => o.kind === 'scheme'), max = D.n('ni_options_shown');
  const nGrey = Math.min(2, greyed.length), nMod = Math.max(0, max - nGrey - (scheme ? 1 : 0));
  return modelled.slice(0, nMod).concat(scheme ? [scheme] : [], greyed.slice(0, nGrey)); }
// the system as it would be once an option has fully arrived (for its yearly cost)
C.NI.preview = function (g, o) { let s = clone(g.spec); if (o.change) s = o.change(s); if (o.later) s = o.later.change(s); if (o.cohorts) { s.staff = Object.assign({}, s.staff); s.staff.cohorts = (s.staff.cohorts || []).concat(o.cohorts.map(c => Object.assign({ day: 0 }, c))); } return s; };
// take an option on a ledger: money, cohorts, the change now and the change that waits. The engine is told afterwards (commit).
function take(g, o) { const day = C.NI.day(g), D = g.D;
  g.decisions.push({ d: day, id: o.id, lever: o.lever, kind: o.kind, name: o.name, capital: Math.round(o.capital || 0), yearly: Math.round(o.yearly || 0), oneOff: Math.round(o.oneOffRunning || 0), places: o.places, zones: o.zones, arrives: day + Math.round(o.later ? o.later.days : 0) });
  if (o.kind === 'nothing') return;
  payCapital(g, day, o.capital || 0, false);
  let s = clone(g.spec); if (o.change) s = o.change(s);
  if (o.cohorts) { s.staff = Object.assign({}, s.staff); s.staff.cohorts = (s.staff.cohorts || []).concat(o.cohorts.map(c => Object.assign({ day }, c))); }
  if (o.later) g.pending.push({ day: day + Math.round(o.later.days), label: o.later.label, id: o.id, apply: o.later.change });
  g.intlDue = (g.intlDue || 0) + (o.cohorts || []).reduce((a, c) => a + (c.kind === 'intl' ? c.n * D.n('intl_cost') / 1e6 : 0), 0);
  g.spec = s; }
function commit(g) { C.applyChange(g.h, g.spec); if (g.intlDue && g.h.sim.money) g.h.sim.money.left -= g.intlDue; g.intlDue = 0; } // recruiting abroad is paid now, out of this year's money
const NOTHING = () => ({ id: 'nothing', lever: 'nothing', kind: 'nothing', name: 'Do nothing this year', line: 'Nothing new to pay for. Building money not spent this year lapses; running money not committed pays for escalation beds in winter.', delay: '', keys: [], rules: [], capital: 0, oneOffRunning: 0, yearly: 0, ok: true, modelled: true, whyNot: '', places: [], zones: [], pros: 'Costs nothing new.', cons: 'This year\'s problems carry on.', why: 'Always on the table.' });
// The options for this round, with the basket (ids already ticked) applied: costs stack, and an option that no longer fits
// is greyed out with the reason. Returns the list (ticked ones marked) and the basket's running totals.
C.NI.options = function (g, basket) { basket = basket || []; const L = ledger(g), y = Math.max(0, Math.floor((C.NI.day(g) - 1) / Y)), problems = C.NI.problems(g, y), picked = {};
  basket.forEach(id => { if (id === 'nothing') return; const o = build(L, problems).find(q => q.id === id); if (o && o.ok && o.kind !== 'scheme') { take(L, o); picked[id] = o; } });
  const list = build(L, problems).map(o => picked[o.id] ? Object.assign(picked[o.id], { picked: true, ok: true, whyNot: '' }) : o);
  Object.keys(picked).forEach(id => { if (!list.some(o => o.id === id)) list.unshift(Object.assign(picked[id], { picked: true })); }); // a ticked option stays in view even if ticking it changed the ranking
  const no = NOTHING(); no.picked = basket.indexOf('nothing') >= 0; list.push(no);
  const P = Object.values(picked), M = C.NI.money(L);
  list.totals = { capital: P.reduce((a, o) => a + o.capital, 0), oneOff: P.reduce((a, o) => a + o.oneOffRunning, 0), yearly: P.reduce((a, o) => a + o.yearly, 0), count: P.length, money: M, before: C.NI.money(g) };
  list.problems = problems; return list; };
// Confirm a basket: every ticked option is taken in order (each priced against what the ones before it left), then the
// engine is told once. Returns what was taken.
C.NI.chooseMany = function (g, ids) { g.rounds++; const y = Math.max(0, Math.floor((C.NI.day(g) - 1) / Y)), problems = C.NI.problems(g, y), taken = [];
  (ids || []).forEach(id => { if (id === 'nothing') return; const o = build(g, problems).find(q => q.id === id); if (o && o.ok && o.kind !== 'scheme') { take(g, o); taken.push(o); } });
  if (!taken.length) g.decisions.push({ d: C.NI.day(g), id: 'nothing', kind: 'nothing', name: 'Do nothing this year', capital: 0, yearly: 0, oneOff: 0 });
  commit(g); return taken; };
// one option (kept for the scripted strategies and old saves)
C.NI.choose = function (g, o) { return C.NI.chooseMany(g, o && o.id ? [o.id] : []); };
// areas with the fewest GPs for their people, the thinnest crisis team cover, the slowest ambulance response
C.NI.gpShort = function (g) { const sim = g.h.sim, per = sim.zones.map((z, zi) => { const n = sim.nodes.find(q => q.type === 'gp_practice' && q.zone === zi); return { id: z.id, v: (n ? n.gps : 0) / z.pop }; }); return per.sort((a, b) => a.v - b.v).slice(0, 3).map(x => x.id); };
C.NI.mhShort = function (g) { const sim = g.h.sim, cov = (sim.mh && sim.mh.coverage) || {}, lg = Object.keys(cov).sort((a, b) => cov[a] - cov[b])[0], z = sim.zones.filter(q => q.lgd === lg).sort((a, b) => b.pop - a.pop)[0] || sim.zones[0]; return { id: z.id, name: z.name }; };
C.NI.ambShort = function (g) { const sim = g.h.sim, per = sim.zones.map((z, zi) => { const n = sim.nodes.find(q => q.type === 'ambulance_station' && q.zone === zi); return { z, v: (n ? n.vehicles : 0) / z.pop }; }).filter(x => x.v > 0).sort((a, b) => a.v - b.v)[0]; return per ? { id: per.z.id, name: per.z.name } : null; };

// ---- a capital scheme: the player changes the map; what is added waits for its build time, what is closed goes now.
// Building is paid from this year's building money, then a loan up to the year's borrowing limit.
const wardsOf = (spec, site) => { const h = hospitals(spec).find(n => n.site === site); return h ? h.wards : null; };
C.NI.scheme = function (g, planned) { const D = g.D, day = C.NI.day(g), before = g.spec, adds = [], cuts = [], W = C.WARDS; let major = false, closes = false;
  hospitals(planned).forEach(h => { const was = wardsOf(before, h.site), up = {}, down = {}; W.forEach(k => { const d = (h.wards[k] | 0) - (was ? was[k] | 0 : 0); if (d > 0) up[k] = d; if (d < 0) down[k] = -d; });
    if (!was || ((h.wards.ed | 0) > 0 && !(was.ed | 0))) major = Object.keys(up).length > 0 || major; if (was && (was.ed | 0) > 0 && !(h.wards.ed | 0)) closes = true;
    if (Object.keys(up).length) adds.push({ site: h.site, wards: up, node: was ? null : Object.assign(clone(h), { wards: Object.assign({}, h.wards) }) }); if (Object.keys(down).length) cuts.push({ site: h.site, wards: down }); });
  hospitals(before).forEach(h => { if (!wardsOf(planned, h.site)) { cuts.push({ site: h.site, remove: true }); closes = true; } });
  const st = spec => { const o = {}; (spec.nodes || []).forEach(n => { if (n.type === 'ambulance_station') o[n.zone] = n.vehicles | 0; }); return o; }, s0 = st(before), s1 = st(planned), amb = [];
  Object.keys(Object.assign({}, s0, s1)).forEach(z => { const d = (s1[z] || 0) - (s0[z] || 0); if (d) amb.push({ zone: z, d, newStation: !(z in s0) }); });
  // price what is added at the bank's building costs (what is closed gives nothing back)
  const addOnly = clone(before); adds.forEach(a => { const h = hospitals(addOnly).find(n => n.site === a.site); if (h) Object.keys(a.wards).forEach(k => { h.wards[k] = (h.wards[k] | 0) + a.wards[k]; }); else addOnly.nodes.push(clone(a.node)); });
  amb.filter(a => a.d > 0).forEach(a => { const s = addOnly.nodes.find(n => n.type === 'ambulance_station' && n.zone === a.zone); if (s) s.vehicles += a.d; else addOnly.nodes.push({ type: 'ambulance_station', zone: a.zone, vehicles: a.d }); });
  const capital = Math.max(0, C.capital(addOnly, D).total - C.capital(before, D).total), weeks = major ? D.n('build_weeks_major') : D.n('build_weeks_minor'), M = C.NI.money(g, day), locked = C.NI.locked(g, day) && (major || closes);
  const AR = C.NI.agencyRoom(g, addOnly), AR0 = C.NI.agencyRoom(g), noAgency = AR.used > AR.room + 1e-6 && AR.used > AR0.used + 1e-6, borrow = Math.max(0, capital - M.capitalLeft);
  const why = locked ? 'There is no Executive: a new hospital or emergency department, or closing one, cannot be approved until ministers return.' : capital > M.capitalLeft + M.loanLeft + 1e-6 ? 'This costs £' + fmtK(capital) + 'm to build. There is £' + fmtK(M.capitalLeft) + 'm of building money left this year and up to £' + fmtK(M.loanLeft) + 'm can be borrowed.' : noAgency ? 'These beds need ' + fmtK(AR.used) + ' agency nurses, and agencies can supply about ' + fmtK(AR.room) + ' in all. Add fewer beds, or train or recruit nurses first.' : '';
  return { adds, cuts, amb, capital, weeks, major, closes, borrow, payment: borrow > 0 ? C.NI.loanPayment(D, borrow) : 0, ok: !why, why, empty: !adds.length && !cuts.length && !amb.length, opens: day + weeks * 7 }; };
C.NI.commission = function (g, planned) { const D = g.D, S = C.NI.scheme(g, planned), day = C.NI.day(g); if (!S.ok) return S; g.rounds++;
  payCapital(g, day, S.capital, true);
  // closures and cuts happen now
  let s = clone(g.spec); S.cuts.forEach(c => { if (c.remove) s.nodes = s.nodes.filter(n => !(n.type === 'hospital' && n.site === c.site)); else { const h = hospitals(s).find(n => n.site === c.site); Object.keys(c.wards).forEach(k => { h.wards[k] = Math.max(0, (h.wards[k] | 0) - c.wards[k]); }); } });
  S.amb.filter(a => a.d < 0).forEach(a => { const n = s.nodes.find(q => q.type === 'ambulance_station' && q.zone === a.zone); if (n) n.vehicles = Math.max(0, n.vehicles + a.d); });
  // what is built opens after its build time
  const apply = spec => { S.adds.forEach(a => { const h = hospitals(spec).find(n => n.site === a.site); if (h) Object.keys(a.wards).forEach(k => { h.wards[k] = (h.wards[k] | 0) + a.wards[k]; }); else spec.nodes.push(a.node ? clone(a.node) : { type: 'hospital', site: a.site, wards: Object.assign({ ed: 0, general: 0, icu: 0, maternity: 0, surgical: 0, theatres: 0 }, a.wards) }); });
    S.amb.filter(a => a.d > 0).forEach(a => { const n = spec.nodes.find(q => q.type === 'ambulance_station' && q.zone === a.zone); if (n) n.vehicles += a.d; else spec.nodes.push({ type: 'ambulance_station', zone: a.zone, vehicles: a.d }); });
    spec.staff = Object.assign({}, spec.staff, { agency: true, fund_need: true }); return spec; };
  const label = S.adds.map(a => siteName(D, a.site) + ': ' + Object.keys(a.wards).map(k => '+' + a.wards[k] + ' ' + ({ ed: 'A&E spaces', general: 'beds', icu: 'intensive care beds', maternity: 'maternity beds', surgical: 'planned-surgery beds', theatres: 'theatres' })[k]).join(', ')).concat(S.amb.filter(a => a.d > 0).map(a => zoneName(D, a.zone) + ': +' + a.d + ' ambulance' + (a.d > 1 ? 's' : ''))).join('; ');
  if (S.adds.length || S.amb.some(a => a.d > 0)) g.pending.push({ day: S.opens, label: 'Capital scheme opens (' + label + ')', id: 'scheme', apply });
  g.decisions.push({ d: day, id: 'scheme', lever: 'capital_scheme', kind: 'scheme', name: 'Capital scheme' + (label ? ': ' + label : '') + (S.cuts.length ? (label ? '; ' : ': ') + S.cuts.map(c => (c.remove ? 'closed ' : 'reduced ') + siteName(D, c.site)).join(', ') : ''), capital: Math.round(S.capital), yearly: 0, oneOff: 0, borrowed: Math.round(S.borrow), places: S.adds.map(a => a.site).concat(S.cuts.map(c => c.site)), zones: S.amb.map(a => a.zone), arrives: S.opens });
  g.spec = s; commit(g); S.done = true; return S; };

// ---- what each choice actually did, reported at the next year end. Each line is read from the run (the engine's own
// figures for the year), and says so when other things changed too.
C.NI.effects = function (g, y) { const D = g.D, sim = g.h.sim, m = C.NI.yearMetrics(sim, y), p = y > 0 ? C.NI.yearMetrics(sim, y - 1) : null, out = [], end = (y + 1) * Y;
  const live = g.decisions.filter(d => d.kind !== 'nothing' && d.arrives < end), kinds = {}; live.forEach(d => { (kinds[d.lever] = kinds[d.lever] || []).push(d); });
  // social care: the engine's own wait multiplier with and without the player's extra places and packages
  if (kinds.home_care || kinds.care_home_places) { const base = D.ni2016.social_care, now = C.carePlan(g.spec, D), care = sim.care, r = care.ratio; if (r) {
      const m1 = C.careMultiplier(D, r.ch, r.hc), m0 = C.careMultiplier(D, r.ch * base.care_home_places / now.care_home_places, r.hc * base.home_care_packages / now.home_care_packages), freed = m.delayed_beds * (m0 / m1 - 1), saving = freed * Y * D.n('cost_general_bed_day') / 1e6;
      out.push({ lever: 'home_care', text: 'Your extra ' + (now.home_care_packages > base.home_care_packages ? fmtK(now.home_care_packages - base.home_care_packages) + ' home care packages' : '') + (now.home_care_packages > base.home_care_packages && now.care_home_places > base.care_home_places ? ' and ' : '') + (now.care_home_places > base.care_home_places ? fmtK(now.care_home_places - base.care_home_places) + ' care home places' : '') + ' freed about ' + fmtK(freed) + ' beds a day, worth about £' + saving.toFixed(1) + 'm of bed-days this year.', keys: ['cost_general_bed_day'], rules: ['R24', 'R15'] }); } }
  ['beds_agency', 'staff_train_nurses', 'staff_intl', 'capital_scheme'].forEach(k => (kinds[k] || []).forEach(d => (d.places || []).slice(0, 1).forEach(at => { const a = g.hosp[y + ':' + at], b = g.hosp[(y - 1) + ':' + at]; if (!a) return;
    out.push({ lever: k, at, text: siteName(D, at) + ', where ' + (k === 'capital_scheme' ? 'your capital scheme' : 'your extra beds') + (d.arrives >= y * Y ? ' opened on ' + C.NI.date(D, d.arrives) : ' are open') + ', averaged ' + Math.round(a.fill / a.days * 100) + '% full and overflowed on ' + Math.round(a.over / a.days * 100) + '% of days' + (b ? ' (last year: ' + Math.round(b.over / b.days * 100) + '%)' : '') + '.', rules: ['R13'] }); })));
  if (kinds.buy_ops && m.bought > 0) out.push({ lever: 'buy_ops', text: 'The extra operations you paid for: ' + fmtK(m.bought) + ' this year, taken off the longest lists. The list ended the year at ' + fmtK(m.list_end) + (p ? ' (last year: ' + fmtK(p.list_end) + ')' : '') + '.', rules: ['R30'] });
  if (kinds.gps_train && p) out.push({ lever: 'gps_train', text: 'With your extra GPs at work, ' + fmtK(m.gp_unmet) + ' appointments could not be given (last year: ' + fmtK(p.gp_unmet) + ').', rules: ['R17'] });
  if (kinds.mh_teams && p) out.push({ lever: 'mh_teams', text: 'With your extra crisis teams, people in crisis waited ' + fmtK(m.mh_days) + ' days in A&E for a psychiatric bed (last year: ' + fmtK(p.mh_days) + ').', rules: [] });
  if (kinds.ambulances && p) out.push({ lever: 'ambulances', text: 'With your extra crews, Category 2 calls took ' + m.cat2_min.toFixed(0) + ' minutes on average (last year: ' + p.cat2_min.toFixed(0) + ').', rules: ['R20', 'R21'] });
  if (kinds.ring_fence_surgical && p) out.push({ lever: 'ring_fence_surgical', text: 'With beds kept for planned surgery, ' + fmtK(m.planned_done) + ' operations were done (last year: ' + fmtK(p.planned_done) + ').', rules: ['R16'] });
  if (kinds.pause_planned && p) out.push({ lever: 'pause_planned', text: 'The pause put operations off: ' + fmtK(m.planned_done) + ' were done this year (last year: ' + fmtK(p.planned_done) + '), and the list ended at ' + fmtK(m.list_end) + '.', rules: [] });
  g.loans.forEach(l => { if (y > l.year) out.push({ lever: 'loan', text: 'Repaying the £' + fmtK(l.amount) + 'm borrowed in ' + C.NI.label(D, l.year) + ' took £' + l.payment.toFixed(1) + 'm from this year\'s running money.', keys: ['ni_loan_interest', 'ni_loan_years'] }); });
  if (out.length > 1 || (out.length && live.length > 1)) out.note = 'Other things changed this year too (people, events and your other choices), so each line is what happened, not proof of cause.';
  return out; };

// ---- pressure: a call to keep a hospital or its A&E open, after the player closes one. Giving in is an ordinary change
// to the system, so it shows in the results. Text is in v1/news.json. A call comes at most once every ni_call_gap_years:
// the game remembers the year of the last one (a ratio over the whole game let a call come every year after quiet years).
C.NI.call = function (g, removed) { const D = g.D, day = C.NI.day(g), y = yearOf(g, day);
  if (!removed || !removed.length) return null; if (g.lastCallYear != null && y - g.lastCallYear < D.n('ni_call_gap_years')) return null;
  const r = removed[0]; return { id: 'keep_open', site: r.node.site, name: siteName(D, r.node.site), give: spec => { if (!spec.nodes.some(n => n.type === 'hospital' && n.site === r.node.site)) spec.nodes.push(clone(r.node)); else { const h = hospitals(spec).find(n => n.site === r.node.site); h.wards = clone(r.node.wards); } return spec; } }; };
C.NI.answerCall = function (g, call, giveIn) { const day = C.NI.day(g); g.calls.push({ d: day, id: call.id, site: call.site, gaveIn: !!giveIn }); g.lastCallYear = yearOf(g, day);
  if (!giveIn) return; const before = clone(g.spec), s = call.give(clone(g.spec)); g.spec = s; C.applyChange(g.h, s);
  g.gaveIn.push({ d: day, id: call.id, name: call.name, yearly: Math.round(C.runningPlan(s, g.D, day).cost - C.runningPlan(before, g.D, day).cost) }); };

// ---- the par: what Northern Ireland really did. The 2016 network with each year's real changes applied on 1 April
// (the 2016 file's "path"), and the operations the real waiting list money bought, through the same model, seed and events.
// Its staff are, by definition, the staff it needs.
// The real money for reducing the list (waiting list initiatives), as operations bought over each financial year.
C.NI.realBought = D => Object.keys(C.FIGMAP).filter(k => /^ni_wli_\d{4}_\d{2}$/.test(k)).map(k => ({ y: +k.slice(7, 11) - D.ni2016.clock.start, m: D.n(k) })).filter(w => w.m > 0)
  .map(w => ({ type: 'buy_ops', start: w.y * Y, days: Y, n: Math.round(w.m * 1e6 / D.n('wli_cost_per_patient')), real: true }));
C.NI.realSpec = function (D, y, seed) { const s = C.NI.startSpec(D, seed), P = y > 0 ? D.ni2016.path[y - 1] : null; s.measures = C.NI.realBought(D); if (!P) return s;
  const gp0 = s.nodes.reduce((a, n) => a + (n.type === 'gp_practice' ? +n.gps : 0), 0);
  s.nodes.forEach(n => { if (n.type === 'hospital') { const b = P.beds.find(q => q.site === n.site); if (b) { n.wards.general = b.general; n.wards.surgical = b.surgical; } } if (n.type === 'gp_practice') n.gps = +(n.gps * P.gps / gp0).toFixed(3); });
  s.social_care = clone(P.social_care); s.staff = { existing: C.staffNeed(s, D) }; return s; };
C.NI.par = function (D, seed) { seed = seed || 1; const cache = D._niPar || (D._niPar = {}); if (cache[seed]) return cache[seed];
  const years = D.n('sim_years'), h = C.startSim(C.NI.realSpec(D, 0, seed), D, { keep: () => false });
  for (let y = 1; y < years; y++) { h.runTo(y * Y); C.applyChange(h, C.NI.realSpec(D, y, seed)); }
  h.runTo(h.sim.days); const res = h.finish(); res.years = []; for (let y = 0; y < years; y++) res.years.push(C.NI.yearMetrics(res.sim, y));
  return (cache[seed] = res); };
// The back-test for 2016 to 2026: the par's figure for each year beside NI's real one (null where none is published).
C.NI.backtest = function (D, seed) { const par = C.NI.par(D, seed); return par.years.map((m, y) => ({ year: y, label: C.NI.label(D, y), model: m, real: C.NI.realYear(D, y) })); };
// ---- the end: grades against what NI really did (the same seed and events)
C.NI.finish = function (g) { const res = g.h.finish(), D = g.D, par = C.NI.par(D, g.spec.seed);
  res.events = g.log; res.par = par.summary; res.parSim = par.sim; res.score = C.score(res.summary, par.summary, D); res.card = D.templates ? C.reportCard(res.summary, par.summary, D, g.spec.seed || 1) : null;
  // the comparison here is with what Northern Ireland really did, not with today
  const real = t => String(t).replace(/Better than today/g, 'Better than the model of what really happened').replace(/as good as today/g, 'as good as the model of what really happened').replace(/Worse than today/g, 'Worse than the model of what really happened').replace(/NI today/g, 'the real path').replace(/Northern Ireland today/g, 'the real path').replace(/than today's/g, 'than the real path\'s').replace(/\btoday's\b/g, 'the real path\'s').replace(/with the real path's network/g, 'on the real path');
  res.score.rank = real(res.score.rank); if (res.card) Object.keys(res.card).forEach(k => { if (typeof res.card[k] === 'string') res.card[k] = real(res.card[k]); }); return res; };
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

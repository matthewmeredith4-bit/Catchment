// Northern Ireland mode (A4, A5): start from NI today, run a year at a time, and at each year end (or straight after a major
// event) offer a few decisions. Everything here is headless so the checks can play scripted strategies; the page (ui/ni.js)
// shows the same rounds. Every option's effect comes from the engine (bank rules and figures); this file only says what each
// option changes in the system file, what it costs (bank figures) and how long it takes (bank figures).
(function (C) {
'use strict';
const clone = o => JSON.parse(JSON.stringify(o)), Y = 365;
const hospitals = spec => (spec.nodes || []).filter(n => n.type === 'hospital');
C.NI = {};
// The capital fund: what is left of the build budget after today's network (the same headroom the Design mode has).
C.NI.capitalFund = D => C.budget(D).build - C.capital(D.par, D).total;
C.NI.start = function (D, opts) {
  opts = opts || {};
  const spec = clone(D.par); spec.name = 'Northern Ireland (your decisions)'; spec.seed = opts.seed || 1; if (opts.events) spec.events = opts.events;
  const g = { D, spec, decisions: [], pending: [], calls: [], gaveIn: [], rounds: 0, midYear: {}, years: D.n('sim_years'), log: [], hosp: {}, streak: {}, failed: {}, capitalByYear: {}, major: null, keepAll: !!opts.keepAll };
  // the log the replay reads (everything but the patient groups), and what the rounds need from each day
  const sink = e => { if (e.t === 'grp') return; if (g.keepAll || e.t !== 'death') g.log.push(e);
    if (e.t === 'ward') { const y = Math.floor(e.d / Y), H = C.hospitalHealth(D, e), k = y + ':' + e.at, a = g.hosp[k] || (g.hosp[k] = { at: e.at, y, days: 0, fill: 0, over: 0 }); a.days++; a.fill += H.fill; if (H.level === 2) a.over++;
      g.streak[e.at] = H.level === 2 ? (g.streak[e.at] || 0) + 1 : 0;
      if (g.streak[e.at] === D.n('ni_failing_days') && !g.major && !g.failed[e.at] && e.d >= Y) { g.failed[e.at] = true; g.major = { kind: 'failing', d: e.d, at: e.at }; } }
    if (e.t === 'event' && (e.name === 'cyber' || e.name === 'budget') && !g.major) g.major = { kind: e.name, d: e.d, label: e.label, text: e.text };
    if (e.t === 'first' && e.what === 'outbreak_patients' && !g.major) g.major = { kind: 'outbreak', d: e.d }; };
  g.h = C.startSim(spec, D, { sink, keep: () => true, onDay: sim => g.major ? 'pause' : null });
  g.fund = C.NI.capitalFund(D); g.capitalSpent = 0; g.eventYears = C.NI.eventYears(D, spec.seed, g.years);
  return g;
};
// The years in which a major event may stop the game for a decision: at most ni_major_rounds_max of them, never two years
// running, chosen by the game's seed (so the same seed always stops in the same places). Major events in other years still
// happen and are listed in that year's report.
C.NI.eventYears = function (D, seed, years) { const rng = C.makeRng(((seed || 1) * 7919 + 13) >>> 0), left = []; for (let y = 0; y < years; y++) left.push(y); const out = [];
  while (out.length < D.n('ni_major_rounds_max') && left.length) { const y = left[Math.floor(rng.next() * left.length)]; out.push(y); [y - 1, y, y + 1].forEach(k => { const i = left.indexOf(k); if (i >= 0) left.splice(i, 1); }); }
  return out.sort((a, b) => a - b); };
C.NI.day = g => g.h.sim.next;
C.NI.done = g => C.NI.day(g) >= g.h.sim.days;
// Run to the next year end, stopping early for a major event (only in the seed's event years, at most one a year, never in a year's last month)
// and for changes that were waiting for their staff to arrive.
C.NI.run = function (g) {
  const D = g.D, end = (Math.floor(C.NI.day(g) / Y) + 1) * Y;
  for (;;) { const now = C.NI.day(g); if (now >= end || C.NI.done(g)) break;
    const due = g.pending.filter(p => p.day <= now); if (due.length) { due.forEach(p => { g.spec = p.apply(clone(g.spec)); g.pending.splice(g.pending.indexOf(p), 1); g.applied = (g.applied || []).concat([{ d: now, label: p.label }]); }); C.applyChange(g.h, g.spec); }
    const next = Math.min(end, ...g.pending.map(p => Math.max(p.day, now + 1)));
    g.major = null; g.h.runTo(next);
    if (g.major) { const y = Math.floor(g.major.d / Y), m = g.major; g.major = null; const left = end - C.NI.day(g);
      if (!g.midYear[y] && g.eventYears.indexOf(y) >= 0 && left > D.n('ni_min_days_before_year_end')) { g.midYear[y] = m; g.lastStop = { kind: 'event', event: m, d: C.NI.day(g) }; return g.lastStop; }
      (g.minor = g.minor || []).push(m); } }
  g.lastStop = { kind: C.NI.done(g) ? 'end' : 'year', d: C.NI.day(g) }; return g.lastStop;
};
// ---- what happened in a year, from the running totals (all from the engine's log)
C.NI.yearMetrics = function (sim, y) { const st = sim.stats, by = k => (st[k] && st[k].byYear[y]) || 0;
  const cost = Object.keys(st).filter(k => k.indexOf('cost_') === 0).reduce((a, k) => a + st[k].byYear[y], 0);
  return { year: y + 1, deaths: Math.round(by('urgent_deaths') + by('deaths_wait') + by('deaths_unmet_care') + by('deaths_running_hot')), long_wait_share: by('ed_load') ? +(by('ed_long') / by('ed_load')).toFixed(4) : 0,
    list_end: (sim.waitingList.ends[y] != null ? sim.waitingList.ends[y] : Math.round(sim.waitingList.last || 0)), cat2_min: +(by('amb_resp2_sum') / Y).toFixed(1), delayed_beds: Math.round(by('delayed_bed_days') / Y), mh_days: Math.round(by('mh_wait_days')),
    crew_hours_lost: Math.round(by('amb_lost_hours')), hot_bed_days: Math.round(by('hot_bed_days')), running_cost_m: Math.round(cost), planned_done: Math.round(by('planned_done') + by('daycase_done')) }; };
// NI's real figures for the same measures (bank), for the "against NI's real figures" column. Year 1 of the game is 2025/26.
C.NI.real = D => ({ long_wait_share: D.n('real_ed_12h_type1'), cat2_min: D.n('real_cat2_mean'), delayed_beds: D.n('real_delayed_beds'), list_growth: D.n('real_list_growth'), crew_hours_lost: D.n('real_lost_hours'), planned_done: D.n('real_planned_stays') });
// ---- hospitals by how stretched they were this year
C.NI.stretched = function (g, y) { const rows = Object.values(g.hosp).filter(a => a.y === y && g.spec.nodes.some(n => n.type === 'hospital' && n.site === a.at && (n.wards.ed | 0) > 0)).map(a => ({ at: a.at, fill: a.fill / a.days, over: a.over / a.days }));
  return rows.sort((a, b) => (b.over - a.over) || (b.fill - a.fill)); };
// ---- the options
const siteName = (D, id) => (D.map.sites.find(s => s.id === id) || { name: id }).name;
function bedsNeed(D, beds) { return { nurses: Math.round(beds * D.n('nurses_per_bed')), doctors: Math.round(beds * D.n('doctors_per_bed')) }; }
const addBeds = (site, beds) => spec => { const h = hospitals(spec).find(n => n.site === site); if (h) h.wards.general += beds; return spec; };
// Nurses still to be found from agencies if every change on the way arrives: the posts the system will need, less the staff
// who exist today and every intake already trained or recruited. Quick beds are limited by what the agency market can supply.
C.NI.agencyRoom = function (g, spec) { const D = g.D; let s = clone(spec || g.spec); g.pending.forEach(p => { s = p.apply(s); });
  const need = C.staffNeed(s, D).nurses, own = C.staffExisting(D).nurses + ((s.staff || {}).cohorts || []).reduce((a, c) => a + (c.group === 'nurses' ? c.n : 0), 0);
  return { used: Math.max(0, need - own), room: D.n('ni_agency_nurse_headroom') * C.staffExisting(D).nurses }; };
C.NI.options = function (g) {
  const D = g.D, day = C.NI.day(g), y = Math.max(0, Math.floor((day - 1) / Y)), worst = C.NI.stretched(g, y), at = worst.length ? worst[0].at : 'portadown', name = siteName(D, at), beds = D.n('ni_option_beds');
  const need = bedsNeed(D, beds), round = g.rounds, opts = [];
  const capBeds = beds * D.n('cap_bed'), fill = worst.length ? worst[0].fill : 1, safe = D.n('occ_bagust_safe') / 100, AR = C.NI.agencyRoom(g);
  // a hospital that is not very full gains little from more beds (the engine's own curve; the line says so)
  const quiet = fill < safe ? ' ' + name + ' averaged ' + Math.round(fill * 100) + '% full this year: below about ' + D.n('occ_bagust_safe') + '% extra beds change little.' : '';
  // 1. beds now, staffed by agency (quick, dear, and only while agencies have nurses to give)
  opts.push({ id: 'beds_agency', kind: 'beds', name: 'Open ' + beds + ' beds at ' + name + ', staffed by agency', line: 'The ward takes about ' + D.n('build_weeks_minor') + ' weeks to open and needs ' + need.nurses + ' nurses. There is no spare pool (' + D.n('ni_nurse_vacancy_rate') + '% of nurse posts are vacant), so agency staff fill the gap at ' + Math.round(D.n('agency_premium_nurses') * 100) + '% more an hour. Agencies can supply about ' + fmtK(AR.room) + ' more nurses in all; ' + fmtK(Math.min(AR.room, AR.used)) + ' are already taken.' + quiet,
    delay: D.n('build_weeks_minor') + ' weeks', keys: ['cap_bed', 'build_weeks_minor', 'ni_bed_open_months_england', 'agency_premium_nurses', 'ni_agency_nurse_headroom', 'ni_nurse_vacancy_rate', 'nurses_per_bed', 'occ_bagust_safe', 'occ_madsen_hr_110'], rules: ['R13'], capital: capBeds, agencyNurses: need.nurses,
    later: { days: D.n('build_weeks_minor') * 7, label: beds + ' beds open at ' + name + ' (agency staff)', change: spec => { addBeds(at, beds)(spec); spec.staff = Object.assign({}, spec.staff, { agency: true, fund_need: true }); return spec; } } });
  // 2. staff: train or recruit, beds open when the staff arrive (alternating each year)
  if (round % 2 === 0) opts.push({ id: 'staff_train', kind: 'staff', name: 'Train ' + need.nurses + ' more nurses: ' + beds + ' beds open at ' + name + ' when they qualify', line: 'One extra intake. Nurses take ' + D.n('train_years_nurses') + ' years to train; the beds open then, with ' + need.doctors + ' doctors recruited from abroad in the meantime. No agency premium.' + quiet,
    delay: D.n('train_years_nurses') + ' years', keys: ['train_years_nurses', 'train_cost_place_year', 'intl_cost', 'intl_delay_days', 'cap_bed', 'occ_bagust_safe'], rules: ['R13'], capital: capBeds,
    oneOffRunning: need.nurses * D.n('train_cost_place_year') * D.n('train_years_nurses') / 1e6 + need.doctors * D.n('intl_cost') / 1e6,
    cohorts: [{ group: 'nurses', kind: 'train', n: need.nurses }, { group: 'doctors', kind: 'intl', n: need.doctors }], later: { days: D.n('train_years_nurses') * Y, label: beds + ' beds open at ' + name + ' (trained nurses qualified)', change: addBeds(at, beds) } });
  else { const n = Math.min(need.nurses, D.n('ni_intl_nurses_per_year')); opts.push({ id: 'staff_abroad', kind: 'staff', name: 'Recruit ' + n + ' nurses and ' + need.doctors + ' doctors from abroad: ' + beds + ' beds open at ' + name + ' when they arrive', line: 'Recruits arrive after about ' + Math.round(D.n('intl_delay_days') / 30) + ' months, at a one-off cost of £' + fmtK(D.n('intl_cost')) + ' each; then they are paid like everyone else. Northern Ireland has recruited about ' + D.n('ni_intl_nurses_per_year') + ' nurses a year this way.' + quiet,
    delay: Math.round(D.n('intl_delay_days') / 30) + ' months', keys: ['intl_cost', 'intl_delay_days', 'ni_intl_nurses_per_year', 'cap_bed', 'occ_bagust_safe'], rules: ['R13'], capital: capBeds,
    oneOffRunning: (n + need.doctors) * D.n('intl_cost') / 1e6,
    cohorts: [{ group: 'nurses', kind: 'intl', n }, { group: 'doctors', kind: 'intl', n: need.doctors }], later: { days: D.n('intl_delay_days'), label: beds + ' beds open at ' + name + ' (recruits arrived)', change: addBeds(at, beds) } }); }
  // 3. social care, every round
  const pk = D.n('ni_option_packages');
  opts.push({ id: 'care', kind: 'care', name: 'Fund ' + fmtK(pk) + ' more home care packages', line: 'Patients well enough to leave hospital wait less for care, which frees beds without building any (rule R24, kept within its published bounds). Paid every year from now on.', delay: 'next year',
    keys: ['cost_home_care_hour', 'home_care_elasticity'], rules: ['R24'], change: spec => { spec.social_care = Object.assign({}, spec.social_care); spec.social_care.home_care_packages = (+spec.social_care.home_care_packages || C.careToday(D).home_care_packages) + pk; return spec; } });
  // 4. care outside hospital: GPs and mental health crisis teams in turn
  if (round % 2 === 0) { const gps = D.n('ni_option_gps'), zones = C.NI.gpShort(g); opts.push({ id: 'gps', kind: 'gp', name: 'Train ' + gps + ' more GPs for the areas with the fewest', line: 'GPs take ' + D.n('train_years_gps') + ' years to train. More GP capacity trims A&E visits a little (rule R17, capped).', delay: D.n('train_years_gps') + ' years',
    keys: ['train_years_gps', 'train_cost_place_year', 'wage_gps', 'gp_effect_cap'], rules: ['R17'], oneOffRunning: gps * D.n('train_cost_place_year') * D.n('train_years_gps') / 1e6, cohorts: [{ group: 'gps', kind: 'train', n: gps }],
    later: { days: D.n('train_years_gps') * Y, label: gps + ' new GPs start work', change: spec => { const each = gps / zones.length; zones.forEach(z => { const n = spec.nodes.find(q => q.type === 'gp_practice' && q.zone === z); if (n) n.gps = +n.gps + each; else spec.nodes.push({ type: 'gp_practice', zone: z, gps: each }); }); return spec; } } }); }
  else { const teams = D.n('ni_option_mh_teams'), nurses = Math.round(teams * D.n('mh_team_nurses')), z = C.NI.mhShort(g); opts.push({ id: 'mh', kind: 'mh', name: 'Set up ' + teams + ' more mental health crisis teams in ' + z.name, line: 'Crisis teams treat people at home, so fewer wait in A&E for a psychiatric bed. ' + nurses + ' nurses recruited from abroad; the teams start when they arrive.', delay: Math.round(D.n('intl_delay_days') / 30) + ' months',
    keys: ['mh_crisis_team_admit_ratio', 'mh_team_nurses', 'intl_cost'], rules: [], oneOffRunning: nurses * D.n('intl_cost') / 1e6, cohorts: [{ group: 'nurses', kind: 'intl', n: nurses }],
    later: { days: D.n('intl_delay_days'), label: teams + ' crisis teams start in ' + z.name, change: spec => { const n = spec.nodes.find(q => q.type === 'mh_team' && q.zone === z.id); if (n) n.teams = +n.teams + teams; else spec.nodes.push({ type: 'mh_team', zone: z.id, teams }); return spec; } } }); }
  // after a major event, the Daily's measure cards are offered where the ten-year model has a lever for them: only the pause in planned operations does
  if (g.lastStop && g.lastStop.kind === 'event' && D.daily) { const card = D.daily.measures.cards.find(c => c.id === 'pause'), days = D.n('ni_pause_days');
    opts.push({ id: 'pause', kind: 'measure', card: 'pause', name: card.name + ' for ' + Math.round(days / 7) + ' weeks', line: 'Non-urgent planned operations fall by ' + Math.round(D.n('ev_strike_planned_cut') * 100) + '% for ' + days + ' days, which frees beds and staff for emergencies. ' + card.cost, delay: 'none',
      keys: ['ni_pause_days', 'ev_strike_planned_cut', 'dly_pause_adm_england', 'dly_pause_beds_england'], rules: [], change: spec => { spec.measures = (spec.measures || []).concat([{ type: 'pause', start: day, days }]); return spec; } }); }
  opts.push({ id: 'plan', kind: 'plan', name: 'Go back to planning', line: 'Build, resize or remove hospitals and units on the map; each change shows its cost. Changes start the day you finish.', delay: 'none', keys: ['cap_bed'], rules: [] });
  opts.push({ id: 'nothing', kind: 'nothing', name: 'Do nothing this year', line: 'Nothing new to pay for: the money stays for escalation beds in winter, and the cost grade does not rise.', delay: 'none', keys: [], rules: [] });
  // what each option costs: capital (from the fund), one-off running (training, recruiting), and every year from now on
  opts.forEach(o => { if (o.kind === 'plan' || o.kind === 'nothing') { o.capital = 0; o.yearly = 0; o.oneOffRunning = 0; o.ok = true; return; }
    const after = C.NI.preview(g, o), R0 = C.runningPlan(g.spec, D, day + Y * 5), R1 = C.runningPlan(after, D, day + Y * 5);
    o.capital = o.capital || 0; o.oneOffRunning = o.oneOffRunning || 0; o.yearly = Math.max(0, R1.cost - R0.cost);
    const noAgency = o.agencyNurses && AR.used + o.agencyNurses > AR.room + 1e-6;
    o.ok = o.capital <= g.fund - g.capitalSpent + 1e-6 && R1.cost <= R1.budget + 1e-6 && !noAgency;
    o.why = o.ok ? '' : noAgency ? 'Agencies have no more nurses to give: train or recruit instead.' : o.capital > g.fund - g.capitalSpent ? 'Not enough left in the capital fund.' : 'The running budget is fully committed.'; });
  return opts;
};
const fmtK = v => Math.round(v).toLocaleString('en-GB');
// the system as it would be once an option has fully arrived (for its yearly cost)
C.NI.preview = function (g, o) { let s = clone(g.spec); if (o.change) s = o.change(s); if (o.later) s = o.later.change(s); if (o.cohorts) { s.staff = Object.assign({}, s.staff); s.staff.cohorts = (s.staff.cohorts || []).concat(o.cohorts.map(c => Object.assign({ day: 0 }, c))); } return s; };
// GP practices in the areas where people most often could not get an appointment (fewest GPs for their people)
C.NI.gpShort = function (g) { const sim = g.h.sim, per = sim.zones.map((z, zi) => { const n = sim.nodes.find(q => q.type === 'gp_practice' && q.zone === zi); return { id: z.id, v: (n ? n.gps : 0) / z.pop }; }); return per.sort((a, b) => a.v - b.v).slice(0, 3).map(x => x.id); };
C.NI.mhShort = function (g) { const sim = g.h.sim, cov = (sim.mh && sim.mh.coverage) || {}, lg = Object.keys(cov).sort((a, b) => cov[a] - cov[b])[0], z = sim.zones.filter(q => q.lgd === lg).sort((a, b) => b.pop - a.pop)[0] || sim.zones[0]; return { id: z.id, name: z.name }; };
// Take an option. A change to the hospitals happens now (the run is rebuilt from today); cohorts start today; later changes wait.
C.NI.choose = function (g, o, spec) {
  const day = C.NI.day(g); g.rounds++; g.decisions.push({ d: day, id: o.id, name: o.name, capital: Math.round(o.capital || 0), yearly: Math.round(o.yearly || 0), oneOff: Math.round(o.oneOffRunning || 0) });
  let s = spec ? clone(spec) : clone(g.spec);
  if (o.change) s = o.change(s);
  if (o.cohorts) { s.staff = Object.assign({}, s.staff); s.staff.cohorts = (s.staff.cohorts || []).concat(o.cohorts.map(c => Object.assign({ day }, c))); }
  if (o.later) { const lt = o.later; g.pending.push({ day: day + Math.round(lt.days), label: lt.label, apply: lt.change }); }
  const capital = Math.max(0, C.capital(s, g.D).total - C.capital(g.spec, g.D).total) + (o.later ? (o.capital || 0) : 0); g.capitalSpent += capital; const cy = Math.min(g.years - 1, Math.floor(day / Y)); g.capitalByYear[cy] = (g.capitalByYear[cy] || 0) + capital + (o.oneOffRunning || 0);
  if (o.kind !== 'nothing') { g.spec = s; C.applyChange(g.h, s);
    // recruiting abroad is paid now, out of this year's money (training places are already in the yearly running plan)
    const intl = (o.cohorts || []).reduce((a, c) => a + (c.kind === 'intl' ? c.n * g.D.n('intl_cost') / 1e6 : 0), 0); if (intl && g.h.sim.money) g.h.sim.money.left -= intl; }
  return g;
};
// ---- pressure: calls that tempt the player (A5). Giving in is an ordinary change to the system, so it shows in the results.
// Text is in v1/news.json; this only says when a call comes and what giving in does.
C.NI.call = function (g, removed) {
  const D = g.D, day = C.NI.day(g), y = Math.max(0, Math.floor((day - 1) / Y));
  if (removed && removed.length) { const r = removed[0]; return { id: 'keep_open', site: r.node.site, name: siteName(D, r.node.site), give: spec => { if (!spec.nodes.some(n => n.type === 'hospital' && n.site === r.node.site)) spec.nodes.push(clone(r.node)); else { const h = hospitals(spec).find(n => n.site === r.node.site); h.wards = clone(r.node.wards); } return spec; } }; }
  const st = C.NI.stretched(g, y); if (!st.length || g.calls.length * 2 > y) return null;
  const quiet = st[st.length - 1], beds = D.n('ni_call_beds');
  // at most one call every two years (grade D pacing). A call comes in a bad year (some hospital overflowing on more than a fifth of days): beds demanded at a local hospital that is not the one under pressure
  if (st[0].over < D.n('ni_call_over_share') || quiet.at === st[0].at) return null;
  return { id: 'local_beds', site: quiet.at, name: siteName(D, quiet.at), worst: siteName(D, st[0].at), beds, give: spec => { addBeds(quiet.at, beds)(spec); spec.staff = Object.assign({}, spec.staff, { agency: true, fund_need: true }); return spec; } };
};
C.NI.answerCall = function (g, call, giveIn) { g.calls.push({ d: C.NI.day(g), id: call.id, site: call.site, gaveIn: !!giveIn });
  if (!giveIn) return; const before = clone(g.spec), s = call.give(clone(g.spec)); g.capitalSpent += Math.max(0, C.capital(s, g.D).total - C.capital(before, g.D).total); g.spec = s; C.applyChange(g.h, s);
  g.gaveIn.push({ d: C.NI.day(g), id: call.id, name: call.name, capital: Math.round(Math.max(0, C.capital(s, g.D).total - C.capital(before, g.D).total)), yearly: Math.round(C.runningPlan(s, g.D).cost - C.runningPlan(before, g.D).cost) }); };
// ---- the end: grades against NI today with no decisions (the same seed and events)
C.NI.finish = function (g) { const res = g.h.finish(), D = g.D, par = C.simulate(Object.assign(clone(D.par), { seed: g.spec.seed, events: g.spec.events }), D, { keep: () => false });
  res.events = g.log; res.par = par.summary; res.parSim = par.sim; res.score = C.score(res.summary, par.summary, D); res.card = D.templates ? C.reportCard(res.summary, par.summary, D, g.spec.seed || 1) : null; return res; };
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

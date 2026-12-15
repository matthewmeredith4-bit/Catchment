// Design mode's flow (14 Dec 2026, Matt's brief in docs/briefs/2026-12-14-tycoon-and-opening.md):
//   1. "If nothing changes": the first visit opens by running Northern Ireland's real network forward ten years with no
//      action, fast, on the map, then hands over ("Your turn"). It is the same run every grade is measured against (the
//      par), so nothing new is modelled: the figures shown are that run's own yearly results.
//   2. Runs are worked out in short slices, so the page never freezes, and the par run is kept and reused.
//   3. Play during the years: pause a run, "Change something", carry on. The engine already pauses and takes changes
//      (engine/change.js). New beds and new hospitals open after the bank's build times; money spent on buildings is
//      never refunded (the cost grade counts everything built at any point).
//   4. Short scenarios (v1/scenarios.json): NI today, one to three years, one measure, one to three stars.
// Display and flow only: every figure comes from the engine's results or the bank.
(function () {
'use strict';
const X = window.CatchmentV1UI, state = X.state, C = window.CatchmentV1, D = X.D, E = X.E, M = window.CatchmentMotion, Feel = window.CatchmentFeel;
const $ = id => document.getElementById(id), fmt = X.fmt, esc = X.esc, keep = e => e.t !== 'grp';
const auto = !!navigator.webdriver, asked = k => new RegExp('[?&]' + k + '=1').test(location.search);

// ---- a run in slices. steps = [{ day, spec }] in day order (the first at day 0): the system changes at each later step.
X.runAsync = function (steps, opts, done, speed) {
  const o = Object.assign({ keep }, opts || {}), job = { fast: speed !== 'idle', cancelled: false }; let h = null, i = 1;
  const slice = () => { try { work(); } catch (e) { job.failed = true; if (job.onFail) job.onFail(e); if (X.fault) X.fault(e); } }; // a fault never leaves Play spinning
  const work = () => { if (job.cancelled) return; const t0 = performance.now(), ms = job.fast ? 45 : 10;
    if (!h) h = C.startSim(steps[0].spec, D, o);
    else while (performance.now() - t0 < ms) { const stop = i < steps.length ? Math.min(steps[i].day, h.sim.days) : h.sim.days;
      if (h.sim.next >= stop) { if (i < steps.length && steps[i].day < h.sim.days) { C.applyChange(h, steps[i].spec); i++; continue; } break; }
      h.runTo(Math.min(stop, h.sim.next + 15)); }
    if (h.sim.next >= h.sim.days) { const res = h.finish(); res.events = h.events; done(res); return; }
    setTimeout(slice, job.fast ? 0 : 40); };
  setTimeout(slice, 0); return job;
};
const logOf = res => X.addToLog(X.newLog(res.summary.years * 365), res.events);

// ---- the par: NI today's network, same seed and settings, kept with its log (the opening replays it)
const pars = {};
const parSpec = spec => Object.assign({}, D.par, { seed: spec.seed || 1, sensitivity: spec.sensitivity, outbreak: spec.outbreak });
X.parFor = function (spec, years, cb, speed) { const key = [spec.seed || 1, JSON.stringify(spec.sensitivity || null), spec.outbreak || '', years || ''].join('|'); let p = pars[key];
  if (p && p.res) { cb(p); return; }
  if (!p) { p = pars[key] = { waiting: [] }; p.job = X.runAsync([{ day: 0, spec: parSpec(spec) }], years ? { years } : {}, res => { p.res = res; p.log = logOf(res); p.waiting.forEach(f => f(p)); p.waiting = []; }, speed);  p.job.onFail = () => { delete pars[key]; }; }
  if (speed !== 'idle') p.job.fast = true; if (cb) p.waiting.push(cb); };
const plainSpec = () => ({ seed: state.seed });
// the menu is a quiet moment: work the par out there, gently, so the opening and the first Play start at once
window.addEventListener('load', () => { if (!auto) setTimeout(() => X.parFor(plainSpec(), 0, null, 'idle'), 1800); });

// ---- changes part-way through a run
const hosp = s => (s.nodes || []).filter(n => n.type === 'hospital'), rest = s => (s.nodes || []).filter(n => n.type !== 'hospital');
const WARDS = ['ed', 'general', 'icu', 'maternity', 'surgical', 'theatres'];
// how long a change to the hospitals takes to open: nothing when only closing, the bank's minor build time for more
// beds at a hospital that exists, its major build time for a hospital on a new site
function buildDays(prev, next) { if (!C.networkChanged(prev, next)) return 0; const was = {}; hosp(prev).forEach(n => { was[n.site] = n.wards || {}; });
  let grew = false, fresh = false; hosp(next).forEach(n => { const w = was[n.site]; if (!w) { fresh = true; return; } if (WARDS.some(k => (n.wards[k] || 0) > (w[k] || 0))) grew = true; });
  return (fresh ? D.n('build_weeks_major') : grew ? D.n('build_weeks_minor') : 0) * 7; }
// targets = [{ day, spec }]: what the player asked for and when. Staff, care, GPs and ambulances change on the day;
// the hospitals follow when they are built.
function stepsOf(T) { const open = [0]; for (let i = 1; i < T.length; i++) open[i] = Math.max(open[i - 1], T[i].day + buildDays(T[i - 1].spec, T[i].spec));
  const days = Array.from(new Set(T.map(t => t.day).concat(open))).sort((a, b) => a - b);
  return days.map(d => { let a = 0, b = 0; T.forEach((t, i) => { if (t.day <= d) a = i; if (open[i] <= d) b = i; }); return { day: d, spec: Object.assign({}, T[a].spec, { nodes: rest(T[a].spec).concat(hosp(T[b].spec)) }) }; }); }
// everything built at any point: each hospital's wards and each station's ambulances at their largest
function everBuilt(T) { const H = {}, S = {};
  T.forEach(t => (t.spec.nodes || []).forEach(n => { if (n.type === 'hospital') { const h = H[n.site] = H[n.site] || { type: 'hospital', site: n.site, wards: {} }; WARDS.forEach(k => { h.wards[k] = Math.max(h.wards[k] || 0, (n.wards || {})[k] || 0); }); }
    else if (n.type === 'ambulance_station') { const s = S[n.zone] = S[n.zone] || { type: 'ambulance_station', zone: n.zone, vehicles: 0 }; s.vehicles = Math.max(s.vehicles, n.vehicles || 0); } }));
  return { nodes: Object.keys(H).map(k => H[k]).concat(Object.keys(S).map(k => S[k])) }; }
X.designSteps = stepsOf; X.everBuilt = everBuilt;

let targets = null, scn = null; // scn: the scenario being played, or null in Design
const years = () => scn ? D.n(scn.years_key) : 0, lastOf = () => (years() || D.n('sim_years')) * 365 - 1;
const playWord = () => scn ? 'Play ' + X.count(years(), 'year') : 'Play 10 years';

function play() {
  if (state.opening) return;
  const spec = X.spec(), errs = C.validate(spec, D); if (errs.length) { X.say(errs.join(' ')); return; }
  const mid = state.mid; targets = mid && targets ? targets.filter(t => t.day < mid.day).concat([{ day: mid.day, spec }]) : [{ day: 0, spec }];
  const o = years() ? { years: years() } : {}; if (targets.length > 1) o.builtSpec = everBuilt(targets);
  X.playBusy(true);
  X.runAsync(stepsOf(targets), o, res => X.parFor(spec, years(), par => { X.playBusy(false);
    res.par = par.res.summary; res.score = C.score(res.summary, par.res.summary, D); res.errors = [];
    try { res.card = D.templates && !scn ? C.reportCard(res.summary, par.res.summary, D, spec.seed || 1) : null; } catch (e) { res.card = null; }
    if (scn) res.scenario = scenarioResult(res, logOf(res), par);
    if (state.game !== (scn ? scn.id : 'design')) return; // the player left while it was working
    // the top bar sets the day's figure beside the same day in today's network left alone (the par's own log)
    X.topPar = d => { const W = par.log.ward[d]; if (!W || state.focus) return ''; let long = 0, load = 0; Object.keys(W).forEach(id => { long += W[id].long; load += W[id].ed[0]; }); return load ? ' · NI today ' + Math.round(long / load * 100) + '%' : ''; };
    Feel.haptic('bump'); state.day0 = mid ? mid.day : 0; endMid(); X.startReplay(res, logOf(res)); state.day0 = 0;
    if (mid) { const f = res.summary.firsts.ae_overflow; if (f && f.d <= mid.day) state.seenFirst = true; } // a run carried on does not stop again at a first overflow already seen
    if (scn && res.scenario.stars > ((X.store.get('stars') || {})[scn.id] || 0)) { const s = X.store.get('stars') || {}; s[scn.id] = res.scenario.stars; X.store.set('stars', s); } }));
}

// ---- "Change something": pause where the run is, plan, carry on
let midIntro = null;
function endMid() { if (state.mid) { if (midIntro) X.planIntro = midIntro; else delete X.planIntro; } state.mid = null; delete X.planTop; delete X.refuse; X.playLabel = playWord(); $('btnToday').hidden = !!scn; $('btnClear').hidden = false; }
function startMid() { if (!state.run || state.mode !== 'replay' || !targets) return; state.playing = false; $('banner').hidden = true;
  state.mid = { day: Math.min(state.day, lastOf() - 1) }; state.mode = 'plan'; state.report = false; state.sel = null; X.playLabel = 'Carry on'; midIntro = X.planIntro; X.planIntro = 'Tap a hospital to change it, or pick a tool below.'; $('btnToday').hidden = true; $('btnClear').hidden = true;
  const before = targets.filter(t => t.day < state.mid.day), budget = () => X.budgetFor();
  X.refuse = () => C.capital(everBuilt(before.concat([{ day: state.mid.day, spec: X.spec() }])), D).total > budget() + 1e-6 ? 'That would take everything built so far over the build budget of ' + X.money(budget()) + '. Closing a hospital part-way through does not give its building money back.' : false;
  X.planTop = box => { const p = document.createElement('p'); p.id = 'midLine'; p.className = 'mid-line';
    p.innerHTML = '<b>' + esc(X.dateOf(state.mid.day)) + '.</b> Change what you like, then press <b>Carry on</b>. Staff, care, GPs and ambulances change at once. More beds open after ' + X.fig('build_weeks_minor', D.n('build_weeks_minor') + ' weeks') + ', a hospital on a new site after ' + X.fig('build_weeks_major', D.n('build_weeks_major') + ' weeks') + '. Building money already spent is not refunded. <button class="small quiet" id="btnMidCancel">Carry on unchanged</button>';
    box.appendChild(p); p.querySelector('#btnMidCancel').onclick = cancelMid; };
  X.draw(); if (X.sheet && (X.sheet.state === 'peek' || X.sheet.state === 'hidden')) X.sheet.set('half'); }
function cancelMid() { const t = targets[targets.length - 1]; endMid(); X.load(t.spec, true); state.history = []; state.mode = 'replay'; X.draw(); }
X.startMid = startMid;
$('btnChange').onclick = startMid;
// the button shows in Design and the scenarios, while a run is under way
X.headerExtra.push(() => { const b = $('btnChange'), on = !!targets && !state.opening && state.mode === 'replay' && !!state.run && !state.report && state.day < lastOf() && (state.game === 'design' || !!scn); if (b.hidden === on) b.hidden = !on; });
function fresh() { targets = null; endMid(); X.backToPlan(); }

// ---- "If nothing changes"
const TODAY_INTRO = 'This is Northern Ireland today. Tap a hospital to change it, or pick a tool below, then press <b>Play 10 years</b>.';
X.loadExtra.push(spec => { if (X.planIntro === TODAY_INTRO && !spec.nodes.some(n => n.type === 'hospital')) delete X.planIntro; }); // Clear empties the map: the line follows
const SECONDS = 20, box = $('nothing');
const wantOpening = () => !scn && (asked('nothing') || (!auto && !X.store.get('seen_nothing')));
function yearLine(s, y) { return '<span class="nothing-year">Year ' + (y + 1) + '</span><span class="nothing-figure"><b id="nothingPc">' + Math.round(s.waits.by_year[y] * 100) + '%</b> of A&E patients wait over 12 hours this year</span>'; }
function opening() { state.opening = true; X.load(E.par, true); state.history = []; document.body.classList.add('opening');
  box.hidden = false; box.className = 'nothing'; box.innerHTML = '<p class="nothing-kicker">If nothing changes</p><p class="nothing-line" id="nothingLine">Northern Ireland today, left as it is for ten years.</p><button id="nothingSkip" class="small quiet">Skip</button>';
  $('nothingSkip').onclick = () => leave(true);
  ['btnToday', 'btnClear', 'btnUndo', 'btnPlay'].forEach(k => { $(k).hidden = true; }); X.draw();
  X.parFor(plainSpec(), 0, par => { if (!state.opening || state.game !== 'design') return; const s = par.res.summary; let shown = -1;
    X.noFirstStop = true; X.ownStops = true; X.onSkip = () => finish(par); X.onEnd = () => finish(par); X.backHandler = () => leave(true);
    X.replayPanel = b => { b.innerHTML = '<h2>If nothing changes</h2><p>This is Northern Ireland\'s real network today, run forward ten years with nothing added and nothing closed. The population grows older each year (NISRA projections); budgets and staff stay as they are.</p>'; };
    X.speeds = { 1: par.log.days / SECONDS, 2: par.log.days / SECONDS * 2, 4: par.log.days / SECONDS * 4 };
    X.dayHooks.push(d => { const y = Math.min(s.years - 1, Math.floor(d / 365)); if (y === shown || !state.opening) return; const from = shown < 0 ? null : Math.round(s.waits.by_year[shown] * 100); shown = y;
      $('nothingLine').innerHTML = yearLine(s, y); if (from != null) X.roll($('nothingPc'), from, Math.round(s.waits.by_year[y] * 100), v => Math.round(v) + '%'); });
    state.day0 = 0; state.speed = X.speeds[1]; X.startReplay(par.res, par.log); state.speed = X.speeds[1]; X.draw(); });
}
// the end of the run: what ten years did, in three lines, then the player's turn
function finish(par) { if (!state.opening || box.classList.contains('done')) return; const s = par.res.summary, n = s.years - 1, pc = v => Math.round(v * 100) + '%', why = 'From the model: Northern Ireland\'s real network today run forward with nothing changed. The model is checked against real figures on the Sources and method sheet.';
  state.day = X.lastDay(); state.playing = false; state.report = false; state.sel = null;
  const row = (label, a, b, rule) => '<tr><td>' + label + '</td><td>' + a + '</td><td class="arrow" aria-hidden="true">→</td><td>' + X.figRule(rule, '<b>' + b + '</b>', why) + '</td></tr>';
  box.className = 'nothing done'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Ten years on, if nothing changes');
  box.innerHTML = '<p class="nothing-kicker">If nothing changes</p><h2 class="nothing-head">Ten years on</h2><table class="nothing-table"><tr><th></th><th>Year 1</th><th></th><th>Year ' + s.years + '</th></tr>'
    + row('A&E patients waiting over 12 hours, across the year', pc(s.waits.by_year[0]), pc(s.waits.by_year[n]), 'R13,R28')
    + (s.planned ? row('Planned-surgery waiting list', fmt(s.planned.list_start), fmt(s.planned.list_end), 'R28') : '')
    + (s.care && s.care.delayed_by_year.length ? row('Beds held by people waiting for care', fmt(s.care.delayed_by_year[0]), fmt(s.care.delayed_by_year[n]), 'R24,R28') : '')
    + '</table><p class="soft">Nothing was closed or cut: the population aged and nothing was added. These are the model\'s figures, not a forecast: it has no staff leaving, which would make things worse, and its waiting list grows faster than the real one has (see Sources and method).</p>'
    + '<div class="nothing-buttons"><button id="nothingFix" class="main">Your turn: fix today\'s system</button><button id="nothingScratch">Build from scratch</button></div>';
  $('nothingFix').onclick = () => leave(true); $('nothingScratch').onclick = () => leave(false); X.draw(); const f = $('nothingFix'); if (f && !auto) f.focus(); }
function leave(withToday) { if (!state.opening) return; state.opening = false; X.store.set('seen_nothing', 1); document.body.classList.remove('opening'); box.hidden = true; box.innerHTML = '';
  ['noFirstStop', 'ownStops', 'onSkip', 'onEnd', 'replayPanel', 'speeds'].forEach(k => { delete X[k]; }); X.dayHooks.length = 0; X.backHandler = fresh;
  ['btnToday', 'btnClear', 'btnUndo', 'btnPlay'].forEach(k => { $(k).hidden = false; });
  state.run = null; state.mode = 'plan'; state.playing = false; state.report = false; state.day = 0; state.speed = X.SPEEDS[1]; $('banner').hidden = true;
  X.load(withToday ? E.par : { nodes: [] }, true); state.history = [];
  if (withToday) X.planIntro = TODAY_INTRO; else delete X.planIntro;
  X.draw(); }
X.nothing = { open: opening, leave, showing: () => !!state.opening };
X.onLeaveDesign = () => { if (state.opening) { state.opening = false; document.body.classList.remove('opening'); box.hidden = true; } };

// ---- the modes
function common() { targets = null; state.mid = null; state.opening = false; box.hidden = true; document.body.classList.remove('opening'); X.playMode = play; X.backHandler = fresh; X.playLabel = playWord(); X.onLeave = X.onLeaveDesign; }
X.modes.design = { start() { scn = null; common(); X.planFoot = b => { if (state.mid) return; const q = document.createElement('button'); q.className = 'quiet small'; q.id = 'btnNothing'; q.textContent = 'See what happens if nothing changes'; q.onclick = opening; b.appendChild(q); };
  // later visits start where the first one leaves the player, at today's network (the checks start from an empty board)
  if (wantOpening()) opening(); else if (!auto) { X.load(E.par, true); state.history = []; X.planIntro = TODAY_INTRO; } } };

// ---- short scenarios
const SC = (E.scenarios && E.scenarios.scenarios) || [];
X.scenarios = SC.map(s => ({ id: s.id, name: s.name, line: s.line, goal: s.goal, stars: () => (X.store.get('stars') || {})[s.id] || 0 }));
// the one measure a scenario is scored on, from a run's summary and log
function measure(s, res, log) { if (s.measure === 'list_end') return res.summary.planned.list_end; if (s.measure === 'cat2_min') return res.summary.response.cat2_mean_min;
  let long = 0, load = 0; for (let d = 0; d < log.days; d++) { const W = log.ward[d] || {}; Object.keys(W).forEach(id => { if (X.siteTrust(id) !== s.focus) return; long += W[id].long; load += W[id].ed[0]; }); } return load ? long / load : 0; }
function scenarioResult(res, log, par) { const you = measure(scn, res, log), ni = measure(scn, par.res, par.log), ratio = ni > 0 ? you / ni : 1;
  return { you, ni, ratio, stars: ratio < 0.995 /* a rounding difference is not a win */ ? (ratio <= D.n('grade_a_ratio') ? 3 : ratio <= D.n('grade_b_ratio') ? 2 : 1) : 0 }; }
const showM = (s, v) => s.measure === 'area_long_waits' ? (v * 100).toFixed(1) + '%' : s.measure === 'cat2_min' ? (+v).toFixed(1) : fmt(v);
const starsHtml = n => '<span class="stars" role="img" aria-label="' + n + ' of 3 stars">' + [0, 1, 2].map(i => '<i class="star' + (i < n ? ' on' : '') + '"></i>').join('') + '</span>';
X.starsHtml = starsHtml;
SC.forEach(s => { X.modes[s.id] = { start() { scn = s; common(); X.load(E.par, true); state.history = []; X.planIntro = s.intro; $('btnToday').hidden = true; if (s.focus) X.setFocus(s.focus);
  X.reportHead = R => { const r = R.res.scenario; return !r ? '' : r.stars ? ['', 'One star', 'Two stars', 'Three stars'][r.stars] : 'No star this time'; };
  X.reportTop = R => { const r = R.res.scenario; if (!r) return ''; const pc = Math.round(Math.abs(1 - r.ratio) * 100);
    return '<div id="scenarioResult" class="scenario-result">' + starsHtml(r.stars) + '<p><b>' + showM(s, r.you) + '</b> ' + esc(s.what) + '. Today\'s network left alone: ' + X.figRule('R13,R21', showM(s, r.ni), 'Northern Ireland\'s real network run through the same model, the same months and the same luck, with nothing changed.') + '. '
      + (r.stars ? 'That is ' + pc + '% better.' : r.ratio > 1 && pc ? 'That is ' + pc + '% worse.' : 'About the same as leaving it alone.') + '</p><p class="soft">One star for beating today\'s network, two at ' + X.fig('grade_b_ratio', Math.round((1 - D.n('grade_b_ratio')) * 100) + '% better') + ', three at ' + X.fig('grade_a_ratio', Math.round((1 - D.n('grade_a_ratio')) * 100) + '% better') + '.</p><p class="soft">The four grades below are for the whole of Northern Ireland over the same time.</p></div>'; }; } }; });
})();

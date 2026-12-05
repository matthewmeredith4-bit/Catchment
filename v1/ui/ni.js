// Northern Ireland mode on the page (A4, A5, A11). Start from NI today, play a year, then a decision round: a short report
// against last year and NI's real figures, any call that came in, and 3-5 options with their cost, delay and source on tap.
// "Go back to planning" returns to the map with the build tools; the options are shortcuts that change the same map.
// The engine side (what each option changes and costs) is in engine/nimode.js.
(function () {
'use strict';
const C = window.CatchmentV1, X = window.CatchmentV1UI, D = X.D, E = X.E, state = X.state, fmt = X.fmt, money = X.money, $ = id => document.getElementById(id), esc = X.esc;
const N = E.news, Y = 365, clone = o => JSON.parse(JSON.stringify(o));
let G = null;
const callerFor = site => X.news.pick(N.callers, site.length * 7);
function fundLeft() { return G ? G.fund - G.capitalSpent : C.NI.capitalFund(D); }
X.modes.ni = {
  start() { G = null; X.load(E.par, true); state.history = []; X.news.on = true; X.news.clear(); setup(); },
  resume(extra) { /* a saved Northern Ireland game is replayed from its decisions: same seed, same choices, same result */
    if (!extra || !extra.decisions) return; X.say('Replaying your saved decisions…'); setTimeout(() => replaySaved(extra), 30); }
};
function setup() {
  X.playLabel = 'Start year 1'; X.budgetLabel = 'Capital fund'; X.budgetText = () => X.figRule('', money(Math.max(0, fundLeft() - (state.mode === 'plan' && G ? Math.max(0, C.capital(X.spec(), D).total - C.capital(G.spec, D).total) : 0))) + ' left', X.budgetWhy); X.budgetWhy = 'The capital fund is money for building over the ten years. It starts at the value of today\'s hospitals and stations (already spent) plus the fund for new building; what is left is shown at each decision.';
  X.planIntro = 'This is Northern Ireland\'s real network today. Press <b>Start year 1</b>: the year plays, then you make one decision. You can change the map first if you like: tap a hospital.'; X.parLabel = 'NI today, no decisions'; X.noMoving = false;
  X.buildBudget = () => (G ? C.capital(G.spec, D).total : C.capital(E.par, D).total) + fundLeft();
  $('btnToday').hidden = true; $('btnClear').hidden = true;
  X.dayHooks.push(X.news.dayHook);
  // changes are made at the end of each year, so Play is hidden while a year runs
  X.afterDraw = () => { if (G && state.mode !== 'plan') $('btnPlay').hidden = true; else $('btnPlay').hidden = false; };
  X.playMode = () => { if (!G) { G = C.NI.start(D, { seed: state.seed }); segment(); } else finishPlanning(); };
  X.onEnd = () => { if (!G || G.busy) return; if (G.shownAt === C.NI.day(G) && !C.NI.done(G)) { $('decision').hidden = false; return; } if (C.NI.done(G) && G.res) { state.report = true; X.draw(); return; } if (C.NI.done(G)) return finishGame(); round(); };
  X.replayPanel = box => { if (G && G.res) return null; if (state.sel && !state.report && state.run.log.ward[state.day][state.sel]) { X.dayPanel(box); return; }
    box.innerHTML = '<h2>Year ' + (Math.floor(state.day / Y) + 1) + '</h2><p>Northern Ireland, as you run it. Tap a hospital to see its day. The year ends with a decision.</p>' + decisionsSoFar(); };
  X.saveState = () => G ? { seed: G.spec.seed, decisions: G.saved || [] } : null;
  X.reportTop = R => realLine(R) + decisionsSoFar();
}
// ---- running a year: the engine runs ahead to the next stop; the replay then plays it
function segment() {
  X.playBusy(true);
  G.busy = true; setTimeout(() => { const before = G.log.length, from = C.NI.day(G); G.stop = C.NI.run(G); G.busy = false; X.playBusy(false);
    if (!state.run || !G.logIndex) { G.logIndex = X.newLog(G.h.sim.days); }
    X.addToLog(G.logIndex, G.log.slice(before)); G.logIndex.until = Math.max(0, C.NI.day(G) - 1);
    if (!state.run) { state.day0 = 0; X.startReplay({ events: G.log, summary: null }, G.logIndex); }
    else { state.run.log = G.logIndex; state.mode = 'replay'; state.day = from; state.report = false; state.playing = true; X.ticks(); X.draw(); X.tick(); } }, 30);
}
// ---- the decision round
const pc = v => (v * 100).toFixed(1) + '%', num = v => fmt(v);
const ROWS = [['long_wait_share', 'A&E patients over 12 hours', pc, 'lower'], ['cat2_min', 'Category 2 ambulance response (mean)', v => v.toFixed(0) + ' min', 'lower'], ['delayed_beds', 'Beds held by patients waiting for care', num, 'lower'], ['list_end', 'Planned-surgery waiting list', num, 'lower'], ['mh_days', 'Days people in crisis waited in A&E for a bed', num, 'lower'], ['deaths', 'Deaths the game counts', num, 'lower'], ['running_cost_m', 'Everything spent on running the system', v => money(v), 'lower']];
function yearTable(y) { const sim = G.h.sim, now = C.NI.yearMetrics(sim, y), prev = y > 0 ? C.NI.yearMetrics(sim, y - 1) : null, real = C.NI.real(D), partial = G.stop.kind === 'event';
  const cmp = (a, b, fa, fb) => b == null ? '' : a < b ? ' <span class="better">down from ' + fb + ', better</span>' : a > b ? ' <span class="worse">up from ' + fb + ', worse</span>' : ' <span class="soft">no change</span>';
  const realOf = { long_wait_share: X.fig('real_ed_12h_type1', pc(real.long_wait_share)), cat2_min: X.fig('real_cat2_mean', real.cat2_min.toFixed(0) + ' min'), delayed_beds: X.fig('real_delayed_beds', num(real.delayed_beds)), list_end: X.fig('real_list_growth', 'growing by ' + num(real.list_growth) + ' a year') };
  return '<table id="yearReport"><tr><th></th><th>Year ' + (y + 1) + (partial ? ' so far' : '') + '</th><th>NI real, 2025/26</th></tr>' + ROWS.map(r => { const f = r[2]; return '<tr><td>' + r[1] + '</td><td>' + f(now[r[0]]) + (prev && !partial ? cmp(now[r[0]], prev[r[0]], f(now[r[0]]), f(prev[r[0]])) : '') + '</td><td>' + (realOf[r[0]] || '–') + '</td></tr>'; }).join('') + '</table>'
    + '<p class="soft">' + (prev ? 'Each figure is compared with last year. ' : 'This is the first year, so there is no last year to compare with. ') + 'Real figures are Northern Ireland\'s for 2025/26 (year 1 of the game is that year); the 12-hour figure is Type 1 A&Es, like the model\'s. The last row is everything the system spent this year; the running budget covers staff, social care and theatres only, so it is smaller.</p>'; }
function minorEvents(y) { const L = G.logIndex, out = []; for (let d = y * Y; d <= Math.min(L.until, L.days - 1); d++) (L.events[d] || []).forEach(e => out.push(e.label + (e.at ? ' at ' + X.siteName(e.at) : '') + ' (' + X.dateOf(d) + ')')); return out; }
function round() {
  const day = C.NI.day(G), y = Math.max(0, Math.floor((day - 1) / Y)), st = G.stop, opts = C.NI.options(G), call = G.pendingCall || C.NI.call(G); G.pendingCall = null; G.opts = opts; G.call = call; G.shownAt = day;
  const ev = st.kind === 'event' ? st.event : null, evText = ev ? (ev.kind === 'failing' ? X.siteName(ev.at) + ' has overflowed every day for ' + D.n('ni_failing_days') + ' days: a service is failing.' : ev.kind === 'outbreak' ? 'An outbreak has reached hospital.' : (ev.label + ': ' + ev.text)) : '';
  const box = $('decisionInner'), minor = minorEvents(y), m0 = C.NI.yearMetrics(G.h.sim, y), m1 = y > 0 ? C.NI.yearMetrics(G.h.sim, y - 1) : null;
  // a headline for the year: praise for a better year, criticism for a worse one
  if (!ev && m1) { const better = (m0.long_wait_share < m1.long_wait_share) + (m0.deaths < m1.deaths) + (m0.list_end - m1.list_end < (m1.list_end - (y > 1 ? C.NI.yearMetrics(G.h.sim, y - 2).list_end : 82000))); X.news.headline(better >= 2 ? 'good_year' : 'bad_year', { seed: y }, better >= 2 ? 'good' : 'bad'); }
  const left = fundLeft(), R = C.runningPlan(G.spec, D, day), best = m1 ? (m0.long_wait_share < m1.long_wait_share ? 'A&E waits over 12 hours fell to ' + pc(m0.long_wait_share) + ' (from ' + pc(m1.long_wait_share) + ').' : m0.long_wait_share > m1.long_wait_share ? 'A&E waits over 12 hours rose to ' + pc(m0.long_wait_share) + ' (from ' + pc(m1.long_wait_share) + ').' : 'A&E waits over 12 hours stayed at ' + pc(m0.long_wait_share) + '.') : pc(m0.long_wait_share) + ' of A&E patients waited over 12 hours' + (st.kind === 'event' ? ' so far this year.' : ' this year.');
  let h = '<div class="decision-bar"><button class="small" id="decMenu">Menu</button> <button class="small" id="decSave">Save</button> <span id="decMsg" class="soft"></span></div><p class="memo-kicker">' + (ev ? 'Major event · ' + X.dateOf(st.d) : 'Decision ' + (y + 1) + ' of ' + (G.years - 1) + ' at the year end') + '</p><h2>' + (ev ? 'Major event, ' + X.dateOf(st.d) : 'End of year ' + (y + 1)) + '</h2>' + (ev ? '<p id="majorEvent"><b>' + esc(evText) + '</b> Decide now, or carry on as you are.</p>' : '')
    + '<p id="roundLine">' + best + ' Capital fund left: <b>' + money(left) + '</b>. Running budget: ' + money(R.cost) + ' of ' + money(R.budget) + ' a year committed.' + (G.pending.length ? ' On the way: ' + esc(G.pending.map(p => p.label + ' (' + X.dateOf(p.day) + ')').join('; ')) + '.' : '') + '</p><div class="decision-cols"><div class="decision-choose">';
  if (call) { const T = N.calls[call.id], v = { caller: callerFor(call.site), hospital: call.name, beds: call.beds, worst: call.worst };
    h += '<div class="call-box" id="callBox"><p class="call-from">Phone call</p><p>' + esc(X.news.fill(T.text, v)) + '</p><button id="callGive">' + esc(X.news.fill(T.give, v)) + '</button> <button id="callHold">' + esc(X.news.fill(T.hold, v)) + '</button></div>'; }
  h += '<h3>' + (call ? 'Then choose one' : 'Choose one') + '</h3><div id="options">' + opts.map((o, i) => '<div class="option-card' + (o.ok ? '' : ' off') + '"><button class="option" data-option="' + o.id + '"' + (o.ok ? '' : ' disabled') + '><span class="name">' + esc(o.name) + '</span><span class="meta">' + esc(o.line) + '</span><span class="meta cost">' + costText(o) + ' · Takes: ' + esc(o.delay) + '</span>' + (o.ok ? '' : '<span class="meta why">' + esc(o.why) + '</span>') + '</button>' + (o.keys.length ? '<button class="small quiet option-src-btn" data-src="' + i + '" aria-expanded="false">Sources</button><div class="option-src" id="src' + i + '" hidden>' + sources(o) + '</div>' : '') + '</div>').join('') + '</div></div>'
    + '<div class="decision-report"><h3>The year in figures</h3>' + yearTable(y) + (minor.length ? '<p class="soft" id="minorEvents">Smaller events this year: ' + esc(minor.slice(0, 8).join('; ')) + (minor.length > 8 ? '; and ' + (minor.length - 8) + ' more' : '') + '.</p>' : '') + '</div></div>';
  box.innerHTML = h; $('decision').hidden = false; $('decision').scrollTop = 0; state.playing = false;
  $('decMenu').onclick = () => X.showMenu(); $('decSave').onclick = () => { X.save(); $('decMsg').textContent = state.msg || ''; }; // the decision screen covers the header, so it carries its own Menu and Save
  box.querySelectorAll('.option-src-btn').forEach(b => { b.onclick = () => { const s = $('src' + b.dataset.src); s.hidden = !s.hidden; b.setAttribute('aria-expanded', s.hidden ? 'false' : 'true'); }; });
  const optsEl = box.querySelectorAll('.option'); if (call) optsEl.forEach(b => { b.dataset.wait = '1'; });
  if (call) { const answer = give => { C.NI.answerCall(G, call, give); record({ call: call.id, site: call.site, give }); $('callBox').innerHTML = '<p>' + (give ? 'You gave in. It shows in the results.' : 'You held firm.') + '</p>'; if (give) X.news.headline(call.id === 'keep_open' ? 'closure' : 'praise_beds', { hospital: call.name }, 'good'); };
    $('callGive').onclick = () => answer(true); $('callHold').onclick = () => answer(false); }
  optsEl.forEach(b => { b.onclick = () => { if ($('callGive') && !$('callBox').textContent.match(/gave in|held firm/)) { X.say('Answer the call first.'); $('callBox').classList.add('on'); return; } const o = opts.find(k => k.id === b.dataset.option); choose(o); if (o && X.slip) X.slip({ kind: 'stamp', paper: 'Approved', text: o.name, ms: 3200 }); }; });
}
const costText = o => o.kind === 'nothing' ? 'Costs nothing' : o.kind === 'plan' ? 'Cost: shown for each change on the map' : 'Cost: ' + [o.capital ? money(o.capital) + ' to build' : '', o.oneOffRunning ? money(o.oneOffRunning) + ' once (training or recruiting)' : '', o.yearly ? money(o.yearly) + ' a year from then on' : ''].filter(Boolean).join(' + ');
function sources(o) { return o.keys.map(k => X.srcLine(k)).join('') + (o.rules.length ? '<div>Effect in the engine: rule ' + o.rules.join(', ') + ' (' + o.rules.map(r => esc((D.rules[r] || {}).strength || '')).join(', ') + ')</div>' : ''); }
function record(x) { (G.saved = G.saved || []).push(Object.assign({ d: C.NI.day(G) }, x)); }
function choose(o) { $('decision').hidden = true;
  if (o.kind === 'plan') { G.planFrom = clone(G.spec); X.load(G.spec, true); state.history = []; state.mode = 'plan'; state.playing = false; state.tab = 'hospitals'; X.playLabel = 'Finish planning and carry on'; X.news.clear(); $('infocard').hidden = true; X.planIntro = 'Change the map: tap a hospital to add or remove beds, or use the tabs. Then press <b>Finish planning and carry on</b>. New beds are staffed by agency until staff are found.'; X.say(''); X.draw(); return; }
  C.NI.choose(G, o); record({ option: o.id });
  if (o.kind === 'beds') X.news.headline('praise_beds', { hospital: X.siteName(G.spec.nodes.find(n => n.type === 'hospital').site) }, 'good'); if (o.kind === 'staff' || o.kind === 'gp') X.news.headline('praise_staff', {}, 'good'); if (o.kind === 'care') X.news.headline('praise_care', {}, 'good');
  next(); }
function next() { if (C.NI.done(G)) return finishGame(); segment(); }
// planning: the map's changes become the system from today; closing a hospital or an A&E brings a call next round
function finishPlanning() { const s = X.spec(), before = G.planFrom || G.spec, errs = C.validate(Object.assign({}, s, { staff: Object.assign({}, before.staff, s.staff, { cohorts: (before.staff || {}).cohorts, agency: true, fund_need: true }) }), D).filter(e => !/build budget/.test(e));
  s.staff = Object.assign({}, before.staff, { agency: true, fund_need: true, cohorts: (before.staff || {}).cohorts }); s.seed = before.seed; s.events = before.events; s.name = before.name;
  if (errs.length) { X.say(errs.join(' ')); return; }
  const AR = C.NI.agencyRoom(G, s), AR0 = C.NI.agencyRoom(G); if (AR.used > AR.room + 1e-6 && AR.used > AR0.used + 1e-6) { X.say('These changes need ' + fmt(AR.used) + ' agency nurses, and agencies can supply about ' + fmt(AR.room) + ' in all. Add fewer beds, or train or recruit nurses first.'); return; }
  const removed = (before.nodes || []).filter(n => n.type === 'hospital').filter(n => { const now = s.nodes.find(q => q.type === 'hospital' && q.site === n.site); return !now || ((n.wards.ed | 0) > 0 && !((now.wards.ed | 0) > 0)); }).map(node => ({ node }));
  C.NI.choose(G, { id: 'plan', kind: 'plan', name: 'Planning changes' }, s); record({ plan: s, removed });
  if (removed.length) { G.pendingCall = C.NI.call(G, removed); X.news.headline('closure', { hospital: X.siteName(removed[0].node.site) }, 'bad'); }
  X.playLabel = 'Start year 1'; state.mode = 'replay'; state.sel = null; next(); }
// ---- the end: grades against NI today with no decisions, and the line on what really happened
function finishGame() { X.playBusy(true); setTimeout(() => { G.res = C.NI.finish(G); X.playBusy(false); state.run.res = G.res; state.run.log = G.logIndex; G.logIndex.until = null; X.replayPanel = null; state.report = true; state.playing = false; state.sel = null; X.draw(); }, 30); }
function realLine(R) { if (!G || !G.res) return ''; const s = R.res.summary, real = C.NI.real(D), y1 = C.NI.yearMetrics(G.h.sim, 0), y10 = C.NI.yearMetrics(G.h.sim, G.h.sim.years - 1), p10 = C.NI.yearMetrics(G.res.parSim, G.h.sim.years - 1);
  return '<p id="realLine"><b>Compared with what really happened:</b> in 2025/26 (year 1) ' + pc(real.long_wait_share) + ' of Northern Ireland\'s Type 1 A&E patients waited over 12 hours, the model ' + pc(y1.long_wait_share) + '. By year 10 your system had ' + pc(y10.long_wait_share) + ' (NI today with no decisions: ' + pc(p10.long_wait_share) + ') and a waiting list of ' + fmt(y10.list_end) + ' (' + fmt(p10.list_end) + '). Years 2 to 10 have not happened yet, so beyond year 1 the comparison is with the model\'s NI today, not with real figures.</p>'; }
function decisionsSoFar() { if (!G) return ''; const ds = G.decisions.filter(d => d.id !== 'nothing'), gi = G.gaveIn;
  return '<p id="decisionsList" class="soft">Your decisions: ' + (ds.length ? esc(ds.map(d => d.name + ' (' + X.dateOf(d.d) + ')').join('; ')) : G.res ? 'none' : 'none yet') + '.' + (gi.length ? ' <span id="gaveInLine">You gave in to pressure ' + gi.length + ' time' + (gi.length > 1 ? 's' : '') + ': ' + esc(gi.map(x => (x.id === 'keep_open' ? 'kept ' + x.name + ' as it was' : 'beds at ' + x.name) + ' (' + money(x.capital) + ' to build, ' + money(x.yearly) + ' a year)').join('; ')) + '.</span>' : '') + '</p>'; }
// a saved game: start again with the same seed and make the same choices at the same stops
function replaySaved(extra) { G = C.NI.start(D, { seed: extra.seed || 1 }); const todo = extra.decisions.slice(); if (!todo.length) G.stop = C.NI.run(G); // saved at the first round: run to it
  while (todo.length && !C.NI.done(G)) { G.stop = C.NI.run(G); const here = todo.filter(x => x.d === C.NI.day(G)); if (!here.length) continue;
    here.forEach(x => { todo.splice(todo.indexOf(x), 1); if (x.call) { const c = x.call === 'keep_open' ? G.pendingCall : C.NI.call(G); G.pendingCall = null; if (c) C.NI.answerCall(G, c, x.give); } else if (x.plan) { C.NI.choose(G, { id: 'plan', kind: 'plan', name: 'Planning changes' }, x.plan); if (x.removed && x.removed.length) G.pendingCall = C.NI.call(G, x.removed); } else { const o = C.NI.options(G).find(q => q.id === x.option); if (o) C.NI.choose(G, o); } }); }
  if (extra.decisions.length && !C.NI.done(G)) G.stop = C.NI.run(G); G.saved = extra.decisions.slice(); G.logIndex = X.addToLog(X.newLog(G.h.sim.days), G.log); G.logIndex.until = Math.max(0, C.NI.day(G) - 1); state.day0 = G.logIndex.until; X.startReplay({ events: G.log, summary: null }, G.logIndex); state.playing = false; X.say(''); if (C.NI.done(G)) finishGame(); else round(); }
})();

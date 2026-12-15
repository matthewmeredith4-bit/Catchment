// Northern Ireland mode on the page, 2016 to 2026 (playtest run 1, 6 Dec 2026). The game starts from the network as it was
// in April 2016 and plays one budget year at a time. A year plays on the map with a few issue stops; the year end opens a
// panel that floats beside the map (the map stays live under it): the year's worst problems pinned where they happened,
// the options that were really on the table that year (tick as many as the money allows), a capital scheme placed on the
// map, and a fold-away table of every year so far beside Northern Ireland's real figures.
// The engine side (what each option changes and costs, the money, the par) is in engine/nimode.js.
(function () {
'use strict';
const C = window.CatchmentV1, X = window.CatchmentV1UI, D = X.D, E = X.E, state = X.state, fmt = X.fmt, money = X.money, $ = id => document.getElementById(id), esc = X.esc;
const N = E.news, Y = C.UNITS.daysPerYear, clone = o => JSON.parse(JSON.stringify(o)), P = window.CatchmentFeel.prefs, I = window.CatchmentIcons;
let G = null, R = null; // G: the game; R: the open year-end round { y, basket, focus, call, open }
const date = d => C.NI.date(D, d), label = y => C.NI.label(D, y), YEARS = D.n('sim_years');
const callerFor = site => X.news.pick(N.callers, site.length * 7);
const cssMs = name => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
X.modes.ni = {
  start() { G = null; R = null; X.load(C.NI.startSpec(D, state.seed), true); state.history = []; X.news.on = true; X.news.clear(); setup(); },
  resume(extra) { /* a saved game is replayed from its decisions: same seed, same choices, same result */
    if (!extra || !extra.decisions) return; X.say('Replaying your saved decisions…'); setTimeout(() => replaySaved(extra), 30); }
};
function setup() {
  // pace: the slowest speed is about a week a second, so a year can be watched; the faster two are the usual ones
  X.speeds = { 1: C.UNITS.daysPerWeek, 2: X.SPEEDS[1], 4: X.SPEEDS[4] }; state.speed = X.speeds[1];
  X.skipLabel('Skip to year end'); X.onSkip = skipYear; X.ownStops = true; X.noFirstStop = true; X.noMoving = false;
  X.lastDayOf = () => !G || !G.logIndex ? 0 : G.res ? G.logIndex.days - 1 : Math.max(0, C.NI.day(G) - 1); // the log ends where the engine has got to (bug 12: never the far end of the ten years)
  X.dateLabel = d => date(d); X.playLabel = 'Start ' + label(0); X.parLabel = 'what Northern Ireland really did'; X.planPanel = intro; X.siteClick = () => { if (G) return false; X.say('This is the network as it stood in April 2016. Your changes come at each year end.'); return true; };
  X.budgetLabel = 'Building money'; X.budgetWhy = 'Building money is the Department of Health\'s real capital budget for the year, in today\'s prices. It arrives each 1 April and what is not spent lapses. Running money pays for staff, social care and theatres, and can never be moved into building.';
  X.budgetText = () => { const M = G ? C.NI.money(G) : null, left = M ? Math.max(0, M.capitalLeft - (inScheme() ? C.NI.scheme(G, X.spec()).capital : 0)) : D.ni2016.budget.capital[0]; return X.figRule('R34', money(left) + (G ? ' left for ' + M.label : ' for ' + label(0)), X.budgetWhy); };
  X.buildBudget = () => { if (!G) return C.capital(X.spec(), D).total; const M = C.NI.money(G); return C.capital(G.spec, D).total + M.capitalLeft + M.loanLeft; };
  $('btnToday').hidden = true; $('btnClear').hidden = true; $('btnUndo').hidden = true;
  X.dayHooks.push(X.news.dayHook, issueHook);
  // changes are made at the year end, so the main button is hidden while a year runs
  X.afterDraw = () => { $('btnPlay').hidden = !!G && state.mode !== 'plan'; yearLine(); };
  X.playMode = () => { if (!G) { G = C.NI.start(D, { seed: state.seed }); delete X.planPanel; segment(); } else commissionScheme(); };
  X.onEnd = () => { if (!G || G.busy) return; if (G.res) { state.report = true; X.draw(); return; } if (C.NI.done(G)) return finishGame(); openRound(); };
  X.replayPanel = box => { if (G && G.res) return null; if (state.sel && !state.report && state.run.log.ward[state.day] && state.run.log.ward[state.day][state.sel]) { X.dayPanel(box); return; }
    const y = Math.min(YEARS - 1, Math.floor(state.day / Y)); box.innerHTML = '<h2>' + label(y) + '</h2><p>Year ' + (y + 1) + ' of ' + YEARS + '. Tap a hospital to see its day. The marks on the line above are this year\'s issues; the year ends with your decisions.</p>' + onTheWay() + decisionsSoFar(); };
  X.saveState = () => G ? { v: 2, seed: G.spec.seed, decisions: G.saved || [] } : null;
  X.reportAfter = () => realLine(); X.reportMoreTop = () => decisionsSoFar(); /* the grades first, then the real figures; the list of decisions folds away with the rest */
  X.onLeave = leave; document.body.classList.add('ni-run');
}
function leave() { closeRound(); document.body.classList.remove('ni-run'); const l = $('yearLine'); if (l) l.remove(); X.news.hold(false); G = null; R = null; }
const inScheme = () => !!(R && R.scheme);
function intro(box) { const s = D.ni2016, hs = s.nodes.filter(n => n.type === 'hospital'), beds = hs.reduce((a, n) => a + (n.wards.general | 0) + (n.wards.surgical | 0) + (n.wards.icu | 0) + (n.wards.maternity | 0), 0);
  box.innerHTML = '<h2>Northern Ireland, April 2016</h2><p id="planIntro">This is the real network as it stood on 1 April 2016: ' + hs.length + ' hospitals with about ' + X.figRow('acute_beds_avg_available_ex_western_2016_17', fmt(beds)) + ' beds, ' + X.figRow('care_packages_in_effect_2016', fmt(s.social_care.care_home_places)) + ' care home places and ' + X.figRow('dom_care_clients_2016', fmt(s.social_care.home_care_packages)) + ' people getting home care. You run it for ten years, to March 2026. Real events arrive on their real dates.</p>'
    + '<p>Each 1 April, beds and care places change as they really did that year, whatever you decide, and mostly they fell. Doing nothing follows what really happened; only your decisions can change it.</p>'
    + '<p>Press <b>Start ' + label(0) + '</b>. Each year end shows what went wrong and the options that were really on the table that year. You are graded against what Northern Ireland really did.</p>'
    + '<p class="soft" id="unknown2016">No 2016 figure is published for: ' + esc(s.unknown_2016.join(', ')) + '. Those are kept at today\'s levels. Beds for 2016 are published for the whole system, not hospital by hospital, so every hospital is scaled by the same amount.</p>'; }
// ---- running a year: the engine runs ahead to the year end; the replay then plays it
function segment() {
  X.playBusy(true); G.busy = true; closeRound();
  setTimeout(() => { if (!G) return; const before = G.log.length, from = C.NI.day(G); G.stop = C.NI.run(G); G.busy = false; X.playBusy(false);
    if (!G.logIndex) G.logIndex = X.newLog(G.h.sim.days);
    X.addToLog(G.logIndex, G.log.slice(before)); G.logIndex.until = Math.max(0, C.NI.day(G) - 1); G.issues = issuesFor(Math.floor(from / Y)); G.newsFrom = X.news.log.length;
    if (!state.run) { state.day0 = 0; X.startReplay({ events: G.log, summary: null }, G.logIndex); }
    else { state.run.log = G.logIndex; state.mode = 'replay'; state.day = from; state.report = false; state.sel = null; state.playing = true; X.ticks(); X.draw(); X.tick(); } }, 30);
}
// Skip to year end (bugs 11 and 12): this year only. It does nothing while the engine is working, while a round is open
// or once the game is over; otherwise it goes to the last day the engine has run and opens that year's round (or the report).
function skipYear() { if (!G || G.busy || R || G.res || state.mode !== 'replay') return; hideIssue(); state.day = X.lastDay(); state.playing = false; X.onEnd(); X.draw(); }

// ---- issue stops: the few moments of the year worth stopping for, worst first, at most ni_issue_stops_max a year
function issuesFor(y) { const L = G.logIndex, d0 = y * Y, d1 = Math.min(L.until, d0 + Y - 1), out = []; let first = null, vans = { v: 0 }, held = { v: 0 };
  for (let d = d0; d <= d1; d++) { const W = L.ward[d] || {}; let v = 0, h = 0, worst = null;
    Object.keys(W).forEach(id => { const w = W[id], a = (w.amb || [0])[0]; if (!first && d - d0 >= C.UNITS.daysPerWeek && X.healthOf(w).level === 2) first = { d, at: id, ae: (w.ed[1] || 0) > 0 }; /* not in the year's first week: the year has to be seen to start */ v += a; h += w.g[2] || 0; if (a && (!worst || a > worst.a)) worst = { id, a }; });
    if (v > vans.v) vans = { v, d, at: worst && worst.id }; if (h > held.v) held = { v: h, d };
    (L.events[d] || []).forEach(e => { if (e.name === 'norovirus') return; out.push({ d, sev: e.name === 'note' || e.name === 'buy_ops' ? 1 : e.name === 'real_path' ? 1.2 : 3, title: e.label, text: e.text, at: e.at || null }); }); } // the year's real changes and bought operations are worth a stop only if nothing worse happened
  G.failing.filter(f => f.d >= d0 && f.d <= d1).forEach(f => out.push({ d: f.d, sev: 5, at: f.at, title: 'In your system, ' + X.siteName(f.at) + ' has overflowed every day for ' + D.n('ni_failing_days') + ' days', text: 'More patients arrive each day than the model gives it room to see or find beds for.' }));
  if (first) out.push({ d: first.d, sev: y === 0 ? 4 : 2.5, at: first.at, title: (first.ae ? 'A&E overflowed at ' : 'Wards full at ') + X.siteName(first.at), text: first.ae ? 'More patients than it could see. People wait in A&E when there is no bed to move them to, and ambulances queue outside.' : 'This hospital has no A&E, but its beds are full: patients sent here for a bed wait, and planned operations are put off.' });
  if (vans.v > 0) out.push({ d: vans.d, sev: 2, at: vans.at, title: X.count(vans.v, 'ambulance') + ' held outside A&E', text: 'The year\'s worst day for ambulances: crews waiting to hand over cannot answer the next call.' });
  if (held.v > 0) out.push({ d: held.d, sev: 1.5, title: fmt(held.v) + ' beds held by patients waiting for care', text: 'The year\'s peak: people well enough to leave hospital, waiting for a care home place or care at home.' });
  const seen = {}; return out.sort((a, b) => b.sev - a.sev).filter(i => !seen[i.d] && (seen[i.d] = 1)).slice(0, D.n('ni_issue_stops_max')).sort((a, b) => a.d - b.d); }
// year 1 waits for a tap at each stop; later years carry on by themselves unless the player asks to be stopped (Settings)
const waits = y => P.get('issuePause') === true || (y === 0 && P.get('issuePause') !== false);
function issueHook(d) { if (!G || !G.issues) return; const it = G.issues.find(i => i.d === d && !i.seen); if (!it) return; it.seen = true; const wait = waits(Math.floor(d / Y)); showIssue(it, wait); if (wait) return 'stop'; state.slowUntil = d + 2 * C.UNITS.daysPerWeek; }
let issueTimer = 0;
function showIssue(it, wait) { const b = $('banner'); clearTimeout(issueTimer); X.news.hold(true); b.hidden = false; b.dataset.issue = it.d; if (it.at) b.dataset.hosp = it.at; else delete b.dataset.hosp;
  b.innerHTML = '<b>' + esc(date(it.d)) + ' · ' + esc(it.title) + '.</b> ' + esc(it.text) + (wait ? ' <button class="small" id="bannerOk">Carry on</button>' : '');
  if (wait) { if (it.at && state.hospitals[it.at]) state.sel = it.at; $('bannerOk').onclick = () => { hideIssue(); state.sel = null; state.playing = true; X.draw(); X.tick(); }; }
  else issueTimer = setTimeout(hideIssue, cssMs('--issue-hold') || 4500); }
function hideIssue() { clearTimeout(issueTimer); const b = $('banner'); if (b) { b.hidden = true; delete b.dataset.issue; } X.news.hold(false); }
// the year line: a thin line for the budget year with a mark at each issue; tap a mark to go to that day
function yearLine() { let l = $('yearLine'); if (!G || !G.logIndex || state.mode !== 'replay' || G.res) { if (l) l.hidden = true; return; }
  if (!l) { l = document.createElement('div'); l.id = 'yearLine'; l.className = 'year-line no-sheet-drag'; const w = document.querySelector('#replay .scrub-wrap'); w.parentNode.insertBefore(l, w); }
  const y = Math.min(YEARS - 1, Math.floor(state.day / Y)), sig = y + '|' + (G.issues || []).map(i => i.d).join(); l.hidden = false;
  if (l.dataset.sig !== sig) { l.dataset.sig = sig; l.innerHTML = '<span class="year-name">' + label(y) + '</span><span class="year-track"><i class="year-fill"></i>' + (G.issues || []).map((i, k) => '<button type="button" class="year-mark"' + (i.at ? ' data-hosp="' + i.at + '"' : '') + ' data-k="' + k + '" aria-label="' + esc(date(i.d) + ': ' + i.title) + '" title="' + esc(date(i.d) + ': ' + i.title) + '"></button>').join('') + '</span><span class="year-of">year ' + (y + 1) + ' of ' + YEARS + '</span>';
    l.querySelectorAll('.year-mark').forEach(b => { const i = G.issues[+b.dataset.k]; b.style.left = ((i.d - y * Y) / Y * 100) + '%'; /* where a mark sits along the year is data, not styling */
      b.onclick = () => { if (R || G.busy) return; state.day = Math.min(i.d, X.lastDay()); state.playing = false; i.seen = true; showIssue(i, true); X.draw(); }; }); }
  l.querySelector('.year-fill').style.transform = 'scaleX(' + Math.max(0, Math.min(1, (state.day - y * Y + 1) / Y)).toFixed(4) + ')'; }

// ---- the year-end panel
const pc = v => (v * 100).toFixed(1) + '%', num = v => fmt(v);
const ROWS = [['long_wait_share', 'A&E patients waiting over 12 hours, across the year', pc], ['cat2_min', 'Category 2 ambulance response (mean)', v => v.toFixed(0) + ' min'], ['delayed_beds', 'Beds a day held by patients waiting for care', num], ['list_end', 'Planned-surgery waiting list at the year end', num], ['crew_hours_lost', 'Ambulance crew hours lost outside A&E', num]];
const FMT = { ae_long_waits: pc, delayed_discharge: num, ambulance_delays: num, waiting_list: num };
const realCell = (r, f) => r.v != null ? X.figRow(r.id, f(r.v)) : r.id && D.figures[r.id] ? X.figRow(r.id, 'no published figure') : '<span class="soft">no published figure</span>';
function openRound() { const day = C.NI.day(G), y = Math.max(0, Math.floor((day - 1) / Y)); hideIssue(); X.news.flush(); X.news.hold(true); /* the year's headlines are listed on the panel */
  R = { y, basket: [], focus: null, call: G.pendingCall || null, open: {} }; G.pendingCall = null; state.playing = false;
  const m0 = C.NI.yearMetrics(G.h.sim, y), m1 = y > 0 ? C.NI.yearMetrics(G.h.sim, y - 1) : null;
  if (m1) { const better = (m0.long_wait_share < m1.long_wait_share) + (m0.deaths < m1.deaths) + (m0.cat2_min < m1.cat2_min); X.news.headline(better >= 2 ? 'good_year' : 'bad_year', { seed: y }, better >= 2 ? 'good' : 'bad'); }
  render(); $('decision').hidden = false; $('decision').scrollTop = 0; document.body.classList.add('year-end'); pins(true); X.draw(); }
function closeRound() { $('decision').hidden = true; X.news.hold(false); document.body.classList.remove('year-end'); pins(false); if (R && !R.scheme) R = null; }
const costText = o => o.kind === 'nothing' ? 'Costs nothing new' : o.kind === 'scheme' ? 'Cost: shown as you place it' : o.kind === 'not_modelled' ? '' : 'Cost: ' + ([o.capital ? money(o.capital) + ' building money' : '', o.oneOffRunning ? money(o.oneOffRunning) + ' once (training or recruiting)' : '', o.yearly > 0.5 ? money(o.yearly) + ' a year from then on' : o.yearly < -0.5 ? 'saves ' + money(-o.yearly) + ' a year' : ''].filter(Boolean).join(' + ') || 'nothing new');
function sourceOf(o) { const s = o.source; if (!s || !s.title) return ''; return '<div class="src-line">' + X.stamp(s.grade) + ' <span>Where this option comes from: <a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a> (' + esc(s.year) + ')' + (s.section ? ', ' + esc(s.section) : '') + '</span></div>'; }
function bankLines(o) { return (o.keys || []).map(k => X.srcLine(k)).join('') + (o.costIds || []).filter(id => D.figures[id]).map(id => X.srcLine(id, X.rowSource(id))).join('') + (o.rules && o.rules.length ? '<div class="src-line"><span>Effect in the model: rule ' + o.rules.map(r => X.figRule(r, r)).join(', ') + '</span></div>' : ''); }
function card(o, i) { const off = !o.ok && !o.picked, grey = o.kind === 'not_modelled', forP = R.focus && o.problem === R.focus;
  const more = (o.effect ? '<p><b>What the evidence shows:</b> ' + esc(o.effect) + '</p>' : '') + sourceOf(o) + bankLines(o), src = o.source && o.source.title ? esc(o.source.title) + ' (' + esc(o.source.year) + ')' : '';
  return '<div class="option-card' + (off ? ' off' : '') + (o.picked ? ' picked' : '') + (grey ? ' grey' : '') + (forP ? ' for-problem' : '') + '" data-id="' + esc(o.id) + '" data-problem="' + esc(o.problem || '') + '">'
    + '<button class="option" data-option="' + esc(o.id) + '"' + (off ? ' disabled' : '') + (o.kind === 'scheme' ? '' : ' aria-pressed="' + (o.picked ? 'true' : 'false') + '"') + '><span class="name">' + esc(o.name) + '</span><span class="meta offered">' + esc(o.why || '') + '</span><span class="meta">' + esc(o.line || '') + '</span>'
    + (o.pros ? '<span class="meta procon"><b>For:</b> ' + esc(o.pros) + '</span>' : '') + (o.cons ? '<span class="meta procon"><b>Against:</b> ' + esc(o.cons) + '</span>' : '') + (src ? '<span class="meta from">From: ' + src + '</span>' : '')
    + (costText(o) ? '<span class="meta cost">' + costText(o) + (o.delay ? ' · Takes: ' + esc(o.delay) : '') + '</span>' : '') + (off && o.whyNot ? '<span class="meta why">' + esc(o.whyNot) + '</span>' : '') + '</button>'
    + (o.kind === 'nothing' ? '' : '<details class="option-more" data-more="' + i + '"' + (R.open.more ? ' open' : '') + '><summary>Evidence and sources</summary>' + more + '</details>') + '</div>'; }
function basketText(T) { const M = T.money; if (!T.count) return 'Nothing chosen yet. Building money left: <b>' + money(M.capitalLeft) + '</b>. Running money free: <b>' + money(Math.max(0, M.runningLeft)) + '</b> a year.';
  const cost = [T.capital ? money(T.capital) + ' building' : '', T.oneOff ? money(T.oneOff) + ' once' : '', T.yearly > 0.5 ? money(T.yearly) + ' a year' : T.yearly < -0.5 ? 'saves ' + money(-T.yearly) + ' a year' : ''].filter(Boolean).join(' + ');
  return '<b>' + T.count + ' chosen</b>' + (cost ? ': ' + cost : ', at no extra cost') + '. Left after these: building <b>' + money(M.capitalLeft) + '</b>, running <b>' + money(Math.max(0, M.runningLeft)) + '</b> a year.'; }
function figures() { const sim = G.h.sim, ys = []; for (let y = 0; y <= R.y; y++) ys.push({ y, m: C.NI.yearMetrics(sim, y), r: C.NI.realYear(D, y) });
  return ROWS.map(r => '<h4>' + r[1] + '</h4><table class="year-table"><tr><th>Year</th><th>Your system</th><th>Northern Ireland, real</th></tr>' + ys.map(q => '<tr><td>' + label(q.y) + '</td><td>' + r[2](q.m[r[0]]) + '</td><td>' + realCell(q.r[r[0]], r[2]) + '</td></tr>').join('') + '</table>').join('')
    + '<p class="soft">Real figures are Northern Ireland\'s published ones for the same year; tap one for its source. Where nothing was published, the table says so and nothing is filled in. The model was fitted to 2025/26, so its early years come out under more pressure than the real ones did (see Sources and method).</p>'; }
function render() { const y = R.y, day = C.NI.day(G), opts = C.NI.options(G, R.basket), T = opts.totals, M = T.before, probs = opts.problems, call = R.call, box = $('decisionInner'), keep = $('decision').scrollTop; R.opts = opts; R.probs = probs;
  const fx = C.NI.effects(G, y), arrived = G.applied.filter(a => a.d > y * Y && a.d <= day), heads = X.news.log.slice(G.newsFrom || 0).filter((h, i, a) => a.findIndex(q => q.text === h.text) === i), ev = (G.issues || []).filter(i => i.sev === 3 || i.sev === 1);
  let h = '<div class="decision-bar"><button class="small" id="decMenu">Menu</button> <button class="small" id="decSave">Save</button> <span id="decMsg" class="soft"></span></div><p class="memo-kicker">Year ' + (y + 1) + ' of ' + YEARS + ' · ' + esc(date(day - 1)) + '</p><h2 id="roundHead">' + label(y) + ': what went wrong</h2>';
  h += '<ol id="problems" class="problems">' + probs.map((p, i) => '<li class="problem' + (R.focus === p.id ? ' on' : '') + '"><button type="button" class="problem-btn"' + (p.at ? ' data-hosp="' + p.at + '"' : '') + ' data-problem="' + p.id + '" aria-pressed="' + (R.focus === p.id) + '"><span class="pin-n">' + (i + 1) + '</span><span class="p-title">' + esc(p.title) + '</span><span class="p-where">' + esc(p.where || '') + '</span></button><p class="p-why">' + esc(p.why) + (p.real && p.real.v != null ? ' Northern Ireland\'s real figure for ' + label(y) + ': ' + realCell(p.real, FMT[p.id] || num) + '.' : p.real && p.real.id ? ' Northern Ireland published no figure for ' + label(y) + '.' : '') + '</p></li>').join('') + '</ol>';
  if (ev.length) h += '<p id="yearEvents" class="soft">This year: ' + esc(ev.map(i => i.title + ' (' + date(i.d) + ')').join('; ')) + '.</p>';
  if (fx.length || arrived.length) h += '<h3>What your earlier choices did</h3><ul id="effects" class="effects">' + arrived.map(a => '<li>' + esc(a.label) + ' on ' + esc(date(a.d)) + '.</li>').join('') + fx.map(e => '<li>' + esc(e.text) + (e.rules && e.rules.length ? ' ' + e.rules.filter(r => D.rules[r]).map(r => X.figRule(r, 'how?')).join(' ') : '') + '</li>').join('') + '</ul>' + (fx.note ? '<p class="soft">' + esc(fx.note) + '</p>' : '');
  if (call) { const T2 = N.calls[call.id], v = { caller: callerFor(call.site), hospital: call.name };
    h += '<div class="call-box" id="callBox"><p class="call-from">Phone call</p>' + (call.answer ? '<p>' + (call.answer === 'give' ? 'You kept it as it was. It shows in the results.' : 'You went ahead with the change.') + '</p>' : '<p>' + esc(X.news.fill(T2.text, v)) + '</p><button id="callGive">' + esc(X.news.fill(T2.give, v)) + '</button> <button id="callHold">' + esc(X.news.fill(T2.hold, v)) + '</button>') + '</div>'; }
  h += '<h3 id="chooseHead">Choose for ' + M.label + '</h3><p id="moneyLine">Building money for ' + M.label + ': <b>' + X.figRow(C.NI.moneyRow('capital', M.year), money(M.capital)) + '</b>' + (M.capitalSpent ? ' (' + money(M.capitalLeft) + ' left)' : '') + '; what is not spent lapses. Running money: ' + money(M.runningCost) + ' of <b>' + money(M.running) + '</b> a year committed' + (M.repayments ? ', after ' + money(M.repayments) + ' of loan repayments' : '') + '. A capital scheme may borrow up to ' + X.figRow(C.NI.moneyRow('loan', M.year), money(M.loanLeft)) + '.' + (M.locked ? ' <span id="lockLine">There is no Executive, so a new hospital or emergency department, or closing one, cannot be approved.</span>' : '') + '</p>'
    + (G.pending.length ? '<p class="soft" id="onTheWay">On the way: ' + esc(G.pending.map(p => p.label + ' (' + date(p.day) + ')').join('; ')) + '.</p>' : '')
    + '<div id="options">' + opts.map(card).join('') + '</div>'
    + '<div id="basketBar" class="basket-bar"><p id="basketTotals">' + basketText(T) + '</p><button id="btnConfirm" class="main">' + (T.count ? 'Confirm and start ' : 'Start ') + M.label + (T.count ? '' : ' with nothing new') + '</button></div>'
    + '<details id="figures"' + (R.open.figs ? ' open' : '') + '><summary>The years in figures, beside the real ones</summary>' + figures() + '</details>'
    + (heads.length ? '<details id="headlines"' + (R.open.heads ? ' open' : '') + '><summary>This year\'s headlines (' + heads.length + ')</summary><ul>' + heads.map(q => '<li>' + (q.paper ? '<i>' + esc(q.paper) + '</i>: ' : '') + esc(q.text) + '</li>').join('') + '</ul></details>' : '');
  box.innerHTML = h; $('decision').scrollTop = keep;
  $('decMenu').onclick = () => X.showMenu(); $('decSave').onclick = () => { X.save(); $('decMsg').textContent = state.msg || ''; };
  $('figures').ontoggle = () => { R.open.figs = $('figures').open; }; if ($('headlines')) $('headlines').ontoggle = () => { R.open.heads = $('headlines').open; };
  box.querySelectorAll('.option-more').forEach(d => { d.ontoggle = () => { if (R && d.open !== R.open.more) { R.open.more = d.open; box.querySelectorAll('.option-more').forEach(q => { q.open = d.open; }); } }; });
  box.querySelectorAll('.problem-btn').forEach(b => { b.onclick = () => focusProblem(b.dataset.problem); });
  if (call && !call.answer) { const answer = give => { C.NI.answerCall(G, call, give); record({ call: call.id, site: call.site, give }); call.answer = give ? 'give' : 'hold'; if (give) X.news.headline('closure', { hospital: call.name }, 'good'); render(); }; $('callGive').onclick = () => answer(true); $('callHold').onclick = () => answer(false); }
  box.querySelectorAll('.option').forEach(b => { const o = opts.find(k => k.id === b.dataset.option), c = b.parentNode;
    // an option lights up the places it would change, on the map and among the pins
    const lit = on => { R.lit = on ? { places: o.places || [], zones: o.zones || [] } : null; pinsLit(); }; c.onmouseenter = () => lit(true); c.onmouseleave = () => lit(false); b.onfocus = () => lit(true); b.onblur = () => lit(false);
    b.onclick = () => { if (!o) return; if (o.kind === 'scheme') return startScheme(); toggle(o.id); }; });
  $('btnConfirm').onclick = confirmRound; pins(true); }
function toggle(id) { const i = R.basket.indexOf(id); if (id === 'nothing') R.basket = i >= 0 ? [] : ['nothing']; else { R.basket = R.basket.filter(k => k !== 'nothing'); if (i >= 0) R.basket.splice(R.basket.indexOf(id), 1); else R.basket.push(id); } window.CatchmentFeel.haptic('tick'); render(); }
function confirmRound() { if (R.call && !R.call.answer) { X.say('Answer the call first.'); $('decMsg').textContent = 'Answer the call first.'; $('callBox').classList.add('on'); $('decision').scrollTop = Math.max(0, $('callBox').offsetTop - 40); return; }
  const ids = R.basket.filter(k => k !== 'nothing'), taken = C.NI.chooseMany(G, ids); record({ options: taken.map(o => o.id) });
  taken.slice(0, 2).forEach(o => X.slip({ kind: 'stamp', paper: 'Approved', text: o.name, ms: 3200 }));
  if (taken.some(o => o.kind === 'beds')) X.news.headline('praise_beds', { hospital: X.siteName((taken.find(o => o.kind === 'beds').places || [])[0] || ''), at: (taken.find(o => o.kind === 'beds').places || [])[0] }, 'good'); else if (taken.some(o => o.kind === 'staff' || o.kind === 'gp')) X.news.headline('praise_staff', {}, 'good'); else if (taken.some(o => o.kind === 'care')) X.news.headline('praise_care', {}, 'good');
  R = null; segment(); }
function record(x) { (G.saved = G.saved || []).push(Object.assign({ d: C.NI.day(G) }, x)); }

// ---- problems pinned on the map: a numbered pin where each one happened; tap a problem (or its pin) to fly there
let pinBox = null, pinRaf = 0;
function pinTarget(p) { const e = p.at ? X.siteEls[p.at] : p.zone ? X.zoneEls[p.zone] : null; if (!e || e.style.display === 'none') return null; const r = e.getBoundingClientRect(), s = $('mapstage').getBoundingClientRect(); if (!r.width && !r.height) return null; return { x: r.left + r.width / 2 - s.left, y: r.top - s.top }; }
function pins(on) { cancelAnimationFrame(pinRaf); pinRaf = 0; if (!on || !R || !R.probs) { if (pinBox) pinBox.innerHTML = ''; return; }
  if (!pinBox) { pinBox = document.createElement('div'); pinBox.id = 'niPins'; pinBox.className = 'ni-pins'; $('mapstage').appendChild(pinBox); }
  pinBox.innerHTML = R.probs.map((p, i) => p.at || p.zone ? '<button type="button" class="ni-pin' + (R.focus === p.id ? ' on' : '') + '"' + (p.at ? ' data-hosp="' + p.at + '"' : '') + ' data-problem="' + p.id + '" data-i="' + i + '" aria-label="Problem ' + (i + 1) + ': ' + esc(p.title) + '">' + (i + 1) + '</button>' : '').join('');
  pinBox.querySelectorAll('.ni-pin').forEach(b => { b.onclick = ev => { ev.stopPropagation(); focusProblem(b.dataset.problem); }; });
  const place = () => { if (!R || !pinBox || $('decision').hidden) return; const used = []; pinBox.querySelectorAll('.ni-pin').forEach(b => { const t = pinTarget(R.probs[+b.dataset.i]); if (!t) { b.hidden = true; return; } b.hidden = false; let x = t.x, y = t.y - 6; while (used.some(u => Math.abs(u[0] - x) < 26 && Math.abs(u[1] - y) < 26)) x += 27; /* two problems at one hospital sit side by side */ used.push([x, y]); b.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; }); pinRaf = requestAnimationFrame(place); };
  place(); pinsLit(); }
function pinsLit() { if (!pinBox || !R) return; const L = R.lit; pinBox.querySelectorAll('.ni-pin').forEach(b => { const p = R.probs[+b.dataset.i]; b.classList.toggle('lit', !!L && ((p.at && L.places.indexOf(p.at) >= 0) || (p.zone && L.zones.indexOf(p.zone) >= 0))); });
  X.siteClass = id => L && L.places.indexOf(id) >= 0 ? ' hint' : ''; if (L || pinsLit.was) X.draw(); pinsLit.was = !!L; }
function focusProblem(id) { if (!R) return; R.focus = R.focus === id ? null : id; const p = R.probs.find(q => q.id === R.focus);
  if (p && (p.at || p.zone)) { const q = p.at ? X.sitePos(p.at) : (() => { const z = E.map.zones.find(k => k.id === p.zone); return X.px(z.lon, z.lat); })(), span = 150;
    if (p.at && state.hospitals[p.at]) state.sel = p.at; if (X.board && X.board.active && X.board.frame) X.board.frame({ x: q[0] - span / 2, y: q[1] - span / 2, width: span, height: span }); }
  else if (!p) { state.sel = null; if (X.board && X.board.active && X.board.home) X.board.home(); }
  render(); X.draw(); const first = $('decisionInner').querySelector('.option-card.for-problem'); if (first && R.focus && window.innerWidth >= 1000) $('decision').scrollTop = Math.max(0, first.offsetTop - 120); }

// ---- a capital scheme: placed on the map, paid from building money (then a loan), open after its build time
function startScheme() { R.scheme = { from: clone(G.spec) }; $('decision').hidden = true; document.body.classList.remove('year-end'); pins(false);
  X.load(G.spec, true); state.history = []; state.mode = 'plan'; state.playing = false; state.tab = 'hospitals'; state.sel = null; delete X.planPanel; X.tabFilter = t => t === 'hospitals' || t === 'ambulances'; X.playLabel = 'Commission this scheme'; $('btnUndo').hidden = false; $('infocard').hidden = true;
  X.planIntro = 'Tap a hospital to add beds or a unit, tap an empty square to build a new hospital, or use the Ambulances tab. Then press <b>Commission this scheme</b>.'; X.planTop = schemeTop; X.say(''); X.draw(); }
function schemeTop(box) { const S = C.NI.scheme(G, X.spec()), M = C.NI.money(G), d = document.createElement('div'); d.id = 'schemeBox'; d.className = 'scheme-box';
  d.innerHTML = '<h2>Capital scheme</h2><p id="schemeLine">' + (S.empty ? 'Nothing placed yet. Building money left this year: <b>' + money(M.capitalLeft) + '</b>; up to ' + money(M.loanLeft) + ' more can be borrowed.' : 'Building cost <b>' + money(S.capital) + '</b>' + (S.adds.length || S.amb.some(a => a.d > 0) ? ' · opens ' + esc(date(S.opens)) + ' (' + S.weeks + ' weeks)' : '') + (S.cuts.length ? ' · closures and cuts happen now and give no money back' : '') + (S.borrow > 0.5 ? ' · <span id="schemeLoan">' + money(S.borrow) + ' borrowed, repaid at ' + money(S.payment) + ' a year for ' + D.n('ni_loan_years') + ' years from running money</span>' : '') + '.') + '</p>'
    + (S.why ? '<p class="worse" id="schemeWhy">' + esc(S.why) + '</p>' : '') + '<button type="button" id="schemeCancel">Back to the options</button>'; box.appendChild(d);
  d.querySelector('#schemeCancel').onclick = () => endScheme(); }
function endScheme() { R.scheme = null; X.load(G.spec, true); state.history = []; state.mode = 'replay'; state.sel = null; delete X.planTop; delete X.tabFilter; delete X.planIntro; $('btnUndo').hidden = true; X.say('');
  render(); $('decision').hidden = false; document.body.classList.add('year-end'); pins(true); X.draw(); }
function removedBy(before, s) { return (before.nodes || []).filter(n => n.type === 'hospital').filter(n => { const now = s.nodes.find(q => q.type === 'hospital' && q.site === n.site); return !now || ((n.wards.ed | 0) > 0 && !((now.wards.ed | 0) > 0)); }).map(node => ({ node })); }
function commissionScheme() { if (!inScheme()) return; const planned = X.spec(), before = clone(G.spec), S0 = C.NI.scheme(G, planned); if (S0.empty) { X.say('Nothing has changed on the map yet.'); return; } if (!S0.ok) { X.say(S0.why); return; }
  C.NI.commission(G, planned); record({ scheme: { nodes: planned.nodes } }); X.slip({ kind: 'stamp', paper: 'Commissioned', text: 'Capital scheme, ' + money(S0.capital), ms: 3200 });
  const removed = removedBy(before, G.spec); if (removed.length) { const c = C.NI.call(G, removed); if (c) R.call = c; X.news.headline('closure', { hospital: X.siteName(removed[0].node.site), at: removed[0].node.site }, 'bad'); }
  endScheme(); }

// ---- the end: grades against what Northern Ireland really did, and the line on the real figures
function finishGame() { X.playBusy(true); closeRound(); setTimeout(() => { if (!G) return; G.res = C.NI.finish(G); X.playBusy(false); state.run.res = G.res; state.run.log = G.logIndex; G.logIndex.until = null; X.replayPanel = null; state.report = true; state.playing = false; state.sel = null; X.draw(); }, 30); }
function realLine() { if (!G || !G.res) return ''; const last = YEARS - 1, you = C.NI.yearMetrics(G.h.sim, last), par = C.NI.par(D, G.spec.seed).years[last], real = C.NI.realYear(D, last);
  return '<p id="realLine"><b>Compared with what really happened.</b> In ' + label(last) + ' ' + realCell(real.long_wait_share, pc) + ' of patients at Northern Ireland\'s major (Type 1) A&Es waited over 12 hours. The model of what Northern Ireland really did gives ' + pc(par.long_wait_share) + '; your system ended on ' + pc(you.long_wait_share) + '. The real planned-surgery list was ' + realCell(real.list_end, num) + '; the model of the real path gives ' + fmt(par.list_end) + ' and yours ' + fmt(you.list_end) + '. '
    + 'Your grades compare your ten years with the model of the real path, not with the raw real figures: the model was fitted to 2025/26 and its waiting list grows faster than the real one did (see Sources and method). A better score is not a verdict on real decisions: the model leaves out much of what those making them faced, such as staff leaving, and you play with hindsight.</p>'; }
function onTheWay() { return G && G.pending.length ? '<p class="soft">On the way: ' + esc(G.pending.map(p => p.label + ' (' + date(p.day) + ')').join('; ')) + '.</p>' : ''; }
function decisionsSoFar() { if (!G) return ''; const ds = G.decisions.filter(d => d.id !== 'nothing'), gi = G.gaveIn;
  return '<p id="decisionsList" class="soft">Your decisions: ' + (ds.length ? esc(ds.map(d => d.name + ' (' + date(d.d) + ')').join('; ')) : G.res ? 'none' : 'none yet') + '.' + (gi.length ? ' <span id="gaveInLine">You changed course after a call ' + gi.length + ' time' + (gi.length > 1 ? 's' : '') + ': ' + esc(gi.map(x => 'kept ' + x.name + ' as it was (' + money(x.yearly) + ' a year)').join('; ')) + '.</span>' : '') + '</p>'; }
// a saved game: start again with the same seed and make the same choices at the same year ends. A save from before
// 6 Dec 2026 held one option per round ({ d, option }); it is read as a list of one.
function replaySaved(extra) { G = C.NI.start(D, { seed: extra.seed || 1 }); delete X.planPanel; const todo = (extra.decisions || []).slice(); G.stop = C.NI.run(G);
  const apply = x => { try {
    if (x.call) { if (G.pendingCall) C.NI.answerCall(G, G.pendingCall, x.give); G.pendingCall = null; }
    else if (x.scheme || x.plan) { const before = clone(G.spec), S = C.NI.commission(G, x.scheme || x.plan); if (S.done) { const rm = removedBy(before, G.spec); G.pendingCall = rm.length ? C.NI.call(G, rm) : null; } }
    else { const ids = x.options || (x.option ? C.NI.options(G).filter(o => o.id === x.option || o.lever === x.option).slice(0, 1).map(o => o.id) : []); C.NI.chooseMany(G, ids); return true; } } catch (e) { /* an old save that no longer fits is skipped, not fatal */ } return false; };
  while (!C.NI.done(G)) { const day = C.NI.day(G), here = todo.filter(x => x.d === day); if (!here.length) break; let ended = false; here.forEach(x => { todo.splice(todo.indexOf(x), 1); if (apply(x)) ended = true; }); if (!ended) break; G.stop = C.NI.run(G); }
  G.saved = (extra.decisions || []).filter(x => todo.indexOf(x) < 0); G.logIndex = X.addToLog(X.newLog(G.h.sim.days), G.log); G.logIndex.until = Math.max(0, C.NI.day(G) - 1); G.issues = issuesFor(Math.max(0, Math.floor((C.NI.day(G) - 1) / Y))); G.issues.forEach(i => { i.seen = true; }); G.newsFrom = 0;
  state.day0 = G.logIndex.until; X.startReplay({ events: G.log, summary: null }, G.logIndex); state.playing = false; X.say(''); if (C.NI.done(G)) finishGame(); else openRound(); }
X.ni = { game: () => G, round: () => R }; // for the checks
})();

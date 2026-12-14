// The Daily crisis puzzle (brief 5 Dec 2026, Phase 4; redesigned 14 Dec 2026): one trust area, one 72-hour crisis, a hand of
// measure cards and four turns. The model, the solver and the marks are in engine/daily.js; this file is the board. The first
// finished line each day counts; after that it is practice. No streaks. The share line shows stars and one square a turn,
// never the cards.
// The board says one thing at a time: the goal as one line with a track, the turn, and the hand. A card's face is its name,
// one short line and its size here; choosing it shows at once what it would do (and why, when it does nothing or harm); the
// long description, the knock-on and the sources are under Evidence. Played cards are listed with what each did.
(function () {
'use strict';
const C = window.CatchmentV1, X = window.CatchmentV1UI, D = X.D, state = X.state, esc = X.esc, $ = id => document.getElementById(id), Y = C.Daily;
const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
let pz = null, line = [], turn = 0, picked = [], done = null, result = null, practice = false, view = null, open = {}, timer = null, shown = null, shownFor = 0;
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const TH = () => Y.turnHours(D, pz), TN = () => Y.turnNames(D, pz), perTurn = () => Y.turnCards(D, pz), crew = () => pz.metric === 'crew', rd = Math.round, num = n => rd(n).toLocaleString('en-GB');
const unit = n => crew() ? 'crew hour' + (n === 1 ? '' : 's') + ' lost' : (n === 1 ? 'patient waiting' : 'patients waiting') + ' over 12 hours';
const what = () => crew() ? 'ambulance crew hours lost outside A&E' : 'patients waiting over 12 hours in A&E';
const why = () => crew() ? 'Hours ambulance crews spend waiting outside A&E beyond the 15-minute standard, added up over the three days. The model scales this trust\'s real handover time by rule R20 as its A&E fills.' : 'People who wait over 12 hours in A&E, added up over the three days. The model takes this trust\'s real share of 12-hour waits and moves it by rule R13 as its beds fill.';
const modelNum = n => X.figRule(crew() ? 'R20' : 'R13', num(n), why());
// {key} in a card or lesson text becomes that bank figure, tappable; {key%} shows a share as a percentage
const fill = t => esc(t).replace(/\{([a-z0-9_]+)(%?)\}/g, (m, k, pc) => { const s = D.source(k), v = Math.abs(parseFloat(s.value)); return X.fig(k, pc ? +(v * 100).toFixed(2) + '%' : v.toLocaleString('en-GB')); });
const plainFill = t => esc(t).replace(/\{([a-z0-9_]+)(%?)\}/g, (m, k, pc) => { const v = Math.abs(parseFloat(D.source(k).value)); return pc ? +(v * 100).toFixed(2) + '%' : v.toLocaleString('en-GB'); }); // inside a button: plain numbers (the Evidence fold has the tappable ones)
const dateText = iso => { const d = new Date(iso + 'T00:00:00Z'); return DAYS[d.getUTCDay() || 7] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; };
// what a card does here, in numbers (sizes worked out by the engine from bank rows)
function face(id) { const z = Y.size(D, pz.trust, id), k = Y.card(D, id), f = (key, t) => X.fig(key, t);
  if (id === 'escalation') return f('dly_escalation_share', z.beds + ' beds') + ', from ' + f('dly_escalation_lead_h', z.lead + ' hours') + ' after you play it.';
  if (id === 'pause') return 'About ' + f('ev_strike_planned_cut', rd(z.per_day) + ' planned admissions') + ' put off, each freeing about ' + f('dly_pause_bed_days', z.bed_days + ' bed-days') + '. Play by Hour 12 for Day 2\'s lists; ' + (Y.v2(D, pz) ? 'later' : 'at Day 2') + ' for Day 3\'s.';
  if (id === 'divert') return 'About ' + f('dly_amb_admission_share', rd(z.per_day / 24 * z.hours) + ' admissions') + ' go elsewhere, starting at once.';
  if (id === 'mutual') return f('dly_mutual_patients', z.patients + ' inpatients') + ' move, ' + f('dly_mutual_lead_h', z.lead + ' hours') + ' after you play it.';
  if (id === 'agency') return 'Cover for up to ' + f('ni_agency_nurse_headroom', z.beds + ' beds') + ', from ' + f('dly_agency_lead_h', z.lead + ' hours') + ' after you play it.';
  if (id === 'military') return 'Cover for ' + f('dly_medics', z.beds + ' beds') + ', from ' + f('dly_medics_lead_h', z.lead + ' hours') + ' after you play it.';
  if (id === 'cohort') return 'Saves up to ' + f('dly_cohort_crews', z.crews + ' crew hours') + ' every hour for ' + f('dly_cohort_hours', z.hours + ' hours') + ', starting at once.';
  if (id === 'release') return 'Caps every handover at ' + f('dly_release_cap_h', z.cap_min + ' minutes') + ' from when you play it.';
  return fill(k.head || ''); }
const plan = () => line.concat(picked.map(c => [c, turn]));
const starsHtml = n => '<span class="dly-star-row" role="img" aria-label="' + n + ' of 3 stars">' + [1, 2, 3].map(i => '<span class="dly-star' + (i <= n ? ' on' : '') + '" aria-hidden="true"></span>').join('') + '</span>';
// what a move of a line does, in one plain line: the number is the model re-run without the move (engine: Y.effect)
function effect(l, id) { const e = Y.effect(D, pz, l, id), k = Y.card(D, id), g = rd(e.gain), z = Y.size(D, pz.trust, id), lead = z.lead != null ? z.lead : z.notice;
  if (Math.abs(e.gain) < 0.5) { let r = 'It changes nothing at this hour.';
    if (k.kind === 'none' && crew()) r = 'Ambulances wait outside because the beds inside are full. This does not free a bed.';
    else if (k.why_not && (k.kind === 'none' || !crew())) r = k.why_not;
    else if (id === 'release') r = 'Handovers here stay under ' + z.cap_min / 60 + ' hours all through the crisis, so the limit never bites.';
    else if (id === 'd2a') r = 'The gain is slow: it does not show inside the three days.';
    else if (e.late) r = 'It takes ' + lead + ' hours: too late to help inside the three days.';
    else if (e.roads) r = 'The roads are closed then, so it cannot run.';
    else if ((id === 'agency' || id === 'military') && !e.bedHours) r = 'No bed is closed for lack of staff, and no escalation bed needs cover while they are here: they have nowhere to work.';
    return { cls: 'none', head: 'Changes nothing', text: r, e }; }
  if (e.gain < 0) return { cls: 'worse', head: num(-e.gain) + ' more ' + (crew() ? 'crew hours lost' : '12-hour waits'), text: e.there > 0.5 ? 'The neighbouring trusts are as full as this one: ' + num(Math.max(0, e.here)) + ' fewer long waits here, ' + num(e.there) + ' more next door.' : 'It makes things worse here.', e };
  return { cls: 'good', head: crew() ? num(e.gain) + ' crew ' + (g === 1 ? 'hour' : 'hours') + ' saved' : num(e.gain) + ' fewer 12-hour ' + (g === 1 ? 'wait' : 'waits'), text: !crew() && e.there > 0.5 ? num(e.here) + ' fewer here, ' + num(e.there) + ' more in the neighbouring trusts.' : '', e }; }
// the goal as one track: the shaded part is the goal, the dot is this plan, the tick is doing nothing
function track(value, none) { const span = Math.max(1, none - pz.target), lo = pz.target - span, hi = Math.max(none, value) + span * 0.12, pc = v => (Math.max(0.02, Math.min(0.98, (v - lo) / (hi - lo))) * 100).toFixed(1) + '%', ok = rd(value) <= pz.target; // the goal sits a third of the way along, so the gap to it reads
  return '<div class="dly-track" aria-hidden="true"><span class="dly-track-goal" style="width:' + pc(pz.target) + '"></span><span class="dly-track-none" style="left:' + pc(none) + '"></span><span class="dly-track-you' + (ok ? ' ok' : '') + '" style="left:' + pc(value) + '"></span></div>'
    + '<p class="dly-track-key soft"><span>Goal: ' + num(pz.target) + ' or fewer</span><span>Doing nothing: ' + num(none) + '</span></p>'; }
const lesson = () => pz.effects.map(e => Y.crisis(D, e.crisis)).map(cr => '<p class="dly-lesson">' + fill(cr.lesson) + '</p>' + cr.keys.map(k => X.srcLine(k)).join('')).join('');
function spark(mine, other, cursor) { // the hour-by-hour forecast: this plan (solid) against another line (dashed), with the turns marked
  const key = crew() ? 'crew' : 'waits', W = 300, Hh = 64, n = mine.length, max = Math.max(1e-9, ...mine.map(p => p[key]), ...(other || []).map(p => p[key])) * 1.08, x = i => (i / (n - 1) * W).toFixed(1), y = v => (Hh - v / max * Hh).toFixed(1);
  const path = s => 'M' + s.map((p, i) => x(i) + ',' + y(p[key])).join('L'), sc = Y.ctx(D, pz).sc;
  return '<svg class="dly-spark" viewBox="0 -2 ' + W + ' ' + (Hh + 16) + '" role="img" aria-label="Forecast, hour by hour, over the three days">'
    + sc.text.map(t => '<rect class="dly-threat" x="' + x(t.from) + '" y="0" width="' + (x(Math.min(n - 1, t.to)) - x(t.from)).toFixed(1) + '" height="' + Hh + '"/>').join('')
    + TH().map((h, i) => '<line class="dly-turnline' + (i === turn && !result ? ' on' : '') + '" x1="' + x(h) + '" x2="' + x(h) + '" y1="0" y2="' + Hh + '"/><text class="dly-turntext" x="' + (+x(h) + 2) + '" y="' + (Hh + 12) + '">' + TN()[i] + '</text>').join('')
    + (other ? '<path class="dly-line other" d="' + path(other) + '"/>' : '') + '<path class="dly-line" d="' + path(mine) + '"/>'
    + (cursor != null ? '<line class="dly-cursor" x1="' + x(cursor) + '" x2="' + x(cursor) + '" y1="0" y2="' + Hh + '"/>' : '') + '</svg>'; }
function cardHtml(id) { const k = Y.card(D, id), used = line.find(m => m[0] === id), on = picked.indexOf(id) >= 0, full = !on && !used && line.length >= D.n('dly_max_cards'), fx = used ? effect(line, id) : on ? effect(plan(), id) : null;
  return '<div class="option-card dly-card' + (on ? ' on' : '') + (used ? ' used' : '') + '" data-card="' + id + '"><button type="button" class="option dly-pick" data-pick="' + id + '" aria-pressed="' + (on ? 'true' : 'false') + '"' + (used || full ? ' disabled' : '') + '>'
    + '<b>' + esc(k.name) + '</b>' + (used ? ' <span class="dly-played">played at ' + TN()[used[1]] + '</span>' : on ? ' <span class="dly-played">chosen for ' + TN()[turn] + '</span>' : '') + '<span class="dly-does">' + plainFill(k.short || k.does) + '</span></button>'
    + '<p class="dly-size">' + face(id) + '</p>'
    + (fx ? '<p class="dly-fx dly-fx-' + fx.cls + '" data-fx="' + id + '"><b>' + fx.head + '.</b>' + (fx.text ? ' ' + esc(fx.text) : '') + '</p>' : '')
    + '<button type="button" class="quiet option-src-btn" data-ev="' + id + '" aria-expanded="' + (open[id] ? 'true' : 'false') + '">Evidence</button>'
    + (open[id] ? '<div class="option-src"><p>' + plainFill(k.does) + '</p><p class="soft">Knock-on: ' + esc(k.cost) + '</p><p>' + fill(k.ev) + '</p>' + k.keys.map(key => X.srcLine(key)).join('') + k.rows.map(r => X.srcLine(null, X.rowSource(r.replace('{trust}', pz.trust)))).join('') + '</div>' : '') + '</div>'; }
function moveList(title, anns, total, id) { let h = '<div class="dly-col" id="' + id + '"><h3>' + title + ': ' + modelNum(total) + '</h3>';
  [0, 1, 2, 3].forEach(t => { const ms = anns.filter(a => a.turn === t); h += '<div class="dly-turn"><span class="dly-turnname">' + TN()[t] + '</span>' + (ms.length ? ms.map(a => '<p class="dly-move"><b>' + esc(Y.card(D, a.card).name) + '</b>' + (a.mark ? ' <span class="dly-mark dly-mark-' + (a.mark[0] === '!' ? 'good' : 'bad') + '" title="' + ({ '!!': 'The key move', '!': 'A best move', '?': 'A weak move', '??': 'A wasted move' })[a.mark] + '">' + a.mark + '</span>' : '') + '<span class="dly-why">' + esc(a.why) + '</span></p>').join('') : '<p class="dly-move soft">Held.</p>') + '</div>'; });
  return h + '</div>'; }
function panel(box) { const b = Y.base(D, pz.trust), sc = Y.ctx(D, pz).sc, none = Y.sim(D, pz, [], true);
  let h = '<p class="memo-kicker">Daily #' + pz.n + ' · ' + dateText(pz.iso) + (practice ? ' · practice' : '') + '</p><h2 id="dailyHead">' + esc(pz.effects.map(e => Y.crisis(D, e.crisis).open).join(' ')) + '</h2>'
    + '<ul id="dailyThreats" class="dly-threats">' + sc.text.map(t => '<li><b>' + esc(t.name) + '.</b> ' + esc(t.line) + '</li>').join('') + '</ul>';
  if (!result) { const cur = Y.sim(D, pz, plan(), true), left = D.n('dly_max_cards') - line.length - picked.length, ok = rd(cur.value) <= pz.target, one = perTurn() === 1, can = Math.min(perTurn(), D.n('dly_max_cards') - line.length);
    h += '<p id="dailyTarget" class="dly-goal">Goal: <b>' + num(pz.target) + ' or fewer</b> ' + what() + ' over the three days.</p>'
      + '<p id="dailyLive" class="dly-live' + (ok ? ' ok' : '') + '">On course for <b id="dailyNumber">' + modelNum(cur.value) + '</b>' + (ok ? ': on target.' : '.') + '</p>' + track(cur.value, none.value)
      + (line.length ? '<ul id="dailyLog" class="dly-log">' + line.map(m => { const fx = effect(line, m[0]); return '<li><span class="dly-turnname">' + TN()[m[1]] + '</span> <b>' + esc(Y.card(D, m[0]).name) + '</b> <span class="dly-fx-' + fx.cls + '">' + fx.head.toLowerCase() + '</span></li>'; }).join('') + '</ul>' : '')
      + '<p id="dailyTurn"><b>' + TN()[turn] + '.</b> Turn ' + (turn + 1) + ' of 4. ' + (can <= 0 ? 'All ' + D.n('dly_max_cards') + ' cards are played: go on.' : one ? 'Choose one card to play now, or hold.' : 'Play up to ' + can + ' cards now, or hold. ' + X.count(left, 'card', 'cards') + ' left of ' + D.n('dly_max_cards') + '.') + '</p>'
      + '<div id="dailyHand">' + pz.hand.map(cardHtml).join('') + '</div><p><button type="button" class="main" id="btnTurn"></button></p>'
      + '<h3 class="dly-sub">The three days, hour by hour</h3><p class="soft dly-sparkkey">Solid: your plan. Dashed: doing nothing. Shaded: the crisis.</p>' + spark(cur.series, none.series); }
  else { const mine = Y.annotate(D, pz, result.line), best = Y.annotate(D, pz, pz.lines[0]), ms = Y.sim(D, pz, result.line, true), bs = Y.sim(D, pz, pz.lines[0], true), stars = result.stars;
    h += '<div id="dailyResult"><h3 class="dly-stars">' + starsHtml(stars) + '</h3>'
      + '<p id="dailyVerdict">' + (stars === 3 ? 'The best line.' : stars === 2 ? 'On target.' : 'Over the target.') + ' You: <b>' + num(result.value) + '</b> ' + unit(rd(result.value)) + '. Best possible: ' + num(pz.best) + '.</p>' + track(result.value, none.value)
      + (practice && done ? '<p class="soft" id="dailyPractice">Practice. Today\'s counted answer stays ' + starsHtml(done.stars) + ' (' + num(done.value) + ').</p>' : '')
      + spark(view && view.which === 'best' ? bs.series : ms.series, view && view.which === 'best' ? ms.series : bs.series, view ? view.h : null)
      + '<p class="dly-replay"><button type="button" class="small" id="btnReplayMine">Replay your line</button> <button type="button" class="small" id="btnReplayBest">Replay the best line</button> <span class="soft" id="dailyClock">' + (view ? Y.clock(view.h) : '') + '</span></p>'
      + '<div class="dly-lines">' + moveList('Your line', mine, result.value, 'dailyMine') + moveList('The best line', best, pz.best, 'dailyBest') + '</div>'
      + (pz.lines.length > 1 ? '<p class="soft" id="dailyAlso">Just as good: ' + pz.lines.slice(1).map(l => l.map(m => esc(Y.card(D, m[0]).name) + ' at ' + TN()[m[1]]).join(', ')).join('; or ') + '.</p>' : '')
      + (ms.postponed > 0.5 || ms.diverted > 0.5 ? '<p id="dailyKnock" class="soft">Knock-on of your line: ' + [ms.postponed > 0.5 ? X.count(rd(ms.postponed), 'planned operation', 'planned operations') + ' put off' : '', ms.diverted > 0.5 ? X.count(rd(ms.diverted), 'patient', 'patients') + ' taken to another trust' : ''].filter(Boolean).join(', ') + '.</p>' : '')
      + '<h3>What really happened</h3><div id="dailyLesson">' + lesson() + '</div>'
      + '<p>Share: <code id="dailyShare">' + esc((done || result).share) + '</code> <button type="button" class="small" id="btnCopyShare">Copy</button></p>'
      + '<p class="soft">Only your first answer counts. A new puzzle comes tomorrow.</p></div>'; }
  box.innerHTML = h;
  { const live = box.querySelector('#dailyNumber'), tgt = live && (live.querySelector('.fig') || live), now = live && !result ? Math.round(Y.sim(D, pz, plan(), true).value) : null; // the live number rolls to its new value
    if (tgt && shown != null && now != null && shown !== now && shownFor === pz.n) X.roll(tgt, shown, now, v => num(v)); shown = now; shownFor = pz.n; }
  box.querySelectorAll('[data-pick]').forEach(e => { e.onclick = () => { const id = e.dataset.pick, i = picked.indexOf(id); if (i >= 0) picked.splice(i, 1); else { while (picked.length && (picked.length >= perTurn() || line.length + picked.length >= D.n('dly_max_cards'))) picked.shift(); picked.push(id); } X.draw(); }; });
  box.querySelectorAll('[data-ev]').forEach(e => { e.onclick = () => { open[e.dataset.ev] = !open[e.dataset.ev]; X.draw(); }; });
  const cp = $('btnCopyShare'); if (cp) cp.onclick = () => { const t = (done || result).share; try { navigator.clipboard.writeText(t).then(() => X.say('Copied.'), () => X.say('Select the line to copy it.')); } catch (e) { X.say('Select the line to copy it.'); } };
  if ($('btnReplayMine')) { $('btnReplayMine').onclick = () => replay('mine'); $('btnReplayBest').onclick = () => replay('best'); }
  if ($('btnTurn')) $('btnTurn').onclick = next;
  const label = result ? 'Practise again' : turn === 3 ? (picked.length ? 'Play and finish' : 'Hold and finish') : (picked.length ? (perTurn() === 1 ? 'Play it' : 'Play ' + X.count(picked.length, 'card', 'cards')) : 'Hold') + ' · go to ' + TN()[turn + 1];
  X.playLabel = label; X.setPlay(label, 'play'); if ($('btnTurn')) $('btnTurn').textContent = label; }
// replay a line on the map, hour by hour: only the map marks, the cursor and the clock move (the panel is not rebuilt, so it keeps its place)
function replay(which) { clearInterval(timer); view = { which, h: 0 }; X.draw(); const last = D.n('dly_hours') - 1;
  timer = setInterval(() => { if (state.game !== 'daily' || !view) { clearInterval(timer); return; } view.h = Math.min(last, view.h + 1); if (view.h >= last) clearInterval(timer);
    X.gOver.innerHTML = ''; drawMap(); const c = document.querySelector('.dly-cursor'), x = (view.h / last * 300).toFixed(1); if (c) { c.setAttribute('x1', x); c.setAttribute('x2', x); } if ($('dailyClock')) $('dailyClock').textContent = Y.clock(view.h); }, 110); }
function next() { clearInterval(timer);
  if (result) { X.sheet.set('half'); practice = true; line = []; picked = []; turn = 0; result = null; view = null; X.say('Practice: this does not change today\'s answer.'); X.draw(); return; }
  picked.forEach(c => line.push([c, turn])); picked = [];
  if (turn < 3) { turn++; X.say(''); X.draw(); const g = $('dailyTarget'), sb = $('sheetBody'); if (g && sb) sb.scrollTop = Math.max(0, g.offsetTop - sb.offsetTop - 6); /* the goal, the number and the new turn are back in view */ return; }
  const r = Y.sim(D, pz, line), stars = Y.stars(pz, r.value); result = { line: line.slice(), value: r.value, stars, share: Y.share(D, pz, line, stars) };
  if (!done) { done = { n: pz.n, line: result.line, value: r.value, stars, share: result.share }; X.store.set('crisis_' + pz.n, done); }
  view = null; X.draw(); X.sheet.set('full'); $('sheetBody').scrollTop = 0; }
// The map: the trust's A&E hospitals with a pressure ring, and the people or crews waiting as dots (capped, then a count).
function sites() { return D.par.nodes.filter(nd => nd.type === 'hospital' && (nd.wards.ed || 0) > 0 && X.siteTrust(nd.site) === pz.trust).map(nd => ({ site: nd.site, att: (nd.real || []).reduce((a, h) => a + (D.figures['site_' + h + '_t1_att'] ? +D.figures['site_' + h + '_t1_att'].value : 0), 0) })); }
/* on the 3D board the two lines of lettering by each hospital are drawn as the board's own crisp labels (board3d/labels.js), not as stretched map text */
let notes = []; X.boardNotes = () => state.game === 'daily' ? notes : [];
function drawMap() { notes = []; if (state.game !== 'daily' || !pz) return; const g = X.gOver, el = X.el, b = Y.base(D, pz.trust), S = sites(), tot = S.reduce((a, s) => a + s.att, 0) || 1;
  const which = result ? (view && view.which === 'best' ? pz.lines[0] : result.line) : plan(), series = Y.sim(D, pz, which, true).series, h = result ? (view ? view.h : D.n('dly_hours') - 1) : Math.min(D.n('dly_hours') - 1, TH()[turn]), now = series[h], cap = 24;
  const s0 = Y.sim(D, pz, [], true).series, here = p => p.waits - (p.there || 0); let stock = 0, stock0 = 0; for (let t = Math.max(0, h - 11); t <= h; t++) { stock += crew() ? 0 : here(series[t]); stock0 += crew() ? 0 : here(s0[t]); } if (crew()) { stock = now.crew; stock0 = s0[h].crew; } // people in A&E past 12 hours now, or crews waiting now
  const vb = X.view.target(), box = X.svg.getBoundingClientRect(), u = 6.2 * Math.max(1, Math.min(1.6, Math.min(box.width, box.height) / 420)) * Math.max(vb.width / (box.width || 1), vb.height / (box.height || 1)); // marks are sized to the area in view, so they read the same in a small trust and a large one
  // two hospitals close together on the map (Belfast) are nudged apart so both can be read
  const P = S.map(s => { const st = D.map.sites.find(q => q.id === s.site), p = X.px(st.lon, st.lat); return { s, st, x: p[0], y: p[1] }; });
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const dx = P[j].x - P[i].x, dy = P[j].y - P[i].y, d = Math.hypot(dx, dy) || 1, need = 12 * u; if (d < need) { const k = (need - d) / 2 / d; P[i].x -= dx * k; P[i].y -= dy * k * .3; P[j].x += dx * k; P[j].y += dy * k * .3; } }
  P.forEach(q => { const share = q.s.att / tot, n = rd(stock * share), level = now.share <= b.p12 * 1.05 ? 'calm' : now.share <= b.p12 * 1.5 ? 'amber' : 'red', x = q.x, y = q.y, shown = Math.min(n, cap), step = .8 * u;
    el('circle', { cx: x, cy: y, r: 2.4 * u, 'stroke-width': (level === 'calm' ? .45 : level === 'amber' ? .7 : .9) * u, class: 'dly-ring ' + level }, g); el('rect', { x: x - 1.1 * u, y: y - 1.1 * u, width: 2.2 * u, height: 2.2 * u, 'stroke-width': .25 * u, class: 'dly-hosp' }, g);
    const lab = el('text', { x, y: y - 3.4 * u, 'font-size': 1.7 * u, 'stroke-width': .5 * u, class: 'dly-label' }, g); lab.textContent = q.st.name; notes.push({ text: q.st.name, cls: 'hospital', x, z: y - 3.4 * u, rank: 0.5, key: 'dly-' + q.st.id });
    for (let i = 0; i < shown; i++) { const col = i % 8, row = Math.floor(i / 8), cx = x - 3.5 * step + col * step, cy = y + 3.8 * u + row * step; el(crew() ? 'rect' : 'circle', crew() ? { x: cx - .3 * u, y: cy - .22 * u, width: .6 * u, height: .44 * u, class: 'dly-dot van' } : { cx, cy, r: .28 * u, class: 'dly-dot' }, g); }
    const c = el('text', { x, y: y + 3.8 * u + Math.ceil(shown / 8) * step + 1.4 * u, 'font-size': 1.4 * u, 'stroke-width': .4 * u, class: 'dly-count' }, g); const n0 = rd(stock0 * share); c.textContent = n + (crew() ? (n === 1 ? ' crew waiting' : ' crews waiting') : ' past 12 hours') + (n0 !== n ? ' (' + n0 + ' if nothing is done)' : ''); notes.push({ text: c.textContent, cls: 'hospital', x, z: +c.getAttribute('y'), rank: 0.6, key: 'dlyc-' + q.st.id }); });
}
X.modes.daily = { start() {
  const m = /[?&]n=(\d+)/.exec(location.search || ''); pz = Y.get(D, m ? +m[1] : Y.number(D, today())); line = []; picked = []; turn = 0; result = null; practice = false; view = null; open = {}; done = X.store.get('crisis_' + pz.n);
  if (done) { result = { line: done.line, value: done.value, stars: done.stars, share: done.share }; }
  ['btnToday', 'btnClear', 'btnUndo', 'budget', 'wages', 'btnSave'].forEach(k => { $(k).hidden = true; });
  X.planPanel = panel; X.noMoving = true; X.siteClick = () => true; X.zoneClick = () => {}; X.siteHidden = () => true; X.afterDraw = drawMap; X.playMode = next; X.playLabel = 'Hold';
  X.goal = ''; $('goalText').textContent = ''; X.setFocus(pz.trust); /* the goal is the panel's first line; the strip above only names the area */ if (result) setTimeout(() => X.sheet.set('full'), 0); },
  resume() {} };
// for the checks: the puzzle, the line so far and helpers to drive the board
X.daily = () => ({ pz, line: line.slice(), picked: picked.slice(), turn, result, done, practice });
})();

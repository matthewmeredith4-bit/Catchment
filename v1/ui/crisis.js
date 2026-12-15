// Seven Days (Matt, 15 Dec 2026): one real trust, one crisis modelled on a real event somewhere in the world, seven days and
// one decision a day. The model, the solver and the marks are in engine/crisis.js; this file is the board.
// Three ways in: today's week (the same for everyone; the first finished line counts), the named cases (replayable, stars
// kept), and COVID-19 in 2020 as the long case (ui/covid.js, unchanged).
// The board says one thing at a time: the crisis in one line, the goal with a track, standing, the day, and the hand. A card's
// face is its name, one short line, its size here and what it costs; choosing it shows at once what it would do over the week.
(function () {
'use strict';
const C = window.CatchmentV1, X = window.CatchmentV1UI, D = X.D, state = X.state, esc = X.esc, $ = id => document.getElementById(id), Z = C.Crisis, Y = C.Daily;
const WD = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const STAND = { dept: 'Department\'s confidence', staff: 'Staff goodwill', public: 'Public patience' }, SPD = 8;
const TRUST = { belfast: 'Belfast', south_eastern: 'South Eastern', northern: 'Northern', southern: 'Southern', western: 'Western' };
let pz = null, cs = null, line = [], day = 0, picked = null, done = null, result = null, practice = false, open = {}, shown = null, shownFor = null, isCase = false, none = null;
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const rd = Math.round, num = n => rd(n).toLocaleString('en-GB'), days = () => Z.days(D), turns = () => Z.turns(D, pz), people = n => rd(n) === 1 ? 'person' : 'people';
const WHY = 'People delayed over the seven days: those who waited over 12 hours in A&E, here and in the neighbouring trusts if patients were sent there, plus those whose planned operation was put off. Most planned operations are day cases: the patient goes home the same day, so putting one off frees no bed. Northern Ireland does about ' + D.n('cr_daycase_per_inpatient').toLocaleString('en-GB') + ' of them for every operation that needs a bed overnight. The 12-hour waits start from this trust\'s real share and rise as its beds fill.';
const modelNum = n => X.figRule('R13', num(n), WHY);
// {key} in a text becomes that bank figure, tappable; {key%} shows a share as a percentage; {key-%} shows what a multiplier takes off
const val = (k, mode) => { const v = Math.abs(D.n(k)); return mode === '%' ? +(v * 100).toFixed(1) + '%' : mode === '-%' ? +((1 - v) * 100).toFixed(1) + '%' : (+v.toFixed(2)).toLocaleString('en-GB'); };
const fill = t => esc(t).replace(/\{([a-z0-9_]+)(-?%?)\}/g, (m, k, mode) => X.fig(k, val(k, mode)));
const plainFill = t => esc(t).replace(/\{([a-z0-9_]+)(-?%?)\}/g, (m, k, mode) => val(k, mode));
const dateText = iso => { const d = new Date(iso + 'T00:00:00Z'); return WD[d.getUTCDay() || 7] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; };
const dayOf = k => Math.floor(k / SPD) + 1, plan = () => line.concat(picked ? [[picked, day]] : []);
const kicker = () => isCase ? 'Seven Days · case' : 'Seven Days #' + pz.n + ' · ' + dateText(pz.iso) + (practice ? ' · practice' : '');
const starsHtml = n => '<span class="dly-star-row" role="img" aria-label="' + n + ' of 3 stars">' + [1, 2, 3].map(i => '<span class="dly-star' + (i <= n ? ' on' : '') + '" aria-hidden="true"></span>').join('') + '</span>';
X.sevenStars = starsHtml;
// when a card lands, in words
function lands(id, d) { const z = Z.size(D, pz, id), at = d * SPD + z.lead_s; if (!z.lead_s) return ''; return at >= days() * SPD ? ' Lands after the week is over' + (z.late ? ' (a day later: no Executive is sitting).' : '.') : ' Lands ' + (dayOf(at) === d + 1 ? 'later today' : 'on Day ' + dayOf(at)) + (z.late ? ' (a day later: no Executive is sitting).' : '.'); }
// what a card does here, in numbers (sizes worked out by the engine from bank rows)
function face(id) { const k = Z.card(D, id), z = Z.size(D, pz, id), f = (key, t) => X.fig(key, t);
  if (k.daily === 'escalation') return f('dly_escalation_share', z.beds + ' beds') + ' for ' + f('dly_overtime_hours', z.hours + ' hours') + ' on overtime.';
  if (k.daily === 'agency') return 'Cover for up to ' + f('ni_agency_nurse_headroom', z.beds + ' beds') + ' for ' + f('dly_agency_hours', z.hours + ' hours') + '.';
  if (k.daily === 'military') return 'Cover for ' + f('dly_medics', z.beds + ' beds') + ' to the end of the week.';
  if (k.daily === 'pause') return 'About ' + f('ev_strike_planned_cut', rd(z.per_day) + ' planned admissions') + ' put off tomorrow.';
  if (k.daily === 'd2a') return 'About ' + f('dly_d2a_days_after', (+z.per_day.toFixed(1)) + (+z.per_day.toFixed(1) === 1 ? ' more discharge' : ' more discharges')) + ' a day.';
  if (k.daily === 'divert') return 'About ' + f('dly_amb_admission_share', rd(z.per_day / 24 * z.hours) + ' admissions') + ' go next door today.';
  if (k.daily === 'mutual') return f('dly_mutual_patients', z.patients + ' inpatients') + ' move today.';
  return fill(k.face || ''); }
const costText = id => { const k = Z.card(D, id), part = (o, verb) => Z.AUD.filter(a => o && o[a]).map(a => verb + ' ' + X.fig(o[a], String(D.n(o[a]))) + ' of ' + (a === 'dept' ? 'the Department\'s confidence' : a === 'staff' ? 'staff goodwill' : 'public patience')); return part(k.cost, 'Costs').join('; '); };
const BLOCK = { dept: 'The Department\'s confidence is spent.', staff: 'Staff goodwill is spent.', public: 'Public patience is spent.', group: 'The restore order is already set.', played: '' };
function blockedText(why, s) { if (why === 'unknown') return 'Needs the test result' + (s.known < days() * SPD ? ': back on Day ' + dayOf(s.known) + '.' : '.'); return BLOCK[why] || ''; }
// what a move does over the week, in one plain line: the number is the model re-run without the move (engine: Z.effect)
function effect(l, id) { const e = Z.effect(D, pz, l, id), k = Z.card(D, id), g = rd(e.gain), parts = [];
  if (k.kind === 'stand' && Math.abs(e.gain) < 0.5) return { cls: 'none', head: 'Treats nobody', text: 'It buys standing for a harder decision later in the week.', e };
  if (Math.abs(e.gain) < 0.5) return { cls: 'none', head: 'Changes nothing', text: Z.whyNot(D, pz, l, id), e };
  if (Math.abs(e.waits) >= 0.5) parts.push(num(Math.abs(e.waits)) + (e.waits > 0 ? ' fewer' : ' more') + ' 12-hour waits here'); if (e.there >= 0.5) parts.push(num(e.there) + ' more next door'); if (Math.abs(e.post) >= 0.5) parts.push(num(Math.abs(e.post)) + (e.post > 0 ? ' more' : ' fewer') + ' operations put off');
  if (e.gain < 0) return { cls: 'worse', head: num(-e.gain) + ' more ' + people(-g) + ' delayed', text: parts.join(', ') + '.', e };
  return { cls: 'good', head: num(e.gain) + ' fewer ' + people(g) + ' delayed', text: parts.length > 1 ? parts.join(', ') + '.' : '', e }; }
// the goal as one track: the shaded part is the goal, the dot is this plan, the tick is doing nothing
function track(value) { const span = Math.max(1, pz.base - pz.target), lo = pz.target - span, hi = Math.max(pz.base, value) + span * 0.12, pc = v => (Math.max(0.02, Math.min(0.98, (v - lo) / (hi - lo))) * 100).toFixed(1) + '%', ok = rd(value) <= pz.target;
  return '<div class="dly-track" aria-hidden="true"><span class="dly-track-goal" style="width:' + pc(pz.target) + '"></span><span class="dly-track-none" style="left:' + pc(pz.base) + '"></span><span class="dly-track-you' + (ok ? ' ok' : '') + '" style="left:' + pc(value) + '"></span></div>'
    + '<p class="dly-track-key soft"><span>Goal: ' + num(pz.target) + ' or fewer</span><span>Doing nothing: ' + num(pz.base) + '</span></p>'; }
// the crisis as a short list: what is coming and when
function when(a, z) { const d1 = dayOf(a), d2 = Math.ceil(z / SPD); return a === 0 && z >= days() * SPD ? 'All week' : d1 >= d2 ? 'Day ' + d1 : (z >= days() * SPD ? 'From Day ' + d1 : 'Days ' + d1 + ' to ' + d2); }
function threats() { const x = Z.ctx(D, pz), out = [];
  x.eff.forEach(e => { if (!e.def.line) return; out.push({ a: e.a, z: e.z, text: when(e.a, e.z) + ': ' + plainFill(e.def.line).replace('[n]', num(e.size)) }); });
  if (x.ob) out.push({ a: x.ob.a, z: x.K, text: (x.ob.a ? 'Day ' + dayOf(x.ob.a) : 'Day 1') + ': ' + plainFill(cs.outbreak.line) });
  if (x.su) out.push({ a: x.su.a, z: x.K, text: (x.su.a ? 'From Day ' + dayOf(x.su.a) : 'All week') + ': ' + plainFill(cs.supply.line) });
  return out.sort((p, q) => p.a - q.a); }
function spark(mine, other) { const W = 300, Hh = 64, n = mine.length, v = p => p.waits + p.post, max = Math.max(1e-9, ...mine.map(v), ...(other || []).map(v)) * 1.08, x = i => (i / (n - 1) * W).toFixed(1), y = q => (Hh - q / max * Hh).toFixed(1);
  const path = s => 'M' + s.map((p, i) => x(i) + ',' + y(v(p))).join('L'); let h = '<svg class="dly-spark" viewBox="0 -2 ' + W + ' ' + (Hh + 16) + '" role="img" aria-label="People delayed, day by day, over the week">';
  threats().forEach(t => { h += '<rect class="dly-threat" x="' + x(t.a) + '" y="0" width="' + Math.max(1, x(Math.min(n - 1, t.z)) - x(t.a)).toFixed(1) + '" height="' + Hh + '"/>'; });
  for (let d = 0; d < days(); d++) h += '<line class="dly-turnline' + (d === day && !result ? ' on' : '') + '" x1="' + x(d * SPD) + '" x2="' + x(d * SPD) + '" y1="0" y2="' + Hh + '"/><text class="dly-turntext" x="' + (+x(d * SPD) + 2) + '" y="' + (Hh + 12) + '">Day ' + (d + 1) + '</text>';
  return h + (other ? '<path class="dly-line other" d="' + path(other) + '"/>' : '') + '<path class="dly-line" d="' + path(mine) + '"/></svg>'; }
function standHtml(st) { return '<p id="crStand" class="cr-stand">' + Z.AUD.map((a, i) => '<span class="cr-aud" data-aud="' + a + '"><span class="cr-audname">' + STAND[a] + '</span> <span class="cr-pips" role="img" aria-label="' + st[i] + '">' + Array.from({ length: Math.max(st[i], D.n('cr_stand_start')) }, (_, j) => '<span class="cr-pip' + (j < st[i] ? ' on' : '') + '"></span>').join('') + '</span></span>').join('') + '</p>'; }
function cardHtml(id, s) { const k = Z.card(D, id), used = line.find(m => m[0] === id), on = picked === id, why = used ? '' : Z.blocked(D, pz, s, id, day), fx = used ? effect(line, id) : on ? effect(plan(), id) : null, cost = costText(id);
  return '<div class="option-card dly-card' + (on ? ' on' : '') + (used ? ' used' : '') + (why ? ' blocked' : '') + '" data-card="' + id + '"><button type="button" class="option dly-pick" data-pick="' + id + '" aria-pressed="' + (on ? 'true' : 'false') + '"' + (used || why ? ' disabled' : '') + '>'
    + '<b>' + esc(k.name) + '</b>' + (used ? ' <span class="dly-played">played on Day ' + (used[1] + 1) + '</span>' : on ? ' <span class="dly-played">chosen for today</span>' : '') + '<span class="dly-does">' + plainFill(k.short) + '</span></button>'
    + '<p class="dly-size">' + face(id) + (used ? '' : esc(lands(id, day))) + '</p>'
    + (cost ? '<p class="cr-cost">' + cost + '.</p>' : '')
    + (why ? '<p class="cr-blocked" data-blocked="' + why + '">' + esc(blockedText(why, s)) + '</p>' : '')
    + (fx ? '<p class="dly-fx dly-fx-' + fx.cls + '" data-fx="' + id + '"><b>' + fx.head + '.</b>' + (fx.text ? ' ' + esc(fx.text) : '') + '</p>' : '')
    + '<button type="button" class="quiet option-src-btn" data-ev="' + id + '" aria-expanded="' + (open[id] ? 'true' : 'false') + '">Evidence</button>'
    + (open[id] ? '<div class="option-src"><p>' + plainFill(k.does) + '</p><p class="soft">Knock-on: ' + esc(k.cost_text) + '</p><p>' + fill(k.ev) + '</p>' + k.keys.map(key => X.srcLine(key)).join('') + (k.rows || []).map(r => X.srcLine(null, X.rowSource(r.replace('{trust}', pz.trust)))).join('') + '</div>' : '') + '</div>'; }
// what changed this morning: the crisis moving on, and cards played earlier that land today
function morning() { const x = Z.ctx(D, pz), a = day * SPD, b = a + SPD, out = [];
  threats().forEach(t => { if (t.a >= a && t.a < b && day > 0) out.push(t.text.replace(/^[^:]+: /, '')); });
  line.forEach(m => { const z = x.size[m[0]], at = m[1] * SPD + z.lead_s; if (z.lead_s && m[1] < day && at >= a && at < b) out.push(Z.card(D, m[0]).name + ' lands today.'); });
  if (x.ob && day > 0) { const s = Z.stateAt(D, pz, line, day); if (s.inf >= 1) out.push(num(s.inf) + ' beds are closed by infection' + (s.contAt <= a ? ', and it is contained.' : ', and it is still spreading.')); if (s.known >= a && s.known < b) out.push('The test result is back.'); }
  if (x.su) { const s = Z.stateAt(D, pz, line, day); out.push(s.stock > 0.05 ? 'Stock left: ' + (+s.stock.toFixed(1)) + ' days of normal use.' : 'The stock has run out.'); }
  return out; }
function moveList(title, anns, total, id) { let h = '<div class="dly-col" id="' + id + '"><h3>' + title + ': ' + modelNum(total) + '</h3>';
  for (let d = 0; d < turns(); d++) { const ms = anns.filter(a => a.day === d); h += '<div class="dly-turn"><span class="dly-turnname">Day ' + (d + 1) + '</span>' + (ms.length ? ms.map(a => '<p class="dly-move"><b>' + esc(Z.card(D, a.card).name) + '</b>' + (a.mark ? ' <span class="dly-mark dly-mark-' + (a.mark[0] === '!' ? 'good' : 'bad') + '" title="' + ({ '!': 'A best move', '?': 'A weak move', '??': 'A move that hurt' })[a.mark] + '">' + a.mark + '</span>' : '') + '<span class="dly-why">' + esc(a.why) + '</span></p>').join('') : '<p class="dly-move soft">Held.</p>') + '</div>'; }
  return h + '</div>'; }
const real = () => '<p class="dly-lesson">' + fill(cs.real) + '</p>' + (cs.note ? '<p class="soft">' + esc(cs.note) + '</p>' : '') + cs.keys.map(k => X.srcLine(k)).join('');
function panel(box) { const b = Y.base(D, pz.trust), s = Z.stateAt(D, pz, line, day);
  let h = '<p class="memo-kicker">' + kicker() + '</p><h2 id="crHead">' + esc(cs.open) + '</h2>'
    + '<p id="crModel" class="soft">' + esc(cs.where) + ' Here it happens to the ' + esc(TRUST[pz.trust] || pz.trust) + ' Trust area. ' + (result ? '' : 'You have ' + turns() + ' decisions, one a day; then the rest of the week plays out.') + '</p>'
    + (pz.noexec ? '<p id="crNoExec" class="cr-setting">In this week\'s setting, no Executive is sitting: anything that needs the Department\'s sign-off lands ' + X.fig('cr_noexec_delay_days', X.count(D.n('cr_noexec_delay_days'), 'day')) + ' later.</p>' : '')
    + (result ? '' : '<ul id="crThreats" class="dly-threats">' + threats().map(t => '<li>' + esc(t.text) + '</li>').join('') + '</ul>'); // the result leads with the stars
  if (!result) { const cur = Z.sim(D, pz, plan(), true), ok = rd(cur.value) <= pz.target, m = morning();
    h += '<p id="crTarget" class="dly-goal">Goal: <b>' + num(pz.target) + ' or fewer</b> people delayed over the seven days.</p>'
      + '<p id="crLive" class="dly-live' + (ok ? ' ok' : '') + '">On course for <b id="crNumber">' + modelNum(cur.value) + '</b>' + (ok ? ': on target.' : '.') + '</p>' + track(cur.value)
      + standHtml(s.st)
      + (line.length ? '<ul id="crLog" class="dly-log">' + line.map(q => { const fx = effect(line, q[0]); return '<li><span class="dly-turnname">Day ' + (q[1] + 1) + '</span> <b>' + esc(Z.card(D, q[0]).name) + '</b> <span class="dly-fx-' + fx.cls + '">' + fx.head.toLowerCase() + '</span></li>'; }).join('') + '</ul>' : '')
      + '<p id="crTurn"><b>Day ' + (day + 1) + '. Decision ' + (day + 1) + ' of ' + turns() + '.</b> ' + (m.length ? '<span id="crMorning">' + m.map(esc).join(' ') + '</span> ' : '') + 'Choose one card to play today, or hold.' + (day === turns() - 1 ? ' This is the last decision: after it the rest of the week plays out.' : '') + '</p>'
      + '<div id="crHand">' + pz.hand.map(id => cardHtml(id, s)).join('') + '</div><p><button type="button" class="main" id="btnDay"></button></p>'
      + '<h3 class="dly-sub">The week, day by day</h3><p class="soft dly-sparkkey">Solid: your plan. Dashed: doing nothing. Shaded: the crisis.</p>' + spark(cur.series, none.series)
      + '<details class="more" id="crReal"><summary>What really happened</summary>' + real() + '</details>'
      + '<details class="more" id="crHow"><summary>How standing works</summary><p>Each kind of standing starts at ' + X.fig('cr_stand_start', String(D.n('cr_stand_start'))) + '. A card that costs standing cannot be played once it is spent. Standing never changes how patients fare: it decides only what you may do and when. Its sizes are the game\'s assumptions, not evidence.</p></details>'; }
  else { const mine = Z.annotate(D, pz, result.line), bestL = pz.lines[0], best = Z.annotate(D, pz, bestL), ms = Z.sim(D, pz, result.line, true), bs = Z.sim(D, pz, bestL, true), stars = result.stars;
    h += '<div id="crResult"><h3 class="dly-stars">' + starsHtml(stars) + '</h3>'
      + '<p id="crVerdict">' + (stars === 3 ? 'The best line.' : stars === 2 ? 'On target.' : stars === 1 ? 'Over the target.' : 'No better than doing nothing.') + ' You: <b>' + num(result.value) + '</b> people delayed. Best possible: ' + num(pz.best) + '. You reached <b id="crReach">' + Z.reach(pz, result.value) + '%</b> of the best possible.</p>' + track(result.value)
      + '<p id="crSplit" class="soft">Your week: ' + num(ms.waits - ms.there) + ' waited over 12 hours here' + (ms.there >= 0.5 ? ', ' + num(ms.there) + ' more next door' : '') + ', ' + num(ms.post) + ' planned operations put off' + (ms.forced >= 0.5 ? ' (' + num(ms.forced) + ' of them by the crisis itself)' : '') + '.</p>'
      + (practice && done ? '<p class="soft" id="crPractice">Practice. Your counted answer stays ' + starsHtml(done.stars) + ' (' + num(done.value) + ').</p>' : '')
      + spark(ms.series, bs.series) + '<p class="soft dly-sparkkey">Solid: your week. Dashed: the best line.</p>'
      + '<div class="dly-lines">' + moveList('Your line', mine, result.value, 'crMine') + moveList('The best line', best, pz.best, 'crBest') + '</div>'
      + '<h3>What really happened</h3><div id="crLesson">' + real() + '</div>'
      + '<p>Share: <code id="crShare">' + esc((done || result).share) + '</code> <button type="button" class="small" id="btnCopyShare">Copy</button></p>'
      + '<p class="soft">' + (isCase ? 'Cases can be replayed; your best stars are kept.' : 'Only your first answer counts. A new week comes tomorrow.') + '</p></div>'; }
  box.innerHTML = h;
  { const live = box.querySelector('#crNumber'), tgt = live && (live.querySelector('.fig') || live), now = live && !result ? rd(Z.sim(D, pz, plan()).value) : null, tag = pz.n || pz.case; // the live number rolls to its new value
    if (tgt && shown != null && now != null && shown !== now && shownFor === tag) X.roll(tgt, shown, now, v => num(v)); shown = now; shownFor = tag; }
  box.querySelectorAll('[data-pick]').forEach(e => { e.onclick = () => { picked = picked === e.dataset.pick ? null : e.dataset.pick; X.draw(); }; });
  // a tap anywhere on a card's face chooses it, not only on its title line (its links and its "more" still work as themselves)
  box.querySelectorAll('.dly-card[data-card]').forEach(c => { const b = c.querySelector('[data-pick]'); if (b && !b.disabled) c.addEventListener('click', ev => { if (ev.target.closest('button, a, summary, details')) return; b.click(); }); });
  box.querySelectorAll('[data-ev]').forEach(e => { e.onclick = () => { open[e.dataset.ev] = !open[e.dataset.ev]; X.draw(); }; });
  const cp = $('btnCopyShare'); if (cp) cp.onclick = () => { const t = (done || result).share; try { navigator.clipboard.writeText(t).then(() => X.say('Copied.'), () => X.say('Select the line to copy it.')); } catch (e) { X.say('Select the line to copy it.'); } };
  if ($('btnDay')) $('btnDay').onclick = next;
  const last = day === turns() - 1, label = result ? (isCase ? 'Play again' : 'Practise again') : (picked ? 'Play it' : 'Hold') + (last ? ' · play out the week' : ' · go to Day ' + (day + 2));
  X.playLabel = label; X.setPlay(label, 'play'); if ($('btnDay')) $('btnDay').textContent = label; }
function next() {
  if (result) { X.sheet.set('half'); practice = !isCase; line = []; picked = null; day = 0; result = null; if (!isCase) X.say('Practice: this does not change today\'s answer.'); X.draw(); return; }
  if (picked) line.push([picked, day]); picked = null;
  if (day < turns() - 1) { day++; X.say(''); X.draw(); const g = $('crTarget'), sb = $('sheetBody'); if (g && sb) sb.scrollTop = Math.max(0, g.offsetTop - sb.offsetTop - 6); return; }
  const r = Z.sim(D, pz, line), stars = Z.stars(pz, r.value); result = { line: line.slice(), value: r.value, stars, share: Z.share(D, pz, line, stars) + (X.SITE ? '\n' + X.SITE : '') };
  if (isCase) { const old = X.store.get('sevencase_' + pz.case); if (!old || stars > old.stars || (stars === old.stars && r.value < old.value)) X.store.set('sevencase_' + pz.case, { stars, value: r.value, share: result.share }); done = null; }
  else if (!done) { done = { n: pz.n, line: result.line, value: r.value, stars, share: result.share }; X.store.set('seven_' + pz.n, done); }
  X.draw(); X.sheet.set('full'); $('sheetBody').scrollTop = 0; }
// The map: the trust's A&E hospitals with a pressure ring, and the people past 12 hours as dots (capped, then a count).
function sites() { return D.par.nodes.filter(nd => nd.type === 'hospital' && (nd.wards.ed || 0) > 0 && X.siteTrust(nd.site) === pz.trust).map(nd => ({ site: nd.site, att: (nd.real || []).reduce((a, h) => a + (D.figures['site_' + h + '_t1_att'] ? +D.figures['site_' + h + '_t1_att'].value : 0), 0) })); }
let notes = []; const before = X.boardNotes; X.boardNotes = () => state.game === 'week' || /^case_/.test(state.game || '') ? notes : (before ? before() : []);
function drawMap() { notes = []; if (!pz || !(state.game === 'week' || /^case_/.test(state.game))) return; const g = X.gOver, el = X.el, b = Y.base(D, pz.trust), S = sites(), tot = S.reduce((a, s) => a + s.att, 0) || 1;
  const series = Z.sim(D, pz, result ? result.line : plan(), true).series, k = Math.min(series.length - 1, result ? series.length - 1 : day * SPD + SPD - 1), now = series[k], cap = 24, here = p => p.waits - p.there;
  let stock = 0, stock0 = 0; for (let t = Math.max(0, k - 3); t <= k; t++) { stock += here(series[t]); stock0 += here(none.series[t]); } // people in A&E past 12 hours at the end of the day
  const vb = X.view.target(), box = X.svg.getBoundingClientRect(), u = 6.2 * Math.max(1, Math.min(1.6, Math.min(box.width, box.height) / 420)) * Math.max(vb.width / (box.width || 1), vb.height / (box.height || 1));
  const P = S.map(s => { const st = D.map.sites.find(q => q.id === s.site), p = X.px(st.lon, st.lat); return { s, st, x: p[0], y: p[1], x0: p[0], y0: p[1] }; }), stepU = .8 * u;
  // each hospital's marks are one block: its name above, the ring, the dots and the count below. Blocks that would cover each
  // other move apart (up and down first, as the words are wide), with a thin line back to the real site (clutter review)
  P.forEach(q => { const share = q.s.att / tot; q.share = share; q.n = rd(stock * share); q.n0 = rd(stock0 * share); q.shownN = Math.min(q.n, cap); q.count = q.n + ' past 12 hours' + (q.n0 !== q.n ? ' (' + q.n0 + ' if nothing is done)' : '');
    const half = Math.max(q.count.length * 1.4 * .58, q.st.name.length * 1.7 * .62, 6.4, 5.2) * u / 2 + .4 * u; q.box = [-half, -5.4 * u, half, 3.8 * u + Math.ceil(q.shownN / 8) * stepU + 2 * u]; });
  const over = (a, b) => [Math.min(a.x + a.box[2], b.x + b.box[2]) - Math.max(a.x + a.box[0], b.x + b.box[0]), Math.min(a.y + a.box[3], b.y + b.box[3]) - Math.max(a.y + a.box[1], b.y + b.box[1])];
  for (let it = 0; it < 80; it++) { let any = false; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j], o = over(a, b); if (o[0] <= 0 || o[1] <= 0) continue; any = true;
      if (o[1] <= o[0]) { const d = (o[1] / 2 + .2 * u) * (a.y < b.y || (a.y === b.y && i < j) ? 1 : -1); a.y -= d; b.y += d; } else { const d = (o[0] / 2 + .2 * u) * (a.x < b.x ? 1 : -1); a.x -= d; b.x += d; } }
    if (!any) break; }
  P.forEach(q => { const level = now.share <= b.p12 * 1.05 ? 'calm' : now.share <= b.p12 * 1.5 ? 'amber' : 'red', x = q.x, y = q.y, shownN = q.shownN;
    if (Math.hypot(x - q.x0, y - q.y0) > 2.6 * u) { el('path', { d: 'M' + q.x0.toFixed(2) + ',' + q.y0.toFixed(2) + 'L' + x.toFixed(2) + ',' + y.toFixed(2), class: 'leader' }, g); el('circle', { cx: q.x0, cy: q.y0, r: .45 * u, class: 'leader-dot' }, g); }
    el('circle', { cx: x, cy: y, r: 2.4 * u, 'stroke-width': (level === 'calm' ? .45 : level === 'amber' ? .7 : .9) * u, class: 'dly-ring ' + level }, g); el('rect', { x: x - 1.1 * u, y: y - 1.1 * u, width: 2.2 * u, height: 2.2 * u, 'stroke-width': .25 * u, class: 'dly-hosp' }, g);
    const lab = el('text', { x, y: y - 3.4 * u, 'font-size': 1.7 * u, 'stroke-width': .5 * u, class: 'dly-label' }, g); lab.textContent = q.st.name; notes.push({ text: q.st.name, cls: 'hospital', x, z: y - 3.4 * u, rank: 0.5, key: 'cr-' + q.st.id });
    for (let i = 0; i < shownN; i++) { const col = i % 8, row = Math.floor(i / 8); el('circle', { cx: x - 3.5 * stepU + col * stepU, cy: y + 3.8 * u + row * stepU, r: .28 * u, class: 'dly-dot' }, g); }
    const c = el('text', { x, y: y + 3.8 * u + Math.ceil(shownN / 8) * stepU + 1.4 * u, 'font-size': 1.4 * u, 'stroke-width': .4 * u, class: 'dly-count' }, g); c.textContent = q.count; const rows = Math.ceil(shownN / 8); notes.push({ text: c.textContent, cls: 'hospital', x, z: y + 3.8 * u + Math.max(0, rows - 1) * stepU + (rows ? .7 * u : 0), rank: 0.6, key: 'crc-' + q.st.id, below: true }); }); } // on the 3D board the count hangs just under the dots
function begin(p, asCase) { pz = p; cs = Z.case(D, pz.case); isCase = asCase; line = []; picked = null; day = 0; result = null; practice = false; open = {}; none = Z.sim(D, pz, [], true); done = asCase ? null : X.store.get('seven_' + pz.n);
  if (done) result = { line: done.line, value: done.value, stars: done.stars, share: done.share };
  ['btnToday', 'btnClear', 'btnUndo', 'budget', 'wages', 'btnSave'].forEach(k => { $(k).hidden = true; });
  X.planPanel = panel; X.noMoving = true; X.siteClick = () => true; X.zoneClick = () => {}; X.siteHidden = () => true; X.afterDraw = drawMap; X.playMode = next; X.playLabel = 'Hold';
  X.goal = ''; $('goalText').textContent = ''; X.setFocus(pz.trust); if (result) setTimeout(() => X.sheet.set('full'), 0); }
X.modes.week = { start() { const m = /[?&]n=(\d+)/.exec(location.search || ''); begin(Z.get(D, m ? Math.max(D.n('cr_first'), Math.min(+m[1], Z.number(D, today()))) : Z.number(D, today())), false); /* a link to a week can go back, never ahead */ }, resume() {} };
Z.cases(D).forEach(c => { X.modes['case_' + c.id] = { start() { begin(Z.getCase(D, c.id), true); }, resume() {} }; });
// the list behind the menu's Seven Days button: today's week, the named cases, and COVID-19 as the long case
X.sevenList = () => [{ id: 'week', name: 'Today\'s crisis', full: 'Today\'s crisis', line: 'Today\'s crisis: the same week for everyone, new each day. Your first answer counts.' }]
  .concat(Z.cases(D).map(c => ({ id: 'case_' + c.id, name: c.short || c.name, full: c.name, line: c.menu, stars: () => (X.store.get('sevencase_' + c.id) || {}).stars || 0 })))
  .concat([{ id: 'covid', name: 'COVID-19', full: 'COVID-19 in 2020', line: 'The long case: choose the measures; your hospital admissions are compared with what really happened.' }]);
// for the checks: the week, the line so far and helpers to drive the board
X.seven = () => ({ pz, line: line.slice(), picked, day, result, done, practice, isCase });
})();

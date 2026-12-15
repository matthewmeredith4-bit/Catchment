// Seven Days (Matt, 15 Dec 2026): one real trust, ONE crisis, seven days, one decision a day. It takes the place of the Daily
// and Outbreak buttons. Each crisis is modelled on a real event somewhere in the world (v1/crisis/cases.json names it and its
// sources) and set down in a Northern Ireland trust. Everything is deterministic: the same number gives everyone the same week.
//
// The trust is the Daily's model (engine/daily.js, Y.base): patients needing a bed against beds, rule R13 for 12-hour waits,
// the neighbouring trusts as one pool so that patients sent next door still count. It is stepped every three hours for a week.
//   a crisis is a short list of effects on channels: extra admissions (adm), extra A&E visits (att), beds without staff (staff),
//   beds closed (closed), discharges lost (cut), planned admissions that cannot go ahead (planned), roads closed (roads);
//   two crises have a rule of their own: a ward outbreak that spreads until it is contained, and a supply that runs down.
//   a card changes one of those (from when it lands), or is one of the Daily's measures (beds, cover, pause, divert ...).
// Politics is process, never a verdict: every card may cost standing with the Department, staff or the public, a card cannot be
// played if that standing is spent, and with no Executive sitting a card that needs the Department's sign-off lands a day later.
// Standing never changes a health outcome by itself: it only decides what may be done, and when.
// The score is one number of people: those who waited over 12 hours in A&E (here and, if sent there, next door) plus those whose
// planned operation was put off. The solver tries every line of play, so the best line is known.
(function (C) {
'use strict';
const Z = C.Crisis = {}, Y = C.Daily, DT = 3, SPD = 24 / DT, AUD = ['dept', 'staff', 'public']; // DT: the model's time step in hours (a numerical choice, not a figure)
Z.AUD = AUD; Z.AUD_NAME = { dept: 'the Department', staff: 'staff', public: 'the public' };
Z.days = D => D.n('cr_days');
Z.cases = D => D.crisis.cases.cases.filter(c => !c.hidden);
Z.case = (D, id) => D.crisis.cases.cases.find(c => c.id === id);
Z.card = (D, id) => D.crisis.cards.cards.find(c => c.id === id);
Z.number = Y.number; Z.dateOf = Y.dateOf;
const steps = h => Math.round(h / DT);
// What a card would do in this week: sizes from the bank, for the card's face and for the model. Times are in steps.
Z.size = function (D, pz, id) { const k = Z.card(D, id), late = k.signoff && pz.noexec ? D.n('cr_noexec_delay_days') * SPD : 0, n = key => D.n(key);
  if (k.kind === 'daily') { const z = Object.assign({}, Y.size(D, pz.trust, k.daily)); ['lead', 'hours', 'notice'].forEach(f => { if (z[f] != null) z[f + '_s'] = steps(z[f]); }); z.lead_s = (z.lead_s || 0) + late; z.late = late; return z; }
  const z = { late, lead_s: (k.lead ? n(k.lead) * SPD : 0) + late };
  if (k.mult) z.mult = n(k.mult); if (k.notice) z.notice_s = n(k.notice) * SPD; if (k.share) z.share = n(k.share); if (k.use) z.use = n(k.use); if (k.add) z.add = n(k.add);
  return z; };
const curveOf = x => f => Math.min(x.pmax, x.p0 + x.k * Math.pow(Math.max(0, f - x.occ0), 2));
// Everything the step loop needs, read from the bank once for a week.
const CTX = new WeakMap();
Z.ctx = function (D, pz) { let x = CTX.get(pz); if (x) return x;
  const cs = Z.case(D, pz.case), days = Z.days(D), K = days * SPD, b = Y.base(D, pz.trust), nb = Y.base(D, pz.trust, true), sh = pz.shift || 0;
  const eff = cs.effects.map(e => { const mv = e.moves ? sh : 0, a = Math.round((e.from + mv) * SPD), z = Math.min(K, Math.round((e.to + mv) * SPD)), lev = new Float64Array(K);
    let size = e.ch === 'roads' ? 1 : D.n(e.size); if (e.inverse) size = 1 - size; if (e.ch === 'staff' || e.ch === 'closed') size = Math.round(size * (e.beds ? 1 : b.beds));
    for (let k = a; k < z; k++) lev[k] = size * (e.fade ? Math.min(1, (z - k) / (e.fade * SPD)) : 1);
    return { id: e.id, ch: e.ch, a, z, size, lev, regional: !!(e.regional || cs.regional), def: e }; });
  const size = {}; pz.hand.forEach(id => { size[id] = Z.size(D, pz, id); });
  x = { cs, days, turns: Math.min(days, pz.turns || days), K, b, nb, eff, size, sh, tau: D.n('dly_pause_bed_days') * 24, pauseH: D.n('dly_pause_days') * 24, admitted: D.n('dly_amb_arrival_admitted'), p0: D.n('p12_p0'), k: D.n('p12_k'), pmax: D.n('p12_max'), occ0: D.n('p12_occ0'),
    wPost: D.n('cr_post_weight'), dcPer: D.n('cr_daycase_per_inpatient'), start: D.n('cr_stand_start'), cards: {} };
  pz.hand.forEach(id => { const k = Z.card(D, id), cost = {}, gain = {}; AUD.forEach(a => { cost[a] = k.cost && k.cost[a] ? D.n(k.cost[a]) : 0; gain[a] = k.gain && k.gain[a] ? D.n(k.gain[a]) : 0; }); x.cards[id] = { k, cost, gain, targets: (k.targets || []).map(t => eff.findIndex(e => e.id === t)).filter(i => i >= 0) }; });
  x.curve = curveOf(x);
  if (cs.outbreak) { const o = cs.outbreak; x.ob = { a: Math.round((o.from + sh) * SPD), bay: D.n(o.bay), ward: D.n(o.ward), cap: D.n(o.ward) * D.n(o.max_wards), g: Math.pow(1 + D.n(o.growth), 1 / SPD), known: Math.round((o.from + sh + D.n(o.known_days)) * SPD), clear: D.n(o.clear_days) * SPD }; }
  if (cs.supply) { const u = cs.supply; x.su = { a: Math.round((u.from + sh) * SPD), stock: D.n(u.stock_days), inflow: D.n(u.inflow), em: D.n(u.em_share), hit: D.n(u.em_cut) }; }
  CTX.set(pz, x); return x; };
// The start of the week.
Z.init = function (D, pz) { const x = Z.ctx(D, pz), b = x.b, I = Infinity;
  return { N: b.occupied, Nn: x.nb.occupied, Nn0: x.nb.occupied, F: 0, waits: 0, there: 0, post: 0, forced: 0, moved: 0, st: [x.start, x.start, x.start], played: {}, mods: [], group: {},
    escFrom: I, escBeds: 0, otTo: I, agFrom: I, agTo: I, agBeds: 0, milFrom: I, milBeds: 0, pauseFrom: I, pauseTo: I, pauseRate: 0, d2aFrom: I, d2aRate: 0, divFrom: I, divTo: I, divShare: 0, mutAt: I, mutN: 0, mutDone: false,
    inf: 0, contAt: I, known: x.ob ? x.ob.known : 0, growMult: 1, growFrom: I, stock: x.su ? x.su.stock : 0, useMult: 1, useFrom: I, addIn: 0, addFrom: I, triFrom: I, triShare: 0, triUse: 0 }; };
const clone = s => { const c = Object.assign({}, s); c.st = s.st.slice(); c.played = Object.assign({}, s.played); c.mods = s.mods.slice(); c.group = Object.assign({}, s.group); return c; };
Z.clone = clone;
// May this card be played on this day? Returns '' if it may, or the reason it may not.
Z.blocked = function (D, pz, s, id, day) { const x = Z.ctx(D, pz), c = x.cards[id], k = c.k;
  if (s.played[id] != null) return 'played';
  if (k.group && s.group[k.group]) return 'group';
  if (k.needs === 'known' && s.known > day * SPD) return 'unknown';
  for (let i = 0; i < 3; i++) if (s.st[i] < c.cost[AUD[i]]) return AUD[i];
  return ''; };
// Play a card at the start of a day (the caller has checked Z.blocked).
Z.apply = function (D, pz, s, id, day) { const x = Z.ctx(D, pz), c = x.cards[id], k = c.k, z = x.size[id], t = day * SPD, at = t + z.lead_s;
  s.played[id] = day; if (k.group) s.group[k.group] = id; for (let i = 0; i < 3; i++) s.st[i] += c.gain[AUD[i]] - c.cost[AUD[i]];
  if (k.kind === 'daily') { const d = k.daily;
    if (d === 'escalation') { s.escFrom = at; s.escBeds = z.beds; s.otTo = at + z.hours_s; }
    else if (d === 'agency') { s.agFrom = at; s.agTo = at + z.hours_s; s.agBeds = z.beds; }
    else if (d === 'military') { s.milFrom = at; s.milBeds = z.beds; }
    else if (d === 'pause') { s.pauseFrom = (day + 1) * SPD; s.pauseTo = s.pauseFrom + x.pauseH / DT; s.pauseRate = z.per_day / 24; } // the next morning's lists
    else if (d === 'd2a') { s.d2aFrom = at; s.d2aRate = z.per_day / 24; }
    else if (d === 'divert') { s.divFrom = t; s.divTo = t + z.hours_s; s.divShare = z.share; }
    else if (d === 'mutual') { s.mutAt = at; s.mutN = z.patients; } }
  else if (k.kind === 'mod') c.targets.forEach(i => s.mods.push([i, at, z.mult, k.only === 'daycase'])); // the effect is this much smaller from when the card lands (on day-case lists only, if the card says so)
  else if (k.kind === 'cancel') c.targets.forEach(i => { if (t + z.notice_s <= x.eff[i].a) s.mods.push([i, 0, 0]); }); // in place in time, or not at all
  else if (k.kind === 'test') s.known = Math.min(s.known, at);
  else if (k.kind === 'contain') s.contAt = Math.min(s.contAt, at);
  else if (k.kind === 'closeward') { if (x.ob && t >= x.ob.a) { s.inf = Math.max(s.inf, x.ob.ward); s.contAt = Math.min(s.contAt, t); } }
  else if (k.kind === 'slow') { s.growMult = z.mult; s.growFrom = at; }
  else if (k.kind === 'conserve') { s.useMult = z.mult; s.useFrom = at; }
  else if (k.kind === 'request') { s.addIn = z.add; s.addFrom = at; }
  else if (k.kind === 'triage') { s.triFrom = (day + 1) * SPD; s.triShare = z.share; s.triUse = z.use; } };
// One three-hour step.
function step(x, s, k, series) { const b = x.b, nb = x.nb, E = x.eff, M = s.mods;
  let adm = 0, att = 0, staff = 0, closed = 0, keepD = 1, keepP = 1, keepC = 1, roads = 0, nAdm = 0, nAtt = 0, nKeep = 1;
  for (let i = 0; i < E.length; i++) { const e = E[i]; let v = e.lev[k], vc = v; if (!v) continue; for (let j = 0; j < M.length; j++) if (M[j][0] === i && k >= M[j][1]) { vc *= M[j][2]; if (!M[j][3]) v *= M[j][2]; } if (!v && !vc) continue;
    if (e.ch === 'adm') { adm += v; if (e.regional) nAdm += v; } else if (e.ch === 'att') { att += v; if (e.regional) nAtt += v; } else if (e.ch === 'staff') staff += v; else if (e.ch === 'closed') closed += v;
    else if (e.ch === 'cut') { keepD *= 1 - v; if (e.regional) nKeep *= 1 - v; } else if (e.ch === 'planned') { keepP *= 1 - v; keepC *= 1 - vc; } else roads = 1; } // day-case lists stop with the planned lists
  if (x.ob && k >= x.ob.a) { const o = x.ob; // a ward outbreak: one bay, spreading until it is contained, clear a set time after that
    if (k === o.a && s.inf < o.bay) s.inf = o.bay;
    if (k >= s.contAt + o.clear) s.inf = 0; else if (k < s.contAt && k > o.a) s.inf = Math.min(o.cap, s.inf * (k >= s.growFrom ? 1 + (o.g - 1) * s.growMult : o.g));
    closed += s.inf; }
  let tri = k >= s.triFrom ? s.triShare : 0, short = 0;
  if (x.su && k >= x.su.a) { const u = x.su, cons = k >= s.useFrom ? s.useMult : 1, run = keepP * (1 - (k >= s.triFrom ? s.triUse : 0)), need = (u.em + (1 - u.em) * run) * cons / SPD, inflow = (u.inflow + (k >= s.addFrom ? s.addIn : 0)) / SPD;
    s.stock += inflow - need; // stock and flows in days of normal use
    if (s.stock < 0) { const gap = -s.stock, pl = (1 - u.em) * run * cons / SPD; s.stock = 0; // nothing left: planned operations stop first, then emergency care slows
      if (gap <= pl) { keepP *= 1 - gap / (pl || 1); keepC *= 1 - gap / (pl || 1); } else { keepP = 0; keepC = 0; short = Math.min(1, (gap - pl) / (u.em * cons / SPD)); keepD *= 1 - u.hit * short; } } }
  const div = k >= s.divFrom && k < s.divTo && !roads ? s.divShare : 0, em = b.adm_day / 24 * (1 + adm);
  const forced = b.planned_day / 24 * (1 - keepP), paused = k >= s.pauseFrom && k < s.pauseTo ? s.pauseRate : 0, chosen = Math.max(paused, b.planned_day / 24 * tri) * keepP, pr = forced + chosen, dcs = b.planned_day / 24 * x.dcPer * (1 - keepC); // day cases (home the same day) put off count too, but free no bed
  s.N += DT * (em * (1 - div) + b.planned_day / 24 - b.mu * keepD * s.N - (k >= s.d2aFrom ? s.d2aRate : 0));
  let moved = DT * em * div; if (!s.mutDone && k >= s.mutAt && !roads) { s.N -= s.mutN; s.mutDone = true; moved += s.mutN; }
  const nbIn = nb.adm_day / 24 * (1 + nAdm) + nb.planned_day / 24; s.Nn += DT * (nbIn - nb.mu * nKeep * s.Nn) + moved; s.Nn0 += DT * (nbIn - nb.mu * nKeep * s.Nn0);
  s.F += DT * (pr - s.F / x.tau); s.post += DT * (pr + dcs); s.forced += DT * (forced + dcs); s.moved += moved;
  const want = k >= s.escFrom ? s.escBeds : 0, cover = (k >= s.escFrom && k < s.otTo ? s.escBeds : 0) + (k >= s.agFrom && k < s.agTo ? s.agBeds : 0) + (k >= s.milFrom ? s.milBeds : 0), reopened = Math.min(staff, cover), shut = staff - reopened, extra = Math.min(want, cover - reopened);
  const beds = Math.max(1, b.beds - closed - shut + extra), fill = Math.max(0, s.N - s.F) / beds, p = x.curve(fill - b.fill + b.fill_star), attH = b.att_day / 24 * (1 + att), away = Math.min(attH, em * div / x.admitted);
  const attN = nb.att_day / 24 * (1 + nAtt), there = DT * ((attN + away) * x.curve(s.Nn / nb.beds - nb.fill + nb.fill_star) - attN * x.curve(s.Nn0 / nb.beds - nb.fill + nb.fill_star)), w = DT * (attH - away) * p + there;
  s.waits += w; s.there += there;
  if (series) series.push({ k, need: s.N - s.F, beds, closed, shut, extra, fill, share: p, waits: w, there, post: DT * (pr + dcs), roads, div: div > 0, inf: s.inf, stock: s.stock, short, cover }); }
Z.runDay = function (D, pz, s, day, series) { const x = Z.ctx(D, pz); for (let k = day * SPD; k < (day + 1) * SPD; k++) step(x, s, k, series); return s; };
Z.value = (D, pz, s) => s.waits + Z.ctx(D, pz).wPost * s.post;
Z.turns = (D, pz) => Z.ctx(D, pz).turns;
// Play a line: [[card id, day 0..6], ...]. A move that may not be played (standing spent, result not known) is skipped and listed.
Z.sim = function (D, pz, line, keep) { const x = Z.ctx(D, pz), s = Z.init(D, pz), series = keep ? [] : null, skipped = [], stand = [];
  for (let d = 0; d < x.days; d++) { line.forEach(m => { if (m[1] !== d) return; const why = Z.blocked(D, pz, s, m[0], d); if (why) skipped.push({ card: m[0], day: d, why }); else Z.apply(D, pz, s, m[0], d); }); if (keep) stand.push(s.st.slice()); Z.runDay(D, pz, s, d, series); }
  return { value: Z.value(D, pz, s), waits: s.waits, there: s.there, post: s.post, forced: s.forced, moved: s.moved, st: s.st.slice(), stand, series, skipped, end: s }; };
// The state at the start of a day, after a line's earlier moves (for the board: what may be played now).
Z.stateAt = function (D, pz, line, day) { const s = Z.init(D, pz); for (let d = 0; d < day; d++) { line.forEach(m => { if (m[1] === d && !Z.blocked(D, pz, s, m[0], d)) Z.apply(D, pz, s, m[0], d); }); Z.runDay(D, pz, s, d); } return s; };
const sortLine = l => l.slice().sort((a, b) => a[1] - b[1]);
Z.key = l => sortLine(l).map(m => m[0] + '@' + m[1]).join(' ');
// The best line: every order of play is tried, one card a day or a held day. Among equals, the fewest cards.
Z.solve = function (D, pz) { const x = Z.ctx(D, pz), hand = pz.hand.filter(id => x.cards[id].k.kind !== 'none'), /* a card that can do nothing is never part of the answer */ days = x.turns, eps = 1e-6; let best = Infinity, ties = [], count = 0; const cur = [];
  (function go(s, d) { if (d === days) { count++; for (let e = days; e < x.days; e++) Z.runDay(D, pz, s, e); /* after the last decision the week plays out */ const v = s.waits + x.wPost * s.post; if (v < best - eps) { best = v; ties = [cur.slice()]; } else if (v < best + eps && ties.length < 50) ties.push(cur.slice()); return; }
    for (let i = -1; i < hand.length; i++) { if (i < 0) { go(Z.runDay(D, pz, clone(s), d), d + 1); continue; }
      const id = hand[i]; if (Z.blocked(D, pz, s, id, d)) continue; const n = clone(s); Z.apply(D, pz, n, id, d); cur.push([id, d]); go(Z.runDay(D, pz, n, d), d + 1); cur.pop(); } })(Z.init(D, pz), 0);
  const few = Math.min(...ties.map(l => l.length)); return { value: best, lines: ties.filter(l => l.length === few), count }; };
// The day-by-day line: each morning play the card that most improves the week as forecast with no later plays; hold if none does.
Z.greedy = function (D, pz) { const x = Z.ctx(D, pz), line = []; let s = Z.init(D, pz);
  const rest = (st, d) => { const c = clone(st); for (let e = d; e < x.days; e++) Z.runDay(D, pz, c, e); return c.waits + x.wPost * c.post; };
  for (let d = 0; d < x.turns; d++) { const hold = rest(s, d); let top = null;
    pz.hand.forEach(id => { if (Z.blocked(D, pz, s, id, d)) return; const n = clone(s); Z.apply(D, pz, n, id, d); const g = hold - rest(n, d); if (g > 0.5 && (!top || g > top.g)) top = { id, g, n }; });
    if (top) { line.push([top.id, d]); s = top.n; } Z.runDay(D, pz, s, d); }
  for (let e = x.turns; e < x.days; e++) Z.runDay(D, pz, s, e);
  return { value: Z.value(D, pz, s), line }; };
// What one move of a line did, by re-running the week without it.
Z.effect = function (D, pz, line, id) { const w = Z.sim(D, pz, line), o = Z.sim(D, pz, line.filter(m => m[0] !== id)), m = line.find(q => q[0] === id), sk = w.skipped.find(q => q.card === id);
  return { gain: o.value - w.value, waits: (o.waits - o.there) - (w.waits - w.there), there: w.there - o.there, post: w.post - o.post, skipped: sk ? sk.why : '', day: m ? m[1] : null }; };
// Why a card changed nothing, in plain words.
Z.whyNot = function (D, pz, line, id) { const x = Z.ctx(D, pz), c = x.cards[id], k = c.k, z = x.size[id], m = line.find(q => q[0] === id), t = m[1] * SPD, day = n => 'Day ' + (Math.floor(n / SPD) + 1);
  if (k.kind === 'none') return k.why_not;
  if (k.kind === 'cancel' && c.targets.length) { const e = x.eff[c.targets[0]]; return t + z.notice_s > e.a ? 'Too late: it had to be in place by ' + day(e.a - z.notice_s) + '.' : (k.why_not || 'It changed nothing this week.'); }
  if (t + z.lead_s >= x.K) return 'It lands after the week is over.';
  if ((k.daily === 'agency' || k.daily === 'military') ) return 'No bed is closed for lack of staff while they are here, and no escalation bed needs cover: they have nowhere to work.';
  if (k.daily === 'divert' || k.daily === 'mutual') return 'The roads are closed then, or the neighbouring trusts are as full as this one.';
  return k.why_not || 'It changed nothing this week.'; };
// Marks for each move, as in chess, with the reason worked out by re-running the week without the move.
Z.annotate = function (D, pz, line) { const L = sortLine(line), total = Z.sim(D, pz, L), small = D.n('dly_ann_blunder'), rd = Math.round;
  return L.map((m, i) => { const rest = L.filter((_, j) => j !== i), without = Z.sim(D, pz, rest).value, gain = without - total.value, sk = total.skipped.find(q => q.card === m[0]), k = Z.card(D, m[0]);
    let alt = { g: gain, c: m[0] }; const used = rest.map(q => q[0]);
    pz.hand.forEach(c => { if (used.indexOf(c) >= 0 || c === m[0]) return; const r = Z.sim(D, pz, rest.concat([[c, m[1]]])); if (r.skipped.some(q => q.card === c)) return; const g = without - r.value; if (g > alt.g + 1e-6) alt = { g, c }; });
    const best = alt.c === m[0]; let mark = '', why;
    if (gain < -small) mark = '??'; else if (gain < small) mark = '?'; else if (best) mark = '!'; else if (gain < alt.g * D.n('dly_ann_mistake')) mark = '?';
    if (sk) why = 'It could not be played: ' + ({ dept: 'the Department\'s confidence was spent.', staff: 'staff goodwill was spent.', public: 'public patience was spent.', unknown: 'the test result was not back.', group: 'the other order had been chosen.', played: 'it was already played.' })[sk.why];
    else if (gain < -small) why = 'It made the week worse by ' + rd(-gain) + '.';
    else if (gain < small) why = (k.gain ? 'It bought standing that was not needed. ' : '') + (k.gain ? '' : Z.whyNot(D, pz, L, m[0]));
    else why = 'Without it, ' + rd(gain) + ' more ' + (rd(gain) === 1 ? 'person' : 'people') + ' would have been delayed.' + (k.gain ? ' It bought the standing a later move needed.' : '');
    if (!best && !sk && gain >= small) why += ' ' + Z.card(D, alt.c).name + ' that day would have saved ' + rd(alt.g) + '.';
    return { card: m[0], day: m[1], mark, gain, alt, why }; }); };
Z.stars = (pz, value) => Math.round(value) <= Math.round(pz.best) ? 3 : Math.round(value) <= pz.target ? 2 : Math.round(value) < Math.round(pz.base) ? 1 : 0; // no star for doing no better than nothing
Z.reach = (pz, value) => Math.max(0, Math.min(100, Math.round((pz.base - value) / Math.max(1e-9, pz.base - pz.best) * 100)));
// The share line: spoiler-free (stars, one square a day, no card names). Emoji appear here and nowhere else in the game.
Z.share = function (D, pz, line, stars) { const ann = Z.annotate(D, pz, line), days = Z.ctx(D, pz).turns, sq = []; // green: the move helped; yellow: it changed nothing, hurt, or a better one was open
  for (let d = 0; d < days; d++) { const m = ann.find(q => q.day === d); sq.push(!m ? '⬜' : m.mark[0] === '?' ? '🟨' : '🟩'); }
  return 'Catchment Seven Days ' + (pz.n ? '#' + pz.n : '(' + Z.case(D, pz.case).name + ')') + ' ' + '⭐'.repeat(stars) + '☆'.repeat(3 - stars) + ' ' + sq.join(''); };
// ---- making weeks ----
const TRUSTS = () => Object.keys(C.HOSPITAL_TRUST).map(h => C.HOSPITAL_TRUST[h]).filter((t, i, a) => a.indexOf(t) === i).sort();
// One candidate week for number n (attempt 0, 1, 2 ... until one passes the release rules). The crisis comes from the number
// alone, in rotation, so no two days running are alike; a retry changes the trust, the timing and the hand.
Z.candidate = function (D, n, attempt, caseId) { const lib = Z.cases(D), rng = C.makeRng((n * 2654435761 + attempt * 40503 + 11) >>> 0), pick = a => a[Math.floor(rng.next() * a.length)];
  const cs = caseId ? Z.case(D, caseId) : lib[(n * 2 + Math.floor(n / lib.length)) % lib.length], trust = caseId && cs.home ? cs.home : pick(cs.trusts || TRUSTS()), shift = pick(cs.shifts || [0]);
  const noexec = caseId ? !!cs.case_noexec : n % D.n('cr_noexec_every') === 0, want = D.n('cr_hand'), hand = cs.cards.slice(), pool = cs.pool.slice();
  while (hand.length < want && pool.length) { const c = pool.splice(Math.floor(rng.next() * pool.length), 1)[0]; hand.push(c);
    // nurses and medics need beds to staff: outside a crisis that leaves beds without staff, they come with the escalation card
    if ((c === 'agency' || c === 'military') && !cs.effects.some(e => e.ch === 'staff') && hand.indexOf('escalation') < 0 && hand.length < want) { hand.push('escalation'); pool.splice(pool.indexOf('escalation'), 1); } }
  if (hand.indexOf('escalation') < 0 && !cs.effects.some(e => e.ch === 'staff')) ['agency', 'military'].forEach(c => { const i = hand.indexOf(c); if (i >= 0 && pool.length) hand[i] = pool.splice(Math.floor(rng.next() * pool.length), 1)[0]; });
  const order = D.crisis.cards.cards.map(c => c.id); hand.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return { n: caseId ? null : n, iso: caseId ? null : Z.dateOf(D, n), case: cs.id, trust, shift, noexec, hand, attempt }; };
// The release rules. Returns the finished week and the list of rules it fails (empty = release it).
Z.assess = function (D, pz) {
  // how many decisions a week has depends on its cards: it ends on the day of the last card the best line needs (at least
  // cr_min_turns, at most cr_max_turns), and the rest of the week plays out on its own. Found by solving with a decision every day, then fixed.
  if (!pz.turns) { const sol = Z.solve(D, pz), last = Math.max(...sortLine(sol.lines[0]).map(m => m[1]), -1); return Z.assess(D, Object.assign({}, pz, { turns: Math.min(Z.days(D), D.n('cr_max_turns'), Math.max(D.n('cr_min_turns'), last + 1)) })); }
  const x = Z.ctx(D, pz), base = Z.sim(D, pz, []).value, calm = Z.sim(D, Object.assign({}, pz, { case: 'calm' }), []).value, sol = Z.solve(D, pz), gr = Z.greedy(D, pz), fails = [], one = 1;
  const rb = Math.round(sol.value), rg = Math.round(gr.value), target = Math.max(rb, Math.min(rg - 1, Math.round(sol.value + D.n('dly_target_share') * (gr.value - sol.value)))), best = sortLine(sol.lines[0]);
  if (rg - rb < D.n('dly_min_gap')) fails.push('playing each day by the forecast does as well as the best line');
  if (sol.lines.length > D.n('cr_max_best_lines')) fails.push('too many best lines');
  if (x.turns - best.length > D.n('cr_max_holds')) fails.push('the best line holds too many days');
  if (base - calm < D.n('dly_min_crisis_rise') * calm) fails.push('the crisis hardly shows');
  if (base - sol.value < D.n('cr_min_saving') * (base - calm)) fails.push('the cards hardly matter');
  // every day on the best line offers a real choice: two or more cards that may be played and would help
  for (let d = 0; d < Math.min(x.turns, D.n('cr_choice_days')); d++) { const pre = best.filter(m => m[1] < d), v = Z.sim(D, pz, pre).value, s = Z.stateAt(D, pz, pre, d), n = pz.hand.filter(c => !Z.blocked(D, pz, s, c, d) && (best.some(m => m[0] === c && m[1] === d) || v - Z.sim(D, pz, pre.concat([[c, d]])).value >= one)).length;
    if (n < D.n('dly_min_choices')) { fails.push('a day with fewer than ' + D.n('dly_min_choices') + ' cards that help (day ' + (d + 1) + ')'); break; } }
  const solo = pz.hand.map(c => { let g = -Infinity; for (let d = 0; d < x.turns; d++) { const r = Z.sim(D, pz, [[c, d]]); if (!r.skipped.length) g = Math.max(g, base - r.value); } return g; }), top = Math.max(...solo);
  if (top > D.n('cr_max_card_share') * (base - sol.value)) fails.push('one card does most of the work');
  if (Math.round(base - top) <= target) fails.push('one card reaches the target');
  if (!best.some(m => { const c = x.cards[m[0]]; return AUD.some(a => c.cost[a] > 0); })) fails.push('the best line never spends standing');
  const out = Object.assign({}, pz, { base, calm, best: sol.value, target, greedy: gr, lines: sol.lines.map(sortLine).slice(0, 3), searched: sol.count });
  return { pz: out, fails }; };
Z.generate = function (D, n, maxTries, caseId) { let firstFails = null; for (let a = 0; a < (maxTries || 60); a++) { const r = Z.assess(D, Z.candidate(D, n, a, caseId)); if (a === 0) firstFails = r.fails; if (!r.fails.length) { r.pz.first_try = a === 0; return { pz: r.pz, tries: a + 1, firstFails }; } } return { pz: null, tries: maxTries || 60, firstFails }; };
// The week for a number: from the published list, or made on the spot beyond it (the same for everyone either way).
Z.get = function (D, n) { const hit = ((D.crisis.puzzles && D.crisis.puzzles.puzzles) || []).find(p => p.n === n); return hit || Z.generate(D, n).pz; };
// A named case (the same every time): from the published list, or made on the spot.
Z.getCase = function (D, id) { const hit = ((D.crisis.puzzles && D.crisis.puzzles.cases) || []).find(p => p.case === id); return hit || Z.generate(D, 1, 0, id).pz; };
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

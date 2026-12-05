// The Daily crisis puzzle (brief 5 Dec 2026, Phase 4). One trust area, one scripted 72-hour crisis, a hand of measure cards
// and four turns (Hour 0, Hour 12, Day 2, Day 3). Everything is deterministic: the same number gives everyone the same puzzle.
//
// The model, hour by hour for one trust (every figure is a bank row; nothing is random):
//   patients needing a bed   N += emergency admissions + planned admissions - discharges        (starts at the real occupied beds;
//                            the discharge rate is set so that, with no crisis, N stays where it really is)
//   beds                     K = the trust's real available beds - beds closed by the crisis + beds a card opens
//   12-hour waits this hour  = A&E visits x rule R13's curve at (N / K), anchored so that with no crisis the trust's real
//                              12-hour share comes out
//   crew hours lost          = ambulance arrivals x (handover minutes - the 15-minute standard), handover scaled by rule R20
//                              from the trust's real handover time (December 2025)
// A puzzle is scored on one of the two: patients waiting over 12 hours, or ambulance crew hours lost, over the 72 hours.
// The solver tries every line of play, so the best line is known; release rules decide which puzzles are published
// (v1/tools/make_daily.js writes v1/daily/puzzles.json).
(function (C) {
'use strict';
const DAY = 86400000, Y = C.Daily = {};
Y.epoch = D => Date.parse(D.figures[C.FIGMAP.daily_epoch || 'v1_daily_epoch'].value + 'T00:00:00Z');
Y.number = (D, iso) => Math.floor((Date.parse(iso + 'T00:00:00Z') - Y.epoch(D)) / DAY) + 1;
Y.dateOf = (D, n) => new Date(Y.epoch(D) + (n - 1) * DAY).toISOString().slice(0, 10);
Y.turnHours = D => [0, D.n('dly_turn2_hour'), D.n('dly_turn3_hour'), D.n('dly_turn4_hour')];
Y.TURNS = ['Hour 0', 'Hour 12', 'Day 2', 'Day 3'];
Y.card = (D, id) => D.daily.measures.cards.find(c => c.id === id);
Y.crisis = (D, id) => D.daily.crises.crises.find(c => c.id === id);
const edHospitals = (D, trust) => Object.keys(C.HOSPITAL_TRUST).filter(h => (!trust || C.HOSPITAL_TRUST[h] === trust) && D.figures['site_' + h + '_t1_att']);
// The trust as it really is (all grade A rows): the puzzle's starting point.
Y.base = function (D, trust) { D._dlyBase = D._dlyBase || {}; if (D._dlyBase[trust]) return D._dlyBase[trust];
  const hs = edHospitals(D, trust), all = edHospitals(D), sum = (list, f) => list.reduce((a, h) => a + f(h), 0), r = (h, k) => D.row('v1_hosp_' + h + '_' + k);
  const att = sum(hs, h => D.row('site_' + h + '_t1_att')), long = sum(hs, h => D.row('site_' + h + '_t1_12h')), attNI = sum(all, h => D.row('site_' + h + '_t1_att'));
  const beds = sum(hs, h => r(h, 'acute_beds_available')), occ = sum(hs, h => r(h, 'acute_beds_occupied')), nonel = sum(hs, h => r(h, 'acute_non_elective')), inpat = sum(hs, h => r(h, 'acute_inpatients')), nonelNI = sum(all, h => r(h, 'acute_non_elective'));
  const p = long / att, p0 = D.n('p12_p0'), k = D.n('p12_k'), E = nonel / 365, P = (inpat - nonel) / 365;
  const b = { trust, hospitals: hs, att_day: att / 365, p12: p, beds, occupied: occ, fill: occ / beds, adm_day: E, planned_day: P, mu: (E + P) / 24 / occ, flu_share: nonel / nonelNI,
    fill_star: D.n('p12_occ0') + Math.sqrt(Math.max(0, (p - p0) / k)), // where on rule R13's curve this trust really sits
    escalation: D.row('ni_service_pressures_dashboard_snapshot_escalation_beds_above_funded_' + trust), complex: D.row('ni_service_pressures_dashboard_snapshot_medically_optimised_complex_discharge_patients_' + trust),
    amb_day: D.n('dly_ni_arrivals') / 365 * att / attNI, handover: sum(hs, h => D.row('site_' + h + '_t1_att') * r(h, 'handover_dec2025_min')) / att,
    ni_lost_min: D.n('dly_ni_hours_lost') * 60 / D.n('dly_ni_arrivals') };
  return (D._dlyBase[trust] = b); };
// What each card would do in this trust: sizes from the bank, for the card's face and for the model.
Y.size = function (D, trust, id) { const b = Y.base(D, trust);
  if (id === 'escalation') return { beds: Math.round(b.escalation * D.n('dly_escalation_share')), lead: D.n('dly_escalation_lead_h'), hours: D.n('dly_overtime_hours') };
  if (id === 'pause') return { per_day: b.planned_day * D.n('ev_strike_planned_cut'), bed_days: D.n('dly_pause_bed_days'), notice: D.n('dly_pause_notice_h') };
  if (id === 'd2a') return { per_day: b.complex * (1 / D.n('dly_d2a_days_after') - 1 / D.n('dly_d2a_days_before')), lead: D.n('dly_d2a_lead_h') };
  if (id === 'divert') return { hours: D.n('dly_divert_hours'), share: D.n('dly_amb_admission_share'), per_day: b.adm_day * D.n('dly_amb_admission_share') };
  if (id === 'mutual') return { patients: D.n('dly_mutual_patients'), lead: D.n('dly_mutual_lead_h') };
  if (id === 'agency') return { beds: Math.round(b.beds * D.n('ni_agency_nurse_headroom')), lead: D.n('dly_agency_lead_h'), hours: D.n('dly_agency_hours') };
  if (id === 'military') return { beds: Math.round(D.n('dly_medics') / 5 / D.n('nurses_per_bed')), lead: D.n('dly_medics_lead_h') };
  if (id === 'cohort') return { crews: D.n('dly_cohort_crews'), hours: D.n('dly_cohort_hours') };
  if (id === 'release') return { cap_min: D.n('dly_release_cap_h') * 60 };
  return {}; };
// The crisis, hour by hour: what it does to admissions, A&E visits, beds, discharges and roads.
Y.script = function (D, pz) { const H = D.n('dly_hours'), b = Y.base(D, pz.trust), z = () => new Array(H).fill(0);
  const s = { adm: z(), att: z(), closed: z(), staff: z(), cut: z(), burst: z(), roads: z(), text: [] };
  pz.effects.forEach(e => { const cr = Y.crisis(D, e.crisis), ef = cr.effects[e.effect || 0], from = e.start, to = Math.min(H, ef.dur ? from + ef.dur : ef.to), when = (from ? 'From ' + Y.clock(from) : 'From the start') + (to < H ? ' until ' + Y.clock(to) : '');
    let n = 0, line = '';
    if (ef.kind === 'surge') { const extra = D.n('dly_flu_peak_week_adm') / 7 * b.flu_share; for (let t = from; t < to; t++) { s.adm[t] += extra / 24; s.att[t] += D.n(ef.att); } line = when + ': about ' + Math.round(extra) + ' more emergency admissions a day and ' + Math.round(D.n(ef.att) * 100) + '% more A&E visits.'; }
    else if (ef.kind === 'beds') { n = ef.n ? D.n(ef.n) : Math.round(b.beds * D.n(ef.share)); for (let t = from; t < to; t++) s[ef.staff ? 'staff' : 'closed'][t] += n; line = when + ': ' + n + ' beds closed ' + (ef.staff ? 'for lack of staff.' : 'by infection (more staff cannot reopen them).'); }
    else if (ef.kind === 'discharge') { for (let t = from; t < to; t++) { s.cut[t] = 1 - (1 - s.cut[t]) * (1 - D.n(ef.cut)); if (ef.roads) s.roads[t] = 1; } line = when + ': ' + Math.round(D.n(ef.cut) * 100) + '% fewer discharges' + (ef.roads ? ', and roads closed: no diverts or transfers.' : '.'); }
    else if (ef.kind === 'burst') { n = D.n(ef.n) * D.n(ef.share); for (let t = from; t < Math.min(H, from + 2); t++) s.burst[t] += n / 2; line = (from ? 'At ' + Y.clock(from) : 'Now') + ': ' + D.n(ef.n) + ' casualties, ' + Math.round(n) + ' of them needing a bed.'; }
    s.text.push({ crisis: cr.id, name: cr.name, from, to, kind: ef.kind, line }); });
  return s; };
Y.clock = h => h < 24 ? 'Hour ' + h : 'Day ' + (Math.floor(h / 24) + 1) + (h % 24 ? ', hour ' + (h % 24) : '');
// Everything the hour loop needs, read from the bank once for a puzzle.
const CTX = new WeakMap();
Y.ctx = function (D, pz) { let c = CTX.get(pz); if (c) return c; const R = D.rules.R20 || {}, b = Y.base(D, pz.trust), size = {}; D.daily.measures.cards.forEach(k => { size[k.id] = Y.size(D, pz.trust, k.id); });
  c = { H: D.n('dly_hours'), b, sc: Y.script(D, pz), TH: Y.turnHours(D), lo: parseFloat(R.min_effect), hi: parseFloat(R.max_effect), hi0: D.n('handover_intercept'), hs: D.n('handover_slope'), std: D.n('handover_standard_min'), size,
    tau: D.n('dly_pause_bed_days') * 24, pauseH: D.n('dly_pause_days') * 24, niShare: D.n('dly_ni_12h_share'), admitted: D.n('dly_amb_arrival_admitted'), p0: D.n('p12_p0'), k: D.n('p12_k'), pmax: D.n('p12_max'), occ0: D.n('p12_occ0'),
    maxT: D.n('dly_turn_cards'), maxC: D.n('dly_max_cards'), crew: pz.metric === 'crew' };
  CTX.set(pz, c); return c; };
// Play a line: [[card id, turn 0..3], ...]. Returns the 72-hour total and, if asked, the hour-by-hour series.
Y.sim = function (D, pz, line, keep) {
  const x = Y.ctx(D, pz), H = x.H, b = x.b, sc = x.sc, TH = x.TH, std = x.std;
  const lostPct = p => Math.max(x.lo, Math.min(x.hi, x.hi0 + x.hs * p * 100)), lost0 = lostPct(b.p12);
  let addFrom = H, addBeds = 0, otTo = H, agFrom = H, agTo = H, agBeds = 0, milFrom = H, milBeds = 0, pauseFrom = H, pauseTo = H, pauseRate = 0, d2aFrom = H, d2aRate = 0, divFrom = H, divTo = H, divShare = 0, mutAt = -1, mutN = 0, cohFrom = H, cohTo = H, cohN = 0, relFrom = H, relCap = 0;
  for (let i = 0; i < line.length; i++) { const m = line[i], t = TH[m[1]], z = x.size[m[0]];
    if (m[0] === 'escalation') { addFrom = t + z.lead; addBeds = z.beds; otTo = addFrom + z.hours; }
    else if (m[0] === 'agency') { agFrom = t + z.lead; agTo = agFrom + z.hours; agBeds = z.beds; }
    else if (m[0] === 'military') { milFrom = t + z.lead; milBeds = z.beds; }
    else if (m[0] === 'pause') { pauseFrom = t + z.notice <= 24 ? 24 : t + z.notice <= 48 ? 48 : H; pauseTo = pauseFrom + x.pauseH; pauseRate = z.per_day / 24; }
    else if (m[0] === 'd2a') { d2aFrom = t + z.lead; d2aRate = z.per_day / 24; }
    else if (m[0] === 'divert') { divFrom = t; divTo = t + z.hours; divShare = z.share; }
    else if (m[0] === 'mutual') { mutAt = t + z.lead; mutN = z.patients; }
    else if (m[0] === 'cohort') { cohFrom = t; cohTo = t + z.hours; cohN = z.crews; }
    else if (m[0] === 'release') { relFrom = t; relCap = z.cap_min; } }
  let N = b.occupied, F = 0, waits = 0, crew = 0, postponed = 0, diverted = 0, mutDone = false; const series = keep ? [] : null;
  for (let t = 0; t < H; t++) {
    const div = t >= divFrom && t < divTo && !sc.roads[t] ? divShare : 0, em = b.adm_day / 24 + sc.adm[t];
    N += (em + sc.burst[t]) * (1 - div) + b.planned_day / 24 - b.mu * (1 - sc.cut[t]) * N - (t >= d2aFrom ? d2aRate : 0);
    if (!mutDone && mutAt >= 0 && t >= mutAt && !sc.roads[t]) { N -= mutN; mutDone = true; }
    const pr = t >= pauseFrom && t < pauseTo ? pauseRate : 0; F += pr - F / x.tau; postponed += pr;
    // staff: overtime (with the escalation card), agency nurses and medics first reopen beds closed for lack of staff, then staff the escalation beds
    const want = t >= addFrom ? addBeds : 0, cover = (t >= addFrom && t < otTo ? addBeds : 0) + (t >= agFrom && t < agTo ? agBeds : 0) + (t >= milFrom ? milBeds : 0), reopened = Math.min(sc.staff[t], cover), shut = sc.staff[t] - reopened, extra = Math.min(want, cover - reopened);
    const K = b.beds - sc.closed[t] - shut + extra, fill = Math.max(0, N - F) / K, f = fill - b.fill + b.fill_star;
    const p = Math.min(x.pmax, x.p0 + x.k * Math.pow(Math.max(0, f - x.occ0), 2)), att = b.att_day / 24 * (1 + sc.att[t]), away = Math.min(att, em * div / x.admitted);
    const w = (att - away) * p + away * x.niShare; waits += w; diverted += away;
    let hand = std + (b.handover - std) * lostPct(p) / lost0; if (t >= relFrom) hand = Math.min(hand, relCap);
    const arr = b.amb_day / 24 * (1 + sc.att[t]); let c = div ? arr * b.ni_lost_min / 60 : arr * Math.max(0, hand - std) / 60; if (t >= cohFrom && t < cohTo) c = Math.max(0, c - cohN);
    crew += c; if (keep) series.push({ h: t, need: N - F, beds: K, extra, shut, fill, share: p, waits: w, crew: c, handover: div ? null : hand });
  }
  return { value: x.crew ? crew : waits, waits, crew, postponed, diverted, series }; };
// Every legal line: each card at most once, at most dly_turn_cards a turn and dly_max_cards in all.
Y.lines = function (D, pz) { const x = Y.ctx(D, pz), maxT = x.maxT, maxC = x.maxC, out = [], cur = [], per = [0, 0, 0, 0];
  (function go(i) { if (i === pz.hand.length) { out.push(cur.slice()); return; } go(i + 1);
    if (cur.length < maxC) for (let t = 0; t < 4; t++) if (per[t] < maxT) { per[t]++; cur.push([pz.hand[i], t]); go(i + 1); cur.pop(); per[t]--; } })(0);
  return out; };
const sortLine = l => l.slice().sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1)), key = l => sortLine(l).map(m => m[0] + '@' + m[1]).join(' ');
Y.key = key;
// The best line(s): the lowest total; among equals, those with the fewest cards (a card that changes nothing is not part of the answer).
Y.solve = function (D, pz) { let best = Infinity, ties = []; const all = Y.lines(D, pz);
  all.forEach(l => { const v = Y.sim(D, pz, l).value; if (v < best - 1e-6) { best = v; ties = [l]; } else if (v < best + 1e-6) ties.push(l); });
  const few = Math.min(...ties.map(l => l.length)); return { value: best, lines: ties.filter(l => l.length === few).map(sortLine), count: all.length }; };
// The obvious line: rank the cards by what each does on its own if played now, then play the top ones straight away
// (two at Hour 0, two at Hour 12). It ignores timing and how cards work together.
Y.obvious = function (D, pz) { const x = Y.ctx(D, pz), v0 = Y.sim(D, pz, []).value;
  const rank = pz.hand.map(c => ({ c, g: v0 - Y.sim(D, pz, [[c, 0]]).value })).filter(r => r.g > 0.01).sort((a, b) => b.g - a.g).slice(0, x.maxC), line = rank.map((r, i) => [r.c, Math.floor(i / x.maxT)]);
  return { value: Y.sim(D, pz, line).value, line }; };
// The careful-but-impatient line: at every turn, play whichever card improves the forecast most, until the cards run out.
Y.greedy = function (D, pz) { const x = Y.ctx(D, pz), line = []; let v = Y.sim(D, pz, line).value;
  for (let t = 0; t < 4 && line.length < x.maxC; t++) for (let k = 0; k < x.maxT && line.length < x.maxC; k++) { let top = null;
    pz.hand.forEach(c => { if (line.some(m => m[0] === c)) return; const g = v - Y.sim(D, pz, line.concat([[c, t]])).value; if (g > 0.01 && (!top || g > top.g)) top = { c, g }; });
    if (!top) break; line.push([top.c, t]); v -= top.g; }
  return { value: Y.sim(D, pz, line).value, line }; };
// A card's best effect on its own, at its best turn.
Y.solo = function (D, pz) { const v0 = Y.sim(D, pz, []).value, out = {}; pz.hand.forEach(c => { let g = -Infinity, at = 0; for (let t = 0; t < 4; t++) { const x = v0 - Y.sim(D, pz, [[c, t]]).value; if (x > g + 1e-9) { g = x; at = t; } } out[c] = { gain: g, turn: at }; }); return out; };
// Marks for each move of a line, as in chess: !! ! (none) ? ??, with a reason worked out by re-running the model without the move.
Y.annotate = function (D, pz, line) { const L = sortLine(line), total = Y.sim(D, pz, L).value, unit = pz.metric === 'crew' ? 'crew hours lost' : 'patients waiting over 12 hours', small = D.n('dly_ann_blunder');
  const maxT = D.n('dly_turn_cards'), rd = x => Math.round(x);
  return L.map((m, i) => { const rest = L.filter((_, j) => j !== i), without = Y.sim(D, pz, rest).value, gain = without - total;
    // the best single move that could have filled this slot: any unused card at this turn, or this card at another turn
    let alt = { g: gain, c: m[0], t: m[1] }; const used = rest.map(x => x[0]), room = t => rest.filter(x => x[1] === t).length < maxT;
    pz.hand.forEach(c => { if (used.indexOf(c) >= 0) return; for (let t = 0; t < 4; t++) { if ((c !== m[0] && t !== m[1]) || !room(t)) continue; const g = without - Y.sim(D, pz, rest.concat([[c, t]])).value; if (g > alt.g + 1e-6) alt = { g, c, t }; } });
    const early = m[1] > 0 && room(0) ? without - Y.sim(D, pz, rest.concat([[m[0], 0]])).value : gain, best = alt.g <= gain + 1e-6;
    let mark = '';
    if (gain < small && alt.g >= 1) mark = '??'; else if (gain < small) mark = '?';
    else if (best && m[1] > 0 && early < gain * (1 - D.n('dly_ann_brilliant'))) mark = '!!'; else if (best) mark = '!';
    else if (gain < alt.g * D.n('dly_ann_mistake')) mark = '?';
    const name = Y.card(D, m[0]).name; let why;
    if (gain < small) why = 'Without it the result is the same: ' + name.toLowerCase() + ' changed nothing here.';
    else why = 'Without it, ' + rd(gain) + ' more ' + (pz.metric === 'crew' ? 'crew hour' + (rd(gain) === 1 ? '' : 's') + ' would have been lost.' : 'patient' + (rd(gain) === 1 ? '' : 's') + ' would have waited over 12 hours.');
    if (mark === '!!') why += ' Played at Hour 0 it would have saved only ' + rd(Math.max(0, early)) + '.';
    else if (!best && alt.c === m[0]) why += ' At ' + Y.TURNS[alt.t] + ' it would have saved ' + rd(alt.g) + '.';
    else if (!best) why += ' ' + Y.card(D, alt.c).name + ' at this turn would have saved ' + rd(alt.g) + '.';
    return { card: m[0], turn: m[1], mark, gain, alt, why }; }); };
Y.stars = (pz, value) => Math.round(value) <= Math.round(pz.best) ? 3 : Math.round(value) <= pz.target ? 2 : 1;
// The share line: spoiler-free (stars, one square a turn, no card names). Emoji appear here and nowhere else in the game.
Y.share = function (D, pz, line, stars) { const bestKeys = pz.lines.map(l => l.map(m => m[0] + '@' + m[1]));
  const sq = [0, 1, 2, 3].map(t => { const mine = line.filter(m => m[1] === t); if (!mine.length) return '⬜'; return mine.every(m => bestKeys.some(k => k.indexOf(m[0] + '@' + m[1]) >= 0)) ? '🟩' : '🟨'; }).join('');
  return 'Catchment Daily #' + pz.n + ' ' + '⭐'.repeat(stars) + '☆'.repeat(3 - stars) + ' ' + sq; };
// ---- making puzzles ----
const WINDOW = ['divert', 'agency', 'pause', 'cohort'], CREW = ['cohort', 'release', 'divert'];
// One candidate puzzle for number n (attempt 0, 1, 2 ... until one passes the release rules).
Y.candidate = function (D, n, attempt) {
  // the trust and the crisis come from the puzzle's number alone, so retries keep the variety; a retry changes the timing and the hand
  const stage = Math.floor(attempt / 25), seed0 = C.makeRng((n * 2654435761 + stage * 97) >>> 0), rng = C.makeRng((n * 2654435761 + attempt * 40503 + 7) >>> 0), pick0 = a => a[Math.floor(seed0.next() * a.length)], pick = a => a[Math.floor(rng.next() * a.length)];
  const iso = Y.dateOf(D, n), wd = new Date(iso + 'T00:00:00Z').getUTCDay() || 7, trusts = Object.keys(X_TRUSTS(D)).sort(), trust = pick0(trusts), metric = n % D.n('dly_crew_every') === 0 ? 'crew' : 'waits';
  const lib = D.daily.crises.crises.filter(c => !c.trusts || c.trusts.indexOf(trust) >= 0), first = pick0(lib), effects = [{ crisis: first.id, start: pick(first.effects[0].starts) }];
  if (wd >= D.n('dly_two_effects_from_day')) { const second = pick0(lib.filter(c => c.id !== first.id && !(c.effects[0].kind === 'discharge' && first.effects[0].kind === 'discharge'))); effects.push({ crisis: second.id, start: pick(second.effects[0].starts) }); }
  const size = wd >= D.n('dly_hard_from_day') ? D.n('dly_cards_hard') : wd >= D.n('dly_mid_from_day') ? D.n('dly_cards_mid') : D.n('dly_cards_easy');
  const all = D.daily.measures.cards.map(c => c.id), hand = [pick(WINDOW)]; if (metric === 'crew') CREW.forEach(c => { if (hand.indexOf(c) < 0) hand.push(c); });
  const rest = all.filter(c => hand.indexOf(c) < 0); while (hand.length < size && rest.length) hand.push(rest.splice(Math.floor(rng.next() * rest.length), 1)[0]);
  hand.sort((a, b) => all.indexOf(a) - all.indexOf(b));
  return { n, iso, weekday: wd, trust, metric, effects, hand, attempt }; };
const X_TRUSTS = D => { const o = {}; Object.keys(C.HOSPITAL_TRUST).forEach(h => { o[C.HOSPITAL_TRUST[h]] = 1; }); return o; };
// The release rules (brief, Phase 4). Returns the finished puzzle and the list of rules it fails (empty = release it).
Y.assess = function (D, pz) { const base = Y.sim(D, pz, []).value, sol = Y.solve(D, pz), obv = Y.obvious(D, pz), gr = Y.greedy(D, pz), solo = Y.solo(D, pz), fails = [];
  const rb = Math.round(sol.value), ro = Math.round(obv.value), target = Math.max(rb, Math.min(ro - 1, Math.round(sol.value + D.n('dly_target_share') * (obv.value - sol.value))));
  const top = Math.max(...pz.hand.map(c => solo[c].gain)), inBest = c => sol.lines.some(l => l.some(m => m[0] === c)), traps = pz.hand.filter(c => !inBest(c) && solo[c].gain <= D.n('dly_trap_share') * top);
  if (ro - rb < D.n('dly_min_gap') || ro <= target) fails.push('the obvious line does as well as the best');
  if (pz.weekday >= D.n('dly_two_effects_from_day') && Math.round(gr.value) <= rb) fails.push('playing each turn by the forecast finds the best line (hard days)');
  if (sol.lines.length > 3) fails.push('more than three best lines');
  if (!traps.length) fails.push('no trap card');
  // a decision that depends on timing: some move of a best line, played at Hour 0 instead, is worse by one or more
  const timed = sol.lines.some(l => l.some((m, i) => { if (m[1] === 0) return false; const alt = l.map((x, j) => j === i ? [x[0], 0] : x); if (alt.filter(x => x[1] === 0).length > D.n('dly_turn_cards')) return true; return Y.sim(D, pz, alt).value - sol.value >= 1; }));
  if (!timed) fails.push('no decision depends on timing');
  if (base - sol.value < D.n('dly_min_gap')) fails.push('the cards hardly matter');
  const out = Object.assign({}, pz, { base, best: sol.value, target, obvious: obv, greedy: gr, lines: sol.lines, traps, searched: sol.count }); 
  return { pz: out, fails }; };
Y.generate = function (D, n, maxTries) { let firstFails = null; for (let a = 0; a < (maxTries || 200); a++) { const r = Y.assess(D, Y.candidate(D, n, a)); if (a === 0) firstFails = r.fails; if (!r.fails.length) { r.pz.first_try = a === 0; return { pz: r.pz, tries: a + 1, firstFails }; } } return { pz: null, tries: maxTries || 200, firstFails }; };
// The puzzle for a number: from the published list, or made on the spot beyond it (the same for everyone either way).
Y.get = function (D, n) { const list = (D.daily.puzzles && D.daily.puzzles.puzzles) || [], hit = list.find(p => p.n === n); if (hit) return hit; const g = Y.generate(D, n); return g.pz; };
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

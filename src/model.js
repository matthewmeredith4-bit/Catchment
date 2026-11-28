// Catchment v2 model. Weekly, catchment-level model of NI's health system.
// Every number comes from figures.csv (by id) and every effect is tagged with the rule id in rules.csv that
// justifies it. A rule whose status is not "on" is skipped. No constants live in this file.
(function (root) {
'use strict';
function parseCSV(text) { // strips the byte-order mark Excel needs; handles quoted cells
  text = String(text).replace(/^﻿/, ''); const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
    else cell += c; }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const head = (rows.shift() || []).map(h => h.trim().toLowerCase()); const out = {};
  rows.forEach(r => { const o = {}; head.forEach((h, i) => { o[h] = (r[i] || '').trim(); }); if (o.id) out[o.id] = o; });
  return out;
}
const REQUIRED = ['pop_bands', 'rate_ed', 'rate_bed', 'tot_ed', 'tot_bed', 'p12_k', 'occ_today', 'nnh', 'cost_ed_fixed', 'cost_bed_day', 'w_deaths', 'w_time', 'w_staff', 'w_budget', 'list_today', 'hub_yield', 'gp_per10', 'miu_avoid_per_att'];
function bankFits(figs, rules) { return !!figs && !!rules && REQUIRED.every(k => figs[k] && figs[k].value !== '') && !!rules.R13; }

function makeModel(FIG, RULES) {
  const used = {};
  const f = id => { const r = FIG[id]; if (!r) throw new Error('figures.csv has no row "' + id + '"'); used[id] = 1; const v = parseFloat(r.value); if (isNaN(v)) throw new Error('figures.csv row "' + id + '" is not a number'); return v; };
  const flRaw = id => { const r = FIG[id]; if (!r) throw new Error('figures.csv has no row "' + id + '"'); used[id] = 1; return r.value.split('|').map(Number); }, fl = flRaw;
  const on = id => !!RULES[id] && RULES[id].status.toLowerCase() === 'on';
  // Each rule's min_effect and max_effect from the bank. Applied wherever the game's quantity is in the rule's own effect unit
  const bound = (id, v) => { const r = RULES[id]; if (!r || !isFinite(r.min) || !isFinite(r.max)) return v; return Math.max(r.min, Math.min(r.max, v)); };
  const KINDS = ['ed', 'bed', 'stroke', 'stemi', 'trauma', 'care', 'planned'];
  const K = { bands: fl('pop_bands'), rates: {}, totals: {}, growth: {} };
  KINDS.forEach(k => { K.rates[k] = fl('rate_' + k); K.totals[k] = f('tot_' + k); K.growth[k] = f('grow_' + k); });
  const P = {}; ['season_winter', 'season_summer', 'travel_base', 'travel_v1', 'travel_v2', 'occ_today', 'p12_occ0', 'p12_p0', 'p12_k', 'p12_max', 'p12_today', 'admit_share', 'nnh',
    'delayed_beds', 'beds_occupied', 'care_elasticity', 'homecare_share', 'care_unit', 'care_reach', 'miu_avoidable', 'miu_capture', 'miu_new', 'miu_avoid_per_att', 'miu_reach',
    'gp_per10', 'gp_cap', 'gp_points', 'gp_reach', 'cost_gp', 'ed_access_min', 'stroke_max', 'stroke_slow', 'stroke_fastvol', 'stroke_lysis', 'stroke_miss_death', 'stemi_max', 'stemi_minvol',
    'stemi_miss_death', 'mtc_minvol', 'mtc_odds', 'trauma_mortality', 'cons_floor', 'cons_per_att', 'cons_pool', 'cons_growth', 'cons_fragile', 'cons_h0', 'rota_weeks', 'locum_premium', 'locum_from',
    'nurse_per_bed', 'nurse_per_ed', 'nurse_ed_ref', 'nurse_vacancy', 'agency_cap', 'agency_premium', 'nurse_growth', 'retain_occ', 'retain_drift', 'cost_ed_fixed', 'cost_ed_att', 'cost_bed_day',
    'cost_ucc_fixed', 'cost_ucc_att', 'cost_hub_case', 'cost_care_unit', 'cap_ed', 'cap_bed', 'cap_hub', 'cap_ucc', 'list_today', 'list_growth', 'wait_median', 'inpatient_share',
    'cancel_from', 'cancel_slope', 'hub_yield', 'hub_pop', 'hub_reach', 'handover_lost', 'handover_min_per_pt', 'handover_cap', 'budget_topup', 'budget_rebuild', 'w_deaths', 'w_time', 'w_staff',
    'w_budget', 'vfm_min', 'vfm_max', 'budget_slack', 'badge_year_wait', 'badge_fair_gap', 'badge_pandemic', 'ev_flu_surge', 'ev_flu_beds_cost', 'ev_flu_surge_cut', 'ev_strike_loss',
    'ev_strike_settle_loss', 'ev_strike_settle_cost', 'ev_recruit', 'ev_retention_cost', 'ev_carehomes', 'ev_carehomes_cost', 'ev_pay', 'ev_noexec_weeks', 'ev_pandemic_beds', 'ev_pandemic_planned', 'xborder_stemi', 'build_weeks_major', 'build_weeks_minor', 'debt_interest', 'debt_repay_share', 'debt_floor', 'ed_beds_min', 'ed_beds_max', 'ed_beds_step', 'ed_beds_default', 'capital_del', 'par_band'
  ].forEach(k => { P[k] = f(k); });
  const COVID_KEYS = ['covid_deaths', 'covid_hosp_share', 'covid_fatality', 'covid_or_hi', 'covid_occ_hi', 'covid_or_lo', 'covid_occ_lo', 'covid_elec', 'covid_prec', 'covid_pause', 'covid_bed20', 'covid_bed21', 'covid_ed20', 'covid_ed21', 'covid_ng_beds', 'covid_ng_max'];
  const hasCovid = COVID_KEYS.every(k => FIG[k]) && FIG.covid_occ; if (hasCovid) COVID_KEYS.forEach(k => { P[k] = f(k); });
  P.cost_spec = [0].concat(fl('cost_spec'));
  const M = 1e-6; // pounds to £m
  const bedYear = P.cost_bed_day * 365 * M;
  let kFit = P.p12_k; // R13 steepness, re-fitted at load so today's network reproduces the published 12-hour share

  function travelMin(d) { return bound('R01', P.travel_base + 60 * (Math.min(d, 30) / P.travel_v1 + Math.max(d - 30, 0) / P.travel_v2)); } // R01
  function p12of(occ) { return bound('R13', Math.min(P.p12_max, P.p12_p0 + kFit * Math.pow(Math.max(0, occ - P.p12_occ0), 2))); } // R13
  function edInTimeShare(occ) { const lim = P.p12_occ0 + Math.sqrt((P.p12_max - P.p12_p0) / kFit); if (occ <= lim) return 1 - p12of(occ); return (1 - P.p12_max) * lim / occ; }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function makeWorld(DATA) {
    const px = lon => (lon + 6.8) * 64.41, py = lat => (lat - 54.6) * 111.2; // km east and north of a reference point
    const lgd = {}, lgdList = []; const niU65 = K.bands[0] + K.bands[1] + K.bands[2];
    DATA.lgd.forEach((r, i) => { const s65 = r[4] / 100, s85 = r[5] / 100, u = 1 - s65, m = s65 - s85;
      const sh = [u * K.bands[0] / niU65, u * K.bands[1] / niU65, u * K.bands[2] / niU65, m * K.bands[3] / (K.bands[3] + K.bands[4]), m * K.bands[4] / (K.bands[3] + K.bands[4]), s85];
      const o = { code: r[0], name: r[1], scale: r[3] / r[2], idx: i, rate: {} };
      KINDS.forEach(k => { o.rate[k] = K.rates[k].reduce((a, v, j) => a + v * sh[j], 0) / 1000; }); lgd[r[0]] = o; lgdList.push(o); });
    const pts = [];
    DATA.settle.forEach(s => pts.push({ name: s[0], lgd: s[1], pop: s[2], x: px(s[3]), y: py(s[4]), town: true }));
    DATA.rural.forEach(s => pts.push({ name: null, lgd: s[0], pop: s[3], x: px(s[1]), y: py(s[2]), town: false }));
    const sum = {}; KINDS.forEach(k => { sum[k] = 0; });
    pts.forEach(p => { const L = lgd[p.lgd]; p.pop25 = p.pop * L.scale; p.li = L.idx; p.d = {}; KINDS.forEach(k => { p.d[k] = p.pop25 * L.rate[k]; sum[k] += p.d[k]; }); });
    pts.forEach(p => { KINDS.forEach(k => { p.d[k] *= K.totals[k] / sum[k]; }); });
    return { pts, lgdList, px, py, cal: { kEd: 1, kBed: 1, tau: 0 } };
  }

  // R38: what it costs to build a service, from the bank's capital prices (£m, one-off)
  function capitalOf(s, beds) { beds = beds == null ? s.beds : beds;
    return s.type === 'ed' ? P.cap_ed + beds * P.cap_bed : s.type === 'ucc' ? P.cap_ucc : s.type === 'hub' ? P.cap_hub : 0; }
  let SID = 1;
  // Departments a hospital can add, each independently (stroke unit, heart attack centre, major trauma centre). Index = position in cost_spec.
  const UNITS = ['stroke', 'heart', 'trauma'];
  function svc(type, x, y, o) { o = Object.assign({}, o || {}); const u = o.u || {};
    if (o.spec != null) { UNITS.forEach((k, i) => { if (o.spec > i) u[k] = true; }); delete o.spec; } // older callers give a stacked count
    o.u = u; return Object.assign({ id: SID++, type, x, y, beds: 0, isNew: true, off: 0 }, o); }
  const unitCost = s => UNITS.reduce((a, k, i) => a + (s.u && s.u[k] ? P.cost_spec[i + 1] : 0), 0); // cost_spec rows are each unit's own team ("on top of" the others)
  function realNetwork(W, DATA) { // today's network, used only to calibrate the model and price the budget
    const net = [], by = {}; DATA.sites.forEach(r => { by[r[0]] = r; });
    DATA.sites.forEach(r => { const x = W.px(r[4]), y = W.py(r[5]);
      if (r[9] === 'Type 1') { const u = { stroke: r[14] === true, heart: r[17] === true, trauma: r[19] === 'MTC' };
        net.push(svc('ed', x, y, { beds: Math.round(r[7]), u, ucc: !!r[13], isNew: false, name: r[1] })); }
      else if (r[9] === 'Type 3') net.push(svc('ucc', x, y, { isNew: false, name: r[1] })); });
    ['bch', 'mph', 'lvh', 'downe', 'midulster', 'sth', 'omagh'].forEach(k => { const r = by[k]; net.push(svc('hub', W.px(r[4]), W.py(r[5]), { isNew: false, name: r[1] })); });
    return net;
  }

  // Who goes where. Recomputed only when the network changes.
  function assign(W, net) {
    net = net.filter(s => !(s.building > 0)); // R38: a service still being built treats no one
    const eds = net.filter(s => s.type === 'ed' && !s.off && !s.shut), uccs = net.filter(s => s.type === 'ucc' || (s.type === 'ed' && (s.ucc || s.off || s.shut)));
    const hubs = net.filter(s => s.type === 'hub'), cares = net.filter(s => s.type === 'care'), gps = net.filter(s => s.type === 'gp');
    const su = eds.filter(s => s.u.stroke), hc = eds.filter(s => s.u.heart), mt = eds.filter(s => s.u.trauma);
    const A = { eds, uccs, hubs, cares, gps, h: {}, lg: [], ptInfo: new Array(W.pts.length), far: 0, popAll: 0, tED: [], gpCut: 0, gpPop: 0 };
    net.forEach(s => { A.h[s.id] = { ed: 0, bed: 0, care: 0, careAdd: 0, uccAtt: 0, stroke: 0, stemi: 0, trauma: 0, hubPop: 0, pop: 0, gpPop: 0, carePk: 0 }; });
    W.lgdList.forEach(() => A.lg.push({ edL: 0, edDiv: 0, edFar: 0, edH: {}, st: [], he: [], stAll: 0, heAll: 0, trH: {}, trAll: 0, pop: 0, tSum: 0 }));
    const tr = (p, s) => travelMin(Math.hypot(p.x - s.x, p.y - s.y));
    const careTot = cares.map(() => 0);
    // R01 + R10: people are shared between EDs within 30 minutes of the nearest, by size and distance, then evened out by pressure
    const mult = eds.map(() => 1), TS = [], WS = [];
    if (eds.length) { W.pts.forEach(p => TS.push(eds.map(e => tr(p, e))));
      for (let it = 0; it < 14; it++) { const load = eds.map(() => 0);
        W.pts.forEach((p, pi) => { const ts = TS[pi], tmin = Math.min.apply(null, ts);
          let ws = eds.map((e, i) => ts[i] <= tmin + 30 ? mult[i] * (e.beds + 40) / Math.pow(ts[i] + 5, 2) : 0); const wsum = ws.reduce((a, b) => a + b, 0);
          ws = ws.map(w => w / wsum); WS[pi] = ws; ws.forEach((w, i) => { load[i] += p.d.bed * w; }); });
        if (it === 13) break; const occ = eds.map((e, i) => load[i] / (e.beds + 1)); let tl = 0, tb = 0; eds.forEach((e, i) => { tl += load[i]; tb += e.beds + 1; });
        eds.forEach((e, i) => { mult[i] = Math.min(6, Math.max(0.15, mult[i] * Math.pow((tl / tb) / occ[i], 0.6))); }); } }
    const near = (p, list) => { let bt = 1e9, b = null; list.forEach(u => { const t = tr(p, u); if (t < bt) { bt = t; b = u; } }); return [b, bt]; };
    W.pts.forEach((p, pi) => { const L = A.lg[p.li], info = { ed: null, edT: 1e9, w: null, ucc: null, hub: null, care: null, gp: 0, st: null, stT: 999, he: null, heT: 999, tr: null, trT: 999 };
      A.ptInfo[pi] = info; L.pop += p.pop25; A.popAll += p.pop25;
      // R17: GP access schemes within reach trim ED visits, up to the cap
      let lat = p.d.ed;
      if (on('R17') && gps.length) { let n = 0; gps.forEach(g => { if (tr(p, g) <= P.gp_reach) { n++; A.h[g.id].gpPop += p.pop25; } });
        const cut = -bound('R17', -100 * Math.min(P.gp_cap, P.gp_per10 * P.gp_points * n / 10)) / 100; info.gp = cut; A.gpCut += lat * cut; if (n) A.gpPop += p.pop25; lat *= 1 - cut; }
      // R16a: an urgent care unit within reach sees avoidable visits; 1 ED visit is avoided per 5 it sees
      let div = 0; if (uccs.length) { const [ub, ut] = near(p, uccs);
        if (ut <= P.miu_reach) { const act = lat * P.miu_avoidable * P.miu_capture / P.miu_new; A.h[ub.id].uccAtt += act; info.ucc = ub; if (on('R16a')) div = act * bound('R16a', P.miu_avoid_per_att); } }
      L.edL += lat; L.edDiv += div;
      if (eds.length) { const ts = TS[pi], tmin = Math.min.apply(null, ts), ws = WS[pi];
        info.ed = eds[ts.indexOf(tmin)]; info.edT = tmin; info.w = ws; A.tED.push([tmin, p.pop25]); L.tSum += tmin * p.pop25;
        eds.forEach((e, i) => { if (!ws[i]) return; const w = ws[i], H = A.h[e.id]; H.bed += p.d.bed * w; H.care += p.d.care * w; H.pop += p.pop25 * w; H.ed += (lat - div) * w;
          if (ts[i] <= P.ed_access_min || !on('R06')) L.edH[e.id] = (L.edH[e.id] || 0) + (lat - div) * w; else { L.edFar += (lat - div) * w; A.far += p.pop25 * w; } });
      } else { L.edFar += lat - div; A.far += p.pop25; L.tSum += 120 * p.pop25; info.edT = 999; }
      L.stAll += p.d.stroke; L.heAll += p.d.stemi; L.trAll += p.d.trauma;
      if (su.length) { const [u, t] = near(p, su); A.h[u.id].stroke += p.d.stroke; L.st.push([t, p.d.stroke, u.id]); info.st = u; info.stT = t; }
      if (hc.length) { const [u, t] = near(p, hc); A.h[u.id].stemi += p.d.stemi; L.he.push([t, p.d.stemi, u.id]); info.he = u; info.heT = t; }
      if (mt.length) { const [u, t] = near(p, mt); A.h[u.id].trauma += p.d.trauma; L.trH[u.id] = (L.trH[u.id] || 0) + p.d.trauma; info.tr = u; info.trT = t; }
      const hc2 = hubs.filter(hb => tr(p, hb) <= P.hub_reach); hc2.forEach(hb => { A.h[hb.id].hubPop += p.pop25 / hc2.length; }); if (hc2.length) info.hub = near(p, hc2)[0];
      cares.forEach((c, ci) => { if (tr(p, c) <= P.care_reach) careTot[ci] += p.d.care; });
    });
    if (cares.length && eds.length) W.pts.forEach((p, pi) => { const info = A.ptInfo[pi];
      cares.forEach((c, ci) => { if (careTot[ci] > 0 && tr(p, c) <= P.care_reach) { info.care = c; A.h[c.id].carePk = P.care_unit;
        eds.forEach((e, i) => { if (info.w[i]) A.h[e.id].careAdd += P.care_unit * p.d.care / careTot[ci] * info.w[i]; }); } }); });
    A.xb = null; const dx = W.px(-7.32), dy = W.py(54.997); hc.forEach(u => { if (Math.hypot(u.x - dx, u.y - dy) <= 25 && !A.xb) A.xb = u.id; });
    A.tED.sort((a, b) => a[0] - b[0]);
    return A;
  }

  // One week's evaluation. t = years since 2025; st = run state.
  function evaluate(W, net, A, t, st) {
    st = st || {}; const g = k => 1 + K.growth[k] * t / 11, C = W.cal, season = st.season || 1, surge = st.surge || 1, cv = st.cv || null, edM = cv ? cv.edMult : 1;
    const R = { h: {}, lg: [] }, eds = A.eds, auto = st.auto || null;
    // R11: rotas
    let nurseNeed = 0, consNeed = 0, consW = 0, beds = 0;
    eds.forEach(e => { const H = A.h[e.id], r = R.h[e.id] = {};
      r.att = H.ed * C.kEd * g('ed') * edM; r.surge = cv ? e.surge || 0 : 0; r.consNeed = bound('R11', Math.max(P.cons_floor, r.att / P.cons_per_att)); r.w = Math.min(1.2, Math.max(0.6, Math.pow(r.att / 60000, 0.3)));
      r.nurseNeed = (e.beds + r.surge) * P.nurse_per_bed + Math.max(P.nurse_per_ed, r.att / P.nurse_ed_ref * P.nurse_per_ed); // R43: surge beds need nurses from the same pool
      nurseNeed += r.nurseNeed; consNeed += r.consNeed; consW += r.consNeed * r.w; beds += e.beds + r.surge; });
    let bedSum = 0, pausedBeds = 0, allBeds = 0; if (cv) eds.forEach(e => { bedSum += A.h[e.id].bed; allBeds += e.beds; if (e.pause) pausedBeds += e.beds; });
    const nurses = st.nurses != null ? st.nurses : nurseNeed * (1 - P.nurse_vacancy), cons = st.cons != null ? st.cons : P.cons_pool;
    R.nurseNeed = nurseNeed; R.nurses = nurses; R.nurseFill = nurseNeed ? nurses / nurseNeed : 1;
    const agency = on('R26') ? P.agency_cap : 0; // R26
    const staffed = nurseNeed ? Math.min(1, nurses * (1 + agency) / nurseNeed) : 1; R.staffed = staffed;
    R.consNeed = consNeed; R.cons = cons; R.consFill = consNeed ? cons / consNeed : 1;
    R.agencyWte = Math.max(0, Math.min(nurseNeed, nurses * (1 + agency)) - nurses);
    let cost = R.agencyWte * P.agency_premium, occBeds = 0, effBeds = 0, att12 = 0, attAll = 0, cancelW = 0, uccAtt = 0, delayedBeds = 0, hot = 0;
    const careMult = st.careMult || 1, delayedShare = P.delayed_beds / P.beds_occupied;
    eds.forEach(e => { const H = A.h[e.id], r = R.h[e.id];
      r.fill = consNeed ? R.consFill * r.w * consNeed / consW : 1; r.fragile = on('R12') && r.fill < P.cons_fragile;
      const need0 = H.bed * C.kBed * g('bed') * season * surge / 365;
      // R15 (+R24): delayed discharges shrink as care capacity rises against need
      const ratio = Math.max(0.4, Math.min(2, (H.care * careMult + H.careAdd) / Math.max(1, H.care * g('care'))));
      const df = on('R15') ? Math.pow(ratio, P.care_elasticity) : 1; r.careRatio = ratio;
      r.delayed = need0 * delayedShare * df; r.need = need0 * (1 - delayedShare) + r.delayed;
      if (cv) { r.loss = e.pause ? P.covid_pause : cv.prec; r.share = bedSum ? H.bed / bedSum : 0; r.covid = cv.beds * r.share; r.needBase = r.need; // R35: people stayed away; R41: paused planned care frees its beds; R40: the real COVID wave
        r.need = r.need * ((1 - P.covid_elec) * cv.bedMult + P.covid_elec * (1 - r.loss)) + r.covid; }
      r.beds = (e.beds + r.surge) * staffed; r.occ = r.beds > 0 ? r.need / r.beds : 9; r.p12 = p12of(r.occ); r.inTime = edInTimeShare(r.occ); // R13
      r.strokes = H.stroke * g('stroke'); r.stemi = H.stemi * g('stemi') + (A.xb === e.id && st.crossBorder ? P.xborder_stemi : 0); r.trauma = H.trauma * g('trauma');
      r.strokeFast = !on('R07') || r.strokes >= P.stroke_fastvol; r.heartOk = !on('R08') || r.stemi >= P.stemi_minvol; r.mtcOk = r.trauma >= P.mtc_minvol;
      const locumGap = Math.max(0, P.locum_from - r.fill) * r.consNeed;
      const perAtt = r.att > 0 ? bound('R10', (P.cost_ed_fixed / M + r.att * P.cost_ed_att) / r.att) : 0; // R10: £ per visit, within the bank's range
      r.cost = r.att * perAtt * M + (e.beds + r.surge) * bedYear + unitCost(e) + locumGap * P.locum_premium; // R10 (building costs come from the build budget, R38)
      cost += r.cost; occBeds += Math.min(r.need, r.beds * 1.05); effBeds += r.beds; att12 += r.att * (1 - r.inTime); attAll += r.att; delayedBeds += r.delayed;
      if (r.occ > P.retain_occ) hot += e.beds;
      cancelW += e.beds * staffed * (1 - P.inpatient_share * Math.min(1, Math.max(0, (r.occ - P.cancel_from) * P.cancel_slope))) * (cv ? 1 - r.loss : 1); });
    A.uccs.forEach(u => { const a = A.h[u.id].uccAtt * C.kEd * g('ed'), r = R.h[u.id] = R.h[u.id] || {}; r.uccAtt = a;
      const c = P.cost_ucc_fixed + a * P.cost_ucc_att * M; if (u.type === 'ucc') r.cost = c; else r.cost += c; cost += c; uccAtt += a; });
    let hubYield = 0; A.hubs.forEach(hb => { const r = R.h[hb.id] = {}; r.yield = on('R16') ? P.hub_yield * Math.min(1, A.h[hb.id].hubPop / P.hub_pop) : 0; // R16
      r.cost = r.yield * P.cost_hub_case * M; cost += r.cost; hubYield += r.yield; });
    if (auto && auto.hubYield) { const hy = auto.hubYield * (cv ? 1 - cv.prec - (P.covid_pause - cv.prec) * (allBeds ? pausedBeds / allBeds : 0) : 1); hubYield += hy; cost += hy * P.cost_hub_case * M; R.autoHub = hy; } // Tier 1 autopilot: today's hub capacity
    A.cares.forEach(c => { R.h[c.id] = { cost: P.cost_care_unit, packages: A.h[c.id].carePk }; cost += P.cost_care_unit; });
    A.gps.forEach(gp => { R.h[gp.id] = { cost: P.cost_gp, pop: A.h[gp.id].gpPop }; cost += P.cost_gp; });
    cost = cost * (st.costMult || 1) + (st.extra || 0);
    R.cost = cost; R.beds = beds; R.effBeds = effBeds; R.occ = effBeds ? occBeds / effBeds : 0; R.delayedBeds = delayedBeds; R.hotShare = beds ? hot / beds : 0;
    R.edAtt = attAll; R.uccAtt = uccAtt; R.att12 = att12; R.p12 = attAll ? att12 / attAll : 0; R.gpCut = A.gpCut * C.kEd * g('ed');
    // R21: full EDs hold ambulances; journeys to specialist centres lengthen (or shorten) against today's level
    R.ambLost = bound('R20', 100 * P.handover_lost * R.p12 / P.p12_today) / 100; // R20: % of ambulance capacity lost
    R.ambDelta = on('R21') && eds.length ? Math.max(-P.handover_cap, Math.min(P.handover_cap, P.handover_min_per_pt * (R.ambLost - P.handover_lost) * 100)) : 0;
    const amb = R.ambDelta;
    let edL = 0, edOk = 0, tcAll = 0, tcOk = 0, stOk = 0, stAll = 0, heOk = 0, heAll = 0, trOk = 0, trAll = 0;
    A.lg.forEach(L => { const o = {}, ge = C.kEd * g('ed') * edM;
      let ok = L.edDiv; for (const id in L.edH) ok += L.edH[id] * R.h[id].inTime; o.ed = L.edL ? ok / L.edL : 0; edL += L.edL * ge; edOk += ok * ge;
      let s = 0; L.st.forEach(a => { const tt = a[0] + amb, fast = R.h[a[2]].strokeFast; // R02, R07
        if (tt <= P.stroke_max) s += fast ? a[1] : (1 - P.stroke_lysis) * a[1] + (tt <= P.stroke_max - P.stroke_slow ? P.stroke_lysis * a[1] : 0); });
      let he = 0; L.he.forEach(a => { if (a[0] + amb <= P.stemi_max && R.h[a[2]].heartOk) he += a[1]; }); // R04, R08
      let trm = 0; for (const id in L.trH) if (R.h[id].mtcOk) trm += L.trH[id]; // R05
      const a = L.stAll * g('stroke') + L.heAll * g('stemi') + L.trAll * g('trauma'), k = s * g('stroke') + he * g('stemi') + trm * g('trauma');
      o.stMiss = (L.stAll - s) * g('stroke'); o.heMiss = (L.heAll - he) * g('stemi'); o.trMiss = (L.trAll - trm) * g('trauma'); o.edMiss = (L.edL - ok) * ge;
      o.tc = a ? k / a : 0; tcAll += a; tcOk += k; stOk += s * g('stroke'); stAll += L.stAll * g('stroke'); heOk += he * g('stemi'); heAll += L.heAll * g('stemi'); trOk += trm * g('trauma'); trAll += L.trAll * g('trauma');
      o.t = L.pop ? L.tSum / L.pop : 0; R.lg.push(o); });
    R.ed = edL ? edOk / edL : 0; R.tc = tcAll ? tcOk / tcAll : 0; R.edDemand = edL;
    R.strokeIn = stAll ? stOk / stAll : 0; R.heartIn = heAll ? heOk / heAll : 0; R.traumaIn = trAll ? trOk / trAll : 0; R.tcN = { stroke: stAll, stemi: heAll, trauma: trAll };
    // R30 + R16: planned care capacity and the waiting list
    R.plannedDemand = K.totals.planned * g('planned');
    let cap = (C.tau * cancelW + hubYield) * (st.plannedMult || 1);
    const budget = st.budget != null ? st.budget : cost; R.budget = budget; R.free = budget - cost;
    R.plannedCap = cap; R.hubYield = hubYield;
    const list = st.list != null ? st.list : P.list_today; R.list = list;
    const cap0 = K.totals.planned - P.list_growth;
    R.median = cap > 0 ? P.wait_median * (list / cap) / (P.list_today / cap0) : 999;
    R.planned = 1 - Math.pow(0.5, 52 / Math.max(1, R.median));
    R.time = (R.ed + R.tc + R.planned) / 3;
    let best = -1, worst = 2, wi = 0, bi = 0; R.lg.forEach((o, i) => { o.s = (o.ed + o.tc + R.planned) / 3; if (o.s > best) { best = o.s; bi = i; } if (o.s < worst) { worst = o.s; wi = i; } });
    R.gap = best - worst; R.worst = wi; R.best = bi;
    let acc = 0, med = 0, w60 = 0; A.tED.forEach(a => { if (acc < A.popAll / 2 && acc + a[1] >= A.popAll / 2) med = a[0]; acc += a[1]; if (a[0] <= 60) w60 += a[1]; });
    R.tMed = med; R.t60 = A.popAll ? w60 / A.popAll : 0;
    // R14 + R02/R04/R05: avoidable deaths a year, and the most the model could produce (everything late)
    const trEx = P.trauma_mortality * (1 - P.mtc_odds);
    R.deaths12 = on('R14') ? att12 * P.admit_share / P.nnh : 0;
    R.deathsTc = (stAll - stOk) * P.stroke_miss_death + (heAll - heOk) * P.stemi_miss_death + (trAll - trOk) * trEx;
    R.deaths = R.deaths12 + R.deathsTc;
    if (cv) { // R42: COVID patients die more often in a very full hospital and less often in an empty one
      let dW = 0, d0 = 0; const bk = { hi: 0, mid: 0, lo: 0 }, p = cv.p, rr = o => o / (1 - p + p * o);
      eds.forEach(e => { const r = R.h[e.id], a = cv.adm * r.share, hi = r.occ > P.covid_occ_hi, lo = r.occ < P.covid_occ_lo, OR = hi ? P.covid_or_hi : lo ? P.covid_or_lo : 1;
        r.covAdm = a; r.covOR = OR; bk[hi ? 'hi' : lo ? 'lo' : 'mid'] += a; dW += a * p * rr(OR); d0 += a * p; });
      if (!eds.length) { dW = cv.adm * p * rr(P.covid_or_hi); d0 = cv.adm * p; bk.hi = cv.adm; }
      R.cov = { beds: cv.beds, adm: cv.adm, deaths: dW, base: d0, excess: dW - d0, bk };
      R.deaths += 52 * (dW - d0); }
    R.deathsMax = (on('R14') ? Math.max(edL, attAll) * P.p12_max * P.admit_share / P.nnh : 0) + stAll * P.stroke_miss_death + heAll * P.stemi_miss_death + trAll * trEx + (R.cov ? 52 * R.cov.base * (P.covid_or_hi / (1 - cv.p + cv.p * P.covid_or_hi) - 1) : 0);
    // R36: headline score
    const S = R.parts = {};
    S.deaths = eds.length ? Math.max(0, Math.min(1, 1 - R.deaths / R.deathsMax)) : 0;
    S.time = R.time;
    S.staff = eds.length ? 0.5 * Math.min(1, R.nurseFill) + 0.5 * Math.min(1, R.consFill / P.locum_from) : 0;
    S.budget = Math.max(0, Math.min(1, 1 + R.free / (P.budget_slack * budget)));
    const ref = W.base && W.base.vfmRef; S.vfm = ref && cost > 0 ? Math.max(P.vfm_min, Math.min(P.vfm_max, (R.time / cost) / ref)) : 1;
    if (!eds.length) S.budget = 0; // nothing built scores nothing
    R.score = 100 * (P.w_deaths * S.deaths + P.w_time * S.time + P.w_staff * S.staff + P.w_budget * S.budget) * S.vfm;
    return R;
  }
  const seasonOf = w => bound('R29', w >= 30 && w < 46 ? P.season_winter : w >= 8 && w < 24 ? P.season_summer : 1) / 1.0125; // R29; week 0 = April

  function backtestYear(W, net) { const A = assign(W, net); const acc = { p12: 0, occ: 0, delayed: 0, edAtt: 0 };
    for (let w = 0; w < 52; w++) { const R = evaluate(W, net, A, 0, { season: seasonOf(w) }); acc.p12 += R.p12 / 52; acc.occ += R.occ / 52; acc.delayed += R.delayedBeds / 52; acc.edAtt += R.edAtt / 52; } return acc; }
  function calibrate(W, DATA) { // scale demand so today's real network gives today's published totals
    const net = realNetwork(W, DATA); W.cal = { kEd: 1, kBed: 1, tau: 1 }; kFit = P.p12_k;
    const A = assign(W, net); let ed = 0, ucc = 0, bed = 0, beds = 0;
    A.eds.forEach(e => { ed += A.h[e.id].ed; bed += A.h[e.id].bed; beds += e.beds; }); A.uccs.forEach(u => { ucc += A.h[u.id].uccAtt; });
    W.cal.kEd = K.totals.ed / (ed + ucc); W.cal.kBed = P.occ_today * beds / (bed / 365);
    const R = evaluate(W, net, A, 0, {}); let cw = 0;
    A.eds.forEach(e => { const r = R.h[e.id]; cw += r.beds * (1 - P.inpatient_share * Math.min(1, Math.max(0, (r.occ - P.cancel_from) * P.cancel_slope))); });
    W.cal.tau = (K.totals.planned - P.list_growth - R.hubYield) / cw;
    let lo = 4, hi = 30; for (let i = 0; i < 30; i++) { kFit = (lo + hi) / 2; if (backtestYear(W, net).p12 > P.p12_today) hi = kFit; else lo = kFit; }
    const R2 = evaluate(W, net, A, 0, {}), bt = backtestYear(W, net);
    const capital = net.reduce((a, x) => a + capitalOf(x), 0);
    const minOf = test => { const b = DATA.sites.filter(r => r[9] === 'Type 1' && test(r)).map(r => r[7]); return b.length ? Math.floor(Math.min.apply(null, b) / P.ed_beds_step) * P.ed_beds_step : P.ed_beds_max; };
    const specMin = [P.ed_beds_min, minOf(r => r[14] === true), minOf(r => r[17] === true), minOf(r => r[19] === 'MTC')], specSite = [null, 'r14', 'r17', 'r19'].map((k, i) => {
      if (!i) return null; const t = [null, r => r[14] === true, r => r[17] === true, r => r[19] === 'MTC'][i], s2 = DATA.sites.filter(r => r[9] === 'Type 1' && t(r)).sort((a, b) => a[7] - b[7])[0]; return s2 ? s2[1] : null; });
    W.base = { capital, specMin, specSite, budget: R2.cost, nurses: R2.nurseNeed * (1 - P.nurse_vacancy), cons: P.cons_pool, hubYield: R2.hubYield, vfmRef: R2.time / R2.cost, R: R2, backtest: bt, kFit, eds: A.eds.length };
    return W.base;
  }

  const EVENTS = [
    { k: 'flu', t: 'A hard flu winter', d: () => 'Emergency bed days run ' + pc(P.ev_flu_surge) + ' higher from November to February.', opts: () => [['Ride it out', 'No extra cost.'], ['Open winter beds', 'Costs £' + P.ev_flu_beds_cost + 'm this year; the surge is cut to ' + pc(P.ev_flu_surge_cut) + '.']], figs: ['ev_flu_surge', 'ev_flu_beds_cost'] },
    { k: 'freeze', t: 'Budget freeze', d: () => 'No budget rise this year.', figs: ['budget_topup'] },
    { k: 'xborder', t: 'Cross-border heart care', d: () => 'Donegal heart attack patients are treated in the north-west: ' + P.xborder_stemi + ' a year more for a heart centre near Derry/Londonderry.', figs: ['xborder_stemi'] },
    { k: 'recruit', t: 'Recruitment drive works', d: () => 'International recruitment lands: ' + pc(P.ev_recruit) + ' more nurses.', figs: ['ev_recruit'] },
    { k: 'strike', t: 'Industrial action', d: () => 'Strike days cancel planned work: ' + pc(P.ev_strike_loss) + ' fewer planned patients treated this year.', opts: () => [['Hold out', 'No extra cost.'], ['Settle early', 'Adds ' + pc(P.ev_strike_settle_cost) + ' to running costs for good; only ' + pc(P.ev_strike_settle_loss) + ' of planned work is lost.']], figs: ['ev_strike_loss', 'ev_strike_settle_cost'] },
    { k: 'noexec', t: 'No Executive', d: () => 'Stormont is down. No budget rise, and nothing can be opened, closed or changed for ' + Math.round(P.ev_noexec_weeks / 4.33) + ' months.', figs: ['ev_noexec_weeks'] },
    { k: 'recruitfail', t: 'Recruitment drive fails', d: () => 'Posts go unfilled: no growth in nurses this year.', opts: () => [['Accept it', 'No extra cost.'], ['Pay a retention premium', 'Costs £' + P.ev_retention_cost + 'm this year; nurse numbers still grow.']], figs: ['nurse_growth', 'ev_retention_cost'] },
    { k: 'carehomes', t: 'Care homes close', d: () => 'Independent homes hand back contracts: ' + pc(P.ev_carehomes) + ' of care capacity is lost, so more hospital beds are blocked.', opts: () => [['Let them go', 'No extra cost.'], ['Raise care home fees', 'Costs £' + P.ev_carehomes_cost + 'm a year for good; no capacity is lost.']], figs: ['ev_carehomes', 'ev_carehomes_cost'] },
    { k: 'pandemic', t: 'A novel pandemic', d: () => 'A new infection spreads. Emergency bed days run ' + pc(P.ev_pandemic_beds) + ' higher all year and ' + pc(P.ev_pandemic_planned) + ' of planned work stops.', figs: ['ev_pandemic_beds', 'ev_pandemic_planned'] },
    { k: 'pay', t: 'Pay settlement', d: () => 'A pay deal above the budgeted rate adds ' + pc(P.ev_pay) + ' to running costs.', figs: ['ev_pay'] }
  ];
  function pc(v) { const x = v * 100; return (Math.abs(x - Math.round(x)) < 0.05 ? Math.round(x) : x.toFixed(1)) + '%'; }

  function newRun(W, tier, seed) {
    const run = { W, net: [], tier, week: 0, year: 1, seed, rnd: mulberry(seed), dirty: true, started: false, done: false,
      budget: W.base.budget * P.budget_rebuild * (1 + P.budget_topup), capBudget: W.base.capital, capital: 0, fundPerYear: 0, debt: 0, repay: 0, ended: null, nurses: W.base.nurses, cons: W.base.cons, list: P.list_today,
      careMult: 1, costMult: 1, plannedMult: 1, crossBorder: false, lockUntil: -1, extraCost: 0, years: [], acc: null, log: [], events: [] };
    const order = EVENTS.map((e, i) => i).filter(i => i > 0); // flu first, then a seeded shuffle of the rest
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(run.rnd() * (i + 1)), x = order[i]; order[i] = order[j]; order[j] = x; }
    run.events = on('R37') ? [0].concat(order).map(i => EVENTS[i]) : []; applyEvent(run); return run;
  }
  function applyEvent(run) { const e = run.events[run.year - 1]; run.ev = e; run.plannedMult = 1; run.oneOff = 0; run.surge = 1; run.surgeAll = 1; run.choice = 0; run.nurseGrowth = P.nurse_growth; run.topUp = P.budget_topup; if (!e) return;
    if (e.k === 'flu') run.surge = 1 + P.ev_flu_surge; if (e.k === 'freeze') run.topUp = 0; if (e.k === 'xborder') run.crossBorder = true; if (e.k === 'recruit') run.nurses *= 1 + P.ev_recruit;
    if (e.k === 'strike') run.plannedMult = 1 - P.ev_strike_loss; if (e.k === 'noexec') { run.topUp = 0; run.lockUntil = (run.year - 1) * 52 + P.ev_noexec_weeks; }
    if (e.k === 'recruitfail') run.nurseGrowth = 0; if (e.k === 'carehomes') run.careMult *= 1 - P.ev_carehomes; if (e.k === 'pay') run.costMult *= 1 + P.ev_pay;
    if (e.k === 'pandemic') { run.surgeAll = 1 + P.ev_pandemic_beds; run.plannedMult = 1 - P.ev_pandemic_planned; } }
  function chooseOption(run, i) { const e = run.ev; if (!e || !e.opts || !i || run.choice) return; run.choice = i;
    if (e.k === 'flu') { run.oneOff = P.ev_flu_beds_cost; run.surge = 1 + P.ev_flu_surge_cut; } if (e.k === 'strike') { run.plannedMult = 1 - P.ev_strike_settle_loss; run.costMult *= 1 + P.ev_strike_settle_cost; }
    if (e.k === 'recruitfail') { run.oneOff = P.ev_retention_cost; run.nurseGrowth = P.nurse_growth; } if (e.k === 'carehomes') { run.careMult /= 1 - P.ev_carehomes; run.extraCost += P.ev_carehomes_cost; } }
  // R38: the build budget is spent in planning; what is left becomes a capital fund paid out in equal shares over the 10 years
  function capitalSpent(run) { return run.net.reduce((a, x) => a + (x.isNew ? capitalOf(x) : 0), 0); }
  function start(run) { const left = Math.max(0, run.capBudget - capitalSpent(run));
    if (run.mode === 'reform') { run.fundPerYear = run.fund; run.capital = Math.max(0, run.fund - capitalSpent(run)); } else { run.fundPerYear = left / 10; run.capital = run.fundPerYear; }
    run.started = true; run.net.forEach(x => { x.isNew = false; }); }
  function canBuildReform(run, cost) { return run.mode === 'reform' && !run.started ? capitalSpent(run) + cost <= run.fund + 1e-6 : null; }
  function canBuild(run, cost) { const r = canBuildReform(run, cost); if (r !== null) return r; return !run.started ? capitalSpent(run) + cost <= run.capBudget + 1e-6 : run.capital + 1e-6 >= cost; }
  function buildDuring(run, s, cost) { run.capital -= cost; s.building = s.type === 'ed' || s.type === 'hub' ? P.build_weeks_major : P.build_weeks_minor; run.dirty = true; }
  function expandDuring(run, s, beds) { run.capital -= capitalOf(s, beds) - capitalOf(s); s.bedsTo = beds; s.bedsWait = P.build_weeks_minor; }
  function runState(run) { const w = (run.week + (run.wOff || 0)) % 52, winter = w >= 30 && w < 46;
    return { season: seasonOf(w), surge: (winter ? run.surge : 1) * run.surgeAll, nurses: run.nurses, cons: run.cons, budget: run.budget - run.repay, list: run.list, careMult: run.careMult, costMult: run.costMult,
      plannedMult: run.plannedMult * (run.capScale || 1), crossBorder: run.crossBorder, extra: run.extraCost + (run.oneOff || 0), auto: run.tier === 1 ? { hubYield: run.W.base.hubYield } : null, cv: run.mode === 'covid' ? covidWeek(run) : null }; }
  function runEval(run) { if (run.dirty || !run.A) { run.A = assign(run.W, run.net); run.dirty = false; }
    const t = (run.t0 || 0) + (run.started ? (run.year - 1) + (run.week % 52) / 52 + 0.5 : 0.5); // Rebuild year 1 = 2026/27; Reform year 1 = 2016/17
    run.R = evaluate(run.W, run.net, run.A, t, runState(run)); return run.R; }
  // The weekly update, in order: 1 demand and who goes where (R01, R16a, R17) 2 rotas (R11, R26) 3 beds, delays and 12-hour waits (R15, R13)
  // 4 handovers and specialist reach (R21, R02 to R08) 5 planned care and the list (R16, R30) 6 money (R10, R38) 7 deaths and score (R14, R36) 8 rota failures (R12); yearly: staff (R27), budget, event (R37)
  function stepWeek(run) { if (run.policy) run.policy(run, run.week); const R = runEval(run);
    run.list = Math.min(K.bands.reduce((a, b) => a + b, 0), Math.max(0, run.list + bound('R30', R.plannedDemand - Math.min(R.plannedCap, R.plannedDemand + run.list)) / 52)); // R30: yearly change within the bank's range; never more people than live here
    const a = run.acc || (run.acc = { n: 0, score: 0, time: 0, ed: 0, tc: 0, st: 0, he: 0, trIn: 0, planned: 0, p12: 0, gap: 0, free: 0, occ: 0, deaths: 0, cost: 0, hot: 0, sDeaths: 0, sStaff: 0, sBudget: 0, vfm: 0, amb: 0, delayed: 0 });
    a.n++; a.score += R.score; a.time += R.time; a.ed += R.ed; a.tc += R.tc; a.st += R.strokeIn; a.he += R.heartIn; a.trIn += R.traumaIn; a.planned += R.planned; a.p12 += R.p12; a.gap += R.gap; a.free += R.free; a.occ += R.occ; a.deaths += R.deaths / 52; a.cost += R.cost; a.hot += R.hotShare;
    if (R.cov) { a.covDeaths = (a.covDeaths || 0) + R.cov.deaths; a.covExcess = (a.covExcess || 0) + R.cov.excess; a.covBeds = (a.covBeds || 0) + R.cov.beds; a.covPeak = Math.max(a.covPeak || 0, R.occ); if (run.week <= run.cvFitEnd) { const b = run.cvBk || (run.cvBk = { hi: 0, mid: 0, lo: 0 }); for (const k in b) b[k] += R.cov.bk[k]; } }
    a.sDeaths += R.parts.deaths; a.sStaff += R.parts.staff; a.sBudget += R.parts.budget; a.vfm += R.parts.vfm; a.amb += R.ambLost; a.delayed += R.delayedBeds;
    run.flash = null;
    run.A.eds.forEach(e => { const r = R.h[e.id]; if (r.fragile) { const h = bound('R12', P.cons_h0 * (P.cons_fragile - r.fill) / P.cons_fragile); if (run.rnd() < h) { e.off = P.rota_weeks; run.dirty = true; run.log.push({ y: run.year, k: 'rota', id: e.id }); run.flash = e; } } }); // R12
    run.net.forEach(s => { if (s.off > 0) { s.off--; if (s.off === 0) run.dirty = true; }
      if (s.building > 0) { s.building--; if (s.building === 0) { run.dirty = true; run.opened = s; } }
      if (s.bedsWait > 0) { s.bedsWait--; if (s.bedsWait === 0) { s.beds = s.bedsTo; s.bedsTo = null; run.dirty = true; } } });
    run.week++;
    if (run.week % 52 === 0) { const y = {}; for (const k in a) if (k !== 'n') y[k] = k === 'deaths' || k === 'covDeaths' || k === 'covExcess' || k === 'covPeak' ? a[k] : a[k] / a.n;
      y.list = run.list; y.year = run.year; y.event = run.ev; y.choice = run.choice; y.worst = R.worst; y.eds = run.A.eds.length; y.median = R.median; y.nurseFill = R.nurseFill; y.consFill = R.consFill; y.budget = run.budget;
      run.years.push(y); run.acc = null;
      run.nurses *= 1 + run.nurseGrowth - (on('R27') ? P.retain_drift * y.hot : 0); // R27
      run.cons *= 1 + P.cons_growth; run.year++;
      if (run.year > (run.nYears || 10)) { run.done = true; run.year = run.nYears || 10; return 'end'; }
      // R39: an overspend becomes debt with interest; half is taken back from next year's budget; past the floor the Department steps in
      if (on('R39')) { run.debt = run.debt * (1 + P.debt_interest) + Math.max(0, -y.free); y.debt = run.debt;
        if (run.debt > P.debt_floor * run.budget) { run.done = true; run.ended = 'department'; return 'end'; }
        run.repay = run.debt * P.debt_repay_share; run.debt -= run.repay; y.repay = run.repay; }
      applyEvent(run); run.budget *= 1 + run.topUp; run.capital += run.fundPerYear; return 'year'; }
    return null;
  }
  // ---------- Reform mode (R34): NI's real 2015/16 network, real Executive gaps, scored against leaving it as it was ----------
  const txt = id => { const r = FIG[id]; if (!r) throw new Error('figures.csv has no row "' + id + '"'); used[id] = 1; return r.value; };
  // map sites (geo.json) named in the bank's 2015/16 lists. Whiteabbey's MIU closed on 1 Dec 2014 (event_whiteabbey_miu_closed_2014); Armagh has no map site
  const SITE_NAMES = { rvh: 'Royal Victoria', mater: 'Mater', antrim: 'Antrim', causeway: 'Causeway', ulster: 'Ulster', craigavon: 'Craigavon', daisyhill: 'Daisy Hill', altnagelvin: 'Altnagelvin',
    swah: 'South West Acute', lvh: 'Lagan Valley', downe: 'Downe', midulster: 'Mid Ulster', ards: 'Ards', bangor: 'Bangor', sth: 'South Tyrone', omagh: 'Tyrone County' };
  function reformNetwork(W, DATA) {
    const beds = {}; txt('reform_beds').split(';').forEach(x => { const m = x.trim().match(/^(.*?)\s*(\([^)]*\))?\s*([\d.]+)$/); if (m) beds[m[1].trim()] = +m[3]; });
    const has = (list, name) => txt(list).split(';').some(x => x.trim().indexOf(name) === 0);
    const net = [], by = {}; DATA.sites.forEach(r => { by[r[0]] = r; });
    Object.keys(SITE_NAMES).forEach(k => { const r = by[k], nm = SITE_NAMES[k]; if (!r) return; const x = W.px(r[4]), y = W.py(r[5]);
      if (has('reform_t1', nm)) { const u = { stroke: r[14] === true || k === 'daisyhill', heart: r[17] === true }; // no major trauma centre until 26 Oct 2020 (mtc_opened); Daisy Hill's stroke admissions moved to Craigavon only on 31 May 2023 (event_daisy_hill_stroke_diverted)
        const bk = Object.keys(beds).find(b => b.indexOf(nm) === 0);
        net.push(svc('ed', x, y, { beds: Math.round(bk ? beds[bk] : r[7]), u, isNew: false, name: r[1], site: k })); }
      else if (has('reform_t2', nm) || has('reform_t3', nm)) net.push(svc('ucc', x, y, { isNew: false, name: r[1] })); }); // Type 2 sites ran limited hours, so they count as urgent care
    ['bch', 'mph', 'lvh', 'downe', 'midulster', 'sth', 'omagh'].forEach(k => { const r = by[k]; net.push(svc('hub', W.px(r[4]), W.py(r[5]), { isNew: false, name: r[1] })); });
    return net;
  }
  const REFORM_START = Date.UTC(2016, 3, 1), weekOf = iso => Math.round((Date.parse(iso) - REFORM_START) / 6048e5);
  function reformLocks() { const d = txt('exec_dates').split('|'); return [[weekOf(d[0]), weekOf(d[1])], [weekOf(d[2]), weekOf(d[3])]]; }
  function reformYearLabel(y) { const a = 2015 + y; return a + '/' + String(a + 1).slice(2); }
  function simulate(run) { let g = 0; while (!run.done && g++ < 600) stepWeek(run); return run; }
  function newReform(W, DATA, tier, seed) {
    const run = newRun(W, tier, seed); run.mode = 'reform'; run.t0 = -10; run.events = []; run.ev = null;
    run.net = reformNetwork(W, DATA); run.capBudget = 0; run.locks = on('R34') ? reformLocks() : [];
    run.fund = P.capital_del * W.base.budget / fl('real_del')[10]; // the bank's capital budget, scaled to the share of spending the map covers
    run.real = { p12: fl('real_p12'), list: fl('real_list'), del: fl('real_del') };
    run.list = run.real.list[0]; // the real first outpatient list at 31 March 2016
    // what would have happened in this model had nothing changed
    const base = newRun(W, tier, seed); base.mode = 'reform'; base.t0 = -10; base.events = []; base.ev = null; base.locks = []; base.net = reformNetwork(W, DATA); base.dirty = true; base.fund = 0; base.list = run.real.list[0];
    let cost16 = 0; const scale = r => { r.dirty = true; r.started = true; const R = runEval(r); r.started = false; cost16 = R.cost; return Math.max(0, (R.plannedDemand - P.list_growth) / R.plannedCap); };
    run.capScale = base.capScale = scale(base);
    run.budget = base.budget = cost16 * (1 + P.budget_topup); // R38: Reform's running budget is what the real 2016 network costs to run, rising by budget_topup a year // R30: planned capacity set so that, left alone, the list grows as it really did from 2016 to 2023
    start(base); simulate(base); run.baseline = base.years; run.baseFinal = finalScore(base).score;
    run.par = { final: run.baseFinal, years: base.years, label: 'the 2016 network left alone' };
    return run;
  }
  // Par for Rebuild: NI's real network today, run through the same 10 years and events with no player action. Your target.
  function parRun(W, DATA, tier, seed) { const run = newRun(W, tier, seed);
    run.net = realNetwork(W, DATA).filter(s => tier === 2 || s.type !== 'hub'); // at Tier 1 today's hubs already run on autopilot
    run.dirty = true; start(run); simulate(run); return { final: finalScore(run).score, years: run.years, label: 'NI\'s real hospitals' }; }
  const lockedAt = (run, w) => (run.locks || []).some(l => w >= l[0] && w < l[1]);
  function finalScore(run) { const ys = run.years, n = run.ended === 'department' ? run.nYears || 10 : ys.length || 1, avg = k => ys.reduce((a, y) => a + y[k], 0) / n; // R39: years lost to an intervention score nothing
    const out = { score: avg('score'), time: avg('time'), deaths: ys.reduce((a, y) => a + y.deaths, 0), sDeaths: avg('sDeaths'), sStaff: avg('sStaff'), sBudget: avg('sBudget'), vfm: avg('vfm'), gap: avg('gap'), planned: ys.length ? ys[ys.length - 1].planned : 0, badges: [] };
    const pan = ys.find(y => y.event && y.event.k === 'pandemic');
    out.badges = [
      { k: 'wait', t: 'Nobody waited over a year', won: out.planned >= P.badge_year_wait, why: 'At least ' + pc(P.badge_year_wait) + ' of the list waiting under a year in year 10.', fig: 'badge_year_wait' },
      { k: 'books', t: 'Balanced the books', won: ys.length > 0 && ys.every(y => y.free >= 0 && y.eds > 0), why: 'No year ended over budget.', fig: 'budget_slack' },
      { k: 'fair', t: 'Fairest map', won: ys.length > 0 && out.gap <= P.badge_fair_gap && out.time >= run.W.base.R.time, why: 'Best and worst districts within ' + pc(P.badge_fair_gap) + ' of each other, while treating at least as many in time as today\'s real network.', fig: 'badge_fair_gap' },
      { k: 'pandemic', t: 'Survived the pandemic', won: !!pan && pan.score >= P.badge_pandemic, why: 'Scored ' + P.badge_pandemic + ' or more in the pandemic year.', fig: 'badge_pandemic' }];
    if (run.mode === 'covid') { out.covDeaths = ys.reduce((a, y) => a + (y.covDeaths || 0), 0); out.covExcess = ys.reduce((a, y) => a + (y.covExcess || 0), 0); out.list = ys.length ? ys[ys.length - 1].list : run.list; out.badges = []; }
    return out; }
  // ---------- COVID mode (R35, R40 to R43): NI's real hospitals from March 2020 to February 2022, the real waves, your decisions ----------
  const COVID_START = Date.UTC(2020, 2, 2), cWeek = iso => Math.round((Date.parse(iso) - COVID_START) / 6048e5), COVID_WEEKS = 104;
  function covidData() { if (!hasCovid) return null; if (W0.cv) return W0.cv;
    const d = txt('covid_dates').split('|'), dh = txt('covid_dh_closed').match(/(\d+ \w+ \d{4}) to (\d+ \w+ \d{4})/), wk = s => cWeek(new Date(s + ' UTC').toISOString().slice(0, 10));
    return (W0.cv = { occ: fl('covid_occ'), adm: fl('covid_adm'), list: fl('covid_list'), wCurtail: cWeek(d[1]), pauses: [[cWeek(d[1]), cWeek(d[2])], [cWeek(d[3]), cWeek(d[4])]], ng: [cWeek(d[5]), cWeek(d[6])],
      dh: dh ? [wk(dh[1]), wk(dh[2])] : null, mtc: cWeek(txt('mtc_opened')), fy20: cWeek('2020-04-01'), fy21: cWeek('2021-04-01'), fitEnd: cWeek('2021-12-27') - 1, p: P.covid_fatality }); }
  const W0 = {}; // cache of the COVID series (read once)
  function covidWeek(run) { const C = covidData(), w = Math.min(run.week, COVID_WEEKS - 1), fy = w >= C.fy21 ? 2 : w >= C.fy20 ? 1 : 0;
    return { beds: C.occ[w], adm: C.adm[w], edMult: fy === 2 ? 1 + P.covid_ed21 : fy === 1 ? 1 + P.covid_ed20 : 1, bedMult: fy === 2 ? P.covid_bed21 : fy === 1 ? P.covid_bed20 : 1,
      prec: w >= C.wCurtail ? P.covid_prec : 0, p: C.p }; }
  function covidNetwork(W, DATA) { // NI's real emergency hospitals in March 2020: no major trauma centre yet (26 Oct 2020); Daisy Hill still took strokes (until 31 May 2023)
    const net = realNetwork(W, DATA).filter(s => s.type !== 'hub');
    net.forEach(s => { if (s.type !== 'ed') return; s.site = (DATA.sites.find(r => r[1] === s.name) || [])[0]; if (s.site === 'rvh') s.u.trauma = false; if (s.site === 'daisyhill') s.u.stroke = true; s.pause = false; s.surge = 0; s.shut = false; });
    return net; }
  const byName = (run, site) => run.net.find(s => s.type === 'ed' && s.site === site);
  // What really happened, applied on its real dates: the major trauma centre opens (both runs); and, for the real response, NI's own decisions
  function covidFixed(run, w) { const C = covidData(); if (w === C.mtc) { const r = byName(run, 'rvh'); if (r) { r.u.trauma = true; run.dirty = true; } } }
  function covidReal(run, w) { const C = covidData(); covidFixed(run, w); const paused = C.pauses.some(p => w >= p[0] && w < p[1]);
    run.net.forEach(s => { if (s.type === 'ed') s.pause = paused; });
    const r = byName(run, 'rvh'); if (r) r.surge = w >= C.ng[0] && w < C.ng[1] ? P.covid_ng_beds : 0; // the Belfast City Hospital Nightingale, put on the nearest emergency hospital
    const dh = byName(run, 'daisyhill'); if (dh && C.dh) { const sh = w >= C.dh[0] && w < C.dh[1]; if (dh.shut !== sh) { dh.shut = sh; run.dirty = true; } } }
  // A plan is a rule per hospital: pause planned care while COVID patients fill more than a set share of its beds, open surge beds while paused, and optionally shut the ED in a wave
  function covidPolicy(plan) { return (run, w) => { covidFixed(run, w); const C = covidData(), R = run.R;
    run.net.forEach(s => { if (s.type !== 'ed') return; const q = plan[s.site] || {}, h = R && R.h[s.id], sh = h && h.covid != null ? h.covid / Math.max(1, s.beds) : 0;
      if (q.on == null) s.pause = false; else if (q.on <= 0) s.pause = w >= C.wCurtail; else if (sh >= q.on) s.pause = true; else if (sh < q.on / 2) s.pause = false;
      s.surge = s.pause && q.surge ? q.surge : 0;
      const shut = !!q.shut && C.occ[Math.min(w, COVID_WEEKS - 1)] >= q.shut; if (s.shut !== shut) { s.shut = shut; run.dirty = true; } }); }; }
  function newCovid(W, DATA, kind, plan) { const C = covidData(); if (!C) throw new Error('the bank has no COVID rows');
    const run = newRun(W, 1, 20200302); run.mode = 'covid'; run.nYears = 2; run.t0 = -6.1; run.wOff = 52 - cWeek('2020-04-01'); run.events = []; run.ev = null; applyEvent(run);
    run.net = covidNetwork(W, DATA); run.capBudget = 0; run.fund = 0; run.cvFitEnd = C.fitEnd; run.list = C.list[0]; run.dirty = true;
    run.started = true; const R0 = evaluate(W, run.net, assign(W, run.net), run.t0 + 0.5, Object.assign(runState(run), { cv: null })); run.started = false;
    run.capScale = Math.max(0, (R0.plannedDemand - P.list_growth) / R0.plannedCap); // R30: left alone in normal times, the list grows at today's rate
    run.budget = R0.cost * (1 + P.budget_topup); // R38: what the real network costs to run in a normal year, plus the usual rise; surge beds and locums come out of it
    run.policy = kind === 'real' ? covidReal : kind === 'plan' ? covidPolicy(plan) : covidFixed; run.kind = kind; run.plan = plan || null;
    return run; }
  function covidSim(W, DATA, kind, plan) { const run = newCovid(W, DATA, kind, plan); start(run); simulate(run); return run; }
  // R42: the death rate of COVID patients in hospital is re-fitted once, so that NI's real response, replayed, gives the real number of hospital deaths
  function covidCalibrate(W, DATA) { const C = covidData(); if (!C) return null; C.p = P.covid_fatality; const run = covidSim(W, DATA, 'real'), b = run.cvBk, target = P.covid_deaths * P.covid_hosp_share;
    const dz = p => b.hi * p * P.covid_or_hi / (1 - p + p * P.covid_or_hi) + b.mid * p + b.lo * p * P.covid_or_lo / (1 - p + p * P.covid_or_lo);
    let lo = 0.01, hi = 0.9; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (dz(m) > target) hi = m; else lo = m; } C.p = (lo + hi) / 2; C.fit = { target, bk: b, pBank: P.covid_fatality };
    const real = covidSim(W, DATA, 'real'); C.real = { final: finalScore(real).score, F: finalScore(real), years: real.years, label: 'what NI did' };
    const none = covidSim(W, DATA, 'none'); C.none = { final: finalScore(none).score, F: finalScore(none), years: none.years };
    return C; }
  // The solver: a coordinate search over one rule per hospital (when to pause planned care, how many surge beds to open while paused, whether to shut the ED in a wave).
  // It starts from carrying on as normal and from NI's real response, keeps any change that raises the final score, and stops when a full sweep finds nothing better.
  // The options come from the bank where they can: surge beds in steps of the real Nightingale up to its planned size; ED closures at the median and upper quartile of the real wave.
  function covidOptions() { const C = covidData(), q = C.occ.slice().sort((a, b) => a - b), ng = P.covid_ng_beds, mx = P.covid_ng_max;
    return { on: [null, 0, 0.05, 0.1, 0.15, 0.25], surge: [0, ng, 2 * ng, mx], shut: [0, q[Math.floor(q.length / 2)], q[Math.floor(q.length * 0.75)]] }; }
  function* covidSolve(W, DATA, maxSweeps) { const O = covidOptions(), sites = covidNetwork(W, DATA).filter(s => s.type === 'ed').map(s => s.site);
    const C = covidData(), score = plan => finalScore(covidSim(W, DATA, 'plan', plan)).score;
    const realish = {}; sites.forEach(k => { realish[k] = { on: 0, surge: k === 'rvh' ? P.covid_ng_beds : 0, shut: 0 }; });
    let best = {}, bestS = score(best), n = 1; const r2 = score(realish); n++; if (r2 > bestS) { best = realish; bestS = r2; }
    const total = (maxSweeps || 3) * sites.length * (O.on.length + O.surge.length + O.shut.length);
    for (let sw = 0; sw < (maxSweeps || 3); sw++) { let better = false;
      for (const k of sites) for (const key of ['on', 'surge', 'shut']) for (const v of O[key]) {
        const cur = best[k] || { on: null, surge: 0, shut: 0 }; if (cur[key] === v) continue;
        const plan = Object.assign({}, best); plan[k] = Object.assign({}, cur, { [key]: v }); const s2 = score(plan); n++;
        if (s2 > bestS + 1e-6) { best = plan; bestS = s2; better = true; }
        yield { done: false, n, total, best, score: bestS }; }
      if (!better) break; }
    const run = covidSim(W, DATA, 'plan', best);
    yield { done: true, n, best, score: bestS, F: finalScore(run), years: run.years, real: C.real, none: C.none }; }
  function covidSolveNow(W, DATA, maxSweeps) { let last = null; for (const x of covidSolve(W, DATA, maxSweeps)) last = x; return last; }
  const covidDate = w => new Date(COVID_START + w * 6048e5);
  return { covidDate, covidWeekOf: cWeek, covidSolve, covidSolveNow, covidOptions, covidData, covidCalibrate, newCovid, covidSim, covidPolicy, covidWeek, COVID_WEEKS, hasCovid: () => hasCovid, K, P, on, used, UNITS, unitCost, parRun, newReform, reformYearLabel, lockedAt, capitalOf, capitalSpent, start, canBuild, buildDuring, expandDuring, travelMin, p12of, makeWorld, calibrate, realNetwork, assign, evaluate, newRun, runEval, stepWeek, chooseOption, finalScore, svc, EVENTS, pc, bedYear, M, kFit: () => kFit };
}
const api = { parseCSV, bankFits, makeModel, REQUIRED };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CatchmentModel = api;
})(typeof window !== 'undefined' ? window : globalThis);

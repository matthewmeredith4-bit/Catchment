// A hospital on one of the allowed sites. It is a set of ward buckets: A&E, general, intensive care, maternity.
// When a ward is full its patients spill over: intensive care -> general -> A&E (where they wait on trolleys
// and block A&E spaces). All numbers come from the bank.
(function (C) {
'use strict';
const WARDS = ['ed', 'general', 'icu', 'maternity', 'surgical', 'theatres']; // surgical: ring-fenced planned-surgery beds; theatres: operating theatres
C.WARDS = WARDS;
// Rule R13: share of A&E patients waiting over 12 hours as the general beds fill.
C.longWaitShare = (D, fill) => Math.min(D.n('p12_max'), D.n('p12_p0') + D.n('p12_k') * Math.pow(Math.max(0, fill - D.n('p12_occ0')), 2));
// How far below a safe volume a unit is: 0 at or above `full`, 1 at or below `low`.
const shortfall = (vol, low, full) => vol >= full ? 0 : vol <= low ? 1 : (full - vol) / (full - low);
const odds = (p, or) => { const o = p / (1 - p) * or; return o / (1 + o); };
// Chance of death for a complex case, from time to treatment and the unit's yearly volume. Sources: rules R02, R04, R05, R07, R08.
C.complexRisk = function (D, stream, minutes, vol) {
  if (stream === 'stroke') return D.n('stroke_mortality') + (minutes > D.n('stroke_max_min') ? D.n('stroke_late_death') : 0) + D.n('stroke_small_unit_death') * shortfall(vol, 0, D.n('stroke_min_volume'));
  if (stream === 'stemi') { const t = minutes + D.n('stemi_door_to_balloon_min');
    const m = Math.max(D.n('stemi_m_min'), D.n('stemi_m_ref') * Math.pow(D.n('stemi_rr_30min'), (t - D.n('stemi_t_ref')) / 30));
    return odds(m, 1 + (D.n('stemi_low_volume_or') - 1) * shortfall(vol, 0, D.n('stemi_min_volume'))); }
  if (stream === 'trauma') return odds(D.n('trauma_mortality'), 1 - (1 - D.n('trauma_high_volume_or')) * (1 - shortfall(vol, 0, D.n('trauma_volume'))));
  return 0;
};
// What the bank says about a list of real hospitals: non-elective admissions per A&E (or urgent care) attendance, the
// average stay (occupied bed-days / inpatients, a proxy: no per-hospital stay is published) and the elective share of inpatients.
C.realProfile = function (D, ids) {
  let nonel = 0, att = 0, occ = 0, inpat = 0, avail = 0; const r = (h, k) => D.row('v1_hosp_' + h + '_' + k);
  (ids || []).forEach(h => { nonel += r(h, 'acute_non_elective'); occ += r(h, 'acute_beds_occupied'); inpat += r(h, 'acute_inpatients'); avail += r(h, 'acute_beds_available');
    (C.HOSPITAL_ED[h] || []).forEach(e => { att += D.row('ni_ed_attendances_by_site_2025_26_' + e); }); });
  // days a patient waits for care: the trust's delayed bed days over the trust's acute inpatients (same in every hospital of a trust)
  let wait = 0; (ids || []).forEach(h => { wait += C.trustDelayPerInpatient(D, C.HOSPITAL_TRUST[h]) * r(h, 'acute_inpatients'); });
  return inpat ? { nonel, att, occ, inpat, avail, admit: att ? nonel / att : null, stay: occ * C.UNITS.daysPerYear / inpat, wait: wait / inpat, elective: (inpat - nonel) / inpat } : null;
};
// A trust's delayed bed days per general or planned-surgery bed in NI today (all its hospitals, with or without an A&E).
// Days waiting for care per patient at a hospital = days per bed x the stay / 365 (a bed turns over 365 / stay times a year).
C.trustDelayPerBed = function (D, trust) { if (!D._dpb) { D._dpb = {}; const beds = {}, site = {}; D.map.sites.forEach(x => { site[x.id] = x; });
    (D.par.nodes || []).forEach(n => { if (n.type !== 'hospital') return; const t = site[n.site].trust, w = n.wards || {}; beds[t] = (beds[t] || 0) + (w.general | 0) + (w.surgical | 0); });
    Object.keys(beds).forEach(t => { D._dpb[t] = D.row('ni_delayed_discharge_bed_days_latest_12m_by_trust_' + t) / beds[t]; }); }
  return D._dpb[trust] || 0; };
C.trustDelayPerInpatient = function (D, trust) { const hs = Object.keys(C.HOSPITAL_TRUST).filter(h => C.HOSPITAL_TRUST[h] === trust);
  return D.row('ni_delayed_discharge_bed_days_latest_12m_by_trust_' + trust) / hs.reduce((a, h) => a + D.row('v1_hosp_' + h + '_acute_inpatients'), 0); };
// NI reference values: the same ratios over every real hospital in the bank.
C.niProfile = D => D._niProf || (D._niProf = C.realProfile(D, [].concat.apply([], Object.keys(C.SITE_HOSPITALS).map(s => C.SITE_HOSPITALS[s]))));
// A hospital's planned operations a day at full theatre time: its theatres at NI's cases per theatre, more at a hub
// with no A&E of its own (rule R16, within the rule's bounds). The waiting list (nodes/waiting_list.js) uses it too.
C.electiveCap = function (node, D) { const R = D.rules.R16 || {}, gain = node.ed.spaces > 0 ? 1 : Math.max(parseFloat(R.min_effect) || 1, Math.min(parseFloat(R.max_effect) || 2, 1 + D.n('hub_gain')));
  return node.theatres * D.n('theatre_cases_year') * gain / C.UNITS.daysPerYear; };
// How much planned (elective) work a hospital attracts, against the NI average: its real hospitals' elective share of inpatients.
// Omagh, Lagan Valley and Downe do almost none: their beds hold medical patients from the big hospitals' catchments.
// A hospital the player builds has no real counterpart and gets the NI average.
C.plannedWeight = (D, cfg) => { const p = C.realProfile(D, cfg.real); return p ? p.elective / C.niProfile(D).elective : 1; };
// Each hospital's admission rate (A&E hospitals) and general-bed stay, from its real counterpart (NI average if none),
// relative to the rest of the design, and how many of its patients wait for care (its trust's delayed bed days). Normalised so the design as a whole admits as many patients, for as many bed-days,
// as the NI rates say: only where they go changes. An A&E hospital's admission rate and stay count the step-down units it feeds
// in both (their urgent care visits come to its A&E in the engine, and their admissions start there).
C.hospitalProfiles = function (sim) {
  if (sim._prof) return sim._prof; const D = sim.D, ni = C.niProfile(D), out = {};
  const hs = sim.nodes.filter(n => n.type === 'hospital'), eds = hs.filter(h => h.ed.spaces > 0);
  const w = {}; hs.forEach(h => { w[h.id] = 0; }); sim.zones.forEach((z, zi) => sim.shares('ed', zi).forEach(x => { w[x.node.id] += z.pop * x.w; }));
  const raw = {}; hs.forEach(h => { const own = C.realProfile(D, h.cfg.real) || {}, grp = C.realProfile(D, (h.cfg.real || []).concat(h.cfg.feeds || [])) || {};
    // stay = the medical stay (the real stay less the days spent waiting for care); wait = days waiting for care per patient
    const total = grp.stay || ni.stay, wait = D.n('delay_split_by_beds') ? C.trustDelayPerBed(D, h.trust) * total / C.UNITS.daysPerYear : (grp.stay ? grp.wait : ni.wait);
    raw[h.id] = { admit: grp.admit || ni.admit, stay: total - wait, wait }; });
  const W = eds.reduce((a, h) => a + w[h.id], 0) || 1, mA = eds.reduce((a, h) => a + w[h.id] * raw[h.id].admit, 0) / W;
  hs.forEach(h => { out[h.id] = { admit: h.ed.spaces > 0 ? raw[h.id].admit / mA : 1 }; });
  // stays: weighted by beds, so the design's bed-days stay as the NI average stay says
  const B = hs.reduce((a, h) => a + h.general.beds, 0) || 1, mS = hs.reduce((a, h) => a + h.general.beds * raw[h.id].stay, 0) / B;
  hs.forEach(h => { out[h.id].stay = raw[h.id].stay / mS; });
  // how many patients wait for care, against the average (same weighting): the trust's delayed bed days, from the bank
  const mW = hs.reduce((a, h) => a + h.general.beds * raw[h.id].wait, 0) / B; hs.forEach(h => { out[h.id].wait = mW > 0 ? raw[h.id].wait / mW : 1; });
  return (sim._prof = out);
};
C.COMPLEX_SERVICE = { stroke: 'stroke_unit', stemi: 'heart_centre', trauma: 'trauma_centre' };
C.takesComplex = function (D, cfg, w) { const ok = (w.ed | 0) > 0 && (w.icu | 0) > 0, out = {};
  Object.keys(C.COMPLEX_SERVICE).forEach(k => { out[k] = ok && (!cfg.real || cfg.real.some(h => D.row('v1_hosp_' + h + '_takes_' + k) > 0)); }); return out; };
C.icuRisk = (D, vol) => odds(D.n('icu_mortality'), 1 + (D.n('icu_low_volume_or') - 1) * shortfall(vol, D.n('icu_volume_low'), D.n('icu_volume_high')));

C.registerNode('hospital', {
  create(cfg, sim) {
    const D = sim.D, site = sim.site(cfg.site), w = cfg.wards || {};
    const node = { id: site.id, name: site.name, lon: site.lon, lat: site.lat, site, cfg, trust: site.trust, zone: sim.zoneIndex(site.zone), wards: w,
      ed: { spaces: w.ed | 0, staffed: w.ed | 0 }, general: C.makeBucket(w.general | 0, D.n('los_general')), icu: C.makeBucket(w.icu | 0, D.n('los_icu')), maternity: C.makeBucket(w.maternity | 0, D.n('los_maternity')), surgical: C.makeBucket(w.surgical | 0, D.n('los_general')), theatres: w.theatres | 0, list: { stay: 0, day: 0 },
      board: 0, delayed: 0, mhWait: 0, dz: { in: 0, g: 0, i: 0, wait: 0 }, carry: 0, lost: 0, size: { ed: w.ed | 0, planned: w.theatres | 0, daycase: w.theatres | 0, maternity: w.maternity | 0 }, vol: {}, icuGroups: [], extraMinor: 0 };
    node.in = { minor: 0, admit: 0, admitEd: 0, icu: 0, planned: 0, daycase: 0, maternity: 0, mh: 0 };
    // Inside simplified Belfast, A&E arrivals are shared by pull: the real hospital's published attendances, or for a hospital
    // the player builds, the visits its A&E is sized for (the same unit).
    if (site.city) { node.pool = site.city; const p = C.realProfile(D, cfg.real); node.pull = { ed: p && p.att ? p.att : (w.ed | 0) * D.n('ed_visits_per_space_plan') }; }
    node.mins = sim.minsFrom(site.lon, site.lat, site.road_km);
    // Complex cases: a hospital needs A&E and intensive care. A hospital the player builds then takes strokes, heart attacks and
    // major trauma; one of today's real hospitals takes only what it really does (bank v1_hosp_{id}_takes_*): intensive care stays
    // the player's centralisation choice, today's roles are data.
    node.takes = C.takesComplex(D, cfg, w); if (node.ed.spaces > 0) { sim.offer('ed', node); Object.keys(C.COMPLEX_SERVICE).forEach(k => { if (node.takes[k]) sim.offer(C.COMPLEX_SERVICE[k], node); }); }
    // planned work is booked through hospitals with theatres: stays need a bed too (ring-fenced surgical beds, or a general bed if one is free)
    if (node.theatres > 0) { sim.offer('daycase', node); if (node.general.beds + node.surgical.beds > 0) sim.offer('planned', node); }
    if (node.maternity.beds > 0) sim.offer('maternity', node);
    node.describe = () => C.describeHospital(w);
    node.receive = (g, sm) => this.receive(node, g, sm);
    return node;
  },
  // Expected yearly cases at this hospital, from who lives nearest (year 1). Outcomes for complex cases depend on it.
  ready(node, sim) {
    // this hospital's own admission rate and stay (from the real hospital on its site), relative to the rest of the design
    node.prof = C.hospitalProfiles(sim)[node.id];
    node.general.los = sim.D.n('los_general') * node.prof.stay;
    node.surgical.los = node.general.los;
    // the waiting list starts at NI's real list, shared between hospitals by theatres, and split between stays and day cases as demand is
    const allT = sim.nodes.reduce((a, h) => a + (h.type === 'hospital' ? h.theatres : 0), 0), D0 = sim.D, days0 = D0.n('theatre_cases_elective') * D0.n('day_case_share'), stayShare = D0.n('real_planned_stays') / (D0.n('real_planned_stays') + days0);
    if (allT > 0 && node.theatres > 0) { const mine = (sim.spec.list_start != null ? +sim.spec.list_start : D0.n('list_start')) * node.theatres / allT; node.list.stay = Math.round(mine * stayShare); node.list.day = Math.round(mine * (1 - stayShare)); }
    // hospitals with general beds within transfer range, nearest first
    const reach = sim.D.n('transfer_max_min'), tm = h => C.travelMin(sim.D, C.km(node.lon, node.lat, h.lon, h.lat) + node.site.road_km + h.site.road_km);
    node.near = sim.nodes.filter(h => h.type === 'hospital' && h !== node && h.general.beds > 0 && tm(h) <= reach).sort((a, b) => tm(a) - tm(b));
    const pop = sim.nodes.find(n => n.type === 'population'), perYear = C.UNITS.daysPerYear;
    C.STREAMS.forEach((s, si) => { if (!s.complex && s.id !== 'icu') return; let v = 0;
      const svc = s.complex && (sim.providers[s.entry] || []).length ? s.entry : 'ed';
      sim.zones.forEach((z, zi) => { const m = pop.def.mean(pop, sim, si, zi, 0) * perYear;
        if (s.complex) { if (sim.ranked(svc, zi)[0] === node) v += m; } else sim.shares('ed', zi).forEach(x => { if (x.node === node) v += m * x.w; }); });
      node.vol[s.id] = Math.round(v); });
    if (node.ed.spaces > 0) sim.emit('volume', { at: node.id, stroke: node.vol.stroke, stemi: node.vol.stemi, trauma: node.vol.trauma, icu: node.icu.beds > 0 ? node.vol.icu : 0 });
  },
  receive(node, g, sim) {
    const D = sim.D, s = C.stream(g.s);
    if (s.complex) { // outcome depends on the whole journey: ambulance response, time on scene, the drive, and the unit's volume
      const minutes = sim.response(g.z, s.cat) + D.n('amb_scene_min') + g.min, deaths = sim.rng.binomial(g.n, C.complexRisk(D, g.s, minutes, node.vol[g.s] || 0));
      sim.tally('cases_' + g.s, g.n, g.z); sim.tally('urgent_cases', g.n, g.z); sim.tally('minutes_' + g.s, minutes * g.n, g.z);
      if (deaths) { sim.tally('deaths_' + g.s, deaths, g.z); sim.tally('urgent_deaths', deaths, g.z); sim.emit('death', { at: node.id, z: sim.zones[g.z].id, s: g.s, n: deaths, min: Math.round(minutes) }); }
      node.in.admit += g.n - deaths; return; }
    // Mental health crisis: seen in A&E like any visit; some need a psychiatric bed (fewer where a crisis team covers the area).
    // If NI's mental health beds are full they wait here, each holding an A&E space.
    if (g.s === 'mh_crisis') { const need = sim.rng.binomial(g.n, Math.min(1, D.n('mh_psych_admit_share') * (sim.mh ? sim.mh.ratioFor(g.z) : 1))), got = sim.mh ? sim.mh.request(need, g.z) : need;
      sim.tally('mh_crisis_visits', g.n, g.z); sim.tally('mh_psych_admissions', got, g.z); node.mhWait += need - got; node.in.minor += g.n; node.in.mh += g.n; return; }
    if (g.s === 'outbreak') { node.dz.in += g.n; sim.tally('outbreak_arrivals', g.n, g.z); return; } // outbreak patients: beds found in admit()
    if (g.s === 'icu') node.icuGroups.push(g);
    if (g.extra) { node.extraMinor += g.extra; sim.tally('ed_from_no_gp', g.extra, g.z); }
    node.in[g.s] += g.n; if (g.s === 'admit') node.in.admitEd += g.n;
  },
  discharge(node, sim) { const D = sim.D, rng = sim.rng, g = node.general;
    node.board -= rng.binomial(node.board, 1 / g.los); // patients who spend their whole stay in A&E still go home
    // someone still waiting in A&E for a psychiatric bed after about v1_mh_wait_days is found a general hospital bed instead
    if (node.mhWait) { const gone = rng.binomial(node.mhWait, 1 / D.n('mh_wait_days')); node.mhWait -= gone; node.board += gone; if (gone) sim.tally('mh_to_general_bed', gone, node.zone); }
    // Layer 3: patients well enough to leave but waiting for a care home place or home care keep their bed.
    // They leave at a rate set by how short social care is (sim.care.mult, rules R15 and R24).
    const wait = D.n('care_delay_mean_days') * (sim.care ? sim.care.mult : 1), went = rng.binomial(node.delayed, 1 / wait); node.delayed -= went; g.occ -= went;
    const done = rng.binomial(Math.max(0, g.occ - node.delayed - node.dz.g), 1 / g.los), stuck = rng.binomial(done, Math.min(1, D.n('care_delay_share') * node.prof.wait)); g.occ -= done - stuck; node.delayed += stuck;
    // outbreak patients keep their own stays (bank: covid_*)
    const ob = sim.ob && sim.ob.kind ? C.outbreakCare(D, sim.ob.kind) : null;
    if (ob) { const og = rng.binomial(node.dz.g, 1 / ob.los), oi = rng.binomial(node.dz.i, 1 / ob.losIcu), ow = rng.binomial(node.dz.wait, 1 / ob.los); node.dz.g -= og; g.occ -= og; node.dz.i -= oi; node.icu.occ -= oi; node.dz.wait -= ow; } // those cared for in A&E recover too
    const icuOut = rng.binomial(node.icu.occ - node.dz.i, 1 / node.icu.los); node.icu.occ -= icuOut; C.bucketDischarge(node.maternity, rng); C.bucketDischarge(node.surgical, rng); },
  // A&E: patients waiting for a bed block spaces; whoever cannot be seen today waits for tomorrow.
  emergency(node, sim) {
    const D = sim.D, i = node.in, perSpace = D.n('ed_visits_per_space_max') / C.UNITS.daysPerYear, d = node.day = { boardStart: node.board, carried: node.carry };
    // this hospital admits more or fewer of its A&E patients than the NI average (its own rate, from the bank)
    if (node.prof.admit !== 1 && i.admitEd) { const want = i.admitEd * node.prof.admit, t = Math.floor(want) + (sim.rng.next() < want % 1 ? 1 : 0), shift = Math.max(-i.admitEd, Math.min(i.minor, t - i.admitEd));
      i.admit += shift; i.minor -= shift; }
    d.arrivals = i.minor + i.admit + i.icu; d.fullCap = Math.round(node.ed.spaces * perSpace); d.staffCap = Math.round(node.ed.staffed * perSpace);
    d.mhStart = node.mhWait; let cap = d.cap = Math.round(Math.max(0, node.ed.staffed - node.board - node.mhWait - node.dz.wait) * perSpace); // spaces held by patients waiting for a bed, general or psychiatric
    const take = n => { const t = Math.min(n, cap); cap -= t; return t; };
    // Urgent patients are never turned away: beyond the department's capacity they are cared for in corridors.
    const urgent = i.icu + i.admit; d.seenIcu = i.icu; d.seenAdmit = i.admit; d.corridor = Math.max(0, urgent - cap); cap = Math.max(0, cap - urgent);
    const fromCarry = take(node.carry); d.left = node.carry - fromCarry; // waited a day and still not seen: they leave
    d.seenMinor = take(i.minor) + fromCarry; node.carry = i.minor - (d.seenMinor - fromCarry);
    d.unseen = node.carry; d.att = urgent + d.seenMinor;
  },
  admit(node, sim) {
    const D = sim.D, i = node.in, d = node.day, g = node.general, rng = sim.rng;
    // intensive care first; those who cannot get an ICU bed go to a general bed, at higher risk
    const inIcu = C.bucketAdmit(node.icu, d.seenIcu), spillIcu = d.seenIcu - inIcu;
    const pIcu = C.icuRisk(D, node.vol.icu || 0), pOut = (function (p, or) { const o = p / (1 - p) * or; return o / (1 + o); })(D.n('icu_mortality'), D.n('icu_refused_or'));
    let dIcu = rng.binomial(inIcu, pIcu) + rng.binomial(spillIcu, pOut);
    sim.tally('cases_icu', d.seenIcu, node.zone); sim.tally('urgent_cases', d.seenIcu, node.zone);
    if (dIcu) { sim.tally('deaths_icu', dIcu, node.zone); sim.tally('urgent_deaths', dIcu, node.zone); sim.emit('death', { at: node.id, s: 'icu', n: dIcu, why: spillIcu ? 'some had no intensive care bed' : undefined }); }
    node.icuGroups.length = 0;
    // general beds, in order: patients already waiting in A&E, today's emergencies, ICU spill, maternity spill, planned stays
    const placed = C.bucketAdmit(g, node.board); node.board -= placed;
    const tookA = C.bucketAdmit(g, d.seenAdmit), tookI = C.bucketAdmit(g, spillIcu); node.board += (d.seenAdmit - tookA) + (spillIcu - tookI);
    const inMat = C.bucketAdmit(node.maternity, i.maternity), spillMat = i.maternity - inMat, matGen = C.bucketAdmit(g, spillMat), turned = spillMat - matGen;
    if (spillIcu) { sim.emit('spill', { at: node.id, from: 'icu', to: 'general', n: spillIcu }); sim.tally('spill_icu', spillIcu, node.zone); sim.first('icu_full', { at: node.id }); }
    if (matGen) sim.emit('spill', { at: node.id, from: 'maternity', to: 'general', n: matGen });
    if (turned) { sim.emit('overflow', { at: node.id, ward: 'maternity', n: turned, why: 'no maternity or general bed' }); sim.tally('maternity_turned_away', turned, node.zone); }
  },
  // Outbreak patients: intensive care for the share who need it (a general bed if none is free), a general bed for the rest;
  // with no bed at all they wait in A&E, holding a space, and try again tomorrow.
  outbreakBeds(node, sim) { const dz = node.dz; if (!dz.in && !dz.wait) return; const care = C.outbreakCare(sim.D, sim.ob.kind);
    const want = sim.rng.binomial(dz.in, care.icu), inIcu = C.bucketAdmit(node.icu, want); dz.i += inIcu; const rest = dz.in + dz.wait - inIcu, inG = C.bucketAdmit(node.general, rest); dz.g += inG; dz.wait = rest - inG; dz.in = 0;
    if (want > inIcu) sim.tally('outbreak_icu_refused', want - inIcu, node.zone); },
  // Patients with no bed here are moved to the nearest hospital in range that has one. Only if none has room do they wait in A&E.
  transfer(node, sim) {
    if (sim.ob && sim.ob.kind) this.outbreakBeds(node, sim);
    const d = node.day;
    // Escalation beds: a hospital with no free bed first opens extra spaces and runs over 100%, up to a ceiling.
    // Better than leaving patients in A&E, but it is "running hot": outcomes are worse and staff are stretched (see close).
    // ...and only while the running budget still has money for them this year (a bed-day at agency rates).
    const afford = sim.money ? Math.floor(Math.max(0, sim.money.left) * 1e6 / C.escalationBedDay(sim.D)) - Math.max(0, node.general.occ - Math.floor(node.general.staffed)) : Infinity;
    const room = Math.max(0, Math.floor(node.general.staffed * (1 + sim.D.n('escalation_max_share'))) - node.general.occ), up = Math.max(0, Math.min(node.board, room, afford));
    if (afford < Math.min(node.board, room)) sim.first('escalation_money_out', { at: node.id, left_m: +Math.max(0, sim.money.left).toFixed(1) });
    if (up > 0) { node.general.occ += up; node.board -= up; }
    const up2 = Math.max(0, Math.min(node.dz.wait, room - up, afford - up)); if (up2 > 0) { node.general.occ += up2; node.dz.g += up2; node.dz.wait -= up2; } // outbreak patients too
    for (const h of node.near) { if (node.board <= 0) break; const n = C.bucketAdmit(h.general, node.board); if (!n) continue;
      node.board -= n; sim.emit('transfer', { from: node.id, to: h.id, n }); sim.tally('transfers', n, node.zone); }
    // Bed managers even things out: once this hospital is past the point where waits start to climb (rule R13),
    // patients are moved to hospitals in range that are emptier, until the two are level.
    const g = node.general;
    for (const h of node.near) { if (C.bucketFill(g) <= sim.D.n('p12_occ0')) break; const hg = h.general;
      const n = Math.min(Math.floor(hg.staffed * sim.D.n('p12_occ0')) - hg.occ, g.occ - node.delayed - node.dz.g, Math.floor((g.occ * hg.staffed - hg.occ * g.staffed) / (g.staffed + hg.staffed))); if (n <= 0) continue; // patients waiting for care stay put
      g.occ -= n; hg.occ += n; sim.emit('transfer', { from: node.id, to: h.id, n }); sim.tally('transfers', n, node.zone); }
    d.newBoard = Math.max(0, node.board - d.boardStart);
    if (d.newBoard) { sim.emit('spill', { at: node.id, from: 'general', to: 'ed', n: d.newBoard }); sim.tally('spill_general', d.newBoard, node.zone); sim.first('beds_full', { at: node.id }); }
  },
  // Planned surgery (Layer 4). New planned work joins this hospital's waiting list. Each day the theatres do what they can:
  // emergency surgery first, then planned stays (each needs a bed: a ring-fenced surgical bed, or a general bed still free
  // after the emergencies), then day cases. When emergencies have taken the beds, planned stays are cancelled and the list grows.
  // A hospital with theatres and no A&E is a planned-surgery hub: its lists are not disrupted and it does more (rule R16).
  elective(node, sim) {
    const D = sim.D, L = node.list, d = node.day, sh = D.n('planned_surgical_share'); L.stay += node.in.planned; L.day += node.in.daycase; d.ops = [0, 0, 0];
    if (node.theatres <= 0) return;
    const evP = (sim.ev && sim.ev.planned[node.id] != null ? sim.ev.planned[node.id] : 1) * (sim.ob ? sim.ob.planned : 1), want = C.electiveCap(node, D) * evP, /* events (strike, cyber attack, storm) cut planned work */ cap = Math.floor(want) + (sim.rng.next() < want % 1 ? 1 : 0);
    const emerg = Math.min(cap, sim.rng.binomial((d.seenAdmit || 0) + (d.seenIcu || 0), D.n('emergency_surgery_share'))); let slots = cap - emerg;
    // today's list of planned stays: the theatre time left for overnight cases (the rest is for day cases), over the share of stays that need theatre
    const booked = Math.min(L.stay, Math.round(slots * (1 - D.n('day_case_share')) / sh)), beds = C.bucketFree(node.surgical) + C.bucketFree(node.general), go = Math.min(booked, beds), cancelled = booked - go;
    const inSurg = C.bucketAdmit(node.surgical, go); C.bucketAdmit(node.general, go - inSurg); L.stay -= go; slots = Math.max(0, slots - Math.round(booked * sh)); // a slot cancelled on the day is lost
    const day = Math.min(L.day, slots); L.day -= day; d.ops = [go, day, cancelled];
    if (cancelled && !(node.ed.spaces > 0)) sim.tally('planned_postponed_no_ae', cancelled, node.zone); // emergencies spilling into a hospital with no A&E of its own
    if (cancelled) { sim.tally('planned_postponed', cancelled, node.zone); sim.emit('postponed', { at: node.id, n: cancelled, why: 'no bed: emergencies have taken them' }); sim.first('ops_cancelled', { at: node.id, n: cancelled, general_fill: +C.bucketFill(node.general).toFixed(3) }); }
    sim.tally('planned_done', go, node.zone); sim.tally('daycase_done', day, node.zone); sim.tally('emergency_ops', emerg, node.zone);
  },
  close(node, sim) {
    const D = sim.D, i = node.in, d = node.day, perDay = 1 / C.UNITS.daysPerYear, has = node.ed.spaces > 0;
    const beds = node.general.staffed + (node.closedBeds || 0) + node.icu.staffed + node.maternity.staffed, fill = beds > 0 ? (node.general.occ + node.icu.occ + node.maternity.occ) / beds : 1, total = d.att + d.unseen; // whole-hospital occupancy, as rule R13 was fitted
    // Long waits (over 12 hours): rule R13 as the beds fill, or everyone visibly stuck today, whichever is more.
    const slow = has ? Math.round(C.longWaitShare(D, fill) * d.att) : 0, stuck = Math.max(d.newBoard, d.corridor) + d.unseen + Math.min(node.mhWait, i.mh + d.mhStart), long = Math.min(total, Math.max(slow, stuck));
    const admittedShare = d.att ? (d.seenAdmit + d.seenIcu) / d.att : 0, admittedLong = Math.min(d.seenAdmit + d.seenIcu, Math.max(Math.round(slow * admittedShare), d.newBoard, d.corridor));
    const waitDeaths = sim.rng.binomial(admittedLong, 1 / D.n('wait_nnh')); // rule R14
    if (waitDeaths) { sim.tally('deaths_wait', waitDeaths, node.zone); sim.emit('death', { at: node.id, why: 'long wait for a bed', n: waitDeaths }); }
    const p12 = total ? long / total : 0, R = D.rules.R20 || {}, lo = parseFloat(R.min_effect), hi = parseFloat(R.max_effect);
    // Rule R20: crowded A&E keeps ambulance crews waiting outside.
    node.lost = has ? Math.max(lo, Math.min(hi, D.n('handover_intercept') + D.n('handover_slope') * p12 * 100)) / 100 : 0;
    sim.tally('ed_seen', d.att, node.zone); sim.tally('ed_load', total, node.zone); sim.tally('ed_long', long, node.zone); sim.tally('ed_left', d.left, node.zone); const over = d.unseen + d.corridor;
    if (over > 0) { // A&E has overflowed: say why
      const perSpace = D.n('ed_visits_per_space_max') * perDay, blocked = Math.round(Math.min(d.boardStart, node.ed.staffed) * perSpace), unstaffed = d.fullCap - d.staffCap, gp = Math.round(node.extraMinor);
      // the cause is whichever took the most room: spaces blocked by patients waiting for a bed, spaces without staff,
      // people who came because they had no GP, or simply more arrivals than the whole department could ever see
      const mhBlocked = Math.round(Math.min(d.mhStart, node.ed.staffed) * perSpace);
      const parts = { beds: blocked, mh: mhBlocked, staff: unstaffed, gp: Math.min(gp, d.arrivals), demand: Math.max(0, d.arrivals - gp - d.fullCap) };
      const why = Object.keys(parts).reduce((a, k) => parts[k] > parts[a] ? k : a, 'beds'), none = parts[why] <= 0;
      const o = { at: node.id, ward: 'ed', n: over, why: none ? 'backlog' : why, arrivals: d.arrivals, waiting_from_yesterday: d.carried, can_see: d.cap, could_see_if_clear: d.fullCap, spaces: node.ed.spaces, staffed_spaces: Math.round(node.ed.staffed),
        blocked_by_bed_waits: Math.min(d.boardStart, node.ed.spaces), general_fill: +C.bucketFill(node.general).toFixed(3), general_beds: Math.floor(g_staffed(node)), beds_waiting_for_care: node.delayed, waiting_for_psychiatric_bed: d.mhStart, from_no_gp: gp };
      sim.emit('overflow', o); sim.first('ae_overflow', o); sim.tally('ed_overflow_days', 1, node.zone);
    }
    // Running hot: patients in escalation beds. Patients admitted today face a higher risk of death, rising to the published
    // +9% at the ceiling (Madsen 2014, on the 30-day mortality of patients admitted from A&E), and the extra patients are
    // nursed by agency cover at a premium (staff strain: each nurse carries more patients).
    const G = node.general, hotBeds = Math.max(0, G.occ - Math.floor(G.staffed + (node.closedBeds || 0))), /* a ward closed for an outbreak still holds its patients: not escalation */ hot = G.staffed > 0 ? Math.min(1, hotBeds / (G.staffed * D.n('escalation_max_share'))) : 0;
    d.hot = hotBeds; if (hotBeds > 0) { const dead = sim.rng.binomial(d.seenAdmit + d.seenIcu, D.n('admitted_mortality_30d') * D.n('hot_mortality_rise') * hot);
      if (dead) { sim.tally('deaths_running_hot', dead, node.zone); sim.emit('death', { at: node.id, why: 'admitted to a hospital running over 100%', n: dead }); }
      sim.tally('hot_bed_days', hotBeds, node.zone); sim.tally('hot_days', 1, node.zone); sim.first('running_hot', { at: node.id, escalation_beds: hotBeds, general_beds: Math.floor(G.staffed) }); }
    if (d.left) sim.emit('left', { at: node.id, n: d.left });
    // running cost (rule R10): A&E fixed cost plus a cost per visit, and a cost per staffed bed per day
    // an escalation bed-day costs a normal bed-day plus the agency premium on its nursing
    const hotCost = hotBeds * C.escalationBedDay(D); if (sim.money) sim.money.left -= hotCost / 1e6; sim.tally('cost_escalation_beds', hotCost / 1e6, node.zone);
    const cost = (has ? D.n('cost_ed_fixed') * perDay + D.n('cost_ed_visit') * d.att : 0) + D.n('cost_general_bed_day') * (node.general.staffed + node.maternity.staffed + node.surgical.staffed) + D.n('cost_icu_bed_day') * node.icu.staffed; sim.tally('cost_theatres', node.theatres * D.n('cost_theatre_year') * perDay, node.zone);
    sim.tally('cost_hospitals', cost / 1e6, node.zone);
    sim.emit('ward', { at: node.id, ed: [total, d.cap, node.board, over], g: [node.general.occ, Math.floor(node.general.staffed + (node.closedBeds || 0)), node.delayed], closed: node.closedBeds || 0, i: [node.icu.occ, Math.floor(node.icu.staffed)], m: [node.maternity.occ, Math.floor(node.maternity.staffed)], long, lost: +node.lost.toFixed(3), hot: d.hot, mh: node.mhWait, s: [node.surgical.occ, Math.floor(node.surgical.staffed)], list: [node.list.stay, node.list.day], ops: d.ops || [0, 0, 0], amb: node.amb ? [+node.amb.waiting.toFixed(1), Math.round(node.amb.handover_min)] : [0, 0] });
    node.in = { minor: 0, admit: 0, admitEd: 0, icu: 0, planned: 0, daycase: 0, maternity: 0, mh: 0 }; node.extraMinor = 0;
  }
});
const g_staffed = node => node.general.staffed;
// What a hospital includes, in words, so it is obvious to the player.
C.describeHospital = function (w) {
  const parts = []; if (w.ed) parts.push('A&E (' + w.ed + ' spaces)'); if (w.general) parts.push(w.general + ' general beds'); if (w.icu) parts.push(w.icu + ' intensive care beds'); if (w.maternity) parts.push(w.maternity + ' maternity beds'); if (w.theatres) parts.push(w.theatres + ' operating theatres'); if (w.surgical) parts.push(w.surgical + ' planned-surgery beds (kept free of emergencies)');
  const kind = w.ed && w.icu ? 'Major emergency hospital' : w.ed ? 'Local hospital with A&E' : w.theatres ? 'Planned-surgery hub (no A&E)' : w.general || w.icu || w.maternity ? 'Hospital without A&E' : 'Empty site';
  return { kind, parts, takes_complex: !!(w.ed && w.icu) }; // (today's real hospitals may take fewer: C.takesComplex)
};
})(typeof module !== 'undefined' ? require('../ns') : window.CatchmentV1);

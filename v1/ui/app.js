// Placeholder interface: plan a system on a plain NI outline, press play, then replay the event log.
// The replay and the report read only the engine's log (res.events) and its summary; nothing here changes the model.
(function () {
'use strict';
const C = window.CatchmentV1, E = window.CATCHMENT_V1_EMBED, D = C.loadData(E.figures, E.map, E.rules); D.par = E.par; D.templates = E.templates;
const $ = id => document.getElementById(id), svg = $('map'), NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || svg).appendChild(e); return e; };
const fmt = n => Math.round(n).toLocaleString('en-GB'), money = m => '£' + fmt(m) + 'm';
const STEP = { ed: 5, general: 25, icu: 2, maternity: 4, surgical: 10, theatres: 1 }, WARD = { ed: 'A&E spaces', general: 'General beds', icu: 'Intensive care beds', maternity: 'Maternity beds', theatres: 'Operating theatres', surgical: 'Planned-surgery beds (kept free of emergencies)' };
const EMPTY = () => ({ ed: 0, general: 0, icu: 0, maternity: 0, surgical: 0, theatres: 0 });
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const state = { hospitals: {}, stations: {}, real: {}, tab: 'hospitals', sel: null, moving: false, seed: 1, mode: 'plan', run: null, day: 0, playing: false, speed: 30 };
window.catchmentState = state; // for the checks
const X = window.CatchmentV1UI = { state, tabs: [['hospitals', 'Hospitals'], ['ambulances', 'Ambulances']], panels: {}, specExtra: [], loadExtra: [], headerExtra: [] };

// ---- map projection (plain equirectangular fit)
const pts = E.map.outline, lon0 = Math.min(...pts.map(p => p[0])), lon1 = Math.max(...pts.map(p => p[0])), lat0 = Math.min(...pts.map(p => p[1])), lat1 = Math.max(...pts.map(p => p[1]));
const kx = Math.cos((lat0 + lat1) / 2 * Math.PI / 180), W = 1000, sc = (W - 60) / ((lon1 - lon0) * kx), Hh = (lat1 - lat0) * sc + 60;
const px = (lon, lat) => [30 + (lon - lon0) * kx * sc, 30 + (lat1 - lat) * sc];
svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Math.round(Hh));
const path = ps => 'M' + ps.map(p => px(p[0], p[1]).map(v => v.toFixed(1)).join(',')).join('L') + 'Z';
el('path', { d: path(pts), fill: 'var(--land)', stroke: 'var(--ink)', 'stroke-width': 1.2 });
E.map.lakes.forEach(l => el('path', { d: path(l), fill: 'var(--water)', stroke: 'none' }));
E.map.roads.forEach(r => el('path', { d: path(r).slice(0, -1), fill: 'none', stroke: 'var(--line)', 'stroke-width': 1 }));
const gZones = el('g', {}), gSites = el('g', {}), gOver = el('g', {});
const tags = {}; C.siteTags(D).forEach(t => { tags[t.id] = t; });
const zoneEls = {}, siteEls = {};
E.map.zones.forEach(z => { const p = px(z.lon, z.lat); const c = zoneEls[z.id] = el('circle', { cx: p[0], cy: p[1], r: Math.max(3, Math.sqrt(z.pop) / 22), class: 'zone' }, gZones);
  c.addEventListener('click', () => { if (state.mode === 'plan' && state.tab !== 'hospitals') { state.sel = z.id; draw(); } }); el('title', {}, c).textContent = z.name + ': ' + fmt(z.pop) + ' people'; });
E.map.sites.forEach(s => { const p = px(s.lon, s.lat); const r = siteEls[s.id] = el('rect', { x: p[0] - 8, y: p[1] - 8, width: 16, height: 16, class: 'site', 'data-site': s.id }, gSites);
  el('title', {}, r).textContent = s.name; r.addEventListener('pointerdown', ev => siteDown(s.id, ev)); });

// ---- the design, as a system file the engine can run
X.spec = function () {
  const nodes = [];
  // a hospital loaded from NI today keeps the real hospital it stands for (its admission rate, stay and planned work), even if moved
  Object.keys(state.hospitals).forEach(site => nodes.push(Object.assign({ type: 'hospital', site, wards: Object.assign({}, state.hospitals[site]) }, state.real[site] || {})));
  Object.keys(state.stations).forEach(zone => { if (state.stations[zone] > 0) nodes.push({ type: 'ambulance_station', zone, vehicles: state.stations[zone] }); });
  const spec = { name: 'My system', seed: state.seed, nodes }; X.specExtra.forEach(f => f(spec)); return spec;
};
X.load = function (spec) { state.hospitals = {}; state.stations = {}; state.real = {};
  spec.nodes.forEach(n => { if (n.type === 'hospital') { state.hospitals[n.site] = Object.assign(EMPTY(), n.wards); if (n.real) state.real[n.site] = { real: n.real, feeds: n.feeds }; } if (n.type === 'ambulance_station') state.stations[n.zone] = n.vehicles; });
  X.loadExtra.forEach(f => f(spec)); state.sel = null; draw(); };
const budget = C.budget(D).build, spent = () => C.capital(X.spec(), D).total;
// Spending can never pass the budget: a change that would is refused and the reason shown.
X.tryChange = function (apply, undo) { apply(); const over = spent() > budget + 1e-6 || (X.overBudget && X.overBudget()); if (over) { undo(); X.say(typeof over === 'string' ? over : 'That would take the build cost over the budget of ' + money(budget) + '.'); } else X.say(''); draw(); };
X.say = t => { state.msg = t; const m = $('msg'); if (m) m.textContent = t; };

// ---- moving a hospital before play: drag it to another site, or use the Move button and tap a site
let drag = null;
function siteDown(id, ev) {
  if (state.mode !== 'plan') { state.sel = id; draw(); return; }
  if (state.moving && state.sel && state.hospitals[state.sel] && !state.hospitals[id]) { moveHospital(state.sel, id); return; }
  state.tab = 'hospitals'; state.sel = id; state.moving = false; if (state.hospitals[id]) drag = { from: id, moved: false }; draw();
}
function moveHospital(from, to) { const w = state.hospitals[from], r = state.real[from]; X.tryChange(() => { delete state.hospitals[from]; delete state.real[from]; state.hospitals[to] = w; if (r) state.real[to] = r; state.sel = to; state.moving = false; }, () => { delete state.hospitals[to]; delete state.real[to]; state.hospitals[from] = w; if (r) state.real[from] = r; state.sel = from; }); }
svg.addEventListener('pointermove', ev => { if (!drag) return; drag.moved = true; const pt = svgPoint(ev); let g = $('ghost'); if (!g) g = el('rect', { id: 'ghost', width: 16, height: 16, fill: 'var(--built)', opacity: .5, 'pointer-events': 'none' }, gOver); g.setAttribute('x', pt.x - 8); g.setAttribute('y', pt.y - 8); });
window.addEventListener('pointerup', ev => { if (!drag) return; const d = drag; drag = null; const g = $('ghost'); if (g) g.remove(); if (!d.moved) return;
  const pt = svgPoint(ev); let best = null, bd = 30; E.map.sites.forEach(s => { const p = px(s.lon, s.lat), dd = Math.hypot(p[0] - pt.x, p[1] - pt.y); if (dd < bd) { bd = dd; best = s.id; } });
  if (best && best !== d.from) { if (state.hospitals[best]) X.say('There is already a hospital on that site.'); else moveHospital(d.from, best); } else if (!best) X.say('Hospitals can only go on the marked sites.'); });
function svgPoint(ev) { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }

// ---- side panels
const row = (label, value, onMinus, onPlus, onSet) => { const d = document.createElement('div'); d.className = 'row'; d.innerHTML = '<span>' + label + '</span><span><button class="small" aria-label="fewer">−</button> <input type="number" min="0" value="' + value + '"> <button class="small" aria-label="more">+</button></span>';
  const b = d.querySelectorAll('button'); b[0].onclick = onMinus; b[1].onclick = onPlus; d.querySelector('input').onchange = e => onSet(Math.max(0, Math.round(+e.target.value || 0))); return d; };
X.row = row;
let volumes = {};
function preview() { volumes = {}; try { const errs = C.validate(X.spec(), D); if (Object.keys(state.hospitals).length) C.simulate(X.spec(), D, { days: 1, keep: e => { if (e.t === 'volume') volumes[e.at] = e; return false; } }); } catch (e) { /* an unfinished design has no volumes yet */ } }
X.panels.hospitals = function (box) {
  const id = state.sel, t = tags[id];
  if (!t) { box.innerHTML = '<h2>Hospitals</h2><p>Tap a square on the map: those are the ' + E.map.sites.length + ' sites where a hospital may be built. Tap <b>Load NI today</b> to start from the real network.</p><p class="soft">Complex cases (stroke, heart attack, major trauma) go to the nearest hospital that has both A&E and intensive care. Their outcomes are worse at hospitals that see few of them a year: Northern Ireland has more small hospitals than its population can keep busy (Bengoa review, 2016).</p><p class="soft">Planned surgery needs theatres, and a stay needs a bed. Emergencies take general beds first, so planned stays are cancelled when wards are full and the waiting list grows. Planned-surgery beds are kept free of emergencies; a hospital with theatres and no A&E is a hub and gets more done.</p>'; return; }
  const w = state.hospitals[id], d = C.describeHospital(w || {});
  box.innerHTML = '<h2>' + t.name + '</h2><p class="soft">' + fmt(t.pop_nearby) + ' people within ' + t.reach_min + ' minutes · ' + t.land + ' · ' + t.road + ' · ' + fmt(t.staff_pool) + ' working-age people in reach</p>';
  if (!w) { const b = document.createElement('button'); b.className = 'main'; b.textContent = 'Build a hospital here'; b.onclick = () => X.tryChange(() => { state.hospitals[id] = EMPTY(); }, () => { delete state.hospitals[id]; }); box.appendChild(b); return; }
  const p = document.createElement('p'); p.id = 'includes'; p.innerHTML = '<b>' + d.kind + '.</b> ' + (d.parts.length ? 'Includes ' + d.parts.join(', ') + '.' : 'Nothing built yet.') + (w.ed && !w.icu ? ' Complex cases bypass it for a hospital with intensive care.' : '') + (function () { const r = state.real[id], t = r && w.ed && w.icu ? C.takesComplex(D, r, w) : null; if (!t) return ''; const no = Object.keys(t).filter(k => !t[k]).map(k => ({ stroke: 'strokes', stemi: 'heart attacks', trauma: 'major trauma' })[k]); return no.length ? ' Like the real hospital here, it does not take ' + no.join(' or ') + '.' : ''; })(); box.appendChild(p);
  Object.keys(WARD).forEach(k => { const set = v => { const old = w[k]; X.tryChange(() => { w[k] = v; }, () => { w[k] = old; }); }; box.appendChild(row(WARD[k], w[k], () => set(Math.max(0, w[k] - STEP[k])), () => set(w[k] + STEP[k]), set)); });
  const cost = C.capital({ nodes: [{ type: 'hospital', site: id, wards: w }] }, D).total, v = volumes[id];
  const info = document.createElement('p'); info.innerHTML = 'Cost to build: <b>' + money(cost) + '</b>' + (v ? '<br>Expected cases a year: stroke ' + fmt(v.stroke) + ' (safe volume ' + D.n('stroke_min_volume') + '), heart attack ' + fmt(v.stemi) + ' (' + D.n('stemi_min_volume') + '), major trauma ' + fmt(v.trauma) + ' (' + D.n('trauma_volume') + '), intensive care ' + fmt(v.icu) + ' (' + D.n('icu_volume_high') + ')' : ''); box.appendChild(info);
  const mv = document.createElement('button'); mv.textContent = state.moving ? 'Now tap an empty site…' : 'Move to another site'; mv.className = state.moving ? 'on' : ''; mv.onclick = () => { state.moving = !state.moving; draw(); }; box.appendChild(mv);
  const rm = document.createElement('button'); rm.textContent = 'Remove (full refund)'; rm.style.marginLeft = '6px'; rm.onclick = () => { delete state.hospitals[id]; delete state.real[id]; draw(); }; box.appendChild(rm);
};
X.panels.ambulances = function (box) {
  const z = E.map.zones.find(q => q.id === state.sel), total = Object.values(state.stations).reduce((a, b) => a + b, 0);
  box.innerHTML = '<h2>Ambulances</h2><p>' + total + ' ambulances crewed round the clock at ' + Object.values(state.stations).filter(v => v > 0).length + ' stations. A station costs ' + money(D.n('cap_ambulance_station')) + ' to build and each ambulance £' + Math.round(D.n('cap_ambulance') * 1000) + 'k, then ' + money(D.n('cost_ambulance_year')) + ' a year to run.</p>';
  if (!z) { box.insertAdjacentHTML('beforeend', '<p class="soft">Tap a circle on the map to put a station in that area. Response time drives survival for the most urgent calls, and crews stuck outside a full A&E cannot answer the next one.</p>'); return; }
  const v = state.stations[z.id] || 0, set = n => X.tryChange(() => { state.stations[z.id] = n; }, () => { state.stations[z.id] = v; });
  box.insertAdjacentHTML('beforeend', '<p><b>' + z.name + '</b> · ' + fmt(z.pop) + ' people</p>'); box.appendChild(row('Ambulances based here', v, () => set(Math.max(0, v - 1)), () => set(v + 1), set));
};

// ---- drawing
function draw() {
  const plan = state.mode === 'plan'; if (plan) preview();
  const s = spent(); $('budget').textContent = 'Build budget: ' + money(s) + ' of ' + money(budget) + ' spent'; $('budget').className = s > budget ? 'over' : '';
  X.headerExtra.forEach(f => f());
  E.map.sites.forEach(st => { const e = siteEls[st.id], w = state.hospitals[st.id], size = w ? 10 + Math.sqrt(w.general + w.icu + w.maternity + w.ed) * 0.9 : 12, p = px(st.lon, st.lat);
    e.setAttribute('x', p[0] - size / 2); e.setAttribute('y', p[1] - size / 2); e.setAttribute('width', size); e.setAttribute('height', size);
    e.setAttribute('class', 'site' + (w ? ' built' : '') + (state.sel === st.id ? ' sel' : '')); e.style.display = plan || w ? '' : 'none'; });
  Object.keys(zoneEls).forEach(z => zoneEls[z].setAttribute('class', 'zone' + (state.sel === z ? ' sel' : '')));
  gOver.innerHTML = '';
  Object.keys(state.stations).forEach(z => { if (!state.stations[z]) return; const q = E.map.zones.find(k => k.id === z), p = px(q.lon, q.lat), r = 4 + Math.sqrt(state.stations[z]) * 1.5; el('path', { d: 'M' + p[0] + ',' + (p[1] - r) + 'l' + r + ',' + r * 1.6 + 'h' + (-2 * r) + 'z', class: 'station' }, gOver); });
  if (X.drawExtra) X.drawExtra(gOver, px, el);
  if (!plan) drawDay();
  const box = $('panel'); box.innerHTML = '';
  if (plan) { const tabs = document.createElement('div'); tabs.className = 'tabs'; X.tabs.forEach(t => { const b = document.createElement('button'); b.textContent = t[1]; b.className = 'small' + (state.tab === t[0] ? ' on' : ''); b.onclick = () => { state.tab = t[0]; state.sel = null; state.moving = false; draw(); }; tabs.appendChild(b); }); box.appendChild(tabs);
    const inner = document.createElement('div'); box.appendChild(inner); X.panels[state.tab](inner); const m = document.createElement('p'); m.id = 'msg'; m.className = 'msg'; m.textContent = state.msg || ''; box.appendChild(m); }
  else replayPanel(box);
  $('replay').hidden = plan; $('btnPlay').textContent = plan ? 'Play 10 years' : 'Back to planning'; $('btnToday').disabled = $('btnClear').disabled = !plan;
}

// ---- replay: everything below reads the log
const dateOf = d => { const y = Math.floor(d / 365), doy = d % 365, m = Math.min(11, Math.floor(doy / 30.42)); return (Math.floor(doy - m * 30.42) + 1) + ' ' + MONTHS[m] + ', year ' + (y + 1); };
X.dateOf = dateOf;
function indexLog(res) { const R = { days: res.summary.years * 365, ward: [], over: [], amb: [], gp: [], list: [], mh: [], ob: [], events: {}, staff: [], firsts: [], meta: null };
  for (let d = 0; d < R.days; d++) { R.ward.push({}); R.over.push({}); }
  res.events.forEach(e => { if (e.t === 'ward') R.ward[e.d][e.at] = e; else if (e.t === 'overflow' && e.ward === 'ed') R.over[e.d][e.at] = e; else if (e.t === 'amb') R.amb[e.d] = e; else if (e.t === 'gp') R.gp[e.d] = e; else if (e.t === 'list') R.list[e.d] = e; else if (e.t === 'event') { (R.events[e.d] = R.events[e.d] || []).push(e); } else if (e.t === 'mh') R.mh[e.d] = e; else if (e.t === 'outbreak') R.ob[e.d] = e; else if (e.t === 'staff') R.staff.push(e); else if (e.t === 'first') R.firsts.push(e); else if (e.t === 'meta') R.meta = e; });
  return R; }
const FIRST_TEXT = { outbreak_patients: 'The outbreak\'s first patients reached hospital', escalation_money_out: 'The money for escalation beds ran out for the year', ae_overflow: 'A&E first overflowed', beds_full: 'First patients left waiting in A&E for a bed', icu_full: 'Intensive care first full', crews_waiting: 'Ambulance crews first kept waiting outside a full A&E', mh_waiting: 'First person in a mental health crisis left waiting in A&E for a psychiatric bed', ops_cancelled: 'First planned operations cancelled because emergencies had the beds', care_short: 'First people assessed as needing care went without', running_hot: 'First hospital ran hot (over 100%, on escalation beds)', gp_swamped: 'GP practices first could not see everyone', staff_short: 'First ward short of staff' };
X.FIRST_TEXT = FIRST_TEXT;
function play() {
  const spec = X.spec(), errs = C.validate(spec, D); if (errs.length) { X.say(errs.join(' ')); return; }
  $('btnPlay').textContent = 'Running 10 years…'; $('btnPlay').disabled = true;
  setTimeout(() => { const res = C.play(spec, D, { keep: e => e.t !== 'grp' }); $('btnPlay').disabled = false;
    state.run = { res, log: indexLog(res) }; state.mode = 'replay'; state.sel = null; state.playing = true; state.seenFirst = false;
    const f = res.summary.firsts.ae_overflow; state.day = 0; $('scrub').max = state.run.log.days - 1;
    $('ticks').innerHTML = ''; state.run.log.firsts.forEach(e => { const i = document.createElement('i'); i.style.left = (e.d / state.run.log.days * 100) + '%'; i.title = (FIRST_TEXT[e.what] || e.what) + ': ' + dateOf(e.d); $('ticks').appendChild(i); });
    $('btnJump').disabled = !f; draw(); tick(); }, 30);
}
let timer = null;
function tick() { clearTimeout(timer); if (state.mode !== 'replay' || !state.playing) return;
  const f = state.run.res.summary.firsts.ae_overflow, next = Math.min(state.run.log.days - 1, state.day + Math.max(1, Math.round(state.speed / 20)));
  // slow down and stop at the key moment: the first A&E overflow
  if (f && !state.seenFirst && next >= f.d) { state.day = f.d; state.seenFirst = true; state.playing = false; state.sel = f.at; showBanner(f); draw(); return; }
  // key moments (an event starting, or something happening for the first time): flash a line and slow down for a while
  const L = state.run.log; for (let d = state.day + 1; d <= next; d++) { const evs = (L.events[d] || []).filter(e => e.name !== 'norovirus' || !state.seenNoro), fs = L.firsts.filter(f => f.d === d && f.what !== 'ae_overflow');
    if (evs.length || fs.length) { if (evs.some(e => e.name === 'norovirus')) state.seenNoro = true; flash(evs.length ? evs[0].label + (evs[0].at ? ' at ' + siteName(evs[0].at) : evs[0].trust ? ' (' + evs[0].trust.replace('_', ' ') + ' trust)' : '') + ': ' + evs[0].text : (FIRST_TEXT[fs[0].what] || fs[0].what) + (fs[0].at ? ' at ' + siteName(fs[0].at) : '') + '.'); state.slowUntil = d + 20; state.day = d; draw(); timer = setTimeout(tick, 600); return; } }
  state.day = next; if (next >= state.run.log.days - 1) { state.playing = false; state.report = true; } draw(); timer = setTimeout(tick, state.day < (state.slowUntil || 0) ? 160 : 50); }
function flash(text) { const f = $('flash'); if (!f) return; f.textContent = text; f.hidden = false; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); clearTimeout(flash.t); flash.t = setTimeout(() => { f.hidden = true; }, 3200); }
X.flash = flash;
function showBanner(f) { const b = $('banner'); b.hidden = false; b.innerHTML = '<b>A&E first overflowed on ' + dateOf(f.d) + ' at ' + siteName(f.at) + '.</b> ' + C.whyText(f) + ' <button class="small" id="bannerOk">Carry on</button>'; $('bannerOk').onclick = () => { b.hidden = true; state.playing = true; tick(); }; }
const siteName = id => (E.map.sites.find(s => s.id === id) || { name: id }).name;
function drawDay() { const L = state.run.log, d = state.day, slow = D.n('p12_occ0');
  $('scrub').value = d; const a = L.amb[d] || {}; let long = 0, load = 0;
  let held = 0, amb = 0, hot = 0; Object.keys(state.hospitals).forEach(id => { const w = L.ward[d][id], e = siteEls[id]; if (!w) return; const fill = w.g[1] ? w.g[0] / w.g[1] : 0; long += w.long; load += w.ed[0]; held += w.g[2] || 0;
    // wards glow amber as they fill, red when patients are waiting in A&E for a bed or A&E has overflowed
    // running hot (over 100%, on escalation beds) is its own state: dark with a broken outline
    e.setAttribute('class', 'site built' + (w.hot > 0 ? ' hot' : w.ed[2] > 0 || w.ed[3] > 0 || fill >= 1 ? ' red' : fill >= slow ? ' amber' : '') + (state.sel === id ? ' sel' : '')); amb += (w.amb || [0])[0]; if (w.hot > 0) hot++;
    const st = E.map.sites.find(s => s.id === id), p = px(st.lon, st.lat), q = w.ed[3] + w.ed[2];
    if (q > 0) el('rect', { x: p[0] + 12, y: p[1] - Math.min(60, q / 4), width: 5, height: Math.min(60, q / 4), class: 'queue' }, gOver);
    // ambulances held outside A&E: one small van per crew waiting, queued to the left of the hospital
    const vans = Math.min(8, Math.round((w.amb || [0])[0])); for (let k = 0; k < vans; k++) el('rect', { x: p[0] - 16 - k * 8, y: p[1] + 4, width: 6, height: 4, rx: 1, class: 'van' }, gOver); });
  $('status').textContent = dateOf(d) + ' · ' + (load ? Math.round(long / load * 100) : 0) + '% of A&E patients waiting over 12 hours · ambulances: Category 1 ' + (a.resp1 || '–') + ' min, Category 2 ' + (a.resp2 || '–') + ' min · ' + fmt(amb) + ' ambulances queuing outside A&E (' + fmt(a.lost_hours || 0) + ' crew hours lost today) · ' + (hot ? hot + ' hospital' + (hot > 1 ? 's' : '') + ' running hot (over 100%) · ' : '') + fmt(held) + ' beds held by patients waiting for care' + ((L.ob[d] || {}).in_hospital ? ' · ' + fmt(L.ob[d].in_hospital) + ' outbreak patients in hospital' + (L.ob[d].waiting_for_bed ? ', ' + fmt(L.ob[d].waiting_for_bed) + ' of them waiting in A&E for a bed' : '') : '') + ((L.mh[d] || {}).waiting_in_ae ? ' · ' + L.mh[d].waiting_in_ae + ' people in a mental health crisis waiting in A&E for a psychiatric bed' : '') + (L.list[d] ? ' · ' + fmt(L.list[d].n) + ' on the planned-surgery waiting list' + (L.list[d].cancelled_for_beds ? ' (' + L.list[d].cancelled_for_beds + ' operations cancelled today for lack of a bed)' : '') : '') + ((L.gp[d] || {}).unmet ? ' · ' + fmt(L.gp[d].unmet) + ' people could not see a GP, ' + fmt(L.gp[d].to_ae) + ' went to A&E instead' : '');
  $('btnPause').textContent = state.playing ? 'Pause' : 'Play';
}
// The waiting times grade is made of three waits. Tapping the grade shows each part, its weight and how it compares with NI today.
function partsHtml(g) { if (!g.parts) return ''; const P = g.parts, pc = v => (v * 100).toFixed(1) + '%', line = (name, p, show) => '<tr><td>' + name + '</td><td>' + show(p.you) + '</td><td>' + show(p.ni_today) + '</td><td>x' + p.ratio.toFixed(2) + '</td><td>' + Math.round(p.weight * 100) + '%</td></tr>';
  return '<div id="waitsParts"' + (state.showParts ? '' : ' hidden') + '><table><tr><th>Waiting times is three waits</th><th>You</th><th>NI today</th><th>Ratio</th><th>Weight</th></tr>' + line('A&E patients over 12 hours', P.ae_over_12_hours, pc) + line('Planned-surgery waiting list (average size)', P.planned_list, fmt) + line('Days a year waited in A&E for a psychiatric bed', P.psychiatric_bed_waits, fmt)
    + '</table><p class="soft">Weighted ratio x' + g.ratio.toFixed(2) + ' gives grade ' + g.grade + '. The weights are assumptions (grade D in the data bank), not evidence: the A&E wait and the planned list count equally.</p></div>'; }
function replayPanel(box) { const R = state.run, s = R.res.summary, sc = R.res.score, f = s.firsts.ae_overflow;
  if (state.report || !state.sel) { box.innerHTML = '<h2>Report: ' + sc.rank + '</h2>' + (R.res.card ? '<p id="cardLine">' + R.res.card.line + '</p>' : '') + '<table><tr><th></th><th>Grade</th><th>You</th><th>NI today</th></tr>' + Object.keys(sc.grades).map(k => { const g = sc.grades[k], sh = v => k === 'waits' ? (v * 100).toFixed(1) + '%' : k === 'cost' ? '£' + fmt(v) : k === 'fairness' ? v.toFixed(2) : fmt(v); return '<tr><td>' + g.label + '<br><span class="soft">' + g.unit + '</span></td><td class="grade" id="grade_' + k + '">' + g.grade + '</td><td>' + sh(g.you) + '</td><td>' + sh(g.ni_today) + '</td></tr>'; }).join('') + '</table>' + partsHtml(sc.grades.waits)
      + '<p id="firstOverflow">' + (f ? '<b>A&E first overflowed on ' + dateOf(f.d) + ' at ' + siteName(f.at) + '.</b> ' + C.whyText(f) : 'A&E never overflowed.') + '</p>'
      + (R.res.card ? '<p id="legacyLine"><b>' + R.res.card.legacy.replace(/^Legacy: /, 'Legacy: </b>') + '</p>' : '')
      + (X.reportExtra ? X.reportExtra(R) : '') + '<p class="soft">Key moments: ' + (R.log.firsts.map(e => (FIRST_TEXT[e.what] || e.what) + ' (' + dateOf(e.d) + (e.at ? ', ' + siteName(e.at) : '') + ')').join('; ') || 'none') + '.</p><p class="soft">Tap a hospital to see its day. Tap the waiting times grade to see its three parts. Grades compare your system with Northern Ireland\'s real network run through the same 10 years.</p>';
    const gw = $('grade_waits'); if (gw) { gw.style.cursor = 'pointer'; gw.title = 'Tap to see the three waits'; gw.onclick = () => { state.showParts = !state.showParts; $('waitsParts').hidden = !state.showParts; }; } return; }
  const w = R.log.ward[state.day][state.sel], o = R.log.over[state.day][state.sel]; if (!w) { box.innerHTML = '<p>Tap a hospital.</p>'; return; }
  box.innerHTML = '<h2>' + siteName(state.sel) + '</h2><p class="soft">' + dateOf(state.day) + '</p><table>'
    + '<tr><td>A&E</td><td>' + w.ed[0] + ' patients, room to see ' + w.ed[1] + (w.ed[3] ? '<br><b>' + w.ed[3] + ' more than it could see</b>' : '') + (w.ed[2] ? '<br>' + w.ed[2] + ' waiting in A&E for a bed' : '') + '</td></tr>'
    + '<tr><td>General beds</td><td>' + w.g[0] + ' of ' + w.g[1] + ' full' + (w.hot ? '<br><b id="hotLine">Running hot: ' + w.hot + ' patients in escalation beds (' + Math.round(w.g[0] / w.g[1] * 100) + '%).</b> Patients admitted today face a higher risk, and nurses each carry more patients, covered by agency staff at a premium' : '') + (w.g[2] ? '<br>' + w.g[2] + ' held by patients waiting for a care home place or home care' : '') + '</td></tr><tr><td>Intensive care</td><td>' + w.i[0] + ' of ' + w.i[1] + '</td></tr>' + (w.list && (w.list[0] + w.list[1] > 0 || w.s[1] > 0) ? '<tr><td>Planned surgery</td><td id="plannedLine">' + w.ops[0] + ' stays and ' + w.ops[1] + ' day cases done today' + (w.ops[2] ? '<br><b>' + w.ops[2] + ' cancelled: emergencies had the beds</b>' : '') + '<br>' + fmt(w.list[0] + w.list[1]) + ' waiting here' + (w.s[1] ? '<br>Planned-surgery beds: ' + w.s[0] + ' of ' + w.s[1] : '') + '</td></tr>' : '') + '<tr><td>Maternity</td><td>' + w.m[0] + ' of ' + w.m[1] + '</td></tr>'
    + '<tr><td>Over 12 hours</td><td>' + w.long + ' patients</td></tr>' + (w.mh ? '<tr><td>Mental health</td><td id="mhLine">' + w.mh + ' people in crisis waiting here for a psychiatric bed</td></tr>' : '') + '<tr><td>Ambulances outside</td><td>' + (w.amb ? w.amb[0] + ' waiting on average today; a handover takes about ' + w.amb[1] + ' minutes' : '–') + '</td></tr></table>' + (o ? '<p><b>Why A&E overflowed today.</b> ' + C.whyText(o) + '</p>' : '');
  const b = document.createElement('button'); b.textContent = 'Show report'; b.onclick = () => { state.sel = null; state.report = true; draw(); }; box.appendChild(b);
}
$('btnPlay').onclick = () => { if (state.mode === 'plan') play(); else { state.mode = 'plan'; state.playing = false; state.report = false; $('banner').hidden = true; state.sel = null; draw(); } };
$('btnToday').onclick = () => X.load(E.par); $('btnClear').onclick = () => X.load({ nodes: [] });
$('btnPause').onclick = () => { state.playing = !state.playing; $('banner').hidden = true; if (state.day >= state.run.log.days - 1) state.day = 0; draw(); tick(); };
$('btnJump').onclick = () => { const f = state.run.res.summary.firsts.ae_overflow; if (!f) return; state.day = f.d; state.playing = false; state.seenFirst = true; state.sel = f.at; state.report = false; showBanner(f); draw(); };
$('scrub').oninput = e => { state.day = +e.target.value; state.playing = false; state.report = false; draw(); };
$('speed').onchange = e => { state.speed = +e.target.value; };
X.draw = draw; X.play = play; X.D = D; X.E = E; X.fmt = fmt; X.money = money;
window.addEventListener('load', () => { draw(); });
})();

// The build tools on the map (Run 2, 6 Dec 2026). The planning tabs are tools: Hospital, Ambulance, GP, Care, Mental health, Staff.
// With a tool on, the map shows where it can go and a tap acts there; the sheet only confirms and gives the detail.
//  - Ambulance and GP: tap an area to add one, press and hold to take one away.
//  - every ambulance station carries its count in plan mode, and with the Ambulance tool on a faint ring shows how far a
//    crew gets in the response standard (bank row v1_amb_reach_min), by the engine's own straight-line travel times.
//  - a selected hospital: drag up or down on it to add or remove general beds, a step at a time.
//  - everything changed since the last run (or since the board was loaded) carries a small marker: "+40 beds", "+2 ambulances".
// Display only: nothing here changes what a design costs or does. No figure of its own; sizes on screen are in pixels.
(function () {
'use strict';
const C = window.CatchmentV1, X = window.CatchmentV1UI, I = window.CatchmentIcons, D = X.D, E = X.E, state = X.state, fmt = X.fmt, $ = id => document.getElementById(id);
const ORDER = ['hospitals', 'ambulances', 'gps', 'care', 'mental', 'staff'], NAMES = { hospitals: 'Hospital', ambulances: 'Ambulance', gps: 'GP', care: 'Care', mental: 'Mental health', staff: 'Staff' };
X.tabs.sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0])); X.tabs.forEach(t => { if (NAMES[t[0]]) t[1] = NAMES[t[0]]; });
const LONG_MS = 520, MOVE_PX = 8, BED_PX = 9; // a long press; how far a finger may wander and still be a tap; screen pixels of drag for one step of beds
const plan = () => state.mode === 'plan' && state.game !== 'menu' && !X.planPanel, clone = o => JSON.parse(JSON.stringify(o || {}));
const dragged = () => (X.view && X.view.dragged && X.view.dragged()) || (X.board && X.board.active && X.board.dragged && X.board.dragged());
const zoneOf = id => E.map.zones.find(z => z.id === id), plural = (n, one, many) => fmt(Math.abs(n)) + ' ' + (Math.abs(Math.round(n)) === 1 ? one : many);

// ---- Ambulance and GP tools: tap an area to add one, press and hold to take one away
const TOOL = { ambulances: { get: z => state.stations[z] || 0, set: (z, v) => { state.stations[z] = v; }, one: 'ambulance', many: 'ambulances' },
  gps: { get: z => (state.gps || {})[z] || 0, set: (z, v) => { state.gps[z] = v; }, one: 'GP', many: 'GPs' } };
const tool = () => plan() ? TOOL[state.tab] : null;
function change(zone, dir) { const T = tool(); if (!T) return; const was = T.get(zone), now = Math.max(0, Math.round(was) + dir); if (now === was) { X.say('There ' + (T.one === 'GP' ? 'are no GPs' : 'is no ambulance') + ' here to take away.'); return; }
  state.sel = zone; X.tryChange(() => T.set(zone, now), () => T.set(zone, was)); if (X.haptic) X.haptic(dir > 0 ? 'tick' : 'thud'); }
Object.keys(X.zoneEls).forEach(id => { const c = X.zoneEls[id]; let timer = 0, long = false, down = null;
  const stop = () => { clearTimeout(timer); timer = 0; };
  c.addEventListener('pointerdown', ev => { if (!tool() || ev.button > 0) return; long = false; down = { x: ev.clientX, y: ev.clientY }; stop(); timer = setTimeout(() => { timer = 0; if (dragged()) return; long = true; change(id, -1); }, LONG_MS); });
  c.addEventListener('pointermove', ev => { if (down && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > MOVE_PX) stop(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => c.addEventListener(n, stop));
  c.addEventListener('contextmenu', ev => { if (tool()) ev.preventDefault(); });
  c.addEventListener('click', ev => { if (!tool()) return; if (long) { long = false; return; } if (ev.detail !== 0 && dragged()) return; change(id, 1); }); });

// ---- how far an ambulance gets in the response standard, by the engine's straight-line travel times
const reachMin = D.n('amb_reach_min');
const reachKm = (() => { let lo = 0, hi = 80; if (C.travelMin(D, 0) >= reachMin) return 0; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (C.travelMin(D, mid) > reachMin) hi = mid; else lo = mid; } return lo; })();
const KM_PER_DEG_LAT = 110.574; // a degree of latitude, for turning the engine's kilometres into a length on the map
function reachOf(z) { const p = X.px(z.lon, z.lat), q = X.px(z.lon, z.lat + reachKm / KM_PER_DEG_LAT); return { x: p[0], y: p[1], r: Math.hypot(q[0] - p[0], q[1] - p[1]) }; }
// the rings to draw now: every station while the Ambulance tool is on (the 3D board reads this too)
X.reach = () => plan() && state.tab === 'ambulances' && reachKm > 0 ? Object.keys(state.stations).filter(z => state.stations[z] > 0 && zoneOf(z)).map(z => reachOf(zoneOf(z))) : [];
X.reachInfo = { minutes: reachMin, km: reachKm };
const drawWas = X.drawExtra; X.drawExtra = (g, px, el) => { if (drawWas) drawWas(g, px, el); X.reach().forEach(r => el('circle', { cx: r.x, cy: r.y, r: r.r, class: 'reach' }, g)); };

// ---- markers: station counts, and what has changed since the last run
let base = null, wasPlan = false, layer = null, raf = 0, sig = '';
const snap = () => ({ h: clone(state.hospitals), s: clone(state.stations), g: clone(state.gps) });
X.markBase = () => { base = snap(); };
// Every load but an undo starts a new board, so the changes are counted from it (a scenario or Design's opening loads NI today
// as its starting point: before, its hospitals were each labelled "New" against the empty menu board). An undo keeps the base.
let undoing = false; const undoWas = X.undo; X.undo = function () { undoing = true; try { undoWas(); } finally { undoing = false; } };
const loadWas = X.load; X.load = function (spec, keepHistory) { const fresh = !undoing; if (fresh) base = null; /* a whole new board is not a list of changes */ loadWas(spec, keepHistory); if (fresh) X.markBase(); };
const beds = w => w ? (w.general || 0) + (w.surgical || 0) + (w.icu || 0) + (w.maternity || 0) : 0, signed = (n, one, many) => (n > 0 ? '+' : '−') + plural(n, one, many);
function changes() { if (!base) return []; const out = [];
  E.map.sites.forEach(s => { const a = base.h[s.id], b = state.hospitals[s.id]; if (!a && !b) return; const parts = [];
    if (!a) parts.push('New' + (beds(b) ? ' · ' + plural(beds(b), 'bed', 'beds') : '')); else if (!b) parts.push('Removed');
    else { const db = beds(b) - beds(a), de = (b.ed || 0) - (a.ed || 0), dt = (b.theatres || 0) - (a.theatres || 0); if (db) parts.push(signed(db, 'bed', 'beds')); if (de) parts.push(signed(de, 'A&E space', 'A&E spaces')); if (dt) parts.push(signed(dt, 'theatre', 'theatres')); }
    if (parts.length) out.push({ at: 'site', id: s.id, text: parts.slice(0, 2).join(', '), less: !b || (a && beds(b) < beds(a)) }); });
  E.map.zones.forEach(z => { const ds = (state.stations[z.id] || 0) - (base.s[z.id] || 0), dg = Math.round(((state.gps || {})[z.id] || 0) - (base.g[z.id] || 0)), parts = [];
    if (ds) parts.push(signed(ds, 'ambulance', 'ambulances')); if (dg && state.tab === 'gps') parts.push(signed(dg, 'GP', 'GPs'));
    if (parts.length) out.push({ at: 'zone', id: z.id, text: parts.join(', '), less: ds < 0 || (!ds && dg < 0) }); });
  return out; }
X.changes = changes;
function render() { if (!layer) { layer = document.createElement('div'); layer.id = 'toolMarks'; layer.className = 'tool-marks'; layer.setAttribute('aria-hidden', 'true'); $('mapstage').appendChild(layer); }
  const on = plan(), ch = on ? changes() : [], st = on && state.tab === 'ambulances' /* counts only with the Ambulance tool on (7 Dec 2026, Matt): the map stays quiet under every other tool */ ? Object.keys(state.stations).filter(z => state.stations[z] > 0 && zoneOf(z)) : [];
  const s2 = on ? ch.map(c => c.id + c.text).join('|') + '#' + st.map(z => z + state.stations[z]).join() + '#' + state.tab + (state.focus || '') : '';
  if (s2 !== sig) { sig = s2; const full = state.tab === 'ambulances'; /* the count alone until the Ambulance tool is on, so the map stays quiet */
    layer.innerHTML = st.map(z => '<span class="amb-mark' + (full ? '' : ' quiet') + (X.inFocus(zoneOf(z).trust) ? '' : ' dim') + '" data-zone="' + z + '">' + (full ? I.icon('ambulance') : '') + '<b>' + state.stations[z] + '</b></span>').join('')
    + ch.map(c => '<span class="change-mark' + (c.less ? ' less' : '') + '" data-' + c.at + '="' + c.id + '">' + X.esc(c.text) + '</span>').join(''); }
  cancelAnimationFrame(raf); raf = 0; if (on && layer.firstChild) place(); }
function place() { raf = 0; if (!plan() || !layer) return; const s = $('mapstage').getBoundingClientRect(), used = [];
  layer.childNodes.forEach(n => { const z = n.dataset.zone, e = z ? X.zoneEls[z] : X.siteEls[n.dataset.site]; if (!e || e.style.display === 'none') { n.style.display = 'none'; return; } const r = e.getBoundingClientRect(); if (!r.width && !r.height) { n.style.display = 'none'; return; } n.style.display = '';
    const amb = n.classList.contains('amb-mark'), x = r.left + r.width / 2 - s.left, y = amb ? r.bottom - s.top + 2 : r.top - s.top - (n.dataset.site ? 26 : 8);
    if (!amb) { let yy = y; while (used.some(u => Math.abs(u[0] - x) < 70 && Math.abs(u[1] - yy) < 20)) yy -= 22; /* two changes close together stack, they do not cover each other */ used.push([x, yy]); n.style.transform = 'translate(' + x.toFixed(1) + 'px,' + yy.toFixed(1) + 'px) translate(-50%,-100%)'; return; }
    n.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,' + (amb ? '0' : '-100%') + ')'; });
  raf = requestAnimationFrame(place); }
// after every draw: the tool on the page (for the styles), a fresh baseline when a run starts, and the markers
X.headerExtra.push(() => { const p = plan(); const tl = p ? state.tab : ''; if (document.body.dataset.tool !== tl) document.body.dataset.tool = tl; if (wasPlan && !p && state.mode !== 'plan') base = null; if (p && !base) X.markBase(); wasPlan = p; render(); });

// ---- beds by dragging: on a hospital that is already selected, drag up for more general beds, down for fewer
let bed = null;
X.siteDownExtra = function (id, ev, wasSelected) { bed = null; if (!wasSelected || !plan() || state.tab !== 'hospitals' || !state.hospitals[id] || !ev || ev.clientY == null || ev.isTrusted === false) return;
  bed = { id, x: ev.clientX, y: ev.clientY, from: state.hospitals[id].general || 0, on: false, undo: state.history.length }; };
window.addEventListener('pointermove', ev => { if (!bed) return; const dx = ev.clientX - bed.x, dy = ev.clientY - bed.y;
  if (!bed.on) { if (Math.hypot(dx, dy) < MOVE_PX) return; if (Math.abs(dy) < Math.abs(dx) * 1.2) { bed = null; return; } bed.on = true; if (X.cancelDrag) X.cancelDrag(); document.body.classList.add('bed-drag'); }
  const w = state.hospitals[bed.id]; if (!w) { bed = null; return; } const step = X.STEP.general, want = Math.max(0, bed.from + Math.round(-dy / BED_PX) * step); if (want === w.general) return;
  const was = w.general; X.tryChange(() => { w.general = want; }, () => { w.general = was; }); if (w.general !== was && X.haptic) X.haptic('tick'); }, true);
['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, () => { if (!bed) return; const b = bed; bed = null; document.body.classList.remove('bed-drag');
  if (b.on && state.history.length > b.undo + 1) state.history.length = b.undo + 1; /* one drag is one step to undo */ if (b.on) { bedEnd = performance.now(); X.draw(); } }, true));
// the click that ends a drag lands on the map, not the hospital: it must not let go of the hospital
let bedEnd = -1e9; window.addEventListener('click', ev => { if (performance.now() - bedEnd < 350) { ev.stopPropagation(); ev.preventDefault(); bedEnd = -1e9; } }, true);
X.bedDragging = () => !!(bed && bed.on);
})();

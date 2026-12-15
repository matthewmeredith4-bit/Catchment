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
// what changed, place by place; d holds the same changes as numbers, so changes close together can be added up into one marker
function changes() { if (!base) return []; const out = [];
  E.map.sites.forEach(s => { const a = base.h[s.id], b = state.hospitals[s.id]; if (!a && !b) return; const parts = [], d = {};
    if (!a) { parts.push('New' + (beds(b) ? ' · ' + plural(beds(b), 'bed', 'beds') : '')); d.add = 1; d.beds = beds(b); } else if (!b) { parts.push('Removed'); d.gone = 1; d.beds = -beds(a); }
    else { const db = beds(b) - beds(a), de = (b.ed || 0) - (a.ed || 0), dt = (b.theatres || 0) - (a.theatres || 0); if (db) parts.push(signed(db, 'bed', 'beds')); if (de) parts.push(signed(de, 'A&E space', 'A&E spaces')); if (dt) parts.push(signed(dt, 'theatre', 'theatres')); d.beds = db; d.ed = de; d.th = dt; }
    if (parts.length) out.push({ at: 'site', id: s.id, text: parts.slice(0, 2).join(', '), less: !b || (a && beds(b) < beds(a)), d }); });
  E.map.zones.forEach(z => { const ds = (state.stations[z.id] || 0) - (base.s[z.id] || 0), dg = Math.round(((state.gps || {})[z.id] || 0) - (base.g[z.id] || 0)), parts = [], d = { amb: ds };
    if (ds) parts.push(signed(ds, 'ambulance', 'ambulances')); if (dg && state.tab === 'gps') { parts.push(signed(dg, 'GP', 'GPs')); d.gp = dg; }
    if (parts.length) out.push({ at: 'zone', id: z.id, text: parts.join(', '), less: ds < 0 || (!ds && dg < 0), d }); });
  return out; }
X.changes = changes;
// several changes as one marker: added up when they are all one kind ("+5 ambulances"), else counted ("4 changes"); zoom in for each
const KINDS = { add: n => plural(n, 'new hospital', 'new hospitals'), beds: n => signed(n, 'bed', 'beds'), amb: n => signed(n, 'ambulance', 'ambulances'), ed: n => signed(n, 'A&E space', 'A&E spaces'), th: n => signed(n, 'theatre', 'theatres'), gp: n => signed(n, 'GP', 'GPs') };
function sumText(list) { const t = {}; list.forEach(c => { Object.keys(c.d).forEach(k => { if (c.d[k]) t[k] = (t[k] || 0) + c.d[k]; }); }); const k = Object.keys(t);
  return k.length === 1 && KINDS[k[0]] ? KINDS[k[0]](t[k[0]]) : plural(list.length, 'change', 'changes'); }
// The part of the map that can be seen, in the stage's own pixels: not under the sheet (a side panel on wide screens, a
// bottom sheet on phones), with the floating controls on it as boxes to keep clear of. Markers and names keep inside it.
X.freeArea = function () { const s = $('mapstage').getBoundingClientRect(), sh = $('side'), a = { left: 0, top: 0, right: s.width, bottom: s.height, blocks: [] };
  if (sh && sh.dataset.state !== 'gone') { const r = sh.getBoundingClientRect(); if (r.width && r.height) { if (document.body.dataset.sheetMode === 'side') a.right = Math.max(0, Math.min(a.right, r.left - s.left)); else a.bottom = Math.max(0, Math.min(a.bottom, r.top - s.top)); } }
  ['turnTools', 'trayTools', 'trayRun'].forEach(id => { const e = $(id); if (!e || e.hidden) return; const r = e.getBoundingClientRect(); if (r.width && r.height) a.blocks.push([r.left - s.left, r.top - s.top, r.right - s.left, r.bottom - s.top]); });
  return a; };
// Markers never cover each other (clutter review). Station counts that would touch on screen become one count,
// the stations' sum, as close hospitals do on the 3D board; changes that would touch become one marker that adds them up.
// Both are worked out from where things are on the screen, so they come apart again as the map is zoomed in.
let marks = [], chg = [];
function render() { if (!layer) { layer = document.createElement('div'); layer.id = 'toolMarks'; layer.className = 'tool-marks'; layer.setAttribute('aria-hidden', 'true'); $('mapstage').appendChild(layer); }
  const on = plan(), ch = on ? changes() : [], st = on && state.tab === 'ambulances' /* counts only with the Ambulance tool on (7 Dec 2026, Matt): the map stays quiet under every other tool */ ? Object.keys(state.stations).filter(z => state.stations[z] > 0 && zoneOf(z)) : [];
  const s2 = on ? ch.map(c => c.id + c.text).join('|') + '#' + st.map(z => z + state.stations[z]).join() + '#' + state.tab + (state.focus || '') : '';
  if (s2 !== sig) { sig = s2; chg = ch;
    // every station keeps its own element (a count that joins a group is put away, not removed), biggest first so a group is led by its biggest station
    layer.innerHTML = st.map(z => '<span class="amb-mark' + (X.inFocus(zoneOf(z).trust) ? '' : ' dim') + '" data-zone="' + z + '">' + I.icon('ambulance') + '<b>' + state.stations[z] + '</b></span>').join('')
      + ch.map((c, i) => '<span class="change-mark' + (c.less ? ' less' : '') + '" data-' + c.at + '="' + c.id + '" data-i="' + i + '">' + X.esc(c.text) + '</span>').join('');
    marks = Array.from(layer.childNodes).map((n, i) => { const amb = n.classList.contains('amb-mark'), z = n.dataset.zone;
      return { n, amb, i, at: amb ? X.zoneEls[z] : n.dataset.zone ? X.zoneEls[n.dataset.zone] : X.siteEls[n.dataset.site], count: amb ? state.stations[z] : 0, c: amb ? null : ch[+n.dataset.i], dim: n.classList.contains('dim'), tf: '', vis: true, text: n.textContent }; }); }
  cancelAnimationFrame(raf); raf = 0; if (on && layer.firstChild) place(); }
const AMB_H = 18, CHG_H = 21, GAP = 3; // marker heights in pixels (style.css), and the room kept between two markers
const ambW = n => 25 + 7.2 * String(n).length, chgW = t => 16 + 6.7 * t.length; // widths in pixels, near enough (12 px figures are tabular)
const hit = (a, b) => a[0] < b[2] + GAP && a[2] + GAP > b[0] && a[1] < b[3] + GAP && a[3] + GAP > b[1];
// one pass of grouping: each marker joins the first group it would touch, else starts one; then groups that have grown into each other join
function groups(list, box) { const G = []; list.forEach(m => { const g = G.find(q => hit(q.box, box(m, null))); if (g) { g.ms.push(m); g.box = box(g.ms[0], g.ms); } else G.push({ ms: [m], box: box(m, null) }); });
  for (let again = true; again;) { again = false; for (let i = 0; i < G.length && !again; i++) for (let j = i + 1; j < G.length; j++) if (hit(G[i].box, G[j].box)) { G[i].ms = G[i].ms.concat(G[j].ms); G[i].box = box(G[i].ms[0], G[i].ms); G.splice(j, 1); again = true; break; } }
  return G; }
function place() { raf = 0; if (!plan() || !layer) return; const s = $('mapstage').getBoundingClientRect(), live = [], F = X.freeArea();
  // every read first, then every write: reading a position after moving a marker makes the browser lay the page out again
  marks.forEach(m => { const e = m.at; m.ok = false; if (!e || e.style.display === 'none') return; const r = e.getBoundingClientRect(); if (!r.width && !r.height) return;
    m.ok = true; m.x = r.left + r.width / 2 - s.left; m.y = m.amb ? r.bottom - s.top + 2 : r.top - s.top - (m.n.dataset.site ? 26 : 8); live.push(m); });
  const amb = live.filter(m => m.amb).sort((a, b) => b.count - a.count || a.i - b.i), ch = live.filter(m => !m.amb);
  const sum = ms => ms.reduce((a, m) => a + m.count, 0), ambBox = (m, ms) => { const w = ambW(ms ? sum(ms) : m.count); return [m.x - w / 2, m.y, m.x + w / 2, m.y + AMB_H]; };
  // a change marker sits above its place, kept inside the part of the map that can be seen
  const textOf = ms => ms.length > 1 ? sumText(ms.map(m => m.c)) : ms[0].c.text, chBox = (m, ms) => { const w = chgW(ms ? textOf(ms) : m.c.text), x = Math.max(F.left + w / 2 + 4, Math.min(F.right - w / 2 - 4, m.x)), y = Math.max(F.top + CHG_H + 2, m.y); return [x - w / 2, y - CHG_H, x + w / 2, y]; };
  const A = groups(amb, ambBox), Ch = groups(ch, chBox), taken = A.map(g => g.box), placed = [], out = [];
  A.forEach(g => { const L = g.ms[0]; out.push([L, L.x, L.y, String(sum(g.ms)), g.ms.length > 1, g.ms.every(m => m.dim), false]); g.ms.slice(1).forEach(m => out.push([m])); });
  // if a station count or another marker is in the way it moves up or aside a step; failing that it joins the marker it would cover
  Ch.forEach(g => { let at = null; const st = CHG_H + GAP, sw = (g.box[2] - g.box[0]) * 0.55;
    for (const t of [[0, 0], [0, -st], [sw, 0], [-sw, 0], [0, -2 * st]]) { const b = [g.box[0] + t[0], g.box[1] + t[1], g.box[2] + t[0], g.box[3] + t[1]]; if (b[1] >= F.top && b[0] >= F.left && b[2] <= F.right && !taken.some(q => hit(q, b))) { at = b; break; } }
    if (!at) { const p = placed.find(q => hit(q.box, g.box)); if (p) { p.ms = p.ms.concat(g.ms); p.box = chBox(p.ms[0], p.ms); return; } at = g.box; }
    g.box = at; taken.push(at); placed.push(g); });
  placed.forEach(g => { const L = g.ms[0], b = chBox(L, g.ms), dx = g.box[0] - b[0], dy = g.box[3] - b[3]; out.push([L, (b[0] + b[2]) / 2 + dx, b[3] + dy, textOf(g.ms), g.ms.length > 1, false, g.ms.every(m => m.c.less)]); g.ms.slice(1).forEach(m => out.push([m])); });
  marks.forEach(m => { if (!m.ok) out.push([m]); });
  out.forEach(([m, x, y, text, many, dim, less]) => { const vis = x != null; if (vis !== m.vis) { m.vis = vis; m.n.style.display = vis ? '' : 'none'; } if (!vis) return;
    if (text !== m.text) { m.text = text; if (m.amb) m.n.lastChild.textContent = text; else m.n.textContent = text; }
    m.n.classList.toggle('many', many); if (m.amb) m.n.classList.toggle('dim', dim); else m.n.classList.toggle('less', less);
    const tf = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,' + (m.amb ? '0' : '-100%') + ')'; if (tf !== m.tf) { m.tf = tf; m.n.style.transform = tf; } });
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

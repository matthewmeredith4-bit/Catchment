// Placeholder interface: plan a system on a plain NI outline, press play, then replay the event log.
// The replay and the report read only the engine's log (res.events) and its summary; nothing here changes the model.
// Styling lives in style.css as classes and variables (Matt restyles later); this file sets classes, never inline styles.
(function () {
'use strict';
const C = window.CatchmentV1, E = window.CATCHMENT_V1_EMBED, D = C.loadData(E.figures, E.map, E.rules); D.par = E.par; D.ni2016 = E.ni2016; D.options = E.options || []; D.templates = E.templates; D.crisis = E.crisis;
const $ = id => document.getElementById(id), svg = $('map'), NS = 'http://www.w3.org/2000/svg';
const M = window.CatchmentMotion, I = window.CatchmentIcons, Feel = window.CatchmentFeel, Sheet = window.CatchmentSheet;
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || svg).appendChild(e); return e; };
// one number formatter, made once: toLocaleString makes a new one on every call, and a replay formats hundreds of numbers a day (same text)
const NUM_GB = new Intl.NumberFormat('en-GB'), fmt = n => NUM_GB.format(Math.round(n)), money = m => '£' + fmt(m) + 'm';
const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const STEP = { ed: 5, general: 10, icu: 2, maternity: 4, surgical: 10, theatres: 1 }, WARD = { ed: 'A&E spaces', general: 'General beds', icu: 'Intensive care beds', maternity: 'Maternity beds', theatres: 'Operating theatres', surgical: 'Planned-surgery beds (kept free of emergencies)' };
const EMPTY = () => ({ ed: 0, general: 0, icu: 0, maternity: 0, surgical: 0, theatres: 0 });
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// game speeds: replay days a second at 1x, 2x, 4x (a 10-year run takes about two minutes at 1x)
const SPEEDS = { 1: 30, 2: 60, 4: 120 };
const state = { hospitals: {}, stations: {}, real: {}, tab: 'hospitals', sel: null, moving: false, seed: 1, mode: 'plan', run: null, day: 0, playing: false, speed: 30, game: 'menu', focus: null, history: [] };
window.catchmentState = state; // for the checks
const X = window.CatchmentV1UI = { state, tabs: [['hospitals', 'Hospitals'], ['ambulances', 'Ambulances']], panels: {}, specExtra: [], loadExtra: [], headerExtra: [], modes: {}, dayHooks: [], esc };

// ---- map projection (plain equirectangular fit)
const pts = E.map.outline, lon0 = Math.min(...pts.map(p => p[0])), lon1 = Math.max(...pts.map(p => p[0])), lat0 = Math.min(...pts.map(p => p[1])), lat1 = Math.max(...pts.map(p => p[1]));
const kx = Math.cos((lat0 + lat1) / 2 * Math.PI / 180), W = 1000, sc = (W - 60) / ((lon1 - lon0) * kx), Hh = (lat1 - lat0) * sc + 60;
const px = (lon, lat) => [30 + (lon - lon0) * kx * sc, 30 + (lat1 - lat) * sc];
const FULL_VIEW = '0 0 ' + W + ' ' + Math.round(Hh);
X.cover = () => ({ view: FULL_VIEW, land: path(pts), lakes: E.map.lakes.map(path), roads: E.map.roads.map(r => path(r).slice(0, -1)), sites: E.map.sites.map(t => px(t.lon, t.lat)) }); // the menu's cover picture
svg.setAttribute('viewBox', FULL_VIEW);
const path = ps => 'M' + ps.map(p => px(p[0], p[1]).map(v => v.toFixed(1)).join(',')).join('L') + 'Z';
const defs = el('defs', {}); const mk = el('marker', { id: 'arrow', viewBox: '0 0 6 6', refX: 5, refY: 3, markerWidth: 6, markerHeight: 6, orient: 'auto' }, defs); el('path', { d: 'M0,0L6,3L0,6Z', class: 'arrowhead' }, mk);
// hatches (texture as well as colour, so pressure reads without colour vision): amber = diagonal, held beds = fine diagonal
const hatch = (id, cls, step) => { const pt = el('pattern', { id, width: step, height: step, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs); el('rect', { width: step, height: step, class: 'hatch-bg' }, pt); el('rect', { width: step / 2, height: step, class: cls }, pt); return pt; };
const HATCH = [hatch('hatchAmber', 'hatch-amber', 3), hatch('hatchHeld', 'hatch-held', 3)];
const land = el('path', { d: path(pts), class: 'map-land' });
land.addEventListener('dblclick', () => { if (state.focus) X.setFocus(null); });
E.map.lakes.forEach(l => el('path', { d: path(l), class: 'map-water' }));
E.map.roads.forEach(r => el('path', { d: path(r).slice(0, -1), class: 'map-road' }));
const gTrust = el('g', {}), gZones = el('g', {}), gSites = el('g', {}), gOver = el('g', {});
const tags = {}; C.siteTags(D).forEach(t => { tags[t.id] = t; });
const zoneEls = {}, siteEls = {};
E.map.zones.forEach(z => { const p = px(z.lon, z.lat); const c = zoneEls[z.id] = el('circle', { cx: p[0], cy: p[1], r: Math.max(3, Math.sqrt(z.pop) / 22), class: 'zone', tabindex: 0, role: 'button', 'aria-label': z.name + ', ' + fmt(z.pop) + ' people' }, gZones);
  c.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); c.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
  c.addEventListener('click', ev => { if (state.mode === 'plan' && state.tab !== 'hospitals') { state.sel = z.id; draw(); ev.stopPropagation(); } else if (X.zoneClick) { X.zoneClick(z.id); ev.stopPropagation(); } }); el('title', {}, c).textContent = z.name + ': ' + fmt(z.pop) + ' people'; });
E.map.sites.forEach(s => { const p = px(s.lon, s.lat); const r = siteEls[s.id] = el('rect', { x: p[0] - 8, y: p[1] - 8, width: 16, height: 16, class: 'site', 'data-site': s.id, tabindex: 0, role: 'button', 'aria-label': 'Hospital site: ' + s.name }, gSites);
  el('title', {}, r).textContent = s.name; r.addEventListener('pointerdown', ev => { ev.stopPropagation(); siteDown(s.id, ev); }); r.addEventListener('click', () => { if (armed === s.id) buildAt(s.id); armed = null; });
  // keyboard: Enter or Space chooses the site, as a tap does (no drag)
  r.addEventListener('keydown', ev => { if (ev.key !== 'Enter' && ev.key !== ' ') return; ev.preventDefault(); siteDown(s.id, ev); drag = null; if (armed === s.id) buildAt(s.id); armed = null; const again = siteEls[s.id]; if (again && again.focus) again.focus(); }); });
// ---- B3: marks are sized for the screen (not the map), and hospitals too close to read are nudged apart with a leader line
let U = 1;
// the map's size on screen is read once and again when it changes, not on every draw: reading it after the overlay has been
// rewritten forces the browser to lay the page out mid-frame
let svgBox = null; const forgetBox = () => { svgBox = null; }; window.addEventListener('resize', forgetBox); if (window.ResizeObserver) new ResizeObserver(forgetBox).observe(svg);
const unit = () => { if (X.board && X.board.active) return X.board.unit(); const vb = X.view ? X.view.target() : svg.viewBox.baseVal, r = svgBox || (svgBox = svg.getBoundingClientRect()); const u = r.width > 1 && r.height > 1 ? Math.max(vb.width / r.width, vb.height / r.height) : 0; return u > 0 && isFinite(u) ? u : (U || 1); };
let POS = {};
// the nudging is worked out again only when the hospitals shown, the scale or the board change (it was redone on every replay draw)
let layoutKey = '';
function layout(ids) { U = unit(); const key = ids.join(',') + '|' + U + '|' + !!(X.board && X.board.active); if (key === layoutKey) return; layoutKey = key; POS = {}; HATCH.forEach(h => h.setAttribute('patternTransform', 'rotate(45) scale(' + U.toFixed(3) + ')'));
  const P = ids.map(id => { const s = E.map.sites.find(k => k.id === id), p = px(s.lon, s.lat); return { id, x0: p[0], y0: p[1], x: p[0], y: p[1] }; }), need = 36 * U, max = 64 * U;
  /* on the 3D board every hospital stands at its true position (close ones are grouped there, board3d/things.js); only the flat map nudges */
  for (let it = 0; it < (X.board && X.board.active ? 0 : 200); it++) { let any = false;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { let dx = P[j].x - P[i].x, dy = P[j].y - P[i].y, d = Math.hypot(dx, dy); if (d >= need) continue; if (d < 1e-6) { dx = 1; dy = .3; d = 1; } const k = (need - d) / 2 / d * .7; P[i].x -= dx * k; P[i].y -= dy * k; P[j].x += dx * k; P[j].y += dy * k; any = true; }
    P.forEach(q => { const dx = q.x - q.x0, dy = q.y - q.y0, d = Math.hypot(dx, dy); if (d > max) { q.x = q.x0 + dx / d * max; q.y = q.y0 + dy / d * max; } }); if (!any) break; }
  P.forEach(q => { POS[q.id] = q; }); }
const pos = id => { const q = POS[id]; if (q) return [q.x, q.y]; const s = E.map.sites.find(k => k.id === id); return px(s.lon, s.lat); };
const markSize = w => w ? (10 + Math.sqrt(w.general + w.icu + w.maternity + w.ed) * 0.55) * U : 13 * U;
// possible sites show only while the Hospital tool is on, in a mode where the player may build (6 Dec 2026)
X.sitesOpen = () => state.mode === 'plan' && state.game !== 'menu' && (state.tab === 'hospitals' || !!state.moving) && !X.planPanel;
X.sitePos = pos; X.unit = () => U; let rz = null; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (state.game !== 'menu') draw(); }, 120); });
X.px = px; X.el = el; X.gOver = gOver; X.siteEls = siteEls; X.zoneEls = zoneEls; X.svg = svg;

// ---- trust areas (A8): a hull round each trust's towns and sites, tappable to zoom in
const TRUSTS = { belfast: 'Belfast', south_eastern: 'South Eastern', northern: 'Northern', southern: 'Southern', western: 'Western' };
X.TRUSTS = TRUSTS;
const hull = P => { P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
  P.forEach(p => { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }); P.slice().reverse().forEach(p => { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); });
  return lo.slice(0, -1).concat(up.slice(0, -1)); };
const trustBox = {}, trustEls = {};
Object.keys(TRUSTS).forEach(t => { const P = []; E.map.zones.filter(z => z.trust === t).forEach(z => { const p = px(z.lon, z.lat), r = 10 + Math.max(3, Math.sqrt(z.pop) / 22); [[r, 0], [-r, 0], [0, r], [0, -r], [r * .7, r * .7], [-r * .7, r * .7], [r * .7, -r * .7], [-r * .7, -r * .7]].forEach(o => P.push([p[0] + o[0], p[1] + o[1]])); });
  E.map.sites.filter(s => s.trust === t).forEach(s => { const p = px(s.lon, s.lat); P.push([p[0] - 14, p[1] - 14], [p[0] + 14, p[1] + 14], [p[0] - 14, p[1] + 14], [p[0] + 14, p[1] - 14]); });
  const H = hull(P), xs = P.map(p => p[0]), ys = P.map(p => p[1]); trustBox[t] = [Math.min(...xs) - 20, Math.min(...ys) - 20, Math.max(...xs) + 20, Math.max(...ys) + 20];
  const e = trustEls[t] = el('path', { d: 'M' + H.map(p => p.map(v => v.toFixed(1)).join(',')).join('L') + 'Z', class: 'trust-area', 'data-trust': t }, gTrust); el('title', {}, e).textContent = TRUSTS[t] + ' trust area: double-tap to zoom in';
  e.addEventListener('dblclick', ev => { ev.stopPropagation(); ev.preventDefault(); X.setFocus(state.focus === t ? null : t); }); });
X.inFocus = (trust) => !state.focus || trust === state.focus;
// the 2D camera: the map's viewBox glides to where it is sent (about 500 ms, one curve); marks are sized for where it is going
const FULL_BOX = { x: 0, y: 0, width: W, height: Math.round(Hh) };
X.view = (function () { let target = FULL_BOX, cur = FULL_BOX, anim = null; const write = b => { cur = b; svg.setAttribute('viewBox', b === FULL_BOX ? FULL_VIEW : [b.x, b.y, b.width, b.height].map(v => +v.toFixed(2)).join(' ')); };
  return { full: FULL_BOX, target: () => target, current: () => cur, isFull: () => target === FULL_BOX,
    to(b, instant) { b = b || FULL_BOX; if (anim) anim.stop(); anim = null; const from = cur; target = b; if (instant || M.reduced() || document.hidden) { write(b); return; }
      anim = M.tween(500, e => write(e >= 1 ? b : { x: from.x + (b.x - from.x) * e, y: from.y + (b.y - from.y) * e, width: from.width + (b.width - from.width) * e, height: from.height + (b.height - from.height) * e })); },
    set(b) { if (anim) anim.stop(); anim = null; target = b; write(b); } }; })();
X.setFocus = function (t) { state.focus = t || null; const b = t && trustBox[t];
  X.view.to(b ? { x: b[0], y: b[1], width: b[2] - b[0], height: b[3] - b[1] } : null);
  $('focusName').hidden = !t; $('focusName').textContent = t ? TRUSTS[t] + ' trust area (tap the compass to see all of NI)' : ''; $('goalLine').hidden = !t && !X.goal;
  Object.keys(trustEls).forEach(k => trustEls[k].setAttribute('class', 'trust-area' + (k === t ? ' on' : ''))); draw(); };

// ---- the design, as a system file the engine can run
X.spec = function () {
  const nodes = [];
  // a hospital loaded from NI today keeps the real hospital it stands for (its admission rate, stay and planned work), even if moved
  Object.keys(state.hospitals).forEach(site => nodes.push(Object.assign({ type: 'hospital', site, wards: Object.assign({}, state.hospitals[site]) }, state.real[site] || {})));
  Object.keys(state.stations).forEach(zone => { if (state.stations[zone] > 0) nodes.push({ type: 'ambulance_station', zone, vehicles: state.stations[zone] }); });
  const spec = { name: 'My system', seed: state.seed, nodes }; X.specExtra.forEach(f => f(spec)); return spec;
};
X.load = function (spec, keepHistory) { if (!keepHistory) X.remember(); state.hospitals = {}; state.stations = {}; state.real = {};
  spec.nodes.forEach(n => { if (n.type === 'hospital') { state.hospitals[n.site] = Object.assign(EMPTY(), n.wards); if (n.real) state.real[n.site] = { real: n.real, feeds: n.feeds }; } if (n.type === 'ambulance_station') state.stations[n.zone] = n.vehicles; });
  X.loadExtra.forEach(f => f(spec)); state.sel = null; draw(); };
// ---- undo (A3): every change to the design is remembered, so the last one can be taken back
X.remember = function () { try { state.history.push(JSON.stringify(X.spec())); if (state.history.length > 50) state.history.shift(); } catch (e) { /* nothing to remember yet */ } };
X.undo = function () { const s = state.history.pop(); if (s) X.load(JSON.parse(s), true); X.say(''); };
X.budgetFor = () => X.buildBudget ? X.buildBudget() : C.budget(D).build;
const spent = () => C.capital(X.spec(), D).total;
// Spending can never pass the budget: a change that would is refused and the reason shown.
X.tryChange = function (apply, undo) { const before = JSON.stringify(X.spec()); apply(); const budget = X.budgetFor(), over = spent() > budget + 1e-6 || (X.overBudget && X.overBudget()) || (X.refuse && X.refuse());
  if (over) { undo(); X.say(typeof over === 'string' ? over : 'That would take the build cost over the budget of ' + money(budget) + '.'); } else { state.history.push(before); X.say(''); } draw(); };
// "1 ambulance", "2 ambulances"
// a number that rolls to its new value (one easing curve, 400 ms; jumps straight there when motion is reduced)
X.roll = (node, from, to, show) => M.roll(node, from, to, show);
X.count = (n, one, many) => fmt(n) + ' ' + (Math.round(n) === 1 ? one : (many || one + 's'));
X.say = t => { state.msg = t; const m = $('msg'); if (m) m.textContent = t; };
// ---- a plain in-page confirmation (restylable; no browser pop-ups)
X.confirm = function (text, yes, no, onYes) { const d = $('dialog'); $('dialogText').textContent = text; const b = $('dialogButtons'); b.innerHTML = '';
  const n = document.createElement('button'); n.id = 'dialogNo'; n.textContent = no; n.onclick = () => { d.hidden = true; };
  const y = document.createElement('button'); y.id = 'dialogYes'; y.className = 'main'; y.textContent = yes; y.onclick = () => { d.hidden = true; onYes(); };
  b.appendChild(n); b.appendChild(y); d.hidden = false; };
// tapping the bare map lets go of what was selected and drops the sheet to its slim state
function nearestSite(ev, within) { if (!ev.clientX && !ev.clientY) return null; let best = null, bd = within || 22; E.map.sites.forEach(st => { const e = siteEls[st.id]; if (!e || e.style.display === 'none') return; const r = e.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - ev.clientX, r.top + r.height / 2 - ev.clientY); if (d < bd) { bd = d; best = st.id; } }); return best; }
/* the flat map: the possible site nearest the pointer is picked out */ let nearWas = null; svg.addEventListener('pointermove', ev => { if ((X.board && X.board.active) || !X.sitesOpen()) return; const n = nearestSite(ev, 44); if (n === nearWas) return; if (nearWas && siteEls[nearWas]) siteEls[nearWas].classList.remove('near'); nearWas = n; if (n && !state.hospitals[n]) siteEls[n].classList.add('near'); });
svg.addEventListener('click', ev => { if (ev.target !== svg && ev.target !== land && !(ev.target.classList && ev.target.classList.contains('trust-area'))) return; if (X.view.dragged && X.view.dragged()) return; if (state.game === 'menu') return; const nearSite = nearestSite(ev); if (nearSite) { siteDown(nearSite, ev); drag = null; if (armed === nearSite) buildAt(nearSite); armed = null; return; } if (state.sel && !state.moving) { state.sel = null; draw(); } if (Sheet.mode === 'bottom' && (Sheet.state === 'half' || Sheet.state === 'full') && !Sheet.layer) Sheet.set('peek', { user: true }); });

// ---- moving a hospital before play: drag it to another site, or use the Move button and tap a site
let drag = null;
/* One tap builds (7 Dec 2026, Matt): with the Hospital tool on, a tap on a ring puts a hospital there. The press arms it and the tap's own click builds, so a finger that only brushes a ring builds nothing. It can still be moved or removed before Start, and Undo takes it back. */
let armed = null;
function buildAt(id) { if (state.mode !== 'plan' || state.hospitals[id]) return; X.tryChange(() => { state.hospitals[id] = EMPTY(); }, () => { delete state.hospitals[id]; }); }
function siteDown(id, ev) { armed = null;
  if (state.mode !== 'plan') { state.sel = id; state.report = false; draw(); return; }
  if (X.siteClick && X.siteClick(id)) return;
  if (state.moving && state.sel && state.hospitals[state.sel] && !state.hospitals[id]) { moveHospital(state.sel, id); return; }
  const wasSelected = state.sel === id && state.tab === 'hospitals'; if (!state.hospitals[id] && X.sitesOpen() && !state.moving) armed = id;
  state.tab = 'hospitals'; state.sel = id; state.moving = false; if (state.hospitals[id] && !X.noMoving) drag = { from: id, moved: false }; if (X.siteDownExtra) X.siteDownExtra(id, ev, wasSelected); draw();
}
function moveHospital(from, to) { const w = state.hospitals[from], r = state.real[from]; X.tryChange(() => { delete state.hospitals[from]; delete state.real[from]; state.hospitals[to] = w; if (r) state.real[to] = r; state.sel = to; state.moving = false; }, () => { delete state.hospitals[to]; delete state.real[to]; state.hospitals[from] = w; if (r) state.real[from] = r; state.sel = from; }); }
svg.addEventListener('pointermove', ev => { if (!drag) return; drag.moved = true; const pt = svgPoint(ev); let g = $('ghost'); if (!g) g = el('rect', { id: 'ghost', width: 16, height: 16, class: 'ghost' }, gOver); g.setAttribute('x', pt.x - 8); g.setAttribute('y', pt.y - 8); });
window.addEventListener('pointerup', ev => { if (!drag) return; const d = drag; drag = null; const g = $('ghost'); if (g) g.remove(); if (!d.moved) return;
  const pt = svgPoint(ev); let best = null, bd = 30; E.map.sites.forEach(s => { const p = px(s.lon, s.lat), dd = Math.hypot(p[0] - pt.x, p[1] - pt.y); if (dd < bd) { bd = dd; best = s.id; } });
  if (best && best !== d.from) { if (state.hospitals[best]) X.say('There is already a hospital on that site.'); else moveHospital(d.from, best); } else if (!best) X.say('Hospitals can only go on the marked sites.'); });
X.cancelDrag = () => { drag = null; const g = $('ghost'); if (g) g.remove(); };
function svgPoint(ev) { if (X.board && X.board.active) return X.board.ground(ev); const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }

// ---- side panels
// A value changed in place (6 Dec 2026): a stepper that speeds up while it is held, and a number that can be tapped and typed.
// The panel is redrawn after every change, so a hold finds its button again by the row's label rather than keeping the element.
const row = (label, value, onMinus, onPlus, onSet) => { const d = document.createElement('div'); d.className = 'row stepper'; d.dataset.key = label;
  d.innerHTML = '<span>' + label + '</span><span class="step"><button class="small step-btn" data-dir="-1" aria-label="fewer">−</button><input type="number" inputmode="numeric" min="0" value="' + value + '" aria-label="' + String(label).replace(/<[^>]*>/g, '').replace(/"/g, '') + '"><button class="small step-btn" data-dir="1" aria-label="more">+</button></span>';
  const b = d.querySelectorAll('button'); b[0]._step = onMinus; b[1]._step = onPlus;
  b.forEach(x => { x.onclick = () => { if (performance.now() - hold.last < 450) return; x._step(); refocus(label, x.dataset.dir); }; }); // the keyboard and assistive tech; a pointer is handled by the hold below
  const i = d.querySelector('input'); i.onchange = e => onSet(Math.max(0, Math.round(+e.target.value || 0))); i.onfocus = () => i.select(); return d; };
const stepBtn = (key, dir) => Array.from(document.querySelectorAll('.row.stepper')).filter(r => r.dataset.key === key).map(r => r.querySelector('button[data-dir="' + dir + '"]'))[0] || null;
const refocus = (key, dir) => { const again = stepBtn(key, dir); if (again && document.activeElement !== again) again.focus({ preventScroll: true }); };
const hold = { timer: 0, last: -1e9, key: null, dir: 0, n: 0, undo: 0 };
const HOLD_FIRST = 380, HOLD_START = 150, HOLD_FASTEST = 34, HOLD_GAIN = 0.86; // ms: the wait before repeating, then each repeat a little sooner
function holdStop() { clearTimeout(hold.timer); hold.timer = 0; if (hold.key !== null) { const b = stepBtn(hold.key, hold.dir); if (b) b.classList.remove('held'); if (state.history.length > hold.undo + 1) { state.history.length = hold.undo + 1; draw(); } /* one hold is one step to undo */ } hold.key = null; }
function holdStep() { const b = stepBtn(hold.key, hold.dir); if (!b || b.disabled) return false; const inp = b.parentElement.querySelector('input'), was = inp ? inp.value : null; b._step(); hold.last = performance.now();
  // the button under the finger stays the same element: it takes its twin's place in the redrawn panel, so its pressed look never blinks
  const twin = stepBtn(hold.key, hold.dir); if (twin && twin !== b) { b._step = twin._step; twin.replaceWith(b); }
  const after = stepBtn(hold.key, hold.dir), now = after ? after.parentElement.querySelector('input').value : null; if (after) after.classList.add('held'); return now !== null && now !== was; } // stops at zero, and when a change is refused
document.addEventListener('pointerdown', ev => { const b = ev.target.closest && ev.target.closest('.row.stepper button[data-dir]'); if (!b || ev.button > 0) return; ev.preventDefault(); holdStop(); hold.key = b.closest('.row').dataset.key; hold.dir = b.dataset.dir; hold.n = 0; hold.undo = state.history.length; hold.downAt = performance.now();
  const again = () => { if (hold.key === null) return; if (!holdStep()) { holdStop(); return; } hold.n++; hold.timer = setTimeout(again, Math.max(HOLD_FASTEST, HOLD_START * Math.pow(HOLD_GAIN, hold.n))); };
  // the first step waits a moment so the pressed look is on screen before the panel is redrawn
  hold.timer = setTimeout(() => { if (hold.key === null) return; if (!holdStep()) { holdStop(); return; } if (X.haptic) X.haptic('tick'); hold.timer = setTimeout(again, HOLD_FIRST); }, 0); }, true);
['pointerup', 'pointercancel', 'blur'].forEach(n => window.addEventListener(n, () => { if (hold.key !== null) { if (hold.last < hold.downAt) holdStep(); /* a tap quicker than the first step still counts once */ hold.last = performance.now(); holdStop(); } }, true));
X.holding = () => hold.key !== null;
X.row = row;
let volumes = {};
function preview() { volumes = {}; try { if (Object.keys(state.hospitals).length) C.simulate(X.spec(), D, { days: 1, keep: e => { if (e.t === 'volume') volumes[e.at] = e; return false; } }); } catch (e) { /* an unfinished design has no volumes yet */ } }
X.panels.hospitals = function (box) {
  const id = state.sel, t = tags[id];
  if (!t) { box.innerHTML = '<h2>Hospitals</h2><p id="planIntro">' + (X.planIntro || (Object.keys(state.hospitals).length ? 'Tap a hospital to change it, or pick a tool below, then press <b>Play 10 years</b>. To start from an empty map, press <b>Clear</b>.' : 'Tap <b>Load NI today</b> to start from the real network, or tap a ring on the map to build your own. Then press <b>Play 10 years</b>.' + (state.game === 'design' ? ' Social care starts at nothing: set it with the <b>Care</b> tool.' : ''))) + '</p><details class="more" id="planMore"><summary>How hospitals work</summary><p class="soft">The rings are the ' + E.map.sites.length + ' sites where a hospital may go.</p><p class="soft">Complex cases (stroke, heart attack, major trauma) go to the nearest hospital that has both A&E and intensive care. Their outcomes are worse at hospitals that see few of them a year: Northern Ireland has more small hospitals than its population can keep busy (Bengoa review, 2016).</p><p class="soft">Planned surgery needs theatres, and a stay needs a bed. Emergencies take general beds first, so planned stays are cancelled when wards are full and the waiting list grows. Planned-surgery beds are kept free of emergencies; a hospital with theatres and no A&E is a hub and gets more done.</p></details>'; const more = box.querySelector('#planMore'); more.open = !!state.planMore; more.ontoggle = () => { state.planMore = more.open; }; if (X.planFoot) X.planFoot(box); return; }
  const w = state.hospitals[id], d = C.describeHospital(w || {});
  box.innerHTML = '<h2>' + t.name + '</h2><p class="soft">' + fmt(t.pop_nearby) + ' people within ' + t.reach_min + ' minutes · ' + t.land + ' · ' + t.road + ' · ' + fmt(t.staff_pool) + ' working-age people in reach</p>';
  if (X.cardButton) box.appendChild(X.cardButton('hospital'));
  if (!w) { const b = document.createElement('button'); b.className = 'main'; b.id = 'btnBuild'; b.textContent = 'Build a hospital here'; b.onclick = () => X.tryChange(() => { state.hospitals[id] = EMPTY(); }, () => { delete state.hospitals[id]; }); box.appendChild(b); return; }
  const p = document.createElement('p'); p.id = 'includes'; p.innerHTML = '<b>' + d.kind + '.</b> ' + (d.parts.length ? 'Includes ' + d.parts.join(', ') + '.' : 'Nothing built yet.') + (w.ed && !w.icu ? ' Complex cases bypass it for a hospital with intensive care.' : '') + (function () { const r = state.real[id], t = r && w.ed && w.icu ? C.takesComplex(D, r, w) : null; if (!t) return ''; const no = Object.keys(t).filter(k => !t[k]).map(k => ({ stroke: 'strokes', stemi: 'heart attacks', trauma: 'major trauma' })[k]); return no.length ? ' Like the real hospital here, it does not take ' + no.join(' or ') + '.' : ''; })(); box.appendChild(p);
  Object.keys(WARD).forEach(k => { const set = v => { const old = w[k]; X.tryChange(() => { w[k] = v; }, () => { w[k] = old; }); }; box.appendChild(row(WARD[k], w[k], () => set(Math.max(0, w[k] - STEP[k])), () => set(w[k] + STEP[k]), set)); });
  const cost = C.capital({ nodes: [{ type: 'hospital', site: id, wards: w }] }, D).total, v = volumes[id];
  const info = document.createElement('p'); info.innerHTML = 'Cost to build: <b>' + money(cost) + '</b>' + (v ? '<br>Expected cases a year: stroke ' + fmt(v.stroke) + ' (safe volume ' + X.fig('stroke_min_volume', D.n('stroke_min_volume')) + '), heart attack ' + fmt(v.stemi) + ' (' + X.fig('stemi_min_volume', D.n('stemi_min_volume')) + '), major trauma ' + fmt(v.trauma) + ' (' + X.fig('trauma_volume', D.n('trauma_volume')) + '), intensive care ' + fmt(v.icu) + ' (' + X.fig('icu_volume_high', D.n('icu_volume_high')) + ')' : ''); box.appendChild(info);
  const bar = document.createElement('div'); bar.className = 'control-row'; box.appendChild(bar);
  if (!X.noMoving) { const mv = document.createElement('button'); mv.textContent = state.moving ? 'Now tap an empty site…' : 'Move to another site'; mv.className = state.moving ? 'on' : ''; mv.onclick = () => { state.moving = !state.moving; draw(); }; bar.appendChild(mv); }
  const rm = document.createElement('button'); rm.id = 'btnRemove'; rm.textContent = X.removeLabel || 'Remove (full refund)'; rm.onclick = () => { const was = w, r = state.real[id]; X.tryChange(() => { delete state.hospitals[id]; delete state.real[id]; }, () => { state.hospitals[id] = was; if (r) state.real[id] = r; }); }; bar.appendChild(rm);
};
X.panels.ambulances = function (box) {
  const z = E.map.zones.find(q => q.id === state.sel), total = Object.values(state.stations).reduce((a, b) => a + b, 0);
  box.innerHTML = '<h2>Ambulances</h2><p>' + total + ' ambulances crewed round the clock at ' + Object.values(state.stations).filter(v => v > 0).length + ' stations. A station costs ' + X.fig('cap_ambulance_station', money(D.n('cap_ambulance_station'))) + ' to build and each ambulance ' + X.fig('cap_ambulance', '£' + Math.round(D.n('cap_ambulance') * 1000) + 'k') + ', then ' + X.fig('cost_ambulance_year', money(D.n('cost_ambulance_year'))) + ' a year to run.</p>';
  if (X.cardButton) box.appendChild(X.cardButton('ambulances'));
  if (!z) { box.insertAdjacentHTML('beforeend', '<p class="soft">Tap a circle on the map to put a station in that area. Response time drives survival for the most urgent calls, and crews stuck outside a full A&E cannot answer the next one.</p>'); return; }
  const v = state.stations[z.id] || 0, set = n => X.tryChange(() => { state.stations[z.id] = n; }, () => { state.stations[z.id] = v; });
  box.insertAdjacentHTML('beforeend', '<p><b>' + z.name + '</b> · ' + fmt(z.pop) + ' people</p>'); box.appendChild(row('Ambulances based here', v, () => set(Math.max(0, v - 1)), () => set(v + 1), set));
};

// ---- drawing
// the tools (the planning tabs) live in the action tray as round buttons; they are rebuilt only when they change
const TAB_ICON = { hospitals: 'hospital', ambulances: 'ambulance', gps: 'gp', gp: 'gp', staff: 'staff', care: 'care', mental: 'mental' };
let traySig = '';
function drawTray(plan) { const box = $('trayTools'), show = plan && !X.planPanel, careHint = state.game === 'design' && state.care && !state.care.care_home_places && !state.care.home_care_packages, tabs = X.tabs.filter(t => !X.tabFilter || X.tabFilter(t[0])), sig = show ? tabs.map(t => t[0]).join() : '';
  box.hidden = !show; if (!show) { if (traySig) { traySig = ''; box.innerHTML = ''; } return; }
  // the tools are built once and then only restyled: the highlight slides from the old tool to the new one (it morphs; nothing is swapped)
  if (sig !== traySig) { traySig = sig; box.innerHTML = '<span class="tool-pill" aria-hidden="true"></span>';
    tabs.forEach(t => { const b = document.createElement('button'); b.innerHTML = I.label(TAB_ICON[t[0]] || 'info', t[1]); b.dataset.tab = t[0];
      b.onclick = () => { state.tab = t[0]; state.sel = null; state.moving = false; if (Sheet.state === 'hidden' || Sheet.state === 'peek') Sheet.set('half'); draw(); }; box.appendChild(b); }); }
  let on = null; box.querySelectorAll('button').forEach(b => { const is = state.tab === b.dataset.tab; b.className = (is ? 'on' : '') + (careHint && b.dataset.tab === 'care' && !is ? ' hint' : ''); b.setAttribute('aria-pressed', is ? 'true' : 'false'); if (is) on = b; });
  const pill = box.querySelector('.tool-pill'); if (pill) { if (on) { const first = pill.hidden || !pill.style.width; pill.hidden = false; if (first) pill.style.transition = 'none'; pill.style.width = on.offsetWidth + 'px'; pill.style.transform = 'translateX(' + on.offsetLeft + 'px)'; if (first) { void pill.offsetWidth; pill.style.transition = ''; } } else pill.hidden = true; } }
// the one primary button: its label and icon change, its width does not (the width is fixed in the stylesheet)
function setPlay(label, icon) { const b = $('btnPlay'), key = icon + '|' + label; if (b.dataset.key === key) return; b.dataset.key = key; b.classList.remove('busy', 'done'); delete b.dataset.icon; b.innerHTML = I.label(icon, label); b.classList.toggle('long', label.length > 14); b.classList.toggle('back', icon === 'back'); }
X.setPlay = setPlay;
X.playBusy = on => { const b = $('btnPlay'); b.disabled = !!on; b.dataset.why = 'Working it out…'; Feel.busy(b, !!on); };
// the budget as one bar in the top bar: it fills as you build, amber near the limit, red over it (how full it is, is data)
function budgetBar(s, budget) { const bar = $('budgetBar'); if (!bar) return; const k = budget > 0 ? s / budget : 0; bar.hidden = state.mode !== 'plan' || !!X.planPanel || $('budget').hidden; bar.firstChild.style.transform = 'scaleX(' + Math.max(0, Math.min(1, k)).toFixed(3) + ')'; bar.className = 'budget-bar' + (k > 1 ? ' over' : k > 0.95 ? ' near' : ''); bar.setAttribute('aria-label', 'Build budget ' + Math.round(k * 100) + '% used'); }
// a number inside a line of text rolls to its new value: the text node holding show(to) is found and rolled
let lastSpent = null, lastBudgetHtml = null;
function rollIn(node, from, to, show) { const want = show(to), w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) { const i = t.nodeValue.indexOf(want); if (i < 0) continue;
    const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + want.length); const sp = document.createElement('span'); sp.className = 'roll'; r.surroundContents(sp); M.forget('spent'); M.number(sp, 'spent', from, show, { quiet: true }); M.number(sp, 'spent', to, show, { quiet: true }); return; } }
X.rollIn = rollIn;
// what height the sheet should be for what is going on; applied only when the situation changes, so the player's own choice holds
function sheetWant(plan) { if (state.game === 'menu') return; const tall = !plan && !!state.run && (state.report || (X.trayTall && X.trayTall()));
  if (plan && sheetWant.mode !== 'plan') $('infocard').hidden = true; sheetWant.mode = state.mode; const wasReport = sheetWant.report; sheetWant.report = !plan && !!state.report;
  if (plan) { const rem = Sheet.remembered(); Sheet.want('plan|' + state.game + '|' + (state.sel ? 'sel' : ''), state.sel && (rem === 'peek' || rem === 'hidden') ? 'half' : (X.planPanel && rem !== 'full' ? 'half' : rem)); }
  else if (tall) { if (state.report && !wasReport) $('infocard').hidden = true; Sheet.want('report|' + state.game, 'full'); } else if (state.sel) Sheet.want('day|' + state.game, 'half'); else Sheet.want('run|' + state.game, 'peek'); }
const siteName = id => (E.map.sites.find(s => s.id === id) || E.map.zones.find(z => z.id === id) || { name: String(id).charAt(0).toUpperCase() + String(id).slice(1) }).name; // a site, or an area for a first that happened in one
const siteTrust = id => (E.map.sites.find(s => s.id === id) || {}).trust;
/* a hospital's name in a line of text, marked with which hospital it is so linked highlighting (ui/link.js) never has to guess from the words */
const siteTag = id => '<span data-hosp="' + id + '">' + X.esc(siteName(id)) + '</span>';
X.siteName = siteName; X.siteTrust = siteTrust; X.siteTag = siteTag;
function draw() {
  if (state.game === 'menu') return;
  const plan = state.mode === 'plan'; if (plan) preview();
  const s = spent(), budget = X.budgetFor(), budgetHtml = (X.budgetLabel || 'Build budget') + ': ' + (X.budgetText ? X.budgetText() : X.figRule ? X.figRule('', money(s) + ' of ' + money(budget), X.budgetWhy || 'The build budget is what it would cost to build Northern Ireland\'s hospitals and ambulance stations as they are today, plus a little headroom. Each thing you build is priced from published Northern Ireland building costs.') : money(s) + ' of ' + money(budget)) + (X.budgetText ? '' : ' spent'); const budgetNew = budgetHtml !== lastBudgetHtml; if (budgetNew) { $('budget').innerHTML = budgetHtml; lastBudgetHtml = budgetHtml; } $('budget').className = 'ledger-item' + (s > budget ? ' over' : '');
  budgetBar(s, budget); if (budgetNew && plan && lastSpent != null && lastSpent !== s) rollIn($('budget'), lastSpent, s, money); lastSpent = s;
  X.headerExtra.forEach(f => f());
  layout(Object.keys(state.hospitals).filter(id => X.inFocus(siteTrust(id)) && !(X.siteHidden && X.siteHidden(id))));
  E.map.sites.forEach(st => { const e = siteEls[st.id], w = state.hospitals[st.id], size = markSize(w), p = pos(st.id);
    setA(e, 'x', p[0] - size / 2); setA(e, 'y', p[1] - size / 2); setA(e, 'width', size); setA(e, 'height', size); setA(e, 'rx', w ? 0 : size / 2); /* a possible site is a ring, a hospital a square */
    const hide = X.siteHidden ? X.siteHidden(st.id) : false;
    setA(e, 'class', 'site' + (w ? ' built' : '') + (state.sel === st.id ? ' sel' : '') + (X.inFocus(st.trust) ? '' : ' dim') + (X.siteClass ? X.siteClass(st.id) : '')); setD(e, !hide && (w || X.sitesOpen()) ? '' : 'none'); });
  Object.keys(zoneEls).forEach(z => { const q = E.map.zones.find(k => k.id === z); setA(zoneEls[z], 'class', 'zone' + (state.sel === z ? ' sel' : '') + (X.inFocus(q.trust) ? '' : ' dim')); });
  // leader lines and stations do not change while the clock runs (only a tap or a zoom changes them), so a clock draw keeps them
  const baseKeep = clockDraw && gOver.firstChild === gBase && gBase.dataset.u === String(U);
  [...gOver.childNodes].forEach(n => { if (n !== gBase && n !== gDay) n.remove(); }); if (gOver.firstChild !== gBase) gOver.insertBefore(gBase, gOver.firstChild);
  if (!baseKeep) { gBase.textContent = ''; gBase.dataset.u = U;
  Object.keys(POS).forEach(id => { const q = POS[id]; if (Math.hypot(q.x - q.x0, q.y - q.y0) < 5 * U) return; el('path', { d: 'M' + q.x0.toFixed(1) + ',' + q.y0.toFixed(1) + 'L' + q.x.toFixed(1) + ',' + q.y.toFixed(1), class: 'leader' }, gBase); el('circle', { cx: q.x0, cy: q.y0, r: 1.6 * U, class: 'leader-dot' }, gBase); });
  Object.keys(state.stations).forEach(z => { if (!state.stations[z]) return; const q = E.map.zones.find(k => k.id === z), p = px(q.lon, q.lat), r = (3.4 + Math.sqrt(state.stations[z]) * 1.2) * Math.max(1, U); el('path', { d: 'M' + p[0] + ',' + (p[1] - r) + 'l' + r + ',' + r * 1.6 + 'h' + (-2 * r) + 'z', class: 'station' + (X.inFocus(q.trust) ? '' : ' dim') }, gBase); });
  if (X.drawExtra) X.drawExtra(gBase, px, el); }
  if (!plan && state.run) drawDay(); else gDay.remove();
  // the panel: built fresh beside the old one; during a replay (which redraws many times a second) the old one stays
  // if nothing in it changed, so a press, a scroll or a rolling number is never cut short
  // while the clock runs, the panel is rebuilt a few times a second rather than on every draw: at full speed the days pass
  // too fast to read, and rebuilding it (a hospital's cut-away is hundreds of shapes) was the largest part of a replay frame.
  // A pause, a tap or the end of the run draws it at once.
  const panelLater = !plan && !!state.run && state.playing && clockDraw && $('panel').dataset.mode === 'replay' && performance.now() - panelAt < PANEL_MS;
  if (!panelLater) { panelAt = performance.now();
  const old = $('panel'), box = document.createElement('div'); old.id = ''; box.id = 'panel'; old.parentNode.insertBefore(box, old);
  if (plan && X.planPanel) { X.planPanel(box); const m = document.createElement('p'); m.id = 'msg'; m.className = 'msg'; m.textContent = state.msg || ''; box.appendChild(m); } // a mode with its own planning panel (COVID measures)
  else if (plan) { if (X.planTop) X.planTop(box);
    const inner = document.createElement('div'); box.appendChild(inner); X.panels[state.tab](inner); const m = document.createElement('p'); m.id = 'msg'; m.className = 'msg'; m.textContent = state.msg || ''; box.appendChild(m); }
  else if (state.run) (X.replayPanel || replayPanel)(box);
  if (!plan && old.dataset.mode === 'replay' && box.innerHTML === old.innerHTML) { box.remove(); old.id = 'panel'; } else { old.remove(); box.dataset.mode = plan ? 'plan' : 'replay'; } }
  drawTray(plan);
  $('replay').hidden = plan || !state.run; $('trayRun').hidden = plan || !state.run; $('topRun').hidden = plan || !state.run; $('ledger').hidden = !plan && !!state.run;
  setPlay(plan ? (X.playLabel || 'Play 10 years') : (X.backLabel || 'Edit plan'), plan ? 'play' : 'back');
  $('btnToday').disabled = $('btnClear').disabled = !plan; $('btnUndo').disabled = !plan || !state.history.length;
  $('btnUndo').dataset.why = plan ? 'Nothing to undo yet' : 'Go back to planning to change the board'; $('btnToday').dataset.why = $('btnClear').dataset.why = 'Go back to planning to change the board';
  const emptyBoard = plan && !X.planPanel && !Object.keys(state.hospitals).length && !$('btnToday').hidden; $('btnToday').classList.toggle('main', emptyBoard); $('btnPlay').classList.toggle('main', !emptyBoard);
  E.map.sites.forEach(st => siteEls[st.id].classList.toggle('hint', emptyBoard && state.tab === 'hospitals' && !state.sel)); // an empty board shows where to start
  $('planTools').hidden = !plan || ['btnToday', 'btnUndo', 'btnClear'].every(k => $(k).hidden);
  document.body.classList.toggle('replaying', !plan && !!state.run);
  sheetWant(plan);
  summary(plan);
  if (X.afterDraw) X.afterDraw();
  if (X.board && X.board.flow) X.board.flow(plan); if (X.board && X.board.active) X.board.sync(plan);
}

// the map in words, for a screen reader: each trust area, its hospitals and how many are over capacity today
let summaryText = '';
function summary(plan) { const day = !plan && state.run ? (state.run.log.ward[Math.min(state.day, state.run.log.days - 1)] || {}) : null, ids = day ? Object.keys(day) : Object.keys(state.hospitals);
  const parts = Object.keys(TRUSTS).map(t => { const mine = ids.filter(id => siteTrust(id) === t); if (!mine.length) return ''; const over = day ? mine.filter(id => X.healthOf(day[id]).level === 2).length : 0;
    return TRUSTS[t] + ' Trust: ' + X.count(mine.length, 'hospital') + (day ? ', ' + (over ? over + ' over capacity' : 'none over capacity') : ''); }).filter(Boolean);
  const text = parts.length ? (day ? dateOf(Math.min(state.day, state.run.log.days - 1)) + '. ' : 'Planning. ') + parts.join('. ') + '.' : 'Northern Ireland, with no hospitals placed yet. ' + E.map.sites.length + ' sites are available.';
  if (text !== summaryText && (plan || !state.playing || state.day % 30 === 0)) { summaryText = text; $('mapSummary').textContent = text; } }
X.summary = () => summaryText;
// ---- replay: everything below reads the log
const dateOf = d => { const y = Math.floor(d / 365), doy = d % 365, m = Math.min(11, Math.floor(doy / 30.42)); return (Math.floor(doy - m * 30.42) + 1) + ' ' + MONTHS[m] + ', year ' + (y + 1); };
X.dateOf = dateOf;
function newLog(days) { const R = { days, ward: [], over: [], moved: [], amb: [], gp: [], list: [], mh: [], ob: [], events: {}, staff: [], firsts: [], meta: null }; for (let d = 0; d < days; d++) { R.ward.push({}); R.over.push({}); R.moved.push([]); } return R; }
// add a run's events to the replay log (Northern Ireland mode adds a year at a time)
function addToLog(R, events) { events.forEach(e => { if (e.d < 0 || e.d >= R.days) return; if (e.t === 'ward') R.ward[e.d][e.at] = e; else if (e.t === 'overflow' && e.ward === 'ed') R.over[e.d][e.at] = e; else if (e.t === 'transfer') R.moved[e.d].push(e); else if (e.t === 'amb') R.amb[e.d] = e; else if (e.t === 'gp') R.gp[e.d] = e; else if (e.t === 'list') R.list[e.d] = e; else if (e.t === 'event') { (R.events[e.d] = R.events[e.d] || []).push(e); } else if (e.t === 'mh') R.mh[e.d] = e; else if (e.t === 'outbreak') R.ob[e.d] = e; else if (e.t === 'staff') R.staff.push(e); else if (e.t === 'first') R.firsts.push(e); else if (e.t === 'meta') R.meta = e; }); return R; }
function indexLog(res) { return addToLog(newLog(res.summary.years * 365), res.events); }
X.newLog = newLog; X.addToLog = addToLog;
const FIRST_TEXT = { outbreak_patients: 'The outbreak\'s first patients reached hospital', escalation_money_out: 'The money for escalation beds ran out for the year', ae_overflow: 'A&E first overflowed', beds_full: 'First patients left waiting in A&E for a bed', icu_full: 'Intensive care first full', crews_waiting: 'Ambulance crews first kept waiting outside a full A&E', mh_waiting: 'First person in a mental health crisis left waiting in A&E for a psychiatric bed', ops_cancelled: 'First planned operations cancelled because emergencies had the beds', care_short: 'First people assessed as needing care went without', running_hot: 'First hospital ran hot (over 100%, on escalation beds)', gp_swamped: 'GP practices first could not see everyone', staff_short: 'First ward short of staff' };
X.FIRST_TEXT = FIRST_TEXT;
X.ticks = function () { $('ticks').innerHTML = ''; state.run.log.firsts.forEach(e => { const i = document.createElement('i'); i.style.left = (e.d / state.run.log.days * 100) + '%'; /* position along the bar is data, not styling */ i.title = (FIRST_TEXT[e.what] || e.what) + ': ' + dateOf(e.d); if (e.at) i.dataset.hosp = e.at; $('ticks').appendChild(i); }); };
function play() {
  if (X.playMode) return X.playMode();
  const spec = X.spec(), errs = C.validate(spec, D); if (errs.length) { X.say(errs.join(' ')); return; }
  X.playBusy(true);
  setTimeout(() => { const res = C.play(spec, D, { keep: e => e.t !== 'grp' }); X.playBusy(false); Feel.haptic('bump'); X.startReplay(res, indexLog(res)); }, 30);
}
X.startReplay = function (res, log) {
  state.run = { res, log }; state.mode = 'replay'; state.sel = null; state.playing = true; state.seenFirst = false; state.report = false;
  const f = res.summary && res.summary.firsts.ae_overflow; state.day = state.day0 || 0; $('scrub').max = log.days - 1;
  X.ticks(); $('btnJump').hidden = !f || !!X.noFirstStop; draw(); tick(); if (X.onReplay) X.onReplay(); };
X.lastDay = () => X.lastDayOf ? X.lastDayOf() : state.run.log.until != null ? state.run.log.until : state.run.log.days - 1; // a mode that plays a year at a time says where its log ends (bug 12)
// The clock runs on requestAnimationFrame (6 Dec 2026): days advance by real time x speed, the page is redrawn only when
// the day changes (and at most every DRAW_MS, so a fast speed batches days as before), and state.dayT is how far through
// the current day the clock is, for anything that glides between days. A hold (a key moment) pauses the clock, not the page.
let raf = 0, lastT = 0, acc = 0, holdUntil = 0, lastDraw = 0, clockDraw = false, panelAt = 0; const DRAW_MS = 40, PANEL_MS = 250;
const speedOf = k => (X.speeds || SPEEDS)[k]; X.SPEEDS = SPEEDS;
function tick() { cancelAnimationFrame(raf); raf = 0; if (state.mode !== 'replay' || !state.playing) return; lastT = 0; raf = requestAnimationFrame(frame); }
function frame(t) { raf = 0; if (state.mode !== 'replay' || !state.playing) return; const dt = lastT ? Math.max(0, Math.min(250, t - lastT)) : 16; lastT = t;
  if (t < holdUntil) { raf = requestAnimationFrame(frame); return; }
  acc += state.speed * (state.day < (state.slowUntil || 0) ? 0.3 : 1) * dt / 1000; const steps = Math.floor(acc); state.dayT = acc - steps;
  if (steps < 1 || t - lastDraw < DRAW_MS) { raf = requestAnimationFrame(frame); return; }
  acc -= steps; lastDraw = t; clockDraw = true; try { advance(steps, t); } finally { clockDraw = false; } if (state.playing && state.mode === 'replay' && !raf) raf = requestAnimationFrame(frame); }
function advance(steps, t) {
  const f = state.run.res.summary && state.run.res.summary.firsts.ae_overflow, last = X.lastDay(), next = Math.min(last, state.day + steps);
  // slow down and stop at the key moment: the first A&E overflow
  if (f && !state.seenFirst && next >= f.d && !X.noFirstStop) { state.day = f.d; state.seenFirst = true; state.playing = false; state.sel = f.at; showBanner(f); draw(); return; }
  // key moments (an event starting, or something happening for the first time): flash a line and slow down for a while
  const L = state.run.log; for (let d = state.day + 1; d <= next; d++) { if (X.dayHooks.some(h => h(d) === 'stop')) { state.day = d; state.playing = false; acc = 0; draw(); return; }
    if (X.ownStops) continue; // a mode that shows its own key moments (Northern Ireland mode's issue stops)
    const evs = (L.events[d] || []).filter(e => e.name !== 'norovirus' || !state.seenNoro), fs = L.firsts.filter(f => f.d === d && f.what !== 'ae_overflow');
    if (evs.length || fs.length) { if (evs.some(e => e.name === 'norovirus')) state.seenNoro = true; flash(evs.length ? evs[0].label + (evs[0].at ? ' at ' + siteName(evs[0].at) : evs[0].trust ? ' (' + evs[0].trust.replace('_', ' ') + ' trust)' : '') + ': ' + evs[0].text : (FIRST_TEXT[fs[0].what] || fs[0].what) + (fs[0].at ? ' at ' + siteName(fs[0].at) : '') + '.', evs.length ? evs[0].at : fs[0].at);
      if (fs.length && X.onFirst) X.onFirst(fs[0]); state.slowUntil = d + 20; state.day = d; acc = 0; holdUntil = t + 600; draw(); return; } }
  state.day = next; if (next >= last) { state.playing = false; acc = 0; if (X.onEnd) X.onEnd(); else state.report = true; } draw(); }
X.tick = tick;
function flash(text, hosp) { const f = $('flash'); if (!f) return; f.textContent = text; if (hosp) f.dataset.hosp = hosp; else delete f.dataset.hosp; /* the hospital it names, for linked highlighting (ui/link.js) */ f.hidden = false; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); clearTimeout(flash.t); flash.t = setTimeout(() => { f.hidden = true; }, 3200); }
X.flash = flash;
// One fault must never leave the game stuck (16 Dec 2026, before going public): free the Play button and say so, once.
let lastFault = 0;
X.fault = function () { try { X.playBusy(false); } catch (e) { /* the page may not be built yet */ } const now = Date.now(); if (now - lastFault < 8000) return; lastFault = now;
  try { flash('Something went wrong. If the game stops responding, reload the page.'); } catch (e) { /* nothing more to do */ } };
window.addEventListener('error', () => X.fault()); window.addEventListener('unhandledrejection', () => X.fault());
function showBanner(f) { const b = $('banner'); b.hidden = false; b.dataset.hosp = f.at; b.innerHTML = '<b>A&E first overflowed on ' + dateOf(f.d) + ' at ' + siteName(f.at) + '.</b> ' + C.whyText(f) + ' <button class="small" id="bannerOk">Carry on</button>'; $('bannerOk').onclick = () => { b.hidden = true; state.playing = true; tick(); }; if (X.onFirst) X.onFirst({ what: 'ae_overflow', at: f.at, d: f.d }); }

// ---- hospital health (A9): one value per hospital from the log, comfortable / stretched / overflowing
const HEALTH = ['comfortable', 'stretched', 'overflowing'];
X.HEALTH = HEALTH;
X.healthOf = w => C.hospitalHealth(D, w);
// write an attribute or a display only when it changes: most of the map is the same from one day to the next, and every write
// makes the browser recheck the page's styles (the class is read back, as other code may have toggled one)
const setA = (e, k, v) => { v = String(v); if (e.getAttribute(k) !== v) e.setAttribute(k, v); }, setD = (e, v) => { if (e.style.display !== v) e.style.display = v; };
// the day's marks (health bars, held ambulances, people waiting, labels, moved patients) live in one group that is kept
// between days: each mark reuses the shape drawn in its place the day before and only what changed is written, rather than
// the whole layer being thrown away and built again on every draw. It sits last in the overlay, where they were drawn before.
const gBase = document.createElementNS(NS, 'g'), gDay = document.createElementNS(NS, 'g'); let dayN = 0; // gBase: leader lines, stations and extras, redrawn each time
gDay.addEventListener('pointerdown', ev => { const b = ev.target.closest && ev.target.closest('[data-health]'); if (!b) return; ev.stopPropagation(); state.sel = b.getAttribute('data-health'); state.report = false; state.showHealth = true; draw(); });
function put(tag, attrs, text, title) { let e = gDay.childNodes[dayN]; if (!e || e.tagName !== tag) { const n = document.createElementNS(NS, tag); if (e) gDay.replaceChild(n, e); else gDay.appendChild(n); e = n; } dayN++;
  let n = 0; for (const k in attrs) { setA(e, k, attrs[k]); n++; } if (e.attributes.length !== n) [...e.attributes].forEach(a => { if (!(a.name in attrs)) e.removeAttribute(a.name); });
  if (text != null) { if (e.textContent !== text) e.textContent = text; }
  else if (title != null) { let t = e.firstChild; if (!t || t.nodeName !== 'title' || e.childNodes.length > 1) { e.textContent = ''; t = e.appendChild(document.createElementNS(NS, 'title')); } if (t.textContent !== title) t.textContent = title; }
  else if (e.firstChild) e.textContent = '';
  return e; }
function drawDay() { dayN = 0; if (gBase.nextSibling !== gDay || gBase.parentNode !== gOver) gOver.insertBefore(gDay, gBase.parentNode === gOver ? gBase.nextSibling : gOver.firstChild); const L = state.run.log, d = Math.min(state.day, L.days - 1);
  $('scrub').value = d; const a = L.amb[d] || {}; let long = 0, load = 0;
  let held = 0, amb = 0, hot = 0, queue = 0, moved = 0;
  const shown = Object.keys(L.ward[d] || {}), labels = [], VAN_CAP = 6, QUEUE_CAP = 30; const marks = X.dayMarks = {}; // what each hospital shows today: the flat map and the 3D board both draw from this
  shown.forEach(id => { const w = L.ward[d][id], e = siteEls[id]; if (!w || !e) return; const tr = siteTrust(id), inF = X.inFocus(tr);
    const H = X.healthOf(w); setD(e, '');
    setA(e, 'class', 'site built' + (w.hot > 0 ? ' hot' : H.level === 2 ? ' red' : H.level === 1 ? ' amber' : '') + (state.sel === id ? ' sel' : '') + (inF ? '' : ' dim'));
    if (!inF) return;
    marks[id] = { level: w.hot > 0 ? 3 : H.level, value: H.value, queue: 0, vans: 0, text: '' };
    long += w.long; load += w.ed[0]; held += w.g[2] || 0; amb += (w.amb || [0])[0]; if (w.hot > 0) hot++; queue += H.queue;
    const p = pos(id), half = markSize(state.hospitals[id]) / 2;
    // the health bar: one bar above the hospital, its length the health value (0 comfortable to 1 overflowing), tappable; stretched is hatched, overflowing solid
    const bw = 28 * U, bh = 5.5 * U, by = p[1] - half - 9 * U; put('rect', { x: p[0] - bw / 2, y: by, width: bw, height: bh, class: 'health-bg', 'data-health': id }, null, siteName(id) + ': ' + HEALTH[H.level] + ' (tap to see what this means)'); // a tap opens it (on gDay)
    put('rect', { x: p[0] - bw / 2, y: by, width: Math.max(2 * U, bw * H.value), height: bh, class: 'health-bar health-' + H.level });
    // B1: ambulances held outside as vans (left), people waiting beyond what A&E can see as dots (right); capped, with the count in words
    const vans = Math.round((w.amb || [0])[0]), vShown = Math.min(VAN_CAP, vans); for (let k = 0; k < vShown; k++) { const vx = p[0] - half - (7.5 + k * 8.5) * U, vy = p[1] - 2.2 * U; put('rect', { x: vx - 3.5 * U, y: vy, width: 7 * U, height: 4.4 * U, rx: U, class: 'van' }); put('rect', { x: vx + 1.2 * U, y: vy + .9 * U, width: 1.6 * U, height: 1.6 * U, class: 'van-cab' }); }
    const people = H.level === 2 ? H.queue : 0, dShown = Math.min(QUEUE_CAP, people); for (let k = 0; k < dShown; k++) put('circle', { cx: p[0] + half + (4.5 + (k % 6) * 3.6) * U, cy: p[1] - half + (2 + Math.floor(k / 6) * 3.6) * U, r: 1.25 * U, class: 'queue-dot' });
    marks[id].queue = people; marks[id].vans = vans; if (H.level === 2 && (people || vans)) marks[id].text = (people ? fmt(people) + ' waiting' : '') + (vans ? (people ? ', ' : '') + X.count(vans, 'ambulance') + ' held' : '');
    if (H.level === 2 && (people || vans)) labels.push({ id, x: p[0], y: p[1], half, rows: Math.ceil(dShown / 6), text: (people ? fmt(people) + ' waiting' : '') + (vans ? (people ? ', ' : '') + X.count(vans, 'ambulance') + ' held' : ''), weight: people + vans * 5 }); });
  // labels: the most pressed hospitals first; a label that would cover another label or a hospital is left off (tap the hospital for its numbers)
  const boxes = Object.keys(POS).map(id => { const q = POS[id], h = markSize(state.hospitals[id]) / 2 + 10 * U; return [q.x - h - 8 * U, q.y - h, q.x + h + 8 * U, q.y + h * .6]; }), hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  labels.sort((a, b) => b.weight - a.weight).forEach(L => { const wd = L.text.length * 5.4 * U, hh = 11 * U, below = [L.x - wd / 2, L.y + L.half + Math.max(3, L.rows * 3.6 - L.half * 2 + 6) * U, L.x + wd / 2, 0]; below[3] = below[1] + hh; const above = [L.x - wd / 2, L.y - L.half - 22 * U, L.x + wd / 2, L.y - L.half - 11 * U];
    const own = boxes.findIndex((b, i) => Object.keys(POS)[i] === L.id), free = bx => !boxes.some((b, i) => i !== own && hit(bx, b)), spot = free(below) ? below : free(above) ? above : null; if (!spot) return; boxes.push(spot);
    put('text', { x: (spot[0] + spot[2]) / 2, y: spot[3] - 2.5 * U, 'font-size': 10.5 * U, 'stroke-width': 3 * U, class: 'overflow-count' }, L.text); });
  // patients moved to the next hospital today: a dashed arrow from the full hospital to where they went
  (L.moved[d] || []).forEach(m => { const a1 = E.map.sites.find(s => s.id === m.from), b1 = E.map.sites.find(s => s.id === m.to); if (!a1 || !b1 || !(X.inFocus(a1.trust) || X.inFocus(b1.trust))) return; moved += m.n;
    const p = pos(m.from), q = pos(m.to); put('path', { d: 'M' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + 'L' + q[0].toFixed(1) + ',' + q[1].toFixed(1), class: 'moved' }); });
  while (gDay.childNodes.length > dayN) gDay.lastChild.remove();
  const area = state.focus ? X.TRUSTS[state.focus] + ' trust area · ' : '';
  $('status').textContent = area + (X.dateLabel ? X.dateLabel(d) : dateOf(d)) + ' · ' + (load ? Math.round(long / load * 100) : 0) + '% of A&E patients waiting over 12 hours on this day · ' + fmt(queue) + ' waiting in A&E beyond what it can see · ' + fmt(moved) + ' moved to another hospital today · ambulances: Category 1 ' + (a.resp1 || '–') + ' min, Category 2 ' + (a.resp2 || '–') + ' min · ' + X.count(amb, 'ambulance') + ' queuing outside A&E (' + fmt(a.lost_hours || 0) + ' crew hours lost today) · ' + (hot ? hot + ' hospital' + (hot > 1 ? 's' : '') + ' running hot (over 100%) · ' : '') + fmt(held) + ' beds held by patients waiting for care' + ((L.ob[d] || {}).in_hospital ? ' · ' + X.count(L.ob[d].in_hospital, 'outbreak patient') + ' in hospital' + (L.ob[d].waiting_for_bed ? ', ' + fmt(L.ob[d].waiting_for_bed) + ' of them waiting in A&E for a bed' : '') : '') + ((L.mh[d] || {}).waiting_in_ae ? ' · ' + X.count(L.mh[d].waiting_in_ae, 'person', 'people') + ' in a mental health crisis waiting in A&E for a psychiatric bed' : '') + (L.list[d] ? ' · ' + fmt(L.list[d].n) + ' on the planned-surgery waiting list' + (L.list[d].cancelled_for_beds ? ' (' + L.list[d].cancelled_for_beds + ' operations cancelled today for lack of a bed)' : '') : '') + ((L.gp[d] || {}).unmet ? ' · ' + fmt(L.gp[d].unmet) + ' people could not see a GP, ' + fmt(L.gp[d].to_ae) + ' went to A&E instead' : '');
  $('statusDate').textContent = X.dateLabel ? X.dateLabel(d) : dateOf(d); $('statusKey').textContent = area + (X.statusKey ? X.statusKey(d) : (load ? Math.round(long / load * 100) : 0) + '% of A&E patients waiting over 12 hours on this day' + (hot ? ' · ' + hot + ' hospital' + (hot > 1 ? 's' : '') + ' over 100% full' : ''));
  const pb = $('btnPause'), pk = state.playing ? 'pause' : 'play'; if (pb.dataset.key !== pk) { pb.dataset.key = pk; pb.innerHTML = I.label(pk, state.playing ? 'Pause' : 'Play', true); pb.dataset.tip = state.playing ? 'Pause' : 'Play'; }
  $('topDate').textContent = $('statusDate').textContent; $('topScore').textContent = (load ? Math.round(long / load * 100) : 0) + '% over 12 h' + (X.topPar ? X.topPar(d) : ''); $('topScore').title = 'A&E patients waiting over 12 hours on the day shown';
  document.querySelectorAll('.speed').forEach(b => { b.classList.toggle('on', speedOf(b.dataset.speed) === state.speed); b.setAttribute('aria-pressed', speedOf(b.dataset.speed) === state.speed ? 'true' : 'false'); });
}
// The waiting times grade is made of three waits. Tapping the grade shows each part, its weight and how it compares with NI today.
function partsHtml(g) { if (!g.parts) return ''; const P = g.parts, pc = v => (v * 100).toFixed(1) + '%', line = (name, p, show) => '<tr><td>' + name + '</td><td>' + show(p.you) + '</td><td>' + show(p.ni_today) + '</td><td>x' + p.ratio.toFixed(2) + '</td><td>' + Math.round(p.weight * 100) + '%</td></tr>';
  return '<div id="waitsParts"' + (state.showParts ? '' : ' hidden') + '><table><tr><th>Waiting times is three waits</th><th>You</th><th>NI today</th><th>Ratio</th><th>Weight</th></tr>' + line('A&E patients over 12 hours', P.ae_over_12_hours, pc) + line('Planned-surgery waiting list (average size)', P.planned_list, fmt) + line('Days a year waited in A&E for a psychiatric bed', P.psychiatric_bed_waits, fmt)
    + '</table><p class="soft">Weighted ratio x' + g.ratio.toFixed(2) + ' gives grade ' + g.grade + '. The weights are assumptions (grade D in the data bank), not evidence: the A&E wait and the planned list count equally.</p></div>'; }
// The report for one trust area (A8): what its hospitals did over the run, read from the log.
X.areaReport = function (trust) { const L = state.run.log; let long = 0, load = 0, over = 0, hotD = 0, moved = 0, days = 0; const lvl = [0, 0, 0];
  for (let d = 0; d <= Math.min(X.lastDay(), L.days - 1); d++) { const W = L.ward[d] || {}; let any = false; Object.keys(W).forEach(id => { if (siteTrust(id) !== trust) return; any = true; const w = W[id]; long += w.long; load += w.ed[0]; if (w.ed[3] > 0) over++; if (w.hot > 0) hotD++; lvl[X.healthOf(w).level]++; }); (L.moved[d] || []).forEach(m => { if (siteTrust(m.from) === trust) moved += m.n; }); if (any) days++; }
  const t = lvl[0] + lvl[1] + lvl[2] || 1;
  return '<div id="areaReport"><h3>' + X.TRUSTS[trust] + ' trust area</h3><p>' + (load ? (long / load * 100).toFixed(1) : '0') + '% of its A&E patients waited over 12 hours. Its hospitals were comfortable on ' + Math.round(lvl[0] / t * 100) + '% of hospital-days, stretched on ' + Math.round(lvl[1] / t * 100) + '% and overflowing on ' + Math.round(lvl[2] / t * 100) + '%. A&E overflowed on ' + fmt(over) + ' hospital-days; hospitals ran over 100% full on ' + fmt(hotD) + '; ' + fmt(moved) + ' patients were moved out to another hospital for a bed.</p><p class="soft">The four grades below are for the whole of Northern Ireland: deaths, costs and fairness are not split by trust in the engine.</p></div>'; };
// One headline score: the four grades as one number out of 100 (the grade points the rank is read from, rescaled; all four
// grades level with NI today is 50). Nothing new is weighed: it is sc.points, shown.
X.scoreOf = sc => Math.round(sc.points / 4 * 100);
X.scoreLine = sc => 'Score <b>' + X.scoreOf(sc) + '</b> of 100 · ' + (X.parLabel || 'NI today') + ' scores 50';
function replayPanel(box) { const R = state.run, s = R.res.summary, sc = R.res.score, f = s.firsts.ae_overflow;
  if (state.report || !state.sel) { box.innerHTML = (state.focus ? X.areaReport(state.focus) : '') + '<p class="report-kicker">Report after ' + X.count(s.years, 'year') + '</p><h2 class="report-head" id="reportHead">' + (X.reportHead ? X.reportHead(R) : sc.rank) + '</h2>' + (X.reportHead ? '' : '<p class="score-line" id="scoreLine">' + X.scoreLine(sc) + '</p>') + (R.res.card ? '<p id="cardLine">' + R.res.card.line + '</p>' : '') + (X.reportTop ? X.reportTop(R) : '') + '<table><tr><th></th><th>Grade</th><th>You</th><th>' + (X.parLabel || 'NI today') + '</th></tr>' + Object.keys(sc.grades).map(k => { const g = sc.grades[k], sh = v => k === 'waits' ? (v * 100).toFixed(1) + '%' : k === 'cost' ? '£' + fmt(v) : k === 'fairness' ? v.toFixed(2) : fmt(v); return '<tr><td>' + g.label + '<br><span class="soft">' + g.unit + '</span></td><td class="grade' + (k === 'waits' ? ' tappable' : '') + '" id="grade_' + k + '">' + g.grade + '</td><td>' + sh(g.you) + '</td><td>' + X.figRule('R13,R14,R21', sh(g.ni_today), 'Northern Ireland\'s real network run through the same model and the same ten years. The model is checked against real figures on the Sources and method sheet.') + '</td></tr>'; }).join('') + '</table><p class="soft">In every row a lower number is better. Grades run from A (much better than ' + (X.parLabel || 'NI today') + ') to E.</p>' + partsHtml(sc.grades.waits) + (X.reportAfter ? X.reportAfter(R) : '');
    // The first screen tells the story: the result, the score, the four grades and Share. The rest (what happened, year by
    // year and service by service) folds away under one line, open on a tap (clutter review).
    const more = (X.reportMoreTop ? X.reportMoreTop(R) : '') + '<p id="firstOverflow">' + (f ? '<b>A&E first overflowed on ' + dateOf(f.d) + ' at ' + siteName(f.at) + '.</b> ' + C.whyText(f) : 'A&E never overflowed.') + '</p>'
      + (R.res.card ? '<p id="legacyLine"><b>' + R.res.card.legacy.replace(/^Legacy: /, 'Legacy: </b>') + '</p>' : '')
      + (X.reportExtra ? X.reportExtra(R) : '') + '<p class="soft">Key moments: ' + (R.log.firsts.map(e => (FIRST_TEXT[e.what] || e.what) + ' (' + dateOf(e.d) + (e.at ? ', ' + siteTag(e.at) : '') + ')').join('; ') || 'none') + '.</p><p class="soft">Tap a hospital to see its day. Tap the waiting times grade to see its three parts. Tap a trust area on the map to see its own report. Grades compare your system with Northern Ireland\'s real network run through the same 10 years.</p>';
    const gw = $('grade_waits'); if (gw) { gw.title = 'Tap to see the three waits'; gw.onclick = () => { state.showParts = !state.showParts; $('waitsParts').hidden = !state.showParts; }; } if (X.reportFoot) X.reportFoot(box, R);
    const fold = document.createElement('details'); fold.className = 'more report-more'; fold.id = 'reportMore'; fold.open = !!state.reportMore; fold.innerHTML = '<summary>What happened over the ' + (s.years === 1 ? 'year' : X.count(s.years, 'year')) + '</summary>' + more;
    fold.addEventListener('toggle', () => { state.reportMore = fold.open; }); box.appendChild(fold); return; } /* the fold stays open across redraws once opened */
  X.dayPanel(box); const b = document.createElement('button'); b.textContent = 'Show report'; b.onclick = () => { state.sel = null; state.report = true; draw(); }; box.appendChild(b);
}
// one hospital on the day being replayed
// ---- B2: the hospital cut open. A&E with the people in it, the wards bed by bed, intensive care, maternity and the
// ambulances held outside. Every figure is the day's log for this hospital; the numbers under it can be tapped.
function cutaway(w, H) { const edNow = w.ed[0], edCap = w.ed[1], board = w.ed[2] || 0, gOcc = w.g[0], gBeds = w.g[1], held = w.g[2] || 0, closed = w.closed || 0, vans = Math.round((w.amb || [0])[0]);
  const per = [1, 2, 5, 10, 20].find(k => Math.max(gOcc, gBeds) / k <= 132) || 20, cols = 12, cell = 12, x0 = 118, y0 = 24;
  const nBeds = Math.round(gBeds / per), nOcc = Math.round(Math.min(gOcc, gBeds) / per), nHeld = Math.min(nOcc, Math.round(held / per)), nClosed = Math.min(nBeds - nOcc > 0 ? nBeds - nOcc : 0, Math.round(closed / per)), nOver = Math.round(Math.max(0, gOcc - gBeds) / per), rows = Math.ceil(nBeds / cols), wardH = rows * cell + 6;
  let g = '', i; for (i = 0; i < nBeds; i++) { const cls = i < nHeld ? 'held' : i < nOcc ? 'used' : i >= nBeds - nClosed ? 'shut' : 'free'; g += '<rect class="cut-bed ' + cls + '" x="' + (x0 + 4 + (i % cols) * cell) + '" y="' + (y0 + 4 + Math.floor(i / cols) * cell) + '" width="9" height="9"/>'; }
  const overRows = Math.ceil(nOver / cols); for (i = 0; i < nOver; i++) g += '<rect class="cut-bed over" x="' + (x0 + 4 + (i % cols) * cell) + '" y="' + (y0 + wardH + 8 + Math.floor(i / cols) * cell) + '" width="9" height="9"/>';
  const small = (label, occ, beds, x, y) => { const k = [1, 2, 5].find(q => beds / q <= 24) || 5, n = Math.round(beds / k), o = Math.round(Math.min(occ, beds) / k); let t = '<text class="cut-label" x="' + x + '" y="' + (y - 4) + '">' + label + '</text>'; for (let j = 0; j < n; j++) t += '<rect class="cut-bed ' + (j < o ? 'used' : 'free') + '" x="' + (x + (j % 12) * cell) + '" y="' + (y + Math.floor(j / 12) * cell) + '" width="9" height="9"/>'; return { t, h: Math.ceil(n / 12) * cell }; };
  const yOver = y0 + wardH + (nOver ? overRows * cell + 14 : 6), icu = w.i && w.i[1] ? small('Intensive care', w.i[0], w.i[1], x0 + 4, yOver + 14) : { t: '', h: -14 }, mat = w.m && w.m[1] ? small('Maternity', w.m[0], w.m[1], x0 + 4, yOver + 14 + icu.h + 18) : { t: '', h: -18 }, total = yOver + 14 + icu.h + 18 + mat.h + 8;
  // A&E: one dot a person up to the cap; people waiting for a bed are ringed
  const dotPer = [1, 2, 5, 10].find(k => edNow / k <= 70) || 10, nDots = Math.round(edNow / dotPer), nBoard = Math.min(nDots, Math.round(board / dotPer)), room = Math.round(edCap / dotPer); let dots = '';
  for (i = 0; i < nDots; i++) dots += '<circle class="cut-dot' + (i < nBoard ? ' board' : '') + (i >= room ? ' beyond' : '') + '" cx="' + (36 + (i % 7) * 10) + '" cy="' + (y0 + 12 + Math.floor(i / 7) * 10) + '" r="3"/>';
  let v = ''; for (i = 0; i < Math.min(6, vans); i++) v += '<rect class="van" x="6" y="' + (y0 + 6 + i * 12) + '" width="16" height="8" rx="2"/><rect class="van-cab" x="17" y="' + (y0 + 8 + i * 12) + '" width="3" height="3"/>';
  const hgt = Math.max(total, y0 + 20 + Math.ceil(nDots / 7) * 10 + 10);
  const why = 'From this hospital\'s log for the day: the model\'s result, not a published figure.';
  return '<svg class="cutaway" id="cutaway" viewBox="0 0 280 ' + hgt + '" role="img" aria-label="Inside the hospital today"><rect class="cut-wall" x="28" y="' + (y0 - 6) + '" width="244" height="' + (hgt - y0 + 2) + '"/><line class="cut-part" x1="110" x2="110" y1="' + (y0 - 6) + '" y2="' + (hgt - 4) + '"/>'
    + '<text class="cut-label" x="34" y="' + (y0 - 10) + '">A&amp;E</text><text class="cut-label" x="' + (x0 + 4) + '" y="' + (y0 - 10) + '">Wards</text>' + (nOver ? '<text class="cut-label over" x="' + (x0 + 4 + Math.min(nOver, cols) * cell + 4) + '" y="' + (y0 + wardH + 16) + '">escalation beds</text>' : '') + v + dots + g + icu.t + mat.t + '</svg>'
    + '<p class="cut-key soft"><span class="sw used"></span> bed in use <span class="sw held"></span> held by someone waiting for care <span class="sw free"></span> free' + (nClosed ? ' <span class="sw shut"></span> closed' : '') + (nOver ? ' <span class="sw over"></span> escalation' : '') + (per > 1 ? ' · each square is ' + per + ' beds' : '') + (dotPer > 1 ? ' · each dot is ' + dotPer + ' people' : '') + '</p>'
    + '<p class="cut-nums">A&E: ' + X.figRule('R13', fmt(edNow) + ' people', why) + ', room to see ' + fmt(edCap) + (board ? '; ' + X.figRule('R13', fmt(board) + ' waiting for a bed', why) : '') + '. Wards: ' + X.figRule('R13', fmt(gOcc) + ' of ' + fmt(gBeds) + ' beds', why) + (held ? ', ' + X.figRule('R24', fmt(held) + ' held', 'Beds held by people who are well enough to leave but are waiting for a care home place or care at home (rule R24).') : '') + '. ' + (vans ? X.figRule('R20', X.count(vans, 'ambulance') + ' held outside', 'Ambulances waiting to hand over, on average today (rule R20).') + '.' : 'No ambulances held.') + '</p>'; }
X.dayPanel = function (box) { const R = state.run, w = R.log.ward[state.day][state.sel], o = R.log.over[state.day][state.sel]; if (!w) { box.innerHTML = '<p>Tap a hospital.</p>'; return; }
  const H = X.healthOf(w), out = (R.log.moved[state.day] || []).filter(m => m.from === state.sel), inn = (R.log.moved[state.day] || []).filter(m => m.to === state.sel);
  box.innerHTML = '<h2>' + siteName(state.sel) + '</h2><p class="soft">' + (X.dateLabel ? X.dateLabel(state.day) : dateOf(state.day)) + '</p>'
    + '<p id="healthLine"><b>' + HEALTH[H.level][0].toUpperCase() + HEALTH[H.level].slice(1) + '</b> (pressure ' + Math.round(H.value * 100) + ' of 100' + (H.level === 2 ? '' : '; at 100 it is overflowing') + '). <button class="small" id="btnHealthWhy">What does this mean?</button></p>'
    + '<div id="healthWhy"' + (state.showHealth ? '' : ' hidden') + ' class="soft"><p>The bar above each hospital shows how hard pressed it is: the longer the bar, the worse. <b>Comfortable</b>: beds under ' + X.fig('p12_occ0', Math.round(D.n('p12_occ0') * 100) + '%') + ' full, where waits stay short. <b>Stretched</b>: beds fuller than that, so A&E patients start to wait for a bed. <b>Overflowing</b>: A&E cannot see everyone, patients are waiting in A&E for a bed, or the hospital is over 100% on escalation beds.</p>'
    + '<p>When a hospital overflows its patients go three places: they <b>queue</b> in A&E (today ' + H.queue + '), <b>ambulances are held</b> outside waiting to hand over (today ' + H.vans + ' on average, a handover taking about ' + ((w.amb || [0, 0])[1]) + ' minutes), and patients are <b>moved to the next hospital</b> with a bed (today ' + out.reduce((a, m) => a + m.n, 0) + (out.length ? ', to ' + out.map(m => siteTag(m.to)).join(', ') : '') + '; dashed arrows on the map).' + (inn.length ? ' It took in ' + inn.reduce((a, m) => a + m.n, 0) + ' from ' + inn.map(m => siteTag(m.from)).join(', ') + '.' : '') + '</p></div>' + cutaway(w, H) + '<table>'
    + '<tr><td>A&E</td><td>' + w.ed[0] + ' patients, room to see ' + w.ed[1] + (w.ed[3] ? '<br><b>' + w.ed[3] + ' more than it could see</b>' : '') + (w.ed[2] ? '<br>' + w.ed[2] + ' waiting in A&E for a bed' : '') + '</td></tr>'
    + '<tr><td>General beds</td><td>' + w.g[0] + ' of ' + w.g[1] + ' full' + (w.hot ? '<br><b id="hotLine">Running hot: ' + w.hot + ' patients in escalation beds (' + Math.round(w.g[0] / w.g[1] * 100) + '%).</b> Patients admitted today face a higher risk, and nurses each carry more patients, covered by agency staff at a premium' : '') + (w.g[2] ? '<br>' + w.g[2] + ' held by patients waiting for a care home place or home care' : '') + '</td></tr><tr><td>Intensive care</td><td>' + w.i[0] + ' of ' + w.i[1] + '</td></tr>' + (w.list && (w.list[0] + w.list[1] > 0 || w.s[1] > 0) ? '<tr><td>Planned surgery</td><td id="plannedLine">' + w.ops[0] + ' stays and ' + w.ops[1] + ' day cases done today' + (w.ops[2] ? '<br><b>' + w.ops[2] + ' cancelled: emergencies had the beds</b>' : '') + '<br>' + fmt(w.list[0] + w.list[1]) + ' waiting here' + (w.s[1] ? '<br>Planned-surgery beds: ' + w.s[0] + ' of ' + w.s[1] : '') + '</td></tr>' : '') + '<tr><td>Maternity</td><td>' + w.m[0] + ' of ' + w.m[1] + '</td></tr>'
    + '<tr><td>Over 12 hours</td><td>' + X.figRule('R13', w.long + ' patients', 'Patients who waited over 12 hours in A&E today. The model works this out from how full the beds are.') + '</td></tr>' + (w.mh ? '<tr><td>Mental health</td><td id="mhLine">' + w.mh + ' people in crisis waiting here for a psychiatric bed</td></tr>' : '') + '<tr><td>Ambulances outside</td><td>' + (w.amb ? w.amb[0] + ' waiting on average today; a handover takes about ' + X.figRule('R20,R21', w.amb[1] + ' minutes', 'How long a crew waits to hand a patient over today. The model works this out from how full A&E is.') : '–') + '</td></tr></table>' + (o ? '<p><b>Why A&E overflowed today.</b> ' + C.whyText(o) + '</p>' : '');
  $('btnHealthWhy').onclick = () => { state.showHealth = !state.showHealth; $('healthWhy').hidden = !state.showHealth; };
};
X.backToPlan = function () { state.mode = 'plan'; state.playing = false; state.report = false; $('banner').hidden = true; state.sel = null; draw(); };
$('btnPlay').onclick = () => { if (state.mode === 'plan') play(); else (X.backHandler || X.backToPlan)(); };
$('btnToday').onclick = () => X.load(E.par);
$('btnClear').onclick = () => X.confirm('Clear the board? Everything you have placed is removed and its full cost refunded. You can undo this.', 'Clear the board', 'Keep it', () => X.load({ nodes: [] }));
$('btnUndo').onclick = () => X.undo();
$('btnPause').onclick = () => { state.playing = !state.playing; $('banner').hidden = true; if (state.day >= X.lastDay() && state.playing) { if (X.onEnd && state.run.log.until != null) { X.onEnd(); return; } state.day = 0; } draw(); tick(); };
$('btnSkip').onclick = () => { if (!state.run) return; if (X.onSkip) { X.onSkip(); return; } state.day = X.lastDay(); state.seenFirst = true; state.playing = false; $('banner').hidden = true; if (X.onEnd) X.onEnd(); else state.report = true; draw(); };
$('btnJump').onclick = () => { const f = state.run.res.summary && state.run.res.summary.firsts.ae_overflow; if (!f) return; state.day = f.d; state.playing = false; state.seenFirst = true; state.sel = f.at; state.report = false; showBanner(f); draw(); };
$('scrub').oninput = e => { state.day = Math.min(+e.target.value, X.lastDay()); state.playing = false; state.report = false; draw(); };
document.querySelectorAll('.speed').forEach(b => { b.onclick = () => { state.speed = speedOf(b.dataset.speed); if (!state.playing && state.mode === 'replay') { state.playing = true; tick(); } draw(); }; });
$('speed').onchange = e => { state.speed = +e.target.value; };
// the sheet's height by hand for the modes that ask (kept from the old tray): tall = full
X.tray = function (tall) { if (tall) Sheet.set('full'); else if (Sheet.state === 'full') Sheet.set('half'); };
X.sheet = Sheet;
Sheet.on((st, was, resized) => { if (resized && state.game !== 'menu' && Sheet.mode === 'side') { clearTimeout(rz); rz = setTimeout(draw, 60); } }); // the map's room changed
X.skipLabel = t => { $('btnSkip').innerHTML = I.label('skip', t || 'Skip to end', true); $('btnSkip').title = t || 'Skip to the end'; $('btnSkip').dataset.tip = t || 'Skip to end'; }; X.skipLabel(); $('btnMenu').innerHTML = I.label('menu', 'Menu', true); $('btnSettings').innerHTML = I.label('settings', 'Settings', true);
$('scrub')._bubble = d => (X.dateLabel ? X.dateLabel(d) : dateOf(d));
$('statusKey').onclick = () => { const s = $('status'); s.hidden = !s.hidden; $('statusKey').setAttribute('aria-expanded', s.hidden ? 'false' : 'true'); };
X.STEP = STEP; X.draw = draw; X.play = play; X.D = D; X.E = E; X.fmt = fmt; X.money = money; X.EMPTY = EMPTY;
window.addEventListener('load', () => { if (X.boot) X.boot(); else { state.game = 'design'; draw(); } });
})();

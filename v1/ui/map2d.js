// The 2D map's camera (the paper-map theme and the fallback when a device cannot run the 3D board): pan with one finger
// or the mouse, zoom with a pinch, the wheel or + and −, a flicked pan glides on and slows; the compass (or Escape, or
// pinching right out) goes back to all of Northern Ireland. On a phone the top bar hides while the map is dragged.
// Place names are lettered like a map: counties in spaced small capitals, water in italics, towns sized by population.
(function () {
'use strict';
const X = window.CatchmentV1UI, state = X.state, svg = X.svg, V = X.view, M = window.CatchmentMotion, I = window.CatchmentIcons, $ = id => document.getElementById(id);
const FULL = V.full, MAX_ZOOM = 6;
const live = () => state.game !== 'menu' && !$('map').hidden && !(X.board && X.board.active);
// clamp a view inside the whole map (no smaller than 1/6 of it, no larger than all of it)
function clamp(b) { const w = Math.max(FULL.width / MAX_ZOOM, Math.min(FULL.width, b.width)), h = w * FULL.height / FULL.width; if (w >= FULL.width - 0.5) return FULL;
  return { x: Math.max(FULL.x - w * 0.15, Math.min(FULL.x + FULL.width - w * 0.85, b.x)), y: Math.max(FULL.y - h * 0.15, Math.min(FULL.y + FULL.height - h * 0.85, b.y)), width: w, height: h }; }
const scale = () => { const r = svg.getBoundingClientRect(), c = V.current(); return Math.max(c.width / Math.max(1, r.width), c.height / Math.max(1, r.height)); }; // map units per screen pixel
const toMap = (cx, cy) => { const p = svg.createSVGPoint(); p.x = cx; p.y = cy; return p.matrixTransform(svg.getScreenCTM().inverse()); };
let redrawT = null;
const settle = () => { clearTimeout(redrawT); redrawT = setTimeout(() => { compass(); if (live()) X.draw(); }, 140); }; // marks are sized for the screen, so they are redrawn once the camera rests
function zoomAt(cx, cy, factor) { const c = V.current(), p = toMap(cx, cy), w = c.width / factor, k = w / c.width; V.set(clamp({ x: p.x - (p.x - c.x) * k, y: p.y - (p.y - c.y) * k, width: w, height: c.height * k })); settle(); }
function compass() { const b = $('btnCompass'); if (!b) return; const show = live() && (!V.isFull() || !!state.focus) && !(X.board && X.board.active); if (!(X.board && X.board.active)) b.hidden = !show; }

// ---- pointers: one finger pans, two pinch
const pts = new Map(); let pan = null, pinch = null, moved = 0, glide = null, lastDrag = -1e9;
V.dragged = () => performance.now() - lastDrag < 300;
svg.addEventListener('pointerdown', ev => { if (!live() || ev.button > 0) return; pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); if (glide) { glide.stop = true; glide = null; }
  if (pts.size === 1) { pan = { x: ev.clientX, y: ev.clientY, samples: [[performance.now(), ev.clientX, ev.clientY]], on: false }; moved = 0; }
  else if (pts.size === 2) { const a = Array.from(pts.values()); pinch = { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) }; pan = null; } });
window.addEventListener('pointermove', ev => { if (!pts.has(ev.pointerId)) return; const was = pts.get(ev.pointerId); pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (pinch && pts.size === 2) { const a = Array.from(pts.values()), d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (pinch.d > 0 && d > 0) zoomAt((a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2, d / pinch.d); pinch.d = d; lastDrag = performance.now(); return; }
  if (!pan) return; moved += Math.hypot(ev.clientX - was.x, ev.clientY - was.y); if (!pan.on) { if (moved < 6 || V.isFull()) return; pan.on = true; document.body.classList.add('bar-away', 'map-moving'); }
  const s = scale(), c = V.current(); V.set(clamp({ x: c.x - (ev.clientX - was.x) * s, y: c.y - (ev.clientY - was.y) * s, width: c.width, height: c.height })); pan.samples.push([performance.now(), ev.clientX, ev.clientY]); if (pan.samples.length > 5) pan.samples.shift(); lastDrag = performance.now(); });
function up(ev) { if (!pts.has(ev.pointerId)) return; pts.delete(ev.pointerId); if (pts.size < 2) pinch = null;
  if (pan && pan.on && pts.size === 0) { const a = pan.samples[0], b = pan.samples[pan.samples.length - 1], dt = Math.max(1, b[0] - a[0]); let vx = (b[1] - a[1]) / dt, vy = (b[2] - a[2]) / dt; // px a ms
    if (performance.now() - b[0] < 80 && Math.hypot(vx, vy) > 0.25 && !M.reduced()) { const g = glide = { stop: false }; let last = performance.now(); // momentum: the pan glides on and slows down
      const step = t => { if (g.stop) return; const dt2 = Math.min(40, t - last); last = t; const s = scale(), c = V.current(); V.set(clamp({ x: c.x - vx * dt2 * s, y: c.y - vy * dt2 * s, width: c.width, height: c.height })); const k = Math.exp(-dt2 / 220); vx *= k; vy *= k; if (Math.hypot(vx, vy) > 0.02) requestAnimationFrame(step); else { glide = null; settle(); } }; requestAnimationFrame(step); }
    else settle(); }
  if (pts.size === 0) { pan = null; setTimeout(() => document.body.classList.remove('bar-away', 'map-moving'), 250); } }
window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
svg.addEventListener('wheel', ev => { if (!live()) return; ev.preventDefault(); zoomAt(ev.clientX, ev.clientY, Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.01 : 0.0018))); }, { passive: false });

// ---- keys: arrows pan, + and − zoom (when nothing that takes typing has the focus)
document.addEventListener('keydown', ev => { if (!live() || (X.board && X.board.active) || ev.altKey || ev.ctrlKey || ev.metaKey) return; const t = ev.target; if (t && t.closest && t.closest('input, select, textarea, [contenteditable]')) return; if (/^(dialog|settings|sheet)$/.test(document.body.dataset.layer || '')) return; /* a page or a question is open; the menu and a year-end panel leave the map live */
  const c = V.current(), r = svg.getBoundingClientRect(), step = c.width * 0.12;
  if (ev.key === '+' || ev.key === '=') zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1.25);
  else if (ev.key === '-' || ev.key === '_') zoomAt(r.left + r.width / 2, r.top + r.height / 2, 0.8);
  else if (ev.key.indexOf('Arrow') === 0 && !V.isFull() && !(t && t.closest && t.closest('button, [role=button], [tabindex]'))) { const dx = ev.key === 'ArrowLeft' ? -step : ev.key === 'ArrowRight' ? step : 0, dy = ev.key === 'ArrowUp' ? -step : ev.key === 'ArrowDown' ? step : 0; V.to(clamp({ x: c.x + dx, y: c.y + dy, width: c.width, height: c.height })); settle(); ev.preventDefault(); } });

// ---- the compass: back to all of Northern Ireland
const cb = $('btnCompass'); cb.innerHTML = I.label('compass', 'All of Northern Ireland', true);
cb.addEventListener('click', () => { if (X.board && X.board.active) return; if (state.focus) X.setFocus(null); else { V.to(null); settle(); } setTimeout(compass, 600); });
const setFocus = X.setFocus; X.setFocus = function (t) { setFocus(t); compass(); };
const esc = X.closeTop; // (keys.js loads later and takes Escape; a zoomed 2D map resets after the layers and the focus)
X.resetView = () => { if (!V.isFull() && !state.focus) { V.to(null); settle(); return true; } return false; };

// ---- place names, lettered like a map. Positions are longitude and latitude; they sit under the marks.
const NAMES = [
  { t: 'Lough Neagh', lon: -6.42, lat: 54.615, k: 'water', s: 11 }, { t: 'Lower Lough Erne', lon: -7.83, lat: 54.5, k: 'water', s: 9 }, { t: 'Strangford Lough', lon: -5.6, lat: 54.47, k: 'water', s: 9 },
  { t: 'Antrim', lon: -6.15, lat: 54.98, k: 'county', s: 13 }, { t: 'Down', lon: -5.98, lat: 54.31, k: 'county', s: 13 }, { t: 'Armagh', lon: -6.63, lat: 54.25, k: 'county', s: 13 }, { t: 'Tyrone', lon: -7.12, lat: 54.62, k: 'county', s: 13 }, { t: 'Fermanagh', lon: -7.62, lat: 54.3, k: 'county', s: 13 }, { t: 'Londonderry', lon: -6.82, lat: 54.92, k: 'county', s: 13 }
];
const g = X.el('g', { class: 'places', 'aria-hidden': 'true' }); svg.insertBefore(g, svg.querySelector('g')); // above the land, water and roads; under every mark
NAMES.forEach(n => { const p = X.px(n.lon, n.lat), t = X.el('text', { x: p[0].toFixed(1), y: p[1].toFixed(1), 'text-anchor': 'middle', 'font-size': n.s, 'stroke-width': 2.5, class: 'place ' + n.k }, g); t.textContent = n.t; t.dataset.size = n.s; });
// names never fall below about 9 px on the screen (any larger and they collide on a phone): they grow in map units as the map gets smaller
function sizeNames() { const u = X.unit(); g.querySelectorAll('text').forEach(t => { const s = Math.max(+t.dataset.size, 8.5 * u); t.setAttribute('font-size', s.toFixed(1)); t.setAttribute('stroke-width', (s * 0.2).toFixed(1)); }); }
const draw0 = X.draw; X.draw = function () { draw0.apply(this, arguments); sizeNames(); };
})();

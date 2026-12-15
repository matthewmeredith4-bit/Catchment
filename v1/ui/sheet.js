// The bottom sheet (design build, 5 Dec 2026). Everything the player reads or chooses lives in it.
// On phones and tablets it is a sheet at the bottom with three heights (peek, half, full) plus "hidden" (only its
// grip shows). It follows the finger 1:1, snaps by flick velocity as well as position, rubber-bands past its ends,
// dims the map slightly when full, and scrolls inside only when full. On wide screens it is a panel on the right
// with the same states: a thin strip (peek), the panel (half) and a wide panel (full).
// Layers (the menu, a decision round, a long page, a confirmation, settings, an info card) are elements inside the
// sheet that other code shows by clearing their `hidden` attribute; the sheet watches for that and sizes itself.
(function () {
'use strict';
const M = window.CatchmentMotion, $ = id => document.getElementById(id);
const el = $('side'), handle = $('trayHandle'), head = $('sheetHead'), body = $('sheetBody'), scrim = $('scrim'), tray = $('tray');
const ORDER = ['hidden', 'peek', 'half', 'full'];
// the sheet itself never scrolls (its body and layers do): focus moving to something inside it must not shift it out of place
el.addEventListener('scroll', () => { if (el.scrollTop) el.scrollTop = 0; if (el.scrollLeft) el.scrollLeft = 0; });
// nor does the page: the part of the sheet below the screen must not let focus or a script scroll the top bar and map away
const pin = () => { const d = document.scrollingElement || document.documentElement; if (d.scrollTop || d.scrollLeft) window.scrollTo(0, 0); if (document.body.scrollTop) document.body.scrollTop = 0; };
window.addEventListener('scroll', pin, { passive: true }); document.body.addEventListener('scroll', pin, { passive: true });
// layers, top-most first. modal: covers the head too and blocks what is behind it. state: the height it asks for.
const LAYERS = [
  { id: 'dialog', modal: true, state: 'fit' }, { id: 'settings', modal: true, state: 'fit' }, { id: 'sheet', modal: true, state: 'full' },
  { id: 'decision', cover: true, state: 'half' }, { id: 'menu', gone: true, state: 'gone' }, /* the menu's buttons are on the map: the sheet steps right off the screen */ { id: 'infocard', modal: false, state: 'fit' }
];
const S = { state: 'half', mode: 'bottom', size: 0, layer: null, base: 'half', listeners: [], dragging: false };
let anim = null, fitSize = 0, lastSettled = -1;

// the screen size and the sheet's CSS sizes are read once and again on a resize, not on every frame: reading them after the
// day's panel has been rewritten forces the browser to lay the page out again (it was most of a 2D frame on a slowed phone)
let VW = window.innerWidth, VH = window.innerHeight, CSS = {};
const vw = () => VW, vh = () => VH;
const cssPx = name => CSS[name] != null ? CSS[name] : (CSS[name] = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0);
const remeasure = () => { VW = window.innerWidth; VH = window.innerHeight; CSS = {}; };
const sideMode = () => vw() >= 1000 || (vh() <= 520 && vw() >= 560);
function sizes() {
  if (S.mode === 'side') { const narrow = vw() < 1000, half = narrow ? Math.round(vw() * 0.46) : cssPx('--side'); return { gone: 0, hidden: cssPx('--strip'), peek: cssPx('--strip'), half, full: narrow ? half : Math.min(cssPx('--side-wide'), Math.round(vw() * 0.5)) }; }
  const full = Math.round(vh() * 0.92), peek = document.body.classList.contains('replaying') ? 108 : cssPx('--peek');
  return { gone: 0, hidden: 22, peek, half: Math.max(peek + 60, Math.round(vh() * 0.45)), full };
}
const sizeOf = st => st === 'fit' ? fitSize : sizes()[st];

// ---- applying a size: the sheet's own box is always its full size; a transform shows `size` of it
function apply(size) {
  S.size = size; const z = sizes();
  if (S.mode === 'side') { el.style.transform = ''; el.style.width = size + 'px'; document.documentElement.style.setProperty('--sheet-w', size + 'px'); }
  else { el.style.width = ''; el.style.transform = 'translate3d(0,' + (clipSize - size) + 'px,0)'; } // pulled past full it lifts a little; its ::after fills the gap below
  // the tray rides on the sheet's top edge and fades out as the sheet passes half; the map dims as it nears full
  if (tray) { if (S.mode === 'side') { tray.style.transform = ''; tray.style.opacity = ''; tray.style.visibility = ''; } else { const over = Math.max(0, Math.min(1, (size - z.half - 4) / 40)); tray.style.transform = 'translate3d(0,' + (-size) + 'px,0)'; tray.style.opacity = String(1 - over); tray.style.visibility = over >= 1 ? 'hidden' : ''; } }
  const dim = S.mode === 'side' ? 0 : Math.max(0, Math.min(1, (size - z.half) / Math.max(1, z.full - z.half)));
  scrim.style.opacity = String(S.layer && S.layer.modal && S.layer.id !== 'menu' ? Math.max(dim, 0.6) : dim);
}
// how much of the sheet's content shows: set at the start of a move (the larger of the two) and when it settles
let clipSize = 0;
function clip(size) { clipSize = size; el.style.height = S.mode === 'side' ? '' : size + 'px'; apply(S.size); }

function settle(state, opts) {
  opts = opts || {}; const was = S.state; S.state = state; const target = sizeOf(state);
  el.dataset.state = state; document.body.dataset.sheet = state; handle.setAttribute('aria-expanded', state === 'hidden' || state === 'peek' ? 'false' : 'true');
  scrim.classList.toggle('on', (state === 'full' && S.mode !== 'side') || !!(S.layer && S.layer.modal && S.layer.id !== 'menu'));
  if (anim) anim.stop(); anim = null;
  if (S.mode !== 'side') document.documentElement.style.setProperty('--map-b', (Math.min(target, sizes().half) + (S.layer && (S.layer.id === 'menu' || S.layer.id === 'decision') ? 0 : 84)) + 'px');
  const done = () => { anim = null; S.size = target; clip(target); if (state !== 'full' && S.mode !== 'side') body.scrollTop = 0; S.listeners.forEach(f => f(state, was, target !== lastSettled)); lastSettled = target; };
  if (opts.instant || Math.abs(target - S.size) < 1) { done(); return; }
  if (S.mode !== 'side') clip(Math.max(target, S.size));
  anim = M.spring({ from: S.size, to: target, velocity: opts.velocity || 0, spring: M.SOFT, rest: 0.5, onUpdate: apply, onDone: done });
}

// ---- the public way to move it
function set(state, opts) {
  opts = opts || {}; if (ORDER.indexOf(state) < 0 && state !== 'fit') return;
  if (S.layer && S.layer.min && ORDER.indexOf(state) < ORDER.indexOf(S.layer.min)) state = S.layer.min;
  if (!S.layer) S.base = state;
  if (opts.user) { remember(state); if (window.CatchmentFeel) { window.CatchmentFeel.haptic('tick'); if (state !== S.state) window.CatchmentFeel.sound('slide'); } }
  settle(state, opts);
}
// what the game asks for in a given situation (`key`): applied only when the situation changes, so the player's own
// choice of height holds for as long as the situation does
let lastKey = null;
function want(key, state) {
  if (key === lastKey) return; lastKey = key;
  if (S.mode === 'side') { if (S.state === 'peek' && state !== 'peek' || S.state === 'hidden') { S.base = 'half'; if (!S.layer) settle('half'); } return; }
  S.base = state; if (!S.layer) settle(state);
}
function remember(state) { if (S.layer || !window.CatchmentFeel) return; const p = window.CatchmentFeel.prefs; p.set(S.mode === 'side' ? 'panel' : 'sheet', state); }
const remembered = () => { const p = window.CatchmentFeel && window.CatchmentFeel.prefs.get(S.mode === 'side' ? 'panel' : 'sheet'); return ORDER.indexOf(p) > 0 ? p : 'half'; };

// ---- layers: whichever known layer is showing, top-most first
function measureFit(layer) {
  const node = $(layer.id), z = sizes(); if (S.mode === 'side') return z.half;
  const headH = layer.modal ? 0 : head.offsetHeight; node.style.bottom = 'auto'; node.style.height = 'auto'; const h = node.offsetHeight; node.style.bottom = ''; node.style.height = ''; // its natural height, measured
  return Math.max(z.peek, Math.min(layer.modal ? z.full : z.half, headH + h + 12)); // a card never rises past half by itself (the tray and the alerts keep their room); drag it up for more
}
// `recs`: the changes that called it. With the same layer on top, a card that fits its content is measured again only when
// its own content changed, not when the day's panel underneath or the date in the head was rewritten; a change in the head's
// height is caught by the ResizeObserver below, which reports after the browser's own layout instead of forcing one.
const touches = (recs, nodes) => !recs || recs.some(r => nodes.some(n => n && (n === r.target || n.contains(r.target))));
function layers(recs) {
  const top = LAYERS.find(l => { const n = $(l.id); return n && !n.hidden; }) || null, was = S.layer;
  if ((top && top.id) === (was && was.id)) { if (top && top.state === 'fit' && touches(recs, [$(top.id)])) { const f = measureFit(top); if (Math.abs(f - fitSize) > 2 && S.state === 'fit') { fitSize = f; settle('fit'); } } return; }
  S.layer = top; el.dataset.layer = top ? top.id : ''; el.classList.toggle('layer-modal', !!(top && (top.modal || top.cover))); /* `cover`: the layer takes the whole sheet (no head above it) but the map stays live: the year-end panel */ document.body.dataset.layer = top ? top.id : '';
  LAYERS.forEach(l => { const n = $(l.id); if (n) { n.classList.toggle('layer-top', l === top); if (l === top) n.style.top = l.modal || l.cover ? '' : head.offsetHeight + 'px'; } }); // a card sits under the head: where the head ends is measured, not styled
  if (!top) { settle(S.base); return; }
  if (top.gone) { settle('gone'); return; }
  if (S.mode === 'side') { settle(top.state === 'full' ? 'full' : 'half'); return; }
  if (top.state === 'fit') { fitSize = measureFit(top); settle('fit'); } else settle(top.state);
  const n = $(top.id); if (n) n.scrollTop = 0;
}
if (window.ResizeObserver) { let headH = -1; new ResizeObserver(() => { const h = head.offsetHeight; if (h !== headH) { headH = h; if (S.layer && S.layer.state === 'fit' && !S.layer.modal) layers(); } }).observe(head); }
new MutationObserver(layers).observe(el, { attributes: true, attributeFilter: ['hidden'], subtree: true, childList: true });

// ---- dragging. Touch uses touch events (so a pull down from the top of a scrolled-to-top full sheet can be taken
// from the browser's own scrolling); mouse and pen use pointer events.
const drag = { on: false, id: null, x0: 0, y0: 0, size0: 0, state0: 'half', samples: [], scroller: null };
const FLICK = 250, PULL = 44; // px a second, and px: what counts as a flick, and as a deliberate pull
const nativeScroll = n => getComputedStyle(n).touchAction !== 'none';
const interactive = t => t.closest && t.closest('input, select, textarea, [contenteditable], .no-sheet-drag');
function scrollerOf(t) { for (let n = t; n && n !== el; n = n.parentNode) { if (n.nodeType === 1 && n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return n; } return null; }
// times come from the input events themselves, so a flick is read correctly even if the page was busy when it arrived
const stamp = ev => (ev && ev.timeStamp) || performance.now();
function start(x, y, target, ev) {
  if (interactive(target)) return false;
  drag.on = false; drag.armed = true; drag.x0 = x; drag.y0 = y; drag.size0 = S.size; drag.state0 = S.state === 'fit' ? nearest(S.size) : S.state; drag.samples = [[stamp(ev), S.mode === 'side' ? x : y]]; drag.scroller = scrollerOf(target); return true;
}
function move(x, y, ev) {
  if (!drag.armed) return;
  const d = S.mode === 'side' ? drag.x0 - x : drag.y0 - y, cross = S.mode === 'side' ? Math.abs(y - drag.y0) : Math.abs(x - drag.x0);
  if (!drag.on) {
    // a pull down from the top of content that scrolls: claim it on the very first move, or the browser (Safari on iOS
    // above all) starts its own scroll and later moves can no longer be taken back
    if (drag.scroller && S.mode !== 'side' && d < 0 && drag.scroller.scrollTop <= 0 && cross <= Math.abs(d) && ev && ev.cancelable) ev.preventDefault();
    if (Math.abs(d) < 6) return; if (cross > Math.abs(d)) { drag.armed = false; return; }
    // inside something that scrolls by touch: the sheet moves only when that content is at its top and the pull is downwards.
    // Content that cannot scroll by touch at this height (a layer at half height has touch-action none) moves the sheet
    // instead: before 6 Dec 2026 such a swipe did nothing at all, which is why swiping the menu or a round felt dead.
    if (drag.scroller && S.mode !== 'side' && nativeScroll(drag.scroller) && !(drag.scroller.scrollTop <= 0 && d < 0)) { drag.armed = false; return; }
    if (S.mode === 'side' && !handleHit) { drag.armed = false; return; }
    drag.on = true; S.dragging = true; el.classList.add('dragging'); if (anim) { anim.stop(); anim = null; } clip(sizes().full);
  }
  if (ev && ev.cancelable) ev.preventDefault();
  const z = sizes(), lo = S.layer && S.layer.min ? z[S.layer.min] : z.hidden, hi = z.full; let size = drag.size0 + d;
  const band = over => 60 * (1 - Math.exp(-over / 90)); // rubber band: follows less and less, 60 px at most
  if (size > hi) size = hi + band(size - hi); else if (size < lo) size = lo - band(lo - size);
  apply(size); drag.samples.push([stamp(ev), S.mode === 'side' ? x : y]); if (drag.samples.length > 6) drag.samples.shift();
}
const nearest = size => { const z = sizes(); return ORDER.slice(1).reduce((a, b) => Math.abs(z[b] - size) < Math.abs(z[a] - size) ? b : a, 'hidden'); };
function end(ev) {
  if (!drag.armed) return; drag.armed = false; if (!drag.on) return; drag.on = false; S.dragging = false; el.classList.remove('dragging'); swallowClick = performance.now();
  const s = drag.samples, b = s[s.length - 1], recent = s.filter(q => b[0] - q[0] <= 100), a = recent.length > 1 ? recent[0] : s[Math.max(0, s.length - 2)], dt = Math.max(8, b[0] - a[0]), v = stamp(ev) - b[0] > 80 ? 0 : -(b[1] - a[1]) / dt * 1000; // px a second, positive = opening
  // a layer that can be closed (a confirmation, settings, a long page, a card) closes on a swipe down
  if (S.layer && S.layer.id !== 'menu' && S.layer.id !== 'decision' && (v < -450 || S.size < drag.size0 * 0.6)) { const n = $(S.layer.id), c = n.querySelector('[data-close], .close, #dialogNo, #cardClose, #sheetClose'); swallowClick = -1e9; if (c) c.click(); else n.hidden = true; swallowClick = performance.now(); if (S.layer) settle(S.state); return; }
  // where it settles: a flick, or a pull of a thumb's width, goes to the next height that way (further if the finger
  // carried it past that one); anything less springs back. Before 6 Dec 2026 only a fast flick (450 px a second) or a
  // drag past halfway counted, so an ordinary, unhurried swipe sprang back.
  let to; const moved = S.size - drag.size0, flick = Math.abs(v) > FLICK;
  if (flick || Math.abs(moved) > PULL) { const step = (flick ? v : moved) > 0 ? 1 : -1, i = ORDER.indexOf(drag.state0), j = Math.max(0, Math.min(ORDER.length - 1, i + step)); to = ORDER[j]; const near = nearest(S.size); if ((ORDER.indexOf(near) - j) * step > 0) to = near; }
  else to = drag.state0;
  if (S.mode === 'side' && to === 'hidden') to = 'peek';
  set(to, { velocity: v, user: true });
}
let handleHit = false, swallowClick = -1e9;
el.addEventListener('touchstart', ev => { if (ev.touches.length !== 1) return; const t = ev.touches[0]; handleHit = !!ev.target.closest('#trayHandle'); start(t.clientX, t.clientY, ev.target, ev); }, { passive: true });
el.addEventListener('touchmove', ev => { const t = ev.touches[0]; move(t.clientX, t.clientY, ev); }, { passive: false });
el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
el.addEventListener('pointerdown', ev => { if (ev.pointerType === 'touch' || ev.button !== 0) return; handleHit = !!ev.target.closest('#trayHandle'); if (S.mode !== 'side' && !handleHit && !ev.target.closest('#sheetHead')) return; // with a mouse, drag by the grip or the head (the body keeps text selection and its own scroll bar)
  if (start(ev.clientX, ev.clientY, ev.target, ev)) drag.id = ev.pointerId; });
window.addEventListener('pointermove', ev => { if (ev.pointerType === 'touch' || ev.pointerId !== drag.id) return; move(ev.clientX, ev.clientY, ev); });
window.addEventListener('pointerup', ev => { if (ev.pointerType === 'touch' || ev.pointerId !== drag.id) return; drag.id = null; end(); });
// a drag that ends on a button must not press it
el.addEventListener('click', ev => { if (performance.now() - swallowClick < 350) { ev.stopPropagation(); ev.preventDefault(); } }, true);

// the grip: a tap steps through the heights (keyboard: Enter or Space)
// A double tap switches between the slim state and half height, whatever it was showing.
let lastTap = -1e9, beforeTap = 'half', tapAt = [0, 0];
// (the first tap has already set the sheet moving, so the second lands where the grip was, on whatever is there now:
// it is recognised by time and place, on the way down, and goes no further)
function secondTap(ev) { if (S.mode === 'side' || performance.now() - lastTap > 320 || (ev.clientX || ev.clientY) && Math.hypot(ev.clientX - tapAt[0], ev.clientY - tapAt[1]) > 30) return false;
  lastTap = -1e9; ev.stopPropagation(); ev.preventDefault(); set(beforeTap === 'peek' || beforeTap === 'hidden' ? 'half' : 'peek', { user: true }); return true; }
document.addEventListener('click', ev => { if (ev.target.closest && !ev.target.closest('#trayHandle')) secondTap(ev); }, true);
handle.addEventListener('click', ev => {
  const st = S.state === 'fit' ? nearest(S.size) : S.state, t = performance.now();
  if (secondTap(ev)) return;
  lastTap = t; beforeTap = st; tapAt = [ev.clientX, ev.clientY];
  if (S.mode === 'side') { set(st === 'peek' || st === 'hidden' ? 'half' : 'peek', { user: true }); return; }
  set(st === 'hidden' ? 'peek' : st === 'peek' ? 'half' : st === 'half' ? 'full' : 'half', { user: true });
});
// tapping the dimmed map drops the sheet to peek
scrim.addEventListener('click', () => { if (S.layer && S.layer.modal) { const n = $(S.layer.id), c = n && n.querySelector('[data-close], .close, #dialogNo'); if (c && S.layer.id !== 'decision' && S.layer.id !== 'menu') c.click(); return; } set('peek', { user: true }); });

function relayout() {
  remeasure();
  const mode = sideMode() ? 'side' : 'bottom';
  if (mode !== S.mode) { S.mode = mode; el.dataset.mode = mode; document.body.dataset.sheetMode = mode; if (!S.layer) { S.base = remembered(); if (mode === 'side' && S.base === 'hidden') S.base = 'half'; } el.style.transform = ''; el.style.width = ''; }
  const z = sizes(); document.documentElement.style.setProperty('--half', z.half + 'px'); document.documentElement.style.setProperty('--full', z.full + 'px');
  if (S.layer && S.layer.state === 'fit') fitSize = measureFit(S.layer);
  settle(S.state, { instant: true });
}
window.addEventListener('resize', relayout);
S.mode = null; relayout(); layers();

window.CatchmentSheet = { el, set, want, get state() { return S.state; }, get mode() { return S.mode; }, get size() { return S.size; }, get layer() { return S.layer && S.layer.id; }, get moving() { return !!anim || drag.on; }, sizes, relayout, remembered,
  on(f) { S.listeners.push(f); }, refit: () => layers(), resetWant() { lastKey = null; } };
})();

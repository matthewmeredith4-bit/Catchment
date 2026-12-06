// Motion (design build, 5 Dec 2026): the one place that moves things. Springs for anything the player touches, one
// ease-out curve for anything the game does by itself, four timings, number rolls and list stagger. Reduced motion
// (the device's setting, or the game's own in Settings) settles springs without overshoot and jumps rolls and glides.
(function () {
'use strict';
const T = { instant: 100, quick: 220, standard: 350, scene: 600, flight: 1100 };
const glideCurve = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // ease in and out, for a camera flight (--glide)
const SNAPPY = { k: 400, c: 30 }, SOFT = { k: 200, c: 24 };
const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
let forced = false; // the game's own setting
const reduced = () => forced || mq.matches;
const now = () => performance.now();
const raf = window.requestAnimationFrame ? cb => window.requestAnimationFrame(cb) : cb => setTimeout(() => cb(now()), 16);

// cubic-bezier(0.22, 1, 0.36, 1): fast start, gentle end. Solved numerically once per call (Newton, then bisection).
function ease(t) {
  if (t <= 0) return 0; if (t >= 1) return 1;
  const x1 = 0.22, y1 = 1, x2 = 0.36, y2 = 1;
  const bx = u => 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u;
  const by = u => 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;
  let lo = 0, hi = 1, u = t;
  for (let i = 0; i < 20; i++) { const x = bx(u); if (Math.abs(x - t) < 1e-4) break; if (x < t) lo = u; else hi = u; u = (lo + hi) / 2; }
  return by(u);
}

// A value that eases from 0 to 1 over ms. Returns { stop }.
function tween(ms, onUpdate, onDone, curve) {
  if (reduced() || ms <= 0) { onUpdate(1); if (onDone) onDone(); return { stop() {} }; }
  const t0 = now(); let live = true;
  const step = t => { if (!live) return; const k = Math.min(1, (t - t0) / ms); onUpdate((curve || ease)(k)); if (k < 1) raf(step); else if (onDone) onDone(); };
  raf(step); return { stop() { live = false; } };
}

// A spring from `from` to `to` (any unit), starting at `velocity` (units a second). Returns { stop, to(target) }.
function spring(o) {
  let x = o.from, v = o.velocity || 0, target = o.to, live = true, last = now();
  const k = (o.spring || SNAPPY).k; let c = (o.spring || SNAPPY).c;
  if (reduced()) { c = 2 * Math.sqrt(k); v = 0; } // critically damped: settles, never overshoots
  const rest = o.rest || 0.3;
  const step = t => { if (!live) return;
    let dt = Math.min(0.064, (t - last) / 1000); last = t;
    while (dt > 0) { const h = Math.min(dt, 0.004); v += (-k * (x - target) - c * v) * h; x += v * h; dt -= h; }
    if (Math.abs(x - target) < rest && Math.abs(v) < rest * 20) { x = target; live = false; o.onUpdate(x); if (o.onDone) o.onDone(); return; }
    o.onUpdate(x); raf(step); };
  raf(step);
  return { stop() { live = false; }, to(t2) { target = t2; if (!live) { live = true; last = now(); raf(step); } }, get value() { return x; } };
}

// A number that rolls to its new value (ease-out, about 400 ms).
function roll(node, from, to, show, ms) {
  if (!node || from === to || !isFinite(from) || !isFinite(to) || reduced()) { if (node && isFinite(to)) node.textContent = show(to); return; }
  node.textContent = show(from);
  tween(ms || 400, e => { if (node.isConnected) node.textContent = show(from + (to - from) * e); });
}

// Remembered numbers: number(node, key, value, show, opts) rolls from the last value shown under `key` and flashes the
// direction once (a small ▲ or ▼ that fades after a second). opts.lowerIsBetter colours it; opts.quiet skips the flash.
const seen = {};
function number(node, key, value, show, opts) {
  opts = opts || {}; const before = seen[key]; seen[key] = value;
  if (before == null || before === value || !isFinite(before) || !isFinite(value)) { node.textContent = show(value); return; }
  roll(node, before, value, show);
  if (opts.quiet) return;
  const up = value > before, good = opts.lowerIsBetter == null ? null : (opts.lowerIsBetter ? !up : up);
  let f = node.parentNode && node.parentNode.querySelector(':scope > .dir-flash[data-for="' + key + '"]');
  if (!f) { f = document.createElement('span'); f.className = 'dir-flash'; f.dataset.for = key; f.setAttribute('aria-hidden', 'true'); node.insertAdjacentElement('afterend', f); }
  f.textContent = up ? '▲' : '▼'; f.className = 'dir-flash' + (good == null ? '' : good ? ' good' : ' bad');
  void f.offsetWidth; f.classList.add('on'); clearTimeout(f._t); f._t = setTimeout(() => { if (f.parentNode) f.parentNode.removeChild(f); }, 1200);
}
const forget = key => { if (key == null) Object.keys(seen).forEach(k => delete seen[k]); else delete seen[key]; };

// A list that flows in: 30 ms an item, capped at 8 items.
function stagger(nodes) {
  if (reduced()) return;
  Array.prototype.slice.call(nodes).forEach((n, i) => { n.classList.remove('enter'); n.style.setProperty('--stagger', Math.min(i, 8) * 30 + 'ms'); void n.offsetWidth; n.classList.add('enter'); });
}

// Big numbers for people: "£1.2bn", "14,300", "4 h 12 min".
const human = {
  n: v => Math.round(v).toLocaleString('en-GB'),
  money(m) { const a = Math.abs(m); if (a >= 1000) return '£' + (m / 1000).toFixed(a >= 10000 ? 1 : 2).replace(/\.?0+$/, '') + 'bn'; return '£' + Math.round(m).toLocaleString('en-GB') + 'm'; },
  minutes(min) { min = Math.round(min); if (min < 60) return min + ' min'; const h = Math.floor(min / 60), m = min % 60; return h + ' h' + (m ? ' ' + m + ' min' : ''); },
  pct: (v, dp) => (v * 100).toFixed(dp == null ? 0 : dp) + '%'
};

window.CatchmentMotion = { T, SNAPPY, SOFT, ease, glideCurve, tween, spring, roll, number, forget, stagger, human, reduced, raf,
  setReduced(on) { forced = !!on; document.documentElement.classList.toggle('reduced-motion', reduced()); } };
document.documentElement.classList.toggle('reduced-motion', reduced());
if (mq.addEventListener) mq.addEventListener('change', () => document.documentElement.classList.toggle('reduced-motion', reduced()));
})();

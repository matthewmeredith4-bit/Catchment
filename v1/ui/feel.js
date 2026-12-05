// Feel (design build, 5 Dec 2026): the small rules that apply to every control.
//   - a press shows on pointer down (under 50 ms), the action fires on release, and dragging off cancels it;
//   - a disabled control still answers a tap: a short shake and the reason;
//   - tooltips after 400 ms of hover on a desktop, or a long press on a phone;
//   - haptics (Android only: the web cannot do it on an iPhone) and sound, both for moments that matter;
//   - loading and success states that keep a button's width; a value bubble over a slider's thumb;
//   - preferences that are remembered (sound, haptics, reduced motion, theme, sheet height, camera).
(function () {
'use strict';
const M = window.CatchmentMotion, I = window.CatchmentIcons;

// ---- preferences: one small object in localStorage; the game works the same without storage
const prefs = (function () { let mem = {}; try { mem = JSON.parse(window.localStorage.getItem('catchment_prefs') || '{}') || {}; } catch (e) { mem = {}; }
  return { get: k => mem[k], set(k, v) { mem[k] = v; try { window.localStorage.setItem('catchment_prefs', JSON.stringify(mem)); } catch (e) { /* storage off */ } }, all: () => mem }; })();

// ---- haptics and sound
const PATTERN = { tick: 8, bump: 18, warn: [30, 60, 30] };
function haptic(kind) { if (prefs.get('haptics') === false || !navigator.vibrate) return false; try { return navigator.vibrate(PATTERN[kind] || 8); } catch (e) { return false; } }
function sound(name, opts) { const S = window.CatchmentSound; if (S && prefs.get('sound') === true) S.play(name, opts); }

// ---- press states. `pressed` goes on at pointer down; leaving the control's box (with a little slop) takes it off
// and cancels the click that would follow.
const PRESSABLE = 'button, [role=button], .pressable, summary, label.toggle, a.button';
let press = null, cancelUntil = 0, cancelled = null;
const inside = (r, x, y, slop) => x >= r.left - slop && x <= r.right + slop && y >= r.top - slop && y <= r.bottom + slop;
function release(fire) { if (!press) return; const e = press.el; e.classList.remove('pressed'); if (!M.reduced()) { e.classList.remove('released'); void e.offsetWidth; e.classList.add('released'); setTimeout(() => e.classList.remove('released'), 300); } if (!fire) { cancelled = e; cancelUntil = performance.now() + 400; } press = null; }
document.addEventListener('pointerdown', ev => {
  if (ev.button > 0) return; lastPointer = performance.now(); document.documentElement.classList.remove('keyboard');
  const dis = disabledAt(ev.clientX, ev.clientY); if (dis) { refuse(dis); return; }
  const e = ev.target.closest && ev.target.closest(PRESSABLE); if (!e || e.disabled || e.getAttribute('aria-disabled') === 'true' || e.classList.contains('fig')) return;
  press = { el: e, id: ev.pointerId }; e.classList.remove('released'); e.classList.add('pressed');
}, true);
document.addEventListener('pointermove', ev => { if (!press || ev.pointerId !== press.id) return; if (!press.el.isConnected || !inside(press.el.getBoundingClientRect(), ev.clientX, ev.clientY, 12)) release(false); }, true);
document.addEventListener('pointerup', ev => { if (press && ev.pointerId === press.id) release(true); }, true);
document.addEventListener('pointercancel', ev => { if (press && ev.pointerId === press.id) release(false); }, true);
document.addEventListener('click', ev => { if (cancelled && performance.now() < cancelUntil && (ev.target === cancelled || cancelled.contains(ev.target))) { ev.stopPropagation(); ev.preventDefault(); } cancelled = null;
  const b = ev.target.closest && ev.target.closest('button'); if (b && !b.classList.contains('fig') && !b.classList.contains('quiet-sound')) sound('click'); }, true);
// focus rings are for the keyboard only
let lastPointer = 0;
document.addEventListener('keydown', ev => { if (ev.key === 'Tab' || ev.key.indexOf('Arrow') === 0) document.documentElement.classList.add('keyboard'); }, true);

// ---- disabled controls still answer: a short shake and the reason
// (a disabled button receives no pointer events of its own, so it is found by where the tap landed)
function disabledAt(x, y) { const list = document.querySelectorAll('button:disabled, [aria-disabled=true]');
  for (let i = 0; i < list.length; i++) { const e = list[i]; if (e.closest('[hidden]') || e.closest('[inert]')) continue; const r = e.getBoundingClientRect(); if (r.width && inside(r, x, y, 0)) { const top = document.elementFromPoint(x, y); if (top && (top === e || e.contains(top) || top.contains(e))) return e; } } return null; }
function refuse(e) { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); setTimeout(() => e.classList.remove('shake'), 400);
  tip(e, e.dataset.why || e.getAttribute('aria-description') || 'Not available just now', 2200); haptic('tick'); }

// ---- tooltips: one small label, placed above (or below) the control
const tipBox = document.createElement('div'); tipBox.id = 'tip'; tipBox.className = 'tip'; tipBox.setAttribute('role', 'tooltip'); tipBox.hidden = true; document.body.appendChild(tipBox);
let tipTimer = null, tipHide = null, tipFor = null;
function tip(e, text, ms) { clearTimeout(tipHide); tipBox.textContent = text; tipBox.hidden = false; tipFor = e; const r = e.getBoundingClientRect(), w = tipBox.offsetWidth, h = tipBox.offsetHeight;
  // where the label sits is data (beside the control it explains), not styling
  tipBox.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; tipBox.style.top = (r.top - h - 8 > 4 ? r.top - h - 8 : r.bottom + 8) + 'px';
  tipBox.classList.remove('on'); void tipBox.offsetWidth; tipBox.classList.add('on'); if (ms) tipHide = setTimeout(hideTip, ms); }
function hideTip() { clearTimeout(tipTimer); clearTimeout(tipHide); tipBox.hidden = true; tipFor = null; }
const tipText = e => { if (e.hasAttribute('title')) { e.dataset.tip = e.getAttribute('title'); e.removeAttribute('title'); } return e.dataset.tip; };
document.addEventListener('mouseover', ev => { const e = ev.target.closest && ev.target.closest('[title], [data-tip]'); if (!e || e.closest('svg') || performance.now() - lastPointer < 500) return; if (e === tipFor) return; const t = tipText(e); if (!t) return; clearTimeout(tipTimer); tipTimer = setTimeout(() => tip(e, t), 400); });
document.addEventListener('mouseout', ev => { const e = ev.target.closest && ev.target.closest('[data-tip]'); if (e && !(ev.relatedTarget && e.contains(ev.relatedTarget))) hideTip(); });
// long press on a phone
let longTimer = null;
document.addEventListener('touchstart', ev => { clearTimeout(longTimer); const e = ev.target.closest && ev.target.closest('[title], [data-tip]'); if (!e || e.closest('svg')) return; const t = tipText(e); if (t) longTimer = setTimeout(() => { tip(e, t, 2500); if (press) release(false); }, 500); }, { passive: true });
['touchend', 'touchmove', 'touchcancel'].forEach(n => document.addEventListener(n, () => clearTimeout(longTimer), { passive: true }));
document.addEventListener('scroll', hideTip, true); document.addEventListener('pointerdown', () => { if (tipFor && !tipHide) hideTip(); }, true);

// ---- loading and success on a button: the label stays, the icon becomes a spinner or a tick, the width holds
function hold(b) { if (!b.style.minWidth) b.style.minWidth = Math.ceil(b.getBoundingClientRect().width) + 'px'; } // the measured width is data, kept so nothing jumps
function swapIcon(b, name, cls) { let ic = b.querySelector('.ic'); const html = I.icon(name, cls); if (ic) { if (!b.dataset.icon) b.dataset.icon = ic.outerHTML; ic.outerHTML = html; } else { b.dataset.icon = b.dataset.icon || ''; b.insertAdjacentHTML('afterbegin', html); } }
function restore(b) { const ic = b.querySelector('.ic'); if (b.dataset.icon != null) { if (ic) { if (b.dataset.icon) ic.outerHTML = b.dataset.icon; else ic.remove(); } delete b.dataset.icon; } b.classList.remove('busy', 'done'); b.removeAttribute('aria-busy'); }
function busy(b, on) { if (!b) return; if (!on) { restore(b); return; } hold(b); swapIcon(b, 'spinner', 'spin'); b.classList.add('busy'); b.setAttribute('aria-busy', 'true'); }
function done(b) { if (!b) return; hold(b); restore(b); swapIcon(b, 'tick'); b.classList.add('done'); setTimeout(() => { if (b.classList.contains('done')) restore(b); }, 900); }

// ---- sliders: the value in a bubble above the thumb while dragging, and a light tick at round numbers
const bubble = document.createElement('div'); bubble.className = 'bubble'; bubble.hidden = true; bubble.setAttribute('aria-hidden', 'true'); document.body.appendChild(bubble);
function showBubble(input) { const text = input.dataset.bubble != null ? (input._bubble ? input._bubble(+input.value) : input.value) : null; if (text == null) return;
  const r = input.getBoundingClientRect(), min = +input.min || 0, max = +input.max || 100, k = (input.value - min) / Math.max(1, max - min), x = r.left + 12 + k * (r.width - 24);
  bubble.textContent = text; bubble.hidden = false; bubble.style.left = Math.max(4, Math.min(window.innerWidth - bubble.offsetWidth - 4, x - bubble.offsetWidth / 2)) + 'px'; bubble.style.top = (r.top - bubble.offsetHeight - 2) + 'px';
  const round = +(input.dataset.round || 0); if (round && +input.value % round === 0 && input._lastTick !== input.value) { input._lastTick = input.value; haptic('tick'); sound('tick'); } }
document.addEventListener('input', ev => { if (ev.target.matches && ev.target.matches('input[type=range][data-bubble]')) showBubble(ev.target); }, true);
document.addEventListener('pointerdown', ev => { if (ev.target.matches && ev.target.matches('input[type=range][data-bubble]')) showBubble(ev.target); }, true);
['pointerup', 'pointercancel', 'change'].forEach(n => document.addEventListener(n, () => { bubble.hidden = true; }, true));
document.addEventListener('change', ev => { if (ev.target.matches && ev.target.matches('input[type=checkbox]')) { haptic('tick'); sound('tick'); } }, true);

// ---- the page behaves like an app on a phone: no pinch zoom of the page, no double-tap zoom, no rubber-band scroll
document.addEventListener('gesturestart', ev => ev.preventDefault());
document.addEventListener('dblclick', ev => { if (!(ev.target.closest && ev.target.closest('input, textarea'))) ev.preventDefault(); });

// ---- theme and reduced motion from the remembered preferences
function applyPrefs() { const t = prefs.get('theme'); if (t) document.documentElement.dataset.theme = t; M.setReduced(prefs.get('reducedMotion') === true); }
applyPrefs();

window.CatchmentFeel = { prefs, haptic, sound, tip, hideTip, busy, done, refuse, applyPrefs };
})();

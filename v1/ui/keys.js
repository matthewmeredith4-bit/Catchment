// Keyboard and focus. Escape closes the top layer (a confirmation, settings, a long page, an info card), then lets go of
// a focused trust area, then lowers the sheet. While the menu, a decision round, a page, settings or a confirmation is
// open, what is behind it cannot be reached with Tab (the `inert` attribute).
(function () {
'use strict';
const X = window.CatchmentV1UI, $ = id => document.getElementById(id);
const MODAL = ['dialog', 'settings', 'sheet', 'decision', 'menu'], BEHIND = ['#top', '#mapstage', '#alerts', '#tray', '#sheetHead', '#sheetBody', '#infocard', '#trayHandle'];
const shown = id => { const e = $(id); return e && !e.hidden; };
function guard() { const top = MODAL.find(shown);
  BEHIND.forEach(sel => { const e = document.querySelector(sel); if (e) e.inert = !!top && !(sel === '#trayHandle' && top === 'menu'); });
  MODAL.forEach(id => { const e = $(id); if (e) e.inert = !!top && id !== top; });
  const mt = $('menuTitle'), want = !shown('menu'); if (mt && mt.hidden !== want) mt.hidden = want; } // (setting it only when it changes: the observer above would otherwise call itself for ever)
new MutationObserver(guard).observe(document.body, { attributes: true, attributeFilter: ['hidden'], subtree: true }); guard();
const closeLayer = id => { const n = $(id), c = n.querySelector('[data-close], .close, #dialogNo, #cardClose, #sheetClose'); if (c) c.click(); else n.hidden = true; };
X.closeTop = function () { if (window.CatchmentFeel) window.CatchmentFeel.hideTip();
  for (const id of ['dialog', 'settings', 'sheet', 'infocard']) if (shown(id)) { closeLayer(id); return true; }
  if (shown('decision') || shown('menu')) return false;
  if (X.state.focus) { X.setFocus(null); return true; }
  if (X.resetView && X.resetView()) return true;
  if (X.sheet.mode === 'bottom' && (X.sheet.state === 'full' || X.sheet.state === 'half')) { X.sheet.set('peek', { user: true }); return true; }
  return false; };
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') X.closeTop(); });
})();

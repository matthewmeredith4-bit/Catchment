// Keyboard and focus. Escape closes the top layer (a confirmation, settings, a long page, an info card), then lets go of
// a focused trust area, then lowers the sheet. While the menu, a decision round, a page, settings or a confirmation is
// open, what is behind it cannot be reached with Tab (the `inert` attribute).
(function () {
'use strict';
const X = window.CatchmentV1UI, $ = id => document.getElementById(id);
const MODAL = ['dialog', 'settings', 'sheet'], MENU_OFF = ['#top', '#tray', '#sheetHead', '#sheetBody', '#infocard', '#trayHandle'], MENU_ON = ['#menuBar', '#menuTitle', '#menuSettings'], BEHIND = ['#top', '#mapstage', '#alerts', '#tray', '#sheetHead', '#sheetBody', '#infocard', '#trayHandle'];
const shown = id => { const e = $(id); return e && !e.hidden; };
function guard() { const top = MODAL.find(shown);
  const menu = shown('menu'); /* the menu is not a dialog: the map behind it is live, and only the game's own controls are out of reach */
  BEHIND.forEach(sel => { const e = document.querySelector(sel); if (e) e.inert = !!top || (menu && MENU_OFF.indexOf(sel) >= 0); }); MENU_ON.forEach(sel => { const e = document.querySelector(sel); if (e) e.inert = !!top; });
  MODAL.forEach(id => { const e = $(id); if (e) e.inert = !!top && id !== top; });
}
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

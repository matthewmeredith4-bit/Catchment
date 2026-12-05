// Keyboard and focus (overnight run, 5 Dec 2026): Escape closes the top layer; while the menu, a decision round or a
// confirmation is open, the screen behind it cannot be reached with Tab (the `inert` attribute).
(function () {
'use strict';
const X = window.CatchmentV1UI, $ = id => document.getElementById(id);
const LAYERS = ['dialog', 'sheet', 'decision', 'menu'], BEHIND = ['#top', '#goalLine', '#strip', '#mapwrap', '#side'];
const shown = id => { const e = $(id); return e && !e.hidden; };
function guard() { const top = LAYERS.find(shown), cover = !!top;
  BEHIND.forEach(sel => { const e = document.querySelector(sel); if (e) e.inert = !!cover; });
  ['decision', 'menu', 'sheet'].forEach(id => { const e = $(id); if (e) e.inert = shown('dialog'); }); }
new MutationObserver(guard).observe(document.body, { attributes: true, attributeFilter: ['hidden'], subtree: true }); guard();
document.addEventListener('keydown', ev => { if (ev.key !== 'Escape') return;
  if (shown('dialog')) { const n = $('dialogNo'); if (n) n.click(); else $('dialog').hidden = true; }
  else if (shown('sheet')) { const c = $('sheetClose'); if (c) c.click(); else $('sheet').hidden = true; }
  else if (shown('infocard')) { const c = document.querySelector('#infocard [data-close], #infocard .close'); if (c) c.click(); else $('infocard').hidden = true; }
  else if (X.state.focus) X.setFocus(null); });
})();

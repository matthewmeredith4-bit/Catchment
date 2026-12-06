// Linked highlighting (Run 3, 6 Dec 2026): point at anything that names a hospital and its partners light up everywhere else.
// A headline, a line in the panel, a row of a table, a mark on the timeline, a label or the hospital itself on the map:
// hover it (or touch it, or move the keyboard focus to it) and the same hospital is picked out on the map, in the panel
// and on the timeline. A trust's name lights every hospital in that trust.
// Nothing is scanned until the pointer asks, so a run pays nothing for it. Display only: no figure of its own.
(function () {
'use strict';
const X = window.CatchmentV1UI, E = X.E, state = X.state;
const WHERE = '.news-item, #banner, #flash, #sheetBody p, #sheetBody li, #sheetBody tr, #sheetBody button, #panel p, #panel li, #panel tr, #decisionInner p, #decisionInner li, #decisionInner button, #infocard p, .year-panel p, .year-panel li, .slip, #ticks i, .board-label.hospital, .board-label.pressure, .board-label.count';
const TOUCH_MS = 2200; /* how long a touch keeps its partners lit */
const TRUSTS = { belfast: 'Belfast Trust', northern: 'Northern Trust', south_eastern: 'South Eastern Trust', southern: 'Southern Trust', western: 'Western Trust' };
const esc = s => s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
let rx = null, byName = {}, rxKey = '';
/* every name a hospital goes by on this board: its site's town, and the real hospital's name where the board has one */
function names() { const real = state.real || {}, key = Object.keys(real).join(); if (rx && key === rxKey) return; rxKey = key; byName = {};
  const put = (n, id) => { if (n && n.length > 3) (byName[n.toLowerCase()] = byName[n.toLowerCase()] || []).push(id); };
  E.map.sites.forEach(s => { put(s.name, s.id); const r = real[s.id]; put(typeof r === 'string' ? r : r && r.name, s.id); });
  Object.keys(TRUSTS).forEach(t => { byName[TRUSTS[t].toLowerCase()] = E.map.sites.filter(s => s.trust === t).map(s => s.id); });
  rx = new RegExp('(^|[^A-Za-z])(' + Object.keys(byName).sort((a, b) => b.length - a.length).map(esc).join('|') + ')(?![A-Za-z])', 'gi'); }
const cache = new WeakMap();
function idsOf(el) { if (el.dataset && el.dataset.site) return [el.dataset.site]; const text = (el.getAttribute('title') || '') + ' ' + el.textContent; if (text.length > 700) return [];
  const had = cache.get(el); if (had && had.text === text) return had.ids; names(); const ids = []; let m; rx.lastIndex = 0;
  while ((m = rx.exec(text))) (byName[m[2].toLowerCase()] || []).forEach(id => { if (ids.indexOf(id) < 0) ids.push(id); });
  cache.set(el, { text, ids }); return ids; }
let lit = [], from = null, timer = 0;
function clear() { clearTimeout(timer); if (!lit.length && !from) return; document.querySelectorAll('[data-lit]').forEach(e => e.removeAttribute('data-lit')); lit = []; from = null; if (X.board && X.board.lit) X.board.lit([]); }
function light(el, ids) { if (from === el) return; clear(); const built = ids.filter(id => state.hospitals && state.hospitals[id]); if (!built.length) return; from = el; lit = built;
  document.querySelectorAll(WHERE + ', .site.built').forEach(e => { if (e === el && !e.dataset.site) return; const mine = idsOf(e); if (mine.length && mine.length <= 6 && mine.some(id => built.indexOf(id) >= 0)) e.setAttribute('data-lit', ''); });
  if (X.board && X.board.lit) X.board.lit(built); }
const target = ev => ev.target && ev.target.closest ? ev.target.closest(WHERE + ', .site.built') : null;
const busy = () => state.game === 'menu' || state.mode === 'plan' && X.sitesOpen && X.sitesOpen();
document.addEventListener('pointerover', ev => { if (ev.pointerType === 'touch' || busy()) return; const el = target(ev); if (!el) { if (from) clear(); return; } light(el, idsOf(el)); });
document.addEventListener('pointerdown', ev => { if (ev.pointerType !== 'touch' || busy()) return; const el = target(ev); if (!el) { clear(); return; } light(el, idsOf(el)); clearTimeout(timer); timer = setTimeout(clear, TOUCH_MS); }, true);
document.addEventListener('focusin', ev => { if (busy()) return; const el = target(ev); if (el) light(el, idsOf(el)); });
document.addEventListener('focusout', () => { if (from) clear(); });
document.documentElement.addEventListener('pointerleave', clear);
X.link = { ids: () => lit.slice(), clear, of: idsOf };
})();

// Linked highlighting (Run 3, 6 Dec 2026): point at anything that names a hospital and its partners light up everywhere else.
// A headline, a line in the panel, a mark on the timeline, a problem, a label or the hospital itself on the map: hover it
// (or touch it, or move the keyboard focus to it) and the same hospital is picked out on the map, in the panel and on
// the timeline.
// Nothing is guessed from the words (7 Dec 2026, Matt): whatever names a hospital is marked with which hospital it is
// (data-hosp, or data-site on the map), so "County Antrim" in a line of text never lights the hospital in Antrim.
// Nothing is looked up until the pointer asks, so a run pays nothing for it. Display only: no figure of its own.
(function () {
'use strict';
const X = window.CatchmentV1UI, state = X.state;
const WHERE = '[data-hosp], .site.built', TOUCH_MS = 2200; /* how long a touch keeps its partners lit */
const idOf = el => el.dataset.hosp || el.dataset.site || '';
/* a line that holds one marked name counts as naming that hospital too, so the whole line lights, not just the word */
const idsOf = el => { const own = idOf(el); if (own) return [own]; return [...new Set([...el.querySelectorAll('[data-hosp]')].map(idOf))]; };
let lit = [], from = null, timer = 0;
function clear() { clearTimeout(timer); if (!lit.length && !from) return; document.querySelectorAll('[data-lit]').forEach(e => e.removeAttribute('data-lit')); lit = []; from = null; if (X.board && X.board.lit) X.board.lit([]); }
function light(el, ids) { if (from === el) return; clear(); const built = ids.filter(id => state.hospitals && state.hospitals[id]); if (!built.length) return; from = el; lit = built;
  document.querySelectorAll(WHERE).forEach(e => { if (e === el && !e.dataset.site) return; if (built.indexOf(idOf(e)) >= 0) e.setAttribute('data-lit', ''); });
  if (X.board && X.board.lit) X.board.lit(built); }
const target = ev => ev.target && ev.target.closest ? ev.target.closest(WHERE) : null;
const busy = () => state.game === 'menu' || state.mode === 'plan' && X.sitesOpen && X.sitesOpen();
document.addEventListener('pointerover', ev => { if (ev.pointerType === 'touch' || busy()) return; const el = target(ev); if (!el) { if (from) clear(); return; } light(el, idsOf(el)); });
document.addEventListener('pointerdown', ev => { if (ev.pointerType !== 'touch' || busy()) return; const el = target(ev); if (!el) { clear(); return; } light(el, idsOf(el)); clearTimeout(timer); timer = setTimeout(clear, TOUCH_MS); }, true);
document.addEventListener('focusin', ev => { if (busy()) return; const el = target(ev); if (el) light(el, idsOf(el)); });
document.addEventListener('focusout', () => { if (from) clear(); });
document.documentElement.addEventListener('pointerleave', clear);
X.link = { ids: () => lit.slice(), clear, of: idsOf };
})();

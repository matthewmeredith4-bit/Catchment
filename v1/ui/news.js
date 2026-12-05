// Headlines and calls (A5). Text lives in v1/news.json (embedded at build). At most two show at once, in the alerts strip
// above the map (never over the controls), and they come more often as things get worse. Northern Ireland mode turns them on.
(function () {
'use strict';
const X = window.CatchmentV1UI, E = X.E, N = E.news, state = X.state, $ = id => document.getElementById(id);
const pick = (arr, seed) => arr[Math.abs(Math.floor(seed)) % arr.length];
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => v[k] != null ? v[k] : m);
let n = 0, last = -1e9;
// Slips: every short message over the map (a headline, a call, a new card, an approval stamp, and any later kind) is one
// slip in the alerts strip, made by X.slip({ kind, paper, text, ms, onTap }). `kind` is only a style name (see
// .news-item.<kind> in the CSS), so a new kind of message needs a style and nothing else. At most two show at once.
X.slip = item => X.news.show(item);
X.news = {
  on: false, data: N, fill, pick,
  // kind: good | bad | call | (none); paper: who says it; text: the headline
  show(item) { const box = $('news'); while (box.children.length >= 2) box.removeChild(box.firstChild);
    const d = document.createElement('div'); d.className = 'news-item ' + (item.kind || ''); d.innerHTML = '<span class="news-paper">' + X.esc(item.paper || pick(N.papers, n)) + '</span>' + X.esc(item.text); box.appendChild(d); n++;
    if (item.onTap) { d.setAttribute('role', 'button'); d.tabIndex = 0; const go = () => { d.remove(); item.onTap(); }; d.onclick = go; d.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } }; }
    setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, item.ms || 7000); return d; },
  headline(key, vars, kind) { const list = N.headlines[key]; if (!list) return null; return this.show({ kind: kind || 'bad', paper: pick(N.papers, n * 7 + key.length), text: fill(pick(list, n * 3 + (vars && vars.seed || 0)), vars || {}) }); },
  clear() { $('news').innerHTML = ''; last = -1e9; }
};
// During a replay: react to what the log shows. The gap between headlines shrinks as more hospitals overflow.
X.news.dayHook = function newsDay(d) { if (!X.news.on || !state.run) return; const L = state.run.log, W = L.ward[d] || {};
  (L.events[d] || []).forEach(e => { X.news.headline('event_' + e.name, { hospital: e.at ? X.siteName(e.at) : '' }, 'bad'); last = d; });
  const over = Object.keys(W).filter(id => X.healthOf(W[id]).level === 2 && X.inFocus(X.siteTrust(id)));
  const gap = 120 / (1 + over.length); if (!over.length || d - last < gap) return;
  const worst = over.sort((a, b) => X.healthOf(W[b]).value - X.healthOf(W[a]).value)[0], w = W[worst], moved = (L.moved[d] || []).some(m => m.from === worst);
  X.news.headline(w.amb && w.amb[0] >= 3 ? 'ambulances' : moved ? 'moved' : 'overflow', { hospital: X.siteName(worst), seed: d }, 'bad'); last = d; };
})();

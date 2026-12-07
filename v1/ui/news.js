// Headlines and calls (A5). Text lives in v1/news.json (embedded at build). They show in the alerts strip above the map
// (never over the controls), and they come more often as things get worse. Northern Ireland mode turns them on.
(function () {
'use strict';
const X = window.CatchmentV1UI, E = X.E, N = E.news, state = X.state, $ = id => document.getElementById(id);
const pick = (arr, seed) => arr[Math.abs(Math.floor(seed)) % arr.length];
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => v[k] != null ? v[k] : m);
let n = 0, last = -1e9;
// Slips: every short message over the map (a headline, a call, a new card, an approval stamp, and any later kind) is one
// slip in the alerts strip, made by X.slip({ kind, paper, text, ms, onTap }). `kind` is only a style name (see
// .news-item.<kind> in the CSS), so a new kind of message needs a style and nothing else.
// Headlines (kind good or bad) wait in a queue (6 Dec 2026): one at a time, at least --news-gap of real time apart, a repeat
// of one already waiting or showing is merged into it, none shows while the game holds them (an issue stop), and a tap or a
// sideways swipe sends one away. Every headline is kept in X.news.log so the year-end panel can list them.
const isHeadline = item => !item.kind || item.kind === 'good' || item.kind === 'bad';
const gapMs = () => { const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--news-gap')); return v > 0 ? v : 12000; };
const MAX_WAITING = 4;
let queue = [], shownAt = -1e9, pump = 0, held = false, current = null;
function put(item) { const box = $('news'); while (box.children.length >= 2) box.removeChild(box.firstChild);
  const d = document.createElement('div'); d.className = 'news-item ' + (item.kind || ''); d.innerHTML = '<span class="news-paper">' + X.esc(item.paper || pick(N.papers, n)) + '</span>' + X.esc(item.text) + (item.count > 1 ? ' <span class="news-count">×' + item.count + '</span>' : ''); if (item.hosp) d.dataset.hosp = item.hosp; box.appendChild(d); n++;
  const away = () => { if (d.parentNode) d.parentNode.removeChild(d); if (current === item) current = null; };
  if (item.onTap) { d.setAttribute('role', 'button'); d.tabIndex = 0; const go = () => { away(); item.onTap(); }; d.onclick = go; d.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } }; }
  else { d.onclick = away; let x0 = null; d.addEventListener('pointerdown', ev => { x0 = ev.clientX; }); d.addEventListener('pointermove', ev => { if (x0 !== null && Math.abs(ev.clientX - x0) > 40) { x0 = null; away(); } }); d.addEventListener('pointerup', () => { x0 = null; }); d.title = 'Tap or swipe to dismiss'; }
  setTimeout(away, item.ms || 7000); return d; }
function next() { clearTimeout(pump); pump = 0; if (X.state.game === 'menu') { queue = []; return; } if (!queue.length) return; const wait = shownAt + gapMs() - performance.now(); if (held || wait > 0) { if (!held) pump = setTimeout(next, wait + 20); return; }
  const item = queue.shift(); current = item; shownAt = performance.now(); put(item); if (queue.length) pump = setTimeout(next, gapMs() + 20); }
X.slip = item => X.news.show(item);
X.news = {
  on: false, data: N, fill, pick, log: [],
  // kind: good | bad | call | stamp | (none); paper: who says it; text: the headline
  show(item) { if (X.state.game === 'menu') return null; /* nothing from a game is shown over the menu (6 Dec 2026) */ if (!isHeadline(item)) return put(item);
    X.news.log.push({ text: item.text, paper: item.paper || '', kind: item.kind || '', day: X.state.run ? X.state.day : null });
    const same = queue.find(q => q.text === item.text) || (current && current.text === item.text ? current : null); if (same) { same.count = (same.count || 1) + 1; return null; }
    item.count = 1; queue.push(item); if (queue.length > MAX_WAITING) queue.shift(); /* the oldest gives way: every headline is still in the log the year-end panel lists */ next(); return null; },
  headline(key, vars, kind) { const list = N.headlines[key]; if (!list) return null; return this.show({ kind: kind || 'bad', paper: pick(N.papers, n * 7 + key.length), text: fill(pick(list, n * 3 + (vars && vars.seed || 0)), vars || {}), hosp: vars && vars.at || null }); },
  // an issue stop holds the headlines back; letting go shows the next one when its turn comes
  hold(on) { held = !!on; $('news').hidden = held; if (!held) next(); },
  waiting: () => queue.length,
  flush() { queue = []; clearTimeout(pump); pump = 0; },
  clear() { $('news').innerHTML = ''; queue = []; current = null; clearTimeout(pump); pump = 0; shownAt = -1e9; held = false; last = -1e9; X.news.log = []; }
};
// During a replay: react to what the log shows. The gap between headlines shrinks as more hospitals overflow.
X.news.dayHook = function newsDay(d) { if (!X.news.on || !state.run) return; const L = state.run.log, W = L.ward[d] || {};
  (L.events[d] || []).forEach(e => { X.news.headline('event_' + e.name, { hospital: e.at ? X.siteName(e.at) : '', at: e.at }, 'bad'); last = d; });
  const over = Object.keys(W).filter(id => X.healthOf(W[id]).level === 2 && X.inFocus(X.siteTrust(id)));
  const gap = 120 / (1 + over.length); if (!over.length || d - last < gap) return;
  const worst = over.sort((a, b) => X.healthOf(W[b]).value - X.healthOf(W[a]).value)[0], w = W[worst], moved = (L.moved[d] || []).some(m => m.from === worst);
  X.news.headline(w.amb && w.amb[0] >= 3 ? 'ambulances' : moved ? 'moved' : 'overflow', { hospital: X.siteName(worst), seed: d, at: worst }, 'bad'); last = d; };
})();

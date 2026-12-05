// Lettering on the 3D board. Labels are ordinary page text placed over the model, so they always face the reader and
// stay sharp while the model turns: counties in spaced small capitals, water in italics, towns by size once you zoom
// in, a hospital's name when you are close, and during a run the words beside a hospital under pressure
// ("12 waiting, 3 ambulances held"), the same words the flat map shows.
(function () {
'use strict';
const B = window.CatchmentBoard3D = window.CatchmentBoard3D || {};
B.buildLabels = function (X, S, board) {
  const state = X.state, map = X.E.map, stage = document.getElementById('mapstage'), box = document.createElement('div'); box.id = 'boardLabels'; box.className = 'board-labels'; box.setAttribute('aria-hidden', 'true'); stage.appendChild(box);
  const items = []; // { el, x, y, z, rank (lower wins a clash), far (largest map-units-per-pixel at which it shows) }
  const add = (text, cls, x, z, y, rank, far, key) => { const el = document.createElement('span'); el.className = 'board-label ' + cls; el.textContent = text; box.appendChild(el); const it = { el, x, z, y, rank, far, key, w: 0, h: 0, shown: false }; items.push(it); return it; };
  // the place names the flat map letters
  document.querySelectorAll('#map .places text').forEach(t => { const x = +t.getAttribute('x'), z = +t.getAttribute('y'), water = t.classList.contains('water'); add(t.textContent, water ? 'water' : 'county', x, z, water ? 0 : S.heightAt(x, z) + 1, water ? 3 : 4, 1e9); });
  const named = {}; map.zones.forEach(z => { if (/^rural_/.test(z.id) || /^belfast_/.test(z.id)) return; const name = z.name.replace(/\s*\(.*\)\s*/, ''); if (named[name]) return; named[name] = 1; const p = X.px(z.lon, z.lat); add(name, 'town' + (z.pop > 40000 ? ' big' : ''), p[0], p[1] + 5, S.heightAt(p[0], p[1]), 6 - Math.min(1.9, z.pop / 50000), z.pop > 40000 ? 1.1 : z.pop > 20000 ? 0.7 : 0.45); });
  add('Belfast', 'town big', X.px(-5.93, 54.597)[0], X.px(-5.93, 54.597)[1] + 16, 0, 4.5, 1.6);
  let dynamic = [];
  // on a narrow screen the pressure words are shortened; the full sentence is in the hospital's own sheet
  const narrow = () => window.innerWidth < 700, brief = m => [m.queue ? m.queue + ' waiting' : '', m.vans ? m.vans + ' held' : ''].filter(Boolean).join(' · ');
  function sync(plan) { dynamic.forEach(d => { d.el.remove(); const i = items.indexOf(d); if (i >= 0) items.splice(i, 1); }); dynamic = [];
    const marks = !plan && state.run ? (X.dayMarks || {}) : {};
    Object.keys(state.hospitals).forEach(id => { const st = map.sites.find(s => s.id === id), e = X.siteEls[id]; if (!st || !e || e.style.display === 'none') return; const p = X.sitePos(id), top = board.things ? board.things.top(id) : 0, m = marks[id];
      if (m && m.level >= 2 && (m.queue || m.vans) && m.text) dynamic.push(add(narrow() ? brief(m) : m.text, 'pressure', p[0], p[1], top + 2 * board.unit(), 1 - Math.min(0.9, (m.queue + m.vans * 5) / 400), 1e9, id));
      else dynamic.push(add(st.name, 'hospital', p[0], p[1], top + 2 * board.unit(), 2, 0.5, id)); });
    measure(); }
  function measure() { items.forEach(it => { if (!it.w) { it.w = it.el.offsetWidth; it.h = it.el.offsetHeight; } }); }
  function place() { const u = board.unit(), w = stage.clientWidth, h = stage.clientHeight, taken = []; measure(); let pressures = 0; const cap = u > 0.3 ? (narrow() ? 3 : 6) : 99; // from far away only the worst few are lettered
    // buildings come first: no name is set across a hospital
    if (board.things && state.game !== 'menu') { const T = board.things, d = T.state().drawn; Object.keys(d).forEach(id => { const s = T.sites[id], a = board.project(s.x, s.y, s.z), b = board.project(s.x, T.top(id), s.z), half = s.f / u * 0.62; if (a.front) taken.push([a.x - half, b.y + 6, a.x + half, a.y + half * 0.6]); }); }
    items.slice().sort((a, b) => a.rank - b.rank).forEach(it => { let show = u <= it.far && state.game !== 'menu'; let p = null; const press = it.el.classList.contains('pressure'); if (press && pressures >= cap) show = false;
      if (show) { p = board.project(it.x, it.y, it.z); show = p.front && p.x > -40 && p.x < w + 40 && p.y > -20 && p.y < h + 20; }
      if (show) { const left = press ? Math.max(4, Math.min(w - it.w - 4, p.x - it.w / 2)) : p.x - it.w / 2, r = [left - 3, p.y - it.h - 2, left + it.w + 3, p.y + 2]; if (taken.some(t => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1])) show = false; else { taken.push(r); if (press) pressures++; it.el.style.transform = 'translate3d(' + Math.round(left) + 'px,' + Math.round(p.y - it.h) + 'px,0)'; } }
      if (show !== it.shown) { it.shown = show; it.el.classList.toggle('on', show); } }); }
  return { sync, place, items };
};
})();

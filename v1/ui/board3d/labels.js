// Lettering on the 3D board. Labels are ordinary page text placed over the model, so they always face the reader and
// stay sharp while the model turns: counties in spaced small capitals, water in italics, towns by size once you zoom
// in, then villages and the districts of Belfast and Derry closer still (their names and places are OpenStreetMap's,
// from v1/detail.js), a hospital's name when you are close, and during a run the words beside a hospital under pressure
// ("12 waiting, 3 ambulances held"), the same words the flat map shows.
(function () {
'use strict';
const B = window.CatchmentBoard3D = window.CatchmentBoard3D || {};
B.buildLabels = function (X, S, board) {
  const state = X.state, map = X.E.map, stage = document.getElementById('mapstage'), box = document.createElement('div'); box.id = 'boardLabels'; box.className = 'board-labels'; box.setAttribute('aria-hidden', 'true'); stage.appendChild(box);
  let ver = 0; /* goes up whenever the labels themselves change */
  const items = []; // { el, x, y, z, rank (lower wins a clash), far (largest map-units-per-pixel at which it shows) }
  const add = (text, cls, x, z, y, rank, far, key) => { const el = document.createElement('span'); el.className = 'board-label ' + cls; el.textContent = text; if (key && map.sites.some(s => s.id === key)) el.dataset.hosp = key; /* for linked highlighting */ box.appendChild(el); const it = { el, text, x, z, y, rank, far, key, w: 0, h: 0, shown: false, press: false }; items.push(it); ver++; return it; };
  // the place names the flat map letters
  document.querySelectorAll('#map .places text').forEach(t => { const x = +t.getAttribute('x'), z = +t.getAttribute('y'), water = t.classList.contains('water'); add(t.textContent, water ? 'water' : 'county', x, z, water ? 0 : S.heightAt(x, z) + 1, water ? 3 : 4, 1e9); });
  const named = {}; map.zones.forEach(z => { if (/^rural_/.test(z.id) || /^belfast_/.test(z.id)) return; const name = z.name.replace(/\s*\(.*\)\s*/, ''); if (named[name]) return; named[name] = 1; const p = X.px(z.lon, z.lat); add(name, 'town' + (z.pop > 40000 ? ' big' : ''), p[0], p[1], S.heightAt(p[0], p[1]), 6 - Math.min(1.9, z.pop / 50000), z.pop > 40000 ? 1.1 : z.pop > 20000 ? 0.7 : 0.45); });
  add('Belfast', 'town big', X.px(-5.93, 54.597)[0], X.px(-5.93, 54.597)[1], 0, 4.5, 1.6);
  // more names as you come down: every place OpenStreetMap names that the game's own towns have not already lettered
  if (board.geo) { const have = items.filter(it => /\btown\b/.test(it.el.className)).map(it => ({ t: it.el.textContent.toLowerCase(), x: it.x, z: it.z })), FAR = [1.1, 0.42, 0.14, 0.055], CLS = ['town big', 'town', 'town small', 'town small district'];
    board.geo.places.forEach((p, i) => { const n = p.name.toLowerCase(), d = h => Math.hypot(h.x - p.x, h.z - p.z); if (have.some(h => h.t === n && d(h) < 60 || d(h) < 12 && (h.t.indexOf(n) >= 0 || n.indexOf(h.t) >= 0) || p.rank <= 1 && d(h) < 5)) return; have.push({ t: n, x: p.x, z: p.z });
      add(p.name, CLS[p.rank], p.x, p.z, S.heightAt(p.x, p.z), 6.2 + p.rank * 0.5 + i * 0.0005, FAR[p.rank]); }); }
  let dynamic = [];
  // on a narrow screen the pressure words are shortened; the full sentence is in the hospital's own sheet
  const narrow = () => window.innerWidth < 700, brief = m => [m.queue ? m.queue + ' waiting' : '', m.vans ? m.vans + ' held' : ''].filter(Boolean).join(' · ');
  let lastPlan = true; board.regroup = () => sync(lastPlan);
  // a landmark is named once you are close enough to see what it is
  let named2 = false; const nameLandmarks = () => { if (named2 || !board.landmarks) return; named2 = true; board.landmarks.list.forEach(L => { if (L.name && !/^Lough Neagh$/.test(L.name)) add(L.name, 'landmark', L.x, L.z, L.y, 5.6, 0.16).below = true; /* set under the landmark, not across it */ }); };
  // The words that change (a hospital's name, its pressure words, a group's count) are kept from one day to the next: a
  // label that is wanted again keeps its element and only has its words changed, and it is measured again only when
  // the shape of its words changes (figures are tabular, so "12 waiting" and "15 waiting" are the same width). Measuring
  // makes the browser lay the page out there and then, which was the dearest thing in a frame of a replay.
  const shape = t => t.replace(/\d/g, '0'); let pool = {}, next = {}, dynSig = '';
  const want = (text, cls, x, z, y, rank, far, key) => { let id = cls + '|' + (key || text), n = 0; while (next[id + '|' + n]) n++; id += '|' + n; let it = pool[id];
    if (it) { delete pool[id]; if (it.text !== text) { if (shape(it.text) !== shape(text)) it.w = 0; it.text = text; it.el.textContent = text; } it.x = x; it.z = z; it.y = y; it.rank = rank; it.far = far; }
    else { it = add(text, cls, x, z, y, rank, far, key); it.press = cls === 'pressure'; }
    it.fixed = false; next[id] = it; dynamic.push(it); return it; };
  function sync(plan) { lastPlan = plan; nameLandmarks(); dynamic = []; next = {};
    const marks = !plan && state.run ? (X.dayMarks || {}) : {};
    const T = board.things, done = {}; if (X.boardNotes) X.boardNotes().forEach(n => { want(n.text, n.cls, n.x, n.z, S.heightAt(n.x, n.z) + 1, n.rank, 1e9, n.key).below = !!n.below; });
    Object.keys(state.hospitals).forEach(id => { const st = map.sites.find(s => s.id === id), e = X.siteEls[id]; if (!st || !e || e.style.display === 'none' || !T) return; const G = T.groupOf(id), key = G ? G.lead : id; if (done[key]) return; done[key] = 1;
      const s = T.sites[id], x = G ? G.x : s.x, z = G ? G.z : s.z, top = T.top(key), ids = G ? G.ids : [id], ms = ids.map(k => marks[k]).filter(Boolean), worst = ms.sort((a, b) => b.level - a.level)[0], queue = ms.reduce((a, m) => a + m.queue, 0), vans = ms.reduce((a, m) => a + m.vans, 0);
      // a group: its count on the marker, always; then its pressure words or, close up, a hospital's name
      if (G) { want(String(G.ids.length), 'count', x, z, top + 1 * board.unit(), 0, 1e9, key).fixed = true; }
      if (worst && worst.level >= 2 && (queue || vans)) { const m = G ? { queue, vans, text: brief({ queue, vans }) } : worst; if (m.text) want(narrow() || G ? brief(m) : m.text, 'pressure', x, z, top + (G ? 16 : 2) * board.unit(), 1 - Math.min(0.9, (queue + vans * 5) / 400), 1e9, key); }
      else if (!G) want(st.name, 'hospital', x, z, top + 2 * board.unit(), 2, 0.5, id); });
    Object.keys(pool).forEach(id => { const d = pool[id]; d.el.remove(); const i = items.indexOf(d); if (i >= 0) items.splice(i, 1); }); pool = next;
    // the placing is done again only if something that decides it has changed (not for a figure that merely ticked up)
    const sig = dynamic.map(d => d.el.className + (d.key || '') + '|' + Math.round(d.x) + '|' + Math.round(d.z) + '|' + d.y.toFixed(1) + '|' + d.rank.toFixed(2) + '|' + (d.w ? shape(d.text).length : d.text)).join(';'); if (sig !== dynSig) { dynSig = sig; ver++; }
    measure(); }
  function measure() { items.forEach(it => { if (!it.w) { it.w = it.el.offsetWidth; it.h = it.el.offsetHeight; } }); }
  // placing depends only on the camera, the size of the stage, the labels and the buildings they keep clear of: a frame
  // in which none of those moved (ambulances driving, a pressure colour pulsing) keeps the placing it has
  let lastKey = ''; const camKey = () => { const e = board.camera.matrixWorld.elements, T = board.things; let k = stage.clientWidth + 'x' + stage.clientHeight + '|' + state.game + '|' + ver + '|' + window.innerWidth; for (let i = 0; i < 16; i++) k += '|' + e[i].toFixed(4); k += '|' + board.camera.fov + '|' + board.camera.aspect.toFixed(4) + '|' + board.camera.projectionMatrix.elements[8].toFixed(4) + '|' + board.camera.projectionMatrix.elements[9].toFixed(4) + '|' + (document.body.dataset.sheet || '') + (document.body.dataset.tool || ''); /* the sheet's shift of the view, and what it and the tray cover */ if (T && state.game !== 'menu') { let tops = 0, n = 0; const d = T.drawn(); for (const id in d) { tops += T.top(id) * (++n); } k += '|' + n + '|' + tops.toFixed(2) + '|' + T.unit().toFixed(4); } return k; };
  // Every label keeps wholly inside the part of the map that can be seen (not under the sheet), and off the floating
  // controls: a name cut by the edge of the screen is put away instead (clutter review).
  function place() { const key = camKey(); if (key === lastKey) return; lastKey = key; const u = board.unit(), w = stage.clientWidth, h = stage.clientHeight, F = X.freeArea ? X.freeArea() : { left: 0, top: 0, right: w, bottom: h, blocks: [] }, taken = F.blocks.slice(); measure();
    const inside = r => r[0] >= F.left + 2 && r[2] <= F.right - 2 && r[1] >= F.top + 2 && r[3] <= F.bottom - 2;
    // every point is projected here with one matrix worked out once, and nothing is read from the page between the
    // writes below (reading the stage's size after moving a label made the browser restyle the page each time)
    const pm = board.camera.projectionMatrix.elements, vm = board.camera.matrixWorldInverse.elements, pv = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) pv[c * 4 + r] = pm[r] * vm[c * 4] + pm[4 + r] * vm[c * 4 + 1] + pm[8 + r] * vm[c * 4 + 2] + pm[12 + r] * vm[c * 4 + 3];
    const project = (x, y, z) => { const k = 1 / (pv[3] * x + pv[7] * y + pv[11] * z + pv[15]); return { x: ((pv[0] * x + pv[4] * y + pv[8] * z + pv[12]) * k * 0.5 + 0.5) * w, y: (-(pv[1] * x + pv[5] * y + pv[9] * z + pv[13]) * k * 0.5 + 0.5) * h, front: (pv[2] * x + pv[6] * y + pv[10] * z + pv[14]) * k < 1 }; };
    const move = (it, left, top) => { const tf = 'translate3d(' + Math.round(left) + 'px,' + Math.round(top) + 'px,0)'; if (tf !== it.tf) { it.tf = tf; it.el.style.transform = tf; } }; let pressures = 0; const cap = u > 0.3 ? (narrow() ? 3 : 6) : 99; // from far away only the worst few are lettered
    // buildings come first: no name is set across a hospital
    if (board.things && state.game !== 'menu') { const T = board.things, d = T.drawn(); Object.keys(d).forEach(id => { const s = T.sites[id], a = project(s.x, s.y, s.z), b = project(s.x, T.top(id), s.z), half = s.f / u * 0.62; if (a.front) taken.push([a.x - half, b.y + 6, a.x + half, a.y + half * 0.6]); }); }
    // only the names this zoom calls for are sorted and placed (there are several hundred in all); the rest are put away
    const game = state.game, due = []; for (let i = 0; i < items.length; i++) { const it = items[i]; if (u <= it.far && game !== 'menu') due.push(it); else if (it.shown) { it.shown = false; it.el.classList.remove('on'); } }
    due.sort((a, b) => a.rank - b.rank).forEach(it => { let show = true, p = null; const press = it.press; if (press && pressures >= cap) show = false;
      if (show) { p = project(it.x, it.y, it.z); show = p.front && p.x > -40 && p.x < w + 40 && p.y > -20 && p.y < h + 20; }
      if (show && it.fixed) { move(it, p.x - it.w / 2, p.y - it.h); taken.push([p.x - it.w / 2 - 2, p.y - it.h - 2, p.x + it.w / 2 + 2, p.y + 2]); }
      else if (show) { // a hospital's words move to stay clear (above its marker, then to either side, then below); the marker itself never moves
        const moves = it.key ? (it.below ? [[-it.w / 2, 2], [14, -it.h / 2], [-it.w - 14, -it.h / 2]] : [[-it.w / 2, -it.h], [14, -it.h / 2 + 10], [-it.w - 14, -it.h / 2 + 10], [-it.w / 2, 30]]) : it.below ? [[-it.w / 2, 8]] : [[-it.w / 2, -it.h]]; let put = null;
        for (const mv of moves) { const left = press || it.key ? Math.max(F.left + 4, Math.min(F.right - it.w - 4, p.x + mv[0])) : p.x + mv[0], top = p.y + mv[1], r = [left - 3, top - 2, left + it.w + 3, top + it.h + 2]; if (inside(r) && !taken.some(t => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1])) { put = { left, top, r }; break; } }
        if (!put) show = false; else { taken.push(put.r); if (press) pressures++; move(it, put.left, put.top); } }
      if (show !== it.shown) { it.shown = show; it.el.classList.toggle('on', show); } }); }
  // the sheet and the tray move without the camera: once the sheet has settled, the labels are placed again
  const Sheet = window.CatchmentSheet; if (Sheet && Sheet.on) Sheet.on(() => { lastKey = ''; if (board.invalidate) board.invalidate(); });
  return { sync, place, items };
};
})();

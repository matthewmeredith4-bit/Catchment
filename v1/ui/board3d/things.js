// What the player puts on the board, in 3D: allowed sites, hospitals, ambulance stations, and during a run the
// pressure on each hospital (warm windows, a roof that turns amber then red, a queue of figures, held ambulances) and
// patients travelling the roads.
//
// A hospital is a stack of storeys, one for every 100 staffed beds (rounded, at least one), so heights compare at a
// glance. Its departments are small coloured blocks on the roof. Every pressure value shown here is the one the flat
// map shows: both read X.dayMarks, which app.js fills from the run's log once a day.
(function () {
'use strict';
const B = window.CatchmentBoard3D = window.CatchmentBoard3D || {};
const BEDS_A_STOREY = 100, VAN_CAP = 6, QUEUE_CAP = 30, A_FIGURE = 25, FIGURE_CAP = 12; // one figure stands for 25 people waiting (the exact count is in the label)
// a marker's width on screen, by its beds: five bands from 14 to 28 px, the same at every zoom (6 Dec 2026)
B.BANDS = [[150, 14], [300, 18], [500, 22], [800, 25], [1e9, 28]]; B.bedsOf = w => w ? (w.general || 0) + (w.icu || 0) + (w.maternity || 0) + (w.surgical || 0) : 0;
B.markPx = w => { const b = B.bedsOf(w); return B.BANDS.find(k => b < k[0])[1]; };
B.storeys = w => { if (!w) return 0; const beds = (w.general || 0) + (w.icu || 0) + (w.maternity || 0) + (w.surgical || 0); return beds > 0 ? Math.max(1, Math.round(beds / BEDS_A_STOREY)) : (w.ed || w.theatres ? 1 : 0); };
// departments, in the order they sit on the roof. Colours are the theme's department colours, never amber or red.
B.DEPTS = [['ed', 'A&E', '#3D6FA6'], ['icu', 'Intensive care', '#7A5EA8'], ['maternity', 'Maternity', '#C27BA0'], ['theatres', 'Theatres', '#5E8F6B']];

B.buildThings = function (THREE, X, S, C, board) {
  const state = X.state, M = window.CatchmentMotion, map = X.E.map, scene = S.scene, col = h => new THREE.Color(h), px = X.px;
  const sites = {}; map.sites.forEach(s => { const p = px(s.lon, s.lat); sites[s.id] = { id: s.id, x: p[0], z: p[1], x0: p[0], z0: p[1], y: S.heightAt(p[0], p[1]), near: 1e9, f: 9 }; });
  Object.values(sites).forEach(a => Object.values(sites).forEach(b => { if (a !== b) a.near = Math.min(a.near, Math.hypot(a.x - b.x, a.z - b.z)); }));
  // Every hospital stands at its site's true position, always. Its width on screen is fixed by its beds band (14 to 28 px)
  // and does not change as you zoom. Hospitals too close to tell apart are drawn as one marker with a count (a group); a
  // tap on a group glides in until they stand apart. Labels move to avoid each other (labels.js); markers never do.
  let U = 1, F = 9, K = 1; const GROUP_PX = 28, RING_PX = 7, SPLIT = 0.85; /* SPLIT: one press of + is 0.8 of the home view, one notch of the wheel about 0.83 */
  const rescale = () => { U = board.unit(); F = 24 * U; K = F / 9; };
  const where = st => { const s = sites[st.id], w = state.hospitals[st.id]; s.x = s.x0; s.z = s.z0; s.y = S.heightAt(s.x, s.z); s.px = w ? B.markPx(w) : RING_PX * 2; s.f = s.px * U; return s; };
  // groups: built hospitals whose markers would touch on screen
  let groups = {}, groupOf = {};
  function group() { groups = {}; groupOf = {}; const ids = Object.keys(shown).filter(id => shown[id].w), parent = {}; ids.forEach(id => { parent[id] = id; }); const find = a => parent[a] === a ? a : (parent[a] = find(parent[a]));
    /* grouped at the home view and further out only: the first step of zoom splits every group (7 Dec 2026, Matt) */
    const far = !board.homeUnit || U >= board.homeUnit() * SPLIT;
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const a = sites[ids[i]], b = sites[ids[j]]; if (far && Math.hypot(a.x - b.x, a.z - b.z) < ((a.px + b.px) / 2 + 3) * U) parent[find(ids[i])] = find(ids[j]); }
    ids.forEach(id => { const r = find(id); (groups[r] = groups[r] || []).push(id); });
    Object.keys(groups).forEach(r => { const g = groups[r]; if (g.length < 2) { delete groups[r]; return; } let x = 0, z = 0, beds = 0, x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; g.forEach(id => { const q = sites[id]; x += q.x; z += q.z; beds += B.bedsOf(shown[id].w); x0 = Math.min(x0, q.x); z0 = Math.min(z0, q.z); x1 = Math.max(x1, q.x); z1 = Math.max(z1, q.z); });
      const pad = Math.max(6, (x1 - x0 + z1 - z0) * 0.35), G = groups[r] = { ids: g, lead: g[0], x: x / g.length, z: z / g.length, beds, box: { x: x0 - pad, y: z0 - pad, width: x1 - x0 + pad * 2, height: z1 - z0 + pad * 2 } }; G.y = S.heightAt(G.x, G.z); g.forEach(id => { groupOf[id] = G; }); }); }
  const lam = c => new THREE.MeshLambertMaterial({ color: c }), unitBox = new THREE.BoxGeometry(1, 1, 1);
  const batch = (n, geo, material, cast) => { const m = new THREE.InstancedMesh(geo || unitBox, material || lam(0xffffff), n); m.count = 0; m.castShadow = cast !== false; m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; };
  const bodies = batch(420), bands = batch(420, null, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0 }), false), roofs = batch(40), rims = batch(40), depts = batch(160), plates = batch(40, null, null, false), garages = batch(90);
  const pawn = new THREE.LatheGeometry([[0, 0], [0.34, 0], [0.3, 0.75], [0.13, 0.92], [0.27, 1.1], [0.27, 1.32], [0, 1.5]].map(p => new THREE.Vector2(p[0], p[1])), 7);
  const people = batch(28 * FIGURE_CAP, pawn, lam(col(C.ink)), false), vans = batch(28 * VAN_CAP, null, lam(col(C.panel))), vanTops = batch(28 * VAN_CAP, null, lam(col(C.accent)), false);
  const dots = batch(200, new THREE.IcosahedronGeometry(0.62, 0), lam(col(C.accent).lerp(col(C.ink), 0.45)), false);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), new THREE.MeshBasicMaterial({ color: col(C.accent), side: THREE.DoubleSide, transparent: true, opacity: 0.9 })); ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
  /* linked highlighting (ui/link.js): a thin ring under every hospital the pointer's subject names */
  const litRings = []; let litIds = [];
  function placeLit() { let n = 0; litIds.forEach(id => { const s0 = sites[id]; if (!s0 || !shown[id] || !shown[id].w || id === state.sel) return; const G = groupOf[id], s = G ? { x: G.x, y: G.y, z: G.z, f: GROUP_PX * U } : s0; let r = litRings[n]; if (!r) { r = litRings[n] = new THREE.Mesh(ring.geometry, new THREE.MeshBasicMaterial({ color: col(C.ink), side: THREE.DoubleSide, transparent: true, opacity: 0.75 })); r.rotation.x = -Math.PI / 2; scene.add(r); } const k = (s.f * 0.5 + 2.2 * K) * 1.3; r.position.set(s.x, s.y + 0.3, s.z); r.scale.set(k, k, 1); r.visible = true; n++; }); for (let i = n; i < litRings.length; i++) litRings[i].visible = false; }
  function lit(ids) { litIds = ids || []; placeLit(); board.invalidate(); }
  const ghost = new THREE.Mesh(unitBox, new THREE.MeshLambertMaterial({ color: col(C.accent), transparent: true, opacity: 0.28, depthWrite: false })); ghost.visible = false; scene.add(ghost);
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), tmp = new THREE.Color();
  const put = (mesh, i, x, y, z, sx, sy, sz, colour) => { m4.compose(v1.set(x, y, z), q0, v2.set(sx, sy, sz)); mesh.setMatrixAt(i, m4); if (colour) mesh.setColorAt(i, colour); };
  const done = mesh => { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; };
  const rings = batch(40, new THREE.RingGeometry(0.62, 1, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), false), qFlat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), cRing = col(C.ink).lerp(col(C.land), 0.35); rings.receiveShadow = false; rings.renderOrder = 3;
  let pointer = null, near = null; // where the pointer meets the ground, and the possible site nearest to it
  const reach = [], reachGeo = new THREE.CircleGeometry(1, 48), reachMat = new THREE.MeshBasicMaterial({ color: col(C.accent), transparent: true, opacity: 0.16, depthWrite: false });
  const cBody = col(C.panel), cCool = col('#9FB2B8'), cWarm = col('#F6C668'), cRoof = [col(C.accent), col(C.amber), col(C.red), col(C.hot)], cPlate = col(C.panel), cCalm = col(C.panel).lerp(col(C.accent), 0.25), cTop = col(C.accent).lerp(col(C.panel), 0.12), cHint = col(C.accent), cDim = col(C.paper), deptCol = B.DEPTS.map(d => col(d[2]).lerp(col(C.panel), 0.22));
  const ease = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

  let drawn = {}, shown = {}, plan = true, rising = false, pulsing = false, hinting = false, proxies = [], lastMarks = {}, flows = [], flowKey = '', flowOn = false;
  const built = {}; // site id -> { born, storeys } so a new or taller hospital rises storey by storey
  function sync(isPlan) { plan = isPlan; rescale(); map.sites.forEach(where); const now = performance.now(), marks = !plan && state.run ? (X.dayMarks || {}) : {}; shown = {};
    map.sites.forEach(st => { const e = X.siteEls[st.id], w = state.hospitals[st.id], vis = e && e.style.display !== 'none', cls = e ? e.getAttribute('class') || '' : '';
      if (!vis) { delete built[st.id]; return; } const n = B.storeys(w), b = built[st.id];
      if (w) { if (!b) built[st.id] = { born: board.quiet || !board.seen ? -1e9 : now, from: 0, storeys: n }; else if (b.storeys !== n) { const cur = heightNow(b, now); built[st.id] = { born: now, from: Math.min(cur, n), storeys: n }; } } else delete built[st.id];
      shown[st.id] = { w, n, dim: / dim/.test(cls), hint: / hint/.test(cls), mark: marks[st.id] || null }; });
    // a hospital that has just tipped into the red pulses once; if it is off screen the camera leans towards it
    if (!plan && state.playing) Object.keys(marks).forEach(id => { const m = marks[id], was = lastMarks[id]; if (m.level >= 2 && was !== undefined && was < 2 && built[id] && !M.reduced()) { built[id].pulse = now; } /* no camera nudge while the clock runs (6 Dec 2026): the pulse marks it, the player moves the camera */ });
    lastMarks = {}; Object.keys(marks).forEach(id => { lastMarks[id] = marks[id].level; }); if (plan) lastMarks = {};
    board.seen = true; group(); write(now); routes(); ring.visible = false; ghost.visible = false; if (litIds.length) placeLit(); const sel = state.sel && sites[state.sel];
    if (sel && shown[state.sel]) { const G = groupOf[state.sel], s = G ? { x: G.x, y: G.y, z: G.z, f: GROUP_PX * U } : sel, r = s.f * 0.5 + 2.2 * K; ring.position.set(s.x, s.y + 0.35, s.z); ring.scale.set(r * 1.42, r * 1.42, 1); ring.visible = true;
      if (plan && !shown[state.sel].w && !(X.siteHidden && X.siteHidden(state.sel))) { const gf = 18 * U; ghost.position.set(s.x, s.y + gf * 0.17, s.z); ghost.scale.set(gf, gf * 0.34, gf); ghost.visible = true; } }
    const sig = F.toFixed(1) + '|' + Object.keys(groups).join() + '|' + Object.keys(shown).map(id => id + (shown[id].w ? shown[id].n : '-') + (shown[id].mark ? Math.min(6, shown[id].mark.vans) : '')).join() + '|' + Object.keys(state.stations).length; if (sig !== shadowSig) { shadowSig = sig; board.shadows(); } else board.invalidate(); } // shadows are redrawn only when something that casts one has changed
  let shadowSig = '';
  const heightNow = (b, now) => { const t = (now - b.born) / 600; return t >= 1 ? b.storeys : b.from + (b.storeys - b.from) * ease(t); };
  function nudge(id) { if (board.following()) return; const s = sites[id], p = board.project(s.x, s.y, s.z), w = document.getElementById('mapstage').clientWidth, h = document.getElementById('mapstage').clientHeight; if (p.x > 20 && p.x < w - 20 && p.y > 20 && p.y < h - 20) return; const v = board.view; board.fly(Object.assign({}, v, { x: v.x + (s.x - v.x) * 0.35, z: v.z + (s.z - v.z) * 0.35 }), 500); }

  function write(now) { let nb = 0, nw = 0, nr = 0, nd = 0, np = 0, npe = 0, nv = 0; rising = false; pulsing = false; hinting = false; proxies = []; drawn = {};
    const open = plan && X.sitesOpen && X.sitesOpen(), one = (id, sh, s, f, n, mk, members) => { const STOREY = f * 0.34;
      const b = built[id] || { born: -1e9, from: 0, storeys: n }, hNow = members ? n : heightNow(b, now); if (hNow < n) rising = true;
      const lvl = mk ? mk.level : 0, warm = mk ? Math.max(0, Math.min(1, mk.value)) : 0.12, fade = sh.dim ? 0.55 : 0;
      if (n === 0) { put(bodies, nb++, s.x, s.y + 0.3 * K, s.z, f, 0.6 * K, f, tmp.copy(cBody).lerp(cDim, fade)); proxies.push({ id, x: s.x, y: s.y, z: s.z, f, h: K }); s.top = K; drawn[id] = { storeys: 0, level: 0, warmth: 0, vans: 0, queue: 0, px: f / U }; return; }
      const top = Math.max(0.001, hNow) * STOREY;
      for (let k = 0; k < Math.ceil(hNow - 1e-6); k++) { const part = Math.min(1, hNow - k), y0 = s.y + k * STOREY, hh = STOREY * part; put(bodies, nb++, s.x, y0 + hh / 2, s.z, f, hh, f, tmp.copy(cBody).lerp(cDim, fade));
        if (part > 0.6) put(bands, nw++, s.x, y0 + STOREY * 0.56, s.z, f * 1.014, STOREY * 0.34, f * 1.014, tmp.copy(cCool).lerp(cWarm, warm).lerp(cDim, fade)); }
      let rs = 1; if (b.pulse) { const t = (now - b.pulse) / 700; if (t < 1) { rs = 1 + 0.22 * Math.sin(t * Math.PI); pulsing = true; } else b.pulse = 0; }
      const kf = f / 9; put(rims, nr, s.x, s.y + top + 0.25 * kf, s.z, f * 1.2 * rs, 0.5 * kf, f * 1.2 * rs, tmp.copy(lvl ? cRoof[Math.min(2, lvl)] : cCalm).lerp(cDim, fade)); put(roofs, nr++, s.x, s.y + top + 0.4 * kf, s.z, f * 0.92 * rs, 0.6 * kf, f * 0.92 * rs, tmp.copy(lvl >= 3 ? cRoof[2] : cTop).lerp(cDim, fade));
      if (hNow >= n && !members) { const have = B.DEPTS.map((d, i) => sh.w[d[0]] > 0 ? i : -1).filter(i => i >= 0), side = f * 0.3; have.forEach((di, k) => { const ox = (k % 2 ? 1 : -1) * f * 0.22, oz = (k < 2 ? -1 : 1) * f * 0.22; put(depts, nd++, s.x + ox, s.y + top + 1.15 * kf, s.z + oz, side, 1.1 * kf, side, tmp.copy(deptCol[di]).lerp(cDim, fade)); }); }
      (members || [id]).forEach(m => { proxies.push({ id: m, x: s.x, y: s.y, z: s.z, f: f * 1.2, h: top + 1.6 * kf }); sites[m].top = top + 1.7 * kf; drawn[m] = { storeys: members ? B.storeys(shown[m].w) : b.storeys, level: lvl, warmth: warm, vans: 0, queue: 0, figures: 0, px: f / U, x: s.x, z: s.z, grouped: members ? members.length : 0 }; });
      // pressure outside the doors: held ambulances in a row to the west, people waiting to the east; capped, the count is in the label
      if (mk && !sh.dim) { const nvans = Math.min(VAN_CAP, mk.vans), nq = Math.min(QUEUE_CAP, mk.queue), nf = Math.min(FIGURE_CAP, Math.ceil(mk.queue / A_FIGURE)), V = K * 1.7;
        drawn[id].vans = nvans; drawn[id].queue = nq; drawn[id].figures = nf; for (let k = 0; k < nvans; k++) { const x = s.x - f * 0.6 - (1.6 + k * 3.1) * V; put(vans, nv, x, s.y + 0.75 * V, s.z + f * 0.3, 2.5 * V, 1.1 * V, 1.3 * V); put(vanTops, nv++, x - 0.35 * V, s.y + 1.45 * V, s.z + f * 0.3, 1.5 * V, 0.35 * V, 1.32 * V); }
        for (let k = 0; k < nf; k++) put(people, npe++, s.x + f * 0.6 + (1.2 + (k % 4) * 1.5) * V, s.y, s.z - f * 0.3 + Math.floor(k / 4) * 1.6 * V, V * 1.25, V * 1.25, V * 1.25); } };
    let nring = 0; near = null; let nd2 = (44 * U) * (44 * U);
    map.sites.forEach(st => { const sh = shown[st.id], s = sites[st.id]; if (!sh) return;
      // a possible site: a small flat ring on the ground, only while the Hospital tool is on; the one nearest the pointer is picked out
      if (!sh.w) { if (!open) return; if (sh.hint) hinting = true; if (pointer) { const d = (s.x - pointer.x) * (s.x - pointer.x) + (s.z - pointer.z) * (s.z - pointer.z); if (d < nd2) { nd2 = d; near = st.id; } } s.ring = nring; nring++; proxies.push({ id: st.id, x: s.x, y: s.y, z: s.z, f: RING_PX * 3 * U, h: K * 0.5 }); return; }
      const G = groupOf[st.id]; if (G) { if (G.lead !== st.id) return; const marks = G.ids.map(id => shown[id].mark).filter(Boolean), mk = marks.length ? { level: Math.max(...marks.map(m => m.level)), value: Math.max(...marks.map(m => m.value)), vans: marks.reduce((a, m) => a + m.vans, 0), queue: marks.reduce((a, m) => a + m.queue, 0) } : null;
        one(st.id, { w: sh.w, dim: G.ids.every(id => shown[id].dim) }, G, GROUP_PX * U, Math.min(12, Math.max(1, Math.round(G.beds / BEDS_A_STOREY))), mk, G.ids); return; }
      one(st.id, sh, s, s.f, sh.n, sh.mark, null); });
    // the rings
    let ri = 0; map.sites.forEach(st => { const sh = shown[st.id], s = sites[st.id]; if (!sh || sh.w || !open) return; const hot = st.id === near || st.id === state.sel, pulse = sh.hint && !M.reduced() ? 1 + 0.18 * (0.5 + 0.5 * Math.sin(now / 420)) : 1, r = RING_PX * U * (hot ? 1.45 : 1) * pulse;
      m4.compose(v1.set(s.x, s.y + 0.3 * K, s.z), qFlat, v2.set(r, r, 1)); rings.setMatrixAt(ri, m4); rings.setColorAt(ri, tmp.copy(hot || sh.hint ? cHint : cRing).lerp(cDim, sh.dim ? 0.6 : 0)); ri++; });
    rings.count = ri; done(rings);
    bodies.count = nb; bands.count = nw; roofs.count = nr; rims.count = nr; depts.count = nd; plates.count = 0; people.count = npe; vans.count = nv; vanTops.count = nv; [bodies, bands, roofs, rims, depts, plates, people, vans, vanTops].forEach(done);
    // ambulance stations: a small garage beside the town
    let ng = 0; Object.keys(state.stations).forEach(z => { const n = state.stations[z]; if (!n) return; const q = map.zones.find(k => k.id === z); if (!q) return; const p = px(q.lon, q.lat), k = (1 + Math.min(1.2, Math.sqrt(n) * 0.22)) * K * 0.8, x = p[0] + 3.6 * K, zz = p[1] + 3.2 * K, y = S.heightAt(x, zz); put(garages, ng++, x, y + 0.9 * k, zz, 3 * k, 1.8 * k, 2.2 * k, tmp.copy(cRoof[0]).lerp(cBody, 0.25).lerp(cDim, X.inFocus(q.trust) ? 0 : 0.55)); });
    garages.count = ng; done(garages);
    // the Ambulance tool's reach rings (ui/tools.js): flat discs laid on the ground round each station, in plan mode only
    const rr = X.reach ? X.reach() : []; while (reach.length < rr.length) { const m = new THREE.Mesh(reachGeo, reachMat); m.rotation.x = -Math.PI / 2; m.renderOrder = 4; scene.add(m); reach.push(m); }
    reach.forEach((m, i) => { const r = rr[i]; m.visible = !!r; if (r) { m.position.set(r.x, S.heightAt(r.x, r.y) + 0.5 * K, r.y); m.scale.set(r.r, r.r, 1); } }); }

  // ---- patients on the roads: each town's patients travel to its nearest A&E, along a main road where one runs that way
  const nearestOn = (r, x, z) => { let best = 1e9, at = 0; r.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < best) { best = d; at = i; } }); return { d: best, i: at }; };
  function routes() { const on = !plan && !!state.run && !M.reduced(), ids = on ? Object.keys(shown).filter(id => shown[id].w && shown[id].w.ed > 0 && !shown[id].dim) : [], key = on ? ids.join() + '|' + (state.focus || '') : '';
    flowOn = on && ids.length > 0; if (key === flowKey) return; flowKey = key; flows = []; if (!flowOn) { dots.count = 0; done(dots); return; }
    const total = map.zones.reduce((a, z) => a + z.pop, 0), N = Math.min(200, (window.innerWidth < 700 ? 90 : 160)); let rnd = B.rand(31);
    map.zones.forEach(z => { if (!X.inFocus(z.trust)) return; const p = px(z.lon, z.lat); let h = null, hd = 1e9; ids.forEach(id => { const s = sites[id], d = Math.hypot(s.x - p[0], s.z - p[1]); if (d < hd) { hd = d; h = s; } }); if (!h || hd < 6) return;
      let path = [[p[0], p[1]], [h.x, h.z]], bestCost = hd * 1.25; S.roadPts.forEach(r => { const a = nearestOn(r, p[0], p[1]), b = nearestOn(r, h.x, h.z); if (a.d > 30 || b.d > 30 || a.i === b.i) return; const seg = a.i < b.i ? r.slice(a.i, b.i + 1) : r.slice(b.i, a.i + 1).reverse(); let len = a.d + b.d; for (let i = 1; i < seg.length; i++) len += Math.hypot(seg[i][0] - seg[i - 1][0], seg[i][1] - seg[i - 1][1]); if (len < bestCost) { bestCost = len; path = [[p[0], p[1]]].concat(seg, [[h.x, h.z]]); } });
      const cum = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
      const n = Math.max(z.pop > 20000 ? 1 : 0, Math.round(z.pop / total * N)); for (let k = 0; k < n; k++) flows.push({ path, cum, len: cum[cum.length - 1], t: rnd(), to: h.id }); }); }
  function moveDots(dt) { if (!flowOn) return false; const speed = state.playing ? Math.max(0.5, Math.min(4, (state.speed || 30) / 30)) : 0; let n = 0; const dk = Math.max(1, Math.min(7, U * 2.6));
    flows.forEach(f => { f.t += dt * 0.018 * speed / Math.max(40, f.len) * 3; if (f.t >= 1) f.t -= 1; const d = f.t * f.len; let i = 1; while (i < f.cum.length - 1 && f.cum[i] < d) i++; const a = f.path[i - 1], b = f.path[i], k = (d - f.cum[i - 1]) / Math.max(1e-6, f.cum[i] - f.cum[i - 1]), x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; if (n < 200) put(dots, n++, x, S.heightAt(x, z) + 0.9 * dk, z, dk, dk, dk); });
    dots.count = n; done(dots); return speed > 0; }

  // ---- picking and crowding
  const ray = new THREE.Raycaster(), box3 = new THREE.Box3(), hit = new THREE.Vector3();
  function pick(nx, ny) { ray.setFromCamera(new THREE.Vector2(nx, ny), board.camera); let best = null, bd = 1e9; proxies.forEach(p => { box3.min.set(p.x - p.f / 2, p.y, p.z - p.f / 2); box3.max.set(p.x + p.f / 2, p.y + p.h, p.z + p.f / 2); if (ray.ray.intersectBox(box3, hit)) { const d = hit.distanceTo(ray.ray.origin); if (d < bd) { bd = d; best = p.id; } } }); return best; }
  // hospitals (or sites) closer than a fingertip on screen: returns the box of the map to glide in to, or null
  const crowd = id => groupOf[id] ? groupOf[id].box : null;
  // the pointer over the ground (board.js): the nearest possible site is picked out
  const hover = g => { const was = near; pointer = g; if (!(plan && X.sitesOpen && X.sitesOpen())) { near = null; return; } write(performance.now()); if (near !== was) board.invalidate(); };

  function tick(now, dt) { let changed = false; if (rising || pulsing || hinting) { write(now); if (rising) board.shadows(); changed = true; } if (moveDots(dt)) changed = true; return changed; }
  const busy = () => rising || pulsing || (hinting && !M.reduced()) || (flowOn && state.playing);
  let lastU = 0; function camera() { const u = board.unit(); if (lastU && Math.abs(u - lastU) / lastU < 0.03) return; lastU = u; rescale(); map.sites.forEach(where); const before = Object.keys(groups).map(k => groups[k].ids.join('+')).join(); group(); write(performance.now()); if (before !== Object.keys(groups).map(k => groups[k].ids.join('+')).join() && board.regroup) board.regroup(); const G = state.sel && groupOf[state.sel], sel = G ? { x: G.x, y: G.y, z: G.z, f: GROUP_PX * U } : state.sel && sites[state.sel]; if (sel && ring.visible) { const r = sel.f * 0.5 + 2.2 * K; ring.position.set(sel.x, sel.y + 0.35, sel.z); ring.scale.set(r * 1.42, r * 1.42, 1); if (ghost.visible) { const gf = 18 * U; ghost.position.set(sel.x, sel.y + gf * 0.17, sel.z); ghost.scale.set(gf, gf * 0.34, gf); } } S.scaleTowns(Math.max(1, Math.min(3.4, u * 1.5))); board.shadows(); }
  return { sync, tick, busy, pick, crowd, camera, hover, lit, sites, groups: () => groups, groupOf: id => groupOf[id] || null, near: () => near, top: id => sites[id] ? sites[id].y + (sites[id].top || 0) : 0, state: () => ({ drawn, shown, built, flows: flows.length, dots: dots.count, people: people.count, vans: vans.count, roofs: roofs.count, storeys: bodies.count, rings: rings.count, groups: Object.keys(groups).length, unit: U }) };
};
})();

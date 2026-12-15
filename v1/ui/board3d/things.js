// What the player puts on the board, in 3D: allowed sites, hospitals, ambulance stations, and during a run the
// pressure on each hospital (warm windows, a roof that turns amber then red, a queue of figures, held ambulances) and
// patients travelling the roads.
//
// A hospital is a small building: a wide ground floor with a ward tower on it, one storey for every 100 staffed beds
// (rounded, at least one), so heights compare at a glance. Its departments are parts of the building in their own
// colours: an A&E bay at the front, a maternity wing to the east, a theatres wing to the west, a helipad for intensive
// care. A sign with an H stands on the roof. Every pressure value shown here is the one the flat map shows: both read
// X.dayMarks, which app.js fills from the run's log once a day.
//
// Around the towns (14 Dec 2026, the tycoon look): ambulance stations as garages with parked vans, GP surgeries, care
// homes and home-care cars, crisis-team bases and staff at the hospital door. These are scenery that follows the
// player's choices (state.stations, state.gps, state.care, state.mh, the staff plan): they show that a choice was made
// and roughly how big it is; no game figure is read from them or changed here. The small ones appear when the map is
// zoomed in, or while their own tool is on.
(function () {
'use strict';
const B = window.CatchmentBoard3D = window.CatchmentBoard3D || {};
const BEDS_A_STOREY = 100, VAN_CAP = 6, QUEUE_CAP = 30, A_FIGURE = 25, FIGURE_CAP = 12; // one figure stands for 25 people waiting (the exact count is in the label)
// a marker's width on screen, by its beds: five bands from 14 to 28 px, the same at every zoom (6 Dec 2026)
B.BANDS = [[150, 14], [300, 18], [500, 22], [800, 25], [1e9, 28]]; B.bedsOf = w => w ? (w.general || 0) + (w.icu || 0) + (w.maternity || 0) + (w.surgical || 0) : 0;
B.markPx = w => { const b = B.bedsOf(w); return B.BANDS.find(k => b < k[0])[1]; };
// zoomed in, a hospital stops shrinking with the map: it keeps at least this width on the ground (map units, by the same
// beds bands), so it stands among its town's buildings at a believable size (14 Dec 2026)
B.GROUND = [8, 10, 12, 14, 16]; B.groundW = w => { const b = B.bedsOf(w); return B.GROUND[B.BANDS.findIndex(k => b < k[0])]; };
B.storeys = w => { if (!w) return 0; const beds = (w.general || 0) + (w.icu || 0) + (w.maternity || 0) + (w.surgical || 0); return beds > 0 ? Math.max(1, Math.round(beds / BEDS_A_STOREY)) : (w.ed || w.theatres ? 1 : 0); };
// departments, in the order they sit on the roof. Colours are the theme's department colours, never amber or red.
B.DEPTS = [['ed', 'A&E', '#3D6FA6'], ['icu', 'Intensive care', '#7A5EA8'], ['maternity', 'Maternity', '#C27BA0'], ['theatres', 'Theatres', '#5E8F6B']];

B.buildThings = function (THREE, X, S, C, board) {
  const Eng = window.CatchmentV1, state = X.state, M = window.CatchmentMotion, map = X.E.map, scene = S.scene, col = h => new THREE.Color(h), px = X.px;
  const sites = {}; map.sites.forEach(s => { const p = px(s.lon, s.lat); sites[s.id] = { id: s.id, x: p[0], z: p[1], x0: p[0], z0: p[1], y: S.heightAt(p[0], p[1]), near: 1e9, f: 9 }; });
  Object.values(sites).forEach(a => Object.values(sites).forEach(b => { if (a !== b) a.near = Math.min(a.near, Math.hypot(a.x - b.x, a.z - b.z)); }));
  // Every hospital stands at its site's true position, always. Its width on screen is fixed by its beds band (14 to 28 px)
  // and does not change as you zoom. Hospitals too close to tell apart are drawn as one marker with a count (a group); a
  // tap on a group glides in until they stand apart. Labels move to avoid each other (labels.js); markers never do.
  let U = 1, F = 9, K = 1; const GROUP_PX = 28, RING_PX = 7, SPLIT = 0.85; /* SPLIT: one press of + is 0.8 of the home view, one notch of the wheel about 0.83 */
  const rescale = () => { U = board.unit(); F = 24 * U; K = F / 9; };
  const where = st => { const s = sites[st.id], w = state.hospitals[st.id]; s.x = s.x0; s.z = s.z0; s.y = S.heightAt(s.x, s.z); s.px = w ? B.markPx(w) : RING_PX * 2; s.f = w ? Math.max(s.px * U, ground(s, w)) : s.px * U; return s; };
  const ground = (s, w) => Math.min(B.groundW(w), s.near * 0.7); // never so wide that neighbouring sites would touch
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
  const bodies = batch(700), bands = batch(700, null, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0 }), false), roofs = batch(40), rims = batch(40), depts = batch(320), plates = batch(40, null, null, false), garages = batch(90);
  // small parts (canopies, signs, cranes, doors), helipads, the buildings round the towns and what is parked beside them
  const trim = batch(900, null, null, false), pads = batch(80, new THREE.CylinderGeometry(0.5, 0.5, 1, 20), null, false), civic = batch(520), civicTop = batch(520, null, null, false), parked = batch(260, null, lam(col(C.panel)), false), parkedTop = batch(260, null, null, false);
  const pawn = new THREE.LatheGeometry([[0, 0], [0.34, 0], [0.3, 0.75], [0.13, 0.92], [0.27, 1.1], [0.27, 1.32], [0, 1.5]].map(p => new THREE.Vector2(p[0], p[1])), 7);
  const people = batch(28 * FIGURE_CAP, pawn, lam(col(C.ink)), false), vans = batch(28 * VAN_CAP, null, lam(col(C.panel)), false) /* held ambulances come and go daily: they cast no shadow, so the shadows are not redrawn for them */, vanTops = batch(28 * VAN_CAP, null, lam(col(C.accent)), false);
  // ambulances on the roads (a white body, a teal top), staff at the door (teal) and people walking in (ink)
  const dots = batch(200, null, lam(col(C.panel)), false), dotTops = batch(200, null, lam(col(C.accent)), false), dotBase = batch(200, null, lam(col(C.ink).lerp(col(C.panel), 0.2)), false), staffers = batch(28 * 3, pawn, lam(col(C.accent)), false), walkers = batch(60, pawn, lam(col(C.ink).lerp(col(C.panel), 0.25)), false);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), new THREE.MeshBasicMaterial({ color: col(C.accent), side: THREE.DoubleSide, transparent: true, opacity: 0.9 })); ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
  /* linked highlighting (ui/link.js): a thin ring under every hospital the pointer's subject names */
  const litRings = []; let litIds = [];
  function placeLit() { let n = 0; litIds.forEach(id => { const s0 = sites[id]; if (!s0 || !shown[id] || !shown[id].w || id === state.sel) return; const G = groupOf[id], s = G ? { x: G.x, y: G.y, z: G.z, f: GROUP_PX * U } : s0; let r = litRings[n]; if (!r) { r = litRings[n] = new THREE.Mesh(ring.geometry, new THREE.MeshBasicMaterial({ color: col(C.ink), side: THREE.DoubleSide, transparent: true, opacity: 0.75 })); r.rotation.x = -Math.PI / 2; scene.add(r); } const k = (s.f * 0.5 + 2.2 * K) * 1.3; r.position.set(s.x, s.y + 0.3, s.z); r.scale.set(k, k, 1); r.visible = true; n++; }); for (let i = n; i < litRings.length; i++) litRings[i].visible = false; }
  function lit(ids) { litIds = ids || []; placeLit(); board.invalidate(); }
  const ghost = new THREE.Mesh(unitBox, new THREE.MeshLambertMaterial({ color: col(C.accent), transparent: true, opacity: 0.28, depthWrite: false })); ghost.visible = false; scene.add(ghost);
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), qY = new THREE.Quaternion(), yAxis = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), tmp = new THREE.Color();
  const putR = (mesh, i, x, y, z, sx, sy, sz, ang) => { m4.compose(v1.set(x, y, z), qY.setFromAxisAngle(yAxis, ang), v2.set(sx, sy, sz)); mesh.setMatrixAt(i, m4); };
  const put = (mesh, i, x, y, z, sx, sy, sz, colour) => { m4.compose(v1.set(x, y, z), q0, v2.set(sx, sy, sz)); mesh.setMatrixAt(i, m4); if (colour) mesh.setColorAt(i, colour); };
  const done = mesh => { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; };
  const rings = batch(40, new THREE.RingGeometry(0.62, 1, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), false), qFlat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), cRing = col(C.ink).lerp(col(C.land), 0.35); rings.receiveShadow = false; rings.renderOrder = 3;
  let pointer = null, near = null; // where the pointer meets the ground, and the possible site nearest to it
  const reach = [], reachGeo = new THREE.CircleGeometry(1, 48), reachMat = new THREE.MeshBasicMaterial({ color: col(C.accent), transparent: true, opacity: 0.16, depthWrite: false });
  const cBody = col(C.panel), cCool = col('#9FB2B8'), cWarm = col('#F6C668'), cRoof = [col(C.accent), col(C.amber), col(C.red), col(C.hot)], cPlate = col(C.panel), cCalm = col(C.panel).lerp(col(C.accent), 0.25), cTop = col(C.accent).lerp(col(C.panel), 0.12), cHint = col(C.accent), cDim = col(C.paper), deptCol = B.DEPTS.map(d => col(d[2]).lerp(col(C.panel), 0.22));
  const ease = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  const cWhite = col(C.panel), cPlot = col(C.panel).lerp(col(C.road), 0.35), cRoofDark = col(C.accent).lerp(col(C.panel), 0.4), cCrane = col(C.ink).lerp(col(C.panel), 0.35), cDoor = col(C.ink).lerp(col(C.panel), 0.45), cPad = col(C.panel).lerp(col(C.ink), 0.12), cGarage = cRoof[0].clone().lerp(cBody, 0.25);
  const cWall = col(C.town).lerp(col(C.panel), 0.5), cGp = col(C.accent).lerp(col(C.water), 0.55), cCare = col(C.road).lerp(col(C.ink), 0.12), cMh = col(C.ink).lerp(col(C.water), 0.55); // quiet roof colours: teal-blue surgeries, sand care homes, slate crisis bases (never amber or red)
  const RISE = 900, GROW = 600, POP = 320, FOLD = 320, NEAR = 0.62; // ms; NEAR: the small buildings round the towns show once the view is this much closer than the home view
  const zonePos = {}; map.zones.forEach(z => { zonePos[z.id] = px(z.lon, z.lat); });
  // shares a whole number out by weight (largest remainders), so 24 care homes land in 24 places in proportion to the towns' sizes
  const share = (total, weight) => { const ids = Object.keys(weight), sum = ids.reduce((a, k) => a + weight[k], 0), out = {}; if (!(total > 0) || !(sum > 0)) return out; let left = total; const rest = ids.map(k => { const v = total * weight[k] / sum, n = Math.floor(v); out[k] = n; left -= n; return [k, v - n]; }).sort((a, b) => b[1] - a[1]); for (let i = 0; i < left && i < rest.length; i++) out[rest[i][0]]++; return out; };
  const A_HOME = 500, A_CAR = 1000, HOME_CAP = 40, CAR_CAP = 40; // one care home drawn for every 500 places, one car for every 1,000 home-care packages (the panel's own steps)

  let drawn = {}, shown = {}, plan = true, rising = false, pulsing = false, hinting = false, proxies = [], lastMarks = {}, flows = [], flowKey = '', flowOn = false, doors = [], extras = { gps: {}, homes: {}, cars: {}, mh: {}, staff: 0 }, extraKey = '', extraSig = '';
  const leaving = {}; // site id -> { w, n, t0 }: a hospital that was just removed folds away
  function around() { // what stands round the towns, from the player's choices as they are now
    const mh = state.mh || {}, care = state.care || {}, year = plan || !state.run ? 0 : Math.floor(state.day / 365), key = year + '|' + (care.care_home_places || 0) + '|' + (care.home_care_packages || 0) + '|' + Object.keys(mh).length + '|' + Object.keys(state.gps || {}).length;
    if (!plan && key === extraKey) return; extraKey = plan ? '' : key; /* during a run this is worked out once a year, not once a day */
    const pop = {}; map.zones.forEach(z => { if (!/^rural_/.test(z.id)) pop[z.id] = z.pop; });
    extras.gps = state.gps || {}; extras.homes = share(Math.min(HOME_CAP, Math.round((care.care_home_places || 0) / A_HOME)), pop); extras.cars = share(Math.min(CAR_CAP, Math.round((care.home_care_packages || 0) / A_CAR)), pop);
    extras.mh = share(Math.round(Object.keys(mh).reduce((a, k) => a + (mh[k] || 0), 0)), mh);
    // staff at the door: up to three figures, by the share of the posts the design needs that it has people for (the Staff tab's own sum)
    extras.staff = 0; try { const P = Eng.staffPlan(X.spec(), X.D, year * 365); let need = 0, have = 0; Eng.GROUPS.forEach(g => { need += P.need[g]; have += Math.min(P.need[g], Eng.staffSupply(P, X.D, g, year * 365).have); }); extras.staff = need > 0 ? Math.round(3 * Math.min(1, have / need)) : 0; } catch (e) { extras.staff = 0; }
    extraSig = JSON.stringify([extras.homes, extras.mh, Object.keys(extras.gps).length]); }
  const built = {}; // site id -> { born, storeys } so a new or taller hospital rises storey by storey
  function sync(isPlan) { plan = isPlan; rescale(); map.sites.forEach(where); const now = performance.now(), marks = !plan && state.run ? (X.dayMarks || {}) : {}; shown = {};
    map.sites.forEach(st => { const e = X.siteEls[st.id], w = state.hospitals[st.id], vis = e && e.style.display !== 'none', cls = e ? e.getAttribute('class') || '' : '';
      if (!vis) { delete built[st.id]; delete leaving[st.id]; return; } const n = B.storeys(w), b = built[st.id];
      if (w) { delete leaving[st.id]; if (!b) built[st.id] = { born: board.quiet || !board.seen || M.reduced() ? -1e9 : now, from: 0, storeys: n, dur: RISE }; else if (b.storeys !== n) { const cur = heightNow(b, now); built[st.id] = { born: M.reduced() ? -1e9 : now, from: Math.min(cur, n), storeys: n, dur: cur === 0 ? RISE : GROW }; } }
      else { if (b && b.w && plan && !M.reduced() && !board.quiet) leaving[st.id] = { w: b.w, n: b.storeys, t0: now }; delete built[st.id]; }
      if (w) built[st.id].w = w;
      shown[st.id] = { w, n, dim: / dim/.test(cls), hint: / hint/.test(cls), mark: marks[st.id] || null }; });
    // a hospital that has just tipped into the red pulses once; if it is off screen the camera leans towards it
    if (!plan && state.playing) Object.keys(marks).forEach(id => { const m = marks[id], was = lastMarks[id]; if (m.level >= 2 && was !== undefined && was < 2 && built[id] && !M.reduced()) { built[id].pulse = now; } /* no camera nudge while the clock runs (6 Dec 2026): the pulse marks it, the player moves the camera */ });
    lastMarks = {}; Object.keys(marks).forEach(id => { lastMarks[id] = marks[id].level; }); if (plan) lastMarks = {};
    board.seen = true; around(); group(); write(now); routes(); ring.visible = false; ghost.visible = false; if (litIds.length) placeLit(); const sel = state.sel && sites[state.sel];
    if (sel && shown[state.sel]) { const G = groupOf[state.sel], s = G ? { x: G.x, y: G.y, z: G.z, f: GROUP_PX * U } : sel, r = s.f * 0.5 + 2.2 * K; ring.position.set(s.x, s.y + 0.35, s.z); ring.scale.set(r * 1.42, r * 1.42, 1); ring.visible = true;
      if (plan && !shown[state.sel].w && !(X.siteHidden && X.siteHidden(state.sel))) { const gf = 18 * U; ghost.position.set(s.x, s.y + gf * 0.17, s.z); ghost.scale.set(gf, gf * 0.34, gf); ghost.visible = true; } }
    const sig = F.toFixed(1) + '|' + Object.keys(groups).join() + '|' + Object.keys(shown).map(id => id + (shown[id].w ? shown[id].n : '-') ).join() + '|' + Object.keys(state.stations).length + '|' + extraSig + near0(); if (sig !== shadowSig) { shadowSig = sig; board.shadows(); } else board.invalidate(); } // shadows are redrawn only when something that casts one has changed
  let shadowSig = '';
  const heightNow = (b, now) => { const t = (now - b.born) / (b.dur || GROW); return t >= 1 ? b.storeys : b.from + (b.storeys - b.from) * (b.from === 0 ? Math.max(0, t) * Math.max(0, t) * (3 - 2 * Math.max(0, t)) : ease(t)); }; // a new building goes up steadily under its crane; a change of size eases out
  const near0 = () => !board.homeUnit || U < board.homeUnit() * NEAR; // close enough for the small buildings round the towns
  function nudge(id) { if (board.following()) return; const s = sites[id], p = board.project(s.x, s.y, s.z), w = document.getElementById('mapstage').clientWidth, h = document.getElementById('mapstage').clientHeight; if (p.x > 20 && p.x < w - 20 && p.y > 20 && p.y < h - 20) return; const v = board.view; board.fly(Object.assign({}, v, { x: v.x + (s.x - v.x) * 0.35, z: v.z + (s.z - v.z) * 0.35 }), 500); }

  let folding = false; const zoneById = {}; map.zones.forEach(z => { zoneById[z.id] = z; });
  // a place beside a town for a small building: the offset asked for, or its mirror if that would stand in water
  const spot = (p, dx, dz) => { const tries = [[dx, dz], [-dx, dz], [dx, -dz], [-dx, -dz]]; for (let i = 0; i < 4; i++) { const x = p[0] + tries[i][0], z = p[1] + tries[i][1]; if (S.inNI(x, z) && !S.inLake(x, z)) return [x, z]; } return null; };
  function write(now) { let nb = 0, nw = 0, nr = 0, nd = 0, npe = 0, nv = 0, nt = 0, npad = 0, nst = 0; rising = false; pulsing = false; hinting = false; folding = false; proxies = []; drawn = {}; doors = [];
    const close = near0(), tabOn = t => plan && state.tab === t && state.game !== 'menu';
    const open = plan && X.sitesOpen && X.sitesOpen(), one = (id, sh, s, f0, n, mk, members, gone) => {
      const b = built[id] || { born: -1e9, from: 0, storeys: n }, whole = !!members || gone != null, hNow = whole ? n : heightNow(b, now); if (hNow < n) rising = true;
      // a new hospital opens with a small pop once its crane has gone; a removed one folds away (gone runs 1 to 0)
      let g = gone != null ? gone : 1; if (!whole && b.from === 0) { const t = (now - b.born - (b.dur || GROW)) / POP; if (t > 0 && t < 1) { g = 1 + 0.07 * Math.sin(t * Math.PI); rising = true; } }
      const f = f0 * g, STOREY = f * 0.3, kf = f / 9, lvl = mk ? mk.level : 0, warm = mk ? Math.max(0, Math.min(1, mk.value)) : 0.12, fade = sh.dim ? 0.55 : 0, tint = c => tmp.copy(c).lerp(cDim, fade);
      // no beds and no departments yet: a building plot with a site hut and a crane standing ready
      if (n === 0) { put(bodies, nb++, s.x, s.y + 0.02 * f, s.z, f * 0.9, 0.04 * f, f * 0.74, tint(cPlot)); put(bodies, nb++, s.x - f * 0.24, s.y + 0.09 * f, s.z + f * 0.2, f * 0.2, 0.1 * f, f * 0.13, tint(cBody)); put(trim, nt++, s.x - f * 0.24, s.y + 0.15 * f, s.z + f * 0.2, f * 0.22, 0.02 * f, f * 0.15, tint(cTop));
        const ch = f * 0.5, cx = s.x + f * 0.22, cz = s.z - f * 0.16; put(trim, nt++, cx, s.y + ch / 2, cz, f * 0.04, ch, f * 0.04, tint(cCrane)); put(trim, nt++, cx - f * 0.2, s.y + ch, cz, f * 0.66, f * 0.035, f * 0.035, tint(cCrane)); put(trim, nt++, cx + f * 0.1, s.y + ch - f * 0.04, cz, f * 0.1, f * 0.08, f * 0.07, tint(cCrane));
        if (gone == null) { proxies.push({ id, x: s.x, y: s.y, z: s.z, f, h: Math.max(K, ch) }); s.top = Math.max(K, ch); drawn[id] = { storeys: 0, level: 0, warmth: 0, vans: 0, queue: 0, px: f0 / U, w: f0 }; } return; }
      // the building: a wide ground floor (PW by PD) with the ward tower (TW by TD) standing on its back half
      const top = Math.max(0.001, hNow) * STOREY, PW = f * 0.66, PD = f * 0.8, TW = f * 0.5, TD = f * 0.46, TZ = -f * 0.14, floors = Math.ceil(hNow - 1e-6), tower = floors > 1, tw = tower ? TW : PW, td = tower ? TD : PD, tz = tower ? TZ : 0;
      for (let k = 0; k < floors; k++) { const part = Math.min(1, hNow - k), y0 = s.y + k * STOREY, hh = STOREY * part, w = k ? TW : PW, d = k ? TD : PD, z = s.z + (k ? TZ : 0); put(bodies, nb++, s.x, y0 + hh / 2, z, w, hh, d, tint(cBody));
        if (part > 0.6) put(bands, nw++, s.x, y0 + STOREY * 0.56, z, w + f * 0.012, STOREY * 0.34, d + f * 0.012, tmp.copy(cCool).lerp(cWarm, warm).lerp(cDim, fade)); }
      let rs = 1; if (b.pulse) { const t = (now - b.pulse) / 700; if (t < 1) { rs = 1 + 0.22 * Math.sin(t * Math.PI); pulsing = true; } else b.pulse = 0; }
      // the roofs carry the pressure colour (calm, amber, red); the plant room on top stays teal until the hospital runs hot
      const cLvl = lvl ? cRoof[Math.min(2, lvl)] : cCalm;
      put(rims, nr, s.x, s.y + top + 0.3 * kf, s.z + tz, (tw + f * 0.07) * rs, 0.6 * kf, (td + f * 0.07) * rs, tint(cLvl)); put(roofs, nr++, s.x + tw * 0.12, s.y + top + 0.75 * kf, s.z + tz - td * 0.16, tw * 0.56 * rs, 0.5 * kf, td * 0.46 * rs, tint(lvl >= 3 ? cRoof[2] : cTop));
      if (tower) put(trim, nt++, s.x, s.y + STOREY + 0.18 * kf, s.z, PW + f * 0.05, 0.36 * kf, PD + f * 0.05, tint(cLvl));
      const sg = f * 0.17, ex = s.x + PW * 0.22, ez = s.z + PD / 2 + f * 0.07, high = top + 0.6 * kf + sg;
      if (hNow >= n) {
        // the sign: a teal board with a pale H, standing on the front edge of the roof
        const sx = s.x - tw * 0.24, sz = s.z + tz + td / 2 - f * 0.035, sy = s.y + top + 0.6 * kf + sg / 2;
        put(trim, nt++, sx, sy, sz, sg, sg, f * 0.035, tint(cRoof[0])); put(trim, nt++, sx - sg * 0.2, sy, sz, sg * 0.14, sg * 0.62, f * 0.055, tint(cWhite)); put(trim, nt++, sx + sg * 0.2, sy, sz, sg * 0.14, sg * 0.62, f * 0.055, tint(cWhite)); put(trim, nt++, sx, sy, sz, sg * 0.4, sg * 0.14, f * 0.055, tint(cWhite));
        // the front door, under a canopy on two posts
        const eh = STOREY * 0.55; put(trim, nt++, ex, s.y + eh, ez, f * 0.24, 0.3 * kf, f * 0.16, tint(cTop)); put(trim, nt++, ex - f * 0.1, s.y + eh / 2, ez + f * 0.06, f * 0.02, eh, f * 0.02, tint(cBody)); put(trim, nt++, ex + f * 0.1, s.y + eh / 2, ez + f * 0.06, f * 0.02, eh, f * 0.02, tint(cBody));
        put(trim, nt++, ex, s.y + STOREY * 0.2, s.z + PD / 2 + f * 0.004, f * 0.1, STOREY * 0.4, f * 0.012, tint(cDoor)); }
      if (hNow >= n && !members) { const w = sh.w;
        // A&E: a low bay at the front, to the west, under a blue canopy where ambulances pull up
        if (w.ed > 0) { const ax = s.x - PW * 0.24, az = s.z + PD / 2 + f * 0.1; put(bodies, nb++, ax, s.y + STOREY * 0.25, az, f * 0.28, STOREY * 0.5, f * 0.2, tint(cBody)); put(depts, nd++, ax, s.y + STOREY * 0.5 + 0.2 * kf, az + f * 0.03, f * 0.33, 0.4 * kf, f * 0.3, tint(deptCol[0])); }
        // intensive care: a helipad, ringed in its colour, on the roof at the front
        if (w.icu > 0) { const hx = s.x + (tower ? PW * 0.22 : -tw * 0.2), hz = s.z + (tower ? PD * 0.31 : td * 0.12), hy = s.y + (tower ? STOREY + 0.36 * kf : top + 0.6 * kf); put(pads, npad++, hx, hy + 0.12 * kf, hz, f * 0.27, 0.24 * kf, f * 0.27, tint(deptCol[1])); put(pads, npad++, hx, hy + 0.16 * kf, hz, f * 0.19, 0.32 * kf, f * 0.19, tint(cPad)); }
        // maternity: a wing to the east; theatres: a taller wing to the west with a vent on its roof
        if (w.maternity > 0) { const mx = s.x + PW / 2 + f * 0.11, mz = s.z + f * 0.02; put(bodies, nb++, mx, s.y + STOREY * 0.375, mz, f * 0.22, STOREY * 0.75, f * 0.46, tint(cBody)); put(depts, nd++, mx, s.y + STOREY * 0.75 + 0.2 * kf, mz, f * 0.25, 0.4 * kf, f * 0.49, tint(deptCol[2])); }
        if (w.theatres > 0) { const tx = s.x - PW / 2 - f * 0.11, tzz = s.z - f * 0.08; put(bodies, nb++, tx, s.y + STOREY * 0.475, tzz, f * 0.22, STOREY * 0.95, f * 0.5, tint(cBody)); put(depts, nd++, tx, s.y + STOREY * 0.95 + 0.2 * kf, tzz, f * 0.25, 0.4 * kf, f * 0.53, tint(deptCol[3])); put(trim, nt++, tx, s.y + STOREY * 0.95 + 0.7 * kf, tzz - f * 0.1, f * 0.1, 0.6 * kf, f * 0.1, tint(cBody)); } }
      // being built: a crane beside it and scaffold poles at the corners, until the last storey is on
      if (!whole && hNow < n && b.from === 0) { const ch = top + STOREY * 1.5, cx = s.x + tw / 2 + f * 0.1, cz = s.z + tz - td / 2 - f * 0.05;
        put(trim, nt++, cx, s.y + ch / 2, cz, f * 0.04, ch, f * 0.04, tint(cCrane)); put(trim, nt++, cx - f * 0.24, s.y + ch, cz, f * 0.8, f * 0.035, f * 0.035, tint(cCrane)); put(trim, nt++, cx + f * 0.13, s.y + ch - f * 0.04, cz, f * 0.1, f * 0.08, f * 0.07, tint(cCrane));
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(c => put(trim, nt++, s.x + c[0] * (tw / 2 + f * 0.03), s.y + (top + STOREY * 0.4) / 2, s.z + tz + c[1] * (td / 2 + f * 0.03), f * 0.022, top + STOREY * 0.4, f * 0.022, tint(cCrane))); }
      if (gone != null) return;
      (members || [id]).forEach(m => { proxies.push({ id: m, x: s.x, y: s.y, z: s.z, f: f * 1.2, h: high }); sites[m].top = high; drawn[m] = { storeys: members ? B.storeys(shown[m].w) : b.storeys, level: lvl, warmth: warm, vans: 0, queue: 0, figures: 0, px: f0 / U, w: f0, x: s.x, z: s.z, grouped: members ? members.length : 0 }; });
      const V = Math.max(K * 1.7, f * 0.045);
      if (!members && !sh.dim && hNow >= n) { if (sh.w.ed > 0) doors.push({ x: ex, y: s.y, z: ez + f * 0.12, f, v: V * 1.05 });
        // staff at the door, seen from close by or with the Staff tool on
        if (extras.staff && (close || tabOn('staff'))) for (let k = 0; k < extras.staff && nst < 84; k++) put(staffers, nst++, ex + (k - 1) * 1.25 * V + f * 0.2, s.y, ez + f * 0.14 + (k % 2) * 0.6 * V, V * 1.1, V * 1.1, V * 1.1); }
      // pressure outside the doors: held ambulances in a row from the A&E bay to the west, people waiting to the east; capped, the count is in the label
      if (mk && !sh.dim) { const nvans = Math.min(VAN_CAP, mk.vans), nq = Math.min(QUEUE_CAP, mk.queue), nf = Math.min(FIGURE_CAP, Math.ceil(mk.queue / A_FIGURE)), vz = s.z + PD / 2 + f * 0.12;
        drawn[id].vans = nvans; drawn[id].queue = nq; drawn[id].figures = nf; for (let k = 0; k < nvans; k++) { const x = s.x - f * 0.6 - (1.6 + k * 3.1) * V; put(vans, nv, x, s.y + 0.75 * V, vz, 2.5 * V, 1.1 * V, 1.3 * V); put(vanTops, nv++, x - 0.35 * V, s.y + 1.45 * V, vz, 1.5 * V, 0.35 * V, 1.32 * V); }
        for (let k = 0; k < nf; k++) put(people, npe++, s.x + f * 0.66 + (1.2 + (k % 4) * 1.5) * V, s.y, s.z - f * 0.3 + Math.floor(k / 4) * 1.6 * V, V * 1.25, V * 1.25, V * 1.25); } };
    let nring = 0; near = null; let nd2 = (44 * U) * (44 * U);
    map.sites.forEach(st => { const sh = shown[st.id], s = sites[st.id]; if (!sh) return;
      // a possible site: a small flat ring on the ground, only while the Hospital tool is on; the one nearest the pointer is picked out
      if (!sh.w) { if (!open) return; if (sh.hint) hinting = true; if (pointer) { const d = (s.x - pointer.x) * (s.x - pointer.x) + (s.z - pointer.z) * (s.z - pointer.z); if (d < nd2) { nd2 = d; near = st.id; } } s.ring = nring; nring++; proxies.push({ id: st.id, x: s.x, y: s.y, z: s.z, f: RING_PX * 3 * U, h: K * 0.5 }); return; }
      const G = groupOf[st.id]; if (G) { if (G.lead !== st.id) return; const marks = G.ids.map(id => shown[id].mark).filter(Boolean), mk = marks.length ? { level: Math.max(...marks.map(m => m.level)), value: Math.max(...marks.map(m => m.value)), vans: marks.reduce((a, m) => a + m.vans, 0), queue: marks.reduce((a, m) => a + m.queue, 0) } : null;
        one(st.id, { w: sh.w, dim: G.ids.every(id => shown[id].dim) }, G, GROUP_PX * U, Math.min(12, Math.max(1, Math.round(G.beds / BEDS_A_STOREY))), mk, G.ids); return; }
      one(st.id, sh, s, s.f, sh.n, sh.mark, null); });
    // hospitals that have just been removed fold away
    Object.keys(leaving).forEach(id => { const L = leaving[id], t = (now - L.t0) / FOLD; if (t >= 1 || (shown[id] && shown[id].w) || !shown[id]) { delete leaving[id]; return; } folding = true; one(id, { w: L.w, dim: false }, sites[id], Math.max(B.markPx(L.w) * U, ground(sites[id], L.w)), L.n, null, null, Math.max(0.02, 1 - ease(t))); });
    // the rings
    let ri = 0; map.sites.forEach(st => { const sh = shown[st.id], s = sites[st.id]; if (!sh || sh.w || !open) return; const hot = st.id === near || st.id === state.sel, pulse = sh.hint && !M.reduced() ? 1 + 0.18 * (0.5 + 0.5 * Math.sin(now / 420)) : 1, r = RING_PX * U * (hot ? 1.45 : 1) * pulse;
      m4.compose(v1.set(s.x, s.y + 0.3 * K, s.z), qFlat, v2.set(r, r, 1)); rings.setMatrixAt(ri, m4); rings.setColorAt(ri, tmp.copy(hot || sh.hint ? cHint : cRing).lerp(cDim, sh.dim ? 0.6 : 0)); ri++; });
    rings.count = ri; done(rings);

    // ---- round the towns. Sizes: fixed on screen from far away (K), and no smaller than a house once zoomed in (HOUSE).
    let ng = 0, nc = 0, npk = 0; const HOUSE = Math.max(K * 0.8, 1), off = Math.max(K, 1.4), dimOf = q => X.inFocus(q.trust) ? 0 : 0.55;
    const house = (x, z, w, h, d, roof, dim) => { const y = S.heightAt(x, z); if (nc >= 520) return y; put(civic, nc, x, y + h / 2, z, w, h, d, tmp.copy(cWall).lerp(cDim, dim)); put(civicTop, nc++, x, y + h + w * 0.05, z, w * 1.12, w * 0.1, d * 1.12, tmp.copy(roof).lerp(cDim, dim)); return y; };
    const car = (x, z, k, top, dim) => { if (npk >= 260) return; const y = S.heightAt(x, z); put(parked, npk, x, y + 0.42 * k, z, 1.5 * k, 0.6 * k, 0.8 * k); put(parkedTop, npk++, x - 0.15 * k, y + 0.82 * k, z, 0.9 * k, 0.22 * k, 0.82 * k, tmp.copy(top).lerp(cDim, dim)); };
    const part = (x, y, z, w, h, d, c, dim) => { if (nt < 900) put(trim, nt++, x, y, z, w, h, d, tmp.copy(c).lerp(cDim, dim)); };
    // ambulance stations: a garage with two doors beside the town, its ambulances parked in front (up to three shown; the count is in the label)
    Object.keys(state.stations).forEach(z => { const n = state.stations[z]; if (!n) return; const q = zoneById[z]; if (!q) return; const p = zonePos[z], k = (1 + Math.min(1.2, Math.sqrt(n) * 0.22)) * HOUSE, x = p[0] + 3.6 * K, zz = p[1] + 3.2 * K, y = S.heightAt(x, zz), dim = dimOf(q);
      put(garages, ng++, x, y + 0.8 * k, zz, 3 * k, 1.6 * k, 2.2 * k, tmp.copy(cGarage).lerp(cDim, dim)); part(x, y + 1.7 * k, zz, 3.2 * k, 0.2 * k, 2.4 * k, cRoofDark, dim); part(x - 0.72 * k, y + 0.6 * k, zz + 1.1 * k, 1.1 * k, 1.1 * k, 0.05 * k, cDoor, dim); part(x + 0.72 * k, y + 0.6 * k, zz + 1.1 * k, 1.1 * k, 1.1 * k, 0.05 * k, cDoor, dim);
      if (close || tabOn('ambulances')) for (let i = 0; i < Math.min(3, n); i++) car(x + (i - 1) * 1.15 * k, zz + 2.1 * k, 0.68 * k, cRoof[0], dim); });
    garages.count = ng; done(garages);
    // GP surgeries: a small building with a teal-blue roof and a sign on a post, a little bigger where there are more GPs
    if (close || tabOn('gps')) Object.keys(extras.gps).forEach(z => { const n = extras.gps[z], q = zoneById[z]; if (!(n > 0) || !q) return; const at = spot(zonePos[z], -3.4 * off, 2.6 * off); if (!at) return; const k = HOUSE * (0.75 + Math.min(0.9, Math.sqrt(n) * 0.1)), dim = dimOf(q), x = at[0], zz = at[1], y = house(x, zz, 1.9 * k, 1.2 * k, 1.5 * k, cGp, dim);
      part(x, y + 0.4 * k, zz + 0.76 * k, 0.4 * k, 0.8 * k, 0.04 * k, cDoor, dim); part(x + 1.35 * k, y + 0.7 * k, zz + 0.7 * k, 0.09 * k, 1.4 * k, 0.09 * k, cDoor, dim); part(x + 1.35 * k, y + 1.5 * k, zz + 0.7 * k, 0.55 * k, 0.55 * k, 0.12 * k, cGp, dim); });
    // social care: care homes (a long low building with a wing, a sand roof) and home-care cars, shared out by the towns' sizes
    if (close || tabOn('care')) { Object.keys(extras.homes).forEach(z => { const n = Math.min(3, extras.homes[z]), q = zoneById[z]; if (!n || !q) return; const dim = dimOf(q), k = HOUSE; for (let i = 0; i < n; i++) { const at = spot(zonePos[z], (i * 3.4 - 1) * off, -3.6 * off); if (!at) continue; house(at[0], at[1], 2.6 * k, 1.0 * k, 1.2 * k, cCare, dim); house(at[0] - 0.8 * k, at[1] + 1.05 * k, 1.0 * k, 0.9 * k, 1.1 * k, cCare, dim); } });
      Object.keys(extras.cars).forEach(z => { const n = Math.min(3, extras.cars[z]), q = zoneById[z]; if (!n || !q) return; const dim = dimOf(q); for (let i = 0; i < n; i++) { const at = spot(zonePos[z], (i * 1.3 - 0.4) * off, -1.9 * off); if (at) car(at[0], at[1], 0.62 * HOUSE, cCare, dim); } }); }
    // mental health: a crisis team's base (a slate roof, an annexe beside it)
    if (close || tabOn('mental')) Object.keys(extras.mh).forEach(z => { const n = Math.min(2, extras.mh[z]), q = zoneById[z]; if (!n || !q) return; const dim = dimOf(q), k = HOUSE; for (let i = 0; i < n; i++) { const at = spot(zonePos[z], (3.8 + i * 3) * off, -2.4 * off); if (!at) continue; house(at[0], at[1], 1.6 * k, 1.5 * k, 1.6 * k, cMh, dim); house(at[0] + 1.25 * k, at[1] + 0.3 * k, 1.0 * k, 0.8 * k, 1.2 * k, cMh, dim); } });
    civic.count = nc; civicTop.count = nc; parked.count = npk; parkedTop.count = npk; trim.count = nt; pads.count = npad; staffers.count = nst;
    bodies.count = nb; bands.count = nw; roofs.count = nr; rims.count = nr; depts.count = nd; plates.count = 0; people.count = npe; vans.count = nv; vanTops.count = nv; [bodies, bands, roofs, rims, depts, plates, people, vans, vanTops, trim, pads, staffers, civic, civicTop, parked, parkedTop].forEach(done);
    // the Ambulance tool's reach rings (ui/tools.js): flat discs laid on the ground round each station, in plan mode only
    const rr = X.reach ? X.reach() : []; while (reach.length < rr.length) { const m = new THREE.Mesh(reachGeo, reachMat); m.rotation.x = -Math.PI / 2; m.renderOrder = 4; scene.add(m); reach.push(m); }
    reach.forEach((m, i) => { const r = rr[i]; m.visible = !!r; if (r) { m.position.set(r.x, S.heightAt(r.x, r.y) + 0.5 * K, r.y); m.scale.set(r.r, r.r, 1); } }); }

  // ---- patients on the roads: each town's patients travel to its nearest A&E, along a main road where one runs that way
  const nearestOn = (r, x, z) => { let best = 1e9, at = 0; r.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < best) { best = d; at = i; } }); return { d: best, i: at }; };
  let net = null; const roadNet = () => net || (board.geo && B.roadGraph ? (net = B.roadGraph(board.geo)) : null);
  function routes() { const on = !plan && !!state.run && !M.reduced(), ids = on ? Object.keys(shown).filter(id => shown[id].w && shown[id].w.ed > 0 && !shown[id].dim) : [], key = on ? ids.join() + '|' + (state.focus || '') : '';
    flowOn = on && ids.length > 0; if (key === flowKey) return; flowKey = key; flows = []; if (!flowOn) { dots.count = 0; dotTops.count = 0; dotBase.count = 0; walkers.count = 0; done(dots); done(dotTops); done(dotBase); done(walkers); return; }
    const total = map.zones.reduce((a, z) => a + z.pop, 0), N = Math.min(200, (window.innerWidth < 700 ? 90 : 160)); let rnd = B.rand(31);
    map.zones.forEach(z => { if (!X.inFocus(z.trust)) return; const p = px(z.lon, z.lat); let h = null, hd = 1e9; ids.forEach(id => { const s = sites[id], d = Math.hypot(s.x - p[0], s.z - p[1]); if (d < hd) { hd = d; h = s; } }); if (!h || hd < 6) return;
      let path = [[p[0], p[1]], [h.x, h.z]], bestCost = hd * 1.25; const real = roadNet() && roadNet().route(p[0], p[1], h.x, h.z, 14); /* by the real roads the map draws; the game's own simplified roads only where the real ones are missing */
      const far = real && real.reduce((t, q, i) => i ? t + Math.hypot(q[0] - real[i - 1][0], q[1] - real[i - 1][1]) : 0, 0); /* a very roundabout way across one town is not taken */
      const byRoad = !!real && !(hd < 20 && far > hd * 3); if (byRoad) path = real; else S.roadPts.forEach(r => { const a = nearestOn(r, p[0], p[1]), b = nearestOn(r, h.x, h.z); if (a.d > 30 || b.d > 30 || a.i === b.i) return; const seg = a.i < b.i ? r.slice(a.i, b.i + 1) : r.slice(b.i, a.i + 1).reverse(); let len = a.d + b.d; for (let i = 1; i < seg.length; i++) len += Math.hypot(seg[i][0] - seg[i - 1][0], seg[i][1] - seg[i - 1][1]); if (len < bestCost) { bestCost = len; path = [[p[0], p[1]]].concat(seg, [[h.x, h.z]]); } });
      const cum = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
      const n = Math.max(z.pop > 20000 ? 1 : 0, Math.round(z.pop / total * N)); for (let k = 0; k < n; k++) flows.push({ path, cum, len: cum[cum.length - 1], t: rnd(), to: h.id, i: 1, byRoad }); }); }
  let walkT = 0;
  function moveDots(dt) { if (!flowOn) return false; const speed = state.playing ? Math.max(0.5, Math.min(4, (state.speed || 30) / 30)) : 0; let n = 0; const dk = Math.max(1.2, Math.min(7, U * 3.6));
    // each is a small ambulance that follows its road to the hospital that takes its town's patients
    flows.forEach(f => { f.t += dt * 0.018 * speed / Math.max(40, f.len) * 3; if (f.t >= 1) f.t -= 1; const d = f.t * f.len; let i = f.i; if (f.cum[i - 1] > d) i = 1; /* back at the start */ while (i < f.cum.length - 1 && f.cum[i] < d) i++; f.i = i; /* each remembers where along its road it is */ const a = f.path[i - 1], b = f.path[i], k = (d - f.cum[i - 1]) / Math.max(1e-6, f.cum[i] - f.cum[i - 1]), x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k;
      if (n < 200) { const ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), y = S.heightAt(x, z) + 0.3 * dk; putR(dotBase, n, x, y + 0.1 * dk, z, 2.0 * dk, 0.3 * dk, 1.1 * dk, ang); putR(dots, n, x, y + 0.6 * dk, z, 1.9 * dk, 0.8 * dk, 1.0 * dk, ang); putR(dotTops, n++, x, y + 1.06 * dk, z, 1.1 * dk, 0.26 * dk, 1.02 * dk, ang); } });
    dots.count = n; dotTops.count = n; dotBase.count = n; done(dots); done(dotTops); done(dotBase);
    // people walking in at the front door of each A&E, seen from close by (scenery: two a hospital, whatever its numbers)
    let nw = 0; walkT += dt * 0.00022 * speed; if (near0()) doors.forEach((d, di) => { for (let k = 0; k < 2 && nw < 60; k++) { const t = (walkT + di * 0.37 + k * 0.5) % 1, v = d.v; put(walkers, nw++, d.x + (k ? 0.5 : -0.4) * v, d.y, d.z + (1 - t) * d.f * 0.55, v, v, v); } });
    walkers.count = nw; done(walkers); return speed > 0; }

  // ---- picking and crowding
  const ray = new THREE.Raycaster(), box3 = new THREE.Box3(), hit = new THREE.Vector3();
  function pick(nx, ny) { ray.setFromCamera(new THREE.Vector2(nx, ny), board.camera); let best = null, bd = 1e9; proxies.forEach(p => { box3.min.set(p.x - p.f / 2, p.y, p.z - p.f / 2); box3.max.set(p.x + p.f / 2, p.y + p.h, p.z + p.f / 2); if (ray.ray.intersectBox(box3, hit)) { const d = hit.distanceTo(ray.ray.origin); if (d < bd) { bd = d; best = p.id; } } }); return best; }
  // hospitals (or sites) closer than a fingertip on screen: returns the box of the map to glide in to, or null
  const crowd = id => groupOf[id] ? groupOf[id].box : null;
  // the pointer over the ground (board.js): the nearest possible site is picked out
  const hover = g => { const was = near; pointer = g; if (!(plan && X.sitesOpen && X.sitesOpen())) { near = null; return; } write(performance.now()); if (near !== was) board.invalidate(); };

  function tick(now, dt) { let changed = false; if (rising || pulsing || hinting || folding) { const sh = rising || folding; write(now); if (sh) board.shadows(); changed = true; } if (moveDots(dt)) changed = true; return changed; }
  const busy = () => rising || pulsing || folding || (hinting && !M.reduced()) || (flowOn && state.playing);
  let lastU = 0; function camera() { const u = board.unit(); if (lastU && Math.abs(u - lastU) / lastU < 0.03) return; lastU = u; rescale(); map.sites.forEach(where); const before = Object.keys(groups).map(k => groups[k].ids.join('+')).join(); group(); write(performance.now()); if (before !== Object.keys(groups).map(k => groups[k].ids.join('+')).join() && board.regroup) board.regroup(); const G = state.sel && groupOf[state.sel], sel = G ? { x: G.x, y: G.y, z: G.z, f: GROUP_PX * U } : state.sel && sites[state.sel]; if (sel && ring.visible) { const r = sel.f * 0.5 + 2.2 * K; ring.position.set(sel.x, sel.y + 0.35, sel.z); ring.scale.set(r * 1.42, r * 1.42, 1); if (ghost.visible) { const gf = 18 * U; ghost.position.set(sel.x, sel.y + gf * 0.17, sel.z); ghost.scale.set(gf, gf * 0.34, gf); } } S.scaleTowns(Math.max(1, Math.min(3.4, u * 1.5))); board.shadows(); }
  return { sync, tick, busy, drawn: () => drawn, unit: () => U, pick, crowd, camera, hover, lit, sites, groups: () => groups, groupOf: id => groupOf[id] || null, near: () => near, top: id => sites[id] ? sites[id].y + (sites[id].top || 0) : 0, state: () => ({ drawn, shown, built, flows: flows.length, byRoad: flows.filter(f => f.byRoad).length, dots: dots.count, people: people.count, vans: vans.count, roofs: roofs.count, storeys: bodies.count, parts: trim.count + depts.count + pads.count, civic: civic.count, parked: parked.count, staff: staffers.count, walkers: walkers.count, leaving: Object.keys(leaving).length, extras, rings: rings.count, groups: Object.keys(groups).length, unit: U }) };
};
})();

// Landmarks: the small nods that make the model Northern Ireland and no other place. Each is a handful of plain
// low-poly shapes built in code at its real position: the two yellow shipyard cranes in Belfast (Samson and Goliath),
// the Giant's Causeway's columns, Dunluce Castle's ruin on its cliff, the Dark Hedges, a puffin and the West Light on
// Rathlin, the Mourne Wall, sailing boats on Lough Neagh, Derry's walls and the Peace Bridge, two more lighthouses
// (St John's Point and Mew Island) and the Strangford ferry. A tap on one names it. Scenery only: none of them changes the game.
// Like the towns they are drawn a little larger from far away so they still read on a phone.
(function () {
'use strict';
const B = window.CatchmentBoard3D = window.CatchmentBoard3D || {};
B.buildLandmarks = function (THREE, X, S, C, board) {
  const px = X.px, M = window.CatchmentMotion, col = h => new THREE.Color(h), root = new THREE.Group(); S.scene.add(root);
  const mat = c => new THREE.MeshLambertMaterial({ color: col(c), flatShading: true }), yellow = mat(C.landmark), basalt = mat('#4E4A45'), stone = mat('#B9B2A3'), white = mat('#FBF8F1'), dark = mat('#2A2A28'), hedge = mat('#4F6B46'), hull = mat('#8A5A3B'), red = mat('#B5523B');
  const box = new THREE.BoxGeometry(1, 1, 1), hex = new THREE.CylinderGeometry(0.5, 0.5, 1, 6), cone = new THREE.ConeGeometry(0.5, 1, 6), cyl = new THREE.CylinderGeometry(0.5, 0.42, 1, 8), tri = new THREE.ConeGeometry(0.5, 1, 3), ball = new THREE.IcosahedronGeometry(0.5, 1);
  const beak = mat('#D9682E'), lampRed = new THREE.MeshBasicMaterial({ color: col('#D8563C') }), turf = mat(C.high), leaf = mat('#3F5A3C');
  const list = [];
  // a landmark is a group at a place; parts are added in its own small units (about 1 = 1 map unit)
  const make = (name, lon, lat, onWater) => { const p = px(lon, lat), g = new THREE.Group(), y = onWater === 'lough' ? S.heightAt(p[0], p[1]) : onWater ? B.SEA : S.heightAt(p[0], p[1]); /* a lough lies at its own height, the sea at sea level */ g.position.set(p[0], y, p[1]); root.add(g); const it = { name, g, x: p[0], z: p[1], y, lon, lat }; list.push(it);
    it.add = (geo, material, x, yy, z, sx, sy, sz, ry, rz, rx) => { const m = new THREE.Mesh(geo, material); m.position.set(x, yy, z); m.scale.set(sx, sy, sz); if (ry) m.rotation.y = ry; if (rz) m.rotation.z = rz; if (rx) m.rotation.x = rx; m.castShadow = true; g.add(m); return m; }; return it; };
  const rnd = B.rand(11);

  // Samson and Goliath, the shipyard cranes: two yellow gantries
  { const L = make('Samson and Goliath', -5.902, 54.608); [[0, 0, 1], [2.6, 1.2, 0.86]].forEach(c => { const x = c[0], z = c[1], k = c[2]; L.add(box, yellow, x - 1.6 * k, 2 * k, z, 0.32, 4 * k, 0.5); L.add(box, yellow, x + 1.6 * k, 2 * k, z, 0.32, 4 * k, 0.5); L.add(box, yellow, x, 4.15 * k, z, 4.2 * k, 0.55, 0.7); L.add(box, dark, x + 0.5 * k, 3.75 * k, z, 0.5, 0.3, 0.5); }); }
  // the Giant's Causeway: six-sided basalt columns stepping down to the sea
  { const L = make('Giant\'s Causeway', -6.5118, 55.2402); L.always = true; /* always shown, at any zoom (7 Dec 2026, Matt); the others wait until you zoom in */
    // a tongue of six-sided columns running north into the sea, tallest at the landward end and stepping down to the water, in three tones of basalt
    const tones = [basalt, mat('#5D5850'), mat('#6B655A')], W2 = 0.56; for (let r = 0; r < 9; r++) { const n = 9 - r - (r > 5 ? 1 : 0), off = (r % 2) * W2 / 2; for (let c = 0; c < n; c++) { const x = (c - (n - 1) / 2) * W2 + off - W2 / 4 + (rnd() - 0.5) * 0.05, z = 1.3 - r * W2 * 0.86, h = Math.max(0.16, 1.9 - r * 0.2 - Math.abs(c - (n - 1) / 2) * 0.16 + (rnd() - 0.5) * 0.5); L.add(hex, tones[Math.floor(rnd() * 3)], x, h / 2, z, W2 * 1.06, h, W2 * 1.06, Math.PI / 6); } }
    L.big = 1.35; }
  // the Mourne Wall: a dry-stone line over the summits
  { const pts = [[-5.921, 54.180], [-5.958, 54.172], [-6.000, 54.160], [-6.038, 54.150], [-6.052, 54.128], [-6.020, 54.112], [-5.975, 54.110], [-5.940, 54.125], [-5.915, 54.150], [-5.921, 54.180]].map(p => px(p[0], p[1])), L = make('Mourne Wall', -5.985, 54.145), o = [L.x, L.z];
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6)); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; L.add(box, stone, x - o[0], S.heightAt(x, z) - L.y + 0.12, z - o[1], 0.9, 0.24, 0.22, -Math.atan2(b[1] - a[1], b[0] - a[0])); } } L.fixed = true; }
  // boats on Lough Neagh
  const boats = []; [[-6.47, 54.66, 0.4], [-6.36, 54.59, 2.1], [-6.42, 54.54, 4.0]].forEach((b, i) => { const L = make(i ? '' : 'Lough Neagh', b[0], b[1], 'lough'); L.add(box, hull, 0, 0.22, 0, 1.7, 0.4, 0.6, b[2]); L.add(tri, white, 0, 1.25, 0, 0.12, 1.7, 1.3, b[2]); boats.push(L); });
  // Derry: the walls as a ring of stone, and the Peace Bridge's two leaning masts over the Foyle
  { const L = make('Derry\'s Walls', -7.326, 54.994); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; L.add(box, stone, Math.cos(a) * 1.9, 0.45, Math.sin(a) * 1.5, 0.95, 0.9, 0.4, -a + Math.PI / 2); }
    const Pb = make('Peace Bridge', -7.316, 55.000); Pb.add(box, white, 0, 0.5, 0, 4.4, 0.16, 0.42, 0.5); Pb.add(box, white, -0.9, 1.5, 0.45, 0.14, 2.6, 0.14, 0.5, 0.35); Pb.add(box, white, 0.9, 1.5, -0.45, 0.14, 2.6, 0.14, 0.5, -0.35); }
  // the Dark Hedges: an avenue of old beeches, their trunks bent in over the road until the crowns meet
  { const L = make('The Dark Hedges', -6.381, 55.135); for (let i = 0; i < 7; i++) [-1, 1].forEach(sd => { const x = (i - 3) * 1.05 + (rnd() - 0.5) * 0.3, lean = sd * (0.32 + rnd() * 0.16);
      L.add(cyl, dark, x, 0.55, sd * 0.85, 0.24, 1.1, 0.24, 0, 0, lean * 0.5); L.add(cyl, dark, x, 1.35, sd * 0.56, 0.17, 0.95, 0.17, 0, 0, lean * 1.6); L.add(cyl, dark, x + 0.2, 1.5, sd * 0.7, 0.1, 0.8, 0.1, 0, 0.5, lean * 0.6);
      L.add(ball, leaf, x, 2.0, sd * 0.3, 1.25, 0.7, 1.0, rnd() * 3); }); L.add(box, mat(C.road), 0, 0.06, 0, 7.6, 0.1, 0.5); }
  // Dunluce Castle: a ruin on its basalt stack at the cliff edge
  { const L = make('Dunluce Castle', -6.579, 55.209); [[0, 0, 2.6, 1.5], [1.1, 0.3, 1.6, 1.2], [-1.0, -0.2, 1.7, 1.25]].forEach(c => L.add(hex, basalt, c[0], c[3] / 2, c[1], c[2], c[3], c[2] * 0.8)); L.add(box, turf, 0, 1.52, 0, 2.2, 0.08, 1.5);
    const y = 1.55; L.add(box, stone, -0.3, y + 0.45, -0.45, 1.5, 0.9, 0.16); L.add(box, stone, -1.0, y + 0.3, 0, 0.16, 0.6, 1.0); L.add(box, stone, 0.45, y + 0.6, 0, 0.16, 1.2, 1.0); L.add(tri, stone, 0.45, y + 1.4, 0, 0.2, 0.45, 1.15, Math.PI / 2);
    L.add(box, stone, -0.2, y + 0.2, 0.45, 1.1, 0.4, 0.16); L.add(cyl, stone, 0.95, y + 0.55, -0.5, 0.5, 1.1, 0.5); L.add(cyl, stone, 1.0, y + 0.4, 0.5, 0.46, 0.8, 0.46); L.add(box, dark, -0.3, y + 0.5, -0.36, 0.22, 0.34, 0.04); }
  // Rathlin: the West Light, built upside down (its red lamp is at the foot of the tower, on the cliff face), and a puffin
  { const L = make('Rathlin West Light', -6.281, 55.301); L.add(hex, basalt, 0, 0.7, 0, 2.2, 1.4, 1.8); L.add(box, white, 0, 1.6, 0.1, 1.5, 0.45, 0.8); L.add(cyl, white, 0.1, 2.5, 0, 0.62, 1.6, 0.62); L.add(box, dark, 0.1, 3.36, 0, 0.5, 0.12, 0.5); L.add(cyl, lampRed, 0.1, 1.35, -0.62, 0.42, 0.4, 0.42); L.add(cone, dark, 0.1, 1.68, -0.62, 0.5, 0.2, 0.5); }
  { const L = make('Puffin, Rathlin Island', -6.215, 55.297); L.add(hex, basalt, 0, 0.2, 0, 1.3, 0.4, 1.1); L.add(ball, dark, 0, 0.95, 0, 0.8, 1.0, 0.75); L.add(ball, white, 0, 0.9, 0.2, 0.62, 0.8, 0.5); L.add(ball, dark, 0, 1.6, 0.05, 0.6, 0.56, 0.6); L.add(ball, white, 0, 1.56, 0.2, 0.5, 0.4, 0.34);
    L.add(cone, beak, 0, 1.52, 0.52, 0.26, 0.42, 0.34, 0, 0, Math.PI / 2); L.add(box, beak, -0.15, 0.44, 0.2, 0.16, 0.06, 0.3); L.add(box, beak, 0.15, 0.44, 0.2, 0.16, 0.06, 0.3); L.big = 1.5; }
  // lighthouses: St John's Point (black and yellow bands) and Mew Island (black with a white band)
  const lamps = []; [['St John\'s Point', -5.660, 54.226, [dark, yellow, dark, yellow]], ['Mew Island', -5.513, 54.698, [dark, white, dark, dark]]].forEach(d => { const p = px(d[1], d[2]), land = S.inNI(p[0], p[1]), L = make(d[0], d[1], d[2], land ? null : 'sea');
    if (!land) L.add(hex, stone, 0, 0.2, 0, 2.6, 0.4, 2.2); d[3].forEach((m, i) => L.add(cyl, m, 0, 0.6 + i * 0.75, 0, 0.78 - i * 0.07, 0.75, 0.78 - i * 0.07)); const lamp = L.add(cyl, new THREE.MeshBasicMaterial({ color: col('#FFF3C4') }), 0, 3.75, 0, 0.5, 0.42, 0.5); L.add(cone, dark, 0, 4.2, 0, 0.7, 0.45, 0.7); lamps.push(lamp); });
  // the Strangford ferry, crossing the Narrows between Strangford and Portaferry
  const fa = px(-5.556, 54.372), fb = px(-5.547, 54.381), ferry = make('Strangford ferry', -5.5515, 54.3765, 'sea'); ferry.add(box, white, 0, 0.3, 0, 1.9, 0.5, 0.85); ferry.add(box, red, 0.3, 0.75, 0, 0.6, 0.4, 0.6); ferry.fixed = false;

  // Modest in size, and shown once you zoom in: from the whole-of-NI view they are tucked away, and they grow in smoothly as
  // the camera comes down (always there on the menu, where the map is the picture). Boats bob, the ferry crosses and the
  // lamps turn slowly while a run is playing.
  let k = 1, vis = 1, builtKey = ''; const scale = u => { root.visible = X.state.game !== 'plague1348' && X.state.game !== 'daily'; /* none of them stood in 1348; the Daily is a close-up of one trust, where they would stand over its hospitals */ const home = board.homeUnit ? board.homeUnit() : u, v = X.state.game === 'menu' ? 1 : Math.max(0, Math.min(1, (home * 0.82 - u) / (home * 0.22))), n = Math.max(0.9, Math.min(8, u * 13)); /* about 30 px tall on screen, a little more close up: never big enough to stand over a hospital */ const built = Object.keys(X.state.hospitals || {}), bk = built.join(); if (Math.abs(n - k) < 0.04 && Math.abs(v - vis) < 0.02 && bk === builtKey) return; k = n; vis = v; builtKey = bk; const T = board.things, clear = 40 * u; /* a landmark steps aside when a hospital stands within about 40 px of it */ list.forEach(L => { if (L.fixed) { L.g.visible = v > 0.5; return; } const near = X.state.game !== 'menu' && T && built.some(id => { const h = T.sites[id]; return h && Math.hypot(h.x - L.g.position.x, h.z - L.g.position.z) < clear; }); const sc = near ? 0 : k * (L.big || 1) * (L.always ? 1 : v) * (L.pop == null ? 1 : L.pop); L.g.visible = sc > 0.01; L.g.scale.setScalar(Math.max(0.0001, sc)); }); };
  const state = X.state; let t = 0;
  const tick = dt => { if (M.reduced() || !state.playing || state.mode === 'plan') return false; t += dt; boats.forEach((b, i) => { b.g.position.y = b.y + Math.sin(t / 900 + i * 2) * 0.06; b.g.rotation.z = Math.sin(t / 1100 + i) * 0.04; });
    const f = (Math.sin(t / 5200) + 1) / 2; ferry.g.position.x = fa[0] + (fb[0] - fa[0]) * f; ferry.g.position.z = fa[1] + (fb[1] - fa[1]) * f; lamps.forEach((l, i) => { l.material.color.set(Math.sin(t / 1400 + i * 2.2) > 0.55 ? '#FFFFFF' : '#E8D9A0'); }); return true; };
  // the opening: landmarks pop up last (p from 0 to 1)
  const pop = p => { list.forEach((L, i) => { const e = Math.max(0, Math.min(1, p * 1.6 - i / list.length * 0.6)), s = e <= 0 ? 0.0001 : 1 - Math.pow(1 - e, 3) * (1 - 0.0001); L.pop = s; L.g.scale.setScalar(Math.max(0.0001, (L.fixed ? 1 : k * (L.big || 1) * vis) * s)); }); };
  return { list, scale, tick, pop, root, shown: () => vis };
};
})();

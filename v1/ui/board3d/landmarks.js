// Landmarks: the small nods that make the model Northern Ireland and no other place. Each is a handful of plain
// low-poly shapes at its real position: the two yellow shipyard cranes in Belfast, the Giant's Causeway's columns,
// the Mourne Wall, sailing boats on Lough Neagh, Derry's walls and the Peace Bridge, the Dark Hedges, two lighthouses
// (St John's Point and Mew Island) and the Strangford ferry. Scenery only: none of them changes the game.
// Like the towns they are drawn a little larger from far away so they still read on a phone.
(function () {
'use strict';
const B = window.CatchmentBoard3D = window.CatchmentBoard3D || {};
B.buildLandmarks = function (THREE, X, S, C, board) {
  const px = X.px, M = window.CatchmentMotion, col = h => new THREE.Color(h), root = new THREE.Group(); S.scene.add(root);
  const mat = c => new THREE.MeshLambertMaterial({ color: col(c), flatShading: true }), yellow = mat(C.landmark), basalt = mat('#4E4A45'), stone = mat('#B9B2A3'), white = mat('#FBF8F1'), dark = mat('#2A2A28'), hedge = mat('#4F6B46'), hull = mat('#8A5A3B'), red = mat('#B5523B');
  const box = new THREE.BoxGeometry(1, 1, 1), hex = new THREE.CylinderGeometry(0.5, 0.5, 1, 6), cone = new THREE.ConeGeometry(0.5, 1, 6), cyl = new THREE.CylinderGeometry(0.5, 0.42, 1, 8), tri = new THREE.ConeGeometry(0.5, 1, 3);
  const list = [];
  // a landmark is a group at a place; parts are added in its own small units (about 1 = 1 map unit)
  const make = (name, lon, lat, onWater) => { const p = px(lon, lat), g = new THREE.Group(), y = onWater === 'sea' ? B.SEA : onWater === 'lough' ? -0.3 : S.heightAt(p[0], p[1]); g.position.set(p[0], y, p[1]); root.add(g); const it = { name, g, x: p[0], z: p[1], y, lon, lat }; list.push(it);
    it.add = (geo, material, x, yy, z, sx, sy, sz, ry, rz) => { const m = new THREE.Mesh(geo, material); m.position.set(x, yy, z); m.scale.set(sx, sy, sz); if (ry) m.rotation.y = ry; if (rz) m.rotation.z = rz; m.castShadow = true; g.add(m); return m; }; return it; };
  const rnd = B.rand(11);

  // Samson and Goliath, the shipyard cranes: two yellow gantries
  { const L = make('Samson and Goliath', -5.902, 54.608); [[0, 0, 1], [2.6, 1.2, 0.86]].forEach(c => { const x = c[0], z = c[1], k = c[2]; L.add(box, yellow, x - 1.6 * k, 2 * k, z, 0.32, 4 * k, 0.5); L.add(box, yellow, x + 1.6 * k, 2 * k, z, 0.32, 4 * k, 0.5); L.add(box, yellow, x, 4.15 * k, z, 4.2 * k, 0.55, 0.7); L.add(box, dark, x + 0.5 * k, 3.75 * k, z, 0.5, 0.3, 0.5); }); }
  // the Giant's Causeway: six-sided basalt columns stepping down to the sea
  { const L = make('Giant\'s Causeway', -6.512, 55.236); for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 2.4, h = 0.5 + rnd() * 1.6 * (1 - d / 3.2); L.add(hex, basalt, Math.cos(a) * d, h / 2, Math.sin(a) * d - 0.6, 0.62, h, 0.62); } }
  // the Mourne Wall: a dry-stone line over the summits
  { const pts = [[-5.921, 54.180], [-5.958, 54.172], [-6.000, 54.160], [-6.038, 54.150], [-6.052, 54.128], [-6.020, 54.112], [-5.975, 54.110], [-5.940, 54.125], [-5.915, 54.150], [-5.921, 54.180]].map(p => px(p[0], p[1])), L = make('Mourne Wall', -5.985, 54.145), o = [L.x, L.z];
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6)); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; L.add(box, stone, x - o[0], S.heightAt(x, z) - L.y + 0.25, z - o[1], 1.2, 0.5, 0.5, -Math.atan2(b[1] - a[1], b[0] - a[0])); } } L.fixed = true; }
  // boats on Lough Neagh
  const boats = []; [[-6.47, 54.66, 0.4], [-6.36, 54.59, 2.1], [-6.42, 54.54, 4.0]].forEach((b, i) => { const L = make(i ? '' : 'Lough Neagh', b[0], b[1], 'lough'); L.add(box, hull, 0, 0.22, 0, 1.7, 0.4, 0.6, b[2]); L.add(tri, white, 0, 1.25, 0, 0.12, 1.7, 1.3, b[2]); boats.push(L); });
  // Derry: the walls as a ring of stone, and the Peace Bridge's two leaning masts over the Foyle
  { const L = make('Derry\'s Walls', -7.326, 54.994); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; L.add(box, stone, Math.cos(a) * 1.9, 0.45, Math.sin(a) * 1.5, 0.95, 0.9, 0.4, -a + Math.PI / 2); }
    const Pb = make('Peace Bridge', -7.316, 55.000); Pb.add(box, white, 0, 0.5, 0, 4.4, 0.16, 0.42, 0.5); Pb.add(box, white, -0.9, 1.5, 0.45, 0.14, 2.6, 0.14, 0.5, 0.35); Pb.add(box, white, 0.9, 1.5, -0.45, 0.14, 2.6, 0.14, 0.5, -0.35); }
  // the Dark Hedges: an avenue of old beeches
  { const L = make('Dark Hedges', -6.381, 55.135); for (let i = 0; i < 7; i++) [-1, 1].forEach(s => { const x = (i - 3) * 1.05, lean = s * -0.28; L.add(cyl, dark, x, 0.7, s * 0.75, 0.2, 1.4, 0.2, 0, lean * 0); L.add(cone, hedge, x, 1.9, s * 0.45, 1.25, 1.5, 1.25, rnd() * 3); }); L.add(box, mat(C.road), 0, 0.06, 0, 7.6, 0.1, 0.55); }
  // lighthouses: St John's Point (black and yellow bands) and Mew Island (black with a white band)
  const lamps = []; [['St John\'s Point', -5.660, 54.226, [dark, yellow, dark, yellow]], ['Mew Island', -5.513, 54.698, [dark, white, dark, dark]]].forEach(d => { const p = px(d[1], d[2]), land = S.inNI(p[0], p[1]), L = make(d[0], d[1], d[2], land ? null : 'sea');
    if (!land) L.add(hex, stone, 0, 0.2, 0, 2.6, 0.4, 2.2); d[3].forEach((m, i) => L.add(cyl, m, 0, 0.6 + i * 0.75, 0, 0.78 - i * 0.07, 0.75, 0.78 - i * 0.07)); const lamp = L.add(cyl, new THREE.MeshBasicMaterial({ color: col('#FFF3C4') }), 0, 3.75, 0, 0.5, 0.42, 0.5); L.add(cone, dark, 0, 4.2, 0, 0.7, 0.45, 0.7); lamps.push(lamp); });
  // the Strangford ferry, crossing the Narrows between Strangford and Portaferry
  const fa = px(-5.556, 54.372), fb = px(-5.547, 54.381), ferry = make('Strangford ferry', -5.5515, 54.3765, 'sea'); ferry.add(box, white, 0, 0.3, 0, 1.9, 0.5, 0.85); ferry.add(box, red, 0.3, 0.75, 0, 0.6, 0.4, 0.6); ferry.fixed = false;

  // sized for the screen; boats bob, the ferry crosses and the lamps turn slowly while a run is playing
  let k = 1; const scale = u => { root.visible = X.state.game !== 'plague1348'; /* none of them stood in 1348 */ const n = Math.max(1, Math.min(4.5, u * 5)); if (Math.abs(n - k) < 0.04) return; k = n; list.forEach(L => { if (!L.fixed) L.g.scale.setScalar(k * (L.pop == null ? 1 : L.pop)); }); };
  const state = X.state; let t = 0;
  const tick = dt => { if (M.reduced() || !state.playing || state.mode === 'plan') return false; t += dt; boats.forEach((b, i) => { b.g.position.y = -0.3 + Math.sin(t / 900 + i * 2) * 0.06; b.g.rotation.z = Math.sin(t / 1100 + i) * 0.04; });
    const f = (Math.sin(t / 5200) + 1) / 2; ferry.g.position.x = fa[0] + (fb[0] - fa[0]) * f; ferry.g.position.z = fa[1] + (fb[1] - fa[1]) * f; lamps.forEach((l, i) => { l.material.color.set(Math.sin(t / 1400 + i * 2.2) > 0.55 ? '#FFFFFF' : '#E8D9A0'); }); return true; };
  // the opening: landmarks pop up last (p from 0 to 1)
  const pop = p => { list.forEach((L, i) => { const e = Math.max(0, Math.min(1, p * 1.6 - i / list.length * 0.6)), s = e <= 0 ? 0.0001 : 1 - Math.pow(1 - e, 3) * (1 - 0.0001); L.pop = s; L.g.scale.setScalar((L.fixed ? 1 : k) * s); }); };
  return { list, scale, tick, pop, root };
};
})();

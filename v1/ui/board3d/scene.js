// The 3D board's scenery: Northern Ireland as one raised low-poly tile on a paper table, with the sea around it,
// the loughs cut in, a layered cliff edge, the neighbouring counties as faint flat land, the border as a dashed line,
// the main roads as thin raised strips and each town as a small cluster of pale blocks.
//
// Everything is placed in the 2D map's own units (X.px), so the 3D model and the flat map agree on where things are:
// x runs east, z runs south, y is up. Heights come from v1/terrain.json (v1/tools/make_terrain.js). Scenery only:
// no game figure is read or changed here.
(function () {
'use strict';
const B = window.CatchmentBoard3D = window.CatchmentBoard3D || {};
B.SEA = -4.6; B.TABLE = -9; B.NEIGHBOUR = -3.3; B.EXAGGERATE = 7; // heights in map units; hills are drawn 7 times taller than life so they read on a phone

// a small seeded random number, so the towns look the same on every visit
B.rand = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const boxOf = poly => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; poly.forEach(p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }); return [x0, y0, x1, y1]; };
const distSeg = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l)) : 0; return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t); };

B.buildScene = function (THREE, X, T, C) {
  const px = X.px, map = X.E.map, col = h => new THREE.Color(h);
  const kmUnit = (px(0, 54)[1] - px(0, 55)[1]) / 110.57, up = m => m / 1000 * kmUnit * B.EXAGGERATE; // map units in a kilometre; metres to model height
  const outline = map.outline.map(p => px(p[0], p[1])), lakes = map.lakes.map(l => l.map(p => px(p[0], p[1]))), lakeBox = lakes.map(boxOf);
  const rathlin = (T.rathlin || []).map(p => px(p[0], p[1])), oBox = boxOf(outline);
  const inLake = (x, y) => lakes.some((l, i) => x >= lakeBox[i][0] && x <= lakeBox[i][2] && y >= lakeBox[i][1] && y <= lakeBox[i][3] && inside(l, x, y));
  const inNI = (x, y) => x >= oBox[0] && x <= oBox[2] && y >= oBox[1] && y <= oBox[3] && inside(outline, x, y);
  const scene = new THREE.Scene(); scene.background = col(C.paper);
  const mat = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true, side: THREE.DoubleSide }, o || {}));
  const vmat = () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  const mesh = (pos, colours, material, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (colours) g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, material); m.receiveShadow = !o || o.receive !== false; m.castShadow = !!(o && o.cast); m.matrixAutoUpdate = false; scene.add(m); return m; };
  // a flat shape (with holes) at one height, and a wall under a line
  const flat = (poly, holes, y, pos) => { const v2 = p => new THREE.Vector2(p[0], p[1]), tri = THREE.ShapeUtils.triangulateShape(poly.map(v2), (holes || []).map(h => h.map(v2))), all = poly.concat(...(holes || [])); tri.forEach(t => t.forEach(i => pos.push(all[i][0], y, all[i][1]))); return pos; };
  const wall = (poly, y0, y1, pos, closed) => { for (let i = 0; i < poly.length - (closed === false ? 1 : 0); i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]); } return pos; };

  // ---- the height grid
  const raw = Uint8Array.from(atob(T.heights), c => c.charCodeAt(0)), nx = T.nx, ny = T.ny, box = T.box;
  const gx = i => px(box.w + i / (nx - 1) * (box.e - box.w), 54.7)[0], gz = j => px(-7, box.n - j / (ny - 1) * (box.n - box.s))[1];
  const metres = (i, j) => raw[j * nx + i] / 255 * T.height_max_m;
  const S = 2, mx = Math.floor((nx - 1) / S) + 1, my = Math.floor((ny - 1) / S) + 1; // the land is drawn every 2 km
  // heights are cut into a few flat terraces, like layers of card: the uplands read as stepped shapes, not as noise
  const STEPS = [0, 70, 150, 240, 340, 460, 600], terrace = m => { let k = 0; while (k < STEPS.length - 1 && m >= (STEPS[k] + STEPS[k + 1]) / 2) k++; return STEPS[k]; };
  const on = new Uint8Array(mx * my), hy = new Float32Array(mx * my), hm = new Float32Array(mx * my);
  for (let j = 0; j < my; j++) for (let i = 0; i < mx; i++) { const x = gx(i * S), z = gz(j * S); on[j * mx + i] = (inNI(x, z) || (rathlin.length && inside(rathlin, x, z))) && !inLake(x, z) ? 1 : 0; }
  for (let j = 0; j < my; j++) for (let i = 0; i < mx; i++) { if (!on[j * mx + i]) continue; let edge = false; for (let a = -1; a <= 1 && !edge; a++) for (let b = -1; b <= 1; b++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= mx || jj >= my || !on[jj * mx + ii]) { edge = true; break; } }
    const m = edge ? 0 : terrace(metres(i * S, j * S)); hm[j * mx + i] = m; hy[j * mx + i] = edge ? 0.04 : 0.04 + up(m); }
  // the height of the model at a map point (0 on water and outside the tile)
  const x0 = gx(0), xs = gx(S) - gx(0), z0 = gz(0), zs = gz(S) - gz(0);
  const heightAt = (x, z) => { const fi = (x - x0) / xs, fj = (z - z0) / zs, i = Math.floor(fi), j = Math.floor(fj); if (i < 0 || j < 0 || i >= mx - 1 || j >= my - 1) return 0; const a = fi - i, b = fj - j, k = j * mx + i;
    return (hy[k] * (1 - a) + hy[k + 1] * a) * (1 - b) + (hy[k + mx] * (1 - a) + hy[k + mx + 1] * a) * b; };

  // ---- the land: flat-shaded facets, lowland green rising to a darker upland green
  const land = col(C.land), high = col(C.high), pos = [], cols = [], rnd = B.rand(7), tmp = new THREE.Color();
  const face = (a, b, c) => { const m = Math.max(hm[a[2]], hm[b[2]], hm[c[2]]), t = Math.max(0, Math.min(1, m / 420)), j = 1 + (rnd() - 0.5) * 0.012; tmp.copy(land).lerp(high, t).multiplyScalar(j);
    [a, b, c].forEach(v => { pos.push(v[0], hy[v[2]], v[1]); cols.push(tmp.r, tmp.g, tmp.b); }); };
  for (let j = 0; j < my - 1; j++) for (let i = 0; i < mx - 1; i++) { const k = j * mx + i; if (!(on[k] && on[k + 1] && on[k + mx] && on[k + mx + 1])) continue;
    const A = [gx(i * S), gz(j * S), k], Bv = [gx((i + 1) * S), gz(j * S), k + 1], Cv = [gx(i * S), gz((j + 1) * S), k + mx], D = [gx((i + 1) * S), gz((j + 1) * S), k + mx + 1];
    if ((i + j) % 2) { face(A, Cv, Bv); face(Bv, Cv, D); } else { face(A, Cv, D); face(A, D, Bv); } }
  mesh(pos, cols, vmat());
  // the tile under it: the true coastline, with the loughs cut out, and the cliff like a cut cake
  mesh(flat(outline, lakes, 0, []), null, mat(C.land));
  if (rathlin.length) { mesh(flat(rathlin, null, 0, []), null, mat(C.land)); mesh(wall(rathlin, 0, B.SEA, []), null, mat(C.rock1)); }
  const strata = [[0, -1.3, C.rock1], [-1.3, -2.9, C.rock2], [-2.9, B.SEA, C.rock3]];
  strata.forEach(s => mesh(wall(outline, s[0], s[1], []), null, mat(s[2])));
  // ---- water: the loughs sit a little below the land; the sea is a slab on the table
  const water = mat(C.water); lakes.forEach(l => { mesh(flat(l, null, -0.3, []), null, water); mesh(wall(l, 0, -0.3, []), null, mat(C.rock1)); });
  const W = X.view.full.width, Hh = X.view.full.height, mX = 110, mZ = 84, R = 40, slab = [];
  [[W + mX - R, -mZ + R, -90], [W + mX - R, Hh + mZ - R, 0], [-mX + R, Hh + mZ - R, 90], [-mX + R, -mZ + R, 180]].forEach(c => { for (let a = 0; a <= 90; a += 15) { const r = (c[2] + a) * Math.PI / 180; slab.push([c[0] + Math.cos(r) * R, c[1] + Math.sin(r) * R]); } });
  const sea = mesh(flat(slab, null, B.SEA, []), null, mat(C.water)); const rim = mesh(wall(slab, B.SEA, B.TABLE, []), null, mat(C.waterDeep)); rim.castShadow = true;
  // the table is the page's own paper colour exactly (unlit), with a second see-through sheet that only catches shadows
  const table = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000), new THREE.MeshBasicMaterial({ color: col(C.paper) })); table.rotation.x = -Math.PI / 2; table.position.set(W / 2, B.TABLE, Hh / 2); scene.add(table);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2000), new THREE.ShadowMaterial({ opacity: 0.11 })); shade.rotation.x = -Math.PI / 2; shade.position.set(W / 2, B.TABLE + 0.02, Hh / 2); shade.receiveShadow = true; scene.add(shade);

  // ---- the neighbours and the border. An edge of the outline is border (not coast) when the ground beyond it is land.
  const landAt = (x, z) => { const i = Math.round((x - x0) / xs * S), j = Math.round((z - z0) / zs * S); return i >= 0 && j >= 0 && i < nx && j < ny && raw[j * nx + i] > 0; };
  const mids = outline.map((a, i) => { const b = outline[(i + 1) % outline.length], mxp = (a[0] + b[0]) / 2, mzp = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nxp = (b[1] - a[1]) / l, nzp = -(b[0] - a[0]) / l; if (inNI(mxp + nxp * 2, mzp + nzp * 2)) { nxp = -nxp; nzp = -nzp; }
    return { a, b, border: [2, 3.5, 5, 6.5, 8, 10, 12].every(k => landAt(mxp + nxp * k * kmUnit, mzp + nzp * k * kmUnit)) }; }); // land all the way out for 12 km: a lough's far shore does not count
  // tidy single edges: a lone coast edge between border edges is border, and the other way round
  for (let k = 0; k < 2; k++) mids.forEach((m, i) => { const p = mids[(i + mids.length - 1) % mids.length].border, n = mids[(i + 1) % mids.length].border; if (p === n) m.border = p; });
  const nb = new Uint8Array(mx * my);
  for (let j = 0; j < my; j++) for (let i = 0; i < mx; i++) { const x = gx(i * S), z = gz(j * S); if (raw[(j * S) * nx + i * S] === 0 && !on[j * mx + i]) continue; let best = 1e9, edge = null; mids.forEach(m => { const d = distSeg(x, z, m.a, m.b); if (d < best) { best = d; edge = m; } });
    const km = best / kmUnit, mine = inNI(x, z); nb[j * mx + i] = mine ? (edge.border && km < 6 ? 1 : 0) : (edge.border || km > 3.5 ? 1 : 0); }
  // drop specks (small islands of faint land read as mistakes)
  const seen = new Uint8Array(mx * my); for (let s = 0; s < mx * my; s++) { if (!nb[s] || seen[s]) continue; const q = [s], comp = [s]; seen[s] = 1; while (q.length) { const k = q.pop(), i = k % mx, j = (k - i) / mx; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => { const ii = i + d[0], jj = j + d[1]; if (ii < 0 || jj < 0 || ii >= mx || jj >= my) return; const n = jj * mx + ii; if (nb[n] && !seen[n]) { seen[n] = 1; q.push(n); comp.push(n); } }); } if (comp.length < 40) comp.forEach(k => { nb[k] = 0; }); }
  // marching squares, so the faint coast is chamfered rather than stepped
  const np = []; for (let j = 0; j < my - 1; j++) for (let i = 0; i < mx - 1; i++) { const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], inn = c.map(p => nb[p[1] * mx + p[0]]), poly = []; if (!(inn[0] || inn[1] || inn[2] || inn[3])) continue;
    for (let k = 0; k < 4; k++) { const p = c[k], q = c[(k + 1) % 4]; if (inn[k]) poly.push([gx(p[0] * S), gz(p[1] * S)]); if (inn[k] !== inn[(k + 1) % 4]) poly.push([(gx(p[0] * S) + gx(q[0] * S)) / 2, (gz(p[1] * S) + gz(q[1] * S)) / 2]); }
    for (let k = 1; k < poly.length - 1; k++) np.push(poly[0][0], B.NEIGHBOUR, poly[0][1], poly[k][0], B.NEIGHBOUR, poly[k][1], poly[k + 1][0], B.NEIGHBOUR, poly[k + 1][1]); }
  mesh(np, null, mat(C.neighbour));
  // the border: dashes along the top edge of the tile
  const dash = [], DW = 0.55, ON = 4.2, GAP = 3.4; let carry = 0;
  mids.forEach(m => { if (!m.border) { carry = 0; return; } const l = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]), ux = (m.b[0] - m.a[0]) / l, uz = (m.b[1] - m.a[1]) / l, nxp = -uz * DW, nzp = ux * DW; let t = -carry;
    while (t < l) { const s = Math.max(0, t), e = Math.min(l, t + ON); if (e > s) { const ax = m.a[0] + ux * s, az = m.a[1] + uz * s, bx = m.a[0] + ux * e, bz = m.a[1] + uz * e; dash.push(ax - nxp, 0.12, az - nzp, bx - nxp, 0.12, bz - nzp, bx + nxp, 0.12, bz + nzp, ax - nxp, 0.12, az - nzp, bx + nxp, 0.12, bz + nzp, ax + nxp, 0.12, az + nzp); } t += ON + GAP; } carry = (ON + GAP) - (t - l); if (carry >= ON + GAP) carry = 0; });
  mesh(dash, null, new THREE.MeshBasicMaterial({ color: col(C.border), side: THREE.DoubleSide }), { receive: false });

  // ---- roads: thin raised strips that follow the ground
  const roadPts = map.roads.map(r => { const out = []; r.forEach((p, i) => { const q = px(p[0], p[1]); if (i) { const a = out[out.length - 1], n = Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 6); for (let k = 1; k < n; k++) out.push([a[0] + (q[0] - a[0]) * k / n, a[1] + (q[1] - a[1]) * k / n]); } out.push(q); }); return out; });
  const rp = [], RW = 1.15; roadPts.forEach(r => { for (let i = 0; i < r.length - 1; i++) { const a = r[i], b = r[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ox = -(b[1] - a[1]) / l * RW, oz = (b[0] - a[0]) / l * RW, ya = heightAt(a[0], a[1]) + 0.22, yb = heightAt(b[0], b[1]) + 0.22;
    rp.push(a[0] - ox, ya, a[1] - oz, b[0] - ox, yb, b[1] - oz, b[0] + ox, yb, b[1] + oz, a[0] - ox, ya, a[1] - oz, b[0] + ox, yb, b[1] + oz, a[0] + ox, ya, a[1] + oz); } });
  mesh(rp, null, mat(C.road));

  // ---- towns: 3 to 10 pale blocks each, more for bigger towns; one batch for all of them
  const blocks = []; map.zones.forEach((z, zi) => { if (/^rural_/.test(z.id)) return; const r = B.rand(100 + zi), p = px(z.lon, z.lat), n = Math.max(3, Math.min(10, Math.round(2 + z.pop / 9000))), spread = 3.2 + Math.sqrt(z.pop) / 55;
    for (let k = 0; k < n; k++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread, x = p[0] + Math.cos(a) * d, zz = p[1] + Math.sin(a) * d; if (!inNI(x, zz) || inLake(x, zz)) continue; blocks.push({ x, z: zz, w: 1.5 + r() * 1.5, d: 1.5 + r() * 1.5, h: 1.1 + r() * (1.2 + Math.min(2.4, z.pop / 30000)), rot: r() * Math.PI, shade: 0.94 + r() * 0.1, zone: z.id }); } });
  const towns = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), blocks.length), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), yAxis = new THREE.Vector3(0, 1, 0), stone = col(C.town);
  const zoneAt = {}; map.zones.forEach(z => { zoneAt[z.id] = px(z.lon, z.lat); });
  // towns are drawn a little larger from far away (k), spreading out from their centre, so they still read on a phone
  let townK = 0; const p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const scaleTowns = k => { if (Math.abs(k - townK) < 0.04) return; townK = k; blocks.forEach((b, i) => { const c = zoneAt[b.zone], x = c[0] + (b.x - c[0]) * k, z = c[1] + (b.z - c[1]) * k, y = heightAt(x, z); m4.compose(p3.set(x, y + b.h * k / 2, z), q4.setFromAxisAngle(yAxis, b.rot), s3.set(b.w * k, b.h * k, b.d * k)); towns.setMatrixAt(i, m4); }); towns.instanceMatrix.needsUpdate = true; };
  blocks.forEach((b, i) => towns.setColorAt(i, tmp.copy(stone).multiplyScalar(b.shade))); scaleTowns(1);
  towns.castShadow = true; towns.receiveShadow = true; scene.add(towns);

  // ---- light: one soft key light from the top left, a gentle fill; short soft shadows
  const fill = new THREE.HemisphereLight(col(C.sky), col(C.ground), 2.05); scene.add(fill);
  const sun = new THREE.DirectionalLight(col(C.sun), 1.3); sun.position.set(W / 2 - 250, 760, Hh / 2 - 200); sun.target.position.set(W / 2, 0, Hh / 2); scene.add(sun); scene.add(sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -620; sc.right = 620; sc.top = 520; sc.bottom = -520; sc.near = 100; sc.far = 1700; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6; sun.shadow.radius = 6;
  return { scene, heightAt, inNI, inLake, sun, fill, sea, towns, blocks, scaleTowns, roadPts, kmUnit, outline, lakes, W, Hh, mat };
};
})();

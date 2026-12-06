// The 3D board's scenery: Northern Ireland as a low-poly model that fills the screen. Its coast and hills come from the
// height grid; the sea runs on past the edge of the screen and fades to a pale haze with distance; land across the
// border is drawn for a few kilometres and fades out, so Northern Ireland does not read as an island. On top: the
// loughs, the border as a dashed line, the main roads as thin strips and each town as a small cluster of pale blocks.
// (Until 6 Dec 2026 this was a raised tile on a paper table; Matt dropped that.)
//
// Everything is placed in the 2D map's own units (X.px), so the 3D model and the flat map agree on where things are:
// x runs east, z runs south, y is up. Heights come from v1/terrain.json (v1/tools/make_terrain.js). Scenery only:
// no game figure is read or changed here.
(function () {
'use strict';
const B = window.CatchmentBoard3D = window.CatchmentBoard3D || {};
B.SEA = -0.6; B.EXAGGERATE = 7; // heights in map units; hills are drawn 7 times taller than life so they read on a phone

// a small seeded random number, so the towns look the same on every visit
B.rand = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const boxOf = poly => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; poly.forEach(p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }); return [x0, y0, x1, y1]; };
const distSeg = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l)) : 0; return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t); };

B.buildScene = function (THREE, X, T, C) {
  const px = X.px, map = X.E.map, col = h => new THREE.Color(h);
  const kmUnit = (px(0, 54)[1] - px(0, 55)[1]) / 110.57, up = m => m / 1000 * kmUnit * B.EXAGGERATE; // map units in a kilometre; metres to model height
  const outline = map.outline.map(p => px(p[0], p[1])), lakes = map.lakes.map(l => l.map(p => px(p[0], p[1]))), lakeBox = lakes.map(boxOf);
  const scene = new THREE.Scene();
  const mat = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true, side: THREE.DoubleSide }, o || {}));
  const vmat = () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  const mesh = (pos, colours, material, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos instanceof Float32Array ? pos : new Float32Array(pos), 3)); if (colours) g.setAttribute('color', new THREE.BufferAttribute(colours instanceof Float32Array ? colours : new Float32Array(colours), 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, material); m.receiveShadow = !o || o.receive !== false; m.castShadow = !!(o && o.cast); m.matrixAutoUpdate = false; scene.add(m); return m; };
  // a flat shape (with holes) at one height, and a wall under a line
  const flat = (poly, holes, y, pos) => { const v2 = p => new THREE.Vector2(p[0], p[1]), tri = THREE.ShapeUtils.triangulateShape(poly.map(v2), (holes || []).map(h => h.map(v2))), all = poly.concat(...(holes || [])); tri.forEach(t => t.forEach(i => pos.push(all[i][0], y, all[i][1]))); return pos; };
  const wall = (poly, y0, y1, pos, closed) => { for (let i = 0; i < poly.length - (closed === false ? 1 : 0); i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]); } return pos; };

  // ---- the grid (v1/tools/make_terrain.js): a height for every cell, and whose land it is. The coastline comes from the
  // heights themselves; land across the border is drawn for a few kilometres and fades into the sea's colour.
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), raw = b64(T.heights), kind = b64(T.land), nx = T.nx, ny = T.ny, box = T.box;
  const x0 = px(box.w, 54.7)[0], xs = (px(box.e, 54.7)[0] - x0) / (nx - 1), z0 = px(-7, box.n)[1], zs = (px(-7, box.s)[1] - z0) / (ny - 1), gx = i => x0 + i * xs, gz = j => z0 + j * zs;
  // heights are cut into flat terraces, like layers of card, so the Mournes, the Sperrins and the Antrim plateau read as stepped shapes
  const STEPS = [0, 45, 100, 160, 230, 310, 400, 500, 620, 760], terrace = m => { let k = 0; while (k < STEPS.length - 1 && m >= (STEPS[k] + STEPS[k + 1]) / 2) k++; return k; };
  const SHORE = B.SEA + 0.03, hy = new Float32Array(nx * ny), band = new Uint8Array(nx * ny), fade = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (!kind[k]) { hy[k] = SHORE; continue; }
    let edge = i === 0 || j === 0 || i === nx - 1 || j === ny - 1; for (let a = -1; a <= 1 && !edge; a++) for (let c = -1; c <= 1; c++) if (!kind[k + a * nx + c]) { edge = true; break; }
    const f = kind[k] === 255 ? 1 : kind[k] / 254, soft = f * f * (3 - 2 * f), t = terrace(raw[k] / 255 * T.height_max_m); fade[k] = soft; band[k] = edge ? 0 : t; hy[k] = edge ? SHORE : SHORE + (up(STEPS[t]) - SHORE) * soft; } // the shore slopes into the water; faded land sinks with its colour
  const cell = (x, z) => { const i = Math.round((x - x0) / xs), j = Math.round((z - z0) / zs); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; };
  const inNI = (x, z) => { const k = cell(x, z); return k >= 0 && kind[k] === 255; }, inLake = (x, z) => lakes.some((l, i) => x >= lakeBox[i][0] && x <= lakeBox[i][2] && z >= lakeBox[i][1] && z <= lakeBox[i][3] && inside(l, x, z));
  // the height of the model at a map point (the shore's height on water)
  const heightAt = (x, z) => { const fi = (x - x0) / xs, fj = (z - z0) / zs, i = Math.floor(fi), j = Math.floor(fj); if (i < 0 || j < 0 || i >= nx - 1 || j >= ny - 1) return 0; const a = fi - i, b = fj - j, k = j * nx + i;
    return Math.max(0, (hy[k] * (1 - a) + hy[k + 1] * a) * (1 - b) + (hy[k + nx] * (1 - a) + hy[k + nx + 1] * a) * b); };

  // the sea's colour at a point: water near Northern Ireland, fading to the haze further out (the land across the border fades to this)
  const W = X.view.full.width, Hh = X.view.full.height, far = col(C.haze), cxs = W / 2, czs = Hh / 2, RINGS = [[0, 0], [W * 0.5, 0], [W * 0.72, 0.3], [W * 1.05, 0.72], [W * 1.6, 1], [W * 40, 1]];
  const hazeAt = (x, z) => { const r = Math.hypot((x - cxs) / 1.12, (z - czs) / 0.88); let k = 0; while (k < RINGS.length - 2 && r > RINGS[k + 1][0]) k++; const a = RINGS[k], b = RINGS[k + 1]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (r - a[0]) / (b[0] - a[0]))); };
  // ---- the land: small flat-shaded facets, a pale shore, lowland green rising band by band to a darker upland green
  const land = col(C.land), high = col(C.high), shore = col(C.shore), waterC = col(C.water), tmp = new THREE.Color(), tmp2 = new THREE.Color(), rnd = B.rand(7);
  let count = 0; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i, n = (kind[k] ? 1 : 0) + (kind[k + 1] ? 1 : 0) + (kind[k + nx] ? 1 : 0) + (kind[k + nx + 1] ? 1 : 0); count += n === 4 ? 2 : n === 3 ? 1 : 0; }
  const pos = new Float32Array(count * 9), cols = new Float32Array(count * 9); let o = 0;
  const face = (a, b, c) => { const t = Math.max(band[a], band[b], band[c]) / (STEPS.length - 2), f = (fade[a] + fade[b] + fade[c]) / 3, wet = !band[a] && !band[b] && !band[c] && (hy[a] === SHORE || hy[b] === SHORE || hy[c] === SHORE);
    tmp.copy(land).lerp(high, Math.min(1, t)); if (wet && f >= 1) tmp.lerp(shore, 0.5); tmp.multiplyScalar(1 + (rnd() - 0.5) * 0.05); if (f < 1) { const i = a % nx; tmp.lerp(tmp2.copy(waterC).lerp(far, hazeAt(gx(i), gz((a - i) / nx))), 1 - f); }
    [a, b, c].forEach(k => { const i = k % nx, j = (k - i) / nx; pos[o] = gx(i); pos[o + 1] = hy[k]; pos[o + 2] = gz(j); cols[o] = tmp.r; cols[o + 1] = tmp.g; cols[o + 2] = tmp.b; o += 3; }); };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const A = j * nx + i, Bv = A + 1, Cv = A + nx, D = Cv + 1, a = !!kind[A], b = !!kind[Bv], c = !!kind[Cv], d = !!kind[D], n = a + b + c + d;
    if (n === 4) { if ((i + j) % 2) { face(A, Cv, Bv); face(Bv, Cv, D); } else { face(A, Cv, D); face(A, D, Bv); } }
    else if (n === 3) { if (!a) face(Bv, Cv, D); else if (!b) face(A, Cv, D); else if (!c) face(A, D, Bv); else face(A, Cv, Bv); } } // three corners on land: one facet, so the coast is chamfered, not stepped
  mesh(pos, cols, vmat());
  // ---- water. The loughs sit just under the land around them. The sea has no edge: it runs on past the screen, and its
  // colour fades to a pale haze with distance from Northern Ireland (the page behind is that same haze).
  const seaPos = [], seaCol = [], SEG = 48;
  const ringPt = (r, a) => [cxs + Math.cos(a) * r * 1.12, czs + Math.sin(a) * r * 0.88];
  for (let r = 0; r < RINGS.length - 1; r++) for (let s2 = 0; s2 < SEG; s2++) { const a0 = s2 / SEG * Math.PI * 2, a1 = (s2 + 1) / SEG * Math.PI * 2, q = [[RINGS[r], a0], [RINGS[r + 1], a0], [RINGS[r + 1], a1], [RINGS[r], a0], [RINGS[r + 1], a1], [RINGS[r], a1]];
    q.forEach(v => { const p = ringPt(v[0][0], v[1]); seaPos.push(p[0], B.SEA, p[1]); tmp.copy(waterC).lerp(far, v[0][1]); seaCol.push(tmp.r, tmp.g, tmp.b); }); }
  const sea = mesh(seaPos, seaCol, vmat()); scene.background = far.clone();

  // ---- the border: dashes laid on the ground along the outline's border edges (the generator says which they are)
  const isBorder = {}; (T.border || []).forEach(i => { isBorder[i] = 1; });
  const dash = [], DW = 0.5, ON = 3.6, GAP = 3; let carry = 0;
  outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length]; if (!isBorder[i]) { carry = 0; return; } const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, nxp = -uz * DW, nzp = ux * DW; let t = -carry;
    while (t < l) { const s = Math.max(0, t), e = Math.min(l, t + ON); if (e > s) { const ax = a[0] + ux * s, az = a[1] + uz * s, bx = a[0] + ux * e, bz = a[1] + uz * e, ya = heightAt(ax, az) + 0.3, yb = heightAt(bx, bz) + 0.3; dash.push(ax - nxp, ya, az - nzp, bx - nxp, yb, bz - nzp, bx + nxp, yb, bz + nzp, ax - nxp, ya, az - nzp, bx + nxp, yb, bz + nzp, ax + nxp, ya, az + nzp); } t += ON + GAP; } carry = (ON + GAP) - (t - l); if (carry >= ON + GAP) carry = 0; });
  mesh(dash, null, new THREE.MeshBasicMaterial({ color: col(C.border), side: THREE.DoubleSide, transparent: true, opacity: 0.7 }), { receive: false });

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
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -560; sc.right = 560; sc.top = 470; sc.bottom = -470; sc.near = 100; sc.far = 1700; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6; sun.shadow.radius = 6;
  return { scene, heightAt, inNI, inLake, sun, fill, sea, towns, blocks, scaleTowns, roadPts, kmUnit, outline, lakes, W, Hh, mat, box: boxOf(outline) };
};
})();

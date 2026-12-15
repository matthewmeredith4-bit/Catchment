// Detail that arrives as you zoom in, from the real geography in v1/detail.js (OpenStreetMap, built by
// v1/tools/make_detail.js): the true coast, loughs, rivers, woods and built-up areas, roads by class, railways, and
// close up the buildings and trees themselves.
//
// Three bands, by how much ground one screen pixel covers (so a phone and a desktop each show what they have room for):
//   far     Northern Ireland's shape, motorways and main roads as hairlines, each town as a few pale blocks
//   middle  B roads, rivers, railways, woods and the shapes of towns
//   near    minor roads, the patchwork of fields, buildings with roofs inside the built-up shapes, trees in the woods
// Roads and rivers are never thinner than a line on a map (a set width in pixels) and never narrower than they
// would be on the ground, so they read at every zoom. Buildings and trees rise out of the ground as you come down,
// and are only made for the part of the country you are looking at.
//
// Scenery only: nothing here is read by the engine, and no game figure is read or changed.
(function () {
'use strict';
const B = window.CatchmentBoard3D = window.CatchmentBoard3D || {};

// the packed lines and rings in v1/detail.js: whole-number steps, five bits a character (see make_detail.js)
B.unpack = function (D, X) { const px = X.px, o = px(D.box.w, D.box.n), e = px(D.box.w + 1 / D.q.x, D.box.n - 1 / D.q.y), sx = e[0] - o[0], sy = e[1] - o[1];
  const line = s => { const pts = []; let i = 0, x = 0, y = 0; const num = () => { let v = 0, sh = 0, c; do { c = s.charCodeAt(i++) - 63; v |= (c & 31) << sh; sh += 5; } while (c >= 32); return v & 1 ? ~(v >> 1) : v >> 1; }; while (i < s.length) { x += num(); y += num(); pts.push([o[0] + x * sx, o[1] + y * sy]); } return pts; };
  const out = { lines: {}, shapes: {}, places: D.places.map(p => ({ name: p[0], rank: p[1], x: o[0] + p[2] * sx, z: o[1] + p[3] * sy })) };
  Object.keys(D.lines).forEach(k => { out.lines[k] = D.lines[k] ? D.lines[k].split(' ').map(line) : []; });
  Object.keys(D.shapes).forEach(k => { out.shapes[k] = D.shapes[k] ? D.shapes[k].split(' ').map(s => s.split(';').map(line)) : []; });
  return out; };

// ---- the road network as a graph, for the ambulances (things.js). Scenery only: the engine has its own travel times.
// Every point of every motorway, A, B and minor road is a node; roads that share a point are joined there, and a road
// that ends just short of another (the map's lines are simplified, so a junction's own point is often gone) is joined
// to the nearest point of it, as are two roads that cross. A route is the quickest way through, with faster roads preferred.
B.roadGraph = function (G) {
  const SPEED = { m: 1, a: 1.25, b: 1.6, c: 2.1 }, JOIN = 1.6, CELL = 4, xs = [], zs = [], adj = [], ids = new Map(), grid = new Map(), lineOf = [];
  const cellOf = (i, j) => (i + 4096) * 8192 + j + 4096;
  const node = (p, li) => { const k = p[0].toFixed(2) + ',' + p[1].toFixed(2); let n = ids.get(k); if (n == null) { n = xs.length; ids.set(k, n); xs.push(p[0]); zs.push(p[1]); adj.push([]); lineOf.push(li); const c = cellOf(Math.floor(p[0] / CELL), Math.floor(p[1] / CELL)); let cell = grid.get(c); if (!cell) grid.set(c, cell = []); cell.push(n); } return n; };
  const link = (a, b, f) => { if (a === b) return; const w = Math.hypot(xs[a] - xs[b], zs[a] - zs[b]) * f; adj[a].push(b, w); adj[b].push(a, w); };
  const near = (x, z, reach, skipLine) => { let best = -1, bd = reach; const r = Math.ceil(reach / CELL), ci = Math.floor(x / CELL), cj = Math.floor(z / CELL); for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) { const cell = grid.get(cellOf(i, j)); if (!cell) continue; for (let q = 0; q < cell.length; q++) { const n = cell[q]; if (skipLine != null && lineOf[n] === skipLine) continue; const d = Math.hypot(xs[n] - x, zs[n] - z); if (d < bd) { bd = d; best = n; } } } return best; };
  let li = 0; const ends = [];
  Object.keys(SPEED).forEach(k => (G.lines[k] || []).forEach(l => { if (l.length < 2) return; li++; let prev = -1; for (let i = 0; i < l.length; i++) { // a long straight is given points along it, so that a side road finds one to join
      if (i) { const a = l[i - 1], b = l[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (JOIN * 1.5)); for (let s = 1; s < n; s++) { const m = node([a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n], li); link(prev, m, SPEED[k]); prev = m; } }
      const n = node(l[i], li); if (prev >= 0) link(prev, n, SPEED[k]); prev = n; if (i === 0 || i === l.length - 1) ends.push([n, li]); } }));
  ends.forEach(e => { const n = e[0], o = near(xs[n], zs[n], JOIN, e[1]); if (o >= 0) link(n, o, 2); });
  // and where two roads cross without sharing a point (a motorway and the road at its junction) they are joined as well
  for (let n = 0, N = xs.length; n < N; n++) { const o = near(xs[n], zs[n], JOIN * 0.6, lineOf[n]); if (o > n) link(n, o, 2.5); }
  // the quickest way from one node to every other (Dijkstra with a small heap), kept for each hospital asked about
  const trees = new Map();
  const tree = from => { let t = trees.get(from); if (t) return t; const N = xs.length, dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), heap = [], hd = [];
    const push = (n, d) => { let i = heap.length; heap.push(n); hd.push(d); while (i > 0) { const p = (i - 1) >> 1; if (hd[p] <= d) break; heap[i] = heap[p]; hd[i] = hd[p]; i = p; } heap[i] = n; hd[i] = d; };
    const pop = () => { const top = heap[0], n = heap.pop(), d = hd.pop(), len = heap.length; if (len) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= len) break; if (c + 1 < len && hd[c + 1] < hd[c]) c++; if (hd[c] >= d) break; heap[i] = heap[c]; hd[i] = hd[c]; i = c; } heap[i] = n; hd[i] = d; } return top; };
    dist[from] = 0; push(from, 0); while (heap.length) { const d0 = hd[0], n = pop(); if (d0 > dist[n]) continue; const a = adj[n]; for (let i = 0; i < a.length; i += 2) { const m = a[i], d = d0 + a[i + 1]; if (d < dist[m]) { dist[m] = d; prev[m] = n; push(m, d); } } }
    t = { dist, prev }; trees.set(from, t); return t; };
  // the way by road from (ax, az) to (bx, bz), as points; null when either end is far from any road or no road joins them
  const route = (ax, az, bx, bz, reach) => { const a = near(ax, az, reach), b = near(bx, bz, reach); if (a < 0 || b < 0 || a === b) return null; const t = tree(b); if (t.dist[a] === Infinity) return null; const out = [[ax, az]]; let n = a, guard = xs.length; while (n >= 0 && guard-- > 0) { out.push([xs[n], zs[n]]); n = t.prev[n]; } out.push([bx, bz]); return out; };
  return { route, nodes: () => xs.length, near };
};

B.buildDetail = function (THREE, X, S, C, board) {
  const D = window.CatchmentDetail; if (!D) return null;
  const G = board.geo = B.unpack(D, X), scene = S.scene, col = h => new THREE.Color(h), mix = (a, b, t) => col(a).lerp(col(b), t), state = X.state, km = S.kmUnit;

  // ---- the cover picture, painted again with the true shapes (water red, woods green, built-up blue)
  { const cv = S.cover, g = cv.ctx; cv.clear(); g.lineJoin = 'round';
    const paint = (shapes, colour, grow) => { g.fillStyle = g.strokeStyle = colour; g.lineWidth = grow; shapes.forEach(rings => { cv.path(rings); g.fill('evenodd'); if (grow) g.stroke(); }); };
    paint(G.shapes.sea, '#f00', 0.9); paint(G.shapes.water, '#f00', 0.9); paint(G.shapes.wood, '#0f0', 0.7); paint(G.shapes.town, '#00f', 1.2); paint(G.shapes.works, '#00f', 1.2); cv.update(); }

  // ---- lines on the ground: roads, railways and rivers. Each is a ribbon along its centre line; the shader pushes
  // its two edges apart by a width the camera sets, so one mesh serves every zoom.
  const LIFT = 0.05, STEP = 1.1;
  function ribbon(lines, cutAt) { const pos = [], side = [], idx = [];
    lines.forEach(raw => { // cut where the land has faded out across the border, then follow the ground
      let run = []; const runs = [run]; raw.forEach(p => { if (S.fadeAt(p[0], p[1]) > cutAt) run.push(p); else if (run.length) runs.push(run = []); });
      runs.forEach(r => { if (r.length < 2) return; const pts = [r[0]]; for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP); for (let k = 1; k <= n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
        const base = pos.length / 3; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
          // at a bend the edge is pushed out a little further, so the ribbon keeps its width round the corner
          let k = 1; if (i > 0 && i < pts.length - 1) { const u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(u[0], u[1]) || 1, lv = Math.hypot(v[0], v[1]) || 1, cos = (u[0] * v[0] + u[1] * v[1]) / (lu * lv); k = Math.min(1.8, 1 / Math.sqrt(Math.max(0.3, (1 + cos) / 2))); }
          const y = S.surface(p[0], p[1]) + LIFT; pos.push(p[0], y, p[1], p[0], y, p[1]); side.push(-dz * k, dx * k, dz * k, -dx * k); if (i) { const q = base + i * 2; idx.push(q - 2, q - 1, q, q, q - 1, q + 1); } }); }); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aSide', new THREE.BufferAttribute(new Float32Array(side), 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); g.computeBoundingSphere(); g.boundingSphere.radius += 5; return g; }
  const lineMat = (colour, order) => { const u = { uW: { value: 1 } }, m = new THREE.MeshBasicMaterial({ color: colour, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 - order * 0.5, polygonOffsetUnits: -2 - order * 2, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => { sh.uniforms.uW = u.uW; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aSide; uniform float uW;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz += aSide * uW;'); }; m.userData.u = u; return m; };
  const roadC = col(C.road), ink = col(C.ink), paper = col('#FFFDF6');
  // class: [colour, real half-width in map units, least width in pixels, shown below this many map units a pixel (fading out over the next 40%), edge colour or null]
  const CLASS = { w: [mix(C.water, C.ink, 0.1), 0.05, 1.3, 0.85, null], c: [roadC.clone().lerp(paper, 0.55), 0.035, 1.0, 0.2, null], b: [roadC.clone().lerp(paper, 0.4), 0.045, 1.3, 0.5, null],
    a: [roadC.clone().lerp(paper, 0.12), 0.06, 1.7, 1e9, roadC.clone().lerp(ink, 0.35)], m: [roadC.clone().lerp(col('#C98F4F'), 0.45), 0.085, 2.4, 1e9, roadC.clone().lerp(ink, 0.45)], r: [ink.clone().lerp(col(C.land), 0.35), 0.022, 1.0, 0.42, null] };
  const lines = {}, order = ['w', 'c', 'b', 'a', 'm', 'r'], roadsRoot = new THREE.Group(); scene.add(roadsRoot);
  order.forEach((k, i) => { const src = G.lines[k]; if (!src || !src.length) return; const geo = ribbon(src, 0.45), c = CLASS[k], add = (colour, ord) => { const m = new THREE.Mesh(geo, lineMat(colour, ord)); m.renderOrder = 10 + ord; m.matrixAutoUpdate = false; (k === 'w' ? scene : roadsRoot).add(m); return m; };
    lines[k] = { fill: add(c[0], i * 2 + 1), edge: c[4] ? add(c[4], i * 2) : null, c }; });
  // the border: short dashes along the land border, the same weight on screen at every zoom, and none across water
  { const wet = (x, z) => S.cover.ctx.getImageData(Math.max(0, Math.min(S.cover.size - 1, Math.floor(S.cover.x(x)))), Math.max(0, Math.min(S.cover.size - 1, Math.floor(S.cover.y(z)))), 1, 1).data[0] > 127, dashes = [], ON = 1.5, GAP = 1.3; let t = 0;
    S.borderEdges.forEach(e => { const a = e[0], b = e[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, at = d => [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l]; for (; t < l; t += ON + GAP) { const p = at(Math.max(0, t)), q = at(Math.min(l, t + ON)); if (!wet((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) dashes.push([p, q]); } t -= l; });
    const m = new THREE.Mesh(ribbon(dashes, -1), lineMat(col(C.border), 13)); m.renderOrder = 24; m.matrixAutoUpdate = false; scene.add(m); m.material.opacity = 0.75; lines.border = { fill: m, edge: null, c: [null, 0.06, 1.5, 1e9, null] }; S.borderMesh.visible = false; }

  // ---- buildings and trees, made a patch at a time for wherever the camera is
  const grow = { uGrowB: { value: 0 }, uGrowT: { value: 0 } };
  const rise = (m, which) => { m.onBeforeCompile = sh => { sh.uniforms.uGrow = grow[which]; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uGrow; attribute float aTop; attribute vec3 aRoof;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y *= uGrow;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = mix(vColor.rgb, aRoof, aTop);'); }; return m; };
  // a house: four walls and a pitched roof (the roof's faces are marked so they take the roof's colour); a block: a box with a flat roof
  const houseGeo = (function () { const p = [], t = [], h = 0.5, w = (a, b, c, d, top) => { [a, b, c, a, c, d].forEach(v => { p.push(v[0], v[1], v[2]); t.push(top); }); }, R = 1.5;
    const A = [-h, 0, -h], Bv = [h, 0, -h], Cv = [h, 0, h], Dv = [-h, 0, h], A1 = [-h, 1, -h], B1 = [h, 1, -h], C1 = [h, 1, h], D1 = [-h, 1, h], r0 = [-h, R, 0], r1 = [h, R, 0];
    w(Dv, Cv, C1, D1, 0); w(Bv, A, A1, B1, 0); w(Cv, Bv, B1, C1, 0); w(A, Dv, D1, A1, 0); w(D1, C1, r1, r0, 1); w(B1, A1, r0, r1, 1); [[C1, B1, r1], [A1, D1, r0]].forEach(f => f.forEach(v => { p.push(v[0], v[1], v[2]); t.push(0); }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('aTop', new THREE.BufferAttribute(new Float32Array(t), 1)); g.computeVertexNormals(); return g; })();
  const blockGeo = (function () { const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); g.translate(0, 0.5, 0); const n = g.attributes.normal, t = new Float32Array(n.count); for (let i = 0; i < n.count; i++) t[i] = n.getY(i) > 0.5 ? 1 : 0; g.setAttribute('aTop', new THREE.BufferAttribute(t, 1)); return g; })();
  const treeGeo = (function () { const g = new THREE.ConeGeometry(0.5, 1, 5, 1, true).toNonIndexed(); g.translate(0, 0.5, 0); g.setAttribute('aTop', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; })();
  const wallMat = rise(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), 'uGrowB'), treeMat = rise(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, side: THREE.DoubleSide }), 'uGrowT');
  const walls = [mix(C.town, '#FFFFFF', 0.35), col(C.town), mix(C.town, '#D8C7A8', 0.5), mix(C.town, '#C9BFB0', 0.6)], roofs = ['#8E959B', '#A3A7A8', '#A88F7C', '#7F878E', '#B5A08A', '#949C94', '#9C8478'].map(col), shed = [mix(C.town, '#AEB4B6', 0.7), mix(C.town, '#C3C6C2', 0.6)], shedRoof = ['#B9BEC0', '#CBCEC9', '#A9AFB1', '#C4BBAA'].map(col);
  const leaf = [mix(C.high, '#3F6447', 0.75), mix(C.high, '#4B6E45', 0.7), mix(C.high, '#35573F', 0.8), mix(C.high, '#5A7A4C', 0.6)];
  // roads keep buildings and trees off them: every road's cells on a fine grid
  const CLEAR = 0.2, taken = new Set(), cellKey = (x, z) => Math.round(x / CLEAR) * 100000 + Math.round(z / CLEAR);
  ['m', 'a', 'b', 'c', 'r'].forEach(k => (G.lines[k] || []).forEach(l => { for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (CLEAR * 0.7)); for (let s = 0; s <= n; s++) taken.add(cellKey(a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n)); } }));
  const worksBox = []; G.shapes.works.forEach(rings => rings.forEach(r => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; r.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }); worksBox.push([x0, z0, x1, z1]); }));
  const centres = G.places.filter(p => p.rank <= 1).map(p => ({ x: p.x, z: p.z, r: p.rank === 0 ? 5 : 2.2 })); // town and city centres: taller buildings near them
  const siteAt = X.E.map.sites.map(s => X.px(s.lon, s.lat));
  const CHUNK = 25, chunks = {}, root = new THREE.Group(); scene.add(root); let made = 0;
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), yAxis = new THREE.Vector3(0, 1, 0), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), tc = new THREE.Color();
  function instanced(geo, mat, list, withRoof) { if (!list.length) return null; const g = geo.clone(), m = new THREE.InstancedMesh(g, mat, list.length), roof = new Float32Array(list.length * 3);
    list.forEach((b, i) => { m4.compose(p3.set(b.x, b.y, b.z), q4.setFromAxisAngle(yAxis, b.rot), s3.set(b.w, b.h, b.d)); m.setMatrixAt(i, m4); m.setColorAt(i, b.c); const r = withRoof ? b.roof : b.c; roof[i * 3] = r.r; roof[i * 3 + 1] = r.g; roof[i * 3 + 2] = r.b; });
    g.setAttribute('aRoof', new THREE.InstancedBufferAttribute(roof, 3)); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.matrixAutoUpdate = false; root.add(m); return m; }
  function makeChunk(ci, cj) { const key = ci + ',' + cj; if (chunks[key]) return false; const cv = S.cover, X0 = ci * CHUNK, Z0 = cj * CHUNK, px0 = Math.max(0, Math.floor(cv.x(X0))), py0 = Math.max(0, Math.floor(cv.y(Z0))), px1 = Math.min(cv.size, Math.ceil(cv.x(X0 + CHUNK))), py1 = Math.min(cv.size, Math.ceil(cv.y(Z0 + CHUNK)));
    const ch = chunks[key] = { houses: null, blocks: null, trees: null }; if (px1 <= px0 || py1 <= py0) return false;
    const im = cv.ctx.getImageData(px0, py0, px1 - px0, py1 - py0).data, w = px1 - px0, hgt = py1 - py0, at = (x, z, chan) => { const i = Math.floor(cv.x(x)) - px0, j = Math.floor(cv.y(z)) - py0; return i < 0 || j < 0 || i >= w || j >= hgt ? 0 : im[(j * w + i) * 4 + chan]; };
    let any = false; for (let i = 0; i < im.length; i += 4) if (im[i + 1] > 127 || im[i + 2] > 127) { any = true; break; } if (!any) return false;
    const r = B.rand(9000 + ci * 131 + cj * 17), houses = [], blocks = [], trees = [];
    // buildings: rows along a street grid that turns from one neighbourhood to the next
    const NB = 5; for (let bi = 0; bi < CHUNK / NB; bi++) for (let bj = 0; bj < CHUNK / NB; bj++) { const hr = B.rand(77 + (ci * (CHUNK / NB) + bi) * 7919 + (cj * (CHUNK / NB) + bj) * 104729), ang = hr() * Math.PI / 2, ca = Math.cos(ang), sa = Math.sin(ang), ox = X0 + (bi + 0.5) * NB, oz = Z0 + (bj + 0.5) * NB, SP = 0.4 + hr() * 0.12, ROW = SP * (1.25 + hr() * 0.5), thin = 0.12 + hr() * 0.3, half = Math.ceil(NB * 0.75 / SP);
      for (let u = -half; u <= half; u++) for (let v = -half; v <= half; v++) { const lx = u * SP + (r() - 0.5) * 0.06, lz = v * ROW + (r() - 0.5) * 0.08, x = ox + lx * ca - lz * sa, z = oz + lx * sa + lz * ca; if (x < X0 + bi * NB || x >= X0 + (bi + 1) * NB || z < Z0 + bj * NB || z >= Z0 + (bj + 1) * NB) continue;
        const rr = r(), r2 = r(), r3 = r(); if (at(x, z, 2) < 128 || at(x, z, 0) > 100 || rr < thin || taken.has(cellKey(x, z)) || S.fadeAt(x, z) < 0.6) continue; if (siteAt.some(p => Math.abs(p[0] - x) < 0.7 && Math.abs(p[1] - z) < 0.7)) continue;
        const works = worksBox.some(b => x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3]); let core = 0; centres.forEach(c => { core = Math.max(core, 1 - Math.hypot(c.x - x, c.z - z) / c.r); });
        const y = S.surface(x, z) - 0.02; if (works) { if (rr < 0.45) continue; blocks.push({ x, y, z, w: 0.3 + r2 * 0.35, d: 0.3 + r3 * 0.3, h: 0.1 + r2 * 0.08, rot: -ang, c: shed[Math.floor(r3 * shed.length)], roof: shedRoof[Math.floor(r2 * shedRoof.length)] }); }
        else if (core > 0.45 && r2 < core) blocks.push({ x, y, z, w: 0.24 + r3 * 0.12, d: 0.24 + r2 * 0.12, h: 0.16 + core * (0.25 + r3 * 0.55), rot: -ang, c: walls[Math.floor(r3 * walls.length)], roof: shedRoof[Math.floor(r2 * shedRoof.length)] });
        else houses.push({ x, y, z, w: SP * (0.5 + r2 * 0.36), d: 0.19 + r3 * 0.08, h: 0.1 + r2 * 0.06, rot: -ang, c: walls[Math.floor(r3 * walls.length)], roof: roofs[Math.floor(r2 * roofs.length)] }); } }
    // trees: scattered through the woods, thinner at the edges
    const TS = 0.42; for (let x = X0 + TS / 2; x < X0 + CHUNK; x += TS) for (let z = Z0 + TS / 2; z < Z0 + CHUNK; z += TS) { const tx = x + (r() - 0.5) * TS * 0.9, tz = z + (r() - 0.5) * TS * 0.9, rr = r(), r2 = r(); if (at(tx, tz, 1) < 128 || at(tx, tz, 0) > 100 || taken.has(cellKey(tx, tz)) || S.fadeAt(tx, tz) < 0.6) continue;
      const sz = 0.2 + rr * 0.16; trees.push({ x: tx, y: S.surface(tx, tz) - 0.02, z: tz, w: sz, d: sz, h: sz * (1.3 + r2 * 0.9), rot: rr * 6, c: tc.copy(leaf[Math.floor(r2 * leaf.length)]).multiplyScalar(0.92 + rr * 0.16).clone() }); }
    ch.houses = instanced(houseGeo, wallMat, houses, true); ch.blocks = instanced(blockGeo, wallMat, blocks, true); ch.trees = instanced(treeGeo, treeMat, trees, false); made++; return true; }

  // ---- the camera decides what shows
  const smooth = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
  let lastU = -1, lastGame = '', lastX = 1e9, lastZ = 1e9;
  function camera(u, view) { const game = state.game, old = game === 'plague1348', moved = Math.hypot(view.x - lastX, view.z - lastZ) > CHUNK * 0.2;
    if (Math.abs(u - lastU) / u < 0.02 && game === lastGame && !moved && !pending) return; lastU = u; lastGame = game;
    order.concat('border').forEach(k => { const L = lines[k]; if (!L) return; const c = L.c, show = 1 - smooth(u, c[3], c[3] * 1.4), half = Math.max(c[1], c[2] * u * 0.5), on = show > 0.01 && !(old && k !== 'w');
      L.fill.visible = on; L.fill.material.opacity = k === 'a' ? 0.6 + 0.4 * (1 - smooth(u, 1.1, 2.2)) : k === 'border' ? 0.75 : show; L.fill.material.userData.u.uW.value = half;
      if (L.edge) { const e = (1 - smooth(u, 0.22, 0.4)) * 0.9; L.edge.visible = on && e > 0.01; L.edge.material.opacity = e; L.edge.material.userData.u.uW.value = half + Math.max(0.012, 0.9 * u); } });
    S.landUniforms.uFieldAmt.value = 0.45 + 0.55 * (1 - smooth(u, 0.2, 0.6)); S.landUniforms.uTownAmt.value = old ? 0 : 0.85;
    // from far away a town is a few pale blocks; as the real buildings arrive the blocks go
    const near = 1 - smooth(u, 0.085, 0.15), woods = 1 - smooth(u, 0.11, 0.2); { const bk = smooth(u, 0.3, 0.55); if (Math.abs(bk - blockK) > 0.01 || (bk === 0) !== (blockK === 0) || (bk === 1) !== (blockK === 1)) { blockK = bk; scaleBlocks(Math.max(0.0001, (lastTownK || 1) * bk)); } S.towns.visible = !old && bk > 0.01; } grow.uGrowB.value = old ? 0 : near; grow.uGrowT.value = woods; root.visible = near > 0.001 || woods > 0.001; lastX = view.x; lastZ = view.z;
    if (root.visible) { const reach = Math.min(170, view.d * 1.05 + 20), i0 = Math.floor((view.x - reach) / CHUNK), i1 = Math.floor((view.x + reach) / CHUNK), j0 = Math.floor((view.z - reach) / CHUNK), j1 = Math.floor((view.z + reach) / CHUNK), want = [];
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (!chunks[i + ',' + j]) want.push([i, j, Math.hypot((i + 0.5) * CHUNK - view.x, (j + 0.5) * CHUNK - view.z)]);
      want.sort((a, b) => a[2] - b[2]); const t0 = performance.now(); /* a patch or two a frame, and none while the camera is gliding: the flight stays smooth and the buildings rise as it lands */ while (want.length && !(board.gliding && board.gliding()) && performance.now() - t0 < 6) { const w = want.shift(); const t1 = performance.now(); makeChunk(w[0], w[1]); costs.push(performance.now() - t1); } pending = want.length > 0; if (pending) board.invalidate(); } else pending = false; }
  const costs = []; let pending = false, blockK = 1; const scaleBlocks = S.scaleTowns; let lastTownK = 1; S.scaleTowns = k => { lastTownK = k; scaleBlocks(Math.max(0.0001, k * blockK)); }; // things.js sizes the far-away blocks; here they shrink away as you come down
  return { camera, lines, root, costs, state: () => ({ chunks: made, pending, buildings: grow.uGrowB.value, trees: grow.uGrowT.value }) };
};
})();

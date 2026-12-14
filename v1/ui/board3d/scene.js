// The 3D board's scenery: Northern Ireland as a model that fills the screen. The land is the real height grid drawn
// smooth (no terraces, no facets), coloured by height and slope: lowland green, upland heath, rock on the tops. The
// sea runs on past the edge of the screen and fades to a pale haze with distance; land across the border is drawn
// for a few kilometres and fades out, so Northern Ireland does not read as an island. Water, woods and built-up
// areas are painted on the ground from one "cover" picture (their true shapes come from v1/detail.js, drawn by
// detail.js; without it the coast comes from the heights and the loughs from the game's own map), with a hedged
// patchwork of fields that shows as you zoom in. On top: the border as a dashed line and, from far away, each town
// as a small cluster of pale blocks. (Until 6 Dec 2026 this was a raised tile on a paper table; until 14 Dec 2026
// the land was cut into ten flat terraces of facets. Matt dropped both.)
//
// Everything is placed in the 2D map's own units (X.px), so the 3D model and the flat map agree on where things are:
// x runs east, z runs south, y is up. Heights come from v1/terrain.json (v1/tools/make_terrain.js). Scenery only:
// no game figure is read or changed here.
(function () {
'use strict';
const B = window.CatchmentBoard3D = window.CatchmentBoard3D || {};
B.SEA = -0.6; B.EXAGGERATE = 5; // heights in map units; hills are drawn 5 times taller than life so they read on a phone

// a small seeded random number, so the towns look the same on every visit
B.rand = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const boxOf = poly => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; poly.forEach(p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }); return [x0, y0, x1, y1]; };
const distSeg = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l)) : 0; return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t); };

B.buildScene = function (THREE, X, T, C, opt) {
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

  // ---- the grid (v1/tools/make_terrain.js): a height for every cell, and whose land it is. Land across the border is
  // drawn for a few kilometres and fades into the sea's colour.
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), raw = b64(T.heights), nx = T.nx, ny = T.ny, N = nx * ny, box = T.box, kind = new Uint8Array(N);
  { let k = 0; for (let i = 0; i < T.land.length; i += 2) { kind.fill(T.land[i], k, k + T.land[i + 1]); k += T.land[i + 1]; } } // 255 Northern Ireland, 1 land across the border, 0 sea or not drawn
  const x0 = px(box.w, 54.7)[0], xs = (px(box.e, 54.7)[0] - x0) / (nx - 1), z0 = px(-7, box.n)[1], zs = (px(-7, box.s)[1] - z0) / (ny - 1), gx = i => x0 + i * xs, gz = j => z0 + j * zs;
  const metres = new Float32Array(N); for (let k = 0; k < N; k++) { const v = raw[k] / 255; metres[k] = kind[k] ? (T.curve === 'sqrt' ? v * v : v) * T.height_max_m : 0; }
  // a light smoothing, so the one-byte steps in the survey do not show as ripples on flat ground
  { const m2 = new Float32Array(N); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (!kind[k]) continue; let s = metres[k] * 4, n = 4; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => { const ii = i + d[0], jj = j + d[1]; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) return; const q = jj * nx + ii; if (kind[q]) { s += metres[q]; n++; } }); m2[k] = s / n; } metres.set(m2); }
  // how much of the land's own colour and height a cell keeps: 1 in Northern Ireland, falling to 0 over fade_km past the border
  const isBorder = {}; (T.border || []).forEach(i => { isBorder[i] = 1; }); const borderEdges = outline.map((a, i) => [a, outline[(i + 1) % outline.length]]).filter((e, i) => isBorder[i]);
  const SHORE = B.SEA + 0.03, hy = new Float32Array(N), fade = new Float32Array(N), FADE = (T.fade_km || 16) * kmUnit;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (!kind[k]) { hy[k] = SHORE; continue; }
    let f = 1; if (kind[k] !== 255) { let d = 1e9; const x = gx(i), z = gz(j); for (let e = 0; e < borderEdges.length; e++) { const g = borderEdges[e]; if (Math.abs(x - g[0][0]) - Math.abs(g[1][0] - g[0][0]) > d || Math.abs(z - g[0][1]) - Math.abs(g[1][1] - g[0][1]) > d) continue; d = Math.min(d, distSeg(x, z, g[0], g[1])); } f = Math.max(0, 1 - d / FADE); f = f * f * (3 - 2 * f); }
    fade[k] = f; hy[k] = SHORE + (up(metres[k]) - SHORE) * f; } // faded land sinks with its colour
  const cell = (x, z) => { const i = Math.round((x - x0) / xs), j = Math.round((z - z0) / zs); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; };
  const inNI = (x, z) => { const k = cell(x, z); return k >= 0 && kind[k] === 255; }, inLake = (x, z) => lakes.some((l, i) => x >= lakeBox[i][0] && x <= lakeBox[i][2] && z >= lakeBox[i][1] && z <= lakeBox[i][3] && inside(l, x, z));
  const fadeAt = (x, z) => { const k = cell(x, z); return k < 0 ? 0 : fade[k]; };
  // the height of the model at a map point, read off the very triangles that are drawn (so a road laid at this height lies on the ground)
  const surface = (x, z) => { const fi = (x - x0) / xs, fj = (z - z0) / zs, i = Math.floor(fi), j = Math.floor(fj); if (i < 0 || j < 0 || i >= nx - 1 || j >= ny - 1) return SHORE; const a = fi - i, b = fj - j, k = j * nx + i, A = hy[k], Bv = hy[k + 1], Cv = hy[k + nx], D = hy[k + nx + 1];
    return b >= a ? A + (D - Cv) * a + (Cv - A) * b : A + (Bv - A) * a + (D - Bv) * b; };
  const heightAt = (x, z) => Math.max(0, surface(x, z));

  // the sea's colour at a point: water near Northern Ireland, fading to the haze further out (the land across the border fades to this)
  const W = X.view.full.width, Hh = X.view.full.height, far = col(C.haze), cxs = W / 2, czs = Hh / 2, RINGS = [[0, 0], [W * 0.5, 0], [W * 0.72, 0.3], [W * 1.05, 0.72], [W * 1.6, 1], [W * 40, 1]];
  const hazeAt = (x, z) => { const r = Math.hypot((x - cxs) / 1.12, (z - czs) / 0.88); let k = 0; while (k < RINGS.length - 2 && r > RINGS[k + 1][0]) k++; const a = RINGS[k], b = RINGS[k + 1]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (r - a[0]) / (b[0] - a[0]))); };

  // ---- the cover picture: one channel each for water (red), woods (green) and built-up land (blue), laid over the
  // whole grid. The ground's shader cuts each back to a crisp edge, so shapes stay sharp however close the camera
  // comes. This first painting needs nothing but the game's own data: sea where the survey says sea, and the three
  // big loughs from map.json. detail.js paints the true shapes over it when v1/detail.js has loaded.
  const maxTex = (opt && opt.maxTexture) || 4096, big = maxTex >= 4096 && Math.min(screen.width, screen.height) >= 700 && !(navigator.deviceMemory && navigator.deviceMemory < 4), CS = big ? 4096 : 2048; // a phone gets the smaller picture
  const cvs = document.createElement('canvas'); cvs.width = cvs.height = CS; const cx2 = cvs.getContext('2d', { willReadFrequently: true });
  const cover = { canvas: cvs, ctx: cx2, size: CS, x: x => (x - x0) / (xs * (nx - 1)) * CS, y: z => (z - z0) / (zs * (ny - 1)) * CS, unit: xs * (nx - 1) / CS };
  cover.path = rings => { cx2.beginPath(); rings.forEach(r => { for (let i = 0; i < r.length; i++) { const x = cover.x(r[i][0]), y = cover.y(r[i][1]); if (i) cx2.lineTo(x, y); else cx2.moveTo(x, y); } cx2.closePath(); }); };
  cover.clear = () => { cx2.globalCompositeOperation = 'source-over'; cx2.fillStyle = '#000'; cx2.fillRect(0, 0, CS, CS); cx2.globalCompositeOperation = 'lighter'; };
  { cover.clear(); const small = document.createElement('canvas'); small.width = nx; small.height = ny; const sx = small.getContext('2d'), im = sx.createImageData(nx, ny); for (let k = 0; k < N; k++) { im.data[k * 4] = raw[k] ? 0 : 255; im.data[k * 4 + 3] = 255; } sx.putImageData(im, 0, 0);
    cx2.imageSmoothingEnabled = true; cx2.drawImage(small, -0.5 * CS / (nx - 1), -0.5 * CS / (ny - 1), CS * nx / (nx - 1), CS * ny / (ny - 1)); cx2.fillStyle = '#f00'; cover.path(lakes); cx2.fill(); }
  const coverTex = new THREE.CanvasTexture(cvs); coverTex.flipY = false; coverTex.colorSpace = THREE.NoColorSpace; coverTex.anisotropy = (opt && opt.anisotropy) || 4; coverTex.minFilter = THREE.LinearMipmapLinearFilter; coverTex.generateMipmaps = true; cover.texture = coverTex; cover.update = () => { coverTex.needsUpdate = true; };

  // ---- the fields: a patchwork of small hedged fields, as a tile that repeats. It only nudges the land's colour up or
  // down (mid-grey leaves it alone), so from far away it averages out to nothing and the land is plain again.
  const fieldTex = (function () { const S2 = 1024, c = document.createElement('canvas'); c.width = c.height = S2; const g = c.getContext('2d'), r = B.rand(41), rects = [];
    // the tile is cut in two again and again, the long way more often than not, until the pieces are field-sized
    const cut = (x, y, w, h, depth) => { const big = Math.max(w, h); if (big < 30 || (big < 58 && r() < 0.55) || depth > 9) { rects.push([x, y, w, h, r()]); return; } const t = 0.34 + r() * 0.32; if (w > h * (0.8 + r() * 0.5)) { cut(x, y, w * t, h, depth + 1); cut(x + w * t, y, w * (1 - t), h, depth + 1); } else { cut(x, y, w, h * t, depth + 1); cut(x, y + h * t, w, h * (1 - t), depth + 1); } };
    cut(0, 0, S2, S2, 0);
    // most fields are grass in slightly different greens; a few are paler (cut for silage) and a few browner (ploughed). Mid-grey leaves the land's colour alone.
    const shade = t => { let R2, G2, B2; if (t < 0.1) { R2 = 0.59; G2 = 0.58; B2 = 0.46; } else if (t < 0.16) { R2 = 0.56; G2 = 0.51; B2 = 0.44; } else { const v = (t - 0.58) * 0.15; R2 = 0.5 + v * 0.55; G2 = 0.5 + v; B2 = 0.5 + v * 0.35; } return [R2, G2, B2]; };
    let sum = 0, area = 0; rects.forEach(q => { const s3 = shade(q[4]); sum += s3[1] * q[2] * q[3]; area += q[2] * q[3]; }); const hedgeShare = rects.reduce((a, q) => a + (q[2] + q[3]) * 2.2, 0) / area, lift = 0.5 - (sum / area * (1 - hedgeShare) + 0.4 * hedgeShare); // so the tile's average stays mid-grey
    const css2 = v => 'rgb(' + v.map(k => Math.round(Math.max(0, Math.min(1, k + lift)) * 255)).join(',') + ')';
    g.fillStyle = css2([0.3, 0.37, 0.29]); g.fillRect(0, 0, S2, S2); rects.forEach(q => { g.fillStyle = css2(shade(q[4])); g.fillRect(q[0] + 1.1, q[1] + 1.1, q[2] - 2.2, q[3] - 2.2); });
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = (opt && opt.anisotropy) || 4; return t; })();

  // ---- the land: every grid point near land is one corner of the mesh, shared by its neighbours, so light falls
  // smoothly across it. Colour by height and slope; a pale shore at sea level.
  const land = col(C.land), high = col(C.high), shoreC = col(C.shore), waterC = col(C.water), heath = col(C.high).lerp(col('#A39468'), 0.55), rock = col('#ACA79B'), tmp = new THREE.Color(), tmp2 = new THREE.Color(), rnd = B.rand(7);
  const drawn = new Uint8Array(N); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (kind[j * nx + i]) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii < nx && jj < ny) drawn[jj * nx + ii] = 1; }
  const vid = new Int32Array(N).fill(-1); let nv = 0, nq = 0; const quad = (i, j) => { const k = j * nx + i; return drawn[k] && drawn[k + 1] && drawn[k + nx] && drawn[k + nx + 1]; };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) if (quad(i, j)) { nq++; [0, 1, nx, nx + 1].forEach(d => { const k = j * nx + i + d; if (vid[k] < 0) vid[k] = nv++; }); }
  const pos = new Float32Array(nv * 3), cols = new Float32Array(nv * 3), seaCol = new Float32Array(nv * 3), fades = new Float32Array(nv), index = new Uint32Array(nq * 6); let o = 0;
  const smooth = (a, b, v) => Math.max(0, Math.min(1, (v - a) / (b - a)));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, v = vid[k]; if (v < 0) continue; const m = metres[k], x = gx(i), z = gz(j);
    const mAt = (ii, jj) => metres[Math.max(0, Math.min(ny - 1, jj)) * nx + Math.max(0, Math.min(nx - 1, ii))], slope = Math.hypot(mAt(i + 1, j) - mAt(i - 1, j), mAt(i, j + 1) - mAt(i, j - 1)) / (2000 * T.cell_km); // rise over run, as in life
    tmp.copy(land).lerp(high, smooth(60, 260, m)).lerp(heath, smooth(240, 480, m)).lerp(rock, Math.max(smooth(520, 760, m), smooth(0.3, 0.55, slope) * smooth(150, 400, m)));
    if (m < 4) tmp.lerp(shoreC, 0.55 * (1 - m / 4)); tmp.multiplyScalar(1 + (rnd() - 0.5) * 0.025);
    pos[v * 3] = x; pos[v * 3 + 1] = hy[k]; pos[v * 3 + 2] = z; cols[v * 3] = tmp.r; cols[v * 3 + 1] = tmp.g; cols[v * 3 + 2] = tmp.b;
    tmp2.copy(waterC).lerp(far, hazeAt(x, z)); seaCol[v * 3] = tmp2.r; seaCol[v * 3 + 1] = tmp2.g; seaCol[v * 3 + 2] = tmp2.b; fades[v] = kind[k] ? fade[k] : 0; }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) if (quad(i, j)) { const A = vid[j * nx + i], Bv = vid[j * nx + i + 1], Cv = vid[(j + 1) * nx + i], D = vid[(j + 1) * nx + i + 1]; index[o++] = A; index[o++] = Cv; index[o++] = D; index[o++] = A; index[o++] = D; index[o++] = Bv; }
  const landGeo = new THREE.BufferGeometry(); landGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); landGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); landGeo.setAttribute('aSea', new THREE.BufferAttribute(seaCol, 3)); landGeo.setAttribute('aFade', new THREE.BufferAttribute(fades, 1)); landGeo.setIndex(new THREE.BufferAttribute(index, 1)); landGeo.computeVertexNormals();
  // the ground's material: the usual soft lighting, with the cover picture and the fields worked into its colour
  const U = { uCover: { value: coverTex }, uField: { value: fieldTex }, uCovBox: { value: new THREE.Vector4(x0, z0, 1 / (xs * (nx - 1)), 1 / (zs * (ny - 1))) }, uWood: { value: col(C.high).lerp(col('#5F7F58'), 0.7) }, uTown: { value: col(C.town).lerp(col('#D9CFC0'), 0.5) }, uShore: { value: shoreC.clone() },
    uFieldAmt: { value: 1 }, uFieldScale: { value: 1 / (kmUnit * 3.2) }, uTownAmt: { value: 0.85 }, uUp: { value: new THREE.Vector2(up(170), up(330)) } };
  const landMat = new THREE.MeshLambertMaterial({ vertexColors: true }); landMat.extensions = { derivatives: true }; // (an older WebGL needs to be asked for the edge-sharpening maths)
  landMat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSea; attribute float aFade; uniform vec4 uCovBox; varying vec3 vSea; varying float vFade; varying vec2 vCov; varying vec2 vXZ; varying float vH; varying vec3 vUpN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSea = aSea; vFade = aFade; vXZ = position.xz; vCov = (position.xz - uCovBox.xy) * uCovBox.zw; vH = position.y; vUpN = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uCover; uniform sampler2D uField; uniform vec3 uWood; uniform vec3 uTown; uniform vec3 uShore; uniform float uFieldAmt; uniform float uFieldScale; uniform float uTownAmt; uniform vec2 uUp; varying vec3 vSea; varying float vFade; varying vec2 vCov; varying vec2 vXZ; varying float vH; varying vec3 vUpN; float cvWater = 0.0;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec4 cv = texture2D(uCover, vCov); vec3 aa = clamp(fwidth(cv.rgb) * 0.75, 0.03, 0.5);
        float wat = smoothstep(0.5 - aa.r, 0.5 + aa.r, cv.r), wood = smoothstep(0.5 - aa.g, 0.5 + aa.g, cv.g), town = smoothstep(0.5 - aa.b, 0.5 + aa.b, cv.b) * uTownAmt;
        vec3 c = diffuseColor.rgb; float low = 1.0 - smoothstep(uUp.x, uUp.y, vH);
        vec2 fp = mat2(0.891, -0.454, 0.454, 0.891) * vXZ * uFieldScale; fp += 0.012 * sin(fp.yx * 9.0) + 0.004 * sin(fp.yx * 31.0); // the hedges wander a little: no field is quite square
        vec3 f1 = texture2D(uField, fp).rgb - 0.5, f2 = texture2D(uField, mat2(0.6, 0.8, -0.8, 0.6) * vXZ * uFieldScale * 0.13 + 0.37).rgb - 0.5;
        c *= 1.0 + (f1 * 1.15 + f2 * 0.3) * uFieldAmt * low * (1.0 - wood) * (1.0 - town);
        c = mix(c, uWood * (1.0 + f2.g * 0.5), wood * 0.9); c = mix(c, uTown, town);
        c = mix(c, uShore, smoothstep(0.1, 0.42, cv.r) * (1.0 - wat) * 0.75);
        c = mix(vSea, c, vFade); c = mix(c, vSea, wat); diffuseColor.rgb = c; cvWater = wat; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, vUpN, cvWater));'); };
  const landMesh = new THREE.Mesh(landGeo, landMat); landMesh.receiveShadow = true; landMesh.matrixAutoUpdate = false; scene.add(landMesh);
  // ---- the sea has no edge: it runs on past the screen, and its colour fades to a pale haze with distance from
  // Northern Ireland (the page behind is that same haze). Near the land the ground's own water is painted to match it.
  const seaPos = [], seaColr = [], SEG = 48;
  const ringPt = (r, a) => [cxs + Math.cos(a) * r * 1.12, czs + Math.sin(a) * r * 0.88];
  for (let r = 0; r < RINGS.length - 1; r++) for (let s2 = 0; s2 < SEG; s2++) { const a0 = s2 / SEG * Math.PI * 2, a1 = (s2 + 1) / SEG * Math.PI * 2, q = [[RINGS[r], a0], [RINGS[r + 1], a0], [RINGS[r + 1], a1], [RINGS[r], a0], [RINGS[r + 1], a1], [RINGS[r], a1]];
    q.forEach(v => { const p = ringPt(v[0][0], v[1]); seaPos.push(p[0], B.SEA, p[1]); tmp.copy(waterC).lerp(far, v[0][1]); seaColr.push(tmp.r, tmp.g, tmp.b); }); }
  const sea = mesh(seaPos, seaColr, vmat()); scene.background = far.clone();

  // ---- the border: dashes laid on the ground along the outline's border edges (the generator says which they are)
  const dash = [], DW = 0.5, ON = 3.6, GAP = 3; let carry = 0;
  outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length]; if (!isBorder[i]) { carry = 0; return; } const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, nxp = -uz * DW, nzp = ux * DW; let t = -carry;
    while (t < l) { const s = Math.max(0, t), e = Math.min(l, t + ON); if (e > s) { const ax = a[0] + ux * s, az = a[1] + uz * s, bx = a[0] + ux * e, bz = a[1] + uz * e, ya = heightAt(ax, az) + 0.3, yb = heightAt(bx, bz) + 0.3; dash.push(ax - nxp, ya, az - nzp, bx - nxp, yb, bz - nzp, bx + nxp, yb, bz + nzp, ax - nxp, ya, az - nzp, bx + nxp, yb, bz + nzp, ax + nxp, ya, az + nzp); } t += ON + GAP; } carry = (ON + GAP) - (t - l); if (carry >= ON + GAP) carry = 0; });
  const borderMesh = mesh(dash, null, new THREE.MeshBasicMaterial({ color: col(C.border), side: THREE.DoubleSide, transparent: true, opacity: 0.7 }), { receive: false }); // (detail.js draws the border finer, and hides this)

  // ---- the game's roads (patients travel along these)
  const roadPts = map.roads.map(r => { const out = []; r.forEach((p, i) => { const q = px(p[0], p[1]); if (i) { const a = out[out.length - 1], n = Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 6); for (let k = 1; k < n; k++) out.push([a[0] + (q[0] - a[0]) * k / n, a[1] + (q[1] - a[1]) * k / n]); } out.push(q); }); return out; });
  // (the game's own simplified roads are drawn only when the real ones in v1/detail.js are missing)
  if (!window.CatchmentDetail) { const rp = [], RW = 1.15; roadPts.forEach(r => { for (let i = 0; i < r.length - 1; i++) { const a = r[i], b = r[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ox = -(b[1] - a[1]) / l * RW, oz = (b[0] - a[0]) / l * RW, ya = heightAt(a[0], a[1]) + 0.22, yb = heightAt(b[0], b[1]) + 0.22;
    rp.push(a[0] - ox, ya, a[1] - oz, b[0] - ox, yb, b[1] - oz, b[0] + ox, yb, b[1] + oz, a[0] - ox, ya, a[1] - oz, b[0] + ox, yb, b[1] + oz, a[0] + ox, ya, a[1] + oz); } });
  mesh(rp, null, mat(C.road)); }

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
  return { scene, borderMesh, borderEdges, heightAt, surface, fadeAt, inNI, inLake, sun, fill, sea, land: landMesh, landUniforms: U, cover, towns, blocks, scaleTowns, roadPts, kmUnit, outline, lakes, W, Hh, mat, box: boxOf(outline) };
};
})();

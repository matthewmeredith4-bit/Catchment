// Builds v1/detail.js: the real geography the 3D board draws as you zoom in (v1/ui/board3d/detail.js): roads by
// class, railways, rivers, the true shapes of the coast, loughs, woods and built-up areas, and place names by size.
// Run: node v1/tools/make_detail.js [cache folder]     The output is generated: change this script, not detail.js.
//
// Source: OpenStreetMap, by way of the OpenStreetMap Foundation's vector tiles (Shortbread schema, zoom 10) at
// vector.openstreetmap.org. Map data (c) OpenStreetMap contributors, Open Database Licence (ODbL) 1.0:
// https://www.openstreetmap.org/copyright. The credit is shown in the game's Sources and method sheet and in
// v1/vendor/README.md.
//
// Scenery only. No health figure lives here and the engine never reads this file: the game's towns, sites and
// travel times stay in v1/map.json.
//
// Needs two small packages to read the tiles, at build time only (never in the game, never committed):
//   npm install --no-save @mapbox/vector-tile pbf@3
// The tiles are downloaded to a cache folder outside the repo (default: the system temp folder).
//
// The file's format (decoded by v1/ui/board3d/detail.js): every line or ring is a run of whole-number steps on a
// grid of 1/Q.x degrees east and 1/Q.y degrees north from the box's north-west corner, packed as text the way
// Google's "encoded polyline" does it (five bits a character); lines are separated by a space.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), os = require('os'), cp = require('child_process');
let VectorTile, Pbf; try { VectorTile = require('@mapbox/vector-tile').VectorTile; Pbf = require('pbf'); if (Pbf.default) Pbf = Pbf.default; } catch (e) { console.error('First run: npm install --no-save @mapbox/vector-tile pbf@3'); process.exit(1); }
const OUT = path.join(__dirname, '../detail.js'), CACHE = process.argv[2] || path.join(os.tmpdir(), 'catchment-detail-tiles');
const Z = 10, URL = 'https://vector.openstreetmap.org/shortbread_v1/' + Z + '/', AGENT = 'map-scenery-builder/1.0';
const terrain = JSON.parse(fs.readFileSync(path.join(__dirname, '../terrain.json'), 'utf8')), map = JSON.parse(fs.readFileSync(path.join(__dirname, '../map.json'), 'utf8'));
const BOX = terrain.box, Q = { x: 5000, y: 9000 }; // about 13 m a step each way
const KEEP_KM = 12; // how far past Northern Ireland's outline a feature is kept (the board fades the land out there)

const tileX = lon => (lon + 180) / 360 * (1 << Z), tileY = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * (1 << Z);
const lonOf = x => x / (1 << Z) * 360 - 180, latOf = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / (1 << Z)))) * 180 / Math.PI;
function get(x, y) { const file = path.join(CACHE, Z + '-' + x + '-' + y + '.mvt');
  if (!fs.existsSync(file)) cp.execFileSync('curl', ['-sSf', '--compressed', '-A', AGENT, '-o', file, URL + x + '/' + y + '.mvt'], { stdio: 'ignore' });
  let b = fs.readFileSync(file); if (b[0] === 0x1f && b[1] === 0x8b) b = zlib.gunzipSync(b); return new VectorTile(new Pbf(b)); }

// ---- distances are worked in kilometres east and south of the box's corner
const midLat = (BOX.s + BOX.n) / 2, kx = 111.32 * Math.cos(midLat * Math.PI / 180), ky = 110.57, km = p => [(p[0] - BOX.w) * kx, (BOX.n - p[1]) * ky];
const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const distSeg = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l)) : 0; return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t); };
const outline = map.outline.map(km);
// how far outside Northern Ireland a point is (0 inside), on a coarse grid so a hundred thousand points are quick
const GK = 2, gw = Math.ceil((BOX.e - BOX.w) * kx / GK) + 1, gh = Math.ceil((BOX.n - BOX.s) * ky / GK) + 1, away = new Float32Array(gw * gh);
for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const x = i * GK, y = j * GK; let d = 0; if (!inside(outline, x, y)) { d = 1e9; outline.forEach((a, k) => { d = Math.min(d, distSeg(x, y, a, outline[(k + 1) % outline.length])); }); } away[j * gw + i] = d; }
const awayKm = p => { const i = Math.round(p[0] / GK), j = Math.round(p[1] / GK); return i < 0 || j < 0 || i >= gw || j >= gh ? 1e9 : away[j * gw + i]; };
const near = (pts, lim) => pts.some(p => awayKm(p) <= lim);

// Douglas-Peucker, in kilometres
function simplify(pts, tol) { if (pts.length < 3) return pts; const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const stack = [[0, pts.length - 1]];
  while (stack.length) { const [a, b] = stack.pop(); let worst = 0, at = -1; for (let i = a + 1; i < b; i++) { const d = distSeg(pts[i][0], pts[i][1], pts[a], pts[b]); if (d > worst) { worst = d; at = i; } } if (worst > tol) { keep[at] = 1; stack.push([a, at], [at, b]); } }
  return pts.filter((p, i) => keep[i]); }
const area = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return Math.abs(s / 2); };
// a line cut to a tile's own square (tiles carry a margin, which would draw everything near an edge twice)
function clipLine(pts, E) { const out = []; let cur = []; const code = p => (p.x < 0 ? 1 : 0) | (p.x > E ? 2 : 0) | (p.y < 0 ? 4 : 0) | (p.y > E ? 8 : 0);
  for (let i = 0; i < pts.length - 1; i++) { let a = { x: pts[i].x, y: pts[i].y }, b = { x: pts[i + 1].x, y: pts[i + 1].y }, ca = code(a), cb = code(b), ok = false, cutB = false;
    for (let n = 0; n < 8; n++) { if (!(ca | cb)) { ok = true; break; } if (ca & cb) break; const c = ca || cb, p = {};
      if (c & 8) { p.x = a.x + (b.x - a.x) * (E - a.y) / (b.y - a.y); p.y = E; } else if (c & 4) { p.x = a.x + (b.x - a.x) * (0 - a.y) / (b.y - a.y); p.y = 0; } else if (c & 2) { p.y = a.y + (b.y - a.y) * (E - a.x) / (b.x - a.x); p.x = E; } else { p.y = a.y + (b.y - a.y) * (0 - a.x) / (b.x - a.x); p.x = 0; }
      if (c === ca) { a = p; ca = code(a); if (cur.length) { out.push(cur); cur = []; } } else { b = p; cb = code(b); cutB = true; } }
    if (!ok) { if (cur.length) { out.push(cur); cur = []; } continue; }
    if (!cur.length) cur.push(a); cur.push(b); if (cutB) { out.push(cur); cur = []; } }
  if (cur.length) out.push(cur); return out.filter(l => l.length > 1); }

// ---- read the tiles
const ROADS = { motorway: 'm', trunk: 'a', primary: 'a', secondary: 'b', tertiary: 'c', rail: 'r' }, BUILT = { residential: 1, commercial: 1, retail: 1, industrial: 2 };
const lines = { m: [], a: [], b: [], c: [], r: [], w: [] }, polys = { sea: [], water: [], wood: [], town: [], works: [] }, places = {};
fs.mkdirSync(CACHE, { recursive: true });
const x0 = Math.floor(tileX(BOX.w)), x1 = Math.floor(tileX(BOX.e)), y0 = Math.floor(tileY(BOX.n)), y1 = Math.floor(tileY(BOX.s)); let fetched = 0;
for (let tx = x0; tx <= x1; tx++) for (let ty = y0; ty <= y1; ty++) { const t = get(tx, ty); fetched++;
  const each = (name, f) => { const L = t.layers[name]; if (!L) return; for (let i = 0; i < L.length; i++) { const ft = L.feature(i); f(ft, ft.properties, L.extent); } };
  const ll = E => p => [lonOf(tx + p.x / E), latOf(ty + p.y / E)];
  const addLines = (key, ft, E) => ft.loadGeometry().forEach(g => clipLine(g, E).forEach(l => lines[key].push(l.map(ll(E)))));
  const addPoly = (key, ft, E, kind) => { const rings = ft.loadGeometry().map(r => r.map(ll(E))).filter(r => r.length > 3); if (rings.length) polys[key].push({ rings, kind }); };
  each('streets', (ft, p, E) => { const k = ROADS[p.kind]; if (k && !p.tunnel) addLines(k, ft, E); });
  each('water_lines', (ft, p, E) => { if (p.kind === 'river' || p.kind === 'canal') addLines('w', ft, E); });
  each('ocean', (ft, p, E) => addPoly('sea', ft, E));
  each('water_polygons', (ft, p, E) => addPoly('water', ft, E));
  each('land', (ft, p, E) => { if (p.kind === 'forest') addPoly('wood', ft, E); else if (BUILT[p.kind]) addPoly(BUILT[p.kind] === 2 ? 'works' : 'town', ft, E); });
  each('place_labels', (ft, p, E) => { const rank = { state_capital: 0, capital: 0, city: 0, town: 1, village: 2, suburb: 3 }[p.kind]; if (rank == null || !p.name) return; const g = ft.loadGeometry()[0][0]; if (g.x < 0 || g.y < 0 || g.x >= E || g.y >= E) return; const q = ll(E)(g); places[p.name + '|' + q[0].toFixed(2) + '|' + q[1].toFixed(2)] = { n: p.name, r: rank, p: q, pop: +p.population || 0 }; }); }

// ---- lines: join the pieces that tiles and OpenStreetMap's own ways cut apart, thin them, pack them
const qx = lon => Math.round((lon - BOX.w) * Q.x), qy = lat => Math.round((BOX.n - lat) * Q.y);
function join(list) { const key = p => qx(p[0]) + ',' + qy(p[1]), ends = {}, used = new Uint8Array(list.length), out = [];
  list.forEach((l, i) => { [key(l[0]), key(l[l.length - 1])].forEach(k => { (ends[k] = ends[k] || []).push(i); }); });
  const next = (k, self) => { const c = (ends[k] || []).filter(i => !used[i] && i !== self); return (ends[k] || []).length === 2 && c.length === 1 ? c[0] : -1; }; // only where exactly two pieces meet: a junction stays a junction
  list.forEach((l, i) => { if (used[i]) return; used[i] = 1; let line = l.slice();
    for (let side = 0; side < 2; side++) { for (;;) { const k = key(line[line.length - 1]), j = next(k, -1); if (j < 0) break; used[j] = 1; const m = list[j]; line = line.concat(key(m[0]) === k ? m.slice(1) : m.slice(0, -1).reverse()); } line.reverse(); }
    out.push(line); }); return out; }
const pack = pts => { let s = '', px = 0, py = 0; const num = v => { v = v < 0 ? ~(v << 1) : v << 1; while (v >= 32) { s += String.fromCharCode((32 | (v & 31)) + 63); v >>= 5; } s += String.fromCharCode(v + 63); }; pts.forEach(p => { num(p[0] - px); num(p[1] - py); px = p[0]; py = p[1]; }); return s; };
const quant = pts => { const o = []; pts.forEach(p => { const q = [qx(p[0]), qy(p[1])]; if (!o.length || o[o.length - 1][0] !== q[0] || o[o.length - 1][1] !== q[1]) o.push(q); }); return o; };
const TOL = { m: 0.03, a: 0.035, b: 0.05, c: 0.06, r: 0.05, w: 0.05 }, MIN_KM = { m: 0, a: 0.15, b: 0.3, c: 0.4, r: 0.5, w: 0.6 };
const len = l => { let s = 0; for (let i = 1; i < l.length; i++) s += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return s; };
const out = { note: 'Generated by v1/tools/make_detail.js. Map data (c) OpenStreetMap contributors, ODbL 1.0 (openstreetmap.org/copyright), from the OpenStreetMap Foundation\'s Shortbread vector tiles, zoom ' + Z + '. Scenery only: the engine never reads this. Do not edit by hand.', box: BOX, q: Q, lines: {}, shapes: {}, places: [] }, stats = {};
Object.keys(lines).forEach(k => { const kept = join(lines[k].filter(l => near(l.map(km), KEEP_KM))).map(l => ({ l, k: simplify(l.map(km), TOL[k]) })).filter(o => len(o.k) >= MIN_KM[k]);
  const packed = kept.map(o => { const keepSet = new Set(o.k.map(p => p[0] + ',' + p[1])); return quant(o.l.filter(p => keepSet.has(km(p)[0] + ',' + km(p)[1]))); }).filter(l => l.length > 1);
  out.lines[k] = packed.map(pack).join(' '); stats[k] = packed.length + ' lines, ' + Math.round(kept.reduce((a, o) => a + len(o.k), 0)) + ' km'; });

// ---- shapes: thin each ring, drop the specks, pack. A shape is one tile's rings joined by ';' (outsides and holes
// alike: the board fills them even-odd); shapes are separated by a space.
const SHAPE = { sea: { tol: 0.04, min: 0.02, keep: 60 }, water: { tol: 0.04, min: 0.015, keep: KEEP_KM }, wood: { tol: 0.07, min: 0.08, keep: KEEP_KM }, town: { tol: 0.05, min: 0.03, keep: KEEP_KM }, works: { tol: 0.05, min: 0.03, keep: KEEP_KM } };
Object.keys(polys).forEach(k => { const o = SHAPE[k]; let n = 0, sq = 0; const shapes = [];
  polys[k].forEach(f => { // a tile gives one feature with many pieces: each ring is judged on its own (a small hole goes too)
    const kept = f.rings.map(r => ({ r, k: r.map(km) })).filter(g => near(g.k, o.keep) && area(g.k) >= o.min).map(g => { sq += area(g.k) * (k === 'sea' ? 0 : 1); const thin = simplify(g.k, o.tol), set = new Set(thin.map(p => p[0] + ',' + p[1])); return quant(g.r.filter(p => set.has(km(p)[0] + ',' + km(p)[1]))); }).filter(r => r.length > 2);
    if (!kept.length) return; n += kept.length; shapes.push(kept.map(pack).join(';')); });
  out.shapes[k] = shapes.join(' '); stats[k] = n + ' rings, ' + Math.round(sq) + ' sq km'; });

// ---- place names: those in Northern Ireland (the game letters nothing across the border), biggest first
out.places = Object.keys(places).map(k => places[k]).filter(p => awayKm(km(p.p)) <= 0.5).sort((a, b) => a.r - b.r || b.pop - a.pop || (a.n < b.n ? -1 : 1)).map(p => [p.n, p.r, qx(p.p[0]), qy(p.p[1])]);
stats.places = out.places.length + ' (' + [0, 1, 2, 3].map(r => out.places.filter(p => p[1] === r).length).join(' cities, ') + ' suburbs: cities, towns, villages, suburbs)';

fs.writeFileSync(OUT, '// ' + out.note + '\nwindow.CatchmentDetail=' + JSON.stringify(out) + ';\n');
console.log('detail: ' + fetched + ' tiles; ' + Object.keys(stats).map(k => k + ' ' + stats[k]).join('; '));
console.log(Object.keys(out.lines).map(k => k + ' ' + Math.round(out.lines[k].length / 1024) + ' KB').concat(Object.keys(out.shapes).map(k => k + ' ' + Math.round(out.shapes[k].length / 1024) + ' KB')).join(', ') + ' -> ' + path.relative(process.cwd(), OUT) + ' ' + Math.round(fs.statSync(OUT).size / 1024) + ' KB');

// Builds v1/terrain.json: the height of the land on a regular grid, for the 3D board (v1/ui/board3d/).
// Run: node v1/tools/make_terrain.js [cache folder]     The output is generated: change this script, not terrain.json.
//
// Source: the open "Terrain Tiles" set on the AWS Open Data registry (terrarium PNG tiles, zoom 9, about 175 m a
// pixel here), built by Mapzen from open data: for this area SRTM (NASA/USGS, public domain) and EU-DEM
// (produced using Copernicus data and information funded by the European Union). Attribution is in
// v1/vendor/README.md. No health figures live here: this is scenery only, and the game's sites and towns keep the
// positions in v1/map.json.
//
// The tiles are downloaded to a cache folder outside the repo (default: the system temp folder) and only the small
// grid is kept: one byte a cell, 0 = sea level or below, 255 = HEIGHT_MAX metres, on a square-root scale so the
// lowlands (most of Northern Ireland) keep steps of well under a metre and the ground can be drawn smooth.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), https = require('https'), os = require('os');
const OUT = path.join(__dirname, '../terrain.json');
const CACHE = process.argv[2] || path.join(os.tmpdir(), 'catchment-terrain-tiles');
const Z = 9, URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/' + Z + '/';
// The board: all of Northern Ireland with a rim of Donegal, Monaghan, Louth and sea around it.
const BOX = { w: -8.45, e: -5.2, s: 53.92, n: 55.48 }, CELL_KM = 0.5, HEIGHT_MAX = 860; // Slieve Donard is 850 m
// Land beyond the border is drawn only this far from it, fading out (so Northern Ireland does not look like an island,
// and the rest of Ireland is not drawn as a grey slab); an island counts as Northern Ireland's coast within COAST_KM of it.
const FADE_KM = 16, COAST_KM = 4;

const tileX = lon => (lon + 180) / 360 * (1 << Z), tileY = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * (1 << Z);

function get(url, file) {
  return new Promise((ok, no) => {
    if (fs.existsSync(file)) return ok(fs.readFileSync(file));
    // the session may sit behind a proxy: curl honours it, node's https does not, so try curl first
    try { require('child_process').execFileSync('curl', ['-sSf', '-o', file, url], { stdio: 'ignore' }); return ok(fs.readFileSync(file)); } catch (e) { /* fall through */ }
    https.get(url, r => { if (r.statusCode !== 200) return no(new Error(url + ' ' + r.statusCode)); const b = []; r.on('data', d => b.push(d)); r.on('end', () => { const buf = Buffer.concat(b); fs.writeFileSync(file, buf); ok(buf); }); }).on('error', no);
  });
}

// A small PNG reader: 8-bit RGB or RGBA, not interlaced (which is what the tiles are).
function png(buf) {
  let p = 8, w = 0, h = 0, ch = 3; const idat = [];
  while (p < buf.length) { const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); if (data[8] !== 8 || (data[9] !== 2 && data[9] !== 6) || data[12] !== 0) throw new Error('unexpected PNG format'); ch = data[9] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(data);
    p += 12 + len; }
  const raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * ch, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) { const f = raw[y * (stride + 1)], row = y * (stride + 1) + 1, o = y * stride;
    for (let x = 0; x < stride; x++) { const a = x >= ch ? px[o + x - ch] : 0, b = y ? px[o + x - stride] : 0, c = x >= ch && y ? px[o + x - stride - ch] : 0; let v = raw[row + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1; else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[o + x] = v & 255; } }
  return { w, h, ch, px };
}

(async () => {
  fs.mkdirSync(CACHE, { recursive: true });
  const x0 = Math.floor(tileX(BOX.w)), x1 = Math.floor(tileX(BOX.e)), y0 = Math.floor(tileY(BOX.n)), y1 = Math.floor(tileY(BOX.s)), tiles = {};
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) tiles[x + '/' + y] = png(await get(URL + x + '/' + y + '.png', path.join(CACHE, Z + '-' + x + '-' + y + '.png')));
  const metres = (lon, lat) => { const fx = tileX(lon), fy = tileY(lat), t = tiles[Math.floor(fx) + '/' + Math.floor(fy)]; if (!t) return 0;
    const px = Math.min(t.w - 1, Math.floor((fx % 1) * t.w)), py = Math.min(t.h - 1, Math.floor((fy % 1) * t.h)), o = (py * t.w + px) * t.ch;
    return t.px[o] * 256 + t.px[o + 1] + t.px[o + 2] / 256 - 32768; };
  const midLat = (BOX.s + BOX.n) / 2, kmW = (BOX.e - BOX.w) * 111.32 * Math.cos(midLat * Math.PI / 180), kmH = (BOX.n - BOX.s) * 110.57;
  const nx = Math.round(kmW / CELL_KM) + 1, ny = Math.round(kmH / CELL_KM) + 1, h = Buffer.alloc(nx * ny);
  let top = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    // the mean of a 3 x 3 patch inside the cell, so one noisy pixel does not make a spike
    let sum = 0, sea = 0, peak = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const m = metres(BOX.w + (i + a / 3) / (nx - 1) * (BOX.e - BOX.w), BOX.n - (j + b / 3) / (ny - 1) * (BOX.n - BOX.s)); if (m <= 0) sea++; sum += Math.max(0, m); peak = Math.max(peak, m); }
    const m = sea >= 5 ? 0 : Math.max(1, (sum / 9 + peak) / 2); top = Math.max(top, m); // half way between the patch's mean and its highest point, so summits keep their height
    h[j * nx + i] = m <= 0 ? 0 : Math.max(1, Math.min(255, Math.round(Math.sqrt(m / HEIGHT_MAX) * 255)));
  }

  // ---- which land is whose (6 Dec 2026). The coastline now comes from the heights themselves (far more detail than the
  // game's simplified outline in map.json, which still decides what is Northern Ireland and where the border runs).
  //   land[cell]: 255 = Northern Ireland; 1 to 254 = land across the border, fading with distance from it; 0 = not drawn
  //   (sea, and land further than FADE_KM from the border, such as Scotland). Since 14 Dec 2026 the loughs keep their
  //   real height (a flat sheet in the survey): the board paints water on them from v1/detail.js (make_detail.js).
  const map = JSON.parse(fs.readFileSync(path.join(__dirname, '../map.json'), 'utf8')), geo = JSON.parse(fs.readFileSync(path.join(__dirname, '../geo.json'), 'utf8'));
  const kx = 111.32 * Math.cos(midLat * Math.PI / 180), ky = 110.57, km = p => [(p[0] - BOX.w) * kx, (BOX.n - p[1]) * ky]; // lon/lat to km east and south of the box's corner
  const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const distSeg = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l)) : 0; return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t); };
  const outline = map.outline.map(km), rathlin = (geo.rathlin || []).map(km);
  const cx = i => i * kmW / (nx - 1), cy = j => j * kmH / (ny - 1), isLand = (x, y) => { const i = Math.round(x / kmW * (nx - 1)), j = Math.round(y / kmH * (ny - 1)); return i >= 0 && j >= 0 && i < nx && j < ny && h[j * nx + i] > 0; };
  // an edge of the outline is border (not coast) when the ground beyond it is land all the way out for 12 km (a lough's far shore does not count)
  const edges = outline.map((a, i) => { const b = outline[(i + 1) % outline.length], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let ux = (b[1] - a[1]) / l, uy = -(b[0] - a[0]) / l; if (inside(outline, mx + ux * 0.6, my + uy * 0.6)) { ux = -ux; uy = -uy; }
    return { a, b, border: [2, 3.5, 5, 6.5, 8, 10, 12].every(k => isLand(mx + ux * k, my + uy * k)) }; });
  for (let k = 0; k < 2; k++) edges.forEach((e, i) => { const p = edges[(i + edges.length - 1) % edges.length].border, n = edges[(i + 1) % edges.length].border; if (p === n) e.border = p; }); // a lone edge takes its neighbours' kind
  const borderEdges = edges.filter(e => e.border), land = Buffer.alloc(nx * ny), ni = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = cx(i), y = cy(j); if (h[k] > 0 && inside(outline, x, y)) ni[k] = 1; }
  // Northern Ireland's own coast beyond the simplified outline (headlands, the Ards, Magilligan): land joined to it, nearest a coast edge and within COAST_KM
  const nearest = (x, y) => { let best = 1e9, e = null; edges.forEach(g => { const d = distSeg(x, y, g.a, g.b); if (d < best) { best = d; e = g; } }); return { d: best, border: e.border }; };
  const queue = []; for (let k = 0; k < nx * ny; k++) if (ni[k]) queue.push(k);
  while (queue.length) { const k = queue.pop(), i = k % nx, j = (k - i) / nx; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => { const ii = i + d[0], jj = j + d[1]; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) return; const n = jj * nx + ii; if (ni[n] || !h[n]) return; const e = nearest(cx(ii), cy(jj)); if (!e.border && e.d <= COAST_KM) { ni[n] = 1; queue.push(n); } }); }
  if (rathlin.length) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (h[k] && !ni[k] && rathlin.some(p => Math.hypot(p[0] - cx(i), p[1] - cy(j)) < 2.6) ) ni[k] = 1; }
  let across = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (!h[k]) continue; if (ni[k]) { land[k] = 255; continue; }
    let d = 1e9; borderEdges.forEach(g => { d = Math.min(d, distSeg(cx(i), cy(j), g.a, g.b)); }); const f = 1 - d / FADE_KM; if (f > 0) { land[k] = 1; across++; } }
  const rle = b => { const o = []; for (let i = 0; i < b.length;) { let n = 1; while (i + n < b.length && b[i + n] === b[i]) n++; o.push(b[i], n); i += n; } return o; };
  const borderIdx = edges.map((e, i) => e.border ? i : -1).filter(i => i >= 0);
  const out = { note: 'Generated by v1/tools/make_terrain.js from open elevation tiles (SRTM and EU-DEM by way of Mapzen Terrain Tiles on AWS Open Data). Scenery only. Do not edit by hand.',
    box: BOX, nx, ny, cell_km: CELL_KM, height_max_m: HEIGHT_MAX, fade_km: FADE_KM, rows: 'north to south, west to east; one byte a cell. heights: 0 = sea, else 255 x sqrt(metres / height_max_m). land (as value, run length pairs): 255 = Northern Ireland, 1 = land across the border and within fade_km of it (the board works the fade out from the border edges), 0 = not drawn. border: the edges of map.json\'s outline that are land border, by index of their first point',
    border: borderIdx, curve: 'sqrt', heights: h.toString('base64'), land: rle(land) };
  fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
  console.log('terrain: ' + nx + ' x ' + ny + ' cells, ' + ni.reduce((a, b) => a + b, 0) + ' of Northern Ireland, ' + across + ' across the border, ' + borderIdx.length + ' border edges, highest ' + Math.round(top) + ' m, ' + Math.round(fs.statSync(OUT).size / 1024) + ' KB -> ' + path.relative(process.cwd(), OUT));
})().catch(e => { console.error(e.message); process.exit(1); });

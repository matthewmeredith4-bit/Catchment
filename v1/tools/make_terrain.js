// Builds v1/terrain.json: the height of the land on a regular grid, for the 3D board (v1/ui/board3d/).
// Run: node v1/tools/make_terrain.js [cache folder]     The output is generated: change this script, not terrain.json.
//
// Source: the open "Terrain Tiles" set on the AWS Open Data registry (terrarium PNG tiles, zoom 8, about 350 m a
// pixel here), built by Mapzen from open data: for this area SRTM (NASA/USGS, public domain) and EU-DEM
// (produced using Copernicus data and information funded by the European Union). Attribution is in
// v1/vendor/README.md. No health figures live here: this is scenery only, and the game's sites and towns keep the
// positions in v1/map.json.
//
// The tiles are downloaded to a cache folder outside the repo (default: the system temp folder) and only the small
// grid is kept: one byte a cell, 0 = sea level or below, 255 = HEIGHT_MAX metres.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), https = require('https'), os = require('os');
const OUT = path.join(__dirname, '../terrain.json');
const CACHE = process.argv[2] || path.join(os.tmpdir(), 'catchment-terrain-tiles');
const Z = 8, URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/' + Z + '/';
// The board: all of Northern Ireland with a rim of Donegal, Monaghan, Louth and sea around it.
const BOX = { w: -8.45, e: -5.2, s: 53.92, n: 55.48 }, CELL_KM = 1, HEIGHT_MAX = 860; // Slieve Donard is 850 m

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
    let sum = 0, sea = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const m = metres(BOX.w + (i + a / 3) / (nx - 1) * (BOX.e - BOX.w), BOX.n - (j + b / 3) / (ny - 1) * (BOX.n - BOX.s)); if (m <= 0) sea++; sum += Math.max(0, m); }
    const m = sea >= 5 ? 0 : Math.max(1, sum / 9); top = Math.max(top, m);
    h[j * nx + i] = m <= 0 ? 0 : Math.max(1, Math.min(255, Math.round(m / HEIGHT_MAX * 255)));
  }
  const out = { note: 'Generated by v1/tools/make_terrain.js from open elevation tiles (SRTM and EU-DEM by way of Mapzen Terrain Tiles on AWS Open Data). Scenery only. Do not edit by hand.',
    box: BOX, nx, ny, cell_km: CELL_KM, height_max_m: HEIGHT_MAX, rows: 'north to south, west to east; one byte a cell, 0 = sea', heights: h.toString('base64') };
  fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
  console.log('terrain: ' + nx + ' x ' + ny + ' cells, highest ' + Math.round(top) + ' m, ' + Math.round(fs.statSync(OUT).size / 1024) + ' KB -> ' + path.relative(process.cwd(), OUT));
})().catch(e => { console.error(e.message); process.exit(1); });

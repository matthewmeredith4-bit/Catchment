// Builds v1/map.json (zones, allowed sites, outline) from the geometry pack in v1/geo.json.
// Run: node v1/tools/make_map.js     The output is generated: change this script or v1/geo.json, not map.json.
// No health figures live here. Zone populations come from the geometry pack (NISRA settlements and the rural
// remainder of each council area); age mix and growth are read from the bank by the engine at run time.
'use strict';
const fs = require('fs'), path = require('path');
const geo = JSON.parse(fs.readFileSync(path.join(__dirname, '../geo.json'), 'utf8'));
// Layout choices for the map (not health figures): how far a rural point may be from a town and still belong to
// that town's zone, how many sites are allowed, and how far apart two allowed sites must be.
const JOIN_KM = 12, SITE_COUNT = 28, SITE_GAP_KM = 7;
// The map's roads are simplified (the A8 to Larne and the A37 to Limavady are missing), so no site is treated as
// more than this far from a main road.
const ROAD_CAP_KM = 5;
const km = (a, b) => { const x = (a[0] - b[0]) * 111.32 * Math.cos((a[1] + b[1]) / 2 * Math.PI / 180), y = (a[1] - b[1]) * 110.57; return Math.hypot(x, y); };
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const short = n => n.replace(/ Urban Area.*| City$|^Metropolitan /g, '').replace('Craigavon', 'Craigavon').trim();

// 1. Zones: one per settlement, plus one "rural" zone per council area for points far from any town.
// Belfast is far bigger than any other settlement and has three allowed sites inside it, so it is split into four
// equal quarters set SPLIT_KM from the centre (a map layout choice: the geometry pack has no finer breakdown).
const SPLIT_KM = 2.5, zones = [];
// the city is named as the hospital site is: Derry/Londonderry (16 Dec 2026, before going public)
const shown = n => n === 'Derry' ? 'Derry/Londonderry' : n;
geo.settle.forEach(s => { if (s[0] !== 'Belfast City') { zones.push({ id: slug(short(s[0])), name: shown(short(s[0])), lgd: s[1], pts: [[s[3], s[4], s[2]]], town: [s[3], s[4]] }); return; }
  [['North', 0, 1], ['East', 1, 0], ['South', 0, -1], ['West', -1, 0]].forEach(q => { const lon = +(s[3] + q[1] * SPLIT_KM / (111.32 * Math.cos(s[4] * Math.PI / 180))).toFixed(3), lat = +(s[4] + q[2] * SPLIT_KM / 110.57).toFixed(3);
    zones.push({ id: 'belfast_' + q[0].toLowerCase(), name: 'Belfast ' + q[0], lgd: s[1], pts: [[lon, lat, s[2] / 4]], town: [lon, lat] }); }); });
const far = {};
geo.rural.forEach(r => {
  const p = [r[1], r[2]]; let best = null, bd = 1e9;
  zones.forEach(z => { const d = km(p, z.town); if (d < bd) { bd = d; best = z; } });
  if (bd <= JOIN_KM) best.pts.push([r[1], r[2], r[3]]);
  else (far[r[0]] = far[r[0]] || []).push([r[1], r[2], r[3]]);
});
const lgdName = {}; geo.lgd.forEach(l => { lgdName[l[0]] = l[1]; });
Object.keys(far).sort().forEach(l => zones.push({ id: 'rural_' + slug(lgdName[l]), name: 'Rural ' + lgdName[l], lgd: l, pts: far[l], town: null }));
const out = zones.map(z => {
  const pop = z.pts.reduce((a, p) => a + p[2], 0);
  const lon = z.pts.reduce((a, p) => a + p[0] * p[2], 0) / pop, lat = z.pts.reduce((a, p) => a + p[1] * p[2], 0) / pop;
  const spread = z.pts.reduce((a, p) => a + km([lon, lat], p) * p[2], 0) / pop; // mean distance from the centre, km
  return { id: z.id, name: z.name, lgd: z.lgd, lon: +lon.toFixed(3), lat: +lat.toFixed(3), pop: Math.round(pop), spread_km: +Math.max(spread, 1).toFixed(1) };
});

// 2. Allowed hospital sites: every town that has a hospital site today, then the largest other towns,
// kept apart so the list covers the map. Sites are named after places, not after real hospitals.
const sites = [];
const add = (name, lon, lat, today) => { if (sites.length < SITE_COUNT && !sites.some(s => km([s.lon, s.lat], [lon, lat]) < (today ? 1.5 : SITE_GAP_KM))) sites.push({ id: slug(name), name, lon, lat, today: !!today }); };
const belfast = { rvh: 'Belfast West', bch: 'Belfast South', mater: 'Belfast North', mph: 'Belfast South-West' };
geo.sites.forEach(s => add(belfast[s[0]] || s[2].replace(/ \(.*/, ''), s[4], s[5], true));
geo.settle.slice().sort((a, b) => b[2] - a[2]).forEach(s => add(short(s[0]), s[3], s[4], false));
// road access: straight-line km from the site to the nearest main road on the map
const segDist = (p, a, b) => { const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1))); return km(p, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); };
sites.forEach(s => { let d = 1e9; geo.roads.forEach(r => { for (let i = 1; i < r.pts.length; i++) d = Math.min(d, segDist([s.lon, s.lat], r.pts[i - 1], r.pts[i])); });
  s.road_km = +Math.min(d, ROAD_CAP_KM).toFixed(1); let zb = null, zd = 1e9; out.forEach(z => { const dd = km([z.lon, z.lat], [s.lon, s.lat]); if (dd < zd) { zd = dd; zb = z; } }); s.zone = zb.id;
  // sites inside split-up Belfast: its quarters are a layout choice, so hospitals there share the city's patients by pull, not by which quarter is nearest
  if (/^belfast_(north|east|south|west)$/.test(s.zone)) s.city = 'belfast'; });

// Health and social care trust of each zone: by council area, with the towns of the three council areas that are split
// between trusts set by hand (real geography: the five HSC trust areas). A hospital belongs to the trust its site is in.
const TRUST_BY_LGD = { 'Belfast': 'belfast', 'Antrim and Newtownabbey': 'northern', 'Mid and East Antrim': 'northern', 'Causeway Coast and Glens': 'northern', 'Mid Ulster': 'northern',
  'Ards and North Down': 'south_eastern', 'Lisburn and Castlereagh': 'south_eastern', 'Newry, Mourne and Down': 'southern', 'Armagh City, Banbridge and Craigavon': 'southern',
  'Derry City and Strabane': 'western', 'Fermanagh and Omagh': 'western' };
const TRUST_BY_ZONE = { limavady: 'western', dungiven: 'western', dungannon: 'southern', coalisland: 'southern', downpatrick: 'south_eastern', newcastle: 'south_eastern', ballynahinch: 'south_eastern', saintfield: 'south_eastern' };
out.forEach(z => { z.trust = TRUST_BY_ZONE[z.id] || TRUST_BY_LGD[lgdName[z.lgd]]; if (!z.trust) throw new Error('no trust for zone ' + z.id); });
sites.forEach(s => { s.trust = out.find(z => z.id === s.zone).trust; });
const map = { note: 'Generated by v1/tools/make_map.js from v1/geo.json. Do not edit by hand.', lgd: geo.lgd.map(l => ({ id: l[0], name: l[1], slug: slug(l[1]) })),
  zones: out, sites, outline: geo.outline, lakes: [geo.lough_neagh, geo.lower_lough_erne, geo.upper_lough_erne], roads: geo.roads.map(r => r.pts) };
fs.writeFileSync(path.join(__dirname, '../map.json'), JSON.stringify(map));
console.log('zones', out.length, 'population', out.reduce((a, z) => a + z.pop, 0), 'sites', sites.length);
console.log(sites.map(s => s.name + (s.today ? '*' : '') + ' ' + s.road_km).join(', '));
console.log('largest spread', out.slice().sort((a, b) => b.spread_km - a.spread_km).slice(0, 5).map(z => z.name + ' ' + z.spread_km + 'km ' + z.pop).join('; '));

// Catchment v2 interface: draws the map and handles play. The model (model.js) holds the rules; this file holds no model numbers.
(function () {
'use strict';
const CM = window.CatchmentModel, EMBED = window.CATCHMENT_EMBED, DATA = EMBED.geo;
const $ = s => document.querySelector(s);
// ---------- theme: every colour lives here, so further themes can be added beside "os" ----------
const THEMES = {
  os: { name: 'Ordnance Survey paper map', sea: '#D3E3EA', paper: '#F5F0DE', other: '#EBE6D6', green: '#DCE4C3', lough: '#C9DDE8', coast: '#2F3D46', grid: 'rgba(59,108,138,.13)', road: '#B8733F', roadCase: '#F9F4E4',
    ink: '#22292E', ink2: '#566068', ink3: '#8A9197', card: '#FCFAF0', line: '#D9D1B9', brick: '#B03A2A', water: '#3B6C8A',
    // one colour per patient type (each also has its own shape, so colour is never the only cue); amber and brick red are kept for pressure
    dEd: '#2B6298', dStroke: '#7B4B9E', dHeart: '#17847A', dTrauma: '#B0457A', dPlanned: '#8A6A2A', dCovid: '#22292E', ok: '#3A7D44', amber: '#D08A1C' }
};
const T = THEMES.os;
['sea', 'paper', 'green', 'road', 'ink', 'ink2', 'ink3', 'card', 'line', 'brick', 'water', 'ok', 'amber'].forEach(k => document.documentElement.style.setProperty('--' + k, T[k]));

const fmt = n => Math.round(n).toLocaleString('en-GB');
const pct = (v, d) => (v * 100).toFixed(d || 0) + '%';
const money = m => (m < 0 ? '−' : '') + '£' + (Math.abs(m) >= 1000 ? (Math.abs(m) / 1000).toFixed(2) + 'bn' : Math.abs(m) >= 10 ? Math.round(Math.abs(m)) + 'm' : Math.abs(m).toFixed(1) + 'm');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n = (key, text, cls) => '<button class="n ' + (cls || '') + '" data-f="' + esc(key) + '">' + text + '</button>';
// Patient types. Each has a shape and a colour used for its patients, its department on a hospital and its place in the top strip.
// val: share treated in time this week (from the model); yk: the same, averaged over a year; unit: the department a hospital needs.
const DEPTS = [
  { k: 'ed', name: 'Emergency', many: 'emergency patients', shape: 'circle', col: 'dEd', yk: 'ed', val: R => R.ed, needs: 'an emergency hospital with a free bed' },
  { k: 'stroke', name: 'Stroke', many: 'strokes', shape: 'tri', col: 'dStroke', yk: 'st', val: R => R.strokeIn, unit: 'stroke', needs: 'a stroke unit within {stroke_max}' },
  { k: 'heart', name: 'Heart attack', many: 'heart attacks', shape: 'sq', col: 'dHeart', yk: 'he', val: R => R.heartIn, unit: 'heart', needs: 'a busy enough heart attack centre within {stemi_max}' },
  { k: 'trauma', name: 'Major trauma', many: 'severe injuries', shape: 'dia', col: 'dTrauma', yk: 'trIn', val: R => R.traumaIn, unit: 'trauma', needs: 'a major trauma centre seeing at least {mtc_minvol} a year' },
  { k: 'planned', name: 'Planned', many: 'planned patients', shape: 'bar', col: 'dPlanned', yk: 'planned', val: R => R.planned, tier: 2, needs: 'enough theatre time, protected in planned care hubs' }];
const DEPT = {}; DEPTS.forEach(d => { DEPT[d.k] = d; });
const UNITK = { stroke: 1, heart: 2, trauma: 3 }; // position in the bank's specialist rows (cost_spec, specMin)
// One drawing routine for every shape, on canvas or as SVG
function shapePath(ctx, shape, X, Y, r) { ctx.beginPath();
  if (shape === 'circle') ctx.arc(X, Y, r, 0, 7);
  else if (shape === 'tri') { ctx.moveTo(X, Y - r * 1.15); ctx.lineTo(X + r * 1.1, Y + r * .8); ctx.lineTo(X - r * 1.1, Y + r * .8); ctx.closePath(); }
  else if (shape === 'sq') ctx.rect(X - r * .88, Y - r * .88, r * 1.76, r * 1.76);
  else if (shape === 'dia') { ctx.moveTo(X, Y - r * 1.2); ctx.lineTo(X + r * 1.05, Y); ctx.lineTo(X, Y + r * 1.2); ctx.lineTo(X - r * 1.05, Y); ctx.closePath(); }
  else if (shape === 'bar') ctx.rect(X - r * 1.25, Y - r * .55, r * 2.5, r * 1.1); }
function shapeSVG(shape, col, sz) { const c = 10, r = 6.2, a = 'fill="' + col + '"';
  const b = shape === 'circle' ? '<circle cx="10" cy="10" r="' + r + '" ' + a + '/>' : shape === 'tri' ? '<path d="M10 2.9L16.8 15H3.2z" ' + a + '/>' : shape === 'sq' ? '<rect x="4.5" y="4.5" width="11" height="11" ' + a + '/>' : shape === 'dia' ? '<path d="M10 2.6L16.5 10 10 17.4 3.5 10z" ' + a + '/>' : '<rect x="2.5" y="6.6" width="15" height="6.8" ' + a + '/>';
  return '<svg viewBox="0 0 20 20" width="' + (sz || 16) + '" height="' + (sz || 16) + '" aria-hidden="true">' + b + '</svg>'; }
const dSVG = (k, sz) => shapeSVG(DEPT[k].shape, T[DEPT[k].col], sz);
const MONTHS = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];

let FIG, RULES, M, P, W, SOURCE = '';
const G = { tier: 1, run: null, tool: null, sel: null, playing: false, speed: 1, tut: null, drag: null, parts: [], hintT: 0, reveal: {}, focus: null };
const cam = { z: 1, zf: 1, cx: 0, cy: 0, w: 0, h: 0, dpr: 1 };

// ---------- data bank loading: bank/*.csv at runtime, embedded snapshot as the fallback ----------
// The master bank (bank/figures.csv and bank/rules.csv) is read when the page opens, so editing a cell on
// GitHub changes the game. src/figmap.js says which bank rows each game number comes from.
const CB = window.CatchmentBank;
function fromBank(figs, rules, source, notes) {
  const r = CB.resolve(figs, rules);
  if (r.missing.length) throw new Error('bank/figures.csv has no row ' + r.missing.map(x => '"' + x + '"').join(', '));
  return { figs: r.figs, rules: r.rules, source, notes, bankRows: Object.keys(figs).length };
}
async function loadBank() {
  const notes = [];
  if (location.protocol !== 'file:') {
    for (const base of ['bank/', '../bank/']) {
      try { const [a, b] = await Promise.all(['figures.csv', 'rules.csv'].map(f => fetch(base + f, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })));
        const out = fromBank(CM.parseCSV(a), CM.parseCSV(b), 'the master data bank (bank/figures.csv and bank/rules.csv), read when the page opened', notes);
        if (CM.bankFits(out.figs, out.rules)) return out;
        notes.push(base + ' was read but is missing figures this build needs, so it was not used');
      } catch (e) { notes.push(base + ' could not be read (' + e.message + ')'); }
    }
  }
  return fromBank(EMBED.figs, EMBED.rules, 'the copy of the master data bank built into this page on ' + EMBED.built, notes);
}

// ---------- geometry ----------
let GEO, LABELS;
const chaikin = (pts, it) => { for (let k = 0; k < it; k++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(pts[pts.length - 1]); pts = o; } return pts; };
function buildGeo() {
  const km = p => [W.px(p[0]), W.py(p[1])];
  const pathOf = (pts, close) => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (close) p.closePath(); return p; };
  const out = DATA.outline.map(km), rath = DATA.rathlin.map(km);
  // The Republic's coast is sketched by hand for context only (decorative)
  let roi = DATA.outline.slice(0, 103).concat([[-6.13, 54.03], [-6.1, 53.99], [-6.2, 53.965], [-6.35, 53.98], [-6.38, 53.9], [-6.25, 53.8], [-6.22, 53.7], [-6.1, 53.56], [-6.13, 53.4], [-6.05, 53.3], [-6.1, 52.6], [-9.3, 52.6], [-9.3, 54.2], [-9.1, 54.27], [-8.95, 54.28], [-8.6, 54.27], [-8.47, 54.28], [-8.6, 54.33], [-8.5, 54.47], [-8.28, 54.48], [-8.19, 54.5], [-8.12, 54.63], [-8.3, 54.61], [-8.45, 54.63], [-8.68, 54.62], [-8.78, 54.69], [-8.55, 54.78], [-8.42, 54.85], [-8.45, 54.95], [-8.32, 55.05], [-8.28, 55.16], [-8.1, 55.16], [-7.98, 55.22], [-7.82, 55.18], [-7.7, 55.26], [-7.62, 55.28], [-7.63, 55.15], [-7.55, 55.05], [-7.62, 54.96], [-7.5, 55.03], [-7.47, 55.13], [-7.52, 55.28], [-7.4, 55.3], [-7.37, 55.38], [-7.25, 55.36], [-7.16, 55.29], [-6.93, 55.245], [-7.04, 55.19], [-7.19, 55.12]]).map(km);
  roi = roi.slice(0, 103).concat(chaikin(roi.slice(102).concat([roi[0]]), 2).slice(1, -1));
  const xs = out.map(p => p[0]), ys = out.map(p => p[1]);
  // upland tints, placed by eye (decorative): Sperrins, Antrim plateau, Mournes, west Fermanagh
  const hills = [[-7.0, 54.8, 30, 9, -.15], [-6.12, 55.0, 11, 21, .15], [-6.05, 54.17, 11, 8, 0], [-7.85, 54.33, 9, 7, .3], [-6.55, 54.2, 8, 6, 0]].map(h => ({ x: W.px(h[0]), y: W.py(h[1]), rx: h[2], ry: h[3], rot: h[4] }));
  GEO = { out, outP: pathOf(out, true), rathP: pathOf(rath, true), rath, roiP: pathOf(roi, true), borderP: pathOf(out.slice(0, 103)), lakes: ['lough_neagh', 'lower_lough_erne', 'upper_lough_erne'].map(k => DATA[k].map(km)),
    roads: DATA.roads.map(r => pathOf(chaikin(r.pts.map(km), 2))), hills, b: { x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys) } };
  GEO.lakeP = GEO.lakes.map(l => pathOf(l, true));
  const NAMES = { 'Belfast City': 'Belfast', 'Derry City': 'Derry/Londonderry', 'Craigavon Urban Area including Aghacommon': 'Craigavon', 'Omagh Town': 'Omagh' };
  const SHOW = ['Belfast', 'Derry/Londonderry', 'Enniskillen', 'Omagh', 'Newry', 'Coleraine', 'Ballymena', 'Craigavon', 'Armagh', 'Downpatrick'];
  W.pts.forEach(p => { if (p.name) { p.label = NAMES[p.name] || p.name; p.show = SHOW.indexOf(p.label) >= 0; } });
  let c = 0; W.cum = W.pts.map(p => (c += p.pop25)); W.popAll = c;
  W.sites = W.pts.filter(p => p.town); // services go in towns (the 60 largest settlements, 2021 Census)
}
const inPoly = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const onLand = (x, y) => (inPoly(GEO.out, x, y) || inPoly(GEO.rath, x, y)) && !GEO.lakes.some(l => inPoly(l, x, y));
const kmFor = min => { const a = (min - P.travel_base) / 60 * P.travel_v1; return a <= 30 ? Math.max(0, a) : 30 + ((min - P.travel_base) / 60 - 30 / P.travel_v1) * P.travel_v2; };
const sx = x => cam.w / 2 + (x - cam.cx) * cam.z, sy = y => cam.mid - (y - cam.cy) * cam.z;
const wx = X => cam.cx + (X - cam.w / 2) / cam.z, wy = Y => cam.cy - (Y - cam.mid) / cam.z;
function fit() { const c = $('#c'), r = c.getBoundingClientRect(); cam.dpr = Math.min(2, window.devicePixelRatio || 1); cam.w = r.width; cam.h = r.height; c.width = Math.round(r.width * cam.dpr); c.height = Math.round(r.height * cam.dpr);
  const top = $('#bar').offsetHeight + ($('#depts').offsetHeight || 0), bot = $('#tray').offsetHeight; document.documentElement.style.setProperty('--tray', bot + 'px');
  const b = GEO.b, aw = cam.w - 24, ah = cam.h - top - bot - 28; cam.z0 = Math.min(aw / (b.x1 - b.x0), ah / (b.y1 - b.y0)); cam.z = cam.z0 * cam.zf; cam.mid = top + (cam.h - top - bot) / 2;
  // K12: on a tall screen (a phone held upright) the map is limited by width, leaving empty sea above and below. Sit it just under the strip
  // instead, so the free space is all at the bottom, where the hospital card and hints open without covering the map.
  const mapH = (b.y1 - b.y0) * cam.z0, spare = ah - mapH; if (spare > 60) cam.mid = top + 14 + mapH / 2;
  document.documentElement.style.setProperty('--mapfree', Math.max(0, cam.h - bot - (cam.mid + mapH / 2) - 20) + 'px');
  if (cam.zf === 1) { cam.cx = (b.x0 + b.x1) / 2; cam.cy = (b.y0 + b.y1) / 2; } clampCam(); }
function clampCam() { const b = GEO.b; cam.cx = Math.max(b.x0, Math.min(b.x1, cam.cx)); cam.cy = Math.max(b.y0, Math.min(b.y1, cam.cy)); }
function zoomAt(X, Y, f) { const x = wx(X), y = wy(Y); cam.zf = Math.max(1, Math.min(5, cam.zf * f)); cam.z = cam.z0 * cam.zf; cam.cx = x - (X - cam.w / 2) / cam.z; cam.cy = y + (Y - cam.mid) / cam.z;
  if (cam.zf === 1) { const b = GEO.b; cam.cx = (b.x0 + b.x1) / 2; cam.cy = (b.y0 + b.y1) / 2; } clampCam(); }

// ---------- services ----------
const UNITNAME = { stroke: 'stroke unit', heart: 'heart attack centre', trauma: 'major trauma centre' };
const unitsOf = s => ['stroke', 'heart', 'trauma'].filter(k => s.u && s.u[k]);
const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const isCovid = () => !!G.run && G.run.mode === 'covid';
function tools() { const edCost = b => M.capitalOf({ type: 'ed' }, b);
  if (isCovid()) return [ // COVID mode acts on the real hospitals: each tool is a tap on one of them
    { t: 'pause', name: 'Pause planned care', l: 'Pause<span class="l"> planned care</span>', cost: 'frees beds' },
    { t: 'surge', name: 'Surge beds', l: 'Surge<span class="l"> beds</span>', cost: '+' + P.covid_ng_beds + ' beds' },
    { t: 'shut', name: 'Close an ED', l: 'Close<span class="l"> an ED</span>', cost: 'staff move' }];
  return [
    { t: 'ed', name: 'Emergency hospital', l: 'Emergency<span class="l"> hospital</span>', tier: 1, cost: '<span class="l">from </span>' + money(edCost(P.ed_beds_min)), reach: P.ed_access_min },
    { t: 'ucc', name: 'Urgent care unit', l: 'Urgent<span class="l"> care</span>', tier: 1, cost: money(P.cap_ucc), reach: P.miu_reach },
    { t: 'spec', name: 'Departments', l: '<span class="s">Units</span><span class="l">Departments</span>', tier: 1, cost: '<span class="l">from </span>' + money(P.cost_spec[1]) + '/yr' },
    { t: 'hub', name: 'Planned care hub', l: 'Planned<span class="l"> care hub</span>', tier: 2, cost: money(P.cap_hub), reach: P.hub_reach },
    { t: 'care', name: 'Community care', l: 'Community<span class="l"> care</span>', tier: 2, cost: money(P.cost_care_unit) + '/yr', reach: P.care_reach },
    { t: 'gp', name: 'GP access', l: 'GP<span class="l"> access</span>', tier: 2, cost: money(P.cost_gp) + '/yr', reach: P.gp_reach }
  ].filter(t => t.tier <= G.tier); }
function symSVG(t) { const i = T.ink, c = T.card, cross = (x, y, s, col) => '<path d="M' + x + ' ' + (y - s) + 'v' + 2 * s + 'M' + (x - s) + ' ' + y + 'h' + 2 * s + '" stroke="' + col + '" stroke-width="2.6" fill="none"/>';
  const b = { ed: '<rect x="5" y="5" width="18" height="18" rx="1.5" fill="' + i + '"/>' + cross(14, 14, 5, c),
    ucc: '<circle cx="14" cy="14" r="8.4" fill="' + c + '" stroke="' + i + '" stroke-width="2.4"/>' + cross(14, 14, 4, i),
    spec: '<path d="M7 3.5l5 8.5H2z" fill="' + T.dStroke + '"/><rect x="16" y="4" width="8" height="8" fill="' + T.dHeart + '"/><path d="M14 14l5 6.5-5 6.5-5-6.5z" fill="' + T.dTrauma + '"/>',
    hub: '<rect x="6" y="6" width="16" height="16" fill="' + c + '" stroke="' + i + '" stroke-width="2.4"/><path d="M10 14h8" stroke="' + i + '" stroke-width="2.4"/>',
    care: '<path d="M5.5 13.5L14 5.5l8.5 8v9h-17z" fill="' + c + '" stroke="' + i + '" stroke-width="2.4" stroke-linejoin="round"/>',
    gp: '<circle cx="14" cy="14" r="8.4" fill="' + c + '" stroke="' + i + '" stroke-width="2.4"/><circle cx="14" cy="14" r="3.3" fill="' + i + '"/>',
    pause: '<rect x="3" y="10" width="22" height="8" fill="' + T.dPlanned + '"/><path d="M6 23L22 5" stroke="' + i + '" stroke-width="2.4"/>',
    surge: '<rect x="8" y="8" width="12" height="12" fill="' + i + '"/><rect x="3.5" y="3.5" width="21" height="21" fill="none" stroke="' + i + '" stroke-width="1.8" stroke-dasharray="3 2.4"/>',
    shut: '<rect x="5" y="5" width="18" height="18" rx="1.5" fill="' + c + '" stroke="' + i + '" stroke-width="2" stroke-dasharray="3 3"/><path d="M14 9v10M9 14h10" stroke="' + i + '" stroke-width="2.4"/>' }[t];
  return '<svg viewBox="0 0 28 28" aria-hidden="true">' + b + '</svg>'; }
function drawSym(ctx, s, X, Y, k, ghost) { // k = scale; all marks are ink on paper
  ctx.save(); ctx.translate(X, Y); ctx.scale(k, k); ctx.lineWidth = 2; ctx.strokeStyle = T.ink; ctx.lineJoin = 'round'; if (ghost) ctx.globalAlpha = .55;
  const cross = (r, col) => { ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.stroke(); };
  if (s.type === 'ed') { const r = 7 + Math.min(4, Math.sqrt((s.beds || 400) / 100)); ctx.beginPath(); ctx.rect(-r, -r, 2 * r, 2 * r);
    if (s.off || s.shut) { ctx.fillStyle = T.card; ctx.fill(); ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]); cross(r * .5, T.ink); } else { ctx.fillStyle = T.ink; ctx.fill(); cross(r * .5, T.card); }
    if (s.surge > 0) { ctx.beginPath(); ctx.rect(-r - 4.5, -r - 4.5, 2 * r + 9, 2 * r + 9); ctx.setLineDash([2.5, 2]); ctx.lineWidth = 1.4; ctx.strokeStyle = T.ink; ctx.stroke(); ctx.setLineDash([]); }
    if (s.pause) { shapePath(ctx, 'bar', r + 7, r + 4, 3.2); ctx.fillStyle = T.dPlanned; ctx.fill(); ctx.beginPath(); ctx.moveTo(r + 3, r + 8.5); ctx.lineTo(r + 11, r - .5); ctx.lineWidth = 1.6; ctx.strokeStyle = T.ink; ctx.stroke(); }
    // the shapes this hospital accepts, in a row above it: always emergency, then each department it has
    const pips = ['ed'].concat(['stroke', 'heart', 'trauma'].filter(k => s.u && s.u[k]));
    pips.forEach((k, i) => { const dx = (i - (pips.length - 1) / 2) * 9, dy = -26; shapePath(ctx, DEPT[k].shape, dx, dy, 3.3); ctx.fillStyle = T[DEPT[k].col]; ctx.fill(); ctx.strokeStyle = T.card; ctx.lineWidth = 1.2; ctx.stroke(); });
  } else if (s.type === 'ucc') { ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 7); ctx.fillStyle = T.card; ctx.fill(); ctx.stroke(); cross(3, T.ink); }
  else if (s.type === 'hub') { ctx.beginPath(); ctx.rect(-6.5, -6.5, 13, 13); ctx.fillStyle = T.card; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); ctx.stroke(); }
  else if (s.type === 'care') { ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(0, -7); ctx.lineTo(7, 0); ctx.lineTo(7, 7); ctx.lineTo(-7, 7); ctx.closePath(); ctx.fillStyle = T.card; ctx.fill(); ctx.stroke(); }
  else if (s.type === 'gp') { ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 7); ctx.fillStyle = T.card; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, 7); ctx.fillStyle = T.ink; ctx.fill(); }
  ctx.restore(); }

// ---------- drawing ----------
let last = 0, simAcc = 0;
function draw(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick(dt);
  const c = $('#c'), ctx = c.getContext('2d'), d = cam.dpr, z = cam.z, run = G.run, R = run && run.R;
  ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = T.sea; ctx.fillRect(0, 0, cam.w, cam.h);
  const world = () => ctx.setTransform(d * z, 0, 0, -d * z, d * (cam.w / 2 - cam.cx * z), d * (cam.mid + cam.cy * z)), px = v => v / z;
  world(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.fillStyle = T.other; ctx.fill(GEO.roiP); ctx.lineWidth = px(.8); ctx.strokeStyle = T.ink3; ctx.stroke(GEO.roiP);
  ctx.fillStyle = T.paper; ctx.fill(GEO.outP); ctx.fill(GEO.rathP);
  ctx.save(); ctx.clip(GEO.outP); ctx.fillStyle = T.green; GEO.hills.forEach(h => { ctx.beginPath(); ctx.ellipse(h.x, h.y, h.rx, h.ry, h.rot, 0, 7); ctx.fill(); }); ctx.restore();
  // 20 km grid, as on a paper sheet
  ctx.lineWidth = px(.7); ctx.strokeStyle = T.grid; ctx.beginPath(); for (let gx = -160; gx <= 160; gx += 20) { ctx.moveTo(gx, -120); ctx.lineTo(gx, 120); } for (let gy = -120; gy <= 120; gy += 20) { ctx.moveTo(-160, gy); ctx.lineTo(160, gy); } ctx.stroke();
  GEO.roads.forEach(p => { ctx.lineWidth = px(3.4); ctx.strokeStyle = T.roadCase; ctx.stroke(p); }); GEO.roads.forEach(p => { ctx.lineWidth = px(1.5); ctx.strokeStyle = T.road; ctx.stroke(p); });
  ctx.lineWidth = px(1.2); ctx.strokeStyle = T.coast; ctx.stroke(GEO.outP); ctx.stroke(GEO.rathP);
  ctx.lineWidth = px(2.6); ctx.strokeStyle = T.paper; ctx.stroke(GEO.borderP); ctx.setLineDash([px(1), px(4)]); ctx.lineWidth = px(1.5); ctx.strokeStyle = T.coast; ctx.stroke(GEO.borderP); ctx.setLineDash([]);
  GEO.lakeP.forEach(p => { ctx.fillStyle = T.lough; ctx.fill(p); ctx.lineWidth = px(.9); ctx.strokeStyle = T.water; ctx.stroke(p); });
  ctx.setTransform(d, 0, 0, d, 0, 0);
  // towns
  const A = run && run.A, anyEd = A && A.eds.length > 0, placing = !isCovid() && !!(G.tool && G.tool.t !== 'spec' || G.drag || G.moving);
  const unitsOn = { stroke: anyEd && A.eds.some(e => e.u.stroke), heart: anyEd && A.eds.some(e => e.u.heart), trauma: anyEd && A.eds.some(e => e.u.trauma) };
  ctx.font = '500 12.5px Barlow, sans-serif'; ctx.textBaseline = 'middle';
  W.pts.forEach((p, i) => { if (!p.town) return; const X = sx(p.x), Y = sy(p.y), r = Math.min(5, 1.3 + Math.sqrt(p.pop) / 130) * Math.min(1.6, .8 + cam.zf * .2);
    p._X = X; p._Y = Y; p._r = r;
    if (G.focus && anyEd) { const ok = okFor(i, G.focus), d = DEPT[G.focus], rr = Math.max(3.2, r + 1); // one patient type picked in the strip: every town shows whether it is reached in time
      shapePath(ctx, d.shape, X, Y, rr); ctx.fillStyle = ok ? T[d.col] : T.card; ctx.fill(); ctx.lineWidth = ok ? 1 : 1.8; ctx.strokeStyle = ok ? T.card : T.brick; ctx.stroke(); return; }
    const far = anyEd && A.ptInfo[i].edT > P.ed_access_min;
    ctx.beginPath(); ctx.arc(X, Y, r, 0, 7); ctx.fillStyle = T.card; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = far ? T.brick : T.ink; ctx.stroke();
    if (far) { ctx.beginPath(); ctx.arc(X, Y, Math.max(1, r - 1.6), 0, 7); ctx.fillStyle = T.brick; ctx.fill(); }
    // patients waiting at this town who cannot reach the department they need in time: small red outlines beside it (like a crowded station)
    // shown only once at least one such unit exists (before that the strip already says 0%), and not while choosing where to build
    if (anyEd && !placing) { let j = 0; ['stroke', 'heart', 'trauma'].forEach(k => { if (!G.reveal[k] || !unitsOn[k] || okFor(i, k)) return;
      shapePath(ctx, DEPT[k].shape, X + r + 4.5 + j * 6.5, Y + 1, 2.3); ctx.fillStyle = T.card; ctx.fill(); ctx.lineWidth = 1.3; ctx.strokeStyle = T.brick; ctx.stroke(); j++; }); } });
  ctx.font = 'italic 500 12.5px Barlow, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = T.water; ctx.fillText('Lough Neagh', sx(W.px(-6.42)), sy(W.py(54.61)));
  // valid towns light up while a service is being placed or moved
  if (!isCovid() && (G.tool && G.tool.t !== 'spec' || G.drag && G.drag.t !== 'spec' || G.moving)) { const hv = G.moving || G.drag || (G.hover && G.hover.on ? G.hover : null), near = hv ? nearestSite(wx(hv.X), wy(hv.Y)) : null;
    W.sites.forEach(p => { const X = sx(p.x), Y = sy(p.y), hot = p === near; ctx.beginPath(); ctx.arc(X, Y, hot ? 11 : 8, 0, 7); ctx.lineWidth = hot ? 2 : 1.2; ctx.strokeStyle = hot ? T.ink : T.ink2; ctx.setLineDash(hot ? [] : [2, 3]); ctx.stroke(); ctx.setLineDash([]); }); }
  // reach ring for the armed or dragged service
  const tool = G.drag || G.tool, hover = G.drag ? G.drag : G.hover;
  if (tool && hover && hover.on && !isCovid()) { const def = tools().find(t => t.t === tool.t); if (def && def.reach) { const X = hover.X, Y = hover.Y, rr = kmFor(def.reach) * z;
      ctx.beginPath(); ctx.arc(X, Y, rr, 0, 7); ctx.setLineDash([4, 5]); ctx.lineWidth = 1.2; ctx.strokeStyle = T.ink2; ctx.stroke(); ctx.setLineDash([]);
      ctx.font = '500 12.5px Barlow, sans-serif'; ctx.fillStyle = T.ink2; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = T.paper; ctx.strokeText(def.reach + ' minutes', X, Y - rr - 9); ctx.fillText(def.reach + ' minutes', X, Y - rr - 9); }
    if (tool.t !== 'spec') drawSym(ctx, { type: tool.t, beds: P.ed_beds_default }, hover.X, hover.Y, 1, true); else { ctx.globalAlpha = .6; drawSym(ctx, { type: 'ed', beds: 200, u: { stroke: true } }, hover.X, hover.Y, .9, true); ctx.globalAlpha = 1; } }
  // travelling people
  G.parts.forEach(q => { const u = q.t / q.dur, e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, X = sx(q.x0 + (q.x1 - q.x0) * e), Y = sy(q.y0 + (q.y1 - q.y0) * e) - Math.sin(e * Math.PI) * q.arc;
    let a = Math.min(1, u * 6, (1 - u) * 6) * .85; if (G.focus && q.dept !== G.focus) a *= .15; ctx.globalAlpha = a;
    if (q.stuck) { const pul = .5 + .5 * Math.sin(q.t * 9); shapePath(ctx, DEPT[q.dept].shape, sx(q.x0), sy(q.y0) - 7 - u * 6, 3 + pul); ctx.lineWidth = 1.6; ctx.strokeStyle = T.brick; ctx.stroke(); return; }
    const col = q.late ? T.brick : q.dept ? T[DEPT[q.dept].col] : T.ink;
    if (q.trail) { ctx.beginPath(); ctx.moveTo(sx(q.x0), sy(q.y0)); ctx.lineTo(X, Y); ctx.globalAlpha = a * .35; ctx.lineWidth = 1.2; ctx.strokeStyle = col; ctx.stroke(); ctx.globalAlpha = a; }
    ctx.fillStyle = ctx.strokeStyle = col; ctx.lineWidth = 1.1;
    if (q.kind === 'covid') { ctx.beginPath(); ctx.arc(X, Y, 2.7, 0, 7); ctx.lineWidth = 1.5; ctx.strokeStyle = T.dCovid; ctx.stroke(); }
    else if (q.kind === 'ucc') { ctx.beginPath(); ctx.arc(X, Y, 2, 0, 7); ctx.stroke(); }
    else if (q.dept) { shapePath(ctx, DEPT[q.dept].shape, X, Y, q.dept === 'ed' ? 2.1 : 2.7); ctx.fill(); }
    else if (q.kind === 'care') { ctx.fillRect(X - 1.8, Y - 1.8, 3.6, 3.6); } else { ctx.beginPath(); ctx.arc(X, Y, 2, 0, 7); ctx.stroke(); } });
  ctx.globalAlpha = 1;
  // services, with one accent: a brick red ring that closes as beds fill past the 12-hour threshold
  if (run) { const order = run.net.slice().sort((a, b) => (a.type === 'ed') - (b.type === 'ed') || b.y - a.y);
    order.forEach(s => { const mv = G.moving && G.moving.s === s, X = mv ? G.moving.X : sx(s.x), Y = mv ? G.moving.Y : sy(s.y), k = Math.min(1.5, .85 + cam.zf * .15) * (s.grow < 1 ? s.grow = Math.min(1, (s.grow || 0) + dt * 5) : 1), h = R && R.h[s.id];
      if (s === G.sel) { ctx.beginPath(); ctx.arc(X, Y, 21 * k, 0, 7); ctx.fillStyle = 'rgba(252,250,240,.75)'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = T.ink; ctx.stroke(); }
      if (G.focus && s.type === 'ed' && (G.focus === 'ed' || s.u[DEPT[G.focus].unit])) { ctx.beginPath(); ctx.arc(X, Y, 23 * k, 0, 7); ctx.fillStyle = T[DEPT[G.focus].col]; ctx.globalAlpha = .18; ctx.fill(); ctx.globalAlpha = 1; }
      // pressure ring: fills with bed occupancy; amber once waits start to climb (R13's threshold), red when there are more patients than staffed beds
      if (s.type === 'ed' && h && !s.off && h.occ != null && !(s.building > 0)) { const o = h.occ, lvl = o >= 1 ? 2 : o >= P.p12_occ0 ? 1 : 0, rr = 17 * k;
        ctx.beginPath(); ctx.arc(X, Y, rr, 0, 7); ctx.lineWidth = 2.6 * k; ctx.strokeStyle = 'rgba(34,41,46,.10)'; ctx.stroke();
        ctx.beginPath(); ctx.arc(X, Y, rr, -Math.PI / 2, -Math.PI / 2 + Math.min(1, o) * Math.PI * 2); ctx.strokeStyle = lvl === 2 ? T.brick : lvl === 1 ? T.amber : T.ink3; ctx.lineCap = 'butt'; ctx.stroke(); ctx.lineCap = 'round';
        if (lvl === 2) { const pul = .5 + .5 * Math.sin(now / 260); ctx.beginPath(); ctx.arc(X, Y, rr + 3 + pul * 3, 0, 7); ctx.lineWidth = 1.4; ctx.strokeStyle = T.brick; ctx.globalAlpha = .55 * (1 - pul * .6); ctx.stroke(); ctx.globalAlpha = 1; } }
      if (s.building > 0) { ctx.globalAlpha = .4; drawSym(ctx, s, X, Y, k, true); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(X, Y, 15 * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - s.building / (s.type === 'ed' || s.type === 'hub' ? P.build_weeks_major : P.build_weeks_minor))); ctx.lineWidth = 1.6; ctx.strokeStyle = T.ink2; ctx.stroke(); }
      else drawSym(ctx, s, X, Y, k); }); }
  // town names, drawn last so services never hide them (K11). Where a service sits on the town, the name goes underneath it.
  ctx.font = '500 12.5px Barlow, sans-serif'; ctx.textBaseline = 'middle';
  const kS = Math.min(1.5, .85 + cam.zf * .15);
  W.pts.forEach(p => { if (!p.town || p._X == null || !(p.show || cam.zf > 2.2 && p.pop > 9000)) return; const X = p._X, Y = p._Y, r = p._r;
    const here = run && run.net.filter(o => Math.hypot(sx(o.x) - X, sy(o.y) - Y) < 16 * kS && !(G.moving && G.moving.s === o)).sort((a, b) => (b.type === 'ed') - (a.type === 'ed'))[0];
    let tx, ty; if (here) { ctx.textAlign = 'center'; tx = sx(here.x); ty = sy(here.y) + (here.type === 'ed' ? 21 : 13) * kS + 8; }
    else { const left = p.label === 'Belfast' || p.label === 'Downpatrick' || p.label === 'Coleraine'; ctx.textAlign = left ? 'left' : 'right'; tx = X + (left ? r + 5 : -r - 5); ty = Y + (p.label === 'Craigavon' ? 9 : 0); }
    ctx.fillStyle = T.ink2; ctx.lineWidth = 3; ctx.strokeStyle = T.paper; ctx.strokeText(p.label, tx, ty); ctx.fillText(p.label, tx, ty); });
  requestAnimationFrame(draw);
}
function tick(dt) { const run = G.run; if (!run) return;
  if (G.playing) { simAcc += dt * 4 * G.speed; let ev = null; while (simAcc >= 1 && !ev) { simAcc -= 1; ev = M.stepWeek(run); if (isCovid()) covidNews(run.week); if (run.flash) rotaFlash(run.flash); if (run.opened) { hint(SVCNAME[run.opened.type] + ' has opened.', 3000); run.opened = null; } }
    if (ev) { G.playing = false; simAcc = 0; M.runEval(run); bar(); ev === 'end' ? endCard() : yearCard(); return; } M.runEval(run); bar(); if (G.sel && !$('#sheet').hidden && (G.sheetT = (G.sheetT || 0) + dt) > 1 && !$('#sheet').matches(':hover')) { G.sheetT = 0; sheetFor(G.sel, true); } }
  // people in motion (pictures the flows; counts are not to scale)
  const A = run.A; G.parts = G.parts.filter(q => (q.t += dt) < q.dur); if (!A || !A.eds.length || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  // Patient types are over-represented so rare ones can be seen (strokes are about 1 in 100 emergency visits); the dots picture who goes where, not how many
  const R = run.R, amb = R ? R.ambDelta || 0 : 0, mix = [['ed', .46], ['stroke', .15], ['heart', .12], ['trauma', .07]].concat(G.tier === 2 ? [['hub', .08], ['care', .06], ['gp', .06]] : []).concat(R && R.cov ? [['covid', Math.min(.9, 2.4 * R.cov.beds / Math.max(1, R.effBeds))]] : []).filter(m => G.reveal[m[0] === 'hub' ? 'planned' : m[0]] || m[0] === 'care' || m[0] === 'gp' || m[0] === 'covid'),
    mixT = mix.reduce((x, m) => x + m[1], 0);
  let spawn = dt * 30 + (G.spawnR || 0); while (spawn >= 1 && G.parts.length < 140) { spawn--; let r = Math.random() * W.popAll, lo = 0, hi = W.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (W.cum[m] < r) lo = m + 1; else hi = m; }
    const p = W.pts[lo], info = A.ptInfo[lo]; let u = Math.random() * mixT, kind = mix[0][0]; for (const m of mix) { if (u < m[1]) { kind = m[0]; break; } u -= m[1]; }
    let q = null;
    if (kind === 'covid') { if (info.ed) q = { kind, to: info.ed }; }
    else if (kind === 'hub') { if (info.hub) q = { kind, dept: 'planned', to: info.hub }; }
    else if (kind === 'care') { if (info.care && info.ed) q = { kind, from: info.ed, to: info.care }; }
    else if (kind === 'gp') { if (info.gp) { const g = A.gps.find(g => M.travelMin(Math.hypot(p.x - g.x, p.y - g.y)) <= P.gp_reach); if (g) q = { kind, to: g }; } }
    else if (kind === 'ed') { if (info.ucc && info.ucc.type === 'ucc' && Math.random() < .3) q = { kind: 'ucc', dept: 'ed', to: info.ucc };
      else if (info.ed) { const h = R && R.h[info.ed.id]; q = { kind, dept: 'ed', to: info.ed, late: info.edT > P.ed_access_min || (h && h.occ > 1) }; } }
    else { const d = DEPT[kind], to = kind === 'stroke' ? info.st : kind === 'heart' ? info.he : info.tr;
      if (!to) { if (p.town && R) q = { kind, dept: kind, stuck: true, to: p }; } // no unit anywhere: the patient is stuck at their town
      else { const late = !okFor(lo, kind); q = { kind, dept: kind, to, late, trail: to !== info.ed || late }; } }
    if (!q) continue; const f = q.from || p, dist = Math.hypot(q.to.x - f.x, q.to.y - f.y); if (!q.stuck && dist < 1.5) continue;
    G.parts.push({ kind: q.kind, dept: q.dept, late: q.late, stuck: q.stuck, trail: q.trail, x0: f.x, y0: f.y, x1: q.to.x, y1: q.to.y, t: 0, dur: q.stuck ? 1.6 : 1.1 + dist / 45, arc: q.trail ? 0 : Math.min(14, dist * cam.z * .06) }); }
  G.spawnR = spawn; }
// Is this map point reached in time for this patient type? Mirrors the model's in-time tests (R06/R13, R02/R07, R04/R08, R05).
function okFor(i, k) { const run = G.run, A = run.A, R = run.R, info = A && A.ptInfo[i]; if (!info || !R) return false; const amb = R.ambDelta || 0;
  if (k === 'ed') { const h = info.ed && R.h[info.ed.id]; return !!info.ed && info.edT <= P.ed_access_min && !(h && h.occ > 1); }
  if (k === 'stroke') return !!info.st && info.stT + amb <= P.stroke_max;
  if (k === 'heart') return !!info.he && info.heT + amb <= P.stemi_max && !!R.h[info.he.id] && R.h[info.he.id].heartOk;
  if (k === 'trauma') return !!info.tr && !!R.h[info.tr.id] && R.h[info.tr.id].mtcOk;
  return true; }

// ---------- top strip ----------
function bar() { const run = G.run; if (!run) return; const R = run.R || M.runEval(run), w = run.week % 52;
  // words in <span class="l"> are dropped on a phone, so the bar never cuts a label short (K2)
  const html = (sel, h) => { const el = $(sel); if (el.innerHTML !== h) el.innerHTML = h; };
  if (isCovid()) { covidBar(run, R, html); } else {
  html('#when', run.mode === 'reform' ? (run.started ? M.reformYearLabel(run.year) : 'Spring 2016') + '<small>' + (run.started ? MONTHS[Math.min(11, Math.floor(w / 4.34))] + (reformLock() ? ' · no Executive' : '') : 'change, then start') + '</small>' : run.done ? 'Done<small>10 years</small>' : run.started ? 'Year ' + run.year + '<span class="l"> of 10</span><small>' + MONTHS[Math.min(11, Math.floor(w / 4.34))] + (run.week < run.lockUntil ? ' · no Executive' : '') + '</small>' : 'Set-up<small>' + (run.A && run.A.eds.length ? 'build, then start' : 'no patients yet') + '</small>');
  $('#cap').textContent = money(run.started ? run.capital : (run.mode === 'reform' ? run.fund : run.capBudget) - M.capitalSpent(run)); html('#capL', run.started || run.mode === 'reform' ? '<span class="l">capital </span>fund' : '<span class="l">left </span>to build'); }
  $('#free').textContent = money(Math.abs(R.free)); html('#freeL', (R.free < 0 ? 'over<span class="l"> budget</span>' : '<span class="l">left </span>a year') + (run.debt > 0.5 ? ' · ' + money(run.debt) + ' debt' : '')); $('#freeB').classList.toggle('over', R.free < 0);
  // once the ten years are over, the bar shows the same final score and target as the end card (K3)
  const F = run.done && run.years.length ? M.finalScore(run) : null, mine = F ? F.score : R.score, py = parYear(), ref = F ? run.par && run.par.final : py && py.score, any = run.A && run.A.eds.length;
  $('#score').textContent = Math.round(mine);
  html('#scoreL', ref != null ? '<span class="l">' + (F ? 'final' : 'score') + ' · </span>' + (run.mode === 'reform' ? 'as was ' : isCovid() ? 'NI did ' : 'NI ') + Math.round(ref) : F ? 'final' : 'score');
  $('#scoreB').classList.toggle('ahead', !!(ref != null && any && mine >= ref)); $('#scoreB').classList.toggle('behind', !!(ref != null && any && mine < ref)); strip();
  $('#playT').textContent = !run.started ? 'Start' : run.done ? 'Done' : G.playing ? 'Pause' : 'Go';
  $('#play svg path').setAttribute('d', G.playing ? 'M2 1h3v10H2zM7 1h3v10H7z' : 'M2 1l9 5-9 5z');
  $('#play').disabled = !run.A || !run.A.eds.length || run.done; $('#speed').textContent = G.speed + '×'; }
// ---------- the patient-type strip: each type treated in time, against par (NI's real hospitals, or the 2016 network left alone) ----------
// K13: before Start, the score is a calm week before winter and before year 1's event. The target then is par measured the same way (par.setup),
// not par's year 1, which includes winter and the event. From Start, par's yearly figures are used.
function parYear() { const run = G.run, ys = run && run.par && run.par.years; if (!ys || !ys.length) return null;
  if (!run.started && run.par.setup) return run.par.setup; return ys[Math.max(0, Math.min(ys.length, run.started ? run.year : 1) - 1)]; }
const parRef = d => { const y = parYear(); return y ? y[d.yk] : 0; };
function setupOf(run) { const R = M.runEval(run), o = { score: R.score }; DEPTS.forEach(d => { o[d.yk] = d.val(R); }); return o; }
function parSetup(tier, seed) { const r = M.newRun(W, tier, seed); r.net = M.realNetwork(W, DATA).filter(s => tier === 2 || s.type !== 'hub'); r.dirty = true; return setupOf(r); }
const parName = () => G.run.mode === 'reform' ? 'left alone' : isCovid() ? 'what NI did' : 'NI\'s real hospitals';
const deptsOn = () => DEPTS.filter(d => !d.tier || d.tier <= G.tier || isCovid()); // planned care is half of COVID mode's trade-off, so it always shows there
function deptState(d) { const R = G.run.R, any = G.run.A && G.run.A.eds.length, v = any ? d.val(R) : 0, ref = parRef(d); return { v, ref, st: v >= ref - 1e-9 ? 'ok' : v >= ref - P.par_band ? 'warn' : 'bad' }; }
function strip() { const run = G.run, el = $('#depts'); if (!run) { el.innerHTML = ''; return; }
  if (el.dataset.t !== G.tier + (isCovid() ? 'c' : '')) { el.innerHTML = deptsOn().map(d => '<button class="dept" data-k="' + d.k + '">' + dSVG(d.k, 15) + '<span class="nm">' + d.name + '</span><span class="bar"><i></i></span><b></b></button>').join(''); el.dataset.t = G.tier + (isCovid() ? 'c' : ''); el.dataset.n = String(deptsOn().length); fit(); }
  deptsOn().forEach(d => { const b = el.querySelector('[data-k="' + d.k + '"]'), hid = !G.reveal[d.k]; if (b.hidden !== hid) b.hidden = hid; if (hid) return;
    const x = deptState(d), cls = 'dept ' + x.st + (G.focus === d.k ? ' on' : '') + (G.fresh === d.k ? ' new' : ''); if (b.className !== cls) b.className = cls;
    const w = pct(Math.max(0, Math.min(1, x.v))); if (b.firstChild && b.dataset.w !== w) { b.dataset.w = w; b.querySelector('i').style.width = w; b.querySelector('b').textContent = w; b.setAttribute('aria-label', d.name + ': ' + w + ' treated in time, ' + parName() + ' ' + pct(x.ref)); } }); }
const MISS = { ed: 'edMiss', stroke: 'stMiss', heart: 'heMiss', trauma: 'trMiss' };
function missOf(k) { const R = G.run.R, f = MISS[k]; if (!f || !R.lg) return null; let tot = 0, wi = -1, wv = 0; R.lg.forEach((o, i) => { const v = o[f] || 0; tot += v; if (v > wv) { wv = v; wi = i; } }); return { tot, worst: wi >= 0 ? W.lgdList[wi].name : null, wv }; }
function needsOf(d) { return d.needs.replace('{stroke_max}', n('stroke_max', P.stroke_max + ' minutes')).replace('{stemi_max}', n('stemi_max', P.stemi_max + ' minutes')).replace('{mtc_minvol}', n('mtc_minvol', fmt(P.mtc_minvol))); }
function deptHint(k) { const d = DEPT[k], x = deptState(d), m = missOf(k), any = G.run.A && G.run.A.eds.length;
  let H = dSVG(k, 14) + ' <b>' + d.name + '</b> ' + pct(x.v) + ' treated in time (' + parName() + ' ' + pct(x.ref) + '). They need ' + needsOf(d) + '.';
  if (any && m && m.tot >= 1) H += ' About ' + fmt(m.tot) + ' a year miss out' + (m.worst && m.wv >= 1 ? ', most in ' + esc(m.worst) : '') + '.';
  if (any && k !== 'planned') H += ' Red towns are not reached in time.';
  return H + ' ' + n('o:dept:' + k, 'How this works'); }
$('#depts').addEventListener('click', e => { const b = e.target.closest('.dept'); if (!b || e.target.closest('[data-f]')) return; const k = b.dataset.k; G.focus = G.focus === k ? null : k; G.fresh = null; strip(); hint(G.focus ? deptHint(k) : '', G.focus ? 0 : 1); });
function reveal(ks, say) { let fresh = null; ks.forEach(k => { if (!G.reveal[k]) { G.reveal[k] = true; fresh = fresh || k; } }); if (fresh) { G.fresh = fresh; setTimeout(() => { if (G.fresh === fresh) { G.fresh = null; strip(); } }, 4600); } strip(); }

// ---------- what a placement would change, shown while choosing a town ----------
function preview(t, site) { const run = G.run; if (!run || !site || t === 'spec' || G.tut === 0 && t !== 'ed') return;
  const key = t + '|' + site.x + '|' + site.y + '|' + run.net.length; if (G.pvKey === key) return; G.pvKey = key;
  if (run.net.some(o => o.type === t && Math.hypot(o.x - site.x, o.y - site.y) < .5)) return;
  const R0 = run.R, far0 = run.A ? run.A.far : 0, had = run.A && run.A.eds.length, v0 = {}; deptsOn().forEach(d => { v0[d.k] = had ? d.val(R0) : 0; });
  const tmp = M.svc(t, site.x, site.y, t === 'ed' ? { beds: fitBeds(run) } : {}); run.net.push(tmp); run.dirty = true; const R1 = M.runEval(run), far1 = run.A.far, has = run.A.eds.length;
  const v1 = {}; deptsOn().forEach(d => { v1[d.k] = has ? d.val(R1) : 0; }); const s1 = R1.score, s0 = R0.score;
  run.net.pop(); run.dirty = true; M.runEval(run);
  const cost = M.capitalOf(tmp), ok = M.canBuild(run, cost), ch = [];
  deptsOn().filter(d => G.reveal[d.k]).forEach(d => { const dv = v1[d.k] - v0[d.k]; if (Math.abs(dv) >= .01) ch.push([Math.abs(dv), dSVG(d.k, 13) + ' ' + pct(v0[d.k]) + '→' + pct(v1[d.k])]); });
  ch.sort((a, b) => b[0] - a[0]); const fd = (had ? far0 : W.popAll) - far1;
  hint('<b>' + esc(site.label || 'Here') + '</b>: score ' + Math.round(s0) + ' → <b>' + Math.round(s1) + '</b>' + (ch.length ? ' · ' + ch.slice(0, 3).map(c => c[1]).join(' · ') : '') + (t === 'ed' && Math.abs(fd) >= 500 ? ' · ' + fmt(Math.abs(fd)) + (fd > 0 ? ' more' : ' fewer') + ' people within an hour' : '') +
    ' · build ' + money(cost) + (ok ? '' : ' <span class="tag">over budget</span>') + (run.started ? ' · opens in ' + Math.round((t === 'ed' || t === 'hub' ? P.build_weeks_major : P.build_weeks_minor) / 4.33) + ' months' : ''), 0); }
function hint(html, ms) { const h = $('#hint'); clearTimeout(G.hintT); if (!html) { h.classList.add('off'); return; } h.innerHTML = html; h.classList.remove('off'); if (ms) G.hintT = setTimeout(() => { h.classList.add('off'); if (G.tut != null) tutShow(); }, ms); }
function rotaFlash(e) { const r = G.run.R && G.run.R.h[e.id]; hint('An emergency hospital lost 24/7 cover: too few consultants for its rota. Tap it to see.', 6000); }

// ---------- guided first year ----------
// One patient type at a time: emergency first, then strokes, then the rest. Each step is one action and shows its effect.
const TUT = [() => dSVG('ed', 14) + ' Circles are <b>emergency patients</b>. Tap <b>Emergency hospital</b> below, then a circled town. Belfast is a good start.',
  () => 'The ring round your hospital fills as its beds fill: <b style="color:' + T.amber + '">amber</b> when waits start to climb, <b style="color:' + T.brick + '">red</b> when there are more patients than beds. Drag <b>Beds</b> to size it.',
  () => dSVG('stroke', 14) + ' Triangles are <b>strokes</b>. They need a stroke unit within ' + P.stroke_max + ' minutes, or they turn red. Tap <b>Add</b> next to <b>Stroke unit</b>.',
  () => dSVG('heart', 14) + ' heart attacks and ' + dSVG('trauma', 14) + ' severe injuries need their own units too. The strip at the top compares each type with NI\'s real hospitals: aim for green, then press <b>Start</b>.',
  () => 'Year 1 is running. To win, beat NI\'s real hospitals over 10 years: your score is green when you are ahead. You can still build, but it costs the capital fund and takes months.'];
function tutShow() { if (G.tut == null) { hint(''); return; } hint(TUT[G.tut]() + (G.tut < 4 ? '<button data-a="skip">Skip</button>' : ''));
  document.querySelectorAll('.tool').forEach(b => b.classList.toggle('nudge', G.tut === 0 && b.dataset.t === 'ed' && !G.tool)); $('#play').classList.toggle('pulse', G.tut === 3 && !$('#play').disabled); }
function tutGo(to) { if (G.tut == null) return; G.tut = to; if (to >= 2) reveal(['stroke']); if (to >= 3) reveal(['heart', 'trauma', 'planned']); clearTimeout(G.tutT); if (to === 4) G.tutT = setTimeout(() => tutEnd(), 9000); tutShow(); }
function tutEnd() { reveal(DEPTS.map(d => d.k)); G.tut = null; G.tutDone = true; store.set('tutDone', '1'); clearTimeout(G.tutT); hint(''); document.querySelectorAll('.tool').forEach(b => b.classList.remove('nudge')); $('#play').classList.remove('pulse'); }

// ---------- building ----------
const locked = () => G.run.started && G.run.week < G.run.lockUntil;
const reformLock = () => G.run.mode === 'reform' && G.run.started && M.lockedAt(G.run, G.run.week);
const LOCKMSG = 'No Executive: new hospitals, closures and bed changes need a minister, so they wait. Urgent care, community care and GP access can still go ahead.';
function changed() { const run = G.run; run.dirty = true; M.runEval(run); bar(); }
function place(t, x, y) { const run = G.run; if (isCovid()) return covidAct(t, x, y); if (reformLock() && (t === 'ed' || t === 'hub' || t === 'spec')) { hint(LOCKMSG, 5000); return false; } if (locked()) { hint('No Executive: nothing can be opened, closed or changed until it returns.', 4000); return false; }
  if (t === 'spec') { let best = null, bd = 26 / cam.z; run.net.forEach(s => { if (s.type !== 'ed') return; const dd = Math.hypot(s.x - x, s.y - y); if (dd < bd) { bd = dd; best = s; } });
    if (!best) { hint(run.net.some(s => s.type === 'ed') ? 'Departments go inside an emergency hospital. Tap one to choose.' : 'Place an emergency hospital first; departments go inside one.', 4500); return false; }
    select(best); hint('Pick a department on its card: each shows what it would change.', 4000); return true; }
  const spot = siteFor(t, x, y); if (!spot) return false; x = spot.x; y = spot.y;
  const beds = t === 'ed' ? fitBeds(run) : null, s = M.svc(t, x, y, t === 'ed' ? { beds: beds || P.ed_beds_default } : {}), cost = M.capitalOf(s);
  if (!M.canBuild(run, cost)) { hint(noMoney(cost), 5000); return false; }
  if (t === 'ed' && beds < P.ed_beds_default && G.tut == null) setTimeout(() => hint('Built at ' + fmt(beds) + ' beds, the most the money left allows. Free up money to make it bigger.', 4500), 0);
  if (run.started) { M.buildDuring(run, s, cost); hint(SVCNAME[t] + ' ordered: it opens in ' + Math.round(s.building / 4.33) + ' months.', 4000); }
  s.grow = 0; run.net.push(s); changed();
  arm(null); // one placement per pick: the tool lets go, so nothing is left following the pointer
  if (G.tut === 0 && t === 'ed') { select(s); tutGo(1); } else select(s);
  return true; }
// K7: a new emergency hospital starts at the default size, or the largest size the money left allows (never below the minimum)
function fitBeds(run) { let b = P.ed_beds_default; while (b - P.ed_beds_step >= P.ed_beds_min && !M.canBuild(run, M.capitalOf({ type: 'ed' }, b))) b -= P.ed_beds_step; return Math.max(P.ed_beds_min, b); }
const SVCNAME = { ed: 'Emergency hospital', ucc: 'Urgent care unit', hub: 'Planned care hub', care: 'Community care', gp: 'GP access' };
function noMoney(cost) { const run = G.run; return run.started ? 'Not enough in the capital fund (' + money(run.capital) + ') for ' + money(cost) + '. It grows by ' + money(run.fundPerYear) + ' each year.'
  : 'That needs ' + money(cost) + ' to build and only ' + money((run.mode === 'reform' ? run.fund : run.capBudget) - M.capitalSpent(run)) + (run.mode === 'reform' ? ' of this year\'s capital fund is left.' : ' of the build budget is left. Make something smaller or remove something.'); }
function setBeds(s, beds) { const run = G.run, extra = M.capitalOf(s, beds) - M.capitalOf(s);
  if (!run.started) { if (extra > 0 && !M.canBuild(run, extra)) { hint(noMoney(extra), 5000); return false; } s.beds = beds; return true; }
  if (beds <= s.beds) { s.beds = beds; s.bedsTo = null; s.bedsWait = 0; return true; }
  if (!M.canBuild(run, extra)) { hint(noMoney(extra), 5000); return false; }
  M.expandDuring(run, s, beds); hint('Extra beds ordered: they open in ' + Math.round(s.bedsWait / 4.33) + ' months.', 4000); return true; }
function nearestSite(x, y) { let best = null, bd = Math.max(30 / cam.z, 4); W.sites.forEach(p => { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }); return best; }
function siteFor(t, x, y, self) { const p = nearestSite(x, y);
  if (!p) { hint('Services go in towns. Pick one of the circled towns.', 3500); return null; }
  if (G.run.net.some(o => o !== self && o.type === t && Math.hypot(o.x - p.x, o.y - p.y) < .5)) { hint('There is already one in ' + (p.label || 'that town') + '. Pick another town.', 3500); return null; }
  return { x: p.x, y: p.y }; }
function moveSvc(s, x, y) { // planning phase only: services can be picked up and put down anywhere valid, free of charge
  if (!s.isNew) { hint('Real hospitals stay where they are. Close one and build elsewhere instead.', 4000); changed(); return; }
  const spot = siteFor(s.type, x, y, s); if (!spot) { changed(); return; }
  s.x = spot.x; s.y = spot.y; changed(); select(s); }
function removeSvc(s) { const run = G.run; if (reformLock() && (s.type === 'ed' || s.type === 'hub')) { hint(LOCKMSG, 5000); return; } if (locked()) { hint('No Executive: nothing can be opened, closed or changed until it returns.', 4000); return; } run.net.splice(run.net.indexOf(s), 1); select(null); changed(); }
function arm(t) { G.tool = t ? { t } : null; document.querySelectorAll('.tool').forEach(b => b.classList.toggle('armed', !!t && b.dataset.t === t)); if (t) select(null);
  if (G.tut != null) tutShow(); else if (t) { const first = !(G.seen = G.seen || {})[t]; G.seen[t] = 1;
    hint((first ? TOOLHELP[t] + ' ' : '') + (t === 'spec' ? 'Tap an emergency hospital to choose.' : 'Tap a circled town: you will see what it changes first.') + ' To cancel, tap the tool again, right-click or press Esc.', first ? 7000 : 4000); } else hint(''); }
const TOOLHELP = { ed: '<b>Emergency hospital:</b> a 24/7 emergency department with beds. Size it with the slider; specialist units go inside it.',
  ucc: '<b>Urgent care unit:</b> sees minor injuries nearby, which takes a little pressure off emergency departments.',
  spec: '<b>Departments:</b> a stroke unit, heart attack centre or major trauma centre inside an emergency hospital. Each takes its own patients and needs a big enough hospital.',
  hub: '<b>Planned care hub:</b> operations protected from emergency pressure, which keeps the waiting list moving.',
  care: '<b>Community care:</b> care home places and home care, so people fit to leave hospital can go home and free beds.',
  gp: '<b>GP access:</b> better access to a GP nearby trims emergency visits a little.' };
function buildTray() { $('#tools').innerHTML = tools().map(t => '<button class="tool" data-t="' + t.t + '">' + symSVG(t.t) + '<em>' + t.l + '</em><small>' + t.cost + '</small></button>').join(''); fit(); }

// ---------- detail sheet ----------
function select(s) { G.sel = s; if (s) sheetFor(s); else $('#sheet').hidden = true; }
function sheetFor(s, keep) { const el = $('#sheet'), run = G.run, R = run.R, h = R.h[s.id] || {}, A = run.A; let H = '<button class="x" data-a="close" aria-label="Close">×</button>';
  if (keep && el.contains(document.activeElement) && document.activeElement.tagName === 'BUTTON') return;
  if (s.type === 'ed') H += isCovid() ? covidSheet(s, h) : edSheet(s, h);
  else if (s.type === 'ucc') H += '<h2>Urgent care unit</h2><p>Sees ' + n('o:ucc:' + s.id, fmt(h.uccAtt || 0)) + ' minor injuries and illnesses a year from people within ' + n('miu_reach', P.miu_reach + ' minutes') + ', which avoids about ' + n('miu_avoid_per_att', fmt((h.uccAtt || 0) * P.miu_avoid_per_att)) + ' emergency department visits <span class="tag">speculative</span>. Costs ' + money(h.cost || 0) + ' a year.</p><div class="acts">' + rmBtn() + '</div>';
  else if (s.type === 'hub') H += '<h2>Planned care hub</h2><p>Treats ' + n('o:hub:' + s.id, fmt(h.yield || 0)) + ' planned patients a year, protected from emergency pressure. A full hub treats ' + n('hub_yield', fmt(P.hub_yield)) + '.' + ((h.yield || 0) < P.hub_yield * .98 ? ' Too few people live within ' + n('hub_reach', P.hub_reach + ' minutes') + ' for it to run full.' : '') + ' Costs ' + money(h.cost || 0) + ' a year.</p><div class="acts">' + rmBtn() + '</div>';
  else if (s.type === 'care') H += '<h2>Community care</h2><p>Adds ' + n('care_unit', fmt(P.care_unit)) + ' care home places and home care packages for people within ' + n('care_reach', P.care_reach + ' minutes') + '. Nearby hospitals discharge people sooner, which frees beds: ' + n('care_elasticity', '0.35% fewer delays') + ' for each 1% more care. The effect is modest. Costs ' + n('cost_care_unit', money(P.cost_care_unit)) + ' a year.</p><div class="acts">' + rmBtn() + '</div>';
  else if (s.type === 'gp') H += '<h2>GP access</h2><p>Better access and continuity for ' + n('o:gp:' + s.id, fmt(h.pop || 0)) + ' people within ' + n('gp_reach', P.gp_reach + ' minutes') + '. They make about ' + n('gp_per10', pct(P.gp_per10 * P.gp_points / 10, 1)) + ' fewer emergency department visits; the effect is small and capped at ' + n('gp_cap', pct(P.gp_cap)) + '. Costs ' + n('cost_gp', money(P.cost_gp)) + ' a year.</p><div class="acts">' + rmBtn() + '</div>';
  el.innerHTML = H; el.hidden = false; }
const UNIT = [null,
  { name: 'Stroke unit', does: 'Strokes reached within {stroke_max} get clot-busting treatment in time.' },
  { name: 'Heart attack centre', does: 'Major heart attacks reached within {stemi_max} get their artery opened in time.' },
  { name: 'Major trauma centre', does: 'Severe injuries do better at a centre treating at least {mtc_minvol} a year.' }];
function unitDoes(i) { return UNIT[i].does.replace('{stroke_max}', n('stroke_max', P.stroke_max + ' minutes')).replace('{stemi_max}', n('stemi_max', P.stemi_max + ' minutes')).replace('{mtc_minvol}', n('mtc_minvol', fmt(P.mtc_minvol))); }
function upgradePreview(s, k) { const run = G.run, key = [s.id, k, s.beds, run.net.length, run.net.map(x => unitsOf(x).join('') + ':' + x.beds + ':' + Math.round(x.x)).join(',')].join('|'); G.pvs = G.pvs || {}; if (G.pvs[key]) return G.pvs[key];
  const R0 = run.R, d = DEPTS.find(x => x.unit === k); s.u[k] = true; run.dirty = true; const R1 = M.runEval(run); delete s.u[k]; run.dirty = true; M.runEval(run);
  return (G.pvs[key] = { deaths: R0.deaths - R1.deaths, v0: d.val(R0), v1: d.val(R1), score: R1.score - R0.score }); }
function bedLine(s, h) { const run = G.run, b = s.bedsTo || s.beds;
  const build = run.started ? 'Extra beds cost ' + n('cap_bed', money(P.cap_bed)) + ' each from the capital fund and open after ' + n('build_weeks_minor', Math.round(P.build_weeks_minor / 4.33) + ' months') : 'Build ' + n('o:cap', money(M.capitalOf(s, b)));
  return build + ' · runs ' + n('o:cost:' + s.id, money(h.cost || 0)) + ' a year · serves about ' + n('o:pop:' + s.id, fmt(run.A && run.A.h[s.id] ? run.A.h[s.id].pop : 0)) + ' people'; }
// K9: a unit needs a hospital at least as big as the smallest real NI site running it today. A real hospital that runs the unit today
// (Reform's 2016 network) can add it at its own size: it is the site that really did, e.g. the Royal's major trauma centre from 26 Oct 2020.
const RUNS = { stroke: r => r[14] === true, heart: r => r[17] === true, trauma: r => r[19] === 'MTC' };
function unitMin(s, k) { const m = W.base.specMin[UNITK[k]], r = s.site && DATA.sites.find(x => x[0] === s.site); if (!(r && RUNS[k](r))) return m; if (!s.beds0) s.beds0 = s.beds; return Math.min(m, s.beds0); }
function edSheet(s, h) { const run = G.run, B = W.base, us = unitsOf(s), min = Math.max.apply(null, [P.ed_beds_min].concat(us.map(k => unitMin(s, k)))), cur = s.bedsTo || s.beds;
  let H = '<h2>' + (s.name ? esc(s.name) : 'Emergency hospital') + ' <span class="takes">' + ['ed'].concat(us).map(k => dSVG(k, 15)).join('') + '</span></h2>';
  H += '<p><b>Includes</b> a 24/7 emergency department and ' + fmt(s.beds) + ' acute beds' + (s.bedsWait ? ', rising to ' + fmt(s.bedsTo) + ' in ' + Math.max(1, Math.round(s.bedsWait / 4.33)) + ' months' : '') + (us.length ? ', with a ' + andList(us.map(k => UNITNAME[k])) : '') + '.' + (h.consNeed ? ' Needs about ' + n('o:cons:' + s.id, fmt(h.consNeed)) + ' emergency consultants and ' + n('o:nurses:' + s.id, fmt(h.nurseNeed)) + ' nurses.' : '') + '</p>';
  if (s.building > 0) H += '<p><span class="tag">being built</span> Opens in ' + Math.max(1, Math.round(s.building / 4.33)) + ' months.</p>';
  else if (s.off) H += '<p><span class="tag">24/7 cover suspended</span> Too few consultants for the rota (' + n('o:fill:' + s.id, pct(h.fill || 0)) + ' of the standard). It runs as urgent care for ' + s.off + ' more weeks.</p>';
  else if (h.occ != null) { // K10: one plain word that matches the ring (grey, amber, red), then the numbers behind it
    const lvl = h.occ >= 1 ? 2 : h.occ >= P.p12_occ0 ? 1 : 0, word = ['Coping', 'Stretched', 'Overwhelmed'][lvl];
    const beds = lvl === 2 ? 'needs about ' + n('o:occ:' + s.id, fmt(h.need || h.occ * s.beds), 'r') + ' beds a day but has ' + fmt(h.beds) + ' staffed, so patients queue for a bed' : 'beds ' + n('o:occ:' + s.id, pct(h.occ), lvl ? 'r' : '') + ' full' + (lvl ? ', where waits start to climb' : '');
    H += '<p><b class="lvl' + lvl + '">' + word + ':</b> ' + beds + '. ' + n('o:p12:' + s.id, pct(1 - h.inTime), h.p12 > .1 ? 'r' : '') + ' wait over 12 hours; ' + n('o:att:' + s.id, fmt(h.att)) + ' visits a year.' + (h.occ > P.p12_occ0 ? ' About ' + n('o:delayed:' + s.id, fmt(h.delayed)) + ' beds are held by people fit to leave but waiting for care.' : '') + '</p>';
    H += '<p>Emergency consultants: ' + (h.fill >= 1 ? 'a full rota (' + n('o:fill:' + s.id, pct(h.fill)) + ' of the standard: NI\'s consultants are shared across fewer emergency departments, so they go further)' : n('o:fill:' + s.id, pct(h.fill), h.fragile ? 'r' : '') + ' of a full rota' + (h.fragile ? ' <span class="tag">at risk</span>' : '')) + '.' + (us.length ? ' ' + specLine(s, h) : '') + '</p>'; }
  H += '<div class="beds"><label for="bs">Beds <b id="bv">' + fmt(cur) + '</b></label><input id="bs" type="range" data-a="bedslider" min="' + min + '" max="' + P.ed_beds_max + '" step="' + P.ed_beds_step + '" value="' + cur + '"><p class="fine" id="bprev">' + bedLine(s, h) + '</p></div>';
  H += '<h3>Departments</h3><div class="units">';
  ['stroke', 'heart', 'trauma'].forEach(k => { const i = UNITK[k], have = !!s.u[k], need = unitMin(s, k), small = cur < need, cost = P.cost_spec[i];
    let act = '', more = '';
    if (have) act = '<button class="act q" data-a="drop" data-u="' + k + '">Remove</button>';
    else if (!small && !s.building) { act = '<button class="act" data-a="add" data-u="' + k + '">Add</button>'; const pv = G.playing ? null : upgradePreview(s, k);
      if (pv) more = ' On your map: ' + DEPTS.find(d => d.unit === k).many + ' in time ' + pct(pv.v0) + ' → <b>' + pct(pv.v1) + '</b>' + (pv.deaths >= .5 ? ', about ' + fmt(pv.deaths) + ' fewer avoidable deaths a year' : '') + ', score ' + (pv.score >= 0 ? '+' : '−') + Math.abs(pv.score).toFixed(1) + '.'; }
    else if (small) more = ' Needs at least ' + fmt(need) + ' beds: the smallest NI hospital running one today' + (B.specSite[i] ? ' (' + esc(B.specSite[i]) + ')' : '') + ' has about that many.';
    H += '<div class="unit' + (have ? ' on' : '') + '">' + dSVG(k, 18) + '<div><b>' + UNIT[i].name + '</b> <span class="fine">' + n('cost_spec', money(cost) + '/yr') + (have ? ' · added' : '') + '</span><span class="d">' + unitDoes(i) + more + '</span></div>' + act + '</div>'; });
  H += '</div><div class="acts"><button class="act q" data-a="toucc">Downgrade to urgent care</button>' + rmBtn() + '</div>';
  return H; }
function tutEvent(k) { if (G.tut == null) return; if (k === 'resize' && G.tut === 1) tutGo(2); else if (k === 'unit' && G.tut <= 2 && G.tut >= 1) tutGo(3); }
function rmBtn() { return '<button class="act q" data-a="rm">' + (G.run.started ? 'Close' : 'Remove') + '</button>'; }
function specLine(s, h) { const b = []; if (s.u.stroke) b.push(n('o:strokes:' + s.id, fmt(h.strokes)) + ' strokes a year' + (h.strokeFast ? '' : ' (under ' + n('stroke_fastvol', fmt(P.stroke_fastvol)) + ', so a slower start)'));
  if (s.u.heart) b.push(n('o:stemi:' + s.id, fmt(h.stemi)) + ' heart attacks' + (h.heartOk ? '' : ' (under ' + n('stemi_minvol', fmt(P.stemi_minvol)) + ': too few to run)'));
  if (s.u.trauma) b.push(n('o:trauma:' + s.id, fmt(h.trauma)) + ' severe injuries' + (h.mtcOk ? '' : ' (under ' + n('mtc_minvol', fmt(P.mtc_minvol)) + ': no survival benefit)')); return 'Treats ' + b.join(', ') + '.'; }
let bsT = 0;
$('#sheet').addEventListener('input', e => { if (!e.target.matches('#bs')) return; const s = G.sel, run = G.run, v = +e.target.value; $('#bv').textContent = fmt(v);
  if (run.started) return; // during the run the order is placed on release
  if (!setBeds(s, v)) { e.target.value = s.beds; $('#bv').textContent = fmt(s.beds); return; }
  cancelAnimationFrame(bsT); bsT = requestAnimationFrame(() => { changed(); const h = run.R.h[s.id] || {}; $('#bprev').innerHTML = bedLine(s, h); }); });
$('#sheet').addEventListener('change', e => { if (!e.target.matches('#bs')) return; const s = G.sel, run = G.run, v = +e.target.value;
  if (run.started) { if (locked() || reformLock()) { hint('No Executive: nothing can be opened, closed or changed until it returns.', 4000); return sheetFor(s); } setBeds(s, v); }
  changed(); sheetFor(s); tutEvent('resize'); });
$('#sheet').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, s = G.sel, run = G.run;
  if (a === 'close') return select(null); if (!s) return; if (a.indexOf('cv-') === 0) return covidLever(s, a.slice(3)); if (a === 'rm') return removeSvc(s);
  if (locked()) return hint('No Executive: nothing can be opened, closed or changed until it returns.', 4000);
  if (reformLock() && s.type === 'ed') return hint(LOCKMSG, 5000);
  if (a === 'add') { const k = b.dataset.u; if ((s.bedsTo || s.beds) < unitMin(s, k)) return; s.u[k] = true; G.pvs = null; tutEvent('unit'); } if (a === 'drop') { delete s.u[b.dataset.u]; G.pvs = null; }
  if (a === 'toucc') { const u = M.svc('ucc', s.x, s.y); run.net[run.net.indexOf(s)] = u; changed(); return select(u); }
  changed(); sheetFor(s); });

// ---------- numbers: value, source and grade on tap ----------
const ruleTag = id => { const r = RULES[id]; if (!r) return ''; const sp = r.strength.toLowerCase() === 'speculative'; return 'Rule ' + esc(id) + ' <span class="tag' + (sp ? '' : ' s') + '">' + esc(r.strength) + '</span> ' + esc(r.rule); };
const gradeWord = { A: 'published NI figure', B: 'UK or international figure applied to NI', C: 'derived from published figures', D: 'assumption' };
function factHTML(key) {
  if (FIG[key]) { const f = FIG[key], v = f.value.indexOf('|') >= 0 ? f.value.split('|').join(' · ') : (isNaN(+f.value) ? f.value : (+f.value).toLocaleString('en-GB', { maximumFractionDigits: 4 }));
    return '<h3>' + esc(f.label) + '</h3><div class="v">' + esc(v) + ' <span style="font-size:15px;font-weight:400">' + esc(f.unit) + (f.year ? ', ' + esc(f.year) : '') + '</span></div><p><span class="g">' + esc(f.grade) + '</span>Grade ' + esc(f.grade) + ': ' + (gradeWord[f.grade] || '') + '</p><p>Source: ' + (f.source_link ? '<a href="' + esc(f.source_link) + '" target="_blank" rel="noopener">' + esc(f.source) + '</a>' : esc(f.source)) + '</p>' + (f.notes ? '<p>' + esc(f.notes) + '</p>' : '') + (f.rule ? '<p>' + ruleTag(f.rule) + '</p>' : ''); }
  const run = G.run, R = run.R, k = key.split(':'), h = k[2] ? R.h[k[2]] || {} : {}, fig = (id, t) => n(id, t || esc(FIG[id].label));
  const O = (label, value, how, rules) => '<h3>' + label + '</h3><div class="v">' + value + '</div><p><span class="g">C</span>Worked out by the model from the figures below.</p><p>' + how + '</p>' + rules.map(r => '<p>' + ruleTag(r) + '</p>').join('');
  switch (k[1]) {
    case 'score': { const S = R.parts; return '<h3>Headline score, this week</h3><div class="v">' + Math.round(R.score) + ' out of 120</div><p>' + fig('w_deaths', pct(P.w_deaths)) + ' avoidable deaths prevented (' + pct(S.deaths) + ') + ' + fig('w_time', pct(P.w_time)) + ' treated in time (' + pct(S.time) + ') + ' + fig('w_staff', pct(P.w_staff)) + ' staff (' + pct(S.staff) + ') + ' + fig('w_budget', pct(P.w_budget)) + ' budget (' + pct(S.budget) + '), times value for money (' + S.vfm.toFixed(2) + ', between ' + fig('vfm_min', P.vfm_min) + ' and ' + fig('vfm_max', P.vfm_max) + ').</p><p>Treated in time is the plain average of emergency care (' + pct(R.ed) + '), stroke, heart attack and trauma (' + pct(R.tc) + ') and planned care (' + pct(R.planned) + '). Value for money compares people treated in time per pound with today\'s real network. Your final score is the average over 10 years.</p><p><span class="g">D</span>The weights are a design choice, not evidence.</p><p>' + ruleTag('R36') + '</p>'; }
    case 'free': return O('Money ' + (R.free < 0 ? 'over budget' : 'left') + ' a year', money(Math.abs(R.free)), 'Budget ' + money(R.budget) + ' less running costs ' + money(R.cost) + '. The budget is what today\'s real network costs in this model, times ' + fig('budget_rebuild', P.budget_rebuild) + ', rising ' + fig('budget_topup', pct(P.budget_topup)) + ' a year. The whole health budget is ' + fig('budget_real', '£8,410m') + '; the game covers only the services on the map. Building is paid from the separate build budget.' + debtText(), ['R38', 'R39', 'R10']);
    case 'cap': { const run = G.run; return O(run.started ? 'Capital fund' : 'Build budget left', money(run.started ? run.capital : run.capBudget - M.capitalSpent(run)), 'The build budget, ' + money(run.capBudget) + ', is what it would cost to rebuild today\'s real network at the bank\'s prices: ' + fig('cap_ed', money(P.cap_ed)) + ' for an emergency department, ' + fig('cap_bed', money(P.cap_bed)) + ' a bed, ' + fig('cap_ucc', money(P.cap_ucc)) + ' an urgent care unit and ' + fig('cap_hub', money(P.cap_hub)) + ' a planned care hub. Removing something before Start refunds it in full. What is left at Start becomes a capital fund paid out over the 10 years (' + money(run.fundPerYear || 0) + ' a year once started). Services built during the run open after ' + fig('build_weeks_major', P.build_weeks_major + ' weeks') + ' (hospitals and hubs) or ' + fig('build_weeks_minor', P.build_weeks_minor + ' weeks') + '.', ['R38']); }
    case 'occ': return O('Beds full', pct(Math.min(h.occ, 9.99)), fmt(h.need) + ' beds needed each day against ' + fmt(h.beds) + ' staffed. Demand follows ' + fig('rate_bed', 'bed days by age') + ' for the people who use this hospital; beds need ' + fig('nurse_per_bed', P.nurse_per_bed + ' nurses each') + '.', ['R13', 'R11', 'R01']);
    case 'p12': return O('Waiting over 12 hours', pct(1 - h.inTime), 'Rises with the square of occupancy above ' + fig('p12_occ0', pct(P.p12_occ0)) + '. The curve is fitted so that today\'s real network gives the published ' + fig('p12_today', pct(P.p12_today, 1)) + '. Fitted to one year, so treat the size as rough.', ['R13']);
    case 'att': return O('Emergency department visits', fmt(h.att) + ' a year', 'From ' + fig('rate_ed', 'visits by age') + ' for nearby people, shared between hospitals by size and distance, less visits avoided by urgent care and GP access.', ['R01', 'R16a', 'R17']);
    case 'delayed': return O('Beds held by delayed discharges', fmt(h.delayed), 'NI has ' + fig('delayed_beds', fmt(P.delayed_beds)) + ' such beds today. The number moves with care capacity against need: ' + fig('care_elasticity', P.care_elasticity + '% per 1%') + '. Care need grows ' + fig('grow_care', pct(P.grow_care, 1)) + ' by 2036.', ['R15', 'R24']);
    case 'fill': return O('Consultant rota filled', pct(h.fill || 0), 'This department needs ' + (h.consNeed || 0).toFixed(1) + ' consultants: the larger of ' + fig('cons_floor', P.cons_floor) + ' or one per ' + fig('cons_per_att', fmt(P.cons_per_att)) + ' visits. NI has ' + fig('cons_pool', P.cons_pool) + ' to share. Below ' + fig('cons_fragile', pct(P.cons_fragile)) + ' a department can lose 24/7 cover.', ['R11', 'R12']);
    case 'cost': return O('Running cost', money(h.cost) + ' a year', fig('cost_ed_fixed', money(P.cost_ed_fixed)) + ' fixed, ' + fig('cost_ed_att', '£' + P.cost_ed_att) + ' a visit, ' + fig('cost_bed_day', '£' + fmt(P.cost_bed_day)) + ' a bed a day, specialist teams, locums, and a ' + fig('cap_rate', pct(P.cap_rate, 1)) + ' yearly charge on the building.', ['R10', 'R38']);
    case 'ucc': return O('Urgent care attendances', fmt(h.uccAtt || 0) + ' a year', fig('miu_avoidable', pct(P.miu_avoidable, 1)) + ' of emergency visits are avoidable; a unit in reach sees ' + fig('miu_capture', pct(P.miu_capture)) + ' of them, and ' + fig('miu_new', pct(P.miu_new)) + ' of its visits are new demand.', ['R16a']);
    case 'hub': return O('Planned patients treated', fmt(h.yield || 0) + ' a year', 'A hub adds ' + fig('hub_yield', fmt(P.hub_yield)) + ' a year when ' + fig('hub_pop', fmt(P.hub_pop)) + ' people live within ' + fig('hub_reach', P.hub_reach + ' minutes') + '.', ['R16']);
    case 'gp': return O('People covered', fmt(h.pop || 0), 'People within ' + fig('gp_reach', P.gp_reach + ' minutes') + ' by road.', ['R17', 'R01']);
    case 'strokes': return O('Strokes treated here', fmt(h.strokes) + ' a year', 'From ' + fig('rate_stroke', 'stroke rates by age') + ' for people nearest this unit. In time means within ' + fig('stroke_max', P.stroke_max + ' minutes') + '.', ['R02', 'R07']);
    case 'stemi': return O('Major heart attacks treated here', fmt(h.stemi) + ' a year', 'In time means within ' + fig('stemi_max', P.stemi_max + ' minutes') + ' of a heart centre that sees at least ' + fig('stemi_minvol', P.stemi_minvol) + ' a year.', ['R04', 'R08']);
    case 'trauma': return O('Severe injuries treated here', fmt(h.trauma) + ' a year', 'A centre needs ' + fig('mtc_minvol', P.mtc_minvol) + ' a year for the survival benefit: odds of death times ' + fig('mtc_odds', P.mtc_odds) + '.', ['R05']);
    case 'deaths': return O('Avoidable deaths', fmt(+k[2]), 'Long waits for a bed: one death for every ' + fig('nnh', P.nnh) + ' admitted patients delayed. Strokes, heart attacks and severe injuries not reached in time add ' + fig('stroke_miss_death', 'about 1 in 90') + ', ' + fig('stemi_miss_death', 'about 1 in 90') + ' and ' + fig('trauma_mortality', '1.5 in 100') + '. These are rough estimates from associations, not counts of real people.', ['R14', 'R02', 'R04', 'R05']);
    case 'amb': return O('Ambulance capacity lost to handovers', pct(+k[2]), 'NI lost ' + fig('handover_lost', pct(P.handover_lost)) + ' in 2025/26. The game scales this with the 12-hour share, and each point adds ' + fig('handover_min_per_pt', P.handover_min_per_pt + ' minutes') + ' to journeys to specialist centres, within ' + fig('handover_cap', P.handover_cap + ' minutes') + ' either way.', ['R21']);
    case 'pop': return O('People served', fmt(G.run.A.h[k[2]] ? G.run.A.h[k[2]].pop : 0), 'People share their visits between hospitals within half an hour of their nearest one, weighted by size and distance, so this is a share of nearby people, not a boundary.', ['R01', 'R28']);
    case 'cons': return O('Emergency consultants needed', fmt(h.consNeed), 'At least ' + fig('cons_floor', P.cons_floor) + ' for any 24/7 emergency department, or one for every ' + fig('cons_per_att', fmt(P.cons_per_att)) + ' visits if more. NI has ' + fig('cons_pool', P.cons_pool) + ' in all, about half the college standard, so every extra site thins the rota.', ['R11', 'R12']);
    case 'nurses': return O('Nurses needed', fmt(h.nurseNeed), fig('nurse_per_bed', P.nurse_per_bed) + ' per acute bed plus the emergency department team (' + fig('nurse_per_ed', P.nurse_per_ed) + ' for a department seeing ' + fig('nurse_ed_ref', fmt(P.nurse_ed_ref)) + ' visits).', ['R11', 'R26']);
    case 'dept': { const d = DEPT[k[2]], x = deptState(d), m = missOf(d.k), RU = { ed: ['R13', 'R06', 'R01'], stroke: ['R02', 'R07', 'R21'], heart: ['R04', 'R08', 'R21'], trauma: ['R05'], planned: ['R30', 'R16'] }[d.k];
      return O(d.name + ': treated in time', pct(x.v), 'They need ' + needsOf(d) + '. ' + (d.k === 'ed' ? 'In time means seen without waiting over 12 hours, which depends on free beds, and within ' + fig('ed_access_min', P.ed_access_min + ' minutes') + ' of an emergency department. ' : d.k === 'planned' ? 'In time means waiting under a year for planned care. ' : '') +
        'The strip compares this with ' + parName() + ' in the same year (' + pct(x.ref) + '): green at or above it, amber up to ' + fig('par_band', pct(P.par_band)) + ' below, red further below.' + (m && m.tot >= 1 ? ' About ' + fmt(m.tot) + ' a year are not treated in time' + (m.worst ? ', most in ' + esc(m.worst) + ' (' + fmt(m.wv) + ')' : '') + '.' : '') + ' The moving shapes show who goes where, not how many: rare types are drawn more often so they can be seen.', RU); }
    case 'covid': { const C = M.covidData(); return O('COVID patients in hospital', fmt(R.cov ? R.cov.beds : 0), 'The real number of COVID patients in NI hospitals this week (' + fig('covid_occ', 'the UK coronavirus dashboard') + '), shared between the open emergency hospitals by how many emergency patients each serves. You cannot change the waves: lockdowns and vaccines are already in them. You can change how full each hospital is when they arrive. Fewer people came to hospital for anything else: emergency visits ' + fig('covid_ed20', pct(P.covid_ed20)) + ' and other emergency bed use ' + fig('covid_bed20', '× ' + P.covid_bed20) + ' in 2020/21.', ['R40', 'R35']); }
    case 'cvdeaths': { const C = M.covidData(); return O('COVID deaths in hospital', fmt(+k[2]), 'Patients admitted with COVID (' + fig('covid_adm', 'real weekly admissions') + ') die at a rate fitted so that what NI really did gives NI\'s real hospital deaths to the end of 2021 (' + fig('covid_deaths', fmt(P.covid_deaths)) + ' deaths × ' + fig('covid_hosp_share', pct(P.covid_hosp_share, 1)) + ' in hospital): ' + pct(C.p, 1) + ' (the bank\'s rough figure is ' + fig('covid_fatality', pct(P.covid_fatality, 1)) + '). In a hospital over ' + fig('covid_occ_hi', pct(P.covid_occ_hi)) + ' full the odds of death are ' + fig('covid_or_hi', '× ' + P.covid_or_hi) + '; under ' + fig('covid_occ_lo', pct(P.covid_occ_lo)) + ', ' + fig('covid_or_lo', '× ' + P.covid_or_lo) + '. The study measured intensive care beds; the game uses each hospital\'s beds, because it does not model intensive care.', ['R42']); }
    case 'list': return O('Waiting list', fmt(+k[2]), 'Starts at ' + fig('list_today', fmt(P.list_today)) + ' and changes each week by new referrals less patients treated. Hospitals cancel operations above ' + fig('cancel_from', pct(P.cancel_from)) + ' full; hubs are protected.', ['R30', 'R16']);
  }
  return '<h3>No detail for this number</h3>'; }
function showFact(key) { $('#fact').innerHTML = '<button class="x" data-a="closefact" aria-label="Close">×</button>' + factHTML(key); $('#fact').hidden = false; }
document.addEventListener('click', e => { const f = e.target.closest('[data-f]'); if (f) { e.stopPropagation(); return showFact(f.dataset.f); }
  if (e.target.closest('[data-a="closefact"]') || (!$('#fact').hidden && !e.target.closest('#fact'))) $('#fact').hidden = true; }, true);

// ---------- cards ----------
function modal(html, wide) { $('#modal').innerHTML = '<div class="card' + (wide ? ' wide' : '') + '">' + html + '</div>'; $('#modal').hidden = false; $('#modal').scrollTop = 0; }
const closeModal = () => { $('#modal').hidden = true; };
function introCard() { document.body.classList.add('intro');
  const key = DEPTS.filter(d => !d.tier).map(d => dSVG(d.k, 15) + ' ' + d.many).join(' · ');
  modal('<h1>Catchment</h1><p>Rebuild Northern Ireland\'s health system on a blank map, then keep it running for 10 years. Close to people, or big enough to staff: you cannot have both everywhere.</p><p><b>To win:</b> get every kind of patient to the right hospital in time, and beat the score NI\'s real hospitals would get over the same 10 years.</p><p class="fine">' + key + '</p>' +
    '<button class="choice" data-a="tier" data-v="1"><b>Tier 1: Hospitals</b><span>Place emergency hospitals, urgent care and specialist centres. Planned care, social care and GPs run at today\'s levels.</span></button>' +
    '<button class="choice" data-a="tier" data-v="2"><b>Tier 2: The system</b><span>You also run planned care hubs, community care and GP access, and see patients flow between them.</span></button>' +
    '<button class="choice" data-a="reform"><b>Reform: 2016 to 2026</b><span>Start from Northern Ireland\'s real hospitals in 2016 and change them. Beat what would have happened if nothing changed.</span></button>' +
    (M.hasCovid() ? '<button class="choice" data-a="covid"><b>COVID-19: 2020 to 2022, in hindsight</b><span>NI\'s real hospitals meet the real waves of COVID patients. Choose where and when to pause planned care, open surge beds or close an ED. Beat both what NI did and carrying on as normal.</span></button>' : '') +
    '<button class="link" data-a="how">How to play</button><button class="link" data-a="method">Sources and method</button>'); }
function howCard() { const key = [['ed', '<b>Emergency hospital</b> 24/7 emergency department with beds. The shapes above it are the patients it takes.'], ['ucc', '<b>Urgent care unit</b> minor injuries; takes a little pressure off.'], ['hub', '<b>Planned care hub</b> operations protected from emergencies (Tier 2).'], ['care', '<b>Community care</b> gets people home, which frees beds (Tier 2).'], ['gp', '<b>GP access</b> trims emergency visits slightly (Tier 2).']];
  modal('<button class="x" data-a="closem" aria-label="Close">×</button><h2>How to play</h2><p><b>The goal:</b> get every kind of patient to a hospital that can treat them, in time, for 10 years, and beat the score NI\'s real hospitals would get with the same events.</p><div class="key">' + DEPTS.map(d => dSVG(d.k, 22) + '<span><b>' + d.name + '</b> ' + d.many + ' need ' + needsOf(d) + (d.tier ? ' (Tier 2)' : '') + '.</span>').join('') + '</div><ol><li><b>Read the strip at the top.</b> Each shape shows how many of those patients are treated in time, against NI\'s real hospitals in the same year: green ahead, amber a little behind, red well behind. Tap a shape to see which towns miss out.</li><li><b>Place services in towns.</b> Tap one in the strip below, then tap a circled town. Before Start you can drag anything to another town, resize it or remove it for a full refund.</li><li><b>Size hospitals and add departments.</b> Tap a hospital: the slider sets its beds. Add a stroke unit, heart attack centre or major trauma centre in any order; each needs a big enough hospital. The shapes above a hospital are the patients it takes.</li><li><b>Two budgets.</b> The build budget pays for building while you plan; what is left becomes a small capital fund for building later, which takes months. The yearly running budget pays to run everything. Overspending becomes debt, and too much debt ends the run.</li><li><b>Watch the shapes and the rings.</b> Shapes travel from towns to the hospital that treats them; a long trail means they passed a nearer hospital that could not. Red shapes are late, and red outlines beside a town are patients it cannot get treated in time. A hospital\'s ring fills with its beds: amber when waits start to climb, red and pulsing when there are more patients than beds.</li><li><b>Press Start</b> and keep it running for 10 years, with an event each year. In Reform, beat what would have happened if nothing changed.</li></ol>' + (M.hasCovid() ? '<p><b>COVID-19 mode.</b> NI\'s real hospitals from March 2020 to February 2022, with the real number of COVID patients each week (hollow rings). Pick a tool and tap a hospital: <b>pause planned care</b> frees the beds planned patients use but makes waits longer; <b>surge beds</b> add beds that need nurses from the same pool; <b>close an ED</b> sends its patients and staff to the others. COVID patients are more likely to die in a hospital over ' + n('covid_occ_hi', pct(P.covid_occ_hi)) + ' full. Beat both what NI did and carrying on as normal, each replayed in the same model. At the end, ask the game to find the best plan it can.</p>' : '') + '<p>Tap any underlined number to see its value, source and grade. Pinch or scroll to zoom.</p><div class="key">' + key.map(k => symSVG(k[0]) + '<span>' + k[1] + '</span>').join('') + '</div><button class="go" data-a="closem">Got it</button><button class="link" data-a="method">Sources and method</button>'); }
function methodCard() { const rows = Object.keys(RULES).map(id => RULES[id]), on = rows.filter(r => r.status.toLowerCase() === 'on'), off = rows.filter(r => r.status.toLowerCase() !== 'on'), B = W.base, g = { A: 0, B: 0, C: 0, D: 0 }; Object.keys(FIG).forEach(k => { g[FIG[k].grade] = (g[FIG[k].grade] || 0) + 1; });
  modal('<button class="x" data-a="closem" aria-label="Close">×</button><h2>Sources and method</h2>' +
    '<p><b>Data in use:</b> ' + esc(SOURCE) + '. ' + Object.keys(FIG).length + ' figures and ' + rows.length + ' rules.' + (G.notes && G.notes.length ? ' ' + esc(G.notes.join('; ')) + '.' : '') + '</p>' +
    '<p>The game holds no numbers of its own. Every value is a row in the master data bank, <code>bank/figures.csv</code> (' + fmt(G.bankRows || 0) + ' sourced rows; the game reads ' + Object.keys(FIG).length + ' of them), and every effect is a rule in <code>bank/rules.csv</code>. Tap any number to see the bank row behind it. Change a cell and the game changes.</p>' +
    '<p><b>Grades:</b> A published NI figure (' + g.A + '), B UK or international figure applied to NI (' + g.B + '), C derived (' + g.C + '), D assumption (' + g.D + ').</p>' +
    '<h3>Check against today</h3><p>With NI\'s real 2025/26 network placed on the map, the model gives ' + pct(B.backtest.p12, 1) + ' waiting over 12 hours (published ' + pct(P.p12_today, 1) + '; the curve is fitted to this), beds ' + pct(B.backtest.occ, 1) + ' full (published ' + pct(P.occ_today, 1) + ') and ' + fmt(B.backtest.delayed) + ' beds held by delayed discharges at the hospitals modelled. That is a calibration, not a test. The honest test, replaying 2016 to 2026, comes with Reform mode.</p>' +
    (M.hasCovid() ? covidMethod() : '') +
    '<h3>Rules in use</h3><div class="tw"><table><tr><th>Rule</th><th>What it says</th><th>Strength</th><th>Used for</th></tr>' + on.map(r => '<tr><td>' + esc(r.id) + '</td><td>' + esc(r.rule) + (r.formula && r.formula !== r.spec_formula ? ' <span class="fine">In this game: ' + esc(r.formula) + '</span>' : '') + (r.notes ? ' <span class="fine">' + esc(r.notes) + '</span>' : '') + '</td><td>' + (r.strength.toLowerCase() === 'speculative' ? '<span class="tag">speculative</span>' : esc(r.strength)) + '</td><td>' + esc(r.mechanic) + '</td></tr>').join('') + '</table></div>' +
    '<h3>Rules not in use</h3><p>' + off.map(r => '<b>' + esc(r.id) + '</b> ' + esc(r.rule) + ' (' + esc(r.status) + ': ' + esc(r.notes) + ')').join(' ') + '</p>' +
    '<h3>What the picture does not claim</h3><p>The moving dots picture who goes where; they are not counts. The coast, loughs and roads are simplified from Natural Earth; hill tints and the Republic\'s coast are decorative. Rebuild mode names no real hospital and gives no verdict on one. Theme: ' + esc(T.name) + '.</p>' +
    '<button class="go" data-a="closem">Close</button>', true); }
function debtText() { const run = G.run; return ' Overspending is allowed, but it is carried as debt with ' + n('debt_interest', pct(P.debt_interest)) + ' interest, ' + n('debt_repay_share', pct(P.debt_repay_share)) + ' of the debt is taken back from next year\'s budget, and if the debt passes ' + n('debt_floor', pct(P.debt_floor)) + ' of the yearly budget the Department steps in and the run ends.' + (run.debt > 0.5 ? ' Debt now: ' + money(run.debt) + (run.repay ? '; this year\'s budget is ' + money(run.repay) + ' lower to pay it back.' : '.') : ''); }
function deptNudge(y) { const run = G.run, py = run.par && run.par.years[y.year - 1]; if (!py) return '';
  let worst = null, gap = P.par_band; deptsOn().forEach(d => { if (d.k === 'planned') return; const g = py[d.yk] - y[d.yk]; if (g > gap) { gap = g; worst = d; } }); if (!worst) return '';
  const m = missOf(worst.k), verb = { ed: 'are waiting too long or travelling too far for an emergency department', stroke: 'are not reaching a stroke unit in time', heart: 'are not reaching a heart attack centre in time', trauma: 'are not reaching a major trauma centre that is busy enough' }[worst.k];
  return dSVG(worst.k, 14) + ' <b>' + worst.many[0].toUpperCase() + worst.many.slice(1) + (m && m.worst ? ' in ' + esc(m.worst) : '') + ' ' + verb + '</b>: ' + pct(y[worst.yk]) + ' in time, against ' + pct(py[worst.yk]) + ' for ' + parName() + '. ' + DEPT[worst.k].many[0].toUpperCase() + DEPT[worst.k].many.slice(1) + ' need ' + needsOf(worst) + '. '; }
function deptRows(y) { const py = G.run.par && G.run.par.years[y.year - 1]; return deptsOn().map(d => { const v = y[d.yk], r = py ? py[d.yk] : 0, st = v >= r - 1e-9 ? 'ok' : v >= r - P.par_band ? 'warn' : 'bad';
  return '<div class="row"><span class="lab">' + dSVG(d.k, 14) + ' ' + d.name + '</span><span class="val ' + st + '">' + pct(v) + ' <span class="fine">· ' + pct(r) + '</span></span></div>'; }).join(''); }
function why(y) { const R = G.run.R, A = G.run.A; let over = 0; A.eds.forEach(e => { if (R.h[e.id].occ > 1) over++; });
  if (over) return over + ' of your ' + A.eds.length + ' emergency hospitals had more patients than staffed beds, which is why ' + pct(y.p12) + ' waited over 12 hours.';
  if (A.far / A.popAll > .05) return fmt(A.far) + ' people live over an hour from an emergency hospital.';
  if (y.free < 0) return 'You overspent by ' + money(-y.free) + '. It is now debt: ' + money(G.run.repay) + ' comes off next year\'s budget, and ' + money(G.run.debt) + ' is still owed.' + (G.run.debt > P.debt_floor * G.run.budget * .6 ? ' Careful: the Department steps in at ' + money(P.debt_floor * G.run.budget) + '.' : '');
  if (y.planned < .5) return 'Planned care cannot keep up with referrals, so the waiting list reached ' + fmt(y.list) + '.';
  return 'Beds averaged ' + pct(y.occ) + ' full. Waits rise steeply above ' + pct(P.p12_occ0) + '.'; }
function yearCard() { const run = G.run, y = run.years[run.years.length - 1], e = run.ev, prev = run.years[run.years.length - 2];
  if (run.mode === 'reform') return reformYearCard(run, y); if (isCovid()) return covidYearCard(run, y);
  const py = run.par.years[y.year - 1], d = y.score - py.score;
  let H = '<h2>Year ' + y.year + ' review</h2><div class="big ' + (d >= 0 ? 'ok' : 'bad') + '">' + Math.round(y.score) + '<small>score this year' + (prev ? ' (' + (y.score >= prev.score ? '+' : '−') + Math.abs(Math.round(y.score - prev.score)) + ')' : '') + '</small></div>' +
    '<p><b>' + (d >= 0 ? 'Ahead of' : 'Behind') + ' NI\'s real hospitals</b>, which would score ' + Math.round(py.score) + ' this year with the same events.</p>' +
    (y.year === 1 && run.setupScore != null && run.par.setup ? '<p class="fine">Your set-up estimate was ' + Math.round(run.setupScore) + '. That was a calm week; a whole year adds winter and this year\'s event, so year scores come in lower. NI\'s real hospitals went from ' + Math.round(run.par.setup.score) + ' to ' + Math.round(py.score) + ' the same way.</p>' : '') +
    '<div class="rows"><div class="row head"><span class="lab">Treated in time</span><span class="val">you <span class="fine">· NI</span></span></div>' + deptRows(y) + '<div class="row"><span class="lab">Waited over 12 hours in an emergency department</span><span class="val">' + pct(y.p12) + '</span></div><div class="row"><span class="lab">Avoidable deaths (rough estimate)</span><span class="val">' + n('o:deaths:' + Math.round(y.deaths), fmt(y.deaths)) + '</span></div><div class="row"><span class="lab">Waiting list</span><span class="val">' + n('o:list:' + Math.round(y.list), fmt(y.list)) + '</span></div>' +
    (G.tier === 2 ? '<div class="row"><span class="lab">Ambulance capacity lost to handovers</span><span class="val">' + n('o:amb:' + y.amb.toFixed(3), pct(y.amb)) + '</span></div>' : '') +
    '<div class="row"><span class="lab">Money</span><span class="val">' + (y.free < 0 ? money(-y.free) + ' over' : money(y.free) + ' left') + '</span></div>' + (y.debt > 0.5 ? '<div class="row"><span class="lab">Debt carried ' + n('debt_floor', 'limit') + '</span><span class="val">' + money(G.run.debt + (G.run.repay || 0)) + '</span></div>' : '') + '</div><p>' + deptNudge(y) + why(y) + '</p>';
  if (e) { const opts = e.opts ? e.opts() : null; H += '<div class="event"><b>Year ' + run.year + ': ' + e.t + '</b><span>' + e.d() + ' ' + n(e.figs[0], 'source') + ' <span class="tag">speculative</span></span></div>' + (opts ? opts.map((o, i) => '<button class="choice" data-a="opt" data-v="' + i + '"><b>' + o[0] + '</b><span>' + o[1] + '</span></button>').join('') : '<button class="go" data-a="next">Start year ' + run.year + '</button>'); }
  else H += '<button class="go" data-a="next">Start year ' + run.year + '</button>';
  modal(H); }
function reformYearCard(run, y) { const b = run.baseline[y.year - 1], i = y.year, d = Math.round(y.score - b.score);
  modal('<h2>' + M.reformYearLabel(i) + ' review</h2><div class="big">' + (d >= 0 ? '+' : '−') + Math.abs(d) + '<small> points against leaving it as it was (' + Math.round(y.score) + ' vs ' + Math.round(b.score) + ')</small></div>' +
    '<div class="rows"><div class="row"><span class="lab">Waited over 12 hours (you · left alone · real)</span><span class="val">' + pct(y.p12) + ' · ' + pct(b.p12) + ' · ' + n('real_p12', run.real.p12[i].toFixed(1) + '%') + '</span></div>' +
    '<div class="row"><span class="lab">Outpatient waiting list (you · left alone · real)</span><span class="val">' + fmt(y.list) + ' · ' + fmt(b.list) + ' · ' + n('real_list', fmt(run.real.list[i])) + '</span></div>' +
    '<div class="row"><span class="lab">Avoidable deaths (you · left alone)</span><span class="val">' + fmt(y.deaths) + ' · ' + fmt(b.deaths) + '</span></div>' +
    '<div class="row"><span class="lab">Money</span><span class="val">' + (y.free < 0 ? money(-y.free) + ' over' : money(y.free) + ' left') + '</span></div></div><div class="rows"><div class="row head"><span class="lab">Treated in time</span><span class="val">you <span class="fine">· left alone</span></span></div>' + deptRows(y) + '</div><p>' + deptNudge(y) + why(y) + '</p>' +
    (M.lockedAt(run, run.week) ? '<p><span class="tag">no Executive</span> ' + LOCKMSG + '</p>' : '') + '<button class="go" data-a="next">Start ' + M.reformYearLabel(run.year) + '</button>'); }
function reformEnd(run) { const F = M.finalScore(run), d = F.score - run.baseFinal, yl = run.years[run.years.length - 1], b = run.baseline[run.baseline.length - 1];
  const verdict = d >= 5 ? 'You beat what would have happened.' : d >= 1 ? 'A little better than leaving it alone. In this system, that counts.' : d > -1 ? 'About the same as leaving it alone.' : 'Worse than leaving it alone.';
  modal('<h2>2016 to 2026</h2><div class="big">' + (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(1) + '<small> points against leaving it as it was (' + Math.round(F.score) + ' vs ' + Math.round(run.baseFinal) + ')</small></div><p><b>' + verdict + '</b></p>' +
    '<div class="rows"><div class="row"><span class="lab">12-hour waits in 2025/26 (you · left alone · real)</span><span class="val">' + pct(yl.p12) + ' · ' + pct(b.p12) + ' · ' + n('real_p12', run.real.p12[10].toFixed(1) + '%') + '</span></div>' +
    '<div class="row"><span class="lab">Outpatient list in March 2026 (you · left alone · real)</span><span class="val">' + fmt(yl.list) + ' · ' + fmt(b.list) + ' · ' + n('real_list', fmt(run.real.list[10])) + '</span></div></div>' +
    '<p class="fine">Rough first version. Left alone, the model\'s waiting list tracks the real one closely, because planned capacity is set to match its real 2016–2023 growth. Its 12-hour waits start far too high (about 14% in 2016/17 against a real 1%), because the bed-occupancy rule cannot explain the 2016–2026 rise. Scoring against the same model left alone cancels most of that bias. Real events other than the Executive gaps are not yet in the game.</p>' +
    '<button class="go" data-a="again">Play again</button><button class="link" data-a="method">Sources and method</button>'); }
// K4: whole numbers can hide a near miss (54 against 54), so the end card always gives the gap to one decimal place
function closeCall(mine, ref, dep) { if (dep) return ''; const d = mine - ref, g = Math.abs(d).toFixed(1);
  const head = d >= 0 ? (g === '0.0' ? 'Level with' : g + ' points ahead of') : (Math.round(mine) === Math.round(ref) ? 'Just ' : '') + g + ' points behind';
  return '<p><b>' + head + ' NI\'s real hospitals</b> (' + mine.toFixed(1) + ' against ' + ref.toFixed(1) + ')' + (d < 0 ? ', so the second star was missed.' : '.') + '</p>'; }
function endCard() { if (G.run.mode === 'reform') return reformEnd(G.run); if (isCovid()) return covidEnd(G.run); const run = G.run, F = M.finalScore(run), ys = run.years, yl = ys[ys.length - 1], A = run.A, reach = 1 - A.far / A.popAll, avgDelayed = ys.reduce((a, y) => a + y.delayed, 0) / ys.length;
  const dep = run.ended === 'department', par = run.par, beat = F.score >= par.final, py10 = par.years[par.years.length - 1];
  const allGreen = !dep && deptsOn().every(d => yl[d.yk] >= py10[d.yk] - 1e-9), stars = (dep ? 0 : 1) + (beat && !dep ? 1 : 0) + (beat && allGreen ? 1 : 0);
  const starRow = '<div class="stars" aria-label="' + stars + ' of 3 stars">' + [0, 1, 2].map(i => '<span class="' + (i < stars ? 'won' : '') + '">★</span>').join('') + '</div>' +
    '<ul class="fine starkey"><li class="' + (dep ? '' : 'won') + '">Keep it running for 10 years</li><li class="' + (beat && !dep ? 'won' : '') + '">Beat NI\'s real hospitals over the 10 years (' + Math.round(par.final) + ')</li><li class="' + (beat && allGreen ? 'won' : '') + '">…and in year 10 treat every type of patient in time at least as well as they would</li></ul>';
  modal((dep ? '<h2>The Department has stepped in</h2><p>Your debt passed ' + n('debt_floor', pct(P.debt_floor)) + ' of the yearly budget in year ' + yl.year + ', so the run ends here. The years you did not reach score nothing.</p>' : '<h2>Ten years on</h2>') + '<div class="big">' + Math.round(F.score) + '<small>final score, Tier ' + G.tier + ' · NI\'s real hospitals ' + Math.round(par.final) + '</small></div>' + starRow + closeCall(F.score, par.final, dep) + '<div class="rows"><div class="row head"><span class="lab">Year 10, treated in time</span><span class="val">you <span class="fine">· NI</span></span></div>' + deptRows(yl) + '</div><div class="badges">' + F.badges.filter(b => b.won).map(b => '<span class="badge" title="' + esc(b.why) + '">' + b.t + '</span>').join('') + '</div>' + (F.badges.some(b => !b.won) ? '<p class="fine">Badges still to win: ' + F.badges.filter(b => !b.won).map(b => b.t + ' ' + n(b.fig, 'rule')).join(', ') + '.</p>' : '') +
    '<div class="rows"><div class="row"><span class="lab">Avoidable deaths prevented ' + n('w_deaths', '× ' + P.w_deaths) + '</span><span class="val">' + pct(F.sDeaths) + '</span></div><div class="row"><span class="lab">Treated in time ' + n('w_time', '× ' + P.w_time) + '</span><span class="val">' + pct(F.time) + '</span></div><div class="row"><span class="lab">Staff ' + n('w_staff', '× ' + P.w_staff) + '</span><span class="val">' + pct(F.sStaff) + '</span></div><div class="row"><span class="lab">Budget balance ' + n('w_budget', '× ' + P.w_budget) + '</span><span class="val">' + pct(F.sBudget) + '</span></div><div class="row"><span class="lab">Value for money against today\'s network</span><span class="val">× ' + F.vfm.toFixed(2) + '</span></div></div>' +
    '<h3>What your map shows</h3><ul><li><b>Close or big.</b> You ran ' + A.eds.length + ' emergency hospital' + (A.eds.length === 1 ? '' : 's') + '; Northern Ireland has 10. ' + pct(reach) + ' of people lived within an hour of one.</li><li><b>Full beds make queues.</b> ' + pct(yl.p12) + ' waited over 12 hours in year 10 (' + n('p12_today', pct(P.p12_today, 1)) + ' in NI today), with about ' + fmt(avgDelayed) + ' beds a day held by people waiting for care.</li><li><b>Planned care pays for the rest.</b> The waiting list ended at ' + fmt(yl.list) + ' (' + n('list_today', fmt(P.list_today)) + ' today).</li></ul>' +
    '<p class="fine">The model applies published relationships; it does not predict a real hospital. Deaths are rough estimates.</p><button class="go" data-a="again">Play again</button><button class="link" data-a="method">Sources and method</button>'); }
$('#modal').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, run = G.run;
  if (a === 'tier') { closeModal(); startGame(+b.dataset.v); } else if (a === 'reform') { closeModal(); startGame(2, 'reform'); } else if (a === 'covid') { closeModal(); startGame(1, 'covid'); } else if (a === 'solve') { solveCard(); } else if (a === 'watch') { closeModal(); startGame(1, 'covid', G.solved && G.solved.best); } else if (a === 'solved') { solvedCard(); } else if (a === 'how') { G.back = !run; howCard(); } else if (a === 'method') { G.back = !run || $('#modal .big') ? $('#modal').innerHTML : G.back; methodCard(); }
  else if (a === 'closem') { if (!run) introCard(); else if (typeof G.back === 'string') { $('#modal').innerHTML = G.back; G.back = null; } else closeModal(); }
  else if (a === 'opt') { M.chooseOption(run, +b.dataset.v); closeModal(); resume(); } else if (a === 'next') { closeModal(); resume(); } else if (a === 'again') { G.run = null; G.parts = []; select(null); introCard(); } });
function resume() { M.runEval(G.run); G.playing = true; bar(); if (G.run.week < G.run.lockUntil) hint('No Executive: nothing can be opened, closed or changed for now.', 5000); }
const PAR = {}; // par runs depend on the tier and the run's events (its seed), so each is worked out once
// K15: each Rebuild draws a fresh order of events (flu still comes first). NI's real hospitals face the same events, so the target stays fair.
// The first Rebuild in a tier uses the fixed seed the trials use, so a first game is the one that has been tested.
const SEEDS = {}; function seedFor(tier) { const s = SEEDS[tier] == null ? 20261127 + tier : (Math.random() * 2147483647) | 0; SEEDS[tier] = s; return s; }
// K8: the guided start runs once; later games (and reloads) start with every patient type showing
const store = { get: k => { try { return localStorage.getItem('catchment.' + k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem('catchment.' + k, v); } catch (e) { /* storage blocked: remember for this visit only */ } } };
function startGame(tier, mode, plan) { document.body.classList.remove('intro'); G.tier = tier; G.focus = null; G.fresh = null; G.pvKey = null; G.newsAt = -1;
  if (mode === 'covid') return startCovid(plan);
  const seed = mode === 'reform' ? 20160401 : seedFor(tier); G.run = mode === 'reform' ? M.newReform(W, DATA, tier, seed) : M.newRun(W, tier, seed);
  if (mode !== 'reform') { G.run.par = PAR[tier + ':' + seed] || (PAR[tier + ':' + seed] = M.parRun(W, DATA, tier, seed)); if (!G.run.par.setup) G.run.par.setup = parSetup(tier, seed); }
  else { G.run.net.forEach(s => { s.beds0 = s.beds; }); G.run.par.setup = setupOf(G.run); } // Reform starts from the real 2016 network, so its set-up target is that network before any change
  const guided = mode !== 'reform' && !G.tutDone && store.get('tutDone') !== '1';
  G.reveal = guided ? { ed: true } : Object.fromEntries(DEPTS.map(d => [d.k, true]));
  G.playing = false; G.speed = 1; G.parts = []; cam.zf = 1; buildTray(); M.runEval(G.run); bar();
  if (mode === 'reform') { G.tut = null; hint('Spring 2016: these are NI\'s real hospitals. Tap one to change it, add services from the strip, then press <b>Start</b>. Beat what happens if nothing changes.', 9000); }
  else if (guided) { G.tut = 0; tutShow(); }
  else { G.tut = null; hint('New decade, new events. Build your network, then press <b>Start</b>. Beat NI\'s real hospitals over 10 years.', 6000); } }

// ---------- COVID mode: NI's real hospitals, March 2020 to February 2022, with the real waves (R35, R40 to R43) ----------
const cvDay = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const cvYear = y => y === 1 ? 'March 2020 to February 2021' : 'March 2021 to February 2022';
function covidBar(run, R, html) { const d = M.covidDate(Math.min(run.week, M.COVID_WEEKS - 1)), mon = d.toLocaleString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  html('#when', run.done ? 'Done<small>2020 to 2022</small>' : (run.started ? mon : 'Mar 2020') + '<small>' + (run.started ? 'Year ' + run.year + '<span class="l"> of 2</span>' : 'set up, then start') + '</small>');
  $('#cap').textContent = fmt(R.cov ? R.cov.beds : 0); html('#capL', 'COVID<span class="l"> in hospital</span>'); }
function covidNewsList() { const C = M.covidData(), nw = FIG.covid_news.value.split('|'), d = FIG.covid_dates.value.split('|'), wk = M.covidWeekOf;
  return [[C.wCurtail, cvDay(d[1]) + ': NI curtails non-urgent care. In your game, pausing planned care is your call: tap a hospital.'],
    [wk(nw[0]), cvDay(nw[0]) + ': the first lockdown. Fewer people come to hospital: emergency visits run about ' + pct(-P.covid_ed20) + ' lower this year.'],
    C.dh ? [C.dh[0], 'NI closes Daisy Hill\'s emergency department for now (' + esc(FIG.covid_dh_closed.value) + '). Yours stays open unless you close it.'] : null,
    [C.ng[0], cvDay(d[5]) + ': NI opens a Nightingale unit at Belfast City Hospital, ' + P.covid_ng_beds + ' beds, until ' + cvDay(d[6]) + '.'],
    [C.pauses[0][1], cvDay(d[2]) + ': NI restarts planned care.'],
    [wk(nw[1]), cvDay(nw[1]) + ': a second surge plan. Patients are rising again.'],
    [C.mtc, cvDay(FIG.mtc_opened.value) + ': the Royal\'s major trauma centre opens.'],
    [wk(nw[2]), cvDay(nw[2]) + ': vaccination starts. Its effect is already in the waves you see.'],
    [C.pauses[1][0], cvDay(d[3]) + ': the third surge. NI pauses planned care again.'],
    [C.pauses[1][1], cvDay(d[4]) + ': NI restarts planned care.']].filter(Boolean); }
function covidNews(w) { if (G.newsAt === w || !G.news) return; G.newsAt = w; const say = G.news.filter(x => x[0] === w).map(x => x[1]); if (say.length) hint('<b>What NI did.</b> ' + say.join(' '), 8000); }
const watching = () => isCovid() && G.run.kind === 'plan';
function covidLever(s, what) { const run = G.run;
  if (watching()) { hint('This is the best plan playing itself. Play again to make your own calls.', 4000); return; }
  if (what === 'pause') { s.pause = !s.pause; hint(s.pause ? 'Planned care paused at ' + esc(s.name) + ': its planned patients\' beds are free for emergencies, but ' + pct(P.covid_pause) + ' of its planned work stops.' : 'Planned care restarted at ' + esc(s.name) + '.', 4500); }
  if (what === 'surge') { const st = [0, P.covid_ng_beds, 2 * P.covid_ng_beds, P.covid_ng_max], i = st.indexOf(s.surge || 0); s.surge = st[(i + 1) % st.length];
    hint(s.surge ? s.surge + ' surge beds at ' + esc(s.name) + '. They need ' + fmt(s.surge * P.nurse_per_bed) + ' nurses from the same pool, so they help most while planned care is paused.' : 'Surge beds closed at ' + esc(s.name) + '.', 5000); }
  if (what === 'surge0') s.surge = 0;
  if (what === 'shut') { const open = run.net.filter(x => x.type === 'ed' && !x.shut).length; if (!s.shut && open <= 1) return hint('Keep at least one emergency department open.', 3000);
    s.shut = !s.shut; run.dirty = true; hint(s.shut ? esc(s.name) + '\'s emergency department is closed for now: its patients go to the next nearest, and its staff join the other hospitals.' : esc(s.name) + '\'s emergency department has reopened.', 5000); }
  changed(); sheetFor(s); }
function covidAct(t, x, y) { const run = G.run; let best = null, bd = 26 / cam.z; run.net.forEach(s => { if (s.type !== 'ed') return; const dd = Math.hypot(s.x - x, s.y - y); if (dd < bd) { bd = dd; best = s; } });
  if (!best) { hint('Tap a hospital.', 2500); return false; } select(best); covidLever(best, t); return true; }
function covidSheet(s, h) { const run = G.run, us = unitsOf(s), R = run.R, prec = R && R.cov && run.started ? M.covidWeek(run).prec : 0, dis = watching() ? ' disabled' : '';
  let H = '<h2>' + esc(s.name || 'Emergency hospital') + ' <span class="takes">' + ['ed'].concat(us).map(k => dSVG(k, 15)).join('') + '</span></h2>';
  if (s.shut) H += '<p><b class="lvl1">Emergency department closed for now.</b> Its patients go to the nearest open one, and its nurses and consultants join the other hospitals. It still sees minor injuries.</p>';
  else if (h.occ != null) { const lvl = h.occ >= 1 ? 2 : h.occ >= P.p12_occ0 ? 1 : 0, word = ['Coping', 'Stretched', 'Overwhelmed'][lvl];
    H += '<p><b class="lvl' + lvl + '">' + word + ':</b> beds ' + n('o:occ:' + s.id, pct(Math.min(h.occ, 9.99)), lvl ? 'r' : '') + ' full, with ' + n('o:covid', fmt(h.covid || 0)) + ' COVID patients. ' + n('o:p12:' + s.id, pct(1 - h.inTime), h.p12 > .1 ? 'r' : '') + ' wait over 12 hours.' +
      (h.covOR > 1 ? ' Over ' + n('covid_occ_hi', pct(P.covid_occ_hi)) + ' full, COVID patients here are more likely to die.' : h.covOR < 1 ? ' Under ' + n('covid_occ_lo', pct(P.covid_occ_lo)) + ' full, COVID patients here do a little better.' : '') + '</p>';
    H += '<p>' + (s.pause ? '<b>Planned care paused.</b> Frees about ' + fmt((h.needBase || 0) * P.covid_elec * (P.covid_pause - prec)) + ' beds, but ' + n('covid_pause', pct(P.covid_pause)) + ' of its planned work stops, so waits grow.' : '<b>Planned care running</b>' + (prec ? ', with precautions that cost ' + n('covid_prec', pct(P.covid_prec)) + ' of its work.' : '.')) +
      (s.surge ? ' <b>' + s.surge + ' surge beds</b> open: they need ' + fmt(s.surge * P.nurse_per_bed) + ' nurses from the same pool' + (R && R.staffed < 1 ? ', which is short, so every ward runs a little thinner' : '') + ', and cost ' + money(s.surge * M.bedYear) + ' a year.' : '') + '</p>'; }
  if (watching()) H += '<p class="fine">The best plan is playing itself, so these are its choices.</p>';
  H += '<div class="acts"><button class="act' + (s.pause ? ' cur' : '') + '" data-a="cv-pause"' + dis + '>' + (s.pause ? 'Restart planned care' : 'Pause planned care') + '</button>' +
    '<button class="act' + (s.surge ? ' cur' : '') + '" data-a="cv-surge"' + dis + '>Surge beds: ' + (s.surge || 0) + ' → ' + ([0, P.covid_ng_beds, 2 * P.covid_ng_beds, P.covid_ng_max][([0, P.covid_ng_beds, 2 * P.covid_ng_beds, P.covid_ng_max].indexOf(s.surge || 0) + 1) % 4]) + '</button>' +
    '<button class="act q" data-a="cv-shut"' + dis + '>' + (s.shut ? 'Reopen the ED' : 'Close the ED for now') + '</button></div>';
  return H; }
function covidRows(y, py, real) { const r = (lab, a, b, c) => '<div class="row"><span class="lab">' + lab + '</span><span class="val">' + a + ' <span class="fine">· ' + b + (c != null ? ' · ' + c : '') + '</span></span></div>';
  return r('COVID deaths in hospital', n('o:cvdeaths:' + Math.round(y.covDeaths || 0), fmt(y.covDeaths || 0)), fmt(py.covDeaths || 0)) +
    r('Avoidable deaths (rough: crowding, long waits, late care)', n('o:deaths:' + Math.round(y.deaths), fmt(y.deaths)), fmt(py.deaths)) +
    r('Beds full, on average', pct(y.occ), pct(py.occ), real && real.occ != null ? n('covid_occ_real', 'real ' + real.occ.toFixed(1) + '%') : null) +
    r('Waited over 12 hours', pct(y.p12), pct(py.p12)) + r('Planned patients waiting under a year', pct(y.planned), pct(py.planned)) +
    r('Waiting list', n('o:list:' + Math.round(y.list), fmt(y.list)), fmt(py.list), real && real.list != null ? n('covid_list', 'real ' + fmt(real.list)) : null) +
    r('Money', y.free < 0 ? money(-y.free) + ' over' : money(y.free) + ' left', py.free < 0 ? money(-py.free) + ' over' : money(py.free) + ' left'); }
function covidReal(i) { const C = M.covidData(), o = FIG.covid_occ_real.value.split('|').map(Number); return { occ: o[i], list: C.list[i] }; }
function covidYearCard(run, y) { const py = run.par.years[y.year - 1], d = y.score - py.score;
  modal('<h2>' + cvYear(y.year) + '</h2><div class="big ' + (d >= 0 ? 'ok' : 'bad') + '">' + y.score.toFixed(1) + '<small>score this year · what NI did ' + py.score.toFixed(1) + '</small></div>' +
    '<p><b>' + (Math.abs(d) < 0.05 ? 'Level with' : d >= 0 ? 'Ahead of' : 'Behind') + ' what NI did</b>, replayed in the same model with the same waves.</p>' +
    '<div class="rows"><div class="row head"><span class="lab"></span><span class="val">you <span class="fine">· NI did · real</span></span></div>' + covidRows(y, py, covidReal(y.year)) + '</div>' +
    '<div class="rows"><div class="row head"><span class="lab">Treated in time</span><span class="val">you <span class="fine">· NI did</span></span></div>' + deptRows(y) + '</div><p>' + deptNudge(y) + why(y) + '</p>' +
    '<button class="go" data-a="next">Carry on to March 2021</button>'); }
// Stars need you to beat both what NI did and carrying on as normal: in this model, which cannot see intensive care, carrying on scores a little higher than NI's real response
function covidStars(F, real, none, dep) { const bar = Math.max(real.final, none.final), beat = !dep && F.score > bar + 1e-9,
    fewer = beat && F.deaths <= Math.min(real.F.deaths, none.F.deaths) && F.covDeaths <= Math.min(real.F.covDeaths, none.F.covDeaths);
  const stars = (dep ? 0 : 1) + (beat ? 1 : 0) + (fewer ? 1 : 0);
  return '<div class="stars" aria-label="' + stars + ' of 3 stars">' + [0, 1, 2].map(i => '<span class="' + (i < stars ? 'won' : '') + '">★</span>').join('') + '</div>' +
    '<ul class="fine starkey"><li class="' + (dep ? '' : 'won') + '">Keep it running for the two years</li><li class="' + (beat ? 'won' : '') + '">Beat both what NI did (' + real.final.toFixed(1) + ') and carrying on as normal (' + none.final.toFixed(1) + ')</li><li class="' + (fewer ? 'won' : '') + '">…with fewer COVID deaths and fewer avoidable deaths than either</li></ul>'; }
function covidEnd(run) { const F = M.finalScore(run), C = M.covidData(), real = run.par, none = C.none, dep = run.ended === 'department', yl = run.years[run.years.length - 1];
  if (!watching()) G.mine = { score: F.score, F, planned: yl.planned };
  const r = (lab, a, b, c) => '<div class="row"><span class="lab">' + lab + '</span><span class="val">' + a + ' <span class="fine">· ' + b + ' · ' + c + '</span></span></div>';
  modal((dep ? '<h2>The Department has stepped in</h2><p>Your debt passed ' + n('debt_floor', pct(P.debt_floor)) + ' of the yearly budget, so the run ends here.</p>' : '<h2>' + (watching() ? 'The best plan, played out' : 'March 2020 to February 2022') + '</h2>') +
    '<div class="big">' + F.score.toFixed(1) + '<small>final score · what NI did ' + real.final.toFixed(1) + '</small></div>' + covidStars(F, real, none, dep) +
    '<div class="rows"><div class="row head"><span class="lab">Over the two years</span><span class="val">you <span class="fine">· NI did · carried on as normal</span></span></div>' +
    r('Score', F.score.toFixed(1), real.final.toFixed(1), none.final.toFixed(1)) +
    r('COVID deaths in hospital', fmt(F.covDeaths), fmt(real.F.covDeaths), fmt(none.F.covDeaths)) +
    r('Avoidable deaths (rough)', fmt(F.deaths), fmt(real.F.deaths), fmt(none.F.deaths)) +
    r('Planned patients waiting under a year, last year', pct(yl.planned), pct(real.years[real.years.length - 1].planned), pct(none.years[none.years.length - 1].planned)) +
    r('Waiting list, February 2022', fmt(yl.list), fmt(real.years[real.years.length - 1].list), fmt(none.years[none.years.length - 1].list)) + '</div>' +
    '<p class="fine">"What NI did" replays NI\'s real decisions in this model: planned care paused from 13 March to 1 June 2020 and from 8 January to 1 April 2021, the Nightingale unit, and Daisy Hill\'s emergency department closed from March to October 2020. "Carried on as normal" changes nothing. The model does not see intensive care, which is where pausing planned care mattered most (theatre staff moved there), so it undervalues NI\'s pauses: read the comparison as a lesson about beds and waiting lists, not a verdict. Real NI: ' + n('covid_deaths', fmt(P.covid_deaths * P.covid_hosp_share)) + ' COVID deaths in hospital to the end of 2021, and a waiting list of ' + n('covid_list', fmt(C.list[2])) + ' in March 2022.</p>' +
    '<button class="go" data-a="solve">' + (G.solved ? 'See the best plan the search found' : 'Find the best plan') + '</button><button class="go" data-a="again">Play again</button><button class="link" data-a="method">Sources and method</button>'); }
function solveCard() { if (G.solved) return solvedCard(); if (G.solving) return;
  modal('<h2>Looking for the best plan</h2><p>The search gives each hospital a rule: when to pause planned care, how many surge beds to open while paused, and whether to close its emergency department in a big wave. It plays the two years again for each change and keeps whatever scores better.</p><div class="big" id="solveN">0<small>plans tried</small></div><p class="fine" id="solveS"></p>');
  const it = M.covidSolve(W, DATA, 3); G.solving = true;
  (function step() { if (!G.solving) return; const t0 = performance.now(); let x = null;
    while (performance.now() - t0 < 35) { const nx = it.next(); if (nx.done) break; x = nx.value; if (x.done) break; }
    const el = $('#solveN'); if (x && el) { el.innerHTML = x.n + '<small>plans tried</small>'; $('#solveS').textContent = 'Best so far: ' + x.score.toFixed(1) + ' (what NI did: ' + M.covidData().real.final.toFixed(1) + ')'; }
    if (x && x.done) { G.solving = false; G.solved = x; return solvedCard(); }
    if (!el) { G.solving = false; return; } setTimeout(step, 0); })(); }
function planText(best) { const C = M.covidData(), groups = {}, names = {}; G.run.net.forEach(s => { if (s.type === 'ed') names[s.site] = s.name; });
  Object.keys(names).forEach(k => { const q = best[k] || { on: null, surge: 0, shut: 0 };
    let t = q.on == null ? 'keep planned care running throughout' : q.on <= 0 ? 'pause planned care from ' + cvDay(FIG.covid_dates.value.split('|')[1]) + ' to the end' : 'pause planned care while COVID patients fill more than ' + pct(q.on) + ' of their beds, and restart below ' + pct(q.on / 2);
    if (q.surge) t += ', opening ' + q.surge + ' surge beds while paused'; if (q.shut) t += '; close the emergency department while more than ' + fmt(q.shut) + ' COVID patients are in NI hospitals';
    (groups[t] = groups[t] || []).push(names[k]); });
  return '<ul>' + Object.keys(groups).map(t => '<li><b>' + andList(groups[t].map(esc)) + ':</b> ' + t + '.</li>').join('') + '</ul>'; }
function solvedCard() { const S = G.solved, C = M.covidData(), real = C.real, none = C.none, mine = G.mine;
  const r = (lab, a, b, c, d) => '<div class="row"><span class="lab">' + lab + '</span><span class="val">' + a + ' <span class="fine">· ' + b + ' · ' + c + (d != null ? ' · ' + d : '') + '</span></span></div>';
  modal('<h2>The best plan the search found</h2><div class="big">' + S.score.toFixed(1) + '<small>against ' + real.final.toFixed(1) + ' for what NI did' + (mine ? ' and ' + mine.score.toFixed(1) + ' for you' : '') + '</small></div>' + planText(S.best) +
    '<div class="rows"><div class="row head"><span class="lab"></span><span class="val">best <span class="fine">· NI did · as normal' + (mine ? ' · you' : '') + '</span></span></div>' +
    r('COVID deaths in hospital', fmt(S.F.covDeaths), fmt(real.F.covDeaths), fmt(none.F.covDeaths), mine ? fmt(mine.F.covDeaths) : null) +
    r('Avoidable deaths (rough)', fmt(S.F.deaths), fmt(real.F.deaths), fmt(none.F.deaths), mine ? fmt(mine.F.deaths) : null) +
    r('Planned patients waiting under a year, last year', pct(S.years[S.years.length - 1].planned), pct(real.years[real.years.length - 1].planned), pct(none.years[none.years.length - 1].planned), mine ? pct(mine.planned) : null) +
    r('Waiting list, February 2022', fmt(S.years[S.years.length - 1].list), fmt(real.years[real.years.length - 1].list), fmt(none.years[none.years.length - 1].list), mine ? fmt(mine.F.list) : null) + '</div>' +
    '<p class="fine">' + S.n + ' plans tried. This is the best the search found inside this model, not a verdict on what NI should have done. It knew the waves in advance; NI did not. The model does not see intensive care, and the main reason to pause planned care was to move theatre staff into intensive care, so it undervalues pausing. Staff off sick, care homes and testing are not modelled either. The plan is a rule per hospital, so a cleverer plan may exist. The waiting list barely differs between plans because it moves by at most rule R30\'s yearly limit; the cost of pausing shows in how many planned patients wait under a year.</p>' +
    '<button class="go" data-a="watch">Watch the best plan</button><button class="go" data-a="again">Play again</button><button class="link" data-a="method">Sources and method</button>'); }
function covidMethod() { const C = G.cv || (G.cv = M.covidCalibrate(W, DATA)), o = FIG.covid_occ_real.value.split('|').map(Number), ry = C.real.years;
  return '<h3>COVID mode check</h3><p>Replaying what NI did, the model\'s hospitals average ' + pct(ry[0].occ, 1) + ' full in the first year and ' + pct(ry[1].occ, 1) + ' in the second; the published acute occupancy was ' + o[1] + '% in 2020/21 and ' + o[2] + '% in 2021/22 (' + o[0] + '% in 2019/20, before COVID). The model starts too full, because it uses today\'s beds and demand rolled back to 2020. The death rate of COVID patients in hospital (' + pct(C.p, 1) + ') is fitted so that the replay gives NI\'s real hospital deaths to the end of 2021: a calibration, not a test. The waiting list reaches ' + fmt(ry[1].list) + ' (real ' + fmt(C.list[2]) + ' in March 2022); it moves by at most rule R30\'s yearly limit, and referrals fell in the pandemic, which the model does not know.</p>'; }
function startCovid(plan) { if (!G.cv) G.cv = M.covidCalibrate(W, DATA);
  G.run = M.newCovid(W, DATA, plan ? 'plan' : 'player', plan); G.run.par = G.cv.real; if (!G.cv.real.setup) G.cv.real.setup = setupOf(G.run);
  G.reveal = Object.fromEntries(DEPTS.map(d => [d.k, true])); G.tut = null; G.playing = false; G.speed = 1; G.parts = []; cam.zf = 1; G.news = covidNewsList(); buildTray(); M.runEval(G.run); bar();
  hint(plan ? 'The best plan the search found, playing itself. Press <b>Start</b> and watch where it pauses planned care (crossed-out bar) and opens surge beds (dashed square).'
    : 'March 2020: NI\'s real hospitals, days after the first case. Hollow rings are COVID patients, arriving on the real dates. Pick a tool below and tap a hospital to pause planned care, open surge beds or close its ED. Press <b>Start</b>, and beat both what NI did and carrying on as normal.', 11000); }

// ---------- input ----------
$('#play').addEventListener('click', () => { const run = G.run; if (!run || run.done) return; if (!run.started) { run.setupScore = run.R ? run.R.score : null; M.start(run); arm(null); select(null); if (G.tut != null) tutGo(4); else hint(''); /* K6: the set-up hint goes once the clock starts */ } G.playing = !G.playing; M.runEval(run); bar(); $('#play').classList.remove('pulse'); });
$('#speed').addEventListener('click', () => { G.speed = G.speed === 1 ? 3 : 1; bar(); });
$('#help').addEventListener('click', () => { G.wasPlaying = G.playing; G.playing = false; bar(); G.back = null; howCard(); });
$('#freeB').addEventListener('click', () => showFact('o:free')); $('#capB').addEventListener('click', () => showFact(isCovid() ? 'o:covid' : 'o:cap')); $('#scoreB').addEventListener('click', () => showFact('o:score'));
$('#hint').addEventListener('click', e => { if (e.target.closest('[data-a="skip"]')) tutEnd(); });
$('#tools').addEventListener('pointerdown', e => { const b = e.target.closest('.tool'); if (!b) return; G.drag = { t: b.dataset.t, X: e.clientX, Y: e.clientY, x0: e.clientX, y0: e.clientY, on: false, id: e.pointerId }; });
window.addEventListener('pointermove', e => { const d = G.drag; if (!d || e.pointerId !== d.id) return; d.X = e.clientX; d.Y = e.clientY; d.on = Math.hypot(d.X - d.x0, d.Y - d.y0) > 12 && d.Y < cam.h - $('#tray').offsetHeight && d.Y > $('#bar').offsetHeight; if (d.on) preview(d.t, nearestSite(wx(d.X), wy(d.Y))); });
window.addEventListener('pointerup', e => { const d = G.drag; if (!d || e.pointerId !== d.id) return; G.drag = null;
  if (d.on) { place(d.t, wx(d.X), wy(d.Y)); } else if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) <= 12) arm(G.tool && G.tool.t === d.t ? null : d.t); });
const ptrs = new Map(); let gest = null;
const cv = $('#c');
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { X: e.clientX, Y: e.clientY });
  if (ptrs.size === 1) gest = { X0: e.clientX, Y0: e.clientY, moved: false, cx: cam.cx, cy: cam.cy, svc: G.tool ? null : svcAt(e.clientX, e.clientY) }; else if (ptrs.size === 2) { const p = [...ptrs.values()]; gest = { pinch: Math.hypot(p[0].X - p[1].X, p[0].Y - p[1].Y), moved: true }; } });
cv.addEventListener('pointermove', e => { G.hover = { X: e.clientX, Y: e.clientY, on: e.pointerType === 'mouse' && !!G.tool }; if (G.hover.on) preview(G.tool.t, nearestSite(wx(e.clientX), wy(e.clientY))); if (!ptrs.has(e.pointerId) || !gest) return; ptrs.set(e.pointerId, { X: e.clientX, Y: e.clientY });
  if (ptrs.size === 2 && gest.pinch) { const p = [...ptrs.values()], dd = Math.hypot(p[0].X - p[1].X, p[0].Y - p[1].Y); zoomAt((p[0].X + p[1].X) / 2, (p[0].Y + p[1].Y) / 2, dd / gest.pinch); gest.pinch = dd; return; }
  const dx = e.clientX - gest.X0, dy = e.clientY - gest.Y0; if (!gest.moved && Math.hypot(dx, dy) > 7) gest.moved = true;
  if (gest.moved && gest.svc) { if (G.run.started) { if (!gest.warned) { gest.warned = true; hint('Once the clock is running, services stay where they are. Close one and build again instead.', 4000); } return; }
    G.moving = { s: gest.svc, X: e.clientX, Y: e.clientY }; return; }
  if (gest.moved && cam.zf > 1 && !gest.pinch) { cam.cx = gest.cx - dx / cam.z; cam.cy = gest.cy + dy / cam.z; clampCam(); } });
const endPtr = e => { const was = gest; ptrs.delete(e.pointerId); if (ptrs.size) return; gest = null;
  if (G.moving) { const mv = G.moving; G.moving = null; if (e.type !== 'pointercancel') moveSvc(mv.s, wx(e.clientX), wy(e.clientY)); return; }
  if (!was || was.moved || e.type === 'pointercancel') return; tap(e.clientX, e.clientY); };
// K5: where services crowd together (Belfast in Reform), a tap picks the emergency hospital first; tapping the same spot again steps through the others
function svcsAt(X, Y) { const run = G.run; if (!run) return []; return run.net.map(s => ({ s, d: Math.hypot(sx(s.x) - X, sy(s.y) - Y) })).filter(o => o.d < (o.s.type === 'ed' ? 26 : 20))
  .sort((a, b) => (b.s.type === 'ed') - (a.s.type === 'ed') || a.d - b.d).map(o => o.s); }
function svcAt(X, Y, cycle) { const c = svcsAt(X, Y); if (!c.length) return null; const i = cycle ? c.indexOf(G.sel) : -1; return i >= 0 ? c[(i + 1) % c.length] : c[0]; }
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr); cv.addEventListener('pointerleave', () => { if (G.hover) G.hover.on = false; });
cv.addEventListener('contextmenu', e => { if (G.tool) { e.preventDefault(); arm(null); } });
cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
function tap(X, Y) { const run = G.run; if (!run) return; const x = wx(X), y = wy(Y);
  if (G.tool) { if (place(G.tool.t, x, y) && G.tool && G.tool.t === 'spec') arm(null); return; }
  const best = svcAt(X, Y, true);
  select(best); if (best && svcsAt(X, Y).length > 1) hint('Several services here: tap again for the next one, or pinch to zoom in.', 2500); if (best && G.tut === 3) tutShow(); }
window.addEventListener('resize', () => { if (GEO) fit(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { $('#fact').hidden = true; if (G.tool) arm(null); else select(null); } });

// ---------- boot ----------
(async function boot() {
  try { const bank = await loadBank(); FIG = bank.figs; RULES = bank.rules; SOURCE = bank.source; G.notes = bank.notes; G.bankRows = bank.bankRows;
    M = CM.makeModel(FIG, RULES); P = M.P; W = M.makeWorld(DATA); M.calibrate(W, DATA); buildGeo(); buildTray(); fit(); introCard(); requestAnimationFrame(draw);
    window.__catchment = { G, M, W, cam, sx, sy, source: () => SOURCE, ready: true };
  } catch (err) { document.body.classList.remove('intro'); modal('<h2>The data bank could not be loaded</h2><p>' + esc(err.message) + '</p><p>Check the row named above in figures.csv or rules.csv, then reload.</p>'); console.error(err); }
})();
})();

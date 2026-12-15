// The 3D board: sets the scene up, owns the camera and its gestures, and draws only when something has changed.
//
// How it sits with the rest of the page:
//   - The flat map (the SVG) is still there. In 3D it is laid flat on the model's ground by a CSS transform that
//     follows the camera, with its land, water and roads made see-through. So every tap target, keyboard focus ring,
//     screen-reader label and mode overlay (trust areas, Seven Days' marks, an outbreak's spread) keeps working, and lines
//     up with the model. The 3D scene draws what the plan asks the model to show: land, towns, hospitals, pressure.
//   - The game's state is read after each draw (X.board.sync), never changed here.
//   - Which board a device gets: 3D when WebGL runs on real graphics hardware and frames stay quick; otherwise the 2D
//     map. `?board=2d` or `?board=3d` in the address, or the Theme setting, overrides the automatic choice.
(function () {
'use strict';
const X = window.CatchmentV1UI, state = X.state, M = window.CatchmentMotion, I = window.CatchmentIcons, Feel = window.CatchmentFeel, Sheet = window.CatchmentSheet, B = window.CatchmentBoard3D;
const $ = id => document.getElementById(id), svg = X.svg, stage = $('mapstage'), holder = $('board');
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const board = X.board = { active: false, ready: false, why: '' };
const FULL = X.view.full, DEG = Math.PI / 180, FOV = 30, TILT0 = 35, TILT_MIN = 20, TILT_MAX = 60;
let THREE = null, R = null, S = null, cam = null, things = null, labels = null;
// the camera: a point on the ground, a distance, a turn (0 = north up) and a tilt from straight down
const view = { x: FULL.width / 2, z: FULL.height / 2, d: 1500, az: 0, tilt: TILT0 }, inset = { r: 0, b: 0 };
// the home view is framed on Northern Ireland's own outline (with Rathlin), not on the flat map's whole sheet
const HOME = () => { if (!S) return FULL; const b = S.box, n = 9; return { x: b[0] - 4, y: b[1] - n, width: b[2] - b[0] + 8, height: b[3] - b[1] + n + 4 }; };
const NEAREST = 0.024; // the closest view: this many map units to a screen pixel (about five metres), close enough to pick out streets
let dirty = true, running = false, anims = [], homeD = 1500, lastDrag = -1e9, frameMs = [], lastT = 0;

// ---- which board?
const query = () => { const m = /[?&]board=(2d|3d)/.exec(location.search); return m ? m[1] : null; };
// real graphics hardware: WebGL without a performance caveat, and not a software renderer (SwiftShader, llvmpipe) standing in for one
function hardware() { try { const c = document.createElement('canvas'), gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) || c.getContext('webgl', { failIfMajorPerformanceCaveat: true }); if (!gl) return false; const ext = gl.getExtension('WEBGL_debug_renderer_info'), name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''; return !/swiftshader|llvmpipe|software|basic render/i.test(name); } catch (e) { return false; } }
function anyGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
const PAPER3D = /[?&]flow=paper3d/.test(location.search);
board.wanted = function () { const q = query(), theme = document.documentElement.dataset.theme || 'lowpoly';
  if (PAPER3D) { board.why = 'the paper-then-model experiment (?flow=paper3d)'; return (state.mode !== 'plan' || state.game === 'menu') && anyGL(); }
  if (q === '2d') { board.why = 'asked for in the address'; return false; } if (q === '3d') { board.why = 'asked for in the address'; return anyGL(); }
  if (theme === 'paper') { board.why = 'the paper map theme'; return false; }
  if (Feel.prefs.get('board') === '2d') { board.why = 'this device drew the model too slowly last time'; return false; }
  if (!hardware()) { board.why = 'no graphics hardware for WebGL'; return false; } board.why = 'WebGL on graphics hardware'; return true; };

// ---- colours come from the theme's variables, so a new theme recolours the model too
function colours() { const mix = (a, b, t) => { const A = new THREE.Color(a), Bc = new THREE.Color(b); return '#' + A.lerp(Bc, t).getHexString(); }, paper = css('--paper'), land = css('--land'), water = css('--water'), ink = css('--ink');
  return { paper, land, high: css('--land-high'), water, waterDeep: mix(water, ink, 0.18), town: css('--town'), road: css('--road'), ink, accent: css('--accent'), amber: css('--amber'), red: css('--red'), hot: css('--hot'), landmark: css('--landmark'), panel: css('--panel'),
    shore: css('--shore') || mix(land, '#E8DFC4', 0.6), haze: css('--haze') || mix(water, paper, 0.7), border: mix(ink, land, 0.25), sky: '#FFFBF2', ground: mix(paper, '#B9B09C', 0.5), sun: '#FFF4E0' }; }

// ---- start and stop
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = (window.CatchmentBase || '') + src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
// three.js, and with it the real geography the model draws as you zoom in (v1/detail.js: a separate file, like three.js, so the flat map never downloads it). The model still works without the geography.
function loadThree() { const geo = window.CatchmentDetail ? Promise.resolve() : script('detail.js').catch(() => {}); return (window.THREE ? Promise.resolve() : script('vendor/three.min.js')).then(() => geo, () => { throw new Error('three.js did not load'); }).then(() => window.THREE); }
board.start = function () { if (board.active || board.starting) return Promise.resolve(board.active); board.starting = true;
  return loadThree().then(T3 => { THREE = T3; if (!R) build(); activate(true); board.starting = false; return true; }).catch(e => { board.starting = false; board.why = e.message; activate(false); return false; }); };
board.stop = function () { activate(false); };
function build() {
  R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  holder.appendChild(R.domElement); R.domElement.setAttribute('aria-hidden', 'true');
  const C = board.colours = colours(); S = B.buildScene(THREE, X, window.CatchmentTerrain, C, { maxTexture: R.capabilities.maxTextureSize, anisotropy: Math.min(8, R.capabilities.getMaxAnisotropy()) }); board.detail = B.buildDetail ? B.buildDetail(THREE, X, S, C, board) : null; cam = new THREE.PerspectiveCamera(FOV, 1, 20, 9000);
  things = board.things = B.buildThings(THREE, X, S, C, board); labels = B.buildLabels ? B.buildLabels(X, S, board) : null; if (B.buildLandmarks) board.landmarks = B.buildLandmarks(THREE, X, S, C, board);
  board.scene = S; board.three = THREE; board.camera = cam; board.renderer = R; board.view = view; board.ready = true; board.shadows();
  R.domElement.addEventListener('webglcontextlost', ev => { ev.preventDefault(); board.why = 'the graphics context was lost'; activate(false); });
}
function activate(on) { const was = board.active; board.active = !!on && !!R; document.body.dataset.board = board.active ? '3d' : '2d'; holder.hidden = !board.active;
  if (board.active) { svg.setAttribute('viewBox', '0 0 ' + FULL.width + ' ' + FULL.height); svg.style.width = FULL.width + 'px'; svg.style.height = FULL.height + 'px'; resize(); if (!was) { home(true); restore(); } insets(true); invalidate(); }
  else { svg.style.transform = ''; svg.style.width = ''; svg.style.height = ''; X.view.set(X.view.full); }
  if (!board.active) { $('btnCompass').hidden = X.view.isFull(); $('btnTurnL').hidden = $('btnTurnR').hidden = true; } if (was !== board.active && state.game !== 'menu') X.draw(); if (board.onChange) board.onChange(board.active); }

// ---- the camera
const ground = new (function () { this.p = null; })();
function place() { const t = view.tilt * DEG, a = view.az * DEG; cam.position.set(view.x + view.d * Math.sin(t) * Math.sin(a), view.d * Math.cos(t), view.z + view.d * Math.sin(t) * Math.cos(a)); cam.up.set(0, 1, 0); cam.lookAt(view.x, 0, view.z);
  cam.near = Math.max(5, view.d * 0.05); cam.far = view.d * 6 + 3000; cam.updateProjectionMatrix();
  // the free part of the screen (not under the sheet) is where the model is centred
  const w = stage.clientWidth || 1, h = stage.clientHeight || 1, sh = new THREE.Matrix4().makeTranslation(-inset.r / w, inset.b / h, 0); cam.projectionMatrix.premultiply(sh); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(true); }
// where a screen point meets the ground (y = 0), in map units
function groundAt(cx, cy) { const r = stage.getBoundingClientRect(), v = new THREE.Vector3((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height * 2 - 1), 0.5).unproject(cam), o = cam.position, dy = v.y - o.y; if (Math.abs(dy) < 1e-6) return null; const t = -o.y / dy; if (t <= 0) return null; return { x: o.x + (v.x - o.x) * t, y: o.z + (v.z - o.z) * t }; }
board.ground = ev => groundAt(ev.clientX, ev.clientY) || { x: -1e6, y: -1e6 };
board.homeUnit = () => 2 * homeD * Math.tan(FOV / 2 * DEG) / (stage.clientHeight || 1);
board.unit = () => 2 * view.d * Math.tan(FOV / 2 * DEG) / (stage.clientHeight || 1); // map units to a screen pixel at the point looked at
board.project = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam), w = stage.clientWidth, h = stage.clientHeight; return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, front: v.z < 1 }; };
function clampView() { view.tilt = Math.max(TILT_MIN, Math.min(TILT_MAX, view.tilt)); view.d = Math.max(Math.min(homeD * 0.085, NEAREST * (stage.clientHeight || 800) / (2 * Math.tan(FOV / 2 * DEG))), Math.min(homeD * 1.25, view.d)); view.x = Math.max(-40, Math.min(FULL.width + 40, view.x)); view.z = Math.max(-40, Math.min(FULL.height + 40, view.z)); view.az = ((view.az + 180) % 360 + 360) % 360 - 180; }
// the distance and centre that fit a box of the map into the free part of the screen, at a given turn and tilt
function fit(b, az, tilt) { const keep = Object.assign({}, view), w = stage.clientWidth || 1, h = stage.clientHeight || 1, fw = Math.max(80, w - inset.r), fh = Math.max(80, h - inset.b), pad = Math.min(fw, fh) < 500 ? 0.97 : 0.92;
  view.az = az; view.tilt = tilt; view.x = b.x + b.width / 2; view.z = b.y + b.height / 2; const pts = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]];
  const span = () => { place(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; pts.forEach(p => { const s = board.project(p[0], 0, p[1]); x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y); }); return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; };
  let lo = 30, hi = 12000; for (let k = 0; k < 22; k++) { view.d = (lo + hi) / 2; const s = span(); if (s.w > fw * pad || s.h > fh * pad) lo = view.d; else hi = view.d; }
  view.d = hi; for (let k = 0; k < 3; k++) { const s = span(), r = stage.getBoundingClientRect(), a = groundAt(r.left + s.cx, r.top + s.cy), c = groundAt(r.left + fw / 2, r.top + fh / 2); if (a && c) { view.x += a.x - c.x; view.z += a.y - c.y; } }
  const out = { x: view.x, z: view.z, d: view.d, az, tilt }; Object.assign(view, keep); place(); return out; }
let glide = null, glideTo = null;
function fly(to, ms, instant) { if (glide) glide.stop(); glide = null; glideTo = to; const from = Object.assign({}, view); let daz = ((to.az - from.az + 540) % 360) - 180;
  if (instant || M.reduced() || document.hidden) { Object.assign(view, to); glideTo = null; clampView(); invalidate(); remember(); return; }
  glide = M.tween(ms || 500, e => { view.x = from.x + (to.x - from.x) * e; view.z = from.z + (to.z - from.z) * e; view.d = from.d * Math.pow(to.d / from.d, e); view.az = from.az + daz * e; view.tilt = from.tilt + (to.tilt - from.tilt) * e; invalidate(); if (e >= 1) { glide = null; glideTo = null; clampView(); remember(); settle(); } }, null, ms >= FLIGHT ? M.glideCurve : null); }
// `follow`: the camera is on the home view because the game put it there, so it keeps to the home view as the sheet or the window changes; any move by the player (or a focus on a trust area) lets go
let follow = true; board.following = () => follow;
const FLIGHT = M.T.flight || 1100; // the menu-to-mode flight
function home(instant, ms) { const flat = PAPER3D && state.mode === 'plan' && state.game !== 'menu', f = fit(HOME(), 0, flat ? FLAT : TILT0); if (flat) { follow = true; fly(f, 600, instant); return; } homeD = f.d; follow = true; fly(f, ms || 600, instant); }
board.home = home; board.fly = fly; board.fit = fit; board.gliding = () => !!glide;
// ---- experiment (?flow=paper3d, Run 3 item 10): plan on the paper map, then the map lifts into the model for the run and lies flat again for planning
board.flow = function (plan) { if (!PAPER3D) return; const want = board.wanted();
  if (want && !board.active && !board.starting) board.start().then(ok => { if (!ok || state.game === 'menu') return; const f = fit(HOME(), 0, TILT0); Object.assign(view, fit(HOME(), 0, FLAT)); place(); invalidate(); homeD = f.d; follow = true; fly(f, FLIGHT); });
  else if (!want && board.active && !folding) { folding = true; fly(fit(HOME(), 0, FLAT), 600); setTimeout(() => { folding = false; if (!board.wanted()) board.stop(); }, M.reduced() ? 0 : 620); } };
let folding = false; const FLAT = 3; /* degrees from straight down: the paper map's own view */
// a mode that opens on one area (Seven Days, a trust focus) is framed on it north-up: before 6 Dec 2026 it kept whatever angle the menu's slow turn had reached
board.frame = function (b, instant) { if (!b || b === FULL) { home(instant); return; } follow = false; const arriving = turning || state.game === 'menu'; fly(fit({ x: b.x, y: b.y, width: b.width, height: b.height }, arriving ? 0 : view.az, arriving ? TILT0 : view.tilt), arriving ? FLIGHT : 500, instant); };
board.isHome = () => { const f = fit(HOME(), 0, TILT0); return Math.abs(view.az) < 1 && Math.abs(view.tilt - TILT0) < 1.5 && Math.abs(view.d - f.d) / f.d < 0.04 && Math.hypot(view.x - f.x, view.z - f.z) < f.d * 0.03; };
// the game remembers the camera between visits
let remT = null; function remember() { clearTimeout(remT); remT = setTimeout(() => { if (board.active && state.game !== 'menu') Feel.prefs.set('camera', { x: Math.round(view.x), z: Math.round(view.z), k: +(view.d / homeD).toFixed(3), az: Math.round(view.az), tilt: Math.round(view.tilt) }); }, 400); }
function restore() { const c = Feel.prefs.get('camera'); if (!c || navigator.webdriver || typeof c.k !== 'number') return; Object.assign(view, { x: c.x, z: c.z, d: c.k * homeD, az: 0, tilt: c.tilt || TILT0 }); /* every visit starts north-up */ clampView(); follow = board.isHome(); }

// the flat map follows: X.view's moves become camera glides while the 3D board is on
const V = X.view, vTo = V.to, vSet = V.set, vIsFull = V.isFull;
V.to = function (b, instant) { if (!board.active) return vTo.call(V, b, instant); board.frame(b, instant); };
V.set = function (b) { if (!board.active) return vSet.call(V, b); board.frame(b, true); };
V.isFull = function () { return board.active ? true : vIsFull.call(V); };

// ---- insets: the sheet covers part of the screen; the model is centred in what is left
function insets(instant) { const side = Sheet.mode === 'side', gone = Sheet.state === 'gone', bar = $('menuBar'), menuB = state.game === 'menu' && bar && !bar.hidden && window.innerWidth < 700 ? bar.offsetHeight + 8 : 0;
  const want = { r: gone ? 0 : side ? Sheet.sizes()[Sheet.state === 'full' ? 'full' : Sheet.state === 'peek' || Sheet.state === 'hidden' ? 'peek' : 'half'] : 0, b: gone ? menuB : side ? 0 : Math.min(Sheet.sizes().half, Sheet.state === 'fit' ? Sheet.size : Sheet.sizes()[Sheet.state === 'full' ? 'half' : Sheet.state] || 0) + (state.game === 'menu' ? 0 : 76) };
  if (!board.active) return; if (Math.abs(want.r - inset.r) < 1 && Math.abs(want.b - inset.b) < 1) return; const from = Object.assign({}, inset);
  if (instant || M.reduced()) { Object.assign(inset, want); if (cam) { const f = fit(HOME(), 0, TILT0); homeD = f.d; if (turning) { if (spin) menuView(0); } else if (follow) fly(f, 0, true); } invalidate(); return; }
  M.tween(350, e => { inset.r = from.r + (want.r - from.r) * e; inset.b = from.b + (want.b - from.b) * e; invalidate(); if (e >= 1) { const f = fit(HOME(), 0, TILT0); homeD = f.d; if (turning) { if (spin) menuView(300); } else if (follow) fly(f, 350); } }); }
Sheet.on(() => insets(false));
function resize() { if (!R) return; const w = stage.clientWidth || 1, h = stage.clientHeight || 1; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, board.lowRes ? 1 : 2)); R.setSize(w, h, false); R.domElement.style.width = w + 'px'; R.domElement.style.height = h + 'px'; cam.aspect = w / h; const f = fit(HOME(), 0, TILT0); homeD = f.d; clampView(); invalidate(); }
/* the stage itself can change size without the window doing so (the top bar comes and goes with the menu): the canvas always follows it */
if (window.ResizeObserver) new ResizeObserver(() => { if (!board.active || !R) return; const c = R.domElement; if (Math.abs(c.clientWidth - stage.clientWidth) > 1 || Math.abs(c.clientHeight - stage.clientHeight) > 1) { insets(true); resize(); if (turning) { if (spin) menuView(0); } else if (follow) home(true); } }).observe(stage);
let rz = null; window.addEventListener('resize', () => { if (!board.active) return; clearTimeout(rz); rz = setTimeout(() => { insets(true); resize(); if (turning) { if (spin) menuView(0); } else if (follow) home(true); }, 60); });

// ---- drawing: only when something changed
function invalidate() { dirty = true; if (!running && board.active) { running = true; requestAnimationFrame(frame); } }
board.invalidate = invalidate; board.animate = f => { anims.push(f); invalidate(); }; // f(now, dt) returns false when it has finished
board.shadows = () => { if (R) { R.shadowMap.needsUpdate = true; invalidate(); } };
function overlay() { // lay the flat map on the ground: element (x, y) is the model's (x, 0, y)
  const w = stage.clientWidth, h = stage.clientHeight, m = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1), vp = new THREE.Matrix4().set(w / 2, 0, 0, w / 2, 0, -h / 2, 0, h / 2, 0, 0, 1, 0, 0, 0, 0, 1);
  const all = vp.multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse).multiply(m), e = all.elements; e[2] = 0; e[6] = 0; e[10] = 1; e[14] = 0; svg.style.transform = 'matrix3d(' + Array.from(e).map(v => +v.toFixed(6)).join(',') + ')'; }
function frame(now) { try { frameBody(now); } catch (e) { running = false; lastT = 0; throw e; } } // a throw must not stop the model redrawing for good
function frameBody(now) { const dt = Math.min(100, now - (lastT || now)), c0 = performance.now(); lastT = now;
  if (!board.active) { running = false; lastT = 0; return; }
  if (anims.length) { anims = anims.filter(f => f(now, dt) !== false); dirty = true; }
  if (things && things.tick(now, dt)) dirty = true;
  if (board.landmarks && board.landmarks.tick(dt)) dirty = true;
  if (dirty) { dirty = false; place(); overlay(); if (things) things.camera(view); if (board.detail) board.detail.camera(board.unit(), view); if (board.landmarks) board.landmarks.scale(board.unit()); R.render(S.scene, cam); board.frames = (board.frames || 0) + 1; if (labels) labels.place(); compass(); if (dt > 0 && dt < 100) { frameMs.push(dt); if (frameMs.length > 120) frameMs.shift(); } }
  costMs.push(performance.now() - c0); if (costMs.length > 600) costMs.shift();
  if (anims.length || dirty || (things && things.busy()) || (state.playing && state.mode !== 'plan' && !window.CatchmentMotion.reduced())) requestAnimationFrame(frame); else { running = false; lastT = 0; } }
const costMs = []; board.frameTimes = () => frameMs.slice(); board.frameCost = () => costMs.slice(); // the script time each frame took (drawing included up to the hand-over to the graphics card)
// a slow device is moved to the flat map (only when the choice was automatic), and told so once
board.probe = function () { if (query() || navigator.webdriver) return; let n = 0, sum = 0, last = 0; const step = t => { if (!board.active) return; if (last) { sum += t - last; n++; } last = t; invalidate(); if (n < 40) requestAnimationFrame(step); else { const avg = sum / n; if (avg > 34 && !board.lowRes) { board.lowRes = true; R.shadowMap.enabled = false; resize(); n = 0; sum = 0; last = 0; requestAnimationFrame(step); } else if (avg > 40) { Feel.prefs.set('board', '2d'); board.why = 'this device drew the model too slowly'; activate(false); if (X.say) X.say('Switched to the flat map: this device drew the 3D model too slowly. You can try it again in Settings.'); } } }; requestAnimationFrame(step); };

// ---- the compass is always there during play and turns with the camera; a tap eases back to north-up (and, when it is
// already north-up, back to all of Northern Ireland). The two buttons beside it turn the map a step at a time.
const TURN = 30; function turn(deg) { follow = false; fly(Object.assign({}, view, { az: (glideTo && glideTo.az != null ? glideTo.az : view.az) + deg }), 350); }
function compass() { const b = $('btnCompass'); if (!b) return; const show = state.game !== 'menu'; [b, $('btnTurnL'), $('btnTurnR')].forEach(e => { if (e.hidden === show) e.hidden = !show; }); const sv = b.querySelector('svg'); if (sv) sv.style.transform = 'rotate(' + (-view.az).toFixed(1) + 'deg)'; const north = Math.abs(view.az) < 1; if (b.dataset.north !== String(north)) { b.dataset.north = String(north); b.title = north ? 'All of Northern Ireland' : 'North up'; } }
$('btnCompass').addEventListener('click', () => { if (!board.active) return; if (Math.abs(view.az) >= 1) { fly(Object.assign({}, view, { az: 0 }), 450); return; } if (state.focus) X.setFocus(null); home(); });
$('btnTurnL').innerHTML = I.label('turnl', 'Turn the map left', true); $('btnTurnR').innerHTML = I.label('turnr', 'Turn the map right', true);
$('btnTurnL').addEventListener('click', () => { if (board.active) turn(TURN); }); $('btnTurnR').addEventListener('click', () => { if (board.active) turn(-TURN); });
function settle() { if (state.game !== 'menu') X.draw(); }
let settleT = null; const settleSoon = () => { clearTimeout(settleT); settleT = setTimeout(settle, 160); };

// ---- gestures. One finger pans; two fingers pinch to zoom, twist to turn and drag up or down to tilt.
// Mouse: drag pans, the wheel zooms, right-drag turns, Shift-drag tilts. Keys: arrows, + and −, Q and E, Shift-arrows tilt.
const pts = new Map(); let pan = null, two = null, moved = 0, coast = null;
const live = () => board.active, inMenu = () => state.game === 'menu'; // the menu's map is live too: turn it, zoom it, tap a landmark
// (heard on the way down, so a finger that lands on a hospital still counts as one of the two in a pinch)
stage.addEventListener('pointerdown', ev => { if (!live()) return; if (ev.target.closest && ev.target.closest('button')) return;
  // A phone's browser hands a touch to the nearest thing that can be pressed, which can be a possible site's ring on the ground
  // behind the building under the finger. The building wins: the press goes to the hospital the finger is actually on.
  { const ringEl = ev.isTrusted && things && !inMenu() && ev.target.closest && ev.target.closest('.site'); if (ringEl && !state.hospitals[ringEl.dataset.site]) { const r = stage.getBoundingClientRect(), hit = things.pick((ev.clientX - r.left) / r.width * 2 - 1, -((ev.clientY - r.top) / r.height * 2 - 1));
      if (hit && hit !== ringEl.dataset.site && state.hospitals[hit] && X.siteEls[hit]) { ev.stopPropagation(); ev.preventDefault(); const group = things.crowd(hit); if (group) { board.frame(group); return; } X.siteEls[hit].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: ev.clientX, clientY: ev.clientY })); window.dispatchEvent(new PointerEvent('pointerup', { clientX: ev.clientX, clientY: ev.clientY })); return; } } }
  pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); if (coast) { coast.stop = true; coast = null; } if (glide) { glide.stop(); glide = null; glideTo = null; } if (turning) spin = false; /* a touch stops the menu's slow turn */
  let onMark = ev.target.closest && ev.target.closest('.site, .health-bg');
  // a press on the selected hospital's building (not only on its mark on the ground) starts a bed drag, not a pan (ui/tools.js)
  if (!onMark && pts.size === 1 && things && X.siteDownExtra && state.mode === 'plan' && state.tab === 'hospitals' && state.sel && state.hospitals[state.sel]) { const r = stage.getBoundingClientRect(); if (things.pick((ev.clientX - r.left) / r.width * 2 - 1, -((ev.clientY - r.top) / r.height * 2 - 1)) === state.sel) { X.siteDownExtra(state.sel, ev, true); onMark = true; } }
  if (pts.size === 1 && onMark) { pan = null; moved = 0; }
  else if (pts.size === 1) { pan = { mode: ev.button === 2 || ev.ctrlKey ? 'turn' : ev.shiftKey ? 'tilt' : 'pan', g: groundAt(ev.clientX, ev.clientY), on: false, samples: [] }; moved = 0; }
  else if (pts.size === 2) { const a = Array.from(pts.values()); two = { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), ang: Math.atan2(a[1].y - a[0].y, a[1].x - a[0].x), my: (a[0].y + a[1].y) / 2 }; pan = null; if (X.cancelDrag) X.cancelDrag(); } }, true);
stage.addEventListener('contextmenu', ev => { if (live()) ev.preventDefault(); });
window.addEventListener('pointermove', ev => { if (!pts.has(ev.pointerId) || !board.active) return; const was = pts.get(ev.pointerId); pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (two && pts.size === 2) { lastDrag = performance.now(); if (!two.wait) { two.wait = true; requestAnimationFrame(twoFingers); } return; } // both fingers are read together, once a frame
  if (!pan) return; moved += Math.hypot(ev.clientX - was.x, ev.clientY - was.y); if (!pan.on) { if (moved < 6) return; pan.on = true; follow = false; document.body.classList.add('bar-away', 'map-moving'); }
  if (pan.mode === 'turn') view.az -= (ev.clientX - was.x) * 0.35; else if (pan.mode === 'tilt') view.tilt -= (ev.clientY - was.y) * 0.3;
  else { place(); const g = groundAt(ev.clientX, ev.clientY); if (pan.g && g) { view.x += pan.g.x - g.x; view.z += pan.g.y - g.y; } pan.samples.push([performance.now(), view.x, view.z]); if (pan.samples.length > 6) pan.samples.shift(); }
  clampView(); lastDrag = performance.now(); invalidate(); });
function twoFingers() { if (!two || pts.size !== 2) return; two.wait = false; follow = false; const a = Array.from(pts.values()), d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), ang = Math.atan2(a[1].y - a[0].y, a[1].x - a[0].x), my = (a[0].y + a[1].y) / 2, mxp = (a[0].x + a[1].x) / 2;
    const g0 = groundAt(mxp, my); if (two.d > 0 && d > 0) view.d *= two.d / d; let da = (ang - two.ang) / DEG; if (da > 180) da -= 360; if (da < -180) da += 360; view.az += da;
    const same = Math.abs(d - two.d) < 3 && Math.abs(da) < 1.2; if (same) view.tilt += (two.my - my) * 0.3; // both fingers moving together up or down: tilt
    clampView(); place(); const g1 = groundAt(mxp, my); if (g0 && g1 && !same) { view.x += g0.x - g1.x; view.z += g0.y - g1.y; clampView(); }
    two.d = d; two.ang = ang; two.my = my; invalidate(); }
function up(ev) { if (!pts.has(ev.pointerId)) return; if (two && two.wait && pts.size === 2) twoFingers(); pts.delete(ev.pointerId); if (pts.size < 2) two = null;
  if (pan && pan.on && pts.size === 0) { const s = pan.samples; if (pan.mode === 'pan' && s.length > 1 && !M.reduced()) { const a = s[0], b = s[s.length - 1], dt = Math.max(1, b[0] - a[0]); let vx = (b[1] - a[1]) / dt, vz = (b[2] - a[2]) / dt;
      if (performance.now() - b[0] < 80 && Math.hypot(vx, vz) / board.unit() > 0.25) { const g = coast = { stop: false }; board.animate((now, dt2) => { if (g.stop) return false; view.x += vx * dt2; view.z += vz * dt2; clampView(); const k = Math.exp(-dt2 / 220); vx *= k; vz *= k; if (Math.hypot(vx, vz) / board.unit() > 0.02) return true; coast = null; remember(); settleSoon(); return false; }); } }
    remember(); settleSoon(); }
  if (pts.size === 0) { pan = null; setTimeout(() => document.body.classList.remove('bar-away', 'map-moving'), 250); } }
window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
// the pointer over the ground: the possible site nearest to it is picked out (things.hover), once a frame at most
let hoverAt = null, hoverWait = false; stage.addEventListener('pointermove', ev => { if (!board.active || !things || state.mode !== 'plan' || inMenu()) return; hoverAt = { x: ev.clientX, y: ev.clientY }; if (hoverWait) return; hoverWait = true; requestAnimationFrame(() => { hoverWait = false; const g = groundAt(hoverAt.x, hoverAt.y); things.hover(g ? { x: g.x, z: g.y } : null); }); });
stage.addEventListener('pointerdown', ev => { if (!board.active || !things || state.mode !== 'plan' || inMenu()) return; const g = groundAt(ev.clientX, ev.clientY); things.hover(g ? { x: g.x, z: g.y } : null); });
V.dragged = (function (old) { return () => board.active ? performance.now() - lastDrag < 300 : (old ? old() : false); })(V.dragged);
board.dragged = () => performance.now() - lastDrag < 300;
function zoomAt(cx, cy, factor) { follow = false; place(); const g0 = groundAt(cx, cy); view.d /= factor; clampView(); place(); const g1 = groundAt(cx, cy); if (g0 && g1) { view.x += g0.x - g1.x; view.z += g0.y - g1.y; clampView(); } invalidate(); remember(); settleSoon(); }
stage.addEventListener('wheel', ev => { if (!live()) return; ev.preventDefault(); if (turning) spin = false; zoomAt(ev.clientX, ev.clientY, Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.01 : 0.0018))); }, { passive: false });
document.addEventListener('keydown', ev => { if (!live() || ev.altKey || ev.ctrlKey || ev.metaKey) return; if (turning) spin = false; const t = ev.target; if (t && t.closest && t.closest('input, select, textarea, [contenteditable]')) return; if (/^(dialog|settings|sheet)$/.test(document.body.dataset.layer || '')) return; /* a page or a question is open; the menu and a year-end panel leave the map live */
  const r = stage.getBoundingClientRect(), k = ev.key, onButton = t && t.closest && t.closest('button, [role=button], [tabindex]');
  if (k === '+' || k === '=') zoomAt(r.left + (r.width - inset.r) / 2, r.top + (r.height - inset.b) / 2, 1.25);
  else if (k === '-' || k === '_') zoomAt(r.left + (r.width - inset.r) / 2, r.top + (r.height - inset.b) / 2, 0.8);
  else if (k === 'q' || k === 'Q') turn(TURN);
  else if (k === 'e' || k === 'E') turn(-TURN);
  else if (k.indexOf('Arrow') === 0 && !onButton) { ev.preventDefault(); follow = false; if (ev.shiftKey && (k === 'ArrowUp' || k === 'ArrowDown')) { fly(Object.assign({}, view, { tilt: Math.max(TILT_MIN, Math.min(TILT_MAX, view.tilt + (k === 'ArrowUp' ? -8 : 8))) }), 300); return; }
    const step = view.d * 0.09, a = view.az * DEG, fx = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0, fz = k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0; const to = Object.assign({}, view, { x: view.x + (fx * Math.cos(a) + fz * Math.sin(a)) * step, z: view.z + (-fx * Math.sin(a) + fz * Math.cos(a)) * step }); fly(to, 300); } });

// ---- taps. A tap on a building selects its site (the flat tap target only covers its base). Zoomed right out,
// a tap on hospitals too close to tell apart glides in to them instead (semantic zoom).
let downAt = null;
stage.addEventListener('pointerdown', ev => { downAt = { x: ev.clientX, y: ev.clientY, t: performance.now() }; if (!live() || !things) return;
  if (inMenu()) return; const site = ev.target.closest && ev.target.closest('.site'); if (!site) return; const group = things.crowd(site.dataset.site); if (group) { ev.stopPropagation(); ev.preventDefault(); board.frame(group); } }, true);
// a tap on a landmark names it (in the menu, and in play when the tap lands on nothing else)
function landmarkAt(cx, cy) { if (!board.landmarks || !board.landmarks.root.visible || board.landmarks.shown() < 0.5) return null; const r = stage.getBoundingClientRect(); let best = null, bd = 30; board.landmarks.list.forEach(L => { if (!L.name) return; const p = board.project(L.x, L.y + 1.5, L.z), d = Math.hypot(p.x - (cx - r.left), p.y - (cy - r.top)); if (p.front && d < bd) { bd = d; best = { L, p }; } }); return best; }
let tipT = null; function landmarkTip(hit) { const tip = $('landmarkTip'); clearTimeout(tipT); if (!hit) { tip.hidden = true; return false; } tip.textContent = hit.L.name; tip.hidden = false; tip.style.transform = 'translate3d(' + Math.round(hit.p.x) + 'px,' + Math.round(hit.p.y - 14) + 'px,0) translate(-50%,-100%)'; tip.classList.remove('enter'); void tip.offsetWidth; tip.classList.add('enter'); tipT = setTimeout(() => { tip.hidden = true; }, 2600); return true; }
board.landmarkAt = landmarkAt; board.lit = ids => { if (board.active && things) things.lit(ids); };
stage.addEventListener('click', ev => { if (!live() || !things || !downAt || Math.hypot(ev.clientX - downAt.x, ev.clientY - downAt.y) > 8 || board.dragged()) return; const t = ev.target;
  if (inMenu()) { if (!(t.closest && t.closest('button'))) landmarkTip(landmarkAt(ev.clientX, ev.clientY)); return; }
  if (t.closest && (t.closest('button') || t.closest('.health-bg'))) return; const onSite = t.closest && t.closest('.site');
  const r = stage.getBoundingClientRect(), id = things.pick((ev.clientX - r.left) / r.width * 2 - 1, -((ev.clientY - r.top) / r.height * 2 - 1));
  if (onSite && (!id || id === onSite.dataset.site)) return;
  if (id && X.siteEls[id]) { ev.stopPropagation(); const group = things.crowd(id); if (group) { board.frame(group); return; } const e = X.siteEls[id]; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: ev.clientX, clientY: ev.clientY })); window.dispatchEvent(new PointerEvent('pointerup', { clientX: ev.clientX, clientY: ev.clientY })); return; }
  if (t === R.domElement || t === stage || t === holder) { if (!state.sel && !state.moving && landmarkTip(landmarkAt(ev.clientX, ev.clientY))) return; svg.dispatchEvent(new MouseEvent('click', { bubbles: false })); } }, true);
stage.addEventListener('dblclick', ev => { if (!live() || inMenu() || ev.target !== R.domElement) return; if (state.focus) X.setFocus(null); });

// ---- the game's state, after each draw
board.sync = function (plan) { if (!board.active || !things) return; things.sync(plan); if (labels) labels.sync(plan); invalidate(); };
// the menu: the live model, turning slowly until it is touched. Leaving the menu is one flight: north-up, down to the
// play view (or to the area in play), while the menu's buttons ease away and the game's bar and tray arrive.
let turning = false, spin = true; function menuView(ms) { const f = fit(HOME(), 0, 42); f.d *= window.innerWidth < 700 ? 1.06 : 1.16; f.az = view.az; fly(f, ms, !ms); }
board.menu = function (on) { if (!board.active) return; if (on !== turning) resize(); /* the bar comes and goes with the menu, so the stage changes height */ if (on && !turning) { turning = true; spin = true; follow = true; menuView(600); board.animate((now, dt) => { if (!turning || !board.active) return false; if (spin && !M.reduced() && !glide && !document.hidden && !pts.size) view.az += dt * 0.0022; return true; }); } else if (!on && turning) { turning = false; if (follow || !state.focus) home(false, FLIGHT); } insets(false); };
board.spinning = () => turning && spin;
X.onTheme = (function (old) { return t => { if (old) old(t); if (t !== 'paper') Feel.prefs.set('board', null); // choosing the model again in Settings gives a slow device another try
    const want = board.wanted(); if (want && !board.active) board.start(); else if (!want && board.active) board.stop(); }; })(X.onTheme);

new MutationObserver(() => { if (board.active) board.menu(!$('menu').hidden); }).observe($('menu'), { attributes: true, attributeFilter: ['hidden'] });
// ---- go
// the opening, once a session: the camera swoops down to the table and the landmarks pop up, in about two seconds.
// Any tap or key skips it. It is left out with reduced motion, and in automated checks unless ?opening=1 asks for it.
board.opening = function () { const asked = /[?&]opening=1/.test(location.search); let seen = false; try { seen = !!sessionStorage.getItem('catchment-opening'); sessionStorage.setItem('catchment-opening', '1'); } catch (e) { /* private browsing: play it */ }
  if (state.game !== 'menu' || M.reduced() || !board.landmarks || (!asked && (seen || navigator.webdriver))) { board.menu(state.game === 'menu'); return false; }
  insets(true); const to = fit(HOME(), 0, 42); to.d *= window.innerWidth < 700 ? 1.06 : 1.16; const from = { x: to.x, z: to.z, d: to.d * 1.9, az: -38, tilt: 58 }; Object.assign(view, from); board.landmarks.pop(0); board.opened = false; invalidate();
  const end = () => { if (board.opened) return; board.opened = true; if (tw) tw.stop(); board.landmarks.pop(1); Object.assign(view, { d: to.d, tilt: to.tilt, az: 0 }); window.removeEventListener('pointerdown', end, true); window.removeEventListener('keydown', end, true); invalidate(); board.menu(state.game === 'menu'); };
  const tw = M.tween(2000, e => { view.d = from.d * Math.pow(to.d / from.d, e); view.az = from.az * (1 - e); view.tilt = from.tilt + (to.tilt - from.tilt) * e; board.landmarks.pop(Math.max(0, (e - 0.35) / 0.65)); invalidate(); if (e >= 1) end(); });
  window.addEventListener('pointerdown', end, true); window.addEventListener('keydown', end, true); return true; };
if (board.wanted()) board.start().then(ok => { if (ok) { board.probe(); board.opening(); } }); else document.body.dataset.board = '2d';
})();

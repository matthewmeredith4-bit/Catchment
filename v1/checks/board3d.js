// Check for the 3D board (v1/ui/board3d/): it starts, lines up with the flat map's tap targets, shows hospitals as
// storeys by beds, answers every camera gesture within its limits, shows the same pressure as the flat map, does no
// drawing when nothing moves, and falls back to the 2D map when a device cannot run it.
// Run: node v1/checks/board3d.js      (the browser here draws WebGL in software, so the 3D board is asked for by address)
'use strict';
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../index.html');
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const view = page => page.evaluate(() => Object.assign({}, window.CatchmentV1UI.board.view));
const still = async page => { for (let i = 0; i < 60; i++) { const a = await view(page); await sleep(120); const b = await view(page); if (JSON.stringify(a) === JSON.stringify(b)) return b; } return view(page); };

(async () => {
  const browser = await chromium.launch({ args: GL }); const errors = [];
  const open = async (opts, query) => { const ctx = await browser.newContext(Object.assign({ deviceScaleFactor: 1 }, opts)); const page = await ctx.newPage(); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', e => errors.push(e.message)); await page.goto(URL + (query || '')); await page.waitForSelector('[data-mode=design]'); await sleep(1200); return { ctx, page }; };

  // ---- which board
  { const { ctx, page } = await open({ viewport: { width: 1280, height: 800 } });
    const b = await page.evaluate(() => ({ active: window.CatchmentV1UI.board.active, why: window.CatchmentV1UI.board.why, body: document.body.dataset.board }));
    ok(!b.active && b.body === '2d', 'with no graphics hardware the game picks the 2D map by itself (' + b.why + ')');
    await page.click('[data-mode=design]'); await page.click('#btnToday'); ok(await page.isVisible('[data-site=antrim]'), 'and the 2D map works there'); await ctx.close(); }
  { const { ctx, page } = await open({ viewport: { width: 1280, height: 800 } }, '?board=2d'); ok(!(await page.evaluate(() => window.CatchmentV1UI.board.active)), '?board=2d keeps the flat map'); await ctx.close(); }

  // ---- desktop, 3D
  { const { ctx, page } = await open({ viewport: { width: 1280, height: 800 } }, '?board=3d');
    const b = await page.evaluate(() => ({ active: window.CatchmentV1UI.board.active, canvas: !!document.querySelector('#board canvas'), body: document.body.dataset.board }));
    ok(b.active && b.canvas && b.body === '3d', 'the 3D board starts when asked for');
    const az0 = (await view(page)).az; await sleep(700); const az1 = (await view(page)).az; ok(az1 !== az0, 'on the menu the model turns slowly on the table');
    await page.click('[data-mode=design]'); await sleep(900); const home = await still(page);
    ok(Math.abs(home.az) < 0.5 && Math.abs(home.tilt - 35) < 0.5, 'into a mode the camera settles north up, tilted 35° (turn ' + home.az.toFixed(1) + '°, tilt ' + home.tilt.toFixed(1) + '°)');
    // the flat map's tap targets lie on the model
    const off = await page.evaluate(() => { const X = window.CatchmentV1UI, st = document.getElementById('mapstage').getBoundingClientRect(); let worst = 0; X.E.map.sites.forEach(s => { const e = X.siteEls[s.id]; if (e.style.display === 'none') return; const r = e.getBoundingClientRect(), p = X.px(s.lon, s.lat), q = X.board.project(p[0], 0, p[1]); worst = Math.max(worst, Math.hypot(r.left + r.width / 2 - st.left - q.x, r.top + r.height / 2 - st.top - q.y)); }); return worst; });
    ok(off < 3, 'every site\'s tap target sits on its place on the model (worst ' + off.toFixed(1) + ' px off)');
    await page.click('[data-site=antrim]'); ok(await page.evaluate(() => !!window.CatchmentV1UI.state.hospitals.antrim && window.CatchmentV1UI.state.sel === 'antrim'), 'one click on a ring on the model builds a hospital there and selects it');
    await sleep(900); let st = await page.evaluate(() => window.CatchmentV1UI.board.things.state().drawn.antrim); ok(!!st, 'building there puts a hospital on the model');
    await page.click('#btnToday'); await sleep(1000);
    const storeys = await page.evaluate(() => { const X = window.CatchmentV1UI, d = X.board.things.state().drawn, out = { wrong: [], max: ['', 0], min: ['', 99] }; Object.keys(X.state.hospitals).forEach(id => { const w = X.state.hospitals[id], beds = w.general + w.icu + w.maternity + w.surgical, want = beds > 0 ? Math.max(1, Math.round(beds / 100)) : 1; if (!d[id] || d[id].storeys !== want) out.wrong.push(id); if (d[id] && d[id].storeys > out.max[1]) out.max = [id, d[id].storeys, beds]; if (d[id] && d[id].storeys < out.min[1]) out.min = [id, d[id].storeys, beds]; }); return out; });
    ok(storeys.wrong.length === 0, 'each hospital stands one storey for every 100 staffed beds (' + (storeys.wrong.join(', ') || 'all right') + ')');
    ok(storeys.max[1] > storeys.min[1] + 3, 'the biggest is clearly taller than the smallest (' + storeys.max.join(' ') + ' beds against ' + storeys.min.join(' ') + ')');
    // gestures
    const box = await page.evaluate(() => { const r = document.getElementById('mapstage').getBoundingClientRect(); return { x: r.left + (r.width - 380) / 2, y: r.top + r.height / 2 }; });
    let a = await still(page); await page.mouse.move(box.x, box.y); await page.mouse.wheel(0, -400); let v = await still(page); ok(v.d < a.d * 0.8, 'the wheel zooms in (distance ' + Math.round(a.d) + ' → ' + Math.round(v.d) + ')');
    a = v; await page.mouse.move(box.x - 150, box.y + 150); await page.mouse.down(); await page.mouse.move(box.x - 50, box.y + 100, { steps: 6 }); await page.mouse.up(); v = await still(page); ok(Math.hypot(v.x - a.x, v.z - a.z) > 20 && Math.abs(v.d - a.d) < 1, 'a drag pans');
    a = v; await page.mouse.move(box.x - 150, box.y + 150); await page.mouse.down({ button: 'right' }); await page.mouse.move(box.x - 50, box.y + 150, { steps: 6 }); await page.mouse.up({ button: 'right' }); v = await still(page); ok(Math.abs(v.az - a.az) > 10, 'a right-drag turns the model (' + Math.round(v.az - a.az) + '°)');
    await page.keyboard.down('Shift'); await page.mouse.move(box.x - 150, box.y + 150); await page.mouse.down(); await page.mouse.move(box.x - 150, box.y - 400, { steps: 8 }); await page.mouse.up(); v = await still(page); const hi = v.tilt;
    await page.mouse.move(box.x - 150, box.y - 200); await page.mouse.down(); await page.mouse.move(box.x - 150, box.y + 500, { steps: 8 }); await page.mouse.up(); await page.keyboard.up('Shift'); v = await still(page);
    ok(hi <= 60.01 && hi > 50 && v.tilt >= 19.99 && v.tilt < 30, 'Shift-drag tilts, and only between 20° and 60° (' + hi.toFixed(0) + '° and ' + v.tilt.toFixed(0) + '°)');
    await page.mouse.move(box.x, box.y);
    for (let i = 0; i < 30; i++) await page.mouse.wheel(0, -600); v = await still(page); const closest = v.d; for (let i = 0; i < 30; i++) await page.mouse.wheel(0, 600); v = await still(page);
    /* 14 Dec 2026: the closest view is now street level (about five metres to a pixel), where buildings and trees show; it was a view of one hospital */
    ok(closest > 20 && closest < 60 && v.d < home.d * 1.3, 'zoom stops at street level and at a little beyond all of NI (' + Math.round(closest) + ' to ' + Math.round(v.d) + ')');
    await page.evaluate(() => document.activeElement && document.activeElement.blur()); a = await still(page); await page.keyboard.press('q'); v = await still(page); ok(Math.abs(Math.abs(v.az - a.az) - 30) < 1 || Math.abs(Math.abs(v.az - a.az) - 330) < 1, 'Q turns it by key');
    await page.keyboard.press('+'); const z = await still(page); ok(z.d < v.d, '+ zooms by key');
    ok(await page.isVisible('#btnCompass') && await page.isVisible('#btnTurnL') && await page.isVisible('#btnTurnR'), 'the compass and the two turn buttons are always there during play'); const t0 = Date.now(); const before = await still(page); await page.click('#btnCompass'); await sleep(150); const mid = await view(page); v = await still(page);
    ok(Math.abs(v.az) < 0.5 && Math.abs(v.d - before.d) / before.d < 0.03, 'a tap on the compass eases back to north-up, keeping the zoom'); ok(Math.abs(mid.az) > 0.5, 'by a glide, not a jump');
    await page.click('#btnCompass'); v = await still(page); ok(Math.abs(v.az) < 0.5 && Math.abs(v.tilt - 35) < 0.5 && Math.abs(v.d - home.d) / home.d < 0.03, 'a second tap goes back to all of NI');
    await page.click('#btnTurnL'); v = await still(page); const turned = v.az; await page.click('#btnTurnR'); await page.click('#btnTurnR'); v = await still(page); ok(Math.abs(turned - 30) < 1 && Math.abs(v.az + 30) < 1, 'the turn buttons turn the map a step each way (' + Math.round(turned) + '°, ' + Math.round(v.az) + '°)');
    a = v; await page.keyboard.down('Control'); await page.mouse.move(400, 300); await page.mouse.down(); await page.mouse.move(520, 300, { steps: 6 }); await page.mouse.up(); await page.keyboard.up('Control'); v = await still(page); ok(Math.abs(v.az - a.az) > 20, 'Ctrl-drag turns the map (' + Math.round(v.az - a.az) + '°)');
    a = v; await page.mouse.move(400, 300); await page.mouse.down({ button: 'right' }); await page.mouse.move(340, 300, { steps: 6 }); await page.mouse.up({ button: 'right' }); v = await still(page); ok(Math.abs(v.az - a.az) > 10, 'right-drag turns the map (' + Math.round(v.az - a.az) + '°)');
    await page.click('#btnCompass'); await still(page); await page.click('#btnCompass'); await still(page);
    // 6 Dec 2026: markers stand at their true positions, at a width on screen fixed by their beds band, at every zoom
    const marks = () => page.evaluate(() => { const X = window.CatchmentV1UI, T = X.board.things, d = T.state().drawn, out = {}; Object.keys(d).forEach(id => { const st = X.E.map.sites.find(k => k.id === id), p = X.px(st.lon, st.lat); out[id] = { px: d[id].px, grouped: d[id].grouped, off: Math.hypot(d[id].x - p[0], d[id].z - p[1]) }; }); return { m: out, groups: Object.values(T.groups()).map(g => g.ids), labels: Array.from(document.querySelectorAll('.board-label.count.on')).map(e => e.textContent) }; });
    const m0 = await marks(), bad = [], sizes = {}; let levels = 0;
    for (let step = 0; step < 6; step++) { for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -260); await still(page); const m = await marks(); levels++;
      Object.keys(m.m).forEach(id => { const k = m.m[id]; if (k.grouped) return; if (k.off > 0.01) bad.push(id + ' is ' + k.off.toFixed(2) + ' from its site'); if (k.px < 13.9 || k.px > 28.1) bad.push(id + ' is ' + k.px.toFixed(1) + ' px'); if (sizes[id] != null && Math.abs(sizes[id] - k.px) > 0.05) bad.push(id + ' changed from ' + sizes[id].toFixed(1) + ' to ' + k.px.toFixed(1) + ' px'); sizes[id] = k.px; }); }
    ok(Object.keys(sizes).length >= 10 && !bad.length, 'while zooming, every hospital marker stays on its site and keeps its width, 14 to 28 px by beds (' + Object.keys(sizes).length + ' hospitals over ' + levels + ' zoom levels' + (bad.length ? '; ' + bad.slice(0, 3).join('; ') : '') + ')');
    await page.click('#btnCompass'); await still(page);
    ok(m0.groups.length >= 1 && m0.labels.length === m0.groups.length && m0.labels[0] === String(m0.groups[0].length), 'from far away, hospitals too close to tell apart are one marker with a count (' + m0.groups.map(g => g.length + ': ' + g.join(' + ')).join('; ') + ')');
    { const at = await page.evaluate(() => { const X = window.CatchmentV1UI, G = Object.values(X.board.things.groups())[0], r = document.getElementById('mapstage').getBoundingClientRect(), p = X.board.project(G.x, G.y + 2, G.z); return { x: r.left + p.x, y: r.top + p.y, n: G.ids.length }; });
      await page.mouse.click(at.x, at.y); await still(page); const m = await marks(), biggest = Math.max(0, ...m.groups.map(g => g.length)); ok(biggest < at.n && (await page.evaluate(() => window.CatchmentV1UI.state.sel)) === null, 'a tap on a group glides in until its hospitals stand apart (' + at.n + ' → ' + (biggest || 1) + ')'); await page.click('#btnCompass'); await still(page);
      const home = (await marks()).groups.length, cause = await page.evaluate(() => { const L = window.CatchmentV1UI.board.landmarks.list, c = L.find(k => /Causeway/.test(k.name)), o = L.find(k => /Dunluce/.test(k.name)); return { c: c.g.visible && c.g.scale.x > 0.5, o: o.g.visible && o.g.scale.x > 0.5 }; });
      ok(cause.c && !cause.o, 'at the home view the Causeway is shown and the other landmarks wait for a zoom (' + JSON.stringify(cause) + ')');
      await page.keyboard.press('+'); await still(page); const split = (await marks()).groups.length; ok(home >= 1 && split === 0, 'groups hold at the home view (' + home + ') and split at the first step of zoom (' + split + ')'); await page.click('#btnCompass'); await still(page); await page.click('#btnCompass'); await still(page); }
    // nothing is drawn when nothing moves
    await sleep(900); const f0 = await page.evaluate(() => window.CatchmentV1UI.board.frames); await sleep(700); const f1 = await page.evaluate(() => window.CatchmentV1UI.board.frames); ok(f1 === f0, 'with nothing moving the board draws no frames (' + (f1 - f0) + ' in 0.7 s)');
    // ---- pressure: the model shows what the flat map shows
    await page.click('#btnPlay'); await page.waitForSelector('#btnSkip:not([hidden])', { timeout: 180000 }); if (await page.isVisible('#bannerOk')) await page.click('#bannerOk');
    let checked = 0, mismatch = [], reds = 0, queues = 0, vans = 0;
    for (const day of [20, 200, 380, 800, 1500, 3000]) { await page.evaluate(d => { const X = window.CatchmentV1UI; X.state.playing = false; X.state.day = d; X.draw(); }, day); await sleep(250);
      const r = await page.evaluate(() => { const X = window.CatchmentV1UI, d = X.board.things.state().drawn, out = { n: 0, bad: [], reds: 0, queues: 0, vans: 0, labels: 0 }; const T = X.board.things, flatOf = k => { const c = X.siteEls[k].getAttribute('class'); return / hot/.test(c) ? 3 : / red/.test(c) ? 2 : / amber/.test(c) ? 1 : 0; }, keys = {}; Object.keys(X.dayMarks).forEach(k => { if (X.dayMarks[k].text && d[k]) { const G = T.groupOf(k); keys[G ? G.lead : k] = 1; } });
        Object.keys(d).forEach(id => { const G = T.groupOf(id); if (G && G.lead !== id) { out.n++; return; } /* a group shows its worst member's colour and the group's totals, once */ const ids = G ? G.ids : [id], flat = Math.max(...ids.map(flatOf)), ms = ids.map(k => X.dayMarks[k]).filter(Boolean), m = ms.length === ids.length ? { vans: ms.reduce((q, k) => q + k.vans, 0), queue: ms.reduce((q, k) => q + k.queue, 0) } : null; out.n++; if (!m) { out.bad.push(id + ' has no mark'); return; }
          if (d[id].level !== flat) out.bad.push(id + ' roof ' + d[id].level + ' flat ' + flat); if (d[id].vans !== Math.min(6, m.vans) || d[id].queue !== Math.min(30, m.queue)) out.bad.push(id + ' vans or queue'); if (flat >= 2) out.reds++; out.queues += d[id].figures; if (d[id].figures !== Math.min(12, Math.ceil(m.queue / 25))) out.bad.push(id + ' figures'); out.vans += d[id].vans; });
        const st = X.board.things.state(); if (st.people !== out.queues || st.vans !== out.vans) out.bad.push('figures drawn ' + st.people + '/' + st.vans); out.labels = document.querySelectorAll('.board-label.pressure').length; const texts = Object.keys(keys).length; if (out.labels !== texts) out.bad.push('labels ' + out.labels + ' of ' + texts); return out; });
      checked += r.n; mismatch = mismatch.concat(r.bad.map(b => 'day ' + day + ': ' + b)); reds += r.reds; queues += r.queues; vans += r.vans; }
    ok(checked > 60 && mismatch.length === 0, 'on six days of a run every hospital\'s roof colour, queue and held ambulances match the flat map (' + checked + ' hospital-days' + (mismatch.length ? '; ' + mismatch.slice(0, 4).join('; ') : '') + ')');
    ok(reds > 0 && vans > 0, 'and there was pressure to compare (' + reds + ' red or hot, ' + queues + ' figures waiting, ' + vans + ' ambulances held)');
    await page.evaluate(() => { const X = window.CatchmentV1UI; X.state.day = 30; X.state.playing = true; X.play ? X.play() : X.draw(); }); await sleep(600); const flow = await page.evaluate(() => window.CatchmentV1UI.board.things.state()); ok(flow.flows > 30 && flow.dots > 30, 'patients travel the roads during a run (' + flow.dots + ' shown)');
    await page.evaluate(() => { const X = window.CatchmentV1UI; X.state.playing = false; X.draw(); }); await sleep(1200); const g0 = await page.evaluate(() => window.CatchmentV1UI.board.frames); await sleep(600); const g1 = await page.evaluate(() => window.CatchmentV1UI.board.frames); ok(g1 === g0, 'paused, the board draws nothing (' + (g1 - g0) + ' frames in 0.6 s)');
    await ctx.close(); }

  // ---- phone, 3D, touch
  { const { ctx, page } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, '?board=3d'); const cdp = await ctx.newCDPSession(page);
    await page.tap('[data-mode=design]'); await sleep(900); await page.tap('#btnToday'); await sleep(900); const home = await still(page);
    const fits = await page.evaluate(() => { const X = window.CatchmentV1UI, h = document.getElementById('mapstage').clientHeight, sheet = window.CatchmentSheet.size; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; X.E.map.outline.forEach(p => { const q = X.px(p[0], p[1]), s = X.board.project(q[0], 0, q[1]); x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y); }); return { x0, x1, y0, y1, free: h - sheet }; });
    ok(fits.x0 >= 0 && fits.x1 <= 390 && fits.y0 >= 0 && fits.y1 <= fits.free, 'on a phone all of Northern Ireland fits above the sheet (' + [fits.x0, fits.x1, fits.y0, fits.y1].map(Math.round).join(', ') + '; free height ' + Math.round(fits.free) + ')');
    const two = async (a0, b0, a1, b1) => { const pts = (a, b) => [{ x: a[0], y: a[1], id: 1 }, { x: b[0], y: b[1], id: 2 }]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(a0, b0) }); for (let i = 1; i <= 6; i++) { const k = i / 6; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts([a0[0] + (a1[0] - a0[0]) * k, a0[1] + (a1[1] - a0[1]) * k], [b0[0] + (b1[0] - b0[0]) * k, b0[1] + (b1[1] - b0[1]) * k]) }); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    await two([150, 220], [240, 220], [90, 220], [300, 220]); let v = await still(page); ok(v.d < home.d * 0.7, 'a pinch zooms in (' + Math.round(home.d) + ' → ' + Math.round(v.d) + ')');
    let a = v; await two([150, 220], [240, 220], [150, 180], [240, 260]); v = await still(page); ok(Math.abs(v.az - a.az) > 15, 'a two-finger twist turns the model (' + Math.round(v.az - a.az) + '°)');
    a = v; await two([150, 260], [240, 260], [150, 180], [240, 180]); v = await still(page); ok(Math.abs(v.tilt - a.tilt) > 8, 'two fingers dragged up or down tilt it (' + a.tilt.toFixed(0) + '° → ' + v.tilt.toFixed(0) + '°)');
    a = v; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 250, id: 1 }] }); for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200 - i * 12, y: 250, id: 1 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); v = await still(page); ok(Math.hypot(v.x - a.x, v.z - a.z) > 5, 'one finger pans');
    await page.tap('#btnCompass'); await still(page); await page.tap('#btnCompass'); v = await still(page); ok(Math.abs(v.az) < 0.5 && Math.abs(v.d - home.d) / home.d < 0.03, 'the compass resets the view (north-up, then all of NI)');
    // a tap on a building (near its roof, which no shorter neighbour can hide) selects the hospital
    const tapAt = await page.evaluate(() => { const X = window.CatchmentV1UI; X.news.clear(); document.getElementById('banner').hidden = true; /* a headline over the top of the map must not take the tap */ const id = Object.keys(X.state.hospitals).filter(k => !X.board.things.groupOf(k)).sort((p, q) => X.board.things.state().drawn[q].storeys - X.board.things.state().drawn[p].storeys)[0], s = X.board.things.sites[id], r = document.getElementById('mapstage').getBoundingClientRect(), p = X.board.project(s.x, X.board.things.top(id) * 0.97, s.z); return { id, x: r.left + p.x, y: r.top + p.y }; });
    await page.touchscreen.tap(tapAt.x, tapAt.y); await sleep(400); ok((await page.evaluate(() => window.CatchmentV1UI.state.sel)) === tapAt.id, 'a tap high on a tall building selects that hospital (' + tapAt.id + ')');
    await ctx.close(); }

  // ---- reduced motion: the camera cuts, the model does not turn
  { const { ctx, page } = await open({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }, '?board=3d'); const a0 = (await view(page)).az; await sleep(500); ok((await view(page)).az === a0, 'reduced motion: the menu model holds still');
    await page.click('[data-mode=design]'); await sleep(300); await page.mouse.move(400, 400); await page.mouse.wheel(0, -600); await sleep(300); await page.click('#btnCompass'); await sleep(60); const v = await view(page); ok(Math.abs(v.tilt - 35) < 0.5 && Math.abs(v.az) < 0.5, 'reduced motion: the compass cuts straight back'); await ctx.close(); }

  // ---- detail arrives as you zoom (14 Dec 2026): the real geography from v1/detail.js, in three bands
  { const { ctx, page } = await open({ viewport: { width: 1280, height: 800 } }, '?board=3d'); await page.click('[data-mode=design]'); await sleep(900); await still(page);
    const read = () => page.evaluate(() => { const X = window.CatchmentV1UI, b = X.board, d = b.detail, L = d && d.lines, on = k => !!(L[k] && L[k].fill.visible && L[k].fill.material.opacity > 0.3); return !d ? null : { u: b.unit(), m: on('m'), a: on('a'), b: on('b'), c: on('c'), w: on('w'), state: d.state(), blocks: b.scene.towns.visible, labels: Array.from(document.querySelectorAll('.board-label.town.on')).length, small: Array.from(document.querySelectorAll('.board-label.town.small.on')).length, places: b.geo.places.length, cover: b.scene.cover.size }; });
    const go = (lon, lat, unit) => page.evaluate(([lon, lat, unit]) => { const X = window.CatchmentV1UI, q = X.px(lon, lat), h = document.getElementById('mapstage').clientHeight; X.board.fly({ x: q[0], z: q[1], d: unit * h / (2 * Math.tan(15 * Math.PI / 180)), az: 0, tilt: 35 }, 0, true); }, [lon, lat, unit]);
    const far = await read(); ok(!!far && far.places > 300, 'the real geography loads with the model (' + (far ? far.places + ' place names' : 'v1/detail.js did not load') + ')');
    if (far) { ok(far.m && far.a && !far.b && !far.c && far.blocks && far.state.buildings === 0 && far.state.chunks === 0, 'far: motorways and main roads only, towns as a few blocks, no buildings made (' + far.u.toFixed(2) + ' map units a pixel)');
      await go(-6.2, 54.6, 0.3); await sleep(500); const mid = await read(); ok(mid.b && mid.w && !mid.c && mid.state.buildings === 0 && mid.labels > far.labels, 'middle: B roads and rivers join, more towns are named, still no buildings (' + far.labels + ' → ' + mid.labels + ' names)');
      await go(-5.93, 54.6, 0.05); for (let i = 0; i < 40 && (await read()).state.pending; i++) await sleep(150); await sleep(300); const near = await read(); ok(near.c && near.state.buildings === 1 && near.state.trees === 1 && near.state.chunks > 0 && !near.blocks && near.small > 0, 'near: minor roads, buildings and trees for the part in view (' + near.state.chunks + ' patches), districts and villages named (' + near.small + ')');
      const px = await page.evaluate(() => { const X = window.CatchmentV1UI, cv = X.board.scene.cover, at = (lon, lat) => { const q = X.px(lon, lat), d = cv.ctx.getImageData(Math.floor(cv.x(q[0])), Math.floor(cv.y(q[1])), 1, 1).data; return [d[0] > 127, d[1] > 127, d[2] > 127]; }; return { neagh: at(-6.42, 54.6), sea: at(-5.3, 54.9), belfast: at(-5.95, 54.59), farm: at(-6.6, 54.45) }; });
      ok(px.neagh[0] && px.sea[0] && !px.belfast[0] && px.belfast[2] && !px.farm[0] && !px.farm[2], 'the ground is painted from the real shapes: Lough Neagh and the sea are water, Belfast is built-up, farmland is neither'); }
    await ctx.close(); }

  ok(errors.length === 0, 'no errors in the browser console' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close(); console.log(failed ? '\n3D board check FAILED (' + failed + ')' : '\n3D board check passed'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

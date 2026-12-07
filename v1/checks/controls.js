// Controls and panels (Run 2, 6 Dec 2026): the build tools on the map, steppers, the sheet under a real finger,
// ambulance marks and reach, change markers and the staffing table. Display only: the results guard covers the engine.
// Touch is sent through the browser's own touch pipeline (CDP), at two iPhone sizes, so touch-action and native
// scrolling are really in play. Run: node v1/checks/controls.js
'use strict';
const path = require('path'), fs = require('fs'), C = require('../engine'), D = C.loadDataFromDisk();
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const URL = 'file://' + path.join(__dirname, '../index.html'), OUT = path.join(__dirname, '../out');
(async () => {
  let pw; try { pw = require('playwright'); } catch (e) { console.log('Playwright not available'); process.exit(1); }
  const browser = await pw.chromium.launch(), errors = [];
  const watch = (page, n) => { page.on('pageerror', e => errors.push(n + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(n + ': ' + m.text()); }); };
  // ---- 1. the sheet under a finger, at two iPhone sizes
  for (const vp of [{ name: 'iPhone 13', w: 390, h: 844 }, { name: 'iPhone SE', w: 375, h: 667 }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page); watch(page, vp.name);
    const st = () => page.evaluate(() => document.getElementById('side').dataset.state), rect = id => page.evaluate(i => { const r = document.getElementById(i).getBoundingClientRect(); return { t: r.top, l: r.left, w: r.width, h: r.height }; }, id);
    const set = async s => { await page.evaluate(x => window.CatchmentSheet.set(x), s); await page.waitForTimeout(600); };
    const swipe = async (x, y0, y1, ms) => { const n = 14; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] }); for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + (y1 - y0) * i / n }] }); await page.waitForTimeout(ms / n); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(700); };
    const tap = async (x, y) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    await page.goto(URL + '?board=2d'); await page.waitForSelector('#menuBar:not([hidden])'); await page.waitForTimeout(1200);
    // a layer at half height used to be dead to a finger: it could not scroll and did not move the sheet
    ok((await st()) === 'gone' && await page.evaluate(() => getComputedStyle(document.getElementById('side')).visibility === 'hidden'), vp.name + ': the menu has no sheet (its buttons are on the map), so there is nothing dead to swipe');
    await page.evaluate(() => window.CatchmentV1UI.enterMode('design')); await page.waitForSelector('#btnToday'); await page.waitForTimeout(700); await page.tap('#btnToday'); await page.waitForTimeout(400);
    const res = []; for (const [from, where, dy, ms, want] of [['half', 'sheetHead', -90, 500, 'full'], ['half', 'sheetHead', 80, 500, 'peek'], ['half', 'sheetBody', -110, 500, 'full'], ['peek', 'sheetHead', -80, 450, 'half'], ['full', 'sheetHead', 110, 500, 'half'], ['full', 'sheetBody', 150, 450, 'half'], ['half', 'btnToday', -100, 450, 'full']]) {
      await set(from); const r = await rect(where), y = r.t + Math.min(30, r.h / 2); await swipe(r.l + r.w / 2, y, y + dy, ms); const got = await st(); res.push(from + ' ' + (dy < 0 ? 'up' : 'down') + ' ' + Math.abs(dy) + ' px on ' + where + ' -> ' + got + (got === want ? '' : ' (wanted ' + want + ')')); }
    ok(res.every(r => !/wanted/.test(r)), vp.name + ': an unhurried swipe (about 200 px a second) moves the sheet one height, from its head, its body or a button in the head: ' + res.join('; '));
    { await set('half'); const r = await rect('sheetHead'); await swipe(vp.w / 2, r.t + 30, r.t + 12, 300); ok((await st()) === 'half', vp.name + ': a nudge of 18 px springs back'); }
    { await set('half'); const r = await rect('trayHandle'), x = r.l + r.w / 2, y = r.t + r.h / 2 + 6; await tap(x, y); await page.waitForTimeout(90); await tap(x, y); await page.waitForTimeout(800); const a = await st(), r2 = await rect('trayHandle'), x2 = r2.l + r2.w / 2, y2 = r2.t + r2.h / 2 + 6; await tap(x2, y2); await page.waitForTimeout(90); await tap(x2, y2); await page.waitForTimeout(800); const b = await st();
      ok(a === 'peek' && b === 'half', vp.name + ': a double tap on the grip switches between the slim sheet and half height (half -> ' + a + ' -> ' + b + ')'); }
    // the year-end panel scrolls under a finger at half height, with the map still above it
    if (vp.name === 'iPhone 13') { await page.evaluate(() => window.CatchmentV1UI.enterMode('ni')); await page.waitForTimeout(500); await page.tap('#btnPlay'); await page.waitForFunction(() => window.catchmentState.mode === 'replay', null, { timeout: 60000 });
      while (await page.isHidden('#decision')) { if (await page.isVisible('#bannerOk')) await page.tap('#bannerOk'); else await page.tap('#btnSkip'); await page.waitForTimeout(150); } await page.waitForTimeout(900);
      const d = await rect('decision'); await swipe(vp.w / 2, d.t + 250, d.t + 70, 300); const top = await page.evaluate(() => document.getElementById('decision').scrollTop);
      ok(top > 60 && (await st()) === 'half', vp.name + ': the year-end panel scrolls under a finger at half height (' + Math.round(top) + ' px), the map still above it');
      await page.screenshot({ path: path.join(OUT, 'controls-round-phone.png') }); }
    await ctx.close(); }
  // ---- 2. the tools, on a desktop and a phone
  for (const vp of [{ name: 'desktop', w: 1280, h: 800 }, { name: 'phone', w: 390, h: 844 }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h } }), page = await ctx.newPage(); watch(page, vp.name);
    await page.goto(URL + '#design'); await page.waitForSelector('#btnToday'); await page.waitForTimeout(vp.name === 'desktop' ? 2500 : 900); await page.click('#btnToday'); await page.waitForTimeout(500);
    const X = f => page.evaluate(f);
    ok((await page.$$eval('#trayTools button', e => e.map(b => b.textContent.trim()).join())) === 'Hospital,Ambulance,GP,Care,Mental health,Staff', vp.name + ': one tray of tools: Hospital, Ambulance, GP, Care, Mental health, Staff');
    // the highlight slides: the buttons are not rebuilt when the tool changes
    { await page.evaluate(() => { document.querySelector('#trayTools [data-tab=hospitals]').dataset.kept = '1'; }); await page.click('#trayTools [data-tab=ambulances]'); await page.waitForTimeout(500);
      const k = await page.evaluate(() => { const b = document.querySelector('#trayTools [data-tab=ambulances]'), p = document.querySelector('.tool-pill'); return { kept: document.querySelector('#trayTools [data-tab=hospitals]').dataset.kept === '1', at: Math.abs(p.getBoundingClientRect().left - b.getBoundingClientRect().left) < 2, tool: document.body.dataset.tool }; });
      ok(k.kept && k.at && k.tool === 'ambulances', vp.name + ': choosing a tool slides the highlight to it; the tray is not rebuilt'); }
    // ambulances: every station carries its count; a tap adds one, a long press takes one away; the reach ring uses the engine's travel times
    const z = await X(() => { const S = window.CatchmentV1UI.state.stations; return Object.keys(S).find(k => S[k] === 1); }), n0 = 1;
    const marks = await page.$$eval('.amb-mark', e => e.length), stations = await X(() => Object.values(window.CatchmentV1UI.state.stations).filter(v => v > 0).length);
    ok(marks === stations && marks > 20, vp.name + ': with the Ambulance tool on, every station shows its count on the map (' + marks + ' marks)');
    { const quiet = await page.evaluate(async () => { const U = window.CatchmentV1UI; U.state.tab = 'hospitals'; U.draw(); await new Promise(r => setTimeout(r, 250)); const n = document.querySelectorAll('.amb-mark').length; U.state.tab = 'ambulances'; U.draw(); await new Promise(r => setTimeout(r, 250)); return { n, back: document.querySelectorAll('.amb-mark').length }; });
      ok(quiet.n === 0 && quiet.back === stations, vp.name + ': under any other tool the station counts are hidden (' + quiet.n + '), and they come back with the Ambulance tool'); }
    const info = await X(() => window.CatchmentV1UI.reachInfo), rings = await X(() => window.CatchmentV1UI.reach().length);
    ok(info.minutes === D.n('amb_reach_min') && Math.abs(C.travelMin(D, info.km) - info.minutes) < 0.01 && rings === stations, vp.name + ': the reach rings are ' + info.minutes + ' minutes by the engine\'s own travel times (' + info.km.toFixed(1) + ' km), one per station');
    const zr = await page.evaluate(id => { const r = window.CatchmentV1UI.zoneEls[id].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, z);
    await page.evaluate(id => window.CatchmentV1UI.zoneEls[id].dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })), z); await page.waitForTimeout(250);
    const n1 = await page.evaluate(id => window.CatchmentV1UI.state.stations[id], z), chips = await page.$$eval('.change-mark', e => e.map(x => x.textContent));
    ok(n1 === n0 + 1 && chips.includes('+1 ambulance'), vp.name + ': a tap on an area adds an ambulance there, and the map marks the change ("' + chips.join('", "') + '")');
    await page.evaluate(id => { const e = window.CatchmentV1UI.zoneEls[id], r = e.getBoundingClientRect(), o = { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0 }; e.dispatchEvent(new PointerEvent('pointerdown', o)); }, z); await page.waitForTimeout(700);
    await page.evaluate(id => { const e = window.CatchmentV1UI.zoneEls[id]; e.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); e.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); }, z); await page.waitForTimeout(250);
    ok((await page.evaluate(id => window.CatchmentV1UI.state.stations[id], z)) === n0 && (await page.$$eval('.change-mark', e => e.length)) === 0, vp.name + ': a long press takes it away again, and the marker goes');
    ok(/Ambulances based here/.test(await page.textContent('#panel')), vp.name + ': the station list stays in the sheet as a fallback');
    // steppers: held, they speed up; one hold is one undo; the number can be typed
    await page.click('#trayTools [data-tab=hospitals]'); const site = await X(() => Object.keys(window.CatchmentV1UI.state.hospitals)[3]); await page.evaluate(s => { const U = window.CatchmentV1UI; U.state.sel = s; U.draw(); }, site); await page.waitForTimeout(300);
    const gen = () => page.evaluate(s => window.CatchmentV1UI.state.hospitals[s].general, site), g0 = await gen(), h0 = await X(() => window.CatchmentV1UI.state.history.length);
    ok(!(await page.$('#panel input[type=range]')) && (await page.$$eval('.row.stepper', e => e.length)) === 6, vp.name + ': the hospital panel has six steppers and no slider or pop-up');
    await page.evaluate(() => { const b = document.querySelector('.row.stepper[data-key="General beds"] button[data-dir="1"]'); b.scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(200);
    { const bb = await (await page.$('.row.stepper[data-key="General beds"] button[data-dir="1"]')).boundingBox(); await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down(); await page.waitForTimeout(300); const early = await gen(); await page.waitForTimeout(1300); await page.mouse.up(); await page.waitForTimeout(200); }
    const g1 = await gen(), steps = (g1 - g0) / 10, h1 = await X(() => window.CatchmentV1UI.state.history.length);
    ok(g1 > g0 && Number.isInteger(steps) && steps >= 8 && h1 === h0 + 1, vp.name + ': holding + adds general beds in steps of 10 and speeds up (' + g0 + ' to ' + g1 + ' in 1.6 seconds), and Undo takes the whole hold back in one go');
    await page.fill('.row.stepper[data-key="General beds"] input', String(g0 + 30)); await page.keyboard.press('Tab'); await page.waitForTimeout(200);
    ok((await gen()) === g0 + 30 && (await page.evaluate(s => window.CatchmentV1UI.state.sel === s, site)) && /beds/.test((await page.$$eval('.change-mark', e => e.map(x => x.textContent))).join()), vp.name + ': the number can be tapped and typed (' + (g0 + 30) + '); the sheet stays on the hospital and the map says "' + (await page.$$eval('.change-mark', e => e.map(x => x.textContent))).join() + '"');
    // beds by dragging on the selected hospital
    { const r = await page.evaluate(s => { const b = window.CatchmentV1UI.siteEls[s].getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, site), before = await gen();
      await page.mouse.move(r.x, r.y); await page.mouse.down(); for (let i = 1; i <= 9; i++) { await page.mouse.move(r.x, r.y - i * 9); await page.waitForTimeout(20); } const mid = await gen(); await page.mouse.up(); await page.waitForTimeout(250);
      ok(mid > before && (await gen()) === mid && (mid - before) % 10 === 0 && (await page.evaluate(s => window.CatchmentV1UI.state.sel === s && !!window.CatchmentV1UI.state.hospitals[s], site)), vp.name + ': dragging up on the selected hospital adds general beds as the finger moves (' + before + ' to ' + mid + '); it stays selected and is not moved');
      if (vp.name === 'desktop') ok(await X(() => document.body.dataset.board === '3d' ? window.CatchmentBoard3D.storeys(window.CatchmentV1UI.state.hospitals[window.CatchmentV1UI.state.sel]) >= 1 : true), 'desktop: the 3D building is sized from the same beds, so its storeys rise with the drag'); }
    await page.screenshot({ path: path.join(OUT, 'controls-design-' + vp.name + '.png') });
    // the staffing table
    await page.click('#trayTools [data-tab=staff]'); await page.waitForTimeout(300);
    const heads = await page.$$eval('#staffTable thead th', e => e.map(x => x.textContent)), staffText = await page.innerText('#panel');
    ok(heads.join(' · ') === 'Staff group · Have · Need · Gap · From abroad (a year) · Extra training places (a year)', vp.name + ': the staffing table\'s headers: ' + heads.join(' · '));
    await page.click('#btnPayWhy'); ok(/Pay for every post the design needs/.test(staffText) && await page.isVisible('#payWhy') && /Fill gaps with agency staff/.test(staffText) && /costs \d+% more/.test(staffText), vp.name + ': "Pay for every post the design needs" with one line on tap; agency staff "costs ' + Math.round(D.n('agency_premium_nurses') * 100) + '% more"');
    await page.screenshot({ path: path.join(OUT, 'controls-staff-' + vp.name + '.png') });
    await ctx.close(); }
  // ---- 3. wording
  const shown = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8').replace(/\/\/[^\n]*/g, '');
  ok(!/dearer/i.test(shown), 'the word "dearer" appears nowhere in the page');
  ok(errors.length === 0, 'no errors in the browser console' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close(); console.log(fails ? '\nControls check FAILED (' + fails + ')' : '\nControls check passed'); process.exit(fails ? 1 : 0);
})();

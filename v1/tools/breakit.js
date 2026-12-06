// Break-it tests (overnight run, 5 Dec 2026): a seeded monkey test per mode, double taps, resizing and rotating mid-run, the
// browser's back button, reloading mid-run, storage blocked, a slow CPU, ten years at top speed, keyboard-only use, text
// contrast and colour-blindness screenshots. Writes v1/out/breakit.json and screenshots into <outdir>.
//   node v1/tools/breakit.js [outdir] [test,test…] [monkeyActions]
'use strict';
const fs = require('fs'), path = require('path'), pw = require('playwright');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, '../out/breakit')), ONLY = (process.argv[3] || '').split(',').filter(Boolean), ACTIONS = +(process.argv[4] || 2000);
fs.mkdirSync(OUT, { recursive: true });
const URL = 'file://' + path.join(__dirname, '../index.html'), MODES = ['design', 'ni', 'daily', 'covid', 'wnv', 'plague1348'];
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }, DESK = { viewport: { width: 1440, height: 900 } };
const rngOf = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const R = {}, want = n => !ONLY.length || ONLY.includes(n);
const watch = (page, errs) => { page.on('pageerror', e => errs.push(String(e.message).slice(0, 300))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); }); page.on('crash', () => errs.push('PAGE CRASHED')); };
(async () => {
  const browser = await pw.chromium.launch();
  // ---- 1. monkey: random taps, drags, button presses and keys, on a fixed seed
  if (want('monkey')) { R.monkey = {};
    for (const mode of MODES) for (const dev of [['phone', PHONE], ['desktop', DESK]]) { const ctx = await browser.newContext(dev[1]), page = await ctx.newPage(), errs = [], rnd = rngOf(20261205 + mode.length * 31 + dev[0].length); watch(page, errs);
      page.on('dialog', d => d.dismiss().catch(() => {}));
      await page.goto(URL + '#' + mode); await page.waitForTimeout(400); const vw = dev[1].viewport.width, vh = dev[1].viewport.height, t0 = Date.now(); let done = 0, hung = false, last = '';
      for (let i = 0; i < ACTIONS && Date.now() - t0 < 110000; i++) { const r = rnd(), x = Math.floor(rnd() * vw), y = Math.floor(rnd() * vh); last = i + ':';
        try { if (r < 0.55) { last += 'tap ' + x + ',' + y; await page.mouse.click(x, y); }
          else if (r < 0.80) { const n = await page.evaluate(k => { const b = Array.from(document.querySelectorAll('button, select, input, [data-site], .zone, .health-bg, .trust-area')).filter(e => { const q = e.getBoundingClientRect(); return q.width && q.height && !e.disabled && !e.closest('[hidden]'); }); if (!b.length) return null; const e = b[Math.floor(k * b.length)], q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, id: e.id || e.className.baseVal || e.className || e.tagName }; }, rnd());
            if (n && n.id !== 'btnMenu' && n.x >= 0 && n.y >= 0 && n.x < vw && n.y < vh) { last += 'press ' + n.id; await page.mouse.click(n.x, n.y); if (rnd() < 0.15) await page.mouse.click(n.x, n.y); } }
          else if (r < 0.92) { last += 'drag'; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(Math.floor(rnd() * vw), Math.floor(rnd() * vh), { steps: 3 }); await page.mouse.up(); }
          else { const k = ['Tab', 'Enter', ' ', 'Escape', 'ArrowRight', 'ArrowLeft', 'Backspace'][Math.floor(rnd() * 7)]; last += 'key ' + k; await page.keyboard.press(k); }
          done++; if (i % 50 === 49) { const alive = await Promise.race([page.evaluate(() => window.catchmentState.game), new Promise(r => setTimeout(() => r('HUNG'), 45000))]); if (alive === 'HUNG') { hung = true; break; } if (alive !== mode) { await page.goto(URL + '#' + mode); await page.waitForTimeout(200); } }
        } catch (e) { errs.push('action failed (' + last + '): ' + String(e.message).split('\n')[0].slice(0, 200)); if (/closed|crash/i.test(e.message)) break; } }
      // afterwards: is the game still usable? back to the menu and into Design
      let usable = false; try { await page.goto(URL + '#'); await page.reload(); await page.waitForSelector('#menuBar:not([hidden])', { timeout: 15000 }); await page.click('[data-mode=design]'); usable = await page.evaluate(() => window.catchmentState.game === 'design'); } catch (e) { errs.push('after monkey: ' + String(e.message).split('\n')[0]); }
      R.monkey[mode + '-' + dev[0]] = { actions: done, secs: Math.round((Date.now() - t0) / 1000), hung, usable, errors: Array.from(new Set(errs)).slice(0, 12), errorCount: errs.length, last };
      console.log('monkey ' + mode + ' ' + dev[0] + ': ' + done + ' actions, ' + errs.length + ' errors' + (hung ? ', HUNG at ' + last : '')); await ctx.close(); } }
  // ---- 2. double taps on the buttons that start something
  if (want('double')) { R.double = {}; const ctx = await browser.newContext(DESK), page = await ctx.newPage(), errs = []; watch(page, errs);
    const fresh = async m => { await page.goto(URL + '#' + m); await page.reload(); await page.waitForTimeout(300); };
    await fresh('design'); await page.click('#btnToday'); await page.dblclick('#btnPlay'); await page.waitForTimeout(9000);
    R.double.play = await page.evaluate(() => ({ mode: window.catchmentState.mode, hasRun: !!window.catchmentState.run, replayShown: !document.getElementById('replay').hidden, playLabel: document.getElementById('btnPlay').textContent }));
    await fresh('design'); await page.click('#btnToday'); await page.dblclick('#btnClear'); R.double.clear = await page.evaluate(() => ({ dialog: !document.getElementById('dialog').hidden, hospitals: Object.keys(window.catchmentState.hospitals).length }));
    if (await page.isVisible('#dialogYes')) { await page.dblclick('#dialogYes'); R.double.clearYes = await page.evaluate(() => ({ dialog: !document.getElementById('dialog').hidden, hospitals: Object.keys(window.catchmentState.hospitals).length, undo: !document.getElementById('btnUndo').disabled })); }
    await page.dblclick('#btnUndo').catch(() => {}); R.double.undoTwice = await page.evaluate(() => Object.keys(window.catchmentState.hospitals).length);
    await fresh('ni'); await page.dblclick('#btnPlay'); await page.waitForSelector('#btnSkip:not([hidden])', { timeout: 90000 }); await page.dblclick('#btnSkip'); await page.waitForSelector('#decision:not([hidden])', { timeout: 120000 });
    if (await page.isVisible('#callHold')) await page.click('#callHold'); await page.dblclick('#decision [data-option=nothing]').catch(e => errs.push('double option: ' + String(e.message).split('\n')[0])); await page.waitForTimeout(8000);
    R.double.niOption = await page.evaluate(() => ({ decisionHidden: document.getElementById('decision').hidden, day: window.catchmentState.day, mode: window.catchmentState.mode }));
    await fresh('daily'); await page.dblclick('#btnPlay'); R.double.dailyHoldTwice = await page.textContent('#msg').catch(() => '');
    await fresh('covid'); await page.dblclick('#btnPlay'); await page.waitForSelector('#replay:not([hidden])', { timeout: 120000 }).catch(() => errs.push('covid double play: no replay')); R.double.covid = await page.evaluate(() => window.catchmentState.mode);
    await fresh('plague1348'); await page.dblclick('#btnPlay'); R.double.plague = await page.isVisible('#bdReport');
    R.double.errors = errs; await ctx.close(); console.log('double taps: ' + errs.length + ' errors'); }
  // ---- 3. resize and rotate mid-run; 4. back button; 5. reload mid-run
  if (want('window')) { R.window = {}; const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = []; watch(page, errs);
    await page.goto(URL + '#design'); await page.tap('#btnToday'); await page.tap('#btnPlay'); await page.waitForSelector('#replay:not([hidden])', { timeout: 90000 }); await page.waitForTimeout(800);
    const controlsOk = async () => page.evaluate(() => { const vw = innerWidth, vh = innerHeight, out = {}; ['btnPause', 'btnSkip', 'scrub', 'btnMenu'].forEach(id => { const r = document.getElementById(id).getBoundingClientRect(); out[id] = r.width > 0 && r.left >= 0 && r.right <= vw + 1 && r.top >= 0 && r.bottom <= vh + 1; }); out.sideways = document.documentElement.scrollWidth - vw; out.mapH = Math.round(document.getElementById('map').getBoundingClientRect().height); return out; });
    R.window.portrait = await controlsOk(); await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(500); R.window.landscape = await controlsOk(); await page.screenshot({ path: path.join(OUT, 'rotate-landscape-replay.jpg'), type: 'jpeg', quality: 70 });
    await page.setViewportSize({ width: 320, height: 568 }); await page.waitForTimeout(400); R.window.small320 = await controlsOk(); await page.screenshot({ path: path.join(OUT, 'small-320-replay.jpg'), type: 'jpeg', quality: 70 });
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300); R.window.stillRunning = await page.evaluate(() => window.catchmentState.mode === 'replay');
    // back button: from the menu into a mode, then Back
    await page.goto(URL); await page.waitForSelector('#menuBar:not([hidden])'); await page.tap('[data-mode=design]'); await page.waitForTimeout(200); const histLen = await page.evaluate(() => history.length);
    await page.goBack({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(400);
    R.window.back = await page.evaluate(() => ({ url: location.href.slice(-30), onPage: !!window.catchmentState, menuShown: window.catchmentState ? !document.getElementById('menu').hidden : null, game: window.catchmentState ? window.catchmentState.game : null })).catch(() => ({ leftThePage: true })); R.window.back.historyLength = histLen;
    // reload mid-run (no explicit save): what does the player come back to?
    await page.goto(URL + '#design'); await page.tap('#btnToday'); await page.tap('#btnPlay'); await page.waitForSelector('#replay:not([hidden])', { timeout: 90000 }); await page.reload(); await page.waitForTimeout(500);
    R.window.reloadMidRun = await page.evaluate(() => ({ game: window.catchmentState.game, mode: window.catchmentState.mode, hospitals: Object.keys(window.catchmentState.hospitals).length, menuResume: !!document.getElementById('btnResume') }));
    await page.goto(URL + '#ni'); await page.tap('#btnPlay'); await page.waitForSelector('#btnSkip:not([hidden])', { timeout: 90000 }); await page.tap('#btnSkip'); await page.waitForSelector('#decision:not([hidden])', { timeout: 120000 }); await page.reload(); await page.waitForTimeout(500);
    R.window.reloadNiRound = await page.evaluate(() => ({ game: window.catchmentState.game, decisionShown: !document.getElementById('decision').hidden, year: (document.getElementById('btnPlay') || {}).textContent }));
    R.window.errors = errs; await ctx.close(); console.log('window tests: ' + errs.length + ' errors'); }
  // ---- 6. storage blocked, every mode
  if (want('storage')) { R.storage = {}; const ctx = await browser.newContext(DESK); await ctx.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('storage blocked'); } }); });
    for (const mode of MODES) { const page = await ctx.newPage(), errs = []; watch(page, errs); await page.goto(URL + '#' + mode); await page.waitForTimeout(400); let note = '';
      try { await page.click('#btnSave'); note = await page.textContent('#msg').catch(() => ''); if (mode === 'daily') { await page.evaluate(() => { const U = window.CatchmentV1UI; if (U.daily) { const d = U.daily(); if (d.best && d.best.place && d.place.ae) Object.assign(d.place, JSON.parse(JSON.stringify(d.best.place))); U.draw(); } }); } await page.click('#btnPlay'); await page.waitForTimeout(mode === 'plague1348' || mode === 'daily' ? 500 : 9000); } catch (e) { errs.push(String(e.message).split('\n')[0]); }
      R.storage[mode] = { saveMessage: (note || '').slice(0, 120), errors: errs }; await page.close(); } await ctx.close(); console.log('storage blocked: ' + Object.values(R.storage).reduce((a, b) => a + b.errors.length, 0) + ' errors'); }
  // ---- 7/8. frame rate in the busiest replay (phone, then CPU x4), ten years at top speed, load time
  if (want('perf')) { R.perf = {};
    for (const thr of [1, 4]) { const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = []; watch(page, errs); const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: thr });
      const t0 = Date.now(); await page.goto(URL + '#design'); await page.waitForFunction(() => window.catchmentState && window.catchmentState.game === 'design'); const load = Date.now() - t0;
      await page.tap('#btnToday'); const t1 = Date.now(); await page.tap('#btnPlay'); await page.waitForSelector('#replay:not([hidden])', { timeout: 240000 }); const simMs = Date.now() - t1;
      if (await page.isVisible('#bannerOk')) await page.tap('#bannerOk'); await page.evaluate(() => { window.catchmentState.day = 3000; window.catchmentState.seenFirst = true; window.catchmentState.playing = true; window.CatchmentV1UI.draw(); document.querySelector('.speed[data-speed="4"]').click(); });
      const f = await page.evaluate(() => new Promise(res => { let n = 0, worst = 0, last = performance.now(); const t0 = last, d0 = window.catchmentState.day; const step = now => { n++; worst = Math.max(worst, now - last); last = now; if (now - t0 < 4000) requestAnimationFrame(step); else res({ fps: Math.round(n / ((now - t0) / 1000)), worstFrameMs: Math.round(worst), daysPerSec: Math.round((window.catchmentState.day - d0) / ((now - t0) / 1000)) }); }; requestAnimationFrame(step); }));
      const t2 = Date.now(); await page.evaluate(() => { window.catchmentState.day = 0; window.catchmentState.playing = true; window.catchmentState.seenFirst = true; window.CatchmentV1UI.tick(); }); let end = false;
      if (thr === 1) { for (let i = 0; i < 240 && !end; i++) { await page.waitForTimeout(500); end = await page.evaluate(() => !!document.getElementById('cardLine')); if (await page.isVisible('#bannerOk')) await page.tap('#bannerOk'); } }
      R.perf['cpu_x' + thr] = Object.assign({ loadMs: load, simulateTenYearsMs: simMs, errors: errs }, f, thr === 1 ? { tenYearsAtTopSpeedSecs: Math.round((Date.now() - t2) / 1000), reachedReport: end } : {}); await ctx.close(); console.log('perf x' + thr + ': ' + JSON.stringify(R.perf['cpu_x' + thr])); } }
  // ---- 9. keyboard only: can every control be reached and used with Tab and Enter?
  if (want('keyboard')) { R.keyboard = {}; const ctx = await browser.newContext(DESK), page = await ctx.newPage(), errs = []; watch(page, errs); await page.goto(URL); await page.waitForSelector('#menuBar:not([hidden])');
    const focusInfo = () => page.evaluate(() => { const e = document.activeElement, cs = e ? getComputedStyle(e) : null; return e ? { tag: e.tagName, id: e.id, text: (e.textContent || '').trim().slice(0, 30), outline: cs.outlineStyle + ' ' + cs.outlineWidth, inMenu: !!e.closest('#menu') } : null; });
    await page.keyboard.press('Tab'); const first = await focusInfo(); R.keyboard.firstTabOnMenu = first; await page.keyboard.press('Enter'); await page.waitForTimeout(300); R.keyboard.enterOpensMode = await page.evaluate(() => window.catchmentState.game);
    // menu open: does Tab reach controls hidden behind it?
    await page.goto(URL); await page.waitForSelector('#menuBar:not([hidden])'); const behind = []; for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); const f = await focusInfo(); if (f && !f.inMenu && f.tag !== 'BODY') behind.push(f.id || f.text); } R.keyboard.focusEscapesMenu = Array.from(new Set(behind));
    await page.goto(URL + '#design'); await page.waitForTimeout(300); const order = []; for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); const f = await focusInfo(); if (f) order.push(f.id || f.tag + ':' + f.text); }
    R.keyboard.designTabOrder = Array.from(new Set(order)); R.keyboard.sitesFocusable = await page.evaluate(() => Array.from(document.querySelectorAll('[data-site]')).some(e => e.tabIndex >= 0)); R.keyboard.zonesFocusable = await page.evaluate(() => Array.from(document.querySelectorAll('.zone')).some(e => e.tabIndex >= 0));
    R.keyboard.focusVisible = await page.evaluate(() => { const b = document.getElementById('btnPlay'); b.focus(); const cs = getComputedStyle(b); return cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor; });
    await page.click('#btnClear'); await page.keyboard.press('Escape'); R.keyboard.escapeClosesDialog = await page.evaluate(() => document.getElementById('dialog').hidden); R.keyboard.errors = errs; await ctx.close(); console.log('keyboard: sites focusable ' + R.keyboard.sitesFocusable); }
  // ---- 10. text contrast (WCAG AA) on each mode's first screen and the report; 11. colour-blindness screenshots
  if (want('contrast')) { R.contrast = {}; const ctx = await browser.newContext(DESK), page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
    const audit = () => page.evaluate(() => { const lum = c => { const a = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; }, parse = s => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const p = m[1].split(',').map(Number); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
      const bgOf = e => { let c = [255, 255, 255]; const chain = []; for (let n = e; n && n.nodeType === 1; n = n.parentElement) chain.push(n); for (let i = chain.length - 1; i >= 0; i--) { const b = parse(getComputedStyle(chain[i]).backgroundColor); if (b && b.a > 0) c = c.map((v, k) => b.c[k] * b.a + v * (1 - b.a)); } return c; };
      const out = {}; document.querySelectorAll('body *').forEach(e => { if (e.closest('[hidden]') || e.closest('svg') || !e.childNodes.length) return; if (!Array.from(e.childNodes).some(n => n.nodeType === 3 && n.textContent.trim())) return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) return;
        const f = parse(cs.color), bg = bgOf(e); if (!f) return; let op = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) op *= +getComputedStyle(n).opacity; const fc = f.c.map((v, k) => v * f.a * op + bg[k] * (1 - f.a * op)), L1 = lum(fc), L2 = lum(bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05), size = parseFloat(cs.fontSize), big = size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700);
        if (ratio < (big ? 3 : 4.5)) { const k = (e.id || e.className || e.tagName) + ' "' + e.textContent.trim().slice(0, 28) + '"'; out[k] = +ratio.toFixed(2); } }); return out; });
    await page.goto(URL); await page.waitForSelector('#menuBar:not([hidden])'); R.contrast.menu = await audit();
    for (const mode of MODES) { await page.goto(URL + '#' + mode); await page.reload(); await page.waitForTimeout(400); R.contrast[mode] = await audit(); }
    await page.goto(URL + '#design'); await page.reload(); await page.click('#btnToday'); await page.click('#btnPlay'); await page.waitForSelector('#replay:not([hidden])', { timeout: 90000 }); await page.waitForSelector('#banner:not([hidden])', { timeout: 60000 }); await page.click('#bannerOk'); await page.evaluate(() => { window.catchmentState.day = 3300; window.catchmentState.playing = false; window.CatchmentV1UI.draw(); }); R.contrast.replay = await audit();
    // svg text and marks: sizes on screen
    R.contrast.svgText = await page.evaluate(() => Array.from(document.querySelectorAll('svg text')).slice(0, 200).map(t => Math.round(t.getBoundingClientRect().height)).reduce((m, h) => { m[h] = (m[h] || 0) + 1; return m; }, {}));
    for (const type of ['none', 'deuteranopia', 'protanopia', 'tritanopia', 'achromatopsia']) { await cdp.send('Emulation.setEmulatedVisionDeficiency', { type }); await page.screenshot({ path: path.join(OUT, 'vision-' + type + '-replay.jpg'), type: 'jpeg', quality: 75 }); }
    await page.click('#btnSkip'); await page.waitForSelector('#cardLine'); await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' }); R.contrast.report = await audit(); await ctx.close(); console.log('contrast: ' + Object.keys(R.contrast).map(k => k + ' ' + Object.keys(R.contrast[k]).length).join(', ')); }
  const file = path.join(__dirname, '../out/breakit.json'), prev = ONLY.length && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  fs.writeFileSync(file, JSON.stringify(Object.assign(prev, R), null, 1)); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });

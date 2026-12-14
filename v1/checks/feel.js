// Feel check (design build, 5 Dec 2026): the small rules of the design plan's "Premium feel" and "Layout" sections.
// Buttons press on pointer down (under 50 ms), fire on release and cancel on drag-off; focus rings are for the keyboard
// only; tap targets are at least 44 px; labels changing never change a width; the sheet snaps to peek, half and full,
// by flick velocity too, rubber-bands and dims the map when full; Escape and a swipe down close every sheet; reduced
// motion turns off springs, pulses and glides.   Run: node v1/checks/feel.js [--theme=paper]
'use strict';
const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const THEME = (process.argv.find(a => a.startsWith('--theme=')) || '').slice(8);
const URL = 'file://' + path.join(__dirname, '../index.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));

// every control that can be seen and pressed: [selector-free] centre points, sizes and labels
const controls = page => page.evaluate(() => { const out = [], vh = innerHeight, vw = innerWidth;
  document.querySelectorAll('[data-feel]').forEach(e => e.removeAttribute('data-feel')); // a button numbered on an earlier screen and now out of view must not keep a number a new button is given (14 Dec 2026)
  document.querySelectorAll('button, select, input, a[href], [role=button]').forEach((e, i) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (!r.width || !r.height || cs.visibility === 'hidden' || e.closest('[hidden]') || e.closest('[inert]')) return;
    if (r.bottom < 1 || r.top > vh - 1 || r.right < 1 || r.left > vw - 1) return; if (e.closest('svg') || e.classList.contains('fig')) return; // map marks are checked with the map; a number inside a sentence is an inline target (exempt in WCAG 2.5.8)
    if (e.tagName === 'A' && cs.display === 'inline') return;
    const x = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(vh - 1, Math.max(0, r.top + r.height / 2)), t = document.elementFromPoint(x, y); if (t && t !== e && !e.contains(t) && !t.contains(e)) return; // covered just now
    e.dataset.feel = String(i); out.push({ i, name: e.id || (e.textContent || '').trim().slice(0, 24) || e.tagName, tag: e.tagName, type: e.type || '', w: r.width, h: r.height, x, y, disabled: !!e.disabled, button: e.tagName === 'BUTTON' }); }); return out; });
const tooSmall = list => list.filter(c => c.w < 43.5 || c.h < 43.5).map(c => c.name + ' ' + Math.round(c.w) + 'x' + Math.round(c.h));

// a finger on the screen, through the browser's own touch input (so the page sees real touch events)
async function swipe(page, cdp, x, y0, y1, ms, steps) { steps = steps || 8; const pt = y => [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }];
  // each touch carries its own time (as a real finger's does), so a busy machine cannot turn a flick into a slow drag
  let t = Date.now() / 1000; const gap = (ms ? ms / steps : 12) / 1000;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(y0), timestamp: t });
  for (let i = 1; i <= steps; i++) { if (ms) await sleep(ms / steps); t += gap; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(y0 + (y1 - y0) * i / steps), timestamp: t }); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: t + 0.004 }); }
const sheet = page => page.evaluate(() => ({ state: window.CatchmentSheet.state, size: Math.round(window.CatchmentSheet.size), sizes: window.CatchmentSheet.sizes(), mode: window.CatchmentSheet.mode, layer: window.CatchmentSheet.layer }));
const handleXY = page => page.evaluate(() => { const r = document.querySelector('.tray-grip').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
const settled = async page => { await sleep(50); for (let i = 0; i < 80; i++) { if (!(await page.evaluate(() => window.CatchmentSheet.moving))) return; await sleep(40); } };

(async () => {
  const pw = require('playwright'), browser = await pw.chromium.launch(), errors = [];
  const open = async (vp, hash, extra) => { const ctx = await browser.newContext(Object.assign({ viewport: { width: vp.width, height: vp.height }, hasTouch: !!vp.touch, isMobile: !!vp.touch }, extra || {}));
    if (THEME) await ctx.addInitScript(t => { try { const p = JSON.parse(localStorage.getItem('catchment_prefs') || '{}'); if (!p.theme) { p.theme = t; localStorage.setItem('catchment_prefs', JSON.stringify(p)); } } catch (e) { /* no storage */ } }, THEME);
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(vp.name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(vp.name + ': ' + m.text()); });
    await page.goto(URL + (hash || '')); await page.waitForTimeout(500); return page; };
  const PHONE = { name: 'phone', width: 390, height: 844, touch: true }, DESK = { name: 'desktop', width: 1280, height: 800 };

  // ---------------------------------------------------------------- buttons (desktop, a real mouse)
  { const page = await open(DESK, '#design'); await page.waitForSelector('#btnToday');
    // time from pointer down to the pressed state, measured in the page
    await page.evaluate(() => { window.__press = []; document.addEventListener('pointerdown', ev => { const b = ev.target.closest && ev.target.closest('button'); if (b && b.classList.contains('pressed')) window.__press.push(performance.now() - ev.timeStamp); }); });
    const screens = [['planning', async () => {}], ['a hospital', async () => { await page.click('#btnToday'); await page.click('[data-site=antrim]'); }], ['the staff tab', async () => { await page.click('.tabs >> text=Staff'); }]];
    let pressed = 0, missing = [], total = 0;
    for (const [name, go] of screens) { await go(); await page.waitForTimeout(150); const list = (await controls(page)).filter(c => c.button && !c.disabled && c.name !== 'trayHandle');
      for (const c of list) { total++; await page.mouse.move(c.x, c.y); await page.mouse.down(); const on = await page.evaluate(c => { /* a stepper redraws its panel as it steps, so fall back to the button under the pointer */ let e = document.querySelector('[data-feel="' + c.i + '"]'); if (!e || !e.isConnected) { const at = document.elementFromPoint(c.x, c.y); e = at && at.closest('button'); } return !!e && e.classList.contains('pressed'); }, c);
        if (on) pressed++; else missing.push(name + ': ' + c.name); await page.mouse.move(c.x < 640 ? c.x + 200 : c.x - 200, c.y < 400 ? c.y + 160 : c.y - 160, { steps: 3 }); await page.mouse.up(); } }
    const times = await page.evaluate(() => window.__press), worst = Math.max(0, ...times);
    ok(total > 20 && pressed === total, 'every button shows a pressed state on pointer down (' + pressed + ' of ' + total + ')' + (missing.length ? ': ' + missing.slice(0, 5).join('; ') : ''));
    ok(times.length >= total && worst < 50, 'the pressed state arrives within 50 ms of pointer down (slowest ' + worst.toFixed(1) + ' ms)');
    ok(await page.evaluate(() => Object.keys(window.catchmentState.hospitals).length > 5 && window.catchmentState.mode === 'plan' && document.getElementById('dialog').hidden), 'pressing every button and dragging off fired nothing (still planning, nothing cleared, no dialog)');
    // the action fires on release, not on press
    await page.reload(); await page.waitForSelector('#btnToday'); await page.waitForTimeout(400);
    const bt = await page.evaluate(() => { const r = document.getElementById('btnToday').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.mouse.move(bt.x, bt.y); await page.mouse.down(); await page.waitForTimeout(120); const atDown = await page.evaluate(() => Object.keys(window.catchmentState.hospitals).length);
    await page.mouse.up(); await page.waitForTimeout(80); const atUp = await page.evaluate(() => Object.keys(window.catchmentState.hospitals).length);
    ok(atDown === 0 && atUp > 5, 'the action fires on release, not on press (hospitals: ' + atDown + ' while held, ' + atUp + ' after release)');
    // dragging off cancels
    const bc = await page.evaluate(() => { const r = document.getElementById('btnClear').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.mouse.move(bc.x, bc.y); await page.mouse.down(); const wasPressed = await page.evaluate(() => document.getElementById('btnClear').classList.contains('pressed'));
    await page.mouse.move(bc.x - 240, bc.y + 120, { steps: 4 }); const stillPressed = await page.evaluate(() => document.getElementById('btnClear').classList.contains('pressed')); await page.mouse.up(); await page.waitForTimeout(80);
    ok(wasPressed && !stillPressed && await page.isHidden('#dialog'), 'dragging off a pressed button cancels it (Clear asked nothing)');
    // focus rings: keyboard only
    await page.click('#btnUndo', { force: true }).catch(() => {}); await page.click('#trayTools [data-tab=hospitals]'); const afterClick = await page.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? getComputedStyle(a).outlineStyle : 'none'; });
    await page.keyboard.press('Tab'); const afterTab = await page.evaluate(() => { const a = document.activeElement, cs = getComputedStyle(a); return { style: cs.outlineStyle, width: cs.outlineWidth, offset: cs.outlineOffset, tag: a.tagName }; });
    ok(afterClick === 'none' && afterTab.style === 'solid' && afterTab.width === '2px' && afterTab.offset === '2px', 'focus rings appear only for the keyboard: none after a click, a 2 px ring 2 px out after Tab (' + afterClick + ' / ' + afterTab.style + ' ' + afterTab.width + ')');
    // a disabled control still answers: a shake and the reason
    await page.reload(); await page.waitForSelector('#btnToday'); await page.waitForTimeout(300);
    const bu = await page.evaluate(() => { const r = document.getElementById('btnUndo').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, op: getComputedStyle(document.getElementById('btnUndo')).opacity }; });
    await page.mouse.move(bu.x, bu.y); await page.mouse.down(); const shook = await page.evaluate(() => document.getElementById('btnUndo').classList.contains('shake')), why = await page.evaluate(() => { const t = document.getElementById('tip'); return t.hidden ? '' : t.textContent; }); await page.mouse.up();
    ok(bu.op === '0.4' && shook && /Nothing to undo/.test(why), 'a disabled button is at 40% and a tap on it shakes and says why ("' + why + '")');
    // tooltips after about 400 ms of hover
    await page.mouse.move(5, 300); await page.evaluate(() => window.CatchmentFeel.hideTip()); await page.waitForTimeout(700); const bs = await page.evaluate(() => { const r = document.getElementById('btnSettings').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.mouse.move(bs.x, bs.y, { steps: 2 }); await page.waitForTimeout(200); const early = await page.isVisible('#tip'); await page.waitForTimeout(450); const late = await page.isVisible('#tip'), tipText = late ? await page.textContent('#tip') : '';
    ok(!early && late && /Settings/.test(tipText), 'a tooltip appears after about 400 ms of hover, not before ("' + tipText + '")'); await page.mouse.move(5, 300);
    // widths hold when labels change: the primary button, pause and play, a busy button
    const w = sel => page.evaluate(s => document.querySelector(s).offsetWidth, sel); // the laid-out width (a press scales the button for a moment; that is not a change of width)
    await page.click('#btnToday'); const play0 = await w('#btnPlay'); await page.click('#btnPlay'); const playBusy = await w('#btnPlay');
    await page.waitForSelector('#replay:not([hidden])', { timeout: 90000 }); const play1 = await w('#btnPlay'), pause0 = await w('#btnPause'); if (await page.isVisible('#bannerOk')) await page.click('#bannerOk'); await page.click('#btnPause'); const pause1 = await w('#btnPause'); await page.click('#btnPause'); const pause2 = await w('#btnPause');
    const sp = await page.evaluate(() => Array.from(document.querySelectorAll('.speed')).map(b => b.offsetWidth)); await page.click('.speed[data-speed="4"]'); const sp2 = await page.evaluate(() => Array.from(document.querySelectorAll('.speed')).map(b => b.offsetWidth));
    ok(play0 === play1 && play0 === playBusy && pause0 === pause1 && pause1 === pause2 && sp.join() === sp2.join(), 'no button changes width when its label changes (Play ' + play0 + ' / running ' + playBusy + ' / Edit plan ' + play1 + ' px; Pause ' + pause0 + ' / Play ' + pause1 + ' px)');
    // numbers: a dotted underline on every tappable number, opening its source and grade; the budget rolls
    await page.click('#btnPlay'); await page.waitForSelector('#btnToday'); await page.click('#trayTools [data-tab=ambulances]'); const fig = await page.evaluate(() => { const f = document.querySelector('#panel .fig'); const cs = getComputedStyle(f); return { line: cs.textDecorationLine, style: cs.textDecorationStyle }; });
    await page.click('#panel .fig'); const tag = await page.textContent('#figTag');
    ok(fig.line === 'underline' && fig.style === 'dotted' && /Grade [ABCD]/.test(tag), 'a tappable number carries a dotted underline and opens its source and grade'); await page.keyboard.press('Escape'); ok(await page.isHidden('#figTag'), 'Escape closes the source tag');
    await page.click('#btnClear'); await page.click('#dialogYes'); const mid = []; for (let i = 0; i < 8; i++) { mid.push(await page.evaluate(() => document.getElementById('budget').textContent)); await page.waitForTimeout(40); } await page.waitForTimeout(500); const end = await page.evaluate(() => document.getElementById('budget').textContent);
    ok(new Set(mid).size >= 4 && /£0m of/.test(end), 'the budget number rolls to its new value (' + new Set(mid).size + ' values seen on the way to "' + end + '")'); await page.click('#btnUndo');
    // sound is off unless turned on; haptics only where the browser has them
    const snd = await page.evaluate(() => ({ pref: window.CatchmentFeel.prefs.get('sound'), names: window.CatchmentSound.names.length, running: window.CatchmentSound.running }));
    ok(snd.pref !== true && !snd.running && snd.names >= 8, 'sound is off by default (' + snd.names + ' sounds ready, none playing)');
    // the side panel on a wide screen: the same sheet, as a panel that folds to a strip
    const s0 = await sheet(page); await page.click('#trayHandle'); await settled(page); const s1 = await sheet(page); await page.click('#trayHandle'); await settled(page); const s2 = await sheet(page);
    ok(s0.mode === 'side' && s0.size === 380 && s1.size === 44 && s2.size === 380, 'desktop: the sheet is a 380 px side panel that folds to a 44 px strip and back (' + [s0.size, s1.size, s2.size].join(' → ') + ')');
    // settings: opens as a sheet, Escape closes it; theme switches at once
    await page.click('#btnSettings'); await page.waitForSelector('#settings:not([hidden])'); const rows = await page.$$eval('#settings .set-row', r => r.map(x => x.querySelector('.set-name').firstChild.textContent)); const how = await page.isVisible('#setHow');
    ok(rows.join() === 'Sound,Haptics,Reduce motion,Stop at every issue,Theme' && how, 'settings: sound, haptics, reduced motion, theme and "How to play" (' + rows.join(', ') + ')');
    await page.click('[data-theme-pick=paper]'); const th1 = await page.evaluate(() => document.documentElement.dataset.theme + ' ' + getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()); await page.click('[data-theme-pick=lowpoly]'); const th2 = await page.evaluate(() => document.documentElement.dataset.theme + ' ' + getComputedStyle(document.documentElement).getPropertyValue('--paper').trim());
    ok(/^paper #F7F4EA/i.test(th1) && /^lowpoly #F3EEE3/i.test(th2), 'the theme switches at once and is one block of colour variables (' + th1 + ' / ' + th2 + ')'); if (THEME) await page.click('[data-theme-pick=' + THEME + ']');
    await page.keyboard.press('Escape'); ok(await page.isHidden('#settings'), 'Escape closes settings');
    for (const [name, openIt, sel] of [['Sources and method', () => page.click('#btnMethod'), '#sheet'], ['What you\'ve learned', () => page.click('#btnLearned'), '#sheet'], ['the confirmation', () => page.click('#btnClear'), '#dialog'], ['an info card', () => page.evaluate(() => window.CatchmentV1UI.showCard('ae')), '#infocard']]) {
      await openIt(); await page.waitForSelector(sel + ':not([hidden])'); await page.waitForTimeout(150); await page.keyboard.press('Escape'); await page.waitForTimeout(100); ok(await page.isHidden(sel), 'Escape closes ' + name); }
    // the guided first minute can be replayed from settings
    await page.click('#btnSettings'); await page.click('#setHow'); await page.waitForSelector('#coach'); const c1 = await page.textContent('#coach'); await page.click('#btnToday'); await page.waitForTimeout(900); const c2 = await page.textContent('#coach');
    ok(/load Northern Ireland/.test(c1) && /run it for 10 years/.test(c2), '"How to play" replays the guided first minute: one hint at a time ("' + c1.replace('Skip', '').slice(0, 40) + '…" then "' + c2.replace('Skip', '').slice(0, 40) + '…")'); await page.click('#coachSkip');
    await page.context().close(); }

  // ---------------------------------------------------------------- the bottom sheet and tap targets (phone, real touch)
  { const page = await open(PHONE, '#design'); await page.waitForSelector('#btnToday'); const cdp = await page.context().newCDPSession(page);
    let s = await sheet(page); const Z = s.sizes;
    ok(s.mode === 'bottom' && s.state === 'half' && Math.abs(Z.peek - 72) <= 1 && Math.abs(Z.half - 0.45 * 844) <= 2 && Math.abs(Z.full - 0.92 * 844) <= 2, 'phone: the sheet opens at half; peek ' + Z.peek + ' px, half ' + Z.half + ' px (45%), full ' + Z.full + ' px (92%)');
    // 1:1 drag: a slow drag of 100 px moves the sheet 100 px while the finger is down
    let h = await handleXY(page); const pt = y => [{ x: h.x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(h.y) }); for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(h.y - i * 10) }); await sleep(30); }
    const during = await sheet(page); await sleep(200); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await settled(page); s = await sheet(page);
    ok(Math.abs(during.size - (Z.half + 100)) <= 2 && s.state === 'full', 'the sheet follows the finger 1:1 (100 px up moved it ' + (during.size - Z.half) + ' px) and a slow, deliberate pull goes on to the next height (' + s.state + '; since Run 2, 6 Dec 2026: it used to spring back)'); await page.evaluate(() => window.CatchmentSheet.set('half')); await settled(page);
    // position snap: a slow drag most of the way to full lands on full
    h = await handleXY(page); await swipe(page, cdp, h.x, h.y, h.y - (Z.full - Z.half) * 0.7, 900, 14); await sleep(150); await settled(page); s = await sheet(page);
    ok(s.state === 'full' && s.size === Z.full, 'a slow drag past halfway snaps to full (' + s.size + ' px)');
    const dim = await page.evaluate(() => { const sc = document.getElementById('scrim'), cs = getComputedStyle(sc); return { op: +cs.opacity, bg: cs.backgroundColor, on: sc.classList.contains('on'), scroll: getComputedStyle(document.getElementById('sheetBody')).overflowY }; });
    ok(dim.on && dim.op > 0.95 && /0\.08\)/.test(dim.bg) && dim.scroll === 'auto', 'when full the map dims by about 8% (' + dim.bg + ') and the sheet\'s content scrolls inside it');
    // rubber band: pulling past full follows less and less, then springs back
    h = await handleXY(page); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(h.y) }); for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(h.y - i * 4) }); await sleep(25); }
    const band = await sheet(page); await sleep(150); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await settled(page); s = await sheet(page);
    ok(band.size > Z.full && band.size - Z.full < 30 && s.size === Z.full, 'pulled past full it rubber-bands (32 px of pull moved it ' + (band.size - Z.full) + ' px) and springs back');
    // tapping the dimmed map drops it to peek
    await page.touchscreen.tap(40, 54); await settled(page); s = await sheet(page); ok(s.state === 'peek' && s.size === Z.peek, 'tapping the dimmed map drops the sheet to peek (' + s.size + ' px)');
    const hid = await page.evaluate(() => getComputedStyle(document.getElementById('sheetBody')).overflowY); ok(hid === 'hidden', 'below full, the content does not scroll: a drag moves the sheet');
    // flick velocity: a quick, short flick (40 px in about 60 ms) goes to the next state
    h = await handleXY(page); await swipe(page, cdp, h.x, h.y, h.y - 40, 0, 2); await settled(page); s = await sheet(page); ok(s.state === 'half', 'a quick flick up of only 40 px goes from peek to half (' + s.state + ')');
    h = await handleXY(page); await swipe(page, cdp, h.x, h.y, h.y - 40, 0, 2); await settled(page); s = await sheet(page); ok(s.state === 'full', 'and again from half to full (' + s.state + ')');
    h = await handleXY(page); await swipe(page, cdp, h.x, h.y, h.y + 40, 0, 2); await settled(page); s = await sheet(page); ok(s.state === 'half', 'a quick flick down goes from full to half (' + s.state + ')');
    // a drag on the content itself moves the sheet when it is not full
    await swipe(page, cdp, 195, 700, 660, 0, 2); await settled(page); s = await sheet(page); ok(s.state === 'full', 'a flick on the sheet\'s content (not just the grip) moves it too (' + s.state + ')');
    h = await handleXY(page); await swipe(page, cdp, h.x, h.y, h.y + 40, 0, 2); await settled(page); h = await handleXY(page); await swipe(page, cdp, h.x, h.y, h.y + 40, 0, 2); await settled(page); s = await sheet(page); ok(s.state === 'peek', 'down again to peek (' + s.state + ')');
    // swipe down from peek dismisses it; the tray stays
    h = await handleXY(page); await swipe(page, cdp, h.x, h.y, h.y + 30, 0, 2); await settled(page); s = await sheet(page); const trayThere = await page.isVisible('#trayTools');
    ok(s.state === 'hidden' && s.size <= 24 && trayThere, 'a swipe down from peek dismisses the sheet (' + s.size + ' px of grip left) and the tray stays');
    // the grip steps through the states by tap; the height is remembered between visits
    await page.touchscreen.tap(195, 844 - 14); await settled(page); const t1 = (await sheet(page)).state; h = await handleXY(page); await page.touchscreen.tap(h.x, h.y); await settled(page); const t2 = (await sheet(page)).state; h = await handleXY(page); await page.touchscreen.tap(h.x, h.y); await settled(page); const t3 = (await sheet(page)).state;
    ok(t1 === 'peek' && t2 === 'half' && t3 === 'full', 'tapping the grip steps hidden → peek → half → full (' + [t1, t2, t3].join(' → ') + ')');
    await page.reload(); await page.waitForSelector('#btnToday'); await page.waitForTimeout(500); s = await sheet(page); ok(s.state === 'full', 'the sheet\'s height is remembered between visits (' + s.state + ' after a reload)');
    h = await handleXY(page); await swipe(page, cdp, h.x, h.y, h.y + 40, 0, 2); await settled(page);
    // swipe down closes every layer that can be closed
    for (const [name, openIt, sel] of [['settings', () => page.tap('#btnSettings'), '#settings'], ['the confirmation', () => page.tap('#btnClear'), '#dialog'], ['an info card', () => page.evaluate(() => window.CatchmentV1UI.showCard('ae')), '#infocard'], ['Sources and method', () => page.evaluate(() => document.getElementById('btnMethod').click()), '#sheet']]) {
      await openIt(); await page.waitForSelector(sel + ':not([hidden])'); await settled(page); await page.waitForTimeout(600); await settled(page); h = await handleXY(page); await swipe(page, cdp, h.x, h.y, h.y + 60, 0, 2); await settled(page); const shut = await page.isHidden(sel); ok(shut, 'a swipe down closes ' + name); if (!shut) { await page.keyboard.press('Escape'); await settled(page); } }
    // tap targets, screen by screen
    const check = async name => { await page.waitForTimeout(150); const bad = tooSmall(await controls(page)); ok(!bad.length, 'phone, ' + name + ': every control is at least 44 x 44 px' + (bad.length ? ' (' + bad.slice(0, 8).join('; ') + ')' : '')); };
    await page.evaluate(() => window.CatchmentSheet.set('full')); await settled(page); await check('planning (empty board)');
    await page.tap('#btnToday'); for (const tab of ['Hospital', 'Ambulance', 'GP', 'Staff', 'Care', 'Mental health']) { await page.evaluate(() => window.CatchmentSheet.set('half')); await settled(page); await page.click('.tabs >> text=' + tab); await page.evaluate(() => window.CatchmentSheet.set('full')); await settled(page); await check('the ' + tab + ' tab'); }
    await page.evaluate(() => window.CatchmentSheet.set('half')); await settled(page); await page.tap('#btnSettings'); await page.waitForSelector('#settings:not([hidden])'); await settled(page); await check('settings'); await page.tap('#setClose');
    await page.tap('#btnPlay'); await page.waitForSelector('#replay:not([hidden])', { timeout: 90000 }); await page.waitForTimeout(400); await check('a run');
    // alerts: at most two slips at a time, and never over the tray or the sheet
    await page.evaluate(() => { const X = window.CatchmentV1UI; X.flash('A test alert.'); X.news.show({ kind: 'bad', paper: 'Test', text: 'One' }); X.news.show({ kind: 'bad', paper: 'Test', text: 'Two' }); X.news.show({ kind: 'call', paper: 'Call', text: 'Three' }); }); await page.waitForTimeout(100);
    const slips = await page.evaluate(() => { const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }; const a = Array.from(document.querySelectorAll('#alerts .alert:not([hidden]), #alerts .news-item')).filter(vis), tray = document.getElementById('tray').getBoundingClientRect(), trayRow = document.getElementById('trayRun').getBoundingClientRect(); return { n: a.length, low: Math.max(0, ...a.map(e => e.getBoundingClientRect().bottom)), tray: trayRow.top }; });
    ok(slips.n >= 1 && slips.n <= 2 && slips.low <= slips.tray, 'with a banner, a flash and three headlines at once, ' + slips.n + ' slips show (at most two), all above the tray');
    if (await page.isVisible('#bannerOk')) await page.tap('#bannerOk'); await page.tap('#btnSkip'); await page.waitForSelector('#cardLine'); await settled(page); await check('the report');
    await page.context().close(); }
  { const page = await open(PHONE, ''); await page.waitForSelector('#menuBar:not([hidden])'); await page.waitForTimeout(300); const bad = tooSmall(await controls(page)); ok(!bad.length, 'phone, the menu: every control is at least 44 x 44 px' + (bad.length ? ' (' + bad.join('; ') + ')' : ''));
    const s = await sheet(page); ok(s.layer === 'menu' && s.state === 'gone', 'on the menu the sheet is off the screen: the mode buttons are on the map'); await page.context().close(); }

  // ---------------------------------------------------------------- reduced motion
  { const page = await open(PHONE, '#design', { reducedMotion: 'reduce' }); await page.waitForSelector('#btnToday');
    const r = await page.evaluate(() => { const M = window.CatchmentMotion; let calls = 0, vals = []; M.spring({ from: 0, to: 100, velocity: 4000, onUpdate: v => { vals.push(v); } }); M.tween(500, e => { calls++; });
      const site = document.querySelector('.site.hint'), cs = site ? getComputedStyle(site) : null;
      return new Promise(res => setTimeout(() => res({ reduced: M.reduced(), cls: document.documentElement.classList.contains('reduced-motion'), tweenCalls: calls, overshoot: Math.max(...vals) > 100.5, settled: Math.abs(vals[vals.length - 1] - 100) < 1, pulse: cs ? cs.animationDuration : 'none' }), 900)); });
    ok(r.reduced && r.cls && r.tweenCalls === 1 && !r.overshoot && r.settled, 'reduced motion: glides jump straight to the end and springs settle without overshoot');
    ok(r.pulse === 'none' || parseFloat(r.pulse) <= 0.001, 'reduced motion: the pulse on the empty board\'s sites is off (' + r.pulse + ')');
    const vb = await page.evaluate(() => { window.CatchmentV1UI.setFocus('western'); return document.getElementById('map').getAttribute('viewBox'); }); ok(!/^0 0 1000/.test(vb), 'reduced motion: focusing a trust area cuts straight there, no camera glide');
    await page.evaluate(() => window.CatchmentSheet.set('full')); const at = await page.evaluate(() => new Promise(res => { const out = []; let n = 0; const f = () => { out.push(window.CatchmentSheet.size); if (++n < 30) requestAnimationFrame(f); else res(out); }; f(); })), full = (await sheet(page)).sizes.full;
    ok(Math.max(...at) <= full + 0.5, 'reduced motion: the sheet settles at full without overshoot (highest ' + Math.round(Math.max(...at)) + ' of ' + full + ' px)');
    await page.context().close(); }
  { const page = await open(DESK, '#design'); await page.waitForSelector('#btnToday'); await page.click('#btnSettings'); await page.click('#setMotion'); const on = await page.evaluate(() => window.CatchmentMotion.reduced() && document.documentElement.classList.contains('reduced-motion')); await page.click('#setMotion'); const off = await page.evaluate(() => window.CatchmentMotion.reduced());
    ok(on && !off, 'the game\'s own "Reduce motion" switch does the same as the device setting'); await page.context().close(); }

  ok(!errors.length, 'no errors in the browser console' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  console.log(fails ? '\nFeel check FAILED (' + fails + ')' : '\nFeel check passed'); process.exit(fails ? 1 : 0);
})();

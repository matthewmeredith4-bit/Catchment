// Accessibility check (design build, 5 Dec 2026).
//   1. Contrast: every piece of text on the main screens against the background actually behind it (WCAG AA: 4.5:1,
//      or 3:1 for large text), in both themes.
//   2. Colour-blind simulations (deuteranopia, protanopia, tritanopia) of the main screens, saved as images under
//      docs/reviews/2026-12-05-design/a11y/ for a person to look at.
//   3. Keyboard: Tab reaches every control on screen.
//   4. A screen-reader summary of the model is present and changes with the board.
// Run: node v1/checks/a11y.js [--no-images]
'use strict';
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const URL = 'file://' + path.join(__dirname, '../index.html');
const OUT = path.join(__dirname, '../../docs/reviews/2026-12-05-design/a11y'), IMAGES = process.argv.indexOf('--no-images') < 0;

// in the page: each visible text node's colour against the nearest opaque background behind it
const contrast = page => page.evaluate(() => {
  const parse = c => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(/[, /]+/).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const bgOf = el => { const stack = []; for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break; } }
    let base = { r: 255, g: 255, b: 255, a: 1 }; for (let i = stack.length - 1; i >= 0; i--) base = over(stack[i], base); return base; };
  const bad = [], seen = new Set(); let count = 0; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) { const text = t.nodeValue.trim(); if (!text) continue; const el = t.parentElement; if (!el || el.closest('[hidden], script, style, svg, .sr, [aria-hidden=true]')) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue; const r = el.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue;
    let dim = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) dim *= +getComputedStyle(n).opacity; if (el.closest('button:disabled, [aria-disabled=true]')) continue; // disabled controls are exempt (WCAG 1.4.3)
    const fg0 = parse(cs.color); if (!fg0) continue; const bg = bgOf(el), fg = over({ r: fg0.r, g: fg0.g, b: fg0.b, a: fg0.a * dim }, bg), l1 = lum(fg), l2 = lum(bg), ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700, large = size >= 24 || (size >= 18.66 && bold), need = large ? 3 : 4.5; count++;
    if (size < 11.9) { const k = 'small|' + text.slice(0, 30); if (!seen.has(k)) { seen.add(k); bad.push('"' + text.slice(0, 30) + '" is ' + size + ' px (under 12)'); } }
    if (ratio < need - 0.01) { const k = cs.color + '|' + JSON.stringify(bg) + '|' + (el.className || el.tagName); if (!seen.has(k)) { seen.add(k); bad.push('"' + text.slice(0, 30) + '" ' + ratio.toFixed(2) + ':1 (needs ' + need + ') ' + cs.color + ' on rgb(' + [bg.r, bg.g, bg.b].map(Math.round).join(',') + ') .' + (el.className || el.tagName)); } } }
  return { count, bad }; });
// in the page: the 2D map's own text and marks against the land (3:1 for graphics and large text)
const tabbable = page => page.evaluate(() => Array.from(document.querySelectorAll('button, select, input, a[href], [tabindex="0"]')).filter(e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width && r.height && cs.visibility !== 'hidden' && !e.disabled && !e.closest('[hidden]') && !e.closest('[inert]') && e.tabIndex >= 0; }).map((e, i) => { e.dataset.a11y = String(i); return { i, name: e.id || e.getAttribute('aria-label') || (e.textContent || '').trim().slice(0, 20) || e.tagName }; }));

(async () => {
  const pw = require('playwright'), browser = await pw.chromium.launch(), errors = [];
  if (IMAGES) fs.mkdirSync(OUT, { recursive: true });
  const open = async (vp, hash, theme) => { const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: !!vp.touch, isMobile: !!vp.touch });
    await ctx.addInitScript(t => { try { localStorage.setItem('catchment_prefs', JSON.stringify({ theme: t })); } catch (e) { /* no storage */ } }, theme);
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); await page.goto(URL + (hash || '')); await page.waitForTimeout(500); return page; };
  const PHONE = { name: 'phone', width: 390, height: 844, touch: true }, DESK = { name: 'desktop', width: 1280, height: 800 };
  const cvd = async (page, name) => { if (!IMAGES) return; const cdp = await page.context().newCDPSession(page);
    for (const type of ['deuteranopia', 'protanopia', 'tritanopia']) { await cdp.send('Emulation.setEmulatedVisionDeficiency', { type }); await page.screenshot({ path: path.join(OUT, name + '-' + type + '.jpg'), type: 'jpeg', quality: 62 }); }
    await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' }); await page.screenshot({ path: path.join(OUT, name + '-normal.jpg'), type: 'jpeg', quality: 62 }); };

  for (const theme of ['lowpoly', 'paper']) for (const vp of [PHONE, DESK]) {
    const tag = theme + ', ' + vp.name, results = [], shot = vp === PHONE || theme === 'lowpoly';
    const test = async (name, page) => { await page.waitForTimeout(250); const r = await contrast(page); results.push(r.count); ok(!r.bad.length, tag + ', ' + name + ': ' + r.count + ' pieces of text meet AA contrast and are 12 px or more' + (r.bad.length ? ' — ' + r.bad.slice(0, 6).join(' | ') : '')); };
    let page = await open(vp, '', theme); await page.waitForSelector('#menuBar:not([hidden])'); await test('menu', page); if (shot) await cvd(page, theme + '-' + vp.name + '-menu');
    await page.click('[data-mode=seven]'); await test('menu with the Seven Days list', page);
    await page.click('#menuBack'); /* the three scenarios take the four modes' place; Back returns */
    await page.click('[data-mode=design]'); await page.waitForSelector('#btnToday'); await page.waitForFunction(() => document.getElementById('menuBar').hidden && !document.body.classList.contains('arriving')); /* the menu's buttons have eased away and the bar has arrived */ await test('planning, empty', page);
    await page.click('#btnToday'); await page.click('[data-site=antrim]'); await test('planning, a hospital', page); if (shot) await cvd(page, theme + '-' + vp.name + '-planning');
    for (const tab of ['Ambulance', 'GP', 'Staff', 'Care', 'Mental health']) { await page.click('.tabs >> text=' + tab); await test('the ' + tab + ' tab', page); }
    await page.click('#btnSettings'); await page.waitForSelector('#settings:not([hidden])'); await page.waitForTimeout(450); /* the tray behind fades out as the sheet opens: measure once it has */ await test('settings', page); await page.click('#setClose');
    await page.evaluate(() => document.getElementById('btnMethod').click()); await page.waitForSelector('#sheet:not([hidden])'); await page.waitForTimeout(450); await test('Sources and method', page); await page.click('#sheetClose');
    await page.click('#btnPlay'); await page.waitForSelector('#banner:not([hidden])', { timeout: 120000 }); await page.waitForTimeout(400); await test('a run stopped at the first overflow (banner and info card)', page); if (shot) await cvd(page, theme + '-' + vp.name + '-run');
    await page.evaluate(() => { const X = window.CatchmentV1UI; X.news.show({ kind: 'bad', paper: 'The Test Paper', text: 'A test headline about a hospital' }); document.querySelector('.fig') && 0; }); await test('a headline slip', page);
    if (await page.isVisible('#cardClose')) await page.click('#cardClose'); await page.click('#bannerOk'); await page.click('#btnPause'); await test('a hospital\'s day', page);
    await page.click('#btnSkip'); await page.waitForSelector('#cardLine'); await page.waitForTimeout(600); await test('the report', page); if (shot) await cvd(page, theme + '-' + vp.name + '-report');
    await page.context().close();
    page = await open(vp, '#ni', theme); await page.waitForSelector('#btnPlay'); await page.click('#btnPlay'); await page.waitForFunction(() => window.catchmentState.mode === 'replay', null, { timeout: 120000 }); while (await page.isHidden('#decision')) { if (await page.isVisible('#bannerOk')) await page.click('#bannerOk'); else await page.click('#btnSkip'); await page.waitForTimeout(150); } await test('a decision round', page); if (shot) await cvd(page, theme + '-' + vp.name + '-decision'); await page.context().close();
    for (const m of ['week', 'case_ward', 'daily', 'covid', 'plague1348']) { page = await open(vp, '#' + m, theme); await page.waitForTimeout(600); await test(m + ' planning', page); if (m === 'plague1348' && shot) await cvd(page, theme + '-' + vp.name + '-1348'); await page.context().close(); }
  }

  // keyboard: Tab reaches every control on screen (planning with a hospital open; then a run)
  { const page = await open(DESK, '#design', 'lowpoly'); await page.waitForSelector('#btnToday'); await page.click('#btnToday'); await page.click('[data-site=antrim]');
    for (const name of ['planning', 'a run']) { if (name === 'a run') { await page.click('#btnPlay'); await page.waitForSelector('#banner:not([hidden])', { timeout: 120000 }); await page.waitForTimeout(300); }
      const want = await tabbable(page), got = new Set(); await page.evaluate(() => { document.activeElement && document.activeElement.blur(); });
      for (let i = 0; i < want.length + 40; i++) { await page.keyboard.press('Tab'); const id = await page.evaluate(() => document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.a11y : null); if (id != null) got.add(+id); }
      const missed = want.filter(w => !got.has(w.i)).map(w => w.name);
      ok(want.length > 20 && !missed.length, 'keyboard, ' + name + ': Tab reaches all ' + want.length + ' controls on screen' + (missed.length ? ' (missed: ' + missed.slice(0, 8).join(', ') + ')' : ''));
      const ring = await page.evaluate(() => { const a = document.activeElement, cs = getComputedStyle(a); return cs.outlineStyle + ' ' + cs.outlineWidth; }); ok(/solid 2px/.test(ring), 'keyboard, ' + name + ': the focused control shows a 2 px ring'); }
    // Enter on a focused site builds; Escape steps back out
    await page.context().close(); }

  // the model in words
  { const page = await open(DESK, '#design', 'lowpoly'); await page.waitForSelector('#btnToday'); const empty = await page.textContent('#mapSummary'); await page.click('#btnToday'); const plan = await page.textContent('#mapSummary'), live = await page.getAttribute('#mapSummary', 'aria-live'), label = await page.getAttribute('#map', 'aria-label');
    await page.click('#btnPlay'); await page.waitForSelector('#banner:not([hidden])', { timeout: 120000 }); const run = await page.textContent('#mapSummary');
    ok(/no hospitals placed/.test(empty) && /Belfast Trust: 3 hospitals/.test(plan) && live === 'polite' && !!label, 'the model has a screen-reader summary while planning ("' + plan.slice(0, 60) + '…")');
    ok(/Belfast Trust: 3 hospitals, (\d+|none) over capacity/.test(run) && /year 1/.test(run), 'and during a run it gives the date and how many hospitals in each trust are over capacity ("' + run.slice(0, 90) + '…")');
    const names = await page.evaluate(() => Array.from(document.querySelectorAll('button')).filter(b => { const r = b.getBoundingClientRect(); return r.width && !b.closest('[hidden]'); }).filter(b => !(b.textContent || '').trim() && !b.getAttribute('aria-label')).map(b => b.id || b.className));
    ok(!names.length, 'every button has a name a screen reader can say' + (names.length ? ' (unnamed: ' + names.join(', ') + ')' : ''));
    await page.context().close(); }

  if (IMAGES) ok(fs.readdirSync(OUT).filter(f => /opia\.jpg$/.test(f)).length >= 30, 'colour-blind simulations saved for a person to look at: ' + fs.readdirSync(OUT).filter(f => /opia\.jpg$/.test(f)).length + ' images in docs/reviews/2026-12-05-design/a11y/');
  ok(!errors.length, 'no errors in the browser console' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  console.log(fails ? '\nAccessibility check FAILED (' + fails + ')' : '\nAccessibility check passed'); process.exit(fails ? 1 : 0);
})();

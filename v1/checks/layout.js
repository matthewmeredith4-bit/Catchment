// Layout and access check (overnight run, 5 Dec 2026): one regression test for each P1 fault found in the test sweep
// (docs/reviews/2026-12-05-test-sweep.md), plus the back button, keyboard access and the no-deaths rule for COVID-19.
'use strict';
const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const URL = 'file://' + path.join(__dirname, '../index.html');
const CONTROLS = ['#btnPause', '#scrub', '#btnSkip', '.speed[data-speed="1"]'];
// is the element fully on screen and the thing actually under its own centre?
const onScreen = (page, sels) => page.evaluate(sels => sels.map(s => { const e = document.querySelector(s); if (!e) return s + ' missing'; const r = e.getBoundingClientRect(); if (!r.width) return s + ' hidden';
  if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) return s + ' off screen (' + Math.round(r.left) + ',' + Math.round(r.top) + ' to ' + Math.round(r.right) + ',' + Math.round(r.bottom) + ' in ' + innerWidth + 'x' + innerHeight + ')';
  const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t && (t === e || e.contains(t) || t.contains(e)) ? '' : s + ' covered'; }).filter(Boolean), sels);
const small = (page, min) => page.evaluate(min => { const out = [], vh = innerHeight, vw = innerWidth;
  document.querySelectorAll('button, select, input, a[href], [role=button]').forEach(e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (!r.width || !r.height || cs.visibility === 'hidden' || e.closest('[hidden]') || e.closest('[inert]') || r.bottom < 0 || r.top > vh) return;
    if (e.closest('svg') || e.classList.contains('fig')) return; // map marks are checked with the map; numbers inside a sentence are inline targets (exempt in WCAG 2.5.8)
    const t = document.elementFromPoint(Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), Math.min(vh - 1, Math.max(0, r.top + r.height / 2))); if (t && t !== e && !e.contains(t) && !t.contains(e)) return;
    if (r.height < min - .5 || r.width < min - .5) out.push((e.id || e.textContent.trim().slice(0, 20) || e.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }); return out; }, min);
const mapBox = page => page.evaluate(() => { const r = document.getElementById('map').getBoundingClientRect(); return { w: r.width, h: r.height }; });
(async () => {
  const pw = require('playwright'), browser = await pw.chromium.launch(), errors = [];
  const open = async (vp, hash) => { const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: !!vp.touch, isMobile: !!vp.touch }); const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(vp.name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(vp.name + ': ' + m.text()); });
    await page.goto(URL + (hash || '')); return page; };
  const replay = async page => { await page.click('#btnToday'); await page.click('#btnPlay'); await page.waitForSelector('#replay:not([hidden])', { timeout: 90000 }); await page.waitForTimeout(600); };

  // #1 controls stay on screen: phone landscape, a 320 px phone, phone portrait, tablet, desktop
  for (const vp of [{ name: 'phone landscape', width: 844, height: 390, touch: true }, { name: 'small phone (320 px)', width: 320, height: 568, touch: true }, { name: 'phone', width: 390, height: 844, touch: true }, { name: 'tablet', width: 820, height: 1180, touch: true }, { name: 'desktop', width: 1440, height: 900 }]) {
    const page = await open(vp, '#design'); await page.waitForSelector('#btnToday');
    const planBad = await onScreen(page, ['#btnPlay', '#btnMenu', '#btnToday']), m0 = await mapBox(page);
    ok(!planBad.length && m0.h >= 150 && m0.w >= 200, vp.name + ': planning shows Play, Menu, Load NI today and a map of ' + Math.round(m0.w) + 'x' + Math.round(m0.h) + ' px' + (planBad.length ? ' (' + planBad.join('; ') + ')' : ''));
    const side = await page.evaluate(() => { const b = document.querySelector('.sideways-test'); return document.documentElement.scrollWidth - innerWidth; });
    ok(side <= 1, vp.name + ': no sideways scrolling');
    await replay(page); const bad = await onScreen(page, CONTROLS), m1 = await mapBox(page);
    ok(!bad.length, vp.name + ': Pause, Skip, the scrub bar and the speeds are on screen during a run' + (bad.length ? ' (' + bad.join('; ') + ')' : ''));
    // #6 the map keeps most of its pane during a run, alerts and all
    ok(m1.h >= Math.min(m0.h, 150) * .7 && m1.w >= m0.w * .9, vp.name + ': the map stays ' + Math.round(m1.w) + 'x' + Math.round(m1.h) + ' px during a run (planning ' + Math.round(m0.w) + 'x' + Math.round(m0.h) + ')');
    if (vp.name === 'tablet') ok(m0.w >= vp.width * .9, 'tablet: the map uses the full width (' + Math.round(m0.w) + ' of ' + vp.width + ' px)');
    // #2 the result of a run is on screen
    if (await page.isVisible('#bannerOk')) await page.click('#bannerOk');
    await page.click('#btnSkip'); await page.waitForSelector('#cardLine', { timeout: 30000 }); await page.waitForTimeout(500);
    const rep = await page.evaluate(() => { const r = document.getElementById('cardLine').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.height > 0; });
    ok(rep, vp.name + ': after Skip to end the report\'s headline is on screen');
    // #9 tap targets
    if (vp.touch) { const s = await small(page, 44); ok(!s.length, vp.name + ': every control showing on the report is at least 44 px' + (s.length ? ' (' + s.slice(0, 8).join('; ') + ')' : '')); }
    await page.context().close();
  }
  // #3, #4, #9 on a phone, planning
  { const page = await open({ name: 'phone', width: 390, height: 844, touch: true }, '#design'); await page.waitForSelector('#btnToday');
    const top = await page.evaluate(() => document.querySelector('main').getBoundingClientRect().top);
    ok(top <= 150, 'phone: the top bar, goal and strip take ' + Math.round(top) + ' px (at most 150)');
    const first = await page.evaluate(() => { const p = document.querySelector('#panel p'); const r = p.getBoundingClientRect(), s = document.getElementById('side').getBoundingClientRect(); return r.bottom <= s.bottom + 1 && r.top >= s.top - 1; });
    ok(first, 'phone: the first instruction is shown whole in the panel');
    await page.click('#btnToday'); for (const tab of ['Hospital', 'Ambulance', 'GP', 'Staff', 'Care', 'Mental health']) { await page.click('.tabs >> text=' + tab); await page.waitForTimeout(80);
      const s = await small(page, 44); ok(!s.length, 'phone, ' + tab + ' tab: every control is at least 44 px' + (s.length ? ' (' + s.slice(0, 8).join('; ') + ')' : '')); }
    // #8 the staff numbers are shown whole
    await page.click('.tabs >> text=Staff'); const clipped = await page.evaluate(() => Array.from(document.querySelectorAll('#panel input[type=number], #panel input[inputmode]')).filter(i => i.scrollWidth > i.clientWidth + 1).map(i => i.id || i.value));
    ok(!clipped.length, 'phone: no number box on the Staff tab cuts off its number' + (clipped.length ? ' (' + clipped.join(', ') + ')' : ''));
    await page.context().close(); }
  { const page = await open({ name: 'desktop', width: 1440, height: 900 }, '#design'); await page.waitForSelector('#btnToday'); await page.click('#btnToday'); await page.click('.tabs >> text=Staff');
    const clipped = await page.evaluate(() => Array.from(document.querySelectorAll('#panel input[type=number], #panel input[inputmode]')).filter(i => i.scrollWidth > i.clientWidth + 1).map(i => i.id || i.value));
    ok(!clipped.length, 'desktop: no number box on the Staff tab cuts off its number' + (clipped.length ? ' (' + clipped.join(', ') + ')' : ''));
    // keyboard: a hospital can be built without a pointer
    await page.click('#btnClear'); await page.keyboard.press('Escape'); ok(!(await page.isVisible('#dialog')), 'Escape closes the confirmation');
    await page.click('#btnClear'); await page.click('#dialogYes');
    await page.click('#trayTools [data-tab=hospitals]'); /* possible sites show only while the Hospital tool is on */
    await page.focus('[data-site]'); await page.keyboard.press('Enter'); await page.waitForSelector('#btnBuild'); await page.focus('#btnBuild'); await page.keyboard.press('Enter');
    ok(await page.evaluate(() => Object.keys(window.catchmentState.hospitals).length === 1), 'keyboard: Tab to a site, Enter, then Build places a hospital');
    await page.click('#btnMethod'); await page.waitForSelector('#sheet:not([hidden])'); await page.keyboard.press('Escape'); ok(!(await page.isVisible('#sheet')), 'Escape closes Sources and method');
    await page.context().close(); }
  // the browser's Back button returns to the menu; behind the menu nothing can be reached with Tab
  { const page = await open({ name: 'desktop', width: 1280, height: 800 }, ''); await page.waitForSelector('#menuBar:not([hidden])');
    ok(await page.evaluate(() => document.getElementById('top').inert === true), 'menu: the screen behind it is out of reach of the keyboard');
    await page.click('[data-mode=design]'); await page.waitForSelector('#btnToday'); ok(/Design/.test(await page.title()), 'the page title names the mode (' + await page.title() + ')');
    await page.goBack(); await page.waitForTimeout(300); ok(await page.isVisible('#menuBar'), 'the browser\'s Back button returns to the menu');
    await page.context().close(); }
  // COVID-19 shows no deaths anywhere (brief of 5 Dec 2026)
  { const page = await open({ name: 'desktop', width: 1280, height: 800 }, '#covid'); await page.waitForSelector('#covidPreview'); let text = await page.evaluate(() => document.body.innerText);
    await page.evaluate(() => document.querySelectorAll('.measure-ev').forEach(b => b.click())); text += await page.evaluate(() => document.body.innerText);
    await page.click('#btnPlay'); await page.waitForSelector('#replay:not([hidden])', { timeout: 120000 }); await page.click('#btnSkip'); await page.waitForSelector('#covidScore', { timeout: 30000 }); await page.click('#btnCovidParts'); text += await page.evaluate(() => document.body.innerText);
    const hit = (text.match(/[^.\n]*\b(deaths?|died|mortality)\b[^.\n]*/gi) || []);
    ok(!hit.length, 'COVID-19: the measures, evidence and report mention no deaths' + (hit.length ? ' ("' + hit[0].trim().slice(0, 120) + '")' : ''));
    await page.context().close(); }
  ok(!errors.length, 'no errors in the browser console' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  console.log(fails ? '\nLayout check FAILED (' + fails + ')' : '\nLayout check passed'); process.exit(fails ? 1 : 0);
})();

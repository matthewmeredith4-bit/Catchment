// UI check (3 Dec 2026 brief): alerts never cover the controls (A1), the opening menu (A2), clear and undo (A3),
// trust-area focus (A8), hospital health (A9), info cards (A10), speeds and save/resume (A11). Phone portrait and desktop.
'use strict';
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const OUT = path.join(__dirname, '../out'); fs.mkdirSync(OUT, { recursive: true });
const URL = 'file://' + path.join(__dirname, '../index.html');
const NCASES = JSON.parse(fs.readFileSync(path.join(__dirname, '../crisis/cases.json'), 'utf8')).cases.filter(c => !c.hidden).length; // Seven Days' named cases
const CONTROLS = ['#btnPause', '#scrub', '.speed[data-speed="1"]', '.speed[data-speed="4"]', '#btnSkip'];
// every alert box against every control: no overlap, and the control is the element actually under its own centre
async function noCover(page, label) {
  const r = await page.evaluate(sel => { const box = e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
    // an alert's box is the part of it that shows: the alerts scroll inside their own area over the map, which clips them
    const clip = document.getElementById('alerts').getBoundingClientRect(), vis = e => { const b = box(e); if (!e.closest('#alerts')) return b; const y0 = Math.max(b.y, clip.top), y1 = Math.min(b.y + b.h, clip.bottom); return { x: b.x, y: y0, w: b.w, h: Math.max(0, y1 - y0) }; };
    const alerts = Array.from(document.querySelectorAll('#alerts .alert:not([hidden]), #alerts .news-item, #strip:not([hidden]), #infocard:not([hidden])')).map(vis).filter(b => b.w > 0 && b.h > 0);
    const out = []; sel.forEach(s => { const e = document.querySelector(s); if (!e) { out.push({ s, missing: true }); return; } const c = box(e); if (!c.w) return;
      const hit = alerts.some(a => a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h);
      const top = document.elementFromPoint(c.x + c.w / 2, c.y + c.h / 2); out.push({ s, hit, reachable: !!top && (top === e || e.contains(top)) }); });
    return { alerts: alerts.length, out }; }, CONTROLS);
  const bad = r.out.filter(x => x.missing || x.hit || !x.reachable);
  ok(r.alerts > 0 && !bad.length, label + ': ' + r.alerts + ' alert(s) showing and none covers the play, pause, speed or scrub controls' + (bad.length ? ' (' + JSON.stringify(bad) + ')' : ''));
}
(async () => {
  let pw; try { pw = require('playwright'); } catch (e) { console.log('Playwright not available'); process.exit(1); }
  const browser = await pw.chromium.launch(), errors = [];
  for (const vp of [{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } }); page.on('pageerror', e => errors.push(vp.name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(vp.name + ': ' + m.text()); });
    // A2: the menu, one card per mode, Outbreak opens a sub-menu
    await page.goto(URL); await page.waitForSelector('#menuBar:not([hidden])');
    const cards = await page.$$eval('#menuCards .menu-card', b => b.map(x => x.getAttribute('aria-label')));
    ok(cards.length === 4 && /^Design\. \S/.test(cards[0]) && /^Scenarios\. \S/.test(cards[1]) && /^Northern Ireland\. \S/.test(cards[2]) && /^Seven Days \(Beta\)\. \S/.test(cards[3]), vp.name + ': the game opens on a menu with four mode buttons (Seven Days took the place of Daily and Outbreak on 15 Dec 2026), each a name and one line');
    ok(!(await page.$('#menuBar .tutorial')), vp.name + ': no tutorial screen');
    // 6 Dec 2026: no card. The buttons sit on the live map (bottom on a phone, left on a wide screen), Settings is an icon, and the title carries the one line about the game
    const lay = await page.evaluate(() => { const r = e => e.getBoundingClientRect(), bar = r(document.getElementById('menuCards')), sheet = document.getElementById('side'), gear = r(document.getElementById('menuSettings')), map = r(document.getElementById('mapstage'));
      return { bar: [bar.left, bar.top, bar.right, bar.bottom], w: innerWidth, h: innerHeight, sheetShown: sheet ? getComputedStyle(sheet).visibility !== 'hidden' && r(sheet).width > 2 && r(sheet).top < innerHeight - 2 : false, gear: [gear.left, gear.top, gear.width], map: [map.width, map.height], sub: !!document.querySelector('.menu-sub'), about: getComputedStyle(document.getElementById('menuAbout')).opacity, top: getComputedStyle(document.getElementById('top')).display }; });
    ok(!lay.sheetShown && lay.top === 'none' && lay.map[0] >= lay.w - 1 && lay.map[1] >= lay.h - 1, vp.name + ': the menu has no card or panel: the map fills the screen (' + lay.map.map(Math.round).join(' x ') + ' of ' + lay.w + ' x ' + lay.h + ')');
    ok(lay.w < 700 ? lay.bar[3] > lay.h - 40 && lay.bar[1] > lay.h * 0.75 : lay.bar[2] < lay.w * 0.3 && lay.bar[0] < 40, vp.name + ': the mode buttons are ' + (lay.w < 700 ? 'along the bottom' : 'down the left'));
    ok(lay.gear[0] > lay.w - 70 && lay.gear[1] < 30 && lay.gear[2] >= 44, vp.name + ': Settings is an icon at the top right'); ok(!lay.sub && lay.about === '0', vp.name + ': no subheading under the title');
    await page.click('#menuTitleBtn'); await page.waitForTimeout(350); const about = await page.evaluate(() => { const a = document.getElementById('menuAbout'); return { o: getComputedStyle(a).opacity, t: a.textContent }; });
    ok(about.o === '1' && about.t === 'Run Northern Ireland\'s health system on its real map, and see what your choices change.', vp.name + ': tapping the title shows the one line: "' + about.t + '"'); await page.click('#menuTitleBtn');
    if (vp.width >= 700) { await page.hover('[data-mode=ni]'); await page.waitForTimeout(150); const line = await page.evaluate(() => { const l = document.getElementById('menuLine'); return l.hidden ? '' : l.textContent; }); ok(/2016 to 2026/.test(line), vp.name + ': hovering a mode shows its one line: "' + line + '"'); await page.mouse.move(vp.width - 200, vp.height - 100); }
    else { await page.dispatchEvent('[data-mode=seven]', 'pointerdown', { pointerType: 'touch', bubbles: true }); await page.waitForTimeout(650); const line = await page.evaluate(() => { const l = document.getElementById('menuLine'); return l.hidden ? '' : l.textContent; }); await page.dispatchEvent('[data-mode=seven]', 'pointerup', { pointerType: 'touch', bubbles: true }); await page.dispatchEvent('[data-mode=seven]', 'click'); await page.waitForTimeout(150);
      ok(/crisis/.test(line) && await page.evaluate(() => window.CatchmentV1UI.state.game === 'menu'), vp.name + ': a long press on a mode shows its one line and does not start it: "' + line + '"'); }
    // 6 Dec 2026: nothing from a game is shown over the menu
    const slips = await page.evaluate(() => { const X = window.CatchmentV1UI; X.slip({ kind: 'bad', paper: 'Test', text: 'A headline that must not show' }); if (X.cardSlip) X.cardSlip('stroke'); return document.querySelectorAll('.news-item').length; });
    ok(slips === 0, vp.name + ': no headline or card slip can appear while the menu is open');
    await page.click('[data-mode=seven]'); const subs = await page.$$eval('#menuOutbreaks .menu-card:not(.back)', b => b.map(x => x.getAttribute('aria-label')));
    ok(subs.length === 2 + NCASES && /Today/.test(subs[0]) && /Ransomware/.test(subs[1]) && /COVID-19/.test(subs[subs.length - 1]), vp.name + ': Seven Days opens today\'s week, ' + NCASES + ' cases and COVID-19: ' + subs.map(s => s.split(' (Beta)')[0]).join(' / '));
    await page.screenshot({ path: path.join(OUT, 'ui-menu-' + vp.name + '.png') });
    for (const m of ['design', 'ni', 'week', 'case_storm', 'covid']) { await page.goto('about:blank'); await page.goto(URL + '#' + m); await page.waitForTimeout(150); const vis = await page.isVisible('#btnMenu'); await page.click('#btnMenu'); const back = await page.isVisible('#menuBar');
      ok(vis && back, vp.name + ': ' + m + ' has a way back to the menu'); }
    // A3: clear with confirmation and full refund; undo the last change
    await page.goto(URL + '#design');
    // bug 13 (6 Dec 2026): Design starts with no social care; today's levels come only with Load NI today, and Clear takes them away again
    const care = () => page.evaluate(() => window.catchmentState.care.care_home_places + window.catchmentState.care.home_care_packages);
    ok((await care()) === 0, vp.name + ': Design starts with 0 care home places and 0 home care packages');
    ok(await page.evaluate(() => { const t = document.querySelector('#trayTools [data-tab=care]'); return !!t && t.classList.contains('hint') && /Social care/.test(document.getElementById('planIntro').textContent); }), vp.name + ': the first hint points at the Social care tab');
    await page.click('#btnToday'); ok((await care()) > 30000, vp.name + ': Load NI today brings today\'s social care with it');
    await page.click('#btnClear'); await page.click('#dialogYes'); ok((await care()) === 0, vp.name + ': Clear takes social care back to 0'); await page.click('#btnUndo'); ok((await care()) > 30000, vp.name + ': and Undo brings it back');
    const spent = async () => { await page.waitForTimeout(600); /* the budget number rolls to its new value */ return page.evaluate(() => document.getElementById('budget').textContent); };
    const full = await spent(); await page.click('[data-site=ballymena]'); /* one tap builds (7 Dec 2026) */
    ok(await page.evaluate(() => !!window.catchmentState.hospitals.ballymena), vp.name + ': a hospital built at Ballymena');
    await page.click('#btnUndo'); ok(await page.evaluate(() => !window.catchmentState.hospitals.ballymena) && (await spent()) === full, vp.name + ': Undo takes back the last item placed (' + full + ')');
    await page.click('#btnClear'); const q = await page.textContent('#dialogText'); ok(/sure|Clear the board\?/.test(q), vp.name + ': Clear asks first: "' + q + '"');
    await page.click('#dialogNo'); ok(await page.evaluate(() => Object.keys(window.catchmentState.hospitals).length > 5), vp.name + ': and keeping it changes nothing');
    await page.click('#btnClear'); await page.click('#dialogYes'); await page.waitForTimeout(600); /* the budget number rolls to its new value */ const cleared = await spent();
    ok(await page.evaluate(() => Object.keys(window.catchmentState.hospitals).length === 0) && /£0m of/.test(cleared), vp.name + ': clearing removes everything with a full refund (' + cleared + ')');
    await page.click('#btnUndo'); ok(await page.evaluate(() => Object.keys(window.catchmentState.hospitals).length > 5), vp.name + ': and a clear can be undone');
    // A1: during a run, alerts sit in their own strip and never cover the controls
    await page.click('#btnPlay'); await page.waitForSelector('#banner:not([hidden])', { timeout: 120000 });
    // Run 3: linked highlighting. The banner names a hospital: pointing at it picks that hospital out on the map and on the timeline
    { const linked = await page.evaluate(() => { const X = window.CatchmentV1UI, b = document.getElementById('banner'), ids = X.link.of(b); b.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' })); const out = { ids, lit: X.link.ids(), site: !!document.querySelector('.site.built[data-lit]'), tick: !!document.querySelector('#ticks i[data-lit]') }; X.link.clear(); out.cleared = !document.querySelector('[data-lit]'); const p = document.createElement('p'); p.textContent = 'County ' + X.siteName(ids[0]) + ' is a place, not a hospital.'; document.getElementById('sheetBody').appendChild(p); p.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' })); out.place = X.link.ids().length; p.remove(); X.link.clear(); return out; });
      ok(linked.ids.length === 1 && linked.lit[0] === linked.ids[0] && linked.site && linked.tick && linked.cleared && linked.place === 0, vp.name + ': pointing at the banner lights its hospital on the map and its mark on the timeline, and a place name in plain text lights nothing (' + JSON.stringify(linked) + ')'); }
    await page.evaluate(() => { window.CatchmentV1UI.flash('A long test alert that wraps over several lines on a narrow phone screen, to make sure it still cannot reach the controls below the map however long it gets.'); if (window.CatchmentV1UI.news) { window.CatchmentV1UI.news.show({ kind: 'bad', paper: 'Test', text: 'A test headline' }); window.CatchmentV1UI.news.show({ kind: 'call', paper: 'Call', text: 'A test call' }); } });
    await noCover(page, vp.name + ', first-overflow banner, a flash and headlines');
    await page.screenshot({ path: path.join(OUT, 'ui-alerts-' + vp.name + '.png') });
    // A10: the first overflow opens the A&E card above the map: in the game, then in real life and the evidence on tap
    ok(await page.isVisible('#infocard') && /A&E/.test(await page.textContent('#infocard h3')) && await page.isHidden('#cardReal'), vp.name + ': the first A&E overflow opens its info card, showing "In the game" first');
    await page.click('#cardShowReal'); await page.click('#cardShowEvidence'); ok(/grade [ABCD]/.test(await page.textContent('#cardEvidence')) && await page.isVisible('#cardReal'), vp.name + ': "In real life" and "The evidence" open on tap, with grades and sources');
    await page.click('#cardClose'); /* the card is a layer in the sheet now: close it to reach the panel under it */ await page.click('#btnLearned'); const learnedTxt = await page.textContent('#sheet');
    ok(/What you've learned/.test(learnedTxt) && /A&E/.test(learnedTxt) && /grade [ABCD]/.test(learnedTxt) && /Not met yet/.test(learnedTxt), vp.name + ': "What you\'ve learned" collects the card with its sources');
    await page.click('#sheetClose');
    await page.click('#bannerOk'); await page.click('#btnPause'); ok(await page.evaluate(() => !window.catchmentState.playing), vp.name + ': Pause can be pressed while alerts are showing');
    // A11: 1x, 2x, 4x
    await page.click('.speed[data-speed="2"]'); const s2 = await page.evaluate(() => window.catchmentState.speed); await page.click('.speed[data-speed="4"]'); const s4 = await page.evaluate(() => window.catchmentState.speed); await page.click('.speed[data-speed="1"]'); const s1 = await page.evaluate(() => window.catchmentState.speed);
    ok(s2 === 2 * s1 && s4 === 4 * s1, vp.name + ': speed controls 1x, 2x and 4x (' + [s1, s2, s4].join(', ') + ' days a second)');
    await page.evaluate(() => window.CatchmentV1UI.flash('Another alert while playing at speed.')); await noCover(page, vp.name + ', playing with a flash');
    await page.click('#btnPause');
    // A9: health bars instead of red queue columns, tappable to explain
    const bars = await page.$$('.health-bg'); ok(bars.length >= 9 && !(await page.$('.queue')), vp.name + ': ' + bars.length + ' hospitals carry a health bar; the unlabelled red queue columns are gone');
    await page.evaluate(() => { const b = document.querySelector('.health-bg'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
    await page.waitForSelector('#healthWhy:not([hidden])'); const why = await page.textContent('#healthWhy');
    ok(/Comfortable/.test(why) && /Stretched/.test(why) && /Overflowing/.test(why) && /queue/.test(why) && /ambulances are held/.test(why) && /moved to the next hospital/.test(why), vp.name + ': tapping a health bar explains comfortable, stretched and overflowing, and where an overflowing hospital\'s patients go');
    // A8: focus on a trust area
    await page.evaluate(() => window.CatchmentV1UI.setFocus('western')); await page.waitForTimeout(700); /* the map glides there */ const vb = await page.getAttribute('#map', 'viewBox'), st = await page.textContent('#status');
    ok(vb !== null && !/^0 0 1000/.test(vb) && /^Western trust area/.test(st), vp.name + ': focusing on the Western trust zooms the map (' + vb.split(' ').map(Number).map(Math.round).join(' ') + ') and the status shows only that area');
    await page.click('#btnSkip'); await page.waitForSelector('#grade_lives'); ok(!!(await page.$('#areaReport')), vp.name + ': the report shows the focused area first');
    await page.screenshot({ path: path.join(OUT, 'ui-focus-report-' + vp.name + '.png') });
    await page.evaluate(() => window.CatchmentV1UI.setFocus(null)); await page.waitForTimeout(700); ok((await page.getAttribute('#map', 'viewBox')).startsWith('0 0 1000'), vp.name + ': tapping outside goes back to the whole of NI');
    // A11: save and resume, and the game still works if storage is switched off
    await page.click('#btnPlay'); await page.click('#btnSave'); const msg = await page.textContent('#msg'); await page.click('#btnMenu');
    ok(/Saved/.test(msg) && await page.isVisible('#btnResume'), vp.name + ': a design can be saved and the menu offers to resume it');
    await page.click('#btnResume'); ok(await page.evaluate(() => Object.keys(window.catchmentState.hospitals).length > 5), vp.name + ': resuming brings the design back');
    await page.close();
  }
  // storage switched off
  const ctx = await browser.newContext(); await ctx.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('storage disabled'); } }); });
  const p2 = await ctx.newPage(); const e2 = []; p2.on('pageerror', e => e2.push(e.message)); await p2.goto(URL); await p2.click('[data-mode=design]'); await p2.click('#btnToday'); await p2.click('#btnSave');
  ok(/will not let the game save/.test(await p2.textContent('#msg')) && !e2.length, 'with storage switched off the game still runs and says it cannot save' + (e2.length ? ': ' + e2.join(' | ') : ''));
  await ctx.close();
  ok(errors.length === 0, 'no errors in the browser console' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fails ? '\nUI check FAILED' : '\nUI check passed'); process.exit(fails ? 1 : 0);
})();

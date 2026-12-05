// Style frames (design build, Phase 2): three views of the real 3D board, each in three colour variations, so the
// look can be judged side by side. Run: node v1/tools/style_frames.js (writes docs/design/style-frames/).
// The variations only override colour variables; variation A is the theme as shipped.
const { chromium } = require('playwright'); const path = require('path'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const out = path.resolve(__dirname, '../../docs/design/style-frames') + '/';
const VARS = {
  a: '',
  b: '--land: #D9D2B0; --land-high: #B3A77E; --water: #8FB7C4; --road: #C9A97A; --town: #F1EADB;',
  c: '--land: #C2D6BE; --land-high: #7FA58D; --water: #7FB3C8; --road: #C9A56F; --town: #F4EFE6;' };
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const v of Object.keys(VARS)) for (const [frame, w, h, touch] of [['whole', 1440, 900, false], ['pressure', 1440, 900, false], ['phone', 390, 844, true]]) {
    const page = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, deviceScaleFactor: touch ? 2 : 1 })).newPage();
    if (VARS[v]) await page.addInitScript(css => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = ':root, :root[data-theme] { ' + css.replace(/;/g, ' !important;') + ' }'; document.head.appendChild(s); }); }, VARS[v]);
    await page.goto('file://' + path.resolve(__dirname, '../index.html') + '?board=3d'); await sleep(1500); await page.click('[data-mode=design]'); await sleep(900); await page.click('#btnToday'); await sleep(1500);
    if (frame !== 'whole') { await page.click('#btnPlay'); await page.waitForSelector('#replay:not([hidden])', { timeout: 90000 }); await page.waitForSelector('#banner:not([hidden])', { timeout: 60000 }); await page.click('#bannerOk'); await page.click('.speed[data-speed="4"]'); await sleep(8000); await page.click('#btnPause').catch(() => {}); }
    if (frame === 'pressure') { await page.evaluate(() => { const X = window.CatchmentV1UI, B = X.board, p = X.px(-5.95, 54.58); B.fly({ x: p[0], z: p[1], d: B.view.d * 0.3, az: 24, tilt: 50 }, 0, true); B.invalidate(); }); await sleep(900); }
    await page.screenshot({ path: out + frame + '-' + v + '.jpg', type: 'jpeg', quality: 82, clip: touch ? { x: 0, y: 0, width: w, height: 470 } : undefined }); await page.close(); console.log(frame + '-' + v); }
  await b.close(); })();

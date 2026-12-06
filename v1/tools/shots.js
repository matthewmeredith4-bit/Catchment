// Screenshot tour (overnight run, 5 Dec 2026): every screen at phone, tablet and desktop, with a simple audit of each.
//   node v1/tools/shots.js <outdir> [phone|tablet|desktop]
// Writes <outdir>/<viewport>-<nn>-<screen>.jpg and <outdir>/audit.json (console errors, small tap targets, sideways
// overflow, steps that could not be reached). The same tour makes the "before" and "after" sets.
'use strict';
const fs = require('fs'), path = require('path'), pw = require('playwright');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, '../out/shots')), only = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });
const VPS = [{ name: 'phone', width: 390, height: 844, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, { name: 'tablet', width: 820, height: 1180, deviceScaleFactor: 1, hasTouch: true }, { name: 'desktop', width: 1440, height: 900, deviceScaleFactor: 1 }].filter(v => !only || v.name === only);
// BOARD=3d (or 2d) in the environment asks for that board; with none the game chooses (the 2D map here: no graphics hardware)
const URL = 'file://' + path.join(__dirname, '../index.html') + (process.env.BOARD ? '?board=' + process.env.BOARD : '');
(async () => {
  const browser = await pw.chromium.launch(), audit = fs.existsSync(path.join(OUT, 'audit.json')) && only ? JSON.parse(fs.readFileSync(path.join(OUT, 'audit.json'), 'utf8')) : {};
  for (const vp of VPS) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.deviceScaleFactor, hasTouch: !!vp.hasTouch, isMobile: !!vp.isMobile });
    if (process.env.THEME) await ctx.addInitScript(t => { try { localStorage.setItem('catchment_prefs', JSON.stringify({ theme: t })); } catch (e) { /* no storage */ } }, process.env.THEME); // THEME=paper takes the paper-map theme
    const page = await ctx.newPage(), A = audit[vp.name] = { errors: [], unreached: [], screens: {} }; let n = 0;
    page.on('pageerror', e => A.errors.push(String(e.message))); page.on('console', m => { if (m.type() === 'error') A.errors.push(m.text()); });
    const tap = sel => vp.hasTouch ? page.tap(sel, { timeout: 8000 }) : page.click(sel, { timeout: 8000 });
    const shot = async (name) => { n++; const file = vp.name + '-' + String(n).padStart(2, '0') + '-' + name + '.jpg';
      await page.waitForTimeout(250); await page.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 72 });
      A.screens[name] = await page.evaluate(() => { const vw = window.innerWidth, vh = window.innerHeight, small = [], seen = new Set();
        document.querySelectorAll('button, a[href], select, input, [role=button]').forEach(e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none' || r.bottom < 0 || r.top > vh || e.closest('[hidden]')) return;
          const top = document.elementFromPoint(Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), Math.min(vh - 1, Math.max(0, r.top + r.height / 2))); if (top && top !== e && !e.contains(top) && !top.contains(e)) return;
          if (r.height < 43.5 || r.width < 43.5) { const k = (e.id || e.textContent.trim().slice(0, 24) || e.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); if (!seen.has(k)) { seen.add(k); small.push(k); } } });
        const sideways = document.documentElement.scrollWidth > vw + 1 ? document.documentElement.scrollWidth - vw : 0; return { small, sideways }; }); };
    const step = async (name, fn) => { try { await fn(); } catch (e) { A.unreached.push(name + ': ' + String(e.message).split('\n').slice(0, 12).join(' | ').slice(0, 900)); } };
    const menu = async () => { await page.goto(URL); await page.reload(); await page.waitForSelector('#menuBar:not([hidden])'); };
    const skipToReport = async () => { for (let i = 0; i < 400; i++) { if (await page.evaluate(() => !!document.getElementById('cardLine') || !!document.getElementById('covidScore'))) return;
      if (await page.isVisible('#bannerOk')) await tap('#bannerOk'); else if (await page.isVisible('#decision')) { if (await page.isVisible('#callHold')) await tap('#callHold'); await tap('#decision [data-option=nothing]'); } else if (await page.isVisible('#btnSkip')) await page.tap('#btnSkip', { timeout: 1500 }).catch(() => {}); await page.waitForTimeout(250); } throw new Error('no report'); }; // (a decision round can open between the look and the tap: the next turn of the loop answers it)

    await step('menu', async () => { await menu(); await shot('menu'); await tap('[data-mode=outbreak]'); await shot('menu-outbreak'); });
    // ---- Design
    await step('design-empty', async () => { await tap('[data-mode=design]'); await shot('design-empty'); });
    await step('design-site', async () => { await page.evaluate(() => document.querySelector('[data-site]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await shot('design-site-chosen');
      await tap('#btnBuild'); for (let i = 0; i < 4; i++) await tap('#panel .row button[aria-label=more]'); await shot('design-hospital-built'); });
    await step('design-clear', async () => { await tap('#btnClear'); await shot('design-clear-dialog'); await tap('#dialogYes'); });
    await step('design-ni-today', async () => { await tap('#btnToday'); await shot('design-ni-today'); });
    for (const tab of ['Ambulances', 'GPs', 'Staff', 'Social care', 'Mental health']) await step('design-tab-' + tab, async () => { await tap('.tabs >> text=' + tab); await shot('design-tab-' + tab.toLowerCase().replace(/ /g, '-')); });
    await step('design-method', async () => { await tap('#btnMethod'); await page.waitForSelector('#sheet:not([hidden])'); await shot('sources-and-method'); await tap('#sheetClose'); });
    await step('design-focus', async () => { await page.evaluate(() => window.CatchmentV1UI.setFocus('western')); await shot('trust-focus-western'); await page.evaluate(() => window.CatchmentV1UI.setFocus(null)); });
    await step('design-replay', async () => { await tap('#btnPlay'); await page.waitForSelector('#replay:not([hidden])', { timeout: 90000 }); await page.waitForTimeout(1500); await shot('replay-running');
      await page.waitForSelector('#banner:not([hidden])', { timeout: 60000 }); await shot('replay-first-overflow'); await tap('#bannerOk'); await tap('.speed[data-speed="4"]'); await page.waitForTimeout(6000); await tap('#btnPause'); await shot('replay-busy-paused'); });
    await step('design-hospital-day', async () => { await page.evaluate(() => { const b = document.querySelector('.health-bg'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await shot('hospital-day-health'); });
    await step('design-card', async () => { if (await page.isVisible('#infocard')) await shot('info-card'); });
    await step('design-report', async () => { await tap('#btnSkip'); await page.waitForSelector('#cardLine', { timeout: 30000 }); await shot('report-card'); await page.evaluate(() => document.getElementById('grade_waits').click()); await page.evaluate(() => document.getElementById('panel').scrollTo(0, 300)); await shot('report-waits-parts'); });
    await step('design-learned', async () => { await tap('#btnLearned'); await page.waitForSelector('#sheet:not([hidden])'); await shot('what-you-have-learned'); await tap('#sheetClose'); });
    // ---- Northern Ireland
    await step('ni-start', async () => { await menu(); await tap('[data-mode=ni]'); await shot('ni-start'); });
    await step('ni-year', async () => { await tap('#btnPlay'); await page.waitForSelector('#btnSkip:not([hidden])', { timeout: 90000 }); await page.waitForTimeout(2500); await shot('ni-year-running'); await tap('#btnSkip'); await page.waitForSelector('#decision:not([hidden])', { timeout: 120000 }); await shot('ni-decision-round');
      await tap('#decision .option-src-btn'); await page.evaluate(() => document.getElementById('decision').scrollTo(0, 500)); await shot('ni-decision-options-sources'); });
    await step('ni-plan', async () => { if (await page.isVisible('#callHold')) await tap('#callHold'); await tap('#decision [data-option=plan]'); await shot('ni-back-to-planning'); await tap('#btnPlay'); await page.waitForSelector('#btnSkip:not([hidden])', { timeout: 120000 }); });
    await step('ni-report', async () => { await skipToReport(); await shot('ni-final-report'); });
    // ---- Daily
    await step('daily', async () => { await menu(); await tap('[data-mode=daily]'); await page.waitForTimeout(600); await shot('daily-start'); });
    await step('daily-play', async () => { await page.evaluate(() => { const b = document.querySelector('[data-pick]'); if (b) b.click(); }); await page.waitForTimeout(200); await shot('daily-card'); for (let t = 0; t < 4; t++) { await page.click('#btnPlay'); await page.waitForTimeout(150); } await page.waitForTimeout(400); await shot('daily-result'); });
    // ---- Outbreak
    await step('covid', async () => { await menu(); await tap('[data-mode=outbreak]'); await tap('[data-mode=covid]'); await page.waitForSelector('#covidPreview'); await shot('covid-measures'); await tap('.measure-ev'); await shot('covid-evidence');
      await tap('#btnPlay'); await page.waitForSelector('#replay:not([hidden])', { timeout: 120000 }); await page.waitForTimeout(3000); await shot('covid-replay'); await tap('#btnSkip'); await page.waitForSelector('#covidScore', { timeout: 30000 }); await shot('covid-report'); await tap('#btnCovidParts'); await shot('covid-report-parts'); });
    await step('wnv', async () => { await menu(); await tap('[data-mode=outbreak]'); await tap('[data-mode=wnv]'); await page.waitForTimeout(500); await shot('mosquito-virus-start'); });
    await step('plague', async () => { await menu(); await tap('[data-mode=outbreak]'); await tap('[data-mode=plague1348]'); await page.waitForTimeout(400); await shot('plague-1348-start'); await tap('.bd-method'); await tap('#btnPlay'); await page.waitForTimeout(500); await shot('plague-1348-result'); });
    await ctx.close(); console.log(vp.name + ': ' + n + ' screens, ' + A.errors.length + ' console errors, ' + A.unreached.length + ' steps not reached' + (A.unreached.length ? '\n  ' + A.unreached.join('\n  ') : ''));
  }
  fs.writeFileSync(path.join(OUT, 'audit.json'), JSON.stringify(audit, null, 1)); await browser.close();
})();

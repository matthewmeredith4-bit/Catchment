// Proves the headless harness gives exactly the same results as the browser game.
// For 3 fixed seeds it plays a plan in the real page (index.html?seed=N, served locally, the bank CSVs read at runtime),
// clicks through every year card with the same event choices, and compares every yearly score and the final score
// with sim/core.js: the rota failures (every random draw) must be identical, and the final and yearly scores must agree within 1e-9
// (Chromium and Node can differ in the last binary digit of a power or a sum, about 1e-14). Needs Playwright (pre-installed here; elsewhere: npm i playwright && npx playwright install chromium).
//   node sim/test_equivalence.js
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const C = require('./core');
const root = C.ROOT, env = C.makeEnv();
const T = n => C.townByName(env, n);
const CASES = [
  { seed: 101, tier: 1, plan: [{ t: 'ed', town: T('Belfast'), beds: 900, u: { stroke: 1, heart: 1, trauma: 1 } }, { t: 'ed', town: T('Derry'), beds: 400, u: { stroke: 1, heart: 1 } },
    { t: 'ed', town: T('Craigavon'), beds: 450, u: { stroke: 1, heart: 1 } }, { t: 'ed', town: T('Ballymena'), beds: 300, u: { stroke: 1 } }, { t: 'ed', town: T('Enniskillen'), beds: 200, u: { stroke: 1 } },
    { t: 'ucc', town: T('Newry') }, { t: 'ucc', town: T('Omagh') }, { t: 'ucc', town: T('Coleraine') }] },
  { seed: 202, tier: 1, plan: Array.from({ length: 30 }, (_, i) => ({ t: 'ed', town: i, beds: 75, u: {} })) }, // the many-small-hospitals plan (rota failures make this seed-sensitive)
  { seed: 303, tier: 2, plan: [{ t: 'ed', town: T('Belfast'), beds: 1100, u: { stroke: 1, heart: 1, trauma: 1 } }, { t: 'ed', town: T('Derry'), beds: 450, u: { stroke: 1, heart: 1 } },
    { t: 'ed', town: T('Craigavon'), beds: 500, u: { stroke: 1, heart: 1 } }, { t: 'ed', town: T('Antrim'), beds: 400, u: { stroke: 1 } }, { t: 'ed', town: T('Enniskillen'), beds: 250, u: { stroke: 1 } },
    { t: 'hub', town: T('Lisburn') }, { t: 'hub', town: T('Ballymena') }, { t: 'care', town: T('Belfast') }, { t: 'gp', town: T('Newry') }, { t: 'ucc', town: T('Omagh') }] },
];
const policy = run => run.year % 2; // option 0 in even years, option 1 in odd ones (when an event offers options)

const srv = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': f.endsWith('.csv') ? 'text/csv' : 'text/html' }); s.end(b); }); });
(async () => { await new Promise(r => srv.listen(8766, r)); const browser = await chromium.launch(); let fail = 0;
  for (const c of CASES) {
    const node = C.runPlan(env, c.plan, { tier: c.tier, seed: c.seed, policy });
    const page = await browser.newPage(), errs = []; page.on('pageerror', e => errs.push(String(e)));
    await page.goto('http://localhost:8766/index.html?seed=' + c.seed); await page.waitForFunction(() => window.__catchment && window.__catchment.ready);
    await page.click('[data-a="tier"][data-v="' + c.tier + '"]'); await page.waitForTimeout(200);
    // place the plan as the UI does: a service at the town's exact position, then the network is re-evaluated
    await page.evaluate(plan => { const c = window.__catchment, run = c.G.run, sites = c.W.pts.filter(p => p.town);
      c.G.tut = null; plan.forEach(s => { const p = sites[s.town], o = s.t === 'ed' ? { beds: s.beds, u: Object.assign({}, s.u) } : {}; run.net.push(c.M.svc(s.t, p.x, p.y, o)); });
      run.dirty = true; c.M.runEval(run); document.querySelector('#play').disabled = false; }, c.plan); // bar() is private to the UI; it would enable Start the same way
    const seedInPage = await page.evaluate(() => window.__catchment.G.run.seed);
    await page.click('#play'); await page.evaluate(() => { window.__catchment.G.speed = 60; });
    let guard = 0; while (guard++ < 2000) { await page.waitForTimeout(50);
      if (await page.isVisible('#modal')) { if (await page.isVisible('[data-a="again"]')) break;
        if (await page.isVisible('[data-a="opt"]')) { const y = await page.evaluate(() => window.__catchment.G.run.year); await page.click('[data-a="opt"][data-v="' + (y % 2) + '"]'); }
        else await page.click('[data-a="next"]'); await page.evaluate(() => { window.__catchment.G.speed = 60; }); } }
    const web = await page.evaluate(() => { const c = window.__catchment, r = c.G.run; return { done: r.done, final: c.M.finalScore(r).score, years: r.years.map(y => y.score), rota: r.log.length }; });
    const same = web.done && Math.abs(web.final - node.final) < 1e-9 && web.years.length === node.years.length && web.years.every((v, i) => Math.abs(v - node.years[i]) < 1e-9) && web.rota === node.run.log.length;
    if (!same || errs.length || seedInPage !== c.seed) fail++;
    console.log((same && !errs.length ? 'PASS' : 'FAIL') + ' seed ' + c.seed + ' tier ' + c.tier + ' (page seed ' + seedInPage + '): browser ' + web.final + ' | node ' + node.final + ' | rota failures ' + web.rota + '/' + node.run.log.length + (errs.length ? ' | errors ' + errs.join(' ') : ''));
    if (!same) console.log('  browser years', web.years.join(' '), '\n  node years   ', node.years.join(' '));
    await page.close(); }
  await browser.close(); srv.close(); console.log(fail ? fail + ' FAILED' : 'ALL PASSED: the harness matches the browser game (same random draws, scores equal to 1e-9)'); process.exit(fail ? 1 : 0); })();

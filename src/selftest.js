// Headless self-test: no console errors, the CSVs load at runtime, a full 10-year run completes in both tiers, phone and desktop screenshots.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), shots = path.join(__dirname, '../shots'); fs.mkdirSync(shots, { recursive: true });
const srv = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': f.endsWith('.csv') ? 'text/csv' : 'text/html' }); s.end(b); }); });
(async () => { await new Promise(r => srv.listen(8765, r)); const browser = await chromium.launch(); let fail = 0; const say = (ok, m) => { if (!ok) fail++; console.log((ok ? 'PASS ' : 'FAIL ') + m); };
  for (const [name, opt] of [['desktop', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }], ['phone', devices['iPhone 13']]]) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [], csv = [];
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', e => errs.push(String(e)));
    page.on('response', r => { if (/\.csv/.test(r.url())) csv.push(r.status() + ' ' + r.url().replace('http://localhost:8765', '')); });
    await page.goto('http://localhost:8765/index.html'); await page.waitForFunction(() => window.__catchment && window.__catchment.ready);
    say(csv.length >= 2 && csv.every(c => c.startsWith('200')), name + ' CSVs fetched at runtime: ' + csv.join(', ') + ' | source: ' + await page.evaluate(() => window.__catchment.source()));
    await page.waitForTimeout(600); await page.screenshot({ path: path.join(shots, name + '-1-intro.png') });
    const tier = name === 'desktop' ? 2 : 1;
    if (name === 'phone') { await page.click('[data-a="tier"][data-v="2"]'); await page.waitForTimeout(300); await page.screenshot({ path: path.join(shots, 'phone-2b-tier2-setup.png') }); await page.reload(); await page.waitForFunction(() => window.__catchment && window.__catchment.ready); }
    await page.click('[data-a="tier"][data-v="' + tier + '"]'); await page.waitForTimeout(400); await page.screenshot({ path: path.join(shots, name + '-2-setup.png') });
    const at = (lon, lat) => page.evaluate(([lon, lat]) => { const c = window.__catchment; return [c.sx(c.W.px(lon)), c.sy(c.W.py(lat))]; }, [lon, lat]);
    const put = async (t, lon, lat) => { await page.click('.tool[data-t="' + t + '"]'); const [x, y] = await at(lon, lat); await page.mouse.click(x, y); await page.waitForTimeout(120); if (await page.evaluate(() => !!window.__catchment.G.tool)) await page.click('.tool[data-t="' + t + '"]'); };
    await put('ed', -5.95, 54.59); await page.waitForTimeout(900); await page.screenshot({ path: path.join(shots, name + '-3-first-ed.png') });
    say(await page.evaluate(() => window.__catchment.G.tut === 1 && !!document.querySelector('#bs')), name + ' tutorial step 1: hospital placed and its card is open');
    await page.evaluate(() => { const el = document.querySelector('#bs'); el.value = 500; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }); await page.waitForTimeout(200);
    say(await page.evaluate(() => window.__catchment.G.tut === 2 && window.__catchment.G.run.net[0].beds === 500), name + ' tutorial step 2: resized with the bed slider');
    say(await page.evaluate(() => !document.querySelector('.dept[data-k="stroke"]').hidden && document.querySelector('.dept[data-k="heart"]').hidden), name + ' strokes appear in the strip before heart attacks');
    await page.click('#sheet [data-a="add"][data-u="stroke"]'); await page.waitForTimeout(200);
    say(await page.evaluate(() => window.__catchment.G.tut === 3 && window.__catchment.G.run.net[0].u.stroke === true), name + ' tutorial step 3: stroke unit added');
    say(await page.evaluate(() => [...document.querySelectorAll('.dept')].filter(b => !b.hidden).length >= 4), name + ' all patient types now in the strip');
    await page.screenshot({ path: path.join(shots, name + '-3b-strip.png') });
    // planning phase: drag the hospital to Derry and back, and a far-from-town drop is refused
    const before = await page.evaluate(() => { const s = window.__catchment.G.run.net[0]; return s.x; });
    await page.click('#sheet [data-a="close"]'); const [ax, ay] = await at(-5.95, 54.59), [bx2, by2] = await at(-6.04, 54.52);
    await page.mouse.move(ax, ay); await page.mouse.down(); await page.mouse.move(bx2, by2, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(150);
    say(await page.evaluate(b => { const s = window.__catchment.G.run.net[0]; return s.x !== b && window.__catchment.W.sites.some(p => p.x === s.x && p.y === s.y); }, before), name + ' planning: a placed hospital can be dragged to another town');
    { const [cx2, cy2] = await page.evaluate(() => { const c = window.__catchment, s = c.G.run.net[0]; return [c.sx(s.x), c.sy(s.y)]; }); await page.mouse.move(cx2, cy2); await page.mouse.down(); await page.mouse.move(ax, ay, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(150); }
    { await page.click('.tool[data-t="ed"]'); const [hx, hy] = await at(-7.29, 54.985); await page.mouse.move(hx, hy, { steps: 3 }); await page.waitForTimeout(150);
      if (name === 'desktop') { say(await page.evaluate(() => /score \d+ → /.test(document.querySelector('#hint').textContent)), name + ' hovering a town previews what a hospital there would change'); await page.screenshot({ path: path.join(shots, name + '-3c-preview.png') }); }
      await page.mouse.click(hx, hy); await page.waitForTimeout(120); if (await page.evaluate(() => !!window.__catchment.G.tool)) await page.click('.tool[data-t="ed"]'); }
    for (const p of [[-6.41, 54.44], [-6.25, 54.8], [-7.5, 54.42], [-6.66, 55.1], [-6.34, 54.2]]) await put('ed', p[0], p[1]);
    await put('ucc', -5.7, 54.33); await put('ucc', -6.76, 54.5); await put('ucc', -7.3, 54.6);
    if (tier === 2) { for (const p of [[-5.98, 54.56], [-6.05, 54.5], [-7.25, 54.62], [-6.6, 54.75], [-6.3, 54.2], [-5.72, 54.6]]) await put('hub', p[0], p[1]); await put('care', -5.9, 54.62); await put('care', -6.45, 54.4); await put('gp', -5.88, 54.57); }
    // size the Belfast hospital up through the sheet, add specialist centres
    const [bx, by] = await at(-5.95, 54.59); await page.mouse.click(bx, by); await page.waitForTimeout(150); await page.evaluate(() => { const el = document.querySelector('#bs'); el.value = 800; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }); for (const u of ['heart', 'trauma']) if (await page.isVisible('#sheet [data-a="add"][data-u="' + u + '"]')) await page.click('#sheet [data-a="add"][data-u="' + u + '"]');
    say(await page.evaluate(() => { const s = window.__catchment.G.run.net[0]; return s.u.stroke && s.u.heart && s.u.trauma; }), name + ' departments added independently');
    await page.waitForTimeout(500); await page.screenshot({ path: path.join(shots, name + '-4-sheet.png') });
    await page.click('#sheet .n'); await page.waitForTimeout(150); say(await page.isVisible('#fact .v'), name + ' tapping a number opens value, source and grade'); await page.screenshot({ path: path.join(shots, name + '-5-fact.png') }); await page.click('#fact .x'); await page.click('#sheet [data-a="close"]');
    const [dx, dy] = await at(-7.29, 54.985); await page.mouse.click(dx, dy); await page.evaluate(() => { const el = document.querySelector('#bs'); el.value = 400; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }); for (const u of ['stroke', 'heart']) if (await page.isVisible('#sheet [data-a="add"][data-u="' + u + '"]')) await page.click('#sheet [data-a="add"][data-u="' + u + '"]'); await page.click('#sheet [data-a="close"]');
    await page.click('.dept[data-k="stroke"]'); await page.waitForTimeout(300); say(await page.evaluate(() => window.__catchment.G.focus === 'stroke' && /treated in time/.test(document.querySelector('#hint').textContent)), name + ' tapping a type in the strip shows where it misses out');
    await page.screenshot({ path: path.join(shots, name + '-3d-focus-stroke.png') }); await page.click('.dept[data-k="stroke"]');
    await page.click('#help'); await page.waitForTimeout(200); await page.screenshot({ path: path.join(shots, name + '-6-how.png') }); await page.click('[data-a="method"]'); await page.waitForTimeout(200); await page.screenshot({ path: path.join(shots, name + '-7-method.png') }); await page.click('[data-a="closem"]'); if (await page.isVisible('#modal')) await page.click('[data-a="closem"]');
    await page.click('#play'); await page.evaluate(() => { window.__catchment.G.speed = 40; }); await page.waitForTimeout(1500); await page.screenshot({ path: path.join(shots, name + '-8-running.png') });
    let years = 0, guard = 0;
    while (guard++ < 400) { await page.waitForTimeout(150);
      if (await page.isVisible('#modal')) { if (await page.isVisible('[data-a="again"]')) break; years++; if (years === 3) await page.screenshot({ path: path.join(shots, name + '-9-year.png') });
        if (await page.isVisible('[data-a="opt"]')) await page.click('[data-a="opt"][data-v="' + (years % 2) + '"]'); else await page.click('[data-a="next"]'); await page.evaluate(() => { window.__catchment.G.speed = 40; }); } }
    const res = await page.evaluate(() => { const c = window.__catchment, r = c.G.run; return { done: r.done, years: r.years.length, final: c.M.finalScore(r).score, y: r.years.map(y => Math.round(y.score)) }; });
    say(res.done && res.years === 10 && isFinite(res.final), name + ' Tier ' + tier + ' ten-year run completed: final ' + res.final.toFixed(1) + ' yearly ' + res.y.join(' '));
    await page.waitForTimeout(300); await page.screenshot({ path: path.join(shots, name + '-10-end.png') });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1); say(!overflow, name + ' no horizontal overflow');
    say(errs.length === 0, name + ' console errors: ' + (errs.length ? errs.join(' | ') : 'none')); await ctx.close(); }
  { // the published Claude artifact (dist/artifact.html, opened on its own): choosing a mode must close the start screen
    const page = await browser.newPage(), errs = []; page.on('pageerror', e => errs.push(String(e)));
    await page.goto('file://' + path.join(__dirname, '../dist/artifact.html')); await page.waitForFunction(() => window.__catchment && window.__catchment.ready);
    for (const sel of ['[data-a="tier"][data-v="1"]', '[data-a="tier"][data-v="2"]', '[data-a="reform"]', '[data-a="covid"]']) { await page.click(sel); await page.waitForTimeout(250);
      say(!(await page.isVisible('#modal')) && errs.length === 0, 'artifact page: ' + sel + ' opens the game'); await page.reload(); await page.waitForFunction(() => window.__catchment && window.__catchment.ready); }
    await page.close(); }
  { // COVID mode: real hospitals and waves; levers by tool; two years run to the end; the solver finds a plan at least as good as what NI did
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto('http://localhost:8765/index.html'); await page.waitForFunction(() => window.__catchment && window.__catchment.ready);
    await page.click('[data-a="covid"]'); await page.waitForTimeout(300);
    say(await page.evaluate(() => { const r = window.__catchment.G.run; return r.mode === 'covid' && r.net.filter(s => s.type === 'ed').length === 9 && !r.net.find(s => s.site === 'rvh').u.trauma; }), 'COVID: starts from the 9 real emergency hospitals, no major trauma centre yet');
    const at = site => page.evaluate(s => { const c = window.__catchment, h = c.G.run.net.find(x => x.site === s); return [c.sx(h.x), c.sy(h.y)]; }, site);
    await page.click('.tool[data-t="pause"]'); let [x, y] = await at('antrim'); await page.mouse.click(x, y); await page.click('.tool[data-t="surge"]'); [x, y] = await at('ulster'); await page.mouse.click(x, y); await page.click('.tool[data-t="surge"]');
    say(await page.evaluate(() => { const r = window.__catchment.G.run, f = s => r.net.find(x => x.site === s); return f('antrim').pause === true && f('ulster').surge > 0; }), 'COVID: tools pause planned care and open surge beds at the tapped hospital');
    await page.click('#play'); await page.evaluate(() => { window.__catchment.G.speed = 40; });
    let guard = 0; while (guard++ < 300) { await page.waitForTimeout(150); if (await page.isVisible('[data-a="solve"]')) break; if (await page.isVisible('[data-a="next"]')) { await page.click('[data-a="next"]'); await page.evaluate(() => { window.__catchment.G.speed = 40; }); } }
    const res = await page.evaluate(() => { const c = window.__catchment, r = c.G.run, F = c.M.finalScore(r); return { done: r.done, years: r.years.length, final: F.score, cov: F.covDeaths, peak: Math.max.apply(null, c.M.covidData().occ) }; });
    say(res.done && res.years === 2 && isFinite(res.final) && res.cov > 0, 'COVID: two-year run completed: final ' + res.final.toFixed(1) + ', COVID deaths in hospital ' + Math.round(res.cov) + ' (real wave peak ' + res.peak + ' patients a week)');
    await page.screenshot({ path: path.join(shots, 'covid-end.png') });
    await page.click('[data-a="solve"]'); await page.waitForSelector('[data-a="watch"]', { timeout: 120000 });
    const sv = await page.evaluate(() => { const c = window.__catchment, S = c.G.solved, C = c.M.covidData(); return { best: S.score, real: C.real.final, none: C.none.final, n: S.n }; });
    say(sv.best >= sv.real && sv.best >= sv.none, 'COVID: the solver tried ' + sv.n + ' plans; best ' + sv.best.toFixed(1) + ' against what NI did ' + sv.real.toFixed(1) + ' and carrying on ' + sv.none.toFixed(1));
    await page.screenshot({ path: path.join(shots, 'covid-solved.png') });
    await page.click('[data-a="watch"]'); await page.waitForTimeout(300); say(await page.evaluate(() => window.__catchment.G.run.kind === 'plan'), 'COVID: the best plan can be watched');
    say(errs.length === 0, 'COVID console errors: ' + (errs.length ? errs.join(' | ') : 'none')); await page.close(); }
  await browser.close(); srv.close(); console.log(fail ? fail + ' FAILED' : 'ALL PASSED'); process.exit(fail ? 1 : 0); })();

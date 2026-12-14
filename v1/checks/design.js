// Design flow check (14 Dec 2026 brief): the "if nothing changes" opening, runs worked out in slices that match the
// engine's own, changes part-way through a run (history kept, build times, no refunds), the headline score, the short
// scenarios and the share card. Phone portrait and desktop.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const URL = 'file://' + path.join(__dirname, '../index.html');
(async () => {
  let pw; try { pw = require('playwright'); } catch (e) { console.log('Playwright not available'); process.exit(1); }
  const D = C.loadDataFromDisk(), browser = await pw.chromium.launch(), errors = [];
  const replaying = p => p.waitForFunction(() => window.catchmentState.mode === 'replay', null, { timeout: 180000 });
  for (const vp of [{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } }); page.on('pageerror', e => errors.push(vp.name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(vp.name + ': ' + m.text()); });
    // ---- the opening
    await page.goto(URL + '?nothing=1'); await page.waitForSelector('#menuBar:not([hidden])'); await page.click('[data-mode=design]');
    await page.waitForSelector('#nothing:not([hidden])'); ok(/If nothing changes/.test(await page.textContent('#nothing')), vp.name + ': Design opens with "If nothing changes"');
    await replaying(page); await page.waitForSelector('#nothingPc', { timeout: 60000 });
    const over = await page.evaluate(() => { const a = document.getElementById('nothing').getBoundingClientRect(); return ['btnCompass', 'btnTurnL', 'btnTurnR', 'btnMenu', 'btnSettings'].filter(id => { const e = document.getElementById(id); if (!e || e.hidden) return false; const b = e.getBoundingClientRect(); return b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }); });
    ok(!over.length, vp.name + ': the opening\'s line covers no control' + (over.length ? ' (' + over.join() + ')' : ''));
    await page.waitForSelector('#nothingFix', { timeout: 120000 });
    const par = await page.evaluate(() => { const s = window.catchmentState.run.res.summary; return { first: s.waits.by_year[0], last: s.waits.by_year[s.years - 1], text: document.getElementById('nothing').textContent, figs: document.querySelectorAll('#nothing .fig').length }; });
    if (vp.name === 'desktop') { const real = C.simulate(Object.assign({}, D.par, { seed: 1 }), D, { keep: () => false }).summary;
      ok(real.waits.by_year[0] === par.first && real.waits.by_year[9] === par.last, 'the opening is the engine\'s own no-action run (12-hour waits ' + Math.round(par.first * 100) + '% to ' + Math.round(par.last * 100) + '%)'); }
    ok(par.text.indexOf(Math.round(par.first * 100) + '%') >= 0 && par.text.indexOf(Math.round(par.last * 100) + '%') >= 0 && par.figs >= 2, vp.name + ': the end card shows year 1 and year 10 from that run, as numbers that can be tapped');
    await page.click('#nothingFix'); await page.waitForFunction(() => window.catchmentState.mode === 'plan');
    const st = await page.evaluate(() => ({ n: Object.keys(window.catchmentState.hospitals).length, hidden: document.getElementById('nothing').hidden, play: !document.getElementById('btnPlay').hidden, intro: document.getElementById('planIntro').textContent }));
    ok(st.n > 0 && st.hidden && st.play && /Northern Ireland today/.test(st.intro), vp.name + ': "Your turn" hands over today\'s network, ready to change, with one line of help');
    ok((await page.evaluate(() => document.getElementById('planIntro').textContent.length)) < 140 && await page.evaluate(() => !document.getElementById('planMore').open), vp.name + ': the first screen is one line; how hospitals work is on tap');
    // ---- a run, then a change part-way through
    await page.click('#btnPlay'); await replaying(page);
    if (vp.name === 'desktop') { const mine = await page.evaluate(() => { const r = window.catchmentState.run.res; return { s: JSON.stringify(r.score.grades), d: r.summary.lives.deaths_per_year }; }), real = C.play(Object.assign({}, D.par, { seed: 1, name: 'My system' }), D, { keep: () => false });
      ok(mine.d === real.summary.lives.deaths_per_year, 'a run worked out in slices gives the engine\'s own result'); }
    await page.evaluate(() => { const b = document.getElementById('bannerOk'); if (b) b.click(); const s = window.catchmentState; s.day = 400; s.seenFirst = true; s.playing = false; window.CatchmentV1UI.draw(); });
    ok(await page.evaluate(() => !document.getElementById('btnChange').hidden), vp.name + ': "Change something" is offered while a run is under way');
    await page.evaluate(() => document.getElementById('btnChange').click()); await page.waitForSelector('#midLine');
    const before = await page.evaluate(() => { const X = window.CatchmentV1UI, s = window.catchmentState, id = Object.keys(s.hospitals)[0], old = s.hospitals[id].general, cap0 = s.run.res.summary.cost.build;
      const w = JSON.stringify(s.run.log.ward[399]); X.tryChange(() => { s.hospitals[id].general = old - 50; }, () => { s.hospitals[id].general = old; }); return { id, w, cap0, label: document.getElementById('btnPlay').textContent.trim(), day: s.mid.day }; });
    ok(before.label === 'Carry on' && before.day === 400, vp.name + ': planning part-way through, the main button reads Carry on');
    await page.click('#btnPlay'); await replaying(page);
    const after = await page.evaluate(d => { const s = window.catchmentState; return { day: s.day, w: JSON.stringify(s.run.log.ward[d - 1]), cap: s.run.res.summary.cost.build, later: s.run.log.ward[d + 30] }; }, before.day);
    ok(after.day >= 400 && after.day < 420 && after.w === before.w, vp.name + ': the run carries on from where it paused and the days before are unchanged');
    ok(after.cap === before.cap0, vp.name + ': closing beds part-way through does not refund their building (build cost £' + after.cap + 'm before and after)');
    await page.evaluate(() => document.getElementById('btnSkip').click()); await page.waitForSelector('#scoreLine');
    const rep = await page.evaluate(() => ({ line: document.getElementById('scoreLine').textContent, pts: window.catchmentState.run.res.score.points, share: !!document.getElementById('btnShare'), text: window.CatchmentV1UI.shareText(window.catchmentState.run), card: window.CatchmentV1UI.shareCard(window.catchmentState.run).toDataURL('image/png').length }));
    ok(rep.line.indexOf('Score ' + Math.round(rep.pts / 4 * 100) + ' of 100') === 0, vp.name + ': the report leads with one score (' + rep.line + ')');
    ok(rep.share && rep.card > 5000 && /score \d+ of 100/.test(rep.text), vp.name + ': the report has a result card to share');
    // ---- a scenario
    await page.evaluate(() => window.CatchmentV1UI.showMenu()); await page.waitForSelector('#menuBar:not([hidden])');
    const fits = await page.evaluate(() => Array.from(document.querySelectorAll('#menuCards .mode-btn')).every(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth + 0.5; }));
    ok(fits, vp.name + ': the menu\'s buttons all fit the screen');
    await page.click('[data-mode=scenario]'); await page.click('[data-mode=scn_west]'); await page.waitForFunction(() => window.catchmentState.game === 'scn_west');
    ok((await page.textContent('#btnPlay')).trim() === 'Play 1 year' && await page.evaluate(() => window.catchmentState.focus === 'western' && Object.keys(window.catchmentState.hospitals).length > 0), vp.name + ': a scenario starts from today\'s network on its own area and length');
    await page.click('#btnPlay'); await replaying(page);
    await page.evaluate(() => { const b = document.getElementById('bannerOk'); if (b) b.click(); document.getElementById('btnSkip').click(); }); await page.waitForSelector('#scenarioResult');
    const sr = await page.evaluate(() => window.catchmentState.run.res.scenario);
    ok(sr.stars === 0 && Math.abs(sr.ratio - 1) < 1e-9 && /No star/.test(await page.textContent('#reportHead')), vp.name + ': today\'s network left alone matches its own par exactly and earns no star');
    await page.close();
  }
  // build times and what counts as built, straight from the flow's own functions
  const page = await browser.newPage(); await page.goto(URL + '#design'); await page.waitForFunction(() => window.CatchmentV1UI && window.CatchmentV1UI.designSteps);
  const t = await page.evaluate(() => { const X = window.CatchmentV1UI, par = X.E.par, grow = JSON.parse(JSON.stringify(par)), h = grow.nodes.find(n => n.type === 'hospital'); h.wards.general += 40;
    const shut = JSON.parse(JSON.stringify(par)); shut.nodes = shut.nodes.filter(n => n !== shut.nodes.find(k => k.type === 'hospital'));
    return { grow: X.designSteps([{ day: 0, spec: par }, { day: 100, spec: grow }]).map(s => s.day), shut: X.designSteps([{ day: 0, spec: par }, { day: 100, spec: shut }]).map(s => s.day), minor: X.D.n('build_weeks_minor') }; });
  ok(t.grow.join() === [0, 100, 100 + t.minor * 7].join() && t.shut.join() === '0,100', 'more beds open after the bank\'s ' + t.minor + ' weeks; closing takes effect on the day');
  ok(!(await page.evaluate(() => window.CatchmentV1UI.nothing.showing())), 'in automated checks the opening plays only when asked for (?nothing=1)');
  await page.close();
  ok(errors.length === 0, 'no errors in the browser console' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fails ? '\nDesign flow check FAILED' : '\nDesign flow check passed'); process.exit(fails ? 1 : 0);
})();

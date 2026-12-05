// Daily puzzle check (brief 3 Dec 2026, A7): every puzzle for twelve weeks has a solver answer and a reachable 3-star score,
// difficulty rises Monday to Sunday, the share line is spoiler-free, each day has a real bank fact with its source, the same
// date gives the same puzzle, and on the page the first answer counts while later ones are practice. No streaks.
'use strict';
const path = require('path'), C = require('../engine'), D = C.loadDataFromDisk(), Y = C.Daily;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
(async () => {
  const N = 84, rows = []; let t0 = Date.now();
  for (let n = 1; n <= N; n++) { const pz = Y.make(D, n), b = Y.solve(D, pz); rows.push({ pz, b }); }
  const secs = (Date.now() - t0) / 1000;
  ok(rows.every(r => r.b && isFinite(r.b.score) && Y.stars(r.pz, Y.score(D, r.pz, r.b.place).score, r.b.score) === 3), 'all ' + N + ' puzzles (12 weeks) have a solver answer that reaches 3 stars (' + secs.toFixed(1) + 's to solve them all, worst ' + Math.max(...rows.map(r => r.pz.sites.length)) + ' sites)');
  ok(rows.every(r => r.pz.ae >= 1 && r.pz.ae < r.pz.sites.length && r.pz.amb >= 1 && r.pz.twist.text), 'every puzzle has a small fixed set of pieces and one twist (' + Array.from(new Set(rows.map(r => r.pz.twist.kind))).join(', ') + ')');
  const byDay = d => rows.filter(r => r.pz.weekday === d), tol = d => byDay(d)[0].pz.tol3, pieces = d => Math.max(...byDay(d).map(r => r.pz.ae + r.pz.amb));
  ok([1, 2, 3, 4, 5, 6].every(d => tol(d + 1) < tol(d)) && pieces(7) > pieces(1), 'difficulty rises from Monday to Sunday: 3 stars within ' + [1, 2, 3, 4, 5, 6, 7].map(d => Math.round(tol(d) * 100) + '%').join(', ') + ' of the best; Monday up to ' + pieces(1) + ' pieces, Sunday ' + pieces(7));
  const sh = Y.share(rows[33].pz, 2); ok(/^Catchment #34 [●▲■]+ ★★☆$/.test(sh), 'the share line gives shapes and stars only: "' + sh + '"');
  ok(rows.every(r => { const f = D.figures[r.pz.fact]; return f && f.grade === 'A' && f.source_url && !/death|COVID/i.test(f.label); }), 'every puzzle carries a real bank fact (grade A, with its source)');
  ok(JSON.stringify(Y.make(D, 34)) === JSON.stringify(Y.make(D, 34)) && Y.number(D, Y.dateOf(D, 34)) === 34, 'the same date gives everyone the same puzzle');
  let pw = null; try { pw = require('playwright'); } catch (e) { console.log('SKIP  page checks (no Playwright)'); }
  if (pw) { const browser = await pw.chromium.launch(), errors = [];
    for (const vp of [{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } }); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto('file://' + path.join(__dirname, '../index.html') + '?n=34#daily'); await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} }); await page.goto('about:blank'); await page.goto('file://' + path.join(__dirname, '../index.html') + '?n=34#daily');
      await page.waitForSelector('#dailyTwist'); const S = await page.evaluate(() => { const d = window.CatchmentV1UI.daily(); return { best: d.best, pz: d.pz }; });
      ok(/Daily #34/.test(await page.textContent('#panel')) && (await page.getAttribute('#map', 'viewBox')) !== null, vp.name + ': the Daily puzzle opens zoomed on its trust area with its twist: "' + (await page.textContent('#dailyTwist')) + '"');
      // place the solver's answer by tapping, as a player would
      for (const a of S.best.place.ae) await page.dispatchEvent('[data-site=' + a + ']', 'pointerdown');
      if (S.best.place.stroke !== S.best.place.ae[0]) await page.dispatchEvent('[data-site=' + S.best.place.stroke + ']', 'pointerdown');
      for (const z of S.best.place.amb) await page.evaluate(id => window.CatchmentV1UI.zoneEls[id].dispatchEvent(new MouseEvent('click', { bubbles: true })), z);
      ok(/Average minutes/.test(await page.textContent('#dailyScore')), vp.name + ': the score updates instantly as pieces go down: "' + (await page.textContent('#dailyScore')).trim() + '"');
      await page.click('#btnPlay'); await page.waitForSelector('#dailyResult'); const share = await page.textContent('#dailyShare');
      ok(/★★★/.test(await page.textContent('#dailyResult')) && /^Catchment #34 [●▲■]+ ★★★$/.test(share) && /grade A/.test(await page.textContent('#dailyFact')), vp.name + ': the solver\'s answer scores 3 stars, with a share line ("' + share + '") and the day\'s fact');
      await page.screenshot({ path: path.join(__dirname, '../out/daily-' + vp.name + '.png') });
      await page.dispatchEvent('[data-site=' + S.best.place.ae[0] + ']', 'pointerdown'); await page.dispatchEvent('[data-site=' + S.best.place.ae[0] + ']', 'pointerdown');
      await page.goto('about:blank'); await page.goto('file://' + path.join(__dirname, '../index.html') + '?n=34#daily'); await page.waitForSelector('#dailyResult');
      ok(/today's answer/.test(await page.textContent('#dailyResult')) && /only your first answer counts/.test(await page.textContent('#dailyResult')) && !/streak/i.test(await page.evaluate(() => document.body.innerText)), vp.name + ': coming back, the first answer stands and further play is practice; no streaks');
      await page.close(); }
    ok(errors.length === 0, 'no errors in the browser console' + (errors.length ? ': ' + errors.join(' | ') : '')); await browser.close(); }
  console.log(fails ? '\nDaily check FAILED' : '\nDaily check passed'); process.exit(fails ? 1 : 0);
})();

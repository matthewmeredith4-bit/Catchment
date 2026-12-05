// Daily crisis puzzle check (brief 5 Dec 2026, Phase 4): every published puzzle is re-solved and must pass the release rules;
// a play-through in the browser must match the solver; every move gets a reason; the board works on a phone and a desktop.
'use strict';
const path = require('path'), C = require('../engine'), D = C.loadDataFromDisk(), Y = C.Daily;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const URL = 'file://' + path.join(__dirname, '../index.html'), near = (a, b) => Math.abs(a - b) < 2e-3;
// ---- headless: the model
{ const bad = []; Object.keys(C.HOSPITAL_TRUST).map(h => C.HOSPITAL_TRUST[h]).filter((t, i, a) => a.indexOf(t) === i).forEach(t => { const b = Y.base(D, t), r = Y.sim(D, { trust: t, metric: 'waits', effects: [], hand: [] }, []), real = b.att_day * 3 * b.p12; if (Math.abs(r.waits - real) > real * 0.001) bad.push(t + ' ' + r.waits.toFixed(1) + ' v ' + real.toFixed(1)); });
  ok(!bad.length, 'back-test: with no crisis and no cards, each trust\'s 72 hours give its real 12-hour waits (grade A rows)' + (bad.length ? ': ' + bad.join('; ') : ''));
  const cards = D.daily.measures.cards, missing = []; cards.forEach(c => { c.keys.forEach(k => { try { const s = D.source(k); if (!s.source || !s.link || !s.grade) missing.push(c.id + ':' + k); } catch (e) { missing.push(c.id + ':' + k); } }); c.rows.forEach(r => ['belfast', 'northern', 'south_eastern', 'southern', 'western'].forEach(t => { if (!D.figures[r.replace('{trust}', t)]) missing.push(r + t); })); });
  D.daily.crises.crises.forEach(c => c.keys.forEach(k => { try { D.source(k); } catch (e) { missing.push(c.id + ':' + k); } }));
  ok(!missing.length && cards.length >= 9, cards.length + ' measure cards and ' + D.daily.crises.crises.length + ' crises: every number points at a bank row with a source and a grade' + (missing.length ? ' (missing ' + missing.slice(0, 5).join(', ') + ')' : ''));
  const text = JSON.stringify(D.daily.measures) + JSON.stringify(D.daily.crises); ok(!/\b(deaths?|died|killed)\b/i.test(text), 'no card or crisis text counts deaths'); }
// ---- headless: all published puzzles
{ const P = D.daily.puzzles.puzzles, st = D.daily.puzzles.stats || {}, t0 = Date.now(); let order = true, bad = [], mismatch = [], shape = [], whyBad = [], shareBad = 0;
  P.forEach((p, i) => { if (p.n !== i + 1) order = false;
    const cand = { n: p.n, iso: p.iso, weekday: p.weekday, trust: p.trust, metric: p.metric, effects: p.effects, hand: p.hand }, r = Y.assess(D, cand);
    if (r.fails.length) bad.push('#' + p.n + ': ' + r.fails.join(', '));
    if (!near(r.pz.best, p.best) || r.pz.target !== p.target || !near(r.pz.obvious.value, p.obvious.value) || JSON.stringify(r.pz.lines) !== JSON.stringify(p.lines)) mismatch.push(p.n);
    const wd = new Date(p.iso + 'T00:00:00Z').getUTCDay() || 7, want = wd >= D.n('dly_hard_from_day') ? D.n('dly_cards_hard') : wd >= D.n('dly_mid_from_day') ? D.n('dly_cards_mid') : D.n('dly_cards_easy');
    if (p.iso !== Y.dateOf(D, p.n) || p.weekday !== wd || p.hand.length !== want || p.effects.length !== (wd >= D.n('dly_two_effects_from_day') ? 2 : 1) || !p.traps.length) shape.push(p.n);
    if (Math.round(p.best) > p.target || Math.round(p.obvious.value) <= p.target) shape.push(p.n);
    [p.lines[0], p.obvious.line].forEach(l => { const A = Y.annotate(D, cand, l), total = Y.sim(D, cand, l).value; if (A.length !== l.length) whyBad.push(p.n); A.forEach(a => { const without = Y.sim(D, cand, l.filter(m => m[0] !== a.card)).value; if (!a.why || !near(a.gain, without - total)) whyBad.push(p.n); }); });
    const sh = Y.share(D, p, p.obvious.line, Y.stars(p, p.obvious.value)); if (D.daily.measures.cards.some(c => sh.toLowerCase().indexOf(c.name.toLowerCase()) >= 0) || sh.indexOf('#' + p.n) < 0) shareBad++; });
  ok(P.length === 400 && order, 'puzzles #1 to #400 are published (' + P.length + ')');
  ok(!bad.length, 'all ' + P.length + ' pass the release rules when re-solved (' + Math.round((Date.now() - t0) / 1000) + ' s)' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
  ok(!mismatch.length, 'the stored best line, target and obvious line match the solver' + (mismatch.length ? ' (not #' + mismatch.slice(0, 8).join(', #') + ')' : ''));
  ok(!shape.length, 'Monday is easy and Sunday hard (cards ' + D.n('dly_cards_easy') + ' to ' + D.n('dly_cards_hard') + ', one effect then two), every hand has a trap card, the best line meets the target and the obvious line misses it' + (shape.length ? ' (not #' + shape.slice(0, 8).join(', #') + ')' : ''));
  ok(!whyBad.length, 'every move of every best line and obvious line has a reason, and the number in it is the model re-run without the move');
  ok(!shareBad, 'the share line names the puzzle and never a card');
  ok(st.first_try_rate > 0, 'solver pass rate at first try: ' + st.first_try_pass + ' of ' + st.puzzles + ' (' + st.first_try_rate + '%); the rest were re-drawn until they passed');
  const hard = P.filter(p => p.weekday >= D.n('dly_two_effects_from_day')), easyG = P.filter(p => Math.round(p.greedy.value) <= Math.round(p.best)).length;
  ok(hard.every(p => Math.round(p.greedy.value) > Math.round(p.best)), 'on hard days, playing each turn by the forecast never finds the best line (it does on ' + easyG + ' of the easier days\' puzzles)');
  const a = Y.generate(D, 401), b = Y.generate(D, 401); ok(a.pz && JSON.stringify(a.pz) === JSON.stringify(b.pz) && Y.get(D, 401).n === 401, 'beyond #400 a puzzle is made on the spot, the same for everyone');
  const kinds = {}; P.forEach(p => p.effects.forEach(e => { kinds[e.crisis] = 1; })); ok(Object.keys(kinds).length >= 7, 'the crises vary: ' + Object.keys(kinds).join(', ')); }
// ---- in the browser
(async () => {
  const pw = require('playwright'), browser = await pw.chromium.launch(), errors = [];
  for (const vp of [{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844, touch: true }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: !!vp.touch, isMobile: !!vp.touch }), page = await ctx.newPage();
    page.on('pageerror', e => errors.push(vp.name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(vp.name + ': ' + m.text()); });
    const n = vp.touch ? 12 : 6, pz = D.daily.puzzles.puzzles[n - 1], best = pz.lines[0];
    await page.goto(URL + '?n=' + n + '#daily'); await page.waitForSelector('#dailyHand');
    ok(await page.isVisible('#btnPlay') && (await page.locator('#dailyHand .dly-card').count()) === pz.hand.length && (await page.locator('#dailyThreats li').count()) === pz.effects.length, vp.name + ': #' + n + ' opens with its ' + pz.hand.length + ' cards, the threats listed and the turn button on screen');
    ok((await page.textContent('#dailyTarget')).indexOf(pz.target.toLocaleString('en-GB')) >= 0, vp.name + ': one plain target is shown (' + (await page.textContent('#dailyTarget')).trim() + ')');
    const live0 = await page.textContent('#dailyNumber'); await page.click('[data-pick="' + best[0][0] + '"]'); await page.waitForTimeout(600); /* the number rolls to its new value over 400 ms */ const live1 = await page.textContent('#dailyNumber');
    ok(best[0][1] !== 0 || live0 !== live1, vp.name + ': choosing a card moves the live number (' + live0 + ' to ' + live1 + ')'); await page.click('[data-pick="' + best[0][0] + '"]');
    await page.click('[data-ev="' + pz.hand[0] + '"]'); ok((await page.locator('.dly-card .option-src .src-line').count()) >= 1, vp.name + ': a card\'s evidence opens with its sources and grades'); await page.click('[data-ev="' + pz.hand[0] + '"]');
    if (vp.touch) { const small = await page.evaluate(() => Array.from(document.querySelectorAll('#side button:not(.fig), header button')).filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5); }).map(e => e.textContent.trim().slice(0, 18) + ' ' + Math.round(e.getBoundingClientRect().height))); ok(!small.length, 'phone: every control is at least 44 px' + (small.length ? ' (' + small.slice(0, 5).join('; ') + ')' : '')); }
    // play the solver's best line through the board
    for (let t = 0; t < 4; t++) { for (const m of best.filter(x => x[1] === t)) await page.click('[data-pick="' + m[0] + '"]'); await page.click(t % 2 ? '#btnTurn' : '#btnPlay'); }
    await page.waitForSelector('#dailyResult'); const st = await page.evaluate(() => window.CatchmentV1UI.daily());
    ok(near(st.result.value, pz.best) && st.result.stars === 3, vp.name + ': playing the solver\'s best line gives the solver\'s number and 3 stars (' + Math.round(st.result.value) + ')');
    const moves = await page.locator('#dailyMine .dly-move b').count(), whys = await page.evaluate(() => Array.from(document.querySelectorAll('#dailyMine .dly-why, #dailyBest .dly-why')).filter(e => e.textContent.trim().length > 10).length), marks = await page.locator('#dailyBest .dly-mark').count();
    ok(moves === best.length && whys === best.length * 2 && marks >= 1, vp.name + ': both move lists are shown side by side, with a mark and a reason for every move (' + whys + ' reasons)');
    const share = await page.textContent('#dailyShare'); ok(/Catchment Daily #\d+ /.test(share) && !D.daily.measures.cards.some(c => share.indexOf(c.name) >= 0), vp.name + ': the share line is spoiler-free: ' + share);
    ok((await page.locator('#dailyLesson .src-line').count()) >= 1, vp.name + ': one real lesson with its source');
    await page.click('#btnReplayBest'); await page.waitForTimeout(700); const clock = await page.textContent('#dailyClock'); ok(/Hour [1-9]|Day/.test(clock) && (await page.locator('.dly-ring').count()) >= 1, vp.name + ': the line replays on the map (' + clock + ')');
    // the first answer counts: practise a worse line, reload, and the first result is still the one shown
    await page.click('#btnPlay'); await page.waitForSelector('#dailyHand'); for (let t = 0; t < 4; t++) await page.click('#btnPlay'); await page.waitForSelector('#dailyPractice');
    const st2 = await page.evaluate(() => window.CatchmentV1UI.daily()); ok(st2.practice && st2.result.stars < 3 && st2.done.stars === 3, vp.name + ': practice afterwards does not change the counted answer');
    await page.reload(); await page.waitForSelector('#dailyResult'); ok((await page.evaluate(() => window.CatchmentV1UI.daily().result.stars)) === 3, vp.name + ': after a reload the first answer is still the one that counts');
    const side = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(side <= 1, vp.name + ': no sideways scrolling');
    await ctx.close(); }
  ok(!errors.length, 'no errors in the browser console' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close(); console.log(fails ? '\nDaily check FAILED (' + fails + ')' : '\nDaily check passed'); process.exit(fails ? 1 : 0);
})();

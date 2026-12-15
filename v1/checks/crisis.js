// Seven Days check (Matt, 15 Dec 2026): the model back-tests against each trust's real 12-hour waits; every card and crisis points
// at bank rows with sources; every published week is re-solved and must pass the release rules; standing only gates what may be
// played; a play-through in the browser matches the solver; the menu has four buttons; the board works on a phone and a desktop.
'use strict';
const path = require('path'), C = require('../engine'), D = C.loadDataFromDisk(), Z = C.Crisis, Y = C.Daily;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const URL = 'file://' + path.join(__dirname, '../index.html'), near = (a, b) => Math.abs(a - b) < 2e-3, TRUSTS = ['belfast', 'northern', 'south_eastern', 'southern', 'western'];
// ---- headless: the model
{ const bad = []; TRUSTS.forEach(t => { const b = Y.base(D, t), r = Z.sim(D, { case: 'calm', trust: t, hand: [] }, []), real = b.att_day * Z.days(D) * b.p12; if (Math.abs(r.waits - real) > real * 0.001 || r.post > 1e-9) bad.push(t + ' ' + r.waits.toFixed(1) + ' v ' + real.toFixed(1)); });
  ok(!bad.length, 'back-test: with no crisis and no cards, each trust\'s seven days give its real 12-hour waits and no operation is put off' + (bad.length ? ': ' + bad.join('; ') : ''));
  const cards = D.crisis.cards.cards, cases = Z.cases(D), missing = [], graded = {};
  const src = (who, k) => { try { const s = D.source(k); if (!s.source || !s.link || !s.grade) missing.push(who + ':' + k); else graded[s.grade] = (graded[s.grade] || 0) + 1; } catch (e) { missing.push(who + ':' + k); } };
  cards.forEach(c => { c.keys.forEach(k => src(c.id, k)); (c.rows || []).forEach(r => TRUSTS.forEach(t => { if (!D.figures[r.replace('{trust}', t)]) missing.push(r + t); }));
    [c.does, c.ev, c.short, c.face || ''].forEach(t => (t.match(/\{([a-z0-9_]+)/g) || []).forEach(m => { if (c.keys.indexOf(m.slice(1)) < 0) missing.push(c.id + ' text:' + m.slice(1)); })); });
  cases.forEach(c => { c.keys.forEach(k => src(c.id, k)); (c.real.match(/\{([a-z0-9_]+)/g) || []).forEach(m => { if (c.keys.indexOf(m.slice(1)) < 0) missing.push(c.id + ' text:' + m.slice(1)); }); });
  ok(!missing.length && cards.length >= 20 && cases.length >= 5, cards.length + ' cards and ' + cases.length + ' crises: every number points at a bank row with a source and a grade (' + Object.keys(graded).sort().map(g => g + ' ' + graded[g]).join(', ') + ')' + (missing.length ? ' (missing ' + missing.slice(0, 5).join(', ') + ')' : ''));
  ok(cases.every(c => c.real && c.where && c.keys.some(k => /^[AB]$/.test(D.source(k).grade))), 'every crisis is modelled on a real event, named with at least one published figure: ' + cases.map(c => c.name).join(', '));
  ok(cards.every(c => c.short && c.does && c.ev && c.cost_text && (c.kind !== 'none' || c.why_not)), 'every card has one short line, its knock-on and its evidence, and a card that can never help says why');
  const text = JSON.stringify(D.crisis.cards) + JSON.stringify(D.crisis.cases); ok(!/\b(deaths?|died|killed|fatal)/i.test(text), 'no card or crisis text counts deaths'); ok(!/\b(minister|DUP|Sinn|Alliance|UUP|SDLP|party|parties)\b/.test(text), 'no card or crisis text names a politician or a party');
  // standing: it gates what may be played, and never moves the result by itself
  { const pz = { case: 'ransom', trust: 'southern', shift: 0, noexec: false, hand: ['brief', 'paper', 'escalation', 'military'] }, none = Z.sim(D, pz, []), br = Z.sim(D, pz, [['brief', 0]]), two = Z.sim(D, pz, [['paper', 0], ['escalation', 1]]), three = Z.sim(D, pz, [['paper', 0], ['brief', 1], ['escalation', 2]]), mil = Z.sim(D, pz, [['military', 0]]);
    ok(near(none.value, br.value) && br.st.every(v => v === D.n('cr_stand_start') + D.n('cr_brief_gain')), 'standing: a briefing changes no health number (' + Math.round(none.value) + ' either way) and adds ' + D.n('cr_brief_gain') + ' to each kind of standing');
    ok(two.skipped.length === 1 && two.skipped[0].why === 'staff' && !three.skipped.length && three.value < two.value && mil.skipped.length === 1, 'standing: a second card that costs staff goodwill cannot be played until a briefing has rebuilt it, and military aid cannot be asked for from a standing start'); }
  // no Executive: a sign-off card lands a day later
  { const a = Z.size(D, { trust: 'southern', noexec: false }, 'agency'), b = Z.size(D, { trust: 'southern', noexec: true }, 'agency'), c = Z.size(D, { trust: 'southern', noexec: true }, 'escalation'); ok(b.lead_s - a.lead_s === D.n('cr_noexec_delay_days') * 8 && c.late === 0, 'no Executive sitting: a card that needs the Department lands ' + D.n('cr_noexec_delay_days') + ' day later; the trust\'s own measures do not'); }
  // the special rules: a deadline, a prerequisite, the outbreak and the supply
  { const pz = { case: 'ransom', trust: 'belfast', shift: 0, noexec: false, hand: ['isolate'] }, v0 = Z.sim(D, pz, []).value, early = Z.sim(D, pz, [['isolate', 1]]).value, late = Z.sim(D, pz, [['isolate', 3]]).value; ok(early < v0 - 1 && near(late, v0), 'a deadline: cutting the network links in time stops the spread (' + Math.round(v0 - early) + ' fewer delayed); a day late it does nothing');
    const w = { case: 'ward', trust: 'belfast', shift: 0, noexec: false, hand: ['test', 'cohort', 'closeward'] }, a = Z.sim(D, w, [['cohort', 0]]), b = Z.sim(D, w, [['test', 0], ['cohort', 1]]), n = Z.sim(D, w, [], true), cl = Z.sim(D, w, [['closeward', 0]], true);
    ok(a.skipped.length === 1 && a.skipped[0].why === 'unknown' && !b.skipped.length && b.value < a.value - 1, 'a prerequisite: cases cannot be nursed together until the test result is back; test then cohort saves ' + Math.round(a.value - b.value));
    ok(n.series[n.series.length - 1].inf > n.series[0].inf * 3 && cl.series[8].inf === D.n('ev_noro_ward_beds') && cl.series[cl.series.length - 1].inf === 0, 'the outbreak: left alone it spreads (' + Math.round(n.series[0].inf) + ' beds to ' + Math.round(n.series[n.series.length - 1].inf) + '); closing the ward holds it at ' + D.n('ev_noro_ward_beds') + ' beds, clear after ' + D.n('cr_ob_clear_days') + ' days');
    const s = { case: 'supply', trust: 'belfast', shift: 0, noexec: false, hand: ['conserve'] }, s0 = Z.sim(D, s, [], true), s1 = Z.sim(D, s, [['conserve', 0]], true), out = r => r.series.findIndex(p => p.stock <= 0);
    ok(out(s0) > 0 && out(s1) > out(s0) && s0.forced > 1, 'the supply: stock runs out on day ' + (Math.floor(out(s0) / 8) + 1) + ', later with the conservation protocol (day ' + (Math.floor(out(s1) / 8) + 1) + '), and planned operations stop when it does'); }
  // the neighbours: patients sent next door still count
  { const pz = { case: 'ransom', trust: 'southern', shift: 0, noexec: false, hand: ['divert'] }, none = Z.sim(D, pz, []), dv = Z.sim(D, pz, [['divert', 1]]); ok(Math.abs(none.there) < 1e-9 && dv.there > 0.5 && dv.moved > 1, 'neighbours: a divert moves ' + Math.round(dv.moved) + ' patients next door and their long waits there count (' + Math.round(dv.there) + ')'); } }
// ---- headless: all published weeks
{ const P = D.crisis.puzzles.puzzles, N = D.crisis.puzzles.cases, t0 = Date.now(), bad = [], mismatch = [], kinds = {}, shapes = {}; let order = true, rot = true, briefs = 0, unspent = 0;
  P.concat(N).forEach((p, i) => { if (i < P.length && p.n !== D.n('cr_first') + i) order = false; if (i > 0 && i < P.length && P[i - 1].case === p.case) rot = false;
    const r = Z.assess(D, { n: p.n, iso: p.iso, case: p.case, trust: p.trust, shift: p.shift, noexec: p.noexec, hand: p.hand });
    if (r.pz.turns !== p.turns) mismatch.push((p.n || p.case) + ' turns');
    if (r.fails.length) bad.push((p.n || p.case) + ': ' + r.fails.join(', ')); if (!near(r.pz.best, p.best) || r.pz.target !== p.target || !near(r.pz.base, p.base)) mismatch.push(p.n || p.case);
    kinds[p.case] = (kinds[p.case] || 0) + 1; shapes[p.lines[0].map(m => m[0]).join('>')] = 1; if (p.lines[0].some(m => m[0] === 'brief')) briefs++;
    if (Math.round(p.greedy.value) <= Math.round(p.best)) unspent++; });
  ok(P.length >= 100 && order && N.length === Z.cases(D).length, P.length + ' daily weeks from #' + D.n('cr_first') + ' in order, and one week for each of the ' + N.length + ' named cases');
  ok(!bad.length, 'every published week passes the release rules' + (bad.length ? ': ' + bad.slice(0, 4).join(' | ') : '') + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s to re-solve them all)');
  ok(!mismatch.length, 'the published best line, target and do-nothing number match a fresh solve' + (mismatch.length ? ' (differ: ' + mismatch.slice(0, 6).join(', ') + ')' : ''));
  ok(rot && Object.keys(kinds).length === Z.cases(D).length, 'one crisis a week, never the same two days running: ' + Object.keys(kinds).map(k => k + ' ' + kinds[k]).join(', '));
  const lens = {}; P.concat(N).forEach(p => { lens[p.turns] = (lens[p.turns] || 0) + 1; }); ok(P.concat(N).every(p => p.turns >= D.n('cr_min_turns') && p.turns <= Z.days(D) && Math.max(...p.lines[0].map(m => m[1])) < p.turns) && Object.keys(lens).length >= 3, 'how long a week takes depends on its cards: ' + Object.keys(lens).sort().map(k => lens[k] + ' weeks of ' + k + ' decisions').join(', '));
  ok(unspent === 0, 'in every week, playing each day by the forecast falls short of the best line');
  ok(briefs >= P.length * 0.3, 'politics matters: the best line spends a day on an open briefing in ' + briefs + ' of ' + (P.length + N.length) + ' weeks, and spends standing in all of them');
  ok(Object.keys(shapes).length >= 30, 'the answers vary: ' + Object.keys(shapes).length + ' different best lines');
  const last = D.n('cr_first') + P.length, a = Z.generate(D, last), b = Z.generate(D, last); ok(a.pz && JSON.stringify(a.pz) === JSON.stringify(b.pz), 'beyond the published list a week is made on the spot, the same for everyone'); }
// ---- in the browser
(async () => {
  const pw = require('playwright'), browser = await pw.chromium.launch(), errors = [];
  for (const vp of [{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844, touch: true }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: !!vp.touch, isMobile: !!vp.touch }), page = await ctx.newPage();
    page.on('pageerror', e => errors.push(vp.name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(vp.name + ': ' + m.text()); });
    // the menu: four buttons, and Seven Days opens its list
    await page.goto(URL + '?board=2d'); await page.waitForSelector('#menuCards .mode-btn');
    const names = await page.$$eval('#menuCards .mode-btn .name', e => e.map(x => x.textContent.replace(/\s*Beta\s*/, '').trim())); ok(names.join(',') === 'Design,Scenarios,Northern Ireland,Seven Days', vp.name + ': the menu has four buttons (' + names.join(', ') + ')');
    await page.click('#menuCards [data-mode=seven]'); const subs = await page.$$eval('#menuOutbreaks .mode-btn', e => e.map(x => x.dataset.mode || 'back')); ok(subs[0] === 'week' && subs.indexOf('covid') > 0 && subs.filter(s => /^case_/.test(s)).length === Z.cases(D).length, vp.name + ': Seven Days lists today\'s week, the ' + Z.cases(D).length + ' cases and COVID-19 as the long case');
    const fit = await page.evaluate(() => Array.from(document.querySelectorAll('#menuOutbreaks .mode-btn')).every(b => { const r = b.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; })); ok(fit, vp.name + ': the list fits the screen');
    // a week through the board, by the solver's best line
    const P = D.crisis.puzzles.puzzles, pz = P.find(p => p.lines[0].some(m => m[0] === 'brief') && (vp.touch ? p.noexec : !p.noexec)) || P[0], best = pz.lines[0], n = pz.n;
    await page.clock.setFixedTime(new Date(pz.iso + 'T12:00:00')); // the week's own day: a link can go back to a week, never ahead
    await page.goto(URL + '?board=2d&n=' + n + '#week'); await page.waitForSelector('#crHand');
    ok(await page.isVisible('#btnPlay') && (await page.locator('#crHand .dly-card').count()) === pz.hand.length && (await page.locator('#crThreats li').count()) >= 1 && (await page.locator('#crStand .cr-aud').count()) === 3, vp.name + ': #' + n + ' (' + pz.case + ') opens with its ' + pz.hand.length + ' cards, what is coming, and standing with three audiences');
    ok((await page.textContent('#crTarget')).indexOf(pz.target.toLocaleString('en-GB')) >= 0 && /Modelled on/.test(await page.textContent('#crModel')), vp.name + ': one plain target, and the real event the week is modelled on (' + (await page.textContent('#crModel')).trim().slice(0, 80) + ')');
    if (pz.noexec) ok(await page.isVisible('#crNoExec'), vp.name + ': a week with no Executive sitting says so');
    const first = best.find(m => m[1] === 0) || best[0], helps = pz.hand.find(c => c !== 'brief' && c !== 'appeal' && Z.sim(D, pz, []).value - Z.sim(D, pz, [[c, 0]]).value > 1 && !Z.sim(D, pz, [[c, 0]]).skipped.length);
    const live0 = await page.textContent('#crNumber'); await page.click('[data-pick="' + helps + '"]'); await page.waitForTimeout(600); const live1 = await page.textContent('#crNumber');
    ok(live0 !== live1 && /fewer/.test(await page.textContent('[data-fx="' + helps + '"]')), vp.name + ': choosing a card moves the live number (' + live0 + ' to ' + live1 + ') and says what it would do (' + (await page.textContent('[data-fx="' + helps + '"]')).trim().slice(0, 70) + ')'); await page.click('[data-pick="' + helps + '"]');
    await page.click('[data-ev="' + pz.hand[0] + '"]'); ok((await page.locator('.dly-card .option-src .src-line').count()) >= 1, vp.name + ': a card\'s evidence opens with its sources and grades'); await page.click('[data-ev="' + pz.hand[0] + '"]');
    const blocked0 = await page.locator('#crHand .cr-blocked').count();
    if (vp.touch) { const small = await page.evaluate(() => Array.from(document.querySelectorAll('#side button:not(.fig), header button')).filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5); }).map(e => e.textContent.trim().slice(0, 18) + ' ' + Math.round(e.getBoundingClientRect().height))); ok(!small.length, 'phone: every control is at least 44 px' + (small.length ? ' (' + small.slice(0, 5).join('; ') + ')' : '')); }
    let sawBlocked = blocked0 > 0, pips = [];
    const T = pz.turns; ok(T >= D.n('cr_min_turns') && T <= Z.days(D) && new RegExp('You have ' + T + ' decisions').test(await page.textContent('#crModel')), vp.name + ': the week takes ' + T + ' decisions, as its cards need, and says so');
    for (let d = 0; d < T; d++) { const m = best.find(x => x[1] === d); if (m) await page.click('[data-pick="' + m[0] + '"]'); await page.click(d % 2 ? '#btnDay' : '#btnPlay');
      if (d < T - 1) { if (await page.locator('#crHand .cr-blocked').count()) sawBlocked = true; pips.push(await page.locator('#crStand .cr-pip.on').count());
        if (d === 0) { const top = await page.evaluate(() => { const g = document.getElementById('crTarget').getBoundingClientRect(), b = document.getElementById('sheetBody').getBoundingClientRect(); return g.top >= b.top - 2 && g.bottom <= innerHeight; }); ok(top && /Day 2\. Decision 2 of/.test(await page.textContent('#crTurn')), vp.name + ': after a day the goal and the next day are in view'); } } }
    await page.waitForSelector('#crResult'); const st = await page.evaluate(() => window.CatchmentV1UI.seven());
    ok(near(st.result.value, pz.best) && st.result.stars === 3 && /100%/.test(await page.textContent('#crReach')), vp.name + ': playing the solver\'s best line gives the solver\'s number, 3 stars and 100% of the best possible (' + Math.round(st.result.value) + ')');
    ok(sawBlocked && new Set(pips).size > 1, vp.name + ': standing moved through the week (' + pips.join(' ') + ' pips) and at least one card was refused for lack of it');
    const whys = await page.evaluate(() => Array.from(document.querySelectorAll('#crMine .dly-why, #crBest .dly-why')).filter(e => e.textContent.trim().length > 10).length); ok(whys === best.length * 2, vp.name + ': both lines are listed day by day with a reason for every move (' + whys + ')');
    const share = await page.textContent('#crShare'); ok(/Catchment Seven Days #\d+ /.test(share) && !D.crisis.cards.cards.some(c => share.indexOf(c.name) >= 0), vp.name + ': the share line is spoiler-free: ' + share);
    ok((await page.locator('#crLesson .src-line').count()) >= 2 && /put off/.test(await page.textContent('#crSplit')), vp.name + ': what really happened, with its sources, and the score split into its parts');
    ok((await page.locator('.dly-ring').count()) >= 1, vp.name + ': the trust\'s hospitals are marked on the map');
    // the first answer counts: practise by holding, reload, and the first result is still shown
    await page.click('#btnPlay'); await page.waitForSelector('#crHand'); for (let d = 0; d < T; d++) await page.click('#btnPlay'); await page.waitForSelector('#crPractice');
    const st2 = await page.evaluate(() => window.CatchmentV1UI.seven()); ok(st2.practice && st2.result.stars < 3 && st2.done.stars === 3, vp.name + ': practice afterwards (holding every day) does not change the counted answer');
    await page.reload(); await page.waitForSelector('#crResult'); ok((await page.evaluate(() => window.CatchmentV1UI.seven().result.stars)) === 3, vp.name + ': after a reload the first answer is still the one that counts');
    ok((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 1, vp.name + ': no sideways scrolling');
    // a named case: playable, replayable, stars kept for the menu
    { const cs = D.crisis.puzzles.cases[vp.touch ? 3 : 0]; await page.goto(URL + '?board=2d#case_' + cs.case); await page.waitForSelector('#crHand'); for (let d = 0; d < cs.turns; d++) { const m = cs.lines[0].find(x => x[1] === d); if (m) await page.click('[data-pick="' + m[0] + '"]'); await page.click('#btnPlay'); }
      await page.waitForSelector('#crResult'); const o = await page.evaluate(() => window.CatchmentV1UI.seven()); ok(near(o.result.value, cs.best) && o.result.stars === 3 && o.isCase, vp.name + ': the case "' + Z.case(D, cs.case).name + '" plays to its best line (' + Math.round(o.result.value) + ')');
      await page.click('#btnMenu'); await page.click('#menuCards [data-mode=seven]'); ok((await page.locator('#menuOutbreaks [data-mode=case_' + cs.case + '] .star.on, #menuOutbreaks [data-mode=case_' + cs.case + '] .dly-star.on').count()) === 3, vp.name + ': its three stars show on the menu'); }
    // the long case and the parked modes still open
    await page.goto(URL + '?board=2d#covid'); await page.waitForTimeout(300); ok(/COVID-19/.test(await page.textContent('#modeName')), vp.name + ': COVID-19 opens as the long case');
    await ctx.close(); }
  ok(!errors.length, 'no errors in the browser console' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close(); console.log(fails ? '\nSeven Days check FAILED (' + fails + ')' : '\nSeven Days check passed'); process.exit(fails ? 1 : 0);
})();

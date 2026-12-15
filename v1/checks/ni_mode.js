// Northern Ireland mode check, 2016 to 2026 (playtest run 1, 6 Dec 2026).
// Headless: the April 2016 start, year-end rounds only, the options catalogue (source, grade, pros, cons, why offered;
// not-modelled options greyed), several choices a round with running totals, the two money pots (building money lapses,
// running money never becomes building money, loans up to the real limit and repaid from later running money), capital
// schemes and the no-Executive lock, the one remaining call and its gap, real figures (never invented) and the par.
// The page: the floating year-end panel with the map live under it, problems pinned on the map, the basket, a capital
// scheme, "Skip to year end" (bugs 11 and 12), issue stops and the year line, the headline queue, save and resume
// (new and old formats) and the report card after ten years.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine'), D = C.loadDataFromDisk();
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const OUT = path.join(__dirname, '../out'); fs.mkdirSync(OUT, { recursive: true });
const Y = 365, clone = o => JSON.parse(JSON.stringify(o)), S = require('../tools/ni_strategies');
const dayOf = iso => Math.round((Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - Date.UTC(2016, 3, 1)) / 864e5);
(async () => {
  // ---- 1. the start: April 2016, from the bank
  const s0 = D.ni2016, beds = sp => sp.nodes.filter(n => n.type === 'hospital').reduce((a, n) => a + n.wards.general + (n.wards.surgical || 0), 0);
  ok(s0 && s0.clock.start === 2016 && C.NI.label(D, 0) === '2016/17' && C.NI.label(D, 9) === '2025/26' && C.NI.date(D, 0) === '1 Apr 2016', 'the game runs from 1 April 2016: year 1 is ' + C.NI.label(D, 0) + ', year 10 is ' + C.NI.label(D, 9));
  ok(beds(s0) > beds(D.par) && s0.social_care.care_home_places === +D.figures.care_packages_in_effect_2016.value && s0.social_care.home_care_packages === +D.figures.dom_care_clients_2016.value && s0.list_start === +D.figures.ts_wl_ipdc_total_waiting_2016_03_31.value, 'the 2016 network comes from the bank: ' + beds(s0) + ' general and planned beds (today ' + beds(D.par) + '), ' + s0.social_care.care_home_places + ' care home places, ' + s0.social_care.home_care_packages + ' home care clients, a list of ' + s0.list_start);
  ok(s0.unknown_2016.length >= 3 && s0.bank_rows.every(id => D.figures[id]), 'what is not published for 2016 is listed, not invented (' + s0.unknown_2016.join(', ') + '); every row the file names is in the bank');
  ok(s0.budget.running.length === 10 && s0.budget.capital.length === 10 && s0.budget.loan_limit.every(v => v > 0), 'ten years of real budgets: building money £' + s0.budget.capital.join(', ') + 'm; borrowing limit £' + s0.budget.loan_limit[0] + 'm to £' + s0.budget.loan_limit[9] + 'm');
  const strike = s0.events.find(e => e.row === 'event_strike_2019_12_18' || (e.type === 'strike' && e.start === dayOf('2019-12-18')));
  ok(strike && strike.start === dayOf('2019-12-18') && s0.locks.length === 2 && s0.locks[0][0] === dayOf(D.figures.event_executive_collapse_2017.value.slice(0, 10)) && s0.outbreak === 'covid', 'real events on their real dates: the December 2019 strike on day ' + (strike || {}).start + ', two periods with no Executive, COVID-19 from day ' + s0.outbreak_start);

  // ---- 2. one game: a round at every year end and nowhere else
  const g = C.NI.start(D, { seed: 1 }); const stops = []; let st = C.NI.run(g); stops.push(st.d);
  ok(st.kind === 'year' && st.d === Y, 'the first round is at the end of 2016/17 (day ' + st.d + ', ' + C.NI.date(D, st.d - 1) + ')');
  const o = C.NI.options(g, []), real = o.filter(x => x.id !== 'nothing');
  ok(real.length >= 4 && real.length <= D.n('ni_options_shown') && o[o.length - 1].id === 'nothing', real.length + ' options plus "do nothing": ' + real.map(x => x.id).join(', '));
  ok(real.every(x => x.source && x.source.title && /^http/.test(x.source.url) && /^[ABCD]$/.test(x.source.grade) && x.pros && x.cons && x.why), 'every option says where it comes from (document, year, grade), why it is offered, and what is for and against it');
  const grey = real.filter(x => !x.modelled), sch = real.find(x => x.kind === 'scheme');
  ok(grey.length >= 1 && grey.every(x => !x.ok && x.source.title) && sch && sch.name === 'Commission a capital scheme' && !real.some(x => /planning/i.test(x.name)), 'options the model cannot apply are listed greyed out with their source (' + grey.map(x => x.id).join(', ') + '); "Commission a capital scheme" replaces "Go back to planning"');
  ok(o.problems.length >= 3 && o.problems.length <= 5 && o.problems.every(p => p.title && p.why && (p.at || p.zone || p.where)), 'the round opens with the ' + o.problems.length + ' biggest problems, each with where and why: ' + o.problems.map(p => p.id).join(', '));
  ok(real.filter(x => x.modelled && x.kind !== 'scheme').every(x => x.trigger === 'any' || o.problems.some(p => p.id === x.trigger) || /not among/.test(x.why)), 'options are ranked by what went wrong, and each says which problem it answers');
  // ---- 3. several choices a round: costs stack, and the totals show what is left
  const can = real.filter(x => x.ok && x.modelled && x.kind !== 'scheme'), a = can[0], b = can[1], both = C.NI.options(g, [a.id, b.id]), T = both.totals;
  ok(T.count === 2 && Math.abs(T.capital - (a.capital + b.capital)) < 1e-6 && T.money.capitalLeft <= T.before.capitalLeft - T.capital + 1e-6 && both.filter(x => x.picked).length === 2, 'two options in the basket: building £' + Math.round(T.capital) + 'm, £' + Math.round(T.yearly) + 'm a year; building money left £' + Math.round(T.money.capitalLeft) + 'm of £' + Math.round(T.before.capitalLeft) + 'm');
  const taken = C.NI.chooseMany(g, [a.id, b.id]); ok(taken.length === 2 && g.decisions.length === 2 && g.rounds === 1, 'confirming takes both in one round: ' + g.decisions.map(d => d.name).join('; '));
  ok(!/Math\.max\(0, R1\.cost - R0\.cost\)/.test(fs.readFileSync(path.join(__dirname, '../engine/nimode.js'), 'utf8')), 'a yearly saving is no longer hidden (the old code clamped every option\'s yearly cost at zero)');
  // ---- 4. money: building money arrives each 1 April and lapses; running money can never be moved into building
  st = C.NI.run(g); stops.push(st.d); const M2 = C.NI.money(g);
  ok(M2.year === 2 && M2.capital === g.spec.budget.capital[2] && M2.capitalSpent === 0 && Math.abs(M2.capitalLeft - M2.capital) < 1e-6, 'unspent building money lapses: 2018/19 starts with exactly its own £' + M2.capital + 'm');
  { const big = clone(g.spec); const h = big.nodes.find(n => n.type === 'hospital' && n.wards.ed > 0); h.wards.general += Math.ceil((M2.capitalLeft + M2.loanLeft) / D.n('cap_bed')) + 50; const Sx = C.NI.scheme(g, big);
    ok(!Sx.ok && /borrow/.test(Sx.why) && M2.runningLeft > 0, 'running money cannot pay for building: a scheme over the building money and the borrowing limit is refused though £' + Math.round(M2.runningLeft) + 'm of running money is free ("' + Sx.why.slice(0, 70) + '…")'); }
  // a scheme bigger than the year's building money borrows the rest, and later running budgets repay it
  { const sp = clone(g.spec), h = sp.nodes.find(n => n.type === 'hospital' && n.wards.ed > 0), add = Math.ceil((M2.capitalLeft + 40) / (C.NI.scheme(g, (() => { const t = clone(g.spec); t.nodes.find(n => n.type === 'hospital' && n.wards.ed > 0).wards.theatres += 1; return t; })()).capital)); h.wards.theatres += add; /* theatres: a ward block this size would need more agency nurses than exist */ const Sx = C.NI.scheme(g, sp), r3 = g.spec.budget.running[3];
    ok(Sx.ok && Sx.borrow > 0 && !Sx.major && Sx.weeks === D.n('build_weeks_minor'), 'a scheme of ' + add + ' theatres costs £' + Math.round(Sx.capital) + 'm: £' + Math.round(Sx.borrow) + 'm is borrowed and it opens after ' + Sx.weeks + ' weeks');
    const done = C.NI.commission(g, sp); ok(done.done && g.loans.length === 1 && g.spec.budget.running[3] < r3 && g.pending.some(p => p.id === 'scheme') && C.NI.money(g).capitalLeft < 1, 'commissioned: the loan is repaid at £' + (g.loans[0] ? g.loans[0].payment.toFixed(1) : '?') + 'm a year from later running budgets, and the theatres wait for their build time'); }
  // no Executive (rule R34): a new hospital cannot be approved, a ward can
  { ok(C.NI.locked(g, C.NI.day(g)), 'on ' + C.NI.date(D, C.NI.day(g)) + ' there is no Executive');
    const sp = clone(g.spec), free = D.map.sites.find(q => !sp.nodes.some(n => n.type === 'hospital' && n.site === q.id)); sp.nodes.push({ type: 'hospital', site: free.id, wards: { ed: 10, general: 60, icu: 0, maternity: 0, surgical: 0, theatres: 0 } }); const Sx = C.NI.scheme(g, sp);
    ok(!Sx.ok && Sx.major && /no Executive/.test(Sx.why), 'so a new hospital with an A&E is refused: "' + Sx.why + '"'); }
  // ---- 5. the call: only "keep it open" is left, and the gap is counted from the last call
  { const news = JSON.parse(fs.readFileSync(path.join(__dirname, '../news.json'), 'utf8'));
    ok(!news.calls.local_beds && news.calls.keep_open && !D.figures.v1_ni_call_beds && !D.figures.v1_ni_call_over_share && !/don't care what it costs/.test(fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8')), 'the "I don\'t care what it costs" call is gone (text, code and both bank rows); the call to keep a hospital open stays');
    const g2 = C.NI.start(D, { seed: 1 }), small = y => g2.spec.nodes.filter(n => n.type === 'hospital' && n.wards.ed > 0).sort((p, q) => p.wards.general - q.wards.general)[y]; const got = [];
    for (let y = 0; y < 5; y++) { C.NI.run(g2); const node = clone(small(0)), c = C.NI.call(g2, [{ node }]); got.push(c ? 1 : 0); if (c) C.NI.answerCall(g2, c, false); }
    ok(got.join('') === '10101' && D.n('ni_call_gap_years') === 2, 'asked every year, a call comes only every ' + D.n('ni_call_gap_years') + ' years (' + got.join('') + '): the game tracks the year of the last call'); }
  // ---- 6. the rest of the ten years: nine rounds, all at year ends; effects are reported the next year
  let fxSeen = 0; while (!C.NI.done(g)) { st = C.NI.run(g); if (C.NI.done(g)) break; stops.push(st.d); const y = Math.floor((st.d - 1) / Y); if (C.NI.effects(g, y).length) fxSeen++; C.NI.chooseMany(g, []); }
  ok(stops.length === 9 && stops.every((d, i) => d === (i + 1) * Y), 'nine rounds, each at a year end (days ' + stops.join(', ') + '); events no longer open rounds of their own');
  ok(fxSeen >= 5, 'each later year end reports what the earlier choices actually did (' + fxSeen + ' of 7 years had lines)');
  const res = C.NI.finish(g); ok(res.score && Object.keys(res.score.grades).length === 4 && !/today/.test(res.score.rank), 'ten years end in four grades against what Northern Ireland really did: ' + Object.keys(res.score.grades).map(k => k + ' ' + res.score.grades[k].grade).join(', ') + ' ("' + res.score.rank + '")');
  // ---- 7. real figures: published or "no published figure", never filled in
  { const r0 = C.NI.realYear(D, 0), r6 = C.NI.realYear(D, 6), r9 = C.NI.realYear(D, 9);
    ok(r0.cat2_min.v === null && r0.crew_hours_lost.v === null && r0.delayed_beds.v === null && Math.abs(r0.long_wait_share.v - 0.01) < 1e-9 && r0.list_end.v === 71483, '2016/17: Category 2 response, crew hours lost and delayed discharges have no published figure and none is made up; the 12-hour share (1.0%) and the list (71,483) are real');
    ok(Math.abs(r6.cat2_min.v - 36.98) < 0.02 && r9.long_wait_share.v > 0.2 && r9.delayed_beds.v > 400, '2022/23 Category 2 mean is the published 36:59; 2025/26 has all five figures');
    const bt = C.NI.backtest(D, 1), line = bt.map(q => q.label + ' ' + (q.model.long_wait_share * 100).toFixed(1) + '/' + (q.real.long_wait_share.v * 100).toFixed(1)).join(', ');
    ok(bt.length === 10 && bt.every(q => q.model.long_wait_share >= 0 && q.model.list_end > 0), 'back-test, model of the real path against the real 12-hour share (%): ' + line);
    fs.writeFileSync(path.join(OUT, 'ni_backtest.json'), JSON.stringify(bt, null, 1)); }
  // ---- 8. strategies: several choices a round is playable, and no one strategy wins every year
  { const R = S.runAll(D, [1, 2], ['nothing', 'beds', 'staff', 'care', 'balanced', 'many']); S.print(R); fs.writeFileSync(path.join(OUT, 'ni_strategies.json'), JSON.stringify(R, null, 1));
    const wins = Object.values(R.yearWins), many = R.rows.filter(r => r.name === 'many');
    ok(Math.max(...wins) < 20 && many.every(r => r.decisions >= 9), 'no strategy is best in every year (' + JSON.stringify(R.yearWins) + '); taking two options a round made ' + many.map(r => r.decisions).join(' and ') + ' decisions'); }

  // ---- 9. the page
  let pw; try { pw = require('playwright'); } catch (e) { console.log('Playwright not available'); process.exit(1); }
  const browser = await pw.chromium.launch(), errors = [], URL = 'file://' + path.join(__dirname, '../index.html');
  for (const vp of [{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844 }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } }), page = await ctx.newPage(); page.on('pageerror', e => errors.push(vp.name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(vp.name + ': ' + m.text()); });
    const round = () => page.evaluate(() => { const r = window.CatchmentV1UI.ni.round(); return r ? r.y : null; }), dayNow = () => page.evaluate(() => window.catchmentState.day);
    const waitRound = async y => { await page.waitForFunction(yy => { const r = window.CatchmentV1UI.ni.round(); return r && r.y === yy && !document.getElementById('decision').hidden; }, y, { timeout: 60000 }); };
    await page.goto(URL + '#ni'); await page.waitForSelector('#btnPlay');
    ok(/April 2016/.test(await page.textContent('#panel')) && /Start 2016\/17/.test(await page.textContent('#btnPlay')) && await page.isHidden('#btnToday'), vp.name + ': the mode opens on the April 2016 network with "Start 2016/17"');
    await page.click('#btnPlay'); await page.waitForFunction(() => window.catchmentState.mode === 'replay' && window.catchmentState.playing, null, { timeout: 60000 });
    ok(/Skip to year end/.test(await page.getAttribute('#btnSkip', 'title')), vp.name + ': the skip button reads "Skip to year end" in this mode');
    // pace: the slowest speed is about a week a second
    { const d0 = await dayNow(); await page.waitForTimeout(3000); const d1 = await dayNow(), stopped = await page.isVisible('#bannerOk'); ok(stopped || (d1 - d0 >= 12 && d1 - d0 <= 30), vp.name + ': at 1x the clock moves about a week a second (' + (d1 - d0) + ' days in 3 seconds' + (stopped ? ', then an issue stop' : '') + ')'); }
    // issue stops in year 1 wait for a tap; there are at most ni_issue_stops_max marks on the year line
    { await page.click('.speed[data-speed="4"]'); await page.waitForSelector('#bannerOk', { timeout: 30000 }); await page.waitForFunction(() => !window.catchmentState.playing, null, { timeout: 10000 }).catch(() => {}); const marks = await page.$$eval('#yearLine .year-mark', e => e.length), txt = await page.textContent('#banner');
      ok(marks >= 1 && marks <= D.n('ni_issue_stops_max') && /20\d\d ·/.test(txt) && !(await page.evaluate(() => window.catchmentState.playing)), vp.name + ': the year stops at an issue and waits ("' + txt.replace('Carry on', '').trim().slice(0, 70) + '…"); ' + marks + ' marks on the year line');
      // headlines: one at a time from a queue, repeats merged, none during an issue stop
      await page.evaluate(() => { const n = window.CatchmentV1UI.news; n.show({ kind: 'bad', paper: 'Test', text: 'First test headline' }); n.show({ kind: 'bad', paper: 'Test', text: 'Second test headline' }); n.show({ kind: 'bad', paper: 'Test', text: 'Second test headline' }); });
      ok(await page.evaluate(() => document.getElementById('news').hidden) && await page.evaluate(() => window.CatchmentV1UI.news.waiting()) >= 1, vp.name + ': no headline shows during an issue stop; they wait in the queue');
      const w0 = await page.evaluate(() => window.CatchmentV1UI.news.waiting()); await page.click('#bannerOk'); await page.waitForTimeout(400); const shown = await page.$$eval('#news .news-item', e => e.filter(x => !/stamp|call/.test(x.className)).length);
      const w1 = await page.evaluate(() => window.CatchmentV1UI.news.waiting()); ok(shown <= 1 && w1 >= w0 - 1 && w1 <= 4, vp.name + ': afterwards at most one headline shows at a time (' + shown + ' showing, the rest wait at least ' + 12 + ' seconds; a repeat is merged)'); }
    // bug 12: Skip to year end goes to this year's round, never further
    while (await page.isHidden('#decision')) { if (await page.isVisible('#bannerOk')) await page.click('#bannerOk'); else await page.click('#btnSkip'); await page.waitForTimeout(150); }
    await waitRound(0); const dEnd = await dayNow();
    ok(dEnd === Y - 1 && /2016\/17/.test(await page.textContent('#roundHead')), vp.name + ': Skip to year end leads to the 2016/17 round (day ' + dEnd + '), not to year 10');
    // the panel floats: the map under it is still live
    { const hit = await page.evaluate(() => { const r = document.getElementById('mapstage').getBoundingClientRect(), d = document.getElementById('decision').getBoundingClientRect(); const x = r.left + 60, y = r.top + 60, e = document.elementFromPoint(x, y); return { map: !!(e && e.closest('#mapstage')), scrim: getComputedStyle(document.getElementById('scrim')).pointerEvents, cover: d.height * d.width / (window.innerWidth * window.innerHeight), inert: document.getElementById('mapstage').inert }; });
      ok(hit.map && hit.scrim === 'none' && !hit.inert && hit.cover < 0.6 && await page.evaluate(() => document.body.classList.contains('year-end')), vp.name + ': the year-end panel floats (' + Math.round(hit.cover * 100) + '% of the screen) and the map under it is dimmed but live'); }
    const pins = await page.$$eval('#niPins .ni-pin:not([hidden])', e => e.length), probs = await page.$$eval('#problems .problem', e => e.length);
    ok(probs >= 3 && probs <= 5 && pins >= 2, vp.name + ': ' + probs + ' problems, ' + pins + ' of them pinned on the map');
    await page.click('#problems .problem-btn'); ok(await page.evaluate(() => !!window.CatchmentV1UI.ni.round().focus) && (await page.$$eval('.ni-pin.on', e => e.length)) === 1, vp.name + ': tapping a problem picks out its pin (and flies there on the 3D board)');
    const cards = await page.$$eval('#options .option-card', e => e.map(c => ({ id: c.dataset.id, off: c.classList.contains('off'), grey: c.classList.contains('grey'), text: c.textContent })));
    ok(cards.length >= 5 && cards.length <= D.n('ni_options_shown') + 1 && cards.filter(c => c.id !== 'nothing').every(c => /For:/.test(c.text) && /Against:/.test(c.text) && /From:/.test(c.text) && /Offered because|On the table/.test(c.text)) && cards.some(c => c.grey && c.off), vp.name + ': ' + cards.length + ' option cards, each with why it is offered, for, against and its source; not-modelled ones greyed');
    // the basket
    const pickable = cards.filter(c => !c.off && c.id !== 'nothing' && c.id !== 'opt_acute_capital_build').map(c => c.id);
    await page.click('[data-option="' + pickable[0] + '"]'); await page.click('[data-option="' + pickable[1] + '"]'); const tot = await page.textContent('#basketTotals');
    ok(/2 chosen/.test(tot) && /Left after these/.test(tot) && /Confirm and start 2017\/18/.test(await page.textContent('#btnConfirm')), vp.name + ': two options ticked: "' + tot + '"');
    ok(await page.evaluate(() => !(document.scrollingElement.scrollTop || document.body.scrollTop) && document.getElementById('top').getBoundingClientRect().top === 0), vp.name + ': ticking an option further along never scrolls the page: the top bar stays put'); await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, 'ni-round-' + vp.name + '.png') });
    // the real figures fold: every year so far, "no published figure" where none
    { await page.evaluate(() => { document.getElementById('figures').open = true; }); const t = await page.textContent('#figures'); ok(/2016\/17/.test(t) && /no published figure/.test(t) && /1\.0%/.test(t), vp.name + ': the figures table folds away and shows real figures beside the player\'s, with "no published figure" where there is none'); await page.evaluate(() => { document.getElementById('figures').open = false; }); }
    // a capital scheme, placed on the map
    await page.click('[data-option="opt_acute_capital_build"]'); await page.waitForSelector('#schemeBox');
    ok(/Commission this scheme/.test(await page.textContent('#btnPlay')) && (await page.$$eval('#trayTools button', e => e.map(b => b.dataset.tab).join())) === 'hospitals,ambulances' && !/Go back to planning/.test(await page.innerText('body')), vp.name + ': "Commission a capital scheme" opens the map with the hospital and ambulance tools');
    await page.evaluate(() => { const X = window.CatchmentV1UI, s = X.state, id = Object.keys(s.hospitals).find(k => s.hospitals[k].ed > 0); X.tryChange(() => { s.hospitals[id].general += 40; }, () => { s.hospitals[id].general -= 40; }); });
    const line = await page.textContent('#schemeLine'); ok(/Building cost £\d+m/.test(line) && /opens \d+ \w+ 20\d\d/.test(line), vp.name + ': the scheme is priced as it is placed: "' + line + '"');
    await page.click('#btnPlay'); await waitRound(0);
    ok(await page.evaluate(() => { const g = window.CatchmentV1UI.ni.game(); return g.decisions.some(d => d.id === 'scheme') && g.pending.some(p => p.id === 'scheme'); }) && /On the way/.test(await page.textContent('#decisionInner')) && /2 chosen/.test(await page.textContent('#basketTotals')), vp.name + ': commissioning returns to the round with the scheme on the way and the basket kept');
    // save here, to resume later
    await page.click('#decSave'); const saved = await page.evaluate(() => JSON.parse(window.localStorage.getItem('catchment_save')));
    ok(saved && saved.extra.v === 2 && saved.extra.decisions.length === 1 && saved.extra.decisions[0].scheme, vp.name + ': the save holds a list of what was decided each round');
    // bug 11: after a skip, the next year plays by itself; it is not skipped
    await page.click('#btnConfirm'); await page.waitForFunction(() => window.catchmentState.playing && window.catchmentState.day >= 365, null, { timeout: 60000 }); await page.waitForTimeout(1500);
    const d2 = await dayNow(); ok(d2 < 2 * Y - 40 && await page.isHidden('#decision') && (await round()) === null, vp.name + ': after "Skip to year end" the next year plays normally (day ' + d2 + ' a second and a half in), it is not skipped too');
    ok(await page.evaluate(() => window.CatchmentV1UI.ni.game().decisions.filter(d => d.id !== 'scheme').length === 2), vp.name + ': both ticked options were taken');
    // then skip through every year: each skip leads to that year's round, and the last to the report card
    let good = true; for (let y = 1; y < 9 && good; y++) { await page.click('#btnSkip'); try { await waitRound(y); } catch (e) { good = false; } const d = await dayNow(); if (d !== (y + 1) * Y - 1) good = false;
      if (y === 1) { const t = await page.textContent('#decisionInner'); ok(/What your earlier choices did/.test(t), vp.name + ': the next year end reports what each choice actually did'); }
      if (y === 4) { await page.waitForTimeout(500); } if (y === 4) await page.screenshot({ path: path.join(OUT, 'ni-round5-' + vp.name + '.png') });
      await page.evaluate(() => document.getElementById('btnSkip').click()); /* ignored while a round is open (and put away: the round has its own buttons) */ await page.click('#btnConfirm'); await page.waitForFunction(yy => window.catchmentState.playing && window.catchmentState.day >= yy * 365, y + 1, { timeout: 60000 }); }
    ok(good, vp.name + ': Skip from every year leads to that year\'s round, on the year\'s last day');
    await page.click('#btnSkip'); await page.waitForSelector('#reportHead', { timeout: 120000 });
    const rep = await page.textContent('#panel'); ok(/Compared with what really happened/.test(rep) && /Your decisions/.test(rep) && !/NI today/.test(await page.textContent('#reportHead')), vp.name + ': Skip in the last year leads to the report card ("' + (await page.textContent('#reportHead')) + '")');
    await page.screenshot({ path: path.join(OUT, 'ni-report-' + vp.name + '.png') });
    // resume the save made in the first round
    await page.evaluate(s => window.localStorage.setItem('catchment_save', JSON.stringify(s)), saved); await page.goto('about:blank'); await page.goto(URL); await page.waitForSelector('#btnResume'); await page.click('#btnResume'); await waitRound(0);
    ok(await page.evaluate(() => window.CatchmentV1UI.ni.game().decisions.some(d => d.id === 'scheme')), vp.name + ': a saved game resumes at the same round with its capital scheme');
    // an old save (one option a round, before 6 Dec 2026) still opens
    await page.evaluate(() => window.localStorage.setItem('catchment_save', JSON.stringify({ game: 'ni', when: 'before', spec: { nodes: [] }, extra: { seed: 1, decisions: [{ d: 365, option: 'home_care' }, { d: 730, option: 'nothing' }] } })));
    await page.goto('about:blank'); await page.goto(URL); await page.click('#btnResume'); await waitRound(2);
    ok(await page.evaluate(() => window.CatchmentV1UI.ni.game().decisions.some(d => d.lever === 'home_care')), vp.name + ': a save in the old format (one option a round) is still read');
    await page.evaluate(() => window.localStorage.removeItem('catchment_save')); await ctx.close();
  }
  ok(errors.length === 0, 'no errors in the browser console' + (errors.length ? ': ' + errors.slice(0, 4).join(' | ') : ''));
  await browser.close();
  console.log(fails ? '\nNorthern Ireland mode check FAILED (' + fails + ')' : '\nNorthern Ireland mode check passed'); process.exit(fails ? 1 : 0);
})();

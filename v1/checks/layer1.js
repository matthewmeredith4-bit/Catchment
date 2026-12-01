// Layer 1 check: the replay shows where and when A&E first overflowed, and why.
// Engine checks first (headless), then the same thing through the page in a headless browser.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine'), D = C.loadDataFromDisk();
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const clone = o => JSON.parse(JSON.stringify(o)), hosp = s => s.nodes.filter(n => n.type === 'hospital');
(async () => {
  // 1. rules a design must pass
  const budget = C.budget(D).build; ok(C.validate(D.par, D).length === 0, 'NI today is a valid design inside the build budget (£' + Math.round(C.capital(D.par, D).total) + 'm of £' + budget + 'm)');
  const big = clone(D.par); hosp(big)[0].wards.general += 5000; ok(C.validate(big, D).some(e => /budget/.test(e)), 'a design over the build budget is refused');
  const off = clone(D.par); hosp(off)[0].site = 'ballycastle'; ok(C.validate(off, D).some(e => /not an allowed/.test(e)), 'a hospital off the allowed site list is refused');
  ok(C.siteTags(D).length >= 25 && C.siteTags(D).length <= 30 && C.siteTags(D).every(t => t.pop_nearby > 0 && t.land && t.road && t.staff_pool > 0), C.siteTags(D).length + ' allowed sites, each tagged with population nearby, land cost, road access and staff pool');
  ok(D.map.zones.length >= 50 && D.map.zones.length <= 80, D.map.zones.length + ' zones on the map');
  // 2. NI today, and a short-of-beds version of it
  const par = C.play(D.par, D, { keep: e => e.t !== 'grp' });
  ok(Object.values(par.score.grades).every(g => g.grade === 'C'), 'four grades: NI today against itself scores C on lives, waits, cost and fairness (' + par.score.rank + ')');
  const y1 = par.summary.waits.by_year[0]; ok(y1 > 0.12 && y1 < 0.27, 'back-test: NI today has ' + Math.round(y1 * 100) + '% of A&E patients over 12 hours in year 1 (real: 17.3% at all A&Es, 21.6% at Type 1, 2025/26)');
  const tight = clone(D.par); tight.name = 'NI today with a fifth fewer general beds'; hosp(tight).forEach(h => { h.wards.general = Math.round(h.wards.general * 0.8); });
  const res = C.play(tight, D, { keep: e => e.t !== 'grp' }), f = res.summary.firsts.ae_overflow, ev = res.events;
  ok(!!f && f.at && f.d >= 0 && f.why, 'the log says where and when A&E first overflowed: ' + (f ? f.at + ', day ' + f.d : 'never'));
  ok(!!f && C.whyText(f).length > 40, 'and why: "' + (f ? C.whyText(f) : '') + '"');
  const bedDay = ev.find(e => e.t === 'overflow' && e.why === 'beds'); ok(!!bedDay, 'with fewer beds, A&E overflows because patients waiting for beds block its spaces' + (bedDay ? ' (first on day ' + bedDay.d + ' at ' + bedDay.at + ': ' + bedDay.blocked_by_bed_waits + ' of ' + bedDay.spaces + ' spaces blocked)' : ''));
  ok(ev.some(e => e.t === 'spill' && e.from === 'icu' && e.to === 'general') && ev.some(e => e.t === 'spill' && e.from === 'general' && e.to === 'ed'), 'spillover is in the log: intensive care -> general -> A&E');
  ok(res.summary.response.crew_hours_lost_per_year > par.summary.response.crew_hours_lost_per_year * 1.1 && res.summary.response.cat2_mean_min > par.summary.response.cat2_mean_min, 'handover delays: crews lose ' + res.summary.response.crew_hours_lost_per_year + ' hours a year outside A&E (NI today ' + par.summary.response.crew_hours_lost_per_year + '), and the Category 2 response slows from ' + par.summary.response.cat2_mean_min + ' to ' + res.summary.response.cat2_mean_min + ' minutes');
  ok(res.score.grades.waits.grade > 'C' && res.score.grades.lives.ratio > 1, 'the grades notice: waits ' + res.score.grades.waits.grade + ', lives ' + res.score.grades.lives.grade + ' (' + res.score.rank + ')');
  // 2b. handover delay is the core ambulance mechanic: crews held outside a full A&E come off the whole NI fleet
  const yr1 = C.simulate(D.par, D, { days: 365, keep: e => e.t === 'amb' || e.t === 'ward' }), amb = yr1.events.filter(e => e.t === 'amb'), lostY1 = amb.reduce((a, e) => a + e.lost_hours, 0), realLost = +D.figures.ni_nias_turnaround_hours_lost_2025_26.value;
  ok(Math.abs(lostY1 / realLost - 1) < 0.15, 'back-test: crews lose ' + lostY1.toLocaleString('en-GB') + ' hours held outside A&E in year 1 (real ' + realLost.toLocaleString('en-GB') + ', 2025/26, 24% of capacity; model ' + Math.round(amb.reduce((a, e) => a + e.lost_share, 0) / amb.length * 100) + '%)');
  const mean = k => amb.reduce((a, e) => a + e[k], 0) / amb.length; ok(Math.abs(mean('resp1') - D.n('real_cat1_mean')) < 1 && Math.abs(mean('resp2') - D.n('real_cat2_mean')) < 6, 'back-test: Category 1 mean ' + mean('resp1').toFixed(1) + ' min (real ' + D.n('real_cat1_mean').toFixed(1) + '), Category 2 ' + mean('resp2').toFixed(1) + ' min (real ' + D.n('real_cat2_mean').toFixed(1) + ')');
  const jan = amb.filter(e => e.d < 31), jul = amb.filter(e => e.d >= 181 && e.d < 212), m2 = a => a.reduce((x, e) => x + e.resp2, 0) / a.length;
  ok(m2(jan) > m2(jul) + 10, 'winter is worse: Category 2 mean ' + m2(jan).toFixed(0) + ' min in January, ' + m2(jul).toFixed(0) + ' in July (real 2025/26: 141 and 65: the model\'s swing is smaller)');
  const held = {}; yr1.events.forEach(e => { if (e.t === 'ward' && e.amb[0] > 0) { const h = held[e.at] || (held[e.at] = { w: 0, m: 0, n: 0 }); h.w += e.amb[0]; h.m += e.amb[1]; h.n++; } });
  const worst = Object.keys(held).sort((a, b) => held[b].m / held[b].n - held[a].m / held[a].n);
  ok(worst.length >= 5, 'the log says where crews are held: longest handovers at ' + worst.slice(0, 3).map(k => k + ' (' + Math.round(held[k].m / held[k].n) + ' min, ' + (held[k].w / held[k].n).toFixed(1) + ' ambulances waiting)').join(', ') + '; real, December 2025: Ulster 148 min, Craigavon 107, Antrim 104');
  ok(res.summary.response.cat1_mean_min > par.summary.response.cat1_mean_min && res.summary.response.cat2_mean_min > par.summary.response.cat2_mean_min + 5, 'full A&Es slow every category, NI-wide: with a fifth fewer beds Category 1 goes from ' + par.summary.response.cat1_mean_min + ' to ' + res.summary.response.cat1_mean_min + ' min and Category 2 from ' + par.summary.response.cat2_mean_min + ' to ' + res.summary.response.cat2_mean_min);
  const cap = +D.rules.R21.max_effect; ok(cap === Math.round(+D.figures.v1_amb_cat2_worst_month_min.value) && ev.filter(e => e.t === 'amb').every(e => e.resp2 <= cap + 0.05), 'Category 2 means never pass the worst real month (rule R21 ceiling ' + cap + ' min, January 2026); worst day in the short-of-beds run: ' + Math.max.apply(null, ev.filter(e => e.t === 'amb').map(e => e.resp2)) + ' min');
  // 2c. escalation beds: a hospital can run over 100%, up to the ceiling, at a price
  const wards = ev.filter(e => e.t === 'ward'), hotDays = wards.filter(e => e.hot > 0), top = wards.reduce((a, e) => Math.max(a, e.g[1] ? e.g[0] / e.g[1] : 0), 0), ceil = 1 + D.n('escalation_max_share');
  ok(hotDays.length > 0 && top > 1 && top <= ceil + 0.011, 'running hot: with a fifth fewer beds, hospitals ran over 100% on ' + hotDays.length.toLocaleString('en-GB') + ' hospital-days, never past ' + Math.round(ceil * 100) + '% (highest ' + (top * 100).toFixed(1) + '%)');
  ok(res.summary.lives.running_hot_deaths > par.summary.lives.running_hot_deaths && res.summary.firsts.running_hot && ev.some(e => e.t === 'death' && /running over 100%/.test(e.why || '')), 'with an outcome penalty: about ' + res.summary.hot.deaths_per_year + ' extra deaths a year among patients admitted on those days (NI today ' + par.summary.hot.deaths_per_year + '), counted in the lives grade');
  const hotPar = par.summary.hot; ok(hotPar.bed_days_per_year > 0, 'back-test: NI today uses ' + hotPar.bed_days_per_year.toLocaleString('en-GB') + ' escalation bed-days a year over the 10 years (real 2025/26: about 34,400 across seven hospitals, the Ulster 14,269)');
  // 3. small hospitals: the same beds spread over many small units give worse outcomes for complex cases
  const few = clone(D.par), many = clone(D.par); const keep = ['belfast_west', 'portadown', 'derry_londonderry', 'antrim'];
  hosp(few).forEach(h => { if (!keep.includes(h.site)) h.wards.icu = 0; }); const tot = hosp(D.par).reduce((a, h) => a + h.wards.icu, 0); hosp(few).forEach(h => { if (keep.includes(h.site)) h.wards.icu = tot / 4; });
  const vol = spec => { const v = []; C.simulate(spec, D, { days: 1, keep: e => { if (e.t === 'volume') v.push(e); return false; } }); return v.filter(x => x.icu > 0); };
  const vf = vol(few), vm = vol(many), risk = (v, s) => v.reduce((a, x) => a + x[s] * C.complexRisk(D, s, 70, x[s]), 0) / v.reduce((a, x) => a + x[s], 0);
  ok(risk(vm, 'trauma') > risk(vf, 'trauma') && risk(vm, 'stroke') > risk(vf, 'stroke'), 'volume effect at equal journey time: with ' + vm.length + ' intensive care hospitals trauma death risk is ' + (risk(vm, 'trauma') * 100).toFixed(1) + '% and stroke ' + (risk(vm, 'stroke') * 100).toFixed(1) + '%; with ' + vf.length + ' it is ' + (risk(vf, 'trauma') * 100).toFixed(1) + '% and ' + (risk(vf, 'stroke') * 100).toFixed(1) + '%');
  const rf = C.play(few, D, { keep: () => false }); ok(rf.summary.response.minutes_to_treatment.stroke > par.summary.response.minutes_to_treatment.stroke, 'the trade-off: fewer, bigger units mean longer journeys (stroke ' + par.summary.response.minutes_to_treatment.stroke + ' -> ' + rf.summary.response.minutes_to_treatment.stroke + ' minutes)');
  // 4. the page: plan, move, budget, play, replay
  let pw = null; try { pw = require('playwright'); } catch (e) { console.log('SKIP  browser checks (Playwright not installed)'); }
  if (pw) {
    const browser = await pw.chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = [];
    page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_/.test(m.text())) errors.push(m.text()); });
    await page.goto('file://' + path.join(__dirname, '../index.html')); await page.click('#btnToday');
    ok(/Build budget: £[\d,]+m of £[\d,]+m/.test(await page.textContent('#budget')), 'page shows the build budget: ' + await page.textContent('#budget'));
    await page.click('rect[data-site="antrim"]'); const inc = await page.textContent('#includes'); ok(/A&E \(\d+ spaces\).*general beds.*intensive care/.test(inc), 'it is obvious what a hospital includes: "' + inc.trim().slice(0, 110) + '"');
    await page.fill('#panel .row:nth-of-type(3) input', '9000'); await page.keyboard.press('Tab'); ok(/over the budget/.test(await page.textContent('#msg')), 'spending past the budget is refused on the page');
    await page.click('text=Move to another site'); await page.click('rect[data-site="ballymena"]');
    const moved = await page.evaluate(() => [!!window.catchmentState.hospitals.ballymena, !!window.catchmentState.hospitals.antrim]); ok(moved[0] && !moved[1], 'a placed hospital can be moved to another allowed site before play');
    await page.click('#btnClear'); await page.evaluate(spec => window.CatchmentV1UI.load(spec), tight);
    await page.click('#btnPlay'); await page.waitForSelector('#banner:not([hidden])', { timeout: 60000 });
    const banner = await page.textContent('#banner'); ok(/A&E first overflowed on \d+ \w+, year \d+ at [A-Z]/.test(banner) && banner.length > 90, 'the replay stops at the first A&E overflow and says where, when and why: "' + banner.replace('Carry on', '').trim() + '"');
    fs.mkdirSync(path.join(__dirname, '../out'), { recursive: true }); await page.screenshot({ path: path.join(__dirname, '../out/layer1-overflow.png') });
    const seen = await page.evaluate(() => ({ hot: document.querySelectorAll('.site.hot').length, vans: document.querySelectorAll('.van').length, status: document.getElementById('status').textContent }));
    ok(seen.hot > 0 && seen.vans > 0 && /ambulances queuing outside A&E/.test(seen.status) && /running hot/.test(seen.status), 'the replay shows ' + seen.vans + ' ambulances queuing outside A&Es and ' + seen.hot + ' hospitals in the running-hot state');
    await page.locator('rect.site.hot:not([data-site^="belfast"])').first().dispatchEvent('pointerdown'); ok(/Running hot: \d+ patients in escalation beds/.test(await page.textContent('#panel')) && /Ambulances outside/.test(await page.textContent('#panel')), 'tapping a hot hospital explains it: "' + ((await page.textContent('#hotLine')) || '').trim() + '"');
    await page.click('#bannerOk'); await page.selectOption('#speed', '600'); await page.waitForSelector('#grade_lives', { timeout: 120000 });
    ok(/Running hot: hospitals ran over 100%/.test(await page.textContent('#hotReport')) && /held outside A&E/.test(await page.textContent('#ambReport')), 'the report has lines for ambulances and running hot: "' + (await page.textContent('#hotReport')).trim() + '"');
    ok((await page.textContent('#firstOverflow')).includes('A&E first overflowed on'), 'the report repeats it, with four grades: ' + (await page.$$eval('.grade', els => els.map(e => e.textContent).join(' '))));
    await page.screenshot({ path: path.join(__dirname, '../out/layer1-report.png') });
    await page.setViewportSize({ width: 390, height: 844 }); await page.screenshot({ path: path.join(__dirname, '../out/layer1-phone.png') });
    ok(errors.length === 0, 'no errors in the browser console' + (errors.length ? ': ' + errors.join(' | ') : '')); await browser.close();
  }
  console.log(fails ? '\nLayer 1 check FAILED' : '\nLayer 1 check passed'); process.exit(fails ? 1 : 0);
})();

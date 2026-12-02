// Layer 6 check: events and the report card.
// Events: real shocks at the bank's rates and sizes, the same for a design and NI today, each visible in the log.
// Report card: four grades and a rank, a "well done... however" line from the run's best and worst measures (30 to 40 templates),
// and a legacy line on the system left in year 10. The replay slows and flashes at key moments.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine'), D = C.loadDataFromDisk();
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const clone = o => JSON.parse(JSON.stringify(o)), n = v => Math.round(v).toLocaleString('en-GB'), pct = v => (v * 100).toFixed(1) + '%';
const evs = (spec, days) => C.simulate(spec, D, { days: days || 3650, keep: e => e.t === 'event' }).events.filter(e => e.t === 'event');
(async () => {
  // 1. events come at the bank's rates (30 seeds x 10 years), every one logged with what it does
  const count = {}, SEEDS = 30; for (let s = 1; s <= SEEDS; s++) evs(Object.assign(clone(D.par), { seed: s })).forEach(e => { count[e.name] = (count[e.name] || 0) + 1; });
  const yrs = SEEDS * 10, rate = k => (count[k] || 0) / yrs;
  ok(Math.abs(rate('flu') - D.n('ev_flu_per_year')) < 0.08 && Math.abs(rate('strike') - D.n('ev_strike_days_per_year')) < 0.3 && Math.abs(rate('budget') - D.n('ev_budget_per_year')) < 0.1 && Math.abs(rate('storm') - D.n('ev_storm_per_year')) < 0.08 && rate('cyber') < 0.1,
    'events come at the bank\'s rates over ' + yrs + ' simulated years: severe flu winters ' + rate('flu').toFixed(2) + ' a year (bank ' + D.n('ev_flu_per_year') + '), strike days ' + rate('strike').toFixed(2) + ' (' + D.n('ev_strike_days_per_year') + '), cyber attacks ' + rate('cyber').toFixed(3) + ' (' + D.n('ev_cyber_per_year') + '), storms ' + rate('storm').toFixed(2) + ' (' + D.n('ev_storm_per_year') + '), in-year cost pressures ' + rate('budget').toFixed(2) + ' (' + D.n('ev_budget_per_year') + '), norovirus ward closures ' + rate('norovirus').toFixed(1));
  const one = evs(D.par); ok(one.length > 0 && one.every(e => e.label && e.text && e.until >= e.d), 'each event is a log line with what it does, e.g. "' + one.find(e => e.name === 'strike').label + ': ' + one.find(e => e.name === 'strike').text + '"');
  // the same events for a design and NI today, so grades compare like with like
  const design = clone(D.par); design.nodes.forEach(h => { if (h.type === 'hospital' && h.wards.general) h.wards.general = Math.round(h.wards.general * 0.9); });
  const ea = evs(D.par), eb = evs(design), key = l => l.filter(e => e.name !== 'norovirus').map(e => e.d + e.name).join(), nn = l => l.filter(e => e.name === 'norovirus').length, bedsOf = sp => sp.nodes.reduce((t, h) => t + (h.type === 'hospital' ? h.wards.general : 0), 0);
  ok(key(ea) === key(eb) && key(ea).length > 0, 'a design and NI today face exactly the same events (their own random stream, from the run\'s seed): ' + ea.filter(e => e.name !== 'norovirus').length + ' events over ten years');
  ok(Math.abs(nn(eb) / nn(ea) - bedsOf(design) / bedsOf(D.par)) < 0.05, 'norovirus outbreaks scale with the beds: ' + nn(ea) + ' ward closures over ten years in NI today, ' + nn(eb) + ' with a tenth fewer general beds');
  const off = clone(D.par); off.events = 'off'; ok(evs(off).length === 0, 'and the checks can switch them off');
  // 2. each event has its effect
  const daily = (spec, days, f) => { const out = []; C.simulate(spec, D, { days, keep: e => { f(e, out); return false; } }); return out; };
  const findSeed = type => { for (let s = 1; s < 60; s++) { const e = evs(Object.assign(clone(D.par), { seed: s })).find(x => x.name === type && x.d < 3000); if (e) return { seed: s, e }; } return null; };
  const flu = findSeed('flu'), F = (spec, days) => daily(spec, days, (e, o) => { if (e.t === 'grp' && (e.s === 'icu')) o[e.d] = (o[e.d] || 0) + e.n; });
  const sum = (o, a, b) => { let t = 0; for (let d = a; d <= b; d++) t += o[d] || 0; return t; };
  const adm = (spec, days) => daily(spec, days, (e, o) => { if (e.t === 'grp' && e.s === 'admit') o[e.d] = (o[e.d] || 0) + e.n; }); // weekly lines, dated on the week's last day
  const fOn = adm(Object.assign(clone(D.par), { seed: flu.seed }), flu.e.until + 8), fOff = adm(Object.assign(clone(D.par), { seed: flu.seed, events: 'off' }), flu.e.until + 8), w0 = flu.e.d + 7, w1 = flu.e.until;
  ok(sum(fOn, w0, w1) > sum(fOff, w0, w1) * 1.02, 'a severe flu winter brings more emergency admissions: ' + n(sum(fOn, w0, w1)) + ' in its peak weeks against ' + n(sum(fOff, w0, w1)) + ' without it (seed ' + flu.seed + ', from day ' + flu.e.d + '; bank: +' + pct(D.n('ev_flu_admission_rise')) + ')');
  const st = findSeed('strike'), ops = (spec, days) => daily(spec, days, (e, o) => { if (e.t === 'list') o[e.d] = e.stays_done + e.day_cases_done; });
  const sOn = ops(Object.assign(clone(D.par), { seed: st.seed }), st.e.d + 1), sOff = ops(Object.assign(clone(D.par), { seed: st.seed, events: 'off' }), st.e.d + 1);
  ok(sOn[st.e.d] < sOff[st.e.d] * 0.75, 'a strike day cancels planned work: ' + sOn[st.e.d] + ' operations that day against ' + sOff[st.e.d] + ' without it (bank: half cancelled)');
  const no = findSeed('norovirus'), cl = daily(Object.assign(clone(D.par), { seed: no.seed }), no.e.d + 2, (e, o) => { if (e.t === 'ward' && e.at === no.e.at) o[e.d] = e.closed; });
  ok(cl[no.e.d] >= D.n('ev_noro_ward_beds') && !cl[no.e.d - 1], 'norovirus closes a ward to new patients: ' + no.e.at + ' has ' + (cl[no.e.d] || 0) + ' beds closed on the day, none the day before (its patients stay until they go home)');
  const cy = findSeed('cyber'); if (cy) { const cOn = ops(Object.assign(clone(D.par), { seed: cy.seed }), cy.e.d + 30), cOff = ops(Object.assign(clone(D.par), { seed: cy.seed, events: 'off' }), cy.e.d + 30);
    ok(sum(cOn, cy.e.d, cy.e.d + 27) < sum(cOff, cy.e.d, cy.e.d + 27) * 0.7, 'a cyber attack halves planned work for months: ' + n(sum(cOn, cy.e.d, cy.e.d + 27)) + ' operations in its first four weeks against ' + n(sum(cOff, cy.e.d, cy.e.d + 27))); }
  const bu = findSeed('budget'), bSpec = Object.assign(clone(D.par), { seed: bu.seed }), bev = evs(bSpec).find(e => e.name === 'budget');
  ok(bev.escalation_money_cut_m > 0, 'in-year cost pressures take £' + bev.escalation_money_cut_m + 'm from the money left for escalation beds that year (' + pct(D.n('ev_budget_unfunded_share')) + ' of the running budget)');
  // 3. the report card
  const T = D.templates, nT = T.light.length + T.serious.length + T.none_better.length + T.none_worse.length;
  ok(nT >= 30 && nT <= 40, 'a bank of ' + nT + ' report-card templates (' + T.light.length + ' light, ' + T.serious.length + ' serious for when deaths are the worst measure)');
  ok(T.light.concat(T.none_better, T.none_worse).every(t => !/death|died|dying|kill|fatal/i.test(t)), 'no light template mentions deaths: deaths only ever appear in the serious register');
  const cut = clone(D.par); cut.social_care = { care_home_places: Math.round(D.par.social_care.care_home_places / 2), home_care_packages: Math.round(D.par.social_care.home_care_packages / 2) };
  const hub = clone(D.par); hub.nodes.push({ type: 'hospital', site: 'ballymena', wards: { ed: 0, general: 0, icu: 0, maternity: 0, surgical: 60, theatres: 8 } }); hub.staff = { agency: true, funded: Object.assign({}, C.staffPlan(hub, D).need) };
  const rc = C.play(cut, D, { keep: () => false }), rh = C.play(hub, D, { keep: () => false }), rp = C.play(D.par, D, { keep: () => false });
  ok(rc.card && /However|But|though|another|less good/.test(rc.card.line) && rc.card.best.ratio < 1 && rc.card.worst.ratio > 1, 'a "well done... however" line from the run\'s best and worst measures: "' + rc.card.line + '"');
  ok(rh.card.worst.key !== 'lives' || rh.card.kind === 'serious', 'when deaths are the worst measure the line is serious: "' + rh.card.line + '"');
  ok(rp.card.kind === 'same', 'NI today against itself gets its own line: "' + rp.card.line + '"');
  ok(/^Legacy: /.test(rc.card.legacy) && rc.card.legacy_rating !== rp.card.legacy_rating && /year 10/.test(rc.card.legacy), 'a legacy line rates the system left in year 10: halving social care: "' + rc.card.legacy + '" (NI today: ' + rp.card.legacy_rating + ')');
  ok(Object.keys(rc.score.grades).length === 4 && rc.score.rank, 'four grades and a rank: ' + Object.keys(rc.score.grades).map(k => k + ' ' + rc.score.grades[k].grade).join(', ') + ' -> "' + rc.score.rank + '"');
  // 4. the page: a full 10-year run ends in the report card; the replay flashes and slows at key moments
  let pw = null; try { pw = require('playwright'); } catch (e) { console.log('SKIP  browser checks (Playwright not installed)'); }
  if (pw) {
    const browser = await pw.chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = [];
    page.on('pageerror', e => errors.push(String(e))); page.on('console', msg => { if (msg.type() === 'error' && !/fonts|ERR_/.test(msg.text())) errors.push(msg.text()); });
    await page.goto('file://' + path.join(__dirname, '../index.html')); await page.click('#btnToday'); await page.evaluate(spec => window.CatchmentV1UI.load(spec), cut);
    await page.click('#btnPlay'); await page.waitForSelector('#banner:not([hidden])', { timeout: 120000 }); await page.click('#bannerOk');
    await page.waitForSelector('#flash:not([hidden])', { timeout: 120000 }); const fl = await page.textContent('#flash');
    ok(fl.length > 20, 'the replay flashes and slows at a key moment: "' + fl.trim() + '"');
    fs.mkdirSync(path.join(__dirname, '../out'), { recursive: true }); await page.screenshot({ path: path.join(__dirname, '../out/layer6-flash.png') });
    await page.selectOption('#speed', '600'); await page.waitForSelector('#cardLine', { timeout: 400000 });
    const line = await page.textContent('#cardLine'), leg = await page.textContent('#legacyLine'), grades = await page.$$eval('.grade', els => els.map(e => e.textContent));
    ok(grades.length === 4 && line.length > 30 && /Legacy:/.test(leg), 'a full 10-year run ends in the report card: grades ' + grades.join(' ') + '; "' + line.trim() + '"; "' + leg.trim().slice(0, 120) + '..."');
    await page.screenshot({ path: path.join(__dirname, '../out/layer6-report.png') });
    await page.setViewportSize({ width: 390, height: 844 }); await page.screenshot({ path: path.join(__dirname, '../out/layer6-phone.png') });
    ok(errors.length === 0, 'no errors in the browser console' + (errors.length ? ': ' + errors.join(' | ') : '')); await browser.close();
  }
  console.log(fails ? '\nLayer 6 check FAILED' : '\nLayer 6 check passed'); process.exit(fails ? 1 : 0);
})();

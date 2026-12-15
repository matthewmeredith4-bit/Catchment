// Layer 3 check: social care. Cutting social care backs up wards, then A&E.
// Engine checks first (headless), then the same thing through the page in a headless browser.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine'), D = C.loadDataFromDisk();
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const clone = o => JSON.parse(JSON.stringify(o)), n = v => Math.round(v).toLocaleString('en-GB'), pct = v => (v * 100).toFixed(1) + '%';
// NI-wide daily series from the log: beds held by patients waiting for care, general-bed fill, patients waiting in A&E for a bed, 12-hour waits
function run(spec, days) {
  const t = []; const res = C.simulate(spec, D, { days, keep: e => { if (e.t === 'ward') { const x = t[e.d] || (t[e.d] = { held: 0, occ: 0, beds: 0, board: 0, long: 0, load: 0, over: 0 });
    x.held += e.g[2]; x.occ += e.g[0]; x.beds += e.g[1]; x.board += e.ed[2]; x.long += e.long; x.load += e.ed[0]; x.over += e.ed[3]; } return false; } });
  return { t, s: res.summary };
}
(async () => {
  const today = C.careToday(D), R0 = C.runningPlan(D.par, D);
  // 1. the running budget and NI today
  ok(C.validate(D.par, D).length === 0 && R0.cost <= R0.budget, 'one running budget pays for staff and social care: NI today uses ' + n(R0.cost) + 'm of £' + n(R0.budget) + 'm a year (staff £' + n(R0.staff) + 'm, social care £' + n(R0.care) + 'm)');
  const big = clone(D.par); big.social_care = { care_home_places: today.care_home_places * 2, home_care_packages: today.home_care_packages * 2 };
  ok(C.validate(big, D).some(e => /running budget/.test(e)), 'doubling social care is refused: "' + C.validate(big, D).find(e => /running budget/.test(e)) + '"');
  const par = run(D.par, 365 * 2), y1 = par.s.care.delayed_by_year[0], lo = +D.figures.bt_delayed_discharge_bed_days_tol_low.value / 365, hi = +D.figures.bt_delayed_discharge_bed_days_tol_high.value / 365;
  ok(y1 >= lo && y1 <= hi, 'back-test: NI today holds ' + n(y1) + ' beds a day with patients waiting for care in year 1 (real 470; acceptable ' + n(lo) + ' to ' + n(hi) + ')');
  // 2. the evidence: more care shortens delays only modestly, inside rules R15 and R24
  const e15 = (C.careMultiplier(D, 1.1, 1) - 1) / D.n('delay_share_care_home') * 100, e24 = (C.careMultiplier(D, 1, 1.1) - 1) / D.n('delay_share_home_care') * 100, R15 = D.rules.R15, R24 = D.rules.R24;
  ok(e15 >= +R15.min_effect && e15 <= +R15.max_effect && e24 >= +R24.min_effect && e24 <= +R24.max_effect, '10% more care home places cuts care-home delays by ' + (-e15).toFixed(1) + '% (rule R15: ' + -R15.max_effect + ' to ' + -R15.min_effect + '%); 10% more home care cuts home-care delays by ' + (-e24).toFixed(1) + '% (R24: 0 to ' + -R24.min_effect + '%)');
  // 3. the cut: half the care home places and half the home care packages, everything else as NI today
  const cut = clone(D.par); cut.name = 'NI today with social care halved'; cut.social_care = { care_home_places: Math.round(today.care_home_places / 2), home_care_packages: Math.round(today.home_care_packages / 2) };
  ok(C.validate(cut, D).length === 0, 'halving social care fits the running budget and saves £' + n(R0.care - C.runningPlan(cut, D).care) + 'm a year');
  const c = run(cut, 365 * 2);
  const heldUp = c.s.care.delayed_beds - par.s.care.delayed_beds;
  ok(heldUp > 100, 'wards back up: ' + n(c.s.care.delayed_beds) + ' beds a day held by patients waiting for care, against ' + n(par.s.care.delayed_beds) + ' in NI today (+' + n(heldUp) + ')');
  const fill = r => r.t.reduce((a, x) => a + x.occ, 0) / r.t.reduce((a, x) => a + x.beds, 0);
  ok(fill(c) > fill(par), 'general beds are fuller: ' + pct(fill(c)) + ' against ' + pct(fill(par)));
  const long = r => r.t.reduce((a, x) => a + x.long, 0) / r.t.reduce((a, x) => a + x.load, 0);
  ok(long(c) > long(par) + 0.01 && c.s.waits.overflow_days > par.s.waits.overflow_days, 'then A&E: ' + pct(long(c)) + ' of A&E patients wait over 12 hours (NI today ' + pct(long(par)) + '), and A&E overflows on ' + n(c.s.waits.overflow_days) + ' hospital-days (NI today ' + n(par.s.waits.overflow_days) + ')');
  ok(c.s.response.crew_hours_lost_per_year > par.s.response.crew_hours_lost_per_year, 'and ambulances queue outside: ' + n(c.s.response.crew_hours_lost_per_year) + ' crew hours lost a year (NI today ' + n(par.s.response.crew_hours_lost_per_year) + ')');
  // the order: the cut starts on day 1 (the weeks before run at today's levels), so the log shows the chain building.
  // Day-to-day A&E waits are noisy (two runs part ways after day 1), so compare weekly means over five paired seeds.
  // Two routes lead from a social care cut to A&E. The back-door chain (patients cannot leave, wards fill, A&E backs up) is
  // tested alone, with the front-door route switched off; then the front-door route (people without care come to A&E
  // more, and are admitted more) is shown on top of it.
  const S = 10, WEEKS = 12, weekly = () => { const dh = new Array(WEEKS).fill(0), dl = new Array(WEEKS).fill(0);
    for (let seed = 1; seed <= S; seed++) { const p = Object.assign(clone(D.par), { seed }), q = Object.assign(clone(cut), { seed }), a = run(p, WEEKS * 7), b = run(q, WEEKS * 7);
      for (let w = 0; w < WEEKS; w++) for (let d = w * 7; d < w * 7 + 7; d++) { dh[w] += (b.t[d].held - a.t[d].held) / 7 / S; dl[w] += (b.t[d].long / b.t[d].load - a.t[d].long / a.t[d].load) / 7 / S; } }
    return { dh, dl }; };
  const front = { v1_unmet_ae_rise: '0', v1_unmet_admission_rr: '1' }, kept = {}; Object.keys(front).forEach(id => { kept[id] = D.figures[id].value; D.figures[id].value = front[id]; });
  const back = weekly(); Object.keys(kept).forEach(id => { D.figures[id].value = kept[id]; }); const both = weekly();
  // (An earlier version asked for wards to cross a threshold weeks before A&E. With hospitals at or over 100%, A&E waits react
  // within days to the first blocked beds, so the test is now the chain itself: A&E rises in step with the blocked beds,
  // and only because of them.)
  const corr = (x, y) => { const mx = x.reduce((a, b) => a + b, 0) / x.length, my = y.reduce((a, b) => a + b, 0) / y.length; let sxy = 0, sx = 0, sy = 0; x.forEach((v, i) => { sxy += (v - mx) * (y[i] - my); sx += (v - mx) ** 2; sy += (y[i] - my) ** 2; }); return sxy / Math.sqrt(sx * sy); };
  const lateH = back.dh.slice(8).reduce((a, b) => a + b, 0) / 4, lateL = back.dl.slice(8).reduce((a, b) => a + b, 0) / 4, rr = corr(back.dh, back.dl);
  ok(back.dh[0] > 0 && lateH > back.dh[0] * 2 && lateL > back.dl[0] * 1.5 && rr > 0.7, 'the back-door chain alone (weekly means of ' + S + ' paired runs): wards back up week by week (' + Math.round(back.dh[0]) + ' extra beds held in week 1, ' + Math.round(lateH) + ' by weeks 9 to 12) and A&E long waits rise in step (+' + (back.dl[0] * 100).toFixed(1) + ' points, then +' + (lateL * 100).toFixed(1) + '; correlation ' + rr.toFixed(2) + ')'
    + ' [extra beds held by week: ' + back.dh.map(v => Math.round(v)).join(' ') + '; extra 12-hour waits, points: ' + back.dl.map(v => (v * 100).toFixed(1)).join(' ') + ']');
  // ...and only through the wards: with bed-blocking switched off (nobody waits in a bed for care) the same cut leaves A&E alone
  const off = Object.assign({ v1_care_delay_share: '0' }, front), kept2 = {}; Object.keys(off).forEach(id => { kept2[id] = D.figures[id].value; D.figures[id].value = off[id]; });
  const none = weekly(); Object.keys(kept2).forEach(id => { D.figures[id].value = kept2[id]; }); const noneL = none.dl.reduce((a, b) => a + b, 0) / WEEKS, backL = back.dl.reduce((a, b) => a + b, 0) / WEEKS;
  ok(Math.abs(noneL) < 0.005 && backL > 0.02, 'wards first, then A&E: with bed-blocking switched off, the same cut moves A&E long waits by ' + (noneL * 100).toFixed(2) + ' points over 12 weeks; with it on, by +' + (backL * 100).toFixed(1));
  // (An earlier version asked A&E to feel the cut sooner with the front door open, over the first three weeks. The extra visits
  // are about 130 a day across NI, under 1% of visits, so in three weeks they are lost in the noise; over 12 weeks they show.)
  const mean12 = w => w.dl.reduce((a, b) => a + b, 0) / WEEKS;
  ok(mean12(both) > mean12(back), 'the front door adds to it: with people without care coming to A&E more as well, A&E long waits are ' + (mean12(both) * 100).toFixed(1) + ' points higher over the first 12 weeks, against ' + (mean12(back) * 100).toFixed(1) + ' from the back-door chain alone');
  ok(c.s.care.without_care_home_place > par.s.care.without_care_home_place && c.s.care.without_home_care > par.s.care.without_home_care, 'and people go without: ' + n(c.s.care.without_care_home_place) + ' needing a care home place and ' + n(c.s.care.without_home_care) + ' needing home care a year (NI today ' + n(par.s.care.without_care_home_place) + ' and ' + n(par.s.care.without_home_care) + ', as need grows with age)');
  // 3b. what going without care does: extra A&E visits and admissions flow back into A&E, extra deaths count in the lives grade,
  // and halving social care is no longer a net win on the four grades
  const pp = C.play(D.par, D, { keep: () => false }), pc = C.play(cut, D, { keep: () => false }), kc = pc.summary.care, kp = pp.summary.care;
  ok(kc.extra_ae_visits_per_year > kp.extra_ae_visits_per_year * 2 && kc.extra_admissions_per_year > kp.extra_admissions_per_year * 2 && pc.summary.totals.arrivals_minor > pp.summary.totals.arrivals_minor, 'unmet care flows back into A&E: about ' + n(kc.extra_ae_visits_per_year) + ' extra A&E visits and ' + n(kc.extra_admissions_per_year) + ' extra emergency admissions a year (NI today ' + n(kp.extra_ae_visits_per_year) + ' and ' + n(kp.extra_admissions_per_year) + ')');
  ok(kc.extra_deaths_per_year > kp.extra_deaths_per_year && pc.summary.lives.unmet_care_deaths > 0 && pc.score.grades.lives.ratio > 1, 'and costs lives, counted in the lives grade: about ' + n(kc.extra_deaths_per_year) + ' deaths a year among people without care (NI today ' + n(kp.extra_deaths_per_year) + '); lives grade ' + pc.score.grades.lives.grade);
  ok(pc.score.points < pp.score.points && pc.score.grades.cost.ratio < 1, 'halving social care is not a net win: it saves money (cost ' + pc.score.grades.cost.grade + ') but grades lives ' + pc.score.grades.lives.grade + ', waits ' + pc.score.grades.waits.grade + ', fairness ' + pc.score.grades.fairness.grade + ': "' + pc.score.rank + '", ' + pc.score.points.toFixed(2) + ' grade points against ' + pp.score.points.toFixed(2) + ' for NI today');
  // the sensitivity setting (Sources and method sheet): UK findings, the cautious middle, the US study. NI today is re-run the same way.
  const sens = v => { const a = Object.assign(clone(cut), { sensitivity: { unmet_care: v } }); return C.play(a, D, { keep: () => false }); }, uk = sens('uk'), us = sens('us');
  const dd = r => r.summary.care.extra_deaths_per_year, aa = r => r.summary.care.extra_admissions_per_year, vv = r => r.summary.care.extra_ae_visits_per_year;
  ok(dd(uk) === 0 && aa(uk) === 0 && vv(uk) > 10000 && dd(uk) < dd(pc) && dd(pc) < dd(us) && aa(pc) < aa(us), 'A&E visits are the main channel (' + n(vv(pc)) + ' extra a year, in every setting); deaths and admissions depend on the setting: UK ' + n(dd(uk)) + ' and ' + n(aa(uk)) + ', middle ' + n(dd(pc)) + ' and ' + n(aa(pc)) + ', US ' + n(dd(us)) + ' and ' + n(aa(us)) + ' a year');
  const mid = D.n('unmet_mortality_or'); ok(mid >= 1.1 && mid <= 1.15 && D.n('unmet_admission_rr') >= 1.1 && D.n('unmet_admission_rr') <= 1.15 && D.figures.v1_unmet_mortality_or.grade === 'D' && /speculative/.test(D.figures.v1_unmet_mortality_or.notes), 'the middle setting is cautious: odds of death x' + mid + ', admissions x' + D.n('unmet_admission_rr') + ', both grade D and tagged speculative in the bank');
  ok(uk.score.points < 2 && us.score.points < 2 && pc.score.points < 2, 'halving social care loses in every setting. At the UK end (only the extra A&E visits) the cut still scores ' + uk.score.points.toFixed(2) + ' grade points against 2.00 for NI today (lives ' + uk.score.grades.lives.grade + ', waits ' + uk.score.grades.waits.grade + ', cost ' + uk.score.grades.cost.grade + ')');
  // fairness: measured on NI's deprivation index; people going without care are spread by age and deprivation (an assumption),
  // so halving social care cannot make the system look fairer
  const fp = pp.summary.fairness, fc = pc.summary.fairness, depZ = C.simulate(D.par, D, { days: 1, keep: () => false }).sim.zones.filter(z => z.dep >= 0.5).map(z => z.name);
  ok(fc.gap > fp.gap && fc.deaths_gap > fp.deaths_gap && pc.score.grades.fairness.ratio > 1, 'halving social care makes fairness worse, not better: the gap between NI\'s most deprived areas and the average goes from ' + fp.gap + ' to ' + fc.gap + ' (deaths x' + fp.deaths_gap + ' to x' + fc.deaths_gap + ', A&E long waits x' + fp.long_wait_gap + ' to x' + fc.long_wait_gap + '); fairness grade ' + pc.score.grades.fairness.grade);
  ok(depZ.length >= 4, 'fairness uses NI\'s deprivation index (NIMDM 2017): the most deprived zones include ' + depZ.join(', ') + '. Emergency demand there is higher (NI: +' + D.n('ni_hi_emergency_admissions_deprived_gap_pct') + '% emergency admissions, +' + D.n('ni_hi_emergency_care_deprived_gap_pct') + '% emergency care in the most deprived fifth)');
  const g74 = D.n('ni_hi_preventable_deaths_deprived_gap_pct'); ok(typeof fp.preventable_gap_reproduced === 'number', 'reported honestly: age-standardised, the most deprived areas have x' + fp.deaths_gap + ' the deaths the game counts in NI today, against x' + (1 + g74 / 100).toFixed(2) + ' for real preventable deaths: the model reproduces ' + Math.round(fp.preventable_gap_reproduced * 100) + '% of that gap (most preventable deaths are not the hospital deaths the game counts)');
  // the burden of going without care lands on the most deprived areas (spread by age and deprivation, an assumption); it moves the
  // overall deaths gap only a little because those deaths are a small part of all the deaths the game counts
  const sm = C.simulate(cut, D, { keep: () => false }), uz = (sm.summary.totals && sm.sim.stats.deaths_unmet_care) ? sm.sim.stats.deaths_unmet_care.byZone : {}, Zs = sm.sim.zones;
  const old65 = z => z.byYear[0][3] + z.byYear[0][4] + z.byYear[0][5], wDep = Zs.reduce((a, z) => a + z.dep * old65(z), 0), uDep = Zs.reduce((a, z, zi) => a + (uz[zi] || 0) * z.dep, 0) / wDep, uNi = Zs.reduce((a, z, zi) => a + (uz[zi] || 0), 0) / Zs.reduce((a, z) => a + old65(z), 0);
  const udr = D.n('unmet_need_deprived_ratio'), rest = (1 - 0.2 * udr) / 0.8, fac = z => z.dep * udr + (1 - z.dep) * rest;
  const expect = (Zs.reduce((a, z) => a + z.dep * old65(z) * fac(z), 0) / wDep) / (Zs.reduce((a, z) => a + old65(z) * fac(z), 0) / Zs.reduce((a, z) => a + old65(z), 0));
  ok(uDep / uNi > 1.05 && Math.abs(uDep / uNi / expect - 1) < 0.05, 'people going without care, and the deaths that follow, fall more on the most deprived areas: ' + (uDep * 1e5 / sm.sim.years).toFixed(0) + ' such deaths a year per 100,000 people aged 65 and over there, against ' + (uNi * 1e5 / sm.sim.years).toFixed(0) + ' for NI, x' + (uDep / uNi).toFixed(2) + ' (the assumption, x' + udr + ' in the most deprived fifth, gives x' + expect.toFixed(2) + ' for these zones, which mix deprived and other neighbourhoods)');
  // 4. the other way: more social care frees beds, modestly
  const more = clone(D.par); more.social_care = { care_home_places: Math.round(today.care_home_places * 1.1), home_care_packages: Math.round(today.home_care_packages * 1.1) }; more.staff = { funded: C.staffPlan(D.par, D).funded };
  const m = run(more, 365 * 2), freed = par.s.care.delayed_beds - m.s.care.delayed_beds;
  ok(freed > 0 && freed < 80, '10% more of both frees ' + n(freed) + ' beds a day (the evidence: about 15 from care homes, a little from home care)');
  // 5. the replay explains it
  const ev = C.simulate(cut, D, { days: 365, keep: e => e.t === 'overflow' && e.ward === 'ed' && e.why === 'beds' && e.beds_waiting_for_care > 0 }).events.find(e => e.t === 'overflow');
  ok(!!ev && /waiting for a care home place or home care/.test(C.whyText(ev)), 'the log says why: "' + (ev ? C.whyText(ev) : '') + '"');
  // 6. the page
  let pw = null; try { pw = require('playwright'); } catch (e) { console.log('SKIP  browser checks (Playwright not installed)'); }
  if (pw) {
    const browser = await pw.chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = [];
    page.on('pageerror', e => errors.push(String(e))); page.on('console', msg => { if (msg.type() === 'error' && !/fonts|ERR_/.test(msg.text())) errors.push(msg.text()); });
    await page.goto('file://' + path.join(__dirname, '../index.html') + '#design'); await page.click('#btnToday');
    const before = await page.textContent('#wages');
    await page.click('#trayTools [data-tab=care]');
    const inputs = await page.$$('#panel .row input'); await inputs[0].fill(String(cut.social_care.care_home_places)); await inputs[0].press('Tab');
    const again = await page.$$('#panel .row input'); await again[1].fill(String(cut.social_care.home_care_packages)); await again[1].press('Tab');
    const after = await page.textContent('#wages'), eff = await page.textContent('#careEffect');
    ok(/Running budget/.test(before) && before !== after, 'the page shows the running budget, which falls when social care is cut: "' + before + '" -> "' + after + '"');
    ok(/would wait \d+% longer/.test(eff), 'the Social care tab says what the cut does: "' + eff.slice(eff.indexOf('At these')).trim() + '"');
    await page.click('#btnPlay'); await page.waitForSelector('#banner:not([hidden])', { timeout: 120000 }); await page.click('#bannerOk');
    await page.waitForFunction(() => window.catchmentState.day > 60, null, { timeout: 60000 });
    const status = await page.textContent('#status'); ok(/\d+ beds held by patients waiting for care/.test(status), 'the replay shows the beds held: "' + status.split(' · ').find(x => /waiting for care/.test(x)) + '"');
    fs.mkdirSync(path.join(__dirname, '../out'), { recursive: true }); await page.screenshot({ path: path.join(__dirname, '../out/layer3-replay.png') });
    await page.click('#btnSkip'); await page.waitForSelector('#reportMore', { timeout: 180000 }); await page.click('#reportMore > summary'); await page.waitForSelector('#careReport'); /* the lines below the grades are folded away: open the fold as a player would */
    ok(/went without the care they needed/.test(await page.textContent('#unmetReport')), 'unmet care has its own line on the report card: "' + (await page.textContent('#unmetReport')).trim().slice(0, 230) + '"');
    ok(/beds a day held by patients waiting for care/.test(await page.textContent('#careReport')), 'the report: "' + (await page.textContent('#careReport')).trim() + '"');
    await page.screenshot({ path: path.join(__dirname, '../out/layer3-report.png') });
    await page.setViewportSize({ width: 390, height: 844 }); await page.screenshot({ path: path.join(__dirname, '../out/layer3-phone.png') });
    ok(errors.length === 0, 'no errors in the browser console' + (errors.length ? ': ' + errors.join(' | ') : '')); await browser.close();
  }
  console.log(fails ? '\nLayer 3 check FAILED' : '\nLayer 3 check passed'); process.exit(fails ? 1 : 0);
})();

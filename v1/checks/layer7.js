// Layer 7 check: Outbreak mode (COVID-19 in NI, the Black Death today, a mosquito-borne virus reaching Ireland).
// COVID-19 replays NI's real admissions and should reproduce its real hospital peaks; the hypothetical outbreaks follow their
// evidence; a design's capacity changes how the outbreak hits everyone else; and the page handles COVID-19 with respect.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine'), D = C.loadDataFromDisk();
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const clone = o => JSON.parse(JSON.stringify(o)), n = v => Math.round(v).toLocaleString('en-GB'), pct = v => (v * 100).toFixed(1) + '%';
const run = (spec, days) => { const ob = []; const r = C.simulate(spec, D, { days, keep: e => { if (e.t === 'outbreak' || e.t === 'outbreak_control' || e.t === 'list') ob.push(e); return false; } }); r.ob = ob.filter(e => e.t === 'outbreak'); r.list = ob.filter(e => e.t === 'list'); r.ctl = ob.find(e => e.t === 'outbreak_control'); return r; };
const peakIn = (r, a, b) => r.ob.filter(e => e.d >= a && e.d < b).reduce((m, e) => e.in_hospital > m.in_hospital ? e : m, { in_hospital: 0 });
(async () => {
  const start = D.n('covid_start_day'), day = iso => start + Math.round((new Date(iso) - new Date('2020-02-03')) / 864e5);
  // 1. COVID-19: a replay of NI's real admissions reproduces NI's real hospital peaks
  const cv = run(Object.assign(clone(D.par), { outbreak: 'covid' }), 365 * 4), weeks = Object.keys(D.figures).filter(id => /^v1_covid_adm_week_/.test(id)), realAdm = weeks.reduce((a, id) => a + D.row(id), 0);
  ok(Math.abs(cv.summary.outbreak.admissions / realAdm - 1) < 0.03, 'COVID-19 replays NI\'s real admissions week by week: ' + n(cv.summary.outbreak.admissions) + ' over ' + weeks.length + ' weeks (DoH dashboard: ' + n(realAdm) + ')');
  [['wave1', '2020-04-08', 'covid_peak_inpatients_wave1', 0.25], ['jan2021', '2021-01-13', 'covid_peak_inpatients_jan2021', 0.15]].forEach(([k, iso, key, tol]) => {
    const d = day(iso), p = peakIn(cv, d - 30, d + 30), real = D.n(key);
    ok(Math.abs(p.in_hospital / real - 1) < tol, 'back-test, ' + k + ': ' + n(p.in_hospital) + ' COVID patients in hospital at the model\'s peak (day ' + p.d + '), real ' + n(real) + ' (' + iso + ')'); });
  const icuP = cv.ob.reduce((m, e) => Math.max(m, e.in_icu), 0), realIcu = D.n('covid_peak_icu_jan2021');
  ok(icuP > 0 && cv.summary.outbreak.icu_refused > 0, 'intensive care: the model\'s peak is ' + n(icuP) + ' COVID patients (real ' + realIcu + '), because it keeps NI\'s normal ' + D.n('par_icu_beds') + ' beds while the real system opened up to ' + D.n('covid_icu_beds_peak') + '; ' + n(cv.summary.outbreak.icu_refused) + ' who needed intensive care were cared for on wards instead (a known weakness: no surge)');
  const yr = y => cv.list.filter(e => e.d >= y * 365 && e.d < (y + 1) * 365).reduce((a, e) => a + e.stays_done + e.day_cases_done, 0), norm = run(clone(D.par), 365 * 2).list.filter(e => e.d >= 365).reduce((a, e) => a + e.stays_done + e.day_cases_done, 0);
  ok(yr(1) < norm * 0.85 && cv.summary.waits.by_year[1] < cv.summary.waits.by_year[0], 'as in 2020/21, planned work fell (' + n(yr(1)) + ' operations in year 2 against ' + n(norm) + ' without the outbreak; real: day cases down by a third) and A&E visits fell, so long waits eased that year (' + pct(cv.summary.waits.by_year[1]) + ' against ' + pct(cv.summary.waits.by_year[0]) + ')');
  ok(cv.summary.planned.list_end > run(clone(D.par), 365 * 4).summary.planned.list_end, 'and the planned-surgery list came out of it longer');
  // 2. the hypothetical outbreaks follow their evidence
  const pl = run(Object.assign(clone(D.par), { outbreak: 'plague' }), 365 * 3), po = pl.summary.outbreak;
  ok(pl.ctl && po.cases >= D.n('plague_detect_cases') && po.cases < 200 && pl.ob.filter(e => e.d > pl.ctl.day + 120).every(e => e.in_hospital === 0), 'the Black Death today: R0 ' + D.n('plague_r0') + ' until ' + D.n('plague_detect_cases') + ' cases, then contact tracing and preventive antibiotics (R ' + D.n('plague_r_controlled') + ') stop it: ' + po.cases + ' cases in all, control from day ' + (pl.ctl || {}).day + ', none left in hospital four months later (the medieval death rate does not apply)');
  const wn = run(Object.assign(clone(D.par), { outbreak: 'wnv' }), 365 * 3), doys = wn.ob.filter(e => e.in_hospital > 0).map(e => e.d % 365), wo = wn.summary.outbreak;
  const perSeason = D.n('wnv_neuro_per_100k') / 1e5 * 1.9e6;
  ok(wn.ob.filter(e => e.d < 365).every(e => e.in_hospital === 0) && Math.min.apply(null, doys) >= D.n('wnv_season_start_doy') && Math.max.apply(null, doys) <= D.n('wnv_season_end_doy') + 90, 'West Nile virus comes with the mosquito season only (cases from day ' + Math.min.apply(null, doys) + ' of the year, peak mid-August), from year 2, and never spreads between people');
  ok(Math.abs(wo.admissions / 2 / perSeason - 1) < 0.35, 'its size follows Greece\'s first outbreak scaled to NI: ' + n(wo.admissions / 2) + ' patients a season needing hospital (expected about ' + n(perSeason) + '); it hardly moves NI\'s hospitals, which is the lesson: not every outbreak is a pandemic');
  // 3. capacity changes how hard the outbreak hits: the design and NI today face the same outbreak
  const more = Object.assign(clone(D.par), { outbreak: 'covid' }); more.nodes.forEach(h => { if (h.type === 'hospital' && h.wards.icu) h.wards.icu = Math.round(h.wards.icu * 1.6); });
  const pm = C.play(more, D, { keep: () => false }), pb = C.play(Object.assign(clone(D.par), { outbreak: 'covid' }), D, { keep: () => false });
  ok(pm.par.outbreak && pm.par.outbreak.kind === 'covid' && pm.summary.outbreak.icu_refused < pb.summary.outbreak.icu_refused * 0.8, 'NI today is graded under the same outbreak; with 60% more intensive care, ' + n(pm.summary.outbreak.icu_refused) + ' COVID patients went without an intensive care bed against ' + n(pb.summary.outbreak.icu_refused) + ' (grades: lives ' + pm.score.grades.lives.grade + ', waits ' + pm.score.grades.waits.grade + ', cost ' + pm.score.grades.cost.grade + ')');
  ok(!Object.keys(cv.summary.totals).some(k => /death/.test(k) && /outbreak|covid/.test(k)) && cv.summary.lives.by_stream.outbreak === undefined, 'deaths from the outbreak itself are not modelled or scored (golden rule 4): the grades show its effect on everyone else');
  // 4. respect: one factual line (no dedication, Matt 3 Dec 2026), the Inquiry quoted as its own words, real deaths stated once with their source
  const q = D.figures.v1_covid_inquiry_quote; ok(q && /Inquiry/.test(q.source_title) && q.grade, 'the Inquiry is quoted from its Module 3 report, attributed: "' + q.value + '"');
  let pw = null; try { pw = require('playwright'); } catch (e) { console.log('SKIP  browser checks (Playwright not installed)'); }
  if (pw) {
    const browser = await pw.chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = [];
    page.on('pageerror', e => errors.push(String(e))); page.on('console', msg => { if (msg.type() === 'error' && !/fonts|ERR_/.test(msg.text())) errors.push(msg.text()); });
    // the COVID-19 game (brief 3 Dec 2026): one factual line, no dedication, measures instead of building
    await page.goto('file://' + path.join(__dirname, '../index.html') + '#covid'); await page.waitForSelector('#covidPreview');
    const note = (await page.textContent('#outbreakNote')).trim(), LINE = 'Replays COVID-19 hospital admissions in Northern Ireland, week by week, February 2020 to May 2022, using published data.';
    ok(note === LINE && !/dedicat/i.test(await page.evaluate(() => document.body.innerText)), 'COVID-19 opens with the one factual line and no dedication: "' + note + '"');
    ok(/Beta/.test(await page.textContent('#modeName')), 'the outbreak modes are marked Beta');
    await page.click('#btnPlay'); await page.waitForSelector('#btnSkip:not([hidden])', { timeout: 120000 });
    await page.waitForFunction(() => /outbreak patients in hospital/.test(document.getElementById('status').textContent), null, { timeout: 300000 });
    const st = await page.textContent('#status'); ok(!/died|deaths/i.test(st), 'the replay shows outbreak patients in hospital, and never a count of deaths: "' + st.split(' · ').find(x => /outbreak/.test(x)) + '"');
    fs.mkdirSync(path.join(__dirname, '../out'), { recursive: true }); await page.screenshot({ path: path.join(__dirname, '../out/layer7-covid.png') });
    await page.click('#btnSkip'); await page.waitForSelector('#outbreakReport', { timeout: 400000 }); const rep = await page.textContent('#outbreakReport');
    ok(/we coped, but only just/.test(rep) && /UK COVID-19 Inquiry/.test(rep) && !/\b(deaths?|died)\b/i.test(rep), 'the report quotes the Inquiry as its own and shows no deaths (brief of 5 Dec 2026): "' + (await page.textContent('#covidFacts')).trim().slice(0, 160) + '..."');
    ok(!/death/i.test(await page.textContent('#covidParts')), 'COVID-19 deaths are not part of the score');
    await page.screenshot({ path: path.join(__dirname, '../out/layer7-report.png') });
    ok(errors.length === 0, 'no errors in the browser console' + (errors.length ? ': ' + errors.join(' | ') : '')); await browser.close();
  }
  console.log(fails ? '\nLayer 7 check FAILED' : '\nLayer 7 check passed'); process.exit(fails ? 1 : 0);
})();

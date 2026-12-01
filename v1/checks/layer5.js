// Layer 5 check: mental health (real NI data) and Pharmacy First.
// Community crisis teams mean fewer people in crisis waiting in A&E; Pharmacy First takes a little minor illness off GPs.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine'), D = C.loadDataFromDisk();
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const clone = o => JSON.parse(JSON.stringify(o)), n = v => Math.round(v).toLocaleString('en-GB'), pct = v => (v * 100).toFixed(1) + '%';
const YEARS = 3, run = spec => { const r = C.simulate(spec, D, { days: 365 * YEARS, keep: e => e.t === 'mh' || e.t === 'first' || (e.t === 'overflow' && e.waiting_for_psychiatric_bed > 0) }); r.per = k => r.summary.totals[k] ? r.summary.totals[k] / YEARS : 0; return r; };
const teams = (f, only) => { const s = clone(D.par); s.nodes.forEach(x => { if (x.type === 'mh_team') x.teams = only ? (only(x) ? x.teams * f : 0) : x.teams * f; }); return s; };
(async () => {
  // 1. real NI data
  const par = run(D.par), M = par.summary.mental_health, real = D.n('mh_crisis_ed_year');
  ok(Math.abs(par.per('mh_crisis_visits') / real - 1) < 0.05, 'real NI demand: ' + n(par.per('mh_crisis_visits')) + ' mental health crisis visits to A&E a year (NI Self-harm Registry 2023/24: ' + n(real) + '), which already carries NI\'s ' + D.n('mh_prevalence_vs_england') + '% higher need than England');
  const minor = C.simulate(D.par, D, { days: 365, keep: () => false }).summary.totals; ok(Math.abs((minor.arrivals_minor + minor.arrivals_mh_crisis) / (846177 - 151673) - 1) < 0.2, 'they are taken out of the general A&E stream, not added to it (' + n(minor.arrivals_minor) + ' other visits sent home in year 1)');
  ok(Math.abs(M.bed_occupancy - 0.969) < 0.03, 'back-test: mental health beds ' + pct(M.bed_occupancy) + ' full (real 96.9%, 2025/26)');
  const realAdm = real * D.n('mh_psych_admit_share'); ok(Math.abs(par.per('mh_psych_admissions') / realAdm - 1) < 0.25, 'back-test: ' + n(par.per('mh_psych_admissions')) + ' admitted from A&E to a psychiatric bed a year (real about ' + n(realAdm) + ': 7% of presentations)');
  // 2. no crisis teams: more people in crisis waiting in A&E
  const none = run(teams(0)), N = none.summary.mental_health, w0 = par.per('mh_wait_days'), w1 = none.per('mh_wait_days');
  ok(w1 > w0 * 3 && w1 > 300, 'with no community crisis teams, people in crisis spend ' + n(w1) + ' days a year waiting in A&E for a psychiatric bed (NI today ' + n(w0) + '); mental health beds ' + pct(N.bed_occupancy) + ' full');
  ok(none.per('mh_to_general_bed') > par.per('mh_to_general_bed') && none.summary.firsts.mh_waiting, 'and ' + n(none.per('mh_to_general_bed')) + ' a year end up in a general hospital bed instead (NI today ' + n(par.per('mh_to_general_bed')) + ')');
  const ov = none.events.find(e => e.t === 'overflow'); ok(!ov || /psychiatric bed/.test(C.whyText(ov)), 'the log explains an A&E that overflows with people waiting for psychiatric beds' + (ov ? ': "' + C.whyText(ov).slice(0, 260) + '"' : ' (none overflowed for that reason in this run)'));
  // 3. more teams: fewer people waiting, fewer admissions (the trial's effect, through admissions only)
  const more = run(teams(1.6)), w2 = more.per('mh_wait_days');
  ok(w2 < w0 && more.per('mh_psych_admissions') < par.per('mh_psych_admissions'), 'with 60% more teams: ' + n(w2) + ' days a year waiting in A&E (NI today ' + n(w0) + '), ' + n(more.per('mh_psych_admissions')) + ' psychiatric admissions from A&E (NI today ' + n(par.per('mh_psych_admissions')) + ')');
  const r0 = C.mhAdmitRatio(D, 0), r1 = C.mhAdmitRatio(D, 1); ok(Math.abs(r1 / r0 - D.n('mh_crisis_team_admit_ratio')) < 1e-9, 'the size is the trial\'s: full coverage against none gives ' + Math.round(r1 / r0 * 100) + '% of the admissions (Johnson et al. 2005: 22 in 100 against 59 in 100)');
  // 4. limits: teams need staff from the nurse pool, and where they are placed matters
  const need0 = C.staffNeed(D.par, D).nurses, need2 = C.staffNeed(teams(4), D).nurses, big = run(teams(4));
  ok(Math.abs((need2 - need0) - 3 * D.n('par_mh_teams') * D.n('mh_team_nurses')) < 1 && big.summary.staff.nurses < 1, 'teams need staff: four times the teams needs ' + n(need2 - need0) + ' more nurses than exist, so only ' + pct(big.summary.staff.nurses) + ' of nursing posts are filled, across wards as well');
  const belfast = D.map.lgd.find(l => /Belfast/.test(l.name)).id, zoneLgd = {}; D.map.zones.forEach(z => { zoneLgd[z.id] = z.lgd; });
  const sim = C.simulate(teams(1, x => zoneLgd[x.zone] === belfast), D, { days: 2, keep: () => false }).sim, cov = sim.mh.coverage;
  ok(cov[belfast] > 0.4 && Object.keys(cov).filter(l => l !== belfast).every(l => cov[l] === 0), 'teams serve their own area: with teams only in Belfast, coverage is ' + pct(cov[belfast]) + ' there and nil in the other ten council areas');
  // 5. Pharmacy First: one switch, a small effect
  const off = clone(D.par); off.policies = { pharmacy_first: false }; const o = run(off), g1 = par.summary.gps, g0 = o.summary.gps, shifted = D.n('pharmacy_first_consults') * D.n('pharmacy_first_gp_share') / (D.n('gp_consults_per_person') * D.map.zones.reduce((a, z) => a + z.pop, 0));
  ok(par.summary.pharmacy_first === true && g0.could_not_get_appointment_per_year > g1.could_not_get_appointment_per_year && g0.went_to_ae_instead_per_year > g1.went_to_ae_instead_per_year, 'switched off, its work comes back to GPs: ' + n(g0.could_not_get_appointment_per_year * 10 / YEARS) + ' appointments a year cannot be met (with it on: ' + n(g1.could_not_get_appointment_per_year * 10 / YEARS) + '), and ' + n(g0.went_to_ae_instead_per_year * 10 / YEARS) + ' people go to A&E instead (' + n(g1.went_to_ae_instead_per_year * 10 / YEARS) + ')');
  ok(shifted > 0 && shifted < 0.03 && shifted < D.n('pharmacy_gp_ceiling'), 'a small effect: ' + pct(shifted) + ' of GP consultations, well under the ' + pct(D.n('pharmacy_gp_ceiling')) + ' a pharmacy could ever take (Fielding et al. 2015)');
  ok(Math.abs((par.summary.totals.cost_pharmacy_first || 0) / YEARS - D.n('pharmacy_first_cost')) < 0.05 && !o.summary.totals.cost_pharmacy_first, 'it costs £' + D.n('pharmacy_first_cost') + 'm a year when on, nothing when off');
  // 6. the page
  let pw = null; try { pw = require('playwright'); } catch (e) { console.log('SKIP  browser checks (Playwright not installed)'); }
  if (pw) {
    const browser = await pw.chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = [];
    page.on('pageerror', e => errors.push(String(e))); page.on('console', msg => { if (msg.type() === 'error' && !/fonts|ERR_/.test(msg.text())) errors.push(msg.text()); });
    await page.goto('file://' + path.join(__dirname, '../index.html')); await page.click('#btnToday');
    await page.click('.tabs >> text=GPs'); ok(await page.isChecked('#pharmacyFirst') && /small effect/.test(await page.textContent('#pharmacyNote')), 'the GPs tab has the Pharmacy First switch (on in NI today): "' + (await page.textContent('#pharmacyNote')).trim().slice(0, 150) + '"');
    await page.uncheck('#pharmacyFirst'); ok(await page.evaluate(() => window.CatchmentV1UI.spec().policies.pharmacy_first === false), 'and it can be switched off');
    await page.click('.tabs >> text=Mental health'); const input = await page.$('#panel .row input'); await input.fill('0'); await input.press('Tab');
    ok(/would be \d+% higher/.test(await page.textContent('#mhEffect')), 'the Mental health tab says what removing the teams does: "' + (await page.textContent('#mhEffect')).trim() + '"');
    await page.click('#btnPlay'); await page.waitForSelector('#banner:not([hidden])', { timeout: 120000 }); await page.click('#bannerOk'); await page.selectOption('#speed', '120');
    await page.waitForFunction(() => /mental health crisis waiting in A&E/.test(document.getElementById('status').textContent), null, { timeout: 120000 });
    ok(true, 'the replay shows them: "' + (await page.textContent('#status')).split(' · ').find(x => /mental health/.test(x)) + '"');
    fs.mkdirSync(path.join(__dirname, '../out'), { recursive: true }); await page.screenshot({ path: path.join(__dirname, '../out/layer5-replay.png') });
    await page.selectOption('#speed', '600'); await page.waitForSelector('#mhReport', { timeout: 240000 });
    ok(/waiting in A&E for one/.test(await page.textContent('#mhReport')) && /Pharmacy First was off/.test(await page.textContent('#mhReport')), 'the report: "' + (await page.textContent('#mhReport')).trim() + '"');
    await page.screenshot({ path: path.join(__dirname, '../out/layer5-report.png') });
    await page.setViewportSize({ width: 390, height: 844 }); await page.screenshot({ path: path.join(__dirname, '../out/layer5-phone.png') });
    ok(errors.length === 0, 'no errors in the browser console' + (errors.length ? ': ' + errors.join(' | ') : '')); await browser.close();
  }
  console.log(fails ? '\nLayer 5 check FAILED' : '\nLayer 5 check passed'); process.exit(fails ? 1 : 0);
})();

// Outbreak check (brief 3 Dec 2026, A6): the COVID-19 measures game and the Black Death 1348 novelty.
// COVID-19: "as happened" reproduces the real weekly admissions exactly; each measure moves admissions in the direction the
// evidence says; every measure shows its sources and grades; locking everything down is not the best score; deaths are never
// part of it. 1348: every figure grade D, separate from the calibration, and the methods do what the notes say.
'use strict';
const C = require('../engine'), D = C.loadDataFromDisk(), M = C.CovidMeasures, B = C.BlackDeath;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const n = v => Math.round(v).toLocaleString('en-GB'), real = M.REAL(), w = c => Object.assign(M.REAL(), c);
const P0 = M.project(D, real);
ok(P0.mult.every(m => Math.abs(m - 1) < 1e-9) && Math.abs(P0.total - P0.realTotal) < 1e-6, 'with the measures as they happened, admissions are the real weekly figures (' + n(P0.realTotal) + ' over ' + P0.real.length + ' weeks)');
const dir = [['a week earlier lockdown', { timing: '-1' }, -1], ['two weeks later', { timing: '2' }, 1], ['no lockdowns', { lockdown: 'none' }, 1], ['schools kept open', { schools: 'open' }, 1], ['face coverings from March 2020', { masks: 'early' }, -1], ['no face coverings', { masks: 'none' }, 1], ['stronger test and trace', { trace: 'strong' }, -1], ['restricted arrivals', { border: 'restrict' }, -1], ['faster vaccines', { vaccine: 'faster' }, -1], ['slower vaccines', { vaccine: 'slower' }, 1]];
dir.forEach(([name, c, s]) => { const t = M.project(D, w(c)).total; ok(Math.sign(t - P0.realTotal) === s, name + ': ' + n(t) + ' admissions (' + (s < 0 ? 'fewer' : 'more') + ' than the real ' + n(P0.realTotal) + ', as the evidence says)'); });
const cap = D.n('cv_max_ratio'), none = M.project(D, w({ lockdown: 'none' }));
ok(none.mult.every(m => m <= cap * 1.0001), 'no week moves more than ' + cap + ' times the real admissions (grade D cap: the model has no immunity)');
ok(M.MEASURES.every(m => m.keys.length && m.keys.every(k => /^[ABCD]$/.test(D.source(k).grade) && D.source(k).link)) && M.NOT_MODELLED.length >= 2, 'every measure lists bank sources with grades and links; ' + M.NOT_MODELLED.map(x => x.name.toLowerCase()).join(', ') + ' are shown as not modelled, with the reason');
const lo = M.project(D, w({ lockdown: 'none' }), 'low'), hi = M.project(D, w({ lockdown: 'none' }), 'high');
ok(lo.total !== hi.total, 'effects are ranges: no lockdowns gives ' + n(Math.min(lo.total, hi.total)) + ' to ' + n(Math.max(lo.total, hi.total)) + ' admissions at the ends of the evidence');
// intensive care surge and staff absence (overnight run, 5 Dec 2026)
{ const icu = c => M.spec(D, w(c)).nodes.filter(x => x.type === 'hospital').reduce((a, h) => a + (h.wards.icu || 0), 0);
  ok(icu({}) === D.n('covid_icu_beds_peak') && icu({ icu: 'surge' }) === D.n('cv_icu_surge_w1') && icu({}) > D.n('par_icu_beds'), 'intensive care: as happened it grows from ' + D.n('par_icu_beds') + ' to the ' + icu({}) + ' beds NI had open at the peak; the full plan goes to ' + icu({ icu: 'surge' }));
  const days = [...Array(D.n('covid_weeks') * 7).keys()], sh = days.map(t => C.covidAbsence(D, t)), peak = Math.max(...sh), on = sh.filter(x => x > 0).length;
  ok(peak > 0 && peak <= 0.03 && on > 250 && on < 290 && C.covidAbsence(D, 150) === 0, 'staff absence: closes at most ' + (peak * 100).toFixed(1) + '% of general beds, in the three quarters with a published figure (' + on + ' days), and nothing in the others');
  ok(D.source('cv_absence_bed_share').grade === 'D' && D.source('cv_absence_q2_2020').grade === 'A', 'staff absence: the published rates are grade A; the share passed through to beds is grade D'); }
// scores: lock everything down must not be best
const tries = { 'as happened': {}, 'lock everything down': { lockdown: 'always', schools: 'every', masks: 'early', border: 'restrict', trace: 'strong' }, 'no lockdowns': { lockdown: 'none' }, 'a week earlier': { timing: '-1' }, 'lighter lockdowns': { lockdown: 'light' }, 'schools open': { schools: 'open' }, 'field hospital': { icu: 'field' } };
const sc = {}; let t0 = Date.now(); Object.keys(tries).forEach(k => { const r = M.play(D, w(tries[k])); sc[k] = r; console.log('      ' + k.padEnd(22) + ' score ' + r.index.toFixed(2) + ' · ' + r.verdict + ' · ' + Object.keys(r.parts).map(p => p + ' x' + r.parts[p].ratio.toFixed(2)).join(', ')); });
console.log('      (' + ((Date.now() - t0) / 1000).toFixed(1) + 's)');
const best = Object.keys(sc).sort((a, b) => sc[a].index - sc[b].index)[0];
ok(Math.abs(sc['as happened'].index - 1) < 1e-9, 'what happened scores exactly 1.00');
ok(best !== 'lock everything down' && sc['lock everything down'].index > sc['as happened'].index, 'locking everything down is not the best score (' + sc['lock everything down'].index.toFixed(2) + '; best of these: ' + best + ' ' + sc[best].index.toFixed(2) + ')');
ok(sc['lock everything down'].parts.admissions.ratio < 1 && sc['lock everything down'].parts.schools.ratio > 1 && sc['lock everything down'].parts.economy.ratio > 1, 'it cuts admissions but costs school days and money');
ok(Object.keys(sc['as happened'].parts).every(p => !/death/i.test(p)) && !Object.keys(sc['as happened'].res.summary.totals).some(k => /death/.test(k) && /outbreak|covid/.test(k)), 'COVID-19 deaths are not modelled or scored');
// immunity (5 Dec 2026): a simple term from NI's seroprevalence rounds and the SIREN study; modest, and in the right direction
{ const run = c => [M.project(D, w(c)).total, M.project(D, w(c), undefined, { noImmunity: true }).total], real = run({}), none = run({ lockdown: 'none' }), always = run({ lockdown: 'always' }), early = run({ timing: '-1' });
  ok(Math.abs(real[0] - real[1]) < 1e-6, 'immunity: what happened is unchanged by the immunity term');
  ok(none[0] < none[1] && always[0] > always[1] && early[0] > early[1], 'immunity: more infection early leaves fewer to infect later (no lockdowns ' + n(none[1]) + ' -> ' + n(none[0]) + '), less infection early leaves more (always locked down ' + n(always[1]) + ' -> ' + n(always[0]) + '; a week earlier ' + n(early[1]) + ' -> ' + n(early[0]) + ')');
  const moves = [none, always, early].map(x => Math.abs(x[0] / x[1] - 1)); ok(Math.max(...moves) < 0.25, 'immunity: the term is modest (it moves these totals by ' + moves.map(v => (v * 100).toFixed(1) + '%').join(', ') + '; under 25%)');
  ok(['cv_seroprev_1', 'cv_seroprev_2', 'cv_seroprev_3'].every(k => D.source(k).grade === 'A') && D.source('cv_reinfection_protection').grade === 'B' && D.n('cv_seroprev_3') < 15, 'immunity: three published NI seroprevalence rounds (grade A, at most ' + D.n('cv_seroprev_3') + '% infected by mid-2021) and a UK protection figure (grade B)'); }
// the Black Death 1348
const ids = Object.keys(C.FIGMAP).filter(k => /^bd_/.test(k)); ok(ids.every(k => D.source(k).grade === 'D' && /SPECULATIVE/.test(D.source(k).notes)), 'the 1348 novelty: all ' + ids.length + ' figures are grade D and marked speculative');
const b0 = B.run(D, {}), bi = B.run(D, { isolate: true }), bp = B.run(D, { pilgrim: true }), bf = B.run(D, { fires: true }), bport = B.run(D, { port: true });
ok(bi.town < b0.town && bp.town > b0.town && Math.abs(bf.town - b0.town) < 1e-9 && bport.arrive > 0 && Math.abs(bport.town - b0.town) < 0.01, '1348: shutting the sick away cuts the share who fell ill (' + Math.round(bi.town * 100) + '% against ' + Math.round(b0.town * 100) + '%), the pilgrimage raises it (' + Math.round(bp.town * 100) + '%), bonfires do nothing, closing the port only delays it');
ok(!/death/i.test(JSON.stringify(Object.keys(b0))), '1348 counts people who fell ill, not deaths');
console.log(fails ? '\nOutbreak check FAILED' : '\nOutbreak check passed'); process.exit(fails ? 1 : 0);

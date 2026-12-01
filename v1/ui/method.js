// Sources and method sheet: the back-test (NI today run through the engine against real figures, with the gaps stated),
// the sensitivity setting for what unmet care does, the grade weights, and every assumption the engine uses.
(function () {
'use strict';
const C = window.CatchmentV1, X = window.CatchmentV1UI, D = X.D, E = X.E, state = X.state, fmt = X.fmt, $ = id => document.getElementById(id);
state.sensitivity = 'middle';
X.specExtra.push(spec => { spec.sensitivity = { unmet_care: state.sensitivity }; });
X.loadExtra.push(spec => { if (spec.sensitivity && spec.sensitivity.unmet_care) state.sensitivity = C.sensitivity(spec); });
const pc = v => (v * 100).toFixed(1) + '%', src = key => { const s = D.source(key); return '<span class="soft" title="' + String(s.source || '').replace(/"/g, '&quot;') + '">' + (s.source || '') + ' (grade ' + s.grade + ')</span>'; };
const MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
// Year 1 of NI today, as the engine runs it: the figures the back-test compares with real ones.
function backtest() {
  const amb = [], wards = {}, lists = [], mh = []; const spec = Object.assign({}, E.par, { seed: 1, sensitivity: { unmet_care: state.sensitivity } });
  const res = C.simulate(spec, D, { days: 365, keep: e => { if (e.t === 'amb') amb.push(e); else if (e.t === 'list') lists.push(e); else if (e.t === 'mh') mh.push(e); else if (e.t === 'ward') { const w = wards[e.at] || (wards[e.at] = { occ: 0, beds: 0 }); w.occ += e.g[0] + e.s[0]; w.beds += e.g[1] + e.s[1]; } return false; } });
  const mean = (a, f) => a.reduce((x, e) => x + f(e), 0) / a.length, s = res.summary, jan = amb.filter(e => e.d < MONTH[0]), jul = amb.filter(e => e.d >= 181 && e.d < 212);
  return { s, wards, cat1: mean(amb, e => e.resp1), cat2: mean(amb, e => e.resp2), jan: mean(jan, e => e.resp2), jul: mean(jul, e => e.resp2), lost: amb.reduce((a, e) => a + e.lost_hours, 0), growth: lists[lists.length - 1].n - lists[0].n,
    mhOcc: mean(mh, e => e.beds[0] / e.beds[1]), held: s.care.delayed_by_year[0], hot: s.totals.hot_bed_days || 0, stays: s.totals.planned_done || 0, days: s.totals.daycase_done || 0 };
}
function render() {
  const box = $('sheet'), B = backtest(), min = v => v.toFixed(1) + ' min', realMh = D.n('mh_admissions_year') * D.n('mh_los_days') / 365 / D.n('mh_beds'), worst = D.n('real_cat2_worst_month');
  const row = (name, model, real, note) => '<tr><td>' + name + '</td><td>' + model + '</td><td>' + real + '</td><td class="soft">' + (note || '') + '</td></tr>';
  let h = '<button class="small close" id="sheetClose">Close</button><h2>Sources and method</h2><p>Every number in the game comes from a data bank of sourced figures (<code>bank/figures.csv</code>), each graded A (published NI figure), B (UK or other figure applied to NI), C (derived or fitted, with the working shown) or D (assumption). Nothing below is a verdict on any hospital or trust: it shows how closely the model reproduces Northern Ireland as it is, and where it does not.</p>';
  h += '<h3>Back-test: Northern Ireland today, no player action, year 1</h3><table><tr><th>Measure</th><th>Model</th><th>Real</th><th>Note</th></tr>'
    + row('A&E patients waiting over 12 hours', pc(B.s.waits.long_wait_share), pc(D.n('real_ed_12h_all')) + ' at all A&Es, ' + pc(D.n('real_ed_12h_type1')) + ' at Type 1', 'Fitted to sit between the two (2025/26)')
    + row('Category 1 ambulance response, mean', min(B.cat1), min(D.n('real_cat1_mean')), 'Fitted (2025/26)')
    + row('Category 2 ambulance response, mean', min(B.cat2), min(D.n('real_cat2_mean')), 'Fitted (2025/26)')
    + row('<b>Category 2 in the worst month</b>', '<span id="winterModel">' + min(B.jan) + '</span> (January)', '<span id="winterReal">' + min(worst) + '</span> (January 2026)', '<b>Gap: the model\'s winter peak is ' + Math.round(worst - B.jan) + ' minutes too mild.</b> Its summer is about right (' + Math.round(B.jul) + ' minutes in July; real 65).')
    + row('Crew hours lost held outside A&E', fmt(B.lost), fmt(D.n('real_lost_hours')), 'Not fitted (2025/26)')
    + row('Beds held by patients waiting for care', fmt(B.held), fmt(D.n('delayed_bed_days_today') / 365), 'Fitted')
    + row('Escalation bed-days (over 100%)', fmt(B.hot), 'about ' + fmt(D.n('par_escalation_bed_days')), 'Not fitted (2025/26, seven hospitals)')
    + row('Planned-surgery list, growth in the year', '+' + fmt(B.growth), '+' + fmt(D.n('real_list_growth')) + ' a year', 'Fitted to the do-nothing trend, 2016 to 2022. The real list has fallen since 2023 with extra funding the engine leaves out.')
    + row('Planned stays and day-case operations done', fmt(B.stays) + ' and ' + fmt(B.days), fmt(D.n('real_planned_stays')) + ' and ' + fmt(D.n('theatre_cases_elective') * D.n('day_case_share')), 'Not fitted')
    + row('Mental health beds full', pc(B.mhOcc), pc(realMh), 'Not fitted (2025/26)') + '</table>';
  h += '<p id="winterGap"><b>Known gap: winter.</b> In the model the Category 2 mean reaches about ' + Math.round(B.jan) + ' minutes in January. In reality it reached ' + Math.round(worst) + ' minutes in January 2026, the worst month on record. The model\'s seasonal swing in emergency admissions is too gentle to reproduce a winter like that, so the game understates how bad the worst weeks get. ' + src('real_cat2_worst_month') + '</p>';
  h += '<h3>Each hospital: general and planned-surgery beds full, year 1</h3><table><tr><th>Site (real hospital)</th><th>Model</th><th>Real</th></tr>'
    + Object.keys(C.SITE_HOSPITALS).filter(k => B.wards[k]).map(k => { const hs = C.SITE_HOSPITALS[k], p = C.realProfile(D, hs), real = p.occ / p.avail, site = E.map.sites.find(q => q.id === k);
      return '<tr><td>' + site.name + ' <span class="soft">(' + hs.join(', ') + ')</span></td><td>' + pc(B.wards[k].occ / B.wards[k].beds) + '</td><td>' + pc(real) + '</td></tr>'; }).join('')
    + '</table><p class="soft">Real: average occupied over average available acute beds (Department of Health inpatient statistics, 2025/26; Western Trust 2024/25). Real figures above 100% are escalation beds. Model and real use the same measure: patients in general and planned-surgery beds over the beds available (escalation beds count as patients, not beds). On it, the model runs the Mater too full (it gives the Mater strokes, heart attacks and trauma, as every hospital with A&E and intensive care takes them in the game, and more transfers than it sends). People mostly use their own trust\'s hospitals in the model, a fitted effect.</p>';
  h += '<h3>What going without care does: a sensitivity setting</h3><p>When social care falls short, older people visit A&E more: that rests on the best UK evidence (Institute for Fiscal Studies, 2020) and is always on. Whether people without care are also admitted and die more is uncertain: UK studies find no effect, a US study (Sands and others, 2025) a large one. Choose which the game uses; NI today is re-run the same way, so grades stay comparable.</p>'
    + [['uk', 'UK findings: no effect on admissions or deaths (x' + D.n('unmet_mortality_or_uk') + ')'], ['middle', 'Cautious middle (the default): about ' + Math.round((D.n('unmet_mortality_or') - 1) * 100) + '% higher odds of admission and death, tagged speculative'], ['us', 'US study: admissions x' + D.n('unmet_admission_rr_us') + ', odds of death x' + D.n('unmet_mortality_or_us') + ', tagged speculative']]
      .map(o => '<label><input type="radio" name="sens" value="' + o[0] + '"' + (state.sensitivity === o[0] ? ' checked' : '') + (state.mode === 'plan' ? '' : ' disabled') + '> ' + o[1] + '</label>').join('')
    + '<p class="soft" id="sensNote">' + (state.mode === 'plan' ? 'Applies to the next run.' : 'Go back to planning to change it. This run used: ' + state.sensitivity + '.') + ' In NI today the effect starts at nil and grows as need outruns today\'s care; it matters most when a design cuts social care.</p>';
  const W = k => Math.round(D.n(k) * 100) + '%';
  h += '<h3>Grades</h3><p>Four grades, each a ratio to NI today run through the same ten years: lives ' + W('weight_lives') + ', waiting times ' + W('weight_waits') + ', fairness ' + W('weight_fairness') + ', cost ' + W('weight_cost') + ' of the overall rank. Waiting times is three waits: A&E patients over 12 hours (' + W('waits_weight_ae') + '), the planned-surgery waiting list (' + W('waits_weight_list') + ') and days waited in A&E for a psychiatric bed (' + W('waits_weight_mh') + '). <b>All of these weights are assumptions (grade D), not evidence.</b></p>';
  h += '<p id="fairNote">Fairness is how people in Northern Ireland\'s most deprived areas fare against the NI average (deprivation from the NI Multiple Deprivation Measure 2017): deaths the game counts, per head (' + W('fair_weight_deaths') + '), and the share of A&E patients waiting over 12 hours (' + W('fair_weight_waits') + '). People going without social care are spread by age and deprivation, an assumption: unmet need is about ' + Math.round((D.n('unmet_need_deprived_ratio') - 1) * 100) + '% commoner in the most deprived fifth (England figure). <b>Known gap:</b> the game\'s demand varies by age only, but in reality the most deprived fifth have ' + D.n('ni_hi_emergency_admissions_deprived_gap_pct') + '% more emergency admissions and ' + D.n('ni_hi_preventable_deaths_deprived_gap_pct') + '% more preventable deaths (Health Inequalities Annual Report 2026), so the game understates how unequal the system is.</p>';
  const keys = Object.keys(C.FIGMAP).filter(k => C.FIGMAP[k] && (typeof C.FIGMAP[k] === 'string' || C.FIGMAP[k].id)), all = keys.map(k => D.source(k)), count = g => all.filter(s => s.grade === g).length, dRows = all.filter(s => s.grade === 'D');
  h += '<h3>Assumptions the engine uses</h3><p>Of the ' + all.length + ' single figures the engine reads, ' + count('A') + ' are grade A, ' + count('B') + ' grade B, ' + count('C') + ' grade C and <span id="dCount">' + count('D') + '</span> grade D. The grade D ones:</p><table><tr><th>Assumption</th><th>Value</th><th>Why</th></tr>'
    + dRows.map(s => '<tr><td>' + s.label + '</td><td>' + s.value + ' ' + (s.unit || '') + '</td><td class="soft">' + String(s.notes || '').slice(0, 260) + (String(s.notes || '').length > 260 ? '…' : '') + '</td></tr>').join('') + '</table>';
  box.innerHTML = h; $('sheetClose').onclick = () => { box.hidden = true; };
  box.querySelectorAll('input[name=sens]').forEach(i => { i.onchange = () => { state.sensitivity = i.value; render(); }; });
}
$('btnMethod').onclick = () => { const box = $('sheet'); box.hidden = false; box.innerHTML = '<p>Running Northern Ireland today through the engine…</p>'; setTimeout(render, 30); };
X.method = { backtest };
})();

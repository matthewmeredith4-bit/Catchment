// Layer 3 panel: social care (care home places and home care packages), paid from the yearly running budget.
(function () {
'use strict';
const C = window.CatchmentV1, X = window.CatchmentV1UI, D = X.D, state = X.state, fmt = X.fmt, money = X.money;
// a design starts with no social care (bug 13, 6 Dec 2026): today's levels belong to NI today's network, 2016's to Northern Ireland mode
const NONE = () => ({ care_home_places: 0, home_care_packages: 0 });
state.care = NONE();
X.tabs.push(['care', 'Social care']);
X.specExtra.push(spec => { spec.social_care = Object.assign({}, state.care); });
X.loadExtra.push(spec => { state.care = spec.social_care ? C.carePlan(spec, D) : NONE(); });
const STEP = { care_home_places: 500, home_care_packages: 1000 };
X.panels.care = function (box) {
  const K = state.care, cost = C.careCost(K, D), today = C.careToday(D), R = C.runningPlan(X.spec(), D);
  const mult = C.careMultiplier(D, K.care_home_places / today.care_home_places, K.home_care_packages / today.home_care_packages);
  box.innerHTML = '<h2>Social care</h2><p>Social care costs <b>' + money(cost.total) + '</b> a year, from the same running budget as staff (' + money(R.cost) + ' of ' + money(R.budget) + ' used).</p>';
  const set = (k, v) => { const old = K[k]; X.tryChange(() => { K[k] = v; }, () => { K[k] = old; }); };
  [['care_home_places', 'Care home places (funded by the trusts)'], ['home_care_packages', 'Home care packages']].forEach(([k, label]) =>
    box.appendChild(X.row(label, K[k], () => set(k, Math.max(0, K[k] - STEP[k])), () => set(k, K[k] + STEP[k]), v => set(k, v))));
  const reset = document.createElement('button'); reset.textContent = 'Back to NI today\'s levels'; reset.onclick = () => { const old = Object.assign({}, K); X.tryChange(() => { Object.assign(K, today); }, () => { Object.assign(K, old); }); }; box.appendChild(reset);
  box.insertAdjacentHTML('beforeend', '<p id="careEffect">A care home place costs about £' + fmt(cost.per_place) + ' a year and a home care package (about ' + D.n('home_care_hours_per_client') + ' hours a week) about £' + fmt(cost.per_package) + '. '
    + 'Northern Ireland funds ' + fmt(today.care_home_places) + ' care home places and ' + fmt(today.home_care_packages) + ' home care packages today, and loses about ' + fmt(D.n('delayed_bed_days_today') / 365) + ' hospital beds a day to patients who are well enough to leave but waiting for care. '
    + (Math.abs(mult - 1) < 0.005 ? 'At today\'s levels they wait as long as they do today.' : '<b>At these levels they would wait ' + (mult > 1 ? Math.round((mult - 1) * 100) + '% longer' : Math.round((1 - mult) * 100) + '% less') + ' than today, before the population ages.</b>') + '</p>'
    + '<p class="soft">' + Math.round(D.n('delay_share_care_home') * 100) + ' in 100 of those delays are waiting for a care home place and ' + Math.round(D.n('delay_share_home_care') * 100) + ' in 100 for home care. The evidence says more care shortens them only modestly: 10% more care home places cuts the care-home delays by about '
    + Math.round((1 - Math.pow(1.1, C.careElasticity(D, 'care_home_elasticity', 'R15'))) * 100) + '% (English councils, Gaughan and others 2015), and home care probably by less (no study has measured it). Need grows every year as the population ages, so standing still means falling behind.</p>');
};
const before = X.reportExtra;
X.reportExtra = R => { const c = R.res.summary.care, h = R.res.summary.hot, rs = R.res.summary.response; return (before ? before(R) : '')
  + (function (pl) { return '<p id="plannedReport">Planned surgery: the waiting list went from ' + fmt(pl.list_start) + ' to ' + fmt(pl.list_end) + ' (about ' + Math.round(pl.weeks_to_clear_at_end) + ' weeks of work). Each year ' + fmt(pl.stays_per_year) + ' planned stays and ' + fmt(pl.day_cases_per_year) + ' day cases were done, and ' + fmt(pl.cancelled_for_beds_per_year) + ' planned stays were cancelled because emergencies had the beds' + (pl.cancelled_at_hospitals_without_ae_per_year ? ', <span id="spillReport">' + fmt(pl.cancelled_at_hospitals_without_ae_per_year) + ' of them at hospitals with no A&E, whose unprotected beds took emergencies that spilled over from full hospitals</span>' : '') + '.</p>'; })(R.res.summary.planned)
  + '<p id="ambReport">Ambulances: crews lost ' + fmt(rs.crew_hours_lost_per_year) + ' hours a year held outside A&E. Mean response: Category 1 ' + rs.cat1_mean_min + ' minutes, Category 2 ' + rs.cat2_mean_min + ' minutes.</p>'
  + '<p id="hotReport">Running hot: hospitals ran over 100% on ' + fmt(h.hospital_days_per_year) + ' hospital-days a year (' + fmt(h.bed_days_per_year) + ' escalation bed-days), with about ' + fmt(h.deaths_per_year) + ' extra deaths a year among patients admitted on those days.</p>' + '<p id="careReport">Social care: ' + fmt(c.delayed_by_year[0]) + ' beds a day held by patients waiting for care in year 1, ' + fmt(c.delayed_by_year[c.delayed_by_year.length - 1]) + ' in year 10. On average '
  + fmt(c.without_care_home_place) + ' people a year needed a care home place and ' + fmt(c.without_home_care) + ' needed home care without getting it. Cost ' + money(c.cost_per_year) + ' a year.</p>'
  + '<p id="unmetReport"><b>Unmet care.</b> ' + fmt(c.without_care_home_place + c.without_home_care) + ' people a year went without the care they needed. The engine\'s estimate of what followed: about ' + fmt(c.extra_ae_visits_per_year) + ' extra A&E visits, ' + fmt(c.extra_admissions_per_year) + ' extra emergency admissions and ' + fmt(c.extra_deaths_per_year) + ' extra deaths a year (counted in the lives grade). <span class="soft">The extra A&E visits rest on the best UK evidence. The admissions and deaths are speculative: UK studies find little or no effect, a US study a large one. This run used the ' + ({ uk: 'UK end (no effect)', us: 'US end (the largest effect)', middle: 'cautious middle (about 12% more)' })[R.res.summary.sensitivity] + '; change it in Sources and method.</span></p>'; };
})();

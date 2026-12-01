// Layer 5 panels: community mental health crisis teams (their own tab) and the Pharmacy First switch (on the GPs tab).
(function () {
'use strict';
const C = window.CatchmentV1, X = window.CatchmentV1UI, D = X.D, E = X.E, state = X.state, fmt = X.fmt, $ = id => document.getElementById(id);
state.mh = {}; state.pharmacy = false;
X.tabs.push(['mental', 'Mental health']);
X.specExtra.push(spec => { Object.keys(state.mh).forEach(zone => { if (state.mh[zone] > 0) spec.nodes.push({ type: 'mh_team', zone, teams: state.mh[zone] }); }); spec.policies = { pharmacy_first: state.pharmacy }; });
X.loadExtra.push(spec => { state.mh = {}; spec.nodes.forEach(n => { if (n.type === 'mh_team') state.mh[n.zone] = n.teams; }); state.pharmacy = !!(spec.policies || {}).pharmacy_first; });
const total = () => Object.values(state.mh).reduce((a, b) => a + b, 0);
function spread(t) { const old = Object.assign({}, state.mh), pop = E.map.zones.reduce((a, z) => a + z.pop, 0); X.tryChange(() => { state.mh = {}; E.map.zones.forEach(z => { state.mh[z.id] = +(t * z.pop / pop).toFixed(4); }); }, () => { state.mh = old; }); }
X.panels.mental = function (box) {
  const t = total(), full = C.mhFullTeams(D), cover = D.n('mh_team_reach_model') ? 1 - Math.pow(1 - D.n('mh_coverage_today'), t / D.n('par_mh_teams')) : Math.min(1, t / full), ratio = C.mhAdmitRatio(D, cover), z = E.map.zones.find(q => q.id === state.sel);
  box.innerHTML = '<h2>Mental health</h2><p>' + fmt(D.n('mh_crisis_ed_year')) + ' times a year someone comes to a Northern Ireland A&E after self-harm or with thoughts of suicide. About ' + Math.round(D.n('mh_psych_admit_share') * 100) + ' in 100 need a psychiatric bed, and Northern Ireland\'s ' + fmt(D.n('mh_beds')) + ' mental health beds are nearly always full, so they wait in A&E.</p>'
    + '<p id="mhEffect">' + (Math.round(t * 10) / 10) + ' community crisis teams reach about ' + Math.round(cover * 100) + '% of people in crisis. ' + (Math.abs(ratio - 1) < 0.005 ? 'Psychiatric admissions stay as they are today.' : '<b>Psychiatric admissions would be ' + (ratio > 1 ? Math.round((ratio - 1) * 100) + '% higher' : Math.round((1 - ratio) * 100) + '% lower') + ' than today.</b>') + '</p>';
  box.appendChild(X.row('Crisis teams for all areas, shared by population', Math.round(t), () => spread(Math.max(0, Math.round(t) - 1)), () => spread(Math.round(t) + 1), spread));
  if (z) { const v = state.mh[z.id] || 0, set = k => X.tryChange(() => { state.mh[z.id] = k; }, () => { state.mh[z.id] = v; }); box.insertAdjacentHTML('beforeend', '<p><b>' + z.name + '</b> · ' + fmt(z.pop) + ' people</p>'); box.appendChild(X.row('Crisis teams based here', Math.round(v * 100) / 100, () => set(Math.max(0, Math.round(v) - 1)), () => set(Math.round(v) + 1), set)); }
  box.insertAdjacentHTML('beforeend', '<p class="soft">Tap a circle to put a team in one area: it serves that council area. A team needs ' + D.n('mh_team_nurses') + ' staff from the nurse pool. A crisis team treats people at home: in a London trial 22 in 100 were admitted with one, against 59 in 100 without (Johnson and others, 2005). No study has measured the effect on A&E waits, so the game works only through admissions. '
    + 'Mental illness is about ' + D.n('mh_prevalence_vs_england') + '% more common in Northern Ireland than in England, and it spends £' + D.n('mh_spend_per_head') + ' a head on it (NI Audit Office, 2023). The numbers of teams today and who they reach are estimates.</p>');
};
// Pharmacy First: one switch, shown under the GP panel
const gpPanel = X.panels.gps;
X.panels.gps = function (box) { gpPanel(box);
  const share = D.n('pharmacy_first_consults') * D.n('pharmacy_first_gp_share') / (D.n('gp_consults_per_person') * E.map.zones.reduce((a, z) => a + z.pop, 0));
  const lab = document.createElement('label'); lab.style.display = 'block'; lab.style.margin = '10px 0'; lab.innerHTML = '<input type="checkbox" id="pharmacyFirst"' + (state.pharmacy ? ' checked' : '') + '> <b>Pharmacy First</b>: pharmacies treat minor illness (£' + D.n('pharmacy_first_cost') + 'm a year)';
  box.appendChild(lab); lab.querySelector('input').onchange = e => { state.pharmacy = e.target.checked; X.draw(); };
  box.insertAdjacentHTML('beforeend', '<p class="soft" id="pharmacyNote">A small effect: it takes about ' + (share * 100).toFixed(1) + '% of GP consultations off practices (Northern Ireland\'s own use of the scheme). At most ' + Math.round(D.n('pharmacy_gp_ceiling') * 100) + '% of GP consultations could ever be handled by a pharmacy (Fielding and others, 2015), and no UK nation has measured the appointments actually saved.</p>'); };
const before = X.reportExtra;
X.reportExtra = R => { const m = R.res.summary.mental_health; return (before ? before(R) : '') + '<p id="mhReport">Mental health: ' + fmt(m.crisis_visits_per_year) + ' crisis visits to A&E a year, ' + fmt(m.psychiatric_admissions_from_ae_per_year) + ' admitted to a psychiatric bed. People in crisis spent ' + fmt(m.days_waited_in_ae_per_year) + ' days a year waiting in A&E for one (mental health beds ' + Math.round(m.bed_occupancy * 100) + '% full; crisis teams reached ' + Math.round(m.coverage * 100) + '% of people). Pharmacy First was ' + (R.res.summary.pharmacy_first ? 'on' : 'off') + '.</p>'; };
})();

// Layer 2 panels: GP practices and the staff pool. Adds two tabs to the placeholder interface.
(function () {
'use strict';
const C = window.CatchmentV1, X = window.CatchmentV1UI, D = X.D, E = X.E, state = X.state, fmt = X.fmt, money = X.money, $ = id => document.getElementById(id);
state.gps = {}; state.staff = { funded: null, agency: false, international: {}, training: {} };
X.tabs.push(['gps', 'GPs'], ['staff', 'Staff']);
X.specExtra.push(spec => { Object.keys(state.gps).forEach(zone => { if (state.gps[zone] > 0) spec.nodes.push({ type: 'gp_practice', zone, gps: state.gps[zone] }); });
  spec.staff = { agency: state.staff.agency, international: state.staff.international, training: state.staff.training }; if (state.staff.funded) spec.staff.funded = state.staff.funded; });
X.loadExtra.push(spec => { state.gps = {}; spec.nodes.forEach(n => { if (n.type === 'gp_practice') state.gps[n.zone] = n.gps; });
  const s = spec.staff || {}; state.staff = { funded: s.funded || null, agency: !!s.agency, international: Object.assign({}, s.international), training: Object.assign({}, s.training) }; });
const plan = () => C.staffPlan(X.spec(), D);
X.overBudget = () => { const R = C.runningPlan(X.spec(), D); return R.cost > R.budget + 1e-6 ? 'That would take staff, social care and theatres to ' + money(R.cost) + ' a year, over the running budget of ' + money(R.budget) + '.' : false; };
X.headerExtra.push(() => { const R = C.runningPlan(X.spec(), D); $('wages').innerHTML = 'Running budget: ' + X.figRule('', money(R.cost) + ' of ' + money(R.budget), 'The running budget is what today\'s staff and social care cost each year, from published pay and care costs. Staff, care packages and care home places are paid from it every year.') + ' a year'; $('wages').className = R.cost > R.budget ? 'over' : ''; });
X.drawExtra = (g, px, el) => { if (state.mode !== 'plan' || state.tab !== 'gps') return; Object.keys(state.gps).forEach(z => { if (!state.gps[z]) return; const q = E.map.zones.find(k => k.id === z), p = px(q.lon, q.lat); el('circle', { cx: p[0], cy: p[1], r: 2 + Math.sqrt(state.gps[z]) * 1.6, class: 'gp' }, g); }); };
const totalGps = () => Object.values(state.gps).reduce((a, b) => a + b, 0);
// Short sentence on whether each staff group can be found, for the Staff tab and the GP tab.
function limits(P) { return C.GROUPS.map(g => { const s0 = C.staffSupply(P, D, g, 0), s9 = C.staffSupply(P, D, g, 3649), need = P.need[g]; if (need < 0.5) return null;
  const f0 = Math.min(1, s0.have / need), f9 = Math.min(1, s9.have / need);
  return { g, text: C.GROUP_LABEL[g] + ': ' + fmt(need) + ' posts needed, ' + fmt(P.existing[g]) + ' exist in NI today, ' + fmt(P.funded[g]) + ' funded. ' + (f0 >= 0.999 ? 'All posts filled.' : '<b>Only ' + Math.round(f0 * 100) + '% of posts filled in year 1' + (f9 > f0 + 0.005 ? ', ' + Math.round(f9 * 100) + '% by year 10' : '') + '.</b>'), short: f0 < 0.999 }; }).filter(Boolean); }
X.panels.gps = function (box) {
  const P = plan(), z = E.map.zones.find(q => q.id === state.sel), lim = limits(P).find(l => l.g === 'gps');
  box.innerHTML = '<h2>GP practices</h2><p>' + fmt(totalGps()) + ' GP posts placed. Northern Ireland has ' + fmt(P.existing.gps) + ' GPs today.</p><p id="gpLimit">' + (lim ? lim.text : 'No GPs: everyone who needs one has nowhere to go but A&E.') + '</p>';
  box.appendChild(X.row('GPs for all areas, shared by population', Math.round(totalGps()), () => spread(Math.max(0, totalGps() - 50)), () => spread(totalGps() + 50), spread));
  if (z) { const v = state.gps[z.id] || 0, set = n => X.tryChange(() => { state.gps[z.id] = n; }, () => { state.gps[z.id] = v; }); box.insertAdjacentHTML('beforeend', '<p><b>' + z.name + '</b> · ' + fmt(z.pop) + ' people</p>'); box.appendChild(X.row('GPs in this area', Math.round(v * 10) / 10, () => set(Math.max(0, Math.round(v) - 1)), () => set(Math.round(v) + 1), set)); }
  box.insertAdjacentHTML('beforeend', '<p class="soft">Tap a circle to change one area. A GP sees about ' + fmt(D.n('gp_consults_per_gp')) + ' practice consultations a year. Of people who cannot get an appointment, about ' + Math.round(D.n('gp_unmet_to_ae_share') * 100) + ' in 100 go to A&E instead. More GPs than today trims A&E visits by at most ' + Math.round(D.n('gp_effect_cap') * 100) + '%: only a share of A&E work is GP work.</p>');
};
function spread(total) { const old = Object.assign({}, state.gps), pop = E.map.zones.reduce((a, z) => a + z.pop, 0); X.tryChange(() => { state.gps = {}; E.map.zones.forEach(z => { state.gps[z.id] = +(total * z.pop / pop).toFixed(3); }); }, () => { state.gps = old; }); }
X.panels.staff = function (box) {
  const P = plan(), S = state.staff, num = (v, on) => { const i = document.createElement('input'); i.type = 'number'; i.min = 0; i.value = Math.round(v); i.onchange = () => on(Math.max(0, Math.round(+i.value || 0))); return i; };
  const R = C.runningPlan(X.spec(), D); box.innerHTML = '<h2>Staff</h2><p>Staff costs: <b>' + money(P.cost) + '</b> a year. With social care (' + money(R.care) + ') and theatres (' + money(R.theatres) + ') that is ' + money(R.cost) + ' of the ' + money(R.budget) + ' running budget; the ' + money(R.left_for_escalation) + ' left over pays for escalation beds when hospitals run over 100%. Only the staff Northern Ireland has today exist at normal pay.</p>';
  const t = document.createElement('table'); t.innerHTML = '<tr><th></th><th>Needed</th><th>Exist</th><th>Funded</th><th>From abroad, a year</th><th>Extra training places, a year</th></tr>'; box.appendChild(t);
  C.GROUPS.forEach(g => { const tr = document.createElement('tr'); tr.innerHTML = '<td>' + C.GROUP_LABEL[g] + '</td><td>' + fmt(P.need[g]) + '</td><td>' + fmt(P.existing[g]) + '</td><td></td><td></td><td></td>';
    const set = (obj, key, v) => { const old = obj[key]; X.tryChange(() => { obj[key] = v; }, () => { obj[key] = old; }); };
    tr.children[3].appendChild(num(P.funded[g], v => { const old = S.funded; X.tryChange(() => { S.funded = Object.assign({}, P.funded, { [g]: v }); }, () => { S.funded = old; }); }));
    tr.children[4].appendChild(num(P.intl[g], v => set(S.international, g, Math.min(v, D.n('intl_max_' + g))))); tr.children[5].appendChild(num(P.train[g], v => set(S.training, g, Math.min(v, D.n('train_max_' + g))))); t.appendChild(tr); });
  const auto = document.createElement('button'); auto.textContent = 'Fund every post the design needs'; auto.onclick = () => { const old = S.funded; X.tryChange(() => { S.funded = Object.assign({}, P.need); }, () => { S.funded = old; }); }; box.appendChild(auto);
  const lab = document.createElement('label'); lab.style.display = 'block'; lab.style.margin = '8px 0'; lab.innerHTML = '<input type="checkbox" id="agency"' + (S.agency ? ' checked' : '') + '> Fill gaps with agency staff (' + Math.round(D.n('agency_premium_nurses') * 100) + '% dearer for nurses, ' + Math.round(D.n('agency_premium_doctors') * 100) + '% for doctors; at most ' + Math.round(D.n('agency_cap') * 100) + '% of posts)'; box.appendChild(lab);
  lab.querySelector('input').onchange = e => { const v = e.target.checked; X.tryChange(() => { S.agency = v; }, () => { S.agency = !v; }); };
  box.insertAdjacentHTML('beforeend', '<div id="staffLimits">' + limits(P).map(l => '<p>' + l.text + '</p>').join('') + '</div><p class="soft">Recruiting from abroad costs £' + fmt(D.n('intl_cost')) + ' a head and takes about ' + Math.round(D.n('intl_delay_days') / 30) + ' months. An extra training place costs £' + fmt(D.n('train_cost_place_year')) + ' a year; nurses and paramedics arrive after ' + D.n('train_years_nurses') + ' years, doctors and GPs after ' + D.n('train_years_doctors') + '. When a group is short, hospitals with fewer working-age people in reach take more of the gaps.</p>');
};
X.reportExtra = R => { const s = R.res.summary, last = {}; R.log.staff.forEach(e => { (last[e.group] = last[e.group] || []).push(e); });
  return '<p id="gpReport">GPs: ' + fmt(s.gps.could_not_get_appointment_per_year) + ' appointments a year could not be met, and about ' + fmt(s.gps.went_to_ae_instead_per_year) + ' of those people a year went to A&E instead.</p><p id="staffReport">Posts filled (year 1 → year 10): '
    + C.GROUPS.filter(g => last[g]).map(g => C.GROUP_LABEL[g].toLowerCase() + ' ' + Math.round(last[g][0].fill * 100) + '% → ' + Math.round(last[g][last[g].length - 1].fill * 100) + '%').join(', ') + '.</p>'; };
})();

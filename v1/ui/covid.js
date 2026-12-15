// COVID-19 from 2020 (the long case under Seven Days): choose the measures; the hospitals are Northern Ireland's as they stood
// before the pandemic (2019/20, from the 2016 file's real path) with the people of those years. The projection of admissions is
// instant (engine/covid_measures.js); Play runs the hospitals through it and replays the result on the map. COVID-19 deaths are
// not modelled or counted (golden rule 4). Every measure's effect, range, source and grade are one tap away.
(function () {
'use strict';
const C = window.CatchmentV1, X = window.CatchmentV1UI, D = X.D, state = X.state, fmt = X.fmt, money = X.money, esc = X.esc, $ = id => document.getElementById(id), M = C.CovidMeasures;
let choice = null, open = {}, result = null, showParts = false;
const pc = v => Math.round(v * 100) + '%';
function srcLine(key) { return X.srcLine(key); }
function refLine(id) { return D.figures[id] ? X.srcLine(null, X.rowSource(id)) : ''; }
function evidence(m) { return '<div class="measure-src" id="ev_' + m.id + '"' + (open[m.id] ? '' : ' hidden') + '>' + m.keys.map(srcLine).join('') + (m.refs || []).map(refLine).join('') + '</div>'; }
function preview() { const P = M.project(D, choice), lo = M.project(D, choice, 'low'), hi = M.project(D, choice, 'high'), cs = M.costs(D, choice), cr = M.costs(D, M.REAL());
  const a = Math.min(lo.total, hi.total), b = Math.max(lo.total, hi.total);
  return '<p id="covidPreview"><b>Projected COVID-19 admissions: ' + fmt(P.total) + '</b> (what happened: ' + fmt(P.realTotal) + '; with the low and high ends of the evidence, ' + fmt(a) + ' to ' + fmt(b) + '). Busiest week ' + fmt(P.peak) + ' (real ' + fmt(P.realPeak) + '). '
    + 'Lockdown weeks: ' + fmt(cs.strictWeeks) + ' strict, ' + fmt(cs.lightWeeks) + ' lighter (real ' + fmt(cr.strictWeeks) + ' and ' + fmt(cr.lightWeeks) + '). Economic cost of lockdowns about ' + money(cs.econ) + ' (real about ' + money(cr.econ) + '). '
    + 'School days lost per pupil about ' + fmt(cs.termDays * D.n('cv_school_days_lost') / cr.termDays) + ' (real ' + fmt(D.n('cv_school_days_lost')) + ').</p>'; }
function panel(box) {
  box.innerHTML = '<h2>Your measures</h2><p class="soft">The hospitals, beds and care places are Northern Ireland\'s as they stood before the pandemic (2019/20), with the people of those years; they are fixed in this mode. Choose the measures, then Play: the game projects COVID-19 admissions from the real weekly figures and runs the hospitals through them. Tap Evidence to see each effect, its range and grade.</p>'
    + preview() + M.MEASURES.map(m => '<div class="measure"><label for="m_' + m.id + '">' + esc(m.name) + '</label><select id="m_' + m.id + '" class="measure-select" data-measure="' + m.id + '">' + m.options.map(o => '<option value="' + o[0] + '"' + (choice[m.id] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select> <button class="small measure-ev" data-ev="' + m.id + '">Evidence</button>' + evidence(m) + '</div>').join('')
    + '<h3>Not modelled</h3>' + M.NOT_MODELLED.map(m => '<div class="measure not-modelled" id="nm_' + m.id + '"><b>' + esc(m.name) + '.</b> ' + esc(m.why) + (m.keys.length ? ' <button class="small measure-ev" data-ev="' + m.id + '">Evidence</button>' + evidence(m) : '') + '</div>').join('')
    + '<p class="soft">How the model works: each measure cuts R (how many people, on average, each infected person passes the virus to) by a published share; a lower R shrinks admissions with each round of infection and a higher one grows them, reaching hospital about ' + D.n('cv_lag_days') + ' days later, and fades with a half-life of ' + D.n('cv_effect_halflife_weeks') + ' weeks (an assumption, grade D). Admissions can move at most ' + D.n('cv_max_ratio') + ' times either way (grade D). Immunity is simple: by mid-2021 about ' + X.fig('cv_seroprev_3', D.n('cv_seroprev_3') + '%') + ' of people in Northern Ireland had been infected, and an earlier infection cut the risk of another by ' + X.fig('cv_reinfection_protection', D.n('cv_reinfection_protection') + '%') + '. If your measures leave fewer people infected early on, fewer are immune later, so later waves are a little bigger; and the other way round. Costs of test and trace and of border controls are not counted: there is no NI figure.</p>';
  box.querySelectorAll('.measure-select').forEach(s => { s.onchange = () => { choice[s.dataset.measure] = s.value; X.draw(); }; });
  box.querySelectorAll('.measure-ev').forEach(b => { b.onclick = () => { open[b.dataset.ev] = !open[b.dataset.ev]; $('ev_' + b.dataset.ev).hidden = !open[b.dataset.ev]; }; });
}
// the report: the verdict, the six parts against what happened, admissions by quarter
const PARTS = [['admissions', 'COVID-19 admissions', fmt], ['planned', 'Planned operations missed', fmt], ['pressure', 'Share of A&E patients waiting over 12 hours, pandemic years (everyone else)', v => (v * 100).toFixed(1) + '%'], ['referrals', 'Weeks of suspected-cancer referrals lost', v => v.toFixed(1)], ['schools', 'School days lost per pupil', fmt], ['economy', 'Economic cost of lockdowns and extra beds', money]];
function quarters(P) { const t0 = Date.parse(D.figures[C.FIGMAP.cv_replay_week1].value + 'T00:00:00Z'), out = [];
  P.real.forEach((r, w) => { const d = new Date(t0 + w * 7 * 864e5), k = ['Jan-Mar', 'Apr-Jun', 'Jul-Sep', 'Oct-Dec'][Math.floor(d.getUTCMonth() / 3)] + ' ' + d.getUTCFullYear(); let q = out.find(x => x.k === k); if (!q) out.push(q = { k, r: 0, y: 0 }); q.r += r; q.y += P.adm[w]; });
  return '<table id="covidQuarters"><tr><th>COVID-19 admissions</th><th>Real</th><th>Yours</th></tr>' + out.map(q => '<tr><td>' + q.k + '</td><td>' + fmt(q.r) + '</td><td>' + fmt(q.y) + '</td></tr>').join('') + '</table>'; }
function report(box) { const R = result, w = { admissions: D.n('cv_w_admissions') };
  box.innerHTML = (state.focus ? X.areaReport(state.focus) : '') + '<p class="report-kicker">COVID-19 under your measures, February 2020 to May 2022</p><h2 class="report-head" id="reportHead">' + esc(R.verdict) + '</h2>'
    + '<p id="covidScore">Score <b>' + R.index.toFixed(2) + '</b> (what really happened scores 1.00; lower is a better balance). COVID-19 hospital admissions: <b>' + fmt(R.parts.admissions.you) + '</b> against ' + fmt(R.parts.admissions.real) + ' in reality. <button class="small" id="btnCovidParts" aria-expanded="' + (showParts ? 'true' : 'false') + '">' + (showParts ? 'Hide the six parts' : 'Show the six parts of the score') + '</button></p>'
    + '<div id="covidPartsBox"' + (showParts ? '' : ' hidden') + '><table id="covidParts"><tr><th></th><th>Yours</th><th>As happened</th><th>Ratio</th><th>Weight</th></tr>' + PARTS.map(p => { const q = R.parts[p[0]]; return '<tr><td>' + p[1] + (p[0] === 'admissions' ? '<br><span class="soft">range ' + fmt(q.low) + ' to ' + fmt(q.high) + '</span>' : '') + '</td><td>' + p[2](q.you) + '</td><td>' + p[2](q.real) + '</td><td>x' + q.ratio.toFixed(2) + '</td><td>' + pc(w[p[0]] || D.n('cv_w_other')) + '</td></tr>'; }).join('') + '</table>'
    + '<p class="soft">Each part is a ratio to what really happened; the score is their weighted sum. The weights are a value judgement (grade D), not evidence: admissions count ' + pc(w.admissions) + ' and each of the other five ' + pc(D.n('cv_w_other')) + '. Someone who weighed schools or the economy more heavily would score the same measures differently.</p><p class="soft" id="covidHindsight">Decisions in 2020 were made quickly, without what is known now. This compares runs of a model, not the people who made those decisions.</p></div>'
    + quarters(R.P) + '<div id="outbreakReport">' + X.covidFacts(true) + '</div>'
    + '<p class="soft">Tap a hospital to see its day. Press Change the measures to try again.</p>';
  $('btnCovidParts').onclick = () => { showParts = !showParts; X.draw(); }; }
X.modes.covid = { start() {
  X.load(M.network(D, state.seed || 1), true); state.history = []; state.outbreak = 'covid'; choice = M.REAL(); result = null; open = {};
  X.showStrip('<span id="outbreakNote">' + esc(X.outbreakNote.covid) + '</span>');
  ['btnToday', 'btnClear', 'btnUndo', 'budget', 'wages'].forEach(k => { $(k).hidden = true; });
  X.planPanel = panel; X.noMoving = true; X.siteClick = () => { X.say('The hospitals are fixed in this mode. Choose the measures instead.'); return true; };
  X.lastDayOf = () => !state.run ? 0 : Math.min(state.run.log.days - 1, D.n('covid_start_day') + D.n('covid_weeks') * 7 - 1); // the replay ends with the real data (May 2022), not at the end of the year
  X.playLabel = 'Run these measures'; X.backLabel = 'Change the measures'; X.noFirstStop = true;
  X.saveState = () => ({ choice });
  // real dates: day covid_start_day of the run is the first week of the real data
  const t0 = Date.parse(D.figures[C.FIGMAP.cv_replay_week1].value + 'T00:00:00Z'), d0 = D.n('covid_start_day');
  X.dateLabel = d => new Date(t0 + (d - d0) * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  X.playMode = () => { X.playBusy(true);
    setTimeout(() => { result = M.play(D, choice, { seed: state.seed, keep: e => e.t !== 'grp' }); X.playBusy(false);
      const log = X.addToLog(X.newLog(result.res.summary.years * 365), result.res.events); state.day0 = Math.max(0, D.n('covid_start_day') - 28); X.startReplay(result.res, log); }, 30); };
  X.replayPanel = box => { if (state.sel && !state.report) { X.dayPanel(box); const b = document.createElement('button'); b.textContent = 'Show report'; b.onclick = () => { state.sel = null; state.report = true; X.draw(); }; box.appendChild(b); return; }
    if (state.report) return report(box); box.innerHTML = '<h2>' + X.dateLabel(state.day) + '</h2><p>The pandemic under your measures. Tap a hospital to see its day; Skip to end shows the report.</p>'; };
  X.onEnd = () => { state.report = true; };
}, resume(extra) { if (extra && extra.choice) choice = Object.assign(M.REAL(), extra.choice); } };
})();

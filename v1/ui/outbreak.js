// Layer 7: an outbreak on the page (COVID-19, the long case under Seven Days). NI today faces the same one.
// COVID-19 is real: one factual line in a strip, the Inquiry is quoted as the Inquiry's own words, real deaths are stated once
// with their source, and nothing counts deaths on screen (golden rule 4).
(function () {
'use strict';
const C = window.CatchmentV1, X = window.CatchmentV1UI, D = X.D, state = X.state, fmt = X.fmt, $ = id => document.getElementById(id);
state.outbreak = '';
X.specExtra.push(spec => { if (state.outbreak) spec.outbreak = state.outbreak; });
X.loadExtra.push(spec => { state.outbreak = spec.outbreak || ''; const s = $('outbreak'); if (s) s.value = state.outbreak; });
// One short factual line per outbreak, in a small strip above the map (never over the controls). No dedication (Matt, 3 Dec 2026).
const NOTE = { covid: 'Replays COVID-19 hospital admissions in Northern Ireland, week by week, February 2020 to May 2022, using published data.' };
X.outbreakNote = NOTE;
X.showStrip = html => { const s = $('strip'); s.innerHTML = html; s.hidden = !html; };
// the real facts, stated once with their sources (shared by the Design outbreak report and the COVID measures game)
X.covidFacts = inGame => { const q = D.figures.v1_covid_inquiry_quote; return '<p id="covidFacts">The UK COVID-19 Inquiry\'s summary of the pandemic\'s impact on healthcare: "' + q.value + '" (Module 3, ' + q.year_or_period + ').</p>'
    + '<p class="soft">Real NI peaks for comparison: ' + fmt(D.n('covid_peak_inpatients_jan2021')) + ' COVID patients in hospital on 13 January 2021, ' + fmt(D.n('covid_peak_icu_jan2021')) + ' in intensive care on 24 January 2021, when NI had opened ' + fmt(D.n('covid_icu_beds_peak')) + ' intensive care beds against about ' + fmt(D.n('par_icu_beds')) + ' normally. ' + (inGame ? 'Here intensive care grows as you choose under Extra intensive care.' : 'The game keeps your intensive care at the size you built.') + '</p>'; };
const before = X.reportExtra;
X.reportExtra = R => { const s = R.res.summary, o = s.outbreak, p = R.res.par.outbreak; if (!o) return before ? before(R) : '';
  const q = D.figures.v1_covid_inquiry_quote, real = o.kind === 'covid';
  let h = '<div id="outbreakReport"><h3>Outbreak: ' + o.label + '</h3><p class="soft" id="outbreakLine">' + NOTE[o.kind] + '</p>'
    + '<p>At its peak, ' + fmt(o.peak_in_hospital) + ' outbreak patients were in hospital at once in your system (NI today\'s network: ' + fmt(p.peak_in_hospital) + '), ' + fmt(o.peak_in_icu) + ' of them in intensive care. '
    + (o.icu_refused ? fmt(o.icu_refused) + ' needed intensive care when none was free and were cared for on general wards (NI today: ' + fmt(p.icu_refused) + '). ' : '')
    + 'The grades show what the outbreak did to everyone else who needed the system: their waits, their care and its cost.</p>';
  if (real) h += X.covidFacts();
  return (before ? before(R) : '') + h + '</div>'; };
})();

// Layer 7: Outbreak mode on the page. Choose an outbreak before playing; NI today faces the same one.
// COVID-19 is real: a content note and a dedication come first and again on the report, the Inquiry is quoted as the Inquiry's
// own words, real deaths are stated once with their source, and nothing counts deaths on screen (golden rule 4).
(function () {
'use strict';
const C = window.CatchmentV1, X = window.CatchmentV1UI, D = X.D, state = X.state, fmt = X.fmt, $ = id => document.getElementById(id);
state.outbreak = '';
X.specExtra.push(spec => { if (state.outbreak) spec.outbreak = state.outbreak; });
X.loadExtra.push(spec => { state.outbreak = spec.outbreak || ''; const s = $('outbreak'); if (s) s.value = state.outbreak; });
const NOTE = { covid: '<b>Content note.</b> This scenario replays the COVID-19 pandemic in Northern Ireland using real hospital admissions, week by week, from February 2020 to May 2022. It does not show or count deaths from COVID-19. <b>Dedicated</b> to everyone in Northern Ireland who died during the pandemic, to those who mourn them, and to the health and social care staff who cared for them.',
  plague: '<b>A what-if.</b> Pneumonic plague arriving in Northern Ireland today. The Black Death killed somewhere between a third and 60% of Europe\'s people in 1347 to 1351, reaching Ireland in 1348; that history does not apply now. Plague is treatable with antibiotics, and contact tracing with preventive antibiotics stopped nearly every modern outbreak. The game does not count deaths from it.',
  wnv: '<b>A what-if under a warming climate.</b> West Nile virus is carried by mosquitoes, not passed between people. It was first found in UK mosquitoes in 2023; Ireland\'s commonest mosquito can carry it, but Ireland is free of it today. Seasons here are sized from Greece\'s first outbreak in 2010. The game does not count deaths from it.' };
// the choice sits in the header, beside Play
const sel = document.createElement('select'); sel.id = 'outbreak'; sel.setAttribute('aria-label', 'Outbreak');
sel.innerHTML = '<option value="">No outbreak</option>' + Object.keys(C.OUTBREAKS).map(k => '<option value="' + k + '">Outbreak: ' + C.OUTBREAKS[k].label + '</option>').join('');
const play = $('btnPlay'); play.parentNode.insertBefore(sel, play);
sel.onchange = () => { state.outbreak = sel.value; const b = $('banner'); if (state.outbreak && state.mode === 'plan') { b.hidden = false; b.innerHTML = '<span id="outbreakNote">' + NOTE[state.outbreak] + '</span> <button class="small" id="noteOk">Continue</button>'; $('noteOk').onclick = () => { b.hidden = true; }; } else b.hidden = true; X.draw(); };
const before = X.reportExtra;
X.reportExtra = R => { const s = R.res.summary, o = s.outbreak, p = R.res.par.outbreak; if (!o) return before ? before(R) : '';
  const q = D.figures.v1_covid_inquiry_quote, real = o.kind === 'covid';
  let h = '<div id="outbreakReport"><h3>Outbreak: ' + o.label + '</h3><p class="soft">' + NOTE[o.kind] + '</p>'
    + '<p>At its peak, ' + fmt(o.peak_in_hospital) + ' outbreak patients were in hospital at once in your system (NI today\'s network: ' + fmt(p.peak_in_hospital) + '), ' + fmt(o.peak_in_icu) + ' of them in intensive care. '
    + (o.icu_refused ? fmt(o.icu_refused) + ' needed intensive care when none was free and were cared for on general wards (NI today: ' + fmt(p.icu_refused) + '). ' : '')
    + 'The grades show what the outbreak did to everyone else who needed the system: their waits, their care and its cost.</p>';
  if (real) h += '<p id="covidFacts">In reality, ' + fmt(D.n('covid_deaths_registered')) + ' deaths with COVID-19 mentioned on the death certificate were registered in Northern Ireland by 23 June 2023 (NISRA). The UK COVID-19 Inquiry\'s summary of the pandemic\'s impact on healthcare: "' + q.value + '" (Module 3, ' + q.year_or_period + ').</p>'
    + '<p class="soft">Real NI peaks for comparison: ' + fmt(D.n('covid_peak_inpatients_jan2021')) + ' COVID patients in hospital on 13 January 2021, ' + fmt(D.n('covid_peak_icu_jan2021')) + ' in intensive care on 24 January 2021, when NI had opened ' + fmt(D.n('covid_icu_beds_peak')) + ' intensive care beds against about ' + fmt(D.n('par_icu_beds')) + ' normally. The game keeps your intensive care at the size you built.</p>';
  return (before ? before(R) : '') + h + '</div>'; };
})();

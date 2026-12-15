// A run that starts in a past year. Northern Ireland mode runs 2016/17 to 2025/26, so its system file carries
//   "clock": { "start": 2016, "doy0": 90 }      the run's first day is 1 April 2016 (day 90 of the calendar year)
// and may carry, year by year: "budget": { "running": [...], "capital": [...] } (£m, from the bank's real budgets),
// "path" (the real changes to the network, one list per year) and "events" as a list on their real dates.
// Design mode and every other run have no clock, and nothing here changes them.
(function (C) {
'use strict';
C.clock = spec => (spec && spec.clock && spec.clock.start ? spec.clock : null);
// The label of game year y (0 = the first): a financial year such as 2016/17 when the run has a clock.
C.yearLabel = function (spec, y) { const k = C.clock(spec); if (!k) return 'Year ' + (y + 1); const a = k.start + y; return a + '/' + String(a + 1).slice(2); };
// NI's people in each year of a run with a clock: the bank's mid-2016 estimates (all ages, 65 and over, 85 and over) grow
// evenly to today's age bands over the years between (bank v1_ni_era_years), then carry on with the projections every run uses.
// Each zone keeps today's share of each age group; only NI's totals are published for 2016 (derived, grade C).
// A run may start later than 2016 (the COVID-19 game starts in 2019): its clock's "era_year" says how many years after mid-2016
// its first year is. The list runs at least to today's year, so today's people are always there to compare with.
C.eraPopulation = function (D, years, today, from) { // today(y) -> [six bands] for a zone, y years after today
  from = from || 0; const span = D.n('era_years'), ni = D.bands('pop_bands'), U1 = ni[0] + ni[1] + ni[2], M1 = ni[3] + ni[4], P1 = ni[5];
  const T0 = D.n('era_pop_total'), O0 = D.n('era_pop_65'), P0 = D.n('era_pop_85'), U0 = T0 - O0, M0 = O0 - P0;
  const f = (a, b, t) => a * Math.pow(b / a, t) / b; // share of today's number, t = 0 (2016) to 1 (today)
  const out = []; for (let y = 0; y <= Math.max(years, span - from); y++) { const e = y + from; if (e >= span) { out.push(today(e - span)); continue; } const t = e / span, b = today(0), u = f(U0, U1, t), m = f(M0, M1, t), p = f(P0, P1, t);
    out.push([b[0] * u, b[1] * u, b[2] * u, b[3] * m, b[4] * m, b[5] * p]); }
  return { byYear: out, todayIdx: Math.max(0, span - from) };
};
// The yearly running budget of a run: the real budgets a system file carries (by game year), or the Design mode's.
C.runningBudgetOf = function (spec, D, day) { const b = spec && spec.budget && spec.budget.running; if (!b) return C.runningBudget(D);
  return b[Math.max(0, Math.min(b.length - 1, Math.floor(Math.max(0, day || 0) / C.UNITS.daysPerYear)))]; };
// Staff who exist at the start: a system file with a clock says who was there then; otherwise today's.
C.staffExistingOf = (spec, D) => (spec && spec.staff && spec.staff.existing) || C.staffExisting(D);
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

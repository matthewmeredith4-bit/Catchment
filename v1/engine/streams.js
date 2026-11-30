// Patient streams: who arrives, how often, and which service they need first. No numbers here, only bank keys.
// rate.plus / rate.minus: age-band rates per 1,000 people a year, added and taken away.
// rate.all: one rate per 1,000 people of all ages.  rate.band: the rate applies to one age band only.
// seasonal: follows the winter/summer swing in emergency admissions (rule R29).
// entry: the service the group needs first. A node type that offers that service takes them in.
(function (C) {
'use strict';
C.STREAMS = [
  { id: 'minor', label: 'Walk-in A&E visit, sent home', rate: { plus: ['rate_ed'], minus: ['rate_emergency_adm'] }, entry: 'ed' },
  { id: 'admit', label: 'Emergency admission', rate: { plus: ['rate_emergency_adm'], minus: ['rate_stroke', 'rate_stemi', 'rate_trauma'] }, seasonal: true, entry: 'ed' },
  { id: 'planned', label: 'Planned inpatient stay', rate: { plus: ['rate_planned_inpatient'] }, entry: 'planned' }
];
C.stream = id => C.STREAMS.find(s => s.id === id);
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

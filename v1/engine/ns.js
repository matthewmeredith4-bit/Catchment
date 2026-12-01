// Catchment v1 engine namespace. Every engine file adds to this one object, so the same files run
// headless in Node (require('./engine')) and in a browser (script tags, in the order listed in index.js).
(function (root) {
'use strict';
const C = {
  // Units, not balance figures: days in a year, and rates quoted per 1,000 people.
  UNITS: { daysPerYear: 365, daysPerWeek: 7, financialYearStartDoy: 90, // 1 April: 31 + 28 + 31 days after 1 January
   perThousand: 1000, minPerHour: 60, hoursPerDay: 24 },
  nodeTypes: {},
  // The day runs through these phases in order; a node type implements whichever it needs.
  phases: ['calendar', 'staffing', 'discharge', 'demand', 'primary', 'dispatch', 'emergency', 'admit', 'transfer', 'elective', 'close'],
  // Adding a new part of the health system = one registerNode call (plus its rows in the data bank).
  registerNode(type, def) { def.type = type; C.nodeTypes[type] = def; }
};
if (typeof module !== 'undefined') module.exports = C; else root.CatchmentV1 = C;
})(typeof window !== 'undefined' ? window : globalThis);

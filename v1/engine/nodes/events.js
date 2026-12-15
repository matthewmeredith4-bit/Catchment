// Events (Layer 6): shocks that really happen to NI's health system, at the rates and sizes the bank gives.
// The schedule comes from its own random stream seeded from the run's seed, so a design and NI today (graded against each
// other with the same seed) face exactly the same events. Each event is logged when it starts ('event') with what it does.
// A system file can switch them off with "events": "off" (used by the checks; not a player choice).
(function (C) {
'use strict';
const DAY = { dec1: 334, nov1: 304, oct1: 273, feb28: 58, mar31: 89, jan15: 14 };   // day of the year (0 = 1 January)
C.EVENTS = {
  flu: { label: 'A severe flu winter', text: 'Flu peaks sharply: more emergency admissions and intensive care for a few weeks.' },
  norovirus: { label: 'Norovirus closes a ward', text: 'Winter vomiting bug: a ward closes to new patients until the outbreak is over.' },
  strike: { label: 'Industrial action', text: 'A strike day: emergency care is covered, but many planned operations are cancelled.' },
  cyber: { label: 'Cyber attack on hospital systems', text: 'Hospital computer systems are attacked: planned work runs at half speed for months while systems are rebuilt.' },
  storm: { label: 'Red-warning storm', text: 'A red-warning storm: one trust cancels its planned operations for the day.' },
  buy_ops: { label: 'Extra operations bought', text: 'Extra theatre sessions and independent-sector operations, paid for one year, treat the longest waits on the planned-surgery list.' },
  pause: { label: 'Planned operations paused', text: 'Non-urgent planned operations are paused to free beds and staff. Every one put off stays on the waiting list.' },
  budget: { label: 'In-year cost pressures', text: 'Unfunded cost pressures appear mid-year: less money is left for escalation beds.' }
};
C.registerNode('events', {
  auto: true,
  create(cfg, sim) { sim.ev = { mult: {}, planned: {}, closed: {} }; return { list: [], active: [], off: sim.spec.events === 'off', scripted: Array.isArray(sim.spec.events) ? sim.spec.events : null }; },
  // the schedule is drawn once the hospitals exist (norovirus outbreaks scale with the design's beds)
  ready(node, sim) {
    const D = sim.D; if (node.off) return;
    // norovirus has its own stream: its outbreaks scale with the design's beds, and must not shift the draws for the other events
    const noro = C.makeRng(((sim.spec.seed || 1) * 6151 + 15485863) >>> 0), rng = C.makeRng(((sim.spec.seed || 1) * 7919 + 104729) >>> 0), Y = C.UNITS.daysPerYear, between = (a, b) => a + Math.floor(rng.next() * (b - a + 1));
    const add = (type, start, days, extra) => { if (start >= 0 && start < sim.days) node.list.push(Object.assign({ type, start, end: start + days }, extra || {})); };
    // a system file with a clock lists its events on their real dates (Northern Ireland mode); only norovirus, which comes every winter, is still drawn
    if (node.scripted) node.scripted.forEach(e => add(e.type, e.start, e.days || 1, { label: e.label, text: e.text, pick: e.pick == null ? 0.5 : e.pick, note: e.type === 'note' }));
    for (let y = 0; y < sim.years; y++) { const y0 = y * Y;
      if (!node.scripted && rng.next() < D.n('ev_flu_per_year')) add('flu', y0 + between(DAY.dec1, DAY.dec1 + 45), Math.round(D.n('ev_flu_weeks') * C.UNITS.daysPerWeek));
      // norovirus: every winter, enough one-ward outbreaks to lose the bank's share of winter bed-days
      const beds = sim.nodes.reduce((a, h) => a + (h.type === 'hospital' ? h.general.beds : 0), 0), winter = DAY.mar31 + 1 + (Y - DAY.nov1);
      const outbreaks = Math.round(beds * winter * D.n('ev_noro_bed_days_share') / (D.n('ev_noro_ward_beds') * D.n('ev_noro_days')));
      for (let k = 0; k < outbreaks; k++) { const s = DAY.nov1 + Math.floor(noro.next() * winter) - sim.doy0; add('norovirus', y0 + s, D.n('ev_noro_days'), { pick: noro.next() }); }
      if (node.scripted) continue;
      const strikes = rng.poisson(D.n('ev_strike_days_per_year')); for (let k = 0; k < strikes; k++) add('strike', y0 + between(0, Y - 1), 1);
      if (rng.next() < D.n('ev_cyber_per_year')) add('cyber', y0 + between(0, Y - 1), Math.round(D.n('ev_cyber_weeks') * C.UNITS.daysPerWeek));
      if (rng.next() < D.n('ev_storm_per_year')) { const s = rng.next() < 0.5 ? between(DAY.oct1, Y - 1) : between(0, DAY.feb28); add('storm', y0 + s, D.n('ev_storm_days'), { pick: rng.next() }); }
      if (rng.next() < D.n('ev_budget_per_year')) add('budget', y0 + DAY.oct1, 1);
    }
    // measures the player ordered (Northern Ireland mode): a pause in planned operations
    (sim.spec.measures || []).forEach(m => add(m.type, m.start, m.days));
    node.list.sort((a, b) => a.start - b.start);
  },
  // Each day: start the events due today, end the ones that are over, and set what they do for the rest of the day.
  staffing(node, sim) {
    if (node.off || sim.warm) return; const D = sim.D, d = sim.day, hs = sim.nodes.filter(n => n.type === 'hospital');
    // a run rebuilt part-way through (Northern Ireland mode) picks up the events still going on, without announcing them again
    const resumed = node.resume === d; if (resumed) node.resume = null;
    node.list.forEach(e => { if (!(e.start === d || (resumed && e.start < d && e.end > d))) return; const quiet = e.start !== d, ev = C.EVENTS[e.type] || {}, o = { name: e.type, label: e.label || ev.label, text: e.text || ev.text, until: e.end - 1 };
      if (e.type === 'norovirus') { const cand = hs.filter(h => h.general.beds >= 4 * D.n('ev_noro_ward_beds')); /* a ward of a hospital with several, as real outbreaks close a ward or bay */ if (!cand.length) return; e.at = cand[Math.floor(e.pick * cand.length)].id; o.at = e.at; o.beds = D.n('ev_noro_ward_beds'); }
      if (e.type === 'storm') { const trusts = Array.from(new Set(hs.map(h => h.trust))).sort(); e.trust = trusts[Math.floor(e.pick * trusts.length)]; o.trust = e.trust; }
      if (quiet) { if (e.type !== 'norovirus' || e.at) node.active.push(e); return; }
      if (e.type === 'budget' && sim.money) { const cut = C.runningBudgetOf(sim.spec, D, d) * D.n('ev_budget_unfunded_share'); sim.money.left -= cut; o.escalation_money_cut_m = Math.round(cut); }
      if (e.type === 'flu') o.admissions_rise = D.n('ev_flu_admission_rise');
      sim.emit('event', o); sim.tally('events_' + e.type, 1); node.active.push(e); });
    node.active = node.active.filter(e => e.end > d);
    const E = sim.ev; E.mult = {}; E.planned = {}; const closed = {};
    node.active.forEach(e => {
      if (e.type === 'flu') { ['admit', 'icu'].forEach(s => { E.mult[s] = (E.mult[s] || 1) * (1 + D.n('ev_flu_admission_rise')); }); }
      if (e.type === 'norovirus' && e.at) closed[e.at] = (closed[e.at] || 0) + D.n('ev_noro_ward_beds');
      if (e.type === 'pause') hs.forEach(h => { E.planned[h.id] = (E.planned[h.id] == null ? 1 : E.planned[h.id]) * (1 - D.n('ev_strike_planned_cut')); });
      if (e.type === 'strike') hs.forEach(h => { E.planned[h.id] = (E.planned[h.id] == null ? 1 : E.planned[h.id]) * (1 - D.n('ev_strike_planned_cut')); });
      if (e.type === 'cyber') hs.forEach(h => { E.planned[h.id] = (E.planned[h.id] == null ? 1 : E.planned[h.id]) * D.n('ev_cyber_planned_share'); });
      if (e.type === 'storm') hs.forEach(h => { if (h.trust === e.trust) E.planned[h.id] = 0; });
    });
    // ward closures: beds closed to new patients (the patients already there stay until they go home)
    const absent = (sim.ob && sim.ob.absent) || 0; let away = 0; if (absent > 0) hs.forEach(h => { const k = Math.round(h.general.beds * absent); closed[h.id] = (closed[h.id] || 0) + k; away += k; }); // staff absence in a COVID-19 wave (outbreak.js)
    if (away) sim.tally('absence_closed_bed_days', away);
    hs.forEach(h => { const was = h.closedBeds || 0, now = Math.min(closed[h.id] || 0, h.general.beds); if (now !== was) { h.general.staffed = Math.max(0, h.general.staffed + was - now); h.closedBeds = now; } });
    E.closedTotal = hs.reduce((a, h) => a + (h.closedBeds || 0), 0); if (E.closedTotal - away > 0) sim.tally('noro_closed_bed_days', E.closedTotal - away);
  }
});
})(typeof module !== 'undefined' ? require('../ns') : window.CatchmentV1);

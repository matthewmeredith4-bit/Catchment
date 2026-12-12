// The planned-surgery waiting list, added up across NI. Each hospital with theatres keeps its own list (nodes/hospital.js);
// planned work with no hospital to book it (a design with no theatres) waits here.
(function (C) {
'use strict';
C.registerNode('waiting_list', {
  auto: true,
  create(cfg, sim) { const node = { orphan: 0, ends: [], start: 0 }; sim.waitingList = node; return node; },
  ready(node, sim) { const hs = sim.nodes.filter(n => n.type === 'hospital'); node.hosp = hs;
    if (!hs.some(h => h.theatres > 0)) node.orphan = sim.spec.list_start != null ? +sim.spec.list_start : sim.D.n('list_start'); },
  total(node, sim) { const un = k => (sim.stats['unmet_' + k] || { total: 0 }).total; return node.orphan + un('planned') + un('daycase') + node.hosp.reduce((a, h) => a + h.list.stay + h.list.day, 0); },
  close(node, sim) { const n = this.total(node, sim); if (sim.day === 0) node.start = n; sim.tally('list_days', n);
    const ops = node.hosp.reduce((a, h) => { const o = (h.day && h.day.ops) || [0, 0, 0]; a[0] += o[0]; a[1] += o[1]; a[2] += o[2]; return a; }, [0, 0, 0]);
    sim.emit('list', { n: Math.round(n), stays_done: ops[0], day_cases_done: ops[1], cancelled_for_beds: ops[2] });
    if (!sim.warm && (sim.day + 1) % sim.daysPerYear === 0) node.ends.push(Math.round(n)); node.last = n; }
});
})(typeof module !== 'undefined' ? require('../ns') : window.CatchmentV1);

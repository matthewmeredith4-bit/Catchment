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
  // Spare theatre time is offered to patients waiting elsewhere: once a week, a hospital with less than a few weeks of work
  // booked takes the next patients from the hospitals with the most (NI's regional day procedure centres and regional
  // prioritisation work this way). Without it a hospital whose own list ran dry would leave its theatres idle while lists
  // elsewhere grew. Stays only go to hospitals with beds; each hospital keeps at least the same weeks of work.
  pool(node, sim) { const D = sim.D, W = D.n('list_pool_weeks') * 7, sh = D.n('planned_surgical_share'), dcs = D.n('day_case_share'), hs = node.hosp.filter(h => h.theatres > 0);
    if (hs.length < 2) return;
    [['stay', h => h.general.beds + h.surgical.beds > 0 ? C.electiveCap(h, D) * (1 - dcs) / sh : 0], ['day', h => C.electiveCap(h, D) * dcs]].forEach(([k, capOf]) => {
      const rows = hs.map(h => { const c = capOf(h) * W; return { h, room: c > 0 ? Math.max(0, Math.floor(c - h.list[k])) : 0, spare: Math.max(0, Math.floor(h.list[k] - c)) }; });
      const room = rows.reduce((a, r) => a + r.room, 0), spare = rows.reduce((a, r) => a + r.spare, 0), move = Math.min(room, spare); if (move <= 0) return;
      let took = 0; rows.forEach(r => { const t = Math.min(r.spare, Math.round(move * r.spare / spare)); r.h.list[k] -= t; took += t; });
      const to = rows.filter(r => r.room > 0).sort((a, b) => b.room - a.room); let left = took;
      to.forEach((r, i) => { const g = i === to.length - 1 ? left : Math.min(left, Math.round(took * r.room / room)); r.h.list[k] += g; left -= g; }); }); },
  // Operations bought with one-off money (a waiting list initiative: extra sessions and the independent sector, rule R30):
  // each day of the measure takes its share of the year's number off the longest lists, at the bank's cost a patient,
  // paid from this year's running money. They add no lasting capacity.
  buy(node, sim) { if (sim.warm) return; const ms = (sim.spec.measures || []).filter(m => m.type === 'buy_ops' && sim.day >= m.start && sim.day < m.start + m.days); if (!ms.length) return;
    node.buyCarry = (node.buyCarry || 0) + ms.reduce((a, m) => a + m.n / m.days, 0); const want = Math.floor(node.buyCarry); node.buyCarry -= want; if (want <= 0) return;
    const hs = node.hosp.filter(h => h.list.stay + h.list.day > 0), total = hs.reduce((a, h) => a + h.list.stay + h.list.day, 0) + node.orphan; if (total <= 0) return;
    // shared in proportion to each list (whole operations; the remainder to the longest lists)
    const share = hs.map(h => { const q = want * (h.list.stay + h.list.day) / total; return { h, n: Math.floor(q), r: q % 1 }; }); let rest = Math.min(want, total - node.orphan) - share.reduce((a, x) => a + x.n, 0);
    share.slice().sort((a, b) => b.r - a.r).forEach(x => { if (rest > 0) { x.n++; rest--; } });
    let done = 0; share.forEach(({ h, n }) => { const L = h.list, mine = Math.min(L.stay + L.day, n), st = Math.min(L.stay, Math.round(mine * L.stay / (L.stay + L.day))), dc = Math.min(L.day, mine - st); L.stay -= st; L.day -= dc; done += st + dc; });
    const orph = Math.min(node.orphan, Math.max(0, want - done)); node.orphan -= orph; done += orph;
    const cost = done * sim.D.n('wli_cost_per_patient') / 1e6; sim.tally('planned_bought', done); sim.tally('cost_bought_operations', cost); if (sim.money) sim.money.left -= cost; },
  close(node, sim) { if ((sim.day + 1) % 7 === 0) this.pool(node, sim); this.buy(node, sim); const n = this.total(node, sim); if (sim.day === 0) node.start = n; sim.tally('list_days', n);
    const ops = node.hosp.reduce((a, h) => { const o = (h.day && h.day.ops) || [0, 0, 0]; a[0] += o[0]; a[1] += o[1]; a[2] += o[2]; return a; }, [0, 0, 0]);
    sim.emit('list', { n: Math.round(n), stays_done: ops[0], day_cases_done: ops[1], cancelled_for_beds: ops[2] });
    if (!sim.warm && (sim.day + 1) % sim.daysPerYear === 0) node.ends.push(Math.round(n)); node.last = n; }
});
})(typeof module !== 'undefined' ? require('../ns') : window.CatchmentV1);

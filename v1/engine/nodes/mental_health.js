// Mental health (Layer 5). People in a mental health crisis come to A&E (real NI presentations, bank v1_mh_crisis_ed_*).
// Some need a psychiatric bed. NI's mental health beds are one pool, nearly always full; when no bed is free the person
// waits in A&E, taking up a space. Community crisis teams treat people at home, so fewer need a bed at all (Johnson et al.
// 2005: 22% admitted with a crisis team against 59% without). Teams are placed by area and staffed from the nurse pool.
(function (C) {
'use strict';
C.registerNode('mh_team', {
  create(cfg, sim) { const zi = sim.zoneIndex(cfg.zone), z = sim.zones[zi];
    const node = { id: 'mh_' + z.id, name: z.name + ' crisis team', lon: z.lon, lat: z.lat, zone: zi, teams: +cfg.teams || 0, fill: 1 }; node.describe = () => node.teams + ' crisis teams'; return node; }
});
// Teams needed to reach everyone in crisis: today's teams over today's coverage (both estimates in the bank).
C.mhFullTeams = D => D.n('par_mh_teams') / D.n('mh_coverage_today');
// Psychiatric admissions in an area, against NI today, for a given share of people in crisis reached by a team.
C.mhAdmitRatio = (D, coverage) => { const cut = 1 - D.n('mh_crisis_team_admit_ratio'); return (1 - Math.min(1, coverage) * cut) / (1 - D.n('mh_coverage_today') * cut); };
C.registerNode('mental_health', {
  auto: true,
  create(cfg, sim) { const D = sim.D, node = { beds: C.makeBucket(D.n('mh_beds'), D.n('mh_los_days')), ratio: {}, coverage: {}, next: -1e9 }; sim.mh = node;
    node.beds.occ = Math.min(node.beds.beds, Math.round(D.n('mh_admissions_year') * D.n('mh_los_days') / C.UNITS.daysPerYear)); // start as full as NI's beds really are (a 7-week stay would take the warm-up to fill)
    // a hospital asks for a psychiatric bed for k people; returns how many got one
    node.request = (k, zone) => { const got = C.bucketAdmit(node.beds, k); C.nodeTypes.mental_health.admitted(node, sim, got, zone); return got; }; node.ratioFor = zone => node.ratio[sim.zones[zone].lgd] || 1; return node; },
  ready(node, sim) { node.teams = sim.nodes.filter(n => n.type === 'mh_team' && n.teams > 0); node.hosp = sim.nodes.filter(n => n.type === 'hospital' && n.ed.spaces > 0);
    const D = sim.D, tot = sim.zones.reduce((a, z) => a + z.pop, 0); node.popShare = {}; sim.zones.forEach(z => { node.popShare[z.lgd] = (node.popShare[z.lgd] || 0) + z.pop / tot; });
    // admissions that do not start in A&E (arranged by community services): the rest of NI's real admissions
    node.other = (D.n('mh_admissions_year') - D.n('mh_crisis_ed_year') * D.n('mh_psych_admit_share')) / C.UNITS.daysPerYear; },
  calendar(node, sim) { if (sim.day < node.next) return; node.next = sim.day < 0 ? 0 : sim.day + sim.D.n('staff_review_days');
    // coverage by council area: its teams (as far as they are staffed) against the teams its share of NI's people would need
    const D = sim.D, full = C.mhFullTeams(D), have = {}; node.teams.forEach(t => { const l = sim.zones[t.zone].lgd; have[l] = (have[l] || 0) + t.teams * t.fill; });
    // diminishing returns (bank v1_mh_team_reach_model): each extra team reaches the same share of the people still unreached
    let cov = 0; Object.keys(node.popShare).forEach(l => { const today = D.n('par_mh_teams') * node.popShare[l], c0 = D.n('mh_coverage_today');
      const c = D.n('mh_team_reach_model') ? 1 - Math.pow(1 - c0, (have[l] || 0) / today) : Math.min(1, (have[l] || 0) / (full * node.popShare[l])); node.coverage[l] = c; node.ratio[l] = C.mhAdmitRatio(D, c); cov += c * node.popShare[l]; });
    node.cover = cov; node.niRatio = Object.keys(node.popShare).reduce((a, l) => a + node.ratio[l] * node.popShare[l], 0); },
  // Start of the day: beds free up; people waiting in A&E get them first, then admissions arranged from the community.
  discharge(node, sim) { C.bucketDischarge(node.beds, sim.rng);
    let moved = 0; for (const h of node.hosp) { if (!h.mhWait) continue; const k = C.bucketAdmit(node.beds, h.mhWait); h.mhWait -= k; moved += k; this.admitted(node, sim, k, h.zone); }
    const want = sim.rng.poisson(node.other * (node.niRatio || 1)), got = C.bucketAdmit(node.beds, want); node.today = { from_ae: moved, other: got, no_bed: want - got };
    if (want - got) sim.tally('mh_no_bed_community', want - got); },
  // The floor: every psychiatric admission from A&E waits there at least v1_mh_ed_wait_min_days (assessment, finding the bed,
  // transport), however many beds or teams there are. Counted when the bed is found; waits for a full ward (mhWait) come on top.
  // On top of the floor, the wait grows as the beds fill (a queueing shape, rho / (1 - rho), the scale fitted so NI today averages
  // Belfast Trust's 12 hours per admission).
  admitted(node, sim, n, zone) { if (n <= 0) return; const D = sim.D, rho = Math.min(0.99, node.beds.occ / Math.max(1, node.beds.beds));
    sim.tally('mh_wait_days', n * (D.n('mh_ed_wait_min_days') + D.n('mh_wait_scale_days') * rho / (1 - rho)), zone); sim.tally('mh_ed_admissions', n, zone); },
  close(node, sim) { const waiting = node.hosp.reduce((a, h) => a + (h.mhWait || 0), 0); sim.tally('mh_wait_days', waiting); sim.tally('mh_queue_days', waiting); sim.tally('mh_bed_days', node.beds.occ);
    sim.emit('mh', { beds: [node.beds.occ, node.beds.beds], waiting_in_ae: waiting, coverage: +(node.cover || 0).toFixed(3) });
    if (waiting > 0) sim.first('mh_waiting', { waiting_in_ae: waiting, beds_full: node.beds.occ >= node.beds.beds }); }
});
})(typeof module !== 'undefined' ? require('../ns') : window.CatchmentV1);

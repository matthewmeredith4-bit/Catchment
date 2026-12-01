// GP practices. They handle demand that would otherwise turn up at A&E.
// Each zone's people see their own practice first, then any practice in reach with room. Of those who cannot get an
// appointment, a share go to A&E instead. More GP capacity than today trims A&E visits a little (rule R17, capped).
(function (C) {
'use strict';
C.registerNode('gp_practice', {
  create(cfg, sim) { const zi = sim.zoneIndex(cfg.zone), z = sim.zones[zi];
    const node = { id: 'gp_' + z.id, name: z.name + ' GP practices', lon: z.lon, lat: z.lat, zone: zi, gps: +cfg.gps || 0, fill: 1 };
    node.mins = sim.minsFrom(z.lon, z.lat); node.describe = () => node.gps + ' GPs'; return node; }
});
C.registerNode('primary_care', {
  auto: true,
  create(cfg, sim) { const node = { off: !!cfg.off, snap: { seen: 0, unmet: 0, to_ae: 0 }, extra: sim.zones.map(() => 0), cut: sim.zones.map(() => 0) }; sim.primary = node; return node; },
  ready(node, sim) { const reach = sim.D.n('gp_reach_min');
    node.practices = sim.nodes.filter(n => n.type === 'gp_practice' && n.gps > 0); node.own = sim.zones.map((z, zi) => node.practices.find(p => p.zone === zi));
    node.near = sim.zones.map((z, zi) => node.practices.filter(p => p.zone !== zi && p.mins[zi] <= reach).sort((a, b) => a.mins[zi] - b.mins[zi])); },
  staffing(node, sim) {
    if (node.off) return; // a test system can switch primary care off (settings.primary_care.off)
    const D = sim.D, perDay = 1 / C.UNITS.daysPerYear, perGp = D.n('gp_consults_per_gp') * perDay, Z = sim.zones;
    // Pharmacy First (one policy switch): pharmacies take some minor illness off GPs. NI has it today, so today's GP workload is
    // already net of it; switched off, that work comes back to GPs. Small: NI's own usage, never more than the published ceiling.
    const on = !!(sim.spec.policies || {}).pharmacy_first, niPop = Z.reduce((a, z) => a + z.pop, 0), shifted = Math.min(D.n('pharmacy_gp_ceiling'), D.n('pharmacy_first_consults') * D.n('pharmacy_first_gp_share') / (D.n('gp_consults_per_person') * niPop));
    const perPerson = D.n('gp_consults_per_person') * perDay * (on ? 1 : 1 / (1 - shifted)); node.pharmacy = { on, shifted };
    if (on) sim.tally('cost_pharmacy_first', D.n('pharmacy_first_cost') * perDay);
    node.practices.forEach(p => { p.spare = p.gps * p.fill * perGp; });
    const unmet = Z.map((z, zi) => { const need = z.byYear[sim.year].reduce((a, b) => a + b, 0) * perPerson, p = node.own[zi], took = p ? Math.min(need, p.spare) : 0; if (p) p.spare -= took; z._gpNeed = need; return need - took; });
    Z.forEach((z, zi) => { for (const p of node.near[zi]) { if (unmet[zi] <= 1e-9) break; const t = Math.min(unmet[zi], p.spare); p.spare -= t; unmet[zi] -= t; } });
    let seen = 0, miss = 0, toAe = 0, worst = -1;
    Z.forEach((z, zi) => { const p = node.own[zi], u = unmet[zi] > 1e-6 ? unmet[zi] : 0; node.extra[zi] = u * D.n('gp_unmet_to_ae_share');
      node.cut[zi] = !u && p && p.spare > 0 ? Math.min(D.n('gp_effect_cap'), D.n('gp_effect_per_capacity') * p.spare / z._gpNeed) : 0;
      seen += z._gpNeed - u; miss += u; toAe += node.extra[zi]; if (u > 0 && (worst < 0 || u / z._gpNeed > unmet[worst] / Z[worst]._gpNeed)) worst = zi; });
    node.snap = { seen: Math.round(seen), unmet: Math.round(miss), to_ae: Math.round(toAe) };
    if (miss >= 1) sim.first('gp_swamped', { at: Z[worst].id, unmet_today: Math.round(miss), sent_to_ae_today: Math.round(toAe), gps_working: Math.round(node.practices.reduce((a, p) => a + p.gps * p.fill, 0)) });
  },
  close(node, sim) { sim.emit('gp', node.snap); sim.tally('gp_seen', node.snap.seen); sim.tally('gp_unmet', node.snap.unmet); sim.tally('gp_to_ae', node.snap.to_ae); }
});
})(typeof module !== 'undefined' ? require('../ns') : window.CatchmentV1);

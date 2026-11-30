// The simplest possible node: one bucket of beds offering one service. Used by the Layer 0 test system;
// real hospitals (nodes/hospital.js) are built from the same bucket.
(function (C) {
'use strict';
C.registerNode('bucket', {
  create(cfg, sim) {
    const z = sim.zones[sim.zoneIndex(cfg.zone)];
    const node = { id: cfg.id, name: cfg.name || cfg.id, lon: z.lon, lat: z.lat, services: cfg.services, ward: C.makeBucket(cfg.beds, sim.D.n(cfg.los_key || 'los_general')), turned: 0 };
    node.mins = sim.minsFrom(node.lon, node.lat); node.size = {}; cfg.services.forEach(s => { node.size[s] = cfg.beds; });
    cfg.services.forEach(s => sim.offer(s, node));
    node.describe = () => cfg.beds + ' beds';
    node.receive = (g, sm) => { if (cfg.beds_for && cfg.beds_for.indexOf(g.s) < 0) { sm.tally('sent_home', g.n, g.z); return; } // seen and sent home the same day
      const took = C.bucketAdmit(node.ward, g.n), left = g.n - took; sm.tally('admitted', took, g.z);
      if (left) { node.turned += left; sm.tally('overflow', left, g.z); sm.first('overflow', { at: node.id }); } };
    return node;
  },
  discharge(node, sim) { C.bucketDischarge(node.ward, sim.rng); },
  close(node, sim) { sim.emit('ward', { at: node.id, occ: node.ward.occ, beds: node.ward.beds }); if (node.turned) { sim.emit('overflow', { at: node.id, n: node.turned, why: 'no free bed' }); node.turned = 0; } }
});
})(typeof module !== 'undefined' ? require('../ns') : window.CatchmentV1);

// Building costs, the build budget, site tags and the rules a design must pass before it can run.
(function (C) {
'use strict';
const zoneOf = (D, id) => D.map.zones.find(z => z.id === id);
// Land cost tag: city, town or rural, from how many people live in the site's own zone.
C.landTag = function (D, site) { const pop = zoneOf(D, site.zone).pop;
  return pop >= D.n('land_city_pop') ? { label: 'city land (costs more)', mult: D.n('land_mult_city') } : pop < D.n('land_rural_pop') ? { label: 'rural land (cheaper)', mult: D.n('land_mult_rural') } : { label: 'town land', mult: D.n('land_mult_town') }; };
// The tags shown on every allowed site.
C.siteTags = function (D) {
  const Z = D.map.zones, reach = D.n('site_reach_min'), commute = D.has('staff_commute_min') ? D.n('staff_commute_min') : reach;
  const ni = D.bands('pop_bands'), working = (ni[1] + ni[2]) / ni.reduce((a, b) => a + b, 0);
  return D.map.sites.map(s => { let near = 0, staff = 0;
    Z.forEach(z => { const m = C.travelMin(D, Math.hypot(C.km(z.lon, z.lat, s.lon, s.lat), z.spread_km) + s.road_km); if (m <= reach) near += z.pop; if (m <= commute) staff += z.pop * working; });
    const land = C.landTag(D, s);
    return { id: s.id, name: s.name, lon: s.lon, lat: s.lat, pop_nearby: Math.round(near), reach_min: reach, land: land.label, land_mult: land.mult, road_km: s.road_km,
      road: s.road_km <= D.n('road_good_km') ? 'on a main road' : s.road_km <= D.n('road_fair_km') ? 'near a main road' : 'off the main roads', staff_pool: Math.round(staff), commute_min: commute }; });
};
// What each part of a design costs to build, in £ million.
C.capital = function (spec, D) {
  const items = []; let total = 0;
  (spec.nodes || []).forEach(n => { let c = 0, label = '';
    if (n.type === 'hospital') { const w = n.wards || {}, site = D.map.sites.find(s => s.id === n.site); if (!site) return;
      c = ((w.ed | 0) * D.n('cap_ed_space') + ((w.general | 0) + (w.maternity | 0) + (w.surgical | 0)) * D.n('cap_bed') + (w.icu | 0) * D.n('cap_icu_bed') + (w.theatres | 0) * D.n('cap_theatre')) * C.landTag(D, site).mult; label = site.name + ' hospital'; }
    else if (n.type === 'ambulance_station') { c = D.n('cap_ambulance_station') + (n.vehicles | 0) * D.n('cap_ambulance'); label = n.zone + ' ambulance station'; }
    else return; // GP practices have no building cost in this version
    items.push({ label, cost: c }); total += c; });
  return { total, items };
};
C.budget = D => ({ build: Math.round(C.capital(D.par, D).total * D.n('budget_headroom')) });
// A design must pass these before it runs. Returns a list of problems in plain English (empty = fine).
C.validate = function (spec, D) {
  const errs = [], seen = {}; let eds = 0;
  (spec.nodes || []).forEach(n => {
    if (n.type === 'hospital') { const site = D.map.sites.find(s => s.id === n.site);
      if (!site) { errs.push('"' + n.site + '" is not an allowed hospital site.'); return; }
      if (seen[n.site]) errs.push('There are two hospitals on the ' + site.name + ' site.'); seen[n.site] = 1;
      C.WARDS.forEach(w => { const v = (n.wards || {})[w]; if (v !== undefined && (!(v >= 0) || v !== Math.floor(v))) errs.push(site.name + ': ' + w + ' must be a whole number, zero or more.'); });
      if ((n.wards || {}).ed > 0) eds++; }
    else if (n.type === 'ambulance_station') { if (!zoneOf(D, n.zone)) errs.push('"' + n.zone + '" is not a zone on the map.'); else if (seen['a' + n.zone]) errs.push('There are two ambulance stations in ' + n.zone + '.'); seen['a' + n.zone] = 1; }
    else if (n.type === 'gp_practice') { if (!(n.gps >= 0)) errs.push('GP numbers must be zero or more.'); }
    else if (n.type === 'mh_team') { if (!(n.teams >= 0)) errs.push('Crisis team numbers must be zero or more.'); else if (!zoneOf(D, n.zone)) errs.push('"' + n.zone + '" is not a zone on the map.'); }
    else if (!C.nodeTypes[n.type]) errs.push('Unknown part "' + n.type + '".'); });
  if (!eds) errs.push('The system needs at least one hospital with an A&E.');
  const cap = C.capital(spec, D).total, b = C.budget(D).build;
  if (cap > b + 1e-6) errs.push('The design costs £' + Math.round(cap) + 'm to build but the build budget is £' + b + 'm.');
  if (C.validateExtra) C.validateExtra(spec, D, errs);
  return errs;
};
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

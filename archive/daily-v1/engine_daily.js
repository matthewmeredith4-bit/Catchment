// The Daily puzzle (brief 3 Dec 2026, A7). One trust area, a small fixed set of pieces and one twist, scored instantly from
// travel and flow (no 10-year run). The same date gives the same puzzle to everyone; it gets harder from Monday to Sunday.
// Pieces: A&E hospitals (●) on the area's allowed sites, one stroke unit (▲) at one of them, ambulance bases (■) in towns.
// Score: average minutes from a 999 call to the right door, lower is better. An emergency's minutes are the ambulance's
// drive from its nearest base plus the drive to its A&E; each A&E can take an average NI catchment before patients are moved
// on to the next A&E with room (the flow). Stroke patients go to the stroke unit, weighted by daily_stroke_weight.
// The solver tries every placement, so the best score is known and 3 stars can always be reached.
(function (C) {
'use strict';
const DAY = 86400000, DAILY = C.Daily = {};
const TWISTS = ['closed', 'winter', 'slow', 'old', 'crews'];
DAILY.epoch = D => Date.parse(D.figures[C.FIGMAP.daily_epoch || 'v1_daily_epoch'].value + 'T00:00:00Z');
DAILY.number = (D, iso) => Math.floor((Date.parse(iso + 'T00:00:00Z') - DAILY.epoch(D)) / DAY) + 1;
DAILY.dateOf = (D, n) => new Date(DAILY.epoch(D) + (n - 1) * DAY).toISOString().slice(0, 10);
const combos = (arr, k) => { const out = []; const go = (s, cur) => { if (cur.length === k) { out.push(cur.slice()); return; } for (let i = s; i < arr.length; i++) { cur.push(arr[i]); go(i + 1, cur); cur.pop(); } }; go(0, []); return out; };
// a real fact from the bank for the day: a grade A Northern Ireland figure the engine uses
function facts(D) { if (D._dailyFacts) return D._dailyFacts; const ids = Array.from(new Set(Object.values(C.FIGMAP).filter(v => typeof v === 'string')));
  return (D._dailyFacts = ids.filter(id => { const r = D.figures[id]; return r && r.grade === 'A' && /Northern Ireland|^NI$/.test(r.geography) && r.source_url && r.unit !== 'date' && /^-?[\d,.]+$/.test(String(r.value).trim()) && r.label.length < 110
    && !/^v1_(cv|covid|bd|daily|ni)_/.test(id) && !/death|died|mortal|COVID|v1:/i.test(r.label); }).sort()); } // no outbreak rows and no deaths in a daily puzzle
DAILY.make = function (D, n) {
  const rng = C.makeRng((n * 2654435761) >>> 0), iso = DAILY.dateOf(D, n), wd = new Date(iso + 'T00:00:00Z').getUTCDay() || 7; // 1 Monday .. 7 Sunday
  const trusts = Array.from(new Set(D.map.sites.map(s => s.trust))).sort(), trust = trusts[Math.floor(rng.next() * trusts.length)];
  let sites = D.map.sites.filter(s => s.trust === trust), zones = D.map.zones.filter(z => z.trust === trust);
  let amb = D.n('daily_amb') + (wd >= D.n('daily_amb_extra_from_day') ? 1 : 0);
  const twist = { kind: TWISTS[Math.floor(rng.next() * TWISTS.length)] }; if (twist.kind === 'crews' && amb < 2) twist.kind = 'winter'; // fewer crews only when there are bases to lose
  const busiest = zones.slice().sort((a, b) => b.pop - a.pop)[0], pickZone = () => zones[Math.floor(rng.next() * zones.length)];
  if (twist.kind === 'closed' && sites.length <= 2) twist.kind = 'slow';
  if (twist.kind === 'closed') { const s = sites[Math.floor(rng.next() * sites.length)]; twist.site = s.id; twist.text = 'Planning permission was refused at ' + s.name + ': nothing can be built there today.'; sites = sites.filter(x => x.id !== s.id); }
  else if (twist.kind === 'winter') { twist.zone = busiest.id; twist.text = 'Winter: emergencies in ' + busiest.name + ' are up by ' + Math.round(D.n('daily_twist_winter') * 100) + '%.'; }
  else if (twist.kind === 'slow') { const z = pickZone(); twist.zone = z.id; twist.text = 'A road is flooded: every journey from ' + z.name + ' takes ' + D.n('daily_twist_slow') + ' times as long.'; }
  else if (twist.kind === 'old') { const z = pickZone(); twist.zone = z.id; twist.text = z.name + ' has an older population: ' + D.n('daily_twist_old') + ' times the emergencies for its size.'; }
  else { twist.kind = 'crews'; twist.text = 'Fewer crews today: one fewer ambulance base than usual.'; amb -= 1; }
  const ae = Math.min(sites.length - 1, wd >= D.n('daily_hard_from_day') ? D.n('daily_ae_hard') : D.n('daily_ae_easy'));
  const tol3 = Math.max(0, D.n('daily_tol3_monday') - D.n('daily_tol_step') * (wd - 1)), F = facts(D);
  return { n, iso, weekday: wd, trust, sites: sites.map(s => s.id), zones: zones.map(z => z.id), ae: Math.max(1, ae), stroke: 1, amb, twist, tol3, tol2: tol3 * D.n('daily_tol2_mult') + D.n('daily_tol_step'), fact: F[Math.floor(rng.next() * F.length)] };
};
// travel minutes between a town and a site, or two towns (rule R01, as the engine)
const site = (D, id) => D.map.sites.find(s => s.id === id), zone = (D, id) => D.map.zones.find(z => z.id === id);
function mins(D, pz, z, lon, lat, roadKm) { let m = C.travelMin(D, Math.hypot(C.km(z.lon, z.lat, lon, lat), z.spread_km) + (roadKm || 0)); if (pz.twist.kind === 'slow' && pz.twist.zone === z.id) m *= D.n('daily_twist_slow'); return m; }
DAILY.capacity = D => { const hosp = D.par.nodes.filter(h => h.type === 'hospital' && (h.wards.ed || 0) > 0).length; return D.map.zones.reduce((a, z) => a + z.pop, 0) / hosp * D.n('daily_cap_slack'); };
// place = { ae: [site ids], stroke: site id (one of ae), amb: [zone ids] }
DAILY.score = function (D, pz, place) {
  if (!place.ae.length || !place.amb.length || !place.stroke || place.ae.indexOf(place.stroke) < 0) return null;
  const Z = pz.zones.map(id => zone(D, id)), cap = DAILY.capacity(D), load = {}; place.ae.forEach(a => { load[a] = 0; });
  const demand = z => z.pop * (pz.twist.zone === z.id ? (pz.twist.kind === 'winter' ? 1 + D.n('daily_twist_winter') : pz.twist.kind === 'old' ? D.n('daily_twist_old') : 1) : 1);
  const tot = Z.reduce((a, z) => a + demand(z), 0); let em = 0, st = 0, moved = 0;
  // ambulance: nearest base; then nearest A&E with room (towns nearest their A&E are served first)
  const legs = Z.map(z => { const base = Math.min(...place.amb.map(b => { const q = zone(D, b); return q.id === z.id ? C.travelMin(D, z.spread_km) : mins(D, pz, z, q.lon, q.lat); }));
    const to = place.ae.map(a => { const s = site(D, a); return { a, m: mins(D, pz, z, s.lon, s.lat, s.road_km) }; }).sort((x, y) => x.m - y.m); return { z, base, to, d: demand(z) }; });
  legs.slice().sort((x, y) => x.to[0].m - y.to[0].m).forEach(L => { let left = L.d;
    for (let i = 0; i < L.to.length && left > 0; i++) { const room = i === L.to.length - 1 ? Infinity : Math.max(0, cap - load[L.to[i].a]), take = Math.min(left, room); if (take <= 0) continue; load[L.to[i].a] += take; em += take * (L.base + L.to[i].m); if (i > 0) moved += take; left -= take; } });
  const ss = site(D, place.stroke); Z.forEach((z, i) => { st += demand(z) * (legs[i].base + mins(D, pz, z, ss.lon, ss.lat, ss.road_km)); });
  const emergency = em / tot, stroke = st / tot, w = D.n('daily_stroke_weight');
  return { score: (emergency + w * stroke) / (1 + w), emergency, stroke, moved: moved / tot };
};
DAILY.solve = function (D, pz) { let best = null;
  combos(pz.sites, pz.ae).forEach(ae => combos(pz.zones, pz.amb).forEach(amb => ae.forEach(stroke => { const r = DAILY.score(D, pz, { ae, amb, stroke }); if (r && (!best || r.score < best.score - 1e-9)) best = { score: r.score, place: { ae, amb, stroke }, r }; })));
  return best; };
DAILY.stars = (pz, score, best) => score <= best * (1 + pz.tol3) + 1e-9 ? 3 : score <= best * (1 + pz.tol2) + 1e-9 ? 2 : 1;
// the share line: spoiler-free (piece shapes only, no places)
DAILY.share = (pz, stars) => 'Catchment #' + pz.n + ' ' + '●'.repeat(pz.ae) + '▲' + '■'.repeat(pz.amb) + ' ' + '★'.repeat(stars) + '☆'.repeat(3 - stars);
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

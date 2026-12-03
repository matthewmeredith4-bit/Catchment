// The Black Death in 1348 (Outbreak, Beta): a historical novelty. Every figure is grade D and speculative, and this model is
// separate from the main calibration. A walled port town and its Gaelic countryside; plague arrives by ship in July 1348.
// The player picks the methods of the time. The model counts people who fell ill, never deaths (golden rule 4).
// Weekly steps: new cases = susceptible x (1 - exp(-R x last week's cases / people)).
(function (C) {
'use strict';
const B = C.BlackDeath = {};
B.METHODS = [
  { id: 'port', name: 'Close the port to ships', keys: ['bd_port_delay_weeks'] },
  { id: 'flee', name: 'Let those who can flee to the countryside', keys: ['bd_flee_share', 'bd_flee_seed'] },
  { id: 'isolate', name: 'Shut the sick away for 30 days', keys: ['bd_isolate_effect'] },
  { id: 'pilgrim', name: 'Join the pilgrimage to St Mullins', keys: ['bd_pilgrim_effect', 'bd_pilgrim_from_week', 'bd_pilgrim_to_week'] },
  { id: 'fires', name: 'Light bonfires, burn herbs and hold processions', keys: ['bd_fires_effect'] }
];
B.run = function (D, on) { on = on || {}; const W = D.n('bd_weeks'), arrive = on.port ? D.n('bd_port_delay_weeks') : 0;
  const flee = on.flee ? D.n('bd_flee_share') : 0, Nt = D.n('bd_town_pop') * (1 - flee), Nc = D.n('bd_country_pop') + D.n('bd_town_pop') * flee;
  let St = Nt, It = 0, Sc = Nc, Ic = 0, ill = { town: 0, country: 0 }; const weeks = [];
  for (let w = 0; w < W; w++) {
    let mix = 1 - (on.isolate ? D.n('bd_isolate_effect') : 0); mix *= 1 - (on.fires ? D.n('bd_fires_effect') : 0);
    if (on.pilgrim && w >= D.n('bd_pilgrim_from_week') && w < D.n('bd_pilgrim_to_week')) mix *= 1 + D.n('bd_pilgrim_effect');
    let seedT = w === arrive ? D.n('bd_seed') : 0, seedC = on.flee && w === arrive + 1 ? D.n('bd_flee_seed') : 0;
    const nt = Math.min(St, St * (1 - Math.exp(-D.n('bd_r_town') * mix * It / Nt)) + seedT);
    const nc = Math.min(Sc, Sc * (1 - Math.exp(-D.n('bd_r_country') * mix * (Ic + D.n('bd_coupling') * It * Nc / Nt) / Nc)) + seedC);
    St -= nt; Sc -= nc; It = nt; Ic = nc; ill.town += nt; ill.country += nc; weeks.push({ town: nt, country: nc }); }
  return { weeks, town: ill.town / Nt, country: ill.country / Nc, townPeople: Nt, countryPeople: Nc, arrive };
};
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

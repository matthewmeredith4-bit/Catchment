// Northern Ireland mode check (A4, A5): yearly decision rounds, options with costs, delays and sources, and scripted strategies.
// Strategies: always do nothing, always the most expensive option, always staff, random. No single strategy should be best in
// every year. Each year is scored against NI today with no decisions (same seed, same events) on four ratios, lower better:
// deaths the game counts, the share of A&E patients over 12 hours, the planned waiting list, and money spent that year
// (running costs plus capital and one-off costs). The index is their plain mean, a grade D weighting stated here.
// Then the page: a decision round, the report against last year and NI's real figures, a call, and the final report line.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine'), D = C.loadDataFromDisk();
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const OUT = path.join(__dirname, '../out'); fs.mkdirSync(OUT, { recursive: true });
const rng = C.makeRng(20261203);
const STRATS = {
  nothing: o => o.find(x => x.kind === 'nothing'),
  expensive: o => o.filter(x => x.ok && x.kind !== 'plan' && x.kind !== 'nothing').sort((a, b) => (b.capital + b.oneOffRunning + b.yearly) - (a.capital + a.oneOffRunning + a.yearly))[0] || o.find(x => x.kind === 'nothing'),
  staff: o => o.find(x => x.ok && x.kind === 'staff') || o.find(x => x.kind === 'nothing'),
  random: o => { const ok = o.filter(x => x.ok && x.kind !== 'plan'); return ok[Math.floor(rng.next() * ok.length)]; }
};
function playStrategy(name, seed) {
  const g = C.NI.start(D, { seed }); let rounds = 0, optCounts = [];
  while (!C.NI.done(g)) { C.NI.run(g); if (C.NI.done(g)) break; const o = C.NI.options(g); optCounts.push(o.length); rounds++;
    const call = C.NI.call(g); if (call) C.NI.answerCall(g, call, name === 'random' ? rng.next() < 0.5 : false);
    C.NI.choose(g, STRATS[name](o)); }
  const res = C.NI.finish(g); return { g, res, rounds, optCounts };
}
const index = (g, parSim, y) => { const a = C.NI.yearMetrics(g.h.sim, y), b = C.NI.yearMetrics(parSim, y), r = (x, z) => z > 0 ? x / z : 1;
  return (r(a.deaths, b.deaths) + r(a.long_wait_share, b.long_wait_share) + r(a.list_end, b.list_end) + r(a.running_cost_m + (g.capitalByYear[y] || 0), b.running_cost_m)) / 4; };
(async () => {
  // 1. one game: rounds every year, 3-5 options each, every option with its cost, delay and source
  const g = C.NI.start(D, { seed: 1 }); const st = C.NI.run(g), o = C.NI.options(g);
  ok(st.d <= 365 && C.NI.day(g) > 0, 'the run pauses for a decision (first stop: ' + st.kind + ' on day ' + st.d + ')');
  const shortcuts = o.filter(x => x.kind !== 'plan' && x.kind !== 'nothing');
  ok(o.length >= 3 && o.length <= 5 && o.some(x => x.kind === 'nothing') && o.some(x => x.kind === 'plan') && o.some(x => x.kind === 'staff'), o.length + ' options: ' + o.map(x => x.id).join(', '));
  ok(shortcuts.every(x => x.keys.length && x.keys.every(k => D.source(k).grade) && x.delay && (x.capital + x.oneOffRunning + x.yearly) > 0), 'every shortcut has a real cost, a delay and bank sources with grades: ' + shortcuts.map(x => x.id + ' £' + Math.round(x.capital) + 'm capital + £' + Math.round(x.oneOffRunning) + 'm once + £' + Math.round(x.yearly) + 'm a year, ' + x.delay + ' [' + x.keys.map(k => D.source(k).grade).join('') + ']').join('; '));
  const tr = shortcuts.find(x => x.id === 'staff_train'); ok(!tr || (tr.later && tr.later.days >= 3 * 365), 'training pays off only after a realistic delay (nurses: ' + D.n('train_years_nurses') + ' years, bank ' + D.source('train_years_nurses').id + ')');
  // 2. scripted strategies over two seeds
  const rows = [], perYear = {}; let par = {};
  for (const seed of [1, 2]) { for (const name of Object.keys(STRATS)) { const t0 = Date.now(), r = playStrategy(name, seed); par[seed] = r.res.parSim;
    const idx = []; for (let y = 0; y < 10; y++) idx.push(+index(r.g, r.res.parSim, y).toFixed(3)); (perYear[seed] = perYear[seed] || {})[name] = idx;
    rows.push({ seed, name, rank: r.res.score.rank, grades: Object.values(r.res.score.grades).map(x => x.grade).join(''), rounds: r.rounds, decisions: r.g.decisions.filter(d => d.id !== 'nothing').length, gaveIn: r.g.gaveIn.length, idx, secs: (Date.now() - t0) / 1000 });
    if (name === 'nothing') ok(r.g.decisions.length >= 10 && r.optCounts.every(n => n >= 3 && n <= 5), 'seed ' + seed + ': ' + r.rounds + ' decision rounds (10 year ends less the last, plus major events), each with 3-5 options'); } }
  console.log('\nStrategy results (index: mean of ratios to NI today with no decisions, lower is better)');
  rows.forEach(r => console.log('  seed ' + r.seed + ' ' + r.name.padEnd(9) + ' ' + r.rank.padEnd(22) + ' grades ' + r.grades + ' · ' + r.decisions + ' decisions, ' + r.gaveIn + ' calls given in to · years: ' + r.idx.join(' ') + ' (' + r.secs.toFixed(1) + 's)'));
  const winners = {}; Object.keys(perYear).forEach(seed => { winners[seed] = []; for (let y = 0; y < 10; y++) { const best = Object.keys(STRATS).map(n => [n, perYear[seed][n][y]]).sort((a, b) => a[1] - b[1]); winners[seed].push(best[0][1] < best[1][1] - 1e-9 ? best[0][0] : 'tie'); } });
  Object.keys(winners).forEach(seed => console.log('  seed ' + seed + ' best each year: ' + winners[seed].join(', ')));
  Object.keys(winners).forEach(seed => { const w = winners[seed], dom = Object.keys(STRATS).filter(n => w.every(x => x === n));
    ok(dom.length === 0, 'seed ' + seed + ': no single strategy is best in every year (' + Object.keys(STRATS).map(n => n + ' ' + w.filter(x => x === n).length).join(', ') + ', ties ' + w.filter(x => x === 'tie').length + ')'); });
  const nothingWins = Object.keys(winners).some(s => winners[s].includes('nothing'));
  ok(nothingWins, 'doing nothing is the best choice in at least one year');
  ok(rows.filter(r => r.name === 'nothing').every(r => r.grades === 'CCCC'), 'doing nothing every year is NI today (grades CCCC)');
  fs.writeFileSync(path.join(OUT, 'ni_strategies.json'), JSON.stringify({ rows, winners }, null, 1));
  // 3. a call that tempts: giving in is an ordinary change and shows in the results
  const g2 = C.NI.start(D, { seed: 1 }); C.NI.run(g2); const removed = [{ node: g2.spec.nodes.find(n => n.type === 'hospital' && n.site === 'newry') }];
  const call = C.NI.call(g2, removed); ok(call && call.id === 'keep_open', 'closing a hospital brings a call to keep it open');
  // 4. the page
  let pw; try { pw = require('playwright'); } catch (e) { pw = null; }
  if (pw) { const browser = await pw.chromium.launch(), errors = [];
    for (const vp of [{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } }); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto('file://' + path.join(__dirname, '../index.html')); await page.click('[data-mode=ni]');
      ok(await page.evaluate(() => Object.keys(window.catchmentState.hospitals).length) >= 10, vp.name + ': Northern Ireland mode starts from NI today');
      await page.click('#btnPlay'); await page.waitForSelector('#btnSkip:not([hidden])', { timeout: 60000 }); await page.click('#btnSkip');
      await page.waitForSelector('#decision:not([hidden])', { timeout: 120000 }); const rep = await page.textContent('#decision');
      ok(/real/i.test(rep) && /last year|previous year|Year 1/.test(rep) && (await page.$$('#decision .option')).length >= 3, vp.name + ': a decision round with a short report and options');
      await page.screenshot({ path: path.join(OUT, 'ni-round-' + vp.name + '.png'), fullPage: true });
      await page.click('#decision .option-src-btn'); ok(/grade [ABCD]/.test(await page.textContent('#decision .option-src')), vp.name + ': an option shows its source and grade on tap');
      // A11: save during a round, back to the menu, resume at the same round
      const h2 = await page.textContent('#decision h2'); await page.click('#decSave'); const saved = await page.textContent('#decMsg'); await page.click('#decMenu'); await page.click('#btnResume');
      await page.waitForSelector('#decision:not([hidden])', { timeout: 120000 }); ok(/Saved/.test(saved) && (await page.textContent('#decision h2')) === h2, vp.name + ': a Northern Ireland game saved during a round resumes at the same round ("' + h2 + '")');
      if (await page.isVisible('#callHold')) await page.click('#callHold');
      await page.click('#decision [data-option=nothing]'); await page.waitForSelector('#replay:not([hidden])');
      // play the rest quickly: always do nothing
      for (let i = 0; i < 200; i++) { const done = await page.evaluate(() => !!document.getElementById('cardLine')); if (done) break;
        if (await page.isVisible('#decision')) { if (await page.isVisible('#callHold')) await page.click('#callHold'); await page.click('#decision [data-option=nothing]'); } else if (await page.isVisible('#btnSkip')) await page.click('#btnSkip'); await page.waitForTimeout(300); }
      await page.waitForSelector('#cardLine', { timeout: 120000 }); const real = await page.textContent('#panel');
      ok(/compared with what really happened/i.test(real), vp.name + ': the report card has a "compared with what really happened" line');
      await page.screenshot({ path: path.join(OUT, 'ni-report-' + vp.name + '.png') }); await page.close(); }
    ok(errors.length === 0, 'no errors in the browser console' + (errors.length ? ': ' + errors.join(' | ') : '')); await browser.close(); }
  console.log(fails ? '\nNorthern Ireland mode check FAILED' : '\nNorthern Ireland mode check passed'); process.exit(fails ? 1 : 0);
})();

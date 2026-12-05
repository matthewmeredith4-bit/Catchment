// Northern Ireland mode check (A4, A5): yearly decision rounds, options with costs, delays and sources, and scripted strategies.
// Strategies (v1/tools/ni_strategies.js): always do nothing, always beds, always staff, always social care, always GPs and
// community, balanced, random. No single strategy should be best in every year. Each year is scored against NI today with no decisions (same seed, same events) on four ratios, lower better:
// deaths the game counts, the share of A&E patients over 12 hours, the planned waiting list, and money spent that year
// (running costs plus capital and one-off costs). The index is their plain mean, a grade D weighting stated here.
// Then the page: a decision round, the report against last year and NI's real figures, a call, and the final report line.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine'), D = C.loadDataFromDisk();
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) fails++; };
const OUT = path.join(__dirname, '../out'); fs.mkdirSync(OUT, { recursive: true });
const S = require('../tools/ni_strategies');
(async () => {
  // 1. one game: a round at every year end, 4-6 options each, every option with its cost, delay and source
  const g = C.NI.start(D, { seed: 1 }); const st = C.NI.run(g), o = C.NI.options(g);
  ok(st.d <= 365 && C.NI.day(g) > 0, 'the run pauses for a decision (first stop: ' + st.kind + ' on day ' + st.d + ')');
  const shortcuts = o.filter(x => x.kind !== 'plan' && x.kind !== 'nothing');
  ok(o.length >= 4 && o.length <= 6 && ['nothing', 'plan', 'staff', 'beds', 'care'].every(k => o.some(x => x.kind === k)) && o.some(x => x.kind === 'gp' || x.kind === 'mh'), o.length + ' options every round: ' + o.map(x => x.id).join(', '));
  ok(shortcuts.every(x => x.keys.length && x.keys.every(k => D.source(k).grade) && x.delay && (x.capital + x.oneOffRunning + x.yearly) > 0), 'every shortcut has a real cost, a delay and bank sources with grades: ' + shortcuts.map(x => x.id + ' £' + Math.round(x.capital) + 'm capital + £' + Math.round(x.oneOffRunning) + 'm once + £' + Math.round(x.yearly) + 'm a year, ' + x.delay + ' [' + x.keys.map(k => D.source(k).grade).join('') + ']').join('; '));
  const tr = shortcuts.find(x => x.id === 'staff_train'); ok(!tr || (tr.later && tr.later.days >= 3 * 365), 'training pays off only after a realistic delay (nurses: ' + D.n('train_years_nurses') + ' years, bank ' + D.source('train_years_nurses').id + ')');
  // 1b. beds have real costs (brief of 5 Dec 2026): a lead time, the agency premium, and a limit on agency nurses
  const bedsOpt = o.find(x => x.id === 'beds_agency'), room = C.NI.agencyRoom(g);
  ok(bedsOpt.later.days >= 20 * 7 && bedsOpt.yearly > 0 && room.room > 0 && room.room < 0.1 * C.staffExisting(D).nurses, 'quick beds take ' + Math.round(bedsOpt.later.days / 7) + ' weeks, cost £' + Math.round(bedsOpt.yearly) + 'm a year with the agency premium, and agencies can supply ' + Math.round(room.room) + ' more nurses (' + D.source('ni_agency_nurse_headroom').id + ', grade ' + D.source('ni_agency_nurse_headroom').grade + ')');
  { const gb = C.NI.start(D, { seed: 1 }); let taken = 0, refused = null; while (!C.NI.done(gb) && !refused) { C.NI.run(gb); if (C.NI.done(gb)) break; const b = C.NI.options(gb).find(x => x.id === 'beds_agency'); if (b.ok) { C.NI.choose(gb, b); taken++; } else refused = b; }
    ok(refused && /agenc/i.test(refused.why) && taken >= 1 && taken <= 4, 'always buying quick beds runs out of agency nurses after ' + taken + ' rounds: "' + (refused || {}).why + '"'); }
  // 1c. diminishing returns: 50 beds at the fullest hospital do more than 50 at the emptiest (the engine's own occupancy curve)
  { const yr = spec => C.simulate(spec, D, { years: 1, keep: () => false }).summary.waits.long_wait_share, base = JSON.parse(JSON.stringify(D.par)); base.seed = 1;
    const g1 = C.NI.start(D, { seed: 1 }); C.NI.run(g1); const stt = C.NI.stretched(g1, 0), full = stt[0], quiet = stt.slice().sort((a, b) => a.fill - b.fill)[0];
    const plus = at => { const s = JSON.parse(JSON.stringify(base)); s.nodes.find(n => n.type === 'hospital' && n.site === at).wards.general += D.n('ni_option_beds'); s.staff = Object.assign({}, s.staff, { agency: true, fund_need: true }); return s; };
    const b0 = yr(base), bf = yr(plus(full.at)), bq = yr(plus(quiet.at));
    ok(b0 - bf > (b0 - bq) * 1.5 && b0 - bf > 0, 'diminishing returns: ' + D.n('ni_option_beds') + ' beds at the fullest hospital (' + full.at + ', ' + Math.round(full.fill * 100) + '% full) cut long A&E waits by ' + ((b0 - bf) * 100).toFixed(2) + ' points; at the emptiest (' + quiet.at + ', ' + Math.round(quiet.fill * 100) + '%) by ' + ((b0 - bq) * 100).toFixed(2)); }
  // 2. scripted strategies over two seeds (v1/tools/ni_strategies.js runs the same over more seeds for the report)
  const R = S.runAll(D, [1, 2]), rows = R.rows, names = Object.keys(S.STRATS); S.print(R);
  // the Daily's pause card is offered after a major event, and choosing it puts planned operations off (brief 5 Dec 2026, Phase 4)
  { const play = pick => { const g = C.NI.start(D, { seed: 2 }); let used = false, offered = false; while (!C.NI.done(g)) { const st = C.NI.run(g); if (C.NI.done(g)) break; const o = C.NI.options(g), p = o.find(x => x.id === 'pause'); if (st.kind === 'event' && p) offered = true; if (st.kind !== 'event' && p) offered = 'wrong round';
        C.NI.choose(g, pick && p && !used ? (used = true, p) : o.find(x => x.id === 'nothing')); } const res = C.NI.finish(g); return { offered, used, done: res.summary.planned ? res.summary.planned.done : null, sim: g.h.sim, res }; };
    const a = play(false), b = play(true), tot = r => { let t = 0; for (let y = 0; y < 10; y++) t += C.NI.yearMetrics(r.sim, y).planned_done; return t; };
    ok(a.offered === true && b.used && tot(b) < tot(a), 'after a major event the Daily\'s pause card is offered (and only then); choosing it puts off planned operations: ' + tot(b) + ' done over ten years against ' + tot(a)); }
  rows.filter(r => r.name === 'nothing').forEach(r => ok(r.rounds >= 9 && r.events <= D.n('ni_major_rounds_max') && r.rounds === 9 + r.events && r.optCounts.every(n => n >= 4 && n <= 7), 'seed ' + r.seed + ': ' + r.rounds + ' decision rounds: one at each of nine year ends plus ' + r.events + ' major events (at most ' + D.n('ni_major_rounds_max') + ')'));
  [1, 2, 3, 4, 5, 6].forEach(seed => { const ys = C.NI.eventYears(D, seed, 10); if (ys.length !== D.n('ni_major_rounds_max') || ys.some((y, i) => i && y - ys[i - 1] < 2)) ok(false, 'seed ' + seed + ': major-event years are spread out (' + ys.join(', ') + ')'); });
  ok(true, 'major-event years are spread out by seed, never two years running (seed 1: years ' + C.NI.eventYears(D, 1, 10).map(y => y + 1).join(', ') + '; seed 2: ' + C.NI.eventYears(D, 2, 10).map(y => y + 1).join(', ') + ')');
  R.seeds.forEach(seed => { const rs = rows.filter(r => r.seed === seed), wins = {}; names.forEach(n => { wins[n] = 0; }); for (let y = 0; y < 10; y++) { const srt = rs.slice().sort((a, b) => a.idx[y] - b.idx[y]); if (srt[0].idx[y] < srt[1].idx[y] - 1e-9) wins[srt[0].name]++; }
    ok(names.every(n => wins[n] < 10), 'seed ' + seed + ': no single strategy is best in every year (' + names.filter(n => wins[n]).map(n => n + ' ' + wins[n]).join(', ') + ')'); });
  const yearWinners = names.filter(n => R.yearWins[n] > 0);
  ok(yearWinners.length >= 3, yearWinners.length + ' different strategies are best in at least one year (' + yearWinners.join(', ') + '); best over ten years by seed: ' + names.filter(n => R.seedWins[n]).map(n => n + ' ' + R.seedWins[n]).join(', '));
  ok(rows.filter(r => r.name === 'beds').every(r => r.mean < 1) && !rows.some(r => r.name === 'beds' && rows.filter(q => q.seed === r.seed).every(q => q.mean >= r.mean)), 'beds still help (index below 1) but always buying beds is not the best ten-year strategy');
  ok(rows.filter(r => r.name === 'nothing').every(r => r.grades === 'CCCC'), 'doing nothing every year is NI today (grades CCCC)');
  fs.writeFileSync(path.join(OUT, 'ni_strategies.json'), JSON.stringify(R, null, 1));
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

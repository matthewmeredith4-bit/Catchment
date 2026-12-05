// Writes v1/daily/puzzles.json: Daily puzzles #1 to #400, each solved by brute force and passed through the release rules
// (v1/engine/daily.js, Y.assess). Run: node v1/tools/make_daily.js [count]. Prints the first-try pass rate.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine'), D = C.loadDataFromDisk(), Y = C.Daily;
const count = +process.argv[2] || 400, r3 = x => Math.round(x * 1000) / 1000, out = [], why = {}, crises = {}, trusts = {}; let first = 0, tries = 0;
for (let n = 1; n <= count; n++) { const g = Y.generate(D, n); if (!g.pz) throw new Error('no releasable puzzle found for #' + n);
  tries += g.tries; if (g.pz.first_try) first++; else g.firstFails.forEach(f => { why[f] = (why[f] || 0) + 1; });
  const p = g.pz; p.effects.forEach(e => { crises[e.crisis] = (crises[e.crisis] || 0) + 1; }); trusts[p.trust] = (trusts[p.trust] || 0) + 1;
  out.push({ n: p.n, iso: p.iso, weekday: p.weekday, trust: p.trust, metric: p.metric, effects: p.effects, hand: p.hand, attempt: p.attempt, first_try: p.first_try, searched: p.searched,
    base: r3(p.base), best: r3(p.best), target: p.target, lines: p.lines, obvious: { value: r3(p.obvious.value), line: p.obvious.line }, greedy: { value: r3(p.greedy.value), line: p.greedy.line }, traps: p.traps }); }
const stats = { puzzles: count, first_try_pass: first, first_try_rate: Math.round(first / count * 1000) / 10, candidates_tried: tries, first_try_failures: why, crises, trusts };
fs.writeFileSync(path.join(__dirname, '../daily/puzzles.json'), JSON.stringify({ note: 'Daily puzzles #1 to #' + count + ', made by v1/tools/make_daily.js. Every one passed the release rules; v1/checks/daily.js re-solves them all.', stats, puzzles: out }).replace(/\{"n":/g, '\n{"n":') + '\n');
console.log(JSON.stringify(stats, null, 1));

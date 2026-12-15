// Makes the Seven Days weeks (v1/crisis/puzzles.json). Run: node v1/tools/make_crisis.js [how many days, default 200] [cases]
// Each day's week is the first candidate for its number that passes the release rules in engine/crisis.js (Z.assess): the best
// line beats playing day by day, the first days offer a real choice, no card does most of the work, standing is spent.
// The first number is the day the mode went out (the Daily's own number for that date, bank row v1_cr_first); each named case
// gets one week of its own, the same every time.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine'), D = C.loadDataFromDisk(), Z = C.Crisis;
const FILE = path.join(__dirname, '../crisis/puzzles.json'), count = +process.argv[2] || 200, from = D.n('cr_first'), r3 = x => Math.round(x * 1000) / 1000, why = {}, cases = {}, trusts = {}; let first = 0, tries = 0;
const slim = p => ({ n: p.n, iso: p.iso, case: p.case, trust: p.trust, shift: p.shift, noexec: p.noexec, turns: p.turns, hand: p.hand, attempt: p.attempt, first_try: p.first_try, searched: p.searched, base: r3(p.base), calm: r3(p.calm), best: r3(p.best), target: p.target, lines: p.lines, greedy: { value: r3(p.greedy.value), line: p.greedy.line } });
const out = [], named = [], keep = process.argv.indexOf('cases') >= 0 ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : null; // 'cases': remake only the named cases
if (keep) { keep.puzzles.forEach(p => out.push(p)); Object.assign(cases, keep.stats.cases); Object.assign(trusts, keep.stats.trusts); Object.assign(why, keep.stats.first_try_failures); first = keep.stats.first_try_pass; tries = keep.stats.candidates_tried; }
for (let n = from; n < from + count && !keep; n++) { const g = Z.generate(D, n); if (!g.pz) throw new Error('no releasable week found for #' + n + ' (first try failed: ' + g.firstFails.join('; ') + ')');
  tries += g.tries; if (g.pz.first_try) first++; else g.firstFails.forEach(f => { const k = f.replace(/ \(.*\)$/, ''); why[k] = (why[k] || 0) + 1; });
  cases[g.pz.case] = (cases[g.pz.case] || 0) + 1; trusts[g.pz.trust] = (trusts[g.pz.trust] || 0) + 1; out.push(slim(g.pz)); }
Z.cases(D).forEach(c => { const g = Z.generate(D, 1, 200, c.id); if (!g.pz) throw new Error('no releasable week for the case ' + c.id); named.push(slim(g.pz)); });
const stats = { weeks: count, from, first_try_pass: first, first_try_rate: Math.round(first / count * 1000) / 10, candidates_tried: tries, first_try_failures: why, cases, trusts, turns: out.concat(named).reduce((o, p) => { o[p.turns] = (o[p.turns] || 0) + 1; return o; }, {}) };
fs.writeFileSync(FILE, JSON.stringify({ note: 'Seven Days weeks #' + from + ' to #' + (from + count - 1) + ' and one week for each named case, made by v1/tools/make_crisis.js. v1/checks/crisis.js re-solves them.', stats, puzzles: out, cases: named }).replace(/\{"n":/g, '\n{"n":') + '\n');
console.log(JSON.stringify(stats, null, 1));

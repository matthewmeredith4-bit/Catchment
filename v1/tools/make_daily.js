// Makes the Daily crisis puzzles (v1/daily/puzzles.json). Run: node v1/tools/make_daily.js [how many, default 400]
// Each puzzle is the first candidate for its number that passes the release rules in engine/daily.js (Y.assess, and from the
// 14 Dec 2026 redesign Y.audit: no turn without a real choice, at most one card that changes nothing, a crisis that shows,
// no card that does most of the work, a target one card cannot reach).
// Puzzles already played are never remade: every puzzle before the bank row v1_dly_v2_from is copied from the file as it stands,
// with the rules and answers it was published with.
'use strict';
const fs = require('fs'), path = require('path'), C = require('../engine'), D = C.loadDataFromDisk(), Y = C.Daily;
const FILE = path.join(__dirname, '../daily/puzzles.json'), count = +process.argv[2] || 400, r3 = x => Math.round(x * 1000) / 1000, out = [], why = {}, crises = {}, trusts = {}, shapes = {}; let first = 0, tries = 0, kept = 0;
const from = D.n('dly_v2_from'), old = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')).puzzles : [];
for (let n = 1; n <= count; n++) {
  if (n < from) { const p = old.find(x => x.n === n); if (!p) throw new Error('puzzle #' + n + ' was published before the redesign and is missing from ' + FILE); out.push(p); kept++; continue; }
  const g = Y.generate(D, n); if (!g.pz) throw new Error('no releasable puzzle found for #' + n + ' (first try failed: ' + g.firstFails.join('; ') + ')');
  tries += g.tries; if (g.pz.first_try) first++; else g.firstFails.forEach(f => { const k = f.replace(/ \(.*\)$/, ''); why[k] = (why[k] || 0) + 1; });
  const p = g.pz; p.effects.forEach(e => { crises[e.crisis] = (crises[e.crisis] || 0) + 1; }); trusts[p.trust] = (trusts[p.trust] || 0) + 1; const shape = p.lines[0].map(m => m[0]).join(' > '); shapes[shape] = (shapes[shape] || 0) + 1;
  out.push({ n: p.n, iso: p.iso, weekday: p.weekday, trust: p.trust, metric: p.metric, effects: p.effects, hand: p.hand, attempt: p.attempt, first_try: p.first_try, searched: p.searched,
    base: r3(p.base), calm: r3(p.calm), best: r3(p.best), target: p.target, lines: p.lines, obvious: { value: r3(p.obvious.value), line: p.obvious.line }, greedy: { value: r3(p.greedy.value), line: p.greedy.line }, traps: p.traps, dead: p.dead }); }
const made = count - kept, top = Object.keys(shapes).sort((a, b) => shapes[b] - shapes[a]);
const stats = { puzzles: count, kept_as_published: kept, made, first_try_pass: first, first_try_rate: Math.round(first / made * 1000) / 10, candidates_tried: tries, first_try_failures: why, crises, trusts, different_answers: top.length, commonest_answer: top[0] + ' (' + shapes[top[0]] + ')' };
fs.writeFileSync(FILE, JSON.stringify({ note: 'Daily puzzles #1 to #' + count + ', made by v1/tools/make_daily.js. #1 to #' + (from - 1) + ' are as first published (5 Dec 2026 rules); the rest passed the release rules of the 14 Dec 2026 redesign. v1/checks/daily.js re-solves them all.', stats, puzzles: out }).replace(/\{"n":/g, '\n{"n":') + '\n');
console.log(JSON.stringify(stats, null, 1));

#!/usr/bin/env node
// Runs a system headless and writes its event log.
//   node v1/run.js [system.json] [--seed N] [--years N] [--out file.jsonl] [--quiet]
// The log is one JSON object per line: d = day (0 is the first day), t = event type. See v1/README.md.
'use strict';
const fs = require('fs'), path = require('path'), C = require('./engine');
const args = process.argv.slice(2), flag = n => { const i = args.indexOf('--' + n); return i < 0 ? null : args[i + 1]; };
const file = args.find((a, i) => !a.startsWith('--') && !(args[i - 1] || '').match(/^--(seed|years|out)$/)) || path.join(__dirname, 'systems/test.json');
const spec = JSON.parse(fs.readFileSync(file, 'utf8')); if (flag('seed')) spec.seed = +flag('seed');
const out = flag('out') || path.join(__dirname, 'out', path.basename(file, '.json') + '.jsonl');
fs.mkdirSync(path.dirname(out), { recursive: true });
const t0 = Date.now(), D = C.loadDataFromDisk(), fd = fs.openSync(out, 'w'); let buf = [], count = 0; const types = {};
const sink = e => { buf.push(JSON.stringify(e)); count++; types[e.t] = (types[e.t] || 0) + 1; if (buf.length >= 20000) { fs.writeSync(fd, buf.join('\n') + '\n'); buf = []; } };
const res = C.simulate(spec, D, { sink, years: flag('years') ? +flag('years') : undefined });
fs.writeSync(fd, buf.join('\n') + '\n'); fs.closeSync(fd);
const secs = (Date.now() - t0) / 1000;
if (!args.includes('--quiet')) {
  console.log(`${spec.name}\nseed ${spec.seed || 1}, ${res.sim.days} days, ${count.toLocaleString('en-GB')} events in ${secs.toFixed(1)}s -> ${path.relative(process.cwd(), out)} (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
  console.log('events by type:', Object.keys(types).map(k => k + ' ' + types[k].toLocaleString('en-GB')).join(', '));
  if (C.printSummary) C.printSummary(res.summary); else console.log(JSON.stringify(res.summary.firsts));
}
module.exports = { secs, count, out, res };

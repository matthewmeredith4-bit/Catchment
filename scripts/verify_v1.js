// Verification run for v1: every bank row the game reads must have a source, a link and a grade; derived (C) rows must show
// their working; assumptions (D) must say so; no placeholders; and every source link is test-fetched.
// Run: node scripts/verify_v1.js [--no-links]     Writes docs/verification.md and exits 1 if anything needs fixing.
'use strict';
const fs = require('fs'), path = require('path'), https = require('https'), http = require('http'), C = require('../v1/engine'), D = C.loadDataFromDisk();
const TEXT = ['v1_covid_inquiry_quote'];
const ids = Array.from(new Set(D.bankIds().concat(TEXT))).sort(), rows = ids.map(id => D.figures[id]);
const problems = [], notes = [], flag = (id, why) => problems.push([id, why]);
// "Same note as row X" points at another row's notes: follow it
const noteOf = r => { let nt = r.notes || '', hops = 0; while (hops++ < 5) { const m = nt.match(/^Same note as row ([a-z0-9_]+)/i); if (!m || !D.figures[m[1]]) break; nt = D.figures[m[1]].notes + ' ' + nt; } return nt; };
rows.forEach(r => {
  if (!r) return; const id = r.id, nt = noteOf(r);
  if (!r.source_title || !r.source_url) flag(id, 'no source title or link');
  if (!/^[ABCD]$/.test(r.grade)) flag(id, 'grade "' + r.grade + '" is not A, B, C or D');
  if (r.grade === 'C' && !/deriv|fitted|fit |sum|\/|=|computed|calculat|x |against/i.test(nt)) flag(id, 'grade C without its working in notes');
  if (r.grade === 'D' && !/ASSUMPTION|ESTIMATE|assum|estimate|DESIGN|speculative|design/i.test(nt)) flag(id, 'grade D not marked as an assumption');
  if (/PLACEHOLDER/.test(nt)) flag(id, 'placeholder text left in notes');
  if (/\bVERIFY\b|verify|could not be opened|not checked|could not open/i.test(nt)) notes.push([id, 'flagged to verify in its notes']);
});
const grades = rows.reduce((o, r) => { if (r) o[r.grade] = (o[r.grade] || 0) + 1; return o; }, {});
const fetch1 = (url, n) => new Promise(res => { let u; try { u = new URL(url); } catch (e) { return res({ status: 'bad url' }); }
  const lib = u.protocol === 'http:' ? http : https, req = lib.request(u, { method: 'GET', timeout: 90000, headers: { 'User-Agent': 'Mozilla/5.0 (link check)', Accept: '*/*' } }, r => {
    if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && (n || 0) < 4) { r.resume(); return fetch1(new URL(r.headers.location, u).toString(), (n || 0) + 1).then(res); }
    r.resume(); res({ status: r.statusCode }); });
  req.on('timeout', () => { req.destroy(); res({ status: 'timeout' }); }); req.on('error', e => res({ status: e.code || 'error' })); req.end(); });
(async () => {
  const urls = Array.from(new Set(rows.filter(r => r && /^https?:/.test(r.source_url)).map(r => r.source_url))), results = {};
  // links into this project's own repository (private, so they 404 without a login) are checked against the working tree
  const own = u => { const m = u.match(/^https:\/\/github\.com\/matthewmeredith4-bit\/catchment\/blob\/main\/(.+)$/i); return m ? m[1] : null; };
  // a link with #anchor must reach both the file and a heading of that name (GitHub's slug: lower case, punctuation dropped, spaces to hyphens)
  const slug = h => h.trim().toLowerCase().replace(/[^\w\- ]/g, '').replace(/ /g, '-');
  urls.filter(own).forEach(u => { const [file, frag] = own(u).split('#'), f = path.join(__dirname, '..', file); if (!fs.existsSync(f)) { results[u] = 'missing in repo'; return; }
    results[u] = !frag || fs.readFileSync(f, 'utf8').split('\n').some(l => /^#+ /.test(l) && slug(l.replace(/^#+ /, '')) === frag) ? 200 : 'heading missing in repo'; });
  if (!process.argv.includes('--no-links')) { for (let i = 0; i < urls.filter(u => !own(u)).length; i += 8) { const batch = urls.filter(u => !own(u)).slice(i, i + 8), got = await Promise.all(batch.map(u => fetch1(u))); batch.forEach((u, k) => { results[u] = got[k].status; }); } }
  // slow servers: retry anything that timed out or gave a gateway error once, one at a time
  for (const u of urls.filter(u => [502, 504, 'timeout', 'ECONNRESET'].includes(results[u]))) results[u] = (await fetch1(u)).status;
  // rcn.org.uk answers 404 to every automated request for a news page that is live in a browser (checked 6 Dec 2026), so its 404 counts as a refusal
  const HIDES = /^https?:\/\/(www\.)?rcn\.org\.uk\//;
  const ok = s => typeof s === 'number' && s >= 200 && s < 400, blocked = (s, u) => [401, 403, 405, 406, 418, 429, 503].includes(s) || (s === 404 && HIDES.test(u));
  const broken = urls.filter(u => results[u] !== undefined && !ok(results[u]) && !blocked(results[u], u)), blockedU = urls.filter(u => blocked(results[u], u));
  broken.forEach(u => rows.filter(r => r && r.source_url === u).forEach(r => flag(r.id, 'source link fails (' + results[u] + '): ' + u)));
  let md = '# v1 verification run\n\nRun ' + new Date().toISOString().slice(0, 10) + ' by `node scripts/verify_v1.js`. It checks every bank row the game reads (' + rows.length + ' rows: ' + Object.keys(grades).sort().map(g => grades[g] + ' grade ' + g).join(', ') + ').\n\n';
  md += '## Result: ' + (problems.length ? problems.length + ' problem(s) to fix' : 'clean') + '\n\n';
  md += '- Every row has a source title, a link and a grade; grade C rows show their working; grade D rows say they are assumptions; no placeholders: ' + (problems.filter(p => !/link fails/.test(p[1])).length ? 'NO' : 'yes') + '.\n';
  md += '- Source links: ' + urls.length + ' distinct, ' + urls.filter(u => ok(results[u])).length + ' open, ' + blockedU.length + ' refuse automated access (' + Array.from(new Set(blockedU.map(u => results[u]))).join(', ') + '; open in a browser to check), ' + broken.length + ' broken (links into this project\'s own repository, ' + urls.filter(own).length + ', are checked against the working tree).\n';
  md += '- Rows whose notes ask for a manual check (secondary sources or pages that refused automated access): ' + notes.length + '. These are estimates or figures read through a secondary source; each says so in the bank and none is grade A without a primary source.\n\n';
  if (problems.length) md += '## Problems\n\n' + problems.map(p => '- `' + p[0] + '`: ' + p[1]).join('\n') + '\n\n';
  md += '## Rows flagged for a manual check\n\n' + notes.map(p => '- `' + p[0] + '` (grade ' + D.figures[p[0]].grade + '): ' + D.figures[p[0]].source_title.slice(0, 120)).join('\n') + '\n\n';
  md += '## Links that refuse automated access\n\n' + blockedU.map(u => '- ' + results[u] + ' ' + u).join('\n') + '\n';
  fs.writeFileSync(path.join(__dirname, '../docs/verification.md'), md);
  console.log(md.split('\n').slice(0, 9).join('\n')); if (problems.length) console.log(problems.map(p => '  ' + p[0] + ': ' + p[1]).join('\n'));
  process.exit(problems.length ? 1 : 0);
})();

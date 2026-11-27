// Builds the game from its parts: node src/build.js
// index.html (repo root) is the playable page. It reads bank/figures.csv and bank/rules.csv when it opens,
// and carries a small copy of the bank rows it uses as a fallback (for opening the file directly, or as a Claude artifact).
// dist/artifact.html is the same page, for republishing the Claude artifact.
const fs = require('fs'), path = require('path'), r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const CM = require('./model.js'), CB = require('./figmap.js');
const figs = CM.parseCSV(r('../bank/figures.csv')), rules = CM.parseCSV(r('../bank/rules.csv'));
const res = CB.resolve(figs, rules);
if (res.missing.length) { console.error('bank/figures.csv is missing rows the game needs:', res.missing.join(', ')); process.exit(1); }
if (!CM.bankFits(res.figs, res.rules)) { console.error('the bank does not carry the figures the game needs'); process.exit(1); }
const keep = {}; CB.bankIds().forEach(id => { keep[id] = figs[id]; });
const embed = { geo: JSON.parse(r('geo.json')), figs: keep, rules, built: new Date().toISOString().slice(0, 10) };
delete embed.geo.src;
const head = '<title>Catchment</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:ital,wght@0,400;0,500;0,600;1,500&display=swap">\n<style>\n' + r('style.css') + '</style>\n';
const body = r('body.html') + '\n<script>window.CATCHMENT_EMBED=' + JSON.stringify(embed).replace(/</g, '\\u003c') + ';</script>\n<script>\n' + r('figmap.js') + '</script>\n<script>\n' + r('model.js') + '</script>\n<script>\n' + r('ui.js') + '</script>\n';
const out = path.join(__dirname, '../dist'); fs.mkdirSync(out, { recursive: true });
const page = '<!doctype html>\n<html lang="en-GB">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);box-sizing:border-box}body{margin:0}[hidden]{display:none!important}</style>\n' + head + '</head>\n<body>\n' + body + '</body>\n</html>\n';
fs.writeFileSync(path.join(__dirname, '../index.html'), page);
fs.writeFileSync(path.join(out, 'artifact.html'), page); // the Claude artifact gets the same complete page (it needs the [hidden] rule in the head)
console.log('built index.html', fs.statSync(path.join(__dirname, '../index.html')).size, 'bytes;', Object.keys(keep).length, 'bank rows embedded,', Object.keys(rules).length, 'rules');

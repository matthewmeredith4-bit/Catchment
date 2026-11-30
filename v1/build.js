// Builds v1/index.html: one self-contained page (engine + map + the bank rows the engine reads + placeholder interface).
// Run: node v1/build.js      Open v1/index.html directly, or serve the repo and visit /v1/.
'use strict';
const fs = require('fs'), path = require('path'), C = require('./engine'), r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const D = C.loadDataFromDisk(), figures = {}; D.bankIds().forEach(id => { figures[id] = D.figures[id]; });
const rules = {}; ['R01', 'R13', 'R14', 'R20', 'R21'].forEach(id => { rules[id] = D.rules[id]; });
const embed = { map: D.map, par: D.par, figures, rules, built: new Date().toISOString().slice(0, 10) };
const ui = ['ui/app.js'].concat(fs.existsSync(path.join(__dirname, 'ui/staff.js')) ? ['ui/staff.js'] : []);
const scripts = C.FILES.map(f => 'engine/' + f).map(f => '<script>\n' + r(f) + '</script>').join('\n') + '\n<script>window.CATCHMENT_V1_EMBED=' + JSON.stringify(embed).replace(/</g, '\\u003c') + ';</script>\n' + ui.map(f => '<script>\n' + r(f) + '</script>').join('\n');
const page = '<!doctype html>\n<html lang="en-GB">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Catchment v1 core</title>\n<link rel="icon" href="data:,">\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&display=swap">\n<style>\n' + r('ui/style.css') + '</style>\n</head>\n<body>\n' + r('ui/body.html') + scripts + '\n</body>\n</html>\n';
fs.writeFileSync(path.join(__dirname, 'index.html'), page);
console.log('built v1/index.html', Math.round(page.length / 1024) + ' KB,', Object.keys(figures).length, 'bank rows embedded');

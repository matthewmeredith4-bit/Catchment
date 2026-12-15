// Builds v1/index.html: one self-contained page (engine + map + the bank rows the engine reads + placeholder interface).
// Run: node v1/build.js      Open v1/index.html directly, or serve the repo and visit /v1/.
'use strict';
const fs = require('fs'), path = require('path'), C = require('./engine'), r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const D = C.loadDataFromDisk(), figures = {}; Object.keys(C.HOSPITAL_TRUST).map(h => C.HOSPITAL_TRUST[h]).forEach(t => C.Daily.base(D, t)); // the per-trust rows Seven Days reads
D.bankIds().forEach(id => { figures[id] = D.figures[id]; });
// text rows the page quotes directly (not numbers, so the engine never reads them)
['v1_covid_inquiry_quote', 'v1_cv_mask_mandate', 'v1_cv_cta', 'v1_cv_haug_tracing', 'v1_cv_replay_week1', 'v1_daily_epoch'].forEach(id => { figures[id] = D.figures[id]; });
const rules = D.rules; // every rule, so a tapped number can show the rule behind it
const cslim = p => ({ n: p.n, iso: p.iso, case: p.case, trust: p.trust, shift: p.shift, noexec: p.noexec, turns: p.turns, hand: p.hand, base: p.base, best: p.best, target: p.target, lines: p.lines });
const crisis = { cases: D.crisis.cases, cards: D.crisis.cards, puzzles: { puzzles: D.crisis.puzzles.puzzles.map(cslim), cases: D.crisis.puzzles.cases.map(cslim) } };
const embed = { crisis, news: JSON.parse(r('news.json')), cards: JSON.parse(r('cards.json')), map: D.map, par: D.par, ni2016: D.ni2016, options: D.options, templates: D.templates, scenarios: JSON.parse(r('scenarios.json')), figures, rules, built: new Date().toISOString().slice(0, 10) };
const pre = ['ui/motion.js', 'ui/icons.js', 'ui/feel.js', 'ui/sound.js', 'ui/sheet.js'];
const ui = pre.concat(['ui/app.js', 'ui/map2d.js', 'ui/fig.js', 'ui/menu.js', 'ui/design.js', 'ui/share.js', 'ui/staff.js', 'ui/care.js', 'ui/mental.js', 'ui/method.js', 'ui/outbreak.js', 'ui/covid.js', 'ui/crisis.js', 'ui/cards.js', 'ui/news.js', 'ui/ni.js', 'ui/tools.js', 'ui/link.js', 'ui/keys.js', 'ui/settings.js', 'ui/screens.js', 'ui/board3d/scene.js', 'ui/board3d/detail.js', 'ui/board3d/things.js', 'ui/board3d/labels.js', 'ui/board3d/landmarks.js', 'ui/board3d/board.js']);
// the 3D board's height grid (v1/tools/make_terrain.js) and Rathlin's outline go in the page; three.js stays a separate file (v1/vendor/), loaded only when the 3D board is used
const terrain = Object.assign(JSON.parse(r('terrain.json')), { rathlin: JSON.parse(r('geo.json')).rathlin });
const scripts = C.FILES.map(f => 'engine/' + f).map(f => '<script>\n' + r(f) + '</script>').join('\n') + '\n<script>window.CATCHMENT_V1_EMBED=' + JSON.stringify(embed).replace(/</g, '\\u003c') + ';</script>\n' + '<script>window.CatchmentTerrain=' + JSON.stringify(terrain) + ';</script>\n' + ui.map(f => '<script>\n' + r(f) + '</script>').join('\n');
// what a shared link shows (the public address is GitHub Pages, docs/HOSTING.md)
const SITE = 'https://matthewmeredith4-bit.github.io/Catchment/', DESC = 'An educational game about Northern Ireland\'s health system. Design the hospital network, rerun 2016 to 2026, or get one trust through a seven-day crisis. Every number shows its source.';
const page = '<!doctype html>\n<html lang="en-GB">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<meta name="theme-color" content="#F3EEE3">\n<title>Catchment</title>\n<meta name="description" content="' + DESC + '">\n<link rel="icon" href="icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<meta property="og:type" content="website">\n<meta property="og:title" content="Catchment">\n<meta property="og:description" content="' + DESC + '">\n<meta property="og:image" content="' + SITE + 'v1/og.jpg">\n<meta property="og:url" content="' + SITE + '">\n<meta name="twitter:card" content="summary_large_image">\n<style>\n' + r('ui/tokens.css') + r('ui/style.css') + r('ui/board3d/board.css') + '\n' + r('ui/screens.css') + '</style>\n</head>\n<body class="booting">\n' + r('ui/body.html') + scripts + '\n</body>\n</html>\n';
fs.writeFileSync(path.join(__dirname, 'index.html'), page);
console.log('built v1/index.html', Math.round(page.length / 1024) + ' KB,', Object.keys(figures).length, 'bank rows embedded');

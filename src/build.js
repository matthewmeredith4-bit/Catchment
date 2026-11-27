// Builds the game from its parts: node src/gen_data.js && node src/build.js
// dist/catchment/game/index.html is the standalone page for GitHub Pages (reads ../data/*.csv at runtime).
// dist/artifact.html is the same page without the document skeleton, for publishing as the Claude artifact.
const fs = require('fs'), path = require('path'), r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const embed = { geo: JSON.parse(r('geo.json')), figures: r('../data/figures.csv'), rules: r('../data/rules.csv') };
delete embed.geo.src;
const head = '<title>Catchment</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:ital,wght@0,400;0,500;0,600;1,500&display=swap">\n<style>\n' + r('style.css') + '</style>\n';
const body = r('body.html') + '\n<script>window.CATCHMENT_EMBED=' + JSON.stringify(embed).replace(/</g, '\\u003c') + ';</script>\n<script>\n' + r('model.js') + '</script>\n<script>\n' + r('ui.js') + '</script>\n';
const out = path.join(__dirname, '../dist');
fs.mkdirSync(path.join(out, 'catchment/game/data'), { recursive: true }); fs.mkdirSync(path.join(out, 'catchment/data'), { recursive: true });
fs.writeFileSync(path.join(out, 'artifact.html'), head + body);
fs.writeFileSync(path.join(out, 'catchment/game/index.html'), '<!doctype html>\n<html lang="en-GB">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);box-sizing:border-box}body{margin:0}[hidden]{display:none!important}</style>\n' + head + '</head>\n<body>\n' + body + '</body>\n</html>\n');
['figures.csv', 'rules.csv'].forEach(f => { fs.copyFileSync(path.join(__dirname, '../data', f), path.join(out, 'catchment/game/data', f)); fs.copyFileSync(path.join(__dirname, '../data', f), path.join(out, 'catchment/data', f)); });
console.log('built', fs.statSync(path.join(out, 'artifact.html')).size, 'bytes');

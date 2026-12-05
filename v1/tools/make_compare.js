// Builds docs/reviews/2026-12-05-design/compare.html: every screen from the overnight run (before the design build)
// beside the same screen after it, in the 3D model theme and in the paper-map theme, at phone, tablet and desktop.
// Run after the screenshot tours: node v1/tools/make_compare.js
'use strict';
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../../docs/reviews'), before = path.join(root, '2026-12-05/after'), dir = path.join(root, '2026-12-05-design');
const names = fs.readdirSync(before).filter(f => /\.jpg$/.test(f)).sort();
const have = (sub, f) => fs.existsSync(path.join(dir, 'after', sub, f));
const title = f => f.replace(/\.jpg$/, '').replace(/^(phone|tablet|desktop)-\d+-/, '').replace(/-/g, ' ');
let h = '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Catchment: before and after the design build, 5 December 2026</title><style>body{font-family:Inter,Segoe UI,sans-serif;background:#F3EEE3;color:#2A2A28;margin:0;padding:16px}h1{font-size:24px;margin:0 0 4px}h2{font-size:18px;margin:28px 0 6px;border-top:1px solid #2A2A28;padding-top:10px}h3{font-size:15px;margin:18px 0 6px;font-weight:600}.row{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;align-items:start}figure{margin:0}figcaption{font-size:13px;color:#5E5B54;margin-bottom:4px}img{max-width:100%;border:1px solid #D6CFBF;background:#fff}nav a{margin-right:12px;color:#2F7F7A}.phone img{max-height:640px}</style></head><body><h1>Catchment: before and after the design build</h1><p>5 December 2026. Left: before (the end of the overnight run). Middle: after, the 3D model theme. Right: after, the paper-map theme (also the fallback where the model cannot run). The screenshots were taken in a browser without a graphics card.</p><nav>' + ['phone', 'tablet', 'desktop'].map(v => '<a href="#' + v + '">' + v + '</a>').join('') + '</nav>';
['phone', 'tablet', 'desktop'].forEach(v => { h += '<h2 id="' + v + '">' + v[0].toUpperCase() + v.slice(1) + '</h2>';
  names.filter(f => f.indexOf(v + '-') === 0).forEach(f => { const fig = (label, src, ok) => '<figure><figcaption>' + label + '</figcaption>' + (ok ? '<img loading="lazy" src="' + src + '" alt="' + label + ': ' + title(f) + '">' : '<p>(not captured)</p>') + '</figure>';
    h += '<h3>' + title(f) + '</h3><div class="row ' + v + '">' + fig('Before', '../2026-12-05/after/' + f, true) + fig('After, model', 'after/model/' + f, have('model', f)) + fig('After, paper map', 'after/paper/' + f, have('paper', f)) + '</div>'; }); });
fs.writeFileSync(path.join(dir, 'compare.html'), h + '</body></html>'); console.log('compare.html: ' + names.length + ' screens');

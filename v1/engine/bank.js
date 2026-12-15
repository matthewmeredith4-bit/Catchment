// Reads the data bank (bank/figures.csv, bank/rules.csv) and hands the engine its numbers by key.
// The engine holds no numbers of its own: figmap.js says which bank row each key reads.
(function (C) {
'use strict';
C.BANDS = ['0_15', '16_44', '45_64', '65_74', '75_84', '85'];
C.parseCSV = function (text) {
  const rows = []; let row = [], cell = '', q = false; text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) { const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (ch !== '\r') cell += ch; }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift(), out = {};
  rows.forEach(r => { if (!r[0]) return; const o = {}; head.forEach((h, i) => { o[h] = r[i] === undefined ? '' : r[i]; }); out[o.id] = o; });
  return out;
};
const num = v => parseFloat(String(v).replace(/,/g, ''));
// '1:21:29' (h:mm:ss) -> minutes
const hms = v => { const p = String(v).split(':').map(Number); return p.length === 3 && p.every(x => !isNaN(x)) ? p[0] * 60 + p[1] + p[2] / 60 : NaN; };
// figures: {id: row} from figures.csv. Returns the data object the engine reads.
C.loadData = function (figures, map, rules) {
  const missing = [], used = {};
  const row = (id, conv) => { used[id] = 1; const r = figures[id]; if (!r || isNaN((conv || num)(r.value))) { missing.push(id); return { value: 'NaN' }; } return r; };
  const entry = key => { const m = C.FIGMAP[key]; if (!m) throw new Error('figmap has no key ' + key); return typeof m === 'string' ? { id: m } : m; };
  const D = { map, figures, rules: rules || {}, missing, used };
  D.n = key => { const m = entry(key), conv = m.hms ? hms : num; return conv(row(m.id, conv).value) * (m.scale || 1); };
  D.bands = key => { const m = entry(key); return C.BANDS.map(b => num(row(m.bands + '_' + b).value) * (m.scale || 1)); };
  D.lgd = (key, slug) => { const m = entry(key); return num(row(m.lgd.replace('{}', slug)).value) * (m.scale || 1); };
  D.has = key => !!C.FIGMAP[key];
  D.row = id => num(row(id).value); // a row read by id, for the per-hospital tables in figmap.js (C.SITE_HOSPITALS)
  // Where a number comes from, for "tap any number" in the interface and for the log header.
  D.source = key => { const m = entry(key), id = m.id || (m.bands ? m.bands + '_' + C.BANDS[0] : m.lgd.replace('{}', map.lgd[0].slug)), r = figures[id] || {};
    return { key, id, label: r.label, value: r.value, unit: r.unit, grade: r.grade, source: r.source_title, link: r.source_url, notes: r.notes }; };
  // Touch every key once so a missing bank row is reported at load, not half-way through a run.
  D.check = () => { Object.keys(C.FIGMAP).forEach(k => { const m = entry(k); if (m.id) D.n(k); else if (m.bands) D.bands(k); else map.lgd.forEach(l => D.lgd(k, l.slug)); });
    if (C.realProfile) Object.keys(C.SITE_HOSPITALS).forEach(s => C.realProfile(D, C.SITE_HOSPITALS[s]));
    if (C.zoneDeprivation) map.zones.forEach(z => C.zoneDeprivation(D, z));
    Object.keys(figures).filter(id => /^v1_covid_adm_week_/.test(id)).forEach(id => D.row(id)); // the COVID-19 replay reads these by id
    if (C.takesComplex) Object.keys(C.HOSPITAL_TRUST).forEach(h => C.takesComplex(D, { real: [h] }, { ed: 1, icu: 1 }));
    return missing.filter((x, i) => missing.indexOf(x) === i); };
  D.bankIds = () => { D.check(); const ids = Object.keys(used); if (D.ni2016 && C.NI && C.NI.bankIds) C.NI.bankIds(D).forEach(id => { if (figures[id] && ids.indexOf(id) < 0) ids.push(id); }); return ids; };
  return D;
};
// Node only: read the bank and map from disk.
C.loadDataFromDisk = function () {
  const fs = require('fs'), path = require('path'), p = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
  const D = C.loadData(C.parseCSV(p('../../bank/figures.csv')), JSON.parse(p('../map.json')), C.parseCSV(p('../../bank/rules.csv')));
  D.par = JSON.parse(p('../systems/ni_today.json'));
  D.templates = JSON.parse(p('../report_templates.json'));
  // Northern Ireland mode: the April 2016 network with its real path, budgets and events (v1/tools/make_2016.js), and the options catalogue
  const has = f => fs.existsSync(path.join(__dirname, f)); if (has('../systems/ni_2016.json')) D.ni2016 = JSON.parse(p('../systems/ni_2016.json')); D.options = has('../../bank/ni_options.csv') ? Object.values(C.parseCSV(p('../../bank/ni_options.csv'))) : [];
  D.daily = { measures: JSON.parse(p('../daily/measures.json')), crises: JSON.parse(p('../daily/crises.json')), puzzles: require('fs').existsSync(require('path').join(__dirname, '../daily/puzzles.json')) ? JSON.parse(p('../daily/puzzles.json')) : { puzzles: [] } };
  D.crisis = { cases: JSON.parse(p('../crisis/cases.json')), cards: JSON.parse(p('../crisis/cards.json')), puzzles: has('../crisis/puzzles.json') ? JSON.parse(p('../crisis/puzzles.json')) : { puzzles: [], cases: [] } }; // Seven Days (engine/crisis.js)
  const miss = D.check(); if (miss.length) throw new Error('bank/figures.csv is missing rows the engine needs: ' + miss.join(', '));
  return D;
};
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);

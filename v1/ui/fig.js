// Tap any number: a small paper tag with the value, its source and its grade (A to D, as a stamp). One helper for every
// screen, so labels read the same everywhere. Bank labels are written for the bank; plain() turns them into player's English.
(function () {
'use strict';
// how strong the evidence behind a model rule is, in plain words (bank/rules.csv, strength)
const STRENGTH = { solid: 'The evidence for this is solid.', 'direction only': 'The evidence shows which way this goes; its size is an estimate.', speculative: 'This is an estimate with little evidence, so its effect is kept small.' };
const X = window.CatchmentV1UI, D = X.D, esc = X.esc, $ = id => document.getElementById(id);
const GRADE = { A: 'published Northern Ireland figure', B: 'UK or other published figure, applied to Northern Ireland', C: 'worked out from published figures', D: 'an assumption' };
X.GRADE = GRADE;
const SWAPS = [[/\bEDs\b/g, 'A&Es'], [/\bED\b/g, 'A&E'], [/^Daily crisis: /, 'Crisis model: '], [/^Daily puzzle: /, 'Seven Days: '], [/\bcat ?([12])\b/gi, 'Category $1'], [/\bStemi\b/g, 'heart attack (STEMI)'], [/\bPpci\b/g, 'heart attack treatment (PPCI)'], [/\bnorthern ireland\b/g, 'Northern Ireland'], [/^Curve parameter: /, ''], [/^v1: /, ''], [/^NI system: /, ''], [/^Network 2026: /, ''], [/ parameter \(see notes for the formula\)/, ''], [/\bED\b/g, 'A&E'], [/\b12h\b/g, '12 hours'], [/\b4h\b/g, '4 hours'], [/\bper cent\b/g, '%'], [/\bpct\b/g, '%'],
  [/\bWTE\b/g, 'whole-time staff'], [/\bGBP million\b/gi, '£ million'], [/\bgbp m\b/gi, '£ million'], [/\bGBP\b/g, '£'], [/\bgbp\b/g, '£'], [/\bem consultant\b/, 'emergency medicine consultants'], [/\b12m\b/g, '12 months'], [/\btype1\b/gi, 'Type 1'], [/\bocc0\b/, 'occupancy where waits start'], [/\bc bed\b/, 'per bed,'], [/, as in [a-z0-9_]+/g, ''], [/\bgps\b/g, 'GPs'], [/\bicu\b/g, 'intensive care'], [/\bni\b/g, 'NI']];
X.plain = function (t) { t = String(t == null ? '' : t); SWAPS.forEach(s => { t = t.replace(s[0], s[1]); }); t = t.replace(/\s+/g, ' ').trim(); return t ? t[0].toUpperCase() + t.slice(1) : t; };
// a bank value with thousands separators and a unit that does not repeat the label
X.figValue = function (s) { let v = String(s.value == null ? '' : s.value), u = X.plain(s.unit || '').replace(/^[A-Z]/, c => c.toLowerCase());
  if (/^-?\d{5,}(\.\d+)?$/.test(v)) v = (+v).toLocaleString('en-GB');
  if (/^(share|proportion|fraction)\b/i.test(u) && /^-?\d*\.?\d+$/.test(v) && Math.abs(+v) <= 1) return (+(+v * 100).toFixed(1) + '%' + u.replace(/^(share|proportion|fraction)/i, '').replace(/^ of SOAs/, ' of small areas')).trim(); // "0.3 share" reads as 30%
  if (/^%|^£/.test(u) && u.length <= 12) return (u[0] === '£' ? '£' + v + u.slice(1) : v + u).trim();
  if (u && X.plain(s.label || '').toLowerCase().indexOf(u.toLowerCase()) >= 0 && u.length > 14) u = ''; return (v + ' ' + u).trim(); };
const stamp = g => '<span class="stamp stamp-' + esc(g) + '" title="Grade ' + esc(g) + ': ' + esc(GRADE[g] || '') + '">' + esc(g) + '</span>';
X.stamp = stamp;
// one source line for lists (decision options, measures, info cards)
X.srcLine = function (key, s) { s = s || D.source(key); return '<div class="src-line">' + stamp(s.grade) + ' <span>' + esc(X.plain(s.label)) + ': <b>' + esc(X.figValue(s)) + '</b> · grade ' + esc(s.grade) + (/^[CD]$/.test(s.grade) ? ' (' + (s.grade === 'D' ? 'an assumption' : 'worked out') + ')' : '') + ' · <a href="' + esc(s.link) + '" target="_blank" rel="noopener">' + esc(s.source) + '</a></span></div>'; };
X.rowSource = id => { const r = D.figures[id] || {}; return { id, label: r.label, value: r.value, unit: r.unit, grade: r.grade, source: r.source_title, link: r.source_url, notes: r.notes }; };
// a number that can be tapped: fig(key, text) for an engine key, figRow(id, text) for a bank row, figRule(rule, text) for a model result
X.fig = (key, text) => '<button type="button" class="fig" data-fig="' + esc(key) + '">' + text + '</button>';
X.figRow = (id, text) => '<button type="button" class="fig" data-fig-row="' + esc(id) + '">' + text + '</button>';
X.figRule = (rule, text, what) => '<button type="button" class="fig" data-fig-rule="' + esc(rule) + '"' + (what ? ' data-fig-what="' + esc(what) + '"' : '') + '>' + text + '</button>';
const tag = document.createElement('div'); tag.id = 'figTag'; tag.className = 'fig-tag'; tag.hidden = true; tag.setAttribute('role', 'dialog'); tag.setAttribute('aria-label', 'Where this number comes from'); document.body.appendChild(tag);
function show(btn) { let h = '';
  if (btn.dataset.fig || btn.dataset.figRow) { let s; try { s = btn.dataset.fig ? D.source(btn.dataset.fig) : X.rowSource(btn.dataset.figRow); } catch (e) { return; }
    h = '<div class="fig-tag-head">' + stamp(s.grade) + '<b>' + esc(X.figValue(s)) + '</b></div><p>' + esc(X.plain(s.label)) + '</p><p class="soft">Grade ' + esc(s.grade) + ': ' + esc(GRADE[s.grade] || '') + '.' + (/^[CD]$/.test(s.grade) && s.notes ? ' ' + esc(String(s.notes).slice(0, 220)) + (String(s.notes).length > 220 ? '…' : '') : '') + '</p><p><a href="' + esc(s.link) + '" target="_blank" rel="noopener">' + esc(s.source) + '</a></p>'; }
  else { const ids = btn.dataset.figRule.split(','), what = btn.dataset.figWhat || '';
    h = '<div class="fig-tag-head"><span class="stamp stamp-M" title="From the model">M</span><b>' + esc(btn.textContent) + '</b></div><p>' + esc(what || 'This number comes out of the model, not straight from a source.') + '</p>' + ids.filter(r => D.rules[r]).map(r => { const q = D.rules[r]; return '<p class="soft">' + esc(q.rule_plain_english || q.mechanic || '') + (STRENGTH[q.strength] ? ' ' + STRENGTH[q.strength] : '') + ' <span class="rule-id" title="The rule\'s id in the data bank">(' + esc(r) + ')</span></p>'; }).join('') + '<p class="soft">Open Sources and method for the back-test against Northern Ireland\'s real figures.</p>'; }
  tag.innerHTML = h + '<button type="button" class="small" id="figTagClose">Close</button>'; tag.hidden = false;
  // where the tag sits is data (next to the number tapped), not styling
  const r = btn.getBoundingClientRect(), w = Math.min(320, window.innerWidth - 16); tag.style.width = w + 'px'; const th = tag.offsetHeight;
  tag.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left)) + 'px'; tag.style.top = (r.bottom + th + 12 < window.innerHeight ? r.bottom + 6 : Math.max(8, r.top - th - 6)) + 'px';
  $('figTagClose').onclick = () => { tag.hidden = true; btn.focus(); }; }
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('.fig'); if (b) { ev.preventDefault(); ev.stopPropagation(); show(b); return; } if (!tag.hidden && !tag.contains(ev.target)) tag.hidden = true; }, true);
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !tag.hidden) { tag.hidden = true; ev.stopPropagation(); } }, true);
})();

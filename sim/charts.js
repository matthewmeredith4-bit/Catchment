// Draws the report's charts as plain SVG (no libraries): docs/score-by-strategy.svg and docs/lever-value.svg.
// Reads docs/data/strategies-tier1.json (npm run sim -- --json ...), docs/data/opt-tier1.json and docs/data/levers-tier1.json.
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/data', f), 'utf8'));
const INK = '#191919', INK2 = '#666666', GRID = '#e4e4e4', BLUE = '#257de0', ORANGE = '#f47230', BG = '#ffffff';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const font = 'font-family="Barlow, Helvetica, Arial, sans-serif"';

// Horizontal bars: mean with a whisker from worst to best seed; a dashed line for par
function scoreChart(rows, par, title, sub) { const W = 760, L = 230, R = 70, rowH = 30, top = 70, H = top + rows.length * rowH + 50, max = 80, x = v => L + (W - L - R) * Math.max(0, v) / max;
  let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" ' + font + '><rect width="100%" height="100%" fill="' + BG + '"/>';
  s += '<text x="16" y="28" font-size="18" font-weight="600" fill="' + INK + '">' + esc(title) + '</text><text x="16" y="50" font-size="13" fill="' + INK2 + '">' + esc(sub) + '</text>';
  for (let v = 0; v <= max; v += 20) s += '<line x1="' + x(v) + '" x2="' + x(v) + '" y1="' + (top - 6) + '" y2="' + (H - 40) + '" stroke="' + GRID + '"/><text x="' + x(v) + '" y="' + (H - 22) + '" font-size="12" fill="' + INK2 + '" text-anchor="middle">' + v + '</text>';
  rows.forEach((r, i) => { const y = top + i * rowH, c = r.highlight ? ORANGE : BLUE;
    s += '<text x="' + (L - 10) + '" y="' + (y + 15) + '" font-size="13" fill="' + INK + '" text-anchor="end">' + esc(r.name) + '</text>';
    s += '<rect x="' + L + '" y="' + (y + 4) + '" width="' + Math.max(1, x(r.mean) - L) + '" height="16" rx="3" fill="' + c + '"><title>' + esc(r.name) + ': mean ' + r.mean.toFixed(1) + ', worst ' + r.min.toFixed(1) + ', best ' + r.max.toFixed(1) + '</title></rect>';
    if (r.max - r.min > 0.3) s += '<line x1="' + x(r.min) + '" x2="' + x(r.max) + '" y1="' + (y + 12) + '" y2="' + (y + 12) + '" stroke="' + INK + '" stroke-width="1.5"/><line x1="' + x(r.min) + '" x2="' + x(r.min) + '" y1="' + (y + 7) + '" y2="' + (y + 17) + '" stroke="' + INK + '" stroke-width="1.5"/>';
    s += '<text x="' + (x(Math.max(r.mean, r.max)) + 10) + '" y="' + (y + 16) + '" font-size="12" fill="' + INK + '">' + r.mean.toFixed(1) + '</text>'; });
  s += '<line x1="' + x(par) + '" x2="' + x(par) + '" y1="' + (top - 6) + '" y2="' + (H - 40) + '" stroke="' + INK + '" stroke-dasharray="4 3" stroke-width="1.5"/><text x="' + (x(par) + 4) + '" y="' + (top - 10) + '" font-size="12" fill="' + INK + '">par (NI\'s real hospitals) ' + par.toFixed(1) + '</text>';
  return s + '<text x="' + L + '" y="' + (H - 4) + '" font-size="12" fill="' + INK2 + '">final score (bar = mean over seeds; line = worst to best seed)</text></svg>'; }

// Diverging bars: score change per £100m (10-year money), positive right, negative left
function leverChart(rows, title, sub) { const W = 760, L = 300, R = 60, rowH = 28, top = 70, H = top + rows.length * rowH + 50, lim = Math.max(...rows.map(r => Math.abs(r.v))) * 1.1, mid = L + (W - L - R) / 2, x = v => mid + (W - L - R) / 2 * v / lim;
  let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" ' + font + '><rect width="100%" height="100%" fill="' + BG + '"/>';
  s += '<text x="16" y="28" font-size="18" font-weight="600" fill="' + INK + '">' + esc(title) + '</text><text x="16" y="50" font-size="13" fill="' + INK2 + '">' + esc(sub) + '</text>';
  s += '<line x1="' + mid + '" x2="' + mid + '" y1="' + (top - 6) + '" y2="' + (H - 40) + '" stroke="' + INK2 + '"/>';
  rows.forEach((r, i) => { const y = top + i * rowH, c = r.v >= 0 ? BLUE : ORANGE, x0 = Math.min(mid, x(r.v)), w = Math.max(1, Math.abs(x(r.v) - mid));
    s += '<text x="' + (L - 10) + '" y="' + (y + 15) + '" font-size="12.5" fill="' + INK + '" text-anchor="end">' + esc(r.name) + '</text>';
    s += '<rect x="' + x0 + '" y="' + (y + 4) + '" width="' + w + '" height="15" rx="3" fill="' + c + '"><title>' + esc(r.name) + ': ' + r.v.toFixed(2) + ' points per £100m</title></rect>';
    s += '<text x="' + (r.v >= 0 ? x(r.v) + 5 : x(r.v) - 5) + '" y="' + (y + 16) + '" font-size="12" fill="' + INK + '" text-anchor="' + (r.v >= 0 ? 'start' : 'end') + '">' + (r.v >= 0 ? '+' : '') + r.v.toFixed(2) + '</text>'; });
  return s + '<text x="' + L + '" y="' + (H - 12) + '" font-size="12" fill="' + INK2 + '">blue: spending on it gains points · orange: spending on it loses points</text></svg>'; }

if (require.main === module) {
  const st = rd('strategies-tier1.json'), opt = rd('opt-tier1.json'), names = { nothing: 'Do nothing', minimum: 'Minimum legal build (1 ED, 50 beds)', random: 'Random legal plans', spam: 'Spam: 45 smallest hospitals', spam20: 'Spam: 20 equal hospitals', centralise: 'Centralise: 4 hubs + urgent care', dispersed: 'Dispersed: 9 local hospitals', uccspam: 'Urgent care in every town', reallike: 'Today\'s layout, rebuilt', greedy: 'Greedy (best one-step gain)', community: 'Community-first' };
  const rows = Object.keys(st.out).filter(k => k !== 'community').map(k => ({ name: names[k] || k, mean: st.out[k].stats.mean, min: st.out[k].stats.min, max: st.out[k].stats.max }));
  rows.push({ name: 'Optimiser\'s best plan', mean: opt.best.holdout.mean, min: opt.best.holdout.min, max: opt.best.holdout.max, highlight: true }); rows.sort((a, b) => b.mean - a.mean);
  fs.writeFileSync(path.join(ROOT, 'docs/score-by-strategy.svg'), scoreChart(rows, st.par.mean, 'Final score by strategy, Tier 1 Rebuild', st.out.centralise.seeds + ' seeds each (optimiser: ' + opt.nHold + ' held-out seeds); higher is better, maximum 120'));
  // every lever in the "spend" direction: points gained per £100m spent on it (for something the plan already has, the points it would lose per £100m saved)
  const NAMES = { 'drop a stroke unit (smallest ED with one)': 'a stroke unit the plan has', 'drop a trauma unit (smallest ED with one)': 'the major trauma centre', 'drop a heart unit (smallest ED with one)': 'a heart attack centre the plan has',
    '-100 beds at the largest ED': 'the last 100 beds at the largest hospital', 'remove one urgent care unit': 'an urgent care unit the plan has', 'add an urgent care unit': 'one more urgent care unit', 'add a stroke unit (largest eligible ED without one)': 'one more stroke unit',
    'add a heart unit (largest eligible ED without one)': 'one more heart attack centre', '+100 beds at the largest ED': 'more beds than the budgets allow', 'open winter beds in the year-1 flu winter': 'event: open winter beds', 'do NOT pay the retention premium': 'event: pay the retention premium',
    'settle the strike early': 'event: settle the strike early', 'raise care home fees': 'event: raise care home fees', 'add a planned care hub': 'Tier 2: a planned care hub', 'add community care': 'Tier 2: a community care service', 'add a GP access scheme': 'Tier 2: a GP access scheme' };
  const lv = rd('levers-tier1.json'), lv2 = rd('levers-tier2.json'), pickRows = (L, only) => L.rows.filter(r => NAMES[r.lever] && r.scorePerM != null && (!only || NAMES[r.lever].startsWith('Tier 2'))).map(r => ({ name: NAMES[r.lever], v: 100 * r.scorePerM }));
  const lr = pickRows(lv).concat(pickRows(lv2, true)).sort((a, b) => b.v - a.v);
  fs.writeFileSync(path.join(ROOT, 'docs/lever-value.svg'), leverChart(lr, 'What each lever is worth: score points per £100m', 'One change at a time to the optimiser\'s best plan, ' + lv.seeds + ' seeds. Money = build cost + 10 years of running cost.'));
  console.log('wrote docs/score-by-strategy.svg and docs/lever-value.svg'); }
module.exports = { scoreChart, leverChart };

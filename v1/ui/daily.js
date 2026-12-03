// The Daily puzzle (A7): one trust area, a few pieces and one twist, scored instantly (engine/daily.js). The first submitted
// answer each day counts; after that it is practice. No streaks. The share line gives the piece shapes and stars only.
(function () {
'use strict';
const C = window.CatchmentV1, X = window.CatchmentV1UI, D = X.D, state = X.state, fmt = X.fmt, esc = X.esc, $ = id => document.getElementById(id), Y = C.Daily;
const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
let pz = null, place = null, best = null, done = null, last = null;
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const name = id => (D.map.sites.find(s => s.id === id) || D.map.zones.find(z => z.id === id) || {}).name || id;
function solved() { if (best) return best; const k = 'daily_best_' + pz.n, c = X.store.get(k); if (c && c.score) return (best = c); best = Y.solve(D, pz); X.store.set(k, { score: best.score, place: best.place }); return best; }
function siteClick(id) { if (pz.sites.indexOf(id) < 0) return true; const i = place.ae.indexOf(id);
  if (i < 0) { if (place.ae.length >= pz.ae) { X.say('All ' + pz.ae + ' A&E hospitals are placed. Tap one to move the stroke unit there; tap the stroke unit\'s hospital to remove it.'); return true; } place.ae.push(id); if (!place.stroke) place.stroke = id; }
  else if (place.stroke !== id) place.stroke = id; else { place.ae.splice(i, 1); place.stroke = place.ae[0] || null; }
  X.draw(); return true; }
function zoneClick(id) { if (pz.zones.indexOf(id) < 0) return; const i = place.amb.indexOf(id);
  if (i >= 0) place.amb.splice(i, 1); else if (place.amb.length < pz.amb) place.amb.push(id); else { X.say('All ' + pz.amb + ' ambulance base' + (pz.amb > 1 ? 's are' : ' is') + ' placed. Tap one to remove it.'); return; } X.draw(); }
function panel(box) { const r = Y.score(D, pz, place), left = [pz.ae - place.ae.length, place.stroke ? 0 : 1, pz.amb - place.amb.length];
  let h = '<h2>Daily #' + pz.n + '</h2><p class="soft">' + DAYS[pz.weekday] + ' ' + pz.iso + ' · ' + esc(X.TRUSTS[pz.trust]) + ' trust area · harder each day from Monday to Sunday</p>'
    + '<p>Place <b>' + pz.ae + ' A&E hospitals</b> (●, tap a site), make one the <b>stroke unit</b> (▲, tap an A&E) and place <b>' + pz.amb + ' ambulance base' + (pz.amb > 1 ? 's' : '') + '</b> (■, tap a town). Get people to the right door fastest.</p>'
    + '<p id="dailyTwist"><b>Today\'s twist.</b> ' + esc(pz.twist.text) + '</p>'
    + '<p id="dailyPieces">To place: ' + (left[0] ? left[0] + ' ●  ' : '') + (left[1] ? '1 ▲  ' : '') + (left[2] ? left[2] + ' ■' : '') + (left.every(x => !x) ? 'nothing; submit when ready.' : '') + '</p>'
    + '<p id="dailyScore">' + (r ? 'Average minutes from a 999 call to the right door: <b>' + r.score.toFixed(1) + '</b> (emergencies ' + r.emergency.toFixed(1) + ', stroke ' + r.stroke.toFixed(1) + (r.moved > 0.001 ? '; ' + Math.round(r.moved * 100) + '% moved on from a full A&E' : '') + ').' : 'Place every piece to see your score.') + '</p>';
  if (done) { h += '<div id="dailyResult"><h3>' + '★'.repeat(done.stars) + '☆'.repeat(3 - done.stars) + ' today\'s answer</h3><p>You scored ' + done.score.toFixed(1) + ' minutes; the best possible is ' + done.best.toFixed(1) + '. 3 stars within ' + Math.round(pz.tol3 * 100) + '% of the best, 2 stars within ' + Math.round(pz.tol2 * 100) + '%.</p>'
      + '<p>Share: <code id="dailyShare">' + esc(done.share) + '</code> <button class="small" id="btnCopyShare">Copy</button></p>'
      + (last ? '<p id="dailyPractice">Practice: ' + last.score.toFixed(1) + ' minutes, ' + '★'.repeat(last.stars) + '☆'.repeat(3 - last.stars) + '. Practice does not change today\'s result.</p>' : '<p class="soft">Keep playing to practise: only your first answer counts. A new puzzle comes tomorrow.</p>') + '</div>'; }
  const f = D.figures[pz.fact]; if (done && f) h += '<p id="dailyFact"><b>Today\'s fact.</b> ' + esc(f.label) + ': ' + esc(f.value) + ' ' + esc(f.unit) + ' (grade ' + esc(f.grade) + ', <a href="' + esc(f.source_url) + '" target="_blank" rel="noopener">' + esc(f.source_title) + '</a>).</p>';
  box.innerHTML = h; const cp = $('btnCopyShare'); if (cp) cp.onclick = () => { try { navigator.clipboard.writeText(done.share).then(() => X.say('Copied.'), () => X.say('Select the line to copy it.')); } catch (e) { X.say('Select the line to copy it.'); } };
  $('btnPlay').textContent = done ? 'Submit practice' : 'Submit'; }
function submit() { const r = Y.score(D, pz, place); if (!r) { X.say('Place every piece first.'); return; } const b = solved(), stars = Y.stars(pz, r.score, b.score);
  if (!done) { done = { n: pz.n, score: r.score, best: b.score, stars, share: Y.share(pz, stars) }; X.store.set('daily_' + pz.n, done); } else last = { score: r.score, stars };
  X.draw(); }
X.modes.daily = { start() {
  const m = /[?&]n=(\d+)/.exec(location.search || ''); pz = Y.make(D, m ? +m[1] : Y.number(D, today())); place = { ae: [], stroke: null, amb: [] }; best = null; last = null; done = X.store.get('daily_' + pz.n);
  ['btnToday', 'btnClear', 'btnUndo', 'budget', 'wages'].forEach(k => { $(k).hidden = true; });
  X.planPanel = panel; X.noMoving = true; X.siteClick = siteClick; X.zoneClick = zoneClick; X.siteHidden = id => pz.sites.indexOf(id) < 0;
  X.siteClass = id => place.ae.indexOf(id) >= 0 ? ' built daily-ae' + (place.stroke === id ? ' daily-stroke' : '') : '';
  X.afterDraw = () => { Object.keys(X.zoneEls).forEach(z => X.zoneEls[z].classList.toggle('daily-amb', place.amb.indexOf(z) >= 0)); };
  X.playMode = submit; X.playLabel = 'Submit'; X.saveState = () => ({ n: pz.n, place }); X.setFocus(pz.trust); },
  resume(extra) { if (extra && extra.place && extra.n === pz.n) place = extra.place; } };
X.daily = () => ({ pz, place, best: solved(), done });
})();

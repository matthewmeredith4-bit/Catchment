// The Black Death in 1348 (Outbreak, Beta): a historical novelty, grade D throughout, separate from the main game. Pick the
// methods of the time and see how many people fell ill in a port town and its countryside. Deaths are never counted.
(function () {
'use strict';
const C = window.CatchmentV1, X = window.CatchmentV1UI, D = X.D, state = X.state, fmt = X.fmt, esc = X.esc, $ = id => document.getElementById(id), B = C.BlackDeath;
const LINE = 'A historical novelty with rough, speculative figures (grade D): the Black Death reaches Ulster\'s ports in 1348. The game counts people who fell ill, not deaths.';
let on = {}, res = null, open = {};
const pc = v => Math.round(v * 100) + '%';
function src(key) { const s = D.source(key); return '<div>' + esc(s.label) + ': <b>' + esc(s.value) + '</b> ' + esc(s.unit || '') + ' · grade ' + esc(s.grade) + ' (speculative) · ' + esc(s.notes || '') + '</div>'; }
function months(r) { const M = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], rows = [];
  r.weeks.forEach((w, i) => { const m = Math.min(M.length - 1, Math.floor(i * 12 / 52)), k = M[m] + ' ' + (m < 6 ? 1348 : m < 18 ? 1349 : 1350); let q = rows.find(x => x.k === k); if (!q) rows.push(q = { k, t: 0, c: 0 }); q.t += w.town; q.c += w.country; });
  return '<table id="bdMonths"><tr><th>Month</th><th>Fell ill in the town</th><th>In the countryside</th></tr>' + rows.filter(q => q.t + q.c >= 0.5).map(q => '<tr><td>' + q.k + '</td><td>' + fmt(q.t) + '</td><td>' + fmt(q.c) + '</td></tr>').join('') + '</table>'; }
function panel(box) {
  box.innerHTML = '<h2>Medieval methods</h2><p class="soft">Plague reaches a walled port town by ship in the summer of 1348. Choose what the town does, then Play. Nobody in 1348 knew that fleas and people carried it.</p>'
    + B.METHODS.map(m => '<div class="measure"><label><input type="checkbox" class="bd-method" data-method="' + m.id + '"' + (on[m.id] ? ' checked' : '') + '> ' + esc(m.name) + '</label> <button class="small measure-ev" data-ev="' + m.id + '">Evidence</button><div class="measure-src" id="bd_' + m.id + '"' + (open[m.id] ? '' : ' hidden') + '>' + m.keys.map(src).join('') + '</div></div>').join('')
    + (res ? '<div id="bdReport"><h3>By the end of 1349</h3><p><b>' + pc(res.town) + '</b> of the ' + fmt(res.townPeople) + ' people in the town fell ill, and <b>' + pc(res.country) + '</b> of the ' + fmt(res.countryPeople) + ' in the countryside.' + (on.port ? ' Closing the port delayed the first cases by ' + res.arrive + ' weeks but did not stop them.' : '') + '</p>' + months(res)
      + '<p class="soft">From the record: Friar John Clyn of Kilkenny wrote of the plague in 1348 and left parchment for his annals to be continued "if haply any man survive" (' + esc(D.figures.v1_cv_bd_clyn.source_title) + '). No reliable figure survives for how many people in Ireland died (' + esc(D.figures.v1_cv_bd_mortality.source_title) + ').</p></div>' : '');
  box.querySelectorAll('.bd-method').forEach(c => { c.onchange = () => { on[c.dataset.method] = c.checked; res = null; X.draw(); }; });
  box.querySelectorAll('.measure-ev').forEach(b => { b.onclick = () => { open[b.dataset.ev] = !open[b.dataset.ev]; $('bd_' + b.dataset.ev).hidden = !open[b.dataset.ev]; }; });
}
X.modes.plague1348 = { start() { on = {}; res = null; open = {}; X.showStrip('<span id="outbreakNote">' + esc(LINE) + '</span>');
  ['btnToday', 'btnClear', 'btnUndo', 'budget', 'wages'].forEach(k => { $(k).hidden = true; });
  X.planPanel = panel; X.noMoving = true; X.siteClick = () => true; X.siteHidden = () => true; X.playLabel = 'Play 1348';
  X.saveState = () => ({ on }); X.playMode = () => { res = B.run(D, on); X.draw(); }; },
  resume(extra) { if (extra && extra.on) on = extra.on; } };
})();

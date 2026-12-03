// The opening menu (A2): one card per mode, no tutorial. Every mode has a Menu button back to it.
// A link straight to a mode (index.html#design, #ni, #daily, #covid, #wnv, #plague1348) skips the menu.
// Save and resume (A11): localStorage, always inside try/catch; the game works the same without it.
(function () {
'use strict';
const X = window.CatchmentV1UI, state = X.state, $ = id => document.getElementById(id);
const CARDS = [
  { id: 'design', name: 'Design', line: 'Build NI\'s health system from scratch and run it for 10 years.' },
  { id: 'ni', name: 'Northern Ireland', line: 'Take charge of today\'s real system. Make a decision each year and deal with the fallout.' },
  { id: 'daily', name: 'Daily', line: 'One five-minute puzzle a day. Same map for everyone.' },
  { id: 'outbreak', name: 'Outbreak', beta: true, line: 'Three scenarios: COVID-19, a mosquito-borne virus, the Black Death.' }
];
const OUTBREAKS = [
  { id: 'covid', name: 'COVID-19 in 2020', line: 'Choose the measures; your hospital admissions are compared with what really happened.' },
  { id: 'wnv', name: 'A new mosquito-borne virus', line: 'West Nile virus reaches Ireland in a warming climate: plan the system and run it for 10 years.' },
  { id: 'plague1348', name: 'The Black Death in 1348', line: 'A historical novelty with rough figures: medieval Ulster and the methods of the time.' }
];
// storage that never breaks the game
X.store = {
  get(k) { try { const v = window.localStorage.getItem('catchment_' + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
  set(k, v) { try { window.localStorage.setItem('catchment_' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { window.localStorage.removeItem('catchment_' + k); } catch (e) { /* storage unavailable */ } }
};
// Clears what one mode set up, so the next starts clean.
const HOOKS = ['playMode', 'onEnd', 'onReplay', 'backHandler', 'replayPanel', 'reportTop', 'parLabel', 'playLabel', 'budgetLabel', 'buildBudget', 'refuse', 'siteClick', 'siteHidden', 'siteClass', 'planTop', 'noFirstStop', 'noMoving', 'removeLabel', 'zoneClick', 'afterDraw', 'saveState', 'planPanel'];
X.enterMode = function (id) {
  HOOKS.forEach(h => { delete X[h]; }); X.dayHooks.length = 0;
  ['menu', 'decision', 'sheet', 'infocard', 'dialog'].forEach(k => { const e = $(k); if (e) e.hidden = true; });
  $('banner').hidden = true; $('flash').hidden = true; $('news').innerHTML = ''; $('strip').hidden = true; $('strip').innerHTML = '';
  state.game = id; state.mode = 'plan'; state.run = null; state.playing = false; state.report = false; state.sel = null; state.tab = 'hospitals'; state.history = []; state.outbreak = ''; state.day0 = 0;
  ['btnToday', 'btnClear', 'btnUndo', 'btnPlay', 'btnSave', 'budget', 'wages'].forEach(k => { $(k).hidden = false; });
  X.setFocus(null); X.load({ nodes: [] }, true); state.history = [];
  const card = CARDS.concat(OUTBREAKS).find(c => c.id === id) || {}; $('modeName').innerHTML = card.name ? '· ' + card.name + (card.beta || OUTBREAKS.includes(card) ? ' <span class="beta">Beta</span>' : '') : '';
  try { if (history.replaceState) history.replaceState(null, '', '#' + id); } catch (e) { /* file:// pages may refuse */ }
  (X.modes[id] && X.modes[id].start || (() => {}))(); X.draw();
};
X.showMenu = function () { clearTimeout(X._t); state.playing = false; state.game = 'menu'; $('menu').hidden = false; $('decision').hidden = true; $('menuOutbreaks').hidden = true;
  const cards = $('menuCards'); cards.innerHTML = '';
  CARDS.forEach(c => { const b = document.createElement('button'); b.className = 'menu-card'; b.dataset.mode = c.id; b.innerHTML = '<span class="name">' + c.name + (c.beta ? ' <span class="beta">Beta</span>' : '') + '</span><span class="line">' + c.line + '</span>';
    b.onclick = () => { if (c.id === 'outbreak') { $('menuOutbreaks').hidden = !$('menuOutbreaks').hidden; } else X.enterMode(c.id); }; cards.appendChild(b); });
  const sub = $('menuOutbreaks'); sub.innerHTML = '';
  OUTBREAKS.forEach(o => { const b = document.createElement('button'); b.className = 'menu-card'; b.dataset.mode = o.id; b.innerHTML = '<span class="name">' + o.name + ' <span class="beta">Beta</span></span><span class="line">' + o.line + '</span>'; b.onclick = () => X.enterMode(o.id); sub.appendChild(b); });
  const saved = X.store.get('save'), r = $('menuResume');
  r.hidden = !saved; if (saved) { r.innerHTML = 'Saved ' + saved.when + ' (' + (CARDS.concat(OUTBREAKS).find(c => c.id === saved.game) || { name: saved.game }).name + '). <button id="btnResume">Resume</button> <button id="btnForget" class="small">Forget it</button>';
    $('btnResume').onclick = () => X.resume(saved); $('btnForget').onclick = () => { X.store.del('save'); X.showMenu(); }; }
};
X.save = function () { const data = { game: state.game, when: new Date().toLocaleString('en-GB'), spec: X.spec(), extra: X.saveState ? X.saveState() : null };
  X.say(X.store.set('save', data) ? 'Saved on this device. Resume it from the menu.' : 'This browser will not let the game save (storage is switched off), but you can carry on playing.'); return data; };
X.resume = function (saved) { X.enterMode(saved.game); X.load(saved.spec, true); state.history = []; if (X.modes[saved.game] && X.modes[saved.game].resume && saved.extra) X.modes[saved.game].resume(saved.extra); X.draw(); };
$('btnMenu').onclick = () => X.showMenu();
$('btnSave').onclick = () => X.save();
window.addEventListener('hashchange', () => { const h = (location.hash || '').slice(1); if (h && h !== state.game && (X.modes[h] || h === 'design')) X.enterMode(h); });
X.boot = function () { const h = (location.hash || '').slice(1); if (h && (X.modes[h] || h === 'design')) X.enterMode(h); else X.showMenu(); };
X.modes.design = { start() {} };
})();

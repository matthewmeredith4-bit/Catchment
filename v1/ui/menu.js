// The opening menu: the live map with the four modes as plain buttons on it (along the bottom on a phone, down the left
// on a wide screen), no card and no tutorial. A button's one-line description shows on hover, focus or a long press.
// Every mode has a Menu button back to it.
// A link straight to a mode (index.html#design, #ni, #week, #case_ransom, #covid ...) skips the menu.
// Save and resume (A11): localStorage, always inside try/catch; the game works the same without it.
(function () {
'use strict';
const X = window.CatchmentV1UI, state = X.state, $ = id => document.getElementById(id);
const CARDS = [
  { id: 'design', name: 'Design', line: 'See where Northern Ireland is heading, then fix today\'s system or build your own and run it for 10 years.', goal: 'Goal: a better score than Northern Ireland today after 10 years.' },
  { id: 'scenario', name: 'Scenarios', line: 'Short challenges on today\'s system: one area or one problem, a year or three, up to three stars.' },
  { id: 'ni', name: 'Northern Ireland', line: 'Run the real system from 2016 to 2026. Each year, choose from the options that were really on the table.', goal: 'Goal: do better than Northern Ireland really did, 2016 to 2026, on lives, waiting times, cost and fairness.' },
  { id: 'seven', name: 'Seven Days', beta: true, line: 'One real crisis from somewhere in the world, set down in one trust here. Seven days, one decision a day, up to three stars.' }
];
// 16 Dec 2026 (Matt): the three-day Daily, the mosquito-borne virus and the Black Death were deleted. COVID-19 is the long
// case under Seven Days; its entry below is how #covid opens.
const OUTBREAKS = [
  { id: 'covid', name: 'COVID-19 in 2020', short: 'COVID-19', line: 'Choose the measures; your hospital admissions are compared with what really happened.', goal: 'Goal: fewer COVID-19 hospital admissions than really happened, at a lower cost to schools, planned care and the economy.' },
];
// storage that never breaks the game
X.store = {
  get(k) { try { const v = window.localStorage.getItem('catchment_' + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
  set(k, v) { try { window.localStorage.setItem('catchment_' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { window.localStorage.removeItem('catchment_' + k); } catch (e) { /* storage unavailable */ } }
};
// Clears what one mode set up, so the next starts clean.
const HOOKS = ['playMode', 'onEnd', 'onReplay', 'backHandler', 'replayPanel', 'reportTop', 'parLabel', 'playLabel', 'budgetLabel', 'buildBudget', 'refuse', 'siteClick', 'siteHidden', 'siteClass', 'planTop', 'noFirstStop', 'noMoving', 'removeLabel', 'planIntro', 'budgetText', 'trayTall', 'budgetWhy', 'backLabel', 'dateLabel', 'statusKey', 'zoneClick', 'afterDraw', 'saveState', 'planPanel', 'speeds', 'onSkip', 'ownStops', 'lastDayOf', 'tabFilter', 'onLeave', 'planFoot', 'reportHead', 'topPar', 'reportAfter', 'reportMoreTop'];
X.enterMode = function (id) { const was = state.game; if (X.onLeave) X.onLeave();
  HOOKS.forEach(h => { delete X[h]; }); X.dayHooks.length = 0;
  document.body.classList.remove('at-menu');
  if (was === 'menu') leaveMenu(); else ['menuBar', 'menuTitle', 'menuSettings'].forEach(k => { $(k).hidden = true; });
  ['menu', 'decision', 'sheet', 'infocard', 'dialog'].forEach(k => { const e = $(k); if (e) e.hidden = true; });
  $('banner').hidden = true; $('flash').hidden = true; $('news').innerHTML = ''; $('strip').hidden = true; $('strip').innerHTML = '';
  state.game = id; state.mode = 'plan'; state.run = null; state.playing = false; state.report = false; state.sel = null; state.tab = 'hospitals'; state.history = []; state.outbreak = ''; state.day0 = 0; state.speed = X.SPEEDS[1]; X.skipLabel();
  ['btnToday', 'btnClear', 'btnUndo', 'btnPlay', 'btnSave', 'budget', 'wages'].forEach(k => { $(k).hidden = false; });
  X.setFocus(null); X.load({ nodes: [] }, true); state.history = [];
  const card = CARDS.concat(OUTBREAKS, X.scenarios || [], X.sevenList ? X.sevenList().map(c => Object.assign({}, c, { name: c.full || c.name, beta: true })) : []).find(c => c.id === id) || {}; $('modeName').innerHTML = card.name ? card.name + (card.beta || OUTBREAKS.includes(card) ? ' <span class="beta">Beta</span>' : '') : '';
  X.goal = card.goal || ''; $('goalText').textContent = X.goal; $('goalLine').hidden = !X.goal; document.title = 'Catchment' + (card.name ? ' · ' + card.name : '');
  // the browser's Back button returns to the menu: entering a mode from the menu adds one history entry
  try { if ((location.hash || '').slice(1) !== id) { if (was === 'menu' && history.pushState) history.pushState(null, '', '#' + id); else if (history.replaceState) history.replaceState(null, '', '#' + id); } } catch (e) { /* file:// pages may refuse */ }
  (X.modes[id] && X.modes[id].start || (() => {}))(); X.draw();
};
// one mode button: its drawing, its name, a small Beta tag, and its one line (shown on hover, focus or a long press)
const HOLD_MS = 450;
function modeButton(c, act) { const b = document.createElement('button'); b.className = 'menu-card mode-btn'; b.dataset.mode = c.id; b.setAttribute('aria-label', (c.full || c.name) + (c.beta ? ' (Beta)' : '') + '. ' + c.line);
  b.innerHTML = '<span class="vignette" aria-hidden="true">' + (X.vignette ? X.vignette(c.id) || X.vignette(/^scn_/.test(c.id) ? 'scenario' : /^(week|case_)/.test(c.id) ? 'seven' : 'outbreak') : '') + '</span><span class="name">' + c.name + (c.beta ? ' <span class="beta">Beta</span>' : '') + '</span>';
  const line = on => { const l = $('menuLine'); if (on) { l.textContent = c.line; l.hidden = false; l.dataset.for = c.id; } else if (l.dataset.for === c.id) { l.hidden = true; l.dataset.for = ''; } };
  let t = null, held = false; // a long press shows the line and does not start the mode
  b.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') line(true); }); b.addEventListener('pointerleave', () => { clearTimeout(t); if (!held) line(false); });
  b.addEventListener('focus', () => { if (b.matches(':focus-visible')) line(true); }); b.addEventListener('blur', () => line(false));
  b.addEventListener('pointerdown', ev => { held = false; if (ev.pointerType === 'mouse') return; clearTimeout(t); t = setTimeout(() => { held = true; line(true); if (window.CatchmentFeel) window.CatchmentFeel.haptic('tick'); }, HOLD_MS); });
  ['pointerup', 'pointercancel'].forEach(k => b.addEventListener(k, () => clearTimeout(t)));
  b.addEventListener('contextmenu', ev => ev.preventDefault());
  b.onclick = () => { if (held) { held = false; setTimeout(() => line(false), 2600); return; } line(false); act(); }; return b; }
// leaving the menu: the buttons and the title ease away while the camera flies down to the play view (ui/board3d/board.js)
function leaveMenu() { X.store.set('seen_menu', 1); const bar = $('menuBar'), title = $('menuTitle'), gear = $('menuSettings'), M = window.CatchmentMotion; $('landmarkTip').hidden = true; $('menuLine').hidden = true;
  if (!M || M.reduced() || bar.hidden) { [bar, title, gear].forEach(e => { e.hidden = true; e.classList.remove('leaving'); }); return; }
  [bar, title, gear].forEach(e => e.classList.add('leaving')); document.body.classList.add('arriving');
  clearTimeout(leaveMenu.t); leaveMenu.t = setTimeout(() => { if (state.game !== 'menu') [bar, title, gear].forEach(e => { e.hidden = true; }); [bar, title, gear].forEach(e => e.classList.remove('leaving')); }, M.T.standard);
  clearTimeout(leaveMenu.t2); leaveMenu.t2 = setTimeout(() => document.body.classList.remove('arriving'), M.T.flight || 1100); }
X.leaveMenu = leaveMenu;
X.showMenu = function () { if (state.game !== 'menu') X.autosave(); clearTimeout(X._t); clearTimeout(leaveMenu.t); document.body.classList.add('at-menu'); /* the map takes the whole screen: the game's bar is put away (styles), and the board is told at once (board.menu) */ if (X.onLeave) X.onLeave(); try { if (location.hash && history.replaceState) history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* file:// pages may refuse */ } if (X.sheet) X.sheet.resetWant(); document.body.classList.remove('replaying', 'arriving'); document.title = 'Catchment'; state.playing = false; state.game = 'menu'; $('decision').hidden = true;
  // nothing from the last game follows the player back to the menu: no headline, card slip, banner or flash (6 Dec 2026)
  if (X.news && X.news.clear) X.news.clear(); else $('news').innerHTML = ''; $('banner').hidden = true; $('flash').hidden = true; ['infocard', 'sheet', 'dialog'].forEach(k => { const e = $(k); if (e) e.hidden = true; });
  if (state.focus && X.setFocus) X.setFocus(null); state.sel = null;
  ['menuBar', 'menuTitle', 'menuSettings'].forEach(k => { $(k).hidden = false; $(k).classList.remove('leaving'); }); $('menuOutbreaks').hidden = true; $('menuCards').hidden = false; $('menuLine').hidden = true; $('menuAbout').classList.toggle('on', !navigator.webdriver && !X.store.get('seen_menu')); /* a first visit sees what the game is without tapping the title */ $('menuTitleBtn').setAttribute('aria-expanded', 'false'); $('menu').hidden = false;
  const cards = $('menuCards'), sub = $('menuOutbreaks'); cards.innerHTML = ''; sub.innerHTML = '';
  // a button that opens a short list (the outbreaks, the scenarios): the list takes the buttons' place, with Back
  let from = 'seven';
  const list = (which, on) => { if (on) { from = which; sub.innerHTML = ''; sub.classList.toggle('wide', which === 'seven');
      if (which === 'seven') X.sevenList().forEach(o => { const b = modeButton(o, () => X.enterMode(o.id)), n = o.stars ? o.stars() : 0; if (n && X.starsHtml) b.querySelector('.name').insertAdjacentHTML('beforeend', ' ' + X.starsHtml(n)); sub.appendChild(b); });
      else (X.scenarios || []).forEach(o => { const b = modeButton(Object.assign({}, o, { full: o.name }), () => X.enterMode(o.id)), n = o.stars(); if (n && X.starsHtml) b.querySelector('.name').insertAdjacentHTML('beforeend', ' ' + X.starsHtml(n)); sub.appendChild(b); });
      const back = document.createElement('button'); back.className = 'menu-card mode-btn back'; back.id = 'menuBack'; back.innerHTML = '<span class="vignette" aria-hidden="true">' + window.CatchmentIcons.icon('back') + '</span><span class="name">Back</span>'; back.onclick = () => list(from, false); sub.appendChild(back); }
    sub.hidden = !on; cards.hidden = on; $('menuLine').hidden = true; if (on && which === 'seven') { const l = $('menuLine'); l.textContent = 'Each is one crisis in one trust: seven days, one decision a day. Today\'s crisis is new every day; the others are modelled on real events.'; l.hidden = false; l.dataset.for = 'seven-list'; } const f = (on ? sub : cards).querySelector(on ? 'button' : '[data-mode=' + from + ']'); if (f && document.activeElement && document.activeElement.closest && document.activeElement.closest('#menuBar')) f.focus(); };
  CARDS.forEach(c => cards.appendChild(modeButton(c, () => { if (c.id === 'seven' || c.id === 'scenario') list(c.id, true); else X.enterMode(c.id); })));
  let saved = X.store.get('save'); const r = $('menuResume');
  if (saved && (!saved.game || !(X.modes[saved.game] || saved.game === 'design') || !saved.spec)) { X.store.del('save'); saved = null; } // a save from a mode that no longer exists, or a broken one
  r.hidden = !saved; if (saved) { r.innerHTML = '<button id="btnResume" title="Saved ' + saved.when + '">Resume ' + (CARDS.concat(OUTBREAKS, X.scenarios || []).find(c => c.id === saved.game) || { name: 'your last game' }).name + '</button><button id="btnForget" class="quiet small">Forget it</button>';
    $('btnResume').onclick = () => X.resume(saved); $('btnForget').onclick = () => { X.store.del('save'); X.showMenu(); }; }
  if (X.draw && X.menuDraw) X.menuDraw();
};
// the title: hover, focus or a tap shows the one line about the game
(function () { const b = $('menuTitleBtn'), a = $('menuAbout'); b.onclick = () => { const on = !a.classList.contains('on'); a.classList.toggle('on', on); b.setAttribute('aria-expanded', String(on)); }; $('menuSettings').innerHTML = window.CatchmentIcons.label('settings', 'Settings', true); })();
X.save = function () { const data = { game: state.game, when: new Date().toLocaleString('en-GB'), spec: X.spec(), extra: X.saveState ? X.saveState() : null };
  X.say(X.store.set('save', data) ? 'Saved on this device. Resume it from the menu.' : 'This browser will not let the game save (storage is switched off), but you can carry on playing.'); return data; };
// Autosave (launch audit, 16 Dec 2026): leaving a game for the menu, or closing or reloading the page, keeps it to resume, so
// one tap on Menu no longer throws a plan away. Only games with something to keep; never in the automated checks.
const SAVEABLE = id => id === 'design' || id === 'ni' || id === 'covid' || /^scn_/.test(id || '');
function worthKeeping() { if (!SAVEABLE(state.game) || navigator.webdriver || state.opening) return false;
  if (state.game === 'ni') { const e = X.saveState && X.saveState(); return !!(e && e.decisions && e.decisions.length); }
  return state.history.length > 0 || !!state.run; }
X.autosave = function () { try { if (!worthKeeping()) return; X.store.set('save', { game: state.game, when: new Date().toLocaleString('en-GB'), spec: X.spec(), extra: X.saveState ? X.saveState() : null, auto: true }); } catch (e) { /* never in the way of leaving */ } };
window.addEventListener('pagehide', () => X.autosave());
X.resume = function (saved) { X.enterMode(saved.game); X.load(saved.spec, true); state.history = []; if (X.modes[saved.game] && X.modes[saved.game].resume && saved.extra) X.modes[saved.game].resume(saved.extra); X.draw(); };
$('btnMenu').onclick = () => X.showMenu();
$('btnSave').onclick = () => { X.save(); window.CatchmentFeel.done($('btnSave')); };
$('menuSettings').onclick = $('btnSettings').onclick = () => X.settings && X.settings.open();
const route = () => { const h = (location.hash || '').slice(1); if (!h) { if (state.game !== 'menu') X.showMenu(); } else if (h !== state.game && (X.modes[h] || h === 'design')) X.enterMode(h); };
window.addEventListener('hashchange', route); window.addEventListener('popstate', route);
X.boot = function () { const h = (location.hash || '').slice(1), saved = !navigator.webdriver && X.store.get('save'); if (h && saved && saved.auto && saved.game === h && saved.spec && (X.modes[h] || h === 'design')) { X.resume(saved); X.say('Welcome back: this is where you left off.'); } else if (h && (X.modes[h] || h === 'design')) X.enterMode(h); else X.showMenu(); };
X.modes.design = { start() {} };
})();

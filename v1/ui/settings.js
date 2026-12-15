// Settings, the menu cards' small pictures, the guided first minute, and waking the page up.
// Settings is one small sheet: sound, haptics, reduced motion, theme, and "how to play".
(function () {
'use strict';
const X = window.CatchmentV1UI, state = X.state, $ = id => document.getElementById(id), Feel = window.CatchmentFeel, M = window.CatchmentMotion, I = window.CatchmentIcons, Snd = window.CatchmentSound, P = Feel.prefs;
const THEMES = [['lowpoly', 'Low poly'], ['paper', 'Paper map']];
const theme = () => P.get('theme') || document.documentElement.dataset.theme || 'lowpoly';
const row = (id, name, note, on) => '<label class="set-row" for="' + id + '"><span class="set-name">' + name + (note ? '<span class="set-note">' + note + '</span>' : '') + '</span><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '></label>';
function render() { const box = $('settings'), canBuzz = !!navigator.vibrate;
  box.innerHTML = '<h2>Settings</h2>'
    + row('setSound', 'Sound', 'Soft taps and a quiet background. Off unless you turn it on.', P.get('sound') === true)
    + row('setHaptics', 'Haptics', canBuzz ? 'A light tick for moments that matter.' : 'Not available in this browser (Android phones only).', canBuzz && P.get('haptics') !== false)
    + row('setMotion', 'Reduce motion', 'Glides become cuts; pulses and springs stop.', P.get('reducedMotion') === true || M.reduced())
    + row('setIssues', 'Stop at every issue', 'Northern Ireland mode stops at each issue in the first year, then carries on by itself. Turn this on to be stopped every year.', P.get('issuePause') === true)
    + '<div class="set-row"><span class="set-name">Theme<span class="set-note">The low-poly model, or the paper map.' + (theme() !== 'paper' && document.body.dataset.board === '2d' && X.board && X.board.why && !/address|theme/.test(X.board.why) ? ' This device shows the model as a flat map (' + X.esc(X.board.why) + ').' : '') + '</span></span><span class="seg" role="group" aria-label="Theme">' + THEMES.map(t => '<button type="button" data-theme-pick="' + t[0] + '" class="' + (theme() === t[0] ? 'on' : '') + '" aria-pressed="' + (theme() === t[0]) + '">' + t[1] + '</button>').join('') + '</span></div>'
    + '<div class="set-foot"><button type="button" id="setHow">' + I.label('help', 'How to play') + '</button><button type="button" id="setAbout">About and credits</button><button type="button" id="setClose" class="main" data-close>Done</button></div>';
  $('setHaptics').disabled = !canBuzz;
  $('setSound').onchange = e => { P.set('sound', e.target.checked); if (e.target.checked) { Snd.play('click'); if (state.mode === 'replay' && state.playing) Snd.ambience(true); } else Snd.ambience(false); };
  $('setHaptics').onchange = e => { P.set('haptics', e.target.checked); if (e.target.checked) Feel.haptic('bump'); };
  $('setIssues').onchange = e => { P.set('issuePause', e.target.checked ? true : undefined); };
  $('setMotion').onchange = e => { P.set('reducedMotion', e.target.checked); M.setReduced(e.target.checked); };
  box.querySelectorAll('[data-theme-pick]').forEach(b => { b.onclick = () => { X.setTheme(b.dataset.themePick); render(); }; });
  $('setHow').onclick = () => { box.hidden = true; X.guide.start(true); };
  $('setAbout').onclick = () => about();
  $('setClose').onclick = () => { box.hidden = true; }; }
// About and credits (16 Dec 2026, before going public): what the game is and is not, privacy, and every licence it owes
const REPO = 'https://github.com/matthewmeredith4-bit/Catchment', link = (href, text) => '<a href="' + href + '" target="_blank" rel="noopener">' + text + '</a>';
function about() { const box = $('settings');
  box.innerHTML = '<h2>About Catchment</h2>'
    + '<p>Catchment is an educational game about how Northern Ireland\'s health and social care system works. It runs a simplified model of the system: its results show what the model gives for your choices. They are not forecasts, official figures or advice.</p>'
    + '<p>It is an independent project. It is not made by, linked to or endorsed by the Department of Health, the health and social care trusts, the Northern Ireland Ambulance Service or any other public body. The newspapers, headlines and callers in the game are invented. Where the game names a real hospital, it is a place on the map in a model, never a judgement of the people who work there.</p>'
    + '<p>Tap any number to see its value, where it comes from and how strong the evidence is: A is a published Northern Ireland figure, B a UK or England figure applied to Northern Ireland, C worked out from other figures, and D an assumption.</p>'
    + '<p>Found a mistake or a wrong figure? ' + link(REPO + '/issues', 'Report it on GitHub') + '. The code and every figure, with its source, are ' + link(REPO, 'on GitHub') + '.</p>'
    + '<h3>Privacy</h3><p>No cookies, no tracking and no adverts. Your settings and progress are kept in this browser only. The site is hosted on GitHub Pages, which keeps standard visit logs.</p>'
    + '<h3>Credits</h3><p>Map: roads, railways, rivers, the coast, loughs, woods, built-up areas and place names © ' + link('https://www.openstreetmap.org/copyright', 'OpenStreetMap contributors') + ', available under the Open Database Licence. Height of the land: SRTM (NASA and USGS) and EU-DEM (produced using Copernicus data and information funded by the European Union), from the open Terrain Tiles set.</p>'
    + '<p>Figures: contains public sector information licensed under the ' + link('https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/', 'Open Government Licence v3.0') + ' (Department of Health, NISRA, the Northern Ireland Audit Office and others). Every other source is named with its figure.</p>'
    + '<p>Type: Fraunces (the Fraunces Project Authors) and Inter (the Inter Project Authors), under the SIL Open Font Licence 1.1. 3D: three.js, under the MIT licence. Sounds are made in the browser.</p>'
    + '<div class="set-foot"><button type="button" id="aboutBack">Back</button><button type="button" class="main" data-close id="aboutClose">Done</button></div>';
  $('aboutBack').onclick = () => render(); $('aboutClose').onclick = () => { box.hidden = true; }; box.hidden = false; box.scrollTop = 0; }
X.about = about; $('btnAbout').onclick = about;
X.setTheme = function (t) { P.set('theme', t); document.documentElement.dataset.theme = t; if (X.onTheme) X.onTheme(t); if (state.game !== 'menu') X.draw(); };
X.settings = { open() { render(); $('settings').hidden = false; }, close() { $('settings').hidden = true; } };
if (!document.documentElement.dataset.theme) document.documentElement.dataset.theme = theme();

// ---- the menu cards' pictures: small drawings in the icon set's line, one per mode
const V = (inner) => '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
const VIG = {
  design: V('<path d="M6 34 24 43 42 34 24 25Z"/><path d="M15 31V19l9-4.500 9 4.500v12"/><path d="M15 19l9 4.500 9-4.500M24 23.500V36"/><path d="M24 8v6M21 11h6"/>'), // a hospital block on its tile
  ni: V('<path d="M9 22c2-5 6-9 12-9l3-4 7 2 5-3 3 5-2 6 2 5-4 7-6 1-3 5-7-2-6 1-3-6Z"/><path d="M22 23a3.500 2.500 0 1 0 6 2 3.500 2.500 0 0 0-6-2Z"/><path d="M33 19h.01M17 30h.01M30 31h.01"/>'), // the outline of NI with Lough Neagh
  seven: V('<rect x="7" y="11" width="34" height="28" rx="3"/><path d="M7 19h34M15 7v8M33 7v8"/><path d="M13 25h3M22.500 25h3M32 25h3M13 32h3M22.500 32h3"/><path d="m30 31 3 3 5-6"/>'), // a week on a calendar, one day ticked
  scenario: V('<circle cx="24" cy="27" r="13"/><path d="M24 27v-7M19 8h10M24 8v6M35 15l2.500-2.500"/>'), // a stopwatch: a short challenge
  outbreak: V('<circle cx="24" cy="24" r="9"/><path d="M24 15V8M24 40v-7M15 24H8M40 24h-7M17.600 17.600l-5-5M35.400 35.400l-5-5M30.400 17.600l5-5M12.600 35.400l5-5"/><path d="M21 22h.01M27 26h.01"/>') // a virus-shaped marker
};
X.vignette = id => VIG[id] || '';

// ---- the guided first minute (Design mode, first visit; replayed from Settings): one action, see its effect, a second
// action, then let go. One short line at a time beside the thing to press; it never blocks anything.
// Since the "If nothing changes" opening (14 Dec 2026) shows a run first, the hints start at the player's turn and stop
// once their first change is playing: one action, see its effect, then let go (launch audit, 16 Dec 2026).
const STEPS = [
  { at: '#trayTools', text: 'Your turn: tap a hospital on the map to change it, or pick a tool here.', done: () => state.history.length > 0 || state.mode !== 'plan' },
  { at: '#btnPlay', text: 'Now press Play and see what your change does.', done: () => state.mode === 'replay' }
];
let step = -1, coach = null, poll = null;
function place() { if (step < 0 || !coach) return; const s = STEPS[step], e = document.querySelector(s.at); if (state.opening || !e || !e.getBoundingClientRect().width) { coach.hidden = true; return; } coach.hidden = false;
  const r = e.getBoundingClientRect(), w = coach.offsetWidth, h = coach.offsetHeight, below = r.bottom + h + 14 < window.innerHeight && r.top < 120;
  // where the hint sits is data (beside the control it points at), not styling
  coach.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; coach.style.top = (below ? r.bottom + 10 : r.top - h - 10) + 'px'; coach.classList.toggle('below', below); }
function show(i) { step = i; if (i >= STEPS.length) return stop(true); if (!coach) { coach = document.createElement('div'); coach.id = 'coach'; coach.className = 'coach'; coach.setAttribute('role', 'status'); document.body.appendChild(coach); }
  coach.innerHTML = '<span>' + STEPS[i].text + '</span><button type="button" class="quiet" id="coachSkip">Skip</button>'; $('coachSkip').onclick = () => stop(true); coach.classList.remove('on'); void coach.offsetWidth; coach.classList.add('on'); place(); }
function stop(seen) { step = -1; clearInterval(poll); poll = null; if (coach) { coach.remove(); coach = null; } if (seen) P.set('guided', true); }
function tickGuide() { if (step < 0) return; if (state.game !== 'design') { stop(false); return; } const s = STEPS[step]; if (state.opening) { place(); return; } if (s.done()) { const n = step + 1; step = -2; setTimeout(() => { if (step === -2) show(n); }, STEPS[n] && STEPS[n].wait || 350); } else place(); }
// (the automated checks drive the page without the first-visit hints: navigator.webdriver)
X.guide = { start(force) { if (force) { P.set('guided', false); if (state.game !== 'design') X.enterMode('design'); else if (state.mode !== 'plan') X.backToPlan(); state.history = []; }
    if (!force && (P.get('guided') === true || navigator.webdriver || /[?&]noguide/.test(location.search))) return; if (state.game !== 'design') return; show(0); clearInterval(poll); poll = setInterval(tickGuide, 250); }, stop, get step() { return step; } };
const enter = X.enterMode; X.enterMode = function (id) { stop(false); enter(id); if (id === 'design') setTimeout(() => X.guide.start(false), 400); };
const menu = X.showMenu; X.showMenu = function () { stop(false); menu(); };

// ---- waking up: the board fades up from the paper table (no blank screen), sound follows the run
window.addEventListener('load', () => { requestAnimationFrame(() => document.body.classList.remove('booting')); });
setInterval(() => { const on = P.get('sound') === true && state.mode === 'replay' && state.playing && state.game !== 'menu'; if (on !== Snd.running) Snd.ambience(on);
  if (on && state.run) { const W = state.run.log.ward[Math.min(state.day, state.run.log.days - 1)] || {}, ids = Object.keys(W); let lv = 0; ids.forEach(id => { lv += X.healthOf(W[id]).value; }); Snd.pressure(ids.length ? lv / ids.length : 0); } }, 700);
})();

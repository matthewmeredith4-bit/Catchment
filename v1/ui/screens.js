// Screens: the small display touches the design plan asks of each screen that are not part of any one mode.
// - the page knows which game is on (body[data-game]) so a mode can tint the board: Outbreak is cooler, 1348 is
//   drawn like a manuscript;
// - the report's grades are inked stamps that land one after another.
(function () {
'use strict';
const X = window.CatchmentV1UI, M = window.CatchmentMotion; if (!X) return;
const mark = () => { document.body.dataset.game = X.state.game || ''; };
['enterMode', 'showMenu', 'resume'].forEach(k => { const old = X[k]; if (old) X[k] = function () { const r = old.apply(this, arguments); mark(); return r; }; });
window.addEventListener('load', () => setTimeout(mark, 0)); window.addEventListener('hashchange', () => setTimeout(mark, 0));
// grades as stamps: each grade letter is wrapped once; the row's place sets its tilt and its turn to land
let stamped = null;
const stamps = () => { const cells = document.querySelectorAll('td.grade'); if (!cells.length) { stamped = null; return; } const fresh = stamped !== cells[0];
  cells.forEach((c, i) => { if (c.querySelector('.stamp')) return; const t = c.textContent.trim(); if (!/^[A-E]$/.test(t)) return; c.textContent = ''; const s = document.createElement('span'); s.className = 'stamp g' + t + (fresh && M && !M.reduced() ? ' land' : ''); s.style.setProperty('--i', i % 4); s.textContent = t; c.appendChild(s); });
  stamped = cells[0]; };
const old = X.draw; if (old) X.draw = function () { const r = old.apply(this, arguments); mark(); stamps(); return r; };
new MutationObserver(stamps).observe(document.getElementById('sheetBody') || document.body, { childList: true, subtree: true });
})();

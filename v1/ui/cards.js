// Info cards (A10): three layers for each part of the system: in the game, in real life, the evidence (values, grades and
// sources from the bank). A card opens by itself the first time its problem appears, in the alerts strip above the map (never
// over the controls). "What you've learned" collects the cards met so far and doubles as a source list. Text: v1/cards.json.
(function () {
'use strict';
const X = window.CatchmentV1UI, D = X.D, E = X.E, esc = X.esc, $ = id => document.getElementById(id), CARDS = E.cards.cards;
const byId = id => CARDS.find(c => c.id === (id === 'hospital' ? 'hospitals' : id));
let mem = []; // used when the browser will not store anything
const learned = () => X.store.get('learned') || mem;
function learn(id) { const l = learned(); if (l.indexOf(id) < 0) { l.push(id); mem = l; X.store.set('learned', l); } }
function evidence(c) { return c.evidence.map(k => '<li>' + X.srcLine(k) + '</li>').join(''); }
X.showCard = function (id, auto) { const c = byId(id); if (!c) return; if (auto && learned().indexOf(c.id) >= 0) return; learn(c.id);
  const box = $('infocard'); box.hidden = false; box.dataset.card = c.id;
  box.innerHTML = '<h3>' + esc(c.title) + '</h3><div class="card-layer"><h4>In the game</h4><p>' + esc(c.game) + '</p></div>'
    + '<div class="card-layer" id="cardReal" hidden><h4>In real life</h4><p>' + esc(c.real) + '</p></div><div class="card-layer" id="cardEvidence" hidden><h4>The evidence</h4><ul>' + evidence(c) + '</ul></div>'
    + '<button class="small" id="cardShowReal">In real life</button> <button class="small" id="cardShowEvidence">The evidence</button> <button class="small" id="cardClose">Close</button>';
  box.classList.remove('open'); $('cardShowReal').onclick = () => { $('cardReal').hidden = false; box.classList.add('open'); }; $('cardShowEvidence').onclick = () => { $('cardEvidence').hidden = false; box.classList.add('open'); }; $('cardClose').onclick = () => { box.hidden = true; }; };
X.cardButton = id => { const b = document.createElement('button'); b.className = 'small card-btn'; b.textContent = 'About ' + byId(id).title.toLowerCase(); b.onclick = () => X.showCard(id); return b; };
// first-time problems open their card
// a card met for the first time while the clock is running arrives as a slip under the top bar ("tap to read"), so it never
// takes the sheet from the player; when the run has stopped for it (the first A&E overflow) it opens in the sheet
X.cardSlip = function (id) { const c = byId(id); if (X.state.game === 'menu') return; if (!c || learned().indexOf(c.id) >= 0 || !X.news || document.querySelector('.news-item.card')) return; const d = X.news.show({ kind: 'card', paper: 'New card', text: c.title + ': tap to read', ms: 12000 }); d.setAttribute('role', 'button'); d.tabIndex = 0; d.dataset.card = c.id;
  const go = () => { d.remove(); X.showCard(c.id); }; d.onclick = go; d.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } }; };
const prevFirst = X.onFirst; X.onFirst = f => { if (prevFirst) prevFirst(f); const c = CARDS.find(k => k.first.indexOf(f.what) >= 0); if (!c) return; if (f.what === 'ae_overflow' && !X.state.playing) X.showCard(c.id, true); else X.cardSlip(c.id); };
// the first report: the specialist services behind the lives grade
const prevExtra = X.reportExtra; X.reportExtra = R => { const next = ['stroke', 'heart', 'trauma'].find(id => learned().indexOf(id) < 0); if (next && X.state.report) setTimeout(() => X.cardSlip(next), 0); /* only on the report itself, not while the run is still playing */ return prevExtra ? prevExtra(R) : ''; };
// What you've learned: every card met so far with its three layers and sources; the rest listed as not met yet
$('btnLearned').onclick = () => { const box = $('sheet'), l = learned(), met = CARDS.filter(c => l.indexOf(c.id) >= 0), rest = CARDS.filter(c => l.indexOf(c.id) < 0);
  box.hidden = false; box.innerHTML = '<button class="small close" id="sheetClose">Close</button><h2>What you\'ve learned</h2><p class="soft">Cards open the first time each problem appears in a run. Each lists the figures behind it, so this page is also a source list.</p>'
    + (met.length ? met.map(c => '<div class="learned-card" data-card="' + c.id + '"><h3>' + esc(c.title) + '</h3><p><b>In the game.</b> ' + esc(c.game) + '</p><p><b>In real life.</b> ' + esc(c.real) + '</p><ul>' + evidence(c) + '</ul></div>').join('') : '<p>Nothing yet: play a run and cards will open as problems appear.</p>')
    + (rest.length ? '<p class="soft" id="notMet">Not met yet: ' + rest.map(c => esc(c.title)).join(', ') + '.</p>' : '');
  $('sheetClose').onclick = () => { box.hidden = true; }; };
})();

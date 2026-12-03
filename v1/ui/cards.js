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
function evidence(c) { return c.evidence.map(k => { const s = D.source(k); return '<li>' + esc(s.label) + ': <b>' + esc(s.value) + '</b> ' + esc(s.unit || '') + ' · grade ' + esc(s.grade) + ' · <a href="' + esc(s.link) + '" target="_blank" rel="noopener">' + esc(s.source) + '</a></li>'; }).join(''); }
X.showCard = function (id, auto) { const c = byId(id); if (!c) return; if (auto && learned().indexOf(c.id) >= 0) return; learn(c.id);
  const box = $('infocard'); box.hidden = false; box.dataset.card = c.id;
  box.innerHTML = '<h3>' + esc(c.title) + '</h3><div class="card-layer"><h4>In the game</h4><p>' + esc(c.game) + '</p></div>'
    + '<div class="card-layer" id="cardReal" hidden><h4>In real life</h4><p>' + esc(c.real) + '</p></div><div class="card-layer" id="cardEvidence" hidden><h4>The evidence</h4><ul>' + evidence(c) + '</ul></div>'
    + '<button class="small" id="cardShowReal">In real life</button> <button class="small" id="cardShowEvidence">The evidence</button> <button class="small" id="cardClose">Close</button>';
  $('cardShowReal').onclick = () => { $('cardReal').hidden = false; }; $('cardShowEvidence').onclick = () => { $('cardEvidence').hidden = false; }; $('cardClose').onclick = () => { box.hidden = true; }; };
X.cardButton = id => { const b = document.createElement('button'); b.className = 'small card-btn'; b.textContent = 'About ' + byId(id).title.toLowerCase(); b.onclick = () => X.showCard(id); return b; };
// first-time problems open their card
const prevFirst = X.onFirst; X.onFirst = f => { if (prevFirst) prevFirst(f); const c = CARDS.find(k => k.first.indexOf(f.what) >= 0); if (c) X.showCard(c.id, true); };
// the first report: the specialist services behind the lives grade
const prevExtra = X.reportExtra; X.reportExtra = R => { const next = ['stroke', 'heart', 'trauma'].find(id => learned().indexOf(id) < 0); if (next) setTimeout(() => X.showCard(next, true), 0); return prevExtra ? prevExtra(R) : ''; };
// What you've learned: every card met so far with its three layers and sources; the rest listed as not met yet
$('btnLearned').onclick = () => { const box = $('sheet'), l = learned(), met = CARDS.filter(c => l.indexOf(c.id) >= 0), rest = CARDS.filter(c => l.indexOf(c.id) < 0);
  box.hidden = false; box.innerHTML = '<button class="small close" id="sheetClose">Close</button><h2>What you\'ve learned</h2><p class="soft">Cards open the first time each problem appears in a run. Each lists the figures behind it, so this page is also a source list.</p>'
    + (met.length ? met.map(c => '<div class="learned-card" data-card="' + c.id + '"><h3>' + esc(c.title) + '</h3><p><b>In the game.</b> ' + esc(c.game) + '</p><p><b>In real life.</b> ' + esc(c.real) + '</p><ul>' + evidence(c) + '</ul></div>').join('') : '<p>Nothing yet: play a run and cards will open as problems appear.</p>')
    + (rest.length ? '<p class="soft" id="notMet">Not met yet: ' + rest.map(c => esc(c.title)).join(', ') + '.</p>' : '');
  $('sheetClose').onclick = () => { box.hidden = true; }; };
})();

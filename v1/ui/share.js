// A result card to share (14 Dec 2026): the map as it stands, the headline and the four grades, drawn on a canvas and
// handed to the device's share sheet, or downloaded where there is none. Every report gets the button (X.reportFoot).
// Display only: it shows the run's own score.
(function () {
'use strict';
const X = window.CatchmentV1UI, state = X.state, $ = id => document.getElementById(id);
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const W = 1200, H = 630;
// the game's public address, on every shared result (docs/HOSTING.md)
const SITE = 'https://matthewmeredith4-bit.github.io/Catchment/'; X.SITE = SITE;
function modeName() { const m = $('modeName'); return m ? m.textContent.replace(/\s*Beta\s*$/, '').trim() : ''; }
X.shareText = function (R) { const sc = R.res.score, sr = R.res.scenario, g = sc.grades;
  return 'Catchment · ' + modeName() + ': ' + (sr ? sr.stars + ' of 3 stars' : sc.rank + ', score ' + X.scoreOf(sc) + ' of 100 (Northern Ireland today scores 50)') + '. Lives ' + g.lives.grade + ', waiting times ' + g.waits.grade + ', cost ' + g.cost.grade + ', fairness ' + g.fairness.grade + '. ' + SITE; };
// the map: the 3D board's own canvas, drawn afresh so its pixels can be read; null on the flat map
function mapImage() { const b = X.board; if (!b || !b.active || !b.renderer) return null; try { b.renderer.render(b.scene.scene, b.camera); return b.renderer.domElement; } catch (e) { return null; } }
X.shareCard = function (R) { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), sc = R.res.score, sr = R.res.scenario;
  const paper = css('--paper') || '#F3EEE3', ink = css('--ink') || '#22271F', soft = css('--soft') || '#5E6458', accent = css('--accent') || '#2F7F78', serif = '"Fraunces", Georgia, serif', sans = '"Inter", system-ui, sans-serif';
  x.fillStyle = paper; x.fillRect(0, 0, W, H);
  const img = mapImage(); // the map fills the right of the card, cropped to its middle
  if (img && img.width && img.height) { const dw = 700, dh = H, k = Math.max(dw / img.width, dh / img.height), sw = dw / k, sh = dh / k; x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, W - dw, 0, dw, dh);
    const fade = x.createLinearGradient(W - dw, 0, W - dw + 160, 0); fade.addColorStop(0, paper); fade.addColorStop(1, 'rgba(0,0,0,0)'); const p = paper.replace('#', ''), rgb = [0, 2, 4].map(i => parseInt(p.slice(i, i + 2), 16)); if (rgb.every(v => !isNaN(v))) { const f2 = x.createLinearGradient(W - dw, 0, W - dw + 160, 0); f2.addColorStop(0, paper); f2.addColorStop(1, 'rgba(' + rgb.join(',') + ',0)'); x.fillStyle = f2; x.fillRect(W - dw, 0, 160, H); } }
  x.fillStyle = ink; x.textBaseline = 'alphabetic';
  x.font = '600 34px ' + serif; x.fillText('Catchment', 56, 84);
  x.fillStyle = soft; x.font = '500 22px ' + sans; x.fillText(modeName() + ' · Northern Ireland', 56, 120);
  x.fillStyle = ink; x.font = '600 60px ' + serif; const head = sr ? sr.stars + ' of 3 stars' : sc.rank; let size = 60; while (x.measureText(head).width > 470 && size > 30) { size -= 2; x.font = '600 ' + size + 'px ' + serif; } x.fillText(head, 56, 230);
  x.font = '500 26px ' + sans; x.fillStyle = soft; x.fillText(sr ? 'against today\'s network, left alone' : 'Score ' + X.scoreOf(sc) + ' of 100 · NI today scores 50', 56, 274);
  // the four grades, one a line
  const G = sc.grades; ['lives', 'waits', 'cost', 'fairness'].forEach((k, i) => { const y = 356 + i * 54; x.fillStyle = accent; x.font = '600 40px ' + serif; x.fillText(G[k].grade, 56, y); x.fillStyle = ink; x.font = '500 26px ' + sans; x.fillText(G[k].label, 110, y - 3); });
  x.fillStyle = soft; x.font = '500 20px ' + sans; x.fillText('Grades against Northern Ireland\'s real network, A to E', 56, H - 52); x.font = '500 16px ' + sans; x.fillText(SITE.replace(/^https:\/\//, '').replace(/\/$/, '') + (img ? ' · Map © OpenStreetMap contributors' : ''), 56, H - 24);
  return c; };
function share(R, btn, ready) { const text = X.shareText(R), name = 'catchment-result.png';
  const fallback = blob => { try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } catch (e) { /* no download here */ }
    try { navigator.clipboard.writeText(text).then(() => X.say('Picture saved and the result line copied.'), () => X.say('Picture saved.')); } catch (e) { X.say('Picture saved.'); } };
  const send = blob => { if (!blob) { X.say('This browser could not make the picture.'); return; } let file = null; try { file = new File([blob], name, { type: 'image/png' }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], text }).catch(e => { if (!e || e.name !== 'AbortError') fallback(blob); }); else fallback(blob);
    if (window.CatchmentFeel && btn) window.CatchmentFeel.done(btn); };
  if (ready && ready.blob) send(ready.blob); else X.shareCard(R).toBlob(send, 'image/png'); }
X.reportFoot = function (box, R) { if (!R || !R.res || !R.res.score) return; const p = document.createElement('p'); p.className = 'share-row'; p.innerHTML = '<button id="btnShare">Share this result</button>'; box.appendChild(p); const ready = {}; try { X.shareCard(R).toBlob(b => { ready.blob = b; }, 'image/png'); } catch (e) { /* made on the tap instead */ } p.firstChild.onclick = ev => share(state.run, ev.currentTarget, ready); };
})();

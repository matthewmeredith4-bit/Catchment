// Sound (design build, 5 Dec 2026). Off by default; one switch in Settings. Every sound is made here, in code, with the
// Web Audio API: short filtered noise and soft sine or triangle tones shaped to sound wooden and tactile, not beepy.
// There are no audio files (see v1/audio/README.md). All are quiet and under half a second, except the ambience: a
// calm bed of wind-like noise that rises slightly as pressure builds. No sound is ever tied to deaths.
(function () {
'use strict';
let ctx = null, master = null, noiseBuf = null, amb = null;
const AC = window.AudioContext || window.webkitAudioContext;
function ready() { if (!AC) return false; if (!ctx) { try { ctx = new AC(); } catch (e) { return false; } master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = last * 6 + w * 0.15; } }
  if (ctx.state === 'suspended') ctx.resume(); return true; }
// one shaped tone: freq (Hz, optionally sliding to freq2), a fast attack and an exponential fall
function tone(o) { const t = ctx.currentTime + (o.at || 0), osc = ctx.createOscillator(), g = ctx.createGain(); osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f, t); if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + o.dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.gain || 0.2, t + (o.attack || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur); osc.connect(g); g.connect(master); osc.start(t); osc.stop(t + o.dur + 0.02); }
// one burst of filtered noise: the body of a wooden click, a paper slide
function noise(o) { const t = ctx.currentTime + (o.at || 0), src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = noiseBuf; src.loop = true; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.dur); f.Q.value = o.q || 1;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.gain || 0.2, t + (o.attack || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur); src.connect(f); f.connect(g); g.connect(master); src.start(t, Math.random() * 0.5); src.stop(t + o.dur + 0.02); }
const SOUNDS = {
  click() { noise({ f: 2400, q: 2.5, dur: 0.035, gain: 0.25 }); tone({ f: 520, f2: 300, dur: 0.05, gain: 0.08, type: 'triangle' }); },          // a button: a small wooden tap
  tick() { noise({ f: 3600, q: 4, dur: 0.02, gain: 0.14 }); },                                                                              // a slider notch, a toggle
  thunk() { tone({ f: 150, f2: 70, dur: 0.22, gain: 0.35 }); noise({ f: 500, q: 1, dur: 0.07, gain: 0.25 }); },                               // a building lands
  slide() { noise({ f: 900, f2: 2600, q: 0.8, dur: 0.16, gain: 0.10, attack: 0.03 }); },                                                    // the sheet: paper on paper
  stamp() { tone({ f: 110, f2: 60, dur: 0.18, gain: 0.4 }); noise({ f: 300, q: 0.7, dur: 0.09, gain: 0.3 }); },                               // a decision, a grade
  ring() { [0, 0.2].forEach(at => { tone({ f: 620, dur: 0.14, gain: 0.07, at, attack: 0.01 }); tone({ f: 775, dur: 0.14, gain: 0.05, at, attack: 0.01 }); }); }, // a call: a quiet two-note ring
  slip() { noise({ f: 1800, f2: 700, q: 0.9, dur: 0.14, gain: 0.09, attack: 0.02 }); },                                                     // a headline slides in
  swell() { tone({ f: 98, dur: 0.48, gain: 0.16, attack: 0.2 }); tone({ f: 147, dur: 0.48, gain: 0.08, attack: 0.24 }); },                    // a hospital overflows: a low swell
  chime() { tone({ f: 660, dur: 0.4, gain: 0.08, attack: 0.01 }); tone({ f: 990, dur: 0.45, gain: 0.04, attack: 0.01, at: 0.06 }); },         // a year ends
  good() { tone({ f: 523, dur: 0.16, gain: 0.07, attack: 0.01 }); tone({ f: 784, dur: 0.3, gain: 0.06, attack: 0.01, at: 0.09 }); }           // a good result (never for anything to do with deaths)
};
function play(name) { if (!SOUNDS[name] || !ready()) return false; try { SOUNDS[name](); return true; } catch (e) { return false; } }
// the ambience: wind-like low noise; pressure (0 to 1) opens the filter a little and raises the level slightly
function ambience(on) { if (!on) { if (amb) { try { amb.g.gain.setTargetAtTime(0, ctx.currentTime, 0.3); const a = amb; setTimeout(() => { try { a.src.stop(); } catch (e) { /* already stopped */ } }, 1200); } catch (e) { /* no audio */ } amb = null; } return; }
  if (amb || !ready()) return; const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = noiseBuf; src.loop = true; f.type = 'lowpass'; f.frequency.value = 320; g.gain.value = 0; src.connect(f); f.connect(g); g.connect(master); src.start(); g.gain.setTargetAtTime(0.05, ctx.currentTime, 1.2); amb = { src, f, g }; }
function pressure(p) { if (!amb) return; p = Math.max(0, Math.min(1, p)); amb.f.frequency.setTargetAtTime(320 + p * 500, ctx.currentTime, 1.5); amb.g.gain.setTargetAtTime(0.05 + p * 0.05, ctx.currentTime, 1.5); }
window.CatchmentSound = { play, ambience, pressure, names: Object.keys(SOUNDS), get running() { return !!amb; } };
})();

// What Port Averil sounds like. The visitor is mostly very low notes; the city is everything on top of them.
window.createKaijuSound = function () {
  'use strict';
  let ac, master, wind, sea, hum, wail, wailGain, breath, on = false, nextNote = 0, note = 0;
  const m = n => 440 * 2 ** ((n - 69) / 12), WALTZ = [72, 76, 79, 77, 74, 71, 72, 79, 76, 74, 77, 81, 79, 76, 72, 74, 71, 67, 72, 76, 72, 67, 71, 74];
  function noise(seconds, soft) { const n = ac.sampleRate * seconds, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) { b = b * soft + (Math.random() * 2 - 1) * (1 - soft); d[i] = b * Math.sqrt(1 / (1 - soft)); } const f = ac.sampleRate / 2; for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k; } const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = .5; s.start(); return s; }
  function bed(src, type, hz, q) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; src.connect(f).connect(g).connect(master); return g; }
  function start(context) {
    ac = context || new (window.AudioContext || window.webkitAudioContext)(); const limit = ac.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 6; master = ac.createGain(); master.gain.value = 0; const floor = ac.createBiquadFilter(); floor.type = 'highpass'; floor.frequency.value = 32; floor.Q.value = .7; master.connect(floor).connect(limit).connect(ac.destination); // nobody can hear what is below this
    wind = bed(noise(8, .97), 'bandpass', 380, .8); sea = bed(noise(7, .985), 'lowpass', 260, .5); hum = bed(noise(6, .95), 'bandpass', 620, .6); breath = bed(noise(9, .97), 'bandpass', 210, .9);
    wail = ac.createOscillator(); wail.type = 'sawtooth'; wail.frequency.value = 180; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1300; wailGain = ac.createGain(); wailGain.gain.value = 0; wail.connect(f).connect(wailGain).connect(master); wail.start();
  }
  function tone(f, at, dur, vol, type = 'sine', attack = .006, bend = 1, cut = 0) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (bend !== 1) o.frequency.exponentialRampToValueAtTime(f * bend, at + dur); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + dur); let last = o; if (cut) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q); last = q; } last.connect(g).connect(master); o.start(at); o.stop(at + dur + .05); }
  let hit; function burst(at, dur, vol, hz, q = 1, attack = .006) { hit ??= (() => { const b = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })(); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hit; s.loop = true; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol * 2.6, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + dur); s.connect(f).connect(g).connect(master); s.start(at, Math.random()); s.stop(at + dur + .05); }
  // a voice the size of a building: rough low notes that slide, with breath over them
  function voice(t, f, dur, vol, bend) { for (const [k, v] of [[1, 1], [1.013, .8], [1.5, .4], [2.02, .35]]) tone(f * k, t, dur, vol * v, 'sawtooth', dur * .18, bend, 760); tone(f * .5, t, dur, vol * .6, 'triangle', dur * .2, bend); burst(t, dur, vol * .5, f * 6, .7, dur * .2); }
  return {
    get on() { return on; }, start,
    toggle() { on = !on; Pixels.aloud(on, () => ac); if (!ac) start(); ac.resume(); this.level(on); return on; },
    wake() { ac.resume(); },
    level(v) { on = !!v; master.gain.setTargetAtTime(+v, ac.currentTime, .3); },
    update(S, playing, speed) {
      if (!on || !ac) return; const t = ac.currentTime, set = (g, v, w = .3) => g.gain.setTargetAtTime(v, t, w), live = S.lights && (!S.called || !S.K.awake || S.gone);
      set(wind, playing ? .014 + Math.abs(S.village.wind) * .004 : 0); set(sea, playing ? .05 + .03 * S.sea.rough : 0); set(hum, playing && live ? .016 : 0); set(wailGain, playing && S.siren ? .045 : 0, .5); wail.frequency.setTargetAtTime(S.siren ? 300 + 210 * Math.sin(t * .8) : 90, t, S.siren ? .15 : 1.2);
      set(breath, playing && !S.K.awake ? .055 * Math.max(0, Math.sin(t * .62)) ** 1.4 + .004 : 0, .25);
      if (playing && speed === 1 && S.wheel && S.lit(Kaiju.WHEEL) > .5) while (nextNote < t + .15) { nextNote = Math.max(nextNote, t + .03); const n = WALTZ[note % WALTZ.length]; tone(m(n), nextNote, .34, .020, 'square', .02, 1, 1500); tone(m(n - 12), nextNote, .30, .016, 'triangle', .02); if (note % 3 === 0) tone(m([48, 43, 48, 53, 48, 43, 48, 43][(note / 3 | 0) % 8]), nextNote, .4, .035, 'triangle', .02); note++; nextNote += .36; }
    },
    event(e) {
      if (!on || !ac) return; const t = ac.currentTime + .01;
      if (e === 'step') { tone(64, t, .7, .40, 'sine', .008, .6); tone(185, t, .36, .46, 'triangle', .005, .4); tone(410, t, .16, .20, 'triangle', .004, .45); burst(t, .22, .40, 380, .9); burst(t, .3, .10, 110, .8); burst(t + .05, .5, .03, 1900, 2); } if (e === 'splash') { burst(t, 1.3, .10, 520, .6, .1); tone(70, t, .6, .18, 'sine', .02, .6); }
      if (e === 'crash') { tone(56, t, 1, .38, 'sine', .006, .6); tone(190, t, .5, .42, 'triangle', .005, .35); for (let i = 0; i < 9; i++) burst(t + i * i * .013, .22, .30 - i * .025, 300 + i * 190, 1.2); } if (e === 'rise') { tone(46, t, 4, .36, 'sine', 1.4, 1.35); tone(138, t, 4, .17, 'sawtooth', 1.4, 1.35, 520); burst(t, 4, .10, 300, .5, 1.2); }
      if (e === 'roar') { voice(t, 74, 2.7, .13, .55); voice(t + .12, 148, 2.1, .06, .62); } if (e === 'call') [[58, 0, 1.5, 1.04], [69, 1.35, 1.3, .98], [52, 2.55, 2.1, .9]].forEach(([f, at, d, b]) => { tone(f, t + at, d, .18, 'triangle', .3, b); tone(f * 2, t + at, d, .17, 'sine', .3, b); tone(f * 4, t + at, d, .10, 'triangle', .3, b); tone(f * 6.02, t + at, d * .8, .04, 'sine', .35, b); });
      if (e === 'charge') for (let i = 0; i < 19; i++) { tone(170 * 1.075 ** i, t + i * .20, .55, .028 + i * .002, 'triangle', .01); burst(t + i * .20, .05, .03, 2600 + i * 90, 5); } if (e === 'beam') { for (const f of [92, 138, 277, 415]) tone(f, t, 2.7, .07, 'sawtooth', .05, 1.18, 2400); burst(t, 2.6, .12, 1500, .5, .05); tone(52, t, 2.6, .26, 'sine', .03, .8); }
      if (e === 'shot') { burst(t, .35, .42, 260, .6); tone(88, t, .35, .3, 'sine', .004, .4); burst(t + .55, .5, .08, 480, .7); } if (e === 'horn') for (const [f, v] of [[87.3, .20], [110, .13], [174.6, .06]]) tone(f, t, 2.8, v, 'sawtooth', .12, 1, 620);
      if (e === 'chirp') for (const [f, at, b] of [[420, 0, 1.3], [540, .32, .72], [400, .75, 1.2]]) { tone(f, t + at, .34, .07, 'triangle', .05, b); tone(f * 2, t + at, .3, .02, 'sine', .05, b); } if (e === 'yawn') { voice(t, 82, 3, .085, .7); burst(t + .4, 2.8, .05, 300, .7, 1); }
      if (e === 'gulls') for (let i = 0; i < 14; i++) tone(1300 + Math.random() * 500, t + Math.random() * 2.4, .22, .018, 'triangle', .03, .7); if (e === 'switch') { burst(t, .04, .14, 1900, 3); tone(60, t, .5, .08, 'triangle'); } if (e === 'fuse') { burst(t, .3, .22, 1700, .6); tone(110, t, 1.4, .13, 'sawtooth', .005, .25); }
      if (e === 'fireworks') for (let i = 0; i < 16; i++) { const at = t + i * .7 + Math.random() * .4; burst(at, .5, .09, 200 + Math.random() * 200, .7); for (let k = 0; k < 6; k++) burst(at + .15 + Math.random() * .5, .04, .03, 3000 + Math.random() * 2000, 4); }
    },
  };
};

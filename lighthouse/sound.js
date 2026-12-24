// The sea, the horn and a bell buoy, all synthesised. Nothing plays until asked.
window.createSeaSound = function () {
  'use strict';
  let ac, master, sea, hiss, wind, far, on = false, buoy = 0, note = -1, next = 0;
  // Stille Nacht (Gruber, 1818), carried over the water from Lamplight: [semitones above the tonic, beats]
  const V = [[7, 1.5], [9, .5], [7, 1], [4, 3]];
  const CAROL = [...V, ...V, [14, 2], [14, 1], [11, 3], [12, 2], [12, 1], [7, 3], [9, 2], [9, 1], [12, 1.5], [11, .5], [9, 1], ...V, [9, 2], [9, 1], [12, 1.5], [11, .5], [9, 1], ...V, [14, 2], [14, 1], [17, 1.5], [14, .5], [11, 1], [12, 3], [16, 3], [12, 1.5], [7, .5], [4, 1], [7, 1.5], [5, .5], [2, 1], [0, 3], [null, 3]];
  function noise(seconds, soft) {
    const n = ac.sampleRate * seconds, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); let b = 0;
    for (let i = 0; i < n; i++) { b = b * soft + (Math.random() * 2 - 1) * (1 - soft); d[i] = b * Math.sqrt(1 / (1 - soft)); }
    const f = ac.sampleRate / 2; for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k; }
    const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = .5; s.start(); return s;
  }
  function bed(src, type, hz, q) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; src.connect(f).connect(g).connect(master); return g; }
  function start(context) {
    ac = context || new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    sea = bed(noise(9, .93), 'lowpass', 520, .3); hiss = bed(noise(7, .2), 'bandpass', 1900, .5); wind = bed(noise(8, .97), 'bandpass', 380, .8);
    far = ac.createBiquadFilter(); far.type = 'lowpass'; far.frequency.value = 1100; far.connect(master); const d = ac.createDelay(1), g = ac.createGain(); d.delayTime.value = .31; g.gain.value = .35; far.connect(d).connect(g).connect(master); g.connect(d);
  }
  function tone(f, at, dur, vol, type = 'sine', to = master, attack = .006) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + dur); o.connect(g).connect(to); o.start(at); o.stop(at + dur + .05); }
  function horn(f, at, dur, vol, grunt) {                   // a reed: a buzzy tone through a horn, with a drop at the end
    const g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = f * 5; lp.Q.value = .8; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .12); g.gain.setValueAtTime(vol, at + dur); g.gain.linearRampToValueAtTime(0, at + dur + .35); lp.connect(g).connect(far);
    for (const k of [1, 1.007, 1.5]) { const o = ac.createOscillator(), a = ac.createGain(); o.type = 'sawtooth'; a.gain.value = k === 1.5 ? .22 : .5; o.frequency.setValueAtTime(f * k, at); if (grunt) o.frequency.setTargetAtTime(f * k * .72, at + dur - .25, .06); o.connect(a).connect(lp); o.start(at); o.stop(at + dur + .4); }
  }
  const bell = (f, at, vol, dur) => { for (const [m, v, d] of [[1, 1, 1], [2.02, .5, .7], [2.76, .35, .5], [5.4, .16, .25]]) tone(f * m, at, dur * d, vol * v); };
  return {
    get on() { return on; }, start,
    toggle() { on = !on; Pixels.aloud(on, () => ac); if (!ac) start(); ac.resume(); this.level(on); next = Math.max(next, ac.currentTime + .4); return on; },
    level(v) { on = v; master.gain.setTargetAtTime(v ? 1.7 : 0, ac.currentTime, .3); },
    update(S, playing) {
      if (!on || !ac) return; const t = ac.currentTime, r = S.rough, set = (g, v) => g.gain.setTargetAtTime(playing ? v : 0, t, .35);
      const wave = .5 + .5 * Math.sin(t * .82) * Math.sin(t * .31 + 1), wash = Math.max(0, Math.sin(t * .82 - .9)) ** 3;
      set(sea, .045 + .03 * wave + .10 * r * wave); set(hiss, .004 + .05 * r * wash); set(wind, Math.min(.16, .015 + Math.abs(S.village.wind) * .009 + r * .05));
      if (!playing) return;
      if (t > buoy) { if (buoy) { const v = .024 + .026 * r; bell(523, t, v, 2.6); if (Math.random() < .5) bell(466, t + .5 + Math.random() * .5, v * .7, 2.4); } buoy = t + (3.5 + Math.random() * 6) / (.6 + r); }
      if (S.village.singing) while (next < t + .15) { note = (note + 1) % CAROL.length; const [n, beats] = CAROL[note]; if (n !== null) { const f = 293.66 * 2 ** ((n - 7) / 12); tone(f, next, beats * .5 + .5, .075, 'triangle', far, .05); tone(f / 2, next, beats * .5 + .4, .035, 'triangle', far, .05); } next += beats * .5; } else { note = -1; next = t + .3; }
      if (S.cranking && Math.random() < .25) tone(1500 + Math.random() * 500, t, .035, .035, 'square');
    },
    event(e) {
      if (!on || !ac) return; const t = ac.currentTime;
      if (e === 'horn') horn(174.6, t, 2.4, .24, true);
      if (e === 'salute') [220, 261.6, 196, 293.7, 233, 246.9].forEach((f, i) => { horn(f, t + i * .35, 2.2 - i * .1, .07); horn(f, t + 4 + i * .25, 1.2, .07); });
      if (e === 'home') { bell(784, t, .06, 1.6); bell(784, t + .35, .05, 1.8); }
      if (e === 'lamp') [0, 7, 12].forEach((n, i) => tone(349 * 2 ** (n / 12), t + i * .12, 2.4, .05, 'triangle'));
      if (e === 'trim') tone(1200, t, .08, .04, 'triangle');
      if (e === 'knock') for (let i = 0; i < 3; i++) tone(330, t + i * .2, .09, .12, 'triangle');
      if (e === 'strike') { for (let i = 0; i < 7; i++) tone(110 + Math.random() * 190, t + i * .09, .2, .10, 'sawtooth', far); horn(311, t + 1.4, .5, .08); horn(311, t + 2.2, .5, .08); horn(311, t + 3, .5, .08); }
    },
  };
};

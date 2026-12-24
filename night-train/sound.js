// Wheels, steam, a whistle, a fiddle, and whatever can be heard from outside. All synthesised. Nothing plays until asked.
window.createTrainSound = function () {
  'use strict';
  let ac, master, roll, wind, steam, far, on = false, joint = 0, chuff = 0, lastWheel = 0, fidNext = 0, fidStep = 0, note = -1, carol = 0;
  // Stille Nacht (Gruber, 1818), from the green at Lamplight: [semitones above the tonic, beats]
  const V = [[7, 1.5], [9, .5], [7, 1], [4, 3]], CAROL = [...V, ...V, [14, 2], [14, 1], [11, 3], [12, 2], [12, 1], [7, 3], [9, 2], [9, 1], [12, 1.5], [11, .5], [9, 1], ...V, [9, 2], [9, 1], [12, 1.5], [11, .5], [9, 1], ...V, [14, 2], [14, 1], [17, 1.5], [14, .5], [11, 1], [12, 3], [16, 3], [12, 1.5], [7, .5], [4, 1], [7, 1.5], [5, .5], [2, 1], [0, 3], [null, 3]];
  // A jig for the fiddle, made up for the journey: eighths, in D
  const JIG = [0, 4, 7, 12, 7, 4, 2, 5, 9, 14, 9, 5, 0, 4, 7, 12, 11, 9, 7, 4, 2, 0, null, 0, 9, 12, 16, 14, 12, 9, 7, 12, 16, 14, 11, 7, 9, 7, 5, 4, 5, 2, 0, 4, 2, 0, null, null];
  function noise(seconds, soft) { const n = ac.sampleRate * seconds, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) { b = b * soft + (Math.random() * 2 - 1) * (1 - soft); d[i] = b * Math.sqrt(1 / (1 - soft)); } const f = ac.sampleRate / 2; for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k; } const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = .5; s.start(); return s; }
  function bed(src, type, hz, q) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; src.connect(f).connect(g).connect(master); return g; }
  function start(context) {
    ac = context || new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    roll = bed(noise(7, .95), 'lowpass', 420, .4); wind = bed(noise(8, .97), 'bandpass', 420, .8); steam = bed(noise(5, .15), 'bandpass', 2300, .4);
    far = ac.createBiquadFilter(); far.type = 'lowpass'; far.frequency.value = 1300; far.connect(master); const d = ac.createDelay(1), g = ac.createGain(); d.delayTime.value = .27; g.gain.value = .32; far.connect(d).connect(g).connect(master); g.connect(d);
  }
  function tone(f, at, dur, vol, type = 'sine', to = master, attack = .006) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + dur); o.connect(g).connect(to); o.start(at); o.stop(at + dur + .05); }
  let hit; function burst(at, dur, vol, hz, q = 1) { hit ??= (() => { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })(); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hit; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol * 2.6, at + .008); g.gain.exponentialRampToValueAtTime(.0001, at + dur); s.connect(f).connect(g).connect(master); s.start(at, Math.random() * .5); s.stop(at + dur + .05); }
  const clack = (at, v) => { burst(at, .07, .15 * v, 340, 2.4); tone(190, at, .06, .10 * v, 'triangle'); };
  return {
    get on() { return on; }, start,
    toggle() { on = !on; Pixels.aloud(on, () => ac); if (!ac) start(); ac.resume(); this.level(on); return on; },
    level(v) { on = v; master.gain.setTargetAtTime(v ? 1.5 : 0, ac.currentTime, .3); },
    update(S, playing, speed = 1) {
      if (!on || !ac) return; const t = ac.currentTime, k = Math.min(1, S.v / 100), set = (g, v) => g.gain.setTargetAtTime(playing ? v : 0, t, .25), tunnel = S.x > 22000 && S.x < 23200 ? 1.8 : 1;
      set(roll, .11 * k * tunnel); set(wind, .010 + Math.abs(S.village.wind) * .004 + .02 * k); set(steam, S.standing ? .035 : .006);
      if (!playing) return;
      if (speed === 1) {                                     // two wheels over a gap in the rail, twice for each length of rail; four beats of steam to a turn of the wheel
        const j = Math.floor(S.x / 58); if (j !== joint) { joint = j; if (S.v > 6) { const gap = Math.min(.16, 11 / S.v), v = .45 + .55 * k; clack(t, v); clack(t + gap, v * .85); } }
        const c = Math.floor(S.wheel / 25); if (c !== chuff) { chuff = c; if (S.v > 1) burst(t, .05 + 9 / (S.v + 40), (.05 + .20 * S.effort) * (c % 4 ? .85 : 1.1), 700 + 300 * S.effort, .7); }
      }
      if (S.music) while (fidNext < t + .15) { fidNext = Math.max(fidNext, t + .02); const n = JIG[fidStep++ % JIG.length]; if (n !== null) { const f = 587.33 * 2 ** (n / 12); tone(f, fidNext, .24, .062, 'sawtooth', far, .03); tone(f * 1.004, fidNext, .24, .05, 'triangle', far, .03); } fidNext += .165; } else fidStep = 0;
      if (S.village.singing && Math.abs(S.x - 12500) < 900) { const near = 1 - Math.abs(S.x - 12500) / 900; while (carol < t + .15) { carol = Math.max(carol, t + .02); note = (note + 1) % CAROL.length; const [n, beats] = CAROL[note]; if (n !== null) { const f = 293.66 * 2 ** ((n - 7) / 12); tone(f, carol, beats * .5 + .5, .11 * near, 'triangle', far, .05); tone(f / 2, carol, beats * .5 + .4, .04 * near, 'triangle', far, .05); } carol += beats * .5; } } else note = -1;
      if (S.seaEvents && S.seaEvents.includes('horn') && S.x > 13000 && S.x < 18600) for (const f of [174.6, 176, 262]) tone(f, t, 2.6, .035, 'sawtooth', far, .15);
    },
    event(e) {
      if (!on || !ac) return; const t = ac.currentTime;
      if (e === 'whistle') for (const [at, d] of [[0, .5], [.75, 1.5]]) for (const f of [523, 622, 784]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * .94, t + at); o.frequency.linearRampToValueAtTime(f, t + at + .09); o.frequency.setValueAtTime(f, t + at + d); o.frequency.linearRampToValueAtTime(f * .95, t + at + d + .2); g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(.085, t + at + .06); g.gain.setValueAtTime(.085, t + at + d); g.gain.linearRampToValueAtTime(0, t + at + d + .22); o.connect(g).connect(far); o.start(t + at); o.stop(t + at + d + .3); }
      if (e === 'away') { for (let i = 0; i < 24; i++) tone(2350 + (i % 2) * 130, t + i * .028, .04, .035, 'triangle'); burst(t + .9, .9, .10, 1800, .5); }
      if (e === 'arrive') { burst(t, 1.3, .16, 2100, .5); for (let i = 0; i < 3; i++) burst(t + .5 + i * .16, .09, .14, 420, 2); }
      if (e === 'step') burst(t, .05, .05, 480, 3);
      if (e === 'call') [0, 4, 7].forEach((n, i) => tone(523 * 2 ** (n / 12), t + i * .16, 1.1, .035));
      if (e === 'nudge') tone(660, t, .12, .05, 'triangle');
      if (e === 'stuck') { burst(t, 1.1, .30, 260, .8); burst(t + .2, 1.6, .12, 1500, .5); }
    },
  };
};

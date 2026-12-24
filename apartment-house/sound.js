// What the house sounds like from wherever you are listening. Loudness follows the same walls and doors the neighbours hear through.
window.createHouseSound = function () {
  'use strict';
  let ac, master, wind, boiler, on = false; const bus = {}, next = {}, step = {};
  const m = n => 440 * 2 ** ((n - 69) / 12);
  // The end of a minuet in G (Petzold, about 1725): [note, beats]. The student's last note is not the composer's.
  const TUNE = [[74, 1], [67, .5], [69, .5], [71, .5], [72, .5], [74, 1], [67, 1], [67, 1], [76, 1], [72, .5], [74, .5], [76, .5], [78, .5], [79, 1], [67, 1], [67, 1], [72, 1], [74, .5], [72, .5], [71, .5], [69, .5], [71, 1], [72, .5], [71, .5], [69, .5], [67, .5], [69, 1], [71, .5], [69, .5], [67, .5], [66, .5], [67, 3]], BASS = [[43, 3], [47, 3], [48, 3], [47, 3], [45, 3], [43, 3], [50, 3], [43, 3]];
  const V = [[67, 1.5], [69, .5], [67, 1], [64, 3]], CAROL = [...V, ...V, [74, 2], [74, 1], [71, 3], [72, 2], [72, 1], [67, 3], [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1], ...V, [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1], ...V, [74, 2], [74, 1], [77, 1.5], [74, .5], [71, 1], [72, 3], [76, 3], [72, 1.5], [67, .5], [64, 1], [67, 1.5], [65, .5], [62, 1], [60, 3], [null, 3]];
  function noise(seconds, soft) { const n = ac.sampleRate * seconds, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) { b = b * soft + (Math.random() * 2 - 1) * (1 - soft); d[i] = b * Math.sqrt(1 / (1 - soft)); } const f = ac.sampleRate / 2; for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k; } const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = .5; s.start(); return s; }
  function bed(src, type, hz, q) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; src.connect(f).connect(g).connect(master); return g; }
  // one channel for each kind of sound: quieter through a wall, and duller
  function channel(k) { if (bus[k]) return bus[k]; const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0; f.connect(g).connect(master); return bus[k] = { in: f, f, g }; }
  function start(context) { ac = context || new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination); wind = bed(noise(8, .97), 'bandpass', 380, .8); boiler = bed(noise(6, .985), 'lowpass', 150, .5); }
  function tone(f, at, dur, vol, type = 'sine', to = master, attack = .006, bend = 1) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (bend !== 1) o.frequency.linearRampToValueAtTime(f * bend, at + dur); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + dur); o.connect(g).connect(to); o.start(at); o.stop(at + dur + .05); }
  let hit; function burst(at, dur, vol, hz, q = 1, to = master) { hit ??= (() => { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })(); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hit; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol * 2.6, at + .006); g.gain.exponentialRampToValueAtTime(.0001, at + dur); s.connect(f).connect(g).connect(to); s.start(at, Math.random() * .5); s.stop(at + dur + .05); }
  const piano = (n, at, dur, vol, to) => { const f = m(n); tone(f, at, dur + .9, vol, 'triangle', to, .004); tone(f * 2.003, at, dur * .6 + .3, vol * .32, 'sine', to, .003); tone(f * 3.01, at, .25, vol * .12, 'sine', to, .002); };
  const voice = (f, at, dur, vol, to, bend) => { tone(f, at, dur, vol, 'sawtooth', to, .03, bend); tone(f * 2.4, at, dur * .8, vol * .4, 'triangle', to, .03, bend); };
  // Each writes itself a little ahead and says when it wants to be asked again
  const PLAY = {
    piano(t, to, i) { const [n, b] = TUNE[i % TUNE.length], last = i % TUNE.length === TUNE.length - 1, slow = .40 + (i * 7 % 5 === 0 ? .10 : 0); piano(last ? n + 1 : n, t, b * slow, .13, to); if (last) { piano(43, t, 1, .07, to); piano(n + 1, t + 1.1, .4, .10, to); return 3.2; } return b * slow; },
    song(t, to, i) { const k = i % TUNE.length, [n, b] = TUNE[k]; let at = 0; for (let j = 0; j < k; j++) at += TUNE[j][1]; piano(n, t, b * .42, .13, to); if (at % 3 === 0) { const c = BASS[at / 3]; if (c) piano(c[0], t, 1.2, .085, to); } return b * .42 + (k === TUNE.length - 1 ? 1 : 0); },
    lesson(t, to, i) { return PLAY.song(t, to, 16 + i % 16) * 1.5; },
    carol(t, to, i) { const [n, b] = CAROL[i % CAROL.length]; if (n !== null) for (const [d, v] of [[0, .11], [-12, .05], [-5, .03]]) tone(m(n + d), t, b * .5 + .45, v, 'triangle', to, .05); return b * .5; },
    typing(t, to, i) { burst(t, .035, .16, 2100 + (i % 3) * 260, 2.5, to); if (i % 23 === 22) { tone(2300, t + .1, .5, .05, 'sine', to); burst(t + .5, .25, .10, 900, 1, to); return 1.5; } return .11 + (i * 13 % 7) * .035 + (i % 6 === 5 ? .3 : 0); },
    cough(t, to, i) { for (let k = 0; k < 2 + i % 2; k++) burst(t + k * .3, .2, .30, 520 + k * 60, 1.1, to); return 3.4 + i % 3; },
    cry(t, to, i) { voice(430 + (i % 3) * 25, t, .62, .085, to, .80); return i % 5 === 4 ? 1.7 : .85; },
    row(t, to, i) { const a = i % 9 < 5, f = a ? 205 : 128; voice(f * (1 + (i * 5 % 7) * .04), t, .15, .10, to, .92); return i % 9 === 4 || i % 9 === 8 ? .5 : .17; },
    steps(t, to) { burst(t, .08, .22, 170, 1.6, to); return .52; },
    wireless(t, to, i) { if (Math.floor(i / 60) % 2) { const n = [60, 64, 67, 72, 71, 67, 65, 62][i * 3 % 8]; tone(m(n), t, .5, .06, 'triangle', to, .02); if (i % 4 === 0) tone(m(n - 24), t, .5, .06, 'triangle', to); return .28; } voice(140 * (1 + (i * 7 % 5) * .05), t, .13, .055, to, .95); return i % 11 === 10 ? .55 : .15; },
    mew(t, to) { tone(620, t, .5, .10, 'triangle', to, .08, .72); return 2.6; }, call(t, to, i) { voice(i % 2 ? 330 : 392, t, .5, .08, to, .97); return i % 2 ? 2.2 : .55; },
    phone(t, to) { for (let i = 0; i < 22; i++) for (const q of [0, .9]) tone(i % 2 ? 1480 : 1180, t + q + i * .028, .06, .045, 'sine', to); return 3; },
  };
  return {
    get on() { return on; }, start,
    toggle() { on = !on; Pixels.aloud(on, () => ac); if (!ac) start(); ac.resume(); this.level(on); return on; },
    level(v) { on = v; master.gain.setTargetAtTime(v ? 1.3 : 0, ac.currentTime, .3); },
    // `ear` is the flat being listened to, or null for the stairs
    update(S, playing, speed, ear) {
      if (!on || !ac) return; const t = ac.currentTime, set = (g, v, w = .2) => g.gain.setTargetAtTime(v, t, w), loud = {};
      set(wind, playing ? .012 + Math.abs(S.village.wind) * .004 : 0); set(boiler, playing ? .03 + .02 * S.boiler : 0);
      if (playing) for (const s of S.sources) { const v = s.vol * (ear ? S.carries(s, ear) : s.h >= 0 ? .16 + .5 * S.openness(S.homes[s.h]) : .8); loud[s.kind] = Math.max(loud[s.kind] || 0, v); }
      for (const k in PLAY) { const v = loud[k] || 0; if (!v) { if (bus[k]) set(bus[k].g, 0, .1); next[k] = 0; if (k !== 'carol') step[k] = 0; continue; } const c = channel(k); set(c.g, Math.min(1.4, v * 2)); c.f.frequency.setTargetAtTime(500 + 5200 * v * v, t, .2); if (speed > 1) continue; while ((next[k] || 0) < t + .12) { next[k] = Math.max(next[k] || 0, t + .02); next[k] += PLAY[k](next[k], c.in, step[k] = (step[k] || 0) + 1); } }
    },
    event(e) {
      if (!on || !ac) return; const t = ac.currentTime;
      if (e === 'door') { burst(t, .05, .05, 1500, 3); burst(t + .16, .12, .10, 190, 1.4); } if (e === 'knock') for (const k of [0, .17, .34]) { burst(t + k, .06, .16, 420, 3); tone(170, t + k, .07, .09, 'triangle'); }
      if (e === 'switch') burst(t, .025, .07, 2600, 3); if (e === 'fuse') { burst(t, .12, .24, 1700, .6); tone(120, t, .9, .14, 'sawtooth', master, .004, .25); } if (e === 'light') { burst(t, .03, .10, 2200, 3); tone(100, t, .5, .06, 'triangle', master, .05); }
      if (e === 'met') [67, 74].forEach((n, i) => tone(m(n), t + i * .13, .9, .045));
    },
  };
};

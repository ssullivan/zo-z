// What the pixel worlds share: the colours of the hours, a sheet of noise, and turning light into pixels.
(function () {
'use strict';
const { floor, exp, max, min } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const FIRE = [[1, .42, .40], [1, .84, .45], [.45, .92, .80], [.95, .95, 1], [.92, .50, .85]];
// minutes after 16:00, sky top, sky at the horizon, light falling on things
const HOURS = [
  [0, [.20, .29, .44], [.96, .62, .47], [.62, .54, .58]], [50, [.09, .15, .28], [.60, .33, .38], [.34, .34, .45]], [120, [.026, .062, .130], [.09, .17, .25], [.17, .24, .33]],
  [800, [.026, .062, .130], [.08, .16, .24], [.16, .23, .32]], [890, [.13, .23, .37], [.80, .48, .44], [.40, .40, .50]], [960, [.38, .58, .70], [1, .82, .66], [.88, .79, .76]],
];
function hour(t) { let i = 0; while (i < HOURS.length - 2 && HOURS[i + 1][0] < t) i++; const a = HOURS[i], b = HOURS[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map(n => mix3(a[n], b[n], k)); }

// Tiling noise, 128 square, used for waves, fog and stone.
const NS = 128, TEX = (() => {
  let a = 77; const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const out = new Float32Array(NS * NS); let amp = .5, sum = 0;
  for (let cell = 32; cell >= 2; cell >>= 1, amp *= .55) {
    const n = NS / cell, g = Array.from({ length: n * n }, r); sum += amp;
    for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) { const X = x / cell, Y = y / cell, i = floor(X), j = floor(Y), s = v => v * v * (3 - 2 * v), u = s(X - i), v = s(Y - j), q = (p, o) => g[(o % n) * n + p % n];
      out[y * NS + x] += amp * mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), v); }
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum; return out;
})();
const tex = (x, y) => TEX[(floor(y) & 127) * NS + (floor(x) & 127)];
const rgb = c => [(c >> 16) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];

// Light goes in as numbers with no upper limit. It is rolled off, cut to a few levels and dithered.
const ROLL = Float32Array.from({ length: 4097 }, (_, i) => { const q = i / 1024; return (q > .8 ? .8 + (1 - exp((.8 - q) * 5)) * .2 : q) * 28; }), LEVEL = Uint8Array.from({ length: 34 }, (_, i) => min(255, Math.round(i * 9.107)));
function develop(C, out, W, H) {
  for (let y = 0, j = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) { const b = BAYER[(y & 3) * 4 + (x & 3)]; for (let c = 0; c < 3; c++, j++) { const q = C[j] * 1024; out[o + c] = LEVEL[(ROLL[q > 4096 ? 4096 : q > 0 ? q | 0 : 0] + b) | 0]; } out[o + 3] = 255; }
}
// An iPhone on silent mutes a page unless the page says it is playing something, and it may stop the sound while the page is away.
function aloud(on, context) { if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'auto'; aloud.now = on ? context : null; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && aloud.now) aloud.now().resume(); });
window.Pixels = { clamp, mix, mix3, FIRE, hour, tex, rgb, develop, aloud };
})();

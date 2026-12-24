// Tides as a sum of wheels. The astronomy follows Schureman's Manual of Harmonic Analysis (1940), as NOAA's does. No DOM.
(function (root) {
'use strict';
const RAD = Math.PI / 180, { sin, cos, tan, atan, atan2, sqrt, acos } = Math;
const HOUR = 36e5;

// Each wheel's position from: T hour angle of the mean sun, s moon, h sun, p moon's perigee, q sun's perigee, and a constant.
// Then the correction it takes as the moon's orbit tilts over 18.6 years.
const W = {
  M2: [2, -2, 2, 0, 0, 0, 'm2'], S2: [2, 0, 0, 0, 0, 0], N2: [2, -3, 2, 1, 0, 0, 'm2'], K1: [1, 0, 1, 0, 0, -90, 'k1'], O1: [1, -2, 1, 0, 0, 90, 'o1'],
  P1: [1, 0, -1, 0, 0, 90], Q1: [1, -3, 1, 1, 0, 90, 'o1'], K2: [2, 0, 2, 0, 0, 0, 'k2'], NU2: [2, -3, 4, -1, 0, 0, 'm2'], MU2: [2, -4, 4, 0, 0, 0, 'm2'],
  '2N2': [2, -4, 2, 2, 0, 0, 'm2'], L2: [2, -1, 2, -1, 0, 180, 'l2'], LAM2: [2, -1, 0, 1, 0, 180, 'm2'], T2: [2, 0, -1, 0, 1, 0], R2: [2, 0, 1, 0, -1, 180],
  S1: [1, 0, 0, 0, 0, 0], M1: [1, -1, 1, 0, 0, -90, 'm1'], J1: [1, 1, 1, -1, 0, -90, 'j1'], OO1: [1, 2, 1, 0, 0, -90, 'oo1'], RHO: [1, -3, 3, -1, 0, 90, 'o1'], '2Q1': [1, -4, 1, 2, 0, 90, 'o1'],
  SA: [0, 0, 1, 0, 0, 0], SSA: [0, 0, 2, 0, 0, 0], MM: [0, 1, 0, -1, 0, 0, 'mm'], MF: [0, 2, 0, 0, 0, 0, 'mf'], MSF: [0, 2, -2, 0, 0, 0, 'm2-'],
  M3: [3, -3, 3, 0, 0, 0, 'm3'], M4: [4, -4, 4, 0, 0, 0, 'm4'], M6: [6, -6, 6, 0, 0, 0, 'm6'], M8: [8, -8, 8, 0, 0, 0, 'm8'], S4: [4, 0, 0, 0, 0, 0], S6: [6, 0, 0, 0, 0, 0],
  MN4: [4, -5, 4, 1, 0, 0, 'm4'], MS4: [4, -2, 2, 0, 0, 0, 'm2'], MK3: [3, -2, 3, 0, 0, -90, 'mk'], '2MK3': [3, -4, 3, 0, 0, 90, 'm4-k'], '2SM2': [2, 2, -2, 0, 0, 0, 'm2-'],
};

function sky(ms) {
  const days = ms / 864e5 - 10957.5, c = days / 36525;      // since noon on 1 January 2000
  return {
    T: (ms / 864e5 % 1) * 360 + 180, s: 218.3164477 + 481267.88123421 * c, h: 280.46646 + 36000.76983 * c,
    p: 83.3532465 + 4069.0137287 * c, N: 125.04452 - 1934.136261 * c, q: 282.93735 + 1.71946 * c,
  };
}
// f makes a wheel's stroke longer or shorter, u nudges its angle, as the moon's orbit tilts.
function nodes(ms) {
  const a = sky(ms), N = ((a.N % 360 + 540) % 360 - 180) * RAD, w = 23.452 * RAD, i = 5.145 * RAD;
  const I = acos(cos(i) * cos(w) - sin(i) * sin(w) * cos(N)), x = atan(cos((w - i) / 2) / cos((w + i) / 2) * tan(N / 2)), y = atan(sin((w - i) / 2) / sin((w + i) / 2) * tan(N / 2));
  const nu = x - y, xi = N - x - y, S = sin(I), S2 = sin(2 * I), c2 = cos(I / 2) ** 2, t2 = tan(I / 2) ** 2, P = a.p * RAD - xi;
  const m2 = [c2 * c2 / .9154, 2 * xi - 2 * nu], o1 = [S * c2 / .38, 2 * xi - nu], pow = (n) => [m2[0] ** n, m2[1] * n];
  const k1 = [sqrt(.8965 * S2 * S2 + .6001 * S2 * cos(nu) + .1006), -atan2(S2 * sin(nu), S2 * cos(nu) + .3347)];
  return {
    m2, o1, k1, 'm2-': [m2[0], -m2[1]], m3: pow(1.5), m4: pow(2), m6: pow(3), m8: pow(4), mk: [m2[0] * k1[0], m2[1] + k1[1]], 'm4-k': [m2[0] ** 2 * k1[0], 2 * m2[1] - k1[1]],
    k2: [sqrt(19.0444 * S ** 4 + 2.7702 * S * S * cos(2 * nu) + .0981), -atan2(S * S * sin(2 * nu), S * S * cos(2 * nu) + .0727)],
    j1: [S2 / .7214, -nu], oo1: [S * (1 - c2) / .0164, -2 * xi - nu], mm: [(2 / 3 - S * S) / .5021, 0], mf: [S * S / .1578, -2 * xi],
    l2: [m2[0] * sqrt(1 - 12 * t2 * cos(2 * P) + 36 * t2 * t2), m2[1] - atan2(sin(2 * P), 1 / (6 * t2) - cos(2 * P))],
    m1: [o1[0] * sqrt(.25 + 1.5 * cos(I) / c2 * cos(2 * P) + 2.25 * cos(I) ** 2 / (c2 * c2)), xi - nu + atan2((5 * cos(I) - 1) * sin(P), (7 * cos(I) + 1) * cos(P))],
  };
}
// The angle a wheel has turned to (radians) and how far its crank throws.
function wheel([name, amp, phase], ms, n = nodes(ms), a = sky(ms)) {
  const [t, s, h, p, q, k, node] = W[name], [f, u] = node ? n[node] : [1, 0];
  return { throw: amp * f, angle: (t * a.T + s * a.s + h * a.h + p * a.p + q * a.q + k - phase) * RAD + u };
}
function height(wheels, ms, n = nodes(ms)) {
  const a = sky(ms); let sum = 0;
  for (const w of wheels) { const r = wheel(w, ms, n, a); sum += r.throw * cos(r.angle); }
  return sum;
}
// High and low waters between two moments.
function turns(wheels, from, to) {
  const n = nodes((from + to) / 2), y = t => height(wheels, t, n), out = [], step = HOUR / 6;
  let a = y(from - step), b = y(from);
  for (let t = from; t < to; t += step) {
    const c = y(t + step);
    if ((b >= a && b > c) || (b <= a && b < c)) {
      const d = a - 2 * b + c, at = t + (d ? (a - c) / (2 * d) : 0) * step;
      if (at >= from && at < to) out.push({ at, high: b >= a, y: y(at) });
    }
    a = b; b = c;
  }
  return out;
}
const api = { W, sky, nodes, wheel, height, turns };
if (typeof module !== 'undefined') module.exports = api; else root.Tide = api;
})(this);

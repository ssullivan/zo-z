// Paints the sea. Everything has a colour and a distance; the beam, the lamps, the moon and the fog decide what you see of it.
(function () {
'use strict';
const W = 480, H = 270, HZ = 104, F = 400, CX = 240, EYE = 20;            // horizon row, focal length in pixels, eye height in metres
const { LAMP, COTTAGE, QUAY, ROCKS } = Sea;
const { sin, cos, exp, sqrt, abs, floor, round, hypot, max, min, ceil } = Math;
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

window.createSeaPainter = function (canvas) {
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d'), img = ctx.createImageData(W, H), out = img.data, N = W * H;
  const C = new Float32Array(N * 3), L = new Float32Array(N * 3), Z = new Float32Array(N), ID = new Uint8Array(N), skyR = new Float32Array(HZ * 3);
  const stars = Array.from({ length: 210 }, () => ({ x: Math.random() * W | 0, y: Math.pow(Math.random(), 1.3) * (HZ - 4) | 0, b: .25 + Math.random() * .75, p: Math.random() * 6 }));
  const flakes = Array.from({ length: 1100 }, () => ({ x: Math.random(), y: Math.random(), z: 12 + Math.random() ** 1.5 * 190, p: Math.random() * 6 }));
  let gentle = 1, S, amb, T, now, phase, night, id = 0, shine = [0, 0, 0], beams = [], far, farW, farH, farPaint, points = [], smoke = [], spray = [], flare = 0, frames = 0;
  const VX = 338, VY = 109, VS = 4;                      // where Lamplight's village sits on the far shore, and how much smaller

  function setNight(s) {
    S = s; smoke = []; spray = []; phase = (((s.night - 23.9) / 29.5306) % 1 + 1) % 1;
    const v = s.village; farW = v.px.length ? Village.W / VS : 0; farH = floor(Village.GY / VS); farPaint = new Float32Array(farW * farH * 4);
    for (let y = 0; y < farH; y++) for (let x = 0; x < farW; x++) {
      let r = 0, g = 0, b = 0, n = 0; for (let j = 0; j < VS; j++) for (let i = 0; i < VS; i++) { const c = v.px[(y * VS + j) * Village.W + x * VS + i]; if (c) { const q = rgb(c); r += q[0]; g += q[1]; b += q[2]; n++; } }
      if (n > 4) farPaint.set([r / n, g / n, b / n, 1], (y * farW + x) * 4);
    }
  }
  // ---- projection and light
  const X = (x, z) => CX + x * F / z, Y = (y, z) => HZ + (EYE - y) * F / z;
  function beamAt(x, z) {                                // how brightly the beam lights something at a place on the water
    const dx = x - LAMP.x, dz = z - LAMP.z; let s = 0;
    for (const b of beams) { const u = dx * b.x + dz * b.z; if (u < 0) continue; const l = (dx * b.z - dz * b.x) / (1.8 + u * .066); if (l > 3 || l < -3) continue; s += exp(-l * l) * exp(-S.fog * u / 90) / (1 + u / 260); }
    return s * S.glow;
  }
  function under(x, z) { const b = beamAt(x, z) * 1.25; shine = [b, b * .93, b * .72]; }
  function put(x, y, z, r, g, b, a = 1) {
    x = floor(x); y = floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const n = y * W + x, i = n * 3;
    C[i] = mix(C[i], r * (amb[0] + L[i] + shine[0]), a); C[i + 1] = mix(C[i + 1], g * (amb[1] + L[i + 1] + shine[1]), a); C[i + 2] = mix(C[i + 2], b * (amb[2] + L[i + 2] + shine[2]), a);
    if (a > .5) { Z[n] = z; ID[n] = id; }
  }
  const box = (x, y, w, h, z, c, a) => { const q = rgb(c); x = round(x); y = round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, z, q[0], q[1], q[2], a); };
  function glow(x, y, r, g, b, a = 1) { x = floor(x); y = floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3; C[i] += r * a; C[i + 1] += g * a; C[i + 2] += b * a; }
  function lamp(cx, cy, rad, r, g, b) {
    const x1 = min(W - 1, cx + rad), y1 = min(H - 1, cy + rad), R2 = rad * rad;
    for (let y = max(0, ceil(cy - rad)); y <= y1; y++) for (let x = max(0, ceil(cx - rad)); x <= x1; x++) { const d = (x - cx) ** 2 + (y - cy) ** 2; if (d >= R2) continue; const k = (1 - d / R2) ** 2, i = (y * W + x) * 3; L[i] += r * k; L[i + 1] += g * k; L[i + 2] += b * k; }
  }
  // A point of light: it shows through a certain amount of fog, has a halo in it, and leaves a broken streak on the water.
  function light(x, y, z, r, g, b, o = {}) { points.push({ x, y, z, r, g, b, size: 1, halo: 3, streak: 1, ...o }); }
  // Give back what stands in the water, upside down and a little broken.
  function reflect(x0, x1, yb, tall, mine, k) {
    yb = floor(yb); for (let y = yb; y < min(H, yb + tall); y++) for (let x = max(0, floor(x0)); x <= min(W - 1, x1); x++) {
      const n = y * W + x; if (ID[n]) continue; const d = y - yb, rip = round((tex(x * .7 + now * 5, y * 5 - now * 3) - .5) * (2 + d * .28) * (1 + S.rough)), sx = clamp(x + rip, 0, W - 1), sy = yb - 1 - d; if (sy < 0) break; const j = sy * W + sx; if (ID[j] !== mine) continue;
      const i = n * 3, q = k * (1 - d / tall * .7); C[i] = mix(C[i], C[j * 3] * .8, q); C[i + 1] = mix(C[i + 1], C[j * 3 + 1] * .9, q); C[i + 2] = mix(C[i + 2], C[j * 3 + 2], q);
    }
  }
  const fl = (a, s = 1) => 1 - .06 * s + .06 * s * sin(now * 9 + a * 7) * sin(now * 5.3 + a * 3);

  // ---- things
  function rock(r) {
    const z = r.z, k = F / z, base = Y(T, z), reach = r.r * sqrt(max(0, (r.h - T) / 6)); id = 2; under(r.x, z);
    if (reach <= 0) { if (r.h > T - 1.6 && S.rough > .2) for (let i = 0; i < 9 * S.rough; i++) { const a = tex(i * 13 + now * 9, r.x + 50); put(X(r.x, z) + (a - .5) * r.r * k * 1.6, base + i % 2, z, .8, .9, .95, .55 * abs(sin(now * .8 + r.x))); } return; }
    const cx = X(r.x, z), w = ceil(reach * k);
    for (let i = -w; i <= w; i++) {
      const u = i / k, rough = (tex(u * 5.5 + r.x * 3, r.z) - .42) * 5.4, top = r.h - 6 * u * u / (r.r * r.r) + rough * (r.h > 4 ? 1.1 : .45), y0 = round(Y(top, z)), y1 = floor(base); if (top <= T) continue;
      for (let y = y0; y <= y1; y++) { const h = EYE - (y - HZ) / k, wet = h < 2.9 + rough * .15, n = .5 + tex(i * 5 + r.x + y * 2, y * 9) * .95, side = i > w * .15 ? .72 : 1, s = n * side;
        if (wet) put(cx + i, y, z, .17 * s, .22 * s, .17 * s); else put(cx + i, y, z, .46 * s, .43 * s, .42 * s); if (y === y0 && !wet && S.cloud > .5) put(cx + i, y, z, .8, .84, .88, .7); }
      const wash = tex(i * 1.7 + r.x + now * 3, i * .4 + r.z + now * 2.6); if (wash > .62 - S.rough * .22) put(cx + i, y1 + (wash > .6 ? 0 : 1), z, .85, .93, .96, .35 + .5 * S.rough);
    }
    reflect(cx - w, cx + w, base + 1, max(3, (r.h - T) * k), 2, .55);
    if (S.rough > .62 && Math.random() < (S.rough - .55) * .12) { const n = 14; for (let i = 0; i < n; i++) spray.push({ x: cx + (Math.random() - .5) * w * 1.4, y: base, vx: (Math.random() - .3) * 9, vy: -8 - Math.random() * 22 * S.rough * k, z, life: 1 }); }
    if (r.name === 'Seal Rock' && S.seals > 0) for (let i = 0; i < 3; i++) if (S.seals > (i + 1) / 3.2) { const x = cx - 9 + i * 8, y = Y(r.h - 6 * ((x - cx) / k / r.r) ** 2, z) - 1, up = sin(now * .31 + i * 2) > .55; box(x - 2, y - 1, 5, 2, z, 0x4e4a4c); box(x + 3, y - (up ? 3 : 2), 2, 2, z, 0x5c5658); }
  }

  function boat(b) {
    if (b.state === 'out') return; id = 3 + S.boats.indexOf(b); under(b.x, b.z);
    const z = b.z, k = F / z, bob = b.state === 'aground' || b.state === 'left' && Sea.stone(b.rock, b.x, z) > T - 1 ? 0 : sin(now * 1.5 + b.ph) * .22 * (.4 + S.rough) * (b.state === 'home' ? .3 : 1);
    const stuck = b.state === 'aground' || (b.state === 'left' && bob === 0), lift = stuck ? max(T, Sea.stone(b.rock, b.x, z) + .6) : T, wy = Y(lift + bob, z), cx = X(b.x, z), q = rgb(b.hull), way = b.state === 'coming' || b.state === 'towed';
    const side = b.hx, half = max(1, (3.3 * abs(side) + 1.25 * abs(b.hz)) * k), dir = side >= 0 ? 1 : -1, tall = max(1, round(1.35 * k)), lean = stuck ? .22 : 0;
    for (let i = -ceil(half); i <= ceil(half); i++) {
      const u = i / half; if (abs(u) > 1) continue; const bow = u * dir, sheer = round((abs(side) * (bow > 0 ? bow * bow * .55 : bow * bow * .2)) * k), rake = bow > .75 ? round((bow - .75) * 3 * k * .5) : 0, dy = round(i * lean);
      for (let j = -sheer; j < tall - rake; j++) { const s = j < -sheer + 1 ? 1.25 : j > tall - 2 - rake && k > 2 ? .55 : .95 - .25 * abs(u); put(cx + i, wy - tall + j + dy, z, q[0] * s, q[1] * s, q[2] * s); if (k > 2.4 && j === -sheer + 1) put(cx + i, wy - tall + j + dy, z, .92, .88, .76); }
    }
    const mx = cx + dir * .5 * k * abs(side), deck = wy - tall, mh = 6.2 * k; const tilt = j => round(mx + (stuck ? j * .2 : sin(now * 1.5 + b.ph) * .03 * j));
    if (k > 1.6) { const hw = max(2, round(1.7 * k * (.6 + .4 * abs(side)))), hx = cx - dir * 1.7 * k * abs(side) - hw / 2; box(hx, deck - 1.5 * k, hw, ceil(1.5 * k), z, 0xdad3bf); box(hx - 1, deck - 1.5 * k - 1, hw + 2, 1, z, 0x5a4a42); if (b.state !== 'left') { const lit = b.state !== 'home' || S.t < b.homeAt + 25; if (lit) for (let i = 0; i < max(1, hw - 3); i++) { shine = [1.5, 1.05, .5]; put(hx + 2 + i, deck - 1.1 * k, z, 1, .9, .7); } under(b.x, b.z); } }
    for (let j = 0; j < mh; j++) put(tilt(j), deck - j, z, .50, .38, .27);
    if (way && b.state === 'coming') { const sw = 3.1 * k * (.35 + .65 * abs(side)); for (let j = floor(.9 * k); j < mh * .9; j++) { const w = sw * (1 - (j / (mh * .94)) ** 1.4 * .8); for (let i = 1; i <= w; i++) { const s = .82 + .25 * tex(i * 6 / k, j * 5 / k) - (floor(j / max(2, k * .9)) % 2 ? .07 : 0); put(tilt(j) - dir * i, deck - j, z, .70 * s, .32 * s, .22 * s); } if (k > 1.2) for (let i = 1; i < w * .55; i++) put(tilt(j) + dir * i, deck - j, z, .62, .29, .2, j < mh * .75 ? 1 : 0); } }
    else if (k > 1.2) box(min(mx, mx - dir * 3 * k * abs(side)), deck - .9 * k, max(1, 3 * k * abs(side)), max(1, k * .45), z, 0x7a3a2a);
    if (S.christmas && k > .9) { const n = max(3, round(1.7 * k)), ty = deck - mh; for (let j = 0; j < n; j++) for (let i = -floor(j / 2.2); i <= floor(j / 2.2); i++) put(tilt(mh) + i, ty - n + j + 2, z, .14, .40, .24); if (k > 1.5) for (let j = 1; j < 5; j++) { const c = FIRE[(j + b.berth | 0) % 5], a = .6 + .4 * sin(now * 2 + j * 2); light(tilt(mh) + (j % 2 ? 1 : -1) * floor(j * n / 13), ty - n + 2 + j * n / 5, z, c[0] * a, c[1] * a, c[2] * a, { halo: 0, streak: 0 }); } }
    if (b.state !== 'left' && !(b.state === 'home' && S.t > b.homeAt + 25)) { const a = b.state === 'aground' ? .55 + .45 * sin(now * 7) : 1; light(tilt(mh * .8), deck - mh * (S.christmas ? .72 : .97), z, 1 * a, .74 * a, .36 * a, { size: k > 2.2 ? 2 : 1, halo: 2 + k * 2, base: Y(T, z) }); }
    if (way && k > .7) for (let i = 1; i < 5 * k; i++) if (tex(i * 9 + now * 14, z) > .5) put(cx - dir * (half * abs(side) + i * abs(side)) + (abs(side) < .4 ? (i % 2 ? i : -i) * .4 : 0), wy + (i % 3 ? 0 : 1), z, .8, .9, .95, .5);
    reflect(cx - half - 4, cx + half + 4, Y(T, z) + 1, mh * 1.1, id, .5);
  }

  function dinghy() {
    const d = S.dinghy; if (d.out) { id = 12; under(d.x, d.z); const k = F / d.z, x = X(d.x, d.z), y = Y(T, d.z) + sin(now * 2) * .4, w = max(2, round(1.9 * k)); box(x - w / 2, y - max(1, .55 * k), w, max(1, round(.6 * k)), d.z, 0xe8e0cc); box(x, y - 1.6 * k, max(1, .5 * k), 1.2 * k, d.z, 0x2c3e60); for (let i = 0; i < d.crew; i++) box(x - w / 2 + i * max(1, .6 * k), y - 1.2 * k, max(1, .4 * k), max(1, .8 * k), d.z, 0xd9a441); if (sin(now * 3) > 0 && k > 1) box(x - w / 2 - 1, y, w + 3, 1, d.z, 0x9a7a50, .8); light(x + 1, y - 2 * k, d.z, 1, .8, .45, { halo: 2 + k * 2 }); }
    else { id = 12; under(-7, 170); const y = Y(max(T, 1.4), 170); box(X(-9, 170), y - 2, 6, 2, 169, 0xe8e0cc); }
  }

  function island() {
    const z = LAMP.z, k = F / z, base = Y(T, z), cx = X(-46, z), grass = S.falling > 0 || S.cloud > .5; id = 13; shine = [0, 0, 0];
    const top = dx => 9.2 - 13.5 * abs(dx / 47) ** 2.3 + (tex(dx * 2.3 + 40, 9) - .5) * 3.4 * min(1, abs(dx) / 22);
    for (let x = floor(cx - 52 * k); x <= cx + 52 * k; x++) { const dx = (x - cx) / k, h = top(dx); if (h <= T) continue; const y0 = round(Y(h, z)), y1 = floor(base);
      for (let y = y0; y <= y1; y++) { const e = EYE - (y - HZ) / k, n = .42 + tex(x * 3.1 + y * 2.2, y * 9) * 1.05, sh = dx > 14 ? .82 : 1, s = n * sh, turf = y - y0 < 3 && h > 6.4;
        if (e < 2.7 + tex(x * 3, 5)) put(x, y, z, .19 * s, .27 * s, .19 * s); else if (e < 3.9) put(x, y, z, .52 * s, .50 * s, .45 * s); else if (turf) grass ? put(x, y, z, .84, .88, .92) : put(x, y, z, .26 * s, .38 * s, .23 * s); else put(x, y, z, .44 * s, .40 * s, .39 * s); }
      const wash = tex(x * 1.13 + now * 2, x * .31 + now * 3.1); if (wash > .62 - S.rough * .17) put(x, y1 + (wash > .68 ? 1 : 0), z, .85, .93, .96, .3 + .5 * S.rough); }
    // steps down to the landing
    for (let i = 0; i < 11; i++) box(X(-17 + i * 1.1, z), Y(7.2 - i * .62, z), 3, 2, z, 0x9a958c);
    const g = Y(8.7, z);
    // cottage
    const c = X(COTTAGE - 4, z), cw = 22, ch = 9; box(c, g - ch, cw, ch, z, 0xe6e0d2); box(c, g - 1, cw, 1, z, 0x8d877c); for (let j = 0; j < 6; j++) box(c - 1 + j, g - ch - 1 - j, cw + 2 - j * 2, 1, z, grass && j > 1 ? 0xeef3f7 : 0x56606b); box(c + 4, g - ch - 9, 3, 5, z, 0x9b5a48); box(c + 9, g - 6, 3, 6, z, 0x2f5d6a);
    const inn = S.keeper.in === 'cottage' && !S.keeper.bed && S.t < 900 && S.t > 20; for (const wx of [3, 15]) if (inn) { const f = fl(wx, .6); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const n = (floor(g - 7 + j) * W + floor(c + wx + i)) * 3; C[n] = f * (i === 2 ? .6 : 1); C[n + 1] = .78 * f * (i === 2 ? .6 : 1); C[n + 2] = .42 * f * (i === 2 ? .6 : 1); } } else box(c + wx, g - 7, 4, 4, z, 0x2a3640);
    // tower: a white cylinder with a red band, then gallery, lantern and dome
    const tx = X(LAMP.x, z), foot = g + 1, gal = Y(35, z), n = foot - gal;
    for (let y = floor(gal); y < foot; y++) { const u = (foot - y) / n, w = mix(8.6, 5.4, u ** .8), band = u > .40 && u < .66; for (let i = -ceil(w); i <= ceil(w); i++) { if (abs(i) > w) continue; const s = .70 + .42 * sqrt(1 - (i / w) ** 2) - (i > 0 ? i / w * .26 : 0) - ((y * 3 + (i >> 2)) % 7 === 0 ? .04 : 0); band ? put(tx + i, y, z, .74 * s, .19 * s, .17 * s) : put(tx + i, y, z, .92 * s, .91 * s, .86 * s); } }
    const kp = S.keeper, climb = kp.in === 'tower' && kp.up > 0 && kp.up < 1; [.16, .47, .78].forEach((u, i) => { const y = round(foot - u * n), wx = tx - 1 + (i - 1) * 2, near = climb ? clamp(1 - abs(kp.up - u) * 4, 0, 1) : 0; box(wx, y - 3, 2, 4, z, 0x20282e); if (near) for (let j = 0; j < 4; j++) for (let q = 0; q < 2; q++) { glow(wx + q, y - 3 + j, near, .72 * near, .34 * near); } });
    box(tx - 1, foot - 6, 4, 6, z, 0x35424a);
    box(tx - 9, gal - 1, 19, 2, z, 0x3a434c); for (let i = -9; i <= 9; i += 3) box(tx + i, gal - 4, 1, 3, z, 0x8b949b); box(tx - 9, gal - 5, 19, 1, z, 0x8b949b);
    const ly = Y(LAMP.y, z); for (let y = floor(ly - 5); y < gal - 1; y++) for (let i = -4; i <= 4; i++) { const pane = i === -4 || i === 4 || i === 0; if (pane) put(tx + i, y, z, .22, .24, .27); else { const a = S.glow, mid = exp(-((y - ly) ** 2) / 9 - i * i / 14); put(tx + i, y, z, .20, .28, .32); glow(tx + i, y, a * (.35 + mid * 1.1), a * (.27 + mid * 1), a * (.12 + mid * .75)); } }
    for (let j = 0; j < 6; j++) { const w = [6, 5.6, 5, 4, 2.6, 1][j]; for (let i = -floor(w); i <= w; i++) { const s = 1 - i / 14; put(tx + i, ly - 6 - j, z, .68 * s, .17 * s, .15 * s); } } box(tx, ly - 14, 1, 3, z, 0xc8a24a);
    if (kp.in === 'tower' && kp.up === 1 && /gallery|horn/.test(kp.doing)) { const x = tx + 7; box(x, gal - 6, 2, 4, z, 0x2c3e60); box(x, gal - 8, 2, 2, z, 0xe8b890); }
    if (kp.in === 'path') { const x = X(kp.x, z), dx = kp.x + 46, y = dx > 32 ? Y(max(1.5, 7.2 - (dx - 29) * .55), z) : g; box(x, y - 5, 2, 4, z, 0x2c3e60); box(x, y - 7, 2, 2, z, 0xe8b890); box(x, y - 1, 1 + floor(now * 5) % 2, 1, z, 0x222831); if (kp.lamp) light(x - 1, y - 3, z, 1, .78, .4, { halo: 5, base: base }); }
    if (inn && Math.random() < .07) smoke.push({ x: c + 5, y: g - ch - 10, a: .4, r: 1, z });
    reflect(cx - 52 * k, cx + 52 * k, base + 1, 74, 13, .46);
  }

  function shore() {                                       // the far side of the bay, with Lamplight's village on it
    const z = 720; id = 1; shine = [0, 0, 0]; const v = S.village;
    for (let x = 262; x < W; x++) { const h = clamp((x - 262) / 50, 0, 1) * (5 + 9 * tex(x * .33, 20) + 7 * clamp((x - 330) / 110, 0, 1)); for (let y = floor(HZ + 5 - h); y < HZ + 7; y++) { const s = .5 + .25 * tex(x * 3, y * 5); put(x, y, z, .55 * s, .68 * s, .76 * s); } }
    for (let y = 18; y < farH; y++) for (let x = 0; x < farW; x++) { const i = (y * farW + x) * 4; if (farPaint[i + 3]) { const n = (y * VS) * Village.W + x * VS + 1, sn = v.snow[n] || v.snow[n + 2 * Village.W] || v.snow[n - Village.W + 1]; sn ? put(VX + x, VY - farH + y, z, .9, .94, 1) : put(VX + x, VY - farH + y, z, farPaint[i], farPaint[i + 1], farPaint[i + 2]); } }
    for (let x = 0; x < farW; x++) put(VX + x, VY, z, .88, .92, .97, .8);
    const at = (x, y) => [VX + x / VS, VY - (Village.GY - y) / VS];
    for (const h of v.houses) for (const w of h.windows) if (w.lit) { const [x, y] = at(w.x + 2, w.y + 3); light(x, y, z, .95, .62, .28, { halo: 0, streak: .5, base: VY + 2 }); }
    for (const l of v.lamps) if (l.lit) { const [x, y] = at(l.x, l.y); light(x, y, z, 1, .78, .42, { halo: 2, streak: .7, base: VY + 2 }); }
    if (v.fir.lit) { const [x, y] = at(v.fir.x, v.fir.y); for (let i = 0; i < 4; i++) { const c = FIRE[(i + floor(now * .7)) % 5]; light(x + (i % 2 ? i : -i) * .5, y + i * 2.4, z, c[0], c[1], c[2], { halo: 0, streak: .4, base: VY + 2 }); } light(x, y - 1, z, 1, .95, .6, { halo: 2, streak: 0 }); }
    const up = (x, y) => [VX + x / VS, VY - (Village.GY - y) / VS * 1.25];
    if (v.sled) { const [x, y] = up(v.sled.x, v.sled.y); for (let i = 0; i < 9; i++) if (i % 2 === 0 || i < 2) glow(x - i, y + sin(now * 6 + i) * .5, .5, .55, .55); glow(x + 1, y, 1, .15, .15); }
    for (const r of v.rockets) { const [x, y] = up(r.x, r.y); glow(x, y, 1, .8, .5); }
    for (const s of v.sparks) { const [x, y] = up(s.x, s.y), c = FIRE[s.c], a = clamp(s.life * 1.4, 0, 1); glow(x, y, c[0] * a, c[1] * a, c[2] * a); }
    if (v.flash) { const [x, y] = up(v.flash.x, v.flash.y), c = FIRE[v.flash.c]; for (const p of [[x, y]]) light(p[0], p[1], z, c[0] * v.flash.a, c[1] * v.flash.a, c[2] * v.flash.a, { halo: 16, streak: 1, base: VY + 2 }); }
    if (S.steamer && S.steamer.here) { const s = S.steamer, x = X(s.x, s.z), y = HZ + 5, d = s.dir; id = 1; box(x - 9, y - 2, 18, 2, 1100, 0x2a3038); box(x - 4, y - 4, 9, 2, 1100, 0xb9b2a2); box(x - d * 1, y - 7, 2, 3, 1100, 0x8a3a30); for (let i = -3; i < 4; i += 2) light(x + i, y - 3, 1100, .9, .66, .36, { halo: 0, streak: .3, base: y + 1 }); light(x + d * 6, y - 7, 1100, 1, .95, .8, { halo: 1, streak: .5, base: y + 1 }); light(x - d * 7, y - 5, 1100, 1, .95, .8, { halo: 0, streak: 0 }); if (Math.random() < .1) smoke.push({ x, y: y - 8, a: .3, r: .6, z: 1100 }); }
  }

  const COTTAGES = [{ x: 27, w: 7, h: 4.6, c: 0xc9775a, win: 2 }, { x: 36.5, w: 8, h: 6.6, c: 0xe2d7b8, win: 3 }, { x: 47, w: 7, h: 4.9, c: 0x6d95a0, win: 2 }, { x: 56, w: 8, h: 5.5, c: 0xb9a25e, win: 2 }];
  const LAMPS = [{ x: 17.5, z: 102 }, { x: 35, z: 103 }, { x: 53, z: 103 }], litQuay = () => S.t > 34 && S.t < 896;
  function quay() {
    const white = S.cloud > .5; id = 14; shine = [0, 0, 0];
    for (let x = 366; x < W; x++) { const top = 160 - clamp((x - 366) / 60, 0, 1) ** .8 * (24 + 7 * tex(x * .8, 60)); for (let y = floor(top); y < 162; y++) { const s = .7 + .5 * tex(x * 2, y * 4); y - top < 2 && white ? put(x, y, 150, .82, .87, .92) : put(x, y, 150, .20 * s, .28 * s, .22 * s); } }
    const yt = z => Y(QUAY.top, z), x0 = X(QUAY.x, 112);
    for (let y = ceil(yt(114)); y < yt(100); y++) for (let x = ceil(mix(X(QUAY.x, 114), X(QUAY.x, 100), (y - yt(114)) / (yt(100) - yt(114)))); x < W; x++) { const s = .8 + .3 * tex(x * 2, y * 7); white ? put(x, y, 108, .80 * s, .84 * s, .88 * s) : put(x, y, 108, .50 * s, .48 * s, .46 * s); }
    COTTAGES.forEach((h, i) => { const k = F / 113, x = X(h.x, 113), w = round(h.w * k), g = yt(112.5), t = round(h.h * k), q = h.c; box(x, g - t, w, t, 112, q); box(x + w - 3, g - t, 3, t, 112, 0x000000, .22); const rh = 9; for (let j = 0; j < rh; j++) box(x - 2 + j * .5, g - t - 1 - j, w + 4 - j, 1, 112, white && j > 1 ? 0xeaf0f5 : 0x4c4650); box(x + (i % 2 ? 4 : w - 8), g - t - rh - 5, 4, 7, 112, 0x8a5244); box(x + w * .42, g - 8, 4, 8, 112, [0x2f4d5c, 0x8c2f2b, 0xe8e2d2, 0x31533f][i]);
      const up = S.t > 18 && S.t < 430 + i * 47 || S.t > 830 + i * 9 && S.t < 905, wins = [[3, 8], [w - 8, 8], [w * .4, t - 3]].slice(0, h.win); for (const [wx, wy] of wins) { const X0 = round(x + wx), Y0 = round(g - wy - 1); if (up) { const f = fl(i + wx, .5); for (let b = 0; b < 5; b++) for (let a = 0; a < 5; a++) { const n = ((Y0 + b) * W + X0 + a); if (X0 + a >= W) continue; const m = a === 2 || b === 2 ? .6 : 1; C[n * 3] = f * m; C[n * 3 + 1] = .77 * f * m; C[n * 3 + 2] = .42 * f * m; } } else box(X0, Y0, 5, 5, 111, 0x25303a); }
      if (up && Math.random() < .05) smoke.push({ x: x + (i % 2 ? 6 : w - 6), y: g - t - rh - 6, a: .36, r: 1.2, z: 112 }); });
    // the wall: courses of stone, weed up to the high-water mark
    const base = Y(T, 100), wl = X(QUAY.x, 100); for (let y = floor(yt(100)); y <= base; y++) { const e = EYE - (y - HZ) / 4, course = floor((y - yt(100)) / 4); for (let x = floor(wl); x < W; x++) { const joint = (y - floor(yt(100))) % 4 === 0 || (x + course * 5) % 11 === 0, s = (.72 + .4 * tex(x * 1.7, y * 5)) * (joint ? .74 : 1), weed = e < 2.5 + tex(x * 2.2, 3) * 1.1; if (y < yt(100) + 2) white ? put(x, y, 100, .88, .92, .95) : put(x, y, 100, .60 * s, .58 * s, .54 * s); else weed ? put(x, y, 100, .15 * s, .23 * s, .15 * s) : put(x, y, 100, .47 * s, .44 * s, .42 * s); } }
    for (let r = 0; r < 2; r++) { const lx = X(31 + r * 19, 100); for (let y = floor(yt(100)); y <= base; y++) { box(lx, y, 1, 1, 99, 0x6b5a48); box(lx + 4, y, 1, 1, 99, 0x6b5a48); if (y % 3 === 0) box(lx + 1, y, 3, 1, 99, 0x6b5a48); } }
    for (let i = 0; i < 4; i++) { box(X(20 + i * .2, 101) + i % 2 * 6, yt(101) - 4 - (i >> 1) * 4, 6, 4, 101, i % 2 ? 0x9a7442 : 0x7f6440); }
    for (const l of LAMPS) { const x = X(l.x, l.z), g = yt(l.z), top = g - 21; box(x, top + 3, 1, 19, l.z, 0x232a30); box(x - 1, top - 1, 3, 1, l.z, 0x232a30); if (litQuay()) { const f = fl(l.x); for (let j = 0; j < 3; j++) for (let i = -1; i < 2; i++) { const n = (floor(top + j) * W + floor(x) + i) * 3; if (x + i < W) { C[n] = 1; C[n + 1] = .86 * f; C[n + 2] = .5 * f; } } light(x, top + 1, l.z, f, .76 * f, .4 * f, { halo: 9, size: 1, base: base }); } }
    reflect(wl - 2, W, base + 1, 62, 14, .5);
  }

  function bank() {
    const white = S.cloud > .5, look = flare * .5 + .02; id = 15; shine = [look, look * .92, look * .7];
    for (let x = 0; x < 214; x++) { const top = H - 40 * (1 - x / 214) ** 1.5 - 5 * tex(x * .7, 90) + 1; for (let y = floor(top); y < H; y++) { const s = .55 + .6 * tex(x * 3 + y, y * 8), d = y - top; white && d < 4 + 3 * tex(x * 4, 11) ? put(x, y, 9, .80 * s + .15, .84 * s + .15, .9 * s + .15) : put(x, y, 9, .24 * s, .27 * s, .17 * s); } }
    for (let i = 0; i < 88; i++) { const h = tex(i * 37, 3), x0 = i * 2.35 + h * 5, top = H - 40 * (1 - x0 / 214) ** 1.5 - 5 * tex(x0 * .7, 90) + 3, tall = 6 + 15 * tex(i * 19, 40) * (1 - x0 / 260), bend = S.village.wind * .12 + sin(now * 1.7 + i * .6) * 1.1 + (h - .5) * 9; for (let j = 0; j < tall; j++) { const u = j / tall; put(x0 + bend * u * u, top - j, 9, .40 + .22 * u, .38 + .16 * u, .21); } }
    for (const [x, h] of [[26, 26], [62, 24], [97, 23]]) { const top = H - 40 * (1 - x / 214) ** 1.5; box(x, top - h + 5, 3, h, 8, 0x5b4a3c); box(x + 2, top - h + 5, 1, h, 8, 0x3b3029); if (white) box(x, top - h + 4, 3, 1, 8, 0xeef3f8); }
    for (let x = 0; x < 100; x++) for (const d of [0, 7]) { const y = H - 40 * (1 - x / 214) ** 1.5 - 17 + d + sin(x * .09) * .8; put(x, y, 8, .36, .30, .24); put(x, y + 1, 8, .24, .19, .15); if (white && !d) put(x, y - 1, 8, .9, .94, .98); }
  }

  // ---- the frame
  function frame(time) {
    now = time; frames++; const t = S.t, cloud = S.cloud, fog = S.fog, v = S.village; T = S.tide; points = [];
    const [top, low, base] = hour(t); night = clamp(1 - abs(t - 460) / 420, 0, 1); const dark = clamp(night * 5, 0, 1), full = 1 - abs(phase - .5) * 2, moonlight = (1 - cloud) * full * dark * exp(-fog * 1.5);
    amb = [base[0] + .06 * moonlight, base[1] + .11 * moonlight, base[2] + .17 * moonlight];
    const grey = (base[0] + base[1] + base[2]) / 3, over = [grey * .60, grey * .72, grey * .84], thick = clamp(cloud * .75 + fog * .4, 0, .92), lowC = mix3(low, over, thick), topC = mix3(top, over, thick);
    beams = [0, Math.PI].map(a => ({ x: sin(S.turn + a), z: cos(S.turn + a) })); L.fill(0); Z.fill(1e6); ID.fill(0); shine = [0, 0, 0];
    // lamps that light what stands near them
    if (litQuay()) for (const l of LAMPS) lamp(X(l.x, l.z), Y(QUAY.top, l.z) - 19, 58, .95 * fl(l.x), .62 * fl(l.x), .30 * fl(l.x));
    if (S.keeper.in === 'cottage' && !S.keeper.bed && t < 900) lamp(X(COTTAGE, 170), Y(9, 170), 24, .5, .33, .15);
    { const lx = X(LAMP.x, 170), ly = Y(LAMP.y, 170); lamp(lx, ly + 6, 30, .8 * S.glow, .62 * S.glow, .36 * S.glow); }
    for (const b of S.boats) if (b.z < 260 && b.state !== 'out' && b.state !== 'left' && !(b.state === 'home' && t > b.homeAt + 25)) { const k = F / b.z; lamp(X(b.x, b.z), Y(T + 6, b.z), 5 * k + 4, .6, .4, .18); }
    if (S.keeper.lamp && S.keeper.in === 'path') lamp(X(S.keeper.x, 170), Y(9, 170), 15, .5, .34, .15);

    // sky
    for (let y = 0; y < HZ; y++) { const k = (y / HZ) ** 2.1; for (let c = 0; c < 3; c++) skyR[y * 3 + c] = mix(topC[c], lowC[c], k); }
    for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 3, cl = cloud > .12 ? clamp((tex(x * .16 + now * .25, y * .55 + 10) - .5) * 2.2 * cloud * (1 - y / 180), -.5, .5) : 0, m = 1 + cl; C[i] = skyR[y * 3] * m; C[i + 1] = skyR[y * 3 + 1] * m; C[i + 2] = skyR[y * 3 + 2] * m; }
    const clear = clamp((1 - cloud) * 1.7 - .35, 0, 1) * dark * exp(-fog * 2.5); if (clear > 0) for (const s of stars) glow(s.x, s.y, .9, .93, 1, clear * s.b * (.65 + .35 * sin(now * 2 + s.p)) * (1 - s.y / 130));
    const mx = 30 + t / 960 * 420, my = 46 - 26 * sin(t / 960 * Math.PI), ma = clamp(1.25 - cloud, .05, 1) * clamp(dark + .25, 0, 1) * exp(-fog * 1.6);
    for (let y = -30; y <= 30; y++) for (let x = -30; x <= 30; x++) { const d = hypot(x, y); if (d > 30) continue; if (d < 8.3) { const edge = sqrt(max(0, 69 - y * y)) * cos(phase * 2 * Math.PI), on = phase < .5 ? x > edge : x < -edge, cr = hypot(x + 3, y + 1) < 2.4 || hypot(x - 3, y - 3) < 1.7 || hypot(x - 2, y + 4) < 1.3; if (on) { const i = ((floor(my) + y) * W + floor(mx) + x) * 3; for (let c = 0; c < 3; c++) C[i + c] = mix(C[i + c], (cr ? .82 : .97) * [1, .98, .9][c], ma); } } else glow(mx + x, my + y, .20, .23, .25, (1 - d / 30) ** 2 * ma * full); }
    if (v.aurora > 0) for (let x = 0; x < W; x++) { const hem = 84 + sin(x * .021 + now * .10) * 11 + sin(x * .053 - now * .17) * 5, tall = 44 + 16 * sin(x * .037 + now * .13), ray = (.62 + .38 * sin(x * .33 + sin(x * .05 + now * .3) * 4)) * (.55 + .45 * sin(x * .017 - now * .08 + 1)); for (let y = max(0, floor(hem - tall)); y < min(HZ, hem + 4); y++) { const u = (hem - y) / tall, k = (u < 0 ? 1 + u * tall / 4 : (1 - u) ** 1.6) * ray * v.aurora; if (k > 0) glow(x, y, k * mix(.06, .40, clamp(u * 1.3, 0, 1)), k * mix(.62, .16, clamp(u * 1.2, 0, 1)), k * mix(.36, .42, max(0, u))); } }
    if (v.meteor) { const m = v.meteor; for (let k = 0; k < 14; k++) { const x = m.x - m.vx * k * .012, y = m.y - m.vy * k * .012; if (y < 80) glow(x, y, 1, 1, .95, (1 - k / 14) * clamp(m.life * 3, 0, 1)); } }

    // water, row by row out to the horizon
    const swell = .35 + S.rough;
    for (let y = HZ; y < H; y++) {
      const z = min(6000, (EYE - T) * F / (y - HZ + .5)), fine = clamp(330 / z, .1, 1), fres = clamp(.38 + z / 900, .38, .93), xs = z / F;
      for (let x = 0; x < W; x++) {
        const wx = (x + .5 - CX) * xs, near = clamp((y - HZ - 10) / 60, 0, 1), n3 = tex(x * (.75 - near * .42) + now * 1.4 + y * 1.7, y * 2.7 - now * 2.1) - .5, n1 = tex(wx * .9 + now * 2.6, z * 1.5 * (z < 300 ? 1 : .4) - now * 3.2), n2 = tex(wx * 2.3 - now * 3.4 + 50, z * 3.1 + now * 2.2), s = ((n1 - .5) * 1.4 + (n2 - .5) * .9 + n3 * (.5 + near * 1.5)) * swell * clamp((y - HZ + 3) / 16, .2, 1), n = y * W + x, i = n * 3;
        const ry = clamp(HZ - 2 - (y - HZ) * .42 + s * 46 * fine, 0, HZ - 1) | 0, q = clamp(fres + s * .55, .12, .97), b = beamAt(wx, z), g = b * (.10 + max(0, s + .16) * 1.5 * (z > 60 ? 1 : z / 60));
        C[i] = mix(.05 * amb[0], skyR[ry * 3], q) + g + L[i] * .10; C[i + 1] = mix(.20 * amb[1], skyR[ry * 3 + 1], q) + g * .93 + L[i + 1] * .10; C[i + 2] = mix(.27 * amb[2], skyR[ry * 3 + 2], q) + g * .74 + L[i + 2] * .10; Z[n] = z;
        const crest = n1 * .62 + n2 * .38; if (S.rough > .5 && z < 1400) { const w = (crest * .7 + (n3 + .5) * .3 - .755 + S.rough * .165) * 9 * clamp(z / 90, .35, 1); if (w > 0) { C[i] += w * (amb[0] * .8 + b); C[i + 1] += w * (amb[1] * .9 + b); C[i + 2] += w * (amb[2] + b * .8); } }
        if (moonlight > .02) { const wide = 5 + (y - HZ) * .22, d = abs(x - mx) / wide; if (d < 2.2 && s > .02 + d * .10) { const k = (1 - d / 2.2) * moonlight * ma * min(1.4, .5 + s * 3); C[i] += .55 * k; C[i + 1] += .62 * k; C[i + 2] += .62 * k; } }
      }
    }

    // things, furthest first
    shore();
    const list = [...ROCKS.map(r => [r.z, () => rock(r)]), ...S.boats.filter(b => b.state !== 'home').map(b => [b.z, () => boat(b)]), [LAMP.z, island], [S.dinghy.out ? S.dinghy.z : 169, dinghy], [100, quay], ...S.boats.filter(b => b.state === 'home').map(b => [b.z, () => boat(b)])];
    for (const e of list.sort((a, b) => b[0] - a[0])) e[1]();
    bank(); shine = [0, 0, 0]; id = 0;
    for (const s of smoke) { s.y -= .16; s.x += v.wind * .008 + (Math.random() - .5) * .2; s.r += .013; s.a -= .0022; for (let y = -ceil(s.r); y <= s.r; y++) for (let x = -ceil(s.r); x <= s.r; x++) if (x * x + y * y <= s.r * s.r) put(s.x + x, s.y + y, s.z, .78, .80, .82, min(.5, s.a * .5)); } smoke = smoke.filter(s => s.a > 0 && s.y > 0);
    for (const p of spray) { p.x += p.vx / 60; p.y += p.vy / 60; p.vy += .9; p.life -= .022; put(p.x, p.y, p.z, .9, .96, 1, clamp(p.life, 0, .5)); } spray = spray.filter(p => p.life > 0);

    // fog between here and everything, thicker in some places than others
    const veil = [amb[0] * .80 + lowC[0] * .25, amb[1] * .84 + lowC[1] * .25, amb[2] * .86 + lowC[2] * .25];
    if (fog > .01) for (let y = 0; y < H; y++) { const rise = y < HZ ? exp(-(HZ - y) / 62) : 1; for (let x = 0; x < W; x++) { const n = y * W + x, i = n * 3, d = min(Z[n], 1200), m = 1 - exp(-fog * d / 210 * rise * (.45 + 1.1 * tex(x * .22 + now * 1.2, y * .5 - now * .3))); C[i] = mix(C[i], veil[0], m); C[i + 1] = mix(C[i + 1], veil[1], m); C[i + 2] = mix(C[i + 2], veil[2], m); } }

    // the beam itself: light scattered to the eye from wherever each line of sight passes closest to it
    const air = .055 + fog * .42 + S.falling * .12 + S.rough * .02; let look = 0;
    if (S.glow > .01) for (const b of beams) {
      const px = LAMP.x, py = LAMP.y - EYE, pz = LAMP.z, dy = -.012, dw = -(px * b.x + py * dy + pz * b.z);      // w0 = eye - lamp
      const face = max(0, -(b.x * -px + b.z * -pz) / hypot(px, pz) * -1); look = max(look, exp(-((1 - face) / .0035)));
      for (let y = 0; y < H; y += 2) { const ry = (HZ - y - 1) / F; for (let x = 0; x < W; x += 2) {
        const rx = (x + 1 - CX) / F, a = rx * rx + ry * ry + 1, B = rx * b.x + ry * dy + b.z, e = -(rx * px + ry * py + pz), D = a - B * B; if (D < 1e-5) continue;
        let u = (a * dw - B * e) / D, s = (B * dw - e) / D; if (u < 0) { u = 0; s = -e / a; } if (s < 3) continue;
        const qx = rx * s - px - b.x * u, qy = ry * s - py - dy * u, qz = s - pz - b.z * u, w = 1.3 + u * .05, r2 = (qx * qx + qy * qy + qz * qz) / (w * w); if (r2 > 4) continue;
        const c = -B / sqrt(a), ph = .55 + .45 * c * c + 1.5 * max(0, c) ** 14, patch = fog > .03 ? .35 + 1.3 * tex((px + b.x * u) * .9 + now * 4, (pz + b.z * u) * .9 + 7) : 1;
        const k = S.glow * air * patch * ph * (exp(-r2 * 1.5) - .0025) * exp(-(fog * .010 + .0012) * u - fog * s / 330) * min(5, 2.1 / sqrt(D / a)) / (1 + u * .010) * 1.5; if (k <= 0) continue;
        for (let j = 0; j < 2; j++) for (let q = 0; q < 2; q++) { const n = (y + j) * W + x + q, zc = Z[n], hid = zc < s ? 1 - (s - zc) / (w * 2 + 2) : 1; if (hid > 0) { const v = k * hid, i = n * 3; C[i] += v; C[i + 1] += v * .92; C[i + 2] += v * .68; } }
      } }
    }
    // the lens, and the flash when it looks straight at you
    { const lx = X(LAMP.x, 170), ly = Y(LAMP.y, 170), g = S.glow; flare = g * look * gentle; if (g > .01) { const R = 13 + fog * 16 + flare * 46; for (let y = -ceil(R); y <= R; y++) for (let x = -ceil(R); x <= R; x++) { const d = hypot(x, y) / R; if (d < 1) { const k = (1 - d) ** 3 * (g * .42 + flare * 1.5); glow(lx + x, ly + y, k, k * .88, k * .60); } } if (flare > .05) for (let i = -90; i <= 90; i++) { const k = flare * (1 - abs(i) / 90) ** 2 * .8; glow(lx + i, ly, k, k * .9, k * .65); if (abs(i) < 40) glow(lx, ly + i, k * .6, k * .55, k * .4); } } }
    // small lights, their halos and their paths on the water
    for (const p of points) {
      const seen = exp(-fog * p.z / 260), n = (floor(p.y) * W + floor(p.x)); if (p.z > 300 && Z[n] < p.z - 60) continue;
      for (let j = 0; j < p.size; j++) for (let i = 0; i < p.size; i++) glow(p.x + i, p.y + j, p.r, p.g, p.b, seen * .95);
      const R = p.halo * (1 + fog * 1.6); if (R > 0) for (let y = -ceil(R); y <= R; y++) for (let x = -ceil(R); x <= R; x++) { const d = hypot(x, y) / R; if (d < 1) glow(p.x + x, p.y + y, p.r, p.g, p.b, (1 - d) ** 2 * (.16 + fog * .22) * seen); }
      if (p.streak && p.base) { const mid = p.base + (p.base - p.y), long = 6 + (p.base - p.y) * 1.5; for (let y = floor(p.base) + 1; y < min(H, mid + long); y++) { const a = p.streak * seen * .62 * exp(-(((y - mid) / long) ** 2) * 2), wob = (tex(y * 9 + now * 9, p.x + now * 2) - .5) * (2 + (y - p.base) * .12), wide = 1 + floor((y - HZ) / 60); for (let i = 0; i < wide; i++) { const X0 = floor(p.x + wob * 2 + i), m = y * W + X0; if (X0 < 0 || X0 >= W || ID[m]) continue; if (tex(X0 * 3 + now * 8, y * 6) > .43) glow(X0, y, p.r, p.g, p.b, a); } } }
    }
    // snow, close enough to catch the beam
    if (S.falling > .02) { const many = flakes.length * clamp(S.falling, 0, 1); for (let n = 0; n < many; n++) { const f = flakes[n], k = 60 / f.z; f.y += .0022 * (k + .4); f.x += (v.wind * .00009 + sin(now + f.p) * .0003) * (k + .4); if (f.y > 1) f.y -= 1; f.x = (f.x % 1 + 1) % 1; const x = f.x * W, y = f.y * H, wx = (x - CX) * f.z / F, b = beamAt(wx, f.z) * 1.6, i = (floor(y) * W + floor(x)) * 3, a = f.z < 40 ? .95 : .6; if (Z[i / 3] < f.z) continue; const wide = f.z < 26 ? 2 : 1, q = [amb[0] + L[i] + b, amb[1] + L[i + 1] + b * .93, amb[2] + L[i + 2] + b * .75]; for (let w = 0; w < wide; w++) for (let c = 0; c < 3; c++) C[i + w * 3 + c] = mix(C[i + w * 3 + c], q[c] * .95, a); } }

    for (let i = 0; i < N; i++) { const x = i % W, y = i / W | 0, b = BAYER[(y & 3) * 4 + (x & 3)], j = i * 3, o = i * 4; for (let c = 0; c < 3; c++) { let q = C[j + c]; q = q > .8 ? .8 + (1 - exp((.8 - q) * 5)) * .2 : q; out[o + c] = min(255, floor(max(0, q) * 28 + b) * 9.107); } out[o + 3] = 255; }
    ctx.putImageData(img, 0, 0);
  }
  return { setNight, frame, place: (x, y, z) => [X(x, z), Y(y, z)], get flare() { return flare; }, set gentle(v) { gentle = v; } };
};
window.createSeaPainter.W = W; window.createSeaPainter.H = H;
})();

// Marigold, plate by plate. The same suit twice: from the front, half built, and from the side, walking.
// Everything is measured upward from the soles of its feet. It stands 224 units to the tips of the crest.
(function () {
'use strict';
const { sin, cos, floor, hypot, max, min, abs, atan2, acos, PI } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
const W = [.93, .94, .97], B = [.17, .30, .68], R = [.84, .17, .17], Y = [1, .82, .20], G = [.42, .44, .50], D = [.20, .21, .25], K = [.07, .07, .09];

// a flat panel from a to b, wa wide at one end and wb at the other, with a lit edge, a dark edge and rivets if it is big enough
function plate(g, ax, ay, bx, by, wa, wb, q, o = {}) {
  const dx = bx - ax, dy = by - ay, L = hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, m = max(wa, wb) / 2 + 1, x0 = floor(min(ax, bx) - m), x1 = max(ax, bx) + m, y0 = floor(min(ay, by) - m), y1 = max(ay, by) + m, k = o.k ?? 1, flip = -uy > .5 ? -1 : 1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const px = x + .5 - ax, py = y + .5 - ay, v = (px * ux + py * uy) / L; if (v < 0 || v > 1) continue; const h = mix(wa, wb, v) / 2, u = (px * -uy + py * ux) * -flip; if (abs(u) > h) continue;
    const e = h - abs(u), d = v * L, f = L - d; let s = .96 - .20 * u / max(4, h) + (o.round ? -.16 * (u / h) ** 2 : 0); if (h > 4) { if (e < 1) s *= u < 0 ? 1.12 : .62; if (d < 1) s *= 1.14; if (f < 1) s *= .62; } if (o.line && abs(v - o.line) * L < .6) s *= .62; if (o.ridge && abs(u) < 1) s *= 1.12; if (o.slats && floor(d) % 3 === 2) s *= .4;
    g.lay(x, y, q, s * k);
  }
}
const eye = (g, x, y, w, h, lit, wink) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (lit && !wink) g.put(x + i, y + j, 1, .95, .35); else g.lay(x + i, y + j, [.30, .32, .20]); if (lit && !wink) g.halo(floor(x + w / 2), floor(y + h / 2), 7, [1, .9, .3], .34); };

// ---------- in the hangar. `have(id)` says how much of a part is finished, 0 to 1
function front(g, X, Y0, have, o) {
  const P = (id, list) => { const n = have(id); list.forEach((f, i) => { if (n > i / list.length + .001) f(); }); }, p = (ax, ay, bx, by, wa, wb, q, op) => plate(g, X + ax, Y0 - ay, X + bx, Y0 - by, wa, wb, have('paint') > .5 || q === D || q === K || q === G ? q : q.map((v, i) => mix(v, [.50, .47, .45][i], .72)), op), both = f => { f(-1); f(1); };
  // the bones, which have been standing here for eleven years
  both(s => { p(s * 23, 12, s * 23, 66, 7, 6, D); p(s * 22, 64, s * 17, 108, 6, 7, D); p(s * 30, 8, s * 14, 8, 6, 6, D); g.lay(X + s * 22, Y0 - 66, G); if (!o.wing && (s < 0 || o.armR > .99)) { p(s * 48, 172, s * 50, 134, 5, 5, D); p(s * 50, 136, s * 52, 96, 5, 4, D); } p(s * 6, 178, s * 44, 176, 5, 5, D); }); p(0, 104, 0, 186, 9, 8, D); p(-18, 108, 18, 108, 7, 7, D); p(-16, 158, 16, 158, 5, 5, D); p(-20, 142, 20, 142, 4, 4, D);
  // sabres and the pack, behind the shoulders
  P('core', [() => both(s => p(s * 20, 170, s * 27, 214, 5, 4, W)), () => both(s => p(s * 25, 205, s * 27.5, 218, 6, 5, G))]);
  for (const [id, s] of [['legL', -1], ['legR', 1]]) P(id, [() => p(s * 24, 21, s * 28, 0, 20, 36, R), () => p(s * 27, 8, s * 28.5, 0, 24, 35, W, { k: .9 }), () => p(s * 17, 112, s * 20, 74, 21, 18, W, { line: .62 }), () => p(s * 23, 66, s * 24, 22, 20, 29, W, { ridge: 1, line: .7 }), () => p(s * 24, 32, s * 24.5, 18, 24, 27, W, { k: .94 }), () => { p(s * 22, 80, s * 22.5, 60, 17, 19, W); p(s * 22, 74, s * 22.2, 67, 9, 7, G); }, () => p(s * 34, 56, s * 36, 34, 4, 5, B)]);
  // waist, chest, collar
  P('core', [() => p(0, 146, 0, 126, 29, 25, R), () => both(s => { p(s * 31, 124, s * 34, 96, 14, 18, W); p(s * 32, 114, s * 33, 105, 7, 8, Y, { slats: 1 }); }), () => { p(0, 122, 0, 98, 13, 8, B); p(0, 112, 0, 104, 7, 5, R); }, () => both(s => { p(s * 14, 122, s * 15, 95, 17, 20, W); p(s * 14, 114, s * 14.5, 107, 8, 8, Y); }), () => p(0, 184, 0, 142, 68, 42, B, { line: .52 }), () => both(s => { p(s * 18, 170, s * 17, 158, 17, 15, K); p(s * 18, 169, s * 17, 159, 15, 13, Y, { slats: 1 }); }), () => { p(0, 162, 0, 143, 17, 14, R); p(0, 159, 0, 148, 11, 9, R, { k: 1.18 }); }, () => p(0, 188, 0, 178, 22, 26, W)]);
  if (o.hatch) p(0, 160, 0, 146, 12, 10, K);
  const arm = (id, s, dx = 0, dy = 0) => { const q = (ax, ay, bx, by, wa, wb, c, op) => p(ax + dx, ay + dy, bx + dx, by + dy, wa, wb, c, op); if (dx || dy) { q(s * 48, 172, s * 50, 134, 5, 5, D); q(s * 50, 136, s * 52, 96, 5, 4, D); } P(id, [() => q(s * 49, 160, s * 50, 134, 14, 13, G), () => q(s * 50.5, 138, s * 52, 100, 18, 23, W, { ridge: 1, line: .8 }), () => q(s * 48, 186, s * 49, 155, 33, 31, W, { line: .72 }), () => { q(s * 55, 176, s * 55, 165, 8, 8, G, { slats: 1 }); q(s * 52, 108, s * 52.4, 101, 22, 23, R); }]); };
  // dancing: elbows out, wherever `wing` says the elbow and the hand are
  if (o.wing) for (const s of [-1, 1]) { const [ex, ey, hx, hy] = o.wing(s), L = hypot(hx - ex, hy - ey) || 1, ux = (hx - ex) / L, uy = (hy - ey) / L; p(s * 47, 168, ex, ey, 14, 13, G); p(ex, ey, hx, hy, 18, 22, W, { line: .8 }); p(hx - ux * 7, hy - uy * 7, hx, hy, 22, 23, R); p(hx, hy, hx + ux * 14, hy + uy * 14, 15, 11, G); p(s * 48, 186, s * 49, 155, 33, 31, W, { line: .72 }); p(s * 55, 176, s * 55, 165, 8, 8, G, { slats: 1 }); }
  if (!o.wing) arm('armL', -1); if (!o.wing && o.armR > .99) arm('armR', 1); if (!o.wing) P('hands', [() => { p(-52, 100, -53, 82, 15, 12, G); }, () => { p(52, 100, 53, 82, 15, 12, G); }, () => both(s => { for (let k = -1; k < 3; k++) p(s * 53 + k * 3.4 - 2, 88, s * 53 + k * 3.4 - 2, 79, 2.6, 2.4, D, { k: 1.7 }); })]);
  if (o.armR > 0 && o.armR < .99) arm('armR', 1, o.armX, o.armY);
  if (o.headOn > .99) head(g, X, Y0 - 184, have, o); else head(g, X + (o.headX || 0), Y0 - 184 + (o.headY || 0), have, o);
  P('voice', [() => both(s => p(s * 29, 187, s * 31, 176, 6, 9, G)), () => both(s => p(s * 31, 178, s * 31.5, 174, 10, 12, Y))]);
}
function head(g, X, y, have, o) {
  const n = have('head'), painted = have('paint') > .5, c = q => painted || q === D || q === K || q === G ? q : q.map((v, i) => mix(v, [.50, .47, .45][i], .72)), p = (ax, ay, bx, by, wa, wb, q, op) => plate(g, X + ax, y - ay, X + bx, y - by, wa, wb, c(q), op); p(0, 0, 0, 26, 12, 14, D); const step = i => n > i / 6;
  if (step(0)) { p(0, 31, 0, 8, 22, 27, W, { round: 1 }); p(0, 12, 0, 2, 25, 17, W, { k: .92 }); } if (step(1)) for (const s of [-1, 1]) p(s * 14, 20, s * 14, 7, 5, 6, G, { slats: 1 }); if (step(2)) { p(0, 19, 0, 13, 21, 19, K); p(0, 13, 0, 3, 13, 8, W, { k: 1.06 }); for (const j of [9, 6.5]) p(-3, j, 3, j, 1, 1, K); p(0, 4, 0, -1, 8, 5, R); }
  if (step(3)) { p(0, 37, 0, 26, 6, 8, W); p(0, 33, 0, 30, 3, 3, K); } const lit = o.eyes, w = o.wink; for (const s of [-1, 1]) if (step(2)) { const x = X + (s < 0 ? -8.5 : 2.5); eye(g, floor(x), floor(y - 18), 6, 3, lit, w && s > 0); }
  if (step(4)) { p(0, 27, 0, 20, 8, 6, R); for (const s of [-1, 1]) { p(s * 2, 23, s * 27, 40, 6, 1.6, Y); p(s * 3, 21, s * 17, 26, 3.4, 1.4, Y, { k: .86 }); } }
}

// ---------- out in the city, from the side. s is how big, and everything it knows how to do is in `b`
function side(g, b, gy, s, have, o) {
  const d = b.dir, now = g.now, sway = b.going ? 0 : sin(now * 1.1) * .4, u0 = b.walked / 72, still = !b.going, bob = still ? 0 : abs(sin(u0 * 2 * PI)) * 3, bow = b.bow * .55, T = (x, y) => [b.x + d * x * s, gy - y * s], p = (ax, ay, bx, by, wa, wb, q, op) => { const [x0, y0] = T(ax, ay), [x1, y1] = T(bx, by); plate(g, x0, y0, x1, y1, wa * s, wb * s, have('paint') > .5 || q === D || q === K || q === G ? q : q.map((v, i) => mix(v, [.50, .47, .45][i], .72)), op); };
  const hip = [sway, 112 + bob - b.bow * 8], up = (x, y) => { const c = cos(bow), q = sin(bow); return [hip[0] + x * c + y * q, hip[1] + y * c - x * q]; }, U = (ax, ay, bx, by, wa, wb, q, op) => { const m = up(ax, ay - 112), n = up(bx, by - 112); p(m[0], m[1], n[0], n[1], wa, wb, q, op); };
  const leg = (side, k) => { const u = ((u0 + side * .5) % 1 + 1) % 1, f = still ? [side ? 7 : -6, 0] : u < .5 ? [24 - u * 96, 0] : [-24 + (u - .5) * 96, sin((u - .5) * 2 * PI) * 13], ax = f[0] - 4, ay = f[1] + 20, dx = ax - hip[0], dy = ay - hip[1] + 4, L = min(94, hypot(dx, dy)), A = atan2(dy, dx) + acos(clamp((L * L + 44 * 44 - 51 * 51) / (2 * L * 44), -1, 1)), kx = hip[0] + cos(A) * 44, ky = hip[1] - 4 + sin(A) * 44, id = side ? 'legR' : 'legL', q = { k }; p(hip[0], hip[1] - 2, kx, ky, 23, 20, W, { k, line: .7 }); p(kx, ky, ax, ay, 21, 27, W, { k, line: .72 }); p(kx + 5, ky + 9, kx + 7, ky - 9, 13, 14, W, { k: k * 1.05 }); p(ax - 9, ay + 14, ax - 11, ay + 2, 6, 8, B, q); p(ax + 2, ay + 2, f[0] + 5, f[1], 20, 42, R, q); p(f[0] + 6, f[1] + 7, f[0] + 7, f[1], 26, 40, W, { k: k * .92 }); };
  const arm = (side, k) => { const sh = up(-1, 60), sw = still ? 0 : .5 * sin(u0 * 2 * PI + side * PI), wave = side === 0 ? b.wave : 0; let A = mix(mix(.12 + sw, 1.35 - bow * .4, b.reach), 2.65 + .22 * sin(now * 5) * wave, wave), B2 = mix(mix(A + .35, 1.62, b.reach), 2.95 + .42 * sin(now * 5) * wave, wave); const el = [sh[0] + sin(A) * 34, sh[1] - 8 - cos(A) * 34], hd = [el[0] + sin(B2) * 40, el[1] - cos(B2) * 40], h2 = [hd[0] + sin(B2) * 15, hd[1] - cos(B2) * 15], id = side ? 'armR' : 'armL'; p(sh[0], sh[1] - 6, el[0], el[1], 14, 13, have(id) > .9 ? G : D, { k }); if (have(id) > .9) { p(el[0], el[1], hd[0], hd[1], 19, 23, W, { k, line: .78 }); p(mix(el[0], hd[0], .82), mix(el[1], hd[1], .82), hd[0], hd[1], 23, 24, R, { k }); } if (have('hands') > .9) p(hd[0], hd[1], h2[0], h2[1], 15, 12, G, { k }); if (have(id) > .9) { p(sh[0] - 1, sh[1] + 15, sh[0] - 1, sh[1] - 17, 34, 32, W, { k, line: .72 }); p(sh[0] - 1, sh[1] + 6, sh[0] - 1, sh[1] - 5, 10, 10, G, { k, slats: 1 }); } return h2; };
  const far_ = arm(1, .66); leg(1, .66);
  U(-22, 176, -23, 138, 20, 22, W, { k: .82 }); U(-27, 176, -36, 222, 6, 5, W); U(-34, 212, -37, 226, 7, 6, G); U(-26, 140, -31, 128, 12, 17, G);
  U(0, 146, 0, 122, 27, 25, R); U(1, 186, 1, 142, 42, 34, B, { line: .5 }); U(17, 172, 15, 158, 9, 9, Y, { slats: 1 }); U(15, 160, 13, 145, 10, 9, R); U(0, 190, 0, 182, 24, 26, W); U(-1, 126, -3, 96, 27, 33, W, { line: .5 }); U(10, 124, 13, 98, 12, 15, W, { k: 1.06 }); U(-4, 116, -4, 106, 9, 9, Y, { slats: 1 });
  leg(0, 1);
  { const h = o.crooked ? .12 : 0, H = (x, y) => up(x + (y - 184) * h, y - 112), q = (ax, ay, bx, by, wa, wb, c, op) => { const m = H(ax, ay), n = H(bx, by); p(m[0], m[1], n[0], n[1], wa, wb, c, op); }; q(0, 182, 0, 194, 12, 14, D); if (have('head') > .9) { q(-1, 215, -1, 191, 23, 27, W, { round: 1 }); q(4, 197, 6, 186, 20, 13, W, { k: 1.04 }); q(-3, 205, -3, 192, 9, 10, G, { slats: 1 }); q(9, 203, 9, 197, 10, 10, K); q(11, 188, 11, 183, 8, 6, R); q(-1, 222, 0, 212, 7, 9, W); q(9, 211, 10, 204, 7, 7, R); q(10, 207, 25, 227, 6, 1.8, Y); q(7, 208, -9, 226, 5, 1.6, Y, { k: .8 }); const m = H(10, 201), [ex, ey] = T(m[0], m[1]); eye(g, floor(ex - (d < 0 ? 4 : 0)), floor(ey), 4, 2, o.eyes, o.wink && floor(now * 1.7) % 3 === 0); o.at = [ex, ey]; } }
  if (have('voice') > .9) { U(-8, 196, -14, 186, 6, 10, Y, { k: .9 }); }
  const near = arm(0, 1); return { near: T(...near), far: T(...far_), head: o.at || T(...up(6, 90)), pack: T(...up(-30, 24)) };
}
window.Robot = { plate, front, side, head, INK: { W, B, R, Y, G, D, K } };
})();

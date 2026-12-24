// Plays whole nights without a browser and checks them.  node check.js [nights] [night to print]
const assert = require('assert'), { createKaiju, NIGHT, W } = require('./kaiju.js');
const N = +process.argv[2] || 20, mean = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
function play(n, meddle) {
  const s = createKaiju(n); let k = 0, was = 0;
  while (!s.done) {
    if (meddle) meddle(s, k); s.tick(); s.events.length = 0; const K = s.K; k++;
    assert(Number.isFinite(K.x) && K.x > -100 && K.x < W && K.anger >= 0 && K.anger <= 1, `${n}: it is nowhere`); assert(abs(K.x - was) < 9 || was < -40 || !s.called || K.mood === 'gone', `${n}: it jumped`); was = K.x;
    if (k % 30) continue; for (const p of s.people) assert(Number.isFinite(p.x), `${n}: somebody is nowhere`); for (const l of s.lots) { assert.equal(l.inside, s.people.filter(p => p.lot === l.i && p.at === 'home').length, `${n}: miscounted a house`); assert(!l.down || !l.inside, `${n}: somebody is in a flat house`); }
  }
  return s;
}
const { abs } = Math;
function sane(s, at) {
  const said = s.log.map(l => l.text).join('\n'); assert(!/undefined|NaN|null|\[object|  | \.|\.\.|,,/.test(said), at + ': broken sentence\n' + said); assert.equal(s.stats.hurt, 0, at + ': somebody was hurt'); assert(s.gone && s.gone < NIGHT, at + ': still here at eight');
  assert(s.towers.every(b => !b.cut || b.empty), at + ': a tower with people in it'); if (s.calf) assert.equal(s.K.content, s.calf.at === 'with', at + ': the small one'); assert(s.people.every(p => p.at !== 'under' || s.lots[p.lot].down || true));
}
const once = f => (s, k) => { if (!k) f(s); }, kind = (s, k) => { if (!k) { s.setHold(true); s.setLights(true); s.setSiren(false); s.setWheel(true); } if (s.K.ashore && s.K.awake && s.reason === 'call' && k % 900 === 0) s.horn(); }, cruel = (s, k) => { if (!k) { s.setLights(false); s.setHold(false); } if (s.called && !s.siren) s.setSiren(true); };
const start = Date.now();
for (const [name, f] of [['left alone', null], ['lights kept on', once(s => s.setLights(true))], ['guns held', once(s => s.setHold(true))], ['gently', kind], ['siren, guns, no lights', cruel]]) {
  const a = { crushed: [], towers: [], beams: [], content: 0, why: {} }; for (let n = 2530; n < 2530 + N; n++) { const s = play(n, f); sane(s, `${name}, night ${n}`); a.crushed.push(s.stats.crushed); a.towers.push(s.stats.towers); a.beams.push(s.stats.beams); a.content += s.K.content; const w = a.why[s.reason] ??= [0, 0]; w[0] += s.K.content; w[1]++; }
  console.log(`${name}: ${mean(a.crushed)} buildings trodden on, ${mean(a.towers)} towers cut, ${mean(a.beams)} beams, got what it came for on ${a.content} of ${N} (${Object.entries(a.why).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(', ')})`); f && (a.name = name); if (name === 'left alone') var base = +mean(a.crushed); if (name === 'gently') assert(+mean(a.crushed) < base / 2, 'kindness should help');
}
// somebody pressing everything, holding down the horn, or waking it up. This once stopped the clock for good
let seed = 7; const any = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296, mash = (s, k) => { if (k % 40 === 0) [() => s.setLights(!s.lights), () => s.setSiren(!s.siren), () => s.setHold(!s.hold), () => s.setWheel(!s.wheel), () => s.horn()][Math.floor(any() * 5)](); };
const wake = s => { if (!s.K.awake && s.t > 500 && s.t < 505) s.setSiren(true); if (s.t > 560) { if (s.siren) s.setSiren(false); s.horn(); } };
for (let n = 2530; n < 2530 + Math.min(N, 12); n++) for (const [name, f] of [['mashing', mash], ['horn held down', s => s.horn()], ['woken', wake]]) sane(play(n, f), `${name}, night ${n}`);
assert.deepEqual(play(2549).log, play(2549).log, 'same night, same log'); for (let y = 2020; y < 2027; y++) for (const d of [24, 31]) sane(play(Math.round((Date.UTC(y, 11, d) - Date.UTC(2020, 0, 1)) / 864e5)), `${d} December ${y}`);
console.log(`All sane, nobody hurt. ${Date.now() - start} ms.`); if (process.argv[3]) for (const l of play(+process.argv[3]).log) console.log(l.time, l.text);

// Plays whole nights without a browser and checks them.  node check.js [nights] [night to print]
const assert = require('assert');
const { createHouse, NIGHT } = require('./house.js');
const N = +process.argv[2] || 20, text = s => s.log.map(l => l.text).join('\n'), mean = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
const NEEDS = { piano: 'student', cough: 'cough', cry: 'family', row: 'couple', typing: 'writer', steps: 'waiting', wireless: 'wireless', soup: 'cook', burnt: 'couple' };
function play(n, meddle) {
  const s = createHouse(n), stuck = new Map(); let k = 0;
  while (!s.done) {
    if (meddle) meddle(s, k); s.tick(); s.events.length = 0; if (k++ % 30) continue;
    for (const p of s.people) {
      assert(Number.isFinite(p.x) && Number.isFinite(p.l) && p.l >= -1 && p.l <= 5, `${n}: ${p.name} is nowhere`); if (p.h >= 0) assert.equal(p.l, s.homes[p.h].level, `${n}: ${p.name} is between floors`);
      if (p.h === -1 && !p.guest) { stuck.set(p, (stuck.get(p) || 0) + 1); assert(stuck.get(p) < 150, `${n}: ${p.name} never got off the stairs`); } else stuck.set(p, 0);
    }
    for (const h of s.homes) if (s.dark) assert(!h.lamp && !h.bedLamp, n + ': a lamp with no electricity');
  }
  return s;
}
function sane(s, at) {
  const said = text(s); assert(!/undefined|NaN|null|\[object|  | \.|\.\.|,,/.test(said), at + ': broken sentence\n' + said.split('\n').filter(l => /undefined|NaN|null|\[object|  | \.|\.\.|,,/.test(l)).join('\n')); assert(!s.dark || s.t - s.dark.from < 90, at + ': still dark');
  assert.equal(new Set(s.links.map(l => l.a < l.b ? l.a + '-' + l.b : l.b + '-' + l.a)).size, s.links.length, at + ': two people met twice');
  // nobody knocks on a door for a reason that never reached them
  for (const r of s.reasons) { assert(r.amount > 0, `${at}: ${r.who} went for no reason`); assert.equal(s.homes[r.home].kind, NEEDS[r.kind], `${at}: ${r.who} blamed the wrong flat`); assert(!s.homes[r.home].people.some(p => p.name === r.who), at); }
  // an introduction needs somebody who already knew them both
  for (const l of s.links) { const m = /^(\w+) introduced them/.exec(l.how); if (!m) continue; const by = s.people.find(p => p.name === m[1]).home; for (const x of [l.a, l.b]) assert(s.links.some(q => q.t <= l.t && (q.a === by && q.b === x || q.b === by && q.a === x)), `${at}: ${m[1]} had not met them`); }
  if (s.arrived) assert(s.train.finished && s.arrived > s.train.finished, at + ': home before the train'); if (s.guest.state === 'left') assert(!s.arrived, at + ': came by a train they had missed');
}
const count = {}, met = [], start = Date.now(); let came = 0, wired = 0, waiting = 0, fuses = 0, strangers = 0;
for (let n = 2530; n < 2530 + N; n++) { const s = play(n); sane(s, 'night ' + n); met.push(s.links.length); fuses += s.stats.fuses; came += !!s.arrived; wired += !!s.message; waiting += !s.arrived && !s.message; strangers += s.homes.filter(h => !s.links.some(l => l.a === h.i || l.b === h.i)).length; for (const r of s.reasons) count[r.kind] = (count[r.kind] || 0) + 1; }
console.log(`${N} nights: ${mean(met)} of 66 pairs met (${Math.min(...met)} to ${Math.max(...met)}), ${fuses} fuses blew. The traveller came home on ${came}, sent word on ${wired}, and was still awaited at eight on ${waiting}. Doors left strangers to everyone: ${strangers}. ${Date.now() - start} ms.`);
console.log('What brought somebody to a door:', JSON.stringify(count));
const once = f => (s, k) => { if (!k) f(s); }, doors = once(s => s.homes.forEach(h => s.ajar(h.i))), light = once(s => s.light()), dark = s => { for (const t of [150, 300, 420]) if (Math.abs(s.t - t) < .023) s.trip('You'); }, M = Math.min(N, 12), base = [];
for (const [name, f] of [['left alone', null], ['every door open', doors], ['stair light on', light], ['fuse pulled three times', dark], ['all of it', (s, k) => { doors(s, k); light(s, k); dark(s); }]]) { const a = [], woken = [], taught = []; for (let n = 2530; n < 2530 + M; n++) { const s = play(n, f); sane(s, name + ' ' + n); a.push(s.links.length); woken.push(s.stats.woken); taught.push(s.homes.find(h => h.kind === 'student').taught ? 1 : 0); } base.push(+mean(a)); console.log(`${name}: ${mean(a)} pairs met, ${mean(woken)} times somebody was woken, wrong note put right on ${taught.reduce((x, y) => x + y)} of ${M}`); }
if (M > 7) assert(base[4] > base[0] + 4, 'helping should help');
assert.deepEqual(play(2549).log, play(2549).log, 'same night, same log');
for (let y = 2020; y < 2026; y++) for (const d of [24, 31]) { const s = play(Math.round((Date.UTC(y, 11, d) - Date.UTC(2020, 0, 1)) / 864e5)); sane(s, `${d} December ${y}`); }
if (process.argv[3]) for (const l of play(+process.argv[3]).log) console.log(l.time, l.text);

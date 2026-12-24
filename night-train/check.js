// Plays whole nights without a browser and checks them.  node check.js [nights] [night to print]
const assert = require('assert');
const { createTrain, STOPS, NIGHT } = require('./train.js');
const N = +process.argv[2] || 30, text = s => s.log.map(l => l.text).join('\n');
function play(n, each) {
  const s = createTrain(n); let x = s.x;
  while (!s.done) {
    if (each) each(s); s.tick(); s.events.length = 0;
    assert(s.x >= x - 1e-9 && s.x <= STOPS[s.stop].at, n + ': the train ran through a station'); x = s.x;
    const seats = s.people.filter(p => ['seated', 'aisle', 'toDoor'].includes(p.state) && p.seat).map(p => p.seat.i); assert.equal(new Set(seats).size, seats.length, n + ': two people in one seat');
    if (!s.standing) for (const p of s.people) assert(!['toDoor', 'aisle', 'going'].includes(p.state), `${n}: left with ${p.name} in the doorway`);
  }
  return s;
}
function sane(s, at) {
  const said = text(s); assert(!/undefined|NaN|null|  |\bno on\b/.test(said), at + ': broken sentence\n' + said); assert.equal(s.stop, 9, at + ': never reached Eastmere'); assert(s.finished, at);
  for (const p of s.people) assert(['gone', 'left', 'off'].includes(p.state), `${at}: ${p.name} is still ${p.state}`);
  assert.equal(s.people.filter(p => p.state !== 'left').length, s.stats.carried, at + ': miscounted'); assert.equal((said.match(/slept on past/g) || []).length, s.stats.over, at);
  // a neighbour can only wake you if you have told them where you are going
  for (const l of s.log) { const m = /^(\w+) woke (\w+) for /.exec(l.text); if (!m || m[1] === 'You') continue; const who = n => s.people.find(p => p.name === n); assert(who(m[1]).knows.has(who(m[2]).id), `${at}: how did ${m[1]} know?`); }
}
const sum = { carried: 0, over: 0, woken: 0, missed: 0 }, ms = Date.now(); let dug = 0, skippers = 0;
for (let n = 2530; n < 2530 + N; n++) { const s = play(n); sane(s, 'night ' + n); for (const k in sum) sum[k] += s.stats[k]; dug += !!s.dug; const q = s.people.find(p => p.skipper); if (q) { skippers++; assert(s.sea.boats.find(b => b.name === q.skipper).homeAt < 360, n + ': that boat was not in'); } }
console.log(`${N} nights: ${sum.carried} carried, ${sum.over} slept past their stop, ${sum.woken} woken by a neighbour, ${sum.missed} missed the train. Dug out of a drift on ${dug} nights. A skipper came up from the harbour on ${skippers}. ${Date.now() - ms} ms.`);
{ const care = s => { for (const p of s.people) if (p.state === 'seated' && !p.awake && p.to === s.stop && !s.standing && STOPS[s.stop].at - s.x < 150) s.nudge(p); s.hold = !!(s.expected() || s.runner); }; let over = 0, missed = 0; for (let n = 2530; n < 2542; n++) { const s = play(n, care); sane(s, 'careful night ' + n); over += s.stats.over; missed += s.stats.missed; } console.log(`With somebody watching, 12 nights: ${over} slept past, ${missed} missed the train.`); assert.equal(over + missed, 0, 'you should be able to look after everyone'); }
assert.deepEqual(play(2549).log, play(2549).log, 'same night, same log');
for (let y = 2020; y < 2026; y++) { const s = play(Math.round((Date.UTC(y, 11, 24) - Date.UTC(2020, 0, 1)) / 864e5)); sane(s, 'Christmas ' + y); assert(s.christmas); }
if (process.argv[3]) for (const l of play(+process.argv[3]).log) console.log(l.time, l.text);

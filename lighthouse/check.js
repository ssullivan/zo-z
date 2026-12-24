// Plays whole nights without a browser and checks them.  node check.js [nights] [night to print]
const assert = require('assert');
const { createNight, NIGHT, ROCKS, stone } = require('./sea.js');
const N = +process.argv[2] || 40;
function play(n, each) { const s = createNight(n); while (!s.done) { if (each) each(s); s.tick(); s.events.length = 0; } return s; }
const text = s => s.log.map(l => l.text).join('\n');
function sane(s, at) {
  const said = text(s); assert(!/undefined|NaN|null|  /.test(said), at + ': broken sentence\n' + said); assert.equal(s.t, NIGHT, at);
  assert.equal((said.match(/ struck /g) || []).length, s.struck, at + ': a wreck missing from the log');
  assert.equal((said.match(/tied up/g) || []).length, s.boats.filter(b => b.state === 'home').length, at + ': the log and the quay disagree');
  for (const b of s.boats) assert(isFinite(b.x + b.z + b.ex + b.ez), at + ': ' + b.name + ' is nowhere');
}
// no boat under way is ever inside a rock, and nobody uses what they could not know: a skipper's error only shrinks when something was seen or heard
const watch = s => { for (const b of s.boats) if (b.state === 'coming' || b.state === 'lying off') { assert(!ROCKS.some(r => stone(r, b.x, b.z) > s.tide - .9), b.name + ' sailed through a rock'); if (b.was !== undefined && b.doubt < b.was - 1e-9) assert(b.seen === s.t || b.heard === s.t, b.name + ' was reassured by nothing'); b.was = b.doubt; } };
let kept = { home: 0, struck: 0, lay: 0, slept: 0 }, ms = Date.now();
for (let n = 2500; n < 2500 + N; n++) { const s = play(n, watch); sane(s, 'night ' + n); kept.home += s.boats.filter(b => b.state === 'home').length; kept.struck += s.struck; kept.lay += s.boats.filter(b => b.lay).length; kept.slept += s.stopped > 0; assert(!s.lit, n + ': the lamp was left burning by day'); }
console.log(`Kept light, ${N} nights, ${N * 6} boats: ${kept.home} home, ${kept.struck} struck, ${kept.lay} had to wait. The light stopped on ${kept.slept} nights. ${Date.now() - ms} ms.`);
let dark = { home: 0, lay: 0, struck: 0 };
for (let n = 2500; n < 2510; n++) { const s = play(n, s => { s.off = true; }); sane(s, 'dark night ' + n); dark.home += s.boats.filter(b => b.state === 'home').length; dark.lay += s.boats.filter(b => b.lay).length; dark.struck += s.struck; }
console.log(`No light, 10 nights, 60 boats: ${dark.home} home by morning, ${dark.lay} waited outside, ${dark.struck} struck.`);
let fail = { struck: 0, lifted: 0, ashore: 0 };
for (let n = 2400; n < 2430; n++) { const s = play(n, s => { if (!s.off && s.t > 150 && s.boats.some(b => b.state === 'coming' && b.z < 395 && b.z > 330)) { s.off = true; s.weight = 0; } }); sane(s, 'failed night ' + n); fail.struck += s.struck; fail.lifted += (text(s).match(/The tide lifted/g) || []).length; fail.ashore += (text(s).match(/ashore and dry/g) || []).length; for (const b of s.boats) assert(b.state !== 'aground' || s.t - b.struckAt < 200, n + ': nobody went out to ' + b.name); }
console.log(`Light fails as a boat enters the reef, 30 nights: ${fail.struck} struck, ${fail.lifted} floated off, ${fail.ashore} crews taken ashore.`);
assert(fail.struck > 0, 'the light should matter');
assert.deepEqual(play(2549).log, play(2549).log, 'same night, same log');
{ const d = y => Math.round((Date.UTC(y, 11, 24) - Date.UTC(2020, 0, 1)) / 864e5); for (let y = 2020; y < 2030; y++) { const s = play(d(y)); sane(s, 'Christmas ' + y); assert(s.christmas); assert(s.boats.every(b => b.state === 'home' && b.homeAt < 600), y + ': somebody missed Christmas'); const e = play(d(y) + 7); sane(e, 'New Year ' + y); assert(/Midnight\./.test(text(e))); } }
{ // the light can be kept by hand
  const s = play(2512, s => { s.off = true; if (!s.lit && s.t > 45 && s.t < 893) s.trim('You'); s.hands.wind = s.weight < .5; if (s.wick < .4 && s.t < 893) s.trim('You'); if (s.fog > .3) s.horn('You'); });
  assert.equal(s.boats.filter(b => b.state === 'home').length, 6, 'you should be able to bring them all home'); }
if (process.argv[3]) for (const l of play(+process.argv[3]).log) console.log(l.time, l.text);

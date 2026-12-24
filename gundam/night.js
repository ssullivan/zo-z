// One night in a shipyard. Eleven years of work on a giant, and until dawn to finish it. The other half of the night is
// the kaiju's own, running underneath: nothing here knows more about it than the telephone says. No DOM.
(function (root) {
'use strict';
const node = typeof module !== 'undefined', Kaiju = node ? require('../kaiju/kaiju.js') : root.Kaiju, { createKaiju, clock, NIGHT, DT } = Kaiju;
const M = 4 / 3 * DT, { min, max, abs, floor, sign } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1), list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// The hangar, in pixels. Four levels of gantry on each side of the robot, a lift at each outer edge.
const MID = 288, LEVEL = [268, 216, 170, 118], LIFT = [156, 420], EDGE = [234, 342], CART = 462, BUNKS = 528, PHONE = 440, STAND = { head: [366, 262], armR: [204, 262] };
const NAMES = ['Oda', 'Bertil', 'Rosalind', 'Matteo', 'Ingrid', 'Femi', 'Hana', 'Dov', 'Clementine', 'Arlo', 'Sunniva', 'Pascal', 'Wilhelmina', 'Kaito', 'Nell', 'Osric'], TRADES = ['a welder', 'a boilermaker', 'a ship’s electrician', 'a riveter', 'a crane driver', 'a clockmaker', 'a pattern maker', 'an apprentice'];
// what is left to do, in person-minutes; where; and how many people can get at it
const JOBS = [
  { id: 'core', name: 'Boiler', long: 'the boiler', work: 380, room: 3, at: [[3, 1], [3, 0], [3, 1]], good: 'a boilermaker' },
  { id: 'legL', name: 'Left leg', long: 'the left leg', work: 330, room: 3, at: [[1, 0], [0, 0], [1, 0]], good: 'a riveter' },
  { id: 'legR', name: 'Right leg', long: 'the right leg', work: 330, room: 3, at: [[1, 1], [0, 1], [1, 1]], good: 'a riveter' },
  { id: 'armL', name: 'Left arm', long: 'the left arm', work: 270, room: 2, at: [[2, 0], [3, 0]], good: 'a welder' },
  { id: 'armR', name: 'Right arm', long: 'the right arm', work: 290, room: 2, at: [[2, 1], [3, 1]], good: 'a welder', lift: true },
  { id: 'hands', name: 'Hands', long: 'the hands', work: 240, room: 3, at: [[2, 0], [2, 1], [2, 0]], needs: ['armL', 'armR'], good: 'a clockmaker' },
  { id: 'head', name: 'Head', long: 'the head', work: 230, room: 2, at: [[3, 0], [3, 1]], good: 'a pattern maker', lift: true },
  { id: 'lamps', name: 'Lamps', long: 'the lamps', work: 110, room: 2, at: [[3, 1], [3, 0]], needs: ['head'], good: 'a ship’s electrician' },
  { id: 'voice', name: 'Foghorn', long: 'the foghorn', work: 120, room: 2, at: [[3, 0], [3, 1]], good: 'a ship’s electrician' },
  { id: 'paint', name: 'Paint', long: 'the paint', work: 170, room: 3, at: [[1, 1], [2, 0], [0, 1]], good: 'an apprentice' },
];
const NEED = ['core', 'legL', 'legR'], QUIRK = { core: 'It burps steam.', legL: 'It limps a little on the left.', legR: 'It limps a little on the right.', armL: 'The left arm salutes by itself.', armR: 'The right arm salutes by itself.', hands: 'One thumb is on the wrong way round.', head: 'Its head is on very slightly crooked.', lamps: 'One eye keeps winking.', voice: 'The foghorn plays the noodle cart’s tune.', paint: 'There is a blue handprint on its knee.' };
const NAME = 'Marigold';

function createMecha(night) {
  const R = rng(night * 9173 + 211), rnd = (a, b) => a + R() * (b - a), pick = a => a[floor(R() * a.length)], shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const city = createKaiju(night), names = shuffle(NAMES), S = {
    night, city, village: city.village, date: city.date, christmas: city.christmas, newYear: city.newYear, t: 0, done: false, log: [], events: [], people: [], jobs: JOBS.map((j, i) => ({ ...j, i, done: 0, lifted: j.lift ? 0 : 1, fault: false, known: false, hands: 0, last: 0 })),
    order: [], crane: { x: 330, y: 60, load: null, k: 0 }, door: 0, started: 0, launched: 0, out: 0, noodlesAt: -99, tested: 0, fogAt: -99, phone: 0, sparks: [], shake: 0, steam: 0, tarp: 0, mended: 0, stats: { faults: 0, fixed: 0, bowls: 0, naps: 0 },
  };
  const say = text => S.log.push({ t: S.t, time: clock(S.t), text }), job = id => S.jobs.find(j => j.id === id), ok = S.ok = id => job(id).done >= 1, hasArms = () => ok('armL') && ok('armR') && ok('hands');
  // half of it was finished years ago. Which half depends on what they enjoyed doing
  for (const j of S.jobs) { j.done = clamp(rnd(-.25, .34), 0, 1); if (j.lift) j.done = 0; if (j.needs) j.done = 0; } S.order = ['core', 'legL', 'legR', 'armL', 'armR', 'head', 'voice', 'hands', 'lamps', 'paint'];
  const chief = { id: 0, name: names.pop(), who: 'who drew the first plan of it on a tablecloth', chief: true }, pilot = { id: 1, name: names.pop(), who: 'who drives the number nine tram, and is the only one who has read the manual', pilot: true };
  S.people = [chief, pilot, ...TRADES.map((who, i) => ({ id: i + 2, name: names.pop(), who }))]; S.chief = chief; S.pilot = pilot;
  for (const p of S.people) Object.assign(p, { l: 0, x: rnd(446, 556), dir: -1, step: 0, moving: false, job: null, slot: 0, tired: rnd(0, .18), speed: rnd(.85, 1.2), coat: floor(R() * 8), act: 'home', until: 0, target: null, late: rnd(0, 16) });

  // ---------- getting about on foot and by lift
  function go(p, l, x) {
    const v = 26 * M * 1.6; p.moving = true; if (p.l === l && (l === 0 || (p.x < MID) === (x < MID))) { const d = x - p.x; p.dir = sign(d) || p.dir; p.step += v; if (abs(d) <= v) { p.x = x; p.moving = false; return true; } p.x += sign(d) * v; return false; }
    const side = p.l > 0 ? p.x > MID ? 1 : 0 : x > MID ? 1 : 0, lx = LIFT[side], d = lx - p.x; if (abs(d) > .5) { p.dir = sign(d); p.step += v; p.x = abs(d) <= v ? lx : p.x + sign(d) * v; return false; }
    const to = p.l > 0 && l > 0 && side !== (x > MID ? 1 : 0) ? 0 : l, s = .42 * M; p.l = abs(to - p.l) <= s ? to : p.l + sign(to - p.l) * s; return false;
  }
  const spot = (j, k) => { const [l, s] = j.at[k]; return [l, EDGE[s] + (s ? 1 : -1) * (k * 7 + (l === 0 ? 14 : 2))]; };
  const open = j => j.done < 1 && (!j.needs || j.needs.every(ok));
  function choose(p) {
    const wanted = S.order.map(job).filter(j => open(j) && j.hands < j.room); if (!wanted.length) return null; const first = wanted[0]; if (S.first && first.id === S.first) return first; return wanted.find((j, i) => i < 4 && j.good === p.who) || first;
  }
  function quit(p) { if (p.job) { p.job.hands--; p.job = null; } }
  function worker(p) {
    if (p.act === 'home') { if (S.started && S.t > S.started + p.late) p.act = 'idle'; return; }
    if (p.act === 'noodles') { if (go(p, 0, p.target)) { p.dir = p.x < CART ? 1 : -1; if (!p.until) { p.until = S.t + 13; S.stats.bowls++; } if (S.t > p.until) { p.tired = max(0, p.tired - .45); p.until = 0; p.act = 'idle'; } } return; }
    if (p.act === 'nap') { if (go(p, 0, p.target)) { if (!p.until) p.until = S.t + 42; p.tired = max(0, p.tired - M / 60); if (S.t > p.until) { p.until = 0; p.act = 'idle'; } } return; }
    if (p.act === 'watch') { go(p, 0, p.target); return; }
    p.tired += M / 330; if (p.tired > 1) { quit(p); p.act = 'nap'; p.target = BUNKS - 14 + (p.id % 4) * 12; p.until = 0; S.stats.naps++; return; }
    if (p.job && p.job.done >= 1) quit(p); if (!p.job) { const j = choose(p); if (!j) { if (S.t > S.started + 30) go(p, 0, 372 + p.id * 7); return; } p.job = j; const used = S.people.filter(q => q !== p && q.job === j).map(q => q.slot); p.slot = [0, 1, 2].find(k => !used.includes(k) && j.at[k]) ?? 0; j.hands++; }
    const j = p.job, [l, x] = spot(j, p.slot); if (!go(p, l, x)) return; p.dir = x < MID ? 1 : -1; p.working = S.t;
    if (j.lifted < 1) { if (!S.crane.load) S.crane.load = j; return; }
    j.done += p.speed * (j.good === p.who ? 1.35 : 1) * (1 - .45 * p.tired) * M / j.work; if (R() < .10 * M * 8) S.sparks.push([p.id, S.t]);
    if (j.done >= 1) finish(j, p);
  }
  const DONE = { core: p => `${p.name} opened the last valve, and the boiler caught. After eleven years there is steam.`, legL: p => `The left leg is on, and ${p.name} jumped on the foot to check.`, legR: () => 'The right leg is on. It is a match for the left one, more or less.', armL: () => 'The left arm is on.', armR: () => 'The right arm is on. It is the first time it has looked like somebody.', hands: p => `The hands work. The first thing it picked up was ${p.name}’s hat.`, head: () => 'The head is on. Everybody stopped for a moment.', lamps: () => 'The lamps are in. It has eyes.', voice: () => 'The foghorn is in. They tried it once, and somebody’s ladder fell down.', paint: p => `The paint is finished: white, blue, red, and yellow for the crest. ${p.name} says that is why it is called Marigold.` };
  function finish(j, p) { j.done = 1; S.events.push('done'); j.fault = j.fault ? false : R() < .08 + .42 * max(0, p.tired - .3); if (!j.reworked) say(DONE[j.id](p)); else { S.stats.fixed++; say(`${cap(j.long)} again, and right this time.`); } for (const q of S.people) if (q.job === j) quit(q); if (S.first === j.id) S.first = null; }
  function crane() {
    const c = S.crane, j = c.load, tx = j ? STAND[j.id][0] : 330; if (!j) { c.x += clamp(330 - c.x, -14 * M, 14 * M); c.y += clamp(60 - c.y, -14 * M, 14 * M); c.k = 0; return; }
    const to = j.id === 'head' ? [MID, 56] : [MID + 46, 88], path = [[tx, 60], [tx, STAND[j.id][1] - (j.id === 'head' ? 32 : 84)], [tx, 40], [to[0], 40], to], v = 16 * M, [ax, ay] = path[c.k], dx = ax - c.x, dy = ay - c.y, d = Math.hypot(dx, dy); if (c.k === 0 && !c.told) { c.told = true; S.events.push('crane'); }
    if (d <= v) { c.x = ax; c.y = ay; c.k++; if (c.k === 2) c.held = true; if (c.k >= path.length) { j.lifted = 1; j.done = max(j.done, .02); c.load = null; c.held = c.told = false; c.k = 0; S.events.push('clang'); say(j.id === 'head' ? 'The crane set the head down on the neck, and nobody breathed until it stopped turning.' : 'The crane brought the right arm across, with somebody riding on the elbow.'); } } else { c.x += dx / d * v; c.y += dy / d * v; }
  }

  // ---------- what the chief sees to
  function noodles(who) { if (S.t - S.noodlesAt < 60 || S.launched || !S.started) return false; S.noodlesAt = S.t; S.events.push('bell'); say(who); let k = 0; for (const p of S.people) if (p.act !== 'nap' && p.act !== 'home' && !p.pilot) { quit(p); p.act = 'noodles'; p.target = CART - 34 + (k++) * 9; p.until = 0; } return true; }
  function test(who) {
    if (S.launched || !S.started || S.t - S.tested < 12 && S.tested) return false; S.tested = S.t; S.events.push('test'); S.shake = .5; const bad = S.jobs.filter(j => j.fault && j.done >= 1); if (!ok('core')) { say(`${who} There is no steam up yet, so nothing happened, slowly.`); return true; }
    if (!bad.length) { say(`${who} Everything that is finished does what it should.`); return true; } for (const j of bad) { j.done = .74; j.known = j.reworked = true; j.fault = true; S.stats.faults++; } say(`${who} ${bad.length === 1 ? `Something is wrong with ${bad[0].long}` : `Something is wrong with ${list(bad.map(j => j.long))}`}. Better to find out in here.`); return true;
  }
  S.canLaunch = () => !S.launched && S.started > 0 && NEED.every(ok);
  function launch(who) { if (!S.canLaunch()) return false; S.launched = S.t; S.events.push('launch'); for (const p of S.people) { quit(p); p.until = 0; if (!p.pilot) { p.act = 'watch'; p.target = 386 + p.id * 13; } } S.crane.load = null; const missing = S.jobs.filter(j => j.done < 1); for (const j of S.jobs) if (j.known) j.fault = true; say(`${who} ${pilot.name} climbed in through the chest with the manual and a flask. ${missing.length ? `It is going without ${missing.length > 3 ? `${num(missing.length)} things it ought to have` : list(missing.map(j => j.long))}.` : 'Nothing is missing.'}`); return true; }

  // ---------- the robot, once it has legs under it
  const bot = S.bot = { x: MID, dir: -1, walked: 0, going: 0, reach: 0, wave: 0, bow: 0, carry: null, in: 'hangar', doing: '', glow: 0 }, pose = { reach: 0, wave: 0, bow: 0 };
  function* wait(m) { const end = S.t + m; do yield; while (S.t < end); }
  function* walk(x, v = 9) { let foot = floor(bot.walked / 36); while (abs(bot.x - x) > 1.5) { bot.dir = sign(x - bot.x); bot.going = v; bot.x += bot.dir * min(v * M, abs(x - bot.x)); bot.walked += v * M; const f = floor(bot.walked / 36); if (f !== foot) { foot = f; S.events.push(S.city.K.awake ? 'tread' : 'tiptoe'); S.shake = S.city.K.awake ? .6 : .2; } yield; } bot.going = 0; yield; }
  const K = city.K, here = () => K.mood !== 'gone' && !city.gone;
  function* outside() {
    bot.doing = 'getting up steam'; yield* wait(7); S.steam = 1; S.events.push('whistle'); say(`The eyes ${ok('lamps') ? 'lit' : 'would have lit'}, the funnels coughed, and ${NAME} took a step. ${chief.name} had to sit down.`); bot.doing = 'walking out'; yield* walk(24, 11);
    S.out = S.t; bot.in = 'city'; bot.x = 604; bot.dir = -1; bot.doing = 'coming down the hill'; const bad = S.jobs.filter(j => j.fault && j.done >= 1 || j.known && j.done < 1); say(`${NAME} is out on the Parade.${bad.length ? ' ' + QUIRK[bad[0].id] : ''}`);
    if (!here()) { yield* walk(300); say(`There is nobody left to meet. ${NAME} went down to the quay anyway, and looked out to sea.`); }
    else if (K.awake && !K.leaving) yield* meet();
    while (here() && K.awake && !K.leaving && S.t < 930) { const x = clamp(K.x + 108, 200, 548); if (abs(x - bot.x) > 24) yield* walk(x, 8); bot.doing = 'keeping it company'; bot.dir = sign(K.x - bot.x) || -1; yield* wait(4); }
    if (here() && !K.awake) yield* tiptoe(); yield* goodbye();
  }
  // they stand and look at each other
  function* facing(m) { const end = S.t + m; do { if (!K.going && K.awake) K.dir = sign(bot.x - K.x) || 1; yield; } while (S.t < end); }
  function* meet() {
    bot.doing = 'going to meet it'; yield* walk(clamp(K.x + 108, 200, 548)); bot.dir = -1; pose.wave = ok('armL') ? 1 : 0; city.setHold(true); say(`${NAME} stopped in front of it${city.tanks.length ? ', with its back to the guns, and the guns stopped' : ''}. It looked at ${NAME} for a long time. Nothing else here has been the right size.`); yield* facing(6); pose.wave = 0;
    if (ok('lamps') && !city.lights) { city.setLights(true); say(`${NAME} turned its lamps on the road, so that they could both see their feet.`); yield* wait(4); }
    if (ok('voice')) for (let k = 0; k < 3 && here() && K.awake && !K.leaving; k++) { S.fogAt = S.t; S.events.push('fog'); city.horn(); if (k === 0) say(`${NAME} sounded its foghorn, quite gently.`); yield* wait(16); yield* facing(8); }
  }
  function* tiptoe() {
    bot.doing = 'walking on tiptoe'; say(`It is asleep. ${pilot.name} took ${NAME}’s shoes off, so to speak, and went the rest of the way on tiptoe.`);
    if (hasArms()) { yield* walk(clamp(K.x + 84, 200, 536), 6); if (!K.awake) { bot.doing = 'putting a blanket over it'; bot.carry = 'tarp'; pose.reach = 1; yield* wait(5); while (S.tarp < 1 && !K.awake) { S.tarp = min(1, S.tarp + M / 11); yield; } bot.carry = null; pose.reach = 0; if (S.tarp >= 1) say(`They had brought the big tarpaulin off a ship. ${NAME} put it over ${K.named || 'it'}, and tucked it in at the shoulder.`); yield* wait(4); } }
    else if (!K.awake) { yield* walk(clamp(K.x + 110, 200, 548), 6); say(`Without ${ok('hands') ? 'both arms' : 'hands'} there is not much ${NAME} can do but stand there. It turned out that standing there was some use.`); }
    let told = 0; while (!K.awake && S.t < city.wakeAt - 14) {
      const flat = city.lots.filter(l => l.down && l.kind !== 'sub').sort((a, b) => abs(a.x - bot.x) - abs(b.x - bot.x))[0], top = city.towers.find(b => b.cut && !b.back); if (!hasArms() || !flat && !top) { bot.doing = 'keeping watch'; if (!told++) say(hasArms() ? `There is nothing left lying about. ${NAME} is standing at the end of the street with its lamps down.` : `${NAME} is keeping watch.`); yield* wait(12); continue; }
      if (flat) { yield* walk(clamp(flat.x + 30, 186, 556), 7); bot.dir = -1; bot.doing = 'putting a house back up'; pose.bow = 1; pose.reach = .6; const end = S.t + 15; while (S.t < end && !K.awake) yield; pose.bow = pose.reach = 0; if (S.t >= end) { flat.down = 0; flat.mended = S.t; S.mended++; S.events.push('clang'); if (S.mended === 1) say(`${NAME} picked a roof up off the road, looked at it from both sides, and put the walls back under it.`); else if (flat.kind === 'cafe') say('The café is standing again. The cups on the end shelf never moved.'); else if (S.mended === 4) say(`${cap(num(S.mended))} houses back up. ${NAME} is getting quicker, and the corners are getting straighter.`); } yield; }
      else { yield* walk(clamp(top.x + 34, 186, 556), 7); bot.dir = -1; bot.doing = 'putting the top back on a tower'; pose.reach = 1; const end = S.t + 26; while (S.t < end && !K.awake) yield; pose.reach = 0; if (S.t >= end) { top.back = S.t; top.cut = 0; top.h = top.full; S.events.push('clang'); S.towersBack = (S.towersBack || 0) + 1; if (S.towersBack === 1) say(`${NAME} set the top of a tower back where it came from. It is about a foot out, and nobody is going to mention it.`); } yield; }
    }
  }
  function* goodbye() {
    pose.reach = pose.bow = 0; bot.carry = null; bot.doing = 'waiting for it to wake'; while (here() && !K.awake) yield; if (here() && K.awake) { bot.doing = 'saying good morning'; yield* walk(clamp(K.x + 112, 210, 548), 8); bot.dir = -1; say(`${cap(K.named || 'it')} woke up and found ${NAME} there${S.tarp >= 1 ? ', and a tarpaulin' : ''}. They looked at each other. Neither of them had been told what to do next.`); yield* facing(5); if (ok('armL')) { pose.wave = 1; } if (ok('voice')) { S.fogAt = S.t; S.events.push('fog'); } yield* wait(6); S.tarp = 0; pose.wave = 0; while (here() && S.t < 940) { const x = clamp(K.x + 130, 236, 552); if (abs(x - bot.x) > 12) yield* walk(x, 9); else yield* wait(2); } }
    yield* walk(236, 9); bot.dir = -1; pose.wave = ok('armL') ? 1 : 0; bot.doing = 'waving'; if (!here()) say(`${NAME} stood on the quay and ${ok('armL') ? 'waved' : 'nodded'} until there was nothing left to ${ok('armL') ? 'wave' : 'nod'} at.`); yield* wait(14); pose.wave = 0; bot.doing = 'being climbed on by children'; for (;;) yield;
  }

  // ---------- the telephone. It is the only thing in here that knows what is going on outside
  const calls = [
    [() => city.called, () => { S.started = S.t; S.phone = S.t; S.events.push('phone'); say(`The telephone. Something has stood up in the harbour, and the Mayor would like to know whether ${NAME} works.`); say(`${chief.name} said yes, and then put the telephone down and told the others.`); }],
    [() => city.stats.crushed > 2, () => say('The telephone again. It is walking about in the dark, treading on things.')],
    [() => city.stats.shots > 4, () => say('You can hear the guns from here. A spanner walked off the bench by itself.')],
    [() => city.stats.beams > 0, () => { S.shake = .8; S.events.push('boom'); say('The whole hangar went blue through the cracks. Everybody worked faster and nobody said anything.'); }],
    [() => !K.awake && S.t > K.slept + 8, () => { S.phone = S.t; S.events.push('phone'); say(`The telephone: it has gone to sleep.${S.launched ? '' : ` There was a long discussion about whether to stop. ${chief.name} said that it would still need finding a blanket.`}`); }],
    [() => K.named, () => { if (!S.launched) say(`The children are calling it ${K.named}, apparently.`); }],
  ];
  let dish = 0;
  function run() {
    while (calls.length && calls[0][0]()) calls.shift()[1]();
    if (!S.started) return; if (!S.launched) {
      if (dish === 0 && S.t > 238) { dish = 1; noodles('The noodle cart came round from the ferry steps, since nobody was at the ferry.'); } if (dish === 1 && S.t > 500) { dish = 2; noodles('Noodles again. It is that or fall off something.'); }
      const all = S.jobs.every(j => j.done >= 1); if (all && S.t - S.tested > 25) { if (S.checked) launch(`${chief.name} said that it was not going to get any more ready.`); else { const before = S.stats.faults; test(`${chief.name} pulled the big lever, to see.`); if (S.stats.faults === before) S.checked = true; } }
      if (!S.launched && S.t > 690 && S.canLaunch()) launch(`Half past three. ${chief.name} said it was now or not at all.`); if (!S.launched && !S.late && S.t > 800) { S.late = true; say(`It will not be ready. ${chief.name} has sent everybody to go and look at it from the hill, while it is still there.`); }
    }
  }
  // ---------- what you can do
  S.setFirst = id => { const j = job(id); if (!j || j.done >= 1 || S.launched) return false; S.first = S.first === id ? null : id; if (S.first) { S.order = [...(j.needs || []).filter(q => !ok(q)), id, ...S.order.filter(q => q !== id && !(j.needs || []).includes(q)), ...(j.needs || []).filter(ok)]; if (j.needs && !j.needs.every(ok)) S.first = j.needs.find(q => !ok(q)); let moved = 0; const t = job(S.first); for (const p of S.people) if (p.job && p.job !== t && moved < t.room - t.hands) { quit(p); moved++; } } return true; };
  S.noodles = () => noodles('You rang the bell for noodles.'); S.test = () => test('You pulled the big lever.'); S.launch = () => launch('You gave the word.');
  S.ready = () => S.jobs.reduce((s, j) => s + min(1, j.done) * j.work, 0) / S.jobs.reduce((s, j) => s + j.work, 0);

  say(`Dusk at the Averil shipyard, Hangar Nine. The Gundam in here is called ${NAME}. It is ${floor(S.ready() * 100)} per cent finished, and has been for some time.`); say(`${chief.name}, ${chief.who}, is locking up.`);
  const life = outside();
  S.tick = function () {
    if (S.done) return; S.t = min(NIGHT, S.t + M); city.tick(); S.cityEvents = city.events.slice(); city.events.length = 0; S.cloud = city.cloud; S.falling = city.falling; S.shake = max(0, S.shake - M * .9);
    run(); for (const p of S.people) { p.moving = false; if (p.pilot) { if (S.started && !S.launched) go(p, 0, 396 + 10 * Math.sin(S.t / 23)); else if (S.launched && !p.aboard && (S.t - S.launched > 6 || go(p, 3, 336))) p.aboard = true; } else if (p.chief) { if (p.act !== 'noodles' && p.act !== 'watch') { if (S.started) go(p, 0, 372 + 26 * Math.sin(S.t / 37)); } else worker(p); } else if (S.launched) { if (p.l > 0 || p.act !== 'watch') { p.act = 'watch'; } go(p, 0, p.target); } else worker(p); }
    crane(); if (S.launched) life.next(); S.door = clamp(S.door + (S.launched || S.started && S.door < .34 ? M / 9 : 0), 0, S.launched ? 1 : .34); for (const k in pose) bot[k] += clamp(pose[k] - bot[k], -.5 * M, .5 * M); if (S.sparks.length > 40) S.sparks.splice(0, S.sparks.length - 40); S.steam = max(ok('core') ? .35 : 0, S.steam - M / 30);
    if (S.newYear && !S.midnight && S.t >= 480) { S.midnight = true; say('Midnight. Somebody blew the works whistle for the new year, and then everybody went on.'); }
    if (S.t >= NIGHT) { S.done = true; const n = city.lots.filter(l => l.mended).length, again = S.mended - n, m = S.towersBack || 0; say(S.launched ? `Morning. ${n + m ? `${NAME} put back ${[n && `${num(n)} house${n > 1 ? 's' : ''}`, m && `${num(m)} tower${m > 1 ? 's' : ''}`].filter(Boolean).join(' and ')}` : `${NAME} did not put anything back up`}${S.blanket ? ', and lent out one blanket' : ''}.${again > 0 ? ` ${again === 1 ? 'One house was' : `${cap(num(again))} houses were`} trodden on again on the way out, but it did look sorry.` : ''} It was built to fight, and has not been asked to.` : `Morning. ${NAME} is ${floor(S.ready() * 100)} per cent finished. ${chief.name} says there will be other nights.`); }
    if (S.tarp >= 1) S.blanket = true;
  };
  return S;
}
const api = { createMecha, JOBS, NEED, QUIRK, NAME, MID, LEVEL, LIFT, EDGE, CART, BUNKS, PHONE, STAND, clock, NIGHT, DT };
if (node) module.exports = api; else root.Mecha = api;
})(this);

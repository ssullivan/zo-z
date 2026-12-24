// One train, one night, sixteen hours, ten stations. Passengers know only what they have been told. No DOM.
(function (root) {
'use strict';
const node = typeof module !== 'undefined', { createNight, clock, NIGHT, DT } = node ? require('../lighthouse/sea.js') : root.Sea;
const M = 4 / 3 * DT, { min, max, abs, sqrt, floor, round, sign } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'], num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1);
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const mins = m => { m = round(m); return m === 1 ? 'a minute' : m < 60 ? `${num(m)} minutes` : m < 75 ? 'an hour' : m < 105 ? 'an hour and a half' : `${num(round(m / 60))} hours`; };
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Distances along the line are in pixels of the nearest scenery. Times are minutes after 16:00.
const STOPS = [
  { name: 'Kingsgate', at: 500, arr: 0, dep: 26 }, { name: 'Mill Lane', at: 3500, arr: 76, dep: 90 }, { name: 'Thornby', at: 7800, arr: 162, dep: 176 }, { name: 'Lamplight', at: 12500, arr: 254, dep: 276 },
  { name: 'Harbour Road', at: 16500, arr: 342, dep: 358 }, { name: 'Summit', at: 21500, arr: 452, dep: 466 }, { name: 'Cold Ash', at: 27600, arr: 566, dep: 590 }, { name: 'Fernhill', at: 33200, arr: 682, dep: 696 },
  { name: 'Long Water', at: 38900, arr: 790, dep: 804 }, { name: 'Eastmere', at: 45300, arr: 908, dep: 960 },
];
const PLACES = { viaduct: [9300, 10600], sea: [13400, 18300], climb: [17600, 21400], tunnel: [22000, 23200], moor: [23200, 29000], cutting: [24700, 25500], forest: [29500, 36900], lake: [37450, 41300] };
const grade = x => x > 17600 && x < 21400 ? 1 : x > 23200 && x < 27200 ? -.5 : x > 9300 && x < 12000 ? .25 : 0;
// The train, measured back from the front of the engine
const COACHES = [114, 230], BAYS = 4, LENGTH = 404, doorsOf = c => [COACHES[c] + 5, COACHES[c] + 107], VAN = 372;
const SEATS = []; COACHES.forEach((r0, c) => { for (let b = 0; b < BAYS; b++) for (const s of [0, 1]) SEATS.push({ i: SEATS.length, coach: c, bay: c * BAYS + b, side: s, r: r0 + 14 + b * 23 + (s ? 16 : 5) }); });

const NAMES = ['Ada', 'Tobias', 'Ines', 'Walter', 'Marguerite', 'Piotr', 'Hester', 'Josiah', 'Lena', 'Ambrose', 'Dilys', 'Fergus', 'Oriel', 'Bram', 'Cecily', 'Emrys', 'Greta', 'Ivor', 'Juno', 'Kit', 'Linnet', 'Magnus', 'Nora', 'Osric', 'Pilar', 'Quill', 'Rufus', 'Saskia', 'Theo', 'Una', 'Viktor', 'Wren', 'Yusuf', 'Zelda', 'Agnes', 'Basil', 'Clem', 'Dora', 'Edwin', 'Fay', 'Gus', 'Hollis', 'Isaac', 'Jess', 'Maud', 'Ned', 'Olive', 'Percy', 'Rosa', 'Silas', 'Tilda', 'Vera'];
const WHO = ['a nurse coming off shift', 'a clockmender', 'a schoolteacher', 'a cook', 'a soldier on leave', 'a carpenter', 'a student with a heavy trunk', 'a vet, called out', 'a piano tuner', 'a bookseller', 'an off-duty signaller', 'a botanist', 'a seamstress', 'a retired diver', 'a beekeeper', 'a sign painter', 'a baker', 'a midwife', 'a bell-founder', 'a map-maker', 'a glazier', 'a librarian', 'a ferry pilot', 'a weaver', 'a lock-keeper', 'an apple grower', 'a tailor', 'a chimney sweep', 'a judge, travelling quietly', 'a magician, off duty', 'a cheesemaker', 'a night watchman', 'a bus driver', 'a bookbinder', 'a choir singer', 'a projectionist', 'a gardener', 'a telephone operator', 'a cellist without a cello', 'a geologist', 'a printer', 'a saddler', 'a translator', 'a potter'];
const WHY = ['going home', 'visiting a sister', 'starting a new job in the morning', 'answering a letter', 'going back for good', 'taking a present to a friend', 'going to see a house', 'on the way to a wedding', 'meeting a new grandchild', 'returning a borrowed coat', 'going to say sorry', 'hoping for a day of doing nothing', 'going to look at some bees', 'off to see an old teacher', 'going where the ticket was cheapest', 'fetching a dog'];
const FOOD = ['a flask of tea', 'a pork pie', 'some mince pies', 'three oranges', 'a bag of hot chestnuts', 'bread and cheese', 'a fruit cake', 'a tin of toffees'], ITEMS = ['umbrella', 'hat', 'scarf', 'gloves', 'book', 'parcel', 'spectacles', 'walking stick'];
const COATS = [0xc23b3b, 0xe0a030, 0x3f8f7a, 0x5a6fb0, 0xb0508a, 0xd8d0c0, 0x7a9a3a, 0xd07040, 0x4a7fa0, 0x8a6bb0, 0xa8483a, 0x5f8f5a], HAIR = [0x2a2020, 0x5a3a24, 0xc89a50, 0xb8b4ac, 0x8a3a20, 0x3a2c3a], SKIN = [0xf0c49c, 0xd9a070, 0xb07850, 0x8a5a3c, 0xe8b890];

function createTrain(night) {
  const R = rng(night * 4099 + 71), rnd = (a, b) => a + R() * (b - a), pick = a => a[floor(R() * a.length)], shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sea = createNight(night), village = sea.village;
  const S = {
    night, sea, village, date: sea.date, christmas: sea.christmas, t: 0, done: false, log: [], events: [], people: [], lost: [],
    x: STOPS[0].at, v: 0, stop: 0, standing: true, open: false, arrived: 0, fire: .7, steam: .8, effort: 0, firing: 0, wheel: 0,
    hold: false, held: false, dim: false, whistled: -99, drift: 0, digging: null, deer: null, runner: null, music: null, green: 0, called: false,
    stats: { carried: 0, over: 0, woken: 0, left: 0, missed: 0, talks: 0 },
  };
  const say = text => S.log.push({ t: S.t, time: clock(S.t), text }), late = S.late = () => S.standing ? S.t - STOPS[S.stop].dep : S.t - STOPS[S.stop].arr;
  const names = shuffle(NAMES), who = shuffle(WHO), why = shuffle(WHY), foods = shuffle(FOOD), sleeper = () => rnd(.1, 1);
  const aboard = S.aboard = () => S.people.filter(p => p.state === 'seated' || p.state === 'aisle' || p.state === 'going'), next = S.next = () => STOPS[S.stop];
  const facing = S.facing = p => p.seat && p.seat.bay >= 0 ? S.people.find(q => q !== p && q.state === 'seated' && q.seat && q.seat.bay === p.seat.bay) : null;

  // ---------- who is travelling tonight
  function person(from, to, more = {}) {
    const p = Object.assign({ id: S.people.length, name: names.pop(), who: who.pop() || 'somebody with a good hat', why: pick(why), from, to, state: 'later', x: 0, r: 0, dir: 1, step: 0, moving: false, coat: pick(COATS), hair: pick(HAIR), skin: pick(SKIN), hat: R() < .5, bag: R() < .6,
      awake: true, tired: rnd(0, .55), depth: sleeper(), chat: rnd(.15, 1), knows: new Set(), food: R() < .4 ? foods.pop() : null, item: R() < .5 ? pick(ITEMS) : null, seat: null, talk: 0, nextTalk: 0, small: false, over: false }, more);
    p.home = to; S.people.push(p); return p;
  }
  [8, 4, 5, 4, 2, 2, 3, 3, 2].forEach((n, i) => { for (let k = 0; k < n; k++) person(i, min(9, i + 1 + floor(R() ** 1.4 * 6))); });
  { const i = pick([0, 2, 3]), p = person(i, i + pick([1, 2, 4]), { who: 'a parent', chat: .5 }), c = person(i, p.to, { small: true, who: `${p.name}'s child`, hat: true, bag: false, food: null, item: 'mitten', with: p, tired: .5, chat: .9 }); p.why = c.why = STOPS[p.to].name === 'Harbour Road' ? 'going to see the lighthouse' : 'going to stay with a grandparent'; p.knows.add(c.id); c.knows.add(p.id); p.child = c; }
  { const i = pick([0, 1, 2, 3]); person(i, min(9, i + 3 + floor(R() * 3)), { who: 'a fiddle player', fiddle: true, chat: .9, bag: true, tired: 0 }); }
  const runs = shuffle([1, 2, 4, 6, 7]).slice(0, 2).map(i => { const p = person(i, min(9, i + 1 + floor(R() * 3)), { late: true }); p.comes = STOPS[i].dep + rnd(-4, 4.5); return p; });
  const deerAt = R() < .65 ? rnd(30300, 32000) : null;

  // ---------- getting on and off
  const doors = () => [0, 1].flatMap(c => doorsOf(c)).map(r => S.x - r), nearest = (x, a) => a.reduce((b, d) => abs(d - x) < abs(b - x) ? d : b);
  function chooseSeat(p) {
    const taken = new Set(S.people.filter(q => q.seat && ['seated', 'aisle', 'toDoor'].includes(q.state) && q !== p).map(q => q.seat.i)), free = SEATS.filter(s => !taken.has(s.i)), other = s => SEATS[s.i ^ 1];
    if (!free.length) return { i: -1 - p.id, bay: -1, coach: 1, side: p.id & 1, r: VAN + (p.id % 3) * 7 };
    const mate = p.with || p.child; if (mate && mate.seat && mate.seat.i >= 0 && !taken.has(mate.seat.i ^ 1)) return SEATS[mate.seat.i ^ 1];
    const alone = free.filter(s => !taken.has(s.i ^ 1)), beside = free.filter(s => taken.has(s.i ^ 1) && !S.people.some(q => q.seat === other(s) && (q.child || q.with)));
    const pool = p.child || p.with ? alone : beside.length && (R() < .35 + p.chat * .6 || !alone.length) ? beside : alone; return pick(pool.length ? pool : free);
  }
  const go = (p, to, speed) => { const d = to - p.x, s = speed * DT; p.moving = true; p.dir = sign(d) || 1; p.step += s; if (abs(d) <= s) { p.x = to; p.moving = false; return true; } p.x += sign(d) * s; return false; };
  const slide = (p, to, speed) => { const d = to - p.r, s = speed * DT; p.moving = true; p.dir = -sign(d) || 1; p.step += s; if (abs(d) <= s) { p.r = to; p.moving = false; return true; } p.r += sign(d) * s; return false; };
  function fill(i) {                                          // people already waiting when the train comes in
    const at = STOPS[i].at; for (const p of S.people) if (p.from === i && p.state === 'later' && !p.late) { p.state = 'waiting'; const near = pick([0, 1].flatMap(doorsOf)); p.x = at - near + rnd(-26, 26); if (p.with) p.x = p.with.x + 7; p.dir = 1; }
    if (i === 4) {                                            // the lighthouse decides who comes up from the quay
      const b = sea.boats.filter(b => b.state === 'home')[0];
      if (b) { const p = person(4, pick([5, 6, 7]), { who: `skipper of the ${b.name}`, why: 'going home, with fish', food: 'a parcel of smoked fish', chat: .7, tired: .5 }); p.state = 'waiting'; p.x = at - 180; p.skipper = b.name; }
      else S.noBoats = true;
    }
  }
  function movePeople() {
    const here = STOPS[S.stop], quiet = () => !S.people.some(p => p.state === 'going');
    for (const p of S.people) {
      if (p.state === 'toDoor') { const d = nearest(p.x, doors()); if (go(p, d, p.late ? 46 : 24)) { p.state = 'aisle'; p.r = S.x - d; S.events.push('step'); } }
      else if (p.state === 'aisle') { if (slide(p, p.seat.r, 26)) { p.state = 'seated'; p.dir = p.seat.side ? 1 : -1; p.boarded = S.t; p.nextTalk = S.t + rnd(6, 26); } }
      else if (p.state === 'going') { const d = p.exit ??= [0, 1].flatMap(doorsOf).reduce((b, q) => abs(q - p.r) < abs(b - p.r) ? q : b); if (slide(p, d, 26)) { p.state = 'off'; p.x = S.x - d; p.seat = null; S.events.push('step'); alight(p); } }
      else if (p.state === 'off') { if (go(p, STOPS[p.offAt].at - 205, 21)) p.state = 'gone'; }
      else if (p.state === 'waiting' && S.open && quiet() && S.stop === p.from) { p.seat = chooseSeat(p); p.state = 'toDoor'; S.stats.carried++; }
      if (p.late && p.state === 'later' && S.t >= max(p.comes, S.arrived + 1) && (S.standing ? S.stop === p.from : S.stop === p.from + 1)) { p.state = 'running'; p.x = STOPS[p.from].at - 330; if (S.standing) S.runner = p; }
      if (p.state === 'running') {
        if (S.stop !== p.from || !S.standing) { if (!go(p, STOPS[p.from].at - 250, 46)) continue; p.state = 'left'; S.stats.missed++; S.runner = null; say(`${p.name}, ${p.who}, came through the gate at ${STOPS[p.from].name} in time to see the tail lamp.`); }
        else if (go(p, here.at - doorsOf(1)[1], 46)) { p.seat = chooseSeat(p); p.state = 'aisle'; p.r = S.x - p.x; S.stats.carried++; S.runner = null; S.caught = p; }
      }
      if (p.state === 'left' && p.moving) p.moving = false;
    }
  }
  function alight(p) {
    p.offAt = S.stop; const mate = S.people.find(q => q.state === 'seated' && q.awake && p.last === q.id && q.seat.bay === p.bay);
    if (p.changing) say(`${p.name} crossed the platform to the up train, to go back to ${STOPS[p.home].name}.`);
    if (p.item && R() < .3) { if (mate) say(`${p.name} left a ${p.item} on the seat. ${mate.name} ran to the door with it.`.replace('a gloves', 'some gloves').replace('a spectacles', 'some spectacles')); else { S.lost.push(`${p.name}'s ${p.item}`); S.stats.left++; } p.item = null; }
  }

  // ---------- what goes on inside
  function wake(p) { p.awake = true; p.tired = .25; p.nextTalk = S.t + rnd(8, 20); }
  S.nudge = p => { if (p.awake || p.state !== 'seated') return false; wake(p); S.events.push('nudge'); if (p.to === S.stop && !S.standing && !p.over) { S.stats.woken++; say(`You woke ${p.name} in time for ${STOPS[p.to].name}.`); } return true; };
  function sit(p) {
    const q = facing(p), dim = S.dim ? 1.7 : 1, deep = S.t > 330 && S.t < 850;
    if (p.seat.i < 0) return;                                  // in the van the guard keeps them talking
    if (p.awake) {
      p.tired += M / (deep ? 170 : 520) * dim * (p.small ? 1.6 : 1);
      if (S.music && S.music.coach === p.seat.coach) p.tired = min(p.tired, .9);
      if (p.tired > 1 && S.t > p.talk && !(p.to === S.stop && S.called)) { p.awake = false; p.slept = S.t; p.rest = rnd(130, 260); }
      if (q && q.awake && p.id < q.id && S.t > p.nextTalk && S.t > q.nextTalk && S.t > p.talk) {
        p.nextTalk = q.nextTalk = S.t + rnd(18, 40);
        if (R() < (p.chat + q.chat) * .55) { const first = !p.knows.has(q.id) || !q.knows.has(p.id); p.talk = q.talk = S.t + rnd(6, 13); S.stats.talks++; p.last = q.id; q.last = p.id; p.knows.add(q.id); q.knows.add(p.id);
          for (const k of [p, q]) k.tired = max(0, k.tired - .12);
          const [a, b] = R() < .5 ? [p, q] : [q, p]; if (first) say(`${a.name} got talking to ${b.name}, ${b.who}, ${b.over ? 'carried past ' + STOPS[b.home].name : `bound for ${STOPS[b.to].name}, ${b.why}`}.`);
          const f = p.food ? p : q.food ? q : null; if (f) { say(`${f.name} shared ${f.food} with ${(f === p ? q : p).name}.`); f.food = null; } }
      }
    } else if (S.t - p.slept > p.rest) { wake(p); if (p.over && !p.told) found(p); }
  }
  function found(p) { p.told = true; if (S.stop <= 6) { p.to = 6; p.changing = true; say(`${p.name} woke, and ${STOPS[p.home].name} was gone. The guard says the up train waits at Cold Ash.`); } else { p.to = 9; say(`${p.name} woke, and ${STOPS[p.home].name} was gone. There is nothing back before morning.`); } }
  // Five minutes out. A sleeper is woken by a neighbour who knows, or, if they sleep lightly, by the guard's call.
  function call() {
    S.called = true; S.events.push('call'); const n = S.stop;
    for (const p of S.people) if (p.state === 'seated' && p.to === n && !p.awake) {
      const q = facing(p), mine = p.with && p.with.awake ? p.with : p.child && p.child.awake ? p.child : null, k = mine || (q && q.awake && q.knows.has(p.id) ? q : null);
      if (k) { wake(p); S.stats.woken++; say(`${k.name} woke ${p.name} for ${STOPS[n].name}.`); } else if (p.depth < .38 || n === 9) wake(p);
    }
  }
  function overshot(i) { for (const p of S.people) if (p.state === 'seated' && p.to === i && !p.awake) { p.over = true; S.stats.over++; const q = facing(p); say(`${p.name} slept on past ${STOPS[i].name}. ${!q ? 'There was nobody opposite to say so' : !q.awake ? `So did ${q.name}, opposite` : `${q.name}, opposite, had never asked where ${p.name} was going`}.`.replace(/So did (\w+), opposite/, '$1, opposite, was asleep too')); p.rest = min(p.rest, S.t - p.slept + rnd(12, 40)); } }
  // Somebody with a ticket who is not here yet
  S.expected = () => S.standing && S.stop < 9 ? S.people.find(p => p.late && p.from === S.stop && p.state === 'later') : null;
  S.whistle = by => {
    if (S.t - S.whistled < 3) return; S.whistled = S.t; S.events.push('whistle'); if (S.deer && !S.deer.gone && S.deer.x - S.x < 420) { S.deer.gone = S.t; say(`${by === 'You' ? 'Your whistle' : "The driver's whistle"} sent two deer off the line.`); }
    if (by === 'You') { const up = aboard().filter(p => p.state === 'seated' && !p.awake && p.depth < .5); up.forEach(wake); if (up.length) say(`The whistle woke ${list(up.map(p => p.name))}.`); }
  };

  // ---------- the engine
  function drive() {
    const to = STOPS[S.stop], left = to.at - S.x, time = (to.arr - S.t) * .75;
    const want = clamp(left / max(1, time - 3) * 1.06, 58, 122), brake = sqrt(max(0, 2 * 9 * (left - .4)));
    let target = min(want, brake);
    if (S.deer && !S.deer.gone && S.deer.x - S.x < 330) S.whistle('The driver');
    const depth = S.x > PLACES.cutting[0] && S.x < PLACES.cutting[1] ? S.drift : S.x > PLACES.moor[0] && S.x < PLACES.moor[1] ? S.drift * .25 : 0;
    if (S.digging) return dig(depth);
    const drag = .9 + S.v * .010 + grade(S.x) * 4.2 + depth * 3.4 * (S.v > 5 ? 1 : 0), pull = 12.5 * S.steam;
    let a = target > S.v ? min(pull - drag, (target - S.v) * 1.5) : max(-14, (target - S.v) * 3);
    S.effort = clamp((a + drag) / 12.5, 0, 1); S.v = max(left > .5 ? 2.5 : 0, S.v + a * DT); S.x = min(to.at, S.x + S.v * DT); S.wheel += S.v * DT;
    if (S.drift > 1 && !S.dug && S.x > PLACES.cutting[0] + 260) { S.digging = { from: S.t, need: (S.drift - .72) * 75, done: 0 }; S.v = 0; S.events.push('stuck'); say('The train ran into a drift in the cutting, and stopped.'); }
    if (left < .5 || S.x >= to.at) arrive();
  }
  function dig() {
    const d = S.digging, hands = S.people.filter(p => p.state === 'seated' && p.awake && !p.small); if (!d.crew && S.t - d.from > 3) { d.crew = hands.length + 2; d.who = hands; say(`${hands.length ? `${cap(num(hands.length))} passenger${hands.length > 1 ? 's' : ''} climbed down with shovels to help the crew` : 'Everyone aboard was asleep. The driver and fireman dug alone'}.`); }
    if (d.crew) d.done += d.crew * M * .22; S.v = 0; S.effort = 0; if (d.done >= d.need) { S.digging = null; S.dug = true; for (const p of d.who) p.tired = min(p.tired, .5); say(`They were through after ${mins(S.t - d.from)}.`); S.whistle('The driver'); }
  }
  function boiler() {
    S.fire = max(0, S.fire - .016 * DT * (1 + S.effort)); if (S.firing > 0) { S.firing -= DT; S.fire = min(1, S.fire + .16 * DT); } else if (S.fire < .52 && !(S.standing && S.stop === 9)) S.firing = 2.6;
    S.steam = clamp(S.steam + (.07 * S.fire - .052 * S.effort - .012) * DT, .3, 1);
  }
  function arrive() {
    const i = S.stop, st = STOPS[i]; S.x = st.at; S.v = 0; S.standing = true; S.open = true; S.arrived = S.t; S.called = false; S.green = 0; S.events.push('arrive'); fill(i); const l = S.t - st.arr, off = [];
    for (const p of S.people) if (p.state === 'seated' && p.to === i && p.awake) { p.state = 'going'; p.bay = p.seat.bay; off.push(p); }
    const on = S.people.filter(p => p.state === 'waiting' && p.from === i).length;
    say(`${st.name}${l > 2.5 ? `, ${mins(l)} late` : l > -2 ? ', on time' : ''}. ${off.length ? cap(num(off.length)) : 'Nobody'} off${i === 9 ? '' : `, ${on ? num(on) : 'nobody'} on`}.${S.noBoats && i === 4 ? ' No boats were in yet, so nobody came up from the quay.' : ''}`);
    if (i === 9) { for (const p of S.people) if (p.state === 'seated') { wake(p); p.state = 'going'; } S.finished = S.t; const s = S.stats; const far = S.people.filter(p => p.over && p.state === 'going'); if (far.length) say(`${list(far.map(p => p.name))}, far from where ${far.length > 1 ? 'they' : 'they'} meant to be, went to look for breakfast${far.length > 1 ? ' together' : ''}.`); say(`${cap(num(s.carried))} people carried. ${s.over ? `${cap(num(s.over))} slept past ${s.over > 1 ? 'their stops' : 'the stop'}` : 'Nobody slept past their stop'}, ${s.woken ? `${num(s.woken)} ${s.woken > 1 ? 'were' : 'was'} woken in time` : 'and nobody needed waking'}.${S.lost.length ? ` In lost property: ${list(S.lost)}.` : ''}`); }
  }
  function stand() {
    const st = STOPS[S.stop]; if (S.stop === 9) return; const busy = S.people.some(p => ['toDoor', 'aisle', 'going'].includes(p.state) || (p.state === 'waiting' && p.from === S.stop));
    if (S.t < max(st.dep, S.stop ? S.arrived + 7 : 0) || busy) return;
    // anyone riding in the van for want of a seat gets the first one free
    const v = S.people.find(p => p.state === 'seated' && p.seat.i < 0); if (v && SEATS.some(s => !S.people.some(q => q.seat && q.seat.i === s.i))) { v.seat = chooseSeat(v); if (v.seat.i >= 0) { v.state = 'aisle'; return; } }
    const p = S.runner; if (p && !S.held && S.t - st.dep < 6) { S.held = true; if (!S.hold) say(`The guard saw ${p.name}, ${p.who}, running, and held the train.`); }
    if (p && S.held) return; if (S.hold) { S.heldBy ??= S.t; return; }
    if (S.caught) say(`${S.caught.name} caught it with nothing to spare.`); else if (S.heldBy && S.t - S.heldBy > 2) say(`The train was held ${mins(S.t - S.heldBy)}.`);
    S.caught = null; S.heldBy = undefined; S.held = false; S.open = false; S.standing = false; S.green = S.t; S.events.push('away'); const was = S.stop; S.stop++; overshot(was); if (was === 5) S.deer = deerAt ? { x: deerAt, gone: 0 } : null; if (was === 6 && deerAt) S.deer = { x: deerAt, gone: 0 };
    if (S.lost.length > (S.foundAt || 0)) { say(`The guard found ${list(S.lost.slice(S.foundAt || 0))} on a seat.`); S.foundAt = S.lost.length; }
  }
  function fiddle() {
    const p = S.people.find(p => p.fiddle); if (!p || p.state !== 'seated') { S.music = null; return; }
    if (!S.music && !p.played && p.awake && !S.standing && S.t > 190 && S.t < 420) { const ears = S.people.filter(q => q !== p && q.state === 'seated' && q.awake && q.seat.coach === p.seat.coach); if (ears.length >= 3) { p.played = true; S.music = { coach: p.seat.coach, until: S.t + 26, who: p }; say(`${p.name} took out a fiddle, and ${num(ears.length)} people stopped what they were doing.`); } }
    if (S.music && S.t > S.music.until) S.music = null;
  }

  fill(0); S.open = true; say(`Kingsgate. The night train for Eastmere stands at the platform, ${num(S.people.filter(p => p.state === 'waiting').length)} people waiting.`);
  S.tick = function () {
    if (S.done) return; S.t = min(NIGHT, S.t + M); sea.tick(); S.seaEvents = sea.events.slice(); sea.events.length = 0;
    S.cloud = village.cloud; S.falling = village.falling; S.drift += S.falling * M / 290; if (S.x > PLACES.cutting[1]) S.drift = min(S.drift, 1);
    if (!S.lampsSet && S.t > 380) { S.lampsSet = true; if (!S.dim) { S.dim = true; say('The guard turned the lamps down in the coaches.'); } } if (S.t > 880 && S.dim && !S.raised) { S.raised = true; S.dim = false; }
    boiler(); if (S.standing) stand(); else { drive(); if (!S.standing && !S.called && !S.digging && STOPS[S.stop].at - S.x < 620) call(); }
    movePeople(); fiddle(); for (const p of S.people) if (p.state === 'seated' && !(S.digging && S.digging.who && S.digging.who.includes(p))) sit(p);
    if (S.t >= NIGHT) S.done = true;
  };
  return S;
}
const api = { createTrain, STOPS, PLACES, COACHES, SEATS, VAN, LENGTH, DT, NIGHT, clock, doorsOf };
if (node) module.exports = api; else root.Train = api;
})(this);

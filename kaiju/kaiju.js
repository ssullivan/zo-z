// One night, one very large visitor. It came ashore for a reason and knows only what it can see, hear and step on.
// The city does not know the reason either. No DOM.
(function (root) {
'use strict';
const node = typeof module !== 'undefined', { createNight, clock, NIGHT, DT } = node ? require('../lighthouse/sea.js') : root.Sea;
const M = 4 / 3 * DT, { min, max, abs, floor, round, sign, sin } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1);
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// The city, in pixels from the left. Sea, quay, the wheel, a canal, the park, the power station.
const W = 576, SHORE = 152, WHEEL = 206, CANAL = [338, 366], PARK = [440, 486], PLANT = [524, 572], SHELTERS = [252, 428], STRIDE = 41;
const CHILDREN = ['Ines', 'Tobias', 'Marguerite', 'Kofi', 'Wren', 'Emil', 'Saoirse', 'Yusuf', 'Pia', 'Ansel'];
const KINDS = [ // what it looks like, and what a child would call it
  { plates: 'leaf', skin: 0x3d5a52, belly: 0x8a9a72, glow: [.35, .85, 1], eye: [1, .75, .25], horns: 0, neck: 1, names: ['Mr Fern', 'Old Mossback'] },
  { plates: 'spike', skin: 0x4a4560, belly: 0x9a8a8e, glow: [.85, .45, 1], eye: [.6, 1, .7], horns: 2, neck: .92, names: ['Thistle', 'Aunt Prickle'] },
  { plates: 'fan', skin: 0x2f5a70, belly: 0xa8b09a, glow: [.35, 1, .65], eye: [1, .9, .5], horns: 0, neck: 1.12, names: ['The Duchess', 'Lady Haddock'] },
  { plates: 'shell', skin: 0x6a5640, belly: 0xb09a70, glow: [1, .62, .22], eye: [.7, .95, 1], horns: 1, neck: .95, names: ['Old Barnacle', 'Grandfather Rock'] },
];
const REASONS = {
  calf: 'It had lost its young one, which was under the canal bridge the whole time.',
  call: 'It had heard the foghorns, and thought there was another one like it.',
  warm: 'It was cold. The power station was the warmest thing on the coast.',
  lights: 'It had seen the lights from out at sea and wanted to know what they were.',
};

function createKaiju(night) {
  const R = rng(night * 7433 + 53), rnd = (a, b) => a + R() * (b - a), pick = a => a[floor(R() * a.length)];
  const sea = createNight(night), S = {
    night, sea, village: sea.village, date: sea.date, christmas: sea.christmas, newYear: sea.newYear, t: 0, done: false, log: [], events: [], cloud: 0, falling: 0, fog: 0, shake: 0,
    lights: true, siren: false, hold: true, wheel: true, spin: 0, manual: {}, hornAt: -99, heardHorn: -99, noisy: -99, power: 1, cutUntil: 0,
    lots: [], towers: [], people: [], tanks: [], fires: [], shells: [], rubble: [], calf: null, bridge: 0, beam: null, called: false, stood: false,
    stats: { crushed: 0, towers: 0, shots: 0, beams: 0, spared: 0, hurt: 0, answers: 0, visitors: 0 },
  };
  const say = text => S.log.push({ t: S.t, time: clock(S.t), text }), look = S.look = pick(KINDS);
  const reason = S.reason = S.christmas ? 'calf' : S.newYear ? 'lights' : pick(Object.keys(REASONS)), child = S.child = { name: pick(CHILDREN), age: 6 + floor(R() * 4) };

  // ---------- the city
  for (const [from, to] of [[160, 336], [370, 438], [488, 524]]) for (let x = from; x < to - 11;) { const w = min(to - x, 14 + floor(R() * 11)); S.lots.push({ i: S.lots.length, x: x + w / 2, w: w - 1, h: 13 + floor(R() * 15), kind: 'house', hue: R(), seed: floor(R() * 1e6), down: 0, inside: 0 }); x += w; }
  const near = (x, k) => { const l = S.lots.filter(l => l.kind === 'house').sort((a, b) => abs(a.x - x) - abs(b.x - x))[0]; l.kind = k; return l; };
  near(166, 'fish'); near(300, 'chapel').h = 22; const sub = S.sub = near(385, 'sub'); sub.h = 11; near(262, 'cafe'); const kid = near(326, 'home'); S.kidLot = kid;
  for (let x = 232, i = 0; x < 520; i++) { const w = 20 + floor(R() * 17); if (x + w > 520) break; S.towers.push({ i, x: x + w / 2, w, h: 52 + floor(R() * 62), full: 0, seed: floor(R() * 1e6), hue: R(), cut: 0, empty: false }); x += w + 3 + floor(R() * 9); }
  for (const b of S.towers) b.full = b.h;
  for (const l of S.lots) if (l.kind !== 'sub') for (let k = l === kid ? 2 : 1 + floor(R() * 2); k > 0; k--) { S.people.push({ id: S.people.length, lot: l.i, x: l.x + rnd(-4, 4), at: 'home', wait: 0, v: rnd(20, 30), dir: 1, coat: floor(R() * 8), brave: R(), child: l === kid && k === 1, step: 0, lamp: false }); l.inside++; }

  const K = S.K = { x: -60, dir: 1, going: 0, mood: 'deep', anger: 0, tired: 0, content: false, walked: 0, wade: 1, glow: 0, jaw: 0, crouch: 0, lie: 0, neck: 0, roar: 0, awake: true, named: '', snow: 0, blink: 0 };
  if (reason === 'calf') S.calf = { x: 352, dir: 1, at: 'hidden', cry: -99, next: rnd(70, 90), out: 0, step: 0 };
  const it = () => K.named || 'It', want = { crouch: 0, lie: 0, neck: 0, jaw: 0, glow: 0 };
  const quiet = () => !S.siren && S.t - S.noisy > 6, lit = S.lit = x => S.power * (S.lights && !(S.t < S.cutUntil && abs(x - sub.x) < 110) ? 1 : 0);
  const thud = k => { S.shake = max(S.shake, k); S.events.push(k > .8 ? 'crash' : 'step'); };

  // ---------- what a foot does when it comes down
  function footfall(x) {
    if (x < SHORE + 12) { S.events.push('splash'); return; } thud(.55);
    const l = S.lots.find(l => !l.down && abs(l.x - x) < l.w / 2 + 2); if (!l) return;
    const angry = K.anger > .55, sees = lit(l.x) > .5; if (R() > (angry ? .85 : sees ? .05 : .5)) return;
    if (l.inside) { S.stats.spared++; K.held = S.t; for (const p of S.people) if (p.lot === l.i && p.at === 'home') { p.wait = 0; p.scared = true; } if (S.stats.spared === 1) say(`It stopped with one foot in the air over ${l.kind === 'chapel' ? 'the chapel' : 'a rooftop'}, saw somebody at the window, and put the foot down in the road.`); return; }
    crush(l, sees ? '' : 'dark');
  }
  function crush(l, why) {
    l.down = S.t || .01; l.mended = 0; S.stats.crushed++; S.stats.hurt += l.inside; thud(1); for (let i = 0; i < 16; i++) S.rubble.push({ x: l.x + rnd(-l.w / 2, l.w / 2), y: rnd(2, l.h), vx: rnd(-26, 26), vy: rnd(10, 60), t: 0 });
    if (l === sub) { S.cutUntil = S.t + 75; S.events.push('fuse'); say('It trod on the substation. Half the city went dark, and it hopped, which cost two more windows.'); return; }
    if (R() < .4) S.fires.push({ x: l.x, y: 4, size: .4, tower: null }); const n = S.stats.crushed;
    if (n === 1) say(why === 'dark' ? 'In the blackout it could not see its own feet. It trod on an empty house, and stood quite still afterwards.' : `It went through ${l.kind === 'cafe' ? 'the café' : l.kind === 'fish' ? 'the fish market' : 'an empty house'} without slowing down.`); else if (l.kind === 'fish') say('The fish market is flat. It ate what was in it.'); else if (l.kind === 'cafe') say('The café is gone. The cups on the end shelf are not even chipped.'); else if (n % 5 === 0) say(`${cap(num(n))} buildings down now. All of them empty.`);
  }
  // ---------- the visitor, as a list of things to do. Each yield is one tick.
  function* wait(m) { const end = S.t + m; while (S.t < end) yield; }
  function* walk(x, k = 1) { // stops short if something important happens
    want.crouch = 0; const since = S.t; K.mood = K.x < SHORE - 20 ? 'wading' : 'walking'; let foot = floor(K.walked / STRIDE);
    while (abs(x - K.x) > 2) { if (S.t - since > 5 && upset()) return false; K.dir = sign(x - K.x); const v = (K.x < SHORE ? 7.5 : 9.5) * k * (1 + .5 * K.anger); K.going = v; K.x += K.dir * v * M; K.walked += v * M; const f = floor(K.walked / STRIDE); if (f !== foot) { foot = f; footfall(K.x + K.dir * 24); } yield; }
    K.going = 0; return true;
  }
  const upset = () => K.anger > .72 || S.hornAt > K.answered && S.hornAt > S.t - 4 && K.anger < .6;
  function* stare(m, neck = 0) { K.mood = 'looking'; want.neck = neck; const end = S.t + m; while (S.t < end && !upset()) yield; want.neck = 0; }
  function* bellow(kind) { K.mood = kind; want.neck = -.5; yield* wait(1.6); want.jaw = 1; K.roar = S.t; S.events.push(kind === 'calling' ? 'call' : 'roar'); if (kind !== 'calling') S.shake = .7; yield* wait(3.2); want.jaw = 0; want.neck = 0; yield* wait(1); }
  function* rage() { // plates light from the tail up, and then it is too late
    K.going = 0; const g = S.tanks.filter(t => t.at === 'post' && !t.out).sort((a, b) => abs(a.x - K.x) - abs(b.x - K.x))[0], x = g ? g.x : clamp(K.x + K.dir * 150, 190, 560); K.dir = sign(x - K.x) || 1; yield* bellow('roaring');
    K.mood = 'charging'; want.glow = 1; want.crouch = .35; S.events.push('charge'); if (!S.stats.beams) say('The plates along its back lit up one at a time, from the tail. Everybody who was watching stopped talking.'); yield* wait(5.2);
    if (K.anger < .3) { want.glow = want.crouch = 0; say('Then the light in its back went out again. Something had calmed it.'); return; }
    want.jaw = 1; S.stats.beams++; S.events.push('beam'); const b = S.towers.filter(b => !b.cut && b.empty && b.full > 74 && (b.x - K.x) * K.dir > 24).sort((a, b) => abs(a.x - K.x) - abs(b.x - K.x))[0], high = !g && !b; S.beam = { from: S.t, x, y: high ? 190 : 6, high }; let hit = false;
    while (S.t - S.beam.from < 3.4) { const k = (S.t - S.beam.from) / 3.4; if (!high) { S.beam.y = k < .5 ? 6 : 6 + (k - .5) * 170; S.beam.x = x + K.dir * (k - .5) * 26; } S.shake = max(S.shake, .5); if (!hit && k > .35) { hit = true; if (g) { g.out = true; g.crew = 'running'; S.fires.push({ x: g.x, y: 2, size: .7, tower: null }); } if (b) { b.cut = S.t; b.falling = 0; S.stats.towers++; thud(1); S.fires.push({ x: b.x, y: 0, size: .9, tower: b.i }); } for (const l of S.lots) if (!l.down && !l.inside && abs(l.x - x) < 14) crush(l, ''); } yield; }
    S.beam = null; want.jaw = want.glow = want.crouch = 0; K.anger *= .45; K.tired += .16; const nth = S.stats.beams, last_ = S.tanks.length && S.tanks.every(t => t.out), what = high && nth > 1 ? 'Straight up again. The clouds have not had time to close.' : !high && !b && nth > 1 ? (g ? last_ ? 'And that was the last tank. The crew are sitting on the kerb, sharing a flask.' : ['Another tank gone. The crew were already running.', 'The light came down again. Another tank, and nobody in it.'][nth % 2] : 'It drew a line down the middle of the road, and stood looking at it.') : high ? 'It let go straight up. The clouds lit from inside, and there was a hole in them for a while.' : `${b ? `The top came off a tower on ${b.x < 338 ? 'Exchange Street' : 'the Parade'}` : 'The road is glass for the length of a tram'}${g ? `${b ? ', and' : '.'} ${b ? 'one tank is' : 'One tank is'} a puddle. The crew ${b ? 'had run' : 'ran'} when the light started` : ''}.`; say(what); yield* wait(4);
  }
  function* answer() {
    K.answered = S.hornAt; S.stats.answers++; K.anger = max(0, K.anger - .3); K.going = 0; K.dir = -1; const n = S.stats.answers; yield* stare(3, -.2); yield* bellow('calling');
    if (reason === 'call') { if (n === 1) say('It heard the harbour horn, turned round at once, and answered.'); else if (n === 2) say('The horn again. It answered in the same three notes, nearly.'); if (n >= 3 && !K.content) { K.content = true; say('Horn, and answer. Horn, and answer. It has stopped looking about. The harbour master has stopped shaking, and is trying it with a rest in the middle.'); } } else if (n === 1) say('The harbour horn went, and it stopped and answered it, very politely.');
    if (K.x > 215 && reason === 'call') yield* walk(SHORE + 30);
  }
  function* life() {
    yield* wait(S.rise - 22); say(pick(['Every gull left the harbour at once.', 'The water in the harbour went flat, and then it went down by a foot.', 'All the dogs on the quay sat down and looked at the sea.'])); S.events.push('gulls'); yield* wait(22);
    K.x = -30; K.mood = 'wading'; K.wade = 1; S.called = true; S.sighted = S.t; say('Something stood up in the harbour.'); S.events.push('rise'); S.shake = .5; yield* walk(66, .8); yield* stare(7, -.25);
    say(reason === 'calf' ? 'It is looking behind things. It looked behind the crane twice.' : reason === 'call' ? 'It is standing with its head on one side, facing the harbour horn.' : reason === 'warm' ? 'It is shivering, which is making waves.' : 'It is looking at the lights on the front, one at a time.'); yield* bellow('calling');
    yield* walk(SHORE + 14); K.ashore = S.t; say('It has come ashore. It stepped over the sea wall as if it had been told to mind it.');
    while (!K.leaving) {
      if (K.tired >= 1 && K.anger < .35) { yield* sleep(); break; } if (S.t > 838) break;
      yield* react();
    }
    yield* depart();
  }
  // whatever matters most just now. It always takes some time, so the night can never stand still
  function* react() { yield; if (K.anger > .72) yield* rage(); else if (S.hornAt > K.answered && S.hornAt > S.t - 4) yield* answer(); else yield* seek(); }
  // each reason is a different way of being lost in a city
  let round_ = 0, warmFor = 0, litFor = 0;
  function* seek() {
    round_++; const c = S.calf;
    if (reason === 'calf' && !K.content) {
      if (c.heard && S.t - c.heard < 26) { if (yield* walk(330)) { K.mood = 'looking'; want.crouch = 1; want.neck = .7; yield* wait(4); if (K.anger > .72) return; S.bridge = S.t; S.events.push('crash'); say('It took hold of the canal bridge by the railings, lifted it, and put it down on the bank.'); yield* wait(5); c.at = 'out'; S.events.push('chirp'); yield* wait(5); want.crouch = want.neck = 0; K.content = true; K.anger = 0; const kin = S.people.find(p => p.child); say(`There was a small one under it. ${child.name} says ${kin && kin.at === 'under' ? 'you could hear them from the shelter' : 'they both cried'}.`); yield* bellow('calling'); } return; }
      const x = pick([190, 236, 286, 300, 400, 420, 462]); if (yield* walk(abs(x - K.x) < 40 ? 340 : x)) { want.crouch = .8; yield* stare(5, .5); want.crouch = 0; if (round_ === 2) say('It put its eye to the third-floor windows of an office, one after another.'); if (round_ === 4) say('It picked up a tram, looked underneath, and set it back on the rails facing the other way.'); yield* bellow('calling'); yield* stare(quiet() ? 9 : 4, -.1); if (!quiet() && round_ === 3) say('It called, and listened. With the noise in the streets there was nothing to hear.'); } return;
    }
    if (reason === 'call' && !K.content) { const x = pick([176, 190, 240, 300, 176]); if (yield* walk(x)) { K.dir = -1; yield* stare(8, -.3); yield* bellow('calling'); yield* stare(12, -.3); if (round_ === 2) say('It called out to sea, and waited as long as you would wait for somebody to answer.'); if (round_ === 4) say('It has found the statue of the Admiral, and is standing next to it.'); } return; }
    if (reason === 'warm' && !K.content) {
      const x = 496; if (abs(K.x - x) > 3) { if (round_ === 2) say('It keeps going toward the hill end of the city, a little faster than before.'); yield* walk(x); return; }
      if (!warmFor) say('It has found the power station, and put both hands flat on the cooling tower.'); want.crouch = .7; K.dir = 1; K.mood = 'warming'; const from = S.t; while (S.t - from < 12 && !upset()) { warmFor += M; yield; } if (warmFor > 40) { K.content = true; K.anger = 0; say('It has stopped shivering. The engineers have turned the boilers up without telling anyone.'); } return;
    }
    if (reason === 'lights' && !K.content) {
      const show = S.wheel && lit(WHEEL) > .5, spot = WHEEL + 62; if (show) { if (yield* walk(spot)) { K.dir = -1; want.crouch = .9; K.mood = 'watching'; if (!litFor) say('It has sat down in the road to look at the big wheel. Its head goes round slightly.'); const from = S.t; while (S.t - from < 12 && !upset() && S.wheel && lit(WHEEL) > .5) { litFor += M; K.anger = max(0, K.anger - .01 * M); yield; } want.crouch = 0; if (litFor > 45) { K.content = true; say('Somebody at the wheel has started changing the colours for it.'); } } return; }
      const lamp = pick(S.lights ? [250, 300, 410, 460] : [180, 250, 330, 420, 480]); if (yield* walk(lamp)) { if (round_ === 2 && !S.lights) say('The lights it came for have all gone out. It is going from street to street looking for them.'); want.crouch = .5; yield* stare(9, .4); want.crouch = 0; if (R() < .4) yield* bellow('calling'); } return;
    }
    // it has what it came for
    const spot = home(); if (abs(K.x - spot) > 26) { yield* walk(spot); return; } K.dir = reason === 'warm' ? 1 : -1; want.crouch = .85; yield* stare(18, R() < .5 ? .2 : -.1);
  }
  const home = () => reason === 'calf' ? 462 : reason === 'call' ? SHORE + 34 : reason === 'warm' ? 490 : WHEEL + 66;
  function* sleep() {
    yield* walk(home(), .7); K.dir = reason === 'warm' ? 1 : -1; if (K.anger > .72) { yield* rage(); return; } want.crouch = 1; want.jaw = .8; S.events.push('yawn'); yield* wait(3); want.jaw = 0; want.lie = 1; yield* wait(4); K.awake = false; K.mood = 'asleep'; K.slept = S.t; thud(.9);
    say(`It ${{ calf: 'lay down in the park with its tail round the small one', call: 'lay down along the quay with its nose to the sea', warm: 'curled up against the power station', lights: 'lay down in front of the wheel' }[reason]}${K.content ? '' : ', with a long breath out'}, and went to sleep.`);
    let woken = false; while (S.t < S.wakeAt) { if (K.anger > .3) { woken = true; break; } K.tired = 0; yield; }
    K.awake = true; K.mood = 'waking'; S.woke = S.t; want.lie = 0; want.crouch = .6; if (woken) { say(`${it()} woke up all at once. Whoever did that has gone very quiet.`); yield* wait(3); want.crouch = 0; if (K.anger > .5) yield* rage(); K.tired = .75; while (S.t < 838) { if (K.tired >= 1 && K.anger < .3) return yield* sleep(); yield* react(); K.tired += .05; } } else { say(`First light. ${it()} opened one eye, and then the other.`); yield* wait(6); want.crouch = 0; want.neck = -.3; yield* wait(4); want.neck = 0; }
  }
  function* depart() {
    K.leaving = true; want.lie = want.crouch = want.jaw = want.glow = 0; S.leftAt = S.t; if (!K.content) { say(`${it()} looked round the city once more, as if it might have missed a street.`); yield* bellow('calling'); }
    for (const x of [SHORE - 30, 40, -70]) { while (abs(K.x - x) > 3) { const before = K.anger; K.anger = min(before, .5); yield* walk(x, 1.25); } if (x === SHORE - 30 && K.content) say(`${it()} stepped back over the sea wall${S.calf && K.content ? ', and lifted the small one across' : ''}.`); if (x === 40) { K.dir = 1; yield* stare(3, -.2); K.dir = -1; } }
    K.mood = 'gone'; K.x = -90; say(pick(['The water closed over the last of the plates.', 'It went down like a hill going under. The gulls came back.'])); S.gone = S.t; for (;;) yield;
  }

  // ---------- the city, which is doing its best
  const auto = (k, v, text) => { if (S.manual[k] || S[k] === v) return false; S[k] = v; if (text) say(text); return true; };
  let patience = 22 + floor(R() * 12), plan = 0, shot = 0, sirenOff = 0, wail = 0;
  function council() {
    const seen = S.sighted; if (!seen) return;
    if (plan === 0 && S.t > seen + 5) { plan = 1; sirenOff = S.t + 34; auto('siren', true, 'The Mayor asked for the siren.'); }
    if (plan === 1 && S.t > seen + 11) { plan = 2; if (auto('lights', false, 'Civil defence ordered a blackout, so that it would not see the city. Now the city cannot see it.')) S.events.push('switch'); auto('wheel', false); }
    if (plan === 2 && K.ashore && S.t > K.ashore + 14) { plan = 3; for (let i = 0; i < 4; i++) S.tanks.push({ x: W + 14 + i * 16, post: 412 + i * 27, at: 'coming', out: false, crew: 'in', flash: -99, dir: -1 }); say('Four tanks are coming down the Parade in a line, stopping at the lights.'); }
    if (plan === 3 && S.t > K.ashore + 34 && S.tanks.some(t => t.at === 'post')) { plan = 4; if (auto('hold', false, 'The Colonel gave the order to fire.')) S.events.push('order'); }
    if (S.siren && !S.manual.siren && S.t > sirenOff) { S.siren = false; say('The siren stopped. The man who winds it had to sit down.'); }
    if (plan === 4 && !S.manual.hold && (S.stats.shots > patience || S.stats.beams > 1 || !K.awake || S.tanks.every(t => t.out))) { plan = 5; S.hold = true; S.truce = S.t; say(!K.awake ? 'The Colonel says he will not shoot at something that is asleep.' : S.tanks.every(t => t.out) ? 'There is nothing left to fire. The Colonel has borrowed a bicycle.' : 'The Colonel ordered a cease-fire. He said that all they had done was teach it where they were.'); }
    if (plan >= 4 && S.hold && S.t > (S.truce || (S.truce = S.t)) + 20 && plan < 6) { plan = 6; if (auto('lights', true, 'The blackout is lifted. Somebody at last pointed out that it was walking into things.')) S.events.push('switch'); }
    if (plan === 6 && S.t > S.truce + 45) { plan = 7; if (K.awake) auto('wheel', true, 'The man who owns the big wheel started it up again. He says it calms him.'); }
    if (plan === 7 && K.awake && !K.content && reason === 'call' && S.t > S.truce + 60 + 35 * S.stats.answers && !S.manual.horn) blow(S.stats.answers ? '' : 'The harbour master, who had been told not to, sounded the horn.');
  }
  function blow(text) { if (S.t - S.hornAt < 5) return false; if (text) say(text); S.hornAt = S.t; S.events.push('horn'); if (K.ashore && K.awake && S.siren) S.heardHorn = S.t; if (!K.awake) K.anger = min(.29, K.anger + .12); return true; }
  function noise() {
    if (!K.ashore || K.mood === 'gone') return;
    if (S.siren) { S.noisy = S.t; K.anger = min(1, K.anger + .0075 * M * (K.awake ? 1 : 2.2)); if ((wail += M) > 9) { wail = 0; if (K.awake && !S.startled) { S.startled = true; say('It does not like the siren. It has its head down between its shoulders.'); } } }
    if (S.wheel && lit(WHEEL) > .5 && abs(K.x - WHEEL) < 130) K.anger = max(0, K.anger - .01 * M);
    if (!K.leaving) K.tired += M / 560 * (K.content ? 2.1 : 1); if (quiet()) K.anger = max(0, K.anger - .011 * M);
    // guns
    for (const g of S.tanks) { if (g.out) continue; if (g.at === 'coming') { g.x -= 11 * M; if (g.x <= g.post) { g.x = g.post; g.at = 'post'; } } else if (g.at === 'home') { g.x += 9 * M; } else if (abs(g.x - K.x) < 34 && K.awake) { g.x += (g.x < K.x ? -8 : 8) * M; g.x = clamp(g.x, 372, W - 8); } g.dir = sign(K.x - g.x) || -1; if (K.gone || K.leaving && S.hold) g.at = 'home'; }
    const guns = S.tanks.filter(g => g.at === 'post' && !g.out); if (!S.hold && guns.length && !K.leaving && (shot -= M) < 0) { shot = rnd(2.2, 4.6); const g = pick(guns); g.flash = S.t; S.stats.shots++; S.noisy = S.t; S.events.push('shot'); S.shells.push({ x: g.x + g.dir * 8, x0: g.x + g.dir * 8, t: 0, dir: g.dir }); K.anger = min(1, K.anger + (K.awake ? .058 : .34)); K.flinch = S.t; if (S.stats.shots === 3) say('The shells burst on it like snowballs. It is looking about to see who is doing it.'); }
    const c = S.calf; if (c && c.at === 'hidden' && S.t > c.next) { c.next = S.t + rnd(11, 18); c.cry = S.t; S.events.push('chirp'); if (!c.told && S.t > 100) { c.told = true; say(`${child.name}, who is ${num(child.age)}, says something is crying under the canal bridge. ${child.name} has been told that this is not the time.`); } if (quiet() && K.awake && abs(K.x - c.x) < 150 && !(c.heard && S.t - c.heard < 26)) { c.heard = S.t; say('It stopped dead, and turned its head. It has heard something.'); } }
    if (c && (c.at === 'out' || c.at === 'with')) { const x = K.x + (K.lie > .5 ? K.dir * 66 : -K.dir * 44), d = x - c.x; c.at = 'with'; if (abs(d) > 2 && S.t > S.bridge + 9) { c.dir = sign(d); c.x += c.dir * min(abs(d), 15 * M); c.step += 15 * M; } else c.dir = K.dir; }
  }
  // ---------- everybody else
  function crowd() {
    const calm = !K.awake && S.hold && !S.siren && S.t - K.slept > 26 && S.t < S.wakeAt - 24, alarm = S.called && K.mood !== 'gone' && !calm;
    for (const p of S.people) {
      const l = S.lots[p.lot], close = abs(K.x - l.x) < 95 && K.x > SHORE - 40;
      if (p.at === 'home') { if (l.down || alarm && (S.siren || close || p.scared)) { p.wait -= M; if (p.wait <= 0) { p.at = 'running'; l.inside--; p.x = l.x; p.to = SHELTERS[abs(l.x - SHELTERS[0]) < abs(l.x - SHELTERS[1]) ? 0 : 1] + rnd(-3, 3); } } else { p.wait = rnd(.5, 5); if (calm && p.brave > .45) visit(p); } }
      else if (p.at === 'running') { if (move(p, p.to, 1.6)) p.at = 'under'; }
      else if (p.at === 'under') { if (calm && p.brave > .45 && (p.wait -= M) < 0) visit(p); else if (K.mood === 'gone' || calm && S.t - K.slept > 60 && p.brave <= .45 && !l.down) { p.at = 'returning'; } }
      else if (p.at === 'visiting') { if (alarm) { p.at = 'running'; p.lamp = false; p.to = SHELTERS[abs(p.x - SHELTERS[0]) < abs(p.x - SHELTERS[1]) ? 0 : 1]; } else if (move(p, p.to, .7) && S.t > p.until) { p.at = 'returning'; p.lamp = false; } }
      else if (p.at === 'returning') {
        if (alarm && K.mood !== 'gone') { p.at = 'running'; p.to = SHELTERS[abs(p.x - SHELTERS[0]) < abs(p.x - SHELTERS[1]) ? 0 : 1]; continue; }
        if (l.down) { const host = S.lots.filter(q => !q.down && q.kind !== 'sub').sort((a, b) => abs(a.x - l.x) - abs(b.x - l.x))[0]; if (host) p.lot = host.i; else { p.at = 'under'; continue; } } // a neighbour takes them in
        const to = S.lots[p.lot]; if (move(p, to.x, 1)) { p.at = 'home'; p.scared = false; to.inside++; p.wait = rnd(20, 60); }
      }
    }
    if (S.called && !S.cleared && S.t > S.sighted + 26) { S.cleared = true; for (const b of S.towers) b.empty = true; }
  }
  const visit = p => { if (p.at === 'home') { S.lots[p.lot].inside--; p.x = S.lots[p.lot].x; } p.at = 'visiting'; p.lamp = R() < .6; p.to = clamp(K.x + rnd(-84, 84), SHORE + 6, W - 8); p.until = S.t + rnd(30, 110); p.wait = 1e9; S.stats.visitors++; };
  const move = (p, x, k) => { const d = x - p.x, s = p.v * k * M; p.dir = sign(d) || p.dir; if (abs(d) <= s) { p.x = x; p.still = true; return true; } p.still = false; p.x += sign(d) * s; p.step += s; return false; };
  // while it sleeps
  const tiny = [
    [30, () => { K.named = pick(look.names); say(`${child.name} walked up to it in ${pick(['slippers', 'a coat over pyjamas', 'odd boots'])} and said good evening. ${child.name} says it is called ${K.named}.`); }],
    [70, () => say(S.falling > .15 ? `The snow is lying on ${it()}. Nobody can agree whether to brush it off.` : `Each breath takes about a minute. The washing on the Parade goes out, and comes in again.`)],
    [115, () => say(S.christmas ? `The choir from the chapel came and sang to ${it()}, as quietly as a choir can.` : pick([`The fish market sent a barrow of herring, and left it where ${it()} would see it.`, `Somebody has put a scarf on one of ${it()}'s claws. It took eleven scarves.`]))],
    [165, () => say(pick(['The trams are running again, very slowly, with the bells tied up in dusters.', 'A policeman is asking people to whisper. He has written it on a board, so as not to have to say it.']))],
    [215, () => say(pick([`There is a cat asleep on ${it()}. Nobody saw it get up there.`, `A man from the university measured one tooth, wrote it down, and measured it again.`]))],
    [265, () => { if (S.stats.crushed) say('People have started stacking the bricks. It is something to do, and it is quiet.'); else say('Two of the tank crew have asked whether they may stand a little nearer.'); }],
  ]; let told = 0;

  // ---------- the switchboard
  const hand = k => { S.manual[k] = true; };
  S.setLights = v => { hand('lights'); if (S.lights === v) return; S.lights = v; S.events.push('switch'); say(v ? 'You put the street lights on. It looked down at its feet.'.replace(/ It.*/, K.ashore && K.awake ? ' It looked down at its feet.' : '') : 'You put the street lights out.'); };
  S.setSiren = v => { hand('siren'); if (S.siren === v) return; S.siren = v; say(v ? 'You sounded the siren.' : 'You stopped the siren.'); };
  S.setHold = v => { hand('hold'); if (S.hold === v) return; S.hold = v; if (v) S.truce = S.t; say(v ? 'You told the Colonel to hold his fire.' : S.tanks.length ? 'You told the Colonel he could fire.' : 'You told the Colonel he could fire, when he gets here.'); };
  S.setWheel = v => { hand('wheel'); if (S.wheel === v) return; S.wheel = v; S.events.push('switch'); say(v ? 'You started the big wheel.' : 'You stopped the big wheel.'); };
  S.horn = () => { if (S.t - S.hornAt < 5) return false; hand('horn'); return blow(S.stats.byHand ? '' : 'You sounded the harbour horn.') && (S.stats.byHand = (S.stats.byHand || 0) + 1); };

  S.rise = S.christmas ? 38 : rnd(34, 58); S.wakeAt = rnd(824, 842); K.answered = -99; K.slept = 1e9;
  say(`Dusk in Port Averil. ${S.christmas ? 'The shops are shutting early, and there is a tree in the square.' : pick(['The trams are full, and the wheel on the front is lit.', 'The fish market is washing down its floor.', 'It is a quarter to nothing in particular, and the lamps are coming on.'])}`);
  const run = life(); let hoots = 0;
  S.tick = function () {
    if (S.done) return; S.t = min(NIGHT, S.t + M); sea.tick(); for (const e of sea.events) if (e === 'horn' && K.ashore && K.awake && S.t - S.hornAt > 20 && quiet() && !K.content) { if (!hoots++) say('Far off, the horn at the lighthouse sounded for the fog. It heard that before anyone in the city did.'); S.hornAt = S.t; } sea.events.length = 0;
    S.cloud = sea.cloud; S.falling = sea.falling; S.fog = sea.fog; S.shake = max(0, S.shake - M * .9); S.power = S.t < S.cutUntil ? .8 : 1; if (S.cutUntil && S.t > S.cutUntil) { S.cutUntil = 0; say('The lights came back in the middle of the city, one street at a time.'); }
    if (S.wheel && lit(WHEEL)) S.spin += M * .16;
    council(); noise(); crowd(); run.next();
    for (const k in want) { const v = { crouch: .5, lie: .34, neck: .9, jaw: 2, glow: want.glow > K.glow ? .24 : 1.3 }[k] * M, d = want[k] - K[k]; K[k] += clamp(d, -v, v); } K.wade = clamp((SHORE + 4 - K.x) / 34, 0, 1);
    if (!K.awake) { K.snow = min(1, K.snow + S.falling * M / 110); while (told < tiny.length && S.t - K.slept > tiny[told][0] && S.t < S.wakeAt - 20) { if (S.hold && !S.siren) tiny[told][1](); told++; } } else K.snow = max(0, K.snow - M / 6);
    for (const f of S.fires) { f.size += (S.t < f.fought ? 0 : .004) * M; f.age = (f.age || 0) + M; if (f.age > 30) f.size -= .02 * M; } S.fires = S.fires.filter(f => f.size > .05);
    for (const s of S.shells) s.t += M; S.shells = S.shells.filter(s => s.t < 1.1); for (const r of S.rubble) r.t += M; S.rubble = S.rubble.filter(r => r.t < 2.6);
    if (S.newYear && !S.midnight && S.t >= 480) { S.midnight = true; S.events.push('fireworks'); say(K.awake && K.ashore ? 'Midnight. Somebody let off the fireworks, as arranged. It sat back on its tail with its mouth open.' : 'Midnight. They held the fireworks out at sea, where they are only light.'); if (K.awake) K.anger = 0; }
    if (S.t >= NIGHT) {
      S.done = true; const n = S.stats.crushed, m = S.stats.towers, all = S.people.length;
      say(`Morning. ${n + m ? `${n ? `${cap(num(n))} building${n > 1 ? 's' : ''} trodden on` : ''}${n && m ? ', ' : ''}${m ? `${n ? num(m) : cap(num(m))} tower${m > 1 ? 's' : ''} shorter than ${m > 1 ? 'they were' : 'it was'}` : ''}` : 'Not one building trodden on'}, and all ${all} people on the front accounted for.${K.named ? ` The papers are calling it ${K.named}.` : ' The papers do not know what to call it.'}`);
      say(`${REASONS[reason]} ${K.content ? { calf: 'They went home together.', call: 'It was only the harbour master, but it was an answer.', warm: 'It went back warm.', lights: 'Now it knows.' }[reason] : { calf: 'Nobody listened to the one person who knew.', call: 'Nobody answered it.', warm: 'It went back as cold as it came.', lights: 'They had been put out before it got there.' }[reason]}`);
    }
  };
  return S;
}
const api = { createKaiju, clock, NIGHT, DT, W, SHORE, WHEEL, CANAL, PARK, PLANT, SHELTERS, STRIDE, REASONS, KINDS };
if (node) module.exports = api; else root.Kaiju = api;
})(this);

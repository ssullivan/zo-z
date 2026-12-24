// One night at the lighthouse, 16:00 to 08:00. Boats only know what the light, the horn and the quay lamps tell them. No DOM.
(function (root) {
'use strict';
const node = typeof module !== 'undefined';
const Village = node ? require('./village.js') : root.Village, Tide = node ? require('./tide.js') : root.Tide, WHEELS = node ? require('./eastport.js') : EASTPORT;
const { clock, NIGHT, DT } = Village, M = 4 / 3 * DT;          // minutes per tick, the same clock the village keeps
const TAU = Math.PI * 2, { sin, cos, hypot, atan2, exp, abs, max, min, floor } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], cap = s => s[0].toUpperCase() + s.slice(1);
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const span = m => { m = Math.round(m); if (m < 60) return m === 1 ? 'a minute' : m + ' minutes'; const h = floor(m / 60 + .25); return m < 80 ? 'an hour' : m < 105 ? 'an hour and a half' : `${NUM[h] || h} hours`; };
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// The place, in metres: x to the right, z out to sea, heights from the middle of the tide.
const LAMP = { x: -50, y: 39, z: 170 }, COTTAGE = -27, LANDING = { x: -5, z: 174 }, QUAY = { x: 14, z: 100, top: 4.6 };
const ROCKS = [
  { name: 'the Anvil', x: 4, z: 272, r: 14, h: 4.8 }, { name: 'Long Ledge', x: -44, z: 286, r: 26, h: .7 }, { name: 'the Old Man', x: -98, z: 306, r: 17, h: 7.5 },
  { name: 'the Cradle', x: -146, z: 270, r: 20, h: 1.6 }, { name: 'the Hollow', x: 20, z: 312, r: 16, h: .2 }, { name: 'the Comb', x: 99, z: 296, r: 14, h: -.5 },
  { name: 'the Elder Sister', x: 121, z: 276, r: 14, h: 6.4 }, { name: 'the Younger Sister', x: 148, z: 262, r: 12, h: 4.2 }, { name: 'Seal Rock', x: 186, z: 304, r: 24, h: 2.1 },
];
const HOMEWARD = [[61, 400], [61, 330], [60, 235], [20, 150], [3, 114], [3, 88]], DRAUGHT = 1;
const stone = (r, x, z) => r.h - 6 * ((x - r.x) ** 2 + (z - r.z) ** 2) / (r.r * r.r);      // height of the rock under a point
const ROLL = TAU / 12;                                       // one turn in twelve seconds, two beams, so a flash every six
const LOBE = .06;                                            // half the width of a beam, radians

function createNight(night) {
  const R = rng(night * 6011 + 101), rnd = (a, b) => a + R() * (b - a), pick = a => a[floor(R() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const village = Village.createVillage(night), start = village.date.getTime() + 21 * 36e5;     // 16:00 Eastern Standard Time
  const S = {
    night, village, date: village.date, christmas: village.carols, newYear: village.newYear, t: 0, done: false, log: [], events: [],
    lit: false, weight: 1, wick: 1, turn: rnd(0, TAU), spin: 0, fog: 0, rough: 0, tide: 0, set: 0, hornAt: -99, glow: 0,
    off: false, hands: { wind: false }, boats: [], seals: 0, steamer: null, struck: 0,
    keeper: { x: COTTAGE, z: 170, in: 'cottage', up: 0, doing: 'putting the kettle on', asleep: false, lamp: false },
    dinghy: { x: LANDING.x, z: LANDING.z, out: false, crew: 0 },
    dark: 0, stopped: 0, windings: 0, horns: 0,
  };
  const k = S.keeper, say = text => S.log.push({ t: S.t, time: clock(S.t), text });
  const msAt = t => start + t * 6e4, nodes = Tide.nodes(msAt(NIGHT / 2)), level = S.level = t => Tide.height(WHEELS, msAt(t), nodes);
  const turns = Tide.turns(WHEELS, msAt(-900), msAt(NIGHT)).map(e => ({ t: (e.at - start) / 6e4, high: e.high, y: e.y }));

  // Weather. The cloud is the village's own. Fog belongs to the sea, and only settles when the wind lets it.
  const banks = R() < .55 ? [{ at: rnd(170, 560), long: rnd(45, 85), thick: rnd(.6, 1.15) }] : [];
  if (R() < .2) banks.push({ at: rnd(600, 780), long: rnd(30, 55), thick: rnd(.5, .9) });
  const fogAt = t => banks.reduce((s, b) => s + b.thick * exp(-(((t - b.at) / b.long) ** 2)), 0) * clamp(1.35 - village.cloudAt(t), 0, 1);

  // Boats
  const NAMES = ['Kittiwake', 'Petrel', 'Morning Star', 'Two Brothers', 'Provider', 'Sanderling', 'Good Intent', 'Little Auk', 'Harvest Home', 'Silver Darling', 'Turnstone', 'Constance'];
  const HULLS = [0x2f5d8a, 0xa83a32, 0x2f6b55, 0xd9a441, 0x3a3f4d, 0xe0dccb], names = shuffle(NAMES), hulls = shuffle(HULLS), berths = shuffle([0, 1, 2, 3, 4, 5]);
  for (let i = 0; i < 6; i++) {
    const due = S.christmas ? 30 + i * 34 + rnd(0, 20) : 45 + i * 88 + rnd(0, 60);
    S.boats.push({ name: names[i], hull: hulls[i], berth: 15.6 + berths[i] * 6.8, due, state: 'out', x: rnd(-230, 330), z: 900, ex: 0, ez: 0, doubt: 12, leg: 0, hx: 0, hz: -1,
      speed: rnd(4.3, 5.5), bold: rnd(.65, 1.7), hands: 1 + floor(rnd(1, 4)), seen: -99, fixX: 0, fixZ: 0, lay: 0, ph: rnd(0, 6), raised: false, rock: null });
  }
  if (!S.christmas && R() < .6) S.steamer = { at: rnd(240, 760), dir: R() < .5 ? 1 : -1, x: 0, z: 1150, here: false, name: pick(['mail steamer', 'collier', 'night ferry']) };

  // ---------- the light
  const wheeling = () => S.lit && S.weight > 0;
  const strength = () => S.lit ? .3 + .7 * S.wick : 0;
  const haze = (x, z) => S.fog * hypot(x - LAMP.x, z - LAMP.z) / 72;
  S.carry = (x, z) => strength() * exp(-haze(x, z));          // how much of the light gets as far as here
  const off = (x, z) => { const a = atan2(x - LAMP.x, z - LAMP.z) - S.turn; return abs(((a % Math.PI) + Math.PI * 1.5) % Math.PI - Math.PI / 2); };
  S.lightLamp = who => { if (S.lit) return; S.lit = true; S.wick = 1; S.events.push('lamp'); say(`${who} lit the lamp.`); };
  S.trim = who => { if (!S.lit) return S.lightLamp(who); if (S.wick < .5) say(`${who} trimmed the wick, and the light came up bright again.`); S.wick = 1; S.events.push('trim'); };
  S.horn = who => {
    if (S.t - S.hornAt < 2.5) return; S.hornAt = S.t; S.horns++; S.events.push('horn');
    for (const b of S.boats) if (sailing(b) && hypot(b.x - LAMP.x, b.z - LAMP.z) < 480) { b.ex *= .45; b.ez *= .45; b.doubt = min(b.doubt, 15); b.heard = S.t; }
    if (k.asleep && who !== 'The keeper') { k.asleep = false; say('The horn woke the keeper.'); }
  };
  S.wake = () => { if (k.asleep && S.t < 893) { k.asleep = false; S.events.push('knock'); say('Somebody rapped on the window and woke the keeper.'); } };

  // ---------- boats
  const sailing = b => b.state === 'coming' || b.state === 'lying off';
  const fix = (b, left, doubt) => {
    b.ex *= left; b.ez *= left; b.doubt = min(b.doubt, doubt); b.seen = S.t; b.fixX = b.x; b.fixZ = b.z;
  };
  function sail(b) {
    if (b.state === 'out') { if (S.t >= b.due) { b.state = 'coming'; b.ex = rnd(-30, 30); b.ez = rnd(-30, 30); b.doubt = 30; } return; }
    if (b.state === 'home' || b.state === 'left' || b.state === 'aground' || b.state === 'towed') return;
    // what can be made out from the deck
    const d = hypot(b.x - LAMP.x, b.z - LAMP.z), daylight = S.t < 40 || S.t > 885;
    if (S.lit && off(b.x, b.z) < LOBE && S.carry(b.x, b.z) > .045) {
      if (!b.raised) { b.raised = true; if (d > 400) say(`${b.name} raised the light and turned for home.`); }
      fix(b, .5, 5 + d * .012);
    }
    if (daylight && S.fog < .5) { fix(b, .9, 6); }
    if (hypot(b.x - QUAY.x, b.z - QUAY.z) < 105 / (1 + S.fog)) fix(b, .93, 4);          // the quay lamps
    // the stream carries the boat, and the skipper does not know how far
    const drift = 1.15 * S.set, wx = .35 * sin(S.t / 23 + b.ph) * (1 + S.rough), wz = .3 * cos(S.t / 31 + b.ph * 2) * (1 + S.rough);
    const inner = b.z < 225 ? .15 : 1;
    b.x += (drift + wx) * inner * M; b.z += wz * inner * M; b.ex -= (drift + wx) * inner * M; b.ez -= wz * inner * M; b.doubt += .8 * inner * M;
    const px = b.x + b.ex, pz = b.z + b.ez, nerve = 24 * b.bold, reef = b.z > 225;
    if (b.state === 'coming' && pz > 345 && pz < 560 && b.doubt > nerve) {
      b.state = 'lying off'; b.since = S.t; b.lay++;
      if (b.lay === 1) say(`${b.name} lay off outside the reef, ${S.fog > .35 ? 'lost in the fog' : !S.lit ? 'with no light to steer by' : S.weight <= 0 ? 'waiting for the light to turn' : 'unsure of the gap'}.`);
    }
    let go = b.speed;
    if (b.state === 'lying off') {
      if (b.doubt < nerve * .62) { const m = S.t - b.since; b.state = 'coming'; b.waited = (b.waited || 0) + m; if (m > 12) say(`${b.name} had ${b.heard > b.seen ? 'a bearing from the horn' : S.t > 885 ? 'enough daylight to see by' : 'a sight of the light'} after ${span(m)}, and came on.`); }
      else go = 0;
    } else if (reef && b.doubt > nerve) go *= .55;
    if (go) {
      const last = b.leg >= HOMEWARD.length, [wx, wz] = last ? [b.berth, 88] : HOMEWARD[b.leg], dx = wx - px, dz = wz - pz, m = hypot(dx, dz);
      if (m < (last ? 1 : b.leg > 3 ? 4 : 9)) {
        if (last) {
          b.state = 'home'; b.x = b.berth; b.z = 88; b.hx = 1; b.hz = 0; b.ex = b.ez = 0; b.homeAt = S.t; S.events.push('home');
          const n = S.boats.filter(q => q.state === 'home').length, left = S.boats.filter(q => q.state !== 'home').length;
          say(`${b.name} tied up${n === 1 ? ', first home' : !left ? '. That was the last of them' : ''}${b.waited > 30 && left ? `, after ${span(b.waited)} lying off` : ''}.`); return;
        }
        b.leg++;
      } else {
        const turn = .09; b.hx += (dx / m - b.hx) * turn; b.hz += (dz / m - b.hz) * turn; const h = hypot(b.hx, b.hz) || 1; b.hx /= h; b.hz /= h;
        if (b.z < 130) go *= .7;
        b.x += b.hx * go * M; b.z += b.hz * go * M;
      }
    }
    for (const r of ROCKS) if (stone(r, b.x, b.z) > S.tide - DRAUGHT) {
      b.state = 'aground'; b.rock = r; b.struckAt = S.t; S.struck++; S.events.push('strike');
      let up = null; for (let t = S.t + 3; t < S.t + 1500; t += 3) if (level(t) > S.tide + .15) { up = t; break; }
      b.floats = up; const near = turns.reduce((a, e) => abs(e.t - S.t) < abs(a.t - S.t) ? e : a), gap = S.t - near.t;
      say(`${b.name} struck ${r.name}, ${abs(gap) < 12 ? 'right at' : span(abs(gap)) + (gap > 0 ? ' after' : ' before')} ${near.high ? 'high' : 'low'} water, and stuck fast. ${S.lit && S.weight <= 0 ? 'The light was not turning.' : !S.lit ? 'There was no light.' : ''}`.trim());
      break;
    }
  }

  // ---------- the keeper, as a list of things to do. Each yield is one tick.
  function* wait(m) { const end = S.t + m; while (S.t < end) yield; }
  function* walk(x) { k.in = 'path'; k.lamp = S.t > 40 && S.t < 890; while (abs(k.x - x) > .3) { k.x += Math.sign(x - k.x) * 6.5 * M; yield; } k.x = x; k.lamp = false; }
  function* climb() { if (k.in === 'tower' && k.up === 1) return; yield* walk(LAMP.x); k.in = 'tower'; k.doing = 'climbing the stairs'; while (k.up < 1) { k.up = min(1, k.up + M / 4.5); yield; } }
  function* down() { if (k.in !== 'tower') return; k.doing = 'coming down the stairs'; while (k.up > 0) { k.up = max(0, k.up - M / 3.5); yield; } }
  function* toCottage() { if (k.in === 'cottage') return; yield* down(); yield* walk(COTTAGE); k.in = 'cottage'; }
  const needed = () => S.boats.find(b => b.state === 'aground' && !b.helped);
  const sleepy = R() < .4 ? rnd(545, 730) : null; let slept = false;
  function* row(x, z) { const d = S.dinghy; for (;;) { const m = hypot(x - d.x, z - d.z); if (m < 2) break; d.hx = (x - d.x) / m; d.x += d.hx * 9 * M; d.z += (z - d.z) / m * 9 * M; k.x = d.x; k.z = d.z; yield; } }
  function* rescue(b) {
    b.helped = true; k.asleep = false; k.doing = `running for the dinghy: ${b.name} is on the rocks`;
    yield* down(); yield* walk(LANDING.x); const d = S.dinghy; d.out = true; k.in = 'dinghy'; k.lamp = true; k.doing = `rowing out to ${b.name}`;
    yield* row(b.x - 5, b.z - 7);
    if (b.floats !== null && b.floats - S.t < 100) {
      k.doing = `standing by ${b.name} until the tide comes up`; const from = S.t;
      while (stone(b.rock, b.x, b.z) > S.tide - DRAUGHT - .1) yield;
      say(`The tide lifted ${b.name} off ${b.rock.name}${S.t - from > 5 ? ` after ${span(S.t - b.struckAt)}` : ''}, and the keeper brought the boat in on a line.`);
      b.state = 'towed'; k.doing = `towing ${b.name} home`;
      const way = [[61, 330], [60, 235], [20, 150], [3, 114], [3, 88], [b.berth, 84]]; const here = way.findIndex(p => p[1] < b.z + 10);
      for (const [x, z] of way.slice(max(0, here))) for (;;) {
        const m = hypot(x - d.x, z - d.z); if (m < 2) break; const v = 5.2 * M; d.hx = (x - d.x) / m; d.x += d.hx * v; d.z += (z - d.z) / m * v; k.x = d.x; k.z = d.z;
        const bx = d.x - b.x, bz = d.z - b.z, bm = hypot(bx, bz); if (bm > 7) { b.x += bx / bm * (bm - 7); b.z += bz / bm * (bm - 7); b.hx = bx / bm; b.hz = bz / bm; } yield;
      }
      b.state = 'home'; b.x = b.berth; b.z = 88; b.hx = 1; b.hz = 0; b.homeAt = S.t; S.events.push('home'); say(`${b.name} tied up, with a sprung plank and everyone aboard.`);
    } else {
      yield* wait(3); d.crew = b.hands; b.state = 'left';
      say(`The keeper took ${NUM[b.hands]} hands off ${b.name}. ${b.floats === null ? '' : `No hope of floating before ${clock(b.floats % 1440)}.`}`.trim());
      k.doing = 'rowing the crew ashore'; yield* row(20, 150); yield* row(4, 112); yield* row(4, 90); d.crew = 0; say(`${b.hands === 2 ? 'Both hands' : `All ${NUM[b.hands]} hands`} from ${b.name} were ashore and dry.`);
      yield* row(4, 112);
    }
    k.doing = 'rowing back'; yield* row(20, 150); yield* row(LANDING.x, LANDING.z); d.out = false; d.x = LANDING.x; d.z = LANDING.z; k.z = 170; k.lamp = false; k.in = 'path';
  }
  function* life() {
    yield* wait(S.christmas ? 24 : rnd(26, 40));
    while (S.t < 893) {
      const wreck = needed(); if (wreck) { yield* rescue(wreck); continue; }
      if (S.off) { yield* toCottage(); k.doing = 'in bed, with the night off'; k.asleep = false; k.bed = true; while (S.off && !needed() && S.t < 893) yield; k.bed = false; continue; }
      if (!S.lit) { yield* climb(); if (S.off) continue; k.doing = 'lighting the lamp'; yield* wait(3); S.lightLamp('The keeper'); continue; }
      if (S.weight < .32 || (k.in === 'tower' && S.weight < .6)) {
        yield* climb(); k.doing = 'winding up the clockwork';
        while (S.weight < .99 && !S.off) { S.weight = min(1, S.weight + M / 5); S.cranking = true; yield; } S.windings++; continue;
      }
      if (S.wick < .45 || (k.in === 'tower' && S.wick < .7)) { yield* climb(); k.doing = 'trimming the wick'; yield* wait(3); S.trim('The keeper'); continue; }
      if (S.fog > .3) { yield* climb(); if (!S.fogged) { S.fogged = true; say('Fog came in. The keeper went up to the horn.'); } k.doing = 'sounding the horn into the fog'; S.horn('The keeper'); yield* wait(4.5); continue; }
      if (S.fogged && S.fog < .2) { S.fogged = false; say('The fog thinned, and the keeper let the horn rest.'); }
      if (sleepy && !slept && S.t > sleepy) {
        yield* toCottage(); slept = true; k.asleep = true; k.doing = 'asleep in the chair'; const end = S.t + rnd(100, 160); while (k.asleep && S.t < end && !needed()) yield;
        if (k.asleep) { k.asleep = false; say('The keeper woke in the chair with a start.'); } continue;
      }
      const near = S.boats.find(b => sailing(b) && b.z < 480);
      if (near) { yield* climb(); k.doing = `on the gallery, watching ${near.name}`; yield* wait(6); continue; }
      yield* toCottage(); k.doing = S.t < 200 ? 'having supper' : pick(['by the stove', 'mending a net', 'reading by the window', 'writing up the log']); yield* wait(6);
    }
    if (S.lit) { yield* climb(); k.doing = 'putting out the lamp'; yield* wait(2); S.lit = false; S.events.push('trim'); say('Daylight. The keeper put out the lamp and drew the curtains round the lens.'); }
    yield* toCottage(); k.doing = 'asleep at last'; k.asleep = true; for (;;) yield;
  }
  const alive = life();

  // ---------- things worth writing down
  let wasTurning = false, stoppedAt = 0, nextTurn = turns.findIndex(e => e.t > 0), sealed = false;
  function notice() {
    const now = wheeling();
    if (wasTurning && !now && S.lit) { stoppedAt = S.t; say('The clockwork ran down, and the light stopped turning.'); }
    if (!wasTurning && now && stoppedAt) { say(`The light was turning again, after ${span(S.t - stoppedAt)}.`); stoppedAt = 0; }
    wasTurning = now;
    const e = turns[nextTurn];
    if (e && S.t >= e.t) { const p = turns[nextTurn - 1]; nextTurn++; const bare = ROCKS.filter(r => r.h > e.y).length;
      say(e.high ? `High water. ${bare === ROCKS.length ? 'Every rock still showed' : `Only ${NUM[bare]} of the ${NUM[ROCKS.length]} rocks showed`}.` : `Low water, ${p ? (p.y - e.y).toFixed(1) : '5'} metres down.`); }
    if (S.newYear && !S.saluted && S.t >= 480) { S.saluted = true; const n = S.boats.filter(b => b.state === 'home').length; if (n) { S.events.push('salute'); say(`Midnight. ${n === 1 ? 'The one boat' : `All ${NUM[n]} boats`} in the harbour sounded ${n === 1 ? 'its horn' : 'their horns'} for the new year.`); } }
    const rock = ROCKS[8], bask = S.tide < rock.h - .9 && S.rough < .75 && S.t > 60;
    S.seals = clamp(S.seals + (bask ? M / 14 : -M / 3), 0, 1);
    if (S.seals === 1 && !sealed) { sealed = true; say('Three seals hauled out on Seal Rock.'); }
  }
  say(`Dusk. Six boats out${S.christmas ? ', each with a tree at the masthead' : ''}. The tide is ${level(20) > level(0) ? 'making' : 'going out'}.`);

  S.tick = function () {
    if (S.done) return;
    S.t = min(NIGHT, S.t + M); village.tick(); village.events.length = 0;
    S.tide = level(S.t); S.set = clamp((level(S.t + 5) - level(S.t - 5)) * 6 / 1.5, -1.3, 1.3);
    S.cloud = village.cloud; S.falling = village.falling; S.rough = clamp(.18 + S.cloud * .85 - S.fog * .3, .1, 1); S.fog = fogAt(S.t);
    S.cranking = false;
    if (S.hands.wind && S.weight < 1) { S.weight = min(1, S.weight + M / 5); S.cranking = true; }
    alive.next();
    if (S.lit) { S.wick = max(0, S.wick - M / 260); S.weight = max(0, S.weight - M / 85); if (S.weight <= 0) S.stopped += M; } else if (S.t > 60 && S.t < 890) S.dark += M;
    S.spin += ((wheeling() ? 1 : 0) - S.spin) * .02; S.turn = (S.turn + ROLL * DT * S.spin) % TAU; S.glow += (strength() - S.glow) * .04;
    for (const b of S.boats) sail(b);
    if (S.steamer) { const s = S.steamer; s.here = S.t > s.at && S.t < s.at + 200; s.x = s.dir * (-760 + (S.t - s.at) * 7.6); if (s.here && !s.said) { s.said = true; say(`The ${s.name} went by, hull down, on time.`); } }
    notice();
    if (S.t >= NIGHT) {
      S.done = true; const home = S.boats.filter(b => b.state === 'home'), left = S.boats.filter(b => b.state === 'left' || b.state === 'aground'), still = S.boats.filter(b => sailing(b) || b.state === 'towed' || b.state === 'out');
      say(`Morning. ${home.length === 6 ? 'Six boats out, six home.' : `Six boats out, ${home.length ? NUM[home.length] : 'none'} home.`}${left.length ? ` ${list(left.map(b => b.name))} on the rocks, and nobody lost.` : ''}${still.length ? ` ${list(still.map(b => b.name))} still coming in, by daylight.` : ''}`);
    }
  };
  S.tick(); S.t = 0;
  return S;
}
const api = { createNight, clock, NIGHT, DT, LAMP, COTTAGE, LANDING, QUAY, ROCKS, LOBE, stone };
if (node) module.exports = api; else root.Sea = api;
})(this);

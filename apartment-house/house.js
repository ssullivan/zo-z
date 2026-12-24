// One house, one night, twelve front doors. Sound goes through walls and stairs, smells go up, and nobody knows
// anything about a neighbour that has not reached them that way. No DOM.
(function (root) {
'use strict';
const node = typeof module !== 'undefined', { createTrain, STOPS, clock, NIGHT, DT } = node ? require('../night-train/train.js') : root.Train;
const M = 4 / 3 * DT, { min, max, abs, floor, round, sign, hypot } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'], num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1);
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Levels: -1 the cellar, 0 the hall, 1 to 4, 5 the attic. In a flat, u is the distance in pixels from its front door.
const LEFT = 219, RIGHT = 261, WELL = [222, 258], FOOT = 228, TURN = 252, FUSE = 32;
const doorX = h => h.side ? 255 : 225, flatX = (h, u) => h.side ? RIGHT + u : LEFT - u;
const stairX = l => { const f = l - floor(l); return f < .5 ? mix(FOOT, TURN, f * 2) : mix(TURN, FOOT, f * 2 - 1); };
const AT = { door: 4, chair: 15, piano: 32, desk: 27, tableA: 37, tableB: 49, window: 24, stove: 62, cot: 80, bed: 97 };

const NAMES = ['Otto', 'Beatrix', 'Casimir', 'Philippa', 'Anselm', 'Thea', 'Lorcan', 'Mirela', 'Hugo', 'Ottoline', 'Stefan', 'Winifred', 'Ignatius', 'Paloma', 'Reuben', 'Sylvie', 'Desmond', 'Kezia', 'Alfred', 'Ludmila', 'Gwen', 'Tomasz', 'Harriet', 'Elias', 'Roland', 'Imogen'], CATS = ['Admiral', 'Biscuit', 'Soot', 'Pickle', 'Mrs Pym', 'Turnip', 'Bishop'];
const COATS = [0xc23b3b, 0xe0a030, 0x3f8f7a, 0x5a6fb0, 0xb0508a, 0xd8d0c0, 0x7a9a3a, 0xd07040, 0x4a7fa0, 0x8a6bb0, 0xa8483a, 0x5f8f5a], HAIR = [0x2a2020, 0x5a3a24, 0xc89a50, 0xb8b4ac, 0x8a3a20, 0x3a2c3a], SKIN = [0xf0c49c, 0xd9a070, 0xb07850, 0x8a5a3c, 0xe8b890];
const ROWS = ['whose turn it was to write a letter', 'a window left open', 'the right way to hang a picture', 'a lost key', 'something said on Tuesday', 'whether to move away', 'the last of the marmalade'];
const KINDS = {
  student: { who: ['a piano student'], bed: 400 }, teacher: { who: ['who used to teach piano'], bed: 435 }, family: { who: ['a new father', 'a new mother'], bed: 365 }, cough: { who: ['in bed with a cough'], bed: 520 },
  cook: { who: ['who cooks for more people than there are'], bed: 425 }, couple: { who: ['a tram driver', 'a dressmaker'], bed: 445 }, waiting: { who: ['who is sitting up'], bed: 2000 }, wireless: { who: ['who listens to the wireless'], bed: 610 },
  writer: { who: ['who is writing a book'], bed: 640 }, cat: { who: ['who has a cat'], bed: 410 }, baker: { who: ['the baker'], bed: 185 }, caretaker: { who: ['the caretaker'], bed: 385 },
};
const REMEDY = { cook: 'a bowl of soup', waiting: 'honey and a lemon', teacher: 'a hot-water bottle', family: 'a bottle of cough mixture', wireless: 'a small glass of rum', couple: 'a thick scarf', student: 'some ginger', caretaker: 'a scuttle of coal' };

function createHouse(night) {
  const R = rng(night * 5381 + 29), rnd = (a, b) => a + R() * (b - a), pick = a => a[floor(R() * a.length)], shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const train = createTrain(night), sea = train.sea, village = train.village;
  const S = {
    night, train, sea, village, date: train.date, christmas: train.christmas, newYear: village.newYear, t: 0, done: false, log: [], events: [], people: [], homes: [], links: [], reasons: [], sources: [],
    stairLit: 0, stairHeld: false, dark: null, heat: 0, load: 0, trips: 0, locked: false, wire: 1, wrong: 0, phone: null, boiler: .6, air: { soup: new Float32Array(7), burnt: new Float32Array(7), bread: new Float32Array(7) },
    stats: { met: 0, visits: 0, unanswered: 0, passed: 0, woken: 0, fuses: 0 },
  };
  const say = text => S.log.push({ t: S.t, time: clock(S.t), text: text.trim() }), names = shuffle(NAMES), bold = S.christmas ? .7 : 1;

  // ---------- who lives where
  const upper = shuffle(['student', 'teacher', 'family', 'cough', 'cook', 'couple', 'waiting', 'wireless']), attic = shuffle(['writer', 'cat']);
  const plan = [['baker', 0, 0], ['caretaker', 0, 1], ...upper.map((k, i) => [k, 1 + (i >> 1), i & 1]), [attic[0], 5, 0], [attic[1], 5, 1]];
  plan.forEach(([kind, level, side], i) => {
    const h = { i, kind, level, side, people: [], ajar: false, swing: -99, years: 1 + floor(R() ** .9 * 24), lamp: false, bedLamp: false, wireless: 0, heater: ['waiting', 'writer', 'cough', 'teacher'].includes(kind), smell: { soup: 0, burnt: 0, bread: 0 }, noise: 0 }; S.homes.push(h);
    KINDS[kind].who.forEach((who, n) => { const p = { id: S.people.length, name: names.pop(), who, kind, home: i, first: n === 0, h: i, l: level, x: flatX(h, n ? AT.tableA : AT.chair), dir: 1, step: 0, moving: false, coat: pick(COATS), hair: pick(HAIR), skin: pick(SKIN), awake: true, q: [], act: null, pose: 'stand', busy: false,
      bed: KINDS[kind].bed + rnd(-18, 18), rise: kind === 'baker' ? 688 : rnd(845, 925), shy: rnd(.7, 1.7) * bold, deep: rnd(.24, .55), ears: {}, told: new Set(), hungry: ['writer', 'student'].includes(kind) ? 1 : 0, last: -99, errand: rnd(70, 320), supper: rnd(120, 190), nice: 0 }; h.people.push(p); S.people.push(p); });
  });
  const home = k => S.homes.find(h => h.kind === k), one = k => home(k).people[0], H = p => S.homes[p.home], label = S.label = h => h.people.map(p => p.name).join(' and ');
  const family = home('family'), couple = home('couple'), cook = home('cook'), student = home('student'), waits = one('waiting'), wireless = home('wireless'), keeper = one('caretaker'), baker = one('baker'), ill = one('cough'), catHome = home('cat');
  family.baby = { crying: false, next: rnd(150, 215), calm: 0, need: 20, bouts: 0 }; cook.pot = { ready: false, bowls: 9 }; couple.row = { at: rnd(165, 250), about: pick(ROWS), on: false, over: false, loud: 0 };
  const cat = S.cat = { cat: true, name: pick(CATS), x: flatX(catHome, 20), l: 5, h: catHome.i, home: catHome.i, dir: 1, step: 0, moving: false, q: [], out: false, wait: 0, next: rnd(110, 190), door: null, awake: true, tries: 0 };
  catHome.people[0].errand = cat.next + rnd(4, 30);
  for (const p of [couple.people[0], family.people[0], one('wireless')]) { p.h = -2; p.l = 0; p.back = rnd(30, 120); }

  // ---------- who is coming on the train
  const bound = train.people.filter(p => p.home === 9 && !p.small), rank = p => p.late ? 0 : /home|sister|for good/.test(p.why) ? 1 : 2, guest = S.guest = bound.slice().sort((a, b) => rank(a) - rank(b) || a.id - b.id)[0];
  const ERRAND = { 'meeting a new grandchild': 'family', 'starting a new job in the morning': 'baker', 'off to see an old teacher': 'teacher', 'answering a letter': 'writer', 'taking a present to a friend': 'cough', 'going to say sorry': 'couple', 'going to see a house': 'caretaker', 'returning a borrowed coat': 'wireless' };
  const calls = new Map([[guest, 'waiting']]); for (const p of bound) { const k = ERRAND[p.why]; if (p !== guest && k && ![...calls.values()].includes(k)) calls.set(p, k); }

  // ---------- getting about. Works out only the next step, so anyone can change their mind anywhere, even on the stairs
  const toward = (p, x, v) => { const d = x - p.x, s = v * DT; p.moving = true; p.dir = sign(d) || p.dir; p.step += s; if (abs(d) <= s) { p.x = x; p.moving = false; return true; } p.x += sign(d) * s; return false; };
  function nav(p, T) {
    const v = (p.cat ? 44 : p.hurry ? 40 : 25), here = S.homes[p.h];
    if (p.h === T.h && p.l === T.l) return toward(p, T.x, v);
    if (here) { if (toward(p, flatX(here, 0), v)) { swing(here); p.h = -1; p.x = doorX(here); if (!p.cat && !S.stairLit && !S.dark && R() < .3) press(); } return false; }
    if (p.l !== T.l) {
      const up = T.l > p.l; if (p.l === floor(p.l) && !toward(p, FOOT, v)) return false;
      const s = (p.cat ? .8 : p.hurry ? .62 : .42) * DT, was = p.l; let l = p.l + (up ? s : -s); if (up ? l >= T.l : l <= T.l) l = T.l; else if (floor(l) !== floor(was) && was !== floor(was)) l = round(l);
      const x = stairX(l); p.dir = sign(x - p.x) || p.dir; p.x = x; p.l = l; p.step += s * 60; p.moving = true; return false;
    }
    if (T.h >= 0) { const h = S.homes[T.h]; if (toward(p, doorX(h), v)) { swing(h); p.h = T.h; p.x = flatX(h, 0); } return false; }
    return toward(p, T.x, v);
  }
  const swing = h => { h.swing = S.t; S.events.push('door'); }, press = () => { S.stairLit = S.t + 7; S.events.push('switch'); };
  const openness = S.openness = h => h.ajar ? 1 : S.t - h.swing < 1.6 ? .8 : .12;
  const go = (h, u) => ({ go: { h: h.i, l: h.level, x: flatX(h, u) } }), landing = (l, x) => ({ go: { h: -1, l, x } }), act = (does, mins, more) => ({ does, mins, ...more }), then = f => ({ then: f });
  function follow(p) {
    const s = p.q[0]; p.moving = false; if (!s) { p.act = null; return; }
    if (s.from === undefined) { s.from = S.t; if (s.start) s.start(p); }
    p.act = s; p.pose = s.pose || 'stand'; let over;
    if (s.go) over = nav(p, s.go); else if (s.then) { p.q.shift(); s.then(p); return; } else over = s.until ? s.until(p, s) || S.t - s.from > (s.mins || 1e9) : S.t - s.from >= s.mins;
    if (over && p.q[0] === s) { p.q.shift(); if (s.end) s.end(p); }
  }
  const set = (p, ...q) => { p.q = q.flat().filter(Boolean); p.moving = false; };
  const free = p => p.awake && !p.busy && p.h !== -2 && !p.guest;

  // ---------- what neighbours are to one another
  const key = (a, b) => a < b ? a * 100 + b : b * 100 + a, known = new Set(), knows = S.knows = (a, b) => a === b || known.has(key(a, b));
  function meet(a, b, how) { if (a.home === undefined || b.home === undefined || a.home < 0 || b.home < 0 || knows(a.home, b.home)) return false; known.add(key(a.home, b.home)); S.links.push({ a: a.home, b: b.home, t: S.t, how }); S.stats.met++; S.events.push('met'); return true; }
  const way = (p, h) => h.level > p.l ? 'up' : h.level < p.l ? 'down' : 'across the landing';
  function through(p, h) { const a = H(p); return a.side === h.side && abs(a.level - h.level) === 1 ? a.level > h.level ? 'through the floor' : 'through the ceiling' : a.level === h.level ? 'across the landing' : a.level > h.level ? 'up the stairs' : 'down the stairs'; }
  function apart(a, b) { const d = abs(a.level - b.level), y = min(a.years, b.years); if (y < 2 || (S.aparts = (S.aparts || 0) + 1) > 6) return ''; return `They had lived ${d === 0 ? 'across the landing from each other' : d === 1 ? 'one floor apart' : `${num(d)} floors apart`} for ${num(y)} years.`; }

  // Go to a door and knock. Whoever is up answers it. `scene` says what happens next; nothing happens if nobody comes.
  function visit(p, h, line, scene, more = {}) {
    p.busy = true; p.last = h.visited = S.t; p.visiting = h.i; if (!p.guest) S.stats.visits++; if (line) say(line.replace(/(across the landing.*) across the landing/, '$1')); let host = null, turn = false;
    set(p, landing(h.level, doorX(h)), { does: 'knock', start() { S.events.push('knock'); if (more.loud) for (const q of h.people) if (q.h === h.i && !q.awake) rouse(q); }, until(p, s) {
      if (!host || host.answering !== p) { host = h.people.filter(q => q.h === h.i && free(q)).sort((a, b) => abs(a.x - doorX(h)) - abs(b.x - doorX(h)))[0]; if (host) { host.busy = true; host.answering = p; set(host, go(h, AT.door), { does: 'door', mins: 30, end: q => { q.busy = false; q.answering = null; } }); } }
      if (host && host.act && host.act.does === 'door') { turn = true; return true; } return S.t - s.from > (p.guest ? 24 : 9);
    } }, then(p => {
      if (!turn) { if (host) { host.busy = false; host.answering = null; host.q = []; } S.stats.unanswered++; if (more.none) more.none(p); else if (!p.guest) say(`${p.name} knocked for ${label(h)}. Nobody came to the door.`); return; }
      swing(h); host.answering = null; const first = meet(p, host, more.how || 'a knock at the door'); scene(p, host, first, h);
    }));
  }
  // The usual visit: in, sit at the table, talk, and home again.
  function sit(p, host, mins, during, after) { const h = H(host); host.busy = true; host.act = null; set(host, go(h, AT.tableB), act('talk', mins, { pose: 'sit', dir: h.side ? -1 : 1 }), then(q => { q.busy = false; })); set(p, go(h, AT.tableA), then(during || (() => {})), act('talk', mins, { pose: 'sit', dir: h.side ? 1 : -1 }), then(q => { if (after) after(q); if (!q.q.length) q.busy = false; })); }

  // ---------- what comes through the walls
  const structure = (a, b) => { const d = abs(a.level - b.level); return a.side === b.side ? d === 0 ? 1 : d === 1 ? .42 : d === 2 ? .13 : .03 : d === 0 ? .14 : d === 1 ? .06 : .02; };
  const carries = S.carries = (s, h) => s.h >= 0 ? s.h === h.i ? 1 : min(1, structure(S.homes[s.h], h) + openness(S.homes[s.h]) * openness(h) * .62 * .84 ** abs(S.homes[s.h].level - h.level)) : (.10 + .8 * openness(h)) * .84 ** abs(s.l - h.level);
  function listenIn(dt) {
    const src = S.sources = [], add = (kind, h, vol, l) => src.push({ kind, h, vol, l });
    for (const p of S.people) if (p.act && p.act.sound && p.h !== -2) add(p.act.sound, p.h, p.act.vol, p.l);
    if (family.baby.crying) add('cry', family.i, .85); if (wireless.wireless) add(S.carol ? 'carol' : 'wireless', wireless.i, wireless.wireless); if (couple.row.on) add('row', couple.i, .72); if (S.phone && S.phone.ringing) add('phone', -1, .9, 0); if (cat.mewing) add('mew', cat.h, .62, cat.l);
    for (const h of S.homes) { h.noise = 0; for (const s of src) if (s.h === h.i) h.noise = max(h.noise, s.vol); }
    for (const p of S.people) {
      if (p.h < 0 || p.guest) continue; const h = S.homes[p.h];
      for (const s of src) {
        const v = s.vol * carries(s, h); if (!p.awake) { if (v > p.deep && !(s.kind === 'cry' && p.kind === 'family' && family.people.some(q => q.awake && q.h === family.i)) && s.kind !== 'song' && s.kind !== 'carol') { rouse(p); p.deep += .1; if (s.h !== p.home) S.stats.woken++; } continue; }
        if (s.h === p.home || p.h !== p.home || v < .07 + h.noise * .16) continue; const k = s.kind + (s.h >= 0 ? s.h : ''); p.ears[k] = (p.ears[k] || 0) + v * dt; if (p.awake) hear(p, s, p.ears[k]);
      }
    }
  }
  const lit = h => h.people.some(p => p.h === h.i && p.awake && !p.busy);
  // `need` is how long it takes for somebody to stop pretending they have not heard: loudness times minutes, more for the shy
  function reason(p, h, kind, amount, need) { if (amount < need * p.shy || !free(p) || p.told.has(kind + h.i) || S.t - p.last < 30 || !lit(h) || S.dark || S.t - (h.visited ?? -99) < 45 || (h.callers || 0) > 2) return false; p.told.add(kind + h.i); h.callers = (h.callers || 0) + 1; S.reasons.push({ who: p.name, home: h.i, kind, amount, t: S.t }); return true; }
  function hear(p, s, sum) {
    const h = S.homes[s.h];
    if (s.kind === 'piano' && p.kind === 'teacher' && reason(p, h, 'piano', sum, 8)) { const n = S.wrong; return visit(p, h, `${p.name}, ${p.who}, had heard the same wrong note ${n > 20 ? 'more than twenty' : num(max(2, n))} times ${through(p, h)}. ${p.name} went ${way(p, h)} and knocked.`, (p, q) => sit(p, q, 24, () => { q.lesson = true; set(q, go(h, AT.piano), act('lesson', 24, { pose: 'sit', sound: 'piano', vol: .5, dir: h.side ? -1 : 1 }), then(q => { q.busy = false; })); say(`${p.name} played the bar once, slowly. "It goes home there," ${p.name} said. ${apart(H(p), h)}`); }, () => { student.taught = S.t; say(`${q.name} played it through. It was right.`); })); }
    if (s.kind === 'cough' && REMEDY[p.kind] && !ill.better && !S.nursing && (p.kind !== 'cook' || cook.pot.ready && cook.pot.bowls) && reason(p, h, 'cough', sum, 7)) { S.nursing = p; if (p.kind === 'cook') cook.pot.bowls--; const none = () => { S.nursing = null; ill.better = S.t; say(`${p.name} left ${REMEDY[p.kind]} outside the door.`); }; return visit(p, h, `${p.name} had been hearing somebody cough ${through(p, h)}, and took ${REMEDY[p.kind]} ${way(p, h)}.`, (p, q, first) => { p.carry = null; ill.better = S.t; if (first) say(`${q.name} had not spoken to anyone since Sunday, and talked for ${num(16)} minutes. ${apart(H(p), h)}`); sit(p, q, 16); }, { none }); }
    if (s.kind === 'cry' && S.t > 330 && ['waiting', 'teacher', 'wireless', 'writer', 'cook', 'cat'].includes(p.kind) && family.baby.crying && reasonCry(p, sum)) return visit(p, h, `${p.name} was up anyway, heard the baby ${through(p, h)}, and went to see.`, (p, q) => { say(`${p.name} offered to walk up and down with the baby. ${label(h)} fell asleep where they were.`); set(p, go(h, AT.cot), act('rock', 34, { until: () => !family.baby.crying && S.t - S.rocking > 26, start: () => { S.rocking = S.t; } }), then(p => { family.baby.next = 2000; p.busy = false; say(`${p.name} put the baby down asleep, turned out the light and closed the door quietly.`); })); for (const z of h.people) if (z.h === h.i) { z.busy = false; z.bed = min(z.bed, S.t); z.rest = true; set(z, go(h, AT.bed + (z.first ? 0 : 7)), nap(z)); } }, { none: () => {} });
    if (s.kind === 'row' && couple.row.on && reason(p, h, 'row', sum, 9)) return visit(p, h, `${p.name} could hear ${label(h)} arguing ${through(p, h)}, and went ${way(p, h)} to borrow some sugar. There was sugar at home.`, (p, q) => { endRow(); for (const z of h.people) if (z !== q) z.q = []; say(`${label(h)} stopped arguing to look for the sugar, and then could not remember who had been winning.`); sit(p, q, 14); });
    if (s.kind === 'typing' && S.t > 290 && ['cook', 'wireless', 'waiting', 'teacher', 'couple', 'cat', 'student'].includes(p.kind) && reason(p, h, 'typing', sum, 13)) { const soup = p.kind === 'cook' && cook.pot.bowls; if (soup) cook.pot.bowls--; return visit(p, h, `${p.name} had wondered about the tapping ${through(p, h)}, and went ${way(p, h)} to see${soup ? ', with a bowl of soup' : ''}.`, (p, q) => { q.hungry = 0; say(q.asked ? `${q.name} read ${p.name} a page of the book out loud. ${p.name} asked for the next one.` : `It was ${q.name}, writing a book. ${p.name} asked what happens in it, and nobody had asked before.`); q.asked = true; sit(p, q, 18); }); }
    if (s.kind === 'steps' && S.t > 250 && reason(p, h, 'steps', sum, 5)) return visit(p, h, `Somebody had been walking up and down ${through(p, h).replace('through the floor', 'downstairs').replace('through the ceiling', 'overhead').replace('up the stairs', 'overhead').replace('down the stairs', 'somewhere below')} ${S.t > 470 ? 'half the night' : 'all evening'}. ${p.name} went ${way(p, h)} to ask if anything was wrong.`, company);
    if (s.kind === 'wireless' && ['teacher', 'cat', 'waiting', 'student', 'writer', 'cough'].includes(p.kind) && p.kind !== 'cough' && reason(p, h, 'wireless', sum, 10)) return visit(p, h, `${p.name} had been following the wireless ${through(p, h)} and missing every third word, and went ${way(p, h)} to ask how it ended.`, (p, q) => { say(`${q.name} turned a second chair towards the wireless.`); sit(p, q, 26, null, () => news(p)); });
    if (s.kind === 'mew' && s.h < 0 && sum > .3 && free(p) && cat.sitting === p.home) { p.busy = true; cat.sitting = null; set(p, go(H(p), AT.door), then(() => { swing(H(p)); cat.q = [go(H(p), AT.bed - 6)]; cat.asleep = 0; H(p).cat = S.t; if (!cat.lodged) { cat.lodged = true; say(`${p.name} opened the door to nobody, and ${cat.name} the cat walked in underneath.`); } }), act('door', 2), then(p => { p.busy = false; })); return; }
    if (s.kind === 'call' && s.h < 0 && H(p).cat && sum > .3 && free(p)) { const o = catHome.people[0]; if (o.h === -1 && o.act && o.act.does === 'calling') return handOver(p, o); }
    if (s.kind === 'phone' && S.phone.ringing && !S.phone.taker && free(p) && sum > .5) { S.phone.taker = p; p.busy = true; p.hurry = true; set(p, landing(0, 250), then(answer)); return; }
    if ((s.kind === 'song' || s.kind === 'carol') && sum > 1.2 && !p.nice) { p.nice = S.t; S.listeners = (S.listeners || 0) + 1; if (p.kind === 'couple' && couple.row.on) { endRow(); say(`${label(H(p))} stopped arguing, because ${s.kind === 'song' ? 'somebody was playing the piano, and playing it well' : 'they could hear singing'}.`); } }
  }
  const reasonCry = (p, sum) => { if (sum < 4 * p.shy || !free(p) || p.told.has('cry') || S.dark || S.nurse) return false; p.told.add('cry'); S.nurse = p; S.reasons.push({ who: p.name, home: family.i, kind: 'cry', amount: sum, t: S.t }); return true; };
  function company(p, q) { say(q.asked ? `${q.name} was still waiting for ${guest.name}. ${p.name} said the train was probably just slow, and stayed for tea.` : `${q.name} was waiting for ${guest.name}, who was on the night train. ${p.name} stayed and waited too, for a while.`); q.asked = true; sit(p, q, 26, null, () => news(p, true)); }
  function endRow() { const r = couple.row; r.on = false; r.over = true; }
  function handOver(p, o) { p.busy = o.busy = true; const h = H(p); h.cat = 0; swing(h); const first = meet(p, o, `${cat.name} the cat`); say(`${o.name} found ${cat.name} at ${label(h)}'s, asleep on the bed.${first ? ` ${cat.name} had known them for years.` : ''}`); set(p, go(h, AT.door), act('door', 6), then(p => { p.busy = false; })); set(o, landing(h.level, doorX(h)), act('chat', 6), go(catHome, AT.chair), then(o => { o.busy = false; })); cat.out = false; cat.q = [go(catHome, 20)]; cat.next = S.t + 400; }
  const news = (p, dull) => { const boats = sea.boats.filter(b => b.state === 'home').length; if (p.kind === 'wireless' && !p.news) { p.news = true; say(train.digging ? `${p.name} had it from the wireless that the train was stuck in snow past Summit, and being dug out.` : `${p.name} said there was nothing on the wireless about the train, which is how it sounds when a train is all right.`); } else if (!dull && !S.boatNews && boats) { S.boatNews = true; say(`The wireless said ${boats === 6 ? 'all six boats were' : boats === 1 ? 'one boat was' : `${num(boats)} boats were`} in at the lighthouse.`); } };

  // ---------- smells: into the flat, out under the door, up the stairs
  function smells(dt) {
    const out = home('baker'); if (cook.people[0].act && cook.people[0].act.does === 'soup') cook.smell.soup += .055 * dt; else if (cook.pot.ready && cook.pot.bowls > 2 && S.t < 420) cook.smell.soup += .012 * dt; if (couple.burning) couple.smell.burnt += .10 * dt; if (S.baking) out.smell.bread += .05 * dt;
    for (const k in S.air) { const a = S.air[k]; for (const h of S.homes) { const o = openness(h) * .22 * dt, d = (h.smell[k] - a[h.level + 1]) * min(.4, o); h.smell[k] = max(0, h.smell[k] - d) * (1 - .016 * dt); a[h.level + 1] = max(0, a[h.level + 1] + d * .8); } for (let l = 6; l > 0; l--) { const f = a[l - 1] * .10 * dt; a[l - 1] -= f; a[l] += f; } for (let l = 0; l < 7; l++) a[l] *= 1 - (l === 6 ? .035 : .008) * dt; }
    for (const p of S.people) {
      if (p.guest || p.h !== p.home) continue; const h = H(p), s = h.smell;
      if (p.kind !== 'cook' && p.awake && p.hungry && cook.pot.ready && cook.pot.bowls && s.soup > .035 * p.shy && !knows(p.home, cook.i) && reason(p, cook, 'soup', s.soup, 0)) { cook.pot.bowls--; visit(p, cook, `${p.name}, ${p.who}, had forgotten to eat. The smell of soup came up from somewhere, and ${p.name} followed it ${way(p, cook)}.`.replace('came up from', cook.level > h.level ? 'came down from' : 'came up from'), (p, q) => { p.hungry = 0; say(q.asked ? `${q.name} said there was plenty, and for once there were people to give it to.` : `${q.name} already had a second bowl out, and had put one out every night. ${apart(H(p), cook)}`); q.asked = true; sit(p, q, 20); }, { how: 'the smell of soup' }); }
      if (p.kind !== 'couple' && p.awake && couple.smoke && s.burnt > .05 * p.shy && !S.fireman && reason(p, couple, 'burnt', s.burnt, 0)) { S.fireman = p; p.hurry = true; visit(p, couple, `${p.name} smelled burning, and ran ${way(p, couple)}.`, (p, q) => { p.hurry = false; if (couple.row.on) endRow(); for (const z of couple.people) if (z !== q) z.q = []; say(`It was only the supper. ${label(couple)} had been arguing about ${couple.row.about} and forgotten the pan. They all looked at it.`); sit(p, q, 15); }, { how: 'a burnt supper' }); }
      if (!p.awake && s.bread > .05 && S.t > 790 && p.kind !== 'baker') { rouse(p); p.bread = true; p.rise = min(p.rise, S.t); S.breadUp = (S.breadUp || 0) + 1; }
    }
  }

  // ---------- sleeping and waking
  const nap = p => act('sleep', 1e4, { pose: 'lie', start: p => { p.awake = false; p.slept = S.t; }, until: p => p.awake });
  function rouse(p) { p.awake = true; p.up = S.t; if (p.act && p.act.does === 'sleep') p.q = []; }
  const drop = p => { const h = H(p); return [go(h, AT.bed + (p.first ? 0 : 7)), act('bed', rnd(3, 9), { pose: 'lie', bedside: true }), nap(p)]; };

  // ---------- an evening at home
  const kettle = p => [go(H(p), AT.stove), act('kettle', 4, { load: 8 }), go(H(p), p.first ? AT.tableA : AT.tableB), act('tea', rnd(8, 16), { pose: 'sit' })];
  const errands = ['take the ashes down', 'see if there was any post', 'put the bottles out'];
  function idle(p) {
    const h = H(p), t = S.t, k = p.kind; p.busy = false; p.hurry = false; p.answering = null; p.candle = false;
    if (p.h !== p.home) return set(p, go(h, AT.door));
    if (S.dark && !p.lightless) { p.lightless = true; p.candle = true; }
    if (p.rest && t < p.rise) return set(p, go(h, AT.bed + (p.first ? 0 : 7)), nap(p));
    if (k === 'baker') return bakery(p);
    if (t >= p.bed && t < p.rise - 60 && !(p.up && t - p.up < 12)) return set(p, drop(p));
    if (t > 800 && t < p.rise && !p.bread) return set(p, drop(p));
    if (t >= 868 && !p.shopped && k !== 'cough' && k !== 'waiting' && (p.first || R() < .5)) { p.shopped = true; if (k !== 'caretaker' || true) return shop(p); }
    if (k === 'caretaker') { if (S.boiler < .35) return set(p, landing(-1, 160), act('stoke', 6, { end: () => { S.boiler = 1; } }), go(h, AT.chair)); if (t > 55 && !p.swept) { p.swept = true; return set(p, ...[0, 1, 2, 3, 4, 5].flatMap(l => [landing(l, 236), act('sweep', 2.6)]), go(h, AT.chair)); } }
    if (p.errand < t && t < 340) { p.errand = 1e4; const what = pick(errands); return set(p, landing(0, what[0] === 's' ? 250 : 238), act('errand', 1.5), go(h, AT.door)); }
    if (k === 'cook' && !cook.pot.ready) { if (t < 95) return set(p, go(h, AT.tableA), act('peel', 95 - t, { pose: 'sit' })); return set(p, go(h, AT.stove), { does: 'soup', load: 8, until: () => (cook.pot.done = (cook.pot.done || 0) + M) > 58, end: () => { cook.pot.ready = true; say(`${p.name} made soup for ten, laid the table for one, and stood the lid half off.`); } }); }
    if (p.supper < t && t < 330 && !h.supped && k !== 'cook' && !p.hungry) { h.supped = true; return set(p, go(h, AT.stove), act('fry', rnd(12, 20), { load: 7 }), go(h, AT.tableA), act('eat', 14, { pose: 'sit' })); }
    if (k === 'student' && t < 375) { const well = student.taught; if (R() < .7) return set(p, go(h, AT.piano), act('piano', rnd(18, 34), { pose: 'sit', sound: well ? 'song' : 'piano', vol: .8, dir: h.side ? -1 : 1 })); }
    if (k === 'writer' && t > 45) return set(p, go(h, AT.desk), act('typing', rnd(25, 60), { pose: 'sit', sound: 'typing', vol: .5, dir: h.side ? -1 : 1 }), R() < .5 ? kettle(p) : [go(h, AT.window), act('look', 7)]);
    if (k === 'cough') { if (ill.better && S.t - ill.better > 24) { p.bed = 0; if (!p.settled) { p.settled = true; say(`${p.name} slept, for the first time since Thursday.`); } return set(p, drop(p)); } return set(p, R() < .15 ? kettle(p) : [], go(h, AT.bed), act('cough', rnd(8, 15), { pose: 'lie', sound: ill.better ? null : 'cough', vol: .55, bedside: true }), act('lie', rnd(4, 9), { pose: 'lie', bedside: true })); }
    if (k === 'waiting') { if (S.message) return set(p, drop(p)); if (t > 230 && R() < .55) { const a = go(h, 14), b = go(h, 60), w = x => ({ ...x, sound: 'steps', vol: .36, does: 'pace' }); return set(p, ...Array.from({ length: 6 }, (_, i) => w(i % 2 ? go(h, 60) : go(h, 14)))); } return set(p, go(h, AT.window), act('look', rnd(6, 16)), R() < .3 && t < 700 ? kettle(p) : [go(h, AT.chair), act(t > 560 ? 'doze' : 'read', rnd(10, 24), { pose: 'sit' })]); }
    if (k === 'cat' && cat.out && t - cat.out > 45 && t < 400 && !p.searched) { p.searched = true; say(`${p.name} could not find ${cat.name}, and went out on the stairs to call.`); const l = [5, 4, 3, 2, 1, 0]; return set(p, ...l.flatMap(l => [landing(l, 236), act('calling', 3.4, { sound: 'call', vol: .62 })]), go(h, AT.chair)); }
    if (h.cat && t - h.cat > 34 && k !== 'cat' && cat.h === h.i && lit(catHome) && !S.dark) { h.cat = 0; cat.q = [go(catHome, 20)]; cat.out = false; cat.next = t + 400; return visit(p, catHome, `${p.name} read the name on ${cat.name}'s collar and carried the cat ${way(p, catHome)}.`, (p, q, first) => { if (first) say(`${q.name} had been about to go out and call. They compared notes on ${cat.name}, who keeps two names and at least two suppers.`); sit(p, q, 14); }, { how: `${cat.name} the cat`, none: () => {} }); }
    const r = R(); if (r < .2) return set(p, kettle(p)); if (r < .3 && t < 300) return set(p, go(h, AT.tableB), act('iron', 11, { load: 6 })); if (r < .5) return set(p, go(h, AT.window), act('look', rnd(4, 9)));
    set(p, go(h, p.first ? AT.chair : AT.tableB), act('read', rnd(14, 34), { pose: 'sit' }));
  }
  function bakery(p) {
    const h = H(p), t = S.t; if (t < 115) { h.shop = true; return set(p, go(h, 12), act('serve', 115 - t)); } if (h.shop && t < 300) { h.shop = false; return set(p, kettle(p)); }
    if (t < 680) return set(p, drop(p)); if (!h.baked) { h.baked = true; say(`${p.name} the baker got up and lit the oven.`); return set(p, go(h, AT.tableB), act('knead', 62, { pose: 'stand' }), go(h, AT.stove), { ...act('bake', 90), start: () => { S.baking = true; }, end: () => { S.loaves = true; } }, then(() => { h.shop = true; h.open = true; say(`The bakery opened. The smell had already gone ${S.breadUp > 1 ? `up the stairs and woken ${num(S.breadUp)} people` : 'up the stairs'}.`); })); }
    S.baking = t < 900; return set(p, go(h, 12), act('serve', 20));
  }
  const queue = () => S.people.filter(p => p.act && p.act.does === 'queue');
  function shop(p) {                                         // in the queue, only a mutual friend makes an introduction
    const h = home('baker'); p.busy = true; set(p, go(h, 24 + (p.id * 7) % 34), act('queue', rnd(9, 16), { start(p) { meet(p, baker, 'a loaf of bread'); const here = queue().filter(q => q !== p && q.home !== p.home); for (const q of here) if (!knows(p.home, q.home)) { const mutual = here.find(z => z !== q && knows(z.home, p.home) && knows(z.home, q.home) && z.kind !== 'baker'); if (mutual && meet(p, q, `${mutual.name} introduced them`)) { S.intro = (S.intro || 0) + 1; if (S.intro < 4) say(`In the queue for bread, ${mutual.name} introduced ${p.name} to ${q.name}.`); } } } }), then(p => { p.busy = false; }), go(H(p), AT.tableA), act('eat', 12, { pose: 'sit' }));
  }

  // ---------- the baby, the argument, the cat
  function household() {
    const b = family.baby, t = S.t; if (!b.crying && t > b.next && t < 930) { b.crying = true; b.calm = 0; b.need = rnd(16, 30); b.bouts++; }
    if (b.crying) {
      const arms = S.people.filter(p => p.h === family.i && p.act && p.act.does === 'rock'); for (const p of arms) b.calm += M * (p.kind === 'family' ? 1 : 1.5); const tune = S.sources.find(s => s.kind === 'song' && s.vol * carries(s, family) > .1); if (tune && arms.length) b.calm += M;
      if (b.calm > b.need) { b.crying = false; b.next = S.nurse && S.t - S.rocking < 60 ? 2000 : t + rnd(105, 175); if (tune && !b.tuned) { b.tuned = true; say('The baby stopped crying to listen to the piano.'); } }
      else if (!arms.length && !S.people.some(p => p.visiting === family.i && p.busy)) { const p = family.people.filter(free).sort((a, c) => (a.turns || 0) - (c.turns || 0))[0]; if (p) { p.turns = (p.turns || 0) + 1; set(p, go(family, AT.cot), act('rock', 60, { until: () => !b.crying })); } }
    }
    const r = couple.row, [a, c] = couple.people; if (!r.on && !r.over && t > r.at && [a, c].every(p => p.h === couple.i && free(p))) { r.on = true; r.from = t; r.loud = 0; couple.burning = !couple.supped; couple.supped = true; say(`${a.name} and ${c.name} began to argue about ${r.about}.`); set(a, go(couple, AT.tableA), act('argue', 70, { until: () => !r.on, dir: couple.side ? 1 : -1 })); set(c, go(couple, AT.stove - 6), act('argue', 70, { until: () => !r.on, dir: couple.side ? -1 : 1 })); }
    if (couple.burning && t - r.from > 14) { couple.smoke = true; if (t - r.from > 30 || !r.on) couple.burning = false; }
    if (r.on && t - r.from > 62) { endRow(); r.sulk = true; say(`${c.name} went and sat on the stairs.`); set(c, landing(couple.level, 240), act('sulk', 34, { pose: 'sit' }), go(couple, AT.tableB), then(() => { say(`${c.name} came back in. ${a.name} had made tea.`); })); set(a, go(couple, AT.chair), act('read', 25, { pose: 'sit' }), kettle(a)); }
    // the cat goes where it is warm, where a door is open, or where somebody might be persuaded
    if (cat.h === catHome.i && !cat.out && t > cat.next && t < 330 && (openness(catHome) > .5)) { cat.out = t; cat.q = []; cat.tries = 0; } cat.mewing = false;
    if (cat.q.length) follow(cat); else if (cat.out && cat.h === -1 || cat.out && cat.h === catHome.i) {
      if (cat.sitting != null) { cat.mewing = floor(t * 1.3) % 3 === 0; const h = S.homes[cat.sitting]; if (h.ajar) { cat.q = [go(h, AT.bed - 6)]; h.cat = t; cat.sitting = null; } else if (t - cat.sat > 20) cat.sitting = null; }
      else { const open = S.homes.filter(h => h.ajar && h !== catHome), h = open.length ? pick(open) : pick(S.homes.filter(h => h !== catHome && h.kind !== 'baker')); if (cat.tries++ > 6) { cat.out = false; cat.q = [go(catHome, 20)]; cat.next = t + 200; } else cat.q = [landing(h.level, doorX(h)), then(() => { cat.sitting = h.i; cat.sat = S.t; })]; }
    }
  }

  // ---------- the wiring
  function wiring() {
    for (const h of S.homes) { const here = S.people.filter(p => p.h === h.i), up = here.filter(p => p.awake); h.bedLamp = !S.dark && up.some(p => p.act && (p.act.bedside || p.act.does === 'rock')); h.lamp = !S.dark && (up.some(p => !(p.act && (p.act.bedside || p.act.does === 'rock'))) || (h.kind === 'family' && up.length > 0 && !h.bedLamp)); h.window = h.kind === 'waiting' && !S.arrived && !S.message; }
    const w = wireless.people[0], home = w.h === wireless.i && w.awake; S.carol = village.singing; wireless.set = home && !S.dark; wireless.wireless = !wireless.set ? 0 : S.carol ? .72 : S.t < 375 ? .46 : 0;
    if (S.carol && wireless.set && !S.caroled) { S.caroled = true; say(`${w.name} found the singing from Lamplight on the wireless, and turned it up.`); }
    let load = 0; for (const h of S.homes) { load += (h.lamp ? .6 : 0) + (h.bedLamp ? .4 : 0) + (h.window ? .4 : 0); if (h.heater && S.homes[h.i].people.some(p => p.h === h.i && p.awake)) load += h.ajar ? 3.2 : 1.8; } if (wireless.set) load += .8; if (S.stairLit) load += .6; for (const p of S.people) if (p.act && p.act.load && p.h >= 0) load += p.act.load;
    S.load = S.dark ? 0 : load; S.heat += ((S.load / (S.wire * FUSE)) ** 2 - S.heat) * M / 2.6; if (S.heat > 1 && S.t > 65) S.trip();
    if (S.dark) mend(); if (S.stairLit && S.t > S.stairLit && !S.stairHeld) S.stairLit = 0; if (S.stairHeld && !S.dark) S.stairLit = S.t + 7; if (S.dark) S.stairLit = 0;
  }
  S.trip = by => {
    if (S.dark || S.done || by && S.locked) return false; S.heat = 0; S.stats.fuses++; if (by) S.trips++; S.events.push('fuse'); for (const h of S.homes) h.lamp = h.bedLamp = false; const on = []; for (const p of S.people) if (p.act && p.act.load) on.push({ kettle: 'a kettle', soup: "the soup", fry: 'a frying pan', iron: 'an iron' }[p.act.does]);
    say(by ? 'You pulled the fuse. Every light in the house went out.' : `The fuse blew${on.length ? `. It had been carrying ${list([...new Set(on)])}${on.length > 1 ? ' and' : ', and'} every lamp in the house` : ''}.`.replace(/ and ([^,.]*) and every/, ', $1 and every')); S.dark = { by, from: S.t, need: rnd(9, 15), crew: null }; gather('dark'); return true;
  };
  // Everybody who is awake looks out to see whether it is only them.
  function gather(what) {
    const up = S.people.filter(p => free(p) && p.h === p.home && !(p.kind === 'cough') && (p.kind !== 'baker' || S.t < 200) && p.act && !(p.act.does === 'rock') && !(p === keeper && what === 'dark')), out = up.filter(p => R() < (what === 'dark' ? .82 : 1) / max(.8, p.shy * .8)); if (out.length < 2) { for (const p of up) p.candle = what === 'dark'; S.party = null; return; }
    const lv = out.map(p => p.l).sort((a, b) => a - b), G = lv[lv.length >> 1], party = S.party = { what, l: G, people: out.filter(p => abs(p.l - G) <= 2), from: S.t, met: false, until: S.t + 26 };
    party.people.forEach((p, i) => { p.busy = true; p.candle = what === 'dark'; const x = 232 + (i % 4) * 6, l = G; set(p, act('fumble', rnd(.5, 3)), landing(l, x), act('party', 60, { pose: i % 3 === 1 ? 'sit' : 'stand', until: () => !S.party, end: p => { p.busy = false; p.spoke = S.t; } })); p.spot = i; });
    for (const p of up) if (!party.people.includes(p)) p.candle = what === 'dark';
  }
  function gathering() {
    const g = S.party; if (!g) return; const here = g.people.filter(p => p.act && p.act.does === 'party');
    if (!g.met && S.t - g.from > 9 && here.length > 1) { g.met = true; const by = here.slice().sort((a, b) => a.home - b.home), fresh = new Set(); for (let i = 0; i < by.length; i++) for (const j of [i + 1, i + 2]) if (j < by.length && meet(by[i], by[j], g.what === 'dark' ? 'the night the lights went out' : 'midnight on the stairs')) { fresh.add(by[i]); fresh.add(by[j]); } const far = fresh.size > 1 ? [...fresh] : null; say(`${list(here.map(p => p.name))} ${g.what === 'dark' ? 'came out with candles' : 'stood on the stairs at midnight and wished each other a good year'}.${far ? ` ${far.length === 2 ? 'Two' : cap(num(far.length))} of them had never spoken. ${far[0].home !== far[1].home ? apart(H(far[0]), H(far[1])).replace('They', `${far[0].name} and ${far[1].name}`) : ''}` : ''}`.trim()); }
    if (S.t > g.until && !(g.what === 'dark' && S.dark)) S.party = null;
  }
  function mend() {
    const d = S.dark; if (!d.crew && S.t - d.from > 2) {
      if (keeper.awake && free(keeper)) { d.crew = keeper; keeper.busy = true; keeper.candle = true; set(keeper, landing(-1, 243), act('fuse', d.need), then(fixed)); }
      else if (!keeper.awake && S.t - d.from > 7) { const p = S.party && S.party.people.filter(p => p.act && p.act.does === 'party').sort((a, b) => a.l - b.l)[0]; if (p) { d.crew = p; S.party.people = S.party.people.filter(q => q !== p); say(`${p.name} went down to wake ${keeper.name}, the caretaker.`); set(p, landing(0, doorX(H(keeper))), act('knock', 3), then(p => { rouse(keeper); meet(p, keeper, 'the night the lights went out'); keeper.busy = true; keeper.candle = true; set(keeper, landing(-1, 243), act('fuse', d.need), then(fixed)); set(p, landing(-1, 256), act('hold', 60, { until: () => !S.dark, end: p => { p.busy = false; } })); })); } else if (S.t > 800 || S.t - d.from > 120) { rouse(keeper); } }
    }
    if (d.crew && S.t - d.from > 70 && S.dark) fixed(keeper);
  }
  function fixed(p) { if (!S.dark) return; const m = round(S.t - S.dark.from); S.dark0 = S.dark; S.dark = null; S.events.push('light'); for (const q of S.people) { q.candle = false; q.lightless = false; } if (S.trips >= 3 && !S.locked) { S.locked = true; say(`${keeper.name} mended the fuse again, and this time put a padlock on the box.`); } else if (S.dark0 && !S.dark0.by && S.wire === 1) { S.wire = 1.4; say(`${keeper.name} mended the fuse after ${num(m)} minutes, with thicker wire.${S.party && S.party.met ? ' Nobody on the stairs went in straight away.' : ''}`); } else say(`${keeper.name} mended the fuse. It had been dark for ${num(m)} minutes${S.party && S.party.met ? ', and nobody on the stairs went in straight away' : ''}.`); if (S.party) S.party.until = S.t + 9; p.busy = false; }

  // ---------- the stairs
  const passed = new Set(), GREET = shuffle([(a, b) => `${a} said good evening to ${b} on the stairs. ${b} said it back.`, (a, b) => `${a} and ${b} both said "after you" on the stairs, and then neither went.`, (a, b) => `The light clicked on, and there were ${a} and ${b} on the same stair. They agreed about the weather.`, (a, b) => `${a} pressed the stair light again so that ${b} could finish a sentence.`, (a, b) => `${a} and ${b} met on the stairs. Each had thought the other lived somewhere else.`, (a, b) => `${b} dropped a key on the stairs and ${a} found it.`, (a, b) => `${a} knew ${b}'s footsteps, and now knew ${b}.`]);
  const greeting = (a, b) => GREET[(S.greeted = (S.greeted ?? -1) + 1) % GREET.length](a.name, b.name);
  function encounters() {
    const out = S.people.filter(p => p.h === -1 && p.l >= 0 && !p.guest && p.awake && (p.x > 218 && p.x < 262));
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const a = out[i], b = out[j]; if (a.home === b.home || abs(a.l - b.l) > .3 || knows(a.home, b.home) || [a, b].some(p => p.hurry || S.t - (p.spoke ?? -99) < 45 || p.act && ['party', 'knock', 'chat', 'hold', 'fuse'].includes(p.act.does)) || S.party) continue;
      const k = a.id * 100 + b.id; if (passed.has(k + (S.stairLit ? .5 : 0))) continue; passed.add(k + (S.stairLit ? .5 : 0));
      if (!S.stairLit) { S.stats.passed++; if (S.stats.passed <= 2) say(`${a.name} and ${b.name} passed on the stairs in the dark. Neither said anything.`); continue; }
      meet(a, b, 'the stairs'); const sat = a.act && a.act.does === 'sulk' ? a : b.act && b.act.does === 'sulk' ? b : null, o = sat === a ? b : a; say(sat ? `${o.name} found ${sat.name} sitting on the stairs, and sat down too.` : `${greeting(a, b)} ${apart(H(a), H(b))}`); a.spoke = b.spoke = S.t; for (const p of [a, b]) p.q.unshift(act('chat', 7, { pose: sat ? 'sit' : 'stand', face: p === a ? b : a }));
    }
  }
  function answer(p) { const f = S.phone; f.ringing = false; f.done = true; if (p === waits) { say(`${p.name} ran down and answered it. ${guest.name} had missed the train, was quite all right, and would come tomorrow.`); S.message = S.t; return set(p, act('phone', 7), go(H(p), AT.window)); } p.hurry = false; set(p, act('phone', 5), then(p => { visit(p, home('waiting'), `The telephone was for ${waits.name}: ${guest.name} had missed the train and would come tomorrow. ${p.name} took the message ${home('waiting').level > 0 ? 'up' : 'across'}.`, (p, q) => { S.message = S.t; sit(p, q, 10, null, () => say(`${waits.name} put the lamp out and slept.`)); }, { how: 'a telephone message' }); })); }
  function telephone() { if (guest.state === 'left' && !S.phone) S.phone = { at: S.t + 14, rings: 0, ringing: false }; const f = S.phone; if (!f || f.done) return; if (!f.ringing && S.t > f.at && f.rings < 3) { f.ringing = true; f.from = S.t; f.rings++; f.taker = null; say(f.rings === 1 ? 'The telephone in the hall began to ring.' : 'The telephone rang again.'); } if (f.ringing && !f.taker && S.t - f.from > 9) { f.ringing = false; f.at = S.t + 40; } if (f.ringing && S.t - f.from > 60) { f.ringing = false; f.at = S.t + 20; } }

  // ---------- the night train comes in
  function arrivals() {
    if (!train.finished) return; const since = S.t - train.finished; if (!S.coming) { S.coming = []; for (const [p, k] of calls) if (p.state !== 'left' && !p.over) S.coming.push([p, k]); const lost = train.people.filter(p => p.over && p.to === 9); S.coming.sort((a, b) => (a[1] !== 'waiting') - (b[1] !== 'waiting')); for (const p of lost.slice(0, 5)) S.coming.push([p, 'bread']); if (lost.length) S.strays = lost.length; }
    if (S.coming.length && since > 2 + (S.came || 0) * 2.2) { const [q, k] = S.coming.shift(); S.came = (S.came || 0) + 1; const p = { id: S.people.length, name: q.name, who: q.who, why: q.why, guest: true, from: q, home: -1, kind: 'guest', first: true, h: -1, l: 0, x: -6, dir: 1, step: 0, moving: false, coat: q.coat, hair: q.hair, skin: q.skin, hat: q.hat, bag: true, awake: true, q: [], act: null, pose: 'stand', shy: 1, deep: 1, ears: {}, told: new Set(), hurry: true, errand: 1e4, supper: 1e4 }; S.people.push(p); if (k === 'bread') { const b = home('baker'); set(p, go(b, 30 + (p.id * 5) % 26), act('queue', 90, { start: p => { if (!S.strayed) { S.strayed = true; say(`${p.name} came in with ${S.strays > 1 ? `${num(S.strays - 1)} other${S.strays > 2 ? 's' : ''} who had` : 'nobody, having'} slept past ${S.strays > 1 ? 'their stops' : `${STOPS[q.home].name}`} on the train, and ${baker.name} gave them breakfast.`.replace(`with nobody, having`, 'alone, having')); } } })); } else call(p, k); }
  }
  const LINES = {
    family: (p, h) => `${p.name} had come on the night train to meet a grandchild, and was handed the baby at the door.`, baker: (p, h) => `${p.name} was the baker's new help, straight off the train. ${baker.name} gave ${p.name} an apron.`, teacher: (p, h) => `${p.name} had come to see an old teacher. ${label(h)} remembered exactly which bar ${p.name} used to get wrong.`,
    writer: (p, h) => `${p.name} had come to answer ${label(h)}'s letter in person.`, cough: (p, h) => `${p.name} had brought ${label(h)} a present, and it was oranges.`, couple: (p, h) => `${p.name} had come a long way to say sorry to ${label(h)}, and said it on the doormat.`, caretaker: (p, h) => `${p.name} had come to see about a room. ${keeper.name} said it was a quiet house${S.links.length > 18 ? ', or had been until last night' : ''}.`, wireless: (p, h) => `${p.name} gave ${label(h)} back a coat borrowed long ago.`,
  };
  function call(p, k) {
    const h = home(k), stay = (p, q) => { const same = () => ({ until: () => false, pose: 'sit' }); q.busy = true; set(q, go(h, AT.tableB), act('talk', 1e4, { ...same(), dir: h.side ? -1 : 1 })); set(p, go(h, AT.tableA), act('talk', 1e4, { ...same(), dir: h.side ? 1 : -1 })); p.hat = false; };
    visit(p, h, '', (p, q) => { if (k === 'waiting') { S.arrived = S.t; const m = p.from.last !== undefined && train.people[p.from.last], n = S.links.filter(l => l.a === h.i || l.b === h.i).length; say(`${p.name} came up from the train${m ? `, full of a conversation with ${m.name}, ${m.who}` : ''}. ${q.name} put out the lamp in the window.${n > 2 ? ` ${q.name} had news too: ${num(n)} neighbours.` : ''}`); } else say(LINES[k](p, h)); stay(p, q); }, { loud: true, none: () => { say(`${p.name}, off the train, knocked for ${label(h)}. ${h.people.some(q => q.h === h.i) ? 'Nobody heard.' : 'They were down in the bakery, so that is where they met.'}`); if (k === 'waiting') S.arrived = S.t; set(p, go(home('baker'), 32), act('queue', 90)); } });
  }

  // ---------- a night
  S.ajar = i => { const h = S.homes[i]; h.ajar = !h.ajar; swing(h); return h.ajar; };
  S.light = () => { S.stairHeld = !S.stairHeld; if (!S.dark) S.stairLit = S.stairHeld ? S.t + 7 : 0; S.events.push('switch'); return S.stairHeld; };
  say(`Dusk. Twelve front doors, and nobody behind one has ever knocked on another.`);
  say(`${waits.name}, on ${['the ground floor', 'the first floor', 'the second floor', 'the third floor', 'the fourth floor'][H(waits).level]}, put a lamp in the window for ${guest.name}, ${guest.who}, who is coming on the night train.`);
  let beat = 0;
  S.tick = function () {
    if (S.done) return; S.t = min(NIGHT, S.t + M); train.tick(); S.trainEvents = train.events.slice(); train.events.length = 0; S.cloud = train.cloud; S.falling = train.falling; S.boiler = max(0, S.boiler - M / 420);
    if (++beat % 8 === 0) { listenIn(M * 8); smells(M * 8); encounters(); }
    for (const p of S.people) { if (p.h === -2) { if (S.t > p.back) { p.h = -1; p.x = p.id % 2 ? 486 : -6; p.back = 1e9; p.q = []; } else continue; } if (!p.awake && !p.rang && S.t >= p.rise) { p.rang = true; rouse(p); } if (!p.q.length && !p.guest) idle(p); follow(p); if (p.act && p.act.sound === 'piano' && p.act.does === 'piano') { p.note = (p.note || 0) + M; if (p.note > 5) { p.note = 0; S.wrong++; } } }
    household(); wiring(); gathering(); telephone(); arrivals();
    if (S.newYear && !S.midnight && S.t >= 480) { S.midnight = true; for (const p of S.people) if (!p.awake && p.kind !== 'family' && p.kind !== 'baker' && R() < .7) rouse(p); S.wish = S.t + 2; } if (S.wish && S.t > S.wish && !S.dark) { S.wish = 0; for (const p of S.people) if (p.awake && !p.act) idle(p); gather('midnight'); }
    if (S.t >= NIGHT) { S.done = true; const n = S.links.length, none = S.homes.filter(h => !S.links.some(l => l.a === h.i || l.b === h.i)); say(`Morning. ${n ? `${cap(num(n))} pair${n > 1 ? 's' : ''} of doors know each other that did not at dusk` : 'Nobody met anybody'}.${none.length ? ` Still strangers to everyone: ${list(none.map(label))}.` : ' Nobody here is a stranger to everyone.'}${S.arrived || S.message ? '' : ` The lamp in ${waits.name}'s window is still lit.`}`); }
  };
  return S;
}
const api = { createHouse, KINDS, AT, WELL, LEFT, RIGHT, FUSE, stairX, flatX, doorX, clock, DT, NIGHT };
if (node) module.exports = api; else root.House = api;
})(this);

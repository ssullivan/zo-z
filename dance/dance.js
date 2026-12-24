// What everybody is supposed to be doing, and on which beat. No DOM.
(function (root) {
'use strict';
const MOVES = ['beak', 'wings', 'tail', 'clap', 'swing', 'finale'], CALL = { beak: 'Beaks!', wings: 'Chicken wings!', tail: 'Shake that tail!', clap: 'Clap clap clap clap!', swing: 'Swing your neighbour!', finale: 'And breathe out!' }, PACE = [108, 122, 138, 158, 182], ROUND = 48, END = 14;
function createDance() {
  const D = { beat: -4, at: -4, round: 0, bpm: PACE[0], move: 'beak', called: null, until: 0, w: Object.fromEntries(MOVES.map(m => [m, 0])), rounds: 0, heat: 0, events: [] };
  // where we are in the tune: which round, how far in, and what is being danced
  D.place = beat => { if (beat < 0) return { move: 'beak', in: beat, round: 0 }; const all = PACE.length * ROUND + END, b = beat % all, round = Math.min(PACE.length - 1, Math.floor(b / ROUND)); if (b >= PACE.length * ROUND) return { move: 'finale', in: b - PACE.length * ROUND, round }; const k = b % ROUND; return k >= 32 ? { move: 'swing', in: k - 32, round } : { move: MOVES[Math.floor(k / 4) % 4], in: k % 4, round }; };
  D.call = move => { if (!CALL[move] || move === 'finale') return false; D.called = move; D.until = Math.ceil(D.beat) + 8; return true; };
  D.tick = dt => { const was = Math.floor(D.beat); D.beat += dt * D.bpm / 60; const p = D.place(D.beat); if (D.called && D.beat > D.until) D.called = null; D.round = p.round; D.bpm = PACE[p.round]; D.in = p.in; const next = D.called && p.move !== 'finale' ? D.called : p.move; if (next !== D.move) { D.move = next; D.events.push(next); } for (const m of MOVES) D.w[m] += ((m === D.move ? 1 : 0) - D.w[m]) * Math.min(1, dt * 11); D.heat += (Math.min(1, D.round / 4 * .8 + (D.move === 'finale' ? .4 : 0)) - D.heat) * Math.min(1, dt * 1.5); if (Math.floor(D.beat) !== was) D.events.push('beat'); };
  return D;
}
const api = { createDance, MOVES, CALL, PACE, ROUND, END }; if (typeof module !== 'undefined') module.exports = api; else root.Dance = api;
})(this);

// Bastard Backgammon: computer opponents.
//
// One positional evaluator (in "pip equivalents", higher is better for the
// player who just moved) and six skill levels that differ in noise, in what
// the evaluator knows and in how far they look:
//   super_easy  a random legal play
//   easy        counts blots instead of shots, lots of noise
//   normal      the full evaluator with a little noise
//   hard        the full evaluator, no noise
//   super_hard  + a one-ply look-ahead over the six best candidates: every
//               opponent roll with the opponent's best reply
//   insane      the same look-ahead over twelve candidates, sharper cube
// Bosses may additionally get "loaded dice" (see the game controller).

import { legalPlays, pipCount, isRace, BAR, OFF, ROLLS, checkerCount, opp, makeRng } from './rules.js';

export const SKILLS = ['super_easy', 'easy', 'normal', 'hard', 'super_hard', 'insane'];
const NOISE = { super_easy: 0, easy: 14, normal: 6, hard: 0, super_hard: 0, insane: 0 };

// ---------------------------------------------------------------- evaluator

const HOME_POINT = [0, 7, 9, 10, 12, 13, 11, 10, 3, 2, 1, 1, 1, 1, 1, 1, 1, 1, 2, 3, 6, 7, 4, 3, 2];
const ANCHOR = { 18: 2, 19: 3, 20: 7, 21: 8, 22: 4, 23: 3, 24: 2 };

/**
 * Hit exposure of player p's blots: the expected pips lost over the 36
 * opponent rolls (a roll that hits several blots counts the worst one).
 */
export function exposure(pos, p) {
  const me = pos[p];
  const o = opp(p);
  const them = pos[o];
  const blots = [];
  for (let i = 1; i <= 24; i++) if (me[i] === 1) blots.push(i);
  if (!blots.length) return 0;
  const hitters = [];
  for (let k = 25; k >= 1; k--) if (them[k]) hitters.push(k);
  const block = (j) => j >= 1 && j <= 24 && me[25 - j] >= 2; // opp point j blocked by me
  const oppOnBar = them[BAR] > 0;
  let total = 0;
  for (const { dice, w } of ROLLS) {
    const [a, b] = dice;
    let worst = 0;
    for (const i of blots) {
      const j = 25 - i; // the blot on the opponent's numbering
      const lost = 25 - i; // pips the blot has travelled
      if (lost <= worst) continue;
      let hit = false;
      for (const k of hitters) {
        if (k <= j) break;
        if (oppOnBar && k !== BAR && them[BAR] > 1) continue;
        const d = k - j;
        if (a === b) {
          for (let n = 1; n <= 4 && !hit; n++) {
            if (d !== a * n) continue;
            let ok = true;
            for (let m = 1; m < n; m++) if (block(k - a * m)) { ok = false; break; }
            hit = ok;
          }
        } else if (d === a || d === b) hit = true;
        else if (d === a + b && (!block(k - a) || !block(k - b))) hit = true;
        if (hit) break;
      }
      if (hit) worst = lost;
    }
    total += worst * w;
  }
  return total / 36;
}

/** Positional value for player p (pips; positive is good for p). */
export function evaluate(pos, p, opts = {}) {
  const o = opp(p);
  const me = pos[p];
  const them = pos[o];
  const myPips = pipCount(pos, p);
  const theirPips = pipCount(pos, o);
  const n = checkerCount(pos, p);
  if (me[OFF] === n) return 1000;
  if (them[OFF] === checkerCount(pos, o)) return -1000;
  let v = theirPips - myPips;
  if (isRace(pos)) {
    // a race: pips, plus a little for checkers off and smooth distribution
    v += (me[OFF] - them[OFF]) * 2.5;
    for (let i = 1; i <= 6; i++) if (me[i] > 3) v -= (me[i] - 3) * 0.6;
    for (let i = 1; i <= 3; i++) v -= me[i] * 0.3; // wasted pips deep in the board
    return v;
  }
  // made points, the bar point, anchors
  let prime = 0;
  let best = 0;
  let homeMade = 0;
  for (let i = 1; i <= 24; i++) {
    if (me[i] >= 2) {
      v += HOME_POINT[i];
      if (ANCHOR[i]) v += ANCHOR[i];
      if (i <= 6) homeMade++;
      prime++;
      if (prime > best) best = prime;
      if (me[i] > 4) v -= (me[i] - 4) * 1.2; // stacks
    } else prime = 0;
  }
  if (best >= 3) v += (best - 2) * (best - 2) * 2.2;
  // the opponent's structure counts against us
  let oprime = 0;
  let obest = 0;
  for (let i = 1; i <= 24; i++) {
    if (them[i] >= 2) { v -= HOME_POINT[i] * 0.85; oprime++; if (oprime > obest) obest = oprime; } else oprime = 0;
  }
  if (obest >= 3) v -= (obest - 2) * (obest - 2) * 2;
  // checkers on the bar
  v += them[BAR] * (4 + homeMade * homeMade * 0.9);
  v -= me[BAR] * 6;
  // blots
  if (opts.simple) {
    for (let i = 1; i <= 24; i++) if (me[i] === 1) v -= 2 + (25 - i) * 0.12;
  } else {
    v -= exposure(pos, p) * 0.95;
    // the opponent's blots in our home board are targets
    for (let i = 19; i <= 24; i++) if (them[i] === 1) v += 1.2;
  }
  // back checkers stuck behind a prime
  if (obest >= 4) for (let i = 18; i <= 25; i++) v -= me[i] * 1.5;
  v += (me[OFF] - them[OFF]) * 1.5;
  return v;
}

/** Rough chance that player p wins from this position with p on roll. */
export function winChance(pos, p, onRoll = true) {
  let v = evaluate(pos, p) + (onRoll ? 8 : -8);
  const avg = (pipCount(pos, 0) + pipCount(pos, 1)) / 2;
  const k = Math.max(6, avg * (isRace(pos) ? 0.075 : 0.12));
  if (v > 900) return 1;
  if (v < -900) return 0;
  return 1 / (1 + Math.exp(-v / k));
}

// ---------------------------------------------------------------- choosing

function score(play, p, skill, rng) {
  return evaluate(play.pos, p, { simple: skill === 'easy' }) + (rng() - 0.5) * 2 * NOISE[skill];
}

/** The opponent's best reply value (from p's point of view), averaged over all rolls. */
function lookAhead(pos, p) {
  const o = opp(p);
  let sum = 0;
  for (const { dice, w } of ROLLS) {
    const plays = legalPlays(pos, o, dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : dice);
    let best = -Infinity;
    if (!plays.length || !plays[0].steps.length) best = evaluate(pos, o);
    else for (const pl of plays) { const e = evaluate(pl.pos, o); if (e > best) best = e; }
    sum -= best * w;
  }
  return sum / 36;
}

/**
 * Choose the complete play for the player on turn.
 * @returns {{steps:[], pos}|null} null when nothing can be played.
 */
export function choosePlay(st, opts = {}) {
  const p = st.turn;
  const plays = legalPlays(st.pos, p, st.left);
  if (!plays.length || !plays[0].steps.length) return null;
  if (plays.length === 1) return plays[0];
  const skill = opts.skill || 'normal';
  const rng = opts.rng || Math.random;
  if (skill === 'super_easy') return plays[Math.floor(rng() * plays.length)];
  const ranked = plays.map((pl) => ({ pl, v: score(pl, p, skill, rng) })).sort((a, b) => b.v - a.v);
  if (skill !== 'super_hard' && skill !== 'insane') return ranked[0].pl;
  const width = skill === 'insane' ? 12 : 6;
  let best = ranked[0].pl;
  let bestV = -Infinity;
  for (const { pl } of ranked.slice(0, width)) {
    const v = lookAhead(pl.pos, p);
    if (v > bestV) { bestV = v; best = pl; }
  }
  return best;
}

/** A hint for the human: the hard evaluator's choice. */
export function hint(st) {
  return choosePlay(st, { skill: 'hard', rng: () => 0.5 });
}

// ---------------------------------------------------------------- the cube

const CUBE = {
  super_easy: { double: [0.9, 0.97], take: 0.05 },
  easy: { double: [0.8, 0.95], take: 0.12 },
  normal: { double: [0.7, 0.9], take: 0.2 },
  hard: { double: [0.68, 0.88], take: 0.24 },
  super_hard: { double: [0.67, 0.86], take: 0.25 },
  insane: { double: [0.66, 0.84], take: 0.26 },
};

/** Should player p (on roll, before rolling) double? */
export function shouldDouble(st, p, skill = 'normal', rng = Math.random) {
  const w = winChance(st.pos, p, true);
  const [lo, hi] = CUBE[skill].double;
  // weak players double on a whim now and then
  if (skill === 'super_easy' && rng() < 0.03) return true;
  // the match score matters: trailing badly, double earlier
  const need = st.matchLength - st.score[p];
  const theirNeed = st.matchLength - st.score[opp(p)];
  const shift = need > theirNeed + 2 ? -0.05 : 0;
  return w > lo + shift && w < hi;
}

/** Should player p take a double? */
export function shouldTake(st, p, skill = 'normal', rng = Math.random) {
  const w = winChance(st.pos, p, false);
  const t = CUBE[skill].take;
  if (skill === 'super_easy') return rng() < 0.7;
  // dropping would lose the match anyway: always take
  if (st.score[opp(p)] + st.cube.value >= st.matchLength) return true;
  return w >= t;
}

export { makeRng };

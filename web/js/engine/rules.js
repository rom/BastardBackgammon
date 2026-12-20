// Bastard Backgammon: the rules engine.
//
// Pure, DOM-free and deterministic for a given RNG, so the same code runs the
// game in the browser, the AI's look-ahead and the Node unit tests
// (web/js/engine/rules.test.mjs).
//
// Board representation
// ---------------------
// Each player sees the board from their own side: pos[p][i] is the number of
// player p's checkers on point i, counted in the direction p moves:
//   i = 24 .. 1   the points (p's home board is 1..6, the start is 24)
//   i = 25        the bar
//   i = 0         borne off
// Point i of one player is point 25 - i of the other. Player 0 is the human
// (or the bottom seat in the demo) and plays the light checkers.
//
// A step is {from, to, die, hit}; a play is the list of steps of one turn.
// The usual rules apply: enter from the bar first, use both dice when
// possible, otherwise the larger one, doubles play four times, bear off only
// with every checker home. Matches are played to N points with the doubling
// cube, the Crawford rule, gammons (2x) and backgammons (3x).
//
// Variants (only the starting position differs):
//   classic      15 checkers: 2 on 24, 5 on 13, 3 on 8, 5 on 6
//   nackgammon   15 checkers: 2 on 24, 2 on 23, 4 on 13, 3 on 8, 4 on 6
//   hypergammon   3 checkers: one each on 24, 23 and 22

export const VARIANTS = {
  classic: { start: { 24: 2, 13: 5, 8: 3, 6: 5 } },
  nackgammon: { start: { 24: 2, 23: 2, 13: 4, 8: 3, 6: 4 } },
  hypergammon: { start: { 24: 1, 23: 1, 22: 1 } },
};
export const VARIANT_IDS = Object.keys(VARIANTS);
export const BAR = 25;
export const OFF = 0;

// ---------------------------------------------------------------- RNG

// mulberry32: tiny, fast and plenty for dice.
export function makeRng(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  const rng = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.int = (n) => Math.floor(rng() * n);
  rng.die = () => 1 + Math.floor(rng() * 6);
  rng.state = () => s;
  return rng;
}

// ---------------------------------------------------------------- positions

export function startPosition(variant = 'classic') {
  const v = VARIANTS[variant] || VARIANTS.classic;
  const side = () => {
    const a = new Array(26).fill(0);
    for (const [pt, n] of Object.entries(v.start)) a[+pt] = n;
    return a;
  };
  return [side(), side()];
}

export const checkerCount = (pos, p) => pos[p].reduce((s, n) => s + n, 0);
export const opp = (p) => 1 - p;
/** Point i of player p seen from the other player. */
export const mirror = (i) => (i >= 1 && i <= 24 ? 25 - i : i);

/** Pip count: what player p still has to travel. */
export function pipCount(pos, p) {
  let s = 0;
  for (let i = 1; i <= 25; i++) s += i * pos[p][i];
  return s;
}

export const allHome = (pos, p) => {
  for (let i = 7; i <= 25; i++) if (pos[p][i]) return false;
  return true;
};

/** The highest point player p still occupies (0 when everything is off). */
export function highest(pos, p) {
  for (let i = 25; i >= 1; i--) if (pos[p][i]) return i;
  return 0;
}

/** True when the armies have passed each other: a pure race. */
export function isRace(pos) {
  // player 1's checker on its point j stands on player 0's point 25 - j;
  // the armies still meet while player 0's rearmost checker is above it
  return highest(pos, 0) + highest(pos, 1) <= 25;
}

export const posKey = (pos) => pos[0].join(',') + '|' + pos[1].join(',');
export const clonePos = (pos) => [pos[0].slice(), pos[1].slice()];

// ---------------------------------------------------------------- steps

/** Is point i (player p's numbering, 1..24) blocked for p? */
export const blocked = (pos, p, i) => i >= 1 && i <= 24 && pos[opp(p)][25 - i] >= 2;

/** All single steps player p can make with die d, ignoring the both-dice rule. */
export function stepsForDie(pos, p, d) {
  const out = [];
  const me = pos[p];
  if (me[BAR]) {
    const to = 25 - d;
    if (!blocked(pos, p, to)) out.push({ from: BAR, to, die: d, hit: pos[opp(p)][25 - to] === 1 });
    return out;
  }
  const home = allHome(pos, p);
  const top = home ? highest(pos, p) : 25;
  for (let i = 24; i >= 1; i--) {
    if (!me[i]) continue;
    const to = i - d;
    if (to >= 1) {
      if (!blocked(pos, p, to)) out.push({ from: i, to, die: d, hit: pos[opp(p)][25 - to] === 1 });
    } else if (home && (to === 0 || i === top)) {
      out.push({ from: i, to: OFF, die: d, hit: false });
    }
  }
  return out;
}

/** Apply a step in place. */
export function applyStep(pos, p, s) {
  pos[p][s.from]--;
  pos[p][s.to]++;
  if (s.hit) {
    const o = opp(p);
    pos[o][25 - s.to]--;
    pos[o][BAR]++;
  }
}

export function undoStep(pos, p, s) {
  pos[p][s.to]--;
  pos[p][s.from]++;
  if (s.hit) {
    const o = opp(p);
    pos[o][BAR]--;
    pos[o][25 - s.to]++;
  }
}

/** The dice to play for a roll: doubles play four times. */
export const diceToPlay = (dice) => (dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : [dice[0], dice[1]]);

/**
 * Every legal complete play for player p with the remaining dice.
 * Returns [{steps, pos, key}], deduplicated by resulting position. An empty
 * steps list means the player cannot move at all.
 */
export function legalPlays(pos, p, dice) {
  const results = new Map();
  let maxLen = 0;
  let maxDie = 0;
  const work = clonePos(pos);
  const steps = [];
  const uniq = [...new Set(dice)];
  const doubles = uniq.length === 1;
  const visited = new Set();
  const rec = (left, maxFrom) => {
    let moved = false;
    const tried = new Set();
    for (let k = 0; k < left.length; k++) {
      const d = left[k];
      if (tried.has(d)) continue;
      tried.add(d);
      const rest = left.slice(0, k).concat(left.slice(k + 1));
      for (const s of stepsForDie(work, p, d)) {
        moved = true;
        // with doubles the order of the steps does not matter: play them
        // from the back to the front only
        if (doubles && s.from > maxFrom) continue;
        applyStep(work, p, s);
        const vk = posKey(work) + ':' + rest.join('') + (doubles ? ':' + s.from : '');
        if (!visited.has(vk)) {
          visited.add(vk);
          steps.push(s);
          rec(rest, s.from);
          steps.pop();
        }
        undoStep(work, p, s);
      }
    }
    if (!moved) {
      const len = steps.length;
      if (len < maxLen) return;
      const top = len === 1 ? steps[0].die : 0;
      if (len > maxLen) { maxLen = len; maxDie = 0; results.clear(); }
      if (len === 1 && uniq.length > 1) {
        // only one die can be played: it must be the larger when possible
        if (top < maxDie) return;
        if (top > maxDie) { maxDie = top; results.clear(); }
      }
      const key = posKey(work);
      if (!results.has(key)) results.set(key, { steps: steps.slice(), pos: clonePos(work), key });
    }
  };
  rec(dice.slice(), BAR);
  return [...results.values()];
}

/** The steps that may be played next (first steps of the legal plays). */
export function legalSteps(pos, p, dice) {
  const plays = legalPlays(pos, p, dice);
  const seen = new Map();
  for (const pl of plays) {
    const s = pl.steps[0];
    if (!s) continue;
    const k = s.from + '>' + s.to + ':' + s.die;
    if (!seen.has(k)) seen.set(k, s);
  }
  return [...seen.values()];
}

// ---------------------------------------------------------------- match

/**
 * A new match.
 * @param {object} o {variant, matchLength, cube (bool), seed, players:[{name,...},{...}]}
 */
export function newMatch(o = {}) {
  const st = {
    variant: VARIANTS[o.variant] ? o.variant : 'classic',
    matchLength: Math.max(1, o.matchLength || 1),
    cubeEnabled: o.cube !== false,
    players: (o.players || [{ name: 'A' }, { name: 'B' }]).map((pl) => ({ ...pl })),
    score: [0, 0],
    crawford: false, // this game is the Crawford game
    crawfordDone: false,
    games: 0,
    rng: makeRng(o.seed ?? 1),
    seed: o.seed ?? 1,
    log: [],
  };
  newGame(st);
  return st;
}

/** Set up the next game of the match (positions, cube, opening roll pending). */
export function newGame(st) {
  st.pos = startPosition(st.variant);
  st.cube = { value: 1, owner: -1 };
  st.turn = -1;
  st.dice = [];
  st.left = [];
  st.played = [];
  st.phase = 'opening';
  st.winner = -1;
  st.result = null;
  st.offer = -1;
  st.games++;
  const need = st.matchLength;
  if (!st.crawfordDone && need > 1 && (st.score[0] === need - 1 || st.score[1] === need - 1)) {
    st.crawford = true;
    st.crawfordDone = true;
  } else {
    st.crawford = false;
  }
  return st;
}

/**
 * The opening roll: each player rolls one die, the higher plays both.
 * `forced` may give the two dice. Returns the list of rolls (ties reroll).
 */
export function openingRoll(st, forced) {
  const rolls = [];
  for (;;) {
    const a = forced ? forced[0] : st.rng.die();
    const b = forced ? forced[1] : st.rng.die();
    rolls.push([a, b]);
    if (a !== b) {
      st.turn = a > b ? 0 : 1;
      setDice(st, a > b ? [a, b] : [b, a]);
      return rolls;
    }
    if (forced) forced = null;
  }
}

/** Roll for the player on turn. */
export function roll(st, forced) {
  const d = forced || [st.rng.die(), st.rng.die()];
  setDice(st, d);
  return d;
}

export function setDice(st, d) {
  st.dice = [d[0], d[1]];
  st.left = diceToPlay(st.dice);
  st.played = [];
  st.phase = 'move';
}

export const canDouble = (st, p = st.turn) =>
  st.cubeEnabled && !st.crawford && st.phase === 'roll' && st.turn === p &&
  (st.cube.owner === -1 || st.cube.owner === p) && st.cube.value < 64 &&
  // doubling past what the player still needs is pointless (dead cube)
  st.score[p] + st.cube.value < st.matchLength;

export function offerDouble(st) {
  if (!canDouble(st)) throw new Error('cannot double');
  st.offer = st.turn;
  st.phase = 'doubled';
}

/** The opponent answers a double: take or drop. */
export function answerDouble(st, take) {
  if (st.phase !== 'doubled') throw new Error('no double pending');
  const doubler = st.offer;
  st.offer = -1;
  if (take) {
    st.cube.value *= 2;
    st.cube.owner = opp(doubler);
    st.phase = 'roll';
    return null;
  }
  return finishGame(st, doubler, 1, 'drop');
}

/** Steps the player on turn may make now. */
export const currentSteps = (st) => (st.phase === 'move' ? legalSteps(st.pos, st.turn, st.left) : []);

/** Complete plays still available this turn. */
export const currentPlays = (st) => legalPlays(st.pos, st.turn, st.left);

/** Make one step for the player on turn. Returns the step actually made. */
export function step(st, s) {
  const legal = currentSteps(st).find((x) => x.from === s.from && x.to === s.to && (s.die == null || x.die === s.die));
  if (!legal) throw new Error(`illegal step ${s.from}->${s.to}`);
  applyStep(st.pos, st.turn, legal);
  const k = st.left.indexOf(legal.die);
  st.left.splice(k, 1);
  st.played.push(legal);
  if (st.pos[st.turn][OFF] === checkerCount(st.pos, st.turn)) {
    finishGame(st, st.turn, gameMultiplier(st.pos, st.turn), 'bearoff');
  }
  return legal;
}

/** Take back the steps made this turn (before the turn is committed). */
export function undo(st) {
  if (st.phase !== 'move' || !st.played.length) return null;
  const s = st.played.pop();
  undoStep(st.pos, st.turn, s);
  st.left.push(s.die);
  st.left.sort((a, b) => b - a);
  return s;
}

/** True when the player on turn has no step left (turn can be ended). */
export const turnDone = (st) => st.phase === 'move' && currentSteps(st).length === 0;

/** Hand the turn to the other player. */
export function endTurn(st) {
  if (st.phase === 'gameover' || st.phase === 'matchover') return;
  st.turn = opp(st.turn);
  st.dice = [];
  st.left = [];
  st.played = [];
  st.phase = 'roll';
}

/** 1 single, 2 gammon, 3 backgammon, for winner w (who has just borne off). */
export function gameMultiplier(pos, w) {
  const l = opp(w);
  if (pos[l][OFF] > 0) return 1;
  if (pos[l][BAR] > 0) return 3;
  // loser's checkers in the winner's home board (winner's 1..6 = loser's 19..24)
  for (let i = 19; i <= 24; i++) if (pos[l][i]) return 3;
  return 2;
}

export function finishGame(st, winner, mult, how) {
  const points = mult * st.cube.value;
  st.winner = winner;
  st.result = { winner, mult, cube: st.cube.value, points, how };
  st.score[winner] += points;
  st.phase = st.score[winner] >= st.matchLength ? 'matchover' : 'gameover';
  st.log.push(st.result);
  return st.result;
}

/** A player resigns the game (counts as a single loss at the cube value). */
export function resign(st, p, mult = 1) {
  return finishGame(st, opp(p), mult, 'resign');
}

export const matchWinner = (st) => (st.phase === 'matchover' ? st.winner : -1);

export function cloneState(st, rng) {
  return {
    ...st,
    pos: clonePos(st.pos),
    dice: st.dice.slice(),
    left: st.left.slice(),
    played: st.played.slice(),
    score: st.score.slice(),
    cube: { ...st.cube },
    players: st.players,
    log: st.log.slice(),
    rng: rng || makeRng(st.rng.state()),
  };
}

/** The 21 distinct rolls with their weights (36 outcomes). */
export const ROLLS = (() => {
  const r = [];
  for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) r.push({ dice: [b, a], w: a === b ? 1 : 2 });
  return r;
})();

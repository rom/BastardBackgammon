// Bastard Backgammon: the 40-level campaign and the player's progression.
//
// Each level has a venue (scene), a variant, a match length, an opponent
// (one per level from the roster) and an AI skill derived from the chosen
// difficulty plus the level. Bosses wait at levels 10, 20 and 30, the
// megaboss at 40, each with a dirty trick (see BOSS_POWERS).
//
// Winning a level raises XP, stamina and strength:
//   stamina  = energy for your own dirty tricks in a match (hint, nudge,
//              reroll, jinx)
//   strength = bonus percentage on every level score
// Losing costs one of three lives; at zero the run is over and the score is
// submitted to the top-10 list.

import { SKILLS } from './ai.js';

export const DIFFICULTIES = SKILLS; // super_easy .. insane
export const DIFF_MULT = { super_easy: 0.5, easy: 0.75, normal: 1, hard: 1.5, super_hard: 2, insane: 3 };
export const LEVELS = 40;
export const LIVES = 3;

const SCENE_BANDS = [
  [1, 5, 'florida_garden'], [6, 10, 'latino_cafe'], [11, 15, 'living_room'], [16, 20, 'game_room'],
  [21, 25, 'havana_garden'], [26, 30, 'pub'], [31, 35, 'club'], [36, 40, 'big_city_night'],
];

// Mostly the classic game; nackgammon and hypergammon spice things up.
const VARIANT_PLAN = [
  'classic', 'classic', 'hypergammon', 'classic', 'classic', 'classic', 'nackgammon', 'classic', 'hypergammon', 'classic',
  'classic', 'nackgammon', 'classic', 'classic', 'hypergammon', 'classic', 'nackgammon', 'classic', 'classic', 'classic',
  'classic', 'hypergammon', 'nackgammon', 'classic', 'classic', 'classic', 'nackgammon', 'classic', 'hypergammon', 'classic',
  'classic', 'nackgammon', 'classic', 'hypergammon', 'classic', 'nackgammon', 'classic', 'classic', 'nackgammon', 'classic',
];

/**
 * Boss tricks:
 *   loaded   the boss may re-roll a poor roll (n times per game)
 *   doubles  part of the boss's rolls are doubles
 *   smoke    your move highlights and hints are hidden
 */
export const BOSS_POWERS = {
  10: { id: 'loaded', loaded: 1 },
  20: { id: 'doubles', doubles: 0.3 },
  30: { id: 'smoke', smoke: true, loaded: 1 },
  40: { id: 'inferno', loaded: 2, doubles: 0.2 },
};

export function sceneForLevel(level) {
  for (const [a, b, s] of SCENE_BANDS) if (level >= a && level <= b) return s;
  return 'florida_garden';
}

export function isBoss(level) { return level % 10 === 0; }
export function isMegaboss(level) { return level === 40; }

/** Points needed to win the match at a level. */
export function matchLengthFor(level, variant) {
  if (variant === 'hypergammon') return level < 20 ? 3 : 5;
  if (level === 40) return 7;
  if (isBoss(level)) return 5;
  if (level <= 4) return 1;
  if (level <= 15) return 3;
  if (level <= 30) return 3 + (level % 3 === 0 ? 2 : 0);
  return 5;
}

/** Static description of a level for the given difficulty. */
export function levelSpec(level, difficulty = 'normal') {
  const variant = VARIANT_PLAN[level - 1];
  const boss = isBoss(level);
  const base = SKILLS.indexOf(difficulty);
  // the AI gets one notch sharper every 13 levels, bosses one more
  const bump = Math.floor((level - 1) / 13) + (boss ? 1 : 0);
  const skill = SKILLS[Math.min(SKILLS.length - 1, Math.max(0, base + bump - (level <= 3 ? 1 : 0)))];
  return {
    level, variant, boss, megaboss: isMegaboss(level), skill,
    scene: sceneForLevel(level),
    night: boss || level >= 36,
    matchLength: matchLengthFor(level, variant),
    cube: level > 2,
    power: boss ? BOSS_POWERS[level] : null,
  };
}

/** Score earned for a won level (before it is added to the run). */
export function levelScore({ level, myPoints, theirPoints, gammons, difficulty, boss, strength }) {
  const raw = 100 + 60 * Math.min(25, myPoints) - 15 * Math.min(25, theirPoints) + 25 * level + 75 * Math.min(6, gammons || 0) + (boss ? 400 : 0);
  return Math.max(50, Math.round(raw * DIFF_MULT[difficulty] * strengthMult(strength)));
}

/** XP needed to reach the next rank. */
export const xpForRank = (rank) => 250 * rank * (rank + 1);

export const RANKS = [
  { en: 'Fresh Meat', sv: 'Färskt kött' }, { en: 'Pip Counter', sv: 'Prickräknare' },
  { en: 'Blot Hitter', sv: 'Blottjägare' }, { en: 'Bar Fly', sv: 'Barflugan' },
  { en: 'Prime Builder', sv: 'Primebyggare' }, { en: 'Cube Shark', sv: 'Kubhaj' },
  { en: 'Gammon Master', sv: 'Gammonmästare' }, { en: 'The Bastard', sv: 'Bastarden' },
];

export function rankOf(xp) {
  let r = 0;
  while (r < RANKS.length - 1 && xp >= xpForRank(r + 1)) r++;
  return r;
}

/** A fresh campaign run. */
export function newRun(difficulty, avatar, name) {
  return {
    difficulty, avatar, name,
    level: 1, maxLevel: 1, lives: LIVES, score: 0,
    xp: 0, stamina: 3, strength: 1,
    started: Date.now(), playSeconds: 0,
    won: [], over: false, finished: false, submitted: false,
  };
}

/** Apply a level win and return the gains for the results screen. */
export function winLevel(run, { myPoints, theirPoints, gammons }) {
  const spec = levelSpec(run.level, run.difficulty);
  const pts = levelScore({ level: run.level, myPoints, theirPoints, gammons, difficulty: run.difficulty, boss: spec.boss, strength: run.strength });
  const xp = Math.round((100 + run.level * 25 + (spec.boss ? 400 : 0) + (gammons || 0) * 40) * DIFF_MULT[run.difficulty]);
  const stamina = spec.boss ? 2 : 1;
  const strength = spec.boss ? 3 : 1;
  const rankBefore = rankOf(run.xp);
  run.score += pts;
  run.xp += xp;
  run.stamina += stamina;
  run.strength += strength;
  run.won.push(run.level);
  if (run.level >= LEVELS) { run.finished = true; run.over = true; }
  else { run.level++; run.maxLevel = Math.max(run.maxLevel, run.level); }
  return { points: pts, xp, stamina, strength, rankUp: rankOf(run.xp) > rankBefore, finished: run.finished };
}

export function loseLevel(run) {
  run.lives--;
  if (run.lives <= 0) run.over = true;
  return { lives: run.lives, over: run.over };
}

/** Multiplier applied to every level score (strength), capped at +50 %. */
export const strengthMult = (strength) => 1 + Math.min(strength, 50) * 0.01;

/** Energy per match (stamina), capped so the tricks stay a spice. */
export const energyFor = (stamina) => Math.min(12, 2 + Math.floor(stamina / 2));

/**
 * The player's dirty tricks, paid with energy:
 *   hint    show the best play (1)
 *   nudge   turn one of your dice up by one pip, a 6 stays a 6 (2)
 *   reroll  roll your dice again before moving (3)
 *   jinx    the opponent's next roll is taken twice and the worse one counts (3)
 */
export const POWERS = {
  hint: { cost: 1 },
  nudge: { cost: 2 },
  reroll: { cost: 3 },
  jinx: { cost: 3 },
};

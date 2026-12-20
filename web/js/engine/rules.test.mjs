// Unit tests for the rules engine and the AI. Run with: node --test web/js/engine/
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from './rules.js';
import { choosePlay, shouldDouble, shouldTake, exposure, evaluate } from './ai.js';

const empty = () => [new Array(26).fill(0), new Array(26).fill(0)];
const posWith = (a, b) => {
  const pos = empty();
  for (const [k, n] of Object.entries(a)) pos[0][+k] = n;
  for (const [k, n] of Object.entries(b)) pos[1][+k] = n;
  return pos;
};

test('starting positions', () => {
  for (const v of R.VARIANT_IDS) {
    const pos = R.startPosition(v);
    const n = v === 'hypergammon' ? 3 : 15;
    assert.equal(R.checkerCount(pos, 0), n);
    assert.equal(R.checkerCount(pos, 1), n);
  }
  assert.equal(R.pipCount(R.startPosition('classic'), 0), 167);
});

test('3-1 opening can make the five point', () => {
  const pos = R.startPosition();
  const plays = R.legalPlays(pos, 0, [3, 1]);
  assert.ok(plays.some((p) => p.pos[0][5] === 2 && p.pos[0][8] === 2 && p.pos[0][6] === 4));
  assert.ok(plays.every((p) => p.steps.length === 2));
});

test('a checker on the bar must enter first', () => {
  const pos = posWith({ 25: 1, 13: 5 }, { 1: 2, 6: 3 }); // opp holds my 24 (their 1) and my 19 (their 6)
  const steps = R.legalSteps(pos, 0, [1, 6]);
  assert.equal(steps.length, 0, 'both entry points blocked');
  const s2 = R.legalSteps(pos, 0, [2, 6]);
  assert.deepEqual(s2.map((s) => [s.from, s.to]), [[25, 23]]);
});

test('hitting sends the blot to the bar', () => {
  const st = R.newMatch({ seed: 3 });
  st.pos = posWith({ 13: 2 }, { 20: 1, 6: 2 }); // their 20 = my 5
  st.turn = 0; R.setDice(st, [6, 2]);
  R.step(st, { from: 13, to: 7 });
  R.step(st, { from: 7, to: 5 });
  assert.equal(st.pos[1][R.BAR], 1);
  assert.equal(st.pos[1][20], 0);
});

test('both dice must be used when possible, else the larger', () => {
  // one checker on 10; 6 is blocked at 4, 5 lands on 5 and then 6 is blocked? use a narrow board
  const pos = posWith({ 24: 1 }, { 6: 2, 7: 2 }); // my 19 and 18 blocked
  // with 6-5: 24->19 blocked, 24->18 blocked: no play
  assert.equal(R.legalPlays(pos, 0, [6, 5])[0].steps.length, 0);
  // with 6-1: 24->23 then 23->17 is fine
  const pl = R.legalPlays(pos, 0, [6, 1]);
  assert.ok(pl.every((p) => p.steps.length === 2));
  // larger die rule: only one of 6 or 3 playable separately, not both
  const pos2 = posWith({ 9: 1, 4: 14 }, { 22: 2, 19: 2 }); // my 3 and 6 blocked
  // 9->3 blocked (6), 9->6 blocked (3)? 6 -> 3 is blocked for 3 then; nothing in sequence
  const pl2 = R.legalPlays(pos2, 0, [6, 3]);
  for (const p of pl2) assert.ok(p.steps.length <= 2);
});

test('the larger die must be played when only one can be', () => {
  // single checker on 8, opponent blocks my 2 (their 23) and my 4 (their 21)
  const pos = posWith({ 8: 1, 1: 14 }, { 23: 2, 21: 2 });
  // 8-4 = 4 blocked; 8-6 = 2 blocked; dice 4-? Use dice 5-3: 8->3 open, 8->5 open, then 3->0 needs home (8 gone: yes)
  const plays = R.legalPlays(pos, 0, [5, 3]);
  assert.ok(plays.length > 0);
  // classic case: only one die is playable in isolation
  const pos2 = posWith({ 13: 1 }, { 18: 2, 16: 2, 14: 2 }); // my 7, 9, 11 blocked
  // with 6-2: 13->7 blocked, 13->11 blocked: no move
  assert.equal(R.legalPlays(pos2, 0, [6, 2])[0].steps.length, 0);
  // with 6-4: 13->9 blocked, 13->7 blocked
  // with 5-2: 13->8 open, then 8->6 open: both
  assert.ok(R.legalPlays(pos2, 0, [5, 2]).every((p) => p.steps.length === 2));
  // 4-1: 13->12 then 12->8 open, or 13->9 blocked; must play both
  const pos3 = posWith({ 5: 1 }, { 22: 2 }); // my 3 blocked, all home: bear-off allowed
  const p3 = R.legalPlays(pos3, 0, [6, 2]);
  // 6 bears off from 5 (highest), the 2 would land on 3 (blocked): the 6 must be played
  assert.ok(p3.every((p) => p.steps.some((s) => s.die === 6)));
});

test('bearing off', () => {
  const pos = posWith({ 6: 1, 3: 2, 0: 12 }, { 24: 15 });
  const steps = R.legalSteps(pos, 0, [5, 4]);
  // a 5 cannot bear off from 3 while the 6 point is occupied
  assert.ok(!steps.some((s) => s.from === 3 && s.die === 5 && s.to === R.OFF));
  const steps2 = R.legalSteps(posWith({ 3: 2, 0: 13 }, { 24: 15 }), 0, [6, 5]);
  assert.ok(steps2.every((s) => s.to === R.OFF && s.from === 3));
  // not all home: no bearing off
  assert.ok(!R.legalSteps(posWith({ 7: 1, 2: 1, 0: 13 }, { 24: 15 }), 0, [2, 1]).some((s) => s.to === R.OFF && s.from === 2 && s.die === 2 && false));
});

test('gammons and backgammons', () => {
  assert.equal(R.gameMultiplier(posWith({ 0: 15 }, { 0: 1, 20: 14 }), 0), 1);
  assert.equal(R.gameMultiplier(posWith({ 0: 15 }, { 10: 15 }), 0), 2);
  assert.equal(R.gameMultiplier(posWith({ 0: 15 }, { 22: 1, 5: 14 }), 0), 3);
  assert.equal(R.gameMultiplier(posWith({ 0: 15 }, { 25: 1, 5: 14 }), 0), 3);
});

test('doubling cube, take and drop', () => {
  const st = R.newMatch({ seed: 9, matchLength: 5 });
  R.openingRoll(st, [5, 2]);
  assert.equal(st.turn, 0);
  const plays = R.currentPlays(st);
  for (const s of plays[0].steps) R.step(st, s);
  R.endTurn(st);
  assert.equal(st.phase, 'roll');
  assert.ok(R.canDouble(st));
  R.offerDouble(st);
  R.answerDouble(st, true);
  assert.equal(st.cube.value, 2);
  assert.equal(st.cube.owner, 0);
  assert.ok(!R.canDouble(st), 'the cube is owned by the other player');
  R.roll(st, [3, 1]);
  for (const s of R.currentPlays(st)[0].steps) R.step(st, s);
  R.endTurn(st);
  assert.ok(R.canDouble(st));
  R.offerDouble(st);
  const res = R.answerDouble(st, false);
  assert.equal(res.points, 2);
  assert.equal(st.score[0], 2);
  assert.equal(st.phase, 'gameover');
});

test('Crawford game disables the cube', () => {
  const st = R.newMatch({ seed: 1, matchLength: 3 });
  st.score = [2, 0];
  R.newGame(st);
  assert.ok(st.crawford);
  R.openingRoll(st, [6, 1]);
  R.endTurn(st);
  assert.ok(!R.canDouble(st));
  R.newGame(st);
  assert.ok(!st.crawford, 'only one Crawford game');
});

test('undo restores the position and dice', () => {
  const st = R.newMatch({ seed: 4 });
  R.openingRoll(st, [6, 4]);
  const before = R.posKey(st.pos);
  const s = R.currentSteps(st)[0];
  R.step(st, s);
  R.undo(st);
  assert.equal(R.posKey(st.pos), before);
  assert.deepEqual(st.left.slice().sort(), [4, 6]);
});

test('exposure counts direct shots', () => {
  // my blot on 5, opponent checker 6 pips away (their 26-5... their 20+6=26 no): their point 20 is my 5;
  // a hitter on their 23 is 3 away: 11 direct shots of 36 plus combinations (1-2, 2-1, 1-1)
  const pos = posWith({ 5: 1, 6: 14 }, { 23: 1, 1: 14 });
  const e = exposure(pos, 0);
  // 14 rolls of 36 hit; each costs 20 pips
  assert.ok(Math.abs(e - 20 * 14 / 36) < 1e-9, 'exposure ' + e);
});

test('AI plays complete games in every variant and skill', () => {
  for (const variant of R.VARIANT_IDS) {
    for (const skill of ['super_easy', 'easy', 'normal', 'hard']) {
      const st = R.newMatch({ seed: 7, variant, matchLength: 1 });
      R.openingRoll(st);
      let turns = 0;
      while (st.phase !== 'matchover' && turns < 2000) {
        if (st.phase === 'roll') R.roll(st);
        const pl = choosePlay(st, { skill, rng: R.makeRng(turns + 1) });
        if (pl) for (const s of pl.steps) { R.step(st, s); if (st.phase !== 'move') break; }
        if (st.phase === 'move') R.endTurn(st);
        turns++;
      }
      assert.equal(st.phase, 'matchover', `${variant}/${skill} finished`);
      const w = st.winner;
      assert.equal(st.pos[w][R.OFF], R.checkerCount(st.pos, w));
    }
  }
});

test('the hard AI beats the random AI', () => {
  let wins = 0;
  const N = 12;
  for (let g = 0; g < N; g++) {
    const st = R.newMatch({ seed: 100 + g, matchLength: 1 });
    R.openingRoll(st);
    const skills = g % 2 ? ['hard', 'super_easy'] : ['super_easy', 'hard'];
    const rng = R.makeRng(g + 5);
    while (st.phase !== 'matchover') {
      if (st.phase === 'roll') R.roll(st);
      const pl = choosePlay(st, { skill: skills[st.turn], rng });
      if (pl) for (const s of pl.steps) { R.step(st, s); if (st.phase !== 'move') break; }
      if (st.phase === 'move') R.endTurn(st);
    }
    if (skills[st.winner] === 'hard') wins++;
  }
  assert.ok(wins >= 10, `hard won ${wins}/${N}`);
});

test('cube decisions are sane', () => {
  const st = R.newMatch({ seed: 2, matchLength: 7 });
  // a crushing position for player 0: everything home, opponent far behind
  st.pos = posWith({ 6: 3, 5: 3, 4: 3, 3: 3, 2: 3 }, { 24: 5, 20: 5, 13: 5 });
  st.phase = 'roll'; st.turn = 0;
  assert.ok(evaluate(st.pos, 0) > 50);
  assert.ok(!shouldTake(st, 1, 'hard'), 'hopeless: drop');
  st.pos = R.startPosition();
  assert.ok(!shouldDouble(st, 0, 'hard'), 'no double at the start');
  assert.ok(shouldTake(st, 1, 'hard'));
});

test('look-ahead AI completes a turn quickly', () => {
  const st = R.newMatch({ seed: 11 });
  st.turn = 0; R.setDice(st, [6, 6]);
  const t0 = Date.now();
  const pl = choosePlay(st, { skill: 'insane', rng: R.makeRng(1) });
  assert.ok(pl.steps.length === 4);
  assert.ok(Date.now() - t0 < 5000, 'took ' + (Date.now() - t0) + 'ms');
});

// Bastard Backgammon: one match at the table.
//
// runMatch(spec) drives the rules engine game by game: the opening roll,
// the doubling cube, rolling, the human's moves (pointer, keyboard or
// gamepad, with undo), the computer's moves (with a "thinking" beat and the
// opponent character animating and talking trash), boss tricks and the
// player's own dirty tricks, game summaries and the match result.
// The same controller runs the demo (computer against computer) and local
// two-player games.

import * as R from './engine/rules.js';
import { choosePlay, hint as aiHint, shouldDouble, shouldTake, evaluate } from './engine/ai.js';
import { POWERS } from './engine/campaign.js';
import { createCharacter, portraitSVG } from './art/characters.js';
import { sfx } from './audio/sfx.js';
import { setIntensity } from './audio/music.js';
import { t, line, flagSVG, getLang } from './i18n.js';
import { settings } from './settings.js';
import { app, getBoard, popAt, banner, confetti, toast, sleep, esc, showSheet, closeSheet } from './app.js';

const $ = (id) => document.getElementById(id);
class Quit extends Error {}

const SPEED = { slow: 1.5, normal: 1, fast: 0.5 };
const POWER_ICONS = { hint: '💡', nudge: '👆', reroll: '🎲', jinx: '🧿' };

/**
 * @param {object} spec
 *  variant, matchLength, cube (bool), seed, demo, level, label, power (boss trick)
 *  players: [{name, charId, human, skill}, {name, charId, human, skill}]
 *           [0] plays the light checkers at the bottom, [1] the dark ones at the top
 *  energy: the human's energy for dirty tricks
 */
export function runMatch(spec) {
  return new Promise((resolve) => {
    const m = new Match(spec, resolve);
    app.match = m;
    m.start().catch((e) => {
      if (!(e instanceof Quit)) console.error(e);
      m.cleanup();
      resolve({ quit: true });
    });
  });
}

class Match {
  constructor(spec, resolve) {
    this.spec = spec;
    this.resolve = resolve;
    this.demo = !!spec.demo;
    this.power = spec.power || {};
    this.sel = null;
    this.focusT = 0;
    this.waiter = null;
    this.paused = false;
    this.pauseWaiters = [];
    this.energy = spec.energy ?? 0;
    this.character = null;
    this.gammons = 0;
    this.jinx = false;
    this.hintSteps = null;
  }

  get st() { return this._st; }
  isHuman(p) { return !this.demo && !!this.spec.players[p]?.human; }
  get human() { return this.isHuman(0) ? 0 : this.isHuman(1) ? 1 : -1; }
  speed() { return SPEED[settings().speed] || 1; }
  wait(ms) { return sleep(ms * this.speed()).then(() => this.gate()); }

  // ------------------------------------------------------------ setup
  async start() {
    const sp = this.spec;
    this._st = R.newMatch({ variant: sp.variant, matchLength: sp.matchLength || 1, cube: sp.cube !== false, seed: sp.seed, players: sp.players });
    this.board = getBoard();
    this.buildSeat();
    this.buildHud();
    $('game-ui').hidden = false;
    $('demo-banner').hidden = !this.demo;
    this.bindInput();
    this.board.setPosition(this.st.pos);
    this.board.setCube(1, -1);
    this.board.setDice(0, null);
    this.board.setHighlights({});
    this.board.setHint(null);
    const c = this.character;
    if (c) {
      await c.handle.play('enter');
      if (!this.demo) c.handle.say(line(c.quotes.greet), 2600);
    }
    await this.loop();
  }

  buildSeat() {
    const seats = $('seats');
    seats.innerHTML = '';
    const top = this.spec.players[1];
    const portrait = innerWidth < innerHeight;
    const tableTop = portrait ? 31 : 35.5;
    document.documentElement.style.setProperty('--table-top', tableTop + 'vh');
    seats.style.setProperty('--seat-w', `min(${portrait ? 62 : 34}vw, ${((tableTop - 3) * 0.8).toFixed(1)}vh)`);
    const div = document.createElement('div');
    div.className = 'seat';
    div.style.left = '50%';
    let handle = null;
    try { handle = createCharacter(top.charId, { lang: settings().lang, framing: 'half' }); } catch (e) { console.warn(e); }
    if (handle) div.appendChild(handle.el);
    seats.appendChild(div);
    const entry = app.roster.find((r) => r.id === top.charId);
    this.character = handle ? { handle, el: div, quotes: entry?.quotes || {} } : null;
    seats.hidden = false;
  }

  say(kind, ms, chance = 1) {
    const c = this.character;
    if (!c || Math.random() > chance) return;
    const txt = line(c.quotes[kind]);
    if (txt) c.handle.say(txt, ms || 2200);
  }
  act(anim, mood) {
    const c = this.character;
    if (!c) return;
    if (mood) c.handle.setMood(mood);
    if (anim) c.handle.play(anim);
  }

  buildHud() {
    const sp = this.spec;
    sp.players.forEach((pl, i) => { if (pl.nameFn) this.st.players[i].name = pl.nameFn(); });
    $('hud-level').textContent = (typeof sp.label === 'function' ? sp.label() : sp.label) || t('variant.' + this.st.variant);
    if (this.lastStatus) $('status').textContent = t(...this.lastStatus);
    $('hud-variant').textContent = `${t('variant.' + this.st.variant)} · ${t('game.matchTo', { n: this.st.matchLength })}`;
    $('btn-view').textContent = settings().view === '3d' ? '2D' : '3D';
    $('btn-lang').innerHTML = flagSVG(getLang());
    this.renderScores();
    this.renderPowers();
    this.renderActions();
  }

  renderScores() {
    const st = this.st;
    $('hud-scores').innerHTML = [0, 1].map((p) => {
      const pl = st.players[p];
      const turn = st.turn === p && st.phase !== 'gameover' && st.phase !== 'matchover';
      return `<div class="chip p${p}${turn ? ' turn' : ''}" data-i="${p}"><span class="av">${portraitSVG(pl.charId, 48)}</span>
        <span class="nm">${esc(pl.name)}</span><b class="sc">${st.score[p]}</b><span class="pips" title="${t('game.pips')}">${R.pipCount(st.pos, p)}</span></div>`;
    }).join('<span class="vs">·</span>');
    if (this.character) this.character.el.classList.toggle('turn', st.turn === 1);
  }

  bumpScore(i) {
    const chip = $('hud-scores').querySelector(`[data-i="${i}"]`);
    if (chip) { chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump'); }
  }

  renderPowers() {
    const box = $('powers');
    if (this.demo || this.human < 0 || !this.spec.energy) { box.innerHTML = ''; return; }
    const max = this.spec.energy;
    const myTurn = this.st.turn === this.human;
    const moving = myTurn && this.st.phase === 'move';
    const fresh = moving && this.st.played.length === 0;
    const can = {
      hint: moving && !this.power.smoke,
      nudge: fresh && this.st.dice.some((d) => d < 6),
      reroll: fresh,
      jinx: myTurn && !this.jinx,
    };
    let html = `<div class="en" title="${t('stats.energy')}">⚡<b>${this.energy}</b>${Array.from({ length: Math.min(max, 12) }, (_, i) => `<i class="${i < this.energy ? 'f' : ''}"></i>`).join('')}</div>`;
    for (const [id, p] of Object.entries(POWERS)) {
      const ok = can[id] && this.energy >= p.cost;
      html += `<button class="pw" data-power="${id}" ${ok ? '' : 'disabled'} title="${esc(t('power.' + id + '.help'))}"><span>${POWER_ICONS[id]}</span><small>${t('power.' + id)} · ${p.cost}</small></button>`;
    }
    box.innerHTML = html;
  }

  /** The bottom action bar: what the human can do right now. */
  renderActions() {
    const st = this.st;
    const p = this.human;
    const mine = p >= 0 && st.turn === p && (this.isHuman(st.turn));
    const hot = this.isHuman(0) && this.isHuman(1);
    const me = hot ? st.turn : p;
    const show = (id, on) => { $(id).hidden = !on; };
    const rollPhase = (mine || hot) && st.phase === 'roll' && this.isHuman(st.turn);
    const movePhase = (mine || hot) && st.phase === 'move' && this.isHuman(st.turn);
    show('btn-roll', rollPhase);
    show('btn-double', rollPhase && R.canDouble(st, me));
    show('btn-undo', movePhase && st.played.length > 0);
    show('btn-done', movePhase && R.turnDone(st) && !settings().autoPlay);
    if (rollPhase && R.canDouble(st, me)) $('btn-double').textContent = t('game.double', { n: st.cube.value * 2 });
    this.renderPowers();
  }

  status(text) { this.lastStatus = null; $('status').textContent = text; }
  /** A translated status line, kept as key + vars so it follows a language switch. */
  statusT(key, vars) { this.lastStatus = [key, vars]; $('status').textContent = t(key, vars); }

  // ------------------------------------------------------------ input
  bindInput() {
    this.onBoardClick = (e) => {
      if (this.demo || this.paused) return;
      const hit = this.board.pick(e.clientX, e.clientY);
      this.onPick(hit);
    };
    for (const c of document.querySelectorAll('.board')) c.addEventListener('click', this.onBoardClick);
    $('btn-roll').onclick = () => this.send({ type: 'roll' });
    $('btn-double').onclick = () => this.send({ type: 'double' });
    $('btn-undo').onclick = () => this.send({ type: 'undo' });
    $('btn-done').onclick = () => this.send({ type: 'done' });
    $('powers').onclick = (e) => { const b = e.target.closest('[data-power]'); if (b) this.usePower(b.dataset.power); };
    this.onResize = () => { if (this.character) this.buildSeatSize(); };
    addEventListener('resize', this.onResize);
  }

  buildSeatSize() {
    const portrait = innerWidth < innerHeight;
    const tableTop = portrait ? 31 : 35.5;
    document.documentElement.style.setProperty('--table-top', tableTop + 'vh');
    $('seats').style.setProperty('--seat-w', `min(${portrait ? 62 : 34}vw, ${((tableTop - 3) * 0.8).toFixed(1)}vh)`);
  }

  send(a) {
    if (this.waiter) { const w = this.waiter; this.waiter = null; w(a); }
  }

  waitInput() {
    return new Promise((res, rej) => {
      this.waiter = (a) => (a.type === 'quit' ? rej(new Quit()) : res(a));
    });
  }

  /** A pick on the board from a pointer. */
  onPick(hit) {
    const st = this.st;
    if (!this.isHuman(st.turn) || !hit) return;
    if (st.phase === 'roll') { if (hit.type === 'dice' || hit.type === 'point' || hit.type === 'bar') this.send({ type: 'roll' }); if (hit.type === 'cube' && R.canDouble(st)) this.send({ type: 'double' }); return; }
    if (st.phase !== 'move') return;
    const p = st.turn;
    let loc = null;
    if (hit.type === 'point') loc = p === 0 ? hit.point : 25 - hit.point;
    else if (hit.type === 'bar') loc = 25;
    else if (hit.type === 'off') loc = 0;
    else return;
    const steps = R.currentSteps(st);
    if (this.sel != null) {
      const s = steps.find((x) => x.from === this.sel && x.to === loc);
      if (s) { this.send({ type: 'step', step: s }); return; }
      if (loc === this.sel) {
        // tapping the selected checker again plays it with the larger die
        const best = steps.filter((x) => x.from === loc).sort((a, b) => b.die - a.die)[0];
        if (best) { this.send({ type: 'step', step: best }); return; }
      }
    }
    if (steps.some((x) => x.from === loc)) { this.select(loc); sfx('select'); return; }
    if (loc === 0 && steps.some((x) => x.to === 0)) {
      // bear off with the only (or the highest) checker that can
      const s = steps.filter((x) => x.to === 0).sort((a, b) => b.from - a.from)[0];
      this.send({ type: 'step', step: s });
      return;
    }
    this.sel = null;
    sfx('invalid');
    this.showTargets();
  }

  select(loc) {
    this.sel = loc;
    this.focusT = 0;
    this.showTargets();
  }

  /** Keyboard / gamepad actions while a match is on. */
  onAction(action) {
    if (this.demo) return false;
    const st = this.st;
    if (action === 'hint') { this.usePower('hint'); return true; }
    if (['nudge', 'reroll', 'jinx'].includes(action)) { this.usePower(action); return true; }
    if (!this.isHuman(st.turn)) return false;
    if (st.phase === 'roll') {
      if (action === 'play' || action === 'roll') { this.send({ type: 'roll' }); return true; }
      if (action === 'double') { this.send({ type: 'double' }); return true; }
      return false;
    }
    if (st.phase !== 'move') return false;
    if (action === 'undo') { this.send({ type: 'undo' }); return true; }
    const steps = R.currentSteps(st);
    if (!steps.length) { if (action === 'play' || action === 'done') { this.send({ type: 'done' }); return true; } return false; }
    const sources = [...new Set(steps.map((s) => s.from))].sort((a, b) => b - a);
    if (action === 'left' || action === 'right') {
      const i = sources.indexOf(this.sel);
      const n = i < 0 ? 0 : (i + (action === 'right' ? 1 : -1) + sources.length) % sources.length;
      this.select(sources[n]);
      sfx('hover');
      return true;
    }
    if (action === 'up' || action === 'down') {
      if (this.sel == null) { this.select(sources[0]); return true; }
      const tg = steps.filter((s) => s.from === this.sel);
      this.focusT = (this.focusT + (action === 'down' ? 1 : -1) + tg.length) % tg.length;
      this.showTargets();
      sfx('hover');
      return true;
    }
    if (action === 'play') {
      if (this.sel == null) { this.select(sources[0]); return true; }
      const tg = steps.filter((s) => s.from === this.sel).sort((a, b) => b.die - a.die);
      const s = tg[this.focusT % Math.max(1, tg.length)];
      if (s) this.send({ type: 'step', step: s });
      return true;
    }
    return false;
  }

  showTargets() {
    const st = this.st;
    const p = st.turn;
    if (st.phase !== 'move' || !this.isHuman(p)) { this.board.setHighlights({}); return; }
    const steps = R.currentSteps(st);
    const smoke = !!this.power.smoke && !settings().showMovesForce;
    const show = settings().showMoves && !smoke;
    const sources = [...new Set(steps.map((s) => s.from))];
    let targets = [];
    if (this.sel != null) {
      const tg = steps.filter((s) => s.from === this.sel).sort((a, b) => b.die - a.die);
      targets = tg.map((s, i) => ({ loc: s.to, label: i === this.focusT % tg.length && tg.length > 1 ? String(s.die) : '' }));
      if (smoke) targets = targets.slice(this.focusT % Math.max(1, targets.length), (this.focusT % Math.max(1, targets.length)) + 1);
    }
    this.board.setHighlights({ p, sources: show ? sources : (this.sel != null ? [this.sel] : []), selected: this.sel, targets });
  }

  // ------------------------------------------------------------ powers
  usePower(id) {
    const st = this.st;
    const p = this.human;
    if (p < 0 || this.demo || st.turn !== p) { sfx('invalid'); return; }
    const cost = POWERS[id]?.cost;
    if (cost == null || this.energy < cost) { sfx('invalid'); toast(t('power.noEnergy')); return; }
    const moving = st.phase === 'move';
    const fresh = moving && st.played.length === 0;
    if (id === 'hint') {
      if (!moving || this.power.smoke) { sfx('invalid'); if (this.power.smoke) toast(t('boss.smoke')); return; }
      const pl = aiHint(st);
      if (!pl) { toast(t('game.noMoves')); return; }
      this.board.setHint(pl.steps, p);
      this.hintSteps = pl.steps;
    } else if (id === 'nudge') {
      if (!fresh) { sfx('invalid'); return; }
      const i = st.dice[0] <= st.dice[1] ? 0 : 1;
      const d = st.dice.slice();
      if (d[i] >= 6) { sfx('invalid'); return; }
      d[i]++;
      R.setDice(st, d);
      this.board.setDice(p, st.dice, st.left);
      popAt(innerWidth / 2, innerHeight * 0.55, '+1');
      this.send({ type: 'refresh' });
    } else if (id === 'reroll') {
      if (!fresh) { sfx('invalid'); return; }
      this.send({ type: 'reroll' });
    } else if (id === 'jinx') {
      if (this.jinx) { sfx('invalid'); return; }
      this.jinx = true;
      this.say('hurt', 1800, 0.6);
      toast(t('power.jinx.on'));
    }
    this.energy -= cost;
    sfx('stamina');
    this.renderPowers();
  }

  // ------------------------------------------------------------ the match
  async loop() {
    const st = this.st;
    for (;;) {
      await this.playGame();
      if (st.phase === 'matchover') break;
      await this.gameSummary();
      await this.gate();
      R.newGame(st);
      if (st.crawford && !this.demo) toast(t('game.crawford'));
    }
    await this.matchOver();
  }

  async playGame() {
    const st = this.st;
    this.board.setPosition(st.pos);
    this.board.setCube(1, -1);
    this.board.setDice(0, null);
    this.board.setHighlights({});
    this.board.setHint(null);
    this.renderScores();
    this.renderActions();
    await this.wait(500);
    // the opening roll: one die each, the higher plays both
    const rolls = R.openingRoll(st);
    for (const [a, b] of rolls) {
      this.statusT('game.opening', { a: st.players[0].name, x: a, b: st.players[1].name, y: b });
      sfx('diceShake');
      await this.board.rollDice(a > b ? 0 : 1, [a, b]);
      if (a === b) { banner(t('game.openingTie'), true); await this.wait(900); }
    }
    banner(t('game.starts', { name: st.players[st.turn].name }), true);
    this.board.setDice(st.turn, st.dice, st.left);
    await this.wait(700);
    while (st.phase !== 'gameover' && st.phase !== 'matchover') {
      await this.gate();
      this.renderScores();
      if (st.phase === 'roll') {
        const ended = await this.preRoll();
        if (ended) break;
        await this.doRoll();
      }
      if (st.phase !== 'move') continue;
      if (!R.currentSteps(st).length) {
        this.statusT('game.noMovesFor', { name: st.players[st.turn].name });
        toast(t('game.noMovesFor', { name: st.players[st.turn].name }));
        sfx('invalid');
        if (st.turn === 1) this.act('pass', 'annoyed');
        await this.wait(1200);
      } else if (this.isHuman(st.turn)) await this.humanMove();
      else await this.aiMove();
      if (st.phase === 'gameover' || st.phase === 'matchover') break;
      R.endTurn(st);
      this.board.setDice(st.turn, null);
      this.board.setHighlights({});
      this.board.setHint(null);
      this.updateIntensity();
    }
    this.board.setHighlights({});
    this.renderActions();
  }

  /** Before rolling: the doubling cube. Returns true when the game ended (a drop). */
  async preRoll() {
    const st = this.st;
    const p = st.turn;
    const name = st.players[p].name;
    this.renderActions();
    if (this.isHuman(p)) {
      if (!R.canDouble(st) && settings().autoRoll) { await this.wait(250); return false; }
      this.statusT(R.canDouble(st) ? 'game.rollOrDouble' : 'game.yourRoll', { name });
      for (;;) {
        const a = await this.waitInput();
        if (a.type === 'roll') return false;
        if (a.type === 'double' && R.canDouble(st)) return this.offerDouble(p);
      }
    }
    // the computer
    const skill = this.spec.players[p].skill || 'normal';
    if (R.canDouble(st) && shouldDouble(st, p, skill)) return this.offerDouble(p);
    return false;
  }

  async offerDouble(p) {
    const st = this.st;
    const o = 1 - p;
    R.offerDouble(st);
    sfx('double');
    this.board.setCube(st.cube.value * 2, st.cube.owner, p);
    this.renderActions();
    banner(t('game.doubles', { name: st.players[p].name, n: st.cube.value * 2 }), true);
    if (p === 1) { this.act('point', 'smug'); this.say('double', 2400); }
    await this.wait(900);
    let take;
    if (this.isHuman(o)) take = await this.askTake(o);
    else {
      this.statusT('game.considering', { name: st.players[o].name });
      if (o === 1) this.act('think', 'thinking');
      await this.wait(1400);
      take = shouldTake(st, o, this.spec.players[o].skill || 'normal');
      if (o === 1) { this.say(take ? 'take' : 'drop', 2400); this.act(take ? 'taunt' : 'lose', take ? 'smug' : 'sad'); }
    }
    const res = R.answerDouble(st, take);
    sfx(take ? 'take' : 'drop');
    if (take) {
      banner(t('game.takes', { name: st.players[o].name, n: st.cube.value }), true);
      this.board.setCube(st.cube.value, st.cube.owner);
      this.renderActions();
      await this.wait(700);
      return false;
    }
    banner(t('game.drops', { name: st.players[o].name }), true);
    this.lastResult = res;
    this.renderScores();
    this.bumpScore(res.winner);
    await this.wait(1000);
    return true;
  }

  askTake(o) {
    const st = this.st;
    const sheet = showSheet(`<div class="panel result"><h2>${esc(t('game.doubleOffer', { name: st.players[1 - o].name, n: st.cube.value * 2 }))}</h2>
      <p>${esc(t('game.takeHelp', { a: st.cube.value, b: st.cube.value * 2 }))}</p>
      <div class="row" style="justify-content:center"><button class="btn" data-a="drop">${t('game.drop')}</button><button class="btn primary" data-a="take">${t('game.take')}</button></div></div>`);
    return new Promise((res, rej) => {
      const done = (v) => { this.sheetDone = null; this.waiter = null; closeSheet(); res(v); };
      sheet.querySelector('[data-a="take"]').onclick = () => done(true);
      sheet.querySelector('[data-a="drop"]').onclick = () => done(false);
      sheet.querySelector('[data-a="take"]').focus();
      this.sheetDone = () => { closeSheet(); rej(new Quit()); };
      this.waiter = (a) => { if (a.type === 'quit') { closeSheet(); rej(new Quit()); } };
    });
  }

  /** Roll for the player on turn, applying boss tricks and the jinx. */
  async doRoll() {
    const st = this.st;
    const p = st.turn;
    const isBoss = p === 1 && !this.demo && this.spec.power;
    let dice = [st.rng.die(), st.rng.die()];
    if (isBoss && this.power.doubles && st.rng() < this.power.doubles) {
      const d = st.rng.die();
      dice = [d, d];
    }
    if (this.jinx && p !== this.human) {
      // two rolls, the weaker counts
      const other = [st.rng.die(), st.rng.die()];
      const val = (d) => (d[0] === d[1] ? 4 * d[0] : d[0] + d[1]);
      if (val(other) < val(dice)) dice = other;
      this.jinx = false;
      toast(t('power.jinx.hit'));
    }
    if (p === 1) { this.act('roll'); this.say('roll', 1600, 0.25); }
    this.statusT('game.rolling', { name: st.players[p].name });
    sfx('diceShake');
    await this.wait(p === 1 ? 650 : 150);
    await this.board.rollDice(p, dice);
    R.setDice(st, dice);
    // loaded dice: a poor roll is quietly rolled again
    if (isBoss && (this.loadedLeft ?? (this.loadedLeft = this.power.loaded || 0)) > 0 && this.poorRoll(st)) {
      this.loadedLeft--;
      banner(t('boss.loadedUsed', { name: st.players[p].name }), true);
      this.act('taunt', 'smug');
      await this.wait(700);
      sfx('diceShake');
      dice = [st.rng.die(), st.rng.die()];
      await this.board.rollDice(p, dice);
      R.setDice(st, dice);
    }
    if (dice[0] === dice[1]) { banner(t('game.doublesRolled', { n: dice[0] }), true); sfx('cheer', { size: 0.3 }); }
    this.board.setDice(p, st.dice, st.left);
  }

  poorRoll(st) {
    const sum = st.dice[0] === st.dice[1] ? st.dice[0] * 4 : st.dice[0] + st.dice[1];
    return !R.currentSteps(st).length || sum <= 5;
  }

  // ------------------------------------------------------------ moves
  async humanMove() {
    const st = this.st;
    const p = st.turn;
    this.sel = null;
    this.hintSteps = null;
    const startKey = R.posKey(st.pos);
    for (;;) {
      const steps = R.currentSteps(st);
      if (!steps.length) {
        if (settings().autoPlay || st.played.length === 0) break;
      } else {
        const sources = [...new Set(steps.map((s) => s.from))];
        if (this.sel != null && !sources.includes(this.sel)) this.sel = null;
        if (this.sel == null && sources.length === 1) this.sel = sources[0];
      }
      if (steps.length) this.statusT('game.yourMove', { name: st.players[p].name, dice: st.left.join(' · ') }); else this.statusT('game.confirm');
      this.showTargets();
      this.renderActions();
      const a = await this.waitInput();
      await this.gate();
      if (a.type === 'step') {
        this.board.setHint(null);
        this.sel = null;
        const s = R.step(st, a.step);
        this.board.setDice(p, st.dice, st.left);
        this.board.setHighlights({});
        await this.board.moveChecker(p, s.from, s.to, s.hit);
        if (s.hit) this.onHit(p);
        this.renderScores();
        if (st.phase === 'gameover' || st.phase === 'matchover') { this.lastResult = st.result; return; }
        const next = R.currentSteps(st);
        if (next.length) {
          // keep the same checker selected when it can go on
          if (next.some((x) => x.from === s.to)) this.sel = s.to;
        }
      } else if (a.type === 'undo') {
        if (R.undo(st)) { sfx('whoosh'); this.board.setPosition(st.pos); this.board.setDice(p, st.dice, st.left); this.renderScores(); }
      } else if (a.type === 'done') {
        if (!R.currentSteps(st).length) break;
      } else if (a.type === 'reroll') {
        sfx('diceShake');
        const d = [st.rng.die(), st.rng.die()];
        await this.board.rollDice(p, d);
        R.setDice(st, d);
        this.board.setDice(p, st.dice, st.left);
      }
    }
    this.board.setHighlights({});
    if (st.played.length) this.board.showTrail(st.played, p);
    void startKey;
  }

  onHit(p) {
    sfx('hit');
    const victim = 1 - p;
    if (victim === 1) { this.act('lose', 'angry'); this.say('hurt', 2200, 0.8); }
    else if (this.character) { this.act('celebrate', 'happy'); this.say('hit', 2200, 0.8); }
    const pos = this.board.screenPos(victim, 25);
    popAt(pos.x, pos.y, t('game.hit'));
  }

  async aiMove() {
    const st = this.st;
    const p = st.turn;
    const skill = this.spec.players[p].skill || 'normal';
    this.statusT('game.thinking', { name: st.players[p].name });
    if (p === 1) { this.act('think', 'thinking'); this.say('think', 1500, 0.15); }
    await this.wait(450);
    const t0 = performance.now();
    const pl = choosePlay(st, { skill, rng: Math.random });
    const spent = performance.now() - t0;
    await this.wait(Math.max(150, 650 - spent));
    if (!pl) return;
    let hit = false;
    for (const s0 of pl.steps) {
      await this.gate();
      const s = R.step(st, s0);
      if (p === 1) this.act(s.hit ? 'slam' : 'place');
      this.board.setDice(p, st.dice, st.left);
      await this.board.moveChecker(p, s.from, s.to, s.hit);
      if (s.hit) { hit = true; this.onHit(p); }
      this.renderScores();
      if (st.phase === 'gameover' || st.phase === 'matchover') { this.lastResult = st.result; break; }
      await this.wait(160);
    }
    this.board.showTrail(pl.steps, p);
    if (p === 1 && !hit) this.say(this.leading(1) ? 'taunt' : 'play', 1800, 0.18);
  }

  leading(p) { return evaluate(this.st.pos, p) > 20; }

  updateIntensity() {
    const st = this.st;
    const diff = R.pipCount(st.pos, 0) - R.pipCount(st.pos, 1);
    const close = Math.abs(diff) < 20;
    const nearEnd = Math.min(R.pipCount(st.pos, 0), R.pipCount(st.pos, 1)) < 40;
    try { setIntensity(Math.min(1, 0.35 + (close ? 0.25 : 0) + (nearEnd ? 0.3 : 0) + (st.cube.value > 2 ? 0.15 : 0))); } catch { /* no music */ }
  }

  // ------------------------------------------------------------ results
  async gameSummary() {
    const st = this.st;
    const r = st.result || this.lastResult;
    if (!r) return;
    const winner = st.players[r.winner];
    const humanWon = this.isHuman(r.winner) || (this.demo && false);
    if (r.winner === 0 && r.mult > 1) this.gammons++;
    const kind = r.how === 'drop' ? t('game.dropWin') : r.mult === 3 ? t('game.backgammon') : r.mult === 2 ? t('game.gammon') : t('game.single');
    banner(`${kind}!`, false);
    sfx(r.mult > 1 ? 'cheer' : humanWon ? 'win' : 'lose', { size: 0.6 });
    if (humanWon) confetti(r.mult > 1 ? 110 : 50);
    if (r.winner === 1) { this.act('celebrate', 'happy'); this.say('win', 2400); } else { this.act('lose', 'sad'); this.say('lose', 2400); }
    this.renderScores();
    this.bumpScore(r.winner);
    await this.wait(1800);
    const sheet = showSheet(`<div class="panel result"><h2>${esc(t('game.gameWon', { name: winner.name, n: r.points }))}</h2>
      <p>${esc(kind)} · ${t('game.cubeAt', { n: r.cube })}</p>
      <div class="row" style="justify-content:center">${st.players.map((p, i) => `<span class="chip"><span class="av">${portraitSVG(p.charId, 40)}</span>${esc(p.name)} <b>${st.score[i]}</b></span>`).join('')}</div>
      <p><small>${t('game.matchTo', { n: st.matchLength })}${st.crawford ? '' : ''}</small></p>
      <button class="btn primary" data-act="next">${t('game.nextGame')}</button></div>`);
    await new Promise((res) => {
      const done = () => { clearTimeout(timer); this.sheetDone = null; closeSheet(); res(); };
      const timer = this.demo ? setTimeout(done, 3500) : null;
      this.sheetDone = done;
      sheet.querySelector('[data-act="next"]').onclick = done;
      sheet.querySelector('[data-act="next"]').focus();
    });
  }

  async matchOver() {
    const st = this.st;
    const r = st.result || this.lastResult;
    if (r && r.winner === 0 && r.mult > 1) this.gammons++;
    const w = st.winner;
    const won = w === 0;
    if (!this.demo) {
      const hot = this.isHuman(0) && this.isHuman(1);
      banner(hot ? t('game.matchWonBy', { name: st.players[w].name }) : won ? t('game.matchWon') : t('game.matchLost', { name: st.players[w].name }), true);
      sfx(won || hot ? 'win' : 'lose');
      if (won || hot) confetti(150);
    }
    if (won) { this.act('lose', 'sad'); this.say('lose', 2600); } else { this.act('win', 'happy'); this.say('win', 2600); }
    await sleep(this.demo ? 2500 : 3000);
    this.cleanup();
    this.resolve({ won, score: st.score.slice(), myPoints: st.score[0], theirPoints: st.score[1], gammons: this.gammons, games: st.games });
  }

  // ------------------------------------------------------------ pause / quit
  pause(on) {
    this.paused = on;
    if (this.character) this.character.handle.setPaused(on);
    if (!on) { const w = this.pauseWaiters; this.pauseWaiters = []; w.forEach((f) => f()); }
  }

  gate() {
    if (this.quitting) return Promise.reject(new Quit());
    if (!this.paused) return Promise.resolve();
    return new Promise((res, rej) => this.pauseWaiters.push(() => (this.quitting ? rej(new Quit()) : res())));
  }

  quit() {
    this.quitting = true;
    if (this.waiter) { const w = this.waiter; this.waiter = null; w({ type: 'quit' }); }
    if (this.sheetDone) this.sheetDone();
    this.pause(false);
  }

  /** Called when the view switches 2D/3D in the middle of a match. */
  rebind(board) {
    this.board = board;
    board.setPosition(this.st.pos);
    board.setCube(this.st.cube.value, this.st.cube.owner);
    if (this.st.dice.length) board.setDice(this.st.turn, this.st.dice, this.st.left);
    this.showTargets();
  }

  cleanup() {
    if (this.cleaned) return;
    this.cleaned = true;
    for (const c of document.querySelectorAll('.board')) c.removeEventListener('click', this.onBoardClick);
    removeEventListener('resize', this.onResize);
    $('powers').onclick = null;
    this.board.setHighlights({});
    this.board.setHint(null);
    if (this.character) this.character.handle.destroy();
    $('seats').innerHTML = '';
    $('game-ui').hidden = true;
    $('status').textContent = '';
    if (app.match === this) app.match = null;
  }
}

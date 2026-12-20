// The 2D board (Canvas 2D): a hand-painted wooden backgammon board with a
// felt, leather, marble or neon playing field, glossy checkers, tumbling
// dice, the doubling cube, move highlights and hint arrows.
//
// The static board is baked into an offscreen layer on resize; checkers,
// dice and effects are drawn every frame from pre-rendered sprites.
// board3d.js implements the same API with three.js.

import {
  BOARDS, CHECKERS, BOARD_W, BOARD_H, CENTER_X, OUTER, LEFT, RIGHT, TOP, BOTTOM, BARW, FRAME, TRAYW, TRAYX,
  PLAYH, POINTLEN, R, OFFH, HALF, pointInfo, slot, toBoard, diceRest, cubeRest, pick as pickAt,
} from './bgeom.js';
import { surfaceCanvas } from './surfaces.js';

const TAU = Math.PI * 2;
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const PIPS = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

/** Default screen area of the board: below the opponent, above the action bar. */
export function defaultArea(W, H) {
  const portrait = H > W * 1.1;
  const top = portrait ? H * 0.31 : H * 0.355;
  const bottom = H - (portrait ? Math.max(64, H * 0.12) : Math.max(58, H * 0.095));
  const side = portrait ? 4 : Math.max(8, W * 0.02);
  return { x: side, y: top, w: W - side * 2, h: Math.max(80, bottom - top) };
}

export function createBoard2D(canvas, opts = {}) {
  const g = canvas.getContext('2d');
  let W = 1, H = 1, dpr = 1;
  let sc = 40, cx = 0, cy = 0; // px per unit, centre of the board on screen
  let style = BOARDS[opts.board] || BOARDS.tournament;
  let chk = CHECKERS[opts.checkers] || CHECKERS.classic;
  let accent = opts.accent || '#ffb347';
  let reduced = !!opts.reducedMotion;
  let showNumbers = opts.numbers !== false;
  const maxDpr = opts.maxDpr || 2;
  const areaFn = opts.area || defaultArea;
  const onEvent = opts.onEvent || (() => {});
  let layer = null;
  const sprite = [null, null]; // pre-rendered checker per player
  const edge = [null, null]; // edge-on (borne off) checker per player
  let sprites = []; // {p, loc (p's numbering), k, x, y, fly}
  let dice = []; // {v, x, y, rot, used, p, anim}
  let cube = { value: 1, owner: -1, x: cubeRest(-1).x, y: 0, rot: 0, anim: null, offered: false };
  let hl = { sources: [], targets: [], selected: null, p: 0 };
  let hint = [];
  let trail = []; // fading arrows of the last move
  let time = 0, shakeT = 0, shakeS = 0;
  let destroyed = false;

  // ------------------------------------------------------------ coordinates
  const X = (bx) => cx + (bx - CENTER_X) * sc;
  const Y = (by) => cy + by * sc;

  function resize() {
    const r = opts.size || canvas.getBoundingClientRect();
    W = Math.max(1, r.width || r.w || innerWidth);
    H = Math.max(1, r.height || r.h || innerHeight);
    dpr = opts.size ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const a = areaFn(W, H);
    sc = Math.min(a.w / BOARD_W, a.h / BOARD_H);
    cx = a.x + a.w / 2;
    cy = a.y + a.h / 2;
    bake();
    for (const s of sprites) if (!s.fly) Object.assign(s, target(s));
    placeDice(false);
  }

  // ------------------------------------------------------------ static layer
  function woodFill(c, x, y, w, h, cols, seed, vertical) {
    const gr = vertical ? c.createLinearGradient(x, y, x + w, y) : c.createLinearGradient(x, y, x, y + h);
    gr.addColorStop(0, cols[2]);
    gr.addColorStop(0.5, cols[0]);
    gr.addColorStop(1, cols[1]);
    c.fillStyle = gr;
    c.fillRect(x, y, w, h);
    // grain
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    let s = seed;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const n = Math.round((vertical ? w : h) / Math.max(1.5, sc * 0.05));
    for (let i = 0; i < n; i++) {
      c.globalAlpha = 0.025 + rnd() * 0.06;
      c.strokeStyle = rnd() < 0.3 ? '#ffffff' : '#000000';
      c.lineWidth = 0.4 + rnd() * 1.6 * (sc / 40);
      const o = rnd() * (vertical ? w : h);
      const amp = (1 + rnd() * 3) * (sc / 40);
      const fr = 2 + rnd() * 5;
      c.beginPath();
      const L = vertical ? h : w;
      for (let t = 0; t <= L; t += 6) {
        const d = o + Math.sin((t / L) * fr + i) * amp + Math.sin((t / L) * fr * 3.7 + i * 2) * amp * 0.3;
        if (vertical) { if (t === 0) c.moveTo(x + d, y + t); else c.lineTo(x + d, y + t); } else if (t === 0) c.moveTo(x + t, y + d); else c.lineTo(x + t, y + d);
      }
      c.stroke();
    }
    // a few knots
    for (let i = 0; i < 3; i++) {
      const kx = x + rnd() * w, ky = y + rnd() * h, kr = (3 + rnd() * 6) * (sc / 40);
      c.globalAlpha = 0.18;
      c.strokeStyle = '#1a0a02';
      for (let j = 1; j <= 4; j++) { c.beginPath(); c.ellipse(kx, ky, kr * j * (vertical ? 0.6 : 1.6), kr * j * (vertical ? 1.6 : 0.6), 0, 0, TAU); c.stroke(); }
    }
    c.restore();
    c.globalAlpha = 1;
  }

  function insetShadow(c, x, y, w, h, depth) {
    const sides = [
      [x, y, w, depth, x, y, x, y + depth],
      [x, y + h - depth * 0.6, w, depth * 0.6, x, y + h, x, y + h - depth * 0.6],
      [x, y, depth, h, x, y, x + depth, y],
      [x + w - depth * 0.6, y, depth * 0.6, h, x + w, y, x + w - depth * 0.6, y],
    ];
    for (const [rx, ry, rw, rh, x0, y0, x1, y1] of sides) {
      const gr = c.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, 'rgba(0,0,0,0.55)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gr;
      c.fillRect(rx, ry, rw, rh);
    }
  }

  function bake() {
    layer = document.createElement('canvas');
    layer.width = Math.round(W * dpr);
    layer.height = Math.round(H * dpr);
    const c = layer.getContext('2d');
    c.scale(dpr, dpr);
    const ox = X(OUTER.minX), oy = Y(OUTER.minY), ow = BOARD_W * sc, oh = BOARD_H * sc;
    const rr = sc * 0.35;
    // drop shadow
    c.save();
    if (opts.flat) c.shadowColor = 'transparent';
    if (!opts.flat) c.shadowColor = 'rgba(0,0,0,0.6)';
    c.shadowBlur = sc * 1.2;
    c.shadowOffsetY = sc * 0.45;
    c.fillStyle = style.frame[1];
    roundRect(c, ox, oy, ow, oh, rr); c.fill();
    c.restore();
    // frame
    c.save();
    roundRect(c, ox, oy, ow, oh, rr); c.clip();
    woodFill(c, ox, oy, ow, oh, style.frame, 1234, false);
    c.restore();
    // bevel
    c.lineWidth = Math.max(1, sc * 0.06);
    c.strokeStyle = 'rgba(255,255,255,0.18)';
    roundRect(c, ox + c.lineWidth, oy + c.lineWidth, ow - c.lineWidth * 2, oh - c.lineWidth * 2, rr); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.5)';
    roundRect(c, ox, oy, ow, oh, rr); c.stroke();

    // the two halves of the playing field and the tray
    const field = surfaceCanvas(style.field, 256);
    const pat = c.createPattern(field, 'repeat');
    const halves = [
      [X(LEFT), Y(TOP), HALF * sc, PLAYH * sc],
      [X(BARW / 2), Y(TOP), HALF * sc, PLAYH * sc],
    ];
    const tray = [X(RIGHT + FRAME), Y(TOP), TRAYW * sc, PLAYH * sc];
    for (const [x, y, w, h] of [...halves, tray]) {
      c.save();
      c.beginPath(); c.rect(x, y, w, h); c.clip();
      const m = new DOMMatrix().scaleSelf(sc / 40, sc / 40);
      pat.setTransform(m);
      c.fillStyle = pat;
      c.fillRect(x, y, w, h);
      // a soft light pool in the middle
      const lg = c.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, Math.max(w, h) * 0.75);
      lg.addColorStop(0, 'rgba(255,240,210,0.10)');
      lg.addColorStop(1, 'rgba(0,0,0,0.22)');
      c.fillStyle = lg;
      c.fillRect(x, y, w, h);
      c.restore();
    }
    // points
    for (let i = 1; i <= 24; i++) drawPoint(c, i);
    for (const [x, y, w, h] of [...halves, tray]) insetShadow(c, x, y, w, h, sc * 0.35);
    // tray divider and labels area
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(tray[0], Y(-0.03), tray[2], 0.06 * sc);
    // bar: raised wooden spine with brass hinges
    const bx = X(-BARW / 2), bw = BARW * sc;
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.5)';
    c.shadowBlur = sc * 0.3;
    c.fillStyle = style.bar;
    c.fillRect(bx, Y(TOP) - sc * 0.02, bw, PLAYH * sc + sc * 0.04);
    c.restore();
    woodFill(c, bx, Y(TOP), bw, PLAYH * sc, [style.bar, style.frame[1], style.frame[2]], 777, true);
    const sg = c.createLinearGradient(bx, 0, bx + bw, 0);
    sg.addColorStop(0, 'rgba(0,0,0,0.45)'); sg.addColorStop(0.18, 'rgba(255,255,255,0.08)');
    sg.addColorStop(0.5, 'rgba(255,255,255,0)'); sg.addColorStop(0.82, 'rgba(255,255,255,0.06)'); sg.addColorStop(1, 'rgba(0,0,0,0.45)');
    c.fillStyle = sg;
    c.fillRect(bx, Y(TOP), bw, PLAYH * sc);
    for (const hy of [-3.2, 3.2]) hinge(c, X(0), Y(hy));
    // brass corners
    for (const [x, y] of [[ox, oy], [ox + ow, oy], [ox, oy + oh], [ox + ow, oy + oh]]) corner(c, x, y);
    // inlay trim line around the playing area
    c.strokeStyle = style.trim;
    c.globalAlpha = 0.55;
    c.lineWidth = Math.max(1, sc * 0.035);
    c.strokeRect(X(LEFT) - sc * 0.16, Y(TOP) - sc * 0.16, (RIGHT - LEFT) * sc + sc * 0.32, PLAYH * sc + sc * 0.32);
    c.strokeRect(tray[0] - sc * 0.16, tray[1] - sc * 0.16, tray[2] + sc * 0.32, tray[3] + sc * 0.32);
    c.globalAlpha = 1;
    // point numbers on the frame (player 0's numbering)
    if (showNumbers && sc > 18) {
      c.font = `600 ${Math.round(sc * 0.3)}px Georgia, "Times New Roman", serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let i = 1; i <= 24; i++) {
        const { x, bottom } = pointInfo(i);
        const ty = bottom ? Y(BOTTOM + FRAME / 2) : Y(TOP - FRAME / 2);
        c.fillStyle = 'rgba(0,0,0,0.5)';
        c.fillText(String(i), X(x) + 1, ty + 1);
        c.fillStyle = style.trim;
        c.globalAlpha = 0.85;
        c.fillText(String(i), X(x), ty);
        c.globalAlpha = 1;
      }
    }
    // engraved name on the tray frame
    if (sc > 22) {
      c.save();
      c.translate(X(OUTER.maxX - FRAME / 2), Y(0));
      c.rotate(-Math.PI / 2);
      c.font = `700 ${Math.round(sc * 0.24)}px Georgia, serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = 'rgba(0,0,0,0.55)';
      c.fillText('BASTARD BACKGAMMON', 0, 1);
      c.fillStyle = style.trim;
      c.globalAlpha = 0.7;
      c.fillText('BASTARD BACKGAMMON', 0, 0);
      c.restore();
    }
    makeSprites();
  }

  function drawPoint(c, i) {
    const { x, bottom } = pointInfo(i);
    const odd = i % 2 === 1;
    const col = odd ? style.pointA : style.pointB;
    const base = bottom ? BOTTOM : TOP;
    const tip = bottom ? BOTTOM - POINTLEN : TOP + POINTLEN;
    const hw = 0.48;
    c.beginPath();
    c.moveTo(X(x - hw), Y(base));
    c.quadraticCurveTo(X(x - hw * 0.35), Y((base + tip) / 2), X(x), Y(tip));
    c.quadraticCurveTo(X(x + hw * 0.35), Y((base + tip) / 2), X(x + hw), Y(base));
    c.closePath();
    const gr = c.createLinearGradient(0, Y(base), 0, Y(tip));
    gr.addColorStop(0, col[0]);
    gr.addColorStop(1, col[1]);
    c.save();
    if (style.glow) { c.shadowColor = col[0]; c.shadowBlur = sc * 0.35; c.globalAlpha = 0.85; }
    c.fillStyle = gr;
    c.fill();
    c.restore();
    c.lineWidth = Math.max(0.7, sc * 0.025);
    c.strokeStyle = 'rgba(0,0,0,0.35)';
    c.stroke();
    // inlaid centre line and a fine trim along the edges
    c.save();
    c.clip();
    c.strokeStyle = 'rgba(255,255,255,0.18)';
    c.lineWidth = Math.max(0.5, sc * 0.02);
    c.beginPath();
    c.moveTo(X(x - hw + 0.1), Y(base));
    c.quadraticCurveTo(X(x - hw * 0.3 + 0.05), Y((base + tip) / 2), X(x), Y(tip + (bottom ? 0.3 : -0.3)));
    c.quadraticCurveTo(X(x + hw * 0.3 - 0.05), Y((base + tip) / 2), X(x + hw - 0.1), Y(base));
    c.stroke();
    c.restore();
  }

  function hinge(c, x, y) {
    const w = sc * 0.55, h = sc * 1.1;
    const gr = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    gr.addColorStop(0, '#6a4c10'); gr.addColorStop(0.4, '#f5dc8a'); gr.addColorStop(0.6, '#c9a24a'); gr.addColorStop(1, '#5a3c08');
    c.fillStyle = gr;
    roundRect(c, x - w / 2, y - h / 2, w, h, sc * 0.08); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#3a2a08';
    for (const dy of [-0.32, 0, 0.32]) { c.beginPath(); c.arc(x, y + dy * h, sc * 0.05, 0, TAU); c.fill(); }
  }

  function corner(c, x, y) {
    const r = sc * 0.42;
    const gr = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    gr.addColorStop(0, '#fff2b0'); gr.addColorStop(0.5, '#c9a24a'); gr.addColorStop(1, '#5a3c08');
    c.fillStyle = gr;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = 'rgba(60,40,8,0.8)';
    c.beginPath(); c.arc(x, y, r * 0.22, 0, TAU); c.fill();
  }

  // ------------------------------------------------------------ sprites
  function makeSprites() {
    const rpx = R * sc;
    for (let p = 0; p < 2; p++) {
      const set = chk.sets[p];
      const pad = Math.ceil(rpx * 0.5);
      const size = Math.ceil((rpx * 2 + pad * 2) * dpr);
      const cv = document.createElement('canvas');
      cv.width = cv.height = size;
      const c = cv.getContext('2d');
      c.scale(dpr, dpr);
      const m = rpx + pad;
      // body
      c.save();
      c.shadowColor = chk.glow ? set[1] : 'rgba(0,0,0,0.55)';
      c.shadowBlur = chk.glow ? rpx * 0.6 : rpx * 0.25;
      c.shadowOffsetY = chk.glow ? 0 : rpx * 0.12;
      c.fillStyle = set[3];
      c.beginPath(); c.arc(m, m, rpx, 0, TAU); c.fill();
      c.restore();
      const gr = c.createRadialGradient(m - rpx * 0.35, m - rpx * 0.4, rpx * 0.05, m, m, rpx);
      gr.addColorStop(0, set[0]); gr.addColorStop(0.55, set[1]); gr.addColorStop(1, set[2]);
      c.fillStyle = gr;
      c.beginPath(); c.arc(m, m, rpx * 0.96, 0, TAU); c.fill();
      if (chk.veins) {
        c.save(); c.beginPath(); c.arc(m, m, rpx * 0.95, 0, TAU); c.clip();
        c.strokeStyle = p === 0 ? 'rgba(90,90,100,0.35)' : 'rgba(160,220,190,0.25)';
        for (let v = 0; v < 5; v++) {
          c.lineWidth = 0.5 + v * 0.2;
          c.beginPath();
          let vx = m - rpx, vy = m - rpx * 0.6 + v * rpx * 0.35;
          c.moveTo(vx, vy);
          while (vx < m + rpx) { vx += rpx * 0.25; vy += Math.sin(vx * 0.7 + v * 3) * rpx * 0.12; c.lineTo(vx, vy); }
          c.stroke();
        }
        c.restore();
      }
      // grooves
      for (const [k, a] of [[0.78, 0.35], [0.5, 0.25]]) {
        c.lineWidth = Math.max(0.8, rpx * 0.06);
        c.strokeStyle = `rgba(0,0,0,${a})`;
        c.beginPath(); c.arc(m, m + 0.6, rpx * k, 0, TAU); c.stroke();
        c.strokeStyle = `rgba(255,255,255,${a * 0.8})`;
        c.beginPath(); c.arc(m, m - 0.6, rpx * k, 0, TAU); c.stroke();
      }
      // specular
      const sp = c.createRadialGradient(m - rpx * 0.4, m - rpx * 0.45, 0, m - rpx * 0.4, m - rpx * 0.45, rpx * (chk.metal ? 0.9 : 0.6));
      sp.addColorStop(0, `rgba(255,255,255,${chk.metal ? 0.85 : 0.55})`);
      sp.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sp;
      c.beginPath(); c.arc(m, m, rpx * 0.96, 0, TAU); c.fill();
      c.lineWidth = Math.max(0.6, rpx * 0.05);
      c.strokeStyle = 'rgba(0,0,0,0.5)';
      c.beginPath(); c.arc(m, m, rpx * 0.97, 0, TAU); c.stroke();
      sprite[p] = { cv, size: size / dpr, m };
      // edge-on checker for the tray
      const ew = Math.ceil((rpx * 2 + 4) * dpr), eh = Math.ceil((OFFH * sc + 2) * dpr);
      const ev = document.createElement('canvas');
      ev.width = ew; ev.height = eh;
      const e = ev.getContext('2d');
      e.scale(dpr, dpr);
      const eg = e.createLinearGradient(0, 0, 0, OFFH * sc);
      eg.addColorStop(0, set[0]); eg.addColorStop(0.45, set[1]); eg.addColorStop(1, set[2]);
      e.fillStyle = eg;
      roundRect(e, 2, 1, rpx * 2, OFFH * sc - 1, OFFH * sc * 0.4); e.fill();
      e.strokeStyle = 'rgba(0,0,0,0.5)'; e.lineWidth = 0.8; e.stroke();
      edge[p] = { cv: ev, w: ew / dpr, h: eh / dpr };
    }
  }

  // ------------------------------------------------------------ checkers
  function countAt(p, loc) { let n = 0; for (const s of sprites) if (s.p === p && s.loc === loc) n++; return n; }

  function target(s) {
    const n = countAt(s.p, s.loc);
    const b = toBoard(s.p, s.loc);
    const q = slot(s.p, b, s.k, n);
    return { x: q.x, y: q.y, flat: q.flat };
  }

  function restack() {
    const groups = new Map();
    for (const s of sprites) {
      const key = s.p + ':' + s.loc;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(s);
    }
    for (const list of groups.values()) {
      list.sort((a, b) => a.k - b.k);
      list.forEach((s, i) => { s.k = i; });
    }
  }

  function setPosition(pos) {
    sprites = [];
    for (let p = 0; p < 2; p++) {
      for (let loc = 0; loc <= 25; loc++) {
        for (let k = 0; k < pos[p][loc]; k++) {
          const s = { p, loc, k, x: 0, y: 0, flat: false, fly: null };
          sprites.push(s);
        }
      }
    }
    for (const s of sprites) Object.assign(s, target(s));
  }

  function flyTo(s, toLoc, dur, arc) {
    return new Promise((resolve) => {
      const x0 = s.x, y0 = s.y;
      s.loc = toLoc;
      s.k = 1e6; // on top
      restack();
      const tg = target(s);
      s.fly = { t: 0, dur: reduced ? dur * 0.4 : dur, x0, y0, x1: tg.x, y1: tg.y, arc, done: resolve };
    });
  }

  /** Animate a step of player p (from/to in p's numbering). */
  async function moveChecker(p, from, to, hit, dur = 0.42) {
    const list = sprites.filter((s) => s.p === p && s.loc === from).sort((a, b) => b.k - a.k);
    const s = list[0];
    if (!s) return;
    const dist = Math.hypot(...(() => { const a = slot(p, toBoard(p, from), 0, 1); const b = slot(p, toBoard(p, to), 0, 1); return [a.x - b.x, a.y - b.y]; })());
    const d = dur * (0.75 + Math.min(1, dist / 12) * 0.6);
    onEvent('lift', { p });
    const flight = flyTo(s, to, d, 0.6 + Math.min(2.2, dist * 0.18));
    if (hit) {
      const o = 1 - p;
      const victim = sprites.find((v) => v.p === o && v.loc === 25 - to);
      if (victim) {
        await new Promise((r) => setTimeout(r, d * 1000 * 0.85));
        onEvent('hit', { p });
        shake(0.6);
        await flyTo(victim, 25, 0.5, 2.2);
      }
    }
    await flight;
    onEvent(to === 0 ? 'bearoff' : 'land', { p, to });
  }

  // ------------------------------------------------------------ dice & cube
  function placeDice(animate) {
    if (!dice.length) return;
    const rest = diceRest(dice[0].p, dice.length);
    dice.forEach((d, i) => {
      if (!d.anim || !animate) { d.x = rest[i].x; d.y = rest[i].y; }
      d.rx = rest[i].x; d.ry = rest[i].y;
    });
  }

  function rollDice(p, vals) {
    return new Promise((resolve) => {
      const rest = diceRest(p, 2);
      const dir = p === 0 ? 1 : -1;
      const dur = reduced ? 0.35 : 1.05;
      dice = vals.map((v, i) => ({
        v, p, used: false, x: rest[i].x - dir * 1.5 + (i ? 0.8 : -0.6), y: dir * (PLAYH / 2 + 1.2), rot: Math.random() * TAU,
        rx: rest[i].x, ry: rest[i].y,
        anim: { t: 0, dur: dur + i * 0.08, x0: rest[i].x - dir * 1.5 + (i ? 0.8 : -0.6), y0: dir * (PLAYH / 2 + 1.2), spin: (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 6), face: 1, ft: 0, bounces: 0 },
      }));
      dice.resolve = resolve;
    });
  }

  function setDice(p, vals, left) {
    if (!vals || !vals.length) { dice = []; return; }
    const doubles = vals[0] === vals[1];
    const remaining = left ? left.slice() : vals.slice();
    const old = dice;
    dice = vals.map((v, i) => ({ v, p, used: false, rot: old[i] ? old[i].rot : (i ? 0.12 : -0.08), x: 0, y: 0, anim: null }));
    if (doubles) {
      // the right die stands for the first two moves of the double
      const n = remaining.length;
      dice[1].used = n <= 2;
      dice[0].used = n === 0;
    } else {
      for (const d of dice) {
        const k = remaining.indexOf(d.v);
        if (k >= 0) remaining.splice(k, 1); else d.used = true;
      }
    }
    dice.doubles = doubles;
    dice.left = left ? left.length : 2;
    placeDice(false);
  }

  function setCube(value, owner, offeredBy = -1) {
    const tg = offeredBy >= 0 ? { x: TRAYX, y: offeredBy === 0 ? -1.15 : 1.15 } : cubeRest(owner);
    cube.anim = { t: 0, dur: 0.6, x0: cube.x, y0: cube.y, x1: tg.x, y1: tg.y };
    cube.value = value;
    cube.owner = owner;
    cube.offered = offeredBy >= 0;
  }

  // ------------------------------------------------------------ highlights
  function setHighlights(h) {
    hl = { sources: h.sources || [], targets: h.targets || [], selected: h.selected ?? null, p: h.p ?? 0 };
  }
  function setHint(steps, p = 0) { hint = (steps || []).map((s) => ({ ...s, p })); }
  function showTrail(steps, p) {
    trail = (steps || []).map((s) => ({ ...s, p, t: 0 }));
  }

  // ------------------------------------------------------------ frame
  function frame(dt) {
    if (destroyed || !layer) return;
    time += dt;
    // flights
    for (const s of sprites) {
      if (s.fly) {
        const f = s.fly;
        f.t += dt;
        const k = Math.min(1, f.t / f.dur);
        const e = easeInOut(k);
        const tg = target(s);
        f.x1 = tg.x; f.y1 = tg.y;
        s.x = f.x0 + (f.x1 - f.x0) * e;
        s.y = f.y0 + (f.y1 - f.y0) * e;
        s.lift = Math.sin(k * Math.PI) * f.arc;
        s.flat = false;
        if (k >= 1) { s.fly = null; s.lift = 0; s.flat = tg.flat; f.done(); }
      } else {
        const tg = target(s);
        s.x += (tg.x - s.x) * Math.min(1, dt * 14);
        s.y += (tg.y - s.y) * Math.min(1, dt * 14);
        s.flat = tg.flat;
        s.lift = 0;
      }
    }
    // dice
    let rolling = false;
    for (const d of dice) {
      if (!d.anim) continue;
      rolling = true;
      const a = d.anim;
      a.t += dt;
      const k = Math.min(1, a.t / a.dur);
      const e = easeOut(k);
      d.x = a.x0 + (d.rx - a.x0) * e;
      d.y = a.y0 + (d.ry - a.y0) * e;
      d.hop = Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k) * 1.2;
      const b = Math.floor(k * 3);
      if (b > a.bounces && k < 0.95) { a.bounces = b; onEvent('dice', { p: d.p }); }
      d.rot += a.spin * dt * (1 - k);
      a.ft += dt;
      if (k < 0.8 && a.ft > 0.07) { a.ft = 0; a.face = 1 + Math.floor(Math.random() * 6); }
      if (k >= 0.8) a.face = d.v;
      if (k >= 1) { d.anim = null; d.hop = 0; }
    }
    if (!rolling && dice.resolve) { const r = dice.resolve; dice.resolve = null; r(); }
    // cube
    if (cube.anim) {
      const a = cube.anim;
      a.t += dt;
      const k = Math.min(1, a.t / a.dur);
      const e = easeInOut(k);
      cube.x = a.x0 + (a.x1 - a.x0) * e;
      cube.y = a.y0 + (a.y1 - a.y0) * e;
      cube.hop = Math.sin(k * Math.PI) * 0.6;
      if (k >= 1) { cube.anim = null; cube.hop = 0; }
    }
    for (const tr of trail) tr.t += dt;
    trail = trail.filter((tr) => tr.t < 2.6);
    if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
    draw();
  }

  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    if (shakeT > 0) {
      const a = shakeS * shakeT * sc * 0.4;
      g.translate((Math.random() - 0.5) * a, (Math.random() - 0.5) * a);
    }
    g.drawImage(layer, 0, 0, W, H);
    drawTrail();
    // target markers under the checkers
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);
    for (const t of hl.targets) drawTarget(t, pulse);
    // checkers: flat ones first, then by stack, flying ones last
    const order = sprites.slice().sort((a, b) => (a.fly ? 1 : 0) - (b.fly ? 1 : 0) || (b.flat ? 1 : 0) - (a.flat ? 1 : 0) || a.k - b.k);
    const sel = selectedSprite();
    const srcTops = new Set(hl.sources.map((loc) => topSprite(hl.p, loc)).filter(Boolean));
    for (const s of order) {
      if (s.flat && !s.fly) {
        const e = edge[s.p];
        g.drawImage(e.cv, X(s.x) - e.w / 2, Y(s.y) - e.h / 2, e.w, e.h);
        continue;
      }
      const lifted = s === sel ? 0.25 : 0;
      drawChecker(s, (s.lift || 0) + lifted, srcTops.has(s) ? pulse : -1, s === sel);
    }
    // stack counts above 5
    g.font = `700 ${Math.round(sc * 0.42)}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const seen = new Set();
    for (const s of sprites) {
      if (s.fly || s.flat) continue;
      const key = s.p + ':' + s.loc;
      if (seen.has(key)) continue;
      const n = countAt(s.p, s.loc);
      if (n <= 5 && s.loc !== 25) continue;
      if (s.loc === 25 && n < 2) continue;
      seen.add(key);
      const top = topSprite(s.p, s.loc);
      if (!top) continue;
      g.fillStyle = s.p === 0 ? '#2a1a10' : '#fff4e0';
      g.fillText(String(n), X(top.x), Y(top.y) + 1);
    }
    drawDice();
    drawCube();
    drawHint();
  }

  function topSprite(p, loc) {
    let best = null;
    for (const s of sprites) if (s.p === p && s.loc === loc && !s.fly && (!best || s.k > best.k)) best = s;
    return best;
  }
  function selectedSprite() { return hl.selected == null ? null : topSprite(hl.p, hl.selected); }

  function drawChecker(s, lift, ring, selected) {
    const sp = sprite[s.p];
    const x = X(s.x), y = Y(s.y);
    const L = lift * sc;
    if (L > 0) {
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.beginPath(); g.ellipse(x + L * 0.25, y + L * 0.35, R * sc, R * sc * 0.9, 0, 0, TAU); g.fill();
    }
    const scale = 1 + lift * 0.12;
    const sz = sp.size * scale;
    g.drawImage(sp.cv, x - sz / 2, y - L - sz / 2, sz, sz);
    if (ring >= 0 || selected) {
      g.save();
      g.strokeStyle = accent;
      g.shadowColor = accent;
      g.shadowBlur = sc * 0.4;
      g.globalAlpha = selected ? 1 : 0.45 + ring * 0.5;
      g.lineWidth = Math.max(2, sc * (selected ? 0.1 : 0.07));
      g.beginPath(); g.arc(x, y - L, R * sc * scale * 1.04, 0, TAU); g.stroke();
      g.restore();
    }
  }

  function targetXY(t) {
    const p = hl.p;
    const loc = t.loc;
    const n = countAt(p, loc);
    return slot(p, toBoard(p, loc), n, n + 1);
  }

  function drawTarget(t, pulse) {
    const p = hl.p;
    if (t.loc === 0) {
      const y0 = p === 0 ? 0.1 : TOP;
      g.save();
      g.fillStyle = accent;
      g.globalAlpha = 0.18 + pulse * 0.22;
      g.shadowColor = accent; g.shadowBlur = sc * 0.6;
      roundRect(g, X(RIGHT + FRAME), Y(y0), TRAYW * sc, (PLAYH / 2 - 0.1) * sc, sc * 0.15); g.fill();
      g.restore();
      return;
    }
    const q = targetXY(t);
    const x = X(q.x), y = Y(q.y);
    g.save();
    g.globalAlpha = 0.35 + pulse * 0.3;
    g.drawImage(sprite[p].cv, x - sprite[p].size / 2, y - sprite[p].size / 2, sprite[p].size, sprite[p].size);
    g.globalAlpha = 0.8;
    g.strokeStyle = accent;
    g.shadowColor = accent; g.shadowBlur = sc * 0.5;
    g.lineWidth = Math.max(2, sc * 0.07);
    g.setLineDash([sc * 0.18, sc * 0.12]);
    g.lineDashOffset = -time * sc * 0.6;
    g.beginPath(); g.arc(x, y, R * sc * 1.02, 0, TAU); g.stroke();
    g.restore();
    if (t.label) {
      g.font = `800 ${Math.round(sc * 0.36)}px system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#fff';
      g.fillText(t.label, x, y);
    }
  }

  function arrow(x0, y0, x1, y1, color, alpha, dashed, width) {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const bend = Math.min(len * 0.35, sc * 2.2);
    const cxp = mx - (dy / len) * bend, cyp = my + (dx / len) * bend * (y0 > 0 && y1 > 0 ? -1 : 1);
    g.save();
    g.globalAlpha = alpha;
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 4;
    if (dashed) { g.setLineDash([sc * 0.25, sc * 0.15]); g.lineDashOffset = -time * sc; }
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cxp, cyp, x1, y1); g.stroke();
    g.setLineDash([]);
    const a = Math.atan2(y1 - cyp, x1 - cxp);
    const hs = width * 3.2;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x1 - Math.cos(a - 0.45) * hs, y1 - Math.sin(a - 0.45) * hs);
    g.lineTo(x1 - Math.cos(a + 0.45) * hs, y1 - Math.sin(a + 0.45) * hs);
    g.closePath(); g.fill();
    g.restore();
  }

  function stepXY(p, loc, top) {
    const b = toBoard(p, loc);
    const n = Math.max(1, countAt(p, loc));
    const q = slot(p, b, top ? n - 1 : 0, n);
    return { x: X(q.x), y: Y(q.y) };
  }

  function drawHint() {
    for (const s of hint) {
      const a = stepXY(s.p, s.from, true), b = stepXY(s.p, s.to, false);
      arrow(a.x, a.y, b.x, b.y, '#ffe27a', 0.95, true, Math.max(2.5, sc * 0.09));
    }
  }
  function drawTrail() {
    for (const s of trail) {
      const alpha = s.t < 2 ? 0.55 : 0.55 * (1 - (s.t - 2) / 0.6);
      const a = stepXY(s.p, s.from, false), b = stepXY(s.p, s.to, true);
      arrow(a.x, a.y, b.x, b.y, s.p === 0 ? '#ffffff' : '#ff6a5a', alpha, false, Math.max(2, sc * 0.06));
    }
  }

  function drawDie(x, y, size, rot, v, p, used, hop) {
    g.save();
    g.translate(x, y - hop * sc);
    // shadow
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath(); g.ellipse(hop * sc * 0.3, size * 0.55 + hop * sc * 0.6, size * 0.55, size * 0.18, 0, 0, TAU); g.fill();
    g.rotate(rot);
    const body = p === 0 ? ['#ffffff', '#f2ead8', '#cfc3a6'] : ['#e0565a', '#a81c22', '#5a080c'];
    const pip = p === 0 ? '#1b1410' : '#fff6e6';
    const gr = g.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
    gr.addColorStop(0, body[0]); gr.addColorStop(0.5, body[1]); gr.addColorStop(1, body[2]);
    g.fillStyle = gr;
    roundRect(g, -size / 2, -size / 2, size, size, size * 0.2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.5)';
    roundRect(g, -size / 2 + 1.5, -size / 2 + 1.5, size - 3, size - 3, size * 0.17); g.stroke();
    const q = size * 0.26;
    for (const [px, py] of PIPS[v] || []) {
      const pg = g.createRadialGradient(px * q - size * 0.02, py * q - size * 0.02, 0, px * q, py * q, size * 0.1);
      pg.addColorStop(0, pip); pg.addColorStop(1, pip);
      g.fillStyle = pg;
      g.beginPath(); g.arc(px * q, py * q, size * 0.085, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.beginPath(); g.arc(px * q + size * 0.02, py * q + size * 0.025, size * 0.085, 0.2, Math.PI - 0.2); g.fill();
    }
    if (used) {
      g.fillStyle = 'rgba(20,10,5,0.55)';
      roundRect(g, -size / 2, -size / 2, size, size, size * 0.2); g.fill();
    }
    g.restore();
  }

  function drawDice() {
    const size = sc * 0.95;
    for (const d of dice) {
      const v = d.anim ? d.anim.face : d.v;
      drawDie(X(d.x), Y(d.y), size, d.rot, v, d.p, d.used, d.hop || 0);
    }
    if (dice.doubles && !dice.some((d) => d.anim)) {
      // four little markers under the dice for the moves of a double
      const left = dice.left;
      const y = Y(dice[0].y) + size * 0.95;
      for (let i = 0; i < 4; i++) {
        const x = X((dice[0].x + dice[1].x) / 2) + (i - 1.5) * size * 0.32;
        g.fillStyle = i < left ? accent : 'rgba(0,0,0,0.4)';
        g.beginPath(); g.arc(x, y, size * 0.09, 0, TAU); g.fill();
      }
    }
  }

  function drawCube() {
    const size = sc * 0.9;
    const x = X(cube.x), y = Y(cube.y) - (cube.hop || 0) * sc;
    g.save();
    g.translate(x, y);
    g.rotate(cube.owner === 1 ? Math.PI : 0);
    g.shadowColor = cube.offered ? accent : 'rgba(0,0,0,0.6)';
    g.shadowBlur = cube.offered ? sc * 0.8 : sc * 0.2;
    g.shadowOffsetY = cube.offered ? 0 : sc * 0.08;
    const gr = g.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
    gr.addColorStop(0, '#fffdf4'); gr.addColorStop(1, '#d9ccb0');
    g.fillStyle = gr;
    roundRect(g, -size / 2, -size / 2, size, size, size * 0.18); g.fill();
    g.shadowBlur = 0; g.shadowOffsetY = 0;
    g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#7a1010';
    g.font = `800 ${Math.round(size * (cube.value >= 10 || cube.value === 1 ? 0.46 : 0.6))}px Georgia, serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(cube.value === 1 ? 64 : cube.value), 0, size * 0.04);
    g.restore();
  }

  // ------------------------------------------------------------ picking
  function pick(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const bx = (clientX - r.left - cx) / sc + CENTER_X;
    const by = (clientY - r.top - cy) / sc;
    return pickAt(bx, by, dice);
  }

  /** CSS-pixel position of the top checker of a location (for pop-ups). */
  function screenPos(p, loc) {
    const n = Math.max(1, countAt(p, loc));
    const q = slot(p, toBoard(p, loc), n - 1, n);
    const r = canvas.getBoundingClientRect();
    return { x: r.left + X(q.x), y: r.top + Y(q.y) };
  }

  /** The board's rectangle on screen (CSS px). */
  function bounds() {
    return { x: X(OUTER.minX), y: Y(OUTER.minY), w: BOARD_W * sc, h: BOARD_H * sc };
  }

  function shake(s = 1) { if (!reduced) { shakeT = 0.35; shakeS = s; } }

  function setStyle(o) {
    if (o.board) style = BOARDS[o.board] || style;
    if (o.checkers) chk = CHECKERS[o.checkers] || chk;
    if (o.accent) accent = o.accent;
    if (o.numbers !== undefined) showNumbers = o.numbers;
    if (o.reducedMotion !== undefined) reduced = o.reducedMotion;
    bake();
  }

  return {
    kind: '2d', resize, frame, setPosition, moveChecker, rollDice, setDice, setCube, setHighlights, setHint, showTrail,
    pick, screenPos, bounds, shake, setStyle, layer: () => layer,
    destroy() { destroyed = true; },
  };
}

/**
 * The painted board as one flat canvas (frame, field, points, bar, tray),
 * px pixels per board unit: the texture of the 3D board.
 */
export function paintBoard(board, px = 120, numbers = true) {
  const w = Math.round(BOARD_W * px), h = Math.round(BOARD_H * px);
  const cv = document.createElement('canvas');
  const b = createBoard2D(cv, { board, numbers, flat: true, size: { w, h }, area: () => ({ x: 0, y: 0, w, h }) });
  b.resize();
  return b.layer();
}

function roundRect(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

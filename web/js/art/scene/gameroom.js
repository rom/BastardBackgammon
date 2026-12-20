// Basement game room at night.
// The room is laid out in real perspective (camera height = 1 unit, back
// wall 4 units away) so the cabinets, pool table and bar have proper depth.
// back = panelled walls, carpet, posters, dartboard, cue rack, neon tubes
// (unlit), arcade cabinets, pinball, jukebox, bar with stools;
// mid = arcade attract screens, pinball + jukebox lights, lit neon, the two
// pool players; front = pool table with balls, the hanging billiard lamp,
// a card table in the foreground; top = lamp cone, smoky haze, cigar smoke,
// ceiling fan, screen glow.

import {
  css, mix, lighten, darken, linear, radial, glow, glowEllipse, roundRect, makeSprite, drawSprite, drawPerson, makeRng,
} from './kit.js';

const DW = 4; // depth of the back wall
const BRASS = ['#6a4a14', '#f8e08a', '#c8962a', '#7a5418'];
const CHROME = [[0, '#5a5e66'], [0.3, '#f4f6fa'], [0.55, '#9aa0aa'], [1, '#3a3e46']];
const DISPLAY = '"Arial Black", "Helvetica Neue", Impact, sans-serif';
const SCRIPT = '"Brush Script MT", "Segoe Script", "Lucida Handwriting", cursive';

export default {
  id: 'game_room',
  name: { en: 'Game Room', sv: 'Spelrummet' },
  mood: 'night',
  vignette: 0.72,

  setup(env) {
    const { W, H, s, rng, cx } = env;
    const portrait = H > W;
    const st = { portrait, cx };
    st.HC = 2.6; // ceiling height in units (camera height = 1)
    st.ceil = H * (portrait ? 0.1 : 0.075);
    st.floorY = H * (portrait ? 0.62 : 0.64);
    st.F = (st.floorY - st.ceil) / st.HC; // px per unit on the back wall
    st.vy = st.floorY - st.F;
    st.Fp = st.F * DW;
    const hv = W / 2 / st.F; // visible half width of the back wall in units
    st.hv = hv;
    const b = Math.max(0.5, Math.min(1.0, hv * 0.3));
    // ----- left group: pinball (inner) + arcade cabinets
    st.pin = { X0: -b - 0.6, X1: -b, dB: DW - 0.02, len: 1.05, ph: rng() * 6 };
    st.arcades = [];
    const kinds = [0, 1, 2];
    let x = st.pin.X0 - 0.12;
    const cols = [['#1a2a6a', '#3a5ad8'], ['#6a1020', '#e8343c'], ['#1a1a1a', '#e8c030']];
    const titles = ['PIP INVADERS', 'DOT GAMMON', 'OUTRUN 6'];
    for (let i = 0; i < 3 && x > -hv * 1.25 - 0.6; i++) {
      st.arcades.push({ X1: x, X0: x - 0.56, dB: DW, D: 0.62, H: 1.52, kind: kinds[i], col: cols[i], title: titles[i] });
      x -= 0.66;
    }
    // ----- right group: jukebox + bar with stools
    st.juke = { X0: b, X1: b + 0.62, dB: DW, D: 0.5, ph: rng() * 6 };
    st.bar = { X0: st.juke.X1 + 0.22, X1: Math.max(st.juke.X1 + 2, hv * 1.4 + 0.5), dF: DW - 0.6, top: 0.92 };
    st.stools = [];
    for (let sx = st.bar.X0 + 0.32; sx < hv * 1.3; sx += 0.6) st.stools.push(sx);
    // ----- pool table, lamp, players
    st.table = { X0: -1.05, X1: 1.05, d0: 2.62, d1: 3.38, h: 0.68 };
    st.lamp = { X0: -0.82, X1: 0.82, d: 3.0, h: 1.55 };
    st.shooter = { X: 1.42, d: 3.0, dir: -1, ph: rng() * 6 };
    st.stander = { X: -0.72, d: 3.66, ph: rng() * 6 };
    // ----- wall pieces
    st.neon = { y: P(st, 0, DW, 2.16)[1], w: Math.min(0.95 * st.F * 1.25, W * 0.6) };
    st.dart = { X: -Math.min(0.62, b * 0.62), h: 1.3, r: 0.15 };
    st.fan = { X: Math.min(st.bar.X0 + 0.5, hv * 0.8), d: 3.62, h: st.HC - 0.26, a: rng() * 6 };
    st.card = { X: -1.78, d: 2.05, h: 0.62, r: 0.42 };
    // haze + smoke
    st.haze = [];
    for (let i = 0; i < Math.round(10 * env.pm) + 3; i++) st.haze.push({ u: rng(), v: rng(), ph: rng() * 6, sp: rng.range(0.02, 0.05), r: rng.range(0.35, 0.6) });
    st.smoke = [];
    st.rng = rng;
    // ----- sprites
    const hazeR = 64;
    st.hazeSp = makeSprite(hazeR * 2, hazeR * 2, hazeR, hazeR, 1, (g) => {
      const r2 = makeRng(5);
      for (let i = 0; i < 9; i++) {
        const x2 = r2.range(-28, 28), y2 = r2.range(-14, 14), rr = r2.range(20, 36);
        g.fillStyle = radial(g, x2, y2, 0, rr, [[0, '#d8f0e0', 0.09], [1, '#d8f0e0', 0]]);
        g.fillRect(x2 - rr, y2 - rr, rr * 2, rr * 2);
      }
    });
    // neon: lit version with baked glow
    st.neonSp = makeNeon(env, st, true);
    st.beerSp = makeBeer(env, st, true);
    // arcade screen backgrounds
    for (const a of st.arcades) cabinetGeom(st, a);
    for (const a of st.arcades) {
      const { sx, sy, sw, sh } = a.scr;
      a.bg = makeSprite(sw, sh, 0, 0, env.dpr, (g) => screenBg(g, a.kind, sw, sh, env));
      a.glass = makeSprite(sw, sh, 0, 0, env.dpr, (g) => screenGlass(g, sw, sh, s));
      void sx; void sy;
    }
    pinGeom(st, env);
    // fan blade
    const fr = (0.42 * st.Fp) / st.fan.d;
    st.fan.r = fr;
    st.blade = makeSprite(fr * 1.05, 36 * s, 0, 18 * s, env.dpr, (g) => {
      g.fillStyle = linear(g, 0, -12 * s, 0, 12 * s, [[0, env.nc('#6a4a30')], [1, env.nc('#2a1a10')]]);
      g.beginPath();
      g.moveTo(10 * s, -4 * s);
      g.quadraticCurveTo(fr * 0.6, -14 * s, fr, -9 * s);
      g.quadraticCurveTo(fr * 1.03, 0, fr, 9 * s);
      g.quadraticCurveTo(fr * 0.6, 12 * s, 10 * s, 4 * s);
      g.fill();
    });
    return st;
  },

  // ------------------------------------------------------------------ back
  bake(g, env, st) {
    const { W, H, s, rng, cx } = env;
    const { ceil, floorY, F } = st;
    // ----- ceiling: acoustic tiles in perspective
    g.fillStyle = linear(g, 0, 0, 0, ceil, [[0, '#0e0a0a'], [1, '#2a2220']]);
    g.fillRect(0, 0, W, ceil + 2);
    g.strokeStyle = css('#000000', 0.55);
    g.lineWidth = 1.2 * s;
    const dTop = (st.Fp * (st.HC - 1)) / Math.max(1, st.vy);
    for (let X = -Math.ceil(st.hv * 2); X <= Math.ceil(st.hv * 2); X += 0.6) {
      const a = P(st, X, DW, st.HC), b = P(st, X, dTop * 0.9, st.HC);
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
      g.stroke();
    }
    for (let d = DW - 0.6; d > dTop * 0.9; d -= 0.6) {
      const y = P(st, 0, d, st.HC)[1];
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
    }
    // ----- walls: knotty pine boards above the rail, dark raised panels below
    const railY = P(st, 0, DW, 0.92)[1];
    g.fillStyle = linear(g, 0, ceil, 0, railY, [[0, '#3a2010'], [1, '#6a3e1e']]);
    g.fillRect(0, ceil, W, floorY - ceil);
    const bw = 0.17 * F;
    for (let x = (cx % bw) - bw; x < W; x += bw) {
      g.fillStyle = css(mix('#7a4824', '#4a2a14', rng()), 0.55);
      g.fillRect(x + 1.5 * s, ceil, bw - 3 * s, railY - ceil);
      // grain streaks
      g.strokeStyle = css('#2a1408', 0.18);
      g.lineWidth = 1 * s;
      for (let k = 0; k < 3; k++) {
        const gx = x + rng.range(0.2, 0.8) * bw;
        g.beginPath();
        g.moveTo(gx, ceil);
        g.bezierCurveTo(gx + rng.range(-6, 6) * s, ceil + (railY - ceil) * 0.3, gx + rng.range(-6, 6) * s, ceil + (railY - ceil) * 0.7, gx, railY);
        g.stroke();
      }
      if (rng() < 0.55) {
        const ky = rng.range(ceil + 20 * s, railY - 20 * s), kx = x + rng.range(0.25, 0.75) * bw;
        g.fillStyle = css('#2a1208', 0.6);
        g.beginPath();
        g.ellipse(kx, ky, 4 * s, 7 * s, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = css('#2a1208', 0.3);
        g.beginPath();
        g.ellipse(kx, ky, 7 * s, 12 * s, 0, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = css('#120804', 0.85);
      g.fillRect(x, ceil, 1.5 * s, railY - ceil);
    }
    g.fillStyle = linear(g, 0, railY, 0, floorY, [[0, '#2a160a'], [1, '#160a04']]);
    g.fillRect(0, railY, W, floorY - railY);
    const pw = 0.6 * F;
    for (let x = (cx % pw) - pw; x < W; x += pw) {
      g.strokeStyle = css('#000000', 0.7);
      g.lineWidth = 2.5 * s;
      g.strokeRect(x + 10 * s, railY + 18 * s, pw - 20 * s, floorY - railY - 42 * s);
      g.strokeStyle = css('#8a5a30', 0.25);
      g.lineWidth = 1.2 * s;
      g.strokeRect(x + 13 * s, railY + 21 * s, pw - 20 * s, floorY - railY - 42 * s);
    }
    g.fillStyle = linear(g, 0, railY - 8 * s, 0, railY + 10 * s, [[0, '#9a6a3a'], [0.5, '#4a2a14'], [1, '#1a0c04']]);
    g.fillRect(0, railY - 8 * s, W, 16 * s);
    g.fillStyle = css('#0a0402');
    g.fillRect(0, floorY - 16 * s, W, 16 * s);
    // crown
    g.fillStyle = linear(g, 0, ceil - 4 * s, 0, ceil + 18 * s, [[0, '#6a4020'], [1, '#1a0c04']]);
    g.fillRect(0, ceil - 4 * s, W, 20 * s);
    // dim the walls: it's a basement at night
    g.fillStyle = linear(g, 0, ceil, 0, floorY, [[0, '#000000', 0.55], [0.5, '#000000', 0.35], [1, '#000000', 0.5]]);
    g.fillRect(0, ceil, W, floorY - ceil);

    // ----- casino carpet
    drawCarpet(g, env, st);

    // ----- wall decor
    drawPosters(g, env, st);
    drawDartboard(g, env, st);
    drawCueRack(g, env, st);
    drawNeonOff(g, env, st);
    // ----- bar (back wall shelving, counter, stools)
    drawBar(g, env, st);
    // ----- left group: arcades (outermost first), then the pinball
    for (let i = st.arcades.length - 1; i >= 0; i--) drawCabinet(g, env, st, st.arcades[i]);
    drawPinball(g, env, st);
    // ----- jukebox body
    drawJukebox(g, env, st);
    for (const sx of st.stools) drawStool(g, env, st, sx);
    env.grade(g);
  },

  // ----------------------------------------------------------------- front
  bakeFront(g, env, st) {
    drawPoolTable(g, env, st);
    drawLamp(g, env, st);
    drawCardTable(g, env, st);
    env.grade(g);
  },

  update(dt, env, st) {
    const { s, rng } = env;
    st.fan.a += dt * 1.1;
    // cigar smoke from the ashtray
    const ash = st.ashtray;
    if (ash && st.smoke.length < 14 * env.pm + 3 && rng() < 0.3) {
      st.smoke.push({ x: ash[0], y: ash[1], r: rng.range(3, 5) * s, life: 0, max: rng.range(3, 5), ph: rng() * 6 });
    }
    for (let i = st.smoke.length - 1; i >= 0; i--) {
      const p = st.smoke[i];
      p.life += dt;
      p.y -= 16 * s * dt;
      p.x += Math.sin(env.t * 1.2 + p.ph + p.life) * 14 * s * dt;
      p.r += 4 * s * dt;
      if (p.life > p.max) st.smoke.splice(i, 1);
    }
  },

  drawMid(g, env, st) {
    const { s, t } = env;
    const beat = env.beat();
    // neon signs (flicker now and then)
    const fl = neonFlicker(t);
    drawSprite(g, st.neonSp, env.cx, st.neon.y, 0, 1, fl);
    glowEllipse(g, env.cx, st.neon.y, st.neon.w * 0.7, st.neon.w * 0.22, '#ff3a8a', 0.18 * fl);
    if (st.beerPos) {
      const fb = 0.92 + 0.08 * Math.sin(t * 40) * (Math.sin(t * 0.7) > 0.9 ? 1 : 0);
      drawSprite(g, st.beerSp, st.beerPos[0], st.beerPos[1], 0, 1, fb);
      glow(g, st.beerPos[0], st.beerPos[1], st.beerSp.w * 0.6, '#ffaa30', 0.16 * fb);
    }
    // arcade attract screens
    for (const a of st.arcades) drawScreen(g, env, a, t);
    // pinball lights
    drawPinLights(g, env, st, t, beat);
    // jukebox lights
    drawJukeLights(g, env, st, t, beat);
    // players around the pool table
    drawStander(g, env, st, t);
    drawShooter(g, env, st, t);
    void s;
  },

  drawTop(g, env, st) {
    const { s, t } = env;
    const L = st.lamp;
    const tb = st.table;
    // lamp: glowing domes, cone of light onto the felt, smoky haze
    const k = 0.97 + 0.03 * Math.sin(t * 2.3);
    g.save();
    g.globalCompositeOperation = 'lighter';
    const a0 = P(st, L.X0 + 0.05, L.d, L.h - 0.1), a1 = P(st, L.X1 - 0.05, L.d, L.h - 0.1);
    const b0 = P(st, tb.X0 - 0.25, tb.d0 + 0.05, tb.h), b1 = P(st, tb.X1 + 0.25, tb.d0 + 0.05, tb.h);
    g.fillStyle = linear(g, 0, a0[1], 0, b0[1], [[0, '#f0ffe0', 0.16 * k], [1, '#f0ffe0', 0.03]]);
    g.beginPath();
    g.moveTo(a0[0], a0[1]);
    g.lineTo(a1[0], a1[1]);
    g.lineTo(b1[0], b1[1]);
    g.lineTo(b0[0], b0[1]);
    g.closePath();
    g.fill();
    g.restore();
    // haze drifting in the cone
    if (env.quality > 0) {
      const cw = b1[0] - b0[0], ch = b0[1] - a0[1];
      for (const h of st.haze) {
        const u = (h.u + t * h.sp) % 1;
        const x = b0[0] + u * cw, y = a0[1] + ch * (0.25 + 0.6 * h.v) + Math.sin(t * 0.3 + h.ph) * 10 * s;
        const r = h.r * ch * 0.7;
        const a = Math.sin(u * Math.PI) * 0.7;
        g.globalAlpha = a;
        g.drawImage(st.hazeSp.canvas, x - r, y - r * 0.6, r * 2, r * 1.2);
      }
      g.globalAlpha = 1;
    }
    for (const dx of st.domes) {
      const p = P(st, dx, L.d, L.h - 0.1);
      glow(g, p[0], p[1], 160 * s * k * (st.F / (300 * s)), '#e0ffd0', 0.35);
      glowEllipse(g, p[0], p[1] + 2 * s, st.domeW * 0.5, 6 * s, '#ffffff', 0.7);
    }
    // cigar smoke
    for (const p of st.smoke) {
      const a = Math.sin((p.life / p.max) * Math.PI) * 0.2;
      g.fillStyle = radial(g, p.x, p.y, 0, p.r, [[0, '#d8d8e0', a], [1, '#d8d8e0', 0]]);
      g.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    if (st.ashtray) glow(g, st.ashtray[0] + 6 * s, st.ashtray[1], 10 * s, '#ff6a20', 0.6 + 0.3 * Math.sin(t * 2));
    // ceiling fan
    const f = st.fan;
    const fp = P(st, f.X, f.d, f.h);
    const top = P(st, f.X, f.d, st.HC);
    g.strokeStyle = css(env.nc('#1a1410'));
    g.lineWidth = 4 * s;
    g.beginPath();
    g.moveTo(fp[0], Math.min(0, top[1]));
    g.lineTo(fp[0], fp[1]);
    g.stroke();
    for (let i = 0; i < 4; i++) {
      g.save();
      g.translate(fp[0], fp[1] + 4 * s);
      g.scale(1, 0.16);
      g.rotate(f.a + (i / 4) * Math.PI * 2);
      drawSprite(g, st.blade, 0, 0);
      g.restore();
    }
    g.fillStyle = linear(g, fp[0] - 22 * s, 0, fp[0] + 22 * s, 0, [[0, env.nc('#3a3028')], [0.5, env.nc('#8a7a60')], [1, env.nc('#2a2018')]]);
    roundRect(g, fp[0] - 20 * s, fp[1] - 8 * s, 40 * s, 18 * s, 8 * s);
    g.fill();
  },
};

// ---------------------------------------------------------------------------
// projection

/** World (X lateral, d depth, h height) to screen. Camera at height 1. */
function P(st, X, d, h) {
  return [st.cx + (st.Fp * X) / d, st.vy + (st.Fp * (1 - h)) / d];
}
function poly(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}
function quad(g, st, a, b, c, d) {
  poly(g, [P(st, ...a), P(st, ...b), P(st, ...c), P(st, ...d)]);
}

function neonFlicker(t) {
  // mostly steady, occasional stutter
  const k = Math.sin(t * 0.37) * Math.sin(t * 0.91);
  if (k > 0.82) return 0.35 + 0.65 * (Math.sin(t * 60) > 0 ? 1 : 0);
  return 0.94 + 0.06 * Math.sin(t * 9);
}

// ---------------------------------------------------------------------------
// floor + wall decor

function drawCarpet(g, env, st) {
  const { W, H, s, rng } = env;
  const { floorY } = st;
  g.save();
  g.beginPath();
  g.rect(0, floorY, W, H - floorY);
  g.clip();
  g.fillStyle = css('#2a0a10');
  g.fillRect(0, floorY, W, H - floorY);
  const T = 0.42;
  const dNear = st.Fp / (H - st.vy) - T;
  const xm = st.hv * 1.1 + 1;
  for (let d = DW; d > dNear; d -= T) {
    for (let X = -Math.ceil(xm / T) * T; X < xm; X += T) {
      const i = Math.round(X / T), j = Math.round(d / T);
      const c = (i + j) % 2 ? '#3a0e16' : '#2a0810';
      g.fillStyle = css(mix(c, '#000000', rng() * 0.08));
      quad(g, st, [X, d, 0], [X + T, d, 0], [X + T, d - T, 0], [X, d - T, 0]);
      g.fill();
      // gold-and-teal medallion
      const mx = X + T / 2, md = d - T / 2;
      const rr = T * 0.34;
      g.fillStyle = css('#b8862a', 0.55);
      quad(g, st, [mx, md + rr, 0], [mx + rr, md, 0], [mx, md - rr, 0], [mx - rr, md, 0]);
      g.fill();
      g.fillStyle = css('#1a5a5a', 0.7);
      quad(g, st, [mx, md + rr * 0.55, 0], [mx + rr * 0.55, md, 0], [mx, md - rr * 0.55, 0], [mx - rr * 0.55, md, 0]);
      g.fill();
      g.fillStyle = css('#d8a83a', 0.4);
      for (const [ox, od] of [[0, 0], [T / 2, 0], [0, T / 2], [T / 2, T / 2]]) {
        const p = P(st, X + ox, d - od, 0);
        g.beginPath();
        g.arc(p[0], p[1], (2.6 * s * st.Fp) / (d * st.F * 4) * 1.6, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  // shading: dark distance + dark foreground, lamp pool on the carpet
  const tb = st.table;
  const c = P(st, 0, (tb.d0 + tb.d1) / 2, 0);
  glowEllipse(g, c[0], c[1], (tb.X1 - tb.X0) * st.Fp / 3 * 0.8, 70 * s, '#b0e0a0', 0.05);
  g.fillStyle = linear(g, 0, floorY, 0, H, [[0, '#000000', 0.6], [0.3, '#000000', 0.3], [1, '#000000', 0.55]]);
  g.fillRect(0, floorY, W, H - floorY);
  g.restore();
}

function framed(g, x, y, w, h, s, frame = '#0a0a0a') {
  g.fillStyle = css('#000000', 0.5);
  g.fillRect(x + 6 * s, y + 8 * s, w, h);
  g.fillStyle = css(frame);
  g.fillRect(x - 5 * s, y - 5 * s, w + 10 * s, h + 10 * s);
  g.strokeStyle = css('#8a8a8a', 0.4);
  g.lineWidth = 1 * s;
  g.strokeRect(x - 4 * s, y - 4 * s, w + 8 * s, h + 8 * s);
}

function drawPosters(g, env, st) {
  const { s, rng } = env;
  const F = st.F;
  const list = [];
  // above the arcades
  if (st.arcades.length) {
    const a = st.arcades[0];
    list.push({ X: a.X0 + 0.04, w: 0.48, h0: 1.72, h1: 2.3, k: 0 });
    if (st.arcades[1]) list.push({ X: st.arcades[1].X0 + 0.02, w: 0.52, h0: 1.78, h1: 2.22, k: 1 });
    if (st.arcades[2]) list.push({ X: st.arcades[2].X0 + 0.04, w: 0.48, h0: 1.72, h1: 2.3, k: 3 });
  }
  // above the jukebox
  list.push({ X: st.juke.X0 + 0.03, w: 0.56, h0: 1.56, h1: 2.3, k: 2 });
  for (const p of list) {
    const [x, y1] = P(st, p.X, DW, p.h0);
    const y0 = P(st, 0, DW, p.h1)[1];
    const w = p.w * F, h = y1 - y0;
    if (x + w < 0 || x > env.W) continue;
    framed(g, x, y0, w, h, s);
    g.save();
    g.beginPath();
    g.rect(x, y0, w, h);
    g.clip();
    const fs = Math.min(h * 0.24, w * 0.16);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (p.k === 0) {
      // space shooter poster
      g.fillStyle = linear(g, 0, y0, 0, y1, [[0, '#0a0a2a'], [1, '#2a0a4a']]);
      g.fillRect(x, y0, w, h);
      for (let i = 0; i < 30; i++) {
        g.fillStyle = css('#ffffff', rng.range(0.3, 0.9));
        g.fillRect(x + rng() * w, y0 + rng() * h, 1.5 * s, 1.5 * s);
      }
      g.fillStyle = css('#3aff6a');
      for (let i = 0; i < 4; i++) pixelAlien(g, x + w * (0.2 + i * 0.2), y0 + h * 0.62, w * 0.012, i % 2);
      g.font = `900 ${fs}px ${DISPLAY}`;
      g.fillStyle = linear(g, 0, y0 + h * 0.12, 0, y0 + h * 0.38, [[0, '#fff0a0'], [1, '#ff5a1a']]);
      g.fillText('PIP', x + w / 2, y0 + h * 0.2);
      g.font = `900 ${fs * 0.62}px ${DISPLAY}`;
      g.fillText('INVADERS', x + w / 2, y0 + h * 0.4);
    } else if (p.k === 1) {
      // double-six dice poster
      g.fillStyle = linear(g, x, y0, x + w, y1, [[0, '#e8343c'], [1, '#6a0a1a']]);
      g.fillRect(x, y0, w, h);
      for (const [dx, a] of [[0.32, -0.2], [0.66, 0.25]]) {
        g.save();
        g.translate(x + w * dx, y0 + h * 0.58);
        g.rotate(a);
        const ds = h * 0.36;
        g.fillStyle = css('#f8f4ec');
        roundRect(g, -ds / 2, -ds / 2, ds, ds, ds * 0.16);
        g.fill();
        g.fillStyle = css('#1a1a1a');
        for (const [px, py] of [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]]) {
          g.beginPath();
          g.arc(px * ds * 0.25, py * ds * 0.27, ds * 0.08, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
      }
      g.font = `900 ${fs * 0.8}px ${DISPLAY}`;
      g.fillStyle = css('#fff4d0');
      g.fillText('DOUBLE SIX', x + w / 2, y0 + h * 0.16);
    } else if (p.k === 2) {
      // rock'n'roll night with a record
      g.fillStyle = linear(g, 0, y0, 0, y1, [[0, '#f4d080'], [1, '#e8904a']]);
      g.fillRect(x, y0, w, h);
      const rx = x + w / 2, ry = y0 + h * 0.6, rr = Math.min(w, h) * 0.3;
      g.fillStyle = css('#141414');
      g.beginPath();
      g.arc(rx, ry, rr, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = css('#3a3a3a');
      g.lineWidth = 1 * s;
      for (const k of [0.8, 0.65, 0.5]) {
        g.beginPath();
        g.arc(rx, ry, rr * k, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = css('#e8343c');
      g.beginPath();
      g.arc(rx, ry, rr * 0.3, 0, Math.PI * 2);
      g.fill();
      g.font = `italic 700 ${fs * 0.9}px ${SCRIPT}`;
      g.fillStyle = css('#8a1a1a');
      g.fillText("Rock'n'Roll", x + w / 2, y0 + h * 0.15);
      g.font = `900 ${fs * 0.42}px ${DISPLAY}`;
      g.fillStyle = css('#1a1a3a');
      g.fillText('FRIDAY NIGHT', x + w / 2, y0 + h * 0.93);
    } else {
      // retro racing sunset
      g.fillStyle = linear(g, 0, y0, 0, y1, [[0, '#2a0a4a'], [0.5, '#e83a8a'], [1, '#ffb040']]);
      g.fillRect(x, y0, w, h);
      g.fillStyle = css('#ffe060');
      g.beginPath();
      g.arc(x + w / 2, y0 + h * 0.62, h * 0.3, Math.PI, 0);
      g.fill();
      g.fillStyle = css('#2a0a4a');
      for (let k = 0; k < 4; k++) g.fillRect(x, y0 + h * (0.42 + k * 0.05), w, h * 0.012 * (k + 1));
      g.fillStyle = css('#1a0a2a');
      g.fillRect(x, y0 + h * 0.62, w, h * 0.38);
      g.strokeStyle = css('#ff3aff', 0.8);
      g.lineWidth = 1 * s;
      for (let k = -6; k <= 6; k++) {
        g.beginPath();
        g.moveTo(x + w / 2 + k * 2 * s, y0 + h * 0.62);
        g.lineTo(x + w / 2 + k * w * 0.18, y1);
        g.stroke();
      }
      g.font = `italic 900 ${fs * 0.7}px ${DISPLAY}`;
      g.fillStyle = css('#ffffff');
      g.fillText('OUTRUN 6', x + w / 2, y0 + h * 0.16);
    }
    g.fillStyle = linear(g, x, y0, x + w, y1, [[0, '#ffffff', 0.12], [0.5, '#ffffff', 0], [1, '#000000', 0.2]]);
    g.fillRect(x, y0, w, h);
    g.restore();
  }
}

function pixelAlien(g, x, y, u, frame) {
  const rows = frame
    ? ['0010000100', '0001001000', '0011111100', '0110110110', '1111111111', '1011111101', '1010000101', '0001001000']
    : ['0010000100', '1001001001', '1011111101', '1110110111', '1111111111', '0111111110', '0010000100', '0100000010'];
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < 10; c++) if (rows[r][c] === '1') g.fillRect(x + (c - 5) * u, y + (r - 4) * u, u, u);
  }
}

function drawDartboard(g, env, st) {
  const { s } = env;
  const [x, y] = P(st, st.dart.X, DW, st.dart.h);
  const r = st.dart.r * st.F;
  // cabinet with open doors
  const cw = r * 1.4;
  g.fillStyle = css('#000000', 0.45);
  g.fillRect(x - cw + 8 * s, y - cw + 10 * s, cw * 2, cw * 2);
  g.fillStyle = linear(g, x - cw, 0, x + cw, 0, [[0, '#2a1408'], [0.5, '#4a2810'], [1, '#2a1408']]);
  g.fillRect(x - cw, y - cw, cw * 2, cw * 2);
  for (const sd of [-1, 1]) {
    g.fillStyle = linear(g, 0, y - cw, 0, y + cw, [[0, '#5a3418'], [1, '#2a1408']]);
    g.beginPath();
    g.moveTo(x + sd * cw, y - cw);
    g.lineTo(x + sd * cw * 1.7, y - cw * 0.9);
    g.lineTo(x + sd * cw * 1.7, y + cw * 0.9);
    g.lineTo(x + sd * cw, y + cw);
    g.fill();
    // chalk scoreboard on the door
    g.fillStyle = css('#1a2420');
    g.beginPath();
    g.moveTo(x + sd * cw * 1.08, y - cw * 0.85);
    g.lineTo(x + sd * cw * 1.62, y - cw * 0.77);
    g.lineTo(x + sd * cw * 1.62, y + cw * 0.77);
    g.lineTo(x + sd * cw * 1.08, y + cw * 0.85);
    g.fill();
    g.strokeStyle = css('#e8e8e0', 0.55);
    g.lineWidth = 1 * s;
    for (let k = 0; k < 5; k++) {
      const yy = y - cw * 0.6 + k * cw * 0.28;
      g.beginPath();
      g.moveTo(x + sd * cw * 1.18, yy);
      g.lineTo(x + sd * cw * (1.3 + ((k * 7) % 3) * 0.08), yy + 1 * s);
      g.stroke();
    }
  }
  g.fillStyle = css('#111');
  g.beginPath();
  g.arc(x, y, r * 1.08, 0, Math.PI * 2);
  g.fill();
  const segs = 20;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2 - Math.PI / 2 - Math.PI / segs, a1 = a0 + (Math.PI * 2) / segs;
    for (const [r0, r1, ca, cb] of [[0.12, 0.95, '#1a1a1a', '#efe2c0'], [0.58, 0.64, '#c8282a', '#2a8a3a'], [0.89, 0.95, '#c8282a', '#2a8a3a']]) {
      g.fillStyle = css(i % 2 ? ca : cb);
      g.beginPath();
      g.arc(x, y, r * r1, a0, a1);
      g.arc(x, y, r * r0, a1, a0, true);
      g.closePath();
      g.fill();
    }
  }
  g.fillStyle = css('#2a8a3a');
  g.beginPath();
  g.arc(x, y, r * 0.12, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#c8282a');
  g.beginPath();
  g.arc(x, y, r * 0.05, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#e8e0c8');
  g.font = `700 ${r * 0.11}px ${DISPLAY}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const nums = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 - Math.PI / 2;
    g.fillText(String(nums[i]), x + Math.cos(a) * r * 1.02, y + Math.sin(a) * r * 1.02);
  }
  for (const [dx, dy, c] of [[0.15, -0.25, '#e8c030'], [-0.3, 0.12, '#30a0e8'], [0.05, 0.4, '#e84a30']]) {
    const px = x + dx * r, py = y + dy * r;
    g.strokeStyle = css('#888');
    g.lineWidth = 1.5 * s;
    g.beginPath();
    g.moveTo(px, py);
    g.lineTo(px + r * 0.3, py + r * 0.12);
    g.stroke();
    g.fillStyle = css(c);
    g.beginPath();
    g.moveTo(px + r * 0.26, py + r * 0.1);
    g.lineTo(px + r * 0.45, py + r * 0.02);
    g.lineTo(px + r * 0.42, py + r * 0.22);
    g.fill();
  }
  // little spotlight above
  glow(g, x, y - cw * 1.2, cw * 1.6, '#ffd8a0', 0.25);
}

function drawCueRack(g, env, st) {
  const { s, rng } = env;
  const X0 = 0.3, X1 = Math.min(0.78, st.juke.X0 - 0.12);
  if (X1 - X0 < 0.25) return;
  const [x0, y1] = P(st, X0, DW, 0.98), [x1, y0] = P(st, X1, DW, 1.56);
  g.fillStyle = css('#000000', 0.4);
  g.fillRect(x0 + 6 * s, y0 + 6 * s, x1 - x0, y1 - y0);
  g.fillStyle = linear(g, x0, 0, x1, 0, [[0, '#3a1e0c'], [0.5, '#6a3a1a'], [1, '#3a1e0c']]);
  g.fillRect(x0, y0, x1 - x0, 14 * s);
  g.fillRect(x0, y1 - 16 * s, x1 - x0, 16 * s);
  g.fillRect(x0, y0, 8 * s, y1 - y0);
  g.fillRect(x1 - 8 * s, y0, 8 * s, y1 - y0);
  const n = Math.max(3, Math.round((x1 - x0) / (18 * s)));
  for (let i = 0; i < n; i++) {
    const x = x0 + 16 * s + (i * (x1 - x0 - 32 * s)) / (n - 1);
    if (rng() < 0.2) continue;
    g.fillStyle = linear(g, 0, y0, 0, y1, [[0, '#e8d8b0'], [0.55, '#c8a070'], [0.6, '#1a1a1a'], [0.75, '#6a2a1a'], [1, '#2a0a04']]);
    g.beginPath();
    g.moveTo(x - 1.5 * s, y0 - 8 * s);
    g.lineTo(x + 1.5 * s, y0 - 8 * s);
    g.lineTo(x + 3.5 * s, y1 - 4 * s);
    g.lineTo(x - 3.5 * s, y1 - 4 * s);
    g.fill();
    g.fillStyle = css('#3a7ad8');
    g.fillRect(x - 1.5 * s, y0 - 10 * s, 3 * s, 3 * s);
  }
  // chalk cubes + triangle rack on the shelf
  g.fillStyle = css('#3a7ad8');
  g.fillRect(x0 + 12 * s, y1 - 24 * s, 9 * s, 8 * s);
}

function makeNeon(env, st, lit) {
  const { s } = env;
  const w = st.neon.w, h = w * 0.36;
  const pad = 30 * s;
  return makeSprite(w + pad * 2, h + pad * 2, w / 2 + pad, h / 2 + pad, env.dpr, (g) => neonArt(g, w, h, s, lit, env.dpr));
}
function neonArt(g, w, h, s, lit, dpr) {
  const fs = h * 0.62;
  g.font = `italic 700 ${fs}px ${SCRIPT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const pink = '#ff4a9a', cyan = '#3af0ff';
  const tube = (fn, col) => {
    if (lit) {
      g.shadowColor = css(col);
      g.shadowBlur = 18 * s * dpr;
      g.strokeStyle = css(col);
      g.lineWidth = 4 * s;
      fn();
      g.shadowBlur = 8 * s * dpr;
      fn();
      g.shadowBlur = 0;
      g.strokeStyle = css(lighten(col, 0.75));
      g.lineWidth = 1.6 * s;
      fn();
    } else {
      g.strokeStyle = css(darken(col, 0.55), 0.9);
      g.lineWidth = 4 * s;
      fn();
    }
  };
  tube(() => g.strokeText('Gammon', 0, -h * 0.08), pink);
  // underline swoosh + two dice
  tube(() => {
    g.beginPath();
    g.moveTo(-w * 0.36, h * 0.3);
    g.quadraticCurveTo(0, h * 0.44, w * 0.38, h * 0.24);
    g.stroke();
  }, cyan);
  for (const sd of [-1, 1]) {
    tube(() => {
      const ds = h * 0.26, x = sd * w * 0.46, y = -h * 0.12;
      g.save();
      g.translate(x, y);
      g.rotate(sd * 0.25);
      roundRect(g, -ds / 2, -ds / 2, ds, ds, ds * 0.2);
      g.stroke();
      for (const [px, py] of sd < 0 ? [[-1, -1], [0, 0], [1, 1]] : [[-1, -1], [1, 1], [-1, 1], [1, -1]]) {
        g.beginPath();
        g.arc(px * ds * 0.25, py * ds * 0.25, 1.4 * s, 0, Math.PI * 2);
        g.stroke();
      }
      g.restore();
    }, cyan);
  }
}

function makeBeer(env, st, lit) {
  const { s } = env;
  const w = 0.62 * st.F, h = w * 0.55;
  const pad = 24 * s;
  return makeSprite(w + pad * 2, h + pad * 2, w / 2 + pad, h / 2 + pad, env.dpr, (g) => beerArt(g, w, h, s, lit, env.dpr));
}
function beerArt(g, w, h, s, lit, dpr) {
  const amber = '#ffb030', white = '#fff4e0', red = '#ff3a3a';
  const tube = (fn, col) => {
    if (lit) {
      g.shadowColor = css(col);
      g.shadowBlur = 14 * s * dpr;
      g.strokeStyle = css(col);
      g.lineWidth = 3.2 * s;
      fn();
      g.shadowBlur = 0;
      g.strokeStyle = css(lighten(col, 0.7));
      g.lineWidth = 1.2 * s;
      fn();
    } else {
      g.strokeStyle = css(darken(col, 0.55), 0.9);
      g.lineWidth = 3.2 * s;
      fn();
    }
  };
  // mug
  const mx = -w * 0.3, mw = h * 0.5, mh = h * 0.62;
  tube(() => {
    g.beginPath();
    g.moveTo(mx - mw / 2, -mh / 2);
    g.lineTo(mx - mw / 2 + 3 * s, mh / 2);
    g.lineTo(mx + mw / 2 - 3 * s, mh / 2);
    g.lineTo(mx + mw / 2, -mh / 2);
    g.moveTo(mx + mw / 2, -mh * 0.25);
    g.quadraticCurveTo(mx + mw * 0.95, -mh * 0.2, mx + mw / 2 - 1 * s, mh * 0.25);
    g.stroke();
  }, amber);
  tube(() => {
    g.beginPath();
    g.moveTo(mx - mw / 2 - 2 * s, -mh / 2);
    for (let k = 0; k <= 4; k++) g.arc(mx - mw / 2 + (k * mw) / 4, -mh / 2 - 2 * s, mw / 9, Math.PI, 0);
    g.stroke();
  }, white);
  g.font = `900 ${h * 0.28}px ${DISPLAY}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  tube(() => g.strokeText('COLD', w * 0.16, -h * 0.17), red);
  tube(() => g.strokeText('BEER', w * 0.16, h * 0.2), amber);
}

function drawNeonOff(g, env, st) {
  const { s } = env;
  // mounting board + unlit tubes behind the lit sprite
  const w = st.neon.w;
  g.fillStyle = css('#000000', 0.35);
  roundRect(g, env.cx - w * 0.55 + 6 * s, st.neon.y - w * 0.2 + 8 * s, w * 1.1, w * 0.4, 10 * s);
  g.fill();
  g.fillStyle = css('#0e0e14', 0.85);
  roundRect(g, env.cx - w * 0.55, st.neon.y - w * 0.2, w * 1.1, w * 0.4, 10 * s);
  g.fill();
  g.strokeStyle = css('#3a3a48', 0.8);
  g.lineWidth = 1.5 * s;
  roundRect(g, env.cx - w * 0.55, st.neon.y - w * 0.2, w * 1.1, w * 0.4, 10 * s);
  g.stroke();
  const off = makeNeon(env, st, false);
  drawSprite(g, off, env.cx, st.neon.y);
  for (const sd of [-0.4, 0.4]) {
    g.fillStyle = css('#8a8a8a');
    g.beginPath();
    g.arc(env.cx + sd * w, st.neon.y - w * 0.16, 3 * s, 0, Math.PI * 2);
    g.fill();
  }
}

// ---------------------------------------------------------------------------
// bar

function drawBar(g, env, st) {
  const { s, rng, W } = env;
  const b = st.bar;
  const [bx0, ] = P(st, b.X0, DW, 0);
  if (bx0 > W) return;
  // back bar on the wall: cabinet, mirror, shelves of bottles
  const [, my1] = P(st, 0, DW, 1.0), [, my0] = P(st, 0, DW, 1.78);
  const xr = W + 20 * s;
  g.fillStyle = linear(g, 0, my0 - 20 * s, 0, my1, [[0, '#2a1408'], [1, '#1a0a04']]);
  g.fillRect(bx0 - 14 * s, my0 - 26 * s, xr - bx0 + 14 * s, st.floorY - my0 + 26 * s);
  g.fillStyle = linear(g, 0, my0, 0, my1, [[0, '#2a3440'], [0.5, '#5a5048'], [1, '#2a2420']]);
  g.fillRect(bx0, my0, xr - bx0, my1 - my0);
  glowEllipse(g, (bx0 + xr) / 2, (my0 + my1) / 2, (xr - bx0) * 0.6, (my1 - my0) * 0.6, '#ffa040', 0.35);
  const rows = 3;
  for (let r = 0; r < rows; r++) {
    const sy = my0 + (my1 - my0) * ((r + 1) / (rows + 0.25));
    for (let x = bx0 + 8 * s; x < xr - 10 * s; x += rng.range(14, 22) * s) {
      const h = rng.range(36, 56) * s * (st.F / (300 * s)), w = rng.range(9, 14) * s;
      const c = rng.pick(['#d8902a', '#3a7a2a', '#e8d4a0', '#8a2a1a', '#c86a1a', '#2a4a7a', '#e8b84a', '#1a1a1a']);
      g.fillStyle = css(c, 0.92);
      roundRect(g, x, sy - h * 0.66, w, h * 0.66, 3 * s);
      g.fill();
      g.fillRect(x + w * 0.35, sy - h, w * 0.3, h * 0.36);
      g.fillStyle = css(lighten(c, 0.7), 0.6);
      g.fillRect(x + 2 * s, sy - h * 0.6, 1.6 * s, h * 0.48);
      g.fillStyle = css('#f4ecd8', 0.75);
      g.fillRect(x + 1 * s, sy - h * 0.4, w - 2 * s, h * 0.15);
    }
    g.fillStyle = linear(g, 0, sy, 0, sy + 7 * s, [[0, '#d8e8f0', 0.8], [1, '#4a5a68', 0.8]]);
    g.fillRect(bx0, sy, xr - bx0, 6 * s);
  }
  // beer neon above the mirror
  const bp = P(st, Math.max(b.X0 + 0.55, Math.min(b.X0 + 0.9, st.hv * 0.95 - 0.3)), DW, 2.1);
  if (bp[0] < W + st.beerSp.w * 0.3) {
    st.beerPos = bp;
    const off = makeBeer(env, st, false);
    drawSprite(g, off, bp[0], bp[1]);
  }
  // counter: front at dF, top at b.top
  const dF = b.dF;
  const tl = P(st, b.X0, dF, b.top), tr = P(st, b.X1, dF, b.top);
  const bl = P(st, b.X0, dF, 0);
  // end face toward the room centre
  g.fillStyle = linear(g, bl[0], 0, P(st, b.X0, DW, 0)[0], 0, [[0, '#3a1c0c'], [1, '#1a0a04']]);
  quad(g, st, [b.X0, dF, b.top], [b.X0, DW, b.top], [b.X0, DW, 0], [b.X0, dF, 0]);
  g.fill();
  // front panels
  g.fillStyle = linear(g, 0, tl[1], 0, bl[1], [[0, '#4a2412'], [1, '#1a0a04']]);
  g.fillRect(tl[0], tl[1], tr[0] - tl[0], bl[1] - tl[1]);
  const pw = 0.5 * st.Fp / dF;
  for (let x = tl[0]; x < Math.min(W, tr[0]); x += pw) {
    g.strokeStyle = css('#0a0402', 0.9);
    g.lineWidth = 2.5 * s;
    g.strokeRect(x + 8 * s, tl[1] + 34 * s, pw - 16 * s, bl[1] - tl[1] - 60 * s);
    g.strokeStyle = css('#8a5a30', 0.25);
    g.strokeRect(x + 11 * s, tl[1] + 37 * s, pw - 16 * s, bl[1] - tl[1] - 60 * s);
  }
  // padded red leather bumper with buttons
  g.fillStyle = linear(g, 0, tl[1], 0, tl[1] + 26 * s, [[0, '#c8343a'], [0.5, '#8a1a20'], [1, '#3a0808']]);
  roundRect(g, tl[0] - 6 * s, tl[1] - 2 * s, tr[0] - tl[0] + 12 * s, 26 * s, 10 * s);
  g.fill();
  g.fillStyle = css('#e8c060', 0.8);
  for (let x = tl[0] + 10 * s; x < Math.min(W, tr[0]); x += 22 * s) {
    g.beginPath();
    g.arc(x, tl[1] + 11 * s, 1.6 * s, 0, Math.PI * 2);
    g.fill();
  }
  // counter top (thin, just above eye level below)
  g.fillStyle = linear(g, 0, P(st, 0, DW, b.top)[1], 0, tl[1], [[0, '#7a4a24'], [1, '#3a1c0c']]);
  quad(g, st, [b.X0, dF, b.top + 0.01], [b.X1, dF, b.top + 0.01], [b.X1, DW - 0.1, b.top + 0.01], [b.X0, DW - 0.1, b.top + 0.01]);
  g.fill();
  // brass foot rail
  const fr = P(st, b.X0, dF - 0.05, 0.12);
  g.fillStyle = linear(g, 0, fr[1] - 4 * s, 0, fr[1] + 4 * s, BRASS.map((c, i) => [i / 3, c]));
  g.fillRect(fr[0], fr[1] - 4 * s, W - fr[0], 7 * s);
  // a few glasses and a bottle on the counter
  for (const [X, kind] of [[b.X0 + 0.25, 0], [b.X0 + 0.7, 1], [b.X0 + 1.3, 0]]) {
    const p = P(st, X, dF + 0.15, b.top);
    if (p[0] > W) continue;
    const u = st.Fp / (dF + 0.15) / 100;
    if (kind) {
      g.fillStyle = linear(g, p[0] - 4 * u, 0, p[0] + 4 * u, 0, [[0, '#1a3a1a'], [0.4, '#4a8a4a'], [1, '#0a1a0a']]);
      g.fillRect(p[0] - 3.5 * u, p[1] - 22 * u, 7 * u, 22 * u);
      g.fillRect(p[0] - 1.4 * u, p[1] - 30 * u, 2.8 * u, 9 * u);
    } else {
      g.fillStyle = linear(g, 0, p[1] - 14 * u, 0, p[1], [[0, '#f8e8c0'], [0.2, '#d8902a'], [1, '#8a4a10']]);
      g.fillRect(p[0] - 4 * u, p[1] - 14 * u, 8 * u, 14 * u);
      g.fillStyle = css('#ffffff', 0.4);
      g.fillRect(p[0] - 2.6 * u, p[1] - 12 * u, 1 * u, 10 * u);
    }
  }
}

function drawStool(g, env, st, X) {
  const { s, W } = env;
  const d = st.bar.dF - 0.42;
  const seat = P(st, X, d, 0.7), foot = P(st, X, d, 0);
  if (seat[0] - 60 * s > W) return;
  const u = st.Fp / d;
  const r = 0.17 * u;
  g.fillStyle = css('#000000', 0.4);
  g.beginPath();
  g.ellipse(foot[0], foot[1], r * 1.1, r * 0.22, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, foot[0] - r * 0.8, 0, foot[0] + r * 0.8, 0, CHROME);
  g.beginPath();
  g.ellipse(foot[0], foot[1] - 3 * s, r * 0.8, r * 0.16, 0, 0, Math.PI * 2);
  g.fill();
  g.fillRect(seat[0] - r * 0.08, seat[1], r * 0.16, foot[1] - seat[1]);
  // foot ring
  g.strokeStyle = css('#c8ccd4');
  g.lineWidth = 3 * s;
  g.beginPath();
  g.ellipse(seat[0], seat[1] + (foot[1] - seat[1]) * 0.6, r * 0.7, r * 0.14, 0, 0, Math.PI * 2);
  g.stroke();
  // red vinyl seat with chrome band
  g.fillStyle = linear(g, seat[0] - r, 0, seat[0] + r, 0, CHROME);
  g.fillRect(seat[0] - r, seat[1] - r * 0.12, r * 2, r * 0.22);
  g.fillStyle = linear(g, 0, seat[1] - r * 0.4, 0, seat[1], [[0, '#ff5a5a'], [0.5, '#c8202a'], [1, '#5a0a10']]);
  g.beginPath();
  g.ellipse(seat[0], seat[1] - r * 0.14, r, r * 0.2, 0, Math.PI, 0);
  g.lineTo(seat[0] + r, seat[1] - r * 0.12);
  g.bezierCurveTo(seat[0] + r, seat[1] - r * 0.55, seat[0] - r, seat[1] - r * 0.55, seat[0] - r, seat[1] - r * 0.12);
  g.fill();
}

// ---------------------------------------------------------------------------
// arcade cabinets

// side profile: [z (depth behind the front plane), h]
const PROFILE = [[0, 0], [0, 0.66], [-0.1, 0.7], [-0.1, 0.78], [0.02, 0.84], [0.13, 1.22], [0, 1.27], [0, 1.52]];

function cabinetGeom(st, a) {
  a.dF = a.dB - a.D;
  const z = (i) => a.dF + PROFILE[i][0];
  const h = (i) => PROFILE[i][1];
  // screen area inside the slanted bezel
  const tl = P(st, a.X0 + 0.07, z(5) - 0.015, h(5) - 0.05), br = P(st, a.X1 - 0.07, z(4) + 0.03, h(4) + 0.07);
  a.scr = { sx: tl[0], sy: tl[1], sw: br[0] - tl[0], sh: br[1] - tl[1] };
  const m0 = P(st, a.X0, a.dF, 1.52), m1 = P(st, a.X1, a.dF, 1.27);
  a.marq = { x: m0[0], y: m0[1], w: m1[0] - m0[0], h: m1[1] - m0[1] };
}

function drawCabinet(g, env, st, a) {
  const { s } = env;
  const left = a.X1 < 0; // we see the right-hand side panel
  const sideX = left ? a.X1 : a.X0;
  const z = (i) => a.dF + PROFILE[i][0];
  const h = (i) => PROFILE[i][1];
  // floor shadow
  g.fillStyle = css('#000000', 0.55);
  quad(g, st, [a.X0 - 0.05, a.dF - 0.15, 0], [a.X1 + 0.05, a.dF - 0.15, 0], [a.X1 + 0.05, a.dB, 0], [a.X0 - 0.05, a.dB, 0]);
  g.fill();
  // side panel with art
  const side = [];
  for (let i = 0; i < PROFILE.length; i++) side.push(P(st, sideX, z(i), h(i)));
  side.push(P(st, sideX, a.dB, 1.52), P(st, sideX, a.dB, 0));
  const sb = P(st, sideX, a.dF, 0), se = P(st, sideX, a.dB, 0);
  g.fillStyle = linear(g, sb[0], 0, se[0], 0, [[0, a.col[0]], [1, darken(a.col[0], 0.6)]]);
  poly(g, side);
  g.fill();
  g.save();
  poly(g, side);
  g.clip();
  // diagonal side-art stripes
  g.strokeStyle = css(a.col[1], 0.85);
  g.lineWidth = (0.035 * st.Fp) / a.dB;
  for (let k = 0; k < 3; k++) {
    const p0 = P(st, sideX, a.dF + 0.05 + k * 0.1, 0.1), p1 = P(st, sideX, a.dF + 0.25 + k * 0.1, 1.45);
    g.beginPath();
    g.moveTo(p0[0], p0[1]);
    g.lineTo(p1[0], p1[1]);
    g.stroke();
  }
  g.restore();
  // T-molding edge
  g.strokeStyle = css(a.col[1]);
  g.lineWidth = 2.5 * s;
  poly(g, side.slice(0, PROFILE.length));
  g.stroke();
  // front strips
  const strip = (i, fill) => {
    g.fillStyle = fill;
    quad(g, st, [a.X0, z(i), h(i)], [a.X1, z(i), h(i)], [a.X1, z(i + 1), h(i + 1)], [a.X0, z(i + 1), h(i + 1)]);
    g.fill();
  };
  const lo0 = P(st, a.X0, z(0), 0.66), lo1 = P(st, a.X0, z(0), 0);
  strip(0, linear(g, 0, lo0[1], 0, lo1[1], [[0, darken(a.col[0], 0.2)], [1, darken(a.col[0], 0.65)]]));
  strip(1, css(darken(a.col[0], 0.5)));
  strip(2, css('#141418'));
  strip(3, linear(g, 0, P(st, 0, z(3), h(3))[1], 0, P(st, 0, z(4), h(4))[1], [[0, '#3a3a44'], [1, '#18181c']]));
  strip(4, css('#060608'));
  strip(5, css('#121216'));
  // marquee (lit art)
  const m = a.marq;
  g.fillStyle = linear(g, 0, m.y, 0, m.y + m.h, [[0, lighten(a.col[1], 0.4)], [1, a.col[1]]]);
  g.fillRect(m.x, m.y, m.w, m.h);
  g.save();
  g.beginPath();
  g.rect(m.x, m.y, m.w, m.h);
  g.clip();
  g.fillStyle = css('#ffffff', 0.25);
  for (let k = 0; k < 6; k++) g.fillRect(m.x + (k / 6) * m.w, m.y, m.w * 0.06, m.h);
  g.font = `900 ${Math.min(m.h * 0.5, (m.w / a.title.length) * 1.5)}px ${DISPLAY}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = css('#1a0a2a', 0.6);
  g.fillText(a.title, m.x + m.w / 2 + 2 * s, m.y + m.h / 2 + 2 * s);
  g.fillStyle = css('#ffffff');
  g.fillText(a.title, m.x + m.w / 2, m.y + m.h / 2);
  g.restore();
  // coin door
  const cd0 = P(st, a.X0 + 0.16, a.dF, 0.5), cd1 = P(st, a.X1 - 0.16, a.dF, 0.22);
  g.fillStyle = linear(g, cd0[0], 0, cd1[0], 0, CHROME);
  g.fillRect(cd0[0], cd0[1], cd1[0] - cd0[0], cd1[1] - cd0[1]);
  for (const k of [0.3, 0.7]) {
    const cx2 = cd0[0] + (cd1[0] - cd0[0]) * k, cy2 = cd0[1] + (cd1[1] - cd0[1]) * 0.3;
    g.fillStyle = css('#ff2a1a');
    g.fillRect(cx2 - 5 * s, cy2 - 8 * s, 10 * s, 16 * s);
    glow(g, cx2, cy2, 22 * s, '#ff3a1a', 0.5);
    g.fillStyle = css('#1a1a1a');
    g.fillRect(cx2 - 1 * s, cy2 - 6 * s, 2 * s, 12 * s);
  }
  // control panel: joystick + buttons on the top strip
  const cpZ = (z(2) + z(3)) / 2;
  const jp = P(st, a.X0 + 0.15, cpZ + 0.02, 0.785), jt = P(st, a.X0 + 0.15, cpZ + 0.02, 0.86);
  g.strokeStyle = css('#1a1a1a');
  g.lineWidth = 4 * s;
  g.beginPath();
  g.moveTo(jp[0], jp[1]);
  g.lineTo(jt[0], jt[1]);
  g.stroke();
  g.fillStyle = radial(g, jt[0] - 3 * s, jt[1] - 3 * s, 0, 12 * s, [[0, '#ff8a8a'], [1, '#a8101a']]);
  g.beginPath();
  g.arc(jt[0], jt[1], 9 * s, 0, Math.PI * 2);
  g.fill();
  const bcols = ['#e8343c', '#3a8ae8', '#e8c030', '#3ac84a'];
  for (let i = 0; i < 4; i++) {
    const bp = P(st, a.X0 + 0.3 + (i % 2) * 0.08 + ((i / 2) | 0) * 0.02, cpZ + 0.03 - ((i / 2) | 0) * 0.04, 0.785);
    g.fillStyle = css(darken(bcols[i], 0.5));
    g.beginPath();
    g.ellipse(bp[0], bp[1] + 2 * s, 7 * s, 3.5 * s, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = css(bcols[i]);
    g.beginPath();
    g.ellipse(bp[0], bp[1], 7 * s, 3.5 * s, 0, 0, Math.PI * 2);
    g.fill();
  }
  // screen hole background (animated content drawn later)
  const sc = a.scr;
  g.fillStyle = css('#000000');
  g.fillRect(sc.sx - 3 * s, sc.sy - 3 * s, sc.sw + 6 * s, sc.sh + 6 * s);
  // kick plate
  const kp = P(st, a.X0, a.dF, 0.07);
  g.fillStyle = css('#0a0a0a');
  g.fillRect(kp[0], kp[1], P(st, a.X1, a.dF, 0)[0] - kp[0], P(st, 0, a.dF, 0)[1] - kp[1]);
}

function screenBg(g, kind, w, h, env) {
  const nc = (c) => c;
  if (kind === 0) {
    g.fillStyle = linear(g, 0, 0, 0, h, [[0, nc('#02020e')], [1, nc('#0a0a2a')]]);
    g.fillRect(0, 0, w, h);
    const r = makeRng(9);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = css('#ffffff', r.range(0.2, 0.7));
      g.fillRect(r() * w, r() * h, 1, 1);
    }
    // shields
    g.fillStyle = css('#3aff6a');
    for (let k = 0; k < 3; k++) {
      const x = w * (0.2 + k * 0.3), y = h * 0.8;
      g.fillRect(x - w * 0.06, y, w * 0.12, h * 0.05);
      g.fillRect(x - w * 0.045, y - h * 0.02, w * 0.09, h * 0.02);
    }
    g.fillRect(0, h * 0.95, w, 1);
  } else if (kind === 1) {
    g.fillStyle = css('#000000');
    g.fillRect(0, 0, w, h);
    g.strokeStyle = css('#2a3aff');
    g.lineWidth = Math.max(1, w * 0.018);
    const m = w * 0.06;
    roundRect(g, m, h * 0.12, w - 2 * m, h * 0.8, w * 0.04);
    g.stroke();
    for (const [x, y, ww, hh] of [[0.2, 0.25, 0.2, 0.12], [0.6, 0.25, 0.2, 0.12], [0.2, 0.55, 0.15, 0.2], [0.65, 0.55, 0.15, 0.2], [0.43, 0.45, 0.14, 0.1]]) {
      roundRect(g, w * x, h * y, w * ww, h * hh, w * 0.02);
      g.stroke();
    }
    g.fillStyle = css('#ffc8a0');
    for (let x = m * 1.8; x < w - m * 1.5; x += w * 0.07) {
      g.fillRect(x, h * 0.18, 2, 2);
      g.fillRect(x, h * 0.86, 2, 2);
    }
    for (let y = h * 0.22; y < h * 0.84; y += h * 0.06) {
      g.fillRect(m * 1.8, y, 2, 2);
      g.fillRect(w - m * 1.8, y, 2, 2);
    }
    g.font = `700 ${h * 0.07}px monospace`;
    g.fillStyle = css('#ffffff');
    g.textAlign = 'center';
    g.fillText('HIGH SCORE 31337', w / 2, h * 0.08);
  } else {
    g.fillStyle = linear(g, 0, 0, 0, h * 0.5, [[0, '#1a0a3a'], [0.6, '#e83a8a'], [1, '#ffb040']]);
    g.fillRect(0, 0, w, h * 0.5);
    g.fillStyle = linear(g, 0, h * 0.2, 0, h * 0.5, [[0, '#ffe060'], [1, '#ff5a3a']]);
    g.beginPath();
    g.arc(w / 2, h * 0.5, h * 0.22, Math.PI, 0);
    g.fill();
    g.fillStyle = css('#1a0a3a');
    for (let k = 0; k < 4; k++) g.fillRect(0, h * (0.36 + k * 0.035), w, h * 0.006 * (k + 1));
    // palm silhouettes on the horizon
    g.fillStyle = css('#120624');
    g.beginPath();
    g.moveTo(0, h * 0.5);
    for (let k = 0; k <= 12; k++) g.lineTo((w * k) / 12, h * (0.47 - (k % 3) * 0.015));
    g.lineTo(w, h * 0.5);
    g.fill();
    g.fillStyle = css('#1a0a2a');
    g.fillRect(0, h * 0.5, w, h * 0.5);
  }
}

function screenGlass(g, w, h, s) {
  // scanlines, curved-glass vignette and a reflection
  g.fillStyle = css('#000000', 0.22);
  for (let y = 0; y < h; y += 2) g.fillRect(0, y, w, 0.8);
  g.fillStyle = radial(g, w / 2, h / 2, Math.min(w, h) * 0.3, Math.max(w, h) * 0.75, [[0, '#000000', 0], [1, '#000000', 0.6]]);
  g.fillRect(0, 0, w, h);
  g.fillStyle = css('#ffffff', 0.08);
  g.beginPath();
  g.moveTo(w * 0.05, 0);
  g.lineTo(w * 0.4, 0);
  g.lineTo(w * 0.1, h * 0.6);
  g.lineTo(0, h * 0.5);
  g.fill();
  void s;
}

function drawScreen(g, env, a, t) {
  const { s } = env;
  const { sx, sy, sw, sh } = a.scr;
  g.save();
  g.beginPath();
  g.rect(sx, sy, sw, sh);
  g.clip();
  g.drawImage(a.bg.canvas, sx, sy, sw, sh);
  if (a.kind === 0) {
    // marching invaders
    const step = Math.floor(t * 2.5);
    const off = ((step % 16) < 8 ? step % 8 : 8 - (step % 8)) * sw * 0.025;
    const drop = (Math.floor(step / 16) % 4) * sh * 0.03;
    const u = sw * 0.0085;
    const rowCols = ['#ff4a8a', '#ffd040', '#3af0ff', '#3aff6a'];
    for (let r = 0; r < 4; r++) {
      g.fillStyle = rowCols[r];
      for (let c = 0; c < 6; c++) pixelAlien(g, sx + sw * 0.16 + c * sw * 0.12 + off, sy + sh * 0.18 + r * sh * 0.1 + drop, u, (step + r) % 2);
    }
    const shipX = sx + sw * (0.5 + 0.35 * Math.sin(t * 0.9));
    g.fillStyle = '#3aff6a';
    g.fillRect(shipX - sw * 0.05, sy + sh * 0.9, sw * 0.1, sh * 0.03);
    g.fillRect(shipX - sw * 0.01, sy + sh * 0.87, sw * 0.02, sh * 0.03);
    const by = sy + sh * (0.87 - ((t * 0.8) % 1) * 0.75);
    g.fillStyle = '#ffffff';
    g.fillRect(shipX - 1, by, 2, sh * 0.03);
    g.font = `700 ${sh * 0.06}px monospace`;
    g.textAlign = 'left';
    g.fillText('1UP ' + String(1000 + (step * 30) % 9000).padStart(5, '0'), sx + sw * 0.05, sy + sh * 0.08);
  } else if (a.kind === 1) {
    // dot-eater chased by a ghost around the outer corridor
    const m = sw * 0.06 * 1.8;
    const pw = sw - 2 * m, ph = sh * 0.68;
    const per = 2 * (pw + ph);
    const pos = (q) => {
      q = ((q % per) + per) % per;
      if (q < pw) return [sx + m + q, sy + sh * 0.18, 0];
      if (q < pw + ph) return [sx + m + pw, sy + sh * 0.18 + (q - pw), Math.PI / 2];
      if (q < 2 * pw + ph) return [sx + m + pw - (q - pw - ph), sy + sh * 0.86, Math.PI];
      return [sx + m, sy + sh * 0.86 - (q - 2 * pw - ph), -Math.PI / 2];
    };
    const q = t * sw * 0.35;
    const [px, py, dir] = pos(q);
    const mouth = 0.15 + 0.6 * Math.abs(Math.sin(t * 12));
    const r = sw * 0.05;
    g.fillStyle = '#ffe020';
    g.beginPath();
    g.moveTo(px, py);
    g.arc(px, py, r, dir + mouth / 2, dir + Math.PI * 2 - mouth / 2);
    g.closePath();
    g.fill();
    const [gx, gy] = pos(q - sw * 0.35);
    g.fillStyle = Math.sin(t * 0.5) > 0.6 ? '#3a5aff' : '#ff3a3a';
    g.beginPath();
    g.arc(gx, gy - r * 0.2, r, Math.PI, 0);
    g.lineTo(gx + r, gy + r * 0.8);
    for (let k = 0; k < 3; k++) g.lineTo(gx + r - (k + 0.5) * (2 * r / 3), gy + r * (k % 2 ? 0.8 : 0.4) + Math.sin(t * 20) * r * 0.1);
    g.lineTo(gx - r, gy + r * 0.8);
    g.fill();
    g.fillStyle = '#ffffff';
    g.fillRect(gx - r * 0.5, gy - r * 0.4, r * 0.35, r * 0.4);
    g.fillRect(gx + r * 0.15, gy - r * 0.4, r * 0.35, r * 0.4);
    if (Math.floor(t * 1.5) % 2) {
      g.font = `700 ${sh * 0.07}px monospace`;
      g.fillStyle = '#ffe020';
      g.textAlign = 'center';
      g.fillText('INSERT COIN', sx + sw / 2, sy + sh * 0.52);
    }
  } else {
    // synthwave road rushing towards the viewer
    const hy = sy + sh * 0.5;
    g.fillStyle = '#2a0a3a';
    g.beginPath();
    g.moveTo(sx + sw * 0.47, hy);
    g.lineTo(sx + sw * 0.53, hy);
    g.lineTo(sx + sw * 1.0, sy + sh);
    g.lineTo(sx, sy + sh);
    g.fill();
    g.strokeStyle = '#ff3aff';
    g.lineWidth = 1;
    for (let k = 0; k < 6; k++) {
      const z = ((k + (t * 2.2) % 1) / 6);
      const y = hy + (sh * 0.5) * z * z;
      g.beginPath();
      g.moveTo(sx, y);
      g.lineTo(sx + sw, y);
      g.stroke();
    }
    g.fillStyle = '#ffffff';
    for (let k = 0; k < 5; k++) {
      const z = ((k + (t * 3) % 1) / 5);
      const y = hy + sh * 0.5 * z * z, hw = 1 + z * sw * 0.012;
      g.fillRect(sx + sw / 2 - hw, y, hw * 2, sh * 0.02 + z * sh * 0.04);
    }
    const carX = sx + sw * (0.5 + 0.12 * Math.sin(t * 1.3));
    g.fillStyle = '#e8343c';
    g.fillRect(carX - sw * 0.1, sy + sh * 0.8, sw * 0.2, sh * 0.08);
    g.fillStyle = '#1a1a1a';
    g.fillRect(carX - sw * 0.07, sy + sh * 0.75, sw * 0.14, sh * 0.06);
    g.fillStyle = '#ff6a3a';
    g.fillRect(carX - sw * 0.09, sy + sh * 0.82, sw * 0.03, sh * 0.02);
    g.fillRect(carX + sw * 0.06, sy + sh * 0.82, sw * 0.03, sh * 0.02);
  }
  g.drawImage(a.glass.canvas, sx, sy, sw, sh);
  g.restore();
  // screen + marquee light spill
  const col = ['#5a7aff', '#ffd040', '#ff5ab0'][a.kind];
  glow(g, sx + sw / 2, sy + sh / 2, sw * 1.4, col, 0.22 + 0.04 * Math.sin(t * 7 + a.kind));
  const m = a.marq;
  glowEllipse(g, m.x + m.w / 2, m.y + m.h / 2, m.w * 0.8, m.h * 1.2, a.col[1], 0.22);
  void s;
}

// ---------------------------------------------------------------------------
// pinball

function pinGeom(st, env) {
  const p = st.pin;
  p.dBack = p.dB - 0.16;
  p.dF = p.dBack - p.len;
  p.hF = 0.86;
  p.hB = 0.96;
  // playfield inserts (world coords on the glass plane)
  const r = makeRng(77);
  p.inserts = [];
  for (let i = 0; i < 14; i++) {
    const u = r.range(0.12, 0.88), v = r.range(0.15, 0.85);
    p.inserts.push({ u, v, c: r.pick(['#ff3a3a', '#ffd030', '#3af0ff', '#3aff6a', '#ff6ad8']), ph: r() * 6 });
  }
  p.bumpers = [[0.35, 0.72], [0.65, 0.72], [0.5, 0.58]];
  // backbox chase lights
  p.chase = [];
  const n = 18;
  for (let i = 0; i < n; i++) p.chase.push(i / n);
  void env;
}
function pinPt(st, u, v) {
  // u across (0 = left), v along (0 = front, 1 = back)
  const p = st.pin;
  return P(st, p.X0 + 0.05 + u * (p.X1 - p.X0 - 0.1), p.dF + v * p.len, p.hF + (p.hB - p.hF) * v + 0.01);
}

function drawPinball(g, env, st) {
  const { s } = env;
  const p = st.pin;
  const { X0, X1 } = p;
  // shadow
  g.fillStyle = css('#000000', 0.5);
  quad(g, st, [X0 - 0.05, p.dF - 0.1, 0], [X1 + 0.05, p.dF - 0.1, 0], [X1 + 0.05, p.dB, 0], [X0 - 0.05, p.dB, 0]);
  g.fill();
  // legs (chrome)
  for (const [X, d] of [[X0 + 0.04, p.dBack - 0.05], [X1 - 0.04, p.dBack - 0.05], [X0 + 0.04, p.dF + 0.05], [X1 - 0.04, p.dF + 0.05]]) {
    const a = P(st, X, d, 0.66), b = P(st, X, d, 0);
    g.fillStyle = linear(g, a[0] - 5 * s, 0, a[0] + 5 * s, 0, CHROME);
    g.fillRect(a[0] - (0.022 * st.Fp) / d, a[1], (0.044 * st.Fp) / d, b[1] - a[1]);
    g.fillRect(b[0] - (0.04 * st.Fp) / d, b[1] - 4 * s, (0.08 * st.Fp) / d, 5 * s);
  }
  // cabinet side toward the centre (right side)
  const sideCol = '#7a1a8a';
  g.fillStyle = linear(g, P(st, X1, p.dF, 0)[0], 0, P(st, X1, p.dBack, 0)[0], 0, [[0, sideCol], [1, darken(sideCol, 0.6)]]);
  quad(g, st, [X1, p.dF, p.hF], [X1, p.dBack, p.hB], [X1, p.dBack, 0.64], [X1, p.dF, 0.6]);
  g.fill();
  // side art: flame stripes
  g.save();
  quad(g, st, [X1, p.dF, p.hF], [X1, p.dBack, p.hB], [X1, p.dBack, 0.64], [X1, p.dF, 0.6]);
  g.clip();
  for (let k = 0; k < 5; k++) {
    const a = P(st, X1, p.dF + k * 0.22, 0.6), b = P(st, X1, p.dF + k * 0.22 + 0.25, 0.95);
    g.strokeStyle = css(['#ffd030', '#ff6a1a', '#3af0ff'][k % 3], 0.8);
    g.lineWidth = 3 * s;
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.quadraticCurveTo((a[0] + b[0]) / 2 + 10 * s, a[1], b[0], b[1]);
    g.stroke();
  }
  g.restore();
  // front face with coin door
  const f0 = P(st, X0, p.dF, p.hF), f1 = P(st, X1, p.dF, 0.6);
  g.fillStyle = linear(g, 0, f0[1], 0, f1[1], [[0, sideCol], [1, darken(sideCol, 0.5)]]);
  g.fillRect(f0[0], f0[1], f1[0] - f0[0], f1[1] - f0[1]);
  const cw = (f1[0] - f0[0]) * 0.36;
  g.fillStyle = linear(g, f0[0], 0, f1[0], 0, CHROME);
  g.fillRect((f0[0] + f1[0]) / 2 - cw / 2, f0[1] + (f1[1] - f0[1]) * 0.25, cw, (f1[1] - f0[1]) * 0.6);
  g.fillStyle = css('#ff2a1a');
  g.fillRect((f0[0] + f1[0]) / 2 - 4 * s, f0[1] + (f1[1] - f0[1]) * 0.35, 8 * s, 12 * s);
  // flipper buttons + plunger
  g.fillStyle = css('#e8343c');
  for (const X of [X0, X1]) {
    const bp = P(st, X, p.dF + 0.12, p.hF - 0.06);
    g.beginPath();
    g.arc(bp[0], bp[1], 4 * s, 0, Math.PI * 2);
    g.fill();
  }
  const pl = P(st, X1 - 0.07, p.dF, p.hF - 0.05);
  g.fillStyle = linear(g, pl[0] - 3 * s, 0, pl[0] + 3 * s, 0, CHROME);
  g.fillRect(pl[0] - 3 * s, pl[1] - 2 * s, 6 * s, 14 * s);
  // playfield under glass
  const pf = [pinPt(st, 0, 0), pinPt(st, 1, 0), pinPt(st, 1, 1), pinPt(st, 0, 1)];
  g.fillStyle = linear(g, 0, pf[2][1], 0, pf[0][1], [[0, '#1a2a6a'], [0.5, '#3a1a6a'], [1, '#6a1a4a']]);
  poly(g, pf);
  g.fill();
  // lanes + flippers + slingshots
  g.strokeStyle = css('#e8e8f0', 0.6);
  g.lineWidth = 1.2 * s;
  for (const u of [0.2, 0.4, 0.6, 0.8]) {
    const a = pinPt(st, u, 0.86), b = pinPt(st, u, 0.97);
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
  }
  g.fillStyle = css('#ffffff');
  for (const [u0, u1] of [[0.3, 0.45], [0.7, 0.55]]) {
    const a = pinPt(st, u0, 0.12), b = pinPt(st, u1, 0.07);
    g.strokeStyle = css('#ffffff');
    g.lineWidth = 3 * s;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
  }
  for (const [u, sd] of [[0.18, 1], [0.82, -1]]) {
    const a = pinPt(st, u, 0.3), b = pinPt(st, u, 0.18), c = pinPt(st, u + sd * 0.12, 0.16);
    g.fillStyle = css('#ffd030', 0.8);
    poly(g, [a, b, c]);
    g.fill();
  }
  // apron
  g.fillStyle = css('#e8e0d0');
  poly(g, [pinPt(st, 0, 0), pinPt(st, 1, 0), pinPt(st, 1, 0.05), pinPt(st, 0.6, 0.06), pinPt(st, 0.4, 0.06), pinPt(st, 0, 0.05)]);
  g.fill();
  // lockdown bar + side rails
  g.strokeStyle = css('#c8ccd4');
  g.lineWidth = 3 * s;
  poly(g, pf);
  g.stroke();
  // glass reflection
  g.fillStyle = css('#ffffff', 0.08);
  poly(g, [pinPt(st, 0.1, 0.2), pinPt(st, 0.35, 0.2), pinPt(st, 0.2, 0.95), pinPt(st, 0.05, 0.95)]);
  g.fill();
  // backbox
  const bb0 = P(st, X0, p.dBack, 1.62), bb1 = P(st, X1, p.dBack, p.hB);
  // backbox side
  g.fillStyle = css(darken(sideCol, 0.4));
  quad(g, st, [X1, p.dBack, 1.62], [X1, p.dB, 1.62], [X1, p.dB, p.hB], [X1, p.dBack, p.hB]);
  g.fill();
  g.fillStyle = css('#141418');
  g.fillRect(bb0[0], bb0[1], bb1[0] - bb0[0], bb1[1] - bb0[1]);
  const m = 6 * s;
  const bx = bb0[0] + m, by = bb0[1] + m, bw = bb1[0] - bb0[0] - 2 * m, bh = (bb1[1] - bb0[1]) * 0.7;
  p.bg = { x: bx, y: by, w: bw, h: bh };
  // backglass art: a bastard backgammon gambler
  g.fillStyle = linear(g, 0, by, 0, by + bh, [[0, '#ff3a8a'], [0.5, '#6a1a8a'], [1, '#1a0a3a']]);
  g.fillRect(bx, by, bw, bh);
  g.fillStyle = css('#ffd030');
  g.beginPath();
  g.arc(bx + bw / 2, by + bh * 0.58, bw * 0.26, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#1a0a1a');
  g.beginPath();
  g.ellipse(bx + bw / 2, by + bh * 0.62, bw * 0.16, bh * 0.22, 0, 0, Math.PI * 2);
  g.fill();
  g.fillRect(bx + bw * 0.3, by + bh * 0.42, bw * 0.4, bh * 0.05);
  g.fillRect(bx + bw * 0.38, by + bh * 0.3, bw * 0.24, bh * 0.13);
  g.font = `900 ${bw * 0.13}px ${DISPLAY}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = css('#ffffff');
  g.fillText('HIGH ROLLER', bx + bw / 2, by + bh * 0.14);
  // score display (DMD)
  const dy = by + bh + m;
  g.fillStyle = css('#1a0a00');
  g.fillRect(bx, dy, bw, bb1[1] - dy - m);
  p.dmd = { x: bx, y: dy, w: bw, h: bb1[1] - dy - m };
}

function drawPinLights(g, env, st, t, beat) {
  const { s } = env;
  const p = st.pin;
  if (!p.bg) return;
  // playfield inserts blinking
  for (const ins of p.inserts) {
    const on = Math.sin(t * 3 + ins.ph * 3) > 0.2 || Math.floor(t * 4 + ins.ph) % 5 === 0;
    const q = pinPt(st, ins.u, ins.v);
    const r = (0.018 * st.Fp) / (p.dF + ins.v * p.len);
    g.fillStyle = css(on ? ins.c : darken(ins.c, 0.6));
    g.beginPath();
    g.ellipse(q[0], q[1], r, r * 0.45, 0, 0, Math.PI * 2);
    g.fill();
    if (on) glow(g, q[0], q[1], r * 4, ins.c, 0.5);
  }
  for (let i = 0; i < p.bumpers.length; i++) {
    const [u, v] = p.bumpers[i];
    const q = pinPt(st, u, v);
    const r = (0.045 * st.Fp) / (p.dF + v * p.len);
    const hit = Math.max(0, Math.sin(t * 5 + i * 2.1)) ** 8 + beat * 0.5;
    g.fillStyle = css('#e8e8f0');
    g.beginPath();
    g.ellipse(q[0], q[1], r, r * 0.42, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = css(mix('#c8202a', '#ffff80', Math.min(1, hit)));
    g.beginPath();
    g.ellipse(q[0], q[1] - r * 0.15, r * 0.75, r * 0.3, 0, 0, Math.PI * 2);
    g.fill();
    glow(g, q[0], q[1], r * (2 + hit * 2), '#ff6a3a', 0.3 + hit * 0.4);
  }
  // a ball rolling around the upper playfield
  const bu = 0.5 + 0.32 * Math.sin(t * 1.7), bv = 0.55 + 0.3 * Math.sin(t * 1.1 + 1);
  const bq = pinPt(st, bu, bv);
  const br = (0.014 * st.Fp) / (p.dF + bv * p.len);
  g.fillStyle = radial(g, bq[0] - br * 0.3, bq[1] - br * 0.4, 0, br * 1.2, [[0, '#ffffff'], [0.5, '#a8b0c0'], [1, '#2a2e38']]);
  g.beginPath();
  g.arc(bq[0], bq[1] - br * 0.5, br, 0, Math.PI * 2);
  g.fill();
  // backbox chase lights around the backglass
  const { x, y, w, h } = p.bg;
  const n = p.chase.length;
  const head = Math.floor(t * 14) % n;
  for (let i = 0; i < n; i++) {
    const u = p.chase[i];
    let lx, ly;
    if (u < 0.25) { lx = x + w * (u / 0.25); ly = y; }
    else if (u < 0.5) { lx = x + w; ly = y + h * ((u - 0.25) / 0.25); }
    else if (u < 0.75) { lx = x + w * (1 - (u - 0.5) / 0.25); ly = y + h; }
    else { lx = x; ly = y + h * (1 - (u - 0.75) / 0.25); }
    const dist = (head - i + n) % n;
    const on = dist < 4;
    g.fillStyle = css(on ? '#fff0a0' : '#5a4a20');
    g.beginPath();
    g.arc(lx, ly, 2.6 * s, 0, Math.PI * 2);
    g.fill();
    if (on) glow(g, lx, ly, 12 * s, '#ffd060', 0.6 * (1 - dist / 4));
  }
  glow(g, x + w / 2, y + h / 2, w * 0.9, '#ff3a8a', 0.22 + beat * 0.1);
  // dot-matrix score
  const d = p.dmd;
  g.fillStyle = css('#ff8a1a');
  g.font = `700 ${Math.min(d.h * 0.62, d.w * 0.11)}px monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(4200000 + Math.floor(t * 731) * 10).replace(/\B(?=(\d{3})+(?!\d))/g, ','), d.x + d.w / 2, d.y + d.h / 2);
  glow(g, d.x + d.w / 2, d.y + d.h / 2, d.w * 0.6, '#ff7a1a', 0.18);
}

// ---------------------------------------------------------------------------
// jukebox

function jukeOutline(st, j, d) {
  const pts = [];
  const H0 = 1.02, R = 0.36;
  pts.push(P(st, j.X0, d, 0));
  pts.push(P(st, j.X0, d, H0));
  const xc = (j.X0 + j.X1) / 2, rx = (j.X1 - j.X0) / 2;
  for (let k = 0; k <= 20; k++) {
    const a = Math.PI - (k / 20) * Math.PI;
    pts.push(P(st, xc + Math.cos(a) * rx, d, H0 + Math.sin(a) * R));
  }
  pts.push(P(st, j.X1, d, 0));
  return pts;
}

function drawJukebox(g, env, st) {
  const { s } = env;
  const j = st.juke;
  j.dF = j.dB - j.D;
  const front = jukeOutline(st, j, j.dF);
  const back = jukeOutline(st, j, j.dB);
  const fp = (X, h) => P(st, X, j.dF, h);
  // shadow
  g.fillStyle = css('#000000', 0.5);
  quad(g, st, [j.X0 - 0.05, j.dF - 0.12, 0], [j.X1 + 0.05, j.dF - 0.12, 0], [j.X1, j.dB, 0], [j.X0, j.dB, 0]);
  g.fill();
  // side slab (left side faces the centre): front left half + back left half
  const half = Math.ceil(front.length / 2);
  const side = front.slice(0, half).concat(back.slice(0, half).reverse());
  g.fillStyle = linear(g, front[0][0], 0, back[0][0], 0, [[0, '#5a2a10'], [1, '#1a0a04']]);
  poly(g, side);
  g.fill();
  // cabinet body: walnut with chrome trim
  g.fillStyle = linear(g, front[0][0], 0, front[front.length - 1][0], 0, [[0, '#4a2410'], [0.25, '#8a4a20'], [0.5, '#6a3414'], [1, '#2a1006']]);
  poly(g, front);
  g.fill();
  const xc = (j.X0 + j.X1) / 2, w = j.X1 - j.X0;
  // upper dome window (record mechanism behind glass)
  const dome = [];
  for (let k = 0; k <= 20; k++) {
    const a = Math.PI - (k / 20) * Math.PI;
    dome.push(fp(xc + Math.cos(a) * w * 0.36, 1.02 + Math.sin(a) * 0.27));
  }
  dome.push(fp(xc + w * 0.36, 0.86), fp(xc - w * 0.36, 0.86));
  g.fillStyle = linear(g, 0, dome[10][1], 0, fp(0, 0.86)[1], [[0, '#2a1a10'], [1, '#0a0604']]);
  poly(g, dome);
  g.fill();
  // record stack + tonearm visible in the dome
  const rc = fp(xc, 0.96);
  const rr = (w * 0.28 * st.Fp) / j.dF;
  for (let k = 0; k < 5; k++) {
    g.fillStyle = css(k % 2 ? '#1a1a1a' : '#2a2a2a');
    g.beginPath();
    g.ellipse(rc[0], rc[1] - k * 2.5 * s, rr, rr * 0.22, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = css('#e8343c');
  g.beginPath();
  g.ellipse(rc[0], rc[1] - 10 * s, rr * 0.3, rr * 0.07, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#ffffff', 0.12);
  poly(g, [dome[3], dome[6], fp(xc - w * 0.1, 0.88), fp(xc - w * 0.25, 0.88)]);
  g.fill();
  // selection window (title strips)
  const s0 = fp(xc - w * 0.32, 0.82), s1 = fp(xc + w * 0.32, 0.62);
  g.fillStyle = css('#f4ecd0');
  g.fillRect(s0[0], s0[1], s1[0] - s0[0], s1[1] - s0[1]);
  g.fillStyle = css('#c8343a', 0.7);
  const rows = 6;
  for (let r = 0; r < rows; r++) {
    for (const c of [0, 1]) {
      const x = s0[0] + 3 * s + c * (s1[0] - s0[0]) / 2, y = s0[1] + 3 * s + (r * (s1[1] - s0[1] - 6 * s)) / rows;
      g.fillRect(x, y + 1.5 * s, (s1[0] - s0[0]) / 2 - 6 * s, 1 * s);
      g.fillStyle = css('#3a3a3a', 0.6);
      g.fillRect(x + 4 * s, y + 4 * s, (s1[0] - s0[0]) * 0.3, 0.8 * s);
      g.fillStyle = css('#c8343a', 0.7);
    }
  }
  g.strokeStyle = css('#e8ecf0');
  g.lineWidth = 3 * s;
  g.strokeRect(s0[0], s0[1], s1[0] - s0[0], s1[1] - s0[1]);
  // chrome selector buttons
  for (let k = 0; k < 8; k++) {
    const bp = fp(xc - w * 0.3 + (k * w * 0.6) / 7, 0.58);
    g.fillStyle = linear(g, bp[0] - 4 * s, 0, bp[0] + 4 * s, 0, CHROME);
    roundRect(g, bp[0] - 4 * s, bp[1] - 3 * s, 8 * s, 6 * s, 2 * s);
    g.fill();
  }
  // speaker grille (chrome lattice over dark cloth)
  const g0 = fp(xc - w * 0.33, 0.5), g1 = fp(xc + w * 0.33, 0.12);
  g.fillStyle = css('#1a0e08');
  g.fillRect(g0[0], g0[1], g1[0] - g0[0], g1[1] - g0[1]);
  g.save();
  g.beginPath();
  g.rect(g0[0], g0[1], g1[0] - g0[0], g1[1] - g0[1]);
  g.clip();
  g.strokeStyle = css('#c8ccd4', 0.8);
  g.lineWidth = 2 * s;
  const step = 14 * s;
  for (let k = -20; k < 40; k++) {
    g.beginPath();
    g.moveTo(g0[0] + k * step, g0[1]);
    g.lineTo(g0[0] + k * step + (g1[1] - g0[1]), g1[1]);
    g.moveTo(g0[0] + k * step, g0[1]);
    g.lineTo(g0[0] + k * step - (g1[1] - g0[1]), g1[1]);
    g.stroke();
  }
  g.restore();
  g.strokeStyle = css('#e8ecf0');
  g.lineWidth = 2.5 * s;
  g.strokeRect(g0[0], g0[1], g1[0] - g0[0], g1[1] - g0[1]);
  // tube channels (lit on mid layer) - dark slots
  j.tubes = [];
  for (const sd of [-1, 1]) {
    const tx = xc + sd * w * 0.43;
    const a = fp(tx, 0.08), b = fp(tx, 1.0);
    j.tubes.push({ x: a[0], y0: b[1], y1: a[1], w: (0.05 * st.Fp) / j.dF });
    g.fillStyle = css('#0a0604');
    g.fillRect(a[0] - j.tubes[j.tubes.length - 1].w / 2, b[1], j.tubes[j.tubes.length - 1].w, a[1] - b[1]);
  }
  // arch tube path (outer)
  j.arch = [];
  for (let k = 0; k <= 24; k++) {
    const a = Math.PI - (k / 24) * Math.PI;
    j.arch.push(fp(xc + Math.cos(a) * w * 0.45, 1.02 + Math.sin(a) * 0.33));
  }
  // base plinth
  const p0 = fp(j.X0, 0.06), p1 = fp(j.X1, 0);
  g.fillStyle = linear(g, p0[0], 0, p1[0], 0, CHROME);
  g.fillRect(p0[0], p0[1], p1[0] - p0[0], p1[1] - p0[1]);
  j.bubbles = [];
  const r = makeRng(31);
  for (let i = 0; i < 16; i++) j.bubbles.push({ side: i % 2, v: r(), sp: r.range(0.08, 0.2), rr: r.range(1.2, 2.6) });
}

function drawJukeLights(g, env, st, t, beat) {
  const { s } = env;
  const j = st.juke;
  if (!j.arch) return;
  const hue = (o) => `hsl(${((t * 40 + o) % 360).toFixed(0)},100%,60%)`;
  // arch tube with travelling colours
  g.lineCap = 'round';
  g.lineWidth = 7 * s;
  for (let k = 0; k < j.arch.length - 1; k++) {
    g.strokeStyle = hue(k * 14);
    g.beginPath();
    g.moveTo(j.arch[k][0], j.arch[k][1]);
    g.lineTo(j.arch[k + 1][0], j.arch[k + 1][1]);
    g.stroke();
  }
  g.lineWidth = 2.5 * s;
  g.strokeStyle = 'rgba(255,255,255,0.7)';
  g.beginPath();
  g.moveTo(j.arch[0][0], j.arch[0][1]);
  for (const p of j.arch) g.lineTo(p[0], p[1]);
  g.stroke();
  // side bubble tubes
  for (let i = 0; i < j.tubes.length; i++) {
    const tb = j.tubes[i];
    const gr = g.createLinearGradient(0, tb.y0, 0, tb.y1);
    gr.addColorStop(0, hue(120 + i * 60));
    gr.addColorStop(0.5, hue(200 + i * 60));
    gr.addColorStop(1, hue(280 + i * 60));
    g.fillStyle = gr;
    g.fillRect(tb.x - tb.w * 0.4, tb.y0, tb.w * 0.8, tb.y1 - tb.y0);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(tb.x - tb.w * 0.25, tb.y0, tb.w * 0.12, tb.y1 - tb.y0);
  }
  g.fillStyle = 'rgba(255,255,255,0.8)';
  for (const b of j.bubbles) {
    const tb = j.tubes[b.side];
    const v = (b.v + t * b.sp) % 1;
    g.beginPath();
    g.arc(tb.x + Math.sin(t * 3 + b.v * 9) * tb.w * 0.15, tb.y1 - v * (tb.y1 - tb.y0), b.rr * s, 0, Math.PI * 2);
    g.fill();
  }
  const top = j.arch[12];
  const midY = (j.tubes[0].y0 + j.tubes[0].y1) / 2;
  glow(g, top[0], top[1], 110 * s, `hsl(${((t * 40 + 160) % 360).toFixed(0)},100%,55%)`, 0.3 + beat * 0.15);
  glowEllipse(g, top[0], midY, (j.tubes[1].x - j.tubes[0].x) * 1.2, (j.tubes[0].y1 - j.tubes[0].y0) * 0.8, '#ff8a3a', 0.12 + beat * 0.08);
}

// ---------------------------------------------------------------------------
// pool table, lamp, players, card table

function drawPoolTable(g, env, st) {
  const { s } = env;
  const T = st.table;
  const rail = 0.13, cush = 0.05;
  const oX0 = T.X0 - rail, oX1 = T.X1 + rail, od0 = T.d0 - rail, od1 = T.d1 + rail;
  // shadow on the carpet
  g.fillStyle = css('#000000', 0.55);
  quad(g, st, [oX0 - 0.05, od0 - 0.05, 0], [oX1 + 0.05, od0 - 0.05, 0], [oX1 + 0.05, od1 + 0.05, 0], [oX0 - 0.05, od1 + 0.05, 0]);
  g.fill();
  // heavy turned legs
  for (const [X, d] of [[oX0 + 0.12, od0 + 0.1], [oX1 - 0.12, od0 + 0.1], [0, od0 + 0.1]]) {
    if (X === 0) continue;
    const a = P(st, X, d, 0.5), b = P(st, X, d, 0);
    const lw = (0.1 * st.Fp) / d;
    g.fillStyle = linear(g, a[0] - lw, 0, a[0] + lw, 0, [[0, '#1a0a04'], [0.4, '#6a3a1a'], [1, '#1a0a04']]);
    g.beginPath();
    g.moveTo(a[0] - lw * 0.8, a[1]);
    g.lineTo(a[0] + lw * 0.8, a[1]);
    g.quadraticCurveTo(a[0] + lw * 1.3, (a[1] + b[1]) / 2, a[0] + lw * 0.5, b[1] - 10 * s);
    g.lineTo(a[0] + lw * 0.9, b[1]);
    g.lineTo(a[0] - lw * 0.9, b[1]);
    g.lineTo(a[0] - lw * 0.5, b[1] - 10 * s);
    g.quadraticCurveTo(a[0] - lw * 1.3, (a[1] + b[1]) / 2, a[0] - lw * 0.8, a[1]);
    g.fill();
  }
  // apron front face
  const f0 = P(st, oX0, od0, T.h + 0.03), f1 = P(st, oX1, od0, 0.5);
  g.fillStyle = linear(g, 0, f0[1], 0, f1[1], [[0, '#7a4020'], [0.4, '#4a2410'], [1, '#1a0a04']]);
  g.fillRect(f0[0], f0[1], f1[0] - f0[0], f1[1] - f0[1]);
  g.strokeStyle = css('#c8962a', 0.6);
  g.lineWidth = 1.5 * s;
  const fw = f1[0] - f0[0], fh = f1[1] - f0[1];
  for (let k = 0; k < 3; k++) g.strokeRect(f0[0] + fw * (0.04 + k * 0.32), f0[1] + fh * 0.3, fw * 0.28, fh * 0.5);
  // outer wooden rail top
  g.fillStyle = linear(g, 0, P(st, 0, od1, T.h + 0.03)[1], 0, f0[1], [[0, '#5a2e14'], [1, '#9a5a2a']]);
  quad(g, st, [oX0, od0, T.h + 0.03], [oX1, od0, T.h + 0.03], [oX1, od1, T.h + 0.03], [oX0, od1, T.h + 0.03]);
  g.fill();
  // felt (lit by the lamp)
  const c0 = P(st, T.X0, T.d0, T.h), c1 = P(st, T.X1, T.d1, T.h);
  g.fillStyle = linear(g, 0, c1[1], 0, c0[1], [[0, '#0e5a2a'], [0.5, '#1a8a3e'], [1, '#0e6a30']]);
  quad(g, st, [T.X0, T.d0, T.h], [T.X1, T.d0, T.h], [T.X1, T.d1, T.h], [T.X0, T.d1, T.h]);
  g.fill();
  const mid = P(st, 0, (T.d0 + T.d1) / 2, T.h);
  g.save();
  quad(g, st, [T.X0, T.d0, T.h], [T.X1, T.d0, T.h], [T.X1, T.d1, T.h], [T.X0, T.d1, T.h]);
  g.clip();
  for (const dx of st.domes || [-0.55, 0, 0.55]) {
    const p = P(st, dx, (T.d0 + T.d1) / 2, T.h);
    g.fillStyle = radial(g, p[0], p[1], 0, (0.5 * st.Fp) / 3, [[0, '#7aff9a', 0.28], [1, '#7aff9a', 0]]);
    g.fillRect(p[0] - 200 * s, p[1] - 80 * s, 400 * s, 160 * s);
  }
  g.restore();
  // cushions (slightly darker green bevel)
  g.fillStyle = css('#0a4a22');
  for (const [a, b, c, d] of [
    [[T.X0, T.d1, T.h], [T.X1, T.d1, T.h], [T.X1 - cush, T.d1 - cush, T.h], [T.X0 + cush, T.d1 - cush, T.h]],
    [[T.X0, T.d0, T.h], [T.X0, T.d1, T.h], [T.X0 + cush, T.d1 - cush, T.h], [T.X0 + cush, T.d0 + cush, T.h]],
    [[T.X1, T.d0, T.h], [T.X1, T.d1, T.h], [T.X1 - cush, T.d1 - cush, T.h], [T.X1 - cush, T.d0 + cush, T.h]],
  ]) {
    quad(g, st, a, b, c, d);
    g.fill();
  }
  g.fillStyle = css('#1a8a3e');
  quad(g, st, [T.X0, T.d0, T.h + 0.02], [T.X1, T.d0, T.h + 0.02], [T.X1, T.d0, T.h], [T.X0, T.d0, T.h]);
  g.fill();
  // pockets
  for (const [X, d] of [[T.X0, T.d0], [0, T.d0], [T.X1, T.d0], [T.X0, T.d1], [0, T.d1], [T.X1, T.d1]]) {
    const p = P(st, X, d, T.h + 0.01);
    const r = (0.042 * st.Fp) / d;
    g.fillStyle = css('#2a1408');
    g.beginPath();
    g.ellipse(p[0], p[1], r * 1.3, r * 0.42, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = css('#050505');
    g.beginPath();
    g.ellipse(p[0], p[1], r, r * 0.3, 0, 0, Math.PI * 2);
    g.fill();
  }
  // diamond sights on the near rail
  g.fillStyle = css('#f4ecd8');
  for (let k = 1; k < 8; k++) {
    if (k === 4) continue;
    const p = P(st, T.X0 + ((T.X1 - T.X0) * k) / 8, od0 + rail * 0.4, T.h + 0.031);
    g.beginPath();
    g.ellipse(p[0], p[1], 2.5 * s, 1.2 * s, 0, 0, Math.PI * 2);
    g.fill();
  }
  // balls: racked triangle at the foot, cue ball + a few strays
  const balls = [];
  const cols = ['#e8c020', '#1a3ab8', '#d8202a', '#5a1a8a', '#e86a1a', '#1a7a3a', '#7a1a1a', '#111111'];
  const br = 0.03;
  let n = 0;
  for (let row = 0; row < 5; row++) {
    for (let k = 0; k <= row; k++) {
      balls.push([0.55 + row * br * 1.75, (T.d0 + T.d1) / 2 + (k - row / 2) * br * 2.02, n === 4 ? '#111111' : cols[n % 7], n >= 7]);
      n++;
    }
  }
  balls.push([-0.6, (T.d0 + T.d1) / 2 + 0.05, '#f8f4ec', false], [-0.1, T.d0 + 0.2, cols[3], true], [0.2, T.d1 - 0.15, cols[5], false]);
  balls.sort((a, b) => b[1] - a[1]);
  for (const [X, d, c, stripe] of balls) {
    const p = P(st, X, d, T.h + br);
    const r = (br * st.Fp) / d;
    g.fillStyle = css('#000000', 0.35);
    g.beginPath();
    g.ellipse(p[0] + r * 0.3, P(st, X, d, T.h)[1], r, r * 0.3, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = radial(g, p[0] - r * 0.35, p[1] - r * 0.4, 0, r * 1.3, [[0, lighten(stripe ? '#f8f4ec' : c, 0.6)], [0.45, stripe ? '#f0ece4' : c], [1, darken(stripe ? '#c8c4bc' : c, 0.5)]]);
    g.beginPath();
    g.arc(p[0], p[1], r, 0, Math.PI * 2);
    g.fill();
    if (stripe) {
      g.save();
      g.beginPath();
      g.arc(p[0], p[1], r, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = css(c);
      g.fillRect(p[0] - r, p[1] - r * 0.45, r * 2, r * 0.9);
      g.restore();
    }
    g.fillStyle = css('#ffffff', 0.8);
    g.beginPath();
    g.arc(p[0] - r * 0.35, p[1] - r * 0.4, r * 0.22, 0, Math.PI * 2);
    g.fill();
  }
  void mid;
}

function drawLamp(g, env, st) {
  const { s } = env;
  const L = st.lamp;
  const top = P(st, 0, L.d, L.h + 0.03);
  const a = P(st, L.X0, L.d, L.h), b = P(st, L.X1, L.d, L.h);
  // chains to the ceiling
  g.strokeStyle = css('#8a7040');
  g.lineWidth = 1.6 * s;
  for (const p of [a, b]) {
    g.setLineDash([3 * s, 2 * s]);
    g.beginPath();
    g.moveTo(p[0] + (p === a ? 30 : -30) * s, 0);
    g.lineTo(p[0] + (p === a ? 30 : -30) * s, p[1]);
    g.stroke();
  }
  g.setLineDash([]);
  // wooden bar with brass ends
  const bh = (0.06 * st.Fp) / L.d;
  g.fillStyle = linear(g, 0, top[1], 0, top[1] + bh, [[0, '#7a4a24'], [1, '#2a1408']]);
  roundRect(g, a[0], a[1] - bh, b[0] - a[0], bh, 4 * s);
  g.fill();
  g.fillStyle = linear(g, 0, a[1] - bh, 0, a[1], BRASS.map((c, i) => [i / 3, c]));
  for (const p of [a, b]) {
    g.beginPath();
    g.arc(p[0], p[1] - bh / 2, bh * 0.7, 0, Math.PI * 2);
    g.fill();
  }
  // three green glass domes
  st.domes = [L.X0 * 0.68, 0, L.X1 * 0.68];
  const dw = (0.4 * st.Fp) / L.d;
  st.domeW = dw;
  for (const dx of st.domes) {
    const p = P(st, dx, L.d, L.h - 0.1);
    const dh = (0.12 * st.Fp) / L.d;
    g.fillStyle = css('#c8962a');
    g.fillRect(p[0] - 3 * s, p[1] - dh - 10 * s, 6 * s, 12 * s);
    g.fillStyle = linear(g, p[0] - dw / 2, 0, p[0] + dw / 2, 0, [[0, '#0a3a1a'], [0.3, '#3aa85a'], [0.55, '#1a7a3a'], [1, '#062a12']]);
    g.beginPath();
    g.moveTo(p[0] - dw / 2, p[1]);
    g.bezierCurveTo(p[0] - dw * 0.48, p[1] - dh * 1.2, p[0] + dw * 0.48, p[1] - dh * 1.2, p[0] + dw / 2, p[1]);
    g.closePath();
    g.fill();
    g.fillStyle = css('#e8ffe0', 0.22);
    g.beginPath();
    g.ellipse(p[0] - dw * 0.18, p[1] - dh * 0.55, dw * 0.08, dh * 0.25, -0.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = linear(g, p[0] - dw / 2, 0, p[0] + dw / 2, 0, BRASS.map((c, i) => [i / 3, c]));
    g.fillRect(p[0] - dw / 2 - 2 * s, p[1] - 3 * s, dw + 4 * s, 4 * s);
    g.fillStyle = css('#fffbe8');
    g.beginPath();
    g.ellipse(p[0], p[1] + 1 * s, dw * 0.46, 4 * s, 0, 0, Math.PI);
    g.fill();
  }
}

function drawCardTable(g, env, st) {
  const { s, rng } = env;
  const C = st.card;
  const ctr = P(st, C.X, C.d, C.h);
  if (ctr[0] + (C.r * st.Fp) / C.d < 0) return;
  const rim = [], felt = [];
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    rim.push(P(st, C.X + Math.cos(a) * C.r, C.d + Math.sin(a) * C.r, C.h));
    felt.push(P(st, C.X + Math.cos(a) * C.r * 0.85, C.d + Math.sin(a) * C.r * 0.85, C.h + 0.005));
  }
  // pedestal
  const pb = P(st, C.X, C.d, 0.1), pt = P(st, C.X, C.d, C.h);
  const pw = (0.08 * st.Fp) / C.d;
  g.fillStyle = linear(g, pb[0] - pw, 0, pb[0] + pw, 0, [[0, '#1a0a04'], [0.4, '#5a2e14'], [1, '#0a0402']]);
  g.fillRect(pb[0] - pw / 2, pt[1], pw, pb[1] - pt[1] + 20 * s);
  // table edge thickness
  g.fillStyle = css('#2a1208');
  g.save();
  g.translate(0, 14 * s);
  poly(g, rim);
  g.fill();
  g.restore();
  g.fillStyle = linear(g, rim[24][0], 0, rim[0][0], 0, [[0, '#4a2410'], [0.5, '#8a4a22'], [1, '#3a1a08']]);
  poly(g, rim);
  g.fill();
  g.fillStyle = radial(g, ctr[0] + 40 * s, ctr[1] - 10 * s, 0, (C.r * st.Fp) / C.d, [[0, '#2a7a4a'], [1, '#0a3a1e']]);
  poly(g, felt);
  g.fill();
  // poker chips stacks
  const chip = (X, d, n, c) => {
    for (let k = 0; k < n; k++) {
      const p = P(st, X, d, C.h + 0.008 * k);
      const r = (0.035 * st.Fp) / d;
      g.fillStyle = css(darken(c, 0.3));
      g.beginPath();
      g.ellipse(p[0], p[1] + 2 * s, r, r * 0.4, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = css(c);
      g.beginPath();
      g.ellipse(p[0], p[1], r, r * 0.4, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = css('#ffffff', 0.8);
      g.setLineDash([3 * s, 3 * s]);
      g.lineWidth = 1.5 * s;
      g.beginPath();
      g.ellipse(p[0], p[1], r * 0.8, r * 0.32, 0, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
    }
  };
  chip(C.X - 0.18, C.d + 0.12, 7, '#c8202a');
  chip(C.X - 0.08, C.d + 0.18, 5, '#1a3a9a');
  chip(C.X + 0.2, C.d - 0.05, 9, '#f4f0e8');
  chip(C.X + 0.27, C.d + 0.05, 4, '#1a1a1a');
  // fanned playing cards
  const cardQ = (X, d, a, face) => {
    const cw = 0.07, chh = 0.1;
    const ca = Math.cos(a), sa = Math.sin(a);
    const pts = [[-cw, -chh], [cw, -chh], [cw, chh], [-cw, chh]].map(([u, v]) => P(st, X + u * ca - v * sa, d + u * sa + v * ca, C.h + 0.01));
    g.fillStyle = css('#000000', 0.3);
    poly(g, pts.map((p) => [p[0] + 2 * s, p[1] + 2 * s]));
    g.fill();
    g.fillStyle = css(face ? '#fbf8f0' : '#a8202a');
    poly(g, pts);
    g.fill();
    g.strokeStyle = css(face ? '#c8c0b0' : '#f4e8d0');
    g.lineWidth = 1 * s;
    poly(g, pts);
    g.stroke();
    if (face) {
      const c = P(st, X, d, C.h + 0.01);
      g.fillStyle = css(face === 1 ? '#c8202a' : '#141414');
      g.font = `700 ${(0.06 * st.Fp) / d}px Georgia, serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(face === 1 ? '♥' : '♠', c[0], c[1]);
    }
  };
  for (let k = 0; k < 4; k++) cardQ(C.X + 0.02 + k * 0.04, C.d - 0.2, -0.5 + k * 0.25, k % 2 ? 1 : 2);
  cardQ(C.X - 0.22, C.d - 0.05, 0.3, 0);
  cardQ(C.X - 0.2, C.d - 0.04, 0.5, 0);
  // ashtray with a cigar
  const ap = P(st, C.X + 0.05, C.d + 0.25, C.h + 0.01);
  const ar = (0.06 * st.Fp) / (C.d + 0.25);
  g.fillStyle = linear(g, ap[0] - ar, 0, ap[0] + ar, 0, [[0, '#3a4048'], [0.4, '#a8b0b8'], [1, '#2a3038']]);
  g.beginPath();
  g.ellipse(ap[0], ap[1], ar, ar * 0.35, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#1a1a1a');
  g.beginPath();
  g.ellipse(ap[0], ap[1] - 1 * s, ar * 0.7, ar * 0.22, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css('#6a3a1a');
  g.lineWidth = 5 * s;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(ap[0] - ar * 0.4, ap[1]);
  g.lineTo(ap[0] + ar * 1.1, ap[1] - 3 * s);
  g.stroke();
  st.ashtray = [ap[0] + ar * 1.1, ap[1] - 5 * s];
  // whisky glass + bottle
  const gp = P(st, C.X + 0.3, C.d + 0.22, C.h);
  const u = (st.Fp / (C.d + 0.22)) / 100;
  g.fillStyle = css('#ffe8c0', 0.25);
  g.fillRect(gp[0] - 5 * u, gp[1] - 10 * u, 10 * u, 10 * u);
  g.fillStyle = css('#c8701a', 0.8);
  g.fillRect(gp[0] - 5 * u, gp[1] - 5 * u, 10 * u, 5 * u);
  g.fillStyle = css('#ffffff', 0.5);
  g.fillRect(gp[0] - 3.6 * u, gp[1] - 9 * u, 1 * u, 8 * u);
  void rng;
}

function drawStander(g, env, st, t) {
  const { s } = env;
  const p = st.stander;
  const foot = P(st, p.X, p.d, 0);
  const h = (1.72 * st.Fp) / p.d;
  if (foot[0] - h * 0.3 > env.W) return;
  const sway = env.reduced ? 0 : Math.sin(t * 0.8 + p.ph) * 2 * s;
  const look = { dir: 1, body: env.nc('#16121a'), legs: env.nc('#0c0a0e'), skin: env.nc('#2a2024'), hair: env.nc('#0a0808') };
  // cue held upright beside him
  const cx = foot[0] - h * 0.13 + sway;
  g.strokeStyle = css(env.nc('#c8a070'));
  g.lineWidth = Math.max(2, h * 0.012);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx - h * 0.02, foot[1]);
  g.lineTo(cx + h * 0.02, foot[1] - h * 0.98);
  g.stroke();
  g.strokeStyle = css(env.nc('#2a0a04'));
  g.lineWidth = Math.max(3, h * 0.018);
  g.beginPath();
  g.moveTo(cx - h * 0.02, foot[1]);
  g.lineTo(cx - h * 0.01, foot[1] - h * 0.3);
  g.stroke();
  drawPerson(g, foot[0] + sway, foot[1], h, 0, 0, look);
  // chalking: hand moving near the cue tip
  const ch = Math.sin(t * 5 + p.ph) * h * 0.012;
  g.fillStyle = css(env.nc('#8a6a58'));
  g.beginPath();
  g.arc(cx + h * 0.03 + ch, foot[1] - h * 0.9, h * 0.026, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css(env.nc('#3a7ad8'));
  g.fillRect(cx + h * 0.012 + ch, foot[1] - h * 0.935, h * 0.025, h * 0.02);
  // rim light from the lamp
  glow(g, foot[0] - h * 0.04, foot[1] - h * 0.85, h * 0.18, '#a8ffb0', 0.08);
}

function drawShooter(g, env, st, t) {
  const { s } = env;
  const p = st.shooter;
  const d = p.d;
  const W = (X, h) => P(st, p.X + p.dir * (X - p.X), d, h);
  const u = st.Fp / d;
  // stroke cycle: two practice strokes, then a shot, then pause
  const cyc = (t + p.ph) % 5;
  let off = 0;
  if (!env.reduced) {
    if (cyc < 2.4) off = -0.06 - 0.06 * Math.sin(cyc * Math.PI * 1.25);
    else if (cyc < 2.9) off = -0.14 + (cyc - 2.4) * 0.5;
    else off = 0.11 - Math.min(0.11, (cyc - 2.9) * 0.1);
  }
  const body = env.nc('#141018'), bodyL = env.nc('#241e28'), skin = env.nc('#3a2a28'), legs = env.nc('#0a080c');
  const limb = (pts, w, col) => {
    g.strokeStyle = css(col);
    g.lineWidth = w * u;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    const a = W(...pts[0]);
    g.moveTo(a[0], a[1]);
    for (let i = 1; i < pts.length; i++) {
      const b = W(...pts[i]);
      g.lineTo(b[0], b[1]);
    }
    g.stroke();
  };
  const X = p.X;
  // legs (back one darker)
  limb([[X - 0.02, 0.86], [X - 0.12, 0.45], [X - 0.16, 0.03]], 0.085, darken(legs, 0.3));
  limb([[X + 0.04, 0.86], [X + 0.1, 0.45], [X + 0.12, 0.03]], 0.09, legs);
  for (const fx of [X - 0.16, X + 0.12]) {
    const f = W(fx + 0.04, 0.02);
    g.fillStyle = css('#0a0808');
    g.beginPath();
    g.ellipse(f[0], f[1], 0.07 * u, 0.025 * u, 0, 0, Math.PI * 2);
    g.fill();
  }
  // torso bent forward over the table
  const hip = W(X, 0.88), sh = W(X + 0.36, 1.08);
  g.fillStyle = linear(g, hip[0], hip[1], sh[0], sh[1], [[0, body], [1, bodyL]]);
  g.beginPath();
  const hp1 = W(X - 0.09, 0.92), hp2 = W(X + 0.08, 0.8), sp1 = W(X + 0.28, 1.17), sp2 = W(X + 0.44, 1.02);
  g.moveTo(hp1[0], hp1[1]);
  g.quadraticCurveTo(W(X + 0.1, 1.12)[0], W(X + 0.1, 1.12)[1], sp1[0], sp1[1]);
  g.lineTo(sp2[0], sp2[1]);
  g.quadraticCurveTo(W(X + 0.2, 0.86)[0], W(X + 0.2, 0.86)[1], hp2[0], hp2[1]);
  g.closePath();
  g.fill();
  // back arm: elbow up, hand on the cue butt (moves with the stroke)
  const butt = [X - 0.05 + off, 0.86];
  limb([[X + 0.3, 1.1], [X + 0.12 + off * 0.5, 1.02], butt], 0.06, body);
  // cue
  const tipX = X + 0.68 + off;
  const cb = W(X - 0.22 + off, 0.88), ct = W(tipX, 0.715);
  g.strokeStyle = linear(g, cb[0], 0, ct[0], 0, [[0, env.nc('#2a0a04')], [0.35, env.nc('#6a2a14')], [0.4, env.nc('#e8d0a0')], [1, env.nc('#f0e0c0')]]);
  g.lineWidth = 0.022 * u;
  g.beginPath();
  g.moveTo(cb[0], cb[1]);
  g.lineTo(ct[0], ct[1]);
  g.stroke();
  g.fillStyle = css('#3a7ad8');
  g.beginPath();
  g.arc(ct[0], ct[1], 0.009 * u, 0, Math.PI * 2);
  g.fill();
  const hb = W(...butt);
  g.fillStyle = css(skin);
  g.beginPath();
  g.arc(hb[0], hb[1], 0.03 * u, 0, Math.PI * 2);
  g.fill();
  // front arm reaching to the bridge on the rail
  limb([[X + 0.4, 1.06], [X + 0.52, 0.86], [X + 0.6, 0.73]], 0.055, bodyL);
  const br = W(X + 0.6, 0.72);
  g.fillStyle = css(skin);
  g.beginPath();
  g.ellipse(br[0], br[1], 0.04 * u, 0.02 * u, 0, 0, Math.PI * 2);
  g.fill();
  // head looking down the cue
  const hd = W(X + 0.5, 1.13);
  g.fillStyle = css(skin);
  g.beginPath();
  g.ellipse(hd[0], hd[1], 0.06 * u, 0.07 * u, 0.3, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css(env.nc('#1a1210'));
  g.beginPath();
  g.ellipse(hd[0] - 0.02 * u, hd[1] - 0.03 * u, 0.065 * u, 0.05 * u, 0.3, Math.PI * 0.95, Math.PI * 2.05);
  g.fill();
  // flat cap
  g.fillStyle = css(env.nc('#3a3228'));
  g.beginPath();
  g.ellipse(hd[0] - 0.01 * u, hd[1] - 0.055 * u, 0.07 * u, 0.03 * u, 0.25, 0, Math.PI * 2);
  g.fill();
  g.fillRect(hd[0] + 0.03 * u, hd[1] - 0.06 * u, 0.06 * u, 0.015 * u);
  // lamp rim light along the back
  g.strokeStyle = css('#b8ffc0', 0.25);
  g.lineWidth = 2 * s;
  g.beginPath();
  g.moveTo(hp1[0], hp1[1]);
  g.quadraticCurveTo(W(X + 0.1, 1.12)[0], W(X + 0.1, 1.12)[1], sp1[0], sp1[1]);
  g.stroke();
}

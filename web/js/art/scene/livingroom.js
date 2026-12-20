// Cosy living room at dusk.
// back = dusky garden + distant town seen through the window, firebox
// interior; mid = falling autumn leaves outside, the fire; front = the room
// (damask wallpaper, panelled wainscot, marble fireplace with mantel,
// bookcases full of books, gilt paintings, regulator clock, sideboard with
// record player, chesterfield, chevron parquet + Persian rug, armchair and
// side table in the foreground); top = firelight, lamp shades and glow,
// candle flames, clock pendulum, spinning record, sleeping cat, tea steam,
// dust motes and gently swaying velvet curtains.

import {
  css, mix, lighten, darken, linear, radial, glow, glowEllipse, roundRect, drawFoliage, makeSprite, drawSprite,
} from './kit.js';

const WALNUT = '#4a2a16';
const WALNUT_D = '#24130a';
const BRASS = ['#6a4a14', '#f8e08a', '#c8962a', '#7a5418'];
const GILT = [[0, '#f4d98a'], [0.25, '#a8782a'], [0.5, '#e8c060'], [0.75, '#7a5418'], [1, '#d8a848']];

export default {
  id: 'living_room',
  name: { en: 'Living Room', sv: 'Vardagsrummet' },
  mood: 'dusk',
  vignette: 0.62,

  setup(env) {
    const { W, H, s, rng, cx } = env;
    const portrait = H > W;
    const st = { portrait, cx };
    st.ceil = H * (portrait ? 0.055 : 0.065);
    st.floorY = H * (portrait ? 0.6 : 0.655);
    st.vy = H * (portrait ? 0.42 : 0.45);
    st.F = st.floorY - st.vy;
    st.railY = st.floorY - 172 * s;
    // fireplace on the left
    st.fire = { x: cx - Math.min(500 * s, W * (portrait ? 0.42 : 0.37)), w: 330 * s };
    st.fire.y = st.floorY + 14 * s;
    st.fire.shelf = st.floorY - 262 * s;
    // window on the right
    const ww = 290 * s;
    st.win = { cx: cx + Math.min(620 * s, W * (portrait ? 0.44 : 0.37)), w: ww, y: Math.max(st.ceil + 96 * s, H * 0.15) };
    st.win.h = st.floorY - 128 * s - st.win.y;
    st.win.x = st.win.cx - ww / 2;
    st.winF = 18 * s;
    st.rodY = st.win.y - 46 * s;
    st.curtW = 118 * s;
    st.curtL = st.win.x - st.winF - st.curtW * 0.55;
    st.curtR = st.win.x + ww + st.winF + st.curtW * 0.55;
    // bookcases fill the wall beside the fireplace / window
    const bay = 158 * s;
    st.cases = [];
    const fl = st.fire.x - st.fire.w / 2 - 64 * s;
    if (fl > 80 * s) {
      const n = Math.min(3, Math.ceil(fl / bay));
      st.cases.push({ x0: fl - n * bay, x1: fl, n });
    }
    st.plant = st.curtR + 70 * s < W + 60 * s ? { x: st.curtR + 64 * s } : null;
    const rx = st.curtR + 150 * s;
    if (W - rx > 80 * s) {
      const n = Math.min(3, Math.ceil((W - rx) / bay));
      st.cases.push({ x0: rx, x1: rx + n * bay, n });
    }
    // floor lamp between fireplace and centre
    const lx = st.fire.x + st.fire.w / 2 + 92 * s;
    st.lamp = lx < cx - 160 * s ? { x: lx, y: st.floorY - 300 * s, base: st.floorY + 46 * s, ph: rng() * 6 } : null;
    // chesterfield in the middle; record cabinet + regulator clock beside it
    st.sofaHW = Math.min(240 * s, W * 0.4);
    const sx0 = cx + st.sofaHW + 14 * s, sx1 = Math.min(st.curtL + 50 * s, sx0 + 240 * s);
    if (sx1 - sx0 > 170 * s) {
      st.side = { x0: sx0, x1: sx1, top: st.floorY - 100 * s };
      st.rec = { x: (sx0 + sx1) / 2 - 6 * s, y: st.side.top - 22 * s, rx: 52 * s, ry: 15 * s, a: 0 };
    }
    const room = st.curtL - (cx + 170 * s);
    st.clock = room > 120 * s ? { x: st.side ? (st.side.x0 + Math.min(st.side.x1, st.curtL)) / 2 : (cx + 170 * s + st.curtL) / 2, top: st.ceil + 74 * s, r: 34 * s, ph: rng() * 6 } : null;
    // centre painting above the sofa (skipped if it would collide)
    const pw = Math.min(300 * s, W * 0.5);
    // on narrow screens the drapes would overlap the sofa: bake them still, behind it
    st.curtBaked = st.curtL < cx + st.sofaHW + 30 * s;
    st.pic = { w: pw, h: pw * 0.58, x: cx - pw / 2, y: st.ceil + (st.railY - st.ceil) * 0.3 };
    if (st.pic.x < st.fire.x + st.fire.w * 0.45 + 20 * s || st.pic.x + pw > st.curtL - 20 * s) st.pic = null;
    // brass wall sconces flanking the centre painting
    st.sconces = [];
    if (st.pic) {
      for (const sd of [-1, 1]) {
        const x = cx + sd * (pw / 2 + 48 * s);
        if ((sd < 0 && st.lamp && x - st.lamp.x < 90 * s) || (sd > 0 && st.clock && st.clock.x - x < 90 * s)) continue;
        st.sconces.push({ x, y: st.pic.y + st.pic.h * 0.5, ph: rng() * 6 });
      }
      if (st.sconces.length < 2) st.sconces = [];
    }
    // candles on the mantel
    st.candles = [];
    for (const dx of [-118, 118]) st.candles.push({ x: st.fire.x + dx * s, y: st.fire.shelf - 76 * s, r: 0.8, ph: rng() * 6 });
    // flame tongues
    st.tongues = [];
    for (let i = 0; i < 9; i++) st.tongues.push({ off: i / 8 - 0.5, ph: rng() * 10, sp: rng.range(4.5, 8), h: rng.range(0.55, 1) });
    st.embers = [];
    // leaves drifting past outside
    st.leaves = [];
    for (let i = 0; i < Math.round(16 * env.pm) + 3; i++) st.leaves.push(newLeaf(env, st, rng, true));
    // dust motes in the lamplight
    st.motes = [];
    for (let i = 0; i < Math.round(60 * env.pm); i++) st.motes.push({ u: rng(), v: rng(), ph: rng() * 6, r: rng.range(0.8, 1.9) * s, k: rng() });
    st.steam = [];
    st.rng = rng;
    // the cat sleeps on the hearth rug
    st.cat = { x: st.fire.x + 70 * s, y: st.floorY + 74 * s, ph: rng() * 6, flick: 0, next: rng.range(2, 6) };
    st.cup = { x: Math.min(W - 40 * s, cx + Math.min(W * 0.46, 860 * s)) - 30 * s, y: H - 168 * s };
    // sprites
    const cs = s * 1.2;
    st.catSp = makeSprite(150 * cs, 92 * cs, 75 * cs, 86 * cs, env.dpr, (g) => drawCat(g, cs, env));
    st.catS = cs;
    const ch = st.floorY + 10 * s - st.rodY;
    const plain = { nc: (c) => c };
    st.curtSp = makeSprite(st.curtW + 8 * s, ch, 4 * s, 0, env.dpr, (g) => drawCurtain(g, st.curtW, ch, s, st.curtBaked ? plain : env, makeRngLite(17)));
    st.shadeSp = makeSprite(130 * s, 90 * s, 65 * s, 8 * s, env.dpr, (g) => drawShade(g, 116 * s, 74 * s, 66 * s, s, '#f4dca8'));
    st.tshadeSp = makeSprite(70 * s, 52 * s, 35 * s, 4 * s, env.dpr, (g) => drawShade(g, 58 * s, 42 * s, 34 * s, s, '#e8c890'));
    return st;
  },

  // ------------------------------------------------------------------ back
  bake(g, env, st) {
    const { W, H, s, rng } = env;
    const { win } = st;
    const hor = win.y + win.h * 0.66;
    g.fillStyle = linear(g, 0, win.y - 40 * s, 0, hor, [[0, '#141a3c'], [0.35, '#2c2c64'], [0.62, '#6a3f74'], [0.82, '#c0606a'], [1, '#f0a060']]);
    g.fillRect(0, 0, W, H);
    // stars + crescent moon
    for (let i = 0; i < 26; i++) {
      const x = win.x + rng() * win.w, y = win.y + rng() * win.h * 0.35;
      g.fillStyle = css('#fff8e8', rng.range(0.3, 0.9));
      g.fillRect(x, y, 1.4 * s, 1.4 * s);
    }
    const mx = win.x + win.w * 0.72, my = win.y + win.h * 0.16;
    glow(g, mx, my, 70 * s, '#c8c0ff', 0.35);
    g.fillStyle = css('#fff4d8');
    g.beginPath();
    g.arc(mx, my, 15 * s, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = css('#2a2c62');
    g.beginPath();
    g.arc(mx + 7 * s, my - 4 * s, 13 * s, 0, Math.PI * 2);
    g.fill();
    // thin cloud streaks lit from below
    for (let i = 0; i < 5; i++) {
      const y = win.y + win.h * rng.range(0.32, 0.6), x = win.x + rng.range(-0.2, 1) * win.w;
      g.fillStyle = linear(g, 0, y - 4 * s, 0, y + 4 * s, [[0, '#f8a080', 0.5], [1, '#6a3a6a', 0.2]]);
      g.beginPath();
      g.ellipse(x, y, rng.range(50, 110) * s, rng.range(2.5, 5) * s, 0, 0, Math.PI * 2);
      g.fill();
    }
    // distant town on the horizon with lit windows and a church spire
    let x = win.x - 40 * s;
    while (x < win.x + win.w + 40 * s) {
      const w = rng.range(26, 54) * s, top = hor - rng.range(14, 60) * s;
      g.fillStyle = css(mix('#2a1c3a', '#3a2440', rng()));
      g.fillRect(x, top, w, hor - top + 2 * s);
      if (rng() < 0.35) {
        g.beginPath();
        g.moveTo(x - 2 * s, top);
        g.lineTo(x + w / 2, top - 18 * s);
        g.lineTo(x + w + 2 * s, top);
        g.fill();
      }
      for (let k = 0; k < 6; k++) {
        if (rng() < 0.5) continue;
        g.fillStyle = css(rng.pick(['#ffd27a', '#ffb860', '#fff0b0']), 0.9);
        g.fillRect(x + rng.range(3, w - 7) * 1, top + rng.range(5, hor - top - 6), 2.6 * s, 3.4 * s);
      }
      x += w + rng.range(0, 8) * s;
    }
    const sp = win.x + win.w * 0.3;
    g.fillStyle = css('#24182e');
    g.beginPath();
    g.moveTo(sp - 9 * s, hor);
    g.lineTo(sp - 9 * s, hor - 70 * s);
    g.lineTo(sp, hor - 120 * s);
    g.lineTo(sp + 9 * s, hor - 70 * s);
    g.lineTo(sp + 9 * s, hor);
    g.fill();
    // garden: hedge, lawn, a lamp post, an autumn tree
    g.fillStyle = linear(g, 0, hor, 0, win.y + win.h, [[0, '#1e2a26'], [1, '#0e1612']]);
    g.fillRect(0, hor, W, H - hor);
    const hedgeCol = { dark: '#0e1a14', mid: '#1a2e22', light: '#2c4434' };
    for (let hx = win.x - 30 * s; hx < win.x + win.w + 30 * s; hx += 34 * s) drawFoliage(g, hx, hor + 8 * s, 30 * s, 20 * s, rng, hedgeCol, { leaf: 4 * s, max: 120 });
    // picket fence
    g.fillStyle = css('#4a4652');
    for (let fx = win.x - 10 * s; fx < win.x + win.w + 10 * s; fx += 14 * s) {
      g.beginPath();
      g.moveTo(fx, win.y + win.h);
      g.lineTo(fx, hor + 32 * s);
      g.lineTo(fx + 4 * s, hor + 26 * s);
      g.lineTo(fx + 8 * s, hor + 32 * s);
      g.lineTo(fx + 8 * s, win.y + win.h);
      g.fill();
    }
    g.fillRect(win.x - 10 * s, hor + 44 * s, win.w + 20 * s, 4 * s);
    const lp = win.x + win.w * 0.18;
    g.fillStyle = css('#0c0c12');
    g.fillRect(lp - 2.5 * s, hor - 60 * s, 5 * s, 120 * s);
    roundRect(g, lp - 8 * s, hor - 78 * s, 16 * s, 20 * s, 3 * s);
    g.fill();
    g.fillStyle = css('#ffe6a0');
    g.fillRect(lp - 5 * s, hor - 74 * s, 10 * s, 13 * s);
    glow(g, lp, hor - 68 * s, 80 * s, '#ffc870', 0.55);
    // tree: dark trunk with sparse rusty foliage
    const tx = win.x + win.w * 0.86;
    g.strokeStyle = css('#14100e');
    g.lineCap = 'round';
    g.lineWidth = 12 * s;
    g.beginPath();
    g.moveTo(tx, win.y + win.h);
    g.quadraticCurveTo(tx - 10 * s, hor - 40 * s, tx - 30 * s, win.y + win.h * 0.3);
    g.stroke();
    g.lineWidth = 5 * s;
    for (const [ax, ay, bx, by] of [[-14, -150, -90, -230], [-22, -210, 30, -300], [-8, -100, 50, -170]]) {
      g.beginPath();
      g.moveTo(tx + ax * s, hor + ay * s + 120 * s);
      g.lineTo(tx + bx * s, hor + by * s + 120 * s);
      g.stroke();
    }
    drawFoliage(g, tx - 30 * s, win.y + win.h * 0.3, 95 * s, 70 * s, rng, { dark: '#3a1a12', mid: '#8a3a1a', light: '#d8782a' }, { leaf: 6 * s, max: 500 });
    // firebox interior seen through the opening in the front layer
    const { ox, oy, ow } = fireOpening(st, s);
    g.fillStyle = linear(g, 0, oy, 0, st.fire.y, [[0, '#040100'], [1, '#2a0e04']]);
    g.fillRect(ox - 4 * s, oy - 4 * s, ow + 8 * s, st.fire.y - oy + 8 * s);
    g.fillStyle = radial(g, st.fire.x, st.fire.y - 30 * s, 0, ow * 0.6, [[0, '#ff6a20', 0.4], [1, '#ff6a20', 0]]);
    g.fillRect(ox - 4 * s, oy - 4 * s, ow + 8 * s, st.fire.y - oy + 8 * s);
    // fire-back brick pattern
    g.strokeStyle = css('#000000', 0.5);
    g.lineWidth = 1.5 * s;
    for (let y = oy; y < st.fire.y; y += 14 * s) {
      g.beginPath();
      g.moveTo(ox, y);
      g.lineTo(ox + ow, y);
      g.stroke();
    }
    env.grade(g);
  },

  // ----------------------------------------------------------------- front
  bakeFront(g, env, st) {
    const { W, H, s, rng, cx } = env;
    const { ceil, floorY, railY } = st;
    // ----- wallpaper: deep green damask with fine stripes
    g.fillStyle = linear(g, 0, ceil, 0, railY, [[0, '#1e3329'], [1, '#2f4b3d']]);
    g.fillRect(0, 0, W, floorY);
    g.fillStyle = css('#0e1c16', 0.25);
    for (let x = (cx % (22 * s)) - 22 * s; x < W; x += 22 * s) g.fillRect(x, ceil, 2 * s, railY - ceil);
    const dx = 86 * s, dy = 110 * s;
    for (let r = 0, y = ceil + 50 * s; y < railY + 20 * s; y += dy, r++) {
      for (let x = (cx % dx) - dx + (r % 2) * dx * 0.5; x < W + dx; x += dx) drawDamask(g, x, y, 30 * s, env.quality);
    }
    // ----- ceiling + cornice with dentils
    g.fillStyle = linear(g, 0, 0, 0, ceil, [[0, '#1a1410'], [1, '#3a2e24']]);
    g.fillRect(0, 0, W, ceil);
    g.fillStyle = linear(g, 0, ceil - 6 * s, 0, ceil + 26 * s, [[0, '#cfc2a4'], [0.4, '#e8dcc0'], [0.7, '#9a8c70'], [1, '#d8ccb0']]);
    g.fillRect(0, ceil - 6 * s, W, 32 * s);
    g.fillStyle = css('#6a5e4a', 0.7);
    for (let x = (cx % (14 * s)) - 14 * s; x < W; x += 14 * s) g.fillRect(x, ceil + 12 * s, 7 * s, 7 * s);
    g.fillStyle = css('#000000', 0.35);
    g.fillRect(0, ceil + 26 * s, W, 4 * s);
    // ----- wainscot: ivory raised panels, chair rail, skirting
    g.fillStyle = linear(g, 0, railY, 0, floorY, [[0, '#cdbf9e'], [1, '#a8987a']]);
    g.fillRect(0, railY, W, floorY - railY);
    const pw = 120 * s;
    for (let x = (cx % pw) - pw; x < W; x += pw) {
      const px = x + 14 * s, py = railY + 26 * s, w = pw - 28 * s, h = floorY - railY - 62 * s;
      g.fillStyle = css('#000000', 0.14);
      g.fillRect(px, py, w, h);
      g.fillStyle = linear(g, 0, py, 0, py + h, [[0, '#e4d8bc'], [1, '#b8a888']]);
      g.fillRect(px + 4 * s, py + 4 * s, w - 8 * s, h - 8 * s);
      g.fillStyle = css('#fff8e8', 0.35);
      g.fillRect(px + 4 * s, py + 4 * s, w - 8 * s, 2 * s);
      g.fillStyle = css('#5a4a34', 0.35);
      g.fillRect(px + 4 * s, py + h - 6 * s, w - 8 * s, 2 * s);
    }
    g.fillStyle = linear(g, 0, railY - 10 * s, 0, railY + 12 * s, [[0, '#f0e6cc'], [0.5, '#c8b894'], [1, '#6a5a40']]);
    g.fillRect(0, railY - 10 * s, W, 20 * s);
    g.fillStyle = linear(g, 0, floorY - 34 * s, 0, floorY, [[0, '#e0d4b8'], [0.15, '#b8a888'], [1, '#6a5a44']]);
    g.fillRect(0, floorY - 34 * s, W, 36 * s);

    // ----- room lighting on the walls: dusky overall, warm pools
    g.fillStyle = linear(g, 0, 0, 0, floorY, [[0, '#0a0604', 0.55], [0.5, '#0a0604', 0.25], [1, '#0a0604', 0.4]]);
    g.fillRect(0, 0, W, floorY);
    g.save();
    g.globalCompositeOperation = 'lighter';
    const pools = [[st.fire.x, st.floorY - 60 * s, 520 * s, '#ff8a3a', 0.22]];
    if (st.lamp) pools.push([st.lamp.x, st.lamp.y, 360 * s, '#ffc070', 0.2]);
    for (const c of st.sconces) pools.push([c.x, c.y, 260 * s, '#ffb860', 0.16]);
    for (const [x, y, r, c, a] of pools) {
      g.fillStyle = radial(g, x, y, 0, r, [[0, c, a], [1, c, 0]]);
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.restore();

    // ----- floor: chevron parquet + Persian rug
    drawParquet(g, env, st);
    drawRug(g, env, st);

    // ----- window with frame and sill (glass left transparent)
    drawWindow(g, env, st);
    // ----- bookcases
    for (const c of st.cases) drawBookcase(g, c, env, st);
    // ----- paintings
    if (st.pic) drawPainting(g, st.pic.x, st.pic.y, st.pic.w, st.pic.h, 'sea', s, rng);
    // ----- fireplace with mantel
    drawFireplace(g, env, st);
    // ----- regulator clock + sideboard with record player and lamp base
    if (st.clock) drawRegulator(g, st.clock, s);
    if (st.side) drawSideboard(g, env, st);
    for (const c of st.sconces) drawSconce(g, c, s);
    // ----- floor lamp pole (shade is drawn lit on top)
    if (st.lamp) drawFloorLamp(g, st.lamp, s);
    // ----- drapes baked behind the sofa on narrow screens
    if (st.curtBaked) drawDrapes(g, env, st, 0);
    // ----- chesterfield sofa
    drawSofa(g, env, st);
    // ----- potted fiddle-leaf fig by the window
    if (st.plant) drawFig(g, st.plant.x, st.floorY + 40 * s, s, rng);
    // ----- foreground: wingback armchair (left), side table with tea (right)
    drawArmchair(g, cx - Math.min(W * 0.47, 880 * s), H + 20 * s, s);
    drawSideTable(g, st.cup.x + 30 * s, H - 150 * s, s, rng, st);
    env.grade(g);
  },

  update(dt, env, st) {
    const { s, rng } = env;
    for (const l of st.leaves) {
      l.y += l.v * dt;
      l.x += (l.wind + Math.sin(env.t * l.fs + l.ph) * 18) * s * dt;
      l.a += l.spin * dt;
      if (l.y > st.win.y + st.win.h + 20 * s) Object.assign(l, newLeaf(env, st, rng, false));
    }
    if (st.rec) st.rec.a += dt * 3.5;
    // embers
    const f = st.fire;
    if (st.embers.length < 18 * env.pm + 2 && rng() < 0.25) {
      st.embers.push({ x: f.x + rng.range(-45, 45) * s, y: f.y - 46 * s, vx: rng.range(-8, 8) * s, vy: -rng.range(30, 60) * s, life: 0, max: rng.range(0.6, 1.4) });
    }
    for (let i = st.embers.length - 1; i >= 0; i--) {
      const e = st.embers[i];
      e.life += dt;
      e.x += (e.vx + Math.sin(env.t * 6 + i) * 10 * s) * dt;
      e.y += e.vy * dt;
      if (e.life > e.max) st.embers.splice(i, 1);
    }
    // cat tail flick
    const c = st.cat;
    c.next -= dt;
    if (c.next < 0) {
      c.flick = 1;
      c.next = rng.range(3, 8);
    }
    c.flick = Math.max(0, c.flick - dt * 0.9);
    // tea steam
    if (st.steam.length < 10 * env.pm + 3 && rng() < 0.25) {
      st.steam.push({ x: st.cup.x + rng.range(-6, 6) * s, y: st.cup.y - 18 * s, r: rng.range(4, 7) * s, life: 0, max: rng.range(2, 3.4), ph: rng() * 6 });
    }
    for (let i = st.steam.length - 1; i >= 0; i--) {
      const p = st.steam[i];
      p.life += dt;
      p.y -= 18 * s * dt;
      p.x += Math.sin(env.t * 1.6 + p.ph) * 10 * s * dt;
      p.r += 5 * s * dt;
      if (p.life > p.max) st.steam.splice(i, 1);
    }
  },

  drawMid(g, env, st) {
    const { s, t } = env;
    // leaves drifting past the window
    for (const l of st.leaves) {
      g.save();
      g.translate(l.x, l.y);
      g.rotate(l.a);
      g.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(l.a * 1.3)));
      g.fillStyle = css(env.nc(l.c));
      g.beginPath();
      g.ellipse(0, 0, l.r, l.r * 0.55, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    drawFire(g, st, s, t);
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const e of st.embers) {
      g.fillStyle = css('#ffb040', 1 - e.life / e.max);
      g.fillRect(e.x, e.y, 2 * s, 2 * s);
    }
    g.restore();
  },

  drawTop(g, env, st) {
    const { H, s, t } = env;
    const f = st.fire;
    const fl = 0.94 + 0.04 * Math.sin(t * 7.3) * Math.sin(t * 2.1) + 0.02 * Math.sin(t * 17);
    // firelight spilling into the room and onto the rug
    glow(g, f.x, f.y - 70 * s, 460 * s * fl, '#ff7a28', 0.32);
    glowEllipse(g, f.x + 60 * s, st.floorY + 70 * s, 360 * s * fl, 90 * s, '#ff8a30', 0.22 * fl);
    // floor lamp: shade, cone of light, dust motes
    if (st.lamp) {
      const L = st.lamp;
      const lf = 0.97 + 0.03 * Math.sin(t * 1.3 + L.ph);
      glow(g, L.x, L.y - 30 * s, 300 * s * lf, '#ffb860', 0.4);
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = linear(g, 0, L.y + 20 * s, 0, L.base, [[0, '#ffd8a0', 0.11], [1, '#ffd8a0', 0]]);
      g.beginPath();
      g.moveTo(L.x - 54 * s, L.y + 26 * s);
      g.lineTo(L.x + 54 * s, L.y + 26 * s);
      g.lineTo(L.x + 190 * s, L.base);
      g.lineTo(L.x - 190 * s, L.base);
      g.closePath();
      g.fill();
      g.fillStyle = linear(g, 0, L.y - 40 * s, 0, st.ceil, [[0, '#ffd8a0', 0.12], [1, '#ffd8a0', 0]]);
      g.beginPath();
      g.moveTo(L.x - 34 * s, L.y - 40 * s);
      g.lineTo(L.x + 34 * s, L.y - 40 * s);
      g.lineTo(L.x + 120 * s, st.ceil);
      g.lineTo(L.x - 120 * s, st.ceil);
      g.closePath();
      g.fill();
      for (const m of st.motes) {
        const v = (m.v + t * 0.012 * (0.5 + m.k)) % 1;
        const half = 50 * s + v * 140 * s;
        const x = L.x + (m.u - 0.5) * 2 * half + Math.sin(t * 0.6 + m.ph) * 10 * s;
        const y = L.y + 30 * s + v * (L.base - L.y - 40 * s);
        const tw = 0.5 + 0.5 * Math.sin(t * 1.4 + m.ph);
        g.fillStyle = css('#fff0c8', 0.55 * tw * (1 - v * 0.7));
        g.fillRect(x, y, m.r, m.r);
      }
      g.restore();
      drawSprite(g, st.shadeSp, L.x, L.y - 70 * s);
      glow(g, L.x, L.y + 6 * s, 60 * s, '#fff0c8', 0.6, true);
    }
    // wall sconces
    for (const c of st.sconces) {
      const k = 0.97 + 0.03 * Math.sin(t * 1.1 + c.ph);
      glow(g, c.x, c.y - 30 * s, 200 * s * k, '#ffb050', 0.32);
      drawSprite(g, st.tshadeSp, c.x, c.y - 58 * s);
      glow(g, c.x, c.y - 14 * s, 34 * s, '#fff0c8', 0.5, true);
    }
    // candles on the mantel
    for (const c of st.candles) drawCandleFlame(g, c, s, t);
    // regulator clock: pendulum + hands
    if (st.clock) {
      const c = st.clock;
      const px = c.x, py = c.top + 104 * s, len = 128 * s;
      const a = Math.sin(t * Math.PI * 1 + c.ph) * 0.16;
      const bx = px + Math.sin(a) * len, by = py + Math.cos(a) * len;
      g.strokeStyle = css(env.nc('#8a6a2a'));
      g.lineWidth = 2.5 * s;
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(bx, by);
      g.stroke();
      g.fillStyle = radial(g, bx - 5 * s, by - 5 * s, 0, 20 * s, [[0, env.nc('#fff0b0')], [0.4, env.nc('#d8a840')], [1, env.nc('#5a3a0a')]]);
      g.beginPath();
      g.arc(bx, by, 16 * s, 0, Math.PI * 2);
      g.fill();
      // glass reflection over the pendulum window
      g.fillStyle = css('#ffffff', 0.08);
      g.beginPath();
      g.moveTo(c.x - 30 * s, c.top + 96 * s);
      g.lineTo(c.x - 10 * s, c.top + 96 * s);
      g.lineTo(c.x - 30 * s, c.top + 180 * s);
      g.closePath();
      g.fill();
      const cy = c.top + 48 * s;
      const hr = (t / 700) * Math.PI * 2 + 2.6, mn = (t / 60) * Math.PI * 2 + 0.4;
      g.strokeStyle = css(env.nc('#1a1410'));
      g.lineCap = 'round';
      g.lineWidth = 3 * s;
      g.beginPath();
      g.moveTo(c.x, cy);
      g.lineTo(c.x + Math.sin(hr) * c.r * 0.5, cy - Math.cos(hr) * c.r * 0.5);
      g.stroke();
      g.lineWidth = 1.8 * s;
      g.beginPath();
      g.moveTo(c.x, cy);
      g.lineTo(c.x + Math.sin(mn) * c.r * 0.78, cy - Math.cos(mn) * c.r * 0.78);
      g.stroke();
    }
    // spinning record
    if (st.rec) drawRecord(g, st.rec, s, env);
    // sleeping cat (breathing, tail flicks)
    drawCatTop(g, st, s, t, env);
    // tea steam
    for (const p of st.steam) {
      const a = Math.sin((p.life / p.max) * Math.PI) * 0.22;
      g.fillStyle = radial(g, p.x, p.y, 0, p.r, [[0, '#ffffff', a], [1, '#ffffff', 0]]);
      g.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    if (!st.curtBaked) drawDrapes(g, env, st, env.reduced ? 0 : t);
    void H;
  },
};

// ---------------------------------------------------------------------------

function makeRngLite(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  return r;
}

function newLeaf(env, st, rng, anywhere) {
  const { s } = env;
  const { win } = st;
  return {
    x: win.x + rng.range(-0.2, 1.1) * win.w,
    y: anywhere ? win.y + rng() * win.h : win.y - rng.range(10, 120) * s,
    v: rng.range(20, 46) * s, wind: rng.range(-4, 14), fs: rng.range(0.8, 2), ph: rng() * 6,
    a: rng() * 6, spin: rng.range(-3, 3), r: rng.range(3.5, 6.5) * s,
    c: rng.pick(['#d8782a', '#b84a1a', '#e8a838', '#8a3418', '#c86424']),
  };
}

function proj(st, X, d) {
  return [st.cx + (X * st.F) / d, st.vy + st.F / d];
}
function quadP(g, st, X0, X1, d0, d1) {
  const a = proj(st, X0, d1), b = proj(st, X1, d1), c = proj(st, X1, d0), e = proj(st, X0, d0);
  g.beginPath();
  g.moveTo(a[0], a[1]);
  g.lineTo(b[0], b[1]);
  g.lineTo(c[0], c[1]);
  g.lineTo(e[0], e[1]);
  g.closePath();
}

function drawDamask(g, x, y, r, q) {
  g.fillStyle = css('#c8a860', 0.1);
  g.beginPath();
  // central lily
  g.moveTo(x, y - r);
  g.bezierCurveTo(x + r * 0.35, y - r * 0.5, x + r * 0.2, y - r * 0.1, x, y + r * 0.1);
  g.bezierCurveTo(x - r * 0.2, y - r * 0.1, x - r * 0.35, y - r * 0.5, x, y - r);
  // side scrolls
  for (const sd of [-1, 1]) {
    g.moveTo(x, y + r * 0.1);
    g.bezierCurveTo(x + sd * r * 0.9, y - r * 0.2, x + sd * r * 1.0, y + r * 0.6, x + sd * r * 0.45, y + r * 0.55);
    g.bezierCurveTo(x + sd * r * 0.75, y + r * 0.35, x + sd * r * 0.55, y + r * 0.05, x, y + r * 0.25);
  }
  g.moveTo(x - r * 0.12, y + r * 0.2);
  g.lineTo(x + r * 0.12, y + r * 0.2);
  g.lineTo(x + r * 0.05, y + r * 1.0);
  g.lineTo(x - r * 0.05, y + r * 1.0);
  g.fill();
  if (q > 0) {
    g.fillStyle = css('#e8c880', 0.07);
    for (const sd of [-1, 1]) {
      g.beginPath();
      g.arc(x + sd * r * 0.62, y + r * 0.95, r * 0.12, 0, Math.PI * 2);
      g.fill();
    }
  }
}

function drawParquet(g, env, st) {
  const { W, H, s, rng } = env;
  const { floorY, vy, F } = st;
  g.save();
  g.beginPath();
  g.rect(0, floorY, W, H - floorY);
  g.clip();
  g.fillStyle = css('#4a2c18');
  g.fillRect(0, floorY, W, H - floorY);
  const dNear = F / (H - vy);
  const cw = 0.12, p = 0.05, o = cw * 0.55;
  const cols = Math.ceil((W / 2 / F + 0.3) / cw);
  const oak = ['#8a5a32', '#7a4c2a', '#9a6a3c', '#6e4426', '#a0703e', '#83552f', '#94603a'];
  g.lineWidth = Math.max(0.5, 0.9 * s);
  g.strokeStyle = css('#1a0c04', 0.55);
  for (let j = -cols; j < cols; j++) {
    const odd = ((j % 2) + 2) % 2;
    const sa = odd ? o : 0, sb = odd ? 0 : o;
    const xa = j * cw, xb = xa + cw;
    for (let z = 1 + p; z > dNear - p - o; z -= p) {
      const a = proj(st, xa, z + sa), b = proj(st, xb, z + sb), c = proj(st, xb, z + sb - p), d = proj(st, xa, z + sa - p);
      if (Math.max(a[1], b[1], c[1], d[1]) < floorY) continue;
      const base = oak[(rng() * oak.length) | 0];
      g.fillStyle = css(mix(base, '#000000', rng() * 0.12));
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
      g.lineTo(c[0], c[1]);
      g.lineTo(d[0], d[1]);
      g.closePath();
      g.fill();
      g.stroke();
    }
  }
  // varnish: window reflection, warm pools, dark distance
  glowEllipse(g, st.win.cx, floorY + 40 * s, st.win.w * 0.6, 120 * s, '#8a90c8', 0.18);
  glowEllipse(g, st.fire.x, floorY + 50 * s, 380 * s, 120 * s, '#ff8030', 0.3);
  g.fillStyle = linear(g, 0, floorY, 0, H, [[0, '#000000', 0.5], [0.25, '#000000', 0.2], [1, '#000000', 0.55]]);
  g.fillRect(0, floorY, W, H - floorY);
  g.restore();
  // shadow line where floor meets skirting
  g.fillStyle = linear(g, 0, floorY, 0, floorY + 12 * s, [[0, '#000000', 0.5], [1, '#000000', 0]]);
  g.fillRect(0, floorY, W, 12 * s);
}

function drawRug(g, env, st) {
  const { s, rng } = env;
  const X0 = -1.75, X1 = 1.75, d0 = 0.6, d1 = 0.88;
  // fringe
  g.strokeStyle = css('#e8dcc0', 0.8);
  g.lineWidth = Math.max(0.6, 1.1 * s);
  for (let i = 0; i <= 80; i++) {
    const X = X0 + (X1 - X0) * (i / 80);
    for (const [da, db] of [[d0, d0 - 0.02], [d1, d1 + 0.012]]) {
      const a = proj(st, X, da), b = proj(st, X + 0.004, db);
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
      g.stroke();
    }
  }
  g.fillStyle = css('#000000', 0.35);
  quadP(g, st, X0 - 0.03, X1 + 0.03, d0 - 0.008, d1);
  g.fill();
  const band = (inset, col) => {
    g.fillStyle = css(col);
    quadP(g, st, X0 + inset, X1 - inset, d0 + inset * 0.16, d1 - inset * 0.16);
    g.fill();
  };
  band(0, '#1e2448');
  band(0.05, '#c8a050');
  band(0.065, '#7a1a1e');
  band(0.24, '#c8a050');
  band(0.255, '#1e2448');
  band(0.28, '#8a1e22');
  // border motifs: little gold/ivory diamonds along the wide red band
  const mid = 0.15;
  const dm = (X, d, r, col) => {
    const a = proj(st, X, d - r * 0.3), b = proj(st, X + r, d), c = proj(st, X, d + r * 0.3), e = proj(st, X - r, d);
    g.fillStyle = css(col);
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.lineTo(c[0], c[1]);
    g.lineTo(e[0], e[1]);
    g.closePath();
    g.fill();
  };
  for (let X = X0 + 0.25; X < X1 - 0.2; X += 0.18) {
    dm(X, d0 + mid * 0.16, 0.06, '#e8d8b0');
    dm(X, d1 - mid * 0.16, 0.06, '#e8d8b0');
    dm(X, d0 + mid * 0.16, 0.025, '#1e2448');
    dm(X, d1 - mid * 0.16, 0.025, '#1e2448');
  }
  // field pattern: a lattice of small rosettes
  const fx0 = X0 + 0.36, fx1 = X1 - 0.36, fd0 = d0 + 0.06, fd1 = d1 - 0.06;
  for (let i = 0; i <= 16; i++) {
    for (let k = 0; k <= 4; k++) {
      const X = fx0 + ((fx1 - fx0) * i) / 16, d = fd0 + ((fd1 - fd0) * k) / 4;
      if ((i + k) % 2) continue;
      dm(X, d, 0.05, '#5a1216');
      dm(X, d, 0.03, (i + k) % 4 ? '#c8a050' : '#2a3a6a');
    }
  }
  // corner spandrels
  for (const [cx2, cd, sx, sd] of [[fx0, fd0, 1, 1], [fx1, fd0, -1, 1], [fx0, fd1, 1, -1], [fx1, fd1, -1, -1]]) {
    for (const [r, rd, col] of [[0.5, 0.06, '#1e2448'], [0.42, 0.05, '#c8a050'], [0.36, 0.043, '#2a3a6a']]) {
      g.fillStyle = css(col);
      g.beginPath();
      const o = proj(st, cx2, cd);
      g.moveTo(o[0], o[1]);
      for (let k = 0; k <= 12; k++) {
        const a = (k / 12) * Math.PI / 2;
        const p = proj(st, cx2 + sx * Math.cos(a) * r, cd + sd * Math.sin(a) * rd);
        g.lineTo(p[0], p[1]);
      }
      g.closePath();
      g.fill();
    }
  }
  void rng;
  // central medallion
  const cX = 0, cD = (d0 + d1) / 2;
  for (const [rx, rd, col] of [[0.95, 0.105, '#1e2448'], [0.86, 0.093, '#c8a050'], [0.8, 0.086, '#e8d8b0'], [0.6, 0.064, '#7a1a1e'], [0.32, 0.034, '#1e2448'], [0.14, 0.015, '#c8a050']]) {
    g.fillStyle = css(col);
    g.beginPath();
    for (let k = 0; k <= 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      const lobe = 1 + 0.12 * Math.cos(a * 8);
      const p = proj(st, cX + Math.cos(a) * rx * lobe, cD + Math.sin(a) * rd * lobe);
      if (k === 0) g.moveTo(p[0], p[1]);
      else g.lineTo(p[0], p[1]);
    }
    g.closePath();
    g.fill();
  }
  // pile sheen + edge shading
  const n = proj(st, 0, d0), f = proj(st, 0, d1);
  g.fillStyle = linear(g, 0, f[1], 0, n[1], [[0, '#000000', 0.35], [0.5, '#000000', 0.05], [1, '#000000', 0.3]]);
  quadP(g, st, X0, X1, d0, d1);
  g.fill();
  void s;
}

function drawWindow(g, env, st) {
  const { s } = env;
  const { win, winF: f } = st;
  // architrave
  g.fillStyle = css('#000000', 0.35);
  g.fillRect(win.x - f * 2 + 6 * s, win.y - f * 2 + 8 * s, win.w + f * 4, win.h + f * 4);
  g.fillStyle = linear(g, win.x - f * 2, 0, win.x + win.w + f * 2, 0, [[0, '#a8987a'], [0.5, '#e8dcc0'], [1, '#8a7a5e']]);
  g.fillRect(win.x - f * 2, win.y - f * 2, win.w + f * 4, win.h + f * 4);
  g.fillStyle = css('#3a3024');
  g.fillRect(win.x - f, win.y - f, win.w + f * 2, win.h + f * 2);
  g.clearRect(win.x, win.y, win.w, win.h);
  // faint reflection on the glass
  g.fillStyle = css('#ffd8a0', 0.06);
  g.fillRect(win.x, win.y, win.w, win.h);
  g.save();
  g.beginPath();
  g.rect(win.x, win.y, win.w, win.h);
  g.clip();
  g.fillStyle = css('#ffffff', 0.06);
  for (const t of [0.15, 0.55]) {
    g.beginPath();
    g.moveTo(win.x + win.w * t, win.y);
    g.lineTo(win.x + win.w * (t + 0.14), win.y);
    g.lineTo(win.x + win.w * (t - 0.12), win.y + win.h);
    g.lineTo(win.x + win.w * (t - 0.26), win.y + win.h);
    g.fill();
  }
  g.restore();
  // sash glazing bars (2 x 3 panes per sash)
  const bar = (x, y, w, h) => {
    g.fillStyle = css('#e0d4b8');
    g.fillRect(x, y, w, h);
    g.fillStyle = css('#000000', 0.25);
    if (w > h) g.fillRect(x, y + h - 1.5 * s, w, 1.5 * s);
    else g.fillRect(x + w - 1.5 * s, y, 1.5 * s, h);
  };
  const midY = win.y + win.h * 0.5;
  bar(win.x, midY - 6 * s, win.w, 12 * s);
  for (const t of [1 / 3, 2 / 3]) bar(win.x + win.w * t - 2.5 * s, win.y, 5 * s, win.h);
  for (const t of [0.25, 0.75]) bar(win.x, win.y + win.h * t - 2.5 * s, win.w, 5 * s);
  g.strokeStyle = css('#e8dcc0');
  g.lineWidth = 4 * s;
  g.strokeRect(win.x + 2 * s, win.y + 2 * s, win.w - 4 * s, win.h - 4 * s);
  // deep sill with a few objects
  const sy = win.y + win.h + f;
  g.fillStyle = linear(g, 0, sy - 6 * s, 0, sy + 16 * s, [[0, '#f0e6cc'], [0.4, '#c8b894'], [1, '#5a4a34']]);
  g.fillRect(win.x - f * 2.6, sy - 6 * s, win.w + f * 5.2, 20 * s);
  g.fillStyle = css('#000000', 0.3);
  g.fillRect(win.x - f * 2.2, sy + 14 * s, win.w + f * 4.4, 8 * s);
  // succulent pot + small stack of books + candle jar on the sill
  const px = win.x + win.w * 0.2, py = sy - 6 * s;
  g.fillStyle = linear(g, px - 14 * s, 0, px + 14 * s, 0, [[0, '#c86a3a'], [0.4, '#e8905a'], [1, '#7a3a1a']]);
  g.beginPath();
  g.moveTo(px - 14 * s, py - 22 * s);
  g.lineTo(px + 14 * s, py - 22 * s);
  g.lineTo(px + 10 * s, py);
  g.lineTo(px - 10 * s, py);
  g.fill();
  drawFoliage(g, px, py - 30 * s, 16 * s, 11 * s, env.rng, { dark: '#1e3a2a', mid: '#3a6a4a', light: '#7aa87a' }, { leaf: 4 * s, max: 60 });
  const bx = win.x + win.w * 0.72;
  for (let i = 0; i < 3; i++) {
    g.fillStyle = css(['#6a1a1a', '#1e3a5a', '#c8a060'][i]);
    g.fillRect(bx - (30 - i * 3) * s, py - (i + 1) * 9 * s, (60 - i * 8) * s, 9 * s);
    g.fillStyle = css('#f0e6cc', 0.8);
    g.fillRect(bx + (28 - i * 4) * s, py - (i + 1) * 9 * s + 1.5 * s, 2 * s, 6 * s);
  }
}

function drawBookcase(g, c, env, st) {
  const { s, rng } = env;
  const top = st.ceil + 40 * s, bot = st.floorY + 16 * s;
  const { x0, x1 } = c;
  // carcass
  g.fillStyle = css('#000000', 0.4);
  g.fillRect(x0 - 6 * s, top, x1 - x0 + 18 * s, bot - top + 6 * s);
  g.fillStyle = linear(g, x0, 0, x1, 0, [[0, WALNUT], [0.5, '#5a341c'], [1, WALNUT]]);
  g.fillRect(x0 - 10 * s, top - 10 * s, x1 - x0 + 20 * s, bot - top + 10 * s);
  // crown
  g.fillStyle = linear(g, 0, top - 30 * s, 0, top, [[0, '#7a4a28'], [0.5, '#5a341c'], [1, WALNUT_D]]);
  g.fillRect(x0 - 18 * s, top - 28 * s, x1 - x0 + 36 * s, 22 * s);
  g.fillStyle = css('#a8784a', 0.6);
  g.fillRect(x0 - 18 * s, top - 28 * s, x1 - x0 + 36 * s, 2 * s);
  const bay = (x1 - x0) / c.n;
  const plinth = bot - 46 * s;
  const rows = Math.max(3, Math.round((plinth - top) / (104 * s)));
  const rh = (plinth - top) / rows;
  for (let b = 0; b < c.n; b++) {
    const bx0 = x0 + b * bay + 8 * s, bx1 = x0 + (b + 1) * bay - 8 * s;
    // back of the cabinet: dark, lit from above by each shelf gap
    g.fillStyle = css('#1a0e06');
    g.fillRect(bx0, top + 6 * s, bx1 - bx0, plinth - top - 6 * s);
    for (let r = 0; r < rows; r++) {
      const sy = top + (r + 1) * rh;
      g.fillStyle = linear(g, 0, sy - rh, 0, sy, [[0, '#000000', 0.5], [1, '#2a160a', 0.2]]);
      g.fillRect(bx0, sy - rh + 8 * s, bx1 - bx0, rh - 8 * s);
      fillShelf(g, bx0 + 4 * s, bx1 - 4 * s, sy, rh - 18 * s, s, rng);
      // shelf board
      g.fillStyle = linear(g, 0, sy, 0, sy + 9 * s, [[0, '#8a5a32'], [0.3, '#5a341c'], [1, WALNUT_D]]);
      g.fillRect(bx0 - 2 * s, sy, bx1 - bx0 + 4 * s, 9 * s);
      g.fillStyle = css('#000000', 0.3);
      g.fillRect(bx0, sy + 9 * s, bx1 - bx0, 6 * s);
    }
    // uprights
    g.fillStyle = linear(g, bx0 - 10 * s, 0, bx0, 0, [[0, '#6a4024'], [1, WALNUT_D]]);
    g.fillRect(bx0 - 9 * s, top - 6 * s, 9 * s, plinth - top + 12 * s);
  }
  g.fillStyle = linear(g, x1 - 2 * s, 0, x1 + 10 * s, 0, [[0, WALNUT_D], [1, '#6a4024']]);
  g.fillRect(x1 - 1 * s, top - 6 * s, 10 * s, plinth - top + 12 * s);
  // plinth with cupboard doors
  g.fillStyle = linear(g, 0, plinth, 0, bot, [[0, '#5a341c'], [1, WALNUT_D]]);
  g.fillRect(x0 - 10 * s, plinth + 6 * s, x1 - x0 + 20 * s, bot - plinth - 6 * s);
  for (let b = 0; b < c.n; b++) {
    const bx = x0 + b * bay + 10 * s;
    g.strokeStyle = css('#120804', 0.8);
    g.lineWidth = 2 * s;
    g.strokeRect(bx, plinth + 12 * s, bay - 20 * s, bot - plinth - 22 * s);
    g.fillStyle = css(BRASS[2]);
    g.beginPath();
    g.arc(bx + (bay - 20 * s) / 2, plinth + 25 * s, 3 * s, 0, Math.PI * 2);
    g.fill();
  }
  // lamplight falloff
  g.fillStyle = linear(g, 0, top, 0, bot, [[0, '#000000', 0.25], [0.5, '#000000', 0], [1, '#000000', 0.3]]);
  g.fillRect(x0 - 18 * s, top - 28 * s, x1 - x0 + 36 * s, bot - top + 28 * s);
}

const BOOK_COLS = ['#6a1a1a', '#1e3a2a', '#1e2a4a', '#8a5a1a', '#3a2418', '#c8b48a', '#5a1a3a', '#2a4a4a', '#9a2a1a', '#4a3a1a', '#d8c8a0', '#203048', '#7a6a2a'];

/** Fill one shelf between x0 and x1 standing on y with books and knick-knacks. */
function fillShelf(g, x0, x1, y, maxH, s, rng) {
  let x = x0;
  while (x < x1 - 8 * s) {
    const roll = rng();
    if (roll < 0.07 && x1 - x > 50 * s) {
      // horizontal stack
      const w = rng.range(38, 50) * s;
      let yy = y;
      for (let k = 0, n = rng.int(2, 4); k < n; k++) {
        const bh = rng.range(7, 11) * s, bw = w - rng.range(0, 8) * s;
        const c = rng.pick(BOOK_COLS);
        g.fillStyle = css(c);
        g.fillRect(x + (w - bw) / 2, yy - bh, bw, bh);
        g.fillStyle = css('#f0e4c4', 0.85);
        g.fillRect(x + (w - bw) / 2 + bw - 3 * s, yy - bh + 1 * s, 2 * s, bh - 2 * s);
        g.fillStyle = css(lighten(c, 0.3), 0.5);
        g.fillRect(x + (w - bw) / 2, yy - bh, bw, 1.2 * s);
        yy -= bh;
      }
      // something on top of the stack
      if (rng() < 0.6) drawTrinket(g, x + w / 2, yy, Math.min(maxH - (y - yy), 36 * s), s, rng);
      x += w + 3 * s;
    } else if (roll < 0.13 && x1 - x > 34 * s) {
      drawTrinket(g, x + 16 * s, y, Math.min(maxH, 50 * s), s, rng);
      x += 34 * s;
    } else {
      // a run of upright books, the last one maybe leaning
      const n = rng.int(3, 9);
      const hBase = rng.range(0.62, 0.92) * maxH;
      for (let k = 0; k < n && x < x1 - 8 * s; k++) {
        const bw = Math.min(rng.range(8, 19) * s, x1 - x);
        const bh = Math.min(maxH, hBase * rng.range(0.85, 1.08));
        const lean = k === n - 1 && rng() < 0.25 && x1 - x > 30 * s;
        drawBook(g, x, y, bw, bh, rng.pick(BOOK_COLS), s, rng, lean ? 0.22 : 0);
        x += lean ? bw + bh * 0.22 : bw;
      }
      x += rng.range(0, 6) * s;
    }
  }
}

function drawBook(g, x, y, w, h, c, s, rng, lean) {
  g.save();
  g.translate(x, y);
  if (lean) {
    g.translate(h * lean, 0);
    g.rotate(lean);
    g.translate(-w, 0);
  }
  g.fillStyle = linear(g, 0, 0, w, 0, [[0, darken(c, 0.35)], [0.3, lighten(c, 0.12)], [0.7, c], [1, darken(c, 0.45)]]);
  g.fillRect(0, -h, w, h);
  // head/tail bands + gilt title
  const gold = rng() < 0.7;
  g.fillStyle = css(gold ? '#d8b060' : lighten(c, 0.5), 0.85);
  const kind = rng.int(0, 2);
  if (kind === 0) {
    g.fillRect(0, -h + h * 0.1, w, 1.4 * s);
    g.fillRect(0, -h + h * 0.14, w, 0.8 * s);
    g.fillRect(0, -h * 0.12, w, 1.4 * s);
    g.fillRect(w * 0.3, -h * 0.65, w * 0.4, h * 0.3);
  } else if (kind === 1) {
    g.fillStyle = css(rng.pick(['#1a1a1a', '#6a1a1a', '#e8dcc0']), 0.8);
    g.fillRect(0, -h * 0.78, w, h * 0.16);
    g.fillStyle = css('#d8b060', 0.8);
    g.fillRect(w * 0.25, -h * 0.72, w * 0.5, 1.2 * s);
  } else {
    for (let k = 1; k < 5; k++) g.fillRect(0, -h + (h * k) / 5.3, w, 0.9 * s);
  }
  g.fillStyle = css('#000000', 0.35);
  g.fillRect(w - 0.8 * s, -h, 0.8 * s, h);
  g.restore();
}

function drawTrinket(g, x, y, maxH, s, rng) {
  const k = rng.int(0, 4);
  if (k === 0) {
    // small globe
    const r = Math.min(maxH * 0.32, 15 * s);
    g.fillStyle = css(BRASS[3]);
    g.fillRect(x - 6 * s, y - 4 * s, 12 * s, 4 * s);
    g.fillRect(x - 1 * s, y - r * 0.9, 2 * s, r);
    g.fillStyle = radial(g, x - r * 0.3, y - r * 2 - r * 0.3, 0, r * 1.2, [[0, '#d8e0b8'], [0.5, '#6a8a8a'], [1, '#2a3a40']]);
    g.beginPath();
    g.arc(x, y - r * 1.9, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = css(BRASS[2]);
    g.lineWidth = 1.5 * s;
    g.beginPath();
    g.arc(x, y - r * 1.9, r * 1.15, -2.2, 0.9);
    g.stroke();
  } else if (k === 1) {
    // vase
    const h = Math.min(maxH, 40 * s), c = rng.pick(['#2a5a7a', '#e8e0d0', '#8a2a1a', '#3a6a4a']);
    g.fillStyle = linear(g, x - 10 * s, 0, x + 10 * s, 0, [[0, darken(c, 0.4)], [0.35, lighten(c, 0.3)], [1, darken(c, 0.5)]]);
    g.beginPath();
    g.moveTo(x - 4 * s, y - h);
    g.quadraticCurveTo(x - 4 * s, y - h * 0.7, x - 11 * s, y - h * 0.4);
    g.quadraticCurveTo(x - 12 * s, y, x - 6 * s, y);
    g.lineTo(x + 6 * s, y);
    g.quadraticCurveTo(x + 12 * s, y, x + 11 * s, y - h * 0.4);
    g.quadraticCurveTo(x + 4 * s, y - h * 0.7, x + 4 * s, y - h);
    g.fill();
  } else if (k === 2) {
    // framed photo
    const h = Math.min(maxH, 34 * s), w = h * 0.78;
    g.fillStyle = css(rng.pick([BRASS[2], '#1a1a1a', '#e8e0d0']));
    g.fillRect(x - w / 2, y - h, w, h);
    g.fillStyle = linear(g, 0, y - h, 0, y, [[0, '#d9c39a'], [1, '#6a4a2a']]);
    g.fillRect(x - w / 2 + 3 * s, y - h + 3 * s, w - 6 * s, h - 6 * s);
    g.fillStyle = css('#3a2412', 0.8);
    g.beginPath();
    g.arc(x, y - h * 0.62, h * 0.13, 0, Math.PI * 2);
    g.fill();
    g.fillRect(x - h * 0.17, y - h * 0.48, h * 0.34, h * 0.4);
  } else if (k === 3) {
    // brass candlestick (unlit)
    const h = Math.min(maxH, 44 * s);
    g.fillStyle = linear(g, x - 5 * s, 0, x + 5 * s, 0, [[0, BRASS[1]], [1, BRASS[3]]]);
    g.fillRect(x - 7 * s, y - 3 * s, 14 * s, 3 * s);
    g.fillRect(x - 2 * s, y - h * 0.6, 4 * s, h * 0.6);
    g.fillStyle = css('#efe6d0');
    g.fillRect(x - 3 * s, y - h, 6 * s, h * 0.4);
  } else {
    // small trailing plant
    g.fillStyle = css('#c86a3a');
    g.fillRect(x - 9 * s, y - 16 * s, 18 * s, 16 * s);
    for (let v = 0; v < 4; v++) {
      const len = rng.range(10, 40) * s;
      for (let d = 0; d < len; d += 5 * s) {
        g.fillStyle = css(rng() < 0.5 ? '#3a7a3a' : '#5aa04a');
        g.beginPath();
        g.ellipse(x - 9 * s + v * 6 * s + Math.sin(d / (8 * s)) * 3 * s, y - 14 * s + d, 3.5 * s, 2.4 * s, rng(), 0, Math.PI * 2);
        g.fill();
      }
    }
    drawFoliage(g, x, y - 20 * s, 13 * s, 8 * s, rng, { dark: '#1e4a22', mid: '#3a7a35', light: '#7ab04a' }, { leaf: 3.5 * s, max: 40 });
  }
}

function drawGiltFrame(g, x, y, w, h, m, s) {
  g.fillStyle = css('#000000', 0.45);
  g.fillRect(x + 8 * s, y + 10 * s, w, h);
  g.fillStyle = linear(g, x, y, x + w, y + h, GILT);
  g.fillRect(x, y, w, h);
  g.strokeStyle = css('#5a3a0a', 0.8);
  g.lineWidth = 1.5 * s;
  g.strokeRect(x + m * 0.35, y + m * 0.35, w - m * 0.7, h - m * 0.7);
  g.strokeStyle = css('#fff0b0', 0.5);
  g.strokeRect(x + 1.5 * s, y + 1.5 * s, w - 3 * s, h - 3 * s);
  // carved beading along the outer moulding
  g.fillStyle = css('#fff0b0', 0.35);
  const step = Math.max(5 * s, m * 0.5);
  for (let k = x + step; k < x + w - step * 0.5; k += step) {
    g.fillRect(k, y + m * 0.12, 1.4 * s, m * 0.18);
    g.fillRect(k, y + h - m * 0.3, 1.4 * s, m * 0.18);
  }
  // corner cartouches
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
    const ix = cx + (cx === x ? 1 : -1) * m * 0.5, iy = cy + (cy === y ? 1 : -1) * m * 0.5;
    g.fillStyle = radial(g, ix - m * 0.1, iy - m * 0.1, 0, m * 0.5, [[0, '#fff4c0'], [0.6, '#c8962a'], [1, '#6a4a10']]);
    g.beginPath();
    g.moveTo(ix, iy - m * 0.55);
    g.lineTo(ix + m * 0.55, iy);
    g.lineTo(ix, iy + m * 0.55);
    g.lineTo(ix - m * 0.55, iy);
    g.fill();
  }
  // inner liner: dark groove then a pale gold lip
  g.fillStyle = css('#3a2408');
  g.fillRect(x + m - 4 * s, y + m - 4 * s, w - 2 * m + 8 * s, h - 2 * m + 8 * s);
  g.strokeStyle = css('#e8c870', 0.8);
  g.lineWidth = 1.5 * s;
  g.strokeRect(x + m - 1.5 * s, y + m - 1.5 * s, w - 2 * m + 3 * s, h - 2 * m + 3 * s);
}

function drawPainting(g, x, y, w, h, kind, s, rng) {
  const m = Math.max(10 * s, w * 0.065);
  drawGiltFrame(g, x, y, w, h, m, s);
  const px = x + m, py = y + m, pw = w - 2 * m, ph = h - 2 * m;
  g.save();
  g.beginPath();
  g.rect(px, py, pw, ph);
  g.clip();
  if (kind === 'sea') {
    // moonlit sea with a sailing ship (muted, sits behind the opponent)
    g.fillStyle = linear(g, 0, py, 0, py + ph, [[0, '#1a2630'], [0.5, '#4a5a5a'], [0.55, '#2a3a3a'], [1, '#121a1a']]);
    g.fillRect(px, py, pw, ph);
    glow(g, px + pw * 0.7, py + ph * 0.28, ph * 0.5, '#e8e0b0', 0.35);
    g.fillStyle = css('#efe6c0', 0.9);
    g.beginPath();
    g.arc(px + pw * 0.7, py + ph * 0.28, ph * 0.07, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = css('#d8d0a8', 0.35);
    g.lineWidth = 1.2 * s;
    for (let i = 0; i < 9; i++) {
      const yy = py + ph * (0.58 + i * 0.045);
      g.beginPath();
      g.moveTo(px + pw * 0.7 - (10 + i * 5) * s, yy);
      g.lineTo(px + pw * 0.7 + (10 + i * 5) * s * rng.range(0.6, 1), yy);
      g.stroke();
    }
    const sx = px + pw * 0.3, sy = py + ph * 0.58;
    g.fillStyle = css('#0e1212');
    g.beginPath();
    g.moveTo(sx - pw * 0.12, sy);
    g.lineTo(sx + pw * 0.12, sy);
    g.lineTo(sx + pw * 0.09, sy + ph * 0.06);
    g.lineTo(sx - pw * 0.1, sy + ph * 0.06);
    g.fill();
    g.fillStyle = css('#c8c0a0', 0.75);
    for (const [ox, hh] of [[-0.06, 0.32], [0.02, 0.4], [0.09, 0.28]]) {
      g.beginPath();
      g.moveTo(sx + pw * ox, sy - ph * 0.02);
      g.lineTo(sx + pw * ox, sy - ph * hh);
      g.quadraticCurveTo(sx + pw * (ox + 0.05), sy - ph * hh * 0.5, sx + pw * (ox + 0.04), sy - ph * 0.02);
      g.fill();
    }
  } else {
    // sunset landscape: layered hills, river, poplars
    g.fillStyle = linear(g, 0, py, 0, py + ph, [[0, '#4a5a7a'], [0.35, '#e8a870'], [0.55, '#f0c888'], [1, '#3a4a2a']]);
    g.fillRect(px, py, pw, ph);
    glow(g, px + pw * 0.35, py + ph * 0.5, ph * 0.5, '#fff0c0', 0.5);
    const hills = [['#7a7a8a', 0.5], ['#5a6a4a', 0.6], ['#3a4a2a', 0.72], ['#2a321a', 0.86]];
    for (const [c, yy] of hills) {
      g.fillStyle = css(c);
      g.beginPath();
      g.moveTo(px, py + ph);
      for (let k = 0; k <= 20; k++) g.lineTo(px + (pw * k) / 20, py + ph * yy - Math.sin(k * 0.7 + yy * 9) * ph * 0.05 - rng() * ph * 0.02);
      g.lineTo(px + pw, py + ph);
      g.fill();
    }
    g.fillStyle = css('#f0d8a0', 0.7);
    g.beginPath();
    g.moveTo(px + pw * 0.4, py + ph * 0.7);
    g.quadraticCurveTo(px + pw * 0.55, py + ph * 0.85, px + pw * 0.45, py + ph);
    g.lineTo(px + pw * 0.62, py + ph);
    g.quadraticCurveTo(px + pw * 0.62, py + ph * 0.82, px + pw * 0.43, py + ph * 0.7);
    g.fill();
    g.fillStyle = css('#1a2010');
    for (const t of [0.75, 0.8, 0.84]) {
      g.beginPath();
      g.ellipse(px + pw * t, py + ph * 0.66, pw * 0.018, ph * 0.16, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  // craquelure / varnish sheen
  g.fillStyle = linear(g, px, py, px + pw, py + ph, [[0, '#fff0c0', 0.12], [0.5, '#fff0c0', 0], [1, '#000000', 0.25]]);
  g.fillRect(px, py, pw, ph);
  g.restore();
}

function drawFireplace(g, env, st) {
  const { s, rng } = env;
  const f = st.fire;
  const x0 = f.x - f.w / 2, x1 = f.x + f.w / 2;
  const top = f.shelf + 22 * s;
  // painting above the mantel
  const pw = f.w * 0.78, ph = 170 * s;
  drawPainting(g, f.x - pw / 2, f.shelf - ph - 44 * s, pw, ph, 'land', s, rng);
  // marble surround with veins
  g.fillStyle = css('#000000', 0.35);
  g.fillRect(x0 + 8 * s, top, f.w, f.y - top + 6 * s);
  g.fillStyle = linear(g, x0, 0, x1, 0, [[0, '#b8b0a4'], [0.3, '#ece6da'], [0.7, '#ddd6c8'], [1, '#a8a094']]);
  g.fillRect(x0, top, f.w, f.y - top);
  g.save();
  g.beginPath();
  g.rect(x0, top, f.w, f.y - top);
  g.clip();
  for (let i = 0; i < 10; i++) {
    let x = x0 + rng() * f.w, y = top + rng() * (f.y - top);
    g.strokeStyle = css('#8a8276', rng.range(0.12, 0.28));
    g.lineWidth = rng.range(0.6, 1.6) * s;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      const nx = x + rng.range(10, 40) * s, ny = y + rng.range(-10, 24) * s;
      g.quadraticCurveTo(x + rng.range(-10, 30) * s, y + rng.range(-8, 16) * s, nx, ny);
      x = nx;
      y = ny;
    }
    g.stroke();
  }
  g.restore();
  // pilasters
  for (const px of [x0, x1 - 36 * s]) {
    g.fillStyle = linear(g, px, 0, px + 36 * s, 0, [[0, '#a8a094'], [0.5, '#f4eee4'], [1, '#9a9286']]);
    g.fillRect(px, top + 18 * s, 36 * s, f.y - top - 18 * s);
    g.fillStyle = css('#000000', 0.12);
    for (const k of [0.3, 0.5, 0.7]) g.fillRect(px + 36 * s * k - 1 * s, top + 34 * s, 2 * s, f.y - top - 60 * s);
  }
  // black cast-iron insert with arched opening
  const { ox, oy, ow } = fireOpening(st, s);
  g.fillStyle = linear(g, 0, oy - 30 * s, 0, f.y, [[0, '#2a2a2c'], [1, '#0e0e10']]);
  g.fillRect(ox - 22 * s, oy - 34 * s, ow + 44 * s, f.y - oy + 34 * s);
  g.strokeStyle = css('#6a6a6e', 0.6);
  g.lineWidth = 1.5 * s;
  g.strokeRect(ox - 16 * s, oy - 28 * s, ow + 32 * s, f.y - oy + 28 * s);
  // decorative tiles either side of the insert
  for (const tx of [ox - 20 * s, ox + ow + 6 * s]) {
    for (let ty = oy - 26 * s; ty < f.y - 14 * s; ty += 14 * s) {
      g.fillStyle = css(((ty / (14 * s)) | 0) % 2 ? '#2a5a5a' : '#6a2a2a');
      g.fillRect(tx, ty, 14 * s, 13 * s);
      g.fillStyle = css('#e8d8b0', 0.5);
      g.beginPath();
      g.arc(tx + 7 * s, ty + 6.5 * s, 2.5 * s, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.save();
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000';
  fireArch(g, ox, oy, ow, f.y);
  g.fill();
  g.restore();
  // inner glow rim
  g.strokeStyle = css('#ff8a3a', 0.35);
  g.lineWidth = 2 * s;
  fireArch(g, ox, oy, ow, f.y);
  g.stroke();
  // grate + logs
  for (const [dx, a, dy] of [[-22, 0.12, 0], [22, -0.1, 0], [0, 0, -12]]) {
    g.save();
    g.translate(f.x + dx * s, f.y - 20 * s + dy * s);
    g.rotate(a);
    g.fillStyle = linear(g, 0, -9 * s, 0, 9 * s, [[0, '#6a4024'], [0.5, '#3a2010'], [1, '#1a0a04']]);
    roundRect(g, -48 * s, -9 * s, 96 * s, 18 * s, 9 * s);
    g.fill();
    g.strokeStyle = css('#ff7a2a', 0.5);
    g.lineWidth = 1.2 * s;
    g.beginPath();
    g.moveTo(-40 * s, 6 * s);
    g.lineTo(30 * s, 7 * s);
    g.stroke();
    g.fillStyle = css('#c8783a');
    g.beginPath();
    g.ellipse(48 * s, 0, 4 * s, 9 * s, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  g.fillStyle = css('#ff6a1a', 0.75);
  g.fillRect(ox + 10 * s, f.y - 9 * s, ow - 20 * s, 5 * s);
  g.fillStyle = css('#141414');
  for (let k = 0; k < 7; k++) g.fillRect(ox + 8 * s + k * (ow - 16 * s) / 6 - 1.5 * s, f.y - 14 * s, 3 * s, 14 * s);
  g.fillRect(ox + 4 * s, f.y - 6 * s, ow - 8 * s, 4 * s);
  // mantel shelf
  g.fillStyle = linear(g, 0, f.shelf, 0, f.shelf + 24 * s, [[0, '#f4eee4'], [0.4, '#d8d0c4'], [1, '#8a8278']]);
  g.fillRect(x0 - 26 * s, f.shelf, f.w + 52 * s, 24 * s);
  g.fillStyle = css('#000000', 0.3);
  g.fillRect(x0 - 14 * s, f.shelf + 24 * s, f.w + 28 * s, 9 * s);
  // hearth + brass fender
  g.fillStyle = linear(g, 0, f.y, 0, f.y + 26 * s, [[0, '#8a8278'], [1, '#4a4440']]);
  g.beginPath();
  g.moveTo(x0 - 30 * s, f.y);
  g.lineTo(x1 + 30 * s, f.y);
  g.lineTo(x1 + 46 * s, f.y + 26 * s);
  g.lineTo(x0 - 46 * s, f.y + 26 * s);
  g.fill();
  g.fillStyle = linear(g, 0, f.y + 4 * s, 0, f.y + 16 * s, BRASS.map((c, i) => [i / 3, c]));
  g.fillRect(ox - 34 * s, f.y + 4 * s, ow + 68 * s, 9 * s);
  // fire irons
  const ix = x1 + 18 * s;
  g.strokeStyle = css('#1a1a1a');
  g.lineWidth = 3 * s;
  for (const dx of [-6, 0, 6]) {
    g.beginPath();
    g.moveTo(ix, f.y + 10 * s);
    g.lineTo(ix + dx * s, f.y - 110 * s);
    g.stroke();
  }
  g.fillStyle = css(BRASS[2]);
  g.beginPath();
  g.arc(ix, f.y - 116 * s, 6 * s, 0, Math.PI * 2);
  g.fill();
  g.fillRect(ix - 10 * s, f.y + 8 * s, 20 * s, 5 * s);
  // mantel items
  const sh = f.shelf;
  // carriage clock
  g.fillStyle = linear(g, f.x - 22 * s, 0, f.x + 22 * s, 0, [[0, BRASS[3]], [0.4, BRASS[1]], [1, BRASS[0]]]);
  roundRect(g, f.x - 22 * s, sh - 60 * s, 44 * s, 60 * s, 4 * s);
  g.fill();
  g.fillRect(f.x - 8 * s, sh - 68 * s, 16 * s, 6 * s);
  g.fillStyle = css('#f8f0dc');
  g.beginPath();
  g.arc(f.x, sh - 36 * s, 14 * s, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css('#222');
  g.lineWidth = 1.4 * s;
  g.beginPath();
  g.moveTo(f.x, sh - 36 * s);
  g.lineTo(f.x + 1 * s, sh - 46 * s);
  g.moveTo(f.x, sh - 36 * s);
  g.lineTo(f.x + 7 * s, sh - 33 * s);
  g.stroke();
  // photos
  for (const [dx, w, h, frame] of [[-66, 34, 44, BRASS[2]], [62, 44, 34, '#1a1a1a']]) {
    const px = f.x + dx * s - (w * s) / 2, py = sh - h * s;
    g.fillStyle = css(frame);
    g.fillRect(px, py, w * s, h * s);
    g.fillStyle = linear(g, 0, py, 0, py + h * s, [[0, '#e0cca4'], [1, '#7a5a34']]);
    g.fillRect(px + 3 * s, py + 3 * s, w * s - 6 * s, h * s - 6 * s);
    g.fillStyle = css('#3a2412', 0.75);
    g.beginPath();
    g.arc(px + (w * s) / 2, py + h * s * 0.42, h * s * 0.13, 0, Math.PI * 2);
    g.fill();
    g.fillRect(px + (w * s) / 2 - h * s * 0.16, py + h * s * 0.56, h * s * 0.32, h * s * 0.4);
  }
  // candlesticks
  for (const c of st.candles) {
    g.fillStyle = linear(g, c.x - 7 * s, 0, c.x + 7 * s, 0, [[0, BRASS[1]], [0.5, BRASS[2]], [1, BRASS[3]]]);
    g.fillRect(c.x - 9 * s, sh - 4 * s, 18 * s, 4 * s);
    g.beginPath();
    g.moveTo(c.x - 3 * s, sh - 4 * s);
    g.quadraticCurveTo(c.x - 8 * s, sh - 20 * s, c.x - 2.5 * s, sh - 30 * s);
    g.lineTo(c.x + 2.5 * s, sh - 30 * s);
    g.quadraticCurveTo(c.x + 8 * s, sh - 20 * s, c.x + 3 * s, sh - 4 * s);
    g.fill();
    g.fillRect(c.x - 6 * s, sh - 34 * s, 12 * s, 4 * s);
    g.fillStyle = linear(g, c.x - 4 * s, 0, c.x + 4 * s, 0, [[0, '#d8ccb0'], [0.4, '#fff8e8'], [1, '#b8ac90']]);
    g.fillRect(c.x - 4 * s, c.y + 2 * s, 8 * s, sh - 34 * s - c.y - 2 * s);
    g.fillStyle = css('#1a1a1a');
    g.fillRect(c.x - 0.6 * s, c.y - 1 * s, 1.2 * s, 4 * s);
  }
  // vase of flowers and a porcelain dog
  const vx = f.x - 160 * s;
  g.fillStyle = linear(g, vx - 10 * s, 0, vx + 10 * s, 0, [[0, '#2a4a7a'], [0.4, '#8ab0d8'], [1, '#1a2a4a']]);
  g.beginPath();
  g.moveTo(vx - 7 * s, sh);
  g.quadraticCurveTo(vx - 14 * s, sh - 20 * s, vx - 5 * s, sh - 36 * s);
  g.lineTo(vx + 5 * s, sh - 36 * s);
  g.quadraticCurveTo(vx + 14 * s, sh - 20 * s, vx + 7 * s, sh);
  g.fill();
  drawFoliage(g, vx, sh - 50 * s, 22 * s, 16 * s, rng, { dark: '#1e3a1e', mid: '#3a6a30', light: '#6a9a4a' },
    { leaf: 4 * s, max: 90, flowers: { colors: ['#e8d8c0', '#d84a5a', '#f0b040'], density: 0.5, size: 1.4 } });
  const dgx = f.x + 160 * s;
  g.fillStyle = css('#efe8dc');
  g.beginPath();
  g.ellipse(dgx, sh - 10 * s, 11 * s, 10 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(dgx - 2 * s, sh - 26 * s, 8 * s, 8 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#8a5a2a');
  g.beginPath();
  g.ellipse(dgx - 8 * s, sh - 24 * s, 3 * s, 7 * s, 0.3, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#1a1a1a');
  g.fillRect(dgx + 1 * s, sh - 28 * s, 2 * s, 2 * s);
}

function fireOpening(st, s) {
  const f = st.fire;
  const ow = f.w * 0.48, oh = 132 * s;
  return { ox: f.x - ow / 2, oy: f.y - oh, ow };
}
function fireArch(g, ox, oy, ow, bottom) {
  g.beginPath();
  g.moveTo(ox, bottom);
  g.lineTo(ox, oy + ow * 0.25);
  g.arc(ox + ow / 2, oy + ow * 0.25, ow / 2, Math.PI, 0);
  g.lineTo(ox + ow, bottom);
  g.closePath();
}

function drawRegulator(g, c, s) {
  const w = 96 * s, h = 300 * s;
  const x = c.x - w / 2, y = c.top;
  g.fillStyle = css('#000000', 0.4);
  roundRect(g, x + 7 * s, y + 9 * s, w, h, 8 * s);
  g.fill();
  // carved crest
  g.fillStyle = linear(g, x, 0, x + w, 0, [[0, WALNUT_D], [0.5, '#7a4a28'], [1, WALNUT_D]]);
  g.beginPath();
  g.moveTo(x - 6 * s, y + 8 * s);
  g.quadraticCurveTo(c.x, y - 36 * s, x + w + 6 * s, y + 8 * s);
  g.closePath();
  g.fill();
  g.fillStyle = css(BRASS[2]);
  g.beginPath();
  g.arc(c.x, y - 18 * s, 5 * s, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, x, 0, x + w, 0, [[0, '#3a2010'], [0.3, '#6a3e20'], [0.7, '#5a341a'], [1, '#2a160a']]);
  roundRect(g, x, y, w, h, 6 * s);
  g.fill();
  // face
  const fy = y + 48 * s;
  g.fillStyle = radial(g, c.x, fy, 0, c.r + 6 * s, [[0, BRASS[1]], [1, BRASS[3]]]);
  g.beginPath();
  g.arc(c.x, fy, c.r + 6 * s, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = radial(g, c.x - 8 * s, fy - 8 * s, 0, c.r, [[0, '#fffaf0'], [1, '#e0d4b8']]);
  g.beginPath();
  g.arc(c.x, fy, c.r, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#1a1410');
  g.font = `${7.5 * s}px Georgia, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const nums = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.fillText(nums[i], c.x + Math.sin(a) * c.r * 0.76, fy - Math.cos(a) * c.r * 0.76);
  }
  // pendulum window (dark interior, pendulum drawn live)
  const wy = y + 96 * s, wh = h - 120 * s;
  g.fillStyle = linear(g, 0, wy, 0, wy + wh, [[0, '#120a04'], [1, '#2a180c']]);
  roundRect(g, x + 14 * s, wy, w - 28 * s, wh, 4 * s);
  g.fill();
  g.strokeStyle = css(BRASS[2], 0.8);
  g.lineWidth = 2 * s;
  roundRect(g, x + 14 * s, wy, w - 28 * s, wh, 4 * s);
  g.stroke();
  // finial drop
  g.fillStyle = linear(g, x, 0, x + w, 0, [[0, WALNUT_D], [0.5, '#6a3e20'], [1, WALNUT_D]]);
  g.beginPath();
  g.moveTo(x + 10 * s, y + h);
  g.quadraticCurveTo(c.x, y + h + 34 * s, x + w - 10 * s, y + h);
  g.fill();
}

function drawSideboard(g, env, st) {
  const { s, rng } = env;
  const sb = st.side;
  const w = sb.x1 - sb.x0, bot = st.floorY + 20 * s;
  g.fillStyle = css('#000000', 0.4);
  g.fillRect(sb.x0 + 6 * s, sb.top + 8 * s, w, bot - sb.top);
  g.fillStyle = linear(g, 0, sb.top, 0, bot, [[0, '#5a341c'], [1, WALNUT_D]]);
  g.fillRect(sb.x0, sb.top + 10 * s, w, bot - sb.top - 22 * s);
  // drawers & doors
  const n = 3;
  for (let i = 0; i < n; i++) {
    const dx = sb.x0 + 8 * s + i * ((w - 16 * s) / n), dw = (w - 16 * s) / n - 6 * s;
    g.strokeStyle = css('#120804', 0.9);
    g.lineWidth = 2 * s;
    g.strokeRect(dx, sb.top + 20 * s, dw, 20 * s);
    g.strokeRect(dx, sb.top + 46 * s, dw, bot - sb.top - 82 * s);
    g.fillStyle = css(BRASS[2]);
    g.fillRect(dx + dw / 2 - 8 * s, sb.top + 28 * s, 16 * s, 3 * s);
    g.beginPath();
    g.arc(dx + dw / 2, sb.top + 60 * s, 2.5 * s, 0, Math.PI * 2);
    g.fill();
  }
  // tapered legs
  g.fillStyle = css(WALNUT_D);
  for (const lx of [sb.x0 + 10 * s, sb.x1 - 18 * s]) {
    g.beginPath();
    g.moveTo(lx, bot - 12 * s);
    g.lineTo(lx + 8 * s, bot - 12 * s);
    g.lineTo(lx + 6 * s, bot + 6 * s);
    g.lineTo(lx + 2 * s, bot + 6 * s);
    g.fill();
  }
  // top
  g.fillStyle = linear(g, 0, sb.top, 0, sb.top + 12 * s, [[0, '#9a6a3c'], [0.4, '#6a3e20'], [1, WALNUT_D]]);
  g.fillRect(sb.x0 - 8 * s, sb.top, w + 16 * s, 12 * s);
  const by = sb.top;
  // record player
  const R = st.rec;
  g.fillStyle = css('#000000', 0.4);
  g.fillRect(R.x - 74 * s, by - 6 * s, 152 * s, 8 * s);
  g.fillStyle = linear(g, 0, by - 34 * s, 0, by, [[0, '#a8743e'], [1, '#4a2a12']]);
  g.fillRect(R.x - 74 * s, by - 34 * s, 148 * s, 30 * s);
  g.fillStyle = css('#2a1a0e');
  g.beginPath();
  g.moveTo(R.x - 74 * s, by - 34 * s);
  g.lineTo(R.x + 74 * s, by - 34 * s);
  g.lineTo(R.x + 66 * s, by - 42 * s);
  g.lineTo(R.x - 66 * s, by - 42 * s);
  g.fill();
  g.fillStyle = css('#c8c0b0');
  for (const kx of [-56, -44]) {
    g.beginPath();
    g.arc(R.x + kx * s, by - 18 * s, 4 * s, 0, Math.PI * 2);
    g.fill();
  }
  // platter rim
  g.fillStyle = css('#3a3a3a');
  g.beginPath();
  g.ellipse(R.x, R.y + 1.5 * s, R.rx + 3 * s, R.ry + 2 * s, 0, 0, Math.PI * 2);
  g.fill();
}

function drawRecord(g, R, s, env) {
  g.fillStyle = css(env.nc('#0e0e10'));
  g.beginPath();
  g.ellipse(R.x, R.y, R.rx, R.ry, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css('#3a3a40', 0.6);
  g.lineWidth = 0.7 * s;
  for (const k of [0.85, 0.7, 0.55]) {
    g.beginPath();
    g.ellipse(R.x, R.y, R.rx * k, R.ry * k, 0, 0, Math.PI * 2);
    g.stroke();
  }
  // static specular sheen
  g.fillStyle = css('#ffe0b0', 0.16);
  g.beginPath();
  g.ellipse(R.x - R.rx * 0.35, R.y - R.ry * 0.2, R.rx * 0.3, R.ry * 0.25, 0, 0, Math.PI * 2);
  g.fill();
  // label with a rotating mark
  g.fillStyle = css(env.nc('#c8302a'));
  g.beginPath();
  g.ellipse(R.x, R.y, R.rx * 0.3, R.ry * 0.3, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css(env.nc('#f0e0b0'));
  g.beginPath();
  g.ellipse(R.x + Math.cos(R.a) * R.rx * 0.18, R.y + Math.sin(R.a) * R.ry * 0.18, R.rx * 0.07, R.ry * 0.09, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#888');
  g.fillRect(R.x - 1 * s, R.y - 1 * s, 2 * s, 2 * s);
  // tone arm
  g.strokeStyle = css(env.nc('#d8d0c0'));
  g.lineWidth = 2 * s;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(R.x + R.rx + 10 * s, R.y - R.ry - 2 * s);
  g.lineTo(R.x + R.rx * 0.9, R.y + R.ry * 0.2);
  g.lineTo(R.x + R.rx * 0.62, R.y + R.ry * 0.25);
  g.stroke();
  g.fillStyle = css(env.nc('#555'));
  g.beginPath();
  g.arc(R.x + R.rx + 10 * s, R.y - R.ry - 2 * s, 5 * s, 0, Math.PI * 2);
  g.fill();
}

function drawFloorLamp(g, L, s) {
  // weighted base, brass pole with a knuckle
  g.fillStyle = css('#000000', 0.4);
  g.beginPath();
  g.ellipse(L.x + 6 * s, L.base + 3 * s, 46 * s, 10 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, L.x - 36 * s, 0, L.x + 36 * s, 0, [[0, BRASS[3]], [0.35, BRASS[1]], [1, BRASS[0]]]);
  g.beginPath();
  g.ellipse(L.x, L.base - 4 * s, 36 * s, 9 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillRect(L.x - 8 * s, L.base - 22 * s, 16 * s, 18 * s);
  g.fillRect(L.x - 2.5 * s, L.y, 5 * s, L.base - L.y - 20 * s);
  g.beginPath();
  g.arc(L.x, (L.y + L.base) / 2, 6 * s, 0, Math.PI * 2);
  g.fill();
}

/** Pleated drum lamp shade seen from slightly below, lit from inside. */
function drawShade(g, wb, h, wt, s, col) {
  g.fillStyle = linear(g, -wb / 2, 0, wb / 2, 0, [[0, darken(col, 0.25)], [0.35, lighten(col, 0.35)], [0.65, col], [1, darken(col, 0.3)]]);
  g.beginPath();
  g.moveTo(-wt / 2, 0);
  g.lineTo(wt / 2, 0);
  g.lineTo(wb / 2, h);
  g.lineTo(-wb / 2, h);
  g.closePath();
  g.fill();
  g.strokeStyle = css(darken(col, 0.3), 0.35);
  g.lineWidth = 1 * s;
  for (let k = 1; k < 16; k++) {
    const t = k / 16 - 0.5;
    g.beginPath();
    g.moveTo(t * wt, 0);
    g.lineTo(t * wb, h);
    g.stroke();
  }
  // trim bands
  g.fillStyle = css('#8a5a2a');
  g.fillRect(-wt / 2, 0, wt, 2.5 * s);
  g.beginPath();
  g.moveTo(-wb / 2, h - 3 * s);
  g.lineTo(wb / 2, h - 3 * s);
  g.lineTo(wb / 2, h);
  g.lineTo(-wb / 2, h);
  g.fill();
  // glowing underside rim
  g.fillStyle = css('#fff4d0', 0.9);
  g.beginPath();
  g.ellipse(0, h, wb / 2 - 1 * s, 5 * s, 0, 0, Math.PI);
  g.fill();
}

function drawSofa(g, env, st) {
  const { s, cx } = env;
  const hw = st.sofaHW;
  const top = st.floorY - 148 * s, seat = st.floorY - 52 * s, front = st.floorY + 52 * s;
  const L = '#5a2a16', LL = '#8a4a26', LD = '#2a1008';
  g.fillStyle = css('#000000', 0.45);
  g.beginPath();
  g.ellipse(cx, front + 8 * s, hw + 40 * s, 18 * s, 0, 0, Math.PI * 2);
  g.fill();
  // back
  g.fillStyle = linear(g, 0, top, 0, seat, [[0, LL], [0.4, L], [1, LD]]);
  roundRect(g, cx - hw + 30 * s, top, hw * 2 - 60 * s, seat - top + 20 * s, 16 * s);
  g.fill();
  // tufting: diamond buttons with crease lines
  const cols = Math.round((hw * 2 - 100 * s) / (34 * s));
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c <= cols - (r % 2); c++) {
      const bx = cx - hw + 50 * s + c * ((hw * 2 - 100 * s) / cols) + (r % 2) * ((hw * 2 - 100 * s) / cols / 2);
      const by = top + 22 * s + r * 24 * s;
      g.fillStyle = radial(g, bx - 3 * s, by - 3 * s, 0, 14 * s, [[0, LL, 0.6], [1, LL, 0]]);
      g.fillRect(bx - 14 * s, by - 14 * s, 28 * s, 28 * s);
      g.fillStyle = css(LD);
      g.beginPath();
      g.arc(bx, by, 2.4 * s, 0, Math.PI * 2);
      g.fill();
    }
  }
  // seat cushions
  const n = 3, cw = (hw * 2 - 120 * s) / n;
  for (let i = 0; i < n; i++) {
    const x = cx - hw + 60 * s + i * cw;
    g.fillStyle = linear(g, 0, seat - 10 * s, 0, seat + 30 * s, [[0, LL], [0.3, L], [1, LD]]);
    roundRect(g, x + 2 * s, seat - 12 * s, cw - 4 * s, 40 * s, 10 * s);
    g.fill();
    g.fillStyle = css('#ffd8a0', 0.12);
    g.fillRect(x + 10 * s, seat - 8 * s, cw - 20 * s, 3 * s);
  }
  // front rail
  g.fillStyle = linear(g, 0, seat + 26 * s, 0, front, [[0, L], [1, LD]]);
  roundRect(g, cx - hw + 30 * s, seat + 24 * s, hw * 2 - 60 * s, front - seat - 30 * s, 8 * s);
  g.fill();
  // rolled arms with nailhead trim
  for (const sd of [-1, 1]) {
    const ax = cx + sd * (hw - 34 * s);
    g.fillStyle = linear(g, ax - 40 * s, 0, ax + 40 * s, 0, sd < 0 ? [[0, LD], [0.5, LL], [1, L]] : [[0, L], [0.5, LL], [1, LD]]);
    roundRect(g, ax - 38 * s, seat - 50 * s, 76 * s, front - seat + 44 * s, 18 * s);
    g.fill();
    g.fillStyle = radial(g, ax - sd * 6 * s, seat - 44 * s, 0, 36 * s, [[0, LL], [1, L]]);
    g.beginPath();
    g.ellipse(ax, seat - 44 * s, 42 * s, 18 * s, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = css(BRASS[2]);
    for (let y = seat - 20 * s; y < front - 12 * s; y += 9 * s) {
      g.beginPath();
      g.arc(ax + sd * 30 * s, y, 1.5 * s, 0, Math.PI * 2);
      g.fill();
    }
  }
  // throw cushions
  for (const [dx, c] of [[-0.55, '#c8a050'], [0.52, '#2a4a3a']]) {
    const x = cx + dx * hw, y = seat - 30 * s;
    g.save();
    g.translate(x, y);
    g.rotate(dx * 0.25);
    g.fillStyle = linear(g, -30 * s, -30 * s, 30 * s, 30 * s, [[0, lighten(c, 0.25)], [1, darken(c, 0.4)]]);
    g.beginPath();
    g.moveTo(-30 * s, -28 * s);
    g.quadraticCurveTo(0, -22 * s, 30 * s, -28 * s);
    g.quadraticCurveTo(24 * s, 0, 30 * s, 28 * s);
    g.quadraticCurveTo(0, 22 * s, -30 * s, 28 * s);
    g.quadraticCurveTo(-24 * s, 0, -30 * s, -28 * s);
    g.fill();
    g.restore();
  }
  // bun feet
  g.fillStyle = css('#1a0a04');
  for (const fx of [cx - hw + 20 * s, cx + hw - 32 * s]) g.fillRect(fx, front - 6 * s, 12 * s, 12 * s);
}

function drawFig(g, x, footY, s, rng) {
  // terracotta pot
  g.fillStyle = css('#000000', 0.35);
  g.beginPath();
  g.ellipse(x + 4 * s, footY + 2 * s, 46 * s, 9 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, x - 38 * s, 0, x + 38 * s, 0, [[0, '#6a3a24'], [0.35, '#c87a4a'], [1, '#4a2414']]);
  g.beginPath();
  g.moveTo(x - 38 * s, footY - 74 * s);
  g.lineTo(x + 38 * s, footY - 74 * s);
  g.lineTo(x + 28 * s, footY);
  g.lineTo(x - 28 * s, footY);
  g.fill();
  g.fillStyle = css('#d8905a');
  g.fillRect(x - 42 * s, footY - 82 * s, 84 * s, 10 * s);
  // stems
  g.strokeStyle = css('#4a3420');
  g.lineWidth = 4 * s;
  const tops = [];
  for (let i = 0; i < 3; i++) {
    const tx = x + (i - 1) * 26 * s + rng.range(-10, 10) * s, ty = footY - rng.range(260, 380) * s;
    tops.push([tx, ty]);
    g.beginPath();
    g.moveTo(x + (i - 1) * 6 * s, footY - 80 * s);
    g.quadraticCurveTo(x + (i - 1) * 16 * s, (footY + ty) / 2, tx, ty);
    g.stroke();
  }
  // big violin-shaped leaves
  for (let k = 0; k < 34; k++) {
    const [tx, ty] = tops[k % 3];
    const t = rng.range(0, 1);
    const lx = x + (tx - x) * t + rng.range(-12, 12) * s, ly = footY - 80 * s + (ty - footY + 80 * s) * t;
    const a = rng.range(-2.4, -0.7) + (rng() < 0.5 ? 0 : Math.PI * 0.0) + (lx < x ? -0.4 : 0.4);
    const len = rng.range(38, 58) * s;
    const lf = 0.2 + 0.6 * t + rng.range(-0.1, 0.1);
    g.save();
    g.translate(lx, ly);
    g.rotate(a);
    g.fillStyle = css(mix('#1a3a1e', '#5a8a3a', Math.max(0, Math.min(1, lf))));
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(len * 0.3, -len * 0.32, len * 0.9, -len * 0.42, len, 0);
    g.bezierCurveTo(len * 0.9, len * 0.42, len * 0.3, len * 0.32, 0, 0);
    g.fill();
    g.strokeStyle = css('#a8c878', 0.4);
    g.lineWidth = 1 * s;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(len * 0.95, 0);
    g.stroke();
    g.restore();
  }
}

function drawArmchair(g, x, footY, s) {
  // a green velvet wingback seen from behind-right, cut by the screen edge
  const w = 300 * s, h = 380 * s;
  const V = '#24483a', VL = '#3e6e58', VD = '#0e2018';
  g.fillStyle = css('#000000', 0.45);
  g.beginPath();
  g.ellipse(x, footY - 6 * s, w * 0.6, 26 * s, 0, 0, Math.PI * 2);
  g.fill();
  // back
  g.fillStyle = linear(g, x - w / 2, 0, x + w / 2, 0, [[0, VD], [0.45, V], [0.7, VL], [1, VD]]);
  g.beginPath();
  g.moveTo(x - w * 0.42, footY - 30 * s);
  g.lineTo(x - w * 0.45, footY - h * 0.75);
  g.bezierCurveTo(x - w * 0.46, footY - h * 1.02, x + w * 0.46, footY - h * 1.02, x + w * 0.45, footY - h * 0.75);
  g.lineTo(x + w * 0.42, footY - 30 * s);
  g.closePath();
  g.fill();
  // wings
  for (const sd of [-1, 1]) {
    g.fillStyle = linear(g, 0, footY - h, 0, footY, [[0, VL], [1, VD]]);
    g.beginPath();
    g.moveTo(x + sd * w * 0.44, footY - h * 0.78);
    g.bezierCurveTo(x + sd * w * 0.62, footY - h * 0.8, x + sd * w * 0.64, footY - h * 0.55, x + sd * w * 0.56, footY - h * 0.42);
    g.lineTo(x + sd * w * 0.52, footY - 40 * s);
    g.lineTo(x + sd * w * 0.42, footY - 40 * s);
    g.closePath();
    g.fill();
  }
  // velvet sheen + firelight rim, clipped to the back
  g.save();
  g.beginPath();
  g.moveTo(x - w * 0.42, footY - 30 * s);
  g.lineTo(x - w * 0.45, footY - h * 0.75);
  g.bezierCurveTo(x - w * 0.46, footY - h * 1.02, x + w * 0.46, footY - h * 1.02, x + w * 0.45, footY - h * 0.75);
  g.lineTo(x + w * 0.42, footY - 30 * s);
  g.closePath();
  g.clip();
  g.fillStyle = radial(g, x + w * 0.12, footY - h * 0.75, 0, w * 0.4, [[0, '#9ac8a8', 0.2], [1, '#9ac8a8', 0]]);
  g.fillRect(x - w * 0.5, footY - h, w, h);
  g.fillStyle = linear(g, x - w * 0.46, 0, x - w * 0.25, 0, [[0, '#ff8a3a', 0.28], [1, '#ff8a3a', 0]]);
  g.fillRect(x - w * 0.5, footY - h, w * 0.3, h);
  g.restore();
  g.strokeStyle = css('#c8a050', 0.6);
  g.lineWidth = 2 * s;
  g.beginPath();
  g.moveTo(x - w * 0.45, footY - h * 0.75);
  g.bezierCurveTo(x - w * 0.46, footY - h * 1.02, x + w * 0.46, footY - h * 1.02, x + w * 0.45, footY - h * 0.75);
  g.stroke();
  // turned legs
  g.fillStyle = css('#1a0a04');
  for (const sd of [-1, 1]) g.fillRect(x + sd * w * 0.38 - 7 * s, footY - 40 * s, 14 * s, 40 * s);
}

function drawSideTable(g, x, y, s, rng, st) {
  // round mahogany side table with a book stack, glasses and a teacup
  g.fillStyle = css('#000000', 0.4);
  g.beginPath();
  g.ellipse(x, y + 160 * s, 120 * s, 20 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, x - 10 * s, 0, x + 10 * s, 0, [[0, '#2a1008'], [0.5, '#6a3018'], [1, '#1a0804']]);
  g.fillRect(x - 9 * s, y + 10 * s, 18 * s, 150 * s);
  g.fillStyle = css('#2a1008');
  g.beginPath();
  g.ellipse(x, y + 6 * s, 125 * s, 30 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, x - 125 * s, 0, x + 125 * s, 0, [[0, '#5a2410'], [0.4, '#8a4220'], [1, '#3a1608']]);
  g.beginPath();
  g.ellipse(x, y, 125 * s, 30 * s, 0, 0, Math.PI * 2);
  g.fill();
  glowEllipse(g, x - 30 * s, y - 6 * s, 70 * s, 12 * s, '#ffc890', 0.15);
  // book stack
  let by = y + 4 * s;
  for (let i = 0; i < 3; i++) {
    const bw = (90 - i * 8) * s, bh = 12 * s;
    const c = ['#2a3a5a', '#7a1a1a', '#c8b48a'][i];
    g.fillStyle = css(c);
    g.fillRect(x + 10 * s - bw / 2 + rng.range(-4, 4) * s, by - bh, bw, bh);
    g.fillStyle = css('#efe4c8');
    g.fillRect(x + 10 * s + bw / 2 - 6 * s, by - bh + 2 * s, 4 * s, bh - 4 * s);
    by -= bh;
  }
  // reading glasses on the books
  g.strokeStyle = css('#c8a050');
  g.lineWidth = 1.6 * s;
  for (const dx of [-8, 12]) {
    g.beginPath();
    g.ellipse(x + 10 * s + dx * s, by - 4 * s, 9 * s, 5 * s, 0, 0, Math.PI * 2);
    g.stroke();
  }
  // teacup on saucer
  const c = st.cup;
  g.fillStyle = css('#f4f0e8');
  g.beginPath();
  g.ellipse(c.x, c.y + 2 * s, 30 * s, 8 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, c.x - 18 * s, 0, c.x + 18 * s, 0, [[0, '#d8d0c4'], [0.4, '#ffffff'], [1, '#b8b0a4']]);
  g.beginPath();
  g.moveTo(c.x - 18 * s, c.y - 20 * s);
  g.lineTo(c.x + 18 * s, c.y - 20 * s);
  g.quadraticCurveTo(c.x + 16 * s, c.y, c.x, c.y);
  g.quadraticCurveTo(c.x - 16 * s, c.y, c.x - 18 * s, c.y - 20 * s);
  g.fill();
  g.strokeStyle = css('#e8e0d4');
  g.lineWidth = 3 * s;
  g.beginPath();
  g.arc(c.x + 20 * s, c.y - 12 * s, 6 * s, -1.2, 1.4);
  g.stroke();
  g.fillStyle = css('#6a3412');
  g.beginPath();
  g.ellipse(c.x, c.y - 20 * s, 17 * s, 4 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css('#3a6a9a', 0.8);
  g.lineWidth = 1.2 * s;
  g.beginPath();
  g.moveTo(c.x - 17 * s, c.y - 14 * s);
  g.quadraticCurveTo(c.x, c.y - 10 * s, c.x + 17 * s, c.y - 14 * s);
  g.stroke();
}

function drawCurtain(g, cw, h, s, env, rng) {
  // left-hand velvet drape, gathered by a tieback at ~58% height.
  const tieY = h * 0.56, tw = cw * 0.42, bw = cw * 0.92;
  const n = 9;
  const base = env.nc('#7a1420'), light = env.nc('#c8404a'), dark = env.nc('#2a0408');
  const xAt = (u, y) => {
    if (y <= tieY) {
      const t = y / tieY;
      return u * (cw + (tw - cw) * (t * t));
    }
    const t = (y - tieY) / (h - tieY);
    return u * (tw + (bw - tw) * Math.sqrt(t));
  };
  const steps = 24;
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n;
    const shade = 0.5 + 0.5 * Math.sin(i * 2.1 + 0.6);
    g.fillStyle = css(mix(dark, base, 0.4 + 0.6 * shade));
    g.beginPath();
    for (let k = 0; k <= steps; k++) {
      const y = (h * k) / steps;
      const x = xAt(u0, y) + Math.sin(y / (40 * s) + i) * 1.5 * s;
      if (k === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    for (let k = steps; k >= 0; k--) {
      const y = (h * k) / steps;
      g.lineTo(xAt(u1, y) + Math.sin(y / (40 * s) + i + 1) * 1.5 * s, y);
    }
    g.closePath();
    g.fill();
    // highlight ridge along the fold
    g.strokeStyle = css(light, 0.35 * shade);
    g.lineWidth = (cw / n) * 0.35;
    g.beginPath();
    for (let k = 0; k <= steps; k++) {
      const y = (h * k) / steps;
      const x = xAt((u0 + u1) / 2, y);
      if (k === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  // shadow of the gather + hem
  g.fillStyle = linear(g, 0, tieY - 40 * s, 0, tieY + 40 * s, [[0, dark, 0], [0.5, dark, 0.45], [1, dark, 0]]);
  g.fillRect(0, tieY - 40 * s, cw, 80 * s);
  g.fillStyle = css(env.nc('#c8962a'));
  g.fillRect(0, h - 8 * s, bw, 4 * s);
  // rings along the top
  g.strokeStyle = css(env.nc(BRASS[2]));
  g.lineWidth = 2 * s;
  for (let k = 0; k <= 6; k++) {
    g.beginPath();
    g.arc((cw * k) / 6, 0, 5 * s, 0, Math.PI * 2);
    g.stroke();
  }
  // gold rope tieback with tassel
  g.strokeStyle = css(env.nc('#e0b050'));
  g.lineWidth = 4 * s;
  g.beginPath();
  g.moveTo(-2 * s, tieY - 4 * s);
  g.quadraticCurveTo(tw * 0.6, tieY + 10 * s, tw + 4 * s, tieY - 2 * s);
  g.stroke();
  g.fillStyle = linear(g, 0, tieY, 0, tieY + 46 * s, [[0, env.nc('#f0c860')], [1, env.nc('#8a5a14')]]);
  g.beginPath();
  g.arc(tw * 0.5, tieY + 10 * s, 6 * s, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(tw * 0.5 - 5 * s, tieY + 14 * s);
  g.lineTo(tw * 0.5 + 5 * s, tieY + 14 * s);
  g.lineTo(tw * 0.5 + 9 * s, tieY + 46 * s);
  g.lineTo(tw * 0.5 - 9 * s, tieY + 46 * s);
  g.fill();
  void rng;
}

/** Curled-up ginger tabby, origin at the middle of its belly on the floor. */
function drawCat(g, s, env) {
  const fur = env.nc('#d8843a'), furL = env.nc('#f4b46a'), furD = env.nc('#8a4a1a'), white = env.nc('#f4ece0');
  g.fillStyle = css('#000000', 0.35);
  g.beginPath();
  g.ellipse(4 * s, 2 * s, 66 * s, 9 * s, 0, 0, Math.PI * 2);
  g.fill();
  // body loaf
  g.fillStyle = linear(g, 0, -52 * s, 0, 0, [[0, furL], [0.5, fur], [1, furD]]);
  g.beginPath();
  g.moveTo(-54 * s, 0);
  g.bezierCurveTo(-62 * s, -36 * s, -20 * s, -56 * s, 14 * s, -52 * s);
  g.bezierCurveTo(50 * s, -48 * s, 64 * s, -22 * s, 58 * s, 0);
  g.closePath();
  g.fill();
  // tabby stripes
  g.strokeStyle = css(furD, 0.55);
  g.lineWidth = 4 * s;
  g.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const x = -24 * s + i * 13 * s;
    g.beginPath();
    g.moveTo(x - 3 * s, -50 * s + Math.abs(i - 2.5) * 2 * s);
    g.quadraticCurveTo(x + 6 * s, -34 * s, x + 2 * s, -20 * s);
    g.stroke();
  }
  // head resting on front paws (left side)
  g.fillStyle = css(white);
  g.beginPath();
  g.ellipse(-46 * s, -4 * s, 16 * s, 6 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, 0, -44 * s, 0, -4 * s, [[0, furL], [1, fur]]);
  g.beginPath();
  g.ellipse(-44 * s, -22 * s, 22 * s, 18 * s, -0.15, 0, Math.PI * 2);
  g.fill();
  // ears
  for (const [ex, a] of [[-58, -0.5], [-34, 0.3]]) {
    g.save();
    g.translate(ex * s, -34 * s);
    g.rotate(a);
    g.fillStyle = css(fur);
    g.beginPath();
    g.moveTo(-8 * s, 4 * s);
    g.lineTo(0, -14 * s);
    g.lineTo(8 * s, 4 * s);
    g.fill();
    g.fillStyle = css(env.nc('#e8a0a0'));
    g.beginPath();
    g.moveTo(-4 * s, 2 * s);
    g.lineTo(0, -8 * s);
    g.lineTo(4 * s, 2 * s);
    g.fill();
    g.restore();
  }
  // muzzle, closed eyes, nose, forehead stripes
  g.fillStyle = css(white);
  g.beginPath();
  g.ellipse(-52 * s, -14 * s, 9 * s, 6 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css(env.nc('#3a1a08'));
  g.lineWidth = 1.6 * s;
  for (const ex of [-56, -40]) {
    g.beginPath();
    g.arc(ex * s, -24 * s, 4 * s, 0.2, Math.PI - 0.2);
    g.stroke();
  }
  g.fillStyle = css(env.nc('#c86a6a'));
  g.beginPath();
  g.moveTo(-54 * s, -18 * s);
  g.lineTo(-50 * s, -18 * s);
  g.lineTo(-52 * s, -15 * s);
  g.fill();
  g.strokeStyle = css(furD, 0.6);
  g.lineWidth = 2 * s;
  for (const dx of [-4, 0, 4]) {
    g.beginPath();
    g.moveTo((-46 + dx) * s, -38 * s);
    g.lineTo((-45 + dx * 0.6) * s, -30 * s);
    g.stroke();
  }
  // whiskers
  g.strokeStyle = css('#ffffff', 0.6);
  g.lineWidth = 0.7 * s;
  for (const dy of [-2, 1, 4]) {
    g.beginPath();
    g.moveTo(-58 * s, -14 * s);
    g.lineTo(-74 * s, (-16 + dy * 1.4) * s);
    g.stroke();
  }
  // firelit rim along the back
  g.strokeStyle = css(env.nc('#ffc070'), 0.5);
  g.lineWidth = 2 * s;
  g.beginPath();
  g.moveTo(-50 * s, -36 * s);
  g.bezierCurveTo(-30 * s, -54 * s, 10 * s, -54 * s, 30 * s, -48 * s);
  g.stroke();
}

function drawCatTop(g, st, s0, t, env) {
  const c = st.cat;
  const s = st.catS;
  const br = env.reduced ? 0 : Math.sin(t * 1.6 + c.ph);
  // tail curling around the front, flicking its tip now and then
  const fk = c.flick > 0 ? Math.sin((1 - c.flick) * Math.PI * 4) * c.flick : 0;
  const tipX = c.x - 30 * s + fk * 10 * s, tipY = c.y - 6 * s - Math.abs(fk) * 12 * s;
  g.save();
  // body breathing
  g.translate(c.x, c.y);
  g.scale(1 + br * 0.008, 1 + br * 0.03);
  g.drawImage(st.catSp.canvas, -st.catSp.ox, -st.catSp.oy, st.catSp.w, st.catSp.h);
  g.restore();
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = css(env.nc('#c8762e'));
  g.lineWidth = 11 * s;
  g.beginPath();
  g.moveTo(c.x + 52 * s, c.y - 6 * s);
  g.bezierCurveTo(c.x + 50 * s, c.y + 8 * s, c.x + 10 * s, c.y + 6 * s, tipX, tipY);
  g.stroke();
  g.strokeStyle = css(env.nc('#7a3e14'));
  g.lineWidth = 9 * s;
  g.beginPath();
  g.moveTo(tipX + 8 * s, tipY + 1 * s);
  g.lineTo(tipX, tipY);
  g.stroke();
  g.restore();
  // warm firelight on the cat
  glow(g, c.x - 30 * s, c.y - 30 * s, 60 * s, '#ff9040', 0.12);
  void s0;
}

function drawFire(g, st, s, t) {
  const f = st.fire;
  const baseY = f.y - 22 * s;
  const w = f.w * 0.36;
  glow(g, f.x, baseY - 36 * s, 150 * s, '#ff7020', 0.6);
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let layer = 0; layer < 3; layer++) {
    const col = ['#c8300a', '#ff8a1a', '#fff0a0'][layer];
    const scale = [1, 0.72, 0.42][layer];
    for (const tg of st.tongues) {
      const n = Math.sin(t * tg.sp + tg.ph) * 0.5 + Math.sin(t * tg.sp * 1.7 + tg.ph * 2) * 0.3;
      const h = (56 + 46 * tg.h + n * 20) * s * scale;
      const x = f.x + tg.off * w * (1 - layer * 0.25);
      const bw = (16 - layer * 4) * s;
      const sway = Math.sin(t * 3 + tg.ph) * 7 * s;
      g.fillStyle = linear(g, 0, baseY, 0, baseY - h, [[0, col, 0.8], [1, col, 0]]);
      g.beginPath();
      g.moveTo(x - bw, baseY);
      g.bezierCurveTo(x - bw, baseY - h * 0.5, x + sway - bw * 0.3, baseY - h * 0.7, x + sway, baseY - h);
      g.bezierCurveTo(x + sway + bw * 0.3, baseY - h * 0.7, x + bw, baseY - h * 0.5, x + bw, baseY);
      g.closePath();
      g.fill();
    }
  }
  g.restore();
}

function drawCandleFlame(g, c, s, t) {
  const fl = Math.sin(t * 13 + c.ph) * 0.15 + Math.sin(t * 7.3 + c.ph * 2) * 0.1;
  const h = (16 + fl * 6) * s * c.r;
  const x = c.x + Math.sin(t * 5 + c.ph) * 1.2 * s, y = c.y;
  glow(g, x, y - h * 0.4, 80 * s * (1 + fl * 0.3), '#ff9a30', 0.5);
  g.fillStyle = linear(g, 0, y, 0, y - h, [[0, '#ff8a20'], [0.4, '#ffd070'], [1, '#fff8e0']]);
  g.beginPath();
  g.moveTo(x - 3 * s * c.r, y);
  g.quadraticCurveTo(x - 4 * s * c.r, y - h * 0.5, x, y - h);
  g.quadraticCurveTo(x + 4 * s * c.r, y - h * 0.5, x + 3 * s * c.r, y);
  g.fill();
  glow(g, x, y - h * 0.5, 12 * s * c.r, '#fff0c0', 0.8, true);
}

function drawSconce(g, c, s) {
  // brass back plate and a curved arm holding a candle-bulb (shade drawn lit on top)
  g.fillStyle = css('#000000', 0.3);
  g.beginPath();
  g.ellipse(c.x + 4 * s, c.y + 6 * s, 10 * s, 22 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, c.x - 10 * s, 0, c.x + 10 * s, 0, [[0, BRASS[3]], [0.4, BRASS[1]], [1, BRASS[0]]]);
  g.beginPath();
  g.ellipse(c.x, c.y, 9 * s, 20 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css(BRASS[2]);
  g.lineWidth = 3.5 * s;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(c.x, c.y + 6 * s);
  g.bezierCurveTo(c.x + 22 * s, c.y + 10 * s, c.x + 16 * s, c.y - 16 * s, c.x, c.y - 16 * s);
  g.stroke();
  g.fillStyle = css(BRASS[1]);
  g.beginPath();
  g.ellipse(c.x, c.y - 18 * s, 9 * s, 3 * s, 0, 0, Math.PI * 2);
  g.fill();
}

function drawDrapes(g, env, st, t) {
  const { s } = env;
  const nc = st.curtBaked ? (c) => c : env.nc;
  const { win } = st;
    // curtains swaying in a faint draught, then the rod over them
    for (const side of [-1, 1]) {
      const k = !t ? 0 : (0.012 * Math.sin(t * 0.55 + side) + 0.006 * Math.sin(t * 1.3 + side * 2));
      g.save();
      g.translate(side < 0 ? st.curtL : st.curtR, st.rodY);
      g.transform(1, 0, k, 1, 0, 0);
      if (side > 0) g.scale(-1, 1);
      g.drawImage(st.curtSp.canvas, -st.curtSp.ox, 0, st.curtSp.w, st.curtSp.h);
      g.restore();
    }
    const r0 = st.curtL - 24 * s, r1 = st.curtR + 24 * s;
    g.fillStyle = linear(g, 0, st.rodY - 5 * s, 0, st.rodY + 5 * s, [[0, nc(BRASS[1])], [0.5, nc(BRASS[2])], [1, nc(BRASS[0])]]);
    g.fillRect(r0, st.rodY - 4 * s, r1 - r0, 8 * s);
    for (const x of [r0, r1]) {
      g.beginPath();
      g.arc(x, st.rodY, 10 * s, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = css('#000000', 0.25);
    g.fillRect(win.x - st.winF, st.rodY + 6 * s, win.w + st.winF * 2, 3 * s);
}

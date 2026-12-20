// The 3D board (three.js): the painted board as a thick wooden case with
// raised rails and bar, lathe-turned glossy checkers, real dice that tumble
// and land on the rolled faces, the doubling cube, glowing move targets and
// hint arcs, soft shadows and a camera framed on the board.
// Same API as board2d.js.

import * as THREE from '../../vendor/three.module.min.js';
import {
  BOARDS, CHECKERS, BOARD_W, BOARD_H, CENTER_X, OUTER, LEFT, RIGHT, TOP, BOTTOM, BARW, FRAME, TRAYW, TRAYX,
  PLAYH, R, OFFH, slot, toBoard, diceRest, cubeRest, pick as pickAt,
} from './bgeom.js';
import { paintBoard, defaultArea } from './board2d.js';

const TH = 0.26; // checker thickness
const RAIL = 0.32; // height of the rails and the bar
const DIE = 0.62;
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const PIPS = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
// die faces in BoxGeometry material order (+x, -x, +y, -y, +z, -z)
const FACES = [2, 5, 1, 6, 3, 4];
const FACE_UP = (() => {
  const q = (ax, ang) => new THREE.Quaternion().setFromAxisAngle(ax, ang);
  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  return { 1: new THREE.Quaternion(), 6: q(X, Math.PI), 2: q(Z, Math.PI / 2), 5: q(Z, -Math.PI / 2), 3: q(X, -Math.PI / 2), 4: q(X, Math.PI / 2) };
})();

function checkerGeometry() {
  // profile of a turned checker: bevelled edge, raised rim, grooves
  const r = R, h = TH;
  const pts = [
    [0, 0], [r * 0.92, 0], [r * 0.99, h * 0.08], [r, h * 0.3], [r, h * 0.7], [r * 0.99, h * 0.92], [r * 0.93, h],
    [r * 0.82, h], [r * 0.79, h * 0.9], [r * 0.76, h], [r * 0.5, h], [r * 0.47, h * 0.9], [r * 0.44, h], [0, h],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 48);
  g.computeVertexNormals();
  return g;
}

function dieFace(v, body, pip) {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, s, s);
  gr.addColorStop(0, body[0]); gr.addColorStop(1, body[1]);
  g.fillStyle = gr;
  g.fillRect(0, 0, s, s);
  // rounded-edge illusion
  const e = g.createRadialGradient(s / 2, s / 2, s * 0.38, s / 2, s / 2, s * 0.72);
  e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,0.35)');
  g.fillStyle = e;
  g.fillRect(0, 0, s, s);
  const q = s * 0.26;
  for (const [x, y] of PIPS[v]) {
    g.fillStyle = pip;
    g.beginPath(); g.arc(s / 2 + x * q, s / 2 + y * q, s * 0.09, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.2)';
    g.beginPath(); g.arc(s / 2 + x * q + 2, s / 2 + y * q + 3, s * 0.09, 0.3, Math.PI - 0.3); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function cubeFace(n) {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, s, s);
  gr.addColorStop(0, '#fffdf4'); gr.addColorStop(1, '#ddd0b4');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 6; g.strokeRect(3, 3, s - 6, s - 6);
  g.fillStyle = '#7a1010';
  g.font = `800 ${n >= 10 ? 62 : 80}px Georgia, serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(n), s / 2, s / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function labelTexture(text, dark) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.font = '700 40px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = dark ? '#2a1a10' : '#fff4e0';
  g.fillText(text, 32, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createBoard3D(canvas, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setClearColor(0x000000, 0);

  let styleId = opts.board || 'tournament';
  let chkId = opts.checkers || 'classic';
  let accent = new THREE.Color(opts.accent || '#ffb347');
  let reduced = !!opts.reducedMotion;
  let numbers = opts.numbers !== false;
  const maxDpr = opts.maxDpr || 2;
  const areaFn = opts.area || defaultArea;
  const onEvent = opts.onEvent || (() => {});

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 200);
  const root = new THREE.Group();
  root.position.x = -CENTER_X;
  scene.add(root);
  let W = 1, H = 1, time = 0, shakeT = 0, shakeS = 0;
  let camBase = new THREE.Vector3();
  const lookAt = new THREE.Vector3(0, 0, 0.6);

  // ------------------------------------------------------------ lights
  scene.add(new THREE.HemisphereLight(0xfff0dc, 0x30180c, 1.0));
  const key = new THREE.DirectionalLight(0xfff2de, 2.2);
  key.position.set(-5, 16, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10, near: 1, far: 50 });
  key.shadow.bias = -0.0005;
  key.shadow.radius = 5;
  scene.add(key);
  const lamp = new THREE.PointLight(0xffc27a, 40, 30, 1.6);
  lamp.position.set(0, 8, -2);
  scene.add(lamp);
  const rim = new THREE.DirectionalLight(accent.clone(), 0.6);
  rim.position.set(9, 3, -10);
  scene.add(rim);

  // ------------------------------------------------------------ board case
  const boardGroup = new THREE.Group();
  root.add(boardGroup);
  let boardTex = null;
  const woodSide = new THREE.MeshStandardMaterial({ color: 0x3a1c0c, roughness: 0.55, metalness: 0.05 });

  /** A box whose top face shows the matching part of the board texture. */
  function railBox(x0, z0, x1, z1, h, tex) {
    const w = x1 - x0, d = z1 - z0;
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv;
    // top face (+y) is the third group: vertices 8..11
    const u0 = (x0 - OUTER.minX) / BOARD_W, u1 = (x1 - OUTER.minX) / BOARD_W;
    const v0 = 1 - (z0 - OUTER.minY) / BOARD_H, v1 = 1 - (z1 - OUTER.minY) / BOARD_H;
    uv.setXY(8, u0, v0); uv.setXY(9, u1, v0); uv.setXY(10, u0, v1); uv.setXY(11, u1, v1);
    uv.needsUpdate = true;
    const top = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.05 });
    const m = new THREE.Mesh(geo, [woodSide, woodSide, top, woodSide, woodSide, woodSide]);
    m.position.set((x0 + x1) / 2, h / 2, (z0 + z1) / 2);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function buildBoard() {
    boardGroup.clear();
    if (boardTex) boardTex.dispose();
    const st = BOARDS[styleId] || BOARDS.tournament;
    woodSide.color.set(st.frame[1]);
    boardTex = new THREE.CanvasTexture(paintBoard(styleId, Math.min(150, renderer.capabilities.maxTextureSize / BOARD_W / 1.1), numbers));
    boardTex.colorSpace = THREE.SRGBColorSpace;
    boardTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    // the slab
    const slabH = 0.5;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W, slabH, BOARD_H), [
      woodSide, woodSide,
      new THREE.MeshStandardMaterial({ map: boardTex, roughness: st.field.startsWith('felt') ? 0.85 : st.field === 'marble' ? 0.25 : 0.55, metalness: 0 }),
      woodSide, woodSide, woodSide,
    ]);
    slab.position.set(CENTER_X, -slabH / 2, 0);
    slab.receiveShadow = true;
    slab.castShadow = true;
    boardGroup.add(slab);
    // raised rails around the playing area and the tray, and the bar
    const t = boardTex;
    const mx = OUTER.minX, Mx = OUTER.maxX, mz = OUTER.minY, Mz = OUTER.maxY;
    boardGroup.add(railBox(mx, mz, Mx, TOP, RAIL, t));
    boardGroup.add(railBox(mx, BOTTOM, Mx, Mz, RAIL, t));
    boardGroup.add(railBox(mx, TOP, LEFT, BOTTOM, RAIL, t));
    boardGroup.add(railBox(RIGHT, TOP, RIGHT + FRAME, BOTTOM, RAIL, t));
    boardGroup.add(railBox(Mx - FRAME, TOP, Mx, BOTTOM, RAIL, t));
    boardGroup.add(railBox(-BARW / 2, TOP, BARW / 2, BOTTOM, RAIL * 1.15, t));
    // a shadow catcher under the board (the background scene shows through)
    const catcher = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.ShadowMaterial({ opacity: 0.45 }));
    catcher.rotation.x = -Math.PI / 2;
    catcher.position.set(CENTER_X, -slabH - 0.01, 0);
    catcher.receiveShadow = true;
    boardGroup.add(catcher);
  }
  buildBoard();

  // ------------------------------------------------------------ checkers
  const chkGeo = checkerGeometry();
  let chkMats = [];
  function buildMaterials() {
    const set = CHECKERS[chkId] || CHECKERS.classic;
    chkMats = set.sets.map((c) => {
      const m = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(c[1]), roughness: set.metal ? 0.25 : 0.32, metalness: set.metal ? 0.85 : 0,
        clearcoat: set.metal ? 0.3 : 0.9, clearcoatRoughness: 0.15, sheen: 0.2,
      });
      if (set.glow) { m.emissive = new THREE.Color(c[1]); m.emissiveIntensity = 0.45; }
      return m;
    });
    for (const s of sprites) s.mesh.material = chkMats[s.p];
  }
  let sprites = [];
  const chkGroup = new THREE.Group();
  root.add(chkGroup);

  function countAt(p, loc) { let n = 0; for (const s of sprites) if (s.p === p && s.loc === loc) n++; return n; }

  function target3(p, loc, k, n) {
    const b = toBoard(p, loc);
    if (loc === 0) {
      const q = slot(p, 0, k, n);
      return { x: q.x, y: R, z: q.y, edge: true };
    }
    if (loc === 25 || n <= 5) {
      const q = slot(p, b, k, n);
      return { x: q.x, y: 0, z: q.y, edge: false };
    }
    // more than five: pile up in layers
    const q = slot(p, b, k % 5, 5);
    return { x: q.x, y: Math.floor(k / 5) * TH, z: q.y, edge: false };
  }
  const tgt = (s) => target3(s.p, s.loc, s.k, countAt(s.p, s.loc));

  function restack() {
    const groups = new Map();
    for (const s of sprites) {
      const key = s.p + ':' + s.loc;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(s);
    }
    for (const list of groups.values()) { list.sort((a, b) => a.k - b.k); list.forEach((s, i) => { s.k = i; }); }
  }

  function setPosition(pos) {
    for (const s of sprites) chkGroup.remove(s.mesh);
    sprites = [];
    for (let p = 0; p < 2; p++) {
      for (let loc = 0; loc <= 25; loc++) {
        for (let k = 0; k < pos[p][loc]; k++) {
          const mesh = new THREE.Mesh(chkGeo, chkMats[p]);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          chkGroup.add(mesh);
          sprites.push({ p, loc, k, mesh, fly: null, x: 0, y: 0, z: 0, edge: false });
        }
      }
    }
    for (const s of sprites) { const t = tgt(s); Object.assign(s, t); place(s, 0); }
    updateLabels();
  }

  function place(s, lift) {
    s.mesh.position.set(s.x, s.y + (lift || 0) + (s.loc === 25 ? RAIL * 1.15 : 0), s.z);
    if (s.edge) s.mesh.rotation.set(Math.PI / 2, 0, 0);
    else s.mesh.rotation.set(0, 0, 0);
  }

  function flyTo(s, toLoc, dur, arc) {
    return new Promise((resolve) => {
      const from = s.mesh.position.clone();
      s.loc = toLoc;
      s.k = 1e6;
      restack();
      s.fly = { t: 0, dur: reduced ? dur * 0.4 : dur, from, arc, done: resolve, spin: (Math.random() - 0.5) * 2 };
    });
  }

  async function moveChecker(p, from, to, hit, dur = 0.45) {
    const s = sprites.filter((v) => v.p === p && v.loc === from).sort((a, b) => b.k - a.k)[0];
    if (!s) return;
    const a = slot(p, toBoard(p, from), 0, 1), b = slot(p, toBoard(p, to), 0, 1);
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    const d = dur * (0.75 + Math.min(1, dist / 12) * 0.6);
    onEvent('lift', { p });
    const flight = flyTo(s, to, d, 0.8 + Math.min(2.4, dist * 0.2));
    if (hit) {
      const victim = sprites.find((v) => v.p === 1 - p && v.loc === 25 - to);
      if (victim) {
        await new Promise((r) => setTimeout(r, d * 1000 * 0.85));
        onEvent('hit', { p });
        shake(0.6);
        await flyTo(victim, 25, 0.55, 2.6);
      }
    }
    await flight;
    updateLabels();
    onEvent(to === 0 ? 'bearoff' : 'land', { p, to });
  }

  // stack count labels for piles over five
  const labels = new THREE.Group();
  root.add(labels);
  const labelTex = new Map();
  function updateLabels() {
    labels.clear();
    const seen = new Set();
    for (const s of sprites) {
      const key = s.p + ':' + s.loc;
      if (seen.has(key) || s.loc === 0) continue;
      seen.add(key);
      const n = countAt(s.p, s.loc);
      if (n <= 5 && !(s.loc === 25 && n > 1)) continue;
      const tk = n + ':' + s.p;
      if (!labelTex.has(tk)) labelTex.set(tk, labelTexture(String(n), s.p === 0));
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex.get(tk), depthTest: false }));
      const t = target3(s.p, s.loc, n - 1, n);
      sp.position.set(t.x, t.y + TH + 0.35 + (s.loc === 25 ? RAIL : 0), t.z);
      sp.scale.set(0.7, 0.7, 0.7);
      sp.renderOrder = 10;
      labels.add(sp);
    }
  }

  // ------------------------------------------------------------ dice
  const diceMats = [0, 1].map((p) => {
    const body = p === 0 ? ['#ffffff', '#e6dcc6'] : ['#c8282e', '#7a0c10'];
    const pip = p === 0 ? '#1b1410' : '#fff6e6';
    return FACES.map((v) => new THREE.MeshPhysicalMaterial({ map: dieFace(v, body, pip), roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.1 }));
  });
  const dieGeo = new THREE.BoxGeometry(DIE, DIE, DIE);
  let dice = [];
  const diceGroup = new THREE.Group();
  root.add(diceGroup);
  const doubleMarks = new THREE.Group();
  root.add(doubleMarks);
  let diceResolve = null;

  function makeDie(p, v, x, z, yaw) {
    const m = new THREE.Mesh(dieGeo, diceMats[p]);
    m.castShadow = true;
    diceGroup.add(m);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiply(FACE_UP[v]);
    m.quaternion.copy(q);
    m.position.set(x, DIE / 2, z);
    return { mesh: m, v, p, used: false, q };
  }

  function clearDice() { diceGroup.clear(); doubleMarks.clear(); dice = []; }

  function rollDice(p, vals) {
    clearDice();
    const rest = diceRest(p, 2);
    const dir = p === 0 ? 1 : -1;
    const dur = reduced ? 0.4 : 1.15;
    dice = vals.map((v, i) => {
      const d = makeDie(p, v, rest[i].x, rest[i].y, (Math.random() - 0.5) * 0.6);
      d.anim = {
        t: 0, dur: dur + i * 0.1,
        from: new THREE.Vector3(rest[i].x - dir * 1.2 + (i ? 0.7 : -0.7), 2.5, dir * (PLAYH / 2 + 1.5)),
        to: new THREE.Vector3(rest[i].x, DIE / 2, rest[i].y),
        axis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
        spin: 14 + Math.random() * 8,
        bounces: 0,
      };
      return d;
    });
    return new Promise((r) => { diceResolve = r; });
  }

  function setDice(p, vals, left) {
    if (!vals || !vals.length) { clearDice(); return; }
    const same = dice.length === 2 && dice[0].p === p && dice[0].v === vals[0] && dice[1].v === vals[1] && !dice.some((d) => d.anim);
    if (!same) {
      clearDice();
      const rest = diceRest(p, 2);
      dice = vals.map((v, i) => makeDie(p, v, rest[i].x, rest[i].y, (i ? 0.15 : -0.1)));
    }
    const remaining = (left || vals).slice();
    const doubles = vals[0] === vals[1];
    if (doubles) {
      const n = remaining.length;
      dice[1].used = n <= 2;
      dice[0].used = n === 0;
      doubleMarks.clear();
      const geo = new THREE.SphereGeometry(0.09, 12, 8);
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i < n ? accent : 0x222222 }));
        m.position.set((rest2(p).x) + (i - 1.5) * 0.3, 0.1, 0.95);
        doubleMarks.add(m);
      }
    } else {
      doubleMarks.clear();
      for (const d of dice) {
        const k = remaining.indexOf(d.v);
        if (k >= 0) { remaining.splice(k, 1); d.used = false; } else d.used = true;
      }
    }
    for (const d of dice) d.mesh.material = d.used ? diceMats[p].map(dim) : diceMats[p];
  }
  const rest2 = (p) => { const r = diceRest(p, 2); return { x: (r[0].x + r[1].x) / 2 }; };
  const dimCache = new Map();
  function dim(m) {
    if (!dimCache.has(m)) { const c = m.clone(); c.color = new THREE.Color(0x6a6058); dimCache.set(m, c); }
    return dimCache.get(m);
  }

  // ------------------------------------------------------------ cube
  const cubeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), []);
  cubeMesh.castShadow = true;
  root.add(cubeMesh);
  const cubeTex = new Map();
  let cube = { value: 1, owner: -1, anim: null, offered: false };
  function cubeMaterials(v) {
    const faces = [2, 4, 8, 16, 32, 64];
    const shown = v === 1 ? 64 : v;
    const order = [faces.find((f) => f !== shown) || 2, 32, shown, 16, 4, 8];
    return order.map((n) => {
      if (!cubeTex.has(n)) cubeTex.set(n, cubeFace(n));
      return new THREE.MeshPhysicalMaterial({ map: cubeTex.get(n), roughness: 0.35, clearcoat: 0.6 });
    });
  }
  cubeMesh.material = cubeMaterials(1);
  { const c = cubeRest(-1); cubeMesh.position.set(c.x, 0.375, c.y); }

  function setCube(value, owner, offeredBy = -1) {
    const tg = offeredBy >= 0 ? { x: TRAYX, y: offeredBy === 0 ? -1.15 : 1.15 } : cubeRest(owner);
    cube = { value, owner, offered: offeredBy >= 0, anim: { t: 0, dur: 0.7, from: cubeMesh.position.clone(), to: new THREE.Vector3(tg.x, 0.375, tg.y) } };
    cubeMesh.material = cubeMaterials(value);
    cubeMesh.rotation.y = owner === 1 ? Math.PI : 0;
  }

  // ------------------------------------------------------------ highlights
  let hl = { sources: [], targets: [], selected: null, p: 0 };
  const hlGroup = new THREE.Group();
  root.add(hlGroup);
  const ringGeo = new THREE.TorusGeometry(R * 1.06, 0.045, 8, 40);
  const ringMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.8, depthWrite: false });
  const ghostMat = [0, 1].map(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false }));
  const trayGlow = new THREE.Mesh(new THREE.PlaneGeometry(TRAYW, PLAYH / 2 - 0.1), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
  trayGlow.rotation.x = -Math.PI / 2;

  function topSprite(p, loc) {
    let best = null;
    for (const s of sprites) if (s.p === p && s.loc === loc && !s.fly && (!best || s.k > best.k)) best = s;
    return best;
  }

  function setHighlights(h) {
    hl = { sources: h.sources || [], targets: h.targets || [], selected: h.selected ?? null, p: h.p ?? 0 };
    hlGroup.clear();
    const set = CHECKERS[chkId] || CHECKERS.classic;
    for (const loc of hl.sources) {
      const s = topSprite(hl.p, loc);
      if (!s) continue;
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.userData = { follow: s, sel: loc === hl.selected };
      hlGroup.add(ring);
    }
    for (const t of hl.targets) {
      if (t.loc === 0) {
        trayGlow.position.set(TRAYX, 0.02, hl.p === 0 ? (PLAYH / 4 + 0.05) : -(PLAYH / 4 + 0.05));
        hlGroup.add(trayGlow);
        continue;
      }
      const n = countAt(hl.p, t.loc);
      const q = target3(hl.p, t.loc, n, n + 1);
      ghostMat[hl.p].color.set(set.sets[hl.p][1]);
      const ghost = new THREE.Mesh(chkGeo, ghostMat[hl.p]);
      ghost.position.set(q.x, q.y, q.z);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(q.x, q.y + TH + 0.02, q.z);
      ring.userData = { pulse: true };
      hlGroup.add(ghost, ring);
    }
  }

  // hint arcs and the trail of the last move
  const arcGroup = new THREE.Group();
  root.add(arcGroup);
  let trail = [];
  function locPoint(p, loc, top) {
    const n = Math.max(1, countAt(p, loc));
    const t = target3(p, loc, top ? n - 1 : n, top ? n : n + 1);
    return new THREE.Vector3(t.x, t.y + TH + (loc === 25 ? RAIL : 0), t.z);
  }
  function arcMesh(a, b, color, opacity) {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.y += 1 + a.distanceTo(b) * 0.25;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.05, 8, false),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 12), tube.material);
    const dir = curve.getTangent(1).normalize();
    tip.position.copy(b);
    tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const g = new THREE.Group();
    g.add(tube, tip);
    return g;
  }
  let hint = [];
  function rebuildArcs() {
    arcGroup.clear();
    for (const s of hint) arcGroup.add(arcMesh(locPoint(s.p, s.from, true), locPoint(s.p, s.to, false), 0xffe27a, 0.9));
    for (const s of trail) {
      const m = arcMesh(locPoint(s.p, s.from, false), locPoint(s.p, s.to, true), s.p === 0 ? 0xffffff : 0xff6a5a, 0.5);
      m.userData.trail = s;
      arcGroup.add(m);
    }
  }
  function setHint(steps, p = 0) { hint = (steps || []).map((s) => ({ ...s, p })); rebuildArcs(); }
  function showTrail(steps, p) { trail = (steps || []).map((s) => ({ ...s, p, t: 0 })); rebuildArcs(); }

  // ------------------------------------------------------------ camera
  function resize() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width || innerWidth);
    H = Math.max(1, r.height || innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(W, H, false);
    frameCamera();
  }

  function frameCamera() {
    const a = areaFn(W, H);
    const portrait = H > W * 1.1;
    const tilt = (portrait ? 58 : 50) * Math.PI / 180;
    camera.aspect = a.w / a.h;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    // binary search the distance at which the board fits the area
    const corners = [];
    for (const x of [OUTER.minX, OUTER.maxX]) for (const z of [OUTER.minY, OUTER.maxY]) for (const y of [0, RAIL]) corners.push(new THREE.Vector3(x - CENTER_X, y, z));
    const dir = new THREE.Vector3(0, Math.sin(tilt), Math.cos(tilt));
    let lo = 5, hi = 120;
    for (let i = 0; i < 30; i++) {
      const d = (lo + hi) / 2;
      camera.position.copy(lookAt).addScaledVector(dir, d);
      camera.lookAt(lookAt);
      camera.updateMatrixWorld();
      let fits = true;
      for (const c of corners) {
        const p = c.clone().project(camera);
        if (Math.abs(p.x) > 0.97 || Math.abs(p.y) > 0.95) { fits = false; break; }
      }
      if (fits) hi = d; else lo = d;
    }
    camera.position.copy(lookAt).addScaledVector(dir, hi);
    camera.lookAt(lookAt);
    camBase.copy(camera.position);
    // the area is the camera's "full" screen; render the whole canvas around it
    camera.setViewOffset(a.w, a.h, -a.x, -a.y, W, H);
    camera.updateProjectionMatrix();
  }

  // ------------------------------------------------------------ frame
  const tmp = new THREE.Vector3();
  function frame(dt) {
    time += dt;
    for (const s of sprites) {
      const t = tgt(s);
      if (s.fly) {
        const f = s.fly;
        f.t += dt;
        const k = Math.min(1, f.t / f.dur);
        const e = easeInOut(k);
        tmp.set(t.x, t.y + (s.loc === 25 ? RAIL * 1.15 : 0), t.z);
        s.mesh.position.lerpVectors(f.from, tmp, e);
        s.mesh.position.y += Math.sin(k * Math.PI) * f.arc;
        s.mesh.rotation.set(Math.sin(k * Math.PI) * 0.4 * f.spin + (t.edge ? (Math.PI / 2) * e : 0), 0, Math.sin(k * Math.PI) * 0.3 * f.spin);
        if (k >= 1) { s.fly = null; Object.assign(s, t); place(s, 0); f.done(); }
      } else {
        s.x += (t.x - s.x) * Math.min(1, dt * 14);
        s.y += (t.y - s.y) * Math.min(1, dt * 14);
        s.z += (t.z - s.z) * Math.min(1, dt * 14);
        s.edge = t.edge;
        const sel = hl.selected != null && s.p === hl.p && s.loc === hl.selected && s === topSprite(hl.p, hl.selected);
        place(s, sel ? 0.35 + Math.sin(time * 4) * 0.05 : 0);
      }
    }
    // rings follow their checkers and pulse
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);
    ringMat.opacity = 0.45 + pulse * 0.5;
    trayGlow.material.opacity = 0.12 + pulse * 0.2;
    for (const m of hlGroup.children) {
      const f = m.userData.follow;
      if (f) {
        const sel = m.userData.sel;
        m.position.set(f.mesh.position.x, f.mesh.position.y + TH + 0.02, f.mesh.position.z);
        m.scale.setScalar(sel ? 1.12 : 1);
      } else if (m.userData.pulse) m.scale.setScalar(0.95 + pulse * 0.1);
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
      d.mesh.position.lerpVectors(a.from, a.to, e);
      d.mesh.position.y = a.to.y + Math.abs(Math.cos(k * Math.PI * 2.5)) * (1 - k) * 2.2 * (k < 0.2 ? 1 : 1);
      const b = Math.floor(k * 2.5 + 0.5);
      if (b > a.bounces && k < 0.9) { a.bounces = b; onEvent('dice', { p: d.p }); }
      if (k < 0.75) {
        d.mesh.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(a.axis, a.spin * dt * (1 - k)));
      } else {
        d.mesh.quaternion.slerp(d.q, Math.min(1, (k - 0.75) / 0.25 * 0.6 + dt * 8));
      }
      if (k >= 1) { d.mesh.quaternion.copy(d.q); d.mesh.position.copy(a.to); d.anim = null; }
    }
    if (!rolling && diceResolve) { const r = diceResolve; diceResolve = null; r(); }
    // cube
    if (cube.anim) {
      const a = cube.anim;
      a.t += dt;
      const k = Math.min(1, a.t / a.dur);
      cubeMesh.position.lerpVectors(a.from, a.to, easeInOut(k));
      cubeMesh.position.y = 0.375 + Math.sin(k * Math.PI) * 1.2;
      cubeMesh.rotation.x = Math.sin(k * Math.PI) * 0.8;
      if (k >= 1) { cube.anim = null; cubeMesh.rotation.x = 0; }
    }
    if (cube.offered) cubeMesh.position.y = 0.375 + 0.15 + Math.sin(time * 4) * 0.1;
    // trail fades
    if (trail.length) {
      let changed = false;
      for (const s of trail) { s.t += dt; if (s.t > 2.6) changed = true; }
      for (const m of arcGroup.children) {
        const tr = m.userData.trail;
        if (tr) m.children[0].material.opacity = tr.t < 2 ? 0.5 : 0.5 * Math.max(0, 1 - (tr.t - 2) / 0.6);
      }
      if (changed) { trail = trail.filter((s) => s.t <= 2.6); rebuildArcs(); }
    }
    for (const m of arcGroup.children) if (!m.userData.trail) m.children[0].material.opacity = 0.6 + pulse * 0.35;
    // camera shake and a slow breathing drift
    camera.position.copy(camBase);
    if (!reduced) camera.position.x += Math.sin(time * 0.25) * 0.15;
    if (shakeT > 0) {
      shakeT = Math.max(0, shakeT - dt);
      const a = shakeS * shakeT * 0.6;
      camera.position.x += (Math.random() - 0.5) * a;
      camera.position.y += (Math.random() - 0.5) * a;
    }
    camera.lookAt(lookAt);
    renderer.render(scene, camera);
  }

  // ------------------------------------------------------------ picking
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function pick(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    // dice and cube first
    const hits = ray.intersectObjects([...dice.map((d) => d.mesh), cubeMesh], false);
    if (hits.length) return hits[0].object === cubeMesh ? { type: 'cube' } : { type: 'dice' };
    const pt = new THREE.Vector3();
    plane.constant = -TH / 2;
    if (!ray.ray.intersectPlane(plane, pt)) return null;
    return pickAt(pt.x + CENTER_X, pt.z, null);
  }

  function screenPos(p, loc) {
    const v = locPoint(p, loc, true);
    v.x -= CENTER_X;
    v.project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }

  function bounds() {
    const a = areaFn(W, H);
    return { x: a.x, y: a.y, w: a.w, h: a.h };
  }

  function shake(s = 1) { if (!reduced) { shakeT = 0.35; shakeS = s; } }

  function setStyle(o) {
    let rebuild = false;
    if (o.board && o.board !== styleId) { styleId = o.board; rebuild = true; }
    if (o.numbers !== undefined && o.numbers !== numbers) { numbers = o.numbers; rebuild = true; }
    if (o.checkers && o.checkers !== chkId) { chkId = o.checkers; buildMaterials(); }
    if (o.accent) { accent.set(o.accent); ringMat.color.set(o.accent); rim.color.set(o.accent); }
    if (o.reducedMotion !== undefined) reduced = o.reducedMotion;
    if (rebuild) buildBoard();
  }

  buildMaterials();

  return {
    kind: '3d', resize, frame, setPosition, moveChecker, rollDice, setDice, setCube, setHighlights, setHint, showTrail,
    pick, screenPos, bounds, shake, setStyle,
    destroy() { renderer.dispose(); },
  };
}

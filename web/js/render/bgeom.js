// Board geometry, picking and the visual styles shared by the 2D and the 3D
// renderer.
//
// Board units: one point is 1 unit wide. The origin is the middle of the
// playing area (the centre of the bar); x grows to the right, y grows towards
// the human player (down on screen in 2D, towards the camera in 3D).
//
// Points use player 0's numbering (the human, light checkers):
//   13 14 15 16 17 18 | bar | 19 20 21 22 23 24   [tray: player 1 off]
//   12 11 10  9  8  7 | bar |  6  5  4  3  2  1   [tray: player 0 off]
// Player 1's point j is player 0's point 25 - j.

export const PW = 1; // point width
export const HALF = 6 * PW; // a half of the board
export const BARW = 1.05;
export const FRAME = 0.5;
export const TRAYW = 1.35;
export const PLAYH = 11; // height of the playing area
export const POINTLEN = 4.55;
export const R = 0.465; // checker radius
export const OFFH = 0.27; // thickness of a borne-off checker seen edge-on

export const LEFT = -BARW / 2 - HALF; // left edge of the playing area
export const RIGHT = BARW / 2 + HALF;
export const TOP = -PLAYH / 2;
export const BOTTOM = PLAYH / 2;
export const TRAYX = RIGHT + FRAME + TRAYW / 2; // centre of the tray
export const OUTER = {
  minX: LEFT - FRAME,
  maxX: RIGHT + FRAME + TRAYW + FRAME,
  minY: TOP - FRAME,
  maxY: BOTTOM + FRAME,
};
export const BOARD_W = OUTER.maxX - OUTER.minX;
export const BOARD_H = OUTER.maxY - OUTER.minY;
export const CENTER_X = (OUTER.minX + OUTER.maxX) / 2;

/** Centre x of point i (player 0 numbering) and whether it is on the bottom row. */
export function pointInfo(i) {
  if (i >= 1 && i <= 6) return { x: BARW / 2 + (6 - i + 0.5) * PW, bottom: true };
  if (i >= 7 && i <= 12) return { x: -BARW / 2 - (i - 7 + 0.5) * PW, bottom: true };
  if (i >= 13 && i <= 18) return { x: -BARW / 2 - (18 - i + 0.5) * PW, bottom: false };
  return { x: BARW / 2 + (i - 19 + 0.5) * PW, bottom: false };
}

/** Convert a location in player p's numbering to player 0's numbering. */
export const toBoard = (p, loc) => (p === 0 || loc === 0 || loc === 25 ? loc : 25 - loc);

/**
 * Centre of the k-th checker (0 = at the edge) of a stack of n on a location.
 * loc uses player 0's numbering for points; 25 = bar and 0 = off are
 * per-player (p). Returns {x, y, flat} where flat marks borne-off checkers
 * (drawn edge-on in the tray).
 */
export function slot(p, loc, k, n) {
  if (loc === 25) {
    // the bar: player 0 waits on the lower half, player 1 on the upper
    const dir = p === 0 ? 1 : -1;
    const step = Math.min(2 * R, (PLAYH / 2 - 1.3 - R) / Math.max(1, n - 1));
    return { x: 0, y: dir * (1.15 + R + k * step), flat: false };
  }
  if (loc === 0) {
    const dir = p === 0 ? 1 : -1;
    return { x: TRAYX, y: dir * (PLAYH / 2 - 0.12 - OFFH / 2 - k * OFFH), flat: true };
  }
  const { x, bottom } = pointInfo(loc);
  const dir = bottom ? -1 : 1;
  const edge = bottom ? BOTTOM : TOP;
  const space = POINTLEN + 0.35 - 2 * R;
  const step = n > 5 ? Math.min(2 * R, space / (n - 1)) : 2 * R;
  return { x, y: edge + dir * (R + 0.03 + k * step), flat: false };
}

/** Where the dice rest for player p (two dice, plus extra for doubles). */
export function diceRest(p, n = 2) {
  const cx = p === 0 ? BARW / 2 + HALF / 2 : -BARW / 2 - HALF / 2;
  const gap = 1.25;
  const out = [];
  for (let i = 0; i < n; i++) out.push({ x: cx + (i - (n - 1) / 2) * gap, y: 0 });
  return out;
}

/** The doubling cube: centred on the tray, or nearer its owner. */
export function cubeRest(owner) {
  return { x: TRAYX, y: owner === -1 ? 0 : owner === 0 ? 1.15 : -1.15 };
}

/**
 * What is at board coordinates (bx, by)?
 * Returns {type:'point', point} | {type:'bar'} | {type:'off'} | {type:'dice'} | {type:'cube'} | null
 */
export function pick(bx, by, diceAt) {
  if (bx >= RIGHT + FRAME * 0.3 && bx <= OUTER.maxX) {
    const c = cubeRest(-1);
    if (Math.abs(by - c.y) < 0.9 && Math.abs(bx - c.x) < 0.9) return { type: 'cube' };
    return { type: 'off' };
  }
  if (Math.abs(bx) <= BARW / 2 + 0.05 && by > TOP && by < BOTTOM) return { type: 'bar' };
  if (diceAt && diceAt.some((d) => Math.hypot(bx - d.x, by - d.y) < 0.8)) return { type: 'dice' };
  if (bx < LEFT - 0.2 || bx > RIGHT + 0.2 || by < TOP - 0.3 || by > BOTTOM + 0.3) return null;
  const bottom = by > 0;
  const ax = Math.abs(bx) - BARW / 2;
  if (ax < 0) return { type: 'bar' };
  const col = Math.min(5, Math.floor(ax / PW));
  let point;
  if (bx > 0) point = bottom ? 6 - col : 19 + col;
  else point = bottom ? 7 + col : 18 - col;
  return { type: 'point', point };
}

// ---------------------------------------------------------------- styles

/** Board styles: frame, playing field, the two point colours. */
export const BOARDS = {
  tournament: {
    name: { en: 'Tournament', sv: 'Turnering' },
    frame: ['#5a2a12', '#3a1808', '#7a3c1c'], field: 'felt_green', pointA: ['#f1e4c4', '#d8c59c'], pointB: ['#8e1f25', '#5e0e12'], trim: '#d6b25c', bar: '#4a200c',
  },
  classic: {
    name: { en: 'Classic wood', sv: 'Klassiskt trä' },
    frame: ['#3c2210', '#25140a', '#5a341a'], field: 'wood_oak', pointA: ['#f3dcae', '#d9b67a'], pointB: ['#4a2814', '#2a1608'], trim: '#e8c66a', bar: '#2e1a0c',
  },
  leather: {
    name: { en: 'Leather', sv: 'Läder' },
    frame: ['#2b1a12', '#170c07', '#4a2c1c'], field: 'leather', pointA: ['#d2a66c', '#a87a44'], pointB: ['#5e1a1a', '#3a0c0c'], trim: '#e0b860', bar: '#20120a',
  },
  marble: {
    name: { en: 'Marble', sv: 'Marmor' },
    frame: ['#2a2a2e', '#141418', '#45454c'], field: 'marble', pointA: ['#2a2a30', '#101014'], pointB: ['#b08a3c', '#7a5c20'], trim: '#c9a24a', bar: '#1c1c20',
  },
  royal: {
    name: { en: 'Royal blue', sv: 'Kungsblå' },
    frame: ['#1c1a30', '#0c0b18', '#34305a'], field: 'felt_blue', pointA: ['#e9d9a6', '#c9b072'], pointB: ['#7a1630', '#4a0a1c'], trim: '#e6c35c', bar: '#141226',
  },
  neon: {
    name: { en: 'Neon night', sv: 'Neonnatt' },
    frame: ['#120a24', '#07040f', '#2a1650'], field: 'neon', pointA: ['#ff3fb4', '#a0107a'], pointB: ['#35f0ff', '#0a7a8a'], trim: '#ff3fb4', bar: '#0d0720', glow: true,
  },
};
export const BOARD_IDS = Object.keys(BOARDS);

/** Checker sets: [light (player 0), dark (player 1)], each [hi, mid, low, rim]. */
export const CHECKERS = {
  classic: { name: { en: 'Ivory & ebony', sv: 'Elfenben & ebenholts' }, sets: [['#fffaf0', '#efe3c8', '#c9b48e', '#a8936a'], ['#5a4a44', '#2a201c', '#0e0a08', '#000000']] },
  redblack: { name: { en: 'Red & black', sv: 'Rött & svart' }, sets: [['#ff8a7a', '#d42b2b', '#7a0c0c', '#4a0606'], ['#5a5a60', '#25252a', '#0a0a0c', '#000000']] },
  marble: { name: { en: 'Marble', sv: 'Marmor' }, sets: [['#ffffff', '#e8e6e2', '#b8b4ae', '#8a867e'], ['#4a5a50', '#1e3a2c', '#0a1a12', '#000000']], veins: true },
  gold: { name: { en: 'Gold & silver', sv: 'Guld & silver' }, sets: [['#fff4c0', '#e6c35c', '#9a7420', '#6a4c10'], ['#ffffff', '#c0c6d0', '#7a808c', '#4a4e58']], metal: true },
  neon: { name: { en: 'Neon', sv: 'Neon' }, sets: [['#d8ffff', '#35f0ff', '#0a8aa0', '#045a6a'], ['#ffd0f0', '#ff3fb4', '#a0107a', '#5a0644']], glow: true },
};
export const CHECKER_IDS = Object.keys(CHECKERS);

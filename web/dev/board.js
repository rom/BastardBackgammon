
import { createBoard2D } from '../js/render/board2d.js';
import { startPosition } from '../js/engine/rules.js';
const qs = new URLSearchParams(location.search);
const opts = { board: qs.get('board') || 'tournament', checkers: qs.get('checkers') || 'classic', accent: '#ffb347', area: (W, H) => ({ x: 10, y: 10, w: W - 20, h: H - 20 }) };
let board;
if (qs.get('view') === '3d') { const m = await import('../js/render/board3d.js'); board = m.createBoard3D(document.getElementById('c'), opts); }
else board = createBoard2D(document.getElementById('c'), opts);
window.board = board;
board.resize();
const pos = startPosition();
pos[0][6] = 3; pos[0][5] = 2; pos[0][13]=4; pos[0][0] = 1; pos[1][25] = 1; pos[1][13] = 4; pos[1][0] = 0; pos[0][24]=2; pos[0][8]=3;
pos[1][6] = 7;
board.setPosition(pos);
board.setCube(2, 0);
board.setDice(0, [5, 3], [3]);
board.setHighlights({ p: 0, sources: [13, 8], selected: 8, targets: [{ loc: 5 }, { loc: 3, label: '5' }] });
board.setHint([{ from: 24, to: 18 }], 0);
let last = performance.now();
function loop(t) { board.frame(Math.min(0.05, (t - last) / 1000)); last = t; requestAnimationFrame(loop); }
requestAnimationFrame(loop);
addEventListener('resize', () => board.resize());
if (qs.get('roll')) setTimeout(() => board.rollDice(1, [6, 6]), 300);

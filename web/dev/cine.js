// Development page: play one cinematic full-screen.
// URL params: type, characterId, playerId, sceneId, level, lang
import { playCinematic } from '../js/art/cinematics.js';

const q = new URLSearchParams(location.search);
const box = document.getElementById('cine');
const c = playCinematic(box, {
  type: q.get('type') || 'intro',
  characterId: q.get('characterId') || undefined,
  playerId: q.get('playerId') || 'max',
  sceneId: q.get('sceneId') || undefined,
  level: +(q.get('level') || 1),
  lang: q.get('lang') || 'en',
  stats: { xp: 1200, stamina: 14, strength: 9, score: 23450 },
});
c.promise.then(() => { document.title = 'done'; });

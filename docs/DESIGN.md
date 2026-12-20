# Bastard Backgammon: design and architecture

Bastard Backgammon is a single static Go binary that serves a browser game.
Everything the player sees and hears (characters, venues, boards, checkers,
dice, music and sound effects) is generated in the browser at run time; there
are no image or audio asset files apart from a favicon.

```
 browser (phone, tablet, desktop, 4K TV, or a frame in the Arcade launcher)
 ┌──────────────────────────────────────────────────────────────────────┐
 │ index.html + css/main.css                                            │
 │ js/main.js ── boot, frame loop, keyboard / gamepad routing           │
 │   ├─ ui/screens.js   title, campaign map, quick match, demo, top 10, │
 │   │                  settings, help, pause, results                  │
 │   ├─ game.js         one match: rolls, cube, human input, AI, tricks │
 │   │    ├─ engine/rules.js     backgammon rules, 3 variants (pure)    │
 │   │    ├─ engine/ai.js        evaluator, 6 skills, 1-ply look-ahead  │
 │   │    └─ engine/campaign.js  40 levels, bosses, XP / stamina / str. │
 │   ├─ render/board2d.js | board3d.js (three.js)  ← render/bgeom.js    │
 │   ├─ render/surfaces.js                 procedural felt/wood/marble  │
 │   ├─ art/characters.js, cinematics.js   SVG actors, film sequences   │
 │   ├─ art/scenes.js                      animated canvas venues       │
 │   ├─ audio/engine.js, music.js, sfx.js  Web Audio synthesis          │
 │   ├─ i18n.js + i18n/{en,sv}.json, settings.js, api.js, arcade.js     │
 └──────────────┬───────────────────────────────────────────────────────┘
                │ HTTP(S): GET /, /api/config, /api/scores; POST /api/scores
 ┌──────────────┴───────────────────────────────────────────────────────┐
 │ backgammon (Go)                                                      │
 │  cmd/backgammon      wiring, signals (TERM, HUP = reload TLS)        │
 │  internal/config     defaults < JSON file < BACKGAMMON_* env < flags │
 │  internal/server     static files (go:embed), API, headers, gzip,    │
 │                      rate limit, client IP from trusted proxies, TLS │
 │  internal/scores     top 10 per difficulty + overall, atomic file    │
 │  internal/sandbox    no_new_privs, capabilities, Landlock, seccomp   │
 └──────────────────────────────────────────────────────────────────────┘
```

## Principles

- **The server is small and boring.** It serves files, keeps the top-10
  lists and checks scores for plausibility. All game logic runs in the
  browser, so the server has almost no attack surface and no per-player
  state. See [SECURITY.md](SECURITY.md).
- **No build step on the client.** Plain ES modules, loaded directly. The
  only third-party code is three.js (vendored, minified, MIT).
- **Deterministic core.** The rules engine is pure JavaScript without DOM
  access and with a seeded RNG (mulberry32), so the same code is used by the
  game, the AI and the Node unit tests.
- **Generated art.** Characters are layered SVG with a skeleton of groups
  that an animation loop drives; venues are layered Canvas 2D paintings
  cached per size; the board is painted once per style and size (and used
  as the texture of the 3D board); music is scheduled note by note with the
  Web Audio API.
- **Works anywhere.** The root font size follows the viewport, so the same
  layout scales from a phone in portrait to a 4K television. Keyboard,
  mouse, touch and gamepad all drive the same logical actions.

## Rules engine (`web/js/engine/rules.js`)

Positions are stored per player in that player's own numbering: points
1–24 counted from the player's home, 25 is the bar and 0 is borne off. A
position is `[counts0, counts1]`, two arrays of 26 counts, so "point 6 for
me" is always index 6 and mirroring a position is a reversal.

- `legalPlays(pos, p, dice)` generates every complete play (sequence of
  single steps). It enforces the two classic constraints: use both dice if
  at all possible, and if only one can be used, the larger one. Doubles are
  searched in non-increasing source order and a visited set de-duplicates
  equal results, so even 6-6 positions stay fast.
- A match state (`newMatch`) holds the position, dice, the steps played so
  far (for undo), the doubling cube (value, owner, a pending offer), the
  match score, the Crawford flag and the result of the last game.
  `openingRoll`, `roll`, `offerDouble` / `answerDouble`, `step`, `undo`,
  `endTurn` and `resign` move it through the phases
  `opening → roll → (doubled) → move → … → gameover / matchover`.
- Scoring: single, gammon (×2) and backgammon (×3) times the cube; a dropped
  double scores the cube value. The game after a player reaches match point
  minus one is the Crawford game, with no doubling.
- Variants: **classic**, **nackgammon** (one checker from the midpoint and one from the
  six-point start on the opponent's 2-point instead) and **hypergammon** (three checkers each,
  on the opponent's 1-, 2- and 3-points).

## Computer players (`web/js/engine/ai.js`)

The evaluator scores a position in pip-equivalents for the side to move:
race (pip count), the number of checkers borne off, made points weighted by
where they are (the 5-, 4-, 7- and bar points most), primes, anchors in the
opponent's home, checkers on the bar, and **exposure**: for every blot, the
number of the 36 rolls that hit it, which is weighted by how far back the
blot would be sent. Pure races switch to a race-only evaluation.

Six skills: **super easy** plays a random legal move, **easy** and
**normal** take the best evaluation plus uniform noise (±14 and ±6 pips; easy
also uses a simpler evaluator),
**hard** plays the best evaluation, **super hard** re-ranks the six best
candidates by averaging the opponent's best reply over all 21 rolls, and
**insane** does the same for twelve. Cube decisions use a logistic win
probability from the evaluation, the match score and the cube's value, with
take and double thresholds that tighten with skill. Unit tests check that
each level beats the one below.

## Campaign (`web/js/engine/campaign.js`)

Forty levels in eight venues (five levels each): a seaside garden, a corner
café, a living room, a game room, a courtyard garden, the Crooked Pip pub, a
night club and a penthouse rooftop. Each level has a fixed variant, match
length (1 point early on, up to 7 for the megaboss) and an AI skill derived
from the chosen difficulty, getting one notch sharper every 13 levels. The
cube joins from level 3.

Bosses cheat. **Fast Eddie Gammon** (level 10) uses loaded dice that favour
high numbers, **Madame Doublet** (20) rolls doubles far too often, **Don
Fumo** (30) blows smoke that hides your move highlights and loads his dice
too, and **King Bastardo** (40) has loaded dice and lucky doubles together.

A run has three lives. Winning a level adds a score (match points,
gammons, level and boss bonus, times the difficulty multiplier ×0.5 … ×3 and
the strength bonus), XP (ranks from *Fresh Meat* to *The Bastard*), +1
stamina and +1 strength. Stamina sets the energy for the player's own dirty
tricks each match (hint, nudge a die up by one, re-roll, jinx the opponent's
next roll); strength adds +1% per point to every level score, up to +50%.
When the run ends (finished or out of lives) the total goes to the top 10.

## Rendering

`render/bgeom.js` defines the board in world units (point width, bar,
frame, bear-off tray), where each checker goes on a point (stacks of more
than five overlap), where the dice and the cube rest, and the inverse
mapping from a board coordinate to a point, the bar, the tray, the dice or
the cube. It also holds the board styles (tournament, classic wood,
leather, marble, royal blue, neon night) and checker sets (ivory & ebony,
red & black, marble, gold & silver, neon).

Both renderers implement the same interface (`setPosition`,
`moveChecker`, `rollDice`, `setDice`, `setCube`, `setHighlights`,
`setHint`, `pick`, `screenPos`, `setStyle`, `shake`, `frame`), so the player
can switch between 2D and 3D in the middle of a match (key **V**).

- **2D** paints the board once per size (frame with bevels and brass
  hinges, felt or wood field, points with grain and shading, point
  numbers) and draws pre-rendered checker sprites with soft shadows,
  checkers flying in an arc with a lift and a bounce, tumbling dice with
  pips, the doubling cube, pulsing target rings labelled with the die they
  use, and a hint trail.
- **3D** uses three.js: the same painted board as the field texture, raised
  rails, lathe-turned checkers with grooves, rounded dice that tumble and
  land on the right face, the cube, a warm key light with soft shadows and
  an accent rim light. The camera fits the board into the free area of the
  screen at any aspect ratio.

Behind the board, `art/scenes.js` paints the venue (parallax layers cached
per size, with animated elements such as waves, fans, candles, fireplaces,
neon, traffic and crowds, optionally pulsing with the music's beat), and
the opponent sits between the venue and the table, reacting to the game.

## Characters and film sequences

`art/characters.js` exports the roster: 3 player avatars, 36 regular
opponents (one per non-boss level), the three bosses and the megaboss, with
names, titles, biographies and quotes in both languages (greetings, rolls,
plays, hits, being hit, doubles, takes, drops, wins, losses, taunts and
thinking). Each character is an SVG actor with a skeleton of groups (torso,
neck, head, arms, hands, eyes, lids, brows, mouth shapes) driven by one
shared animation ticker: breathing, blinking, eye saccades, moods that
blend, visemes for speech, and gestures (enter, think, roll the dice cup,
move a checker, slam, taunt, win, lose, celebrate). Bosses add effects such
as shark-fin shimmer, sequins, cigar smoke or flames and a crown.

`art/cinematics.js` plays the film sequences (intro, level intro, boss
intro, boss defeat, megaboss intro, finale with fireworks and credits,
game over) with letterboxing, camera moves, cuts, depth of field, subtitles
and dice-and-checker particles. Every sequence can be skipped and can be
switched off in the settings.

## Audio

`audio/engine.js` owns one `AudioContext` with music and effects buses, a
generated-impulse reverb and a master compressor; it is created lazily and
unlocked on the first gesture. `audio/music.js` composes a different track
for each of the 40 levels from the level and the venue (bossa, bolero, cha-
cha-chá, salsa, mambo, rumba, cumbia, merengue, jazz, house …) plus menu,
boss, megaboss, victory, defeat, demo and credits themes, scheduled with a
look-ahead clock and crossfaded. Intensity rises as a match gets close.
`audio/sfx.js` synthesises every effect: dice rattling in the cup and
tumbling on the board, checkers clacking, lifting, bearing off, hits, the
double, take and drop, fanfares and crowd cheers.

## Internationalisation

UI strings live in `web/i18n/en.json` and `web/i18n/sv.json` (flat keys,
`{name}` placeholders, English fallback). Generated content (character
names and quotes, scene names, board styles, music titles) carries
`{en, sv}` objects. The language comes from the player's choice, then the
server's `default-language`, then the browser.

## Settings

Stored in `localStorage` (`bb.settings.v1`): language, 2D/3D, board style,
checker set, point numbers, theme and accent colour, text size, graphics
quality, game speed, move highlighting, auto-play of forced moves, auto-roll,
film sequences, reduced motion, music and effect volumes, mute and the key
bindings (two keys per action). The campaign is saved as `bb.run.v1`. The
server's command line or config file supplies the defaults.

## Server

See [INSTALL.md](INSTALL.md) for every option and [SECURITY.md](SECURITY.md)
for the hardening. Scores are kept in `<data-dir>/scores.json` (top 10 per
difficulty and overall), written atomically. A score is accepted only if it
is plausible for the level reached and the time played, from the same
origin, within the rate limit.

## Arcade launcher

The game fits [rom/arcadelauncher](https://github.com/rom/arcadelauncher)
as is: it takes `-listen`, `-port`, `-data-dir` and `-trusted-proxies`,
answers `/healthz`, serves its client from `/`, exposes
`/api/scores?difficulty=all` in the launcher's format and POSTs scores to
`/api/scores`, which the launcher's bridge detects as the end of a round.
Inside the launcher's frame the game shows **Exit to arcade** in its menus
(posting the bridge's `exit` message), and holding Esc also returns to the
launcher. `deploy/arcade/arcade-entry.json` is the catalog entry with the
key mapping for the launcher's virtual buttons.

## Tests

- `go test ./...`: configuration, score validation and storage, HTTP
  handlers and headers, sandbox filter construction.
- `node --test web/js/engine/*.test.mjs`: starting positions, entering from
  the bar, hitting, the both-dice and larger-die rules, bearing off,
  gammons, the cube and the Crawford rule, undo, complete AI games in every
  variant, AI strength ordering and speed.
- `scripts/screenshots.mjs`: drives the real game in headless Chromium and
  writes the README screenshots.

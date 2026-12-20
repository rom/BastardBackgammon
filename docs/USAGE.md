# Playing Bastard Backgammon

Start the server (see [INSTALL.md](INSTALL.md)) and open it in a browser,
for example <http://localhost:8080/>. Phones, tablets, desktops and TVs are
all supported; use **Settings → Look → Full screen** or press **F** for full
screen. On a phone you can also "Add to home screen".

## Main menu

| Entry | What it does |
|-------|--------------|
| Continue | resume the campaign where you left it (saved in the browser) |
| New campaign | choose a player, your name and a difficulty, then start at level 1 |
| Quick match | one match against the computer or a friend on the same screen, any variant, match length, cube on or off, difficulty, opponent and venue |
| Top 10 | best campaign scores, overall and per difficulty |
| Settings | language, look, sound, keys |
| Help | basics, the full rules, variants, the campaign and the controls |
| Demo | watch two computer players; it also starts by itself after a minute on the title screen |
| Exit to arcade | only shown inside the Arcade launcher |

**Language**: everything (menus, help, characters' lines, film subtitles,
song titles) is available in English and Swedish. Tap a **flag** in the top
right corner of any menu screen to switch; during a match, the flag button
in the top bar switches language without interrupting the game. The language
is also under **Settings → Game → Language**. The choice is remembered in
the browser; the server's `default-language` decides the first visit.

## Playing a turn

You play the **light checkers** and move them counter-clockwise towards your
home board in the bottom right corner (points 1–6); the opponent at the top
moves the other way.

1. **Roll**: press the Roll button, **R**, **Enter**, or tap the board. With
   *Auto-roll* on (the default) the dice are rolled for you whenever you
   cannot double anyway.
2. **Move**: tap a glowing checker, then one of the glowing targets. Each
   target shows the die it uses. Tapping the selected checker again plays it
   with the larger die. With the keyboard, **← →** choose the checker,
   **↑ ↓** the target and **Enter** moves.
3. Play every die you can (the game only offers legal moves). **Undo**
   (**U** / Backspace) takes back a move; **Done** (**E**) ends the turn,
   or it ends by itself when *Play forced moves automatically* is on.

**V** switches between the 2D and 3D board, also in the middle of a match.
The pip counts are shown next to the players' names at the top.

### The doubling cube

Before you roll you may offer a **double** (**X** or the Double button).
The opponent takes (the game is worth twice as much and they own the cube)
or drops and gives you the current value. When the computer doubles you,
choose **Take** or **Drop**. No doubling in the Crawford game.

## Dirty tricks

In the campaign (and in quick matches against the computer) you get energy
(⚡) each match, more with higher stamina.

| Trick | Cost | Key | Effect |
|-------|------|-----|--------|
| 💡 Hint | 1 | H | shows the best play for your roll |
| 👆 Nudge | 2 | 2 | turns one unplayed die up by one pip (a 6 stays a 6) |
| 🎲 Re-roll | 3 | 3 | rolls your dice again before you move |
| 🧿 Jinx | 3 | 4 | the opponent rolls twice next turn and must take the worse roll |

## Variants

- **Backgammon**: the standard game with fifteen checkers each.
- **Nackgammon**: two more checkers start on the opponent's 2-point, so
  games are longer and more tactical.
- **Hypergammon**: three checkers each, starting deep in the opponent's
  home board. Fast and full of hits.

## The campaign

Forty levels in eight venues: the seaside garden, the corner café, the
living room, the game room, the courtyard garden, the Crooked Pip pub, the
night club and the penthouse rooftop. Matches grow from 1 point to 7 points;
the cube joins from level 3.

Bosses cheat: **Fast Eddie Gammon** (level 10) loads his dice, **Madame
Doublet** (20) rolls doubles far too often, **Don Fumo** (30) blows smoke
that hides your move highlights, and **King Bastardo** (40) does it all.

Every win raises your XP (rank), stamina (energy for dirty tricks) and
strength (+1% per point on every level score, up to +50%); every loss costs
one of three lives. When the run ends (or you beat level 40) your score is
sent to the top 10. **Menu → End campaign** ends a run early.

Difficulties: Super easy, Easy, Normal, Hard, Super hard and Insane. They
change how well the opponents play (from random moves to looking ahead at
every possible reply) and multiply your score (×0.5 to ×3).

## Controls

| Action | Keyboard (default) | Gamepad |
|--------|--------------------|---------|
| Previous / next checker | ← → or A D | D-pad / stick left-right |
| Next / previous target | ↑ ↓ or W S | D-pad / stick up-down |
| Move (or roll) | Enter, Space | A |
| Roll | R | RB |
| Double | X | X |
| Undo | U, Backspace | B |
| Done | E | |
| Hint, Nudge, Re-roll, Jinx | H, 2, 3, 4 | LB = hint |
| 2D / 3D | V | Y |
| Menu / pause, back | Esc | Start |
| Help | F1, / | Select |
| Full screen | F | |

Every key can be changed in **Settings → Keys** (two keys per action). In
menus the arrow keys move between buttons and Enter chooses. Any key or tap
skips a film sequence and ends the demo.

## Settings

- **Game**: language (English or Swedish, with flags), default difficulty,
  game speed, move highlighting, auto-play of forced moves, auto-roll, film
  sequences, reset, delete the saved campaign.
- **Look**: 2D/3D, board (tournament, classic wood, leather, marble, royal
  blue, neon night), checkers (ivory & ebony, red & black, marble, gold &
  silver, neon), point numbers, theme (Bastard, Sunset, Tropical, Noir,
  Neon, Classic green, High contrast), accent colour, text size, graphics
  quality, reduced motion, full screen.
- **Sound**: music and effects volume, mute, the title of the current song.
- **Keys**: remap every action.

Settings are stored in the browser. The server operator can set the
defaults (language, difficulty, variant, match length, doubling cube, view,
theme, checker set, volumes, demo delay) on the command line or in the
config file.

## Inside the Arcade launcher

When the game runs inside [the Arcade launcher](https://github.com/rom/arcadelauncher),
the menus show **Exit to arcade**, holding **Esc** returns to the launcher,
the launcher's key and gamepad mapping applies, and finished campaign runs
appear in the launcher's hall of fame.

# Bastard Backgammon

**Roll dirty. Bear off clean.** Backgammon with attitude: forty levels in
eight venues, 43 hand-animated characters, four cheating bosses, the
doubling cube, dirty tricks, 2D and 3D boards, procedural music for every
level, English and Swedish. One small, hardened Go server; the whole game
runs in the browser on phones, tablets, desktops and 4K TVs, standalone or
inside the [Arcade launcher](https://github.com/rom/arcadelauncher).

![Title screen](docs/images/title.jpg)

| | |
|---|---|
| ![3D board](docs/images/game-3d.jpg) | ![2D board](docs/images/game-2d.jpg) |
| 3D board in the seaside garden | the same match in 2D |
| ![Nackgammon in the club](docs/images/nackgammon-club.jpg) | ![Hypergammon on the rooftop](docs/images/hypergammon-city-night.jpg) |
| Nackgammon at the night club, marble board, gold & silver | Hypergammon on the penthouse rooftop, neon board |
| ![Living room](docs/images/living-room.jpg) | ![Game room](docs/images/game-room.jpg) |
| the living room | the game room |
| ![Boss intro](docs/images/boss-intro.jpg) | ![Boss intro, later](docs/images/boss-intro-2.jpg) |
| boss film sequence: Madame Doublet, Queen of Doubles | |
| ![Campaign map](docs/images/campaign-map-boss.jpg) | ![New campaign](docs/images/new-campaign.jpg) |
| the road to the Bastard: 40 levels | choose your player and difficulty |
| ![Top 10](docs/images/top10-sv.jpg) | ![Help](docs/images/help-sv.jpg) |
| top 10 (Swedish) | online help (Swedish) |
| ![Settings](docs/images/settings-sv.jpg) | ![Demo on a 4K TV](docs/images/demo-4k.jpg) |
| settings: boards, checkers, themes, keys | demo mode on a 4K screen |

<p align="center"><img src="docs/images/phone-title.jpg" width="230" alt="Phone, title"> <img src="docs/images/phone-game.jpg" width="230" alt="Phone, in game"></p>

## Features

- **Real backgammon**: legal-move generation with the both-dice and
  larger-die rules, hitting and entering from the bar, bearing off, gammons
  and backgammons, the doubling cube with take/drop, match play with the
  Crawford rule, undo. Variants: **Backgammon**, **Nackgammon** and
  **Hypergammon**.
- **Campaign**: 40 levels in 8 venues (seaside garden, corner café, living
  room, game room, courtyard garden, pub, night club, penthouse rooftop),
  a boss every ten levels and **King Bastardo**, the megaboss, at level 40.
  Bosses cheat: loaded dice, endless doubles, smoke in your eyes.
- **You grow**: every won level raises **XP** (ranks from *Fresh Meat* to
  *The Bastard*), **stamina** (energy for dirty tricks: hint, nudge, re-roll,
  jinx) and **strength** (bonus on every score). Three lives per run.
- **Six difficulties**: super easy, easy, normal, hard, super hard and
  insane (look-ahead over every reply), with score multipliers ×0.5 … ×3.
- **Top 10** per difficulty and overall, kept by the server.
- **Characters**: 43 detailed SVG characters with skeletal animation,
  moods, lip-sync, gestures (shaking the dice cup, slamming checkers,
  taunting) and hundreds of lines in English and Swedish; film sequences
  for the intro, every level, bosses, the finale and game over.
- **English and Swedish**: follows the browser, or pick a flag in the top
  right corner or in Settings.
- **2D and 3D**: a painted Canvas 2D board and a three.js board with
  turned checkers, tumbling dice and soft shadows; switch any time with
  **V**. Six board styles, five checker sets, seven colour themes.
- **Music and sound**: a different procedurally composed track for each of
  the 40 levels plus menu, boss, victory and credits themes; synthesised
  dice, checker, cube and crowd effects.
- **Quick match** against any opponent or a friend on the same screen, and
  a **demo mode** that starts by itself on the title screen.
- **Settings**: remappable keys, colours and themes, text size, quality,
  speed, volumes, reduced motion; gamepad support.
- **Online help** with the rules, the variants, the campaign and the
  controls.
- **Responsive**: phones in portrait, tablets, desktops, ultra-wide and 4K TV.

## Quick start

```bash
make build
```

```bash
bin/backgammon -port 8080
```

Then open <http://localhost:8080/>. Every option can be set on the command
line, in a JSON config file or with `BACKGAMMON_*` environment variables:

```bash
bin/backgammon -config configs/backgammon.json -print-config
```

```bash
BACKGAMMON_PORT=9000 bin/backgammon -default-language sv -default-difficulty hard
```

TLS with a self-signed certificate or Let's Encrypt:

```bash
scripts/gen-selfsigned-cert.sh -o tls
```

```bash
sudo scripts/letsencrypt.sh -d game.example.com -m admin@example.com -w /var/lib/backgammon-acme
```

Production install as a hardened systemd service:

```bash
sudo scripts/install.sh
```

## Documentation

- [docs/USAGE.md](docs/USAGE.md): how to play, controls, settings.
- [docs/INSTALL.md](docs/INSTALL.md): building, every configuration option,
  ports, TLS, systemd, SELinux, AppArmor, nginx, the Arcade launcher, API.
- [docs/DESIGN.md](docs/DESIGN.md): architecture, rules engine, AI,
  campaign, rendering, characters, audio.
- [docs/SECURITY.md](docs/SECURITY.md): threat model and hardening
  (Landlock, seccomp, capabilities, no_new_privs, systemd sandboxing,
  SELinux and AppArmor policies, HTTP headers, rate limits).

## Arcade launcher

`deploy/arcade/arcade-entry.json` is a ready catalog entry for
[rom/arcadelauncher](https://github.com/rom/arcadelauncher): the launcher
starts `backgammon -listen {address} -port {port} -data-dir {data}`, checks
`/healthz`, reads the hall of fame from `/api/scores?difficulty=all` and
maps its virtual buttons to the game's keys. Inside the launcher the menus
offer **Exit to arcade**, and holding Esc returns to the launcher.

## Development

```bash
make test
```

runs the Go tests and the rules/AI tests (`node --test`). Developer preview
pages live in `web/dev/` (board, characters, scenes, film sequences, audio):
run the server with `-web-dir web` and open e.g.
`http://localhost:8080/dev/board.html?view=3d`.
`make screenshots` regenerates the images in `docs/images/`.

## License

GNU General Public License v3.0, see [LICENSE](LICENSE). three.js © its
authors (MIT).

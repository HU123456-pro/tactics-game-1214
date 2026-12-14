# Ashen Banner Tactics

A complete, original turn-based tactics game for the desktop browser.
Command five heroes — Bram the Knight, Sera the Cavalry, Wren the Archer,
Ivo the Mage and Mina the Cleric — across a river crossing and a besieged
fort against raiders, hexers, brutes and Ghor the Ashen. Every unit shows
its move range in blue and weapon range in red; the combat forecast spells
out damage, hit chance and the counterattack before you commit. Forest and
hills grant defence, the fort heals, archers cannot counter up close, and
when your phase ends the enemy AI hunts your weakest hero. Rout every
enemy to win; survivors level up for the next battle.

Built for the make.fun bounty **“Make the best turn-based tactics game”**
(`best-turn-based-tactics-game-20261213-1600`, 100 USDC across 50 places).

## Play

Serve the `game/` folder with any static HTTP server and open it in a
desktop browser — no build step, no network requests, no assets to load.
All art and sound are drawn and synthesised in code.

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

## Controls

| Input | Action |
| --- | --- |
| Click ally → blue tile → red-ringed foe | Select, move, attack |
| Click green-ringed ally (Cleric) | Mend for 14 HP |
| **W** | Wait (end the selected unit's turn) |
| **E** | End your phase — the enemy moves |
| **Tab** | Cycle to the next ready unit |
| Arrow keys + **Enter** | Move the cursor and command |
| **Esc** | Cancel selection / undo an uncommitted move |
| **H** · **P** · **M** · **R** | Help · pause · mute · restart battle |

The turn-order strip (top right) ranks every living unit by speed; acted
allies dim. Terrain matters: forest and hill +2 DEF, fort +3 DEF and
heals 4 HP a turn, the river is impassable except at the bridge.

## How it is built

- `game/index.html` — page shell; the game is ES modules under `game/src/`.
- `game/src/world.js` — grid movement (Dijkstra over terrain costs),
  attack ranges, combat with counters/criticals, healing, enemy AI.
- `game/src/units.js` — the ten unit classes, terrain table, two maps.
- `game/src/render.js` — canvas art: terrain, unit tokens, range overlays,
  turn order, unit card, forecast and battle log.
- `game/src/audio.js` — WebAudio-synthesised hits, horns and chimes.
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=cover` etc.).
- `main.ts` — hand-in program (Node 22): copies `game/` and `screenshots/`
  to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via
  `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game in a browser.

Screenshot scenes are staged deterministically with
`?shot=cover|enemy|heal|victory&seed=7`, freezing the real world on the
bridgehead forecast, mid enemy phase, the cleric's mend, and the victory
tally — the four frames in `screenshots/` are browser renders of exactly
those scenes.

## Verify the hand-in locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/HU123456-pro/tactics-game-1214/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/HU123456-pro/tactics-game-1214/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

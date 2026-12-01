# STARSHATTER — Kestrel-9 Harvest Run

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/0xDsky/starshatter-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/0xDsky/starshatter-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

A neon arcade harvester for [make.fun's best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). You pilot **Kestrel-9** through a crystal field swarming with drones: harvest the shards, chain them fast to raise the multiplier to **x8**, and shatter the swarm — or spend a nova bomb and clear the whole screen at once.

## How to play

| Control | Action |
|---|---|
| WASD / arrow keys | Fly Kestrel-9 |
| Mouse | Aim the harvester beam |
| Click / SPACE | Fire pulse shots |
| X | Nova bomb (clears the screen) |
| M | Mute |
| R | Fly again after game over |

- **Shards** are worth 10 points times your chain. Every shard you collect raises the chain by one, up to x8 — but the chain only lives 4 seconds, so keep collecting or it falls back to x1.
- **Drones** come in three kinds: slow **drifters**, weaving **weavers**, and **hunters** that chase you. Destroying one spills its shards.
- **Waves** escalate: more drones, faster fire, new types. Clear a wave for a 250-point bonus and an extra nova bomb.
- You have **3 lives**. A hit costs a life and resets your chain. Game over shows your final score, wave reached, and best chain.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: `game/` is plain static files, and the
game runs from any static server. Sounds are synthesized live with WebAudio —
there are no audio files.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## Screenshots

![Title screen](screenshots/1-title.jpg)
![Mid-fight on wave 2](screenshots/2-play.jpg)
![Wave 5 frenzy at chain x8](screenshots/3-frenzy.jpg)
![Game over with final score](screenshots/4-gameover.jpg)

## Layout

- `main.ts` — the hand-in program: copies the game and screenshots, writes the dossier.
- `serve.ts` — a tiny static server for local play-testing.
- `game/index.html` — the page shell: one canvas, one module script.
- `game/src/config.js` — tuning and constants.
- `game/src/random.js` — the seeded random source.
- `game/src/input.js` — keyboard and mouse, in canvas coordinates.
- `game/src/audio.js` — synthesized sound effects, no audio files.
- `game/src/entities.js` — the things that fly, and how they move.
- `game/src/waves.js` — the wave director and its escalation.
- `game/src/collisions.js` — every hit, and what it pays.
- `game/src/render.js` — everything the eye sees, HUD included.
- `game/src/shots.js` — staged states for screenshots, plus the autopilot.
- `game/src/main.js` — the game itself: state, loop, and rules.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see [LICENSE](LICENSE).

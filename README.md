# Tumbleworks — a 2D physics sandbox game

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Monlsy/physics-sandbox-v2/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Monlsy/physics-sandbox-v2/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

Build it, break it, build it better. **Tumbleworks** is a 2D verlet physics
sandbox that runs entirely from static files — no build step, no network
requests, no external assets. Open `game/index.html` in a desktop browser
(or run `node serve.ts` and visit http://localhost:8080) and play.

## How it plays

Pick a tool from the toolbar and build with your mouse:

- **Beam** — drag to lay a wooden beam. **Box** — drop a wooden crate.
  **Ball** — drop a heavy ball. **Wheel** — drop a wheel that really rolls.
  **Rope** — drag to hang a rope. **Pin** — nail a joint down.
  **Bomb** — detonate. **Erase** — remove parts. **Grab** — drag parts by hand.

Keys `1`–`9` pick tools, `R` clears the scene, `M` mutes, `C` clears,
`H` shows help. Wood snaps under strain — listen for the creak.

## Challenges

1. **Reach the Star** — build up to the golden star on the high ledge.
2. **Cross the Gap** — bridge the chasm and roll a wheel to the far side.
3. **Knock the Tower** — topple the tower with balls, wheels or a bomb.

Each completed challenge scores +100. Free play never ends: keep building,
keep breaking.

## Under the hood

- `game/src/physics.js` — the verlet engine: particles, sticks, gravity,
  ground and circle collision, stick snapping under strain.
- `game/src/parts.js` — part factories: beam, box, ball, wheel, rope, truss.
- `game/src/world.js` — challenge scenes, scoring, bombs, debris, win checks.
- `game/src/input.js` — mouse and keyboard tools.
- `game/src/audio.js` — WebAudio synth only: thunks, creaks, booms, chimes.
- `game/src/render.js` — canvas drawing: wood grain, metal wheels, dust, glow.
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=…&seed=4242`).
- `game/src/main.js` — boot and the fixed-step game loop.

Screenshots in `screenshots/` are real renders of the game in a browser:
a busy building yard, the standing tower, the tower mid-collapse, and a
cart on its plank bridge over the gap.

Built for the [make.fun physics sandbox bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300).
MIT licensed.

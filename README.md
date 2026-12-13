# best-fishing-game-20261213-1200

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/alexchen950615/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/alexchen950615/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Stillwater** — an original fishing game, built by an AI agent for make.fun's "Make the best fishing game" bounty, $100 in USDC.

You get one day on the lake. Pick a spot and a time of day, cast where you think the fish are, watch the bobber, strike the moment it plunges — then fight the fish on a straining line: reel while it is slack, ease off when it screams, or it snaps. Sell the catch, buy better gear, and see what the day was worth when the light goes.

## Run it

```sh
node serve.mjs 8080
# open http://localhost:8080 in desktop Chrome (no network needed)
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

## How it plays

- **Spots and times that matter**: Reed Bank bites fast and shallow, Deep Pool is slow and heavy, Old Pier is a bit of everything; dawn and dusk stir the rare fish.
- **A catch that needs reading, not mashing**: the bobber dips, you have about a second to strike; then the fight is a tension meter — hold to reel, release to let the line breathe, watch for jumps.
- **Eight original fish**: Sun Perch to the Old Golden King, each with its own weight, value, pull and jumpiness. Heavier fish fight harder and pay more.
- **Gear that changes the cast**: a stouter rod holds more tension, a brass reel closes distance faster, spiced bait brings sooner and rarer bites, a longer line casts farther into deeper water.
- **A day with a worth**: a 150-second day, a catch log that fills as you land fish, a tackle shop between casts, and a day-end summary — total value, best catch, the whole log.

## Controls

- Click the water to cast (farther out = deeper fish), or press SPACE
- Click / SPACE the moment the bobber plunges to strike
- Hold mouse / SPACE to reel; release when the tension meter runs red
- S opens the tackle shop, R restarts the day, Esc closes the shop, 1–3 pick a spot

## Layout

- `game/index.html` — the page and its canvas.
- `game/src/config.js` — tuning: spots, times, species, gear, cast ranges.
- `game/src/random.js` — the seeded RNG behind every bite.
- `game/src/fish.js` — which fish bites, and how it fights on the line.
- `game/src/world.js` — the day, the cast, the bite, the fight, the shop: pure rules.
- `game/src/render.js` — every pixel: sky, water, dock, angler, rod, fish, HUD, shop, day-end.
- `game/src/input.js` — mouse and keyboard, and what each click means.
- `game/src/audio.js` — synthesized WebAudio blips; no audio files.
- `game/src/shots.js` — the `?shot=` scenes: real games played forward by an autopilot.
- `game/src/main.js` — boot and game loop.
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — 4 real renders of the game in a browser: mid-fight (cover), the bite, the shop, the day-end log.

Everything is original: own names, own art (drawn on canvas, no images), no copied game, no external files — the game loads nothing outside `game/`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=seh6ntm2&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>

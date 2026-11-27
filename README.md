# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/s8fr2hf/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/s8fr2hf/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Dash — The Great Turkey Escape.** Thanksgiving is coming and the farmer is
coming faster. Run the turkey 1000 metres from the farmyard, through the barnyard and
into the kitchen, to freedom. Jump the fences, hay bales, pumpkins, puddles and the
glowing oven; slide under the dangling carving knives; grab corn, pie and the golden
feather on the way. Every stumble lets the farmer lunge closer — three stumbles and he
grabs you for dinner. Title screen, live HUD (score, metres to freedom, lives, zone),
pause, and caught / escaped end screens with restart. Synthesised WebAudio sound
(gobbles, thuds, fanfare), no sound files, no network requests — `game/` is plain static
files.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

## Controls

- **Space / ↑ / W / click** jump (and start / restart)
- **↓ / S** slide under the hanging knives
- **P / Esc** pause, **M** mute

## Screenshots

`shots.json` lists the four staged scenes (`?shot=start|play|kitchen|end&seed=7`); each is
a real render of the game's own code, played forward by an autopilot from a fresh world.

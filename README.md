# ashfall-banner

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/E29A/ashfall-banner/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/E29A/ashfall-banner/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Bounty: https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600

**Ashfall Banner** — a turn-based tactics game about escorting a giant lantern across a volcanic island before the Hollow King snuffs it out.

- **5 authored maps** on a 12×9 grid: Ashfall Shore, The Ember Bridge (escort), Shrine of Tides (defend), Cracked Caldera (escort), Throne of the Hollow King (boss finale)
- **6 hero classes** — Banner Knight, Ember Archer, Lantern Keeper, Ash Runner, Stone Caller, Tide Medic
- **12 abilities** (2 per hero): Rally Banner, Shield Slam, Ember Volley, Piercing Shot, Lantern Flare, Mend Light, Smoke Step, Twin Fangs, Raise Basalt, Quake, Healing Tide, Cleanse Wave
- **7 enemy types** — Cinder Imp, Ash Hound (hunts the Lantern), Hollow Cultist, Basalt Brute, Ember Spitter, Veil Wraith (hunts healers), and the Hollow King boss with a telegraphed 3×3 slam and imp summons
- **6 terrain rules** — lava (impassable, burns), ash fields (slow, evade), basalt high ground (+damage/range), bridges, shrines (heal), cracked tiles that erupt every 3rd turn
- Blue BFS move tiles, red attack range, yellow path arrows, combat forecast (damage / hit % / crit / counter / why a shot may miss), turn-order strip, enemy intent icons, campaign route with stars and upgrades between maps

## Play

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in a desktop browser. Fully offline, no build step, no network requests.

Controls: mouse to select / move / attack, hover an enemy for the forecast. Keyboard: WASD/arrows + Enter, Tab cycles heroes, 1/2 abilities, E end turn, Esc cancel, M mute.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library in `vendor/makefun-game.ts`.

Source layout: `game/src/data.js` (classes, enemies, maps, terrain), `game/src/board.js` (BFS movement, ranges, forecast, win/lose), `game/src/ai.js` (enemy preferences, boss slam), `game/src/render.js` (campaign, board, figures, panels), `game/src/main.js` (turn flow, input, abilities, audio).

MIT licensed. Original code, art and names.

---

<sub>Entered on [make.fun](https://make.fun/?ref=360dry7e&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>

# makefun-best-flight-game-20261219-1200

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/sulan195/makefun-best-flight-game-20261219-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/sulan195/makefun-best-flight-game-20261219-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Ember Isles: Storm Mail — 9 sorties, 18 stages, 3 storm fronts, 12 refits, 24 feats, lit 6-gauge cockpit.** Fly a teal-and-ember seaplane on the storm-mail run over a volcanic archipelago at blue hour: thread glowing rings around a smoking caldera, drop lantern crates to the fishing fleet, spot rescue rafts in a squall, photograph wind turbines in gusts, and grease graded landings on a lamp-lit island runway. Built for the make.fun bounty "Make the best flight game" (`best-flight-game-20261219-1200`, $100 USDC, top 50 share). Vanilla JavaScript Canvas 2D pseudo-3D, no libraries, no network requests, procedural WebAudio sound.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. Or serve `game/` with any static server.
Hand in locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

## How to fly

| Action | Keys |
| --- | --- |
| Throttle | `W` / `S` |
| Pitch | `ArrowUp` / `ArrowDown` |
| Bank | `ArrowLeft` / `ArrowRight` or `A` / `D` |
| Rudder | `Q` / `E` |
| Steer | Mouse drag |
| Drop crate | `X` |
| Gear / flaps | `G` / `F` |
| Cockpit / chase | `V` |
| Select sortie | `1`–`9`, then `Enter` |
| Campaign chart (map) | `C` |
| Refit hangar | `B` |
| Pause / restart / mute | `P` / `R` / `M` |

## The campaign

9 sorties × 2 stages = 18 stages: First Light Mail, Lantern Ferry, Volcano Post, Squall Line Rescue, Canyon Letters, Turbine Survey, Night Ferry, Typhoon Edge, Ember Crown. Objective legs are ring runs (combo ×1–×5), accuracy-scored crate drops (a crate only counts inside the drop radius at a sane release height — wide or wrong-height drops are wasted with feedback), raft rescues, turbine photo passes, summit climbs (altitude only counts over the marked gate) and graded landings (PERFECT/GREASED/FIRM/ROUGH/HARD from centerline, sink and speed). Three drifting storm fronts (Ash Plume, Squall Line, Typhoon Edge) push the aircraft with real wind, turbulence and rain, and five thermal columns over the caldera and ridges give huntable free lift — visible as rising ember spirals, announced on the HUD, strong enough to climb without throttle. Earn mail scrip, buy 12 refits that change the physics (engine, tank, flaps, gyro, tundra gear, seaplane hull…), chase 24 feats, and beat each sortie's ghost par. Press `C` for the air-mail chart: a lat/long aviation chart of the archipelago with the curved mail route leg by leg (flown legs solid gold, legs ahead dashed, arrowheads, plane glyph at the selected airfield), 9 named airfield roundels with locked/done/stars, spiral storm-front cells, compass rose, and the 12-refit hangar ledger. Every sortie ends on a stamped air-mail manifest — airmail-border paper, postage stamp denominated by cargo accuracy, circular DELIVERED postmark with cancellation waves, wax-seal stars, and a dotted-leader ledger of score, time vs par, cargo, fuel bonus, scrip and new feats. Campaign progress, scrip, refits, feats and stars persist in localStorage.

Flight model: throttle/energy, stall with warning, wind + turbulence forces, fuel burn, and per-surface damage (wing, engine, gear, hull) that degrades handling and thrust. HUD shows altitude, speed and heading in large lit readouts plus a 6-gauge brass instrument panel (airspeed, altitude, heading, vertical speed, fuel, RPM), an archipelago chart minimap, objective marker and airframe damage bars. Chase and cockpit views; deterministic seeded world; screenshots staged with `?shot=cover|cockpit|storm|landing|map|result&seed=1`.

## What is inside

- `game/` — static files: `index.html` + `src/*.js` (config/campaign data, seeded noise, analytic terrain + props + weather, flight model, sortie engine, autopilot, projection, renderer, HUD/screens, effects, procedural audio, input, staged shots, main loop).
- `main.ts` — Node 22, standard library only; copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — 4 real renders: climax cover (seaplane in a hard 3/4 bank threading the glowing caldera ring, speed streaks and ember stream, live ALT/SPD/HDG + ring-combo chips, two-line title lockup), lit 6-gauge cockpit on final, air-mail chart (curved route with arrowheads, label plates, compass rose, hangar ledger), and the stamped air-mail manifest results screen (postage stamp, postmark, wax-seal stars).
- `tests/` — unit checks (including drop/climb gate rejection) plus autopilot gameplay simulation: the CPU flies all 9 sorties through the real physics/mission code (9/9 complete).
- `vendor/makefun-game.ts` — kit file, unchanged. `LICENSE` — MIT.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>

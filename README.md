# THE TRACK TURNS EVERY LAP

[![Make the best kart racer game on make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/competitions/best-kart-racer-game-20261222-1600)
[![Rank on make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600/eager-otter-56/track-turns-kart/rank.svg)](https://make.fun/competitions/best-kart-racer-game-20261222-1600)
[![Reward on make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600/eager-otter-56/track-turns-kart/reward.svg)](https://make.fun/competitions/best-kart-racer-game-20261222-1600)

An original 2D canvas arcade kart racer built around **gantry crane track rotation**: every lap, an overhead steel crane rotates turntable road sections beneath the grid, opening or sealing shortcuts and redrawing the optimal racing line in real time.

## Core Mechanic

Each circuit contains four turntable rings controlled by a massive yellow-and-charcoal dockyard crane. On a countdown, the crane locks onto a section, lifts the ghosted preview of the next orientation, and swings the asphalt deck into place:
- **Open shortcut deck**: a straighter yellow-chevron inner chute cuts seconds off the lap if you commit to the turn-in.
- **Closed hairpin deck**: the ring rotates into a sweeping outer chicane with red-white kerbs and boost strips.
- **Live physics impact**: collision geometry, kerb boundaries, AI waypoints, and shortcut timing gates all switch when the turntable locks.

## Volume & Content

- **12 Races** across a full season championship (3 laps per race, 9 karts on track: you + 8 rivals)
- **6 Original Circuits**: Harbor Gantry, Foundry Ring, Quarry Switchyard, Turbine Pier, Saltflat Depot, Night Yard
- **24 Rotating Sections** (4 unique crane-operated turntable modules per circuit, real geometry & alternate shortcut paths)
- **18 Original Crate Items** (stamped dockyard crate-label pickups with comeback mechanics)
- **8 Original Rival Drivers** with distinct liveries, names, and driving traits
- **Between-Race Tuning Decisions**: choose 1 of 2 concrete mechanical setups after each race with real stat trade-offs

## Controls

- **W / A / S / D** or **Arrow Keys**: Drive and steer
- **Shift**: Drift & charge mini-turbo boost
- **Space**: Use held crate item
- **1 / 2**: Select between-race tuning upgrade
- **B**: Toggle Season Board (6 circuits, 12 races, 18 items, 8 rivals)
- **R**: Restart current race
- **Mouse**: Click buttons on menus, race board, and tuning cards

## How to Run

1. Start the offline static server:
   ```bash
   node serve.ts
   ```
2. Open `http://127.0.0.1:8080/` in desktop Chrome.
3. Optional deterministic views: `?shot=grid&seed=1`, `?shot=race&seed=1`, `?shot=board&seed=1`, `?shot=finish&seed=1`, and `?test=1` for automated logic/data verification.
4. Build the submission dossier:
   ```bash
   MAKEFUN_OUTPUT_DIR=out node main.ts
   ```

## Zero External Dependencies

All code, rendering, procedural Web Audio SFX, and data live inside `game/` as plain static ES modules with zero network requests, zero external fonts, and zero third-party libraries.

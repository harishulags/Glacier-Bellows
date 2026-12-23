# Glacier Bellows

A 2D space-themed puzzle and survival game set in alpine icefields.

## Phase 20 Scope
- **Core Concept & Design**: Defined in [docs/CONCEPT.md](docs/CONCEPT.md).
- **Two Playable Levels**:
  1. **Level 1 — Frostbite Ridge**: Bellows mastery, ice-block sliding, rune switches, and thermal brazier melting.
  2. **Level 2 — Starfall Crevasse**: A split upper/lower alpine gauntlet with three inflatable crevasse crossings, exposed ledges, storm gusts, and patrolling Cryo-Wisps.
- **Core Bellows Mechanics**:
  - **Exhale (`Left Click` / `F`)**: Directional air gust to push Glacier Blocks and lightweight tokens, stoke Thermal Braziers, knock back Cryo-Wisps, and recoil-glide on ice.
  - **Inhale (`Right Click` / `E` / `Shift`)**: Vacuum pull to refill Bellows Pressure, pull Glacier Blocks & Ember Shards, and brake on ice.
- **Linked Forge Hearth Networks**: Bellows assemblies connect to one or more hearths and distribute their airflow across the network. Every hearth tracks its own temperature and target range (70–90°). Network progress counts only while every linked required hearth is in range with sufficient airflow simultaneously; leaving range resets the shared five-second hold. Hearth routes, moving airflow, per-hearth status, target ranges, and network-wide in-range/secured counts are visible during play.
- **Temperature Feedback**: Gradual heating and cooling, low/high warnings, range-entry and range-loss audio, and a linked-network completion cue communicate hearth state. An activated, incomplete hearth that freezes still causes sector failure.
- **Multi-Objective Extraction**: Complete the required hearth and Rune Plate objectives before entering the Orbital Extraction Pod. Starfall Crevasse also requires all three bridges to be inflated.
- **Inflatable Crevasse Bridges**: In Starfall Crevasse, pressurize and release each assigned assembly to inflate one of three spans across the split-lane chasm. Air bladders animate through compression and expansion, with state labels and airflow moving through each bridge connection.
- **Interactive Bellows Controls**: Hold `E` near an assembly or left-click and hold its bladder to build pressure; release to discharge into linked hearths and bridges. Pressure and compression update live.
- **Pressure Network**: Compressed air is bounded from 0–100%, then consumed over time as airflow is shared with linked hearths, bridge connections, and push lanes. Per-assembly pressure/flow meters and a campaign airflow indicator show the live supply.
- **Linked Hearth Temperatures**: Each hearth has an individual 0–100° temperature and 70–90° operating range. Connected networks share airflow and progress only while every member is in range together; temperature readouts, high/low warnings, status visuals, and network completion feedback are shown live.
- **Lightweight Tokens**: Procedural crystal tokens respond to exhale and exposed-cell wind, collide with solid tiles, blocks, and one another, and remain stable on safe ground. A token falls only after moving into a crevasse or unguarded ledge; its shrinking spin, impact/fall sounds, loss particles, and HUD counter communicate collisions and loss.
- **Periodic Token Wind**: Level-tuned gusts cycle with warning cues, alternate direction between events, and apply force only to tokens exposed on or near unguarded ledges. Stronger ledge-ahead pressure combines with token collision/fall physics; protected tokens remain undisturbed. Animated wind arrows, gust-transition messages, particles, and start/shift/end audio communicate the current direction and strength.
- **Shearing Snow Cornices**: Multiple ledge cornices cycle through safe, warning, falling, and recovery states with live countdowns, fracture animation, collapse audio, and falling snow/ice fragments. A collapse opens a temporary crevasse, can knock tokens into hazards, and damages nearby explorers; storm and token gusts steer airborne fragments and debris.
- **Controlled Tutorial Room**: Start with the optional guided tutorial before the campaign. Seven tracked objectives teach bellows positioning, forge alignment, directional exhale, bladder compression and release, and forge heating/cooling. Live alignment, pressure, airflow, and temperature indicators, animated guides, feedback, and audio cues support each step. Hazards are disabled, and completion lets players continue to Frostbite Ridge or practice again.
- **Level 1 Objectives and Completion**: Frostbite Ridge requires both linked hearths to remain between 70° and 90° with airflow simultaneously for a configurable five-second hold, both Rune Plates activated, and entry into the extraction pod. A live countdown, network/plate progress, and temperature meters communicate progress; the hazard-free level ends with a Level 1 completion screen and a continue-to-Sector-2 option.
- **Level 2 Split-Lane Challenge**: Starfall Crevasse has two playable lanes separated by a broad crevasse band and three individually pressurized bridges. Each lane contains bellows, a linked hearth, plate/block objectives, exposed ledges, and active wind/cornice threats. Level 2 tracks every bridge, hearth network, Rune Plate, and extraction objective; the pod unlocks only after all are complete.
- **Hearth Hold Stability**: Required hearth heating tapers as temperature approaches the top of its operating range, including stored pressure impulses. This allows sustained airflow and the five-second objective hold without changing responsive heating below the target range.
- **Rendering Optimization**: Static terrain is cached between level changes; the horizon edge, cracked ice, and cornices remain dynamically rendered. Terrain cache rebuilds when barriers melt.

## Controls
- **Move**: `W A S D` or `Arrow Keys`
- **Aim Bellows**: `Mouse Cursor`
- **Jump**: `Space`
- **Exhale (Push / Gust)**: `Left Click` or `F`
- **Inhale (Pull / Refill)**: `Right Click` or `Shift` (`E` when not beside a bellows)
- **Restart Level**: `R`
- **Pause**: `P` or `Esc`
- **Operate a nearby bellows**: Hold `E` or left-click and hold the assembly; release to discharge pressure
- Bellows display **IDLE**, **COMPRESSING**, **EXPANDING**, and **ACTIVATED** states above their air bladder.
- Per-assembly meters distinguish stored pressure from discharged airflow; the HUD reports overall airflow supply.
- **Guided tutorial**: Choose **Start Guided Tutorial** from the title screen and follow the objective panel; the tutorial does not alter campaign progress.

## How to Run
1. **Quickest (Direct Browser)**: Open `index.html` in any modern web browser (Chrome, Edge, Firefox).
2. **Via Python Launcher**:
   ```bash
   python play.py
   ```
   This starts a local HTTP server and opens *Glacier Bellows* automatically in your default browser.

## Project Structure
```text
T258 2D games/
├── index.html          # Main game page & HUD layout
├── play.py             # Local HTTP server + browser launcher
├── README.md           # Project overview & run instructions
├── docs/
│   └── CONCEPT.md      # Phase 1 Core Concept & Design Document
├── css/
│   └── style.css       # Space-alpine UI & responsive styling
├── assets/
│   └── favicon.svg     # Vector game icon
└── src/
    ├── audio.js        # Web Audio API procedural sound effects
    ├── assets.js       # Procedural 2D sprites, tiles & aurora backdrop
    ├── levels.js       # Frostbite Ridge, Starfall Crevasse & the controlled tutorial room
    ├── tutorial.js     # Contextual campaign tips
    ├── engine.js       # Core physics, bellows, hearths, hazards, survival & win/lose logic
    └── main.js         # Game bootstrap, input handling & HUD synchronization
```

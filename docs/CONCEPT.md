# Glacier Bellows — Phase 1 Core Concept & Design Document

## 1. High-Level Overview
**Glacier Bellows** is a 2D space-themed puzzle and survival game set across high-altitude alpine icefields on a cryogenic exoplanet. Beneath a cosmic starfield and shifting aurora borealis, a stranded astro-mountaineer must survive lethal sub-zero winds and navigate treacherous glacial ridges using a pressurized **Cryo-Thermal Bellows**.

---

## 2. Main Gameplay Objective
Survive the freezing alpine vacuum and guide the explorer from the drop zone to the **Orbital Extraction Pod** across two escalating sectors. To escape, the player must manipulate the environment with directional wind gusts—sliding glacier blocks onto ancient rune switches, stoking thermal braziers to melt ice barriers, and repelling cryogenic hazards—before their suit's **Thermal Core (Warmth)** drops to zero or they fall into an abyssal crevasse.

---

## 3. Two-Level Structure

### Level 1: Frostbite Ridge (Puzzle & Bellows Mastery)
- **Theme**: Quiet, crystalline high-altitude ridge under a violet-teal aurora.
- **Focus**: Learning and mastering the core bellows mechanics in a structured spatial puzzle.
- **Key Elements**:
  - Movable **Glacier Blocks** on slick ice lanes.
  - **Rune Pressure Plates** that unlock the Ridge Relay Gate when weighed down by Glacier Blocks.
  - **Thermal Braziers** that recharge Suit Warmth and—when stoked by a bellows gust—melt adjacent **Frozen Barriers**.
  - **Ember Shards** that restore warmth and pressure on pickup.
- **Completion**: Unlock the Relay Gate and step onto the beacon pad.

### Level 2: Starfall Crevasse (Survival & Storm Gauntlet)
- **Theme**: Split upper and lower lanes across an exposed glacial chasm swept by periodic cosmic blizzards and falling star-ice.
- **Focus**: Combining multiple bellows, linked hearths, and plate puzzles with active survival under environmental pressure.
- **Key Elements**:
  - **Periodic Cryo-Storm Gusts** that drain warmth faster and push unsecured objects across ice.
  - **Three Inflatable Crevasse Bridges** connecting west, central, and east sections of the two lanes.
  - **Shearing Snow Cornices** that warn before collapsing into temporary crevasses, with wind-driven falling debris.
  - **Cryo-Wisps (Void Shards)** that patrol near thermal vents and drain Suit Warmth on contact—unless blasted back with the bellows.
  - **Multi-Lock Extraction Sequence**: Inflate every bridge, maintain all three linked hearth networks in range with airflow, and activate both Rune Pressure Plates to unlock the **Orbital Extraction Pod**.
- **Completion**: Reach the powered Orbital Extraction Pod with Suit Warmth > 0%.

---

## 4. Player Objectives
1. **Preserve Suit Warmth (0–100%)**: Warmth passively decays in the alpine cold (faster during Level 2 Cryo-Storms). Stand near lit Thermal Braziers or collect Ember Shards to recover warmth.
2. **Manage Bellows Pressure (0–100%)**: Every exhale consumes pressure; pressure regenerates slowly over time or rapidly when using **Inhale**.
3. **Solve Spatial Puzzles**: Align Glacier Blocks with Rune Pressure Plates and stoke Thermal Braziers to melt Frozen Barriers blocking the path.
4. **Navigate Ice Physics & Hazards**: Control momentum on low-friction ice tiles, avoid Abyssal Crevasses and Cracked Ice collapses, and repel Cryo-Wisps.

---

## 5. Core Bellows Mechanics
The **Cryo-Thermal Bellows** is the player's primary tool for movement, puzzle-solving, and defense:

| Mechanic | Input | Behavior |
| :--- | :--- | :--- |
| **360° Aim** | Mouse Cursor | Aims the bellows nozzle in any direction around the explorer. |
| **Jump** | `Space` | Jumps over cracks and helps clear small hazards. |
| **Exhale (Gust Blast)** | `Left Click` or `F` | Fires a directional cone of pressurized air. Pushes Glacier Blocks across ice, knocks back Cryo-Wisps, stokes Thermal Braziers (expanding heat & melting nearby Frozen Barriers), and applies slight **Recoil** to propel the explorer on ice. |
| **Inhale (Vacuum Pull)** | `Right Click` or `Shift` (`E` when not near a bellows) | Draws surrounding air inward to rapidly refill Bellows Pressure, pulls nearby Ember Shards and Glacier Blocks toward the player, and stabilizes position on slick ice. |
| **Overcharge Pulse** | Exhale at ≥80% Pressure | Releases a high-impulse **Gale Pulse** with wider cone, stronger block push, and longer knockback against Cryo-Wisps. |

---

## 6. Win & Lose Conditions

### Win Conditions
- **Level Clear**: Unlock the sector gate/pod and enter it with Suit Warmth > 0%.
- **Campaign Victory**: Complete both **Level 1: Frostbite Ridge** and **Level 2: Starfall Crevasse**.

### Lose Conditions
- **Hypothermia**: Suit Warmth reaches `0%`.
- **Abyssal Fall**: Stepping into an open Crevasse or remaining on Cracked Ice after it shatters.
- **Cryo-Wisp Drain**: Repeated contact with Cryo-Wisps depleting Suit Warmth to `0%`.
- *Recovery*: On any lose condition, the player can immediately restart the current level (`R` or click **Retry Sector**).

## 7. Forge Hearth Temperature & Maintenance
- Each sector contains multiple linked forge hearths, each with its own 0–100° temperature indicator and objective status.
- Operating a nearby Bellows Assembly with `E` distributes airflow across its linked hearths. Sustained airflow raises their temperatures; without airflow, hearths cool (faster during a storm).
- Each hearth stores its own temperature from 0° to 100°. Sufficient linked airflow heats it gradually; insufficient airflow cools it, with storms accelerating the cooling rate.
- Keep each required hearth within its configured 70–90° range with sufficient airflow for five seconds simultaneously across its connected network. If any linked hearth leaves its range, the network's shared hold resets.
- The HUD shows each live temperature and target range plus the overall count in range and secured. Visual flame, gauge, and network-flow changes accompany temperature movement; audio signals range entry, range failure, and network completion.
- The extraction pod requires every Rune Plate and every required hearth objective. If an activated, incomplete hearth cools to 0°, the sector fails; restart the sector or retry from the failure screen.

## 8. Crevasse-Bridge Bellows Assemblies
- Bellows assemblies contain a pressure bladder, pressure gauge, frame, and airflow conduit with visible connection ports.
- Holding `E` near an assembly or click-and-holding its bladder animates it through **COMPRESSING**. Releasing expands the bladder; discharged pressure changes it to **ACTIVATED**, sends airflow through the conduit, and drives linked mechanisms.
- In Starfall Crevasse, releasing with sufficient pressure inflates the assigned three-cell bridge across the split-lane crevasse. Each of the three spans remains deployed so the player can cross safely.
- Pump, activation, and bridge-inflation sounds plus airflow particles and animated bridge surfaces provide feedback.

## 9. Interactive Bellows Controls
- The pressure gauge updates continuously while the player holds the keyboard or mouse control. Releasing discharges stored pressure into the linked hearth and bridge.
- A short press produces a small puff; sustained pumping builds a stronger, longer airflow. The existing exhale, inhale, block-pushing, hearth-maintenance, and bridge mechanics remain available.

## 10. Airflow and Pressure Management
- Each bellows assembly stores pressure in the bounded 0–100% range while compressed. Releasing consumes the stored charge into a separate airflow reservoir, which drains as mechanisms use it.
- Airflow powers linked hearth heating, bridge connection visuals, and the assembly's block-pushing lane; connected output and heating strength scale with remaining supply.
- The assembly shows separate live stored-pressure and airflow meters. A HUD airflow indicator reports the average available supply across assemblies.

## 12-13. Linked Hearth Temperature Management
- Bellows assemblies form connected hearth groups from their linked-hearth lists. Overlapping assemblies join their hearths into one shared network; shared airflow is split across all hearth links while temperatures remain independent.
- Each required hearth has a 0–100° temperature and a configured 70–90° operating range. Temperatures change gradually; sufficient airflow is required to maintain range and advance the network hold.
- A network secures only after every linked required hearth remains in range with sufficient airflow simultaneously for five seconds. Any hearth below or above its range resets that network's progress.
- Persistent connection lines, moving airflow particles, range markers, per-hearth warnings, a network-wide in-range count, and audio cues communicate distribution, range entry/failure, and completion.

## 14. Lightweight Gameplay Tokens
- Each sector includes lightweight crystal tokens with individual position and velocity. Exhale gusts and exposed-cell wind can move them smoothly; solid tiles, glacier blocks, and other tokens block their movement.
- Tokens stay stable on safe ground and fall only after a successful movement into a crevasse or explicit unguarded ledge. Active bridge cells guard the gap. A spinning shrink/fade, fall and impact sounds, loss particles, and the HUD counter communicate their state; lost tokens are removed from movement and collision updates.

## 15. Periodic Wind Gusts
- Each sector runs its own periodic token-wind cycle, with configurable direction, strength, duration, and ledge-force multiplier. A two-second warning precedes each gust, and successive gusts alternate direction.
- Wind forces are applied only to lightweight tokens. Safe tokens remain stable; tokens on unguarded ledges or within two cells of an exposed gap receive wind, with stronger force when the ledge lies downwind. Active bridge cells remain protected.
- Token wind uses existing collision and falling behavior, so walls, blocks, and other tokens still stop movement and tokens fall only after crossing into an unsafe tile or ledge. Direction arrows, flowing particles, start/shift/end messages, brief edge flashes, and audio cues communicate each gust transition.

## 15. Periodic Wind Gusts
- Every sector can define periodic token wind with direction, strength, duration, and cycle values. Wind warnings precede active gusts, and a HUD pill reports direction and strength.
- Active gusts gradually push exposed tokens toward nearby ledges. Guarded ledges and active inflatable bridge cells remain safe, while unguarded ledges and crevasse tiles can cause tokens to fall.

## 16. Shearing Snow Cornice Hazards
- Multiple mountain ledges contain unstable snow cornices that repeat a staggered safe, warning, falling, and recovery cycle. Per-cornice countdowns and pulsing fracture visuals identify when each ledge is unsafe.
- A shearing cornice opens a temporary crevasse, emits falling snow and ice fragments, and reforms after its recovery interval. Being caught near the collapse can knock the explorer back and drain warmth; standing on the collapsing shelf risks a fall.
- Lightweight tokens on a breaking shelf fall, while nearby tokens can be shoved toward exposed edges. Storm and token-wind gusts steer airborne debris and amplify the danger.
- Warning, collapse, and impact sounds complement the distinct inactive, warning, active, and collapsed visuals.

## 17. Level 1 — Controlled Tutorial Room
- The title screen offers an optional, hazard-free training room without changing the order or progression of the two campaign sectors.
- Seven step-by-step objectives teach positioning beside a bellows, aligning its direction with a forge, delivering an aimed gust, compressing and releasing the bladder, and observing forge heating and cooling.
- A live tutorial panel tracks completed/current objectives and reports alignment, bladder pressure, airflow, forge temperature, and completion feedback. Animated alignment and airflow guides, responsive forge visuals, and completion audio reinforce the player’s actions.
- The forge temperature is driven by the existing airflow and thermal simulation; the room disables storms, cornices, token wind, and warmth decay. On completion, players may continue to Frostbite Ridge or repeat training.

## 18. Level 1 — Objectives and Completion
- Frostbite Ridge requires both linked hearths to remain simultaneously within their 70–90° target range while receiving airflow for the level-configured hold duration. If either hearth leaves range or loses airflow, the shared hold timer resets.
- A live objective panel shows each hearth’s temperature, the shared hold countdown, network and Rune Plate progress, and extraction-pod readiness. Securing the hearth network and activating both plates unlocks the pod.
- Storm gusts, token wind, cornice cycles, warmth decay, cracked ice, and crevasses are inactive on Frostbite Ridge so the first campaign level can focus on its forge and plate objectives. Starfall Crevasse retains its environmental hazards.
- Entering the unlocked pod displays a Level 1 success screen with a continue action to Starfall Crevasse.

## 19. Level 2 — Split-Lane Environment
- Starfall Crevasse is divided into upper and lower gameplay lanes by a wide crevasse band. Three separate inflatable bridge spans connect its west, central, and east sections; each requires its assigned bellows assembly.
- Each lane contains its own linked hearth, bellows interaction, plate/block route, exposed ledges, and patrolling hazards. Completing all three hearth holds and both Rune Plates is not enough to unlock extraction until every bridge has also been inflated.
- Periodic storms and token winds push exposed tokens toward the ravine, while staggered cornice warnings, collapses, falling debris, and Cryo-Wisps pressure route planning. The objective panel tracks bridge inflation, hearth networks, plate activation, and pod access.

## 20. Final Testing and Thermal Stability
- Required hearth heating tapers with remaining temperature headroom once the hearth reaches its operating range. Stored pressure impulses follow the same limit, allowing airflow to remain active during the configured five-second hold without forcing an overheat.
- Heating remains responsive below the target range, while stopping airflow still lets a hearth cool. Keep the bellows pressure, airflow, and hearth temperature readouts visible while balancing the linked networks.
- Static terrain tiles are cached between level changes; cracked surfaces and cornice tiles continue to animate, and the cache refreshes when a frozen barrier melts.

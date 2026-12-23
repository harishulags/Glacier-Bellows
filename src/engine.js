(function (global) {
  "use strict";

  const COLS = 20;
  const ROWS = 12;
  const MIN_PRESSURE = 0;
  const MAX_PRESSURE = 100;
  const AIRFLOW_PRESSURE_CONSUMPTION = 38;
  const MIN_HEARTH_TEMP = 0;
  const MAX_HEARTH_TEMP = 100;
  const REQUIRED_HEARTH_TEMP = 70;
  const HEARTH_LOW_TEMP = 25;
  const MIN_HEARTH_AIRFLOW = 0.2;
  const HEARTH_HEATING_RATE = 42;
  const HEARTH_COOLING_RATE = 3.5;
  const TRAINING_PRESSURE_TARGET = 65;
  const TRAINING_AIM_TOLERANCE = 0.18;
  const TRAINING_OBJECTIVES = [
    {
      id: "position",
      title: "Position at the Bellows",
      instruction: "Walk close to the bellows station until its interaction prompt appears."
    },
    {
      id: "align",
      title: "Align with the Forge",
      instruction: "Move the mouse over the Training Forge. The guide lane turns green when aligned."
    },
    {
      id: "aimed-gust",
      title: "Aim and Exhale",
      instruction: "Keep the forge aligned, then press F or click the forge to send a directional gust."
    },
    {
      id: "compress",
      title: "Compress the Bladder",
      instruction: "Return to the station and hold E or its bladder until stored pressure reaches 65%."
    },
    {
      id: "release",
      title: "Release the Air",
      instruction: "Let go of E or the bladder. Watch the stored pressure become flowing air."
    },
    {
      id: "heat",
      title: "Warm the Forge",
      instruction: "Follow the airflow and watch the forge temperature rise to 35°."
    },
    {
      id: "cool",
      title: "Control the Temperature",
      instruction: "Stop pumping. Observe the airflow fade and the forge cool by 2°."
    }
  ];

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function angleDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  class GameEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.callbacks = callbacks || {};

      this.state = "TITLE"; // TITLE, PLAYING, PAUSED, LEVEL_CLEAR, GAME_OVER, VICTORY, TUTORIAL_COMPLETE
      this.levelIndex = 0;
      this.time = 0;
      this.lastDt = 1 / 60;
      this.levelTime = 0;
      this.totalTime = 0;
      this.restarts = 0;

      this.keys = new Set();
      this.mouse = { x: 480, y: 288, leftDown: false, rightDown: false };

      this.particles = [];
      this.crackedTimers = new Map();
      this.exhaleCooldown = 0;
      this.bellowsPumpInput = null;
      this.activeBellowsAssembly = null;

      this.loadLevel(0, false);
    }

    loadLevel(index, startPlaying = true) {
      const def = global.GlacierLevels[index];
      this.levelIndex = index;
      this.levelDef = def;
      this.levelTime = 0;

      // Deep-clone grid
      this.grid = def.grid.map((row) => row.slice());
      this.crackedTimers.clear();
      this.particles = [];
      this.exhaleCooldown = 0;
      this.bellowsPumpInput = null;
      this.activeBellowsAssembly = null;

      this.stormTimer = 0;
      this.stormActive = false;
      this.gustWarning = false;
      this.tokenWindTimer = 0;
      this.tokenWindActive = false;
      this.tokenWindWarning = false;
      this.tokenWindDirection = 0;
      this.tokenWindStrength = 0;
      this.tokenWindLedgeMultiplier = 1;
      this.tokenWindLastDirection = 0;
      this.tokenWindEvent = "";
      this.tokenWindEventTimer = 0;
      this.tokensLost = 0;

      const ts = global.TILE_SIZE;
      this.player = {
        x: def.playerStart.gx * ts + ts / 2,
        y: def.playerStart.gy * ts + ts / 2,
        vx: 0,
        vy: 0,
        radius: 14,
        aimAngle: 0,
        warmth: 100,
        pressure: 100,
        hurtTimer: 0,
        z: 0,
        vz: 0,
        onGround: true,
        coyoteTimer: 0,
        jumpBuffer: 0,
        walkPhase: 0,
        facing: 1,
        landSquash: 0,
        falling: false
      };
      if (def.tutorialRoom) {
        this.mouse.x = this.player.x - 100;
        this.mouse.y = this.player.y;
      }

      this.plates = def.plates.map((p) => ({ gx: p.gx, gy: p.gy, active: false }));
      this.braziers = def.braziers.map((b, index) => {
        const temp = clamp(
          typeof b.temp === "number" ? b.temp : (b.stoked ? MAX_HEARTH_TEMP : MIN_HEARTH_TEMP),
          MIN_HEARTH_TEMP,
          MAX_HEARTH_TEMP
        );
        const requiredTemp = clamp(
          typeof b.requiredTemp === "number" ? b.requiredTemp : REQUIRED_HEARTH_TEMP,
          MIN_HEARTH_TEMP,
          MAX_HEARTH_TEMP
        );
        const maxRequiredTemp = clamp(
          typeof b.maxRequiredTemp === "number" ? b.maxRequiredTemp : MAX_HEARTH_TEMP,
          requiredTemp,
          MAX_HEARTH_TEMP
        );
        const lowTemp = typeof b.lowTemp === "number" ? b.lowTemp : HEARTH_LOW_TEMP;
        const lowWarning = b.required !== false && temp < requiredTemp;
        const highWarning = b.required !== false && temp > maxRequiredTemp;
        const inRange = temp >= requiredTemp && temp <= maxRequiredTemp;

        return {
          gx: b.gx,
          gy: b.gy,
          meltRadius: b.meltRadius,
          name: b.name || `Hearth ${index + 1}`,
          required: b.required !== false,
          temp,
          minTemp: MIN_HEARTH_TEMP,
          maxTemp: MAX_HEARTH_TEMP,
          requiredTemp,
          maxRequiredTemp,
          lowTemp,
          stoked: temp >= lowTemp,
          inRange,
          airflowStrength: 0,
          completed: false,
          maintenanceProgress: 0,
          wasActivated: Boolean(b.stoked) || temp > MIN_HEARTH_TEMP,
          heatBuffer: 0,
          thermalMode: "STABLE",
          status: lowWarning ? "LOW" : highWarning ? "OVERHEATED" : "STABLE",
          lowWarning,
          highWarning
        };
      });
      this.bellowsAssemblies = (def.bellowsAssemblies || []).map((a) => ({
        gx: a.gx,
        gy: a.gy,
        dir: a.dir || { x: 1, y: 0 },
        linkedBrazier: a.linkedBrazier,
        linkedHearths: Array.isArray(a.linkedHearths)
          ? a.linkedHearths.slice()
          : (typeof a.linkedBrazier === "number" ? [a.linkedBrazier] : []),
        linkedBridge: a.linkedBridge,
        pressure: MIN_PRESSURE,
        flowPressure: MIN_PRESSURE,
        compressAnim: 0,
        airflowTimer: 0,
        activated: false,
        state: "IDLE",
        releaseFlash: 0
      }));
      this.hearthHoldDuration = Number.isFinite(def.hearthHoldDuration) &&
        def.hearthHoldDuration > 0
        ? def.hearthHoldDuration
        : 5;
      this.hearthGroups = this.createHearthGroups();
      this.bridges = (def.bridges || []).map((bridge) => {
        const source = this.bellowsAssemblies[bridge.assemblyIndex];
        return {
          name: bridge.name,
          cells: bridge.cells.map((cell) => ({ gx: cell.gx, gy: cell.gy })),
          connection: { gx: bridge.connection.gx, gy: bridge.connection.gy },
          assemblyIndex: bridge.assemblyIndex,
          sourceX: source.gx * ts + ts / 2,
          sourceY: source.gy * ts + ts / 2,
          active: false,
          inflateProgress: 0,
          airflowActive: false
        };
      });
      this.blocks = def.blocks.map((b) => ({
        x: b.gx * ts + ts / 2,
        y: b.gy * ts + ts / 2,
        vx: 0,
        vy: 0,
        size: 34
      }));
      this.tokens = (def.tokens || []).map((token, index) => ({
        id: token.id || `Token ${index + 1}`,
        x: token.gx * ts + ts / 2,
        y: token.gy * ts + ts / 2,
        vx: 0,
        vy: 0,
        size: 10,
        z: 0,
        vz: 0,
        falling: false,
        lost: false,
        driftPhase: Math.random() * Math.PI * 2,
        motionSoundActive: false,
        lastImpactAt: -Infinity
      }));
      const corniceDefs = def.cornices || this.grid.reduce((cornices, row, gy) => {
        row.forEach((tile, gx) => {
          if (tile === "CORNICE") cornices.push({ gx, gy });
        });
        return cornices;
      }, []);
      this.cornices = corniceDefs.map((cornice) => ({
        gx: cornice.gx,
        gy: cornice.gy,
        cycle: cornice.cycle || 16,
        phase: cornice.phase || 0,
        warningDuration: cornice.warningDuration || 2.8,
        collapseDuration: cornice.collapseDuration || 1.1,
        recoveryDuration: cornice.recoveryDuration || 2.5,
        state: "RESTING",
        countdown: 0
      }));
      this.trainingObjectiveIndex = 0;
      this.trainingCompletedObjectives = [];
      this.trainingFeedback = TRAINING_OBJECTIVES[0].instruction;
      this.trainingPositionReady = false;
      this.trainingAimAligned = false;
      this.trainingReleasePressure = 0;
      this.trainingManualExhaleComplete = false;
      this.trainingPeakTemperature = 0;
      this.trainingAssembly = def.tutorialRoom
        ? this.bellowsAssemblies[def.trainingAssembly]
        : null;
      this.trainingBrazier = def.tutorialRoom
        ? this.braziers[def.trainingBrazier]
        : null;
      this.unguardedLedgers = (def.unguardedLedgers || []).map((ledge) => ({
        gx: ledge.gx,
        gy: ledge.gy
      }));
      this.shards = def.shards.map((s) => ({
        x: s.gx * ts + ts / 2,
        y: s.gy * ts + ts / 2,
        collected: false
      }));
      this.wisps = def.wisps.map((w) => ({
        x: w.gx * ts + ts / 2,
        y: w.gy * ts + ts / 2,
        vx: w.vx,
        vy: w.vy,
        minX: w.minX * ts + ts / 2,
        maxX: w.maxX * ts + ts / 2,
        minY: w.minY * ts + ts / 2,
        maxY: w.maxY * ts + ts / 2,
        radius: 13,
        stunTimer: 0
      }));

      this.exit = { gx: def.exit.gx, gy: def.exit.gy };
      this.exitUnlocked = false;
      this.rebuildTerrainLayer();

      if (startPlaying) {
        this.state = "PLAYING";
        if (global.GlacierTutorial && !def.tutorialRoom) {
          if (index === 0) {
            global.GlacierTutorial.trigger("move", 8);
          } else if (index === 1) {
            global.GlacierTutorial.trigger("crevasse", 9);
          }
        }
      }
      this.emitHud();
    }

    rebuildTerrainLayer() {
      const terrainCanvas = this.canvas.ownerDocument.createElement("canvas");
      terrainCanvas.width = this.canvas.width;
      terrainCanvas.height = this.canvas.height;
      const terrainContext = terrainCanvas.getContext("2d");
      if (!terrainContext) {
        throw new Error("Unable to create the cached terrain canvas.");
      }

      const dynamicTiles = new Map();
      this.grid.forEach((row, gy) => {
        row.forEach((tile, gx) => {
          if (gy === 0 || tile === "CRACKED" || tile === "CORNICE") {
            dynamicTiles.set(`${gx},${gy}`, { gx, gy });
          }
        });
      });
      for (const cornice of this.cornices) {
        dynamicTiles.set(`${cornice.gx},${cornice.gy}`, {
          gx: cornice.gx,
          gy: cornice.gy,
          cornice
        });
      }
      this.dynamicTerrainTiles = Array.from(dynamicTiles.values());
      const dynamicCells = new Set(dynamicTiles.keys());

      this.grid.forEach((row, gy) => {
        row.forEach((tile, gx) => {
          if (dynamicCells.has(`${gx},${gy}`)) return;
          global.GlacierArt.drawTile(
            terrainContext,
            tile,
            gx,
            gy,
            0,
            this.crackedTimers,
            this.grid
          );
        });
      });
      this.terrainLayer = terrainCanvas;
    }

    startTutorial() {
      const tutorialIndex = global.GlacierLevels.findIndex((level) => level.tutorialRoom);
      if (tutorialIndex < 0) {
        throw new Error("The controlled tutorial room is missing from GlacierLevels.");
      }
      this.totalTime = 0;
      this.restarts = 0;
      this.loadLevel(tutorialIndex, true);
    }

    startCampaign(levelIdx = 0) {
      this.totalTime = 0;
      this.restarts = 0;
      this.loadLevel(levelIdx, true);
    }

    restartLevel() {
      this.restarts += 1;
      this.loadLevel(this.levelIndex, true);
    }

    togglePause() {
      if (this.state === "PLAYING") {
        if (this.bellowsPumpInput) {
          this.releaseBellowsPump(this.bellowsPumpInput);
        }
        this.state = "PAUSED";
      } else if (this.state === "PAUSED") {
        this.state = "PLAYING";
      }
      this.emitState();
    }

    tileAtPixel(px, py) {
      const gx = Math.floor(px / global.TILE_SIZE);
      const gy = Math.floor(py / global.TILE_SIZE);
      if (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) return "WALL";
      if (this.bridges && this.bridges.some((bridge) =>
        bridge.active && bridge.cells.some((cell) => cell.gx === gx && cell.gy === gy)
      )) {
        return "FLOOR";
      }
      return this.grid[gy][gx];
    }

    isSolidTile(tile) {
      return tile === "WALL" || tile === "FROZEN_BARRIER";
    }

    circleHitsSolid(cx, cy, r, treatCrevasseSolid = false) {
      const minGx = Math.floor((cx - r) / global.TILE_SIZE);
      const maxGx = Math.floor((cx + r) / global.TILE_SIZE);
      const minGy = Math.floor((cy - r) / global.TILE_SIZE);
      const maxGy = Math.floor((cy + r) / global.TILE_SIZE);

      for (let gy = minGy; gy <= maxGy; gy++) {
        for (let gx = minGx; gx <= maxGx; gx++) {
          const tile = gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS ? "WALL" : this.grid[gy][gx];
          const solid = this.isSolidTile(tile) || (treatCrevasseSolid && tile === "CREVASSE");
          if (!solid) continue;

          const rx = gx * global.TILE_SIZE;
          const ry = gy * global.TILE_SIZE;
          const nearX = clamp(cx, rx, rx + global.TILE_SIZE);
          const nearY = clamp(cy, ry, ry + global.TILE_SIZE);
          if (dist(cx, cy, nearX, nearY) < r) {
            return true;
          }
        }
      }
      return false;
    }

    spawnParticles(x, y, angle, spread, speed, count, color, life = 0.45) {
      for (let i = 0; i < count; i++) {
        const a = angle + (Math.random() - 0.5) * spread;
        const spd = speed * (0.6 + Math.random() * 0.6);
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life,
          maxLife: life,
          color,
          size: 2 + Math.random() * 2.5
        });
      }
    }

    findNearestBellows(maxDist = 68) {
      let best = null;
      let bestDist = maxDist;
      for (const a of this.bellowsAssemblies) {
        const ax = a.gx * global.TILE_SIZE + global.TILE_SIZE / 2;
        const ay = a.gy * global.TILE_SIZE + global.TILE_SIZE / 2;
        const d = dist(this.player.x, this.player.y, ax, ay);
        if (d <= bestDist) {
          bestDist = d;
          best = a;
        }
      }
      return best;
    }

    getLinkedHearthIndexes(assembly) {
      if (!assembly) return [];
      if (Array.isArray(assembly.linkedHearths) && assembly.linkedHearths.length) {
        return assembly.linkedHearths;
      }
      return typeof assembly.linkedBrazier === "number"
        ? [assembly.linkedBrazier]
        : [];
    }

    createHearthGroups() {
      const requiredIndexes = this.braziers
        .map((brazier, index) => brazier.required ? index : -1)
        .filter((index) => index >= 0);
      const parent = new Map(requiredIndexes.map((index) => [index, index]));
      const find = (index) => {
        const root = parent.get(index);
        if (root !== index) {
          parent.set(index, find(root));
        }
        return parent.get(index);
      };
      const union = (left, right) => {
        const leftRoot = find(left);
        const rightRoot = find(right);
        if (leftRoot !== rightRoot) parent.set(rightRoot, leftRoot);
      };

      for (const assembly of this.bellowsAssemblies) {
        const linked = this.getLinkedHearthIndexes(assembly)
          .filter((index) => parent.has(index));
        for (let index = 1; index < linked.length; index += 1) {
          union(linked[0], linked[index]);
        }
      }

      const groupsByRoot = new Map();
      for (const index of requiredIndexes) {
        const root = find(index);
        if (!groupsByRoot.has(root)) groupsByRoot.set(root, []);
        groupsByRoot.get(root).push(index);
      }

      return Array.from(groupsByRoot.values()).map((hearthIndexes, id) => ({
        id,
        hearthIndexes,
        maintenanceProgress: 0,
        completed: false
      }));
    }

    beginBellowsPump(source = "keyboard", assembly = this.findNearestBellows(68)) {
      if (this.state !== "PLAYING" || this.player.falling || !assembly || this.bellowsPumpInput) {
        return false;
      }

      this.bellowsPumpInput = source;
      this.activeBellowsAssembly = assembly;
      assembly.pressure = clamp(assembly.pressure + 18, MIN_PRESSURE, MAX_PRESSURE);
      assembly.state = "COMPRESSING";
      global.GlacierAudio.bellowsPump(assembly.pressure / 100);
      return true;
    }

    beginBellowsPumpAt(px, py) {
      const assembly = this.findNearestBellows(68);
      if (!assembly) return false;

      const ax = assembly.gx * global.TILE_SIZE + global.TILE_SIZE / 2;
      const ay = assembly.gy * global.TILE_SIZE + global.TILE_SIZE / 2;
      if (dist(px, py, ax, ay) > 27) return false;
      return this.beginBellowsPump("mouse", assembly);
    }

    releaseBellowsPump(source) {
      const assembly = this.activeBellowsAssembly;
      if (!assembly || this.bellowsPumpInput !== source) return false;

      this.activeBellowsAssembly = null;
      this.bellowsPumpInput = null;
      assembly.state = "EXPANDING";
      assembly.releaseFlash = 0.35;

      if (this.state !== "PLAYING") {
        assembly.pressure = 0;
        assembly.compressAnim = 0;
        assembly.state = assembly.airflowTimer > 0 ? "ACTIVATED" : "IDLE";
        return true;
      }

      const releasedPressure = assembly.pressure;
      if (this.levelDef.tutorialRoom && assembly === this.trainingAssembly) {
        this.trainingReleasePressure = releasedPressure;
      }
      assembly.pressure = MIN_PRESSURE;
      const ax = assembly.gx * global.TILE_SIZE + global.TILE_SIZE / 2;
      const ay = assembly.gy * global.TILE_SIZE + global.TILE_SIZE / 2;
      const dirAngle = Math.atan2(assembly.dir.y, assembly.dir.x);
      this.spawnParticles(
        ax + assembly.dir.x * 18,
        ay + assembly.dir.y * 18,
        dirAngle,
        0.55,
        220 + releasedPressure,
        Math.max(4, Math.round(releasedPressure / 5)),
        releasedPressure >= 60 ? "#a8f5ff" : "#6ad9ee",
        0.4
      );

      if (releasedPressure < 18) return true;

      assembly.activated = true;
      assembly.flowPressure = clamp(
        assembly.flowPressure + releasedPressure,
        MIN_PRESSURE,
        MAX_PRESSURE
      );
      assembly.airflowTimer = assembly.flowPressure / AIRFLOW_PRESSURE_CONSUMPTION;
      global.GlacierAudio.bellowsActivate();
      if (global.GlacierTutorial && !this.levelDef.tutorialRoom) {
        global.GlacierTutorial.trigger("airflow", 9);
      }

      const linkedIndexes = this.getLinkedHearthIndexes(assembly);
      if (linkedIndexes.length) {
        const heatShare = (releasedPressure * 0.18) / linkedIndexes.length;
        for (const hearthIndex of linkedIndexes) {
          if (this.braziers[hearthIndex]) {
            this.heatBrazier(this.braziers[hearthIndex], heatShare);
          }
        }
      }

      const bridge = this.bridges[assembly.linkedBridge];
      if (releasedPressure >= 60 && bridge && !bridge.active) {
        bridge.active = true;
        global.GlacierAudio.bridgeInflate();
        const bx = bridge.connection.gx * global.TILE_SIZE + global.TILE_SIZE / 2;
        const by = bridge.connection.gy * global.TILE_SIZE + global.TILE_SIZE / 2;
        this.spawnParticles(bx, by, -Math.PI / 2, Math.PI * 2, 110, 22, "#8cf0ff", 0.65);
      }
      return true;
    }

    triggerBellowsInteract() {
      return this.beginBellowsPump("keyboard");
    }

    triggerJump() {
      if (this.state !== "PLAYING" || this.player.falling) return;
      this.player.jumpBuffer = 0.14;
    }

    triggerExhale() {
      if (this.state !== "PLAYING" || this.exhaleCooldown > 0 || this.player.falling) return;
      if (this.player.pressure < 14) return;

      const overcharged = this.player.pressure >= 80;
      this.player.pressure = Math.max(0, this.player.pressure - (overcharged ? 26 : 18));
      this.exhaleCooldown = 0.24;

      global.GlacierAudio.exhale(overcharged);

      const range = overcharged ? 195 : 150;
      const coneHalf = overcharged ? 0.65 : 0.52;
      const impulse = overcharged ? 260 : 185;
      const aim = this.player.aimAngle;
      let trainingForgeHit = false;

      // Visual wind cone
      this.spawnParticles(
        this.player.x + Math.cos(aim) * 18,
        this.player.y + Math.sin(aim) * 18,
        aim,
        coneHalf * 1.4,
        overcharged ? 360 : 270,
        overcharged ? 22 : 14,
        overcharged ? "#a8f5ff" : "#5ce1e6",
        0.35
      );

      // Recoil glide on ice/floor
      const recoil = overcharged ? 110 : 70;
      this.player.vx -= Math.cos(aim) * recoil;
      this.player.vy -= Math.sin(aim) * recoil;

      // Push Glacier Blocks
      for (const b of this.blocks) {
        const d = dist(this.player.x, this.player.y, b.x, b.y);
        if (d <= range) {
          const angTo = Math.atan2(b.y - this.player.y, b.x - this.player.x);
          if (Math.abs(angleDiff(angTo, aim)) <= coneHalf) {
            const factor = 1 - d / (range * 1.25);
            b.vx += Math.cos(aim) * impulse * factor;
            b.vy += Math.sin(aim) * impulse * factor;
          }
        }
      }

      for (const token of this.tokens) {
        if (token.lost || token.falling) continue;
        const d = dist(this.player.x, this.player.y, token.x, token.y);
        if (d <= range) {
          const angTo = Math.atan2(token.y - this.player.y, token.x - this.player.x);
          if (Math.abs(angleDiff(angTo, aim)) <= coneHalf) {
            const factor = 1 - d / (range * 1.2);
            token.vx += Math.cos(aim) * 150 * factor;
            token.vy += Math.sin(aim) * 150 * factor;
          }
        }
      }

      // Knock back Cryo-Wisps
      for (const w of this.wisps) {
        const d = dist(this.player.x, this.player.y, w.x, w.y);
        if (d <= range + 20) {
          const angTo = Math.atan2(w.y - this.player.y, w.x - this.player.x);
          if (Math.abs(angleDiff(angTo, aim)) <= coneHalf + 0.1) {
            w.x += Math.cos(aim) * 48;
            w.y += Math.sin(aim) * 48;
            w.stunTimer = 1.1;
          }
        }
      }

      // Stoke Thermal Braziers & Melt Frozen Barriers
      for (const br of this.braziers) {
        const bx = br.gx * global.TILE_SIZE + global.TILE_SIZE / 2;
        const by = br.gy * global.TILE_SIZE + global.TILE_SIZE / 2;
        const d = dist(this.player.x, this.player.y, bx, by);
        if (d <= range) {
          const angTo = Math.atan2(by - this.player.y, bx - this.player.x);
          if (Math.abs(angleDiff(angTo, aim)) <= coneHalf) {
            this.heatBrazier(br, 28);
            if (br === this.trainingBrazier) trainingForgeHit = true;
            this.spawnParticles(bx, by, -Math.PI / 2, Math.PI * 2, 70, 14, "#ffbe55", 0.5);
          }
        }
      }
      if (this.levelDef.tutorialRoom &&
        this.trainingObjectiveIndex === 2 &&
        trainingForgeHit) {
        this.trainingManualExhaleComplete = true;
      }
    }

    heatBrazier(brazier, amount) {
      brazier.heatBuffer = Math.min(MAX_HEARTH_TEMP, brazier.heatBuffer + amount);
      brazier.wasActivated = true;
    }

    meltNearbyBarriers(bx, by, radius) {
      let meltedAny = false;
      for (let gy = 0; gy < ROWS; gy++) {
        for (let gx = 0; gx < COLS; gx++) {
          if (this.grid[gy][gx] !== "FROZEN_BARRIER") continue;
          const tx = gx * global.TILE_SIZE + global.TILE_SIZE / 2;
          const ty = gy * global.TILE_SIZE + global.TILE_SIZE / 2;
          if (dist(bx, by, tx, ty) <= radius) {
            this.grid[gy][gx] = "FLOOR";
            meltedAny = true;
            this.spawnParticles(tx, ty, 0, Math.PI * 2, 85, 16, "#9bf0ff", 0.55);
          }
        }
      }
      if (meltedAny) {
        this.rebuildTerrainLayer();
        global.GlacierAudio.melt();
      }
    }

    updateInhale(dt) {
      const inhaling =
        this.mouse.rightDown ||
        (this.keys.has("KeyE") && this.bellowsPumpInput !== "keyboard") ||
        this.keys.has("ShiftLeft") ||
        this.keys.has("ShiftRight");

      if (!inhaling) return false;

      global.GlacierAudio.inhale();
      this.player.pressure = Math.min(100, this.player.pressure + 48 * dt);

      const aim = this.player.aimAngle;
      const pullRange = 170;

      // Stabilize on ice
      this.player.vx *= Math.pow(0.25, dt);
      this.player.vy *= Math.pow(0.25, dt);

      if (Math.random() < 0.45) {
        const px = this.player.x + Math.cos(aim) * 110;
        const py = this.player.y + Math.sin(aim) * 110;
        this.spawnParticles(px, py, aim + Math.PI, 0.4, 150, 1, "#7ce8ff", 0.3);
      }

      // Pull Glacier Blocks toward player
      for (const b of this.blocks) {
        const d = dist(this.player.x, this.player.y, b.x, b.y);
        if (d > 34 && d <= pullRange) {
          const angTo = Math.atan2(b.y - this.player.y, b.x - this.player.x);
          if (Math.abs(angleDiff(angTo, aim)) <= 0.65) {
            b.vx -= Math.cos(angTo) * 230 * dt;
            b.vy -= Math.sin(angTo) * 230 * dt;
          }
        }
      }

      // Pull Ember Shards toward player
      for (const s of this.shards) {
        if (s.collected) continue;
        const d = dist(this.player.x, this.player.y, s.x, s.y);
        if (d <= pullRange) {
          const ang = Math.atan2(this.player.y - s.y, this.player.x - s.x);
          s.x += Math.cos(ang) * 140 * dt;
          s.y += Math.sin(ang) * 140 * dt;
        }
      }

      return true;
    }

    update(dt) {
      this.time += dt;
      this.lastDt = dt;
      if (this.state !== "PLAYING") return;

      this.levelTime += dt;
      this.totalTime += dt;
      this.tokenWindEventTimer = Math.max(0, this.tokenWindEventTimer - dt);
      if (this.tokenWindEventTimer === 0) this.tokenWindEvent = "";
      this.exhaleCooldown = Math.max(0, this.exhaleCooldown - dt);
      this.player.hurtTimer = Math.max(0, this.player.hurtTimer - dt);
      this.player.landSquash = Math.max(0, this.player.landSquash - dt * 6);

      // Update aim angle toward mouse
      this.player.aimAngle = Math.atan2(this.mouse.y - this.player.y, this.mouse.x - this.player.x);

      // Handle falling into an open crevasse
      if (this.player.falling) {
        this.player.vz -= 780 * dt;
        this.player.z += this.player.vz * dt;
        if (this.player.z <= -46) {
          this.triggerLose("Abyssal Fall", "You plunged into an open glacial crevasse.");
        }
        return;
      }

      // Periodic wind gusts with 2s visual warning (gradually harder in Level 2)
      if (this.levelDef.hasStorm) {
        const cycle = this.levelDef.gustCycle || 12;
        const duration = this.levelDef.gustDuration || 4;
        const gustStart = cycle - duration;
        this.stormTimer = (this.stormTimer + dt) % cycle;
        this.stormActive = this.stormTimer >= gustStart;
        this.gustWarning = !this.stormActive && this.stormTimer >= gustStart - 2.0;

        if (this.stormActive && Math.random() < 0.7) {
          this.particles.push({
            x: 960,
            y: Math.random() * 576,
            vx: -420 - Math.random() * 140,
            vy: 35 + Math.random() * 30,
            life: 2.1,
            maxLife: 2.1,
            color: "#cceeff",
            size: 2
          });
        }
      } else {
        this.stormActive = false;
        this.gustWarning = false;
      }

      const tokenWind = this.levelDef.tokenWind || null;
      if (tokenWind) {
        const cycle = Math.max(6, tokenWind.cycle || 12);
        const duration = clamp(tokenWind.duration || 3, 1, cycle - 1);
        const start = cycle - duration;
        const previousActive = this.tokenWindActive;
        this.tokenWindTimer = (this.tokenWindTimer + dt) % cycle;
        this.tokenWindActive = this.tokenWindTimer >= start;
        this.tokenWindWarning = !this.tokenWindActive &&
          this.tokenWindTimer >= Math.max(0, start - 2);
        const baseDirection = tokenWind.direction < 0 ? -1 : 1;
        const cycleIndex = Math.floor(this.levelTime / cycle);
        const alternateDirection = tokenWind.alternateDirection !== false;
        this.tokenWindDirection = alternateDirection && cycleIndex % 2 === 1
          ? -baseDirection
          : baseDirection;
        this.tokenWindStrength = clamp(tokenWind.strength || 70, 0, 180);
        this.tokenWindLedgeMultiplier = clamp(tokenWind.ledgeMultiplier || 2, 1, 3);

        if (this.tokenWindActive && !previousActive) {
          this.tokenWindEvent = this.tokenWindLastDirection &&
            this.tokenWindDirection !== this.tokenWindLastDirection
            ? "SHIFT"
            : "START";
          this.tokenWindEventTimer = 1.1;
          if (this.tokenWindEvent === "SHIFT") {
            global.GlacierAudio.tokenWindShift();
          } else {
            global.GlacierAudio.tokenWindStart();
          }
          this.tokenWindLastDirection = this.tokenWindDirection;
        } else if (!this.tokenWindActive && previousActive) {
          this.tokenWindEvent = "END";
          this.tokenWindEventTimer = 1.1;
          global.GlacierAudio.tokenWindEnd();
        }

        if (this.tokenWindActive) {
          const direction = this.tokenWindDirection;
          const startX = direction > 0 ? 0 : this.canvas.width;
          if (Math.random() < 0.48) {
            this.particles.push({
              x: startX,
              y: Math.random() * this.canvas.height,
              vx: direction * (300 + Math.random() * 220),
              vy: (Math.random() - 0.5) * 48,
              life: 1.15,
              maxLife: 1.15,
              color: "#dffbff",
              size: 2 + Math.random() * 2
            });
          }
        }
      } else {
        this.tokenWindActive = false;
        this.tokenWindWarning = false;
        this.tokenWindDirection = 0;
        this.tokenWindStrength = 0;
        this.tokenWindLedgeMultiplier = 1;
        this.tokenWindEvent = "";
        this.tokenWindEventTimer = 0;
      }

      this.updateCornices();

      // Movement input
      let mx = 0;
      let my = 0;
      if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) my -= 1;
      if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) my += 1;
      if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) mx -= 1;
      if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) mx += 1;
      if (mx !== 0 && my !== 0) {
        const inv = 1 / Math.SQRT2;
        mx *= inv;
        my *= inv;
      }

      if (mx !== 0) {
        this.player.facing = mx > 0 ? 1 : -1;
      }

      const currentTile = this.tileAtPixel(this.player.x, this.player.y);
      const onIce = currentTile === "ICE";
      const accel = !this.player.onGround ? 760 : onIce ? 560 : 1350;
      const damping = !this.player.onGround ? 0.35 : onIce ? 0.25 : 0.0008;

      this.player.vx += mx * accel * dt;
      this.player.vy += my * accel * dt;
      if (this.stormActive) {
        this.player.vx += (this.levelDef.gustForce || -135) * dt;
      }
      this.player.vx *= Math.pow(damping, dt);
      this.player.vy *= Math.pow(damping, dt);

      const maxSpd = onIce ? 250 : 195;
      const spd = Math.hypot(this.player.vx, this.player.vy);
      if (spd > maxSpd) {
        this.player.vx = (this.player.vx / spd) * maxSpd;
        this.player.vy = (this.player.vy / spd) * maxSpd;
      }

      // Gravity, jumping & platform landing
      this.player.coyoteTimer = this.player.onGround ? 0.1 : Math.max(0, this.player.coyoteTimer - dt);
      this.player.jumpBuffer = Math.max(0, this.player.jumpBuffer - dt);

      if (this.player.jumpBuffer > 0 && this.player.coyoteTimer > 0) {
        this.player.vz = 275;
        this.player.z = Math.max(this.player.z, 1);
        this.player.onGround = false;
        this.player.coyoteTimer = 0;
        this.player.jumpBuffer = 0;
        global.GlacierAudio.jump();
        this.spawnParticles(this.player.x, this.player.y + 8, -Math.PI / 2, Math.PI, 65, 8, "#d8f4ff", 0.3);
      }

      if (!this.player.onGround || this.player.z > 0) {
        this.player.vz -= 820 * dt;
        this.player.z += this.player.vz * dt;
      }

      // Walking animation & subtle snow footprints
      if (this.player.onGround && spd > 18) {
        this.player.walkPhase += spd * dt * 0.085;
        if (Math.random() < 0.2) {
          this.spawnParticles(this.player.x, this.player.y + 10, Math.PI, 0.8, 22, 1, "#cceeff", 0.24);
        }
      }

      // Passive pressure regen + Inhale
      this.player.pressure = Math.min(100, this.player.pressure + 10 * dt);
      this.updateInhale(dt);

      // Move player with solid & block collision, keeping inside playable bounds
      this.moveCircleWithCollisions(this.player, dt, false);
      this.player.x = clamp(this.player.x, this.player.radius, this.canvas.width - this.player.radius);
      this.player.y = clamp(this.player.y, this.player.radius, this.canvas.height - this.player.radius);

      // Landing / Crevasse check when z <= 0
      const landedTile = this.tileAtPixel(this.player.x, this.player.y);
      if (this.player.z <= 0) {
        if (landedTile === "CREVASSE") {
          this.player.onGround = false;
          this.player.falling = true;
          this.player.vz = Math.min(this.player.vz, -40);
          return;
        }
        if (!this.player.onGround) {
          this.player.landSquash = 1;
          global.GlacierAudio.land(landedTile === "ICE");
          this.spawnParticles(
            this.player.x,
            this.player.y + 10,
            0,
            Math.PI * 2,
            55,
            7,
            landedTile === "ICE" ? "#a8f5ff" : "#e2f6ff",
            0.28
          );
        }
        this.player.z = 0;
        this.player.vz = 0;
        this.player.onGround = true;
      }

      // Cracked ice breaks underfoot; cornices use their own timed hazard cycles.
      if (this.player.onGround && landedTile === "CRACKED") {
        const gx = Math.floor(this.player.x / global.TILE_SIZE);
        const gy = Math.floor(this.player.y / global.TILE_SIZE);
        const key = `${gx},${gy}`;
        const prev = this.crackedTimers.get(key) || 0;
        const next = prev + dt;
        this.crackedTimers.set(key, next);
        if (next >= 0.72) {
          this.grid[gy][gx] = "CREVASSE";
          global.GlacierAudio.crack();
          this.spawnParticles(
            gx * global.TILE_SIZE + 24,
            gy * global.TILE_SIZE + 24,
            0,
            Math.PI * 2,
            95,
            16,
            "#8cd9ff",
            0.48
          );
        }
      }

      // Update Glacier Blocks
      for (const b of this.blocks) {
        const bTile = this.tileAtPixel(b.x, b.y);
        const bOnIce = bTile === "ICE";
        if (this.stormActive && bOnIce) {
          b.vx += (this.levelDef.gustForce || -120) * 0.35 * dt;
        }
        b.vx *= Math.pow(bOnIce ? 0.32 : 0.002, dt);
        b.vy *= Math.pow(bOnIce ? 0.32 : 0.002, dt);

        const half = b.size / 2;
        const nx = b.x + b.vx * dt;
        if (!this.circleHitsSolid(nx, b.y, half, true) &&
          !this.blockHitsOther(b, nx, b.y) &&
          !this.blockHitsToken(b, nx, b.y)) {
          b.x = nx;
        } else {
          b.vx = 0;
        }
        const ny = b.y + b.vy * dt;
        if (!this.circleHitsSolid(b.x, ny, half, true) &&
          !this.blockHitsOther(b, b.x, ny) &&
          !this.blockHitsToken(b, b.x, ny)) {
          b.y = ny;
        } else {
          b.vy = 0;
        }
      }

      // Update lightweight gameplay tokens
      for (const token of this.tokens) {
        if (token.lost) continue;

        if (this.tokenWindActive && !token.falling) {
          const exposure = this.getTokenWindExposure(token, this.tokenWindDirection);
          if (exposure > 0) {
            token.vx += this.tokenWindDirection * this.tokenWindStrength * exposure * dt;
          }
        }

        token.vx *= Math.pow(0.08, dt);
        token.vy *= Math.pow(0.08, dt);

        if (token.falling) {
          token.vz -= 540 * dt;
          token.z += token.vz * dt;
          token.x += token.vx * dt;
          token.y += token.vy * dt;
          if (token.z <= -48) {
            token.lost = true;
            this.tokensLost += 1;
            global.GlacierAudio.tokenLost();
            this.spawnParticles(
              token.x,
              token.y - token.z,
              0,
              Math.PI * 2,
              90,
              14,
              "#ff7b93",
              0.5
            );
          }
          continue;
        }

        const nx = token.x + token.vx * dt;
        const ny = token.y + token.vy * dt;
        const previousX = token.x;
        if (!this.tokenIsBlockedAt(token, nx, token.y)) {
          token.x = nx;
          if (nx !== previousX &&
            this.tokenIsUnsupported(token.x, token.y, previousX, token.y)) {
            this.beginTokenFall(token);
            continue;
          }
        } else {
          if (Math.abs(token.vx) > 25) this.playTokenImpact(token);
          token.vx = 0;
        }

        if (!this.tokenIsBlockedAt(token, token.x, ny)) {
          const previousY = token.y;
          token.y = ny;
          if (ny !== previousY &&
            this.tokenIsUnsupported(token.x, token.y, token.x, previousY)) {
            this.beginTokenFall(token);
            continue;
          }
        } else {
          if (Math.abs(token.vy) > 25) this.playTokenImpact(token);
          token.vy = 0;
        }

        if (Math.hypot(token.vx, token.vy) > 28 && !token.motionSoundActive) {
          token.motionSoundActive = true;
          global.GlacierAudio.tokenMove();
        } else if (Math.hypot(token.vx, token.vy) < 10) {
          token.motionSoundActive = false;
        }
      }

      // Update Rune Plates
      let activePlates = 0;
      for (const p of this.plates) {
        const px = p.gx * global.TILE_SIZE + global.TILE_SIZE / 2;
        const py = p.gy * global.TILE_SIZE + global.TILE_SIZE / 2;
        const wasActive = p.active;
        p.active = this.blocks.some((b) => dist(b.x, b.y, px, py) < 20);
        if (p.active && !wasActive) {
          global.GlacierAudio.plate();
        }
        if (p.active) activePlates += 1;
      }
      this.exitUnlocked = !this.levelDef.tutorialRoom &&
        activePlates === this.plates.length &&
        this.bridges.every((bridge) => bridge.active);

      // Collect Ember Shards (lightweight tokens affected by wind gusts)
      for (const s of this.shards) {
        if (s.collected) continue;
        if (this.stormActive) {
          const nextSx = s.x + (this.levelDef.gustForce || -100) * 0.25 * dt;
          const nextTile = this.tileAtPixel(nextSx, s.y);
          if (!this.isSolidTile(nextTile) && nextTile !== "CREVASSE") {
            s.x = nextSx;
          }
        }
        if (dist(this.player.x, this.player.y, s.x, s.y) < this.player.radius + 12) {
          s.collected = true;
          this.player.warmth = Math.min(100, this.player.warmth + 24);
          this.player.pressure = Math.min(100, this.player.pressure + 25);
          global.GlacierAudio.pickup();
          this.spawnParticles(s.x, s.y, 0, Math.PI * 2, 80, 10, "#ffbe55", 0.4);
        }
      }

      // Update Cryo-Wisps
      for (const w of this.wisps) {
        if (w.stunTimer > 0) {
          w.stunTimer -= dt;
        } else {
          w.x += w.vx * dt;
          w.y += w.vy * dt;
          if (w.x < w.minX || w.x > w.maxX) w.vx *= -1;
          if (w.y < w.minY || w.y > w.maxY) w.vy *= -1;
          w.x = clamp(w.x, w.minX, w.maxX);
          w.y = clamp(w.y, w.minY, w.maxY);
        }

        if (this.player.z <= 16 && dist(this.player.x, this.player.y, w.x, w.y) < this.player.radius + w.radius) {
          if (this.player.hurtTimer <= 0) {
            this.player.warmth = Math.max(0, this.player.warmth - 22);
            this.player.hurtTimer = 0.75;
            global.GlacierAudio.hit();
            this.spawnParticles(this.player.x, this.player.y, 0, Math.PI * 2, 110, 12, "#c084fc", 0.4);
          }
        }
      }

      // Warmth calculation (Braziers vs Alpine Cold / Storm)
      let nearBrazier = false;
      for (const br of this.braziers) {
        const bx = br.gx * global.TILE_SIZE + global.TILE_SIZE / 2;
        const by = br.gy * global.TILE_SIZE + global.TILE_SIZE / 2;
        const heatRadius = br.stoked ? 110 : 78;
        if (dist(this.player.x, this.player.y, bx, by) <= heatRadius) {
          nearBrazier = true;
          this.player.warmth = Math.min(100, this.player.warmth + (br.stoked ? 22 : 14) * dt);
        }
      }
      if (!nearBrazier) {
        const decay = this.levelDef.warmthDecay * (this.stormActive ? 2.1 : 1.0);
        this.player.warmth = Math.max(0, this.player.warmth - decay * dt);
      }

      if (this.player.warmth <= 0) {
        this.triggerLose("Hypothermia", "Your Suit Thermal Core dropped to 0%.");
        return;
      }

      // Update Bellows Assemblies (bladder recovery, pressure & airflow)
      for (const a of this.bellowsAssemblies) {
        a.airflowTimer = Math.max(0, a.airflowTimer - dt);
        a.releaseFlash = Math.max(0, a.releaseFlash - dt);

        if (this.activeBellowsAssembly === a && this.bellowsPumpInput) {
          a.pressure = clamp(a.pressure + 65 * dt, MIN_PRESSURE, MAX_PRESSURE);
          a.state = "COMPRESSING";
          const compression = a.pressure / MAX_PRESSURE;
          a.compressAnim += (compression - a.compressAnim) * (1 - Math.exp(-dt * 18));
        } else if (a.state === "EXPANDING") {
          a.compressAnim *= Math.exp(-dt * 10);
          if (a.compressAnim <= 0.07) {
            a.compressAnim = 0;
            a.state = a.airflowTimer > 0 ? "ACTIVATED" : "IDLE";
          }
        } else if (a.state === "ACTIVATED" && a.airflowTimer <= 0) {
          a.state = "IDLE";
        }
        a.flowPressure = Math.max(
          MIN_PRESSURE,
          a.flowPressure - AIRFLOW_PRESSURE_CONSUMPTION * dt
        );
        a.airflowTimer = a.flowPressure / AIRFLOW_PRESSURE_CONSUMPTION;
        if (!a.activated) {
          a.pressure = Math.max(MIN_PRESSURE, a.pressure - 6 * dt);
        }
        if (a.airflowTimer > 0) {
          const ax = a.gx * global.TILE_SIZE + global.TILE_SIZE / 2;
          const ay = a.gy * global.TILE_SIZE + global.TILE_SIZE / 2;
          for (const b of this.blocks) {
            const dx = b.x - ax;
            const dy = b.y - ay;
            const proj = dx * a.dir.x + dy * a.dir.y;
            const perp = Math.abs(dx * -a.dir.y + dy * a.dir.x);
            if (proj > 0 && proj < 150 && perp < 32) {
              const output = a.flowPressure / MAX_PRESSURE;
              b.vx += a.dir.x * 240 * output * dt;
              b.vy += a.dir.y * 240 * output * dt;
            }
          }
        }
      }
      for (const bridge of this.bridges) {
        const assembly = this.bellowsAssemblies[bridge.assemblyIndex];
        bridge.airflowActive = assembly.flowPressure > 0;
        bridge.inflateProgress = clamp(
          bridge.inflateProgress + (bridge.active ? 1 : -1) * dt * 4,
          0,
          1
        );
      }
      this.updateHearths(dt);
      if (this.state !== "PLAYING") return;
      const requiredHearths = this.braziers.filter((br) => br.required);
      const completedHearths = requiredHearths.filter((br) => br.completed).length;
      this.exitUnlocked = !this.levelDef.tutorialRoom &&
        this.plates.every((plate) => plate.active) &&
        completedHearths === requiredHearths.length &&
        this.bridges.every((bridge) => bridge.active);

      if (this.levelDef.tutorialRoom) {
        this.updateTrainingTutorial();
        if (this.state !== "PLAYING") {
          this.emitHud();
          return;
        }
      }

      // Contextual tutorial triggers
      if (global.GlacierTutorial && !this.levelDef.tutorialRoom) {
        global.GlacierTutorial.update(dt);
        if (this.levelTime > 2.2 && spd > 30) {
          global.GlacierTutorial.trigger("jump", 8);
        }
        if (this.findNearestBellows(76)) {
          global.GlacierTutorial.trigger("bellows", 9);
        }
        const pgx = Math.floor(this.player.x / global.TILE_SIZE);
        const pgy = Math.floor(this.player.y / global.TILE_SIZE);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const gx = pgx + dx;
            const gy = pgy + dy;
            if (gx >= 0 && gx < COLS && gy >= 0 && gy < ROWS) {
              const t = this.grid[gy][gx];
              if (t === "CREVASSE" || t === "CRACKED" || t === "CORNICE") {
                global.GlacierTutorial.trigger("crevasse", 9);
              }
            }
          }
        }
        if (this.player.x > 420 && this.plates.some((p) => !p.active)) {
          global.GlacierTutorial.trigger("blocks", 9);
        }
      }

      // Update Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        if (pt.gravity) pt.vy += pt.gravity * dt;
        if (pt.windAffected && this.tokenWindActive) {
          pt.vx += this.tokenWindDirection * 100 * dt;
        } else if (pt.windAffected && this.stormActive) {
          pt.vx += Math.sign(this.levelDef.gustForce || -1) * 65 * dt;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.rotationSpeed) pt.rotation += pt.rotationSpeed * dt;
        pt.life -= dt;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
        }
      }

      // Check Exit Pod
      if (this.exitUnlocked && !this.levelDef.tutorialRoom) {
        const ex = this.exit.gx * global.TILE_SIZE + global.TILE_SIZE / 2;
        const ey = this.exit.gy * global.TILE_SIZE + global.TILE_SIZE / 2;
        if (dist(this.player.x, this.player.y, ex, ey) < 22) {
          this.triggerLevelWin();
        }
      }

      this.emitHud();
    }

    updateTrainingTutorial() {
      const assembly = this.trainingAssembly;
      const brazier = this.trainingBrazier;
      if (!assembly || !brazier) return;

      const tileSize = global.TILE_SIZE;
      const assemblyX = assembly.gx * tileSize + tileSize / 2;
      const assemblyY = assembly.gy * tileSize + tileSize / 2;
      const forgeX = brazier.gx * tileSize + tileSize / 2;
      const forgeY = brazier.gy * tileSize + tileSize / 2;
      const playerToAssembly = dist(this.player.x, this.player.y, assemblyX, assemblyY);
      const playerToForge = dist(this.player.x, this.player.y, forgeX, forgeY);
      const forgeAngle = Math.atan2(forgeY - this.player.y, forgeX - this.player.x);
      this.trainingPositionReady = playerToAssembly <= 68;
      this.trainingAimAligned = this.trainingPositionReady &&
        Math.abs(angleDiff(this.player.aimAngle, forgeAngle)) <= TRAINING_AIM_TOLERANCE;

      switch (this.trainingObjectiveIndex) {
        case 0:
          if (this.trainingPositionReady) {
            this.advanceTrainingObjective("Station reached. Align the airflow with the forge.");
          }
          break;
        case 1:
          if (this.trainingAimAligned) {
            this.advanceTrainingObjective("Alignment confirmed. Send a gust toward the forge.");
          }
          break;
        case 2:
          if (this.trainingManualExhaleComplete) {
            this.trainingManualExhaleComplete = false;
            this.advanceTrainingObjective("Directional gust delivered. Return to the bladder.");
          }
          break;
        case 3:
          if (assembly.pressure >= TRAINING_PRESSURE_TARGET) {
            this.advanceTrainingObjective("Pressure stored. Release the control to send airflow.");
          } else if (this.trainingReleasePressure > 0) {
            if (this.trainingReleasePressure >= TRAINING_PRESSURE_TARGET) {
              this.advanceTrainingObjective("Pressure stored. Release the control to send airflow.");
            } else {
              this.trainingFeedback = "Hold the control longer to reach 65% pressure before release.";
              this.trainingReleasePressure = 0;
            }
          }
          break;
        case 4:
          if (this.trainingReleasePressure >= TRAINING_PRESSURE_TARGET &&
            assembly.flowPressure > 0) {
            this.trainingReleasePressure = 0;
            this.advanceTrainingObjective("Air is flowing. Watch the forge temperature rise.");
          }
          break;
        case 5:
          this.trainingPeakTemperature = Math.max(this.trainingPeakTemperature, brazier.temp);
          if (brazier.temp >= 35) {
            this.advanceTrainingObjective("Forge warmed. Let the airflow stop and observe cooling.");
          }
          break;
        case 6:
          this.trainingPeakTemperature = Math.max(this.trainingPeakTemperature, brazier.temp);
          if (assembly.flowPressure <= 0 &&
            brazier.heatBuffer <= 0 &&
            brazier.temp <= this.trainingPeakTemperature - 2) {
            this.advanceTrainingObjective("Temperature control demonstrated. Tutorial complete!");
          }
          break;
        default:
          break;
      }
    }

    advanceTrainingObjective(feedback) {
      const objective = TRAINING_OBJECTIVES[this.trainingObjectiveIndex];
      if (!objective) return;
      this.trainingCompletedObjectives.push(objective.id);
      this.trainingObjectiveIndex += 1;
      this.trainingFeedback = feedback;
      global.GlacierAudio.tutorialStepComplete();

      if (this.trainingObjectiveIndex >= TRAINING_OBJECTIVES.length) {
        this.state = "TUTORIAL_COMPLETE";
        global.GlacierAudio.tutorialComplete();
        this.emitState();
      }
    }

    updateHearths(dt) {
      for (let index = 0; index < this.braziers.length; index += 1) {
        const brazier = this.braziers[index];
        const previousTemp = brazier.temp;
        const wasInRange = brazier.inRange;
        let linkedFlow = 0;
        for (const assembly of this.bellowsAssemblies) {
          if (!this.getLinkedHearthIndexes(assembly).includes(index)) continue;
          const linkCount = this.getLinkedHearthIndexes(assembly).length;
          linkedFlow += assembly.flowPressure / Math.max(1, linkCount);
        }
        const airflowStrength = clamp(linkedFlow / MAX_PRESSURE, 0, 1);
        const airflowSufficient = airflowStrength >= MIN_HEARTH_AIRFLOW;
        const temperatureHeadroom = brazier.required && brazier.temp >= brazier.requiredTemp
          ? clamp(
            (brazier.maxRequiredTemp - brazier.temp) /
              Math.max(1, brazier.maxRequiredTemp - brazier.requiredTemp),
            0,
            1
          )
          : 1;
        brazier.airflowStrength = airflowStrength;
        const impulseHeat = Math.min(brazier.heatBuffer, HEARTH_HEATING_RATE * dt);
        brazier.heatBuffer -= impulseHeat;

        if (airflowSufficient || impulseHeat > 0) {
          const suppliedHeat = airflowSufficient
            ? HEARTH_HEATING_RATE * airflowStrength * temperatureHeadroom * dt
            : 0;
          const temperedImpulseHeat = impulseHeat * temperatureHeadroom;
          brazier.temp = clamp(
            brazier.temp + suppliedHeat + temperedImpulseHeat,
            brazier.minTemp,
            brazier.maxTemp
          );
        } else {
          const coolingRate = HEARTH_COOLING_RATE * (this.stormActive ? 1.4 : 1);
          brazier.temp = clamp(
            brazier.temp - coolingRate * dt,
            brazier.minTemp,
            brazier.maxTemp
          );
        }
        brazier.stoked = brazier.temp >= brazier.lowTemp;
        brazier.inRange = brazier.temp >= brazier.requiredTemp &&
          brazier.temp <= brazier.maxRequiredTemp;

        if (previousTemp < brazier.lowTemp && brazier.temp >= brazier.lowTemp) {
          const bx = brazier.gx * global.TILE_SIZE + global.TILE_SIZE / 2;
          const by = brazier.gy * global.TILE_SIZE + global.TILE_SIZE / 2;
          global.GlacierAudio.brazier();
          this.meltNearbyBarriers(bx, by, brazier.meltRadius);
          this.spawnParticles(bx, by, -Math.PI / 2, Math.PI * 2, 85, 16, "#ffbe55", 0.55);
        }

        const nextThermalMode = brazier.temp > previousTemp
          ? "HEATING"
          : brazier.temp < previousTemp
            ? "COOLING"
            : "STABLE";
        if (nextThermalMode !== brazier.thermalMode) {
          if (nextThermalMode === "HEATING") {
            global.GlacierAudio.hearthHeating();
          } else if (nextThermalMode === "COOLING") {
            global.GlacierAudio.hearthCooling();
          }
          brazier.thermalMode = nextThermalMode;
        }

        if (brazier.required && wasInRange !== brazier.inRange) {
          if (brazier.inRange) {
            global.GlacierAudio.hearthRequired();
          } else if (brazier.temp > brazier.maxRequiredTemp) {
            global.GlacierAudio.hearthOverheat();
          } else {
            global.GlacierAudio.hearthWarning();
          }
        }

        if (brazier.required && brazier.wasActivated && !brazier.completed && brazier.temp <= 0) {
          this.triggerLose(
            "Hearth Went Cold",
            `${brazier.name} cooled completely before its temperature objective was secured.`
          );
          return;
        }
      }

      this.updateHearthGroups(dt);
      for (const brazier of this.braziers) {
        brazier.lowWarning = brazier.required && brazier.temp < brazier.requiredTemp;
        brazier.highWarning = brazier.required && brazier.temp > brazier.maxRequiredTemp;
        brazier.status = brazier.lowWarning
          ? "LOW"
          : brazier.highWarning
            ? "OVERHEATED"
            : brazier.completed
              ? "COMPLETED"
              : brazier.thermalMode;
      }
    }

    updateHearthGroups(dt) {
      for (const group of this.hearthGroups) {
        const hearths = group.hearthIndexes.map((index) => this.braziers[index]);
        const allInRange = hearths.every((hearth) => hearth.inRange);
        const allHaveAirflow = hearths.every(
          (hearth) => hearth.airflowStrength >= MIN_HEARTH_AIRFLOW
        );

        if (!group.completed) {
          group.maintenanceProgress = allInRange && allHaveAirflow
            ? Math.min(this.hearthHoldDuration, group.maintenanceProgress + dt)
            : 0;

          if (group.maintenanceProgress >= this.hearthHoldDuration) {
            group.completed = true;
            global.GlacierAudio.linkedHearthsComplete();
            for (const hearth of hearths) {
              const x = hearth.gx * global.TILE_SIZE + global.TILE_SIZE / 2;
              const y = hearth.gy * global.TILE_SIZE + global.TILE_SIZE / 2;
              this.spawnParticles(x, y, -Math.PI / 2, Math.PI * 2, 95, 20, "#5cf2a7", 0.7);
            }
          }
        }

        for (const hearth of hearths) {
          hearth.completed = group.completed;
          hearth.maintenanceProgress = group.completed
            ? this.hearthHoldDuration
            : group.maintenanceProgress;
        }
      }
    }

    tokenIsBlockedAt(token, x, y) {
      if (this.circleHitsSolid(x, y, token.size, false) ||
        this.hitsAnyBlock(x, y, token.size)) {
        return true;
      }
      return this.tokens.some((other) =>
        other !== token &&
        !other.lost &&
        !other.falling &&
        dist(x, y, other.x, other.y) < token.size + other.size
      );
    }

    tokenIsUnsupported(x, y, fromX, fromY) {
      const gx = Math.floor(x / global.TILE_SIZE);
      const gy = Math.floor(y / global.TILE_SIZE);
      const onBridge = this.bridges.some((bridge) =>
        bridge.active &&
        bridge.cells.some((cell) => cell.gx === gx && cell.gy === gy)
      );
      if (onBridge) return false;
      if (this.tileAtPixel(x, y) === "CREVASSE") return true;
      const onUnguardedLedger = this.unguardedLedgers.some(
        (ledge) => ledge.gx === gx && ledge.gy === gy
      );
      if (!onUnguardedLedger) return false;
      const fromGx = Math.floor(fromX / global.TILE_SIZE);
      const fromGy = Math.floor(fromY / global.TILE_SIZE);
      return fromGx !== gx || fromGy !== gy;
    }

    updateCornices() {
      for (const cornice of this.cornices) {
        const cycle = Math.max(
          8,
          cornice.cycle || 16,
          cornice.warningDuration + cornice.collapseDuration + cornice.recoveryDuration + 1
        );
        const warningStart = cycle -
          cornice.warningDuration -
          cornice.collapseDuration -
          cornice.recoveryDuration;
        const phaseTime = (this.levelTime + cornice.phase) % cycle;
        let nextState;
        if (phaseTime < warningStart) {
          nextState = "RESTING";
          cornice.countdown = warningStart - phaseTime;
        } else if (phaseTime < warningStart + cornice.warningDuration) {
          nextState = "WARNING";
          cornice.countdown = warningStart + cornice.warningDuration - phaseTime;
        } else if (phaseTime < warningStart + cornice.warningDuration + cornice.collapseDuration) {
          nextState = "FALLING";
          cornice.countdown =
            warningStart + cornice.warningDuration + cornice.collapseDuration - phaseTime;
        } else {
          nextState = "COLLAPSED";
          cornice.countdown = cycle - phaseTime;
        }

        if (nextState !== cornice.state) {
          if (nextState === "WARNING") {
            global.GlacierAudio.corniceWarning();
          } else if (nextState === "FALLING") {
            this.collapseCornice(cornice);
          } else if (nextState === "RESTING") {
            this.grid[cornice.gy][cornice.gx] = "CORNICE";
            this.spawnParticles(
              cornice.gx * global.TILE_SIZE + global.TILE_SIZE / 2,
              cornice.gy * global.TILE_SIZE + global.TILE_SIZE / 2,
              -Math.PI / 2,
              Math.PI,
              32,
              7,
              "#eaf6ff",
              0.38
            );
          }
          cornice.state = nextState;
        }
      }
    }

    collapseCornice(cornice) {
      const ts = global.TILE_SIZE;
      const x = cornice.gx * ts + ts / 2;
      const y = cornice.gy * ts + ts / 2;
      this.grid[cornice.gy][cornice.gx] = "CREVASSE";
      global.GlacierAudio.corniceCollapse();

      const windDirection = this.tokenWindActive
        ? this.tokenWindDirection
        : this.stormActive
          ? Math.sign(this.levelDef.gustForce || -1)
          : 0;
      const colors = ["#effaff", "#b9e8f7", "#7fc8e3"];
      for (let index = 0; index < 24; index += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 35 + Math.random() * 145;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 22,
          y: y + (Math.random() - 0.5) * 16,
          vx: Math.cos(angle) * speed + windDirection * 45,
          vy: Math.sin(angle) * speed - 35,
          life: 0.65 + Math.random() * 0.6,
          maxLife: 1.25,
          color: colors[index % colors.length],
          size: 2.5 + Math.random() * 4,
          gravity: 260,
          rotation: Math.random() * Math.PI,
          rotationSpeed: (Math.random() - 0.5) * 9,
          shape: "shard",
          windAffected: true
        });
      }
      this.spawnParticles(x, y - 10, Math.PI / 2, Math.PI, 85, 16, "#ffffff", 0.7);

      for (const token of this.tokens) {
        if (token.lost || token.falling) continue;
        const d = dist(x, y, token.x, token.y);
        if (d < ts * 0.48) {
          this.beginTokenFall(token);
        } else if (d < ts * 1.35) {
          const angle = Math.atan2(token.y - y, token.x - x);
          token.vx += Math.cos(angle) * 105 + windDirection * 70;
          token.vy += Math.sin(angle) * 105;
          this.playTokenImpact(token);
        }
      }

      if (this.player.z <= 22 && dist(x, y, this.player.x, this.player.y) < ts + 4 &&
        this.player.hurtTimer <= 0) {
        const angle = Math.atan2(this.player.y - y, this.player.x - x);
        this.player.vx += Math.cos(angle) * 125 + windDirection * 65;
        this.player.vy += Math.sin(angle) * 125;
        this.player.warmth = Math.max(0, this.player.warmth - 18);
        this.player.hurtTimer = 0.9;
        global.GlacierAudio.corniceImpact();
        this.spawnParticles(this.player.x, this.player.y, 0, Math.PI * 2, 95, 10, "#eaf6ff", 0.36);
      }
    }

    getTokenWindExposure(token, direction) {
      if (!direction) return 0;
      const gx = Math.floor(token.x / global.TILE_SIZE);
      const gy = Math.floor(token.y / global.TILE_SIZE);
      const isExposedCell = (cellX, cellY) => {
        if (cellX < 0 || cellX >= COLS || cellY < 0 || cellY >= ROWS) return false;
        const guardedByBridge = this.bridges.some((bridge) =>
          bridge.active &&
          bridge.cells.some((cell) => cell.gx === cellX && cell.gy === cellY)
        );
        if (guardedByBridge) return false;
        return this.tileAtPixel(
          cellX * global.TILE_SIZE + global.TILE_SIZE / 2,
          cellY * global.TILE_SIZE + global.TILE_SIZE / 2
        ) === "CREVASSE" || this.unguardedLedgers.some(
          (ledge) => ledge.gx === cellX && ledge.gy === cellY
        );
      };

      for (let distance = 1; distance <= 2; distance += 1) {
        if (isExposedCell(gx + direction * distance, gy)) {
          return distance === 1
            ? this.tokenWindLedgeMultiplier
            : 1 + (this.tokenWindLedgeMultiplier - 1) * 0.65;
        }
      }

      return isExposedCell(gx, gy) ? 1 : 0;
    }

    beginTokenFall(token) {
      if (token.falling || token.lost) return;
      token.falling = true;
      token.vz = -35;
      token.z = 0;
      token.motionSoundActive = false;
      global.GlacierAudio.tokenFall();
      this.spawnParticles(token.x, token.y, -Math.PI / 2, Math.PI, 55, 7, "#a8f5ff", 0.32);
    }

    playTokenImpact(token) {
      if (this.time - token.lastImpactAt < 0.28) return;
      token.lastImpactAt = this.time;
      global.GlacierAudio.tokenImpact();
      this.spawnParticles(token.x, token.y, -Math.PI / 2, Math.PI, 35, 3, "#d9fbff", 0.18);
    }

    moveCircleWithCollisions(entity, dt) {
      const nx = entity.x + entity.vx * dt;
      if (!this.circleHitsSolid(nx, entity.y, entity.radius, false) && !this.hitsAnyBlock(nx, entity.y, entity.radius)) {
        entity.x = nx;
      } else {
        entity.vx = 0;
      }

      const ny = entity.y + entity.vy * dt;
      if (!this.circleHitsSolid(entity.x, ny, entity.radius, false) && !this.hitsAnyBlock(entity.x, ny, entity.radius)) {
        entity.y = ny;
      } else {
        entity.vy = 0;
      }
    }

    hitsAnyBlock(cx, cy, r) {
      for (const b of this.blocks) {
        const half = b.size / 2;
        const nearX = clamp(cx, b.x - half, b.x + half);
        const nearY = clamp(cy, b.y - half, b.y + half);
        if (dist(cx, cy, nearX, nearY) < r) {
          return true;
        }
      }
      return false;
    }

    blockHitsOther(self, nx, ny) {
      for (const other of this.blocks) {
        if (other === self) continue;
        if (Math.abs(nx - other.x) < self.size && Math.abs(ny - other.y) < self.size) {
          return true;
        }
      }
      return false;
    }

    blockHitsToken(block, x, y) {
      const half = block.size / 2;
      for (const token of this.tokens) {
        if (token.lost || token.falling) continue;
        const nearX = clamp(token.x, x - half, x + half);
        const nearY = clamp(token.y, y - half, y + half);
        if (dist(token.x, token.y, nearX, nearY) < token.size) {
          this.playTokenImpact(token);
          return true;
        }
      }
      return false;
    }

    triggerLevelWin() {
      if (this.levelDef.tutorialRoom) {
        this.state = "TUTORIAL_COMPLETE";
        this.emitState();
        return;
      }
      global.GlacierAudio.win();
      const campaignLevels = global.GlacierLevels.filter((level) => !level.tutorialRoom);
      const campaignIndex = campaignLevels.indexOf(this.levelDef);
      if (campaignIndex < campaignLevels.length - 1) {
        this.state = "LEVEL_CLEAR";
      } else {
        this.state = "VICTORY";
      }
      this.emitHud();
      this.emitState();
    }

    triggerLose(title, reason) {
      global.GlacierAudio.lose();
      this.loseInfo = { title, reason };
      this.state = "GAME_OVER";
      this.emitState();
    }

    emitHud() {
      if (this.callbacks.onHud) {
        const activeCount = this.plates.filter((p) => p.active).length;
        const requiredHearths = this.braziers.filter((br) => br.required);
        const hearthsInRange = requiredHearths.filter((br) => br.inRange).length;
        const totalFlowPressure = this.bellowsAssemblies.reduce(
          (total, assembly) => total + assembly.flowPressure,
          0
        );
        const totalPressureCapacity = this.bellowsAssemblies.length * MAX_PRESSURE;
        this.callbacks.onHud({
          sectorName: this.levelDef.name,
          hint: this.levelDef.hint,
          warmth: Math.round(this.player.warmth),
          pressure: Math.round(this.player.pressure),
          platesActive: activeCount,
          platesTotal: this.plates.length,
          hearths: this.braziers.map((br) => ({
            name: br.name,
            temperature: Math.round(br.temp * 10) / 10,
            minTemperature: br.minTemp,
            maxTemperature: br.maxTemp,
            status: br.status,
            thermalMode: br.thermalMode,
            completed: br.completed,
            required: br.required,
            inRange: br.inRange,
            progress: br.maintenanceProgress,
            holdDuration: this.hearthHoldDuration,
            requiredTemp: br.requiredTemp,
            maxRequiredTemp: br.maxRequiredTemp,
            airflowStrength: br.airflowStrength,
            lowWarning: br.lowWarning,
            highWarning: br.highWarning,
            requiredReached: br.temp >= br.requiredTemp
          })),
          hearthsComplete: requiredHearths.filter((br) => br.completed).length,
          hearthsRequired: requiredHearths.length,
          hearthsInRange,
          hearthNetworksComplete: this.hearthGroups.filter((group) => group.completed).length,
          hearthNetworksRequired: this.hearthGroups.length,
          hearthHoldDuration: this.hearthHoldDuration,
          levelObjective: !this.levelDef.tutorialRoom && this.levelDef.objectiveDescription
            ? {
              title: `LEVEL ${this.levelDef.id} OBJECTIVES`,
              description: this.levelDef.objectiveDescription.replace(
                "{duration}",
                String(this.hearthHoldDuration)
              ),
              groups: this.hearthGroups.map((group) => {
                const hearths = group.hearthIndexes.map((index) => this.braziers[index]);
                const ready = hearths.every((hearth) =>
                  hearth.inRange && hearth.airflowStrength >= MIN_HEARTH_AIRFLOW
                );
                return {
                  name: hearths.map((hearth) => hearth.name).join(" + "),
                  progress: group.maintenanceProgress,
                  duration: this.hearthHoldDuration,
                  remaining: Math.max(0, this.hearthHoldDuration - group.maintenanceProgress),
                  ready,
                  completed: group.completed
                };
              }),
              networksComplete: this.hearthGroups.filter((group) => group.completed).length,
              networksTotal: this.hearthGroups.length,
              platesActive: activeCount,
              platesTotal: this.plates.length,
              bridgesActive: this.bridges.filter((bridge) => bridge.active).length,
              bridgesTotal: this.bridges.length,
              exitUnlocked: this.exitUnlocked,
              completed: this.state === "LEVEL_CLEAR" ||
                (this.levelIndex === 1 && this.state === "VICTORY")
            }
            : null,
          airflowActive: totalFlowPressure > 0,
          airflowPercent: totalPressureCapacity
            ? Math.round((totalFlowPressure / totalPressureCapacity) * 100)
            : 0,
          tokenWindActive: this.tokenWindActive,
          tokenWindWarning: this.tokenWindWarning,
          tokenWindDirection: this.tokenWindDirection || 0,
          tokenWindStrength: this.tokenWindStrength || 0,
          tokenWindEvent: this.tokenWindEvent,
          tokenWindEventTimer: this.tokenWindEventTimer,
          cornices: this.cornices.map((cornice) => ({
            state: cornice.state,
            countdown: Math.max(0, cornice.countdown)
          })),
          training: this.levelDef.tutorialRoom
            ? {
              objectiveIndex: this.trainingObjectiveIndex,
              objectives: TRAINING_OBJECTIVES.map((objective) => ({
                id: objective.id,
                title: objective.title
              })),
              completedObjectives: this.trainingCompletedObjectives.slice(),
              currentObjective: TRAINING_OBJECTIVES[this.trainingObjectiveIndex] || null,
              feedback: this.trainingFeedback,
              positionReady: this.trainingPositionReady,
              aimAligned: this.trainingAimAligned,
              pressure: this.trainingAssembly ? this.trainingAssembly.pressure : 0,
              airflow: this.trainingAssembly ? this.trainingAssembly.flowPressure : 0,
              forgeTemperature: this.trainingBrazier ? this.trainingBrazier.temp : 0,
              forgeMode: this.trainingBrazier ? this.trainingBrazier.thermalMode : "STABLE",
              direction: this.trainingAssembly && this.trainingAssembly.dir.x < 0 ? -1 : 1
            }
            : null,
          tokensLost: this.tokensLost,
          exitUnlocked: this.exitUnlocked,
          stormActive: this.stormActive,
          gustWarning: this.gustWarning,
          tutorial: global.GlacierTutorial ? global.GlacierTutorial.activeStep : null
        });
      }
    }

    emitState() {
      if (this.callbacks.onStateChange) {
        this.callbacks.onStateChange(this.state, {
          levelIndex: this.levelIndex,
          levelName: this.levelDef.name,
          levelTime: this.levelTime,
          totalTime: this.totalTime,
          warmth: Math.round(this.player.warmth),
          restarts: this.restarts,
          loseInfo: this.loseInfo
        });
      }
    }

    render() {
      const ctx = this.ctx;
      const art = global.GlacierArt;
      art.drawBackdrop(ctx, this.canvas.width, this.canvas.height, this.time, this.stormActive);

      ctx.drawImage(this.terrainLayer, 0, 0);
      for (const terrainTile of this.dynamicTerrainTiles) {
        const { gx, gy, cornice } = terrainTile;
        art.drawTile(
          ctx,
          this.grid[gy][gx],
          gx,
          gy,
          this.time,
          this.crackedTimers,
          this.grid,
          cornice
        );
      }

      for (const cornice of this.cornices) art.drawCorniceHazard(ctx, cornice, this.time);
      for (const bridge of this.bridges) art.drawInflatableBridge(ctx, bridge, this.time);
      if (this.levelDef.tutorialRoom) {
        art.drawTutorialGuide(
          ctx,
          this.player,
          this.trainingAssembly,
          this.trainingBrazier,
          this.trainingAimAligned,
          this.trainingPositionReady,
          this.trainingObjectiveIndex,
          this.time
        );
      }

      // Draw plates, braziers, bellows assemblies, exit
      for (const p of this.plates) art.drawPlate(ctx, p, this.time);
      for (const br of this.braziers) art.drawBrazier(ctx, br, this.time);
      const nearestBellows = this.findNearestBellows(68);
      for (const a of this.bellowsAssemblies) {
        const linkedIndexes = this.getLinkedHearthIndexes(a);
        const linkedHearths = linkedIndexes
          .map((index) => this.braziers[index])
          .filter(Boolean);
        art.drawBellowsAssembly(ctx, a, a === nearestBellows, this.time, linkedHearths);
      }
      if (!this.levelDef.tutorialRoom) {
        art.drawExitPod(ctx, this.exit, this.exitUnlocked, this.time);
      }

      // Draw shards, blocks, wisps, player
      for (const s of this.shards) art.drawShard(ctx, s, this.time);
      for (const b of this.blocks) art.drawBlock(ctx, b);
      for (const token of this.tokens) art.drawToken(ctx, token, this.time);
      for (const w of this.wisps) art.drawWisp(ctx, w, this.time);
      art.drawPlayer(ctx, this.player, this.time);

      // Draw particles
      for (const pt of this.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        if (pt.shape === "shard") {
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rotation || 0);
          ctx.beginPath();
          ctx.moveTo(0, -pt.size);
          ctx.lineTo(pt.size * 0.55, 0);
          ctx.lineTo(0, pt.size);
          ctx.lineTo(-pt.size * 0.55, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      art.drawWindWarning(ctx, this.canvas.width, this.canvas.height, this.time, this.gustWarning, this.stormActive);
      art.drawAtmosphere(ctx, this.canvas.width, this.canvas.height, this.lastDt, this.stormActive);
      art.drawTokenWind(
        ctx,
        this.canvas.width,
        this.canvas.height,
        this.time,
        this.tokenWindActive,
        this.tokenWindWarning,
        this.tokenWindDirection,
        this.tokenWindStrength,
        this.tokenWindEvent,
        this.tokenWindEventTimer
      );
    }
  }

  global.GlacierEngine = GameEngine;
})(window);

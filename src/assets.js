(function (global) {
  "use strict";

  const TILE_SIZE = 48;

  class ArtRenderer {
    constructor() {
      this.stars = Array.from({ length: 95 }, () => ({
        x: Math.random() * 960,
        y: Math.random() * 220,
        r: 0.6 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 1.8
      }));

      this.snowflakes = Array.from({ length: 55 }, () => ({
        x: Math.random() * 960,
        y: Math.random() * 576,
        r: 0.9 + Math.random() * 1.8,
        vx: -12 - Math.random() * 18,
        vy: 18 + Math.random() * 26,
        alpha: 0.25 + Math.random() * 0.45
      }));

      // Distant and mid-ground snowy mountain peak profiles (960px wide)
      this.farMountains = [
        [0, 62], [55, 22], [115, 48], [185, 14], [250, 44],
        [330, 18], [405, 50], [485, 12], [560, 42], [640, 20],
        [720, 46], [800, 15], [880, 40], [960, 24]
      ];
      this.midMountains = [
        [0, 68], [42, 34], [98, 56], [160, 26], [228, 58],
        [295, 30], [365, 55], [440, 24], [520, 56], [595, 28],
        [675, 54], [755, 26], [835, 52], [910, 30], [960, 48]
      ];
    }

    drawBackdrop(ctx, width, height, time, stormActive) {
      // Cold winter arctic sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, stormActive ? "#091326" : "#060e1f");
      sky.addColorStop(0.35, stormActive ? "#122442" : "#0c1d38");
      sky.addColorStop(1, stormActive ? "#0d1a30" : "#081326");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Twinkling starfield in upper sky
      for (const s of this.stars) {
        const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
        ctx.fillStyle = `rgba(220, 244, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cosmic aurora ribbon
      ctx.save();
      ctx.globalAlpha = stormActive ? 0.16 : 0.28;
      const auroraGrad = ctx.createLinearGradient(0, 10, width, 120);
      auroraGrad.addColorStop(0, "#22e3e8");
      auroraGrad.addColorStop(0.5, "#6c63ff");
      auroraGrad.addColorStop(1, "#4df5b5");
      ctx.fillStyle = auroraGrad;
      ctx.beginPath();
      ctx.moveTo(0, 62);
      for (let x = 0; x <= width; x += 60) {
        const y = 44 + Math.sin(x * 0.008 + time * 0.7) * 14 + Math.cos(x * 0.015 - time * 0.4) * 8;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Far snowy mountain range
      this.drawMountainRange(ctx, this.farMountains, width, 96, "#162c4d", "#a6d8f5", 0.35);

      // Mid-ground jagged alpine glacier peaks
      this.drawMountainRange(ctx, this.midMountains, width, 104, "#1e3c66", "#d9f3ff", 0.55);

      // Soft winter valley mist at mountain base
      const mist = ctx.createLinearGradient(0, 42, 0, 110);
      mist.addColorStop(0, "rgba(180, 228, 255, 0)");
      mist.addColorStop(1, "rgba(140, 205, 245, 0.18)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, 42, width, 68);
    }

    drawMountainRange(ctx, peaks, width, baseY, bodyColor, snowColor, snowRatio) {
      ctx.save();
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      for (const [px, py] of peaks) {
        ctx.lineTo(px, py);
      }
      ctx.lineTo(width, baseY);
      ctx.closePath();
      ctx.fill();

      // Snow caps along each peak
      ctx.fillStyle = snowColor;
      for (let i = 1; i < peaks.length - 1; i += 2) {
        const [lx, ly] = peaks[i - 1];
        const [px, py] = peaks[i];
        const [rx, ry] = peaks[i + 1];
        const capLx = px - (px - lx) * snowRatio;
        const capLy = py + (ly - py) * snowRatio;
        const capRx = px + (rx - px) * snowRatio;
        const capRy = py + (ry - py) * snowRatio;

        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(capRx, capRy);
        ctx.lineTo(px + (capRx - px) * 0.3, (py + capRy) * 0.52 + 3);
        ctx.lineTo(px, py + (capLy - py) * 0.68);
        ctx.lineTo(capLx, capLy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    getNeighbor(grid, gx, gy) {
      if (!grid) return null;
      if (gy < 0 || gy >= grid.length || gx < 0 || gx >= grid[0].length) return "WALL";
      return grid[gy][gx];
    }

    drawTile(ctx, tile, gx, gy, time, crackedTimers, grid = null, cornice = null) {
      const x = gx * TILE_SIZE;
      const y = gy * TILE_SIZE;
      const s = TILE_SIZE;

      if (tile === "CREVASSE") {
        // Deep abyssal crack with jagged ice-cliff rim
        const abyss = ctx.createLinearGradient(x, y, x, y + s);
        abyss.addColorStop(0, "#040914");
        abyss.addColorStop(0.5, "#071429");
        abyss.addColorStop(1, "#030710");
        ctx.fillStyle = abyss;
        ctx.fillRect(x, y, s, s);

        // Jagged chasm fracture lines & deep blue ice walls
        ctx.strokeStyle = "rgba(86, 178, 240, 0.28)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 6);
        ctx.lineTo(x + 20, y + 22);
        ctx.lineTo(x + 14, y + 40);
        ctx.moveTo(x + 20, y + 22);
        ctx.lineTo(x + 38, y + 32);
        ctx.stroke();

        // Icicle teeth along top rim if tile above is solid/walkable
        const above = this.getNeighbor(grid, gx, gy - 1);
        if (above && above !== "CREVASSE") {
          ctx.fillStyle = "#8fd8f7";
          for (let i = 4; i < s - 4; i += 12) {
            ctx.beginPath();
            ctx.moveTo(x + i, y);
            ctx.lineTo(x + i + 6, y);
            ctx.lineTo(x + i + 3, y + 8);
            ctx.closePath();
            ctx.fill();
          }
        }
        return;
      }

      if (tile === "WALL") {
        // Top horizon row reveals distant snowy mountains above a snow-covered cliff parapet
        if (gy === 0) {
          ctx.fillStyle = "rgba(18, 36, 64, 0.35)";
          ctx.fillRect(x, y + s - 14, s, 14);
          // Snow-covered ridge ledge
          ctx.fillStyle = "#cdeeff";
          ctx.beginPath();
          ctx.moveTo(x, y + s - 12);
          ctx.quadraticCurveTo(x + s * 0.5, y + s - 17, x + s, y + s - 12);
          ctx.lineTo(x + s, y + s);
          ctx.lineTo(x, y + s);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = "#5b89b8";
          ctx.fillRect(x, y + s - 5, s, 5);
          return;
        }

        const grad = ctx.createLinearGradient(x, y, x, y + s);
        grad.addColorStop(0, "#24416b");
        grad.addColorStop(1, "#12233d");
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, s, s);

        // Faceted rock shadow
        ctx.fillStyle = "rgba(8, 17, 34, 0.35)";
        ctx.beginPath();
        ctx.moveTo(x + s * 0.5, y + 10);
        ctx.lineTo(x + s, y + s);
        ctx.lineTo(x + s * 0.4, y + s);
        ctx.closePath();
        ctx.fill();

        // Thick snow-covered ledge cap
        ctx.fillStyle = "#d4f1ff";
        ctx.beginPath();
        ctx.moveTo(x, y + 13);
        ctx.lineTo(x + s * 0.3, y + 8);
        ctx.lineTo(x + s * 0.65, y + 14);
        ctx.lineTo(x + s, y + 9);
        ctx.lineTo(x + s, y);
        ctx.lineTo(x, y);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "rgba(155, 224, 255, 0.22)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
        return;
      }

      if (tile === "ICE") {
        const grad = ctx.createLinearGradient(x, y, x + s, y + s);
        grad.addColorStop(0, "#86ebff");
        grad.addColorStop(0.55, "#54c5e8");
        grad.addColorStop(1, "#3ba4cc");
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, s, s);

        // Specular ice streaks & crystalline facets
        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 7, y + 15);
        ctx.lineTo(x + 22, y + 6);
        ctx.moveTo(x + 25, y + 39);
        ctx.lineTo(x + 41, y + 26);
        ctx.stroke();

        ctx.strokeStyle = "rgba(215, 250, 255, 0.38)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
        this.drawSnowLedges(ctx, gx, gy, grid);
        return;
      }

      if (tile === "CRACKED") {
        const key = `${gx},${gy}`;
        const timer = crackedTimers.get(key) || 0;
        const shake = timer > 0 ? Math.sin(time * 42) * 1.6 : 0;

        // Dark chasm peek underneath
        ctx.fillStyle = "#060e1f";
        ctx.fillRect(x, y, s, s);

        // Thin ice slab
        const slab = ctx.createLinearGradient(x, y, x + s, y + s);
        slab.addColorStop(0, timer > 0 ? "#a9e3fa" : "#7cc7e6");
        slab.addColorStop(1, timer > 0 ? "#70b4d4" : "#4b8cb0");
        ctx.fillStyle = slab;
        ctx.fillRect(x + 2 + shake, y + 2 + shake, s - 4, s - 4);

        // Deep branching cracks
        ctx.strokeStyle = timer > 0 ? "#ff5c7c" : "#0f243d";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 6 + shake, y + 8 + shake);
        ctx.lineTo(x + 24 + shake, y + 24 + shake);
        ctx.lineTo(x + 15 + shake, y + 42 + shake);
        ctx.moveTo(x + 24 + shake, y + 24 + shake);
        ctx.lineTo(x + 42 + shake, y + 17 + shake);
        ctx.moveTo(x + 24 + shake, y + 24 + shake);
        ctx.lineTo(x + 34 + shake, y + 41 + shake);
        ctx.stroke();

        // Subtle unstable platform warning rim
        ctx.strokeStyle = timer > 0 ? "rgba(255, 92, 124, 0.85)" : "rgba(255, 190, 85, 0.4)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 2 + shake, y + 2 + shake, s - 4, s - 4);
        return;
      }

      if (tile === "CORNICE") {
        const warning = cornice && cornice.state === "WARNING";
        const falling = cornice && cornice.state === "FALLING";
        const shake = warning
          ? Math.sin(time * 48) * (1.3 + Math.sin(time * 11) * 0.6)
          : falling
            ? Math.sin(time * 75) * 2.5
            : 0;

        // Abyssal chasm underneath
        ctx.fillStyle = "#040914";
        ctx.fillRect(x, y, s, s);

        // Overhanging snow cornice shelf
        ctx.fillStyle = falling ? "#ffd9df" : warning ? "#fff0ce" : "#e3f6ff";
        ctx.beginPath();
        ctx.moveTo(x + 2 + shake, y + 4 + shake);
        ctx.lineTo(x + s - 2 + shake, y + 4 + shake);
        ctx.lineTo(x + s - 4 + shake, y + s - 10 + shake);
        ctx.lineTo(x + s * 0.65 + shake, y + s - 4 + shake);
        ctx.lineTo(x + s * 0.32 + shake, y + s - 9 + shake);
        ctx.lineTo(x + 4 + shake, y + s - 5 + shake);
        ctx.closePath();
        ctx.fill();

        // Cornice warning fracture line
        ctx.strokeStyle = falling ? "#ff5c7c" : warning ? "#ffb347" : "#83d9ef";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x + 8 + shake, y + 14 + shake);
        ctx.lineTo(x + 24 + shake, y + 20 + shake);
        ctx.lineTo(x + 38 + shake, y + 13 + shake);
        ctx.stroke();

        // Small warning triangle indicator
        const pulse = 0.55 + 0.45 * Math.sin(time * (warning ? 12 : 6));
        ctx.fillStyle = falling
          ? `rgba(255, 92, 124, ${pulse.toFixed(2)})`
          : warning
            ? `rgba(255, 159, 67, ${pulse.toFixed(2)})`
            : "rgba(131, 217, 239, 0.75)";
        ctx.beginPath();
        ctx.moveTo(x + s / 2 + shake, y + 22 + shake);
        ctx.lineTo(x + s / 2 + 6 + shake, y + 32 + shake);
        ctx.lineTo(x + s / 2 - 6 + shake, y + 32 + shake);
        ctx.closePath();
        ctx.fill();
        return;
      }

      if (tile === "FROZEN_BARRIER") {
        ctx.fillStyle = "#2b4b73";
        ctx.fillRect(x, y, s, s);
        const crystal = ctx.createLinearGradient(x, y, x + s, y + s);
        crystal.addColorStop(0, "#c8fbff");
        crystal.addColorStop(1, "#38b6ff");
        ctx.fillStyle = crystal;
        ctx.beginPath();
        ctx.moveTo(x + s * 0.5, y + 4);
        ctx.lineTo(x + s - 6, y + s * 0.45);
        ctx.lineTo(x + s * 0.65, y + s - 5);
        ctx.lineTo(x + 8, y + s - 7);
        ctx.lineTo(x + 6, y + s * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        return;
      }

      // Default FLOOR: Frozen alpine ground clearly brighter/warmer-slate than background
      ctx.fillStyle = (gx + gy) % 2 === 0 ? "#35557d" : "#2f4d73";
      ctx.fillRect(x, y, s, s);

      // Subtle snow-drift patches on frozen ground
      ctx.fillStyle = "rgba(210, 240, 255, 0.08)";
      ctx.beginPath();
      ctx.ellipse(x + 15, y + 14, 9, 4, 0.2, 0, Math.PI * 2);
      ctx.ellipse(x + 34, y + 36, 7, 3, -0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(165, 222, 255, 0.14)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);

      this.drawSnowLedges(ctx, gx, gy, grid);
    }

    drawSnowLedges(ctx, gx, gy, grid) {
      if (!grid) return;
      const x = gx * TILE_SIZE;
      const y = gy * TILE_SIZE;
      const s = TILE_SIZE;

      const isDrop = (t) => t === "CREVASSE" || t === "WALL";
      const top = this.getNeighbor(grid, gx, gy - 1);
      const bottom = this.getNeighbor(grid, gx, gy + 1);
      const left = this.getNeighbor(grid, gx - 1, gy);
      const right = this.getNeighbor(grid, gx + 1, gy);

      ctx.save();
      ctx.fillStyle = "#dcf4ff";
      if (isDrop(top)) {
        ctx.fillRect(x, y, s, 5);
      }
      if (isDrop(bottom)) {
        ctx.fillRect(x, y + s - 5, s, 5);
      }
      if (isDrop(left)) {
        ctx.fillRect(x, y, 5, s);
      }
      if (isDrop(right)) {
        ctx.fillRect(x + s - 5, y, 5, s);
      }
      ctx.restore();
    }

    drawPlate(ctx, plate, time) {
      const cx = plate.gx * TILE_SIZE + TILE_SIZE / 2;
      const cy = plate.gy * TILE_SIZE + TILE_SIZE / 2;
      const pulse = 0.85 + 0.15 * Math.sin(time * 4);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 17, 0, Math.PI * 2);
      ctx.fillStyle = plate.active ? "rgba(92, 242, 167, 0.28)" : "rgba(92, 225, 230, 0.16)";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = plate.active ? "#5cf2a7" : `rgba(92, 225, 230, ${0.75 * pulse})`;
      ctx.stroke();

      ctx.beginPath();
      ctx.rect(cx - 7, cy - 7, 14, 14);
      ctx.strokeStyle = plate.active ? "#b4ffda" : "#7ce8ff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    drawBrazier(ctx, brazier, time) {
      const cx = brazier.gx * TILE_SIZE + TILE_SIZE / 2;
      const cy = brazier.gy * TILE_SIZE + TILE_SIZE / 2;
      const temp = typeof brazier.temp === "number" ? brazier.temp : (brazier.stoked ? 100 : 0);
      const ratio = Math.max(0, Math.min(1, temp / 100));
      const status = brazier.status || (brazier.completed ? "COMPLETED" : "STABLE");
      const heatColor = status === "LOW" ? "#ff5c7c" :
        status === "OVERHEATED" ? "#ff9f43" :
        brazier.inRange ? "#5cf2a7" :
        status === "HEATING" ? "#ffb347" :
        status === "COMPLETED" ? "#5cf2a7" :
        "#72c9e8";

      ctx.save();
      // Heat / melt aura
      const radius = brazier.stoked ? brazier.meltRadius : 72;
      const aura = ctx.createRadialGradient(cx, cy, 6, cx, cy, radius);
      const auraColor = status === "LOW" ? "255, 92, 124" :
        status === "OVERHEATED" ? "255, 159, 67" :
        "255, 168, 64";
      aura.addColorStop(0, `rgba(${auraColor}, ${0.08 + ratio * 0.36})`);
      aura.addColorStop(1, "rgba(255, 130, 64, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      // Frozen Forge stone hearth base
      ctx.fillStyle = "#22344d";
      ctx.fillRect(cx - 17, cy - 11, 34, 24);
      ctx.strokeStyle = heatColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 17, cy - 11, 34, 24);

      // Frost rim on dormant forge
      if (!brazier.stoked) {
        ctx.fillStyle = "#bceaff";
        ctx.fillRect(cx - 17, cy - 13, 34, 4);
      }

      // Attached Bellows Assembly (left side of forge)
      const pump = status === "HEATING" ? Math.sin(time * 8) * 1.8 : 0;
      ctx.fillStyle = "#48658c";
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy - 7 - pump);
      ctx.lineTo(cx - 16, cy - 3);
      ctx.lineTo(cx - 16, cy + 5);
      ctx.lineTo(cx - 26, cy + 9 + pump);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#9fd8f5";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Pressure nozzle & gauge dot
      ctx.fillStyle = status === "LOW" ? "#ff5c7c" : status === "HEATING" ? "#5cf2a7" : "#5ce1e6";
      ctx.beginPath();
      ctx.arc(cx - 21, cy + 1, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Forge ember bowl & flame core
      ctx.fillStyle = "#192638";
      ctx.beginPath();
      ctx.arc(cx + 2, cy + 1, 10, 0, Math.PI * 2);
      ctx.fill();

      const flameSize = 4.5 + ratio * 6 + Math.sin(time * (5 + ratio * 7)) * (0.5 + ratio * 2);
      ctx.fillStyle = status === "LOW" ? "#ff6b73" : ratio >= 0.7 ? "#ffd166" : "#ff8c42";
      ctx.beginPath();
      ctx.arc(cx + 2, cy + 1, flameSize, 0, Math.PI * 2);
      ctx.fill();

      // Hearth Temperature Indicator Bar & Status Label
      if (status === "LOW" || status === "OVERHEATED") {
        ctx.strokeStyle = status === "LOW"
          ? (Math.floor(time * 6) % 2 === 0 ? "#ff5c7c" : "#ff9eb1")
          : (Math.floor(time * 6) % 2 === 0 ? "#ff9f43" : "#ffd166");
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 23, 0, Math.PI * 2);
        ctx.stroke();
      }
      const barW = 34;
      const barH = 5;
      const bx = cx - barW / 2;
      const by = cy - 22;

      ctx.fillStyle = "rgba(6, 14, 28, 0.88)";
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);

      const requiredTemp = typeof brazier.requiredTemp === "number" ? brazier.requiredTemp : 70;
      const maxRequiredTemp = typeof brazier.maxRequiredTemp === "number" ? brazier.maxRequiredTemp : 100;
      ctx.fillStyle = "rgba(92, 242, 167, 0.32)";
      ctx.fillRect(
        bx + barW * requiredTemp / 100,
        by,
        barW * (maxRequiredTemp - requiredTemp) / 100,
        barH
      );
      ctx.fillStyle = heatColor;
      ctx.fillRect(bx, by, barW * ratio, barH);
      ctx.strokeStyle = "rgba(210, 240, 255, 0.6)";
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 1, by - 1, barW + 2, barH + 2);
      ctx.fillStyle = "#fff3c4";
      ctx.fillRect(bx + barW * requiredTemp / 100 - 1, by - 2, 2, barH + 4);
      ctx.fillRect(bx + barW * maxRequiredTemp / 100 - 1, by - 2, 2, barH + 4);

      ctx.font = "bold 9px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = status === "LOW" || status === "OVERHEATED"
        ? (Math.floor(time * 6) % 2 === 0 ? heatColor : "#fff3c4")
        : heatColor;
      const statusLabel = status === "COMPLETED" ? "TARGET" : brazier.inRange ? "IN RANGE" : status;
      const label = `${Math.round(temp)}° ${statusLabel}`;
      ctx.fillText(label, cx, by - 4);
      ctx.restore();
    }

    drawBellowsAssembly(ctx, assembly, isNear, time, linkedHearths = []) {
      const cx = assembly.gx * TILE_SIZE + TILE_SIZE / 2;
      const cy = assembly.gy * TILE_SIZE + TILE_SIZE / 2;
      const dx = assembly.dir.x;
      const dy = assembly.dir.y;

      ctx.save();

      // Activation / proximity halo
      if (assembly.state === "ACTIVATED") {
        const pulse = 20 + Math.sin(time * 6) * 2.5;
        ctx.strokeStyle = "rgba(92, 242, 167, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isNear) {
        ctx.strokeStyle = "rgba(92, 225, 230, 0.75)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (assembly.releaseFlash > 0) {
        ctx.globalAlpha = Math.min(1, assembly.releaseFlash / 0.35);
        ctx.strokeStyle = "#baf8ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 15 + (0.35 - assembly.releaseFlash) * 40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (linkedHearths.length) {
        const flowShare = Math.min(1, assembly.flowPressure / (100 * linkedHearths.length));
        ctx.save();
        ctx.setLineDash(assembly.flowPressure > 0 ? [5, 5] : [2, 6]);
        ctx.lineDashOffset = -time * 18;
        ctx.lineWidth = 1.5;
        linkedHearths.forEach((hearth, index) => {
          const hx = hearth.gx * TILE_SIZE + TILE_SIZE / 2;
          const hy = hearth.gy * TILE_SIZE + TILE_SIZE / 2;
          ctx.strokeStyle = assembly.flowPressure > 0
            ? `rgba(92, 242, 167, ${0.3 + flowShare * 0.55})`
            : "rgba(124, 198, 225, 0.24)";
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(hx, hy);
          ctx.stroke();

          if (assembly.flowPressure > 0) {
            const progress = (time * 0.65 + index / linkedHearths.length) % 1;
            ctx.globalAlpha = 0.45 + flowShare * 0.55;
            ctx.fillStyle = "#baffde";
            ctx.beginPath();
            ctx.arc(
              cx + (hx - cx) * progress,
              cy + (hy - cy) * progress,
              2 + flowShare * 1.5,
              0,
              Math.PI * 2
            );
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        });
        ctx.restore();
      }

      // Conduit pipe connecting to forge/mechanism
      ctx.strokeStyle = assembly.airflowTimer > 0 ? "#7ce8ff" : "#517096";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 4);
      ctx.lineTo(cx + dx * 28, cy + 4 + dy * 28);
      ctx.stroke();
      ctx.fillStyle = assembly.airflowTimer > 0 ? "#a8f5ff" : "#7fa7cd";
      ctx.beginPath();
      ctx.arc(cx + dx * 28, cy + 4 + dy * 28, 4, 0, Math.PI * 2);
      ctx.fill();

      // Active airflow stream lines
      if (assembly.airflowTimer > 0) {
        ctx.strokeStyle = "#a8f5ff";
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          const offset = ((time * 90 + i * 14) % 38);
          const ox = cx + dx * (8 + offset);
          const oy = cy + (i - 1) * 5 + dy * (8 + offset);
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(ox + dx * 9, oy + dy * 9);
          ctx.stroke();
        }
      }

      // Mounting frame
      ctx.fillStyle = "#1b2d47";
      ctx.fillRect(cx - 14, cy - 6, 28, 18);
      ctx.strokeStyle = "#8ab9e0";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - 14, cy - 6, 28, 18);

      // Expanding & compressing Air Bladder
      const idleBreath = 1 + Math.sin(time * 3) * 0.06;
      const squash = 1 - assembly.compressAnim * 0.48;
      const bladderW = 11 * (1 + assembly.compressAnim * 0.16);
      const bladderH = 10 * idleBreath * squash;

      const state = assembly.state || "IDLE";
      const airflowActive = state === "ACTIVATED";
      const bladderGrad = ctx.createRadialGradient(cx, cy - 2, 2, cx, cy - 2, 13);
      bladderGrad.addColorStop(0, airflowActive ? "#9effd8" : "#9ceeff");
      bladderGrad.addColorStop(1, airflowActive ? "#2ec486" : "#3a89b8");
      ctx.fillStyle = bladderGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 1, bladderW, Math.max(4, bladderH), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#dff7ff";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Bladder compression ribs
      ctx.strokeStyle = "rgba(15, 38, 66, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - bladderW * 0.45, cy - bladderH * 0.6);
      ctx.lineTo(cx - bladderW * 0.45, cy + bladderH * 0.7);
      ctx.moveTo(cx + bladderW * 0.45, cy - bladderH * 0.6);
      ctx.lineTo(cx + bladderW * 0.45, cy + bladderH * 0.7);
      ctx.stroke();

      // Air-Pressure Indicator Bar above assembly
      const barW = 34;
      const barH = 6;
      const bx = cx - barW / 2;
      const by = cy - 27;
      ctx.fillStyle = "rgba(6, 14, 28, 0.85)";
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
      const ratio = Math.max(0, Math.min(1, assembly.pressure / 100));
      ctx.fillStyle = airflowActive ? "#5cf2a7" : ratio > 0.65 ? "#5ce1e6" : "#38bdf8";
      ctx.fillRect(bx, by, barW * ratio, barH);
      ctx.strokeStyle = "rgba(190, 238, 255, 0.55)";
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 1, by - 1, barW + 2, barH + 2);
      ctx.font = "bold 8px Segoe UI, sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = "#eaf6ff";
      ctx.fillText(`${Math.round(assembly.pressure)}%`, bx + barW + 3, by + 6);
      const flowY = by + 9;
      ctx.fillStyle = "rgba(6, 14, 28, 0.85)";
      ctx.fillRect(bx - 1, flowY - 1, barW + 2, 4);
      const flowRatio = Math.max(0, Math.min(1, assembly.flowPressure / 100));
      ctx.fillStyle = "#5cf2a7";
      ctx.fillRect(bx, flowY, barW * flowRatio, 2);
      ctx.strokeStyle = "rgba(190, 238, 255, 0.4)";
      ctx.strokeRect(bx - 1, flowY - 1, barW + 2, 4);
      ctx.fillStyle = "#baf8ff";
      ctx.fillText(`${Math.round(assembly.flowPressure)}%`, bx + barW + 3, flowY + 3);

      const stateColor = {
        IDLE: "#b9d1e8",
        COMPRESSING: "#5ce1e6",
        EXPANDING: "#a8f5ff",
        ACTIVATED: "#5cf2a7"
      }[state] || "#b9d1e8";
      ctx.font = "bold 8px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = stateColor;
      ctx.fillText(state, cx, cy + 23);

      if (isNear) {
        ctx.font = "bold 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = stateColor;
        ctx.fillText("[HOLD E / CLICK]", cx, cy - 36);
      }

      ctx.restore();
    }

    drawInflatableBridge(ctx, bridge, time) {
      const amount = Math.max(0, Math.min(1, bridge.inflateProgress));
      const connectionX = bridge.connection.gx * TILE_SIZE + TILE_SIZE / 2;
      const connectionY = bridge.connection.gy * TILE_SIZE + TILE_SIZE / 2;

      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = bridge.airflowActive ? "#8cf0ff" : "rgba(102, 153, 194, 0.65)";
      ctx.lineWidth = bridge.airflowActive ? 5 : 3;
      if (!bridge.active) ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(bridge.sourceX, bridge.sourceY);
      ctx.lineTo(connectionX, connectionY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = bridge.active ? "#a8f5ff" : "#7fa7cd";
      ctx.beginPath();
      ctx.arc(connectionX, connectionY, 5, 0, Math.PI * 2);
      ctx.fill();

      if (bridge.airflowActive) {
        for (let i = 0; i < 4; i += 1) {
          const progress = ((time * 0.9 + i * 0.25) % 1);
          const x = bridge.sourceX + (connectionX - bridge.sourceX) * progress;
          const y = bridge.sourceY + (connectionY - bridge.sourceY) * progress;
          ctx.globalAlpha = 1 - progress * 0.45;
          ctx.fillStyle = "#d9fbff";
          ctx.beginPath();
          ctx.arc(x, y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      for (const cell of bridge.cells) {
        const x = cell.gx * TILE_SIZE;
        const y = cell.gy * TILE_SIZE;
        const height = 8 + amount * 20;
        const top = y + TILE_SIZE - 10 - height;

        if (bridge.active) {
          ctx.fillStyle = `rgba(92, 225, 230, ${0.12 + amount * 0.2})`;
          ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          ctx.fillStyle = "#263f5e";
          ctx.fillRect(x + 5, top + height - 2, TILE_SIZE - 10, 5);
          const surface = ctx.createLinearGradient(x, top, x, top + height);
          surface.addColorStop(0, "#c8f7ff");
          surface.addColorStop(1, "#4eb8d7");
          ctx.fillStyle = surface;
          ctx.fillRect(x + 5, top, TILE_SIZE - 10, height);
          ctx.strokeStyle = "#e7fcff";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 5.5, top + 0.5, TILE_SIZE - 11, height - 1);
          ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
          ctx.fillRect(x + 10, top + 4, TILE_SIZE - 20, 2);
        } else {
          ctx.strokeStyle = "rgba(140, 211, 240, 0.55)";
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(x + 4, y + 7, TILE_SIZE - 8, TILE_SIZE - 14);
          ctx.setLineDash([]);
        }
      }

      ctx.font = "bold 8px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = bridge.active ? "#baf8ff" : "#9bb8d1";
      ctx.fillText(bridge.active ? "INFLATED BRIDGE" : "BRIDGE OFFLINE", connectionX, connectionY - 18);
      ctx.restore();
    }

    drawExitPod(ctx, exit, unlocked, time) {
      const cx = exit.gx * TILE_SIZE + TILE_SIZE / 2;
      const cy = exit.gy * TILE_SIZE + TILE_SIZE / 2;

      ctx.save();
      const pulse = 1 + 0.08 * Math.sin(time * 5);
      ctx.beginPath();
      ctx.arc(cx, cy, 20 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = unlocked ? "rgba(92, 242, 167, 0.25)" : "rgba(255, 92, 124, 0.16)";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = unlocked ? "#5cf2a7" : "#ff5c7c";
      ctx.stroke();

      // Inner beacon diamond
      ctx.fillStyle = unlocked ? "#b6ffdc" : "#ff9fb2";
      ctx.beginPath();
      ctx.moveTo(cx, cy - 11);
      ctx.lineTo(cx + 11, cy);
      ctx.lineTo(cx, cy + 11);
      ctx.lineTo(cx - 11, cy);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawBlock(ctx, block) {
      const x = block.x - block.size / 2;
      const y = block.y - block.size / 2;
      const s = block.size;

      ctx.save();
      const grad = ctx.createLinearGradient(x, y, x + s, y + s);
      grad.addColorStop(0, "#cbf7ff");
      grad.addColorStop(1, "#4aa8d8");
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, s, s);

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);

      // Inner bevel
      ctx.strokeStyle = "rgba(15, 45, 75, 0.35)";
      ctx.strokeRect(x + 7, y + 7, s - 14, s - 14);
      ctx.restore();
    }

    drawCorniceHazard(ctx, cornice, time) {
      const x = cornice.gx * TILE_SIZE;
      const y = cornice.gy * TILE_SIZE;
      const pulse = 0.72 + Math.sin(time * 8) * 0.18;
      const state = cornice.state;
      const label = state === "WARNING"
        ? `MOVE ${cornice.countdown.toFixed(1)}`
        : state === "FALLING"
          ? "SHEARING"
          : state === "COLLAPSED"
            ? `GAP ${cornice.countdown.toFixed(1)}`
            : `SAFE ${Math.ceil(cornice.countdown)}s`;
      const color = state === "WARNING"
        ? "#ffb347"
        : state === "FALLING"
          ? "#ff5c7c"
          : state === "COLLAPSED"
            ? "#9eb8cc"
            : "#8ce8f4";

      ctx.save();
      ctx.globalAlpha = state === "RESTING" ? 0.78 : pulse;
      ctx.fillStyle = "rgba(3, 10, 23, 0.78)";
      ctx.fillRect(x + 4, y + 3, TILE_SIZE - 8, 11);
      ctx.fillStyle = color;
      ctx.font = "700 7px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x + TILE_SIZE / 2, y + 8.5);

      if (state === "WARNING" || state === "FALLING") {
        const duration = state === "WARNING"
          ? cornice.warningDuration
          : cornice.collapseDuration;
        const progress = 1 - Math.max(0, Math.min(1, cornice.countdown / duration));
        ctx.fillStyle = "rgba(9, 20, 35, 0.78)";
        ctx.fillRect(x + 5, y + TILE_SIZE - 5, TILE_SIZE - 10, 3);
        ctx.fillStyle = color;
        ctx.fillRect(x + 5, y + TILE_SIZE - 5, (TILE_SIZE - 10) * progress, 3);
      }
      ctx.restore();
    }

    drawTutorialGuide(ctx, player, assembly, brazier, aligned, positionReady, objectiveIndex, time) {
      if (!assembly || !brazier) return;
      const sourceX = assembly.gx * TILE_SIZE + TILE_SIZE / 2;
      const sourceY = assembly.gy * TILE_SIZE + TILE_SIZE / 2;
      const targetX = brazier.gx * TILE_SIZE + TILE_SIZE / 2;
      const targetY = brazier.gy * TILE_SIZE + TILE_SIZE / 2;
      const pulse = 0.62 + Math.sin(time * 5) * 0.18;
      const guideColor = aligned ? "#5cf2a7" : "#ffbe55";
      const dx = targetX - sourceX;
      const dy = targetY - sourceY;
      const length = Math.hypot(dx, dy) || 1;
      const unitX = dx / length;
      const unitY = dy / length;
      const arrowX = sourceX + dx * 0.55;
      const arrowY = sourceY + dy * 0.55;

      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = guideColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(sourceX + unitX * 18, sourceY + unitY * 18);
      ctx.lineTo(targetX - unitX * 20, targetY - unitY * 20);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.moveTo(arrowX + unitX * 9, arrowY + unitY * 9);
      ctx.lineTo(arrowX - unitX * 7 - unitY * 6, arrowY - unitY * 7 + unitX * 6);
      ctx.moveTo(arrowX + unitX * 9, arrowY + unitY * 9);
      ctx.lineTo(arrowX - unitX * 7 + unitY * 6, arrowY - unitY * 7 - unitX * 6);
      ctx.stroke();

      ctx.strokeStyle = guideColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(targetX, targetY, 24 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = guideColor;
      ctx.font = "bold 9px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(aligned ? "ALIGNED" : "AIM AT FORGE", targetX, targetY - 30);
      ctx.fillText("AIRFLOW", arrowX, arrowY - 11);

      if (!positionReady && objectiveIndex === 0) {
        ctx.strokeStyle = `rgba(92, 225, 230, ${pulse.toFixed(2)})`;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(sourceX, sourceY, 42, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (objectiveIndex === 2) {
        const aimX = player.x + Math.cos(player.aimAngle) * 38;
        const aimY = player.y + Math.sin(player.aimAngle) * 38;
        ctx.strokeStyle = guideColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(player.x, player.y);
        ctx.lineTo(aimX, aimY);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawToken(ctx, token, time) {
      if (token.lost) return;
      ctx.save();
      const fallProgress = token.falling ? Math.max(0, Math.min(1, -token.z / 48)) : 0;
      ctx.translate(token.x, token.y - token.z);
      ctx.rotate(token.falling
        ? fallProgress * Math.PI * 1.8
        : Math.sin(time * 2.5 + token.driftPhase) * 0.06);
      const fallScale = 1 - fallProgress * 0.9;
      ctx.scale(fallScale, fallScale);
      ctx.globalAlpha = 1 - fallProgress * 0.8;

      ctx.shadowColor = "#8cf0ff";
      ctx.shadowBlur = (8 + Math.sin(time * 5 + token.driftPhase) * 2) * (1 - fallProgress);
      ctx.fillStyle = "#d9fbff";
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(9, -2);
      ctx.lineTo(7, 8);
      ctx.lineTo(-7, 8);
      ctx.lineTo(-9, -2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(56, 170, 207, 0.75)";
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(0, 7);
      ctx.lineTo(6, -1);
      ctx.stroke();
      ctx.fillStyle = "#38aacf";
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawShard(ctx, shard, time) {
      if (shard.collected) return;
      const bob = Math.sin(time * 4 + shard.x) * 3;
      ctx.save();
      ctx.translate(shard.x, shard.y + bob);
      ctx.fillStyle = "#ffbe55";
      ctx.shadowColor = "#ff9f43";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawWisp(ctx, wisp, time) {
      ctx.save();
      ctx.translate(wisp.x, wisp.y);
      ctx.rotate(time * 2.4);

      ctx.fillStyle = "rgba(167, 139, 250, 0.25)";
      ctx.beginPath();
      ctx.arc(0, 0, wisp.radius + 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#c084fc";
      ctx.strokeStyle = "#f3e8ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * wisp.radius, Math.sin(a) * wisp.radius);
        ctx.lineTo(Math.cos(a + 0.4) * (wisp.radius * 0.45), Math.sin(a + 0.4) * (wisp.radius * 0.45));
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    drawPlayer(ctx, player, time) {
      const z = player.z || 0;
      const facing = player.facing || 1;
      const walkPhase = player.walkPhase || 0;
      const isMoving = Math.hypot(player.vx, player.vy) > 15;
      const airborne = z > 1;

      // Ground shadow (shrinks as player jumps higher; hidden when falling into abyss)
      if (!player.falling) {
        const shadowScale = Math.max(0.45, 1 - z / 65);
        ctx.save();
        ctx.translate(player.x, player.y + 12);
        ctx.scale(shadowScale, shadowScale * 0.55);
        ctx.fillStyle = `rgba(4, 10, 22, ${(0.48 * shadowScale).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Character body elevated by z
      ctx.save();
      const fallScale = player.falling ? Math.max(0.15, 1 + z / 55) : 1;
      const walkBob = !airborne && isMoving ? Math.abs(Math.sin(walkPhase)) * 2.2 : 0;
      const stretchY = airborne ? 1 + Math.min(0.14, Math.abs(player.vz || 0) * 0.00045) : 1 - (player.landSquash || 0) * 0.18;
      const stretchX = 2 - stretchY;

      ctx.translate(player.x, player.y - z - walkBob);
      ctx.scale(fallScale * stretchX, fallScale * stretchY);
      if (player.falling) {
        ctx.globalAlpha = Math.max(0, 1 + z / 48);
      }

      // Fluttering alpine scarf behind character
      const scarfWave = Math.sin(time * 9 + walkPhase) * 2.5;
      ctx.fillStyle = "#ff9f43";
      ctx.beginPath();
      ctx.moveTo(-facing * 4, -2);
      ctx.quadraticCurveTo(-facing * 14, -4 + scarfWave, -facing * 18, 2 + scarfWave);
      ctx.lineTo(-facing * 14, 6 + scarfWave);
      ctx.closePath();
      ctx.fill();

      // Thermal backpack
      ctx.fillStyle = "#2b4d78";
      ctx.fillRect(facing > 0 ? -13 : 5, -7, 8, 13);
      ctx.fillStyle = "#ffbe55";
      ctx.fillRect(facing > 0 ? -12 : 7, -4, 5, 3);

      // Animated boots (walking stride or tucked jump pose)
      const stride = airborne ? 3 : isMoving ? Math.sin(walkPhase) * 5.5 : 0;
      const liftL = airborne ? -3 : isMoving ? Math.max(0, -Math.cos(walkPhase) * 2.5) : 0;
      const liftR = airborne ? -3 : isMoving ? Math.max(0, Math.cos(walkPhase) * 2.5) : 0;
      ctx.fillStyle = "#162944";
      ctx.fillRect(-7 + stride * 0.6, 8 + liftL, 6, 5);
      ctx.fillRect(1 - stride * 0.6, 8 + liftR, 6, 5);

      // Bellows nozzle pointing toward aimAngle
      ctx.save();
      ctx.rotate(player.aimAngle);
      ctx.fillStyle = "#7ce8ff";
      ctx.fillRect(7, -3.5, 14, 7);
      ctx.fillStyle = "#e8f6ff";
      ctx.fillRect(19, -4.5, 4, 9);
      ctx.restore();

      // Parka / exo-suit torso & hood
      const hurtFlash = player.hurtTimer > 0 && Math.floor(time * 20) % 2 === 0;
      ctx.fillStyle = hurtFlash ? "#ff6b81" : "#eaf6ff";
      ctx.beginPath();
      ctx.arc(0, -1, player.radius - 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "#38bdf8";
      ctx.stroke();

      // Fur/frost collar
      ctx.fillStyle = "#bdeeff";
      ctx.beginPath();
      ctx.ellipse(0, 4, 10, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Helmet visor
      const vx = Math.cos(player.aimAngle) * 3.5;
      const vy = Math.sin(player.aimAngle) * 2.5 - 2;
      ctx.fillStyle = "#0b1e36";
      ctx.beginPath();
      ctx.arc(vx, vy, 6.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#5ce1e6";
      ctx.beginPath();
      ctx.arc(vx + 1.5, vy - 1.5, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    drawWindWarning(ctx, width, height, time, gustWarning, stormActive) {
      if (!gustWarning && !stormActive) return;
      ctx.save();
      if (gustWarning && !stormActive) {
        const pulse = 0.35 + 0.45 * Math.sin(time * 10);
        ctx.strokeStyle = `rgba(255, 190, 85, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 3;
        for (let y = 120; y <= height - 100; y += 95) {
          ctx.beginPath();
          ctx.moveTo(width - 18, y - 10);
          ctx.lineTo(width - 30, y);
          ctx.lineTo(width - 18, y + 10);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    drawTokenWind(ctx, width, height, time, active, warning, direction, strength, event, eventTimer) {
      if (!active && !warning && !event) return;
      ctx.save();

      const dir = direction < 0 ? -1 : 1;
      const pulse = 0.45 + 0.35 * Math.sin(time * 9);
      if (eventTimer > 0) {
        const eventAlpha = Math.min(0.28, eventTimer * 0.28);
        ctx.fillStyle = `rgba(169, 240, 255, ${eventAlpha.toFixed(2)})`;
        if (event === "END") {
          ctx.fillRect(0, 0, 5, height);
          ctx.fillRect(width - 5, 0, 5, height);
        } else {
          ctx.fillRect(dir > 0 ? 0 : width - 5, 0, 5, height);
        }
      }

      if (active || warning) {
        const arrowCount = active ? 4 : 2;
        const spacing = (height - 210) / Math.max(1, arrowCount - 1);
        ctx.strokeStyle = active
          ? `rgba(215, 250, 255, ${pulse.toFixed(2)})`
          : `rgba(255, 202, 107, ${pulse.toFixed(2)})`;
        ctx.lineWidth = active ? 2 : 2.5;

        for (let index = 0; index < arrowCount; index += 1) {
          const y = 110 + spacing * index + Math.sin(time * 5 + index) * 3;
          const startX = dir > 0 ? 15 : width - 15;
          const tipX = startX + dir * (active ? 25 : 20);
          ctx.beginPath();
          ctx.moveTo(startX, y);
          ctx.lineTo(tipX, y);
          ctx.lineTo(tipX - dir * 8, y - 6);
          ctx.moveTo(tipX, y);
          ctx.lineTo(tipX - dir * 8, y + 6);
          ctx.stroke();
        }

        if (active) {
          ctx.fillStyle = "rgba(223, 251, 255, 0.8)";
          ctx.font = "600 11px sans-serif";
          ctx.textAlign = dir > 0 ? "left" : "right";
          ctx.fillText(`TOKEN WIND ${Math.round(strength)}`, dir > 0 ? 14 : width - 14, height - 18);
        }
      }

      ctx.restore();
    }

    drawAtmosphere(ctx, width, height, dt, stormActive) {
      ctx.save();
      const speedMul = stormActive ? 3.2 : 1.0;
      for (const f of this.snowflakes) {
        f.x += f.vx * speedMul * dt;
        f.y += f.vy * (stormActive ? 1.5 : 1.0) * dt;
        if (f.x < -5) f.x = width + 5;
        if (f.y > height + 5) {
          f.y = -5;
          f.x = Math.random() * width;
        }
        ctx.fillStyle = `rgba(225, 245, 255, ${f.alpha})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  global.GlacierArt = new ArtRenderer();
  global.TILE_SIZE = TILE_SIZE;
})(window);

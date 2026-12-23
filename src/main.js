(function (global) {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const sectorLabel = document.getElementById("sectorLabel");
  const warmthValue = document.getElementById("warmthValue");
  const warmthBar = document.getElementById("warmthBar");
  const pressureValue = document.getElementById("pressureValue");
  const pressureBar = document.getElementById("pressureBar");
  const objectivePill = document.getElementById("objectivePill");
  const airflowPill = document.getElementById("airflowPill");
  const stormPill = document.getElementById("stormPill");
  const tokenWindPill = document.getElementById("tokenWindPill");
  const tokenLostPill = document.getElementById("tokenLostPill");
  const cornicePill = document.getElementById("cornicePill");
  const hearthCount = document.getElementById("hearthCount");
  const hearthNetworkSummary = document.getElementById("hearthNetworkSummary");
  const hearthList = document.getElementById("hearthList");
  const levelObjectivePanel = document.getElementById("levelObjectivePanel");
  const levelObjectiveHeading = document.getElementById("levelObjectiveHeading");
  const levelObjectiveProgress = document.getElementById("levelObjectiveProgress");
  const levelObjectiveDescription = document.getElementById("levelObjectiveDescription");
  const levelHearthStatus = document.getElementById("levelHearthStatus");
  const levelHearthTimer = document.getElementById("levelHearthTimer");
  const levelHearthMeter = document.getElementById("levelHearthMeter");
  const levelNetworkStep = document.getElementById("levelNetworkStep");
  const levelBridgesStep = document.getElementById("levelBridgesStep");
  const levelPlatesStep = document.getElementById("levelPlatesStep");
  const levelExitStep = document.getElementById("levelExitStep");
  const levelOverallMeter = document.getElementById("levelOverallMeter");
  const hintText = document.getElementById("hintText");
  const tutorialBanner = document.getElementById("tutorialBanner");
  const tutorialTitle = document.getElementById("tutorialTitle");
  const tutorialText = document.getElementById("tutorialText");
  const tutorialToggleBtn = document.getElementById("tutorialToggleBtn");
  const hearthPanel = document.getElementById("hearthPanel");
  const trainingPanel = document.getElementById("trainingPanel");
  const trainingProgress = document.getElementById("trainingProgress");
  const trainingStepTitle = document.getElementById("trainingStepTitle");
  const trainingInstruction = document.getElementById("trainingInstruction");
  const trainingFeedback = document.getElementById("trainingFeedback");
  const trainingObjectives = document.getElementById("trainingObjectives");
  const trainingAlignment = document.getElementById("trainingAlignment");
  const trainingPressure = document.getElementById("trainingPressure");
  const trainingPressureValue = document.getElementById("trainingPressureValue");
  const trainingAirflow = document.getElementById("trainingAirflow");
  const trainingAirflowValue = document.getElementById("trainingAirflowValue");
  const trainingTemperature = document.getElementById("trainingTemperature");
  const trainingTemperatureValue = document.getElementById("trainingTemperatureValue");

  const titleOverlay = document.getElementById("titleOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const levelClearOverlay = document.getElementById("levelClearOverlay");
  const trainingCompleteOverlay = document.getElementById("trainingCompleteOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const victoryOverlay = document.getElementById("victoryOverlay");

  const clearTitle = document.getElementById("clearTitle");
  const clearEyebrow = document.getElementById("clearEyebrow");
  const clearStats = document.getElementById("clearStats");
  const loseTitle = document.getElementById("loseTitle");
  const loseReason = document.getElementById("loseReason");
  const victoryStats = document.getElementById("victoryStats");

  function syncHearthHud(
    hearths,
    completed,
    required,
    inRange,
    networksComplete,
    networksRequired,
    holdDuration
  ) {
    hearthCount.textContent = `${completed}/${required}`;
    hearthNetworkSummary.textContent =
      `IN RANGE ${inRange}/${required} · NETWORKS ${networksComplete}/${networksRequired} SECURED`;
    hearthNetworkSummary.classList.toggle("network-ready", inRange === required);

    while (hearthList.children.length < hearths.length) {
      const row = document.createElement("div");
      row.className = "hearth-row";

      const heading = document.createElement("div");
      heading.className = "hearth-row-header";
      const name = document.createElement("span");
      name.className = "hearth-name";
      const temperature = document.createElement("span");
      temperature.className = "hearth-temperature";
      heading.append(name, temperature);

      const status = document.createElement("span");
      status.className = "hearth-state";

      const meter = document.createElement("div");
      meter.className = "hearth-meter";
      meter.setAttribute("role", "img");
      const rangeBand = document.createElement("span");
      rangeBand.className = "hearth-range-band";
      rangeBand.setAttribute("aria-hidden", "true");
      const fill = document.createElement("div");
      fill.className = "hearth-meter-fill";
      fill.setAttribute("aria-hidden", "true");
      const lowerThreshold = document.createElement("span");
      lowerThreshold.className = "hearth-threshold lower";
      lowerThreshold.setAttribute("aria-hidden", "true");
      const upperThreshold = document.createElement("span");
      upperThreshold.className = "hearth-threshold upper";
      upperThreshold.setAttribute("aria-hidden", "true");
      meter.append(rangeBand, fill, lowerThreshold, upperThreshold);
      row.append(heading, status, meter);
      hearthList.append(row);
    }

    hearths.forEach((hearth, index) => {
      const row = hearthList.children[index];
      row.querySelector(".hearth-name").textContent = hearth.name;
      row.querySelector(".hearth-temperature").textContent = `${hearth.temperature.toFixed(1)}°`;
      const status = row.querySelector(".hearth-state");
      const progress = Math.min(hearth.holdDuration || holdDuration, hearth.progress);
      const statusText = {
        HEATING: "Heating",
        COOLING: "Cooling",
        STABLE: "Temperature Stable",
        LOW: "Temperature Too Low",
        OVERHEATED: "Temperature Too High",
        COMPLETED: "Required Temperature Reached"
      }[hearth.status] || hearth.status;
      const outOfRange = hearth.status === "LOW" || hearth.status === "OVERHEATED";
      const detail = outOfRange ? ` · ${hearth.thermalMode.toLowerCase()}` : "";
      const rangeLabel = hearth.inRange && !hearth.completed ? "IN RANGE · " : "";
      const target = `${hearth.requiredTemp}-${hearth.maxRequiredTemp}°`;
      status.textContent = hearth.completed && hearth.inRange
        ? statusText
        : `${rangeLabel}${statusText}${detail} · ${target}${hearth.completed ? " · SECURED" : ` · ${progress.toFixed(1)}/${(hearth.holdDuration || holdDuration).toFixed(1)}s`}`;
      const statusClass = hearth.status === "LOW"
        ? "low"
        : hearth.status === "OVERHEATED"
          ? "overheated"
          : hearth.completed && hearth.inRange
          ? "completed"
          : hearth.inRange
            ? "in-range"
            : hearth.status.toLowerCase();
      status.className = `hearth-state ${statusClass}`;
      const fill = row.querySelector(".hearth-meter-fill");
      fill.style.width = `${hearth.temperature}%`;
      fill.className = `hearth-meter-fill ${statusClass}`;
      const meter = row.querySelector(".hearth-meter");
      meter.setAttribute(
        "aria-label",
        `${hearth.temperature} degrees; required range ${hearth.requiredTemp} to ${hearth.maxRequiredTemp} degrees`
      );
      const rangeBand = row.querySelector(".hearth-range-band");
      rangeBand.style.left = `${(hearth.requiredTemp / hearth.maxTemperature) * 100}%`;
      rangeBand.style.width = `${((hearth.maxRequiredTemp - hearth.requiredTemp) / hearth.maxTemperature) * 100}%`;
      row.querySelector(".hearth-threshold.lower").style.left =
        `${(hearth.requiredTemp / hearth.maxTemperature) * 100}%`;
      row.querySelector(".hearth-threshold.upper").style.left =
        `${(hearth.maxRequiredTemp / hearth.maxTemperature) * 100}%`;
    });

    while (hearthList.children.length > hearths.length) {
      hearthList.lastElementChild.remove();
    }
  }

  function syncLevelObjectiveHud(objective) {
    const active = Boolean(objective);
    levelObjectivePanel.classList.toggle("hidden", !active);
    if (!active) return;

    levelObjectiveHeading.textContent = objective.title;
    levelObjectiveDescription.textContent = objective.description;
    const group = objective.groups.find((item) => !item.completed) || objective.groups[0];
    if (group) {
      levelHearthStatus.textContent = group.completed
        ? `${group.name} secured`
        : group.ready
          ? `${group.name} · in range and maintaining`
          : `${group.name} needs range and airflow`;
      levelHearthTimer.textContent = group.completed
        ? `${group.duration.toFixed(1)}s · COMPLETE`
        : `${group.progress.toFixed(1)}/${group.duration.toFixed(1)}s · ${group.remaining.toFixed(1)}s left`;
      levelHearthMeter.style.width =
        `${Math.min(100, (group.progress / group.duration) * 100)}%`;
      levelHearthStatus.classList.toggle("complete", group.completed);
      levelHearthStatus.classList.toggle("ready", group.ready && !group.completed);
    }

    const progressTotal = objective.networksTotal + objective.bridgesTotal +
      objective.platesTotal + 1;
    const progressComplete = objective.networksComplete + objective.platesActive +
      objective.bridgesActive + Number(objective.completed);
    levelObjectiveProgress.textContent = `${progressComplete}/${progressTotal}`;
    levelOverallMeter.style.width = progressTotal
      ? `${(progressComplete / progressTotal) * 100}%`
      : "0%";
    levelNetworkStep.textContent = objective.networksComplete === objective.networksTotal
      ? `Hearth networks: ${objective.networksTotal}/${objective.networksTotal} secured`
      : `Hearth networks: ${objective.networksComplete}/${objective.networksTotal} secured`;
    levelNetworkStep.classList.toggle(
      "complete",
      objective.networksComplete === objective.networksTotal
    );
    levelBridgesStep.classList.toggle("hidden", objective.bridgesTotal === 0);
    levelBridgesStep.textContent =
      `Lane bridges: ${objective.bridgesActive}/${objective.bridgesTotal} inflated`;
    levelBridgesStep.classList.toggle(
      "complete",
      objective.bridgesActive === objective.bridgesTotal
    );
    levelPlatesStep.textContent =
      `Rune Plates: ${objective.platesActive}/${objective.platesTotal} active`;
    levelPlatesStep.classList.toggle(
      "complete",
      objective.platesActive === objective.platesTotal
    );
    levelExitStep.textContent = objective.completed
      ? "Extraction pod: reached"
      : objective.exitUnlocked
        ? "Extraction pod: unlocked · reach the beacon"
        : "Extraction pod: locked";
    levelExitStep.classList.toggle("complete", objective.completed);
  }

  function syncTrainingHud(training) {
    const active = Boolean(training);
    trainingPanel.classList.toggle("hidden", !active);
    hearthPanel.classList.toggle("hidden", active);
    if (!active) return;

    while (trainingObjectives.children.length < training.objectives.length) {
      const item = document.createElement("li");
      item.className = "training-objective";
      trainingObjectives.append(item);
    }
    while (trainingObjectives.children.length > training.objectives.length) {
      trainingObjectives.lastElementChild.remove();
    }

    const completed = new Set(training.completedObjectives);
    training.objectives.forEach((objective, index) => {
      const item = trainingObjectives.children[index];
      item.textContent = `${completed.has(objective.id) ? "✓" : index + 1} ${objective.title}`;
      item.classList.toggle("complete", completed.has(objective.id));
      item.classList.toggle(
        "current",
        index === training.objectiveIndex && !completed.has(objective.id)
      );
    });

    const count = training.objectives.length;
    trainingProgress.textContent = training.objectiveIndex >= count
      ? `${count}/${count} COMPLETE`
      : `STEP ${training.objectiveIndex + 1}/${count}`;
    trainingStepTitle.textContent = training.currentObjective
      ? training.currentObjective.title
      : "All objectives complete";
    trainingInstruction.textContent = training.currentObjective
      ? training.currentObjective.instruction
      : "Training complete. Continue to Frostbite Ridge when ready.";
    trainingFeedback.textContent = training.feedback;
    trainingAlignment.textContent = training.aimAligned
      ? `ALIGNED ${training.direction > 0 ? "→" : "←"}`
      : training.positionReady
        ? "AIM AT FORGE"
        : "MOVE TO STATION";
    trainingAlignment.classList.toggle("aligned", training.aimAligned);
    trainingPressure.style.width = `${training.pressure}%`;
    trainingPressureValue.textContent = `${Math.round(training.pressure)}%`;
    trainingAirflow.style.width = `${training.airflow}%`;
    trainingAirflowValue.textContent = `${Math.round(training.airflow)}%`;
    trainingTemperature.style.width = `${training.forgeTemperature}%`;
    trainingTemperatureValue.textContent =
      `${training.forgeTemperature.toFixed(0)}° · ${training.forgeMode}`;
  }

  function showOnlyOverlay(target) {
    [
      titleOverlay,
      pauseOverlay,
      levelClearOverlay,
      trainingCompleteOverlay,
      gameOverOverlay,
      victoryOverlay
    ].forEach((el) => {
      el.classList.toggle("hidden", el !== target);
    });
  }

  const engine = new global.GlacierEngine(canvas, {
    onHud(hud) {
      sectorLabel.textContent = hud.sectorName;
      hintText.textContent = hud.hint;
      warmthValue.textContent = `${hud.warmth}%`;
      warmthBar.style.width = `${hud.warmth}%`;
      pressureValue.textContent = `${hud.pressure}%`;
      pressureBar.style.width = `${hud.pressure}%`;
      syncHearthHud(
        hud.hearths,
        hud.hearthsComplete,
        hud.hearthsRequired,
        hud.hearthsInRange,
        hud.hearthNetworksComplete,
        hud.hearthNetworksRequired,
        hud.hearthHoldDuration
      );
      syncTrainingHud(hud.training);
      syncLevelObjectiveHud(hud.levelObjective);
      objectivePill.textContent = hud.training
        ? `TRAINING ${Math.min(hud.training.objectiveIndex + 1, hud.training.objectives.length)}/${hud.training.objectives.length}`
        : hud.exitUnlocked
          ? "Pod Unlocked!"
          : `Plates: ${hud.platesActive}/${hud.platesTotal} · Hearths: ${hud.hearthsComplete}/${hud.hearthsRequired}`;
      airflowPill.textContent = `AIRFLOW ${hud.airflowPercent}%`;
      airflowPill.classList.toggle("flow-active", hud.airflowActive);
      const hasWindEvent = Boolean(hud.tokenWindEvent && hud.tokenWindEventTimer > 0);
      const windArrow = hud.tokenWindDirection > 0 ? "→" : "←";
      tokenWindPill.classList.toggle(
        "hidden",
        !hud.tokenWindActive && !hud.tokenWindWarning && !hasWindEvent
      );
      tokenWindPill.classList.toggle("active", hud.tokenWindActive);
      tokenWindPill.classList.toggle("event", hasWindEvent);
      if (hasWindEvent && hud.tokenWindEvent === "START") {
        tokenWindPill.textContent = `GUST START ${windArrow}`;
      } else if (hasWindEvent && hud.tokenWindEvent === "SHIFT") {
        tokenWindPill.textContent = `WIND SHIFT ${windArrow}`;
      } else if (hasWindEvent && hud.tokenWindEvent === "END") {
        tokenWindPill.textContent = "GUST ENDED";
      } else if (hud.tokenWindActive) {
        tokenWindPill.textContent = `WIND ${windArrow} ${hud.tokenWindStrength}`;
      } else if (hud.tokenWindWarning) {
        tokenWindPill.textContent = `WIND INCOMING ${windArrow} ${hud.tokenWindStrength}`;
      }
      tokenLostPill.classList.toggle("hidden", hud.tokensLost === 0);
      tokenLostPill.textContent = `TOKENS LOST ${hud.tokensLost}`;
      const corniceWarning = hud.cornices.find((cornice) => cornice.state === "WARNING");
      const corniceFalling = hud.cornices.find((cornice) => cornice.state === "FALLING");
      const collapsedCornices = hud.cornices.filter((cornice) => cornice.state === "COLLAPSED").length;
      const nextCornice = hud.cornices
        .filter((cornice) => cornice.state === "RESTING")
        .sort((a, b) => a.countdown - b.countdown)[0];
      cornicePill.classList.toggle("warning", Boolean(corniceWarning));
      cornicePill.classList.toggle("active", Boolean(corniceFalling));
      if (corniceFalling) {
        cornicePill.textContent = `CORNICE SHEARING ${corniceFalling.countdown.toFixed(1)}s`;
      } else if (corniceWarning) {
        cornicePill.textContent = `MOVE! CORNICE ${corniceWarning.countdown.toFixed(1)}s`;
      } else if (collapsedCornices) {
        cornicePill.textContent = `OPEN CORNICE GAPS ${collapsedCornices}`;
      } else if (nextCornice) {
        cornicePill.textContent = `CORNICES SAFE · ${Math.ceil(nextCornice.countdown)}s`;
      } else {
        cornicePill.classList.add("hidden");
      }
      cornicePill.classList.toggle("hidden", hud.cornices.length === 0);
      stormPill.classList.toggle("hidden", !hud.stormActive && !hud.gustWarning);
      if (hud.stormActive) {
        stormPill.textContent = "GUST ACTIVE";
      } else if (hud.gustWarning) {
        stormPill.textContent = "WIND INCOMING";
      }
      if (hud.tutorial && !hud.training && engine.state === "PLAYING") {
        tutorialTitle.textContent = hud.tutorial.title;
        tutorialText.textContent = hud.tutorial.text;
        tutorialBanner.classList.remove("hidden");
      } else {
        tutorialBanner.classList.add("hidden");
      }
    },
    onStateChange(state, info) {
      if (state !== "PLAYING") {
        tutorialBanner.classList.add("hidden");
      }
      if (state === "TITLE") {
        showOnlyOverlay(titleOverlay);
      } else if (state === "PLAYING") {
        showOnlyOverlay(null);
      } else if (state === "PAUSED") {
        showOnlyOverlay(pauseOverlay);
      } else if (state === "LEVEL_CLEAR") {
        clearEyebrow.textContent = info.levelIndex === 0
          ? "LEVEL 1 COMPLETE"
          : "SECTOR CLEARED";
        clearTitle.textContent = info.levelIndex === 0
          ? "Frostbite Ridge Secured!"
          : `${info.levelName} Complete`;
        clearStats.textContent = info.levelIndex === 0
          ? `Both linked hearths held between 70° and 90° while supplied with airflow. The Rune Plates are active. Cleared in ${info.levelTime.toFixed(1)}s with ${info.warmth}% Suit Warmth remaining.`
          : `Cleared in ${info.levelTime.toFixed(1)}s with ${info.warmth}% Suit Warmth remaining.`;
        document.getElementById("nextLevelBtn").textContent = info.levelIndex === 0
          ? "Continue to Starfall Crevasse"
          : "Proceed to Sector 2";
        showOnlyOverlay(levelClearOverlay);
      } else if (state === "TUTORIAL_COMPLETE") {
        showOnlyOverlay(trainingCompleteOverlay);
      } else if (state === "GAME_OVER") {
        loseTitle.textContent = info.loseInfo.title;
        loseReason.textContent = info.loseInfo.reason;
        showOnlyOverlay(gameOverOverlay);
      } else if (state === "VICTORY") {
        victoryStats.textContent = `Both alpine sectors cleared in ${info.totalTime.toFixed(1)}s (${info.restarts} restarts).`;
        showOnlyOverlay(victoryOverlay);
      }
    }
  });

  // UI Buttons
  document.getElementById("startTutorialBtn").addEventListener("click", () => {
    engine.startTutorial();
    showOnlyOverlay(null);
  });
  document.getElementById("startCampaignBtn").addEventListener("click", () => {
    engine.startCampaign(0);
    showOnlyOverlay(null);
  });
  document.getElementById("startLevel2Btn").addEventListener("click", () => {
    engine.startCampaign(1);
    showOnlyOverlay(null);
  });
  document.getElementById("resumeBtn").addEventListener("click", () => engine.togglePause());
  document.getElementById("pauseRestartBtn").addEventListener("click", () => {
    engine.restartLevel();
    showOnlyOverlay(null);
  });
  document.getElementById("backToTitleBtn").addEventListener("click", () => {
    engine.state = "TITLE";
    showOnlyOverlay(titleOverlay);
  });
  document.getElementById("nextLevelBtn").addEventListener("click", () => {
    engine.loadLevel(1, true);
    showOnlyOverlay(null);
  });
  document.getElementById("continueToSector1Btn").addEventListener("click", () => {
    engine.startCampaign(0);
    showOnlyOverlay(null);
  });
  document.getElementById("repeatTutorialBtn").addEventListener("click", () => {
    engine.startTutorial();
    showOnlyOverlay(null);
  });
  document.getElementById("replayLevelBtn").addEventListener("click", () => {
    engine.restartLevel();
    showOnlyOverlay(null);
  });
  document.getElementById("retryBtn").addEventListener("click", () => {
    engine.restartLevel();
    showOnlyOverlay(null);
  });
  document.getElementById("loseMenuBtn").addEventListener("click", () => {
    engine.state = "TITLE";
    showOnlyOverlay(titleOverlay);
  });
  document.getElementById("playAgainBtn").addEventListener("click", () => {
    engine.startCampaign(0);
    showOnlyOverlay(null);
  });
  document.getElementById("victoryMenuBtn").addEventListener("click", () => {
    engine.state = "TITLE";
    showOnlyOverlay(titleOverlay);
  });

  const muteBtn = document.getElementById("muteBtn");
  document.getElementById("dismissTutorialBtn").addEventListener("click", () => {
    global.GlacierTutorial.dismissCurrent();
    tutorialBanner.classList.add("hidden");
  });
  tutorialToggleBtn.addEventListener("click", () => {
    const enabled = global.GlacierTutorial.toggleEnabled();
    tutorialToggleBtn.style.opacity = enabled ? "1" : "0.45";
    if (!enabled) tutorialBanner.classList.add("hidden");
  });
  muteBtn.addEventListener("click", () => {
    const muted = global.GlacierAudio.toggleMute();
    muteBtn.textContent = muted ? "🔇" : "🔊";
  });
  document.getElementById("restartBtn").addEventListener("click", () => {
    if (engine.state !== "TITLE") {
      engine.restartLevel();
      showOnlyOverlay(null);
    }
  });
  document.getElementById("pauseBtn").addEventListener("click", () => engine.togglePause());

  // Keyboard input
  window.addEventListener("keydown", (e) => {
    engine.keys.add(e.code);
    if (e.code === "Space") {
      e.preventDefault();
      engine.triggerJump();
    } else if (e.code === "KeyE" && !e.repeat) {
      engine.beginBellowsPump("keyboard");
    } else if (e.code === "KeyF") {
      engine.triggerExhale();
    } else if (e.code === "KeyR" && engine.state !== "TITLE") {
      engine.restartLevel();
      showOnlyOverlay(null);
    } else if (e.code === "KeyP" || e.code === "Escape") {
      engine.togglePause();
    } else if (e.code === "KeyM") {
      const muted = global.GlacierAudio.toggleMute();
      muteBtn.textContent = muted ? "🔇" : "🔊";
    } else if (e.code === "KeyX") {
      global.GlacierTutorial.dismissCurrent();
      tutorialBanner.classList.add("hidden");
    } else if (e.code === "KeyH") {
      const enabled = global.GlacierTutorial.toggleEnabled();
      tutorialToggleBtn.style.opacity = enabled ? "1" : "0.45";
      if (!enabled) tutorialBanner.classList.add("hidden");
    }
  });

  window.addEventListener("keyup", (e) => {
    engine.keys.delete(e.code);
    if (e.code === "KeyE") {
      engine.releaseBellowsPump("keyboard");
    }
  });

  // Mouse aim & bellows input
  function updateMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    engine.mouse.x = (e.clientX - rect.left) * scaleX;
    engine.mouse.y = (e.clientY - rect.top) * scaleY;
  }

  canvas.addEventListener("mousemove", updateMousePos);
  canvas.addEventListener("mousedown", (e) => {
    updateMousePos(e);
    if (e.button === 0) {
      engine.mouse.leftDown = true;
      if (!engine.beginBellowsPumpAt(engine.mouse.x, engine.mouse.y)) {
        engine.triggerExhale();
      }
    } else if (e.button === 2) {
      engine.mouse.rightDown = true;
    }
  });
  window.addEventListener("mouseup", (e) => {
    if (e.button === 0) {
      engine.mouse.leftDown = false;
      engine.releaseBellowsPump("mouse");
    }
    if (e.button === 2) engine.mouse.rightDown = false;
  });
  window.addEventListener("blur", () => {
    engine.releaseBellowsPump("keyboard");
    engine.releaseBellowsPump("mouse");
    engine.keys.clear();
    engine.mouse.leftDown = false;
    engine.mouse.rightDown = false;
  });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  // Main loop
  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    engine.update(dt);
    engine.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})(window);

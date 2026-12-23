(function (global) {
  "use strict";

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastInhaleAt = 0;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    playTone(freq, duration, type = "sine", gainVal = 0.12, endFreq = null) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }

      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    playNoise(duration, filterFreq = 900, gainVal = 0.14) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = filterFreq;
      filter.Q.value = 1.1;

      const gain = ctx.createGain();
      gain.gain.value = gainVal;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();
    }

    exhale(overcharged = false) {
      this.playNoise(overcharged ? 0.28 : 0.18, overcharged ? 750 : 1050, overcharged ? 0.22 : 0.14);
      this.playTone(overcharged ? 180 : 140, 0.16, "triangle", overcharged ? 0.14 : 0.08, 65);
    }

    bellowsPump(pressureRatio) {
      const ratio = Math.max(0, Math.min(1, pressureRatio));
      this.playNoise(0.1, 520 + ratio * 360, 0.07);
      this.playTone(180 + ratio * 100, 0.13, "triangle", 0.08, 300 + ratio * 180);
    }

    bellowsActivate() {
      this.playNoise(0.24, 680, 0.12);
      this.playTone(294, 0.3, "triangle", 0.13, 587);
    }

    bridgeInflate() {
      this.playNoise(0.38, 420, 0.1);
      this.playTone(196, 0.42, "sine", 0.1, 392);
    }

    inhale() {
      const now = performance.now();
      if (now - this.lastInhaleAt < 140) return;
      this.lastInhaleAt = now;
      this.playTone(210, 0.12, "sine", 0.04, 340);
    }

    plate() {
      this.playTone(523.25, 0.14, "sine", 0.12, 783.99);
    }

    brazier() {
      this.playNoise(0.22, 500, 0.12);
      this.playTone(330, 0.24, "triangle", 0.1, 495);
    }

    hearthHeating() {
      this.playTone(360, 0.12, "sine", 0.045, 480);
    }

    hearthCooling() {
      this.playTone(360, 0.16, "triangle", 0.045, 220);
    }

    hearthRequired() {
      this.playTone(659.25, 0.2, "triangle", 0.1, 987.77);
    }

    hearthWarning() {
      this.playTone(220, 0.24, "triangle", 0.09, 110);
    }

    hearthOverheat() {
      this.playTone(440, 0.22, "sawtooth", 0.08, 180);
    }

    linkedHearthsComplete() {
      [523.25, 659.25, 783.99].forEach((note, index) => {
        setTimeout(() => this.playTone(note, 0.2, "triangle", 0.1), index * 75);
      });
    }

    melt() {
      this.playNoise(0.26, 1800, 0.1);
    }

    pickup() {
      this.playTone(659.25, 0.1, "sine", 0.11, 987.77);
    }

    hit() {
      this.playTone(170, 0.2, "sawtooth", 0.11, 70);
    }

    crack() {
      this.playNoise(0.12, 1400, 0.11);
    }

    tokenLost() {
      this.playTone(220, 0.22, "triangle", 0.1, 55);
      this.playNoise(0.18, 650, 0.07);
    }

    tokenMove() {
      this.playTone(620, 0.08, "sine", 0.035, 430);
    }

    tokenImpact() {
      this.playTone(300, 0.1, "triangle", 0.055, 150);
    }

    tokenFall() {
      this.playTone(480, 0.18, "sine", 0.07, 170);
    }

    corniceWarning() {
      this.playTone(520, 0.16, "triangle", 0.075, 330);
      this.playTone(390, 0.18, "triangle", 0.055, 260);
    }

    corniceCollapse() {
      this.playNoise(0.42, 780, 0.16);
      this.playTone(170, 0.36, "sawtooth", 0.09, 55);
    }

    corniceImpact() {
      this.playNoise(0.2, 1150, 0.11);
      this.playTone(130, 0.2, "triangle", 0.08, 65);
    }

    tutorialStepComplete() {
      this.playTone(587.33, 0.14, "sine", 0.075, 783.99);
    }

    tutorialComplete() {
      [523.25, 659.25, 783.99].forEach((note, index) => {
        setTimeout(() => this.playTone(note, 0.2, "triangle", 0.11), index * 90);
      });
    }

    tokenWindStart() {
      this.playNoise(0.3, 620, 0.075);
      this.playTone(220, 0.24, "triangle", 0.07, 440);
    }

    tokenWindShift() {
      this.playNoise(0.2, 980, 0.06);
      this.playTone(440, 0.18, "sine", 0.06, 330);
    }

    tokenWindEnd() {
      this.playTone(330, 0.22, "sine", 0.055, 180);
    }

    jump() {
      this.playTone(260, 0.13, "sine", 0.09, 480);
    }

    land(onIce = false) {
      this.playNoise(0.08, onIce ? 1600 : 850, 0.07);
    }

    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        setTimeout(() => this.playTone(n, 0.24, "triangle", 0.12), idx * 90);
      });
    }

    lose() {
      const notes = [330, 261.63, 196];
      notes.forEach((n, idx) => {
        setTimeout(() => this.playTone(n, 0.26, "sawtooth", 0.09, n * 0.8), idx * 110);
      });
    }
  }

  global.GlacierAudio = new SoundEngine();
})(window);

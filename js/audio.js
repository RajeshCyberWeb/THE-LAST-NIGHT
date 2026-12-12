// ==========================================================================
// THE LAST NIGHT - Procedural Web Audio Engine (js/audio.js)
// Phase 7: Horror Ambience, Wood/Concrete/Water Footsteps & Level Transitions
// ==========================================================================

export class AudioManager {
  constructor(settings) {
    this.settings = { ...settings };
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambienceActive = false;
    this.ambienceNodes = [];
    this.noiseBuffer = null;
  }

  // Initializes or resumes the AudioContext after a user gesture (browser policy).
  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(2.0);
      this.applySettings(this.settings);
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    return true;
  }

  // Updates Master, Music/Ambience, and SFX volume levels smoothly.
  applySettings(settings) {
    this.settings = { ...this.settings, ...settings };
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const master = Math.max(0, Math.min(1, Number(this.settings.masterVolume) || 0));
    const music = Math.max(0, Math.min(1, Number(this.settings.musicVolume) || 0));
    const sfx = Math.max(0, Math.min(1, Number(this.settings.sfxVolume) || 0));

    this.masterGain.gain.setTargetAtTime(master, now, 0.04);
    this.musicGain.gain.setTargetAtTime(music * 0.32, now, 0.06);
    this.sfxGain.gain.setTargetAtTime(sfx * 0.45, now, 0.04);
  }

  // Creates a reusable white-noise buffer for wind, footsteps, and horror texture.
  createNoiseBuffer(durationSeconds) {
    const length = Math.floor(this.ctx.sampleRate * durationSeconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // Starts the continuous dark horror ambient drone and hollow wind bed.
  startAmbience() {
    if (!this.unlock() || this.ambienceActive) return;
    this.ambienceActive = true;

    const now = this.ctx.currentTime;

    // 1. Deep dissonant sub-drone (two slightly detuned low oscillators)
    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    const droneFilter = this.ctx.createBiquadFilter();
    const droneGain = this.ctx.createGain();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();

    oscA.type = "sawtooth";
    oscA.frequency.setValueAtTime(44, now);
    oscB.type = "triangle";
    oscB.frequency.setValueAtTime(45.35, now);

    droneFilter.type = "lowpass";
    droneFilter.frequency.setValueAtTime(125, now);
    droneFilter.Q.setValueAtTime(2.5, now);

    lfo.type = "sine";
    lfo.frequency.setValueAtTime(0.09, now);
    lfoGain.gain.setValueAtTime(42, now);
    lfo.connect(lfoGain);
    lfoGain.connect(droneFilter.frequency);

    droneGain.gain.setValueAtTime(0.001, now);
    droneGain.gain.exponentialRampToValueAtTime(0.45, now + 1.8);

    oscA.connect(droneFilter);
    oscB.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(this.musicGain);

    oscA.start(now);
    oscB.start(now);
    lfo.start(now);

    // 2. Hollow cold wind hiss through abandoned corridors
    const windSource = this.ctx.createBufferSource();
    windSource.buffer = this.noiseBuffer;
    windSource.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.setValueAtTime(310, now);
    windFilter.Q.setValueAtTime(4.2, now);

    const windLfo = this.ctx.createOscillator();
    const windLfoGain = this.ctx.createGain();
    windLfo.frequency.setValueAtTime(0.06, now);
    windLfoGain.gain.setValueAtTime(110, now);
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);

    const windGain = this.ctx.createGain();
    windGain.gain.setValueAtTime(0.001, now);
    windGain.gain.exponentialRampToValueAtTime(0.18, now + 2.2);

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.musicGain);

    windSource.start(now);
    windLfo.start(now);

    this.ambienceNodes = [oscA, oscB, lfo, windSource, windLfo];
  }

  // Subtle tick when hovering over menu buttons.
  playUiHover() {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.03);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  // Crisp metallic click when pressing UI buttons.
  playUiClick() {
    if (!this.unlock()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "square";
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.055);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  // Tactile switch click for turning the flashlight ON or OFF.
  playFlashlightToggle(isOn) {
    if (!this.unlock()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(isOn ? 580 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(isOn ? 880 : 210, now + 0.04);

    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  // Realistic footstep sound for wood, concrete, or shallow flooded water.
  playFootstep(surface = "concrete") {
    if (!this.ctx || this.ctx.state !== "running" || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    if (surface === "water") {
      // Splashy noise burst
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(950 + Math.random() * 260, now);
      filter.Q.setValueAtTime(1.1, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now, Math.random() * 0.8, 0.14);

      // Soft low puddle plop
      const osc = this.ctx.createOscillator();
      const plopGain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(220 + Math.random() * 40, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.08);
      plopGain.gain.setValueAtTime(0.14, now);
      plopGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

      osc.connect(plopGain);
      plopGain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.09);
      return;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    const baseFreq = surface === "wood" ? 260 : 490;
    filter.frequency.setValueAtTime(baseFreq + Math.random() * 90, now);
    filter.Q.setValueAtTime(1.8, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, Math.random() * 0.8, 0.07);
  }

  // Short eerie chime when picking up keys, fuses, keycards, batteries, or notes.
  playPickup() {
    if (!this.unlock()) return;
    const now = this.ctx.currentTime;
    const freqs = [520, 740];

    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const start = now + idx * 0.07;

      osc.type = "sine";
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.2, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  }

  // Deep resonant chime played when descending or ascending to a new floor.
  playLevelTransition() {
    if (!this.unlock()) return;
    const now = this.ctx.currentTime;
    const notes = [146.83, 220.0, 293.66];

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.12;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.2, start + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.95);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 1.0);
    });
  }

  // Dull metallic rattle when trying a locked door without required items.
  playLockedDoor() {
    if (!this.unlock()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.11);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  // Sharp low impact sting when the player takes damage.
  playDamage() {
    if (!this.unlock()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.28);

    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  // Double-thump heartbeat triggered when a monster is near or health is critical.
  playHeartbeat(intensity = 0.6) {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const vol = Math.max(0.1, Math.min(0.65, intensity * 0.55));
    const beats = [0, 0.19];

    beats.forEach((offset, idx) => {
      const start = now + offset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, start);
      osc.frequency.exponentialRampToValueAtTime(28, start + 0.14);

      gain.gain.setValueAtTime(idx === 0 ? vol : vol * 0.72, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.15);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.16);
    });
  }

  // Dissonant horror sting played the instant a monster detects the player.
  playMonsterSpot() {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const freqs = [196, 207.65, 415.3];

    freqs.forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.86, now + 0.45);

      filter.type = "bandpass";
      filter.frequency.setValueAtTime(680, now);
      filter.Q.setValueAtTime(2.0, now);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.5);
    });
  }

  // Distant eerie creak / metallic groan for periodic horror atmosphere events.
  playHorrorCreak() {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    const startFreq = 140 + Math.random() * 90;
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.linearRampToValueAtTime(startFreq * 0.62, now + 0.35);
    osc.frequency.linearRampToValueAtTime(startFreq * 0.78, now + 0.72);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(420, now);
    filter.Q.setValueAtTime(6.0, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.8);
  }

  // Faint electrical sputter when flashlight battery is critically low.
  playBatteryFlicker() {
    if (!this.ctx || this.ctx.state !== "running" || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(1800, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, Math.random() * 0.5, 0.06);
  }

  // Heavy descending horror toll when the player dies.
  playGameOver() {
    if (!this.unlock()) return;
    const now = this.ctx.currentTime;
    const notes = [110, 103.8, 73.4];

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.22;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.82, start + 0.65);

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(340, start);

      gain.gain.setValueAtTime(0.24, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.7);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.72);
    });
  }

  // Warm atmospheric chord when escaping the building.
  playVictory() {
    if (!this.unlock()) return;
    const now = this.ctx.currentTime;
    const notes = [261.63, 329.63, 392.0, 523.25];

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.1;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.18, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 1.1);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 1.15);
    });
  }
}

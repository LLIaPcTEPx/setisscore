class SoundEngine {
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private ambientOsc1: OscillatorNode | null = null;
  private ambientOsc2: OscillatorNode | null = null;
  private ambientLfo: OscillatorNode | null = null;
  private isAmbientRunning = false;

  private masterVolume = 0.7;
  private sfxVolume = 0.75;
  private rngVolume = 0.8;
  private ambientVolume = 0.35;
  private ambientEnabled = false;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public updateSettings(opts: {
    masterVolume: number;
    sfxVolume: number;
    rngVolume: number;
    ambientVolume: number;
    ambientEnabled: boolean;
    muted: boolean;
  }) {
    this.masterVolume = Math.max(0, Math.min(1, opts.masterVolume / 100));
    this.sfxVolume = Math.max(0, Math.min(1, opts.sfxVolume / 100));
    this.rngVolume = Math.max(0, Math.min(1, opts.rngVolume / 100));
    this.ambientVolume = Math.max(0, Math.min(1, opts.ambientVolume / 100));
    this.ambientEnabled = opts.ambientEnabled;
    this.muted = opts.muted;

    this.syncAmbient();
  }

  public unlockAudio() {
    this.ensureContext();
    this.syncAmbient();
  }

  private getEffectiveSfxGain(): number {
    if (this.muted) return 0;
    return this.masterVolume * this.sfxVolume;
  }

  private getEffectiveRngGain(): number {
    if (this.muted) return 0;
    return this.masterVolume * this.rngVolume;
  }

  private syncAmbient() {
    const targetGain =
      this.muted || !this.ambientEnabled
        ? 0
        : this.masterVolume * this.ambientVolume * 0.12;

    if (targetGain > 0.001 && !this.isAmbientRunning) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      try {
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 1.2);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(340, ctx.currentTime);

        const osc1 = ctx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(110, ctx.currentTime); // A2

        const osc2 = ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(164.81, ctx.currentTime); // E3

        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.12, ctx.currentTime);
        const lfoGain = ctx.createGain();
        lfoGain.gain.setValueAtTime(90, ctx.currentTime);
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc1.start();
        osc2.start();
        lfo.start();

        this.ambientGain = gain;
        this.ambientOsc1 = osc1;
        this.ambientOsc2 = osc2;
        this.ambientLfo = lfo;
        this.isAmbientRunning = true;
      } catch {
        // Ignore audio init errors
      }
    } else if (this.isAmbientRunning && this.ambientGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, now);
      this.ambientGain.gain.linearRampToValueAtTime(targetGain, now + 0.4);
      if (targetGain <= 0.0005) {
        setTimeout(() => {
          if (this.muted || !this.ambientEnabled) {
            try {
              this.ambientOsc1?.stop();
              this.ambientOsc2?.stop();
              this.ambientLfo?.stop();
            } catch {
              // ignore
            }
            this.ambientOsc1 = null;
            this.ambientOsc2 = null;
            this.ambientLfo = null;
            this.ambientGain = null;
            this.isAmbientRunning = false;
          }
        }, 450);
      }
    }
  }

  public playClick(isCrit = false, isSpecialProc = false) {
    const vol = this.getEffectiveSfxGain();
    if (vol <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const jitter = 0.96 + Math.random() * 0.08;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isCrit ? 'triangle' : 'sine';

    const baseFreq = isSpecialProc ? 520 : isCrit ? 390 : 250;
    osc.frequency.setValueAtTime(baseFreq * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(
      (isSpecialProc ? 880 : isCrit ? 620 : 140) * jitter,
      now + (isCrit ? 0.13 : 0.085)
    );

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol * (isCrit ? 0.24 : 0.16), now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + (isCrit ? 0.15 : 0.095));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playUpgrade(isMilestone = false) {
    const vol = this.getEffectiveSfxGain();
    if (vol <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = isMilestone ? [330, 440, 554.37, 659.25, 880] : [392, 523.25, 659.25];
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isMilestone ? 'triangle' : 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol * 0.18, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + (isMilestone ? 0.35 : 0.18));

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playCrystal() {
    const vol = this.getEffectiveSfxGain();
    if (vol <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [880, 1174.66, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.04;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol * 0.16, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playOvercharge() {
    const vol = this.getEffectiveSfxGain();
    if (vol <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.32);

    osc.frequency.setValueAtTime(130.81, now);
    osc.frequency.exponentialRampToValueAtTime(523.25, now + 0.35);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol * 0.16, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public playPrestige() {
    const vol = this.getEffectiveSfxGain();
    if (vol <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const chord = [220, 277.18, 329.63, 440, 659.25, 880];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i < 2 ? 'triangle' : 'sine';
      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol * 0.17, t + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  public playRngTick(progress = 0.5) {
    const vol = this.getEffectiveRngGain();
    if (vol <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(460 + progress * 240, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.032);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol * 0.11, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.036);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playAuraReveal(rarity: number) {
    const vol = this.getEffectiveRngGain();
    if (vol <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    let notes = [440, 554.37];
    let duration = 0.25;

    if (rarity >= 5000) {
      notes = [293.66, 440, 554.37, 659.25, 880, 1108.73, 1318.51];
      duration = 0.95;
    } else if (rarity >= 500) {
      notes = [329.63, 440, 554.37, 659.25, 880, 1046.5];
      duration = 0.7;
    } else if (rarity >= 50) {
      notes = [392, 493.88, 587.33, 783.99];
      duration = 0.45;
    } else if (rarity >= 10) {
      notes = [440, 554.37, 659.25];
      duration = 0.32;
    }

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = rarity >= 500 ? 'triangle' : 'sine';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol * 0.2, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.05);
    });
  }
}

export const soundEngine = new SoundEngine();

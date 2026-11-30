class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private volume: number = 0.7;

  private ensureContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.01) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  public getVolume(): number {
    return this.volume;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak: number = 0.12,
    delay: number = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const scaledPeak = gainPeak * this.volume;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, gainPeak: number = 0.08) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const scaledPeak = gainPeak * this.volume;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(scaledPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
  }

  public clickRune() {
    this.playTone(520, 420, 0.05, 'triangle', 0.08);
  }

  public selectOperator() {
    this.playTone(660, 740, 0.06, 'sine', 0.08);
  }

  public invalidFormula() {
    this.playTone(190, 140, 0.14, 'sawtooth', 0.06);
  }

  public normalStrike() {
    this.playNoise(0.09, 1400, 0.09);
    this.playTone(320, 160, 0.12, 'triangle', 0.1);
  }

  public critStrike() {
    this.playNoise(0.14, 2200, 0.13);
    this.playTone(523.25, 1046.5, 0.18, 'triangle', 0.14, 0);
    this.playTone(783.99, 1567.98, 0.22, 'sine', 0.11, 0.04);
  }

  public heal() {
    this.playTone(440, 554.37, 0.14, 'sine', 0.09, 0);
    this.playTone(554.37, 659.25, 0.18, 'sine', 0.09, 0.07);
  }

  public shield() {
    this.playTone(280, 420, 0.12, 'square', 0.05);
  }

  public parry() {
    this.playTone(880, 1320, 0.16, 'triangle', 0.14, 0);
    this.playTone(1320, 1760, 0.2, 'sine', 0.1, 0.03);
  }

  public playerHurt() {
    this.playNoise(0.12, 480, 0.11);
    this.playTone(150, 75, 0.18, 'sawtooth', 0.1);
  }

  public enemyDefeat() {
    this.playTone(330, 440, 0.1, 'triangle', 0.09, 0);
    this.playTone(440, 660, 0.16, 'triangle', 0.09, 0.07);
  }

  public bossWarning() {
    this.playTone(110, 98, 0.35, 'sawtooth', 0.1, 0);
    this.playTone(146.83, 130.81, 0.4, 'sawtooth', 0.09, 0.18);
  }

  public stageClear() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.22, 'triangle', 0.11, idx * 0.09);
    });
  }
}

export const soundEngine = new SoundEngine();

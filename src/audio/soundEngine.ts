class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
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

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainVal = 0.14
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  private playNoise(duration: number, gainVal = 0.2, lowpassHz = 600) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpassHz;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  playJump() {
    this.playTone(220, 520, 0.14, 'triangle', 0.14);
  }

  playSwing() {
    this.playTone(340, 110, 0.1, 'sawtooth', 0.11);
  }

  playShoot(kind: string) {
    if (kind === 'laser') {
      this.playTone(980, 260, 0.16, 'sawtooth', 0.13);
    } else if (kind === 'bazooka') {
      this.playTone(180, 65, 0.28, 'sawtooth', 0.18);
      this.playNoise(0.22, 0.14, 900);
    } else if (kind === 'shotgun') {
      this.playNoise(0.18, 0.22, 1200);
      this.playTone(160, 50, 0.14, 'square', 0.15);
    } else {
      this.playTone(460, 130, 0.08, 'square', 0.1);
    }
  }

  playExplosion() {
    this.playNoise(0.45, 0.28, 420);
    this.playTone(110, 32, 0.36, 'sawtooth', 0.2);
  }

  playTntPlace() {
    this.playTone(190, 95, 0.07, 'triangle', 0.16);
    this.playNoise(0.05, 0.1, 700);
  }

  playCoin() {
    this.playTone(987, 987, 0.06, 'sine', 0.12);
    setTimeout(() => this.playTone(1318, 1318, 0.14, 'sine', 0.12), 60);
  }

  playZombieHit() {
    this.playTone(140, 70, 0.11, 'square', 0.12);
  }

  playCrateOpen() {
    this.playTone(523, 523, 0.09, 'triangle', 0.15);
    setTimeout(() => this.playTone(659, 659, 0.09, 'triangle', 0.15), 90);
    setTimeout(() => this.playTone(784, 1046, 0.22, 'triangle', 0.16), 180);
  }

  playEat() {
    this.playTone(320, 460, 0.08, 'sine', 0.12);
    setTimeout(() => this.playTone(400, 560, 0.09, 'sine', 0.12), 90);
  }

  playWar3000() {
    this.playTone(440, 880, 0.18, 'sawtooth', 0.16);
    setTimeout(() => this.playTone(880, 440, 0.22, 'sawtooth', 0.16), 180);
  }

  playPhonePing() {
    this.playTone(720, 1080, 0.1, 'sine', 0.1);
  }

  speakText(text: string, pitch = 1.0, rate = 1.08) {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'es-MX';
      utter.pitch = pitch;
      utter.rate = rate;
      utter.volume = 0.85;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore if speech synthesis is blocked
    }
  }
}

export const soundEngine = new SoundEngine();

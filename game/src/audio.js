// Gobble Run — all sound is synthesised with WebAudio, no audio files. A gobble is a
// quick falling chirp, a pickup is a bright blip, a hit is a low thud, a dash is a whoosh.
export class GobbleAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  gobble() {
    this.tone(320, 0.09, 'square', 0.5, 180);
    setTimeout(() => this.tone(280, 0.08, 'square', 0.4, 160), 90);
    setTimeout(() => this.tone(360, 0.12, 'square', 0.45, 200), 180);
  }

  pickup() {
    this.tone(660, 0.1, 'sine', 0.6, 990);
  }

  drumstick() {
    this.tone(523, 0.12, 'sine', 0.6, 523);
    setTimeout(() => this.tone(659, 0.12, 'sine', 0.6, 659), 110);
    setTimeout(() => this.tone(784, 0.2, 'sine', 0.6, 784), 220);
  }

  hit() {
    this.tone(140, 0.25, 'sawtooth', 0.8, 55);
    this.tone(90, 0.3, 'triangle', 0.7, 40);
  }

  dash() {
    this.tone(500, 0.18, 'sawtooth', 0.25, 1400);
  }

  zone() {
    this.tone(392, 0.12, 'triangle', 0.5, 392);
    setTimeout(() => this.tone(523, 0.18, 'triangle', 0.5, 523), 120);
  }

  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.25, 'triangle', 0.6, f), i * 140);
    });
  }

  caught() {
    [330, 262, 196, 131].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.3, 'sawtooth', 0.5, f * 0.9), i * 160);
    });
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}

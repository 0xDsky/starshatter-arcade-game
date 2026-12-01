// STARSHATTER — synthesized sound, no audio files.
// Every effect is a few oscillators through one gain node, built on the
// first user gesture (browsers refuse audio before that). Nothing here can
// throw: a missing AudioContext just means a silent game.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  _tone(freq, dur, type = 'square', vol = 1, slideTo = null) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Silence is always acceptable.
    }
  }

  _noise(dur, vol = 1) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      const gain = this.ctx.createGain();
      src.buffer = buf;
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    } catch {
      // Silence is always acceptable.
    }
  }

  shoot() {
    this._tone(880, 0.07, 'square', 0.35, 320);
  }

  // The pickup chime climbs with the chain, so a hot streak sounds hot.
  shard(chain) {
    const base = 520 + Math.min(chain, 8) * 70;
    this._tone(base, 0.09, 'sine', 0.6);
    this._tone(base * 1.5, 0.12, 'sine', 0.35);
  }

  boom() {
    this._noise(0.28, 0.9);
    this._tone(140, 0.25, 'sawtooth', 0.5, 40);
  }

  hit() {
    this._noise(0.4, 1);
    this._tone(220, 0.4, 'sawtooth', 0.7, 55);
  }

  nova() {
    this._tone(180, 0.7, 'sine', 0.8, 1400);
    this._noise(0.6, 0.5);
  }

  waveClear() {
    [523, 659, 784].forEach((f, i) => {
      setTimeout(() => this._tone(f, 0.16, 'triangle', 0.6), i * 90);
    });
  }

  gameOver() {
    [392, 311, 233].forEach((f, i) => {
      setTimeout(() => this._tone(f, 0.35, 'triangle', 0.6), i * 180);
    });
  }
}

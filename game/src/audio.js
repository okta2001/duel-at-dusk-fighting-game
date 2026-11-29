// Procedural sound for Duel at Dusk: short WebAudio blips, no audio files. A swing
// whooshes, a landed hit thuds, a blocked hit ticks metallic, the bell rings at the
// round's start and a low boom lands with a knockout. The context wakes lazily on
// the first user gesture; screenshot scenes never make a sound.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  wake() {
    if (this.ctx || this.muted) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      this.muted = true;
    }
  }

  tone(freqA, freqB, seconds, type, gain) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), t0 + seconds);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds);
  }

  swing() { this.tone(620, 180, 0.09, 'bandpass', 0.10); }
  hit(heavy) { this.tone(heavy ? 150 : 210, 55, heavy ? 0.22 : 0.14, 'triangle', 0.30); }
  block() { this.tone(880, 660, 0.06, 'square', 0.10); }
  bell() { this.tone(1240, 1180, 0.5, 'sine', 0.16); this.tone(1860, 1800, 0.34, 'sine', 0.07); }
  ko() { this.tone(220, 34, 0.6, 'sawtooth', 0.26); }
}

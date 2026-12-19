class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try {
      this.muted = localStorage.getItem('sopa_muted') === 'true';
    } catch {
      this.muted = false;
    }
  }

  ensureCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(val) {
    this.muted = val;
    try {
      localStorage.setItem('sopa_muted', String(val));
    } catch {}
  }

  tone(freq, type = 'sine', duration = 0.08, vol = 0.055, delay = 0) {
    if (this.muted) return;
    try {
      this.ensureCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {}
  }

  playTap(pitchOffset = 0) {
    this.tone(360 + pitchOffset * 38, 'sine', 0.055, 0.04);
  }

  playFound(combo = 0) {
    const scale = [1, 1.06, 1.12, 1.19, 1.26, 1.33, 1.41];
    const mult = scale[Math.min(combo, scale.length - 1)];
    this.tone(440 * mult, 'sine', 0.14, 0.06, 0);
    this.tone(659.25 * mult, 'triangle', 0.18, 0.055, 0.07);
    this.tone(880 * mult, 'sine', 0.25, 0.045, 0.14);
  }

  playError() {
    this.tone(190, 'triangle', 0.11, 0.045, 0);
    this.tone(155, 'triangle', 0.14, 0.04, 0.06);
  }

  playHint() {
    this.tone(784, 'sine', 0.18, 0.045, 0);
    this.tone(1174.66, 'sine', 0.28, 0.04, 0.09);
  }

  playLevelWin() {
    this.tone(523.25, 'triangle', 0.14, 0.065, 0);
    this.tone(659.25, 'triangle', 0.14, 0.065, 0.1);
    this.tone(783.99, 'triangle', 0.2, 0.07, 0.2);
    this.tone(1046.5, 'sine', 0.42, 0.06, 0.32);
  }

  playGameOver() {
    this.tone(246.94, 'sawtooth', 0.22, 0.04, 0);
    this.tone(207.65, 'sawtooth', 0.24, 0.04, 0.16);
    this.tone(164.81, 'sawtooth', 0.42, 0.04, 0.34);
  }
}

export const sound = new SoundEngine();

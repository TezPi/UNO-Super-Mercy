// ============================================================================
// UNO!™ NO MERCY PLUS — Procedural Web Audio Sound Engine
// Crisp tactile UNO card snaps + cinematic spell audio effects (100% offline)
// ============================================================================

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  tone(freq, dur = 0.12, type = 'sine', vol = 0.15, freqEnd = null, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur = 0.12, vol = 0.12, filterFreq = 1800, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const bufSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.45));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.Q.setValueAtTime(1.2, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
  }

  // Tactile UNO card sounds
  cardPlay() {
    this.noise(0.075, 0.22, 2200);
    this.tone(320, 0.08, 'triangle', 0.14, 160);
  }

  cardDraw() {
    this.noise(0.06, 0.16, 3200);
    this.tone(520, 0.055, 'sine', 0.07, 680);
  }

  click() {
    this.tone(660, 0.045, 'triangle', 0.09, 880);
  }

  // Action & Spell SFX
  skip() {
    this.tone(420, 0.12, 'sawtooth', 0.14, 190);
    this.tone(240, 0.18, 'square', 0.11, 120, 0.08);
  }

  reverse() {
    this.tone(280, 0.22, 'sine', 0.16, 840);
    this.tone(840, 0.22, 'triangle', 0.13, 340, 0.14);
    this.noise(0.24, 0.1, 1400);
  }

  drawAttack(amount = 4) {
    const heavy = amount >= 10;
    this.tone(heavy ? 180 : 280, heavy ? 0.35 : 0.2, 'sawtooth', heavy ? 0.22 : 0.15, 55);
    this.noise(heavy ? 0.38 : 0.18, heavy ? 0.28 : 0.16, heavy ? 600 : 1200);
    if (amount >= 20) {
      this.tone(110, 0.55, 'sawtooth', 0.26, 36, 0.06);
      this.tone(580, 0.3, 'square', 0.14, 120, 0.12);
    }
  }

  sniperLock() {
    this.tone(1200, 0.06, 'sine', 0.12, 1200, 0);
    this.tone(1500, 0.06, 'sine', 0.12, 1500, 0.1);
    this.tone(1900, 0.1, 'triangle', 0.16, 1900, 0.2);
    this.noise(0.22, 0.25, 900, 0.3);
    this.tone(240, 0.25, 'sawtooth', 0.2, 60, 0.3);
  }

  shield() {
    this.tone(523, 0.25, 'sine', 0.16, 784);
    this.tone(784, 0.35, 'triangle', 0.14, 1046, 0.07);
    this.tone(1318, 0.3, 'sine', 0.1, 1568, 0.12);
  }

  reflect() {
    this.tone(420, 0.14, 'sawtooth', 0.14, 1280);
    this.tone(1280, 0.28, 'triangle', 0.18, 620, 0.12);
    this.tone(1680, 0.2, 'sine', 0.12, 2200, 0.16);
  }

  freeze() {
    this.noise(0.28, 0.18, 5200);
    this.tone(1760, 0.2, 'sine', 0.14, 1180);
    this.tone(2349, 0.28, 'triangle', 0.12, 1480, 0.08);
    this.tone(3136, 0.22, 'sine', 0.09, 2093, 0.16);
  }

  swap() {
    this.tone(330, 0.18, 'triangle', 0.14, 660);
    this.tone(660, 0.2, 'triangle', 0.14, 440, 0.14);
    this.tone(440, 0.24, 'sine', 0.14, 880, 0.26);
  }

  chaos() {
    for (let i = 0; i < 6; i++) {
      this.tone(240 + Math.random() * 800, 0.12, 'sawtooth', 0.09, 180 + Math.random() * 900, i * 0.07);
    }
    this.noise(0.45, 0.16, 1600);
  }

  steal() {
    this.noise(0.12, 0.2, 3600);
    this.tone(920, 0.14, 'sawtooth', 0.13, 380);
    this.tone(620, 0.12, 'triangle', 0.12, 1100, 0.1);
  }

  cleanse() {
    [523, 659, 784, 1046].forEach((f, idx) => {
      this.tone(f, 0.22, 'sine', 0.12, f * 1.15, idx * 0.06);
    });
  }

  lock() {
    this.tone(200, 0.12, 'square', 0.16, 140);
    this.tone(140, 0.22, 'square', 0.18, 95, 0.11);
    this.noise(0.15, 0.22, 1100, 0.08);
  }

  rouletteTick() {
    this.tone(920, 0.03, 'triangle', 0.1, 700);
  }

  unoShout() {
    this.tone(523, 0.14, 'triangle', 0.2, 523, 0);
    this.tone(659, 0.14, 'triangle', 0.2, 659, 0.1);
    this.tone(784, 0.18, 'triangle', 0.22, 784, 0.2);
    this.tone(1046, 0.38, 'sawtooth', 0.18, 1080, 0.32);
  }

  mercyKO() {
    this.tone(220, 0.35, 'sawtooth', 0.25, 65);
    this.tone(180, 0.45, 'square', 0.22, 48, 0.12);
    this.noise(0.55, 0.3, 450, 0.05);
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.12, 0.24, 0.36, 0.56, 0.7];
    notes.forEach((n, i) => {
      this.tone(n, i === notes.length - 1 ? 0.55 : 0.18, 'triangle', 0.2, n, times[i]);
      this.tone(n * 0.5, i === notes.length - 1 ? 0.55 : 0.18, 'sine', 0.12, n * 0.5, times[i]);
    });
  }
}

export const sfx = new SoundEngine();

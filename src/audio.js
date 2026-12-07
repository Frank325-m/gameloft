// WebAudio 合成音效，无需任何音频文件。
export class Audio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // 浏览器要求先有一次真实点击才能出声
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(m) {
    this.muted = m;
  }

  tone(freq, dur, { type = 'sine', vol = 0.25, delay = 0, slideTo = null } = {}) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  shoot() {
    this.tone(900, 0.12, { type: 'triangle', vol: 0.15, slideTo: 300 });
  }

  pop(combo = 0) {
    const base = 440 * Math.pow(2, Math.min(combo, 7) / 12);
    this.tone(base, 0.14, { type: 'sine', vol: 0.3, slideTo: base * 1.8 });
    this.tone(base * 2, 0.1, { type: 'triangle', vol: 0.12, delay: 0.03 });
  }

  gold() {
    [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.18, { type: 'triangle', vol: 0.22, delay: i * 0.07 }));
  }

  rainbow() {
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone(f, 0.22, { type: 'sine', vol: 0.25, delay: i * 0.06 }));
  }

  miss() {
    this.tone(220, 0.1, { type: 'sine', vol: 0.08, slideTo: 150 });
  }

  combo() {
    this.tone(1200, 0.08, { type: 'square', vol: 0.06 });
  }

  win(stars = 1) {
    const notes = [523, 659, 784, 1047];
    notes.slice(0, 2 + stars).forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', vol: 0.25, delay: i * 0.14 }));
  }

  click() {
    this.tone(660, 0.06, { type: 'triangle', vol: 0.15 });
  }
}

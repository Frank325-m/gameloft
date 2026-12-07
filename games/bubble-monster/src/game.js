import { DIFFICULTY, GAME, BUBBLE_TYPES, NORMAL_COLORS } from './config.js';
import { Bubble, Particle, Shot } from './entities.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const RAINBOW = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa'];

export class Game {
  constructor() {
    this.W = 1280;
    this.H = 720;
    this.listeners = [];
    this.running = false;
    this.start('easy', 'play');
    this.running = false;
  }

  on(cb) {
    this.listeners.push(cb);
  }

  emit(type, data = {}) {
    for (const cb of this.listeners) cb(type, data);
  }

  resize(W, H) {
    this.W = W;
    this.H = H;
  }

  get scale() {
    return this.H / 1080;
  }

  // mode: 'play' 正式一局；'tutorial' 教学（无计时，只出普通泡泡）
  start(difficulty, mode = 'play') {
    this.difficultyKey = difficulty;
    this.cfg = DIFFICULTY[difficulty];
    this.mode = mode;
    this.bubbles = [];
    this.particles = [];
    this.shots = [];
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.hits = 0;
    this.shotsFired = 0;
    this.timeLeft = GAME.duration;
    this.time = 0;
    this.lastHitAt = -Infinity;
    this.spawnT = 0;
    this.flash = 0;
    this.running = true;
    const n = mode === 'tutorial' ? GAME.tutorialTarget : 3;
    for (let i = 0; i < n; i++) this.spawn(rand(0.45, 0.85) * this.H);
  }

  get multiplier() {
    if (this.combo >= GAME.comboTier3) return 3;
    if (this.combo >= GAME.comboTier2) return 2;
    return 1;
  }

  pickType() {
    if (this.mode === 'tutorial') return BUBBLE_TYPES[0];
    let n = Math.random() * BUBBLE_TYPES.reduce((s, t) => s + t.weight, 0);
    for (const t of BUBBLE_TYPES) {
      n -= t.weight;
      if (n <= 0) return t;
    }
    return BUBBLE_TYPES[0];
  }

  spawn(y = null) {
    const type = this.pickType();
    const tut = this.mode === 'tutorial';
    const r = this.cfg.radius * type.scale * this.scale * (tut ? 1.25 : 1);
    const vy = this.cfg.speed * type.speed * this.scale * (tut ? 0.5 : 1);
    const margin = r * 1.4;
    const color = type.id === 'fast' ? '#f783ac' : pick(NORMAL_COLORS);
    this.bubbles.push(
      new Bubble({ x: rand(margin, this.W - margin), y: y ?? this.H + r, r, vy, type, color }),
    );
  }

  update(dt) {
    if (!this.running) return;
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt * 1.8);

    if (this.mode === 'play') {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.combo > 0 && this.time - this.lastHitAt > GAME.comboWindow) this.combo = 0;
    }

    this.spawnT -= dt;
    const cap = this.mode === 'tutorial' ? GAME.tutorialTarget : GAME.maxBubbles;
    if (this.spawnT <= 0 && this.bubbles.length < cap) {
      this.spawn();
      this.spawnT = this.mode === 'tutorial' ? 0.3 : this.cfg.spawn * rand(0.8, 1.2);
    }

    for (const b of this.bubbles) {
      b.update(dt);
      if (b.y < -b.r * 1.5) b.dead = true;
    }
    this.bubbles = this.bubbles.filter((b) => !b.dead);
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => !p.dead).slice(-300);
    for (const s of this.shots) s.update(dt);
    this.shots = this.shots.filter((s) => !s.dead);

    if (this.mode === 'play' && this.timeLeft <= 0) {
      this.running = false;
      this.emit('end', this.summary());
    }
  }

  summary() {
    const stars = this.cfg.stars;
    const rating = this.score >= stars[2] ? 3 : this.score >= stars[1] ? 2 : this.score >= stars[0] ? 1 : 0;
    return {
      score: this.score,
      maxCombo: this.maxCombo,
      hits: this.hits,
      shots: this.shotsFired,
      rating,
      difficulty: this.difficultyKey,
    };
  }

  fire(x, y) {
    if (!this.running) return;
    this.shotsFired++;
    const s = this.scale;
    this.shots.push(new Shot(this.W / 2, this.H + 20, x, y));
    this.emit('shoot');

    const tol = this.cfg.tolerance * s;
    let best = null;
    let bestD = Infinity;
    for (const b of this.bubbles) {
      const d = Math.hypot(b.x - x, b.y - y);
      if (d <= b.r + tol && d < bestD) {
        best = b;
        bestD = d;
      }
    }

    if (!best) {
      for (let i = 0; i < 5; i++) {
        this.particles.push(
          new Particle({
            kind: 'puff', x: x + rand(-10, 10), y: y + rand(-10, 10), vx: rand(-60, 60), vy: rand(-80, -20),
            g: 0, life: 0.4, size: 8 * s, color: 'rgba(255,255,255,0.7)',
          }),
        );
      }
      this.emit('miss');
      return;
    }

    if (best.type.id === 'rainbow') {
      this.flash = 1;
      const all = [...this.bubbles];
      for (const b of all) this.pop(b, true);
      this.emit('rainbow');
    } else {
      this.pop(best, false);
    }
  }

  registerHit() {
    this.combo = this.time - this.lastHitAt > GAME.comboWindow ? 1 : this.combo + 1;
    this.lastHitAt = this.time;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
  }

  pop(b, viaRainbow) {
    if (b.dead) return;
    b.dead = true;
    this.hits++;
    if (!viaRainbow) this.registerHit();
    else this.lastHitAt = this.time;
    const gain = b.type.value * this.multiplier;
    if (this.mode === 'play') this.score += gain;
    this.burst(b);
    const label = this.multiplier > 1 ? `+${gain}  ×${this.multiplier}` : `+${gain}`;
    if (this.mode === 'play') {
      this.particles.push(
        new Particle({
          kind: 'text', x: b.x, y: b.y - b.r * 0.3, vx: 0, vy: -140 * this.scale, g: 0, life: 0.9,
          size: Math.max(28, b.r * 0.6), color: b.type.id === 'gold' ? '#ffd43b' : '#fff', text: label,
        }),
      );
    }
    this.bubbles = this.bubbles.filter((x) => !x.dead);
    if (!viaRainbow) {
      if (b.type.id === 'gold') this.emit('gold');
      else this.emit('hit', { combo: this.combo });
      if (this.mode === 'play' && (this.combo === GAME.comboTier2 || this.combo === GAME.comboTier3)) this.emit('combo');
    }
    this.emit('popped', { bubble: b });
  }

  burst(b) {
    const s = this.scale;
    const isGold = b.type.id === 'gold';
    const n = isGold ? 30 : 16;
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(150, 520) * s;
      const star = isGold || (b.type.id === 'fast' && i % 3 === 0);
      this.particles.push(
        new Particle({
          kind: star ? 'star' : 'confetti',
          x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 150 * s, g: 700 * s,
          life: rand(0.6, 1.1), size: star ? rand(8, 16) * s : rand(10, 20) * s,
          color: b.type.id === 'rainbow' ? pick(RAINBOW) : isGold ? pick(['#ffd43b', '#fff3bf', '#fff']) : pick([b.color, '#fff', pick(RAINBOW)]),
          rot: rand(0, 6), vr: rand(-10, 10),
        }),
      );
    }
  }

  draw(ctx) {
    for (const b of this.bubbles) b.draw(ctx);
    for (const s of this.shots) s.draw(ctx);
    for (const p of this.particles) p.draw(ctx);
    if (this.flash > 0) {
      const g = ctx.createLinearGradient(0, 0, this.W, this.H);
      RAINBOW.forEach((c, i) => g.addColorStop(i / 5, c));
      ctx.save();
      ctx.globalAlpha = this.flash * 0.45;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.restore();
    }
  }
}

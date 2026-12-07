export function starPath(ctx, x, y, r, rot = 0, points = 5, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * inner;
    const a = rot + (Math.PI * i) / points - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export class Bubble {
  constructor({ x, y, r, vy, type, color }) {
    this.baseX = x;
    this.x = x;
    this.y = y;
    this.r = r;
    this.vy = vy;
    this.type = type;
    this.color = color;
    this.phase = Math.random() * Math.PI * 2;
    this.freq = 1 + Math.random() * 1.2;
    this.amp = r * (0.15 + Math.random() * 0.2);
    this.age = 0;
    this.dead = false;
  }

  update(dt) {
    this.age += dt;
    this.y -= this.vy * dt;
    this.x = this.baseX + Math.sin(this.age * this.freq + this.phase) * this.amp;
  }

  draw(ctx) {
    const { x, y, r } = this;
    const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    if (this.type.id === 'rainbow') {
      const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa'].forEach((c, i) => g.addColorStop(i / 5, c));
      ctx.fillStyle = g;
    } else if (this.type.id === 'gold') {
      grad.addColorStop(0, '#fff3bf');
      grad.addColorStop(0.6, '#ffd43b');
      grad.addColorStop(1, '#f59f00');
      ctx.fillStyle = grad;
    } else {
      grad.addColorStop(0, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.35, this.color);
      grad.addColorStop(1, this.color);
      ctx.fillStyle = grad;
    }

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = r * 0.25;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = Math.max(2, r * 0.06);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.stroke();

    // 高光
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.4, y - r * 0.5, r * 0.18, r * 0.1, -0.7, 0, Math.PI * 2);
    ctx.fill();

    this.drawFace(ctx);

    if (this.type.id === 'gold') {
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 3; i++) {
        const a = this.age * 2 + (i * Math.PI * 2) / 3;
        starPath(ctx, x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2, r * 0.16, a, 4, 0.3);
        ctx.fill();
      }
    }
  }

  drawFace(ctx) {
    const { x, y, r } = this;
    const blink = Math.sin(this.age * 1.7 + this.phase) > 0.97;
    const ex = r * 0.3;
    const ey = y - r * 0.08;
    ctx.fillStyle = '#fff';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      if (blink) {
        ctx.fillStyle = '#333';
        ctx.fillRect(x + s * ex - r * 0.12, ey - 1.5, r * 0.24, 3);
        ctx.fillStyle = '#fff';
      } else {
        ctx.ellipse(x + s * ex, ey, r * 0.15, r * 0.19, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#222';
        ctx.beginPath();
        ctx.arc(x + s * ex + r * 0.02, ey + r * 0.02, r * 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
      }
    }
    ctx.strokeStyle = '#333';
    ctx.lineWidth = Math.max(2, r * 0.06);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y + r * 0.12, r * 0.28, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,150,0.35)';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + s * r * 0.52, y + r * 0.2, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export class Particle {
  constructor(o) {
    Object.assign(
      this,
      { kind: 'confetti', x: 0, y: 0, vx: 0, vy: 0, g: 600, life: 1, age: 0, size: 8, color: '#fff', rot: 0, vr: 0, text: '' },
      o,
    );
    this.max = this.life;
  }

  get dead() {
    return this.age >= this.life;
  }

  update(dt) {
    this.age += dt;
    this.vy += this.g * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.rot += this.vr * dt;
  }

  draw(ctx) {
    const t = this.age / this.max;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t * t);
    ctx.fillStyle = this.color;
    if (this.kind === 'confetti') {
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rot);
      ctx.fillRect(-this.size / 2, -this.size / 4, this.size, this.size / 2);
    } else if (this.kind === 'star') {
      starPath(ctx, this.x, this.y, this.size, this.rot);
      ctx.fill();
    } else if (this.kind === 'puff') {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size * (1 + t), 0, Math.PI * 2);
      ctx.fill();
    } else if (this.kind === 'text') {
      ctx.font = `800 ${this.size}px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.strokeText(this.text, this.x, this.y);
      ctx.fillText(this.text, this.x, this.y);
    }
    ctx.restore();
  }
}

// 纯视觉效果的飞行星星（命中已在发射瞬间判定）
export class Shot {
  constructor(x0, y0, x1, y1, dur = 0.14) {
    Object.assign(this, { x0, y0, x1, y1, dur, age: 0 });
  }

  get dead() {
    return this.age >= this.dur;
  }

  update(dt) {
    this.age += dt;
  }

  draw(ctx) {
    const t = Math.min(1, this.age / this.dur);
    const x = this.x0 + (this.x1 - this.x0) * t;
    const y = this.y0 + (this.y1 - this.y0) * t;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,230,120,0.6)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.x0 + (x - this.x0) * 0.6, this.y0 + (y - this.y0) * 0.6);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = '#ffd43b';
    starPath(ctx, x, y, 18, this.age * 20);
    ctx.fill();
    ctx.restore();
  }
}

export function drawCrosshair(ctx, x, y, { alpha = 1, fire = 0, dwell = 0, armed = true, scale = 1 } = {}) {
  const r = (34 + fire * 14) * scale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 9 * scale;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = armed ? '#ffd43b' : '#ff922b';
  ctx.lineWidth = 5 * scale;
  ctx.stroke();
  if (dwell > 0) {
    ctx.strokeStyle = '#51cf66';
    ctx.lineWidth = 8 * scale;
    ctx.beginPath();
    ctx.arc(x, y, r + 10 * scale, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * dwell);
    ctx.stroke();
  }
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4 * scale;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * r * 0.45, y + dy * r * 0.45);
    ctx.lineTo(x + dx * r * 1.25, y + dy * r * 1.25);
    ctx.stroke();
  }
  ctx.fillStyle = '#ff6b6b';
  ctx.beginPath();
  ctx.arc(x, y, 5 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

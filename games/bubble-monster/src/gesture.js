import { GESTURE as G } from './config.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp01 = (v) => Math.min(1, Math.max(0, v));

// 把 MediaPipe 21 个关键点变成「准星坐标 + 发射事件」。
// 输出的 x,y 是归一化的视频坐标（已镜像、已平滑），发射时使用回溯后的 fireX/fireY。
export class GestureEngine {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 0.5;
    this.y = 0.5;
    this.hasPos = false;
    this.history = [];
    this.lastT = 0;
    this.lastSeen = -Infinity;
    this.closed = true;
    this.armed = false;
    this.openSince = null;
    this.thumbGap = 0;
    this.pinchGap = 0;
  }

  update(lm, now) {
    let fired = false;
    let fireX = this.x;
    let fireY = this.y;

    if (lm) {
      this.lastSeen = now;
      const tip = lm[8];
      const rawX = 1 - tip.x;
      const rawY = tip.y;

      if (!this.hasPos) {
        this.x = rawX;
        this.y = rawY;
        this.hasPos = true;
      } else {
        const dt = Math.min(0.1, Math.max(0.001, (now - this.lastT) / 1000));
        const speed = Math.hypot(rawX - this.x, rawY - this.y) / dt;
        const k = clamp01(speed / G.smoothSpeedRef);
        const alpha = G.smoothMin + (G.smoothMax - G.smoothMin) * k;
        this.x += (rawX - this.x) * alpha;
        this.y += (rawY - this.y) * alpha;
      }
      this.lastT = now;
      this.history.push({ t: now, x: this.x, y: this.y });
      while (this.history.length > 1 && now - this.history[0].t > G.historyMs) this.history.shift();

      const handSize = Math.max(dist(lm[0], lm[9]), 1e-4);
      const thumb = lm[4];
      this.thumbGap = Math.min(dist(thumb, lm[5]), dist(thumb, lm[6]), dist(thumb, lm[9])) / handSize;
      this.pinchGap = dist(thumb, lm[8]) / handSize;

      if (this.thumbGap < G.closeThumbGap || this.pinchGap < G.closePinchGap) {
        this.closed = true;
      } else if (this.thumbGap > G.openThumbGap && this.pinchGap > G.openPinchGap) {
        this.closed = false;
      }

      if (this.closed) {
        if (this.armed) {
          fired = true;
          const p = this.lagged(now);
          fireX = p.x;
          fireY = p.y;
        }
        this.armed = false;
        this.openSince = null;
      } else {
        if (this.openSince === null) this.openSince = now;
        if (now - this.openSince >= G.armMs) this.armed = true;
      }
    } else {
      this.armed = false;
      this.openSince = null;
    }

    return this.snapshot(now, fired, fireX, fireY);
  }

  // 取 aimLagMs 之前的位置，抵消扣扳机时食指的抖动
  lagged(now) {
    const target = now - G.aimLagMs;
    let pick = this.history[0] || { x: this.x, y: this.y };
    for (const h of this.history) {
      if (h.t <= target) pick = h;
      else break;
    }
    return pick;
  }

  snapshot(now, fired = false, fireX = this.x, fireY = this.y) {
    const lostMs = now - this.lastSeen;
    let alpha = 0;
    if (this.hasPos) {
      if (lostMs <= G.lostHoldMs) alpha = 1;
      else if (lostMs <= G.lostHoldMs + G.lostFadeMs) alpha = 1 - (lostMs - G.lostHoldMs) / G.lostFadeMs;
    }
    return {
      visible: alpha > 0,
      alpha,
      lostMs,
      x: this.x,
      y: this.y,
      closed: this.closed,
      armed: this.armed,
      fired,
      fireX,
      fireY,
      thumbGap: this.thumbGap,
      pinchGap: this.pinchGap,
    };
  }
}

// 归一化视频坐标 → 屏幕像素。视频按 cover 方式铺满，保证准星与画面中手指位置重合；
// gain 以屏幕中心放大，让手不必伸到镜头画面边缘。
export function videoToScreen(nx, ny, view, gain = G.aimGain) {
  const { W, H, vw, vh } = view;
  const scale = Math.max(W / vw, H / vh);
  const dw = vw * scale;
  const dh = vh * scale;
  let x = (W - dw) / 2 + nx * dw;
  let y = (H - dh) / 2 + ny * dh;
  x = W / 2 + (x - W / 2) * gain;
  y = H / 2 + (y - H / 2) * gain;
  return { x: Math.min(W, Math.max(0, x)), y: Math.min(H, Math.max(0, y)) };
}

import { GAME, DWELL } from './config.js';
import { videoToScreen } from './gesture.js';

// 统一输入：手指枪 / 停留自动发射 / 鼠标触屏，对外只给 {visible,x,y,alpha,fired,fireX,fireY,dwell}
export class Input {
  constructor() {
    this.mode = 'gun';
    this.mouse = { x: 0, y: 0, seen: false, pendingFire: false };
    this.lastFire = -Infinity;
    this.dwellTarget = null;
    this.dwellT = 0;

    window.addEventListener('pointermove', (e) => this.onPointer(e, false));
    window.addEventListener('pointerdown', (e) => this.onPointer(e, true));
  }

  setMode(mode) {
    this.mode = mode;
    this.dwellTarget = null;
    this.dwellT = 0;
  }

  onPointer(e, down) {
    this.mouse.x = e.clientX;
    this.mouse.y = e.clientY;
    this.mouse.seen = true;
    if (down) this.mouse.pendingFire = true;
  }

  update(now, dt, snap, targets, view, tolerance) {
    const out = { visible: false, alpha: 0, x: 0, y: 0, fired: false, fireX: 0, fireY: 0, dwell: 0 };

    if (this.mode === 'mouse') {
      const m = this.mouse;
      out.visible = m.seen;
      out.alpha = m.seen ? 1 : 0;
      out.x = out.fireX = m.x;
      out.y = out.fireY = m.y;
      if (m.pendingFire && now - this.lastFire >= GAME.mouseCooldown * 1000) {
        out.fired = true;
        this.lastFire = now;
      }
      m.pendingFire = false;
      return out;
    }

    const p = videoToScreen(snap.x, snap.y, view);
    out.visible = snap.visible;
    out.alpha = snap.alpha;
    out.x = p.x;
    out.y = p.y;

    if (this.mode === 'gun') {
      if (snap.fired && now - this.lastFire >= GAME.fireCooldown * 1000) {
        const f = videoToScreen(snap.fireX, snap.fireY, view);
        out.fired = true;
        out.fireX = f.x;
        out.fireY = f.y;
        this.lastFire = now;
      }
      return out;
    }

    // dwell：准星停在泡泡上一小会儿自动发射
    let target = null;
    if (snap.visible) {
      let best = Infinity;
      for (const b of targets) {
        const d = Math.hypot(b.x - p.x, b.y - p.y);
        if (d <= b.r + tolerance && d < best) {
          best = d;
          target = b;
        }
      }
    }
    if (target && target === this.dwellTarget) {
      this.dwellT += dt * 1000;
    } else {
      this.dwellTarget = target;
      this.dwellT = 0;
    }
    out.dwell = target ? Math.min(1, this.dwellT / DWELL.fireMs) : 0;
    if (target && this.dwellT >= DWELL.fireMs && now - this.lastFire >= GAME.fireCooldown * 1000) {
      out.fired = true;
      out.fireX = p.x;
      out.fireY = p.y;
      this.lastFire = now;
      this.dwellT = 0;
    }
    return out;
  }
}

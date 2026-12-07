import { DWELL } from './config.js';

const $ = (id) => document.getElementById(id);

const MESSAGES = [
  '再接再厉，下一局一定更棒！',
  '做得不错，继续加油！',
  '你真厉害，泡泡都被你打爆啦！',
  '哇！神枪手就是你！',
];

export class UI {
  constructor() {
    this.names = ['loading', 'welcome', 'title', 'tutorial', 'paused', 'result'];
    this.el = Object.fromEntries(this.names.map((n) => [n, $(`screen-${n}`)]));
    this.hud = $('hud');
    this.hoverEl = null;
    this.hoverT = 0;
    this.toastTimer = 0;
  }

  show(...names) {
    for (const n of this.names) this.el[n].classList.toggle('active', names.includes(n));
    this.resetHover();
  }

  setHud(visible, badge = visible) {
    this.hud.classList.toggle('hidden', !visible);
    $('gesture-badge').classList.toggle('hidden', !badge);
  }

  toast(text, ms = 1800) {
    const t = $('toast');
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  }

  updateHud(game) {
    $('hud-score').innerHTML = `⭐ <b>${game.score}</b>`;
    const combo = $('hud-combo');
    combo.innerHTML = `连击 <b>${game.combo}</b>${game.multiplier > 1 ? ` ×${game.multiplier}` : ''}`;
    combo.classList.toggle('hot', game.multiplier > 1);
    const left = Math.ceil(game.timeLeft);
    $('hud-time').innerHTML = `⏰ <b>${left}</b>`;
    $('hud-time').classList.toggle('low', left <= 10);
  }

  setBadge(snap, mode) {
    const badge = $('gesture-badge');
    badge.classList.toggle('lost', !snap.visible);
    if (mode === 'mouse') {
      $('badge-icon').textContent = '🖱';
      $('badge-text').textContent = '点击发射';
    } else if (mode === 'dwell') {
      $('badge-icon').textContent = '☝️';
      $('badge-text').textContent = '停一停就射';
    } else {
      $('badge-icon').textContent = snap.closed ? '💥' : '☝️';
      $('badge-text').textContent = snap.closed ? '发射' : '瞄准';
    }
  }

  flashBadge() {
    const badge = $('gesture-badge');
    badge.classList.add('fire');
    setTimeout(() => badge.classList.remove('fire'), 160);
  }

  setTutorialLeft(n) {
    $('tutorial-left').textContent = n;
  }

  setPause(title, text) {
    $('pause-title').textContent = title;
    $('pause-text').textContent = text;
  }

  showResult(sum, best, isNewBest, showRest) {
    const stars = '★'.repeat(sum.rating) + `<span class="off">${'★'.repeat(3 - sum.rating)}</span>`;
    $('result-stars').innerHTML = stars;
    $('result-title').textContent = sum.rating >= 3 ? '超级棒！' : sum.rating >= 1 ? '太棒啦！' : '游戏结束';
    $('res-score').textContent = sum.score;
    $('res-combo').textContent = sum.maxCombo;
    $('res-acc').textContent = sum.shots ? `${Math.round((sum.hits / sum.shots) * 100)}%` : '--';
    $('result-msg').textContent = MESSAGES[Math.min(sum.rating, MESSAGES.length - 1)];
    $('result-best').textContent = isNewBest ? '🎉 新纪录！' : `最高分：${best}`;
    $('result-rest').textContent = showRest ? '玩了好几局啦，休息一下，看看远处吧 👀' : '';
  }

  setBest(text) {
    $('best-text').textContent = text;
  }

  select(attr, value) {
    document.querySelectorAll(`[data-${attr}]`).forEach((b) => b.classList.toggle('sel', b.dataset[attr] === value));
  }

  // 手势/准星在菜单中的交互：悬停确认（环形进度）或发射直接点击
  pointer(x, y, visible, fired, dtMs, enabled = true) {
    const buttons = enabled && visible ? this.activeButtons() : [];
    let hit = null;
    for (const b of buttons) {
      const r = b.getBoundingClientRect();
      if (x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 12 && y <= r.bottom + 12) {
        hit = b;
        break;
      }
    }

    if (hit !== this.hoverEl) {
      this.resetHover();
      this.hoverEl = hit;
      if (hit) hit.classList.add('hover');
    }
    if (!hit) return null;

    if (fired) {
      this.resetHover();
      return hit;
    }
    this.hoverT += dtMs;
    hit.style.setProperty('--p', Math.min(1, this.hoverT / DWELL.uiHoverMs));
    if (this.hoverT >= DWELL.uiHoverMs) {
      this.resetHover();
      return hit;
    }
    return null;
  }

  activeButtons() {
    const out = [];
    for (const n of this.names) {
      const s = this.el[n];
      if (!s.classList.contains('active') || s.classList.contains('overlay')) continue;
      s.querySelectorAll('.btn').forEach((b) => {
        if (!b.disabled && !b.dataset.real && b.offsetParent !== null) out.push(b);
      });
    }
    return out;
  }

  resetHover() {
    if (this.hoverEl) {
      this.hoverEl.classList.remove('hover');
      this.hoverEl.style.setProperty('--p', 0);
    }
    this.hoverEl = null;
    this.hoverT = 0;
  }
}

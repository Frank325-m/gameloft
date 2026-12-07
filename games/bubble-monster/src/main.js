import { GAME, GESTURE, DIFFICULTY, CAMERA } from './config.js';
import { HandTracker } from '../../../shared/hand-tracker.js';
import { GestureEngine } from './gesture.js';
import { Input } from './input.js';
import { Game } from './game.js';
import { drawCrosshair } from './entities.js';
import { UI } from './ui.js';
import { Audio } from '../../../shared/audio.js';

const $ = (id) => document.getElementById(id);
const video = $('video');
const canvas = $('canvas');
const cross = $('cross');
const ctx = canvas.getContext('2d');
const cctx = cross.getContext('2d');
const params = new URLSearchParams(location.search);
const debugEl = $('debug');
if (params.has('debug')) debugEl.classList.remove('hidden');

const store = {
  get: (k, d) => {
    try {
      const v = localStorage.getItem(`bubble.${k}`);
      return v === null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(`bubble.${k}`, JSON.stringify(v));
    } catch {
      /* 隐私模式下忽略 */
    }
  },
};

const tracker = new HandTracker();
const gesture = new GestureEngine();
const input = new Input();
const game = new Game();
const ui = new UI();
const audio = new Audio();

let cameraOk = false;
let state = 'loading'; // loading | welcome | title | tutorial | playing | paused | result
let difficulty = store.get('difficulty', 'easy');
if (!DIFFICULTY[difficulty]) difficulty = 'easy';
let inputMode = 'gun';
let W = 0;
let H = 0;
let dpr = 1;
let lastVideoTime = -1;
let lastLm = null;
let fireAnim = 0;
let tutorialLeft = GAME.tutorialTarget;
let lastFrame = performance.now();
let fps = 0;
let snap = gesture.snapshot(0);

// ---------- 画布 ----------
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  for (const c of [canvas, cross]) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  game.resize(W, H);
}
window.addEventListener('resize', resize);
resize();

function drawBackground() {
  ctx.clearRect(0, 0, W, H);
  if (cameraOk && video.videoWidth) {
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const scale = Math.max(W / vw, H / vh) * GESTURE.aimGain;
    const dw = vw * scale;
    const dh = vh * scale;
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, (W - dw) / 2, (H - dh) / 2, dw, dh);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.fillRect(0, 0, W, H);
  }
}

// ---------- 状态切换 ----------
function setMode(mode) {
  if (!cameraOk && mode !== 'mouse') mode = 'mouse';
  inputMode = mode;
  input.setMode(mode);
  store.set('mode', mode);
  ui.select('mode', mode);
  document.body.classList.toggle('mouse-mode', mode === 'mouse');
}

function setDifficulty(d) {
  difficulty = d;
  store.set('difficulty', d);
  ui.select('diff', d);
  refreshBest();
}

function refreshBest() {
  const best = store.get(`best.${difficulty}`, 0);
  ui.setBest(best ? `${DIFFICULTY[difficulty].label}最高分：${best}` : '');
}

function goTitle() {
  state = 'title';
  game.running = false;
  ui.show('title');
  ui.setHud(false);
  refreshBest();
}

function startTutorial() {
  state = 'tutorial';
  tutorialLeft = GAME.tutorialTarget;
  ui.setTutorialLeft(tutorialLeft);
  game.start(difficulty, 'tutorial');
  ui.show('tutorial');
  ui.setHud(false, true);
}

function startPlay() {
  state = 'playing';
  game.start(difficulty, 'play');
  ui.show();
  ui.setHud(true);
  ui.updateHud(game);
}

function onStart() {
  if (store.get('tutorialDone', false)) startPlay();
  else startTutorial();
}

function pauseGame(title, text) {
  if (state !== 'playing') return;
  state = 'paused';
  ui.setPause(title, text);
  ui.show('paused');
}

function resumeGame() {
  if (state !== 'paused') return;
  state = 'playing';
  ui.show();
}

// ---------- 游戏事件 ----------
game.on((type, data) => {
  switch (type) {
    case 'shoot':
      audio.shoot();
      fireAnim = 1;
      ui.flashBadge();
      break;
    case 'hit':
      audio.pop(data.combo);
      break;
    case 'gold':
      audio.gold();
      break;
    case 'rainbow':
      audio.rainbow();
      break;
    case 'miss':
      audio.miss();
      break;
    case 'combo':
      audio.combo();
      ui.toast(game.combo >= GAME.comboTier3 ? '🔥 超级连击 ×3！' : '✨ 连击 ×2！');
      break;
    case 'popped':
      if (state === 'tutorial') {
        tutorialLeft = Math.max(0, tutorialLeft - 1);
        ui.setTutorialLeft(tutorialLeft);
        if (tutorialLeft === 0) {
          store.set('tutorialDone', true);
          ui.toast('🎉 学会啦！开始游戏！', 1500);
          setTimeout(() => state === 'tutorial' && startPlay(), 900);
        }
      }
      break;
    case 'end':
      finish(data);
      break;
  }
});

function finish(sum) {
  state = 'result';
  const key = `best.${sum.difficulty}`;
  const prev = store.get(key, 0);
  const isNewBest = sum.score > prev;
  if (isNewBest) store.set(key, sum.score);
  const played = store.get('played', 0) + 1;
  store.set('played', played);
  audio.win(sum.rating);
  ui.setHud(false);
  ui.showResult(sum, Math.max(prev, sum.score), isNewBest && sum.score > 0, played % GAME.restEveryGames === 0);
  ui.show('result');
}

// ---------- 按钮 ----------
function bind(id, fn) {
  $(id).addEventListener('click', () => {
    audio.unlock();
    audio.click();
    fn();
  });
}

bind('btn-welcome', goTitle);
bind('btn-start', onStart);
bind('btn-again', startPlay);
bind('btn-home', goTitle);
bind('btn-mute', () => {
  const muted = !audio.muted;
  audio.setMuted(muted);
  $('btn-mute').textContent = muted ? '🔇 静音' : '🔊 声音';
});
document.querySelectorAll('[data-diff]').forEach((b) => b.addEventListener('click', () => setDifficulty(b.dataset.diff)));
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseGame('游戏暂停啦', '回来就可以继续玩～');
});

// ---------- 主循环 ----------
function perceive(now) {
  if (cameraOk && tracker.ready && inputMode !== 'mouse') {
    if (video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      try {
        lastLm = tracker.detect(video, now);
      } catch (err) {
        console.warn('识别出错', err);
        lastLm = null;
      }
    }
    snap = gesture.update(lastLm, now);
  } else {
    snap = gesture.snapshot(now);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  fps = fps * 0.9 + (1 / Math.max(dt, 0.001)) * 0.1;
  lastFrame = now;

  perceive(now);

  const inGame = state === 'playing' || state === 'tutorial';
  const view = { W, H, vw: video.videoWidth || 16, vh: video.videoHeight || 9 };
  const targets = inGame ? game.bubbles : [];
  const out = input.update(now, dt, snap, targets, view, game.cfg.tolerance * game.scale);

  if (inGame) {
    if (out.fired) game.fire(out.fireX, out.fireY);
  } else if (state === 'title' || state === 'result') {
    // 手势模式在菜单里：悬停确认或「扣扳机」都能点按钮；鼠标模式使用原生点击
    if (inputMode !== 'mouse') {
      const btn = ui.pointer(out.x, out.y, out.visible, out.fired, dt * 1000);
      if (btn) btn.click();
    }
  }

  // 手离开画面太久 → 暂停
  if (inputMode !== 'mouse' && cameraOk) {
    if (state === 'playing' && snap.lostMs > GESTURE.pauseMs) {
      pauseGame('把小手伸到镜头前哦 ✋', '靠近一点、开灯亮一点，游戏就会继续～');
    } else if (state === 'paused' && snap.lostMs < GESTURE.lostHoldMs) {
      resumeGame();
    }
  }
  if (state === 'paused' && inputMode === 'mouse' && out.fired && !document.hidden) resumeGame();

  if (state === 'playing' || state === 'tutorial' || state === 'result' || state === 'title') {
    if (state !== 'paused') game.update(dt);
  }

  drawBackground();
  game.draw(ctx);

  cctx.clearRect(0, 0, W, H);
  fireAnim = Math.max(0, fireAnim - dt * 6);
  const showCross =
    out.visible && (inputMode !== 'mouse' || inGame || state === 'paused') && state !== 'loading' && state !== 'welcome';
  if (showCross) {
    drawCrosshair(cctx, out.x, out.y, {
      alpha: out.alpha,
      fire: fireAnim,
      dwell: out.dwell,
      armed: inputMode !== 'gun' || snap.armed || snap.closed === false,
      scale: Math.max(0.7, H / 1080 + 0.3),
    });
  }

  if (inGame || state === 'paused') {
    ui.setBadge({ ...snap, visible: inputMode === 'mouse' ? true : snap.visible }, inputMode);
    if (state === 'playing') ui.updateHud(game);
  }

  if (!debugEl.classList.contains('hidden')) {
    debugEl.textContent =
      `fps ${fps.toFixed(0)} | ${tracker.delegate || 'no-cam'} | mode ${inputMode} | state ${state}\n` +
      `thumb ${snap.thumbGap.toFixed(2)} pinch ${snap.pinchGap.toFixed(2)} closed ${snap.closed} armed ${snap.armed}`;
    debugEl.style.whiteSpace = 'pre';
  }
}

// ---------- 启动 ----------
async function boot() {
  $('loading-text').textContent = '正在打开小眼睛（摄像头）…';
  if (!navigator.mediaDevices?.getUserMedia) {
    $('welcome-text').textContent = '这个浏览器用不了摄像头，我们用鼠标 / 触屏来玩吧！';
  } else {
    try {
      await tracker.init(video, CAMERA);
      cameraOk = true;
    } catch (err) {
      console.warn('摄像头/模型初始化失败', err);
      $('welcome-text').textContent =
        err && err.name === 'NotAllowedError'
          ? '没有打开摄像头，我们先用鼠标 / 触屏来玩吧！'
          : '小眼睛暂时睡着了，我们先用鼠标 / 触屏来玩吧！';
    }
  }

  const saved = store.get('mode', cameraOk ? 'gun' : 'mouse');
  setMode(['gun', 'dwell', 'mouse'].includes(saved) ? saved : 'gun');
  if (!cameraOk) {
    document.querySelectorAll('[data-mode="gun"],[data-mode="dwell"]').forEach((b) => (b.disabled = true));
  }
  setDifficulty(difficulty);
  state = 'welcome';
  ui.show('welcome');
}

window.__game = { game, gesture, input, ui, get state() { return state; }, setMode, startPlay, startTutorial };

requestAnimationFrame(frame);
boot();

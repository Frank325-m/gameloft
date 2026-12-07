// 所有可调参数集中在这里。像素值以 1080p 高度为基准，运行时按画布高度等比缩放。

export const DIFFICULTY = {
  easy: { label: '简单', radius: 70, speed: 60, spawn: 1.3, tolerance: 25, stars: [15, 30, 45] },
  normal: { label: '普通', radius: 55, speed: 90, spawn: 1.0, tolerance: 15, stars: [25, 45, 70] },
  hard: { label: '困难', radius: 42, speed: 130, spawn: 0.7, tolerance: 8, stars: [35, 65, 100] },
};

export const GAME = {
  duration: 60,
  comboWindow: 2,
  comboTier2: 3,
  comboTier3: 6,
  tutorialTarget: 3,
  maxBubbles: 12,
  fireCooldown: 0.35,
  mouseCooldown: 0.15,
  restEveryGames: 3,
};

// weight 为出现权重（合计 100）
export const BUBBLE_TYPES = [
  { id: 'normal', weight: 70, value: 1, scale: 1, speed: 1 },
  { id: 'fast', weight: 20, value: 2, scale: 0.75, speed: 1.5 },
  { id: 'gold', weight: 7, value: 5, scale: 0.9, speed: 1.1 },
  { id: 'rainbow', weight: 3, value: 1, scale: 1, speed: 1 },
];

export const NORMAL_COLORS = ['#ff6b6b', '#4dabf7', '#51cf66', '#ffd43b'];

export const GESTURE = {
  // 以 handSize（手腕到中指根）归一化后的距离阈值，两阈值之间为滞回区
  closeThumbGap: 0.45,
  openThumbGap: 0.65,
  closePinchGap: 0.25,
  openPinchGap: 0.45,
  armMs: 80,
  aimLagMs: 120,
  historyMs: 400,
  lostHoldMs: 300,
  lostFadeMs: 300,
  pauseMs: 3000,
  aimGain: 1.25, // 摄像头画面中央 80% 映射到整个屏幕（1/1.25）
  smoothMin: 0.15,
  smoothMax: 0.8,
  smoothSpeedRef: 1.5,
};

export const DWELL = {
  fireMs: 600,
  uiHoverMs: 1200,
};

export const CAMERA = { width: 960, height: 540 };

import { GRID } from './config.mjs';
import { loadAssets } from './assets.mjs';
import { createGame } from './game.mjs';
import { render } from './render.mjs';

const canvas = document.querySelector('#game-canvas');
const context = canvas.getContext('2d');
const game = createGame();
const message = document.querySelector('#message');
let assets;
let lastFrame = 0;
let previousPhase = 'title';

function showMessage(text) { message.textContent = text; }
function refresh() {
  const state = game.state;
  document.querySelector('#sun-count').textContent = state.sun;
  document.querySelector('#wave-label').textContent = `第 ${Math.min(state.wave + 1, 3)} / 3 波`;
  document.querySelector('#pause-button').textContent = state.paused ? '继续' : '暂停';
  for (const card of document.querySelectorAll('.plant-card')) {
    const type = card.dataset.plant;
    const cost = { sunflower: 50, peashooter: 100, wallNut: 50 }[type];
    const remaining = Math.ceil(Math.max(0, (state.cooldowns[type] || 0) - state.time) / 1000);
    card.disabled = state.phase !== 'playing' || state.paused || state.sun < cost || remaining > 0;
    card.classList.toggle('selected', state.selectedPlant === type);
    card.querySelector('em').textContent = remaining ? `${remaining}s 冷却` : `☀ ${cost}`;
  }
  if (state.phase !== previousPhase) {
    if (state.phase === 'won' || state.phase === 'lost') {
      document.querySelector('#screen-result').classList.remove('hidden');
      document.querySelector('#result-title').textContent = state.phase === 'won' ? '草坪守住了！' : '僵尸进屋了！';
      document.querySelector('#result-text').textContent = state.phase === 'won' ? '三波僵尸全部被挡住，花园今天很安全。' : '再试一次吧，记得给每条草坪安排防线。';
    }
    previousPhase = state.phase;
  }
}
function loop(time) {
  if (lastFrame) game.tick(time - lastFrame);
  lastFrame = time;
  render(context, game.state, assets);
  refresh();
  requestAnimationFrame(loop);
}
function start() {
  game.restart();
  document.querySelector('#screen-title').classList.add('hidden');
  document.querySelector('#screen-result').classList.add('hidden');
  showMessage('选择左侧的植物，再点击草坪格子。');
}
document.querySelector('#start-button').addEventListener('click', start);
document.querySelector('#again-button').addEventListener('click', start);
document.querySelector('#restart-button').addEventListener('click', start);
document.querySelector('#pause-button').addEventListener('click', () => { game.pause(); showMessage(game.state.paused ? '草坪暂时安全，稍作休息。' : '继续守护花园！'); });
document.querySelector('#sound-button').addEventListener('click', () => showMessage('点击植物卡，再点草坪种植；点击金色阳光收集。'));
for (const card of document.querySelectorAll('.plant-card')) card.addEventListener('click', () => { game.selectPlant(card.dataset.plant); showMessage(`已选择 ${card.querySelector('b').textContent}，点击空格种植。`); });
canvas.addEventListener('pointerdown', event => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;
  if (game.collectSun(x, y)) { showMessage('阳光 +25！'); return; }
  const row = Math.floor((y - GRID.top) / GRID.cellHeight);
  const col = Math.floor((x - GRID.left) / GRID.cellWidth);
  if (game.state.selectedPlant && game.plant(game.state.selectedPlant, row, col)) showMessage('种植成功！继续守住草坪。');
  else if (game.state.selectedPlant) showMessage('这里暂时不能种植：检查阳光、冷却或格子。');
});

try {
  assets = await loadAssets();
  refresh();
  requestAnimationFrame(loop);
} catch (error) {
  showMessage(error.message);
  document.querySelector('#start-button').disabled = true;
  document.querySelector('#start-button').textContent = '角色图片未就绪';
}

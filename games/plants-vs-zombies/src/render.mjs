import { GRID, HEIGHT, WIDTH } from './config.mjs';

export function render(ctx, state, assets) {
  const { left, top, rows, cols, cellWidth: cw, cellHeight: ch } = GRID;
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#c2dc89'); sky.addColorStop(1, '#7ca842');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = '#d9c99c'; ctx.fillRect(0, top, left - 7, rows * ch);
  ctx.fillStyle = '#b09b6e'; ctx.fillRect(0, top + 35, 33, rows * ch - 35);
  ctx.fillStyle = '#4c7739'; ctx.fillRect(left - 7, top - 5, cols * cw + 14, rows * ch + 10);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = left + col * cw, y = top + row * ch;
      ctx.fillStyle = (row + col) % 2 ? '#8ebd54' : '#9bcc5a';
      ctx.fillRect(x, y, cw, ch);
      ctx.fillStyle = '#ffffff12'; ctx.fillRect(x + 3, y + 3, cw - 6, 2);
      ctx.fillStyle = '#507b3c33'; ctx.fillRect(x + 2, y + ch - 3, cw - 4, 2);
    }
  }
  ctx.fillStyle = '#52794c'; ctx.fillRect(0, top - 14, WIDTH, 13);
  ctx.fillStyle = '#234c35'; ctx.font = '800 22px sans-serif'; ctx.fillText('☀  守护草坪', left + 14, 45);
  for (const plant of state.plants) {
    const image = assets[plant.type];
    const size = plant.type === 'wallNut' ? 72 : 82;
    ctx.drawImage(image, plant.x - size / 2, plant.y - size / 2 - 7, size, size);
    if (plant.health < (plant.type === 'wallNut' ? 800 : 110)) {
      ctx.fillStyle = '#213819aa'; ctx.fillRect(plant.x - 28, plant.y + 42, 56, 5);
      ctx.fillStyle = '#e2db7d'; ctx.fillRect(plant.x - 28, plant.y + 42, 56 * Math.max(0, plant.health / (plant.type === 'wallNut' ? 800 : 110)), 5);
    }
  }
  for (const zombie of state.zombies) {
    ctx.drawImage(assets.zombie, zombie.x - 42, zombie.y - 55, 84, 103);
    if (zombie.health < zombie.maxHealth) { ctx.fillStyle = '#6d281f'; ctx.fillRect(zombie.x - 25, zombie.y - 57, 50, 4); ctx.fillStyle = '#b6da67'; ctx.fillRect(zombie.x - 25, zombie.y - 57, 50 * zombie.health / zombie.maxHealth, 4); }
  }
  for (const pea of state.projectiles) ctx.drawImage(assets.pea, pea.x - 14, pea.y - 14, 28, 28);
  for (const sun of state.suns) {
    ctx.shadowColor = '#ffef79'; ctx.shadowBlur = 18; ctx.fillStyle = '#ffe374'; ctx.beginPath(); ctx.arc(sun.x, sun.y, 25, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff1ae'; ctx.beginPath(); ctx.arc(sun.x - 4, sun.y - 4, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#755a16'; ctx.font = '800 16px sans-serif'; ctx.fillText('25', sun.x - 12, sun.y + 6);
  }
  if (state.paused) { ctx.fillStyle = '#071f13ad'; ctx.fillRect(0, 0, WIDTH, HEIGHT); ctx.textAlign = 'center'; ctx.fillStyle = '#f7f9d7'; ctx.font = '800 46px sans-serif'; ctx.fillText('游戏已暂停', WIDTH / 2, HEIGHT / 2); ctx.textAlign = 'start'; }
}

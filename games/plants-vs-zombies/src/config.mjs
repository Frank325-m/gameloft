export const GRID = { rows: 5, cols: 9, cellWidth: 92, cellHeight: 104, left: 80, top: 70 };
export const WIDTH = GRID.left + GRID.cols * GRID.cellWidth + 40;
export const HEIGHT = GRID.top + GRID.rows * GRID.cellHeight + 35;
export const PLANTS = {
  sunflower: { label: '向日葵', cost: 50, cooldown: 7500, health: 110, interval: 8000, asset: 'sunflower' },
  peashooter: { label: '豌豆射手', cost: 100, cooldown: 7500, health: 110, interval: 1300, asset: 'peashooter' },
  wallNut: { label: '坚果墙', cost: 50, cooldown: 15000, health: 800, interval: 0, asset: 'wallNut' },
};
export const WAVES = [{ count: 3, interval: 5200 }, { count: 5, interval: 4200 }, { count: 7, interval: 3200 }];

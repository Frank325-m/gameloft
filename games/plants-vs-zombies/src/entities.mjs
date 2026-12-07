import { GRID, PLANTS, WIDTH } from './config.mjs';

export function createPlant(type, row, col, time) {
  const data = PLANTS[type];
  return { type, row, col, x: GRID.left + (col + 0.5) * GRID.cellWidth, y: GRID.top + (row + 0.5) * GRID.cellHeight, health: data.health, lastActionAt: time };
}

export function createZombie(row) {
  return { row, x: WIDTH - 16, y: GRID.top + (row + 0.5) * GRID.cellHeight, health: 150, maxHealth: 150, speed: 8.5, attackAt: 0 };
}

export function createSun(x, y, targetY, value = 25) {
  return { x, y, targetY, value, age: 0 };
}

export function createProjectile(plant) {
  return { row: plant.row, x: plant.x + 24, y: plant.y - 15, speed: 280, damage: 25 };
}

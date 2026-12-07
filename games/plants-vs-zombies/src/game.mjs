import { GRID, PLANTS, WAVES, WIDTH } from './config.mjs';
import { createPlant, createProjectile, createSun, createZombie } from './entities.mjs';

export function createGame() {
  let state;
  const reset = () => {
    state = { phase: 'title', paused: false, time: 0, sun: 150, wave: 0, spawned: 0, plants: [], zombies: [], projectiles: [], suns: [], selectedPlant: null, cooldowns: {}, skyAt: 4000, spawnAt: 4500 };
  };
  reset();
  const api = {
    get state() { return state; },
    start() { state.phase = 'playing'; },
    restart() { reset(); state.phase = 'playing'; },
    pause() { if (state.phase === 'playing') state.paused = !state.paused; },
    selectPlant(type) { if (PLANTS[type]) state.selectedPlant = type; },
    plant(type, row, col) {
      const data = PLANTS[type];
      if (state.phase !== 'playing' || state.paused || !data || row < 0 || row >= GRID.rows || col < 0 || col >= GRID.cols || state.plants.some(plant => plant.row === row && plant.col === col) || state.sun < data.cost || state.time < (state.cooldowns[type] || 0)) return false;
      state.sun -= data.cost;
      state.plants.push(createPlant(type, row, col, state.time));
      state.cooldowns[type] = state.time + data.cooldown;
      return true;
    },
    spawnZombie(row) { const zombie = createZombie(row); state.zombies.push(zombie); return zombie; },
    collectSun(x, y) {
      const index = state.suns.findIndex(sun => Math.hypot(sun.x - x, sun.y - y) < 34);
      if (index < 0 || state.paused || state.phase !== 'playing') return false;
      state.sun += state.suns[index].value;
      state.suns.splice(index, 1);
      return true;
    },
    tick(delta) {
      if (state.phase !== 'playing' || state.paused) return;
      delta = Math.min(delta, 2000);
      state.time += delta;
      const seconds = delta / 1000;
      if (state.time >= state.skyAt) {
        const x = GRID.left + Math.random() * GRID.cols * GRID.cellWidth;
        state.suns.push(createSun(x, -25, GRID.top + Math.random() * 4.5 * GRID.cellHeight));
        state.skyAt = state.time + 7000;
      }
      for (const sun of state.suns) { sun.y = Math.min(sun.targetY, sun.y + 60 * seconds); sun.age += delta; }
      state.suns = state.suns.filter(sun => sun.age < 14000);
      if (state.wave < WAVES.length && state.time >= state.spawnAt) {
        api.spawnZombie(Math.floor(Math.random() * GRID.rows));
        state.spawned++;
        const wave = WAVES[state.wave];
        if (state.spawned >= wave.count) { state.wave++; state.spawned = 0; state.spawnAt = state.time + 4500; }
        else state.spawnAt = state.time + wave.interval;
      }
      for (const plant of state.plants) {
        const data = PLANTS[plant.type];
        if (!data.interval || state.time - plant.lastActionAt < data.interval) continue;
        if (plant.type === 'sunflower') {
          state.suns.push(createSun(plant.x, plant.y - 25, plant.y + 10));
          plant.lastActionAt = state.time;
        } else if (plant.type === 'peashooter' && state.zombies.some(zombie => zombie.row === plant.row && zombie.x > plant.x && zombie.health > 0)) {
          state.projectiles.push(createProjectile(plant));
          plant.lastActionAt = state.time;
        }
      }
      for (const zombie of state.zombies) {
        const blocker = state.plants.find(plant => plant.row === zombie.row && zombie.x > plant.x - 15 && zombie.x < plant.x + 44);
        if (blocker) {
          if (state.time >= zombie.attackAt) { blocker.health -= 22; zombie.attackAt = state.time + 900; }
        } else zombie.x -= zombie.speed * seconds;
        if (zombie.x < GRID.left - 55) state.phase = 'lost';
      }
      state.plants = state.plants.filter(plant => plant.health > 0);
      for (const projectile of state.projectiles) {
        const previousX = projectile.x;
        projectile.x += projectile.speed * seconds;
        const target = state.zombies.filter(zombie => zombie.row === projectile.row && zombie.health > 0 && zombie.x + 23 >= previousX && zombie.x - 23 <= projectile.x).sort((a, b) => a.x - b.x)[0];
        if (target) { target.health -= projectile.damage; projectile.hit = true; }
      }
      state.projectiles = state.projectiles.filter(projectile => !projectile.hit && projectile.x < WIDTH);
      state.zombies = state.zombies.filter(zombie => zombie.health > 0);
      if (state.wave === WAVES.length && !state.zombies.length && state.phase === 'playing') state.phase = 'won';
    },
  };
  return api;
}

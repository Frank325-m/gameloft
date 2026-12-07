import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game.mjs';

test('planting spends sun only on empty affordable cells and respects cooldown', () => {
  const game = createGame();
  game.start();
  assert.equal(game.plant('peashooter', 2, 2), true);
  assert.equal(game.state.sun, 50);
  assert.equal(game.plant('peashooter', 2, 3), false);
  assert.equal(game.plant('sunflower', 2, 2), false);
  assert.equal(game.state.plants.length, 1);
  assert.equal(game.state.sun, 50);
});

test('sunflower creates collectable sun and peashooter hits zombie in its lane', () => {
  const game = createGame();
  game.start();
  game.plant('sunflower', 0, 0);
  game.plant('peashooter', 1, 0);
  const zombie = game.spawnZombie(1);
  for (let i = 0; i < 80; i++) game.tick(100);
  assert.ok(game.state.suns.length > 0);
  const sun = game.state.suns[0];
  const before = game.state.sun;
  assert.equal(game.collectSun(sun.x, sun.y), true);
  assert.equal(game.state.sun, before + 25);
  for (let i = 0; i < 75; i++) game.tick(100);
  assert.ok(zombie.health < zombie.maxHealth || !game.state.zombies.includes(zombie));
});

test('projectiles hit zombies crossed during a slow frame', () => {
  const game = createGame();
  game.start();
  const zombie = game.spawnZombie(1);
  zombie.x = 400;
  zombie.speed = 0;
  game.state.projectiles.push({ row: 1, x: 370, y: zombie.y, speed: 280, damage: 25 });
  game.tick(200);
  assert.equal(zombie.health, 125);
  assert.equal(game.state.projectiles.length, 0);
});

test('wall nut blocks zombies and takes damage', () => {
  const game = createGame();
  game.start();
  game.plant('wallNut', 0, 7);
  const nut = game.state.plants[0];
  const zombie = game.spawnZombie(0);
  zombie.x = nut.x + 32;
  const before = nut.health;
  game.tick(2000);
  assert.ok(nut.health < before);
  assert.ok(zombie.x >= nut.x);
});

test('zombies reaching house lose and clearing all waves wins', () => {
  const lost = createGame();
  lost.start();
  const zombie = lost.spawnZombie(0);
  zombie.x = -30;
  lost.tick(16);
  assert.equal(lost.state.phase, 'lost');
  const won = createGame();
  won.start();
  won.state.wave = 3;
  won.state.spawned = 15;
  won.tick(16);
  assert.equal(won.state.phase, 'won');
});

test('clearing naturally spawned final wave reaches victory', () => {
  const game = createGame();
  game.start();
  for (let i = 0; i < 1500 && game.state.phase === 'playing'; i++) {
    game.tick(100);
    for (const zombie of game.state.zombies) zombie.health = 0;
  }
  assert.equal(game.state.phase, 'won');
  assert.equal(game.state.wave, 3);
});

test('pause freezes simulation and restart resets resources', () => {
  const game = createGame();
  game.start();
  game.plant('sunflower', 0, 0);
  game.pause();
  game.tick(20000);
  assert.equal(game.state.suns.length, 0);
  game.restart();
  assert.equal(game.state.plants.length, 0);
  assert.equal(game.state.sun, 150);
});

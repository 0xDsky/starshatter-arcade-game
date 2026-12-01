// STARSHATTER — the wave director.
// Each wave is a queue of drones dripped in on a timer. New drone types
// join the table as waves climb, so wave 1 teaches movement and shooting
// and wave 5 throws hunters that chase you. Between waves the player gets
// a breather, a bonus, and one more nova bomb.

import { WORLD, WAVES } from './config.js';
import { createDrone } from './entities.js';

export function createDirector() {
  return {
    wave: 0,
    queue: [],
    spawnTimer: 0,
    betweenTimer: 0,
    active: false,
  };
}

function tableForWave(wave) {
  const table = ['drifter', 'drifter', 'drifter'];
  if (wave >= WAVES.weaverFromWave) table.push('weaver', 'weaver');
  if (wave >= WAVES.hunterFromWave) table.push('hunter');
  if (wave >= 5) table.push('hunter', 'weaver');
  return table;
}

export function startWave(director, wave, rng) {
  const count = WAVES.baseCount + wave * WAVES.perWave;
  const table = tableForWave(wave);
  const queue = [];
  for (let i = 0; i < count; i++) queue.push(rng.pick(table));
  director.wave = wave;
  director.queue = queue;
  director.spawnTimer = 0.4;
  director.active = true;
  director.betweenTimer = 0;
}

export function beginBreak(director) {
  director.active = false;
  director.betweenTimer = WAVES.betweenSeconds;
}

export function updateDirector(director, state, dt, rng) {
  if (director.active) {
    if (director.queue.length > 0) {
      director.spawnTimer -= dt;
      if (director.spawnTimer <= 0) {
        director.spawnTimer = WAVES.spawnInterval;
        const type = director.queue.shift();
        const x = rng.range(40, WORLD.width - 40);
        state.drones.push(createDrone(type, x, -30, rng));
      }
    }
    return;
  }
  if (director.betweenTimer > 0) {
    director.betweenTimer -= dt;
    if (director.betweenTimer <= 0) {
      startWave(director, director.wave + 1, rng);
      state.banner = { text: `WAVE ${director.wave}`, sub: 'harvest the shards — chain them', t: 2.2 };
    }
  }
}

export function waveCleared(director, state) {
  return director.active && director.queue.length === 0 && state.drones.length === 0;
}

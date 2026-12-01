// STARSHATTER — staged states for screenshots, plus the autopilot.
// A screenshot run opens the game with ?shot=<name>. Each name builds a
// real, playable state from the same code the player runs — title, a
// mid-action fight, a high-chain frenzy, or the game-over screen — and the
// autopilot flies the ship with the same input object a human uses, so the
// frames it produces are honest renders of the game, not mockups.

import { WORLD, PLAYER, SHARD } from './config.js';
import { makeRng } from './random.js';
import { createDrone, createShard, createBullet, createParticle } from './entities.js';
import { startWave } from './waves.js';

export const SHOT_NAMES = ['title', 'play', 'frenzy', 'over'];

function scatterDrones(state, count, types, rng) {
  for (let i = 0; i < count; i++) {
    const type = types[i % types.length];
    const x = rng.range(60, WORLD.width - 60);
    const y = rng.range(80, WORLD.height - 260);
    state.drones.push(createDrone(type, x, y, rng));
  }
}

function scatterShards(state, count, rng) {
  for (let i = 0; i < count; i++) {
    const x = rng.range(60, WORLD.width - 60);
    const y = rng.range(80, WORLD.height - 120);
    state.shards.push(createShard(x, y, rng));
  }
}

export function applyShot(state, name) {
  const rng = makeRng(name === 'frenzy' ? 1337 : name === 'play' ? 4242 : 7);
  state.rng = rng;
  if (name === 'title') {
    state.mode = 'title';
    scatterDrones(state, 5, ['drifter', 'weaver'], rng);
    scatterShards(state, 6, rng);
    return;
  }
  if (name === 'over') {
    state.mode = 'over';
    state.score = 12480;
    state.kills = 41;
    state.bestChain = 8;
    state.best = 12480;
    state.director.wave = 6;
    state.player.alive = false;
    scatterDrones(state, 4, ['drifter', 'hunter'], rng);
    scatterShards(state, 5, rng);
    return;
  }
  // play and frenzy: a live game, fast-forwarded so the frame is mid-action.
  state.mode = 'playing';
  state.player.x = 640;
  state.player.y = 520;
  if (name === 'play') {
    state.director.wave = 2;
    state.score = 1840;
    state.chain = 3;
    state.chainTimer = SHARD.chainWindow * 0.8;
    scatterDrones(state, 7, ['drifter', 'weaver', 'drifter'], rng);
    scatterShards(state, 9, rng);
  } else {
    state.director.wave = 5;
    state.score = 8930;
    state.chain = 8;
    state.chainTimer = SHARD.chainWindow * 0.9;
    state.bestChain = 8;
    state.novaBombs = 2;
    scatterDrones(state, 12, ['drifter', 'weaver', 'hunter', 'weaver'], rng);
    scatterShards(state, 16, rng);
    state.particles.push(...createParticle(640, 300, '#ffd23e', 24, rng, 300));
  }
  startWave(state.director, state.director.wave, rng);
  state.director.active = true;
  state.director.queue = [];
  // Fast-forward the fight so bullets, shards and drones are mid-flight.
  const ticks = name === 'frenzy' ? 150 : 110;
  for (let i = 0; i < ticks; i++) {
    autopilot(state, 1 / 60);
    state.update(1 / 60, true);
  }
}

// The autopilot: steer toward the nearest shard, aim at the nearest drone,
// fire whenever one is in range. It only ever writes into the input object.
export function autopilot(state, dt) {
  const { player, input } = state;
  let target = null;
  let best = Infinity;
  for (const s of state.shards) {
    const d = (s.x - player.x) ** 2 + (s.y - player.y) ** 2;
    if (d < best) {
      best = d;
      target = s;
    }
  }
  const keys = [];
  if (target) {
    if (target.x < player.x - 24) keys.push('a');
    if (target.x > player.x + 24) keys.push('d');
    if (target.y < player.y - 24) keys.push('w');
    if (target.y > player.y + 24) keys.push('s');
  }
  let aimX = player.x;
  let aimY = player.y - 200;
  let firing = false;
  let nearest = Infinity;
  for (const d of state.drones) {
    const dist = (d.x - player.x) ** 2 + (d.y - player.y) ** 2;
    if (dist < nearest) {
      nearest = dist;
      aimX = d.x;
      aimY = d.y;
    }
  }
  if (state.drones.length > 0) firing = true;
  input.inject({ keys, mouseX: aimX, mouseY: aimY, mouseDown: firing });
}

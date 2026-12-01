// STARSHATTER — every hit, and what it pays.
// One pass per frame, in a fixed order: player bullets against drones,
// the player against shards, then drones and orbs against the player.
// Scoring lives here too: a shard pays its base value times the chain,
// and a kill pays its bounty and spills its shards.

import { SHARD, PLAYER, WAVES } from './config.js';
import { createShard, createParticle, createFloatText } from './entities.js';

export function dist2(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function hit(a, b) {
  const r = a.radius + b.radius;
  return dist2(a, b) < r * r;
}

export function resolveCollisions(state, rng) {
  const { player } = state;
  if (!player.alive) return;

  // Player bullets vs drones.
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    let spent = false;
    for (let j = state.drones.length - 1; j >= 0; j--) {
      const d = state.drones[j];
      if (hit(b, d)) {
        spent = true;
        d.hp -= 1;
        state.particles.push(...createParticle(b.x, b.y, d.color, 6, rng, 200));
        if (d.hp <= 0) {
          state.drones.splice(j, 1);
          state.score += d.score;
          state.kills += 1;
          state.floats.push(createFloatText(d.x, d.y, `+${d.score}`, d.color));
          state.particles.push(...createParticle(d.x, d.y, d.color, 16, rng, 320));
          for (let s = 0; s < d.shards; s++) {
            state.shards.push(createShard(d.x, d.y, rng));
          }
          state.sfx.boom();
        }
        break;
      }
    }
    if (spent) state.bullets.splice(i, 1);
  }

  // Player vs shards: collect, climb the chain, cash the multiplier.
  for (let i = state.shards.length - 1; i >= 0; i--) {
    const s = state.shards[i];
    if (hit(player, s)) {
      state.shards.splice(i, 1);
      state.chain = Math.min(state.chain + 1, SHARD.chainMax);
      state.chainTimer = SHARD.chainWindow;
      const value = SHARD.baseValue * state.chain;
      state.score += value;
      state.floats.push(createFloatText(s.x, s.y - 10, `+${value}`, '#ffd23e'));
      state.particles.push(...createParticle(s.x, s.y, '#ffd23e', 8, rng, 180));
      state.sfx.shard(state.chain);
    }
  }

  if (player.invuln > 0) return;

  // Drones and orbs vs the player: one hit costs a life and the chain.
  const threats = [...state.drones, ...state.orbs];
  for (const t of threats) {
    if (hit(player, t)) {
      state.lives -= 1;
      state.chain = 0;
      state.chainTimer = 0;
      state.particles.push(...createParticle(player.x, player.y, '#37f5d3', 26, rng, 380));
      state.shake = 0.35;
      state.sfx.hit();
      if (state.lives <= 0) {
        player.alive = false;
        state.mode = 'over';
        state.sfx.gameOver();
      } else {
        player.invuln = PLAYER.invulnSeconds;
        player.x = 640;
        player.y = 600;
        player.vx = 0;
        player.vy = 0;
      }
      return;
    }
  }
}

// The nova bomb: every drone and orb on screen bursts at once, paying half
// its usual bounty, and every shard on screen is pulled in for free.
export function detonateNova(state, rng) {
  if (state.novaBombs <= 0 || !playerAlive(state)) return false;
  state.novaBombs -= 1;
  state.sfx.nova();
  state.shake = 0.5;
  state.particles.push(...createParticle(640, 360, '#b8fff1', 40, rng, 520));
  for (const d of state.drones) {
    state.score += Math.floor(d.score / 2);
    state.particles.push(...createParticle(d.x, d.y, d.color, 10, rng, 300));
    for (let s = 0; s < d.shards; s++) state.shards.push(createShard(d.x, d.y, rng));
  }
  state.drones.length = 0;
  state.orbs.length = 0;
  return true;
}

export function playerAlive(state) {
  return state.player.alive && state.mode === 'playing';
}

export function chainMultiplier(state) {
  return Math.max(1, state.chain);
}

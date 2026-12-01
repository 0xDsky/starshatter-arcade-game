// STARSHATTER — the things that fly, and how they move.
// Entities are plain objects in the game state; this file owns their
// creation and their per-frame motion. Damage and scoring live in the
// collision step, not here, so motion stays easy to reason about.

import { WORLD, PLAYER, SHARD, DRONES, WAVES } from './config.js';

export function createPlayer() {
  return {
    x: WORLD.width / 2,
    y: WORLD.height - 110,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    fireCooldown: 0,
    invuln: 0,
    alive: true,
  };
}

export function createDrone(type, x, y, rng) {
  const spec = DRONES[type];
  return {
    kind: 'drone',
    type,
    x,
    y,
    vx: 0,
    vy: spec.speed,
    radius: spec.radius,
    hp: spec.hp,
    maxHp: spec.hp,
    score: spec.score,
    shards: spec.shards,
    color: spec.color,
    phase: rng.angle(),
    fireTimer: rng.range(1.2, WAVES.fireInterval),
    wobble: rng.range(0.6, 1.6),
  };
}

export function createShard(x, y, rng) {
  const a = rng.angle();
  const speed = rng.range(30, 90);
  return {
    kind: 'shard',
    x,
    y,
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed,
    radius: SHARD.radius,
    spin: rng.range(0, Math.PI * 2),
    spinSpeed: rng.range(-2.4, 2.4),
    born: 0,
  };
}

export function createBullet(x, y, angle) {
  return {
    kind: 'bullet',
    x: x + Math.cos(angle) * (PLAYER.radius + 8),
    y: y + Math.sin(angle) * (PLAYER.radius + 8),
    vx: Math.cos(angle) * PLAYER.bulletSpeed,
    vy: Math.sin(angle) * PLAYER.bulletSpeed,
    radius: PLAYER.bulletRadius,
    life: 1.4,
  };
}

export function createOrb(x, y, angle) {
  return {
    kind: 'orb',
    x,
    y,
    vx: Math.cos(angle) * WAVES.orbSpeed,
    vy: Math.sin(angle) * WAVES.orbSpeed,
    radius: WAVES.orbRadius,
    life: 5,
  };
}

export function createParticle(x, y, color, count, rng, speed = 260) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = rng.angle();
    const s = rng.range(speed * 0.25, speed);
    out.push({
      kind: 'particle',
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      radius: rng.range(1.5, 4),
      color,
      life: rng.range(0.3, 0.8),
      maxLife: 0.8,
    });
  }
  return out;
}

export function createFloatText(x, y, text, color) {
  return { kind: 'float', x, y, vy: -46, text, color, life: 0.9, maxLife: 0.9 };
}

// --- per-frame motion -------------------------------------------------

export function updatePlayer(player, input, dt) {
  const ax = (input.down('d', 'ArrowRight') ? 1 : 0) - (input.down('a', 'ArrowLeft') ? 1 : 0);
  const ay = (input.down('s', 'ArrowDown') ? 1 : 0) - (input.down('w', 'ArrowUp') ? 1 : 0);
  const len = Math.hypot(ax, ay) || 1;
  player.vx += (ax / len) * PLAYER.accel * dt;
  player.vy += (ay / len) * PLAYER.accel * dt;
  const damp = Math.exp(-PLAYER.drag * dt);
  player.vx *= damp;
  player.vy *= damp;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > PLAYER.maxSpeed) {
    player.vx = (player.vx / speed) * PLAYER.maxSpeed;
    player.vy = (player.vy / speed) * PLAYER.maxSpeed;
  }
  player.x = Math.min(WORLD.width - player.radius, Math.max(player.radius, player.x + player.vx * dt));
  player.y = Math.min(WORLD.height - player.radius, Math.max(player.radius, player.y + player.vy * dt));
  player.angle = Math.atan2(input.mouseY - player.y, input.mouseX - player.x);
  if (player.fireCooldown > 0) player.fireCooldown -= dt;
  if (player.invuln > 0) player.invuln -= dt;
}

export function updateDrone(drone, player, dt, time) {
  if (drone.type === 'weaver') {
    drone.x += Math.sin(time * drone.wobble + drone.phase) * 130 * dt;
    drone.y += drone.vy * dt * 0.9;
  } else if (drone.type === 'hunter') {
    const dx = player.x - drone.x;
    const dy = player.y - drone.y;
    const d = Math.hypot(dx, dy) || 1;
    drone.vx += (dx / d) * 320 * dt;
    drone.vy += (dy / d) * 320 * dt;
    const sp = Math.hypot(drone.vx, drone.vy);
    const max = DRONES.hunter.speed * 1.6;
    if (sp > max) {
      drone.vx = (drone.vx / sp) * max;
      drone.vy = (drone.vy / sp) * max;
    }
    drone.x += drone.vx * dt;
    drone.y += drone.vy * dt;
  } else {
    drone.y += drone.vy * dt;
    drone.x += Math.sin(time * 0.8 + drone.phase) * 22 * dt;
  }
}

export function updateShard(shard, player, dt) {
  const dx = player.x - shard.x;
  const dy = player.y - shard.y;
  const d = Math.hypot(dx, dy) || 1;
  if (d < SHARD.magnetRadius) {
    const pull = SHARD.magnetPull * (1 - d / SHARD.magnetRadius);
    shard.vx += (dx / d) * pull * dt;
    shard.vy += (dy / d) * pull * dt;
  }
  shard.vx *= Math.exp(-1.6 * dt);
  shard.vy *= Math.exp(-1.6 * dt);
  shard.x += shard.vx * dt;
  shard.y += shard.vy * dt;
  shard.spin += shard.spinSpeed * dt;
  shard.born += dt;
}

export function keepInWorld(e) {
  e.x = Math.min(WORLD.width - e.radius, Math.max(e.radius, e.x));
  e.y = Math.min(WORLD.height - e.radius, Math.max(e.radius, e.y));
}

export function outOfWorld(e, margin = 60) {
  return (
    e.x < -margin || e.x > WORLD.width + margin || e.y < -margin || e.y > WORLD.height + margin
  );
}

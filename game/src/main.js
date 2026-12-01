// STARSHATTER — the game itself: state, loop, and rules.
// One state object holds everything; update() moves it one step; the loop
// feeds it fixed slices of real time. The mode machine is small on purpose:
// title -> playing -> over -> playing again, with a wave director running
// the escalation underneath.

import { WORLD, PLAYER, SHARD, WAVES } from './config.js';
import { makeRng, seedFromClock } from './random.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import {
  createPlayer,
  createBullet,
  createOrb,
  updatePlayer,
  updateDrone,
  updateShard,
  outOfWorld,
} from './entities.js';
import { createDirector, startWave, beginBreak, updateDirector, waveCleared } from './waves.js';
import { resolveCollisions, detonateNova } from './collisions.js';
import { drawBackground, drawEntities, drawHud, drawTitle, drawGameOver } from './render.js';
import { applyShot, autopilot, SHOT_NAMES } from './shots.js';

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const input = new Input(canvas);
  const sfx = new Sfx();
  const rng = makeRng(seedFromClock());

  const state = {
    mode: 'title',
    time: 0,
    score: 0,
    best: 0,
    bestChain: 0,
    chain: 0,
    chainTimer: 0,
    lives: PLAYER.startLives,
    novaBombs: PLAYER.startNovaBombs,
    kills: 0,
    player: createPlayer(),
    drones: [],
    shards: [],
    bullets: [],
    orbs: [],
    particles: [],
    floats: [],
    director: createDirector(),
    banner: null,
    shake: 0,
    rng,
    input,
    sfx,
    demo: false,
    shotName: null,
  };

  function resetGame() {
    state.mode = 'playing';
    state.score = 0;
    state.chain = 0;
    state.chainTimer = 0;
    state.bestChain = 0;
    state.lives = PLAYER.startLives;
    state.novaBombs = PLAYER.startNovaBombs;
    state.kills = 0;
    state.player = createPlayer();
    state.drones = [];
    state.shards = [];
    state.bullets = [];
    state.orbs = [];
    state.particles = [];
    state.floats = [];
    state.director = createDirector();
    state.banner = null;
    state.shake = 0;
    startWave(state.director, 1, state.rng);
    state.banner = { text: 'WAVE 1', sub: 'harvest the shards — chain them', t: 2.2 };
  }

  function fireBullet() {
    const p = state.player;
    if (p.fireCooldown > 0) return;
    p.fireCooldown = PLAYER.fireCooldown;
    state.bullets.push(createBullet(p.x, p.y, p.angle));
    state.sfx.shoot();
  }

  function updatePlaying(dt) {
    const { player } = state;
    updatePlayer(player, input, dt);

    if (input.mouseDown || input.down(' ')) fireBullet();
    if (input.pressed('x', 'n')) detonateNova(state, state.rng);

    // Enemy fire: weavers and hunters shoot slow orbs once the waves warm up.
    if (state.director.wave >= WAVES.fireFromWave) {
      for (const d of state.drones) {
        if (d.type === 'drifter') continue;
        d.fireTimer -= dt;
        if (d.fireTimer <= 0) {
          d.fireTimer = WAVES.fireInterval * (1.15 - Math.min(0.4, state.director.wave * 0.03));
          const a = Math.atan2(player.y - d.y, player.x - d.x);
          state.orbs.push(createOrb(d.x, d.y, a));
        }
      }
    }

    for (const d of state.drones) {
      updateDrone(d, player, dt, state.time);
      if (d.y > WORLD.height + 40) {
        d.y = -40;
        d.x = state.rng.range(40, WORLD.width - 40);
      }
    }
    for (const s of state.shards) updateShard(s, player, dt);
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || outOfWorld(b, 40)) state.bullets.splice(i, 1);
    }
    for (let i = state.orbs.length - 1; i >= 0; i--) {
      const o = state.orbs[i];
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.life -= dt;
      if (o.life <= 0 || outOfWorld(o, 40)) state.orbs.splice(i, 1);
    }

    resolveCollisions(state, state.rng);

    // The chain only pays while you keep collecting.
    if (state.chainTimer > 0) {
      state.chainTimer -= dt;
      if (state.chainTimer <= 0) state.chain = 0;
    }
    if (state.chain > state.bestChain) state.bestChain = state.chain;

    if (state.mode === 'playing' && waveCleared(state.director, state)) {
      state.score += WAVES.clearBonus;
      state.novaBombs = Math.min(PLAYER.maxNovaBombs, state.novaBombs + 1);
      state.banner = { text: `WAVE ${state.director.wave} CLEARED`, sub: `+${WAVES.clearBonus} bonus · +1 nova bomb`, t: 2.2 };
      state.sfx.waveClear();
      beginBreak(state.director);
    }
    updateDirector(state.director, state, dt, state.rng);

    if (state.mode === 'over' && state.score > state.best) state.best = state.score;
  }

  function updateAmbient(dt) {
    // The title screen stays alive: drones drift, shards glint, nothing dies.
    for (const d of state.drones) updateDrone(d, state.player, dt, state.time);
    for (const s of state.shards) updateShard(s, state.player, dt);
  }

  function updateFx(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floats.length - 1; i >= 0; i--) {
      const f = state.floats[i];
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) state.floats.splice(i, 1);
    }
    if (state.banner) {
      state.banner.t -= dt;
      if (state.banner.t <= 0) state.banner = null;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
  }

  state.update = function update(dt) {
    state.time += dt;
    if (state.mode === 'playing') updatePlaying(dt);
    else updateAmbient(dt);
    updateFx(dt);
  };

  function render() {
    ctx.save();
    if (state.shake > 0) {
      const m = state.shake * 14;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    drawBackground(ctx, state.time, state.rng);
    drawEntities(ctx, state);
    if (state.mode === 'title') drawTitle(ctx, state);
    else if (state.mode === 'over') drawGameOver(ctx, state);
    else drawHud(ctx, state);
    ctx.restore();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
    frame.last = now;
    if (state.demo && state.mode === 'playing') autopilot(state, dt);

    if (state.mode === 'title') {
      if (input.pressed('Enter') || input.consumeClick()) {
        sfx.unlock();
        resetGame();
      }
    } else if (state.mode === 'over') {
      if (input.pressed('r', 'Enter') || input.consumeClick()) {
        sfx.unlock();
        resetGame();
      }
    }
    if (input.pressed('m')) sfx.muted = !sfx.muted;

    state.update(dt);
    render();
    input.endFrame();
    requestAnimationFrame(frame);
  }
  frame.last = performance.now();

  // Screenshot staging: ?shot=title|play|frenzy|over builds a real state.
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (shot && SHOT_NAMES.includes(shot)) {
    state.shotName = shot;
    state.demo = shot === 'play' || shot === 'frenzy';
    applyShot(state, shot);
  }

  requestAnimationFrame(frame);
  return state;
}

// Boot: the page holds one canvas; the game owns the rest.
const canvas = document.getElementById('game');
const game = createGame(canvas);
window.__starshatter = game;

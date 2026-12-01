// STARSHATTER — everything the eye sees.
// Canvas 2D, one logical space (1280x720). The HUD is drawn on the canvas
// itself so a screenshot always shows the score, the lives, the wave and
// the chain exactly as the player sees them. Glow is used sparingly: a
// shadowBlur on the few things that must pop, flat fills everywhere else,
// so the frame stays fast on a weak machine.

import { WORLD, PALETTE, PLAYER, SHARD } from './config.js';

let stars = null;

function buildStars(rng) {
  const layers = [];
  for (let layer = 0; layer < 3; layer++) {
    const points = [];
    const n = 70 + layer * 40;
    for (let i = 0; i < n; i++) {
      points.push({
        x: rng.range(0, WORLD.width),
        y: rng.range(0, WORLD.height),
        r: rng.range(0.6, 1.4 + layer * 0.5),
        tw: rng.range(0, Math.PI * 2),
      });
    }
    layers.push({ speed: 6 + layer * 10, points });
  }
  return layers;
}

export function drawBackground(ctx, time, rng) {
  if (!stars) stars = buildStars(rng);
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  g.addColorStop(0, PALETTE.void);
  g.addColorStop(0.55, PALETTE.nebulaB);
  g.addColorStop(1, PALETTE.nebulaA);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  // Two slow nebula washes, drawn as big soft radial gradients.
  const neb = (x, y, r, color) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  neb(240, 150, 420, 'rgba(124, 58, 237, 0.16)');
  neb(1050, 560, 460, 'rgba(8, 145, 178, 0.14)');

  // Faint grid, for depth.
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= WORLD.width; x += 80) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WORLD.height);
  }
  for (let y = 0; y <= WORLD.height; y += 80) {
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD.width, y);
  }
  ctx.stroke();

  // Parallax starfield, drifting down slowly, twinkling.
  for (const layer of stars) {
    for (const s of layer.points) {
      const y = (s.y + time * layer.speed) % WORLD.height;
      const a = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.9 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#cfe8ff';
      ctx.beginPath();
      ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, x, y, angle, color, scale = 1, glow = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-14, -12);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-14, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDrone(ctx, d, time) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.shadowColor = d.color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = d.color;
  if (d.type === 'weaver') {
    ctx.rotate(Math.sin(time * 2 + d.phase) * 0.5);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const r = i % 2 === 0 ? d.radius : d.radius * 0.55;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (d.type === 'hunter') {
    ctx.rotate(Math.atan2(d.vy, d.vx));
    ctx.beginPath();
    ctx.moveTo(d.radius + 6, 0);
    ctx.lineTo(-d.radius, -d.radius * 0.8);
    ctx.lineTo(-d.radius * 0.4, 0);
    ctx.lineTo(-d.radius, d.radius * 0.8);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, d.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(5,1,15,0.85)';
    ctx.beginPath();
    ctx.arc(0, 0, d.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (d.hp > 1) {
    ctx.fillStyle = 'rgba(234,246,255,0.85)';
    const w = d.radius * 2;
    ctx.fillRect(d.x - w / 2, d.y - d.radius - 12, w * (d.hp / d.maxHp), 3);
  }
}

function drawShard(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.spin);
  ctx.shadowColor = PALETTE.shard;
  ctx.shadowBlur = 12;
  ctx.fillStyle = PALETTE.shard;
  const r = s.radius;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.7, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.shardCore;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.45);
  ctx.lineTo(r * 0.3, 0);
  ctx.lineTo(0, r * 0.45);
  ctx.lineTo(-r * 0.3, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawEntities(ctx, state) {
  for (const s of state.shards) drawShard(ctx, s);
  for (const b of state.bullets) {
    ctx.save();
    ctx.shadowColor = PALETTE.bullet;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.bullet;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const o of state.orbs) {
    ctx.save();
    ctx.shadowColor = PALETTE.orb;
    ctx.shadowBlur = 12;
    ctx.fillStyle = PALETTE.orb;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const d of state.drones) drawDrone(ctx, d, state.time);
  if (state.player.alive) {
    const blink = state.player.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
    if (!blink) drawShip(ctx, state.player.x, state.player.y, state.player.angle, PALETTE.player);
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

export function drawHud(ctx, state) {
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`SCORE ${state.score.toLocaleString('en-US')}`, WORLD.width / 2, 44);
  if (state.chain > 1) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`CHAIN x${state.chain}`, WORLD.width / 2, 72);
    ctx.fillStyle = 'rgba(255, 210, 62, 0.35)';
    ctx.fillRect(WORLD.width / 2 - 60, 80, 120 * (state.chainTimer / SHARD.chainWindow), 4);
  }

  // Lives, top-left, as little ships.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('LIVES', 24, 30);
  for (let i = 0; i < state.lives; i++) {
    drawShip(ctx, 44 + i * 34, 52, -Math.PI / 2, PALETTE.player, 0.7, false);
  }

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.director.wave}`, WORLD.width - 24, 36);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${state.kills} destroyed`, WORLD.width - 24, 58);

  // Nova bombs, bottom-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = state.novaBombs > 0 ? PALETTE.nova : PALETTE.dim;
  ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`NOVA ×${state.novaBombs}  [X]`, 24, WORLD.height - 22);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WASD move · mouse aim · click / SPACE fire', 24, WORLD.height - 44);

  if (state.banner) {
    const a = Math.min(1, state.banner.t);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 52px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(state.banner.text, WORLD.width / 2, WORLD.height / 2 - 40);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(state.banner.sub, WORLD.width / 2, WORLD.height / 2 - 8);
    ctx.globalAlpha = 1;
  }
}

export function drawTitle(ctx, state) {
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 92px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 34;
  ctx.fillText('STARSHATTER', WORLD.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Pilot Kestrel-9. Harvest the shards. Chain them. Shatter the swarm.', WORLD.width / 2, 296);
  const pulse = 0.55 + 0.45 * Math.sin(state.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.player;
  ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', WORLD.width / 2, 400);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WASD / arrows — fly      mouse — aim      click / SPACE — fire      X — nova bomb', WORLD.width / 2, 452);
  ctx.fillText('Chain shards fast to raise the multiplier to x8. A nova bomb clears the screen.', WORLD.width / 2, 482);
  if (state.best > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 19px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`BEST ${state.best.toLocaleString('en-US')}`, WORLD.width / 2, 530);
  }
}

export function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(5, 1, 15, 0.62)';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = '800 72px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 28;
  ctx.fillText('GAME OVER', WORLD.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${state.score.toLocaleString('en-US')}`, WORLD.width / 2, 320);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.director.wave}  ·  ${state.kills} drones shattered  ·  best chain x${state.bestChain}`, WORLD.width / 2, 356);
  if (state.score >= state.best && state.score > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('NEW BEST!', WORLD.width / 2, 396);
  }
  const pulse = 0.55 + 0.45 * Math.sin(state.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.player;
  ctx.font = '800 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', WORLD.width / 2, 462);
  ctx.globalAlpha = 1;
}

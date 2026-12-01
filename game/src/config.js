// STARSHATTER — tuning and constants.
// One place for every number the game balances on, so a tweak never means
// hunting through the update code. All coordinates are in the game's own
// logical space: 1280 wide, 720 tall, drawn 1:1 on a 1280x720 canvas.

export const WORLD = {
  width: 1280,
  height: 720,
};

export const PALETTE = {
  void: '#05010f',
  nebulaA: '#1a0b3d',
  nebulaB: '#0b1030',
  grid: 'rgba(120, 90, 255, 0.08)',
  player: '#37f5d3',
  playerCore: '#eafffb',
  bullet: '#8ef7ff',
  shard: '#ffd23e',
  shardCore: '#fff6c9',
  droneDrifter: '#ff5d7a',
  droneWeaver: '#c77dff',
  droneHunter: '#ff9e3e',
  orb: '#ff4d6d',
  nova: '#b8fff1',
  text: '#eaf6ff',
  dim: '#8fa8c8',
  danger: '#ff5d7a',
  gold: '#ffd23e',
};

export const PLAYER = {
  radius: 16,
  accel: 2600,
  maxSpeed: 460,
  drag: 3.2,
  fireCooldown: 0.14,
  bulletSpeed: 760,
  bulletRadius: 5,
  startLives: 3,
  invulnSeconds: 2.0,
  startNovaBombs: 2,
  maxNovaBombs: 3,
};

export const SHARD = {
  radius: 11,
  baseValue: 10,
  magnetRadius: 170,
  magnetPull: 900,
  driftSpeed: 26,
  chainWindow: 4.0,
  chainMax: 8,
};

export const DRONES = {
  drifter: { radius: 20, hp: 1, speed: 62, score: 50, shards: 1, color: PALETTE.droneDrifter },
  weaver: { radius: 17, hp: 2, speed: 118, score: 100, shards: 2, color: PALETTE.droneWeaver },
  hunter: { radius: 22, hp: 3, speed: 96, score: 150, shards: 3, color: PALETTE.droneHunter },
};

export const WAVES = {
  baseCount: 6,
  perWave: 2,
  spawnInterval: 0.9,
  betweenSeconds: 2.4,
  clearBonus: 250,
  orbSpeed: 210,
  orbRadius: 7,
  // From this wave on, weavers and then hunters join the spawn table.
  weaverFromWave: 2,
  hunterFromWave: 3,
  // Enemy fire starts at this wave; the interval shortens as waves climb.
  fireFromWave: 2,
  fireInterval: 2.6,
};

export const SHOTS = {
  width: 1280,
  height: 720,
};

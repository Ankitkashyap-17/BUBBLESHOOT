(function(){

document.body.style.overflow = 'hidden';

const wrapEl = document.createElement('div');

const footer = document.createElement('footer');

footer.innerHTML = `
    <div>© 2026 BUBBLESHOOT</div>
    <div>Built with ❤️ by Ankit</div>
`;

footer.style.cssText = `
    position: fixed;
    bottom: 0;
    left: 0;
    width: 100%;
    padding: 10px;
    text-align: center;
    color: #ffffff;
    background: rgba(0,0,0,0.85);
    font-family: Arial, sans-serif;
    font-size: 13px;
    z-index: 9999;
`;

document.body.appendChild(footer);



wrapEl.id = 'wrap';
wrapEl.style.transformOrigin = 'center center';
document.body.appendChild(wrapEl);

const canvas = document.createElement('canvas');
canvas.id = 'game';
canvas.style.display = 'block';
canvas.style.background = '#08060f';
wrapEl.appendChild(canvas);

const ctx = canvas.getContext('2d');

const W = 1100, H = 1000;
const DPR = Math.min(window.devicePixelRatio || 1, 2);

function resize(){
  canvas.width = W * DPR; canvas.height = H * DPR;
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  wrapEl.style.width = W + 'px'; wrapEl.style.height = H + 'px';
  ctx.setTransform(DPR,0,0,DPR,0,0);
}
resize();

let resizeQueued = false;
function fitToScreen(){
  const availW = document.documentElement.clientWidth || window.innerWidth;
  const availH = document.documentElement.clientHeight || window.innerHeight;
  const scale = Math.max(0.2, Math.min(availW / W, availH / H));
  wrapEl.style.transform = `scale(${scale})`;
  resizeQueued = false;
}
function queueFit(){
  if(resizeQueued) return;
  resizeQueued = true;
  requestAnimationFrame(fitToScreen);
}
window.addEventListener('resize', queueFit);
window.addEventListener('orientationchange', queueFit);
document.addEventListener('fullscreenchange', () => {
  queueFit();
  setTimeout(fitToScreen, 150);
});
fitToScreen();

const bgGridCanvas = document.createElement('canvas');
bgGridCanvas.width = W; bgGridCanvas.height = H;
(function drawGridOnce(){
  const gctx = bgGridCanvas.getContext('2d');
  gctx.fillStyle = '#08060f';
  gctx.fillRect(0,0,W,H);
  gctx.strokeStyle = 'rgba(90,60,160,0.12)';
  gctx.lineWidth = 1;
  const gridSize = 60;
  gctx.beginPath();
  for(let x=0; x<W; x+=gridSize){ gctx.moveTo(x+0.5,0); gctx.lineTo(x+0.5,H); }
  for(let y=0; y<H; y+=gridSize){ gctx.moveTo(0,y+0.5); gctx.lineTo(W,y+0.5); }
  gctx.stroke();
})();

const scanlinesCanvas = document.createElement('canvas');
scanlinesCanvas.width = W; scanlinesCanvas.height = H;
(function drawScanlinesOnce(){
  const sctx = scanlinesCanvas.getContext('2d');
  sctx.globalAlpha = 0.05;
  sctx.fillStyle = '#ffffff';
  for(let y=0; y<H; y+=3){ sctx.fillRect(0, y, W, 1); }
})();

const COLORS = ['#0000ff', '#d9ff00', '#2bff00']; 
const FONT = "'Press Start 2P', monospace";
const NEON_BLUE = '#1e5aff'; 
const MENU_BLUE = '#2e8bff';
const MENU_RED = '#ff3b3b';
const MENU_GREEN = '#00ff9f';
const MAX_PARTICLES = 360;
const MAX_RINGS = 40;
const MAX_SCORE_POPUPS = 30;
const MAX_BULLETS = 400;
const MAX_ENEMY_BULLETS = 200;
let screenShake = 0; 
let screenFlash = 0; 

const glowCache = {};
const glowCacheOrder = [];
const GLOW_CACHE_LIMIT = 400;
function getGlow(color, size){
  const key = color + '_' + size;
  let spr = glowCache[key];
  if(spr) return spr;
  spr = document.createElement('canvas');
  spr.width = size; spr.height = size;
  const gctx = spr.getContext('2d');
  const grad = gctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
  grad.addColorStop(0, color);
  grad.addColorStop(0.45, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  gctx.fillStyle = grad;
  gctx.beginPath();
  gctx.arc(size/2, size/2, size/2, 0, Math.PI*2);
  gctx.fill();
  glowCache[key] = spr;
  glowCacheOrder.push(key);
  if(glowCacheOrder.length > GLOW_CACHE_LIMIT){
    const oldest = glowCacheOrder.shift();
    delete glowCache[oldest];
  }
  return spr;
}

let state = 'menu';
let score = 0, lives = 3, best = 0;
let comboCount = 0, comboTimer = 0;
let paused = false;
let invulnerable = 0;
let pauseExitTransitioning = false;
let pauseExitTransitionStart = 0;
const PAUSE_EXIT_TRANSITION_DURATION = 600;


const player = { x: 0, y: 0, r: 24, targetX: 0, targetY: 0 };
let bullets = [];
let enemyBullets = [];
let enemies = [];
let particles = [];
let scorePopups = [];
let rings = [];
let spawnTimer = 0;
let spawnInterval = 1100;
let difficultyTimer = 0;
let shootCooldown = 0;
let keys = { left:false, right:false, up:false, down:false, shoot:false };
let mouse = { x: W/2, y: H/2 };


const restartButtonRect = { x:0, y:0, w:340, h:96 };
const pauseResumeRect = { x:0, y:0, w:300, h:78 };
const pauseExitRect = { x:0, y:0, w:300, h:78 };
const pauseIconRect = { x: W/2 - 22, y: 14, w: 44, h: 44 };

const HUNTER_UNLOCK_TIME = 10000; 
const HUNTER_SPAWN_INTERVAL = 4000; 
const HUNTER_COLOR = '#ff2a2a';
const HUNTER_SPEED = 150;
const HUNTER_SCORE = 200;
let hunterSpawnTimer = 0;

const TANK_UNLOCK_TIME = 20000; 
const TANK_SPAWN_INTERVAL = 6000; 
const TANK_COLOR = '#ff8c1a';
const TANK_RADIUS = 50;
const TANK_HP = 5;
const TANK_SCORE = 500;
let tankSpawnTimer = 0;

const METEOR_UNLOCK_TIME = 30000; 
const METEOR_SPAWN_INTERVAL = 2500; 
const METEOR_COLOR = '#9b30ff';
const METEOR_RADIUS = 24;
const METEOR_HP = 2;
const METEOR_SCORE = 800;
const METEOR_SPEED_MIN = 320;
const METEOR_SPEED_MAX = 460;
let meteorSpawnTimer = 0;

const SWARM_UNLOCK_TIME = 5000; 
const SWARM_SPAWN_INTERVAL = 3500;
const SWARM_COLOR = '#00e5ff';
const SWARM_RADIUS = 18;
const SWARM_HP = 1;
const SWARM_SCORE = 60;
let swarmSpawnTimer = 0;

const SPLITTER_UNLOCK_TIME = 15000; 
const SPLITTER_SPAWN_INTERVAL = 5000;
const SPLITTER_COLOR = '#00ffb3';
const SPLITTER_RADIUS = 26;
const SPLITTER_HP = 2;
const SPLITTER_SCORE = 120;
const SHARD_RADIUS = 14;
const SHARD_HP = 1;
const SHARD_SCORE = 40;
let splitterSpawnTimer = 0;

const TELEPORTER_UNLOCK_TIME = 45000; 
const TELEPORTER_SPAWN_INTERVAL = 7000;
const TELEPORTER_COLOR = '#ff2ec4';
const TELEPORTER_RADIUS = 32;
const TELEPORTER_HP = 3;
const TELEPORTER_SCORE = 400;
const TELEPORTER_BLINK_INTERVAL = 1600;
let teleporterSpawnTimer = 0;

const TURRET_UNLOCK_TIME = 55000;
const TURRET_SPAWN_INTERVAL = 9000;
const TURRET_COLOR = '#ffd23f';
const TURRET_RADIUS = 30;
const TURRET_HP = 3;
const TURRET_SCORE = 600;
const TURRET_SHOOT_INTERVAL = 1800;
let turretSpawnTimer = 0;

const ARMORED_UNLOCK_TIME = 60000; 
const ARMORED_SPAWN_INTERVAL = 10000;
const ARMORED_COLOR = '#d0d0d0';
const ARMORED_RADIUS = 34;
const ARMORED_HP = 2;
const ARMORED_SHIELD = 3;
const ARMORED_SCORE = 700;
let armoredSpawnTimer = 0;

const ORBITER_UNLOCK_TIME = 65000; 
const ORBITER_SPAWN_INTERVAL = 7000;
const ORBITER_COLOR = '#ff5fa2';
const ORBITER_RADIUS = 26;
const ORBITER_HP = 2;
const ORBITER_SCORE = 550;
const ORBITER_ORBIT_RADIUS = 55;
let orbiterSpawnTimer = 0;

const GIANT_RADIUS = 200; 
const GIANT_TYPES = [
  { unlock: 60000, interval: 16000, color: '#8b5a2b', hp: 100, value: 1000, speed: 21 }, 
  { unlock: 68000, interval: 17000, color: '#a3123a', hp: 115, value: 2000, speed: 28 }, 
  { unlock: 76000, interval: 18000, color: '#6a0dad', hp: 150, value: 3000, speed: 30 }, 
  { unlock: 84000, interval: 19000, color: '#0fae66', hp: 225, value: 4000, speed: 32 }, 
  { unlock: 92000, interval: 20000, color: '#bdf4ff', hp: 300, value: 5000, speed: 33 }  
];
let giantSpawnTimers = GIANT_TYPES.map(() => 0);



const PHASER_UNLOCK_TIME = 25000; 
const PHASER_SPAWN_INTERVAL = 6000;
const PHASER_COLOR = '#2de6a7';
const PHASER_RADIUS = 28;
const PHASER_HP = 2;
const PHASER_SCORE = 1500;
const PHASER_VISIBLE_DURATION = 1800;
const PHASER_PHASED_DURATION = 900;
let phaserSpawnTimer = 0;

const CLONER_UNLOCK_TIME = 35000; 
const CLONER_SPAWN_INTERVAL = 7000;
const CLONER_COLOR = '#ff9f1c';
const CLONER_RADIUS = 30;
const CLONER_HP = 3;
const CLONER_SCORE = 2200;
let clonerSpawnTimer = 0;

const HOMING_UNLOCK_TIME = 42000; 
const HOMING_SPAWN_INTERVAL = 8000;
const HOMING_COLOR = '#8a2be2';
const HOMING_RADIUS = 30;
const HOMING_HP = 3;
const HOMING_SCORE = 2900;
const HOMING_SHOOT_INTERVAL = 2200;
let homingSpawnTimer = 0;

const DASHER_UNLOCK_TIME = 50000; 
const DASHER_SPAWN_INTERVAL = 8500;
const DASHER_COLOR = '#ff4500';
const DASHER_RADIUS = 30;
const DASHER_HP = 4;
const DASHER_SCORE = 3600;
const DASHER_DASH_SPEED = 620;
const DASHER_DASH_INTERVAL = 2600;
let dasherSpawnTimer = 0;

const SPAWNER_UNLOCK_TIME = 58000; 
const SPAWNER_SPAWN_INTERVAL = 10000;
const SPAWNER_COLOR = '#c6ff00';
const SPAWNER_RADIUS = 32;
const SPAWNER_HP = 4;
const SPAWNER_SCORE = 4300;
const SPAWNER_MINION_INTERVAL = 2200;
const SPAWNER_MINION_COLOR = '#e8ff8a';
let spawnerSpawnTimer = 0;

const BERSERKER_UNLOCK_TIME = 66000; 
const BERSERKER_SPAWN_INTERVAL = 11000;
const BERSERKER_COLOR = '#ff1053';
const BERSERKER_RADIUS = 30;
const BERSERKER_HP = 5;
const BERSERKER_SCORE = 5000;
let berserkerSpawnTimer = 0;




function resetGame(){
  score = 0; lives = 3; comboCount = 0; comboTimer = 0;
  bullets = []; enemies = []; particles = []; rings = []; scorePopups = [];
  enemyBullets = [];
  spawnInterval = 1100; difficultyTimer = 0; shootCooldown = 0;
  hunterSpawnTimer = 0;
  tankSpawnTimer = 0;
  meteorSpawnTimer = 0;
  swarmSpawnTimer = 0;
  splitterSpawnTimer = 0;
  teleporterSpawnTimer = 0;
  turretSpawnTimer = 0;
  armoredSpawnTimer = 0;
  orbiterSpawnTimer = 0;
  giantSpawnTimers = GIANT_TYPES.map(() => 0);
  phaserSpawnTimer = 0;
  clonerSpawnTimer = 0;
  homingSpawnTimer = 0;
  dasherSpawnTimer = 0;
  spawnerSpawnTimer = 0;
  berserkerSpawnTimer = 0;
  radialBurstTimer = 0;
  screenShake = 0;
  paused = false;
  invulnerable = 0;
  player.x = W/2; player.y = H - 70;
  player.targetX = player.x; player.targetY = player.y;
}

function startGame(){
  resetGame();
  state = 'playing';
}

function goToMenu(){
  paused = false;
  state = 'menu';
}


function spawnEnemy(){
  const r = 30; 
  const speedBase = 60 + Math.random()*50 + difficultyTimer/1500;
  enemies.push({
    x: r + Math.random()*(W - r*2),
    y: -r - 10,
    r,
    vy: speedBase,
    vx: (Math.random()-0.5) * 30,
    color: COLORS[Math.floor(Math.random()*COLORS.length)],
    hp: r > 30 ? 2 : 1,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    value: 100
  });
}

function spawnHunter(){
  const r = 30;
  enemies.push({
    x: r + Math.random()*(W - r*2),
    y: -r - 10,
    r,
    vy: HUNTER_SPEED,
    vx: 0,
    color: HUNTER_COLOR,
    hp: 2,
    wobble: 0,
    isHunter: true,
    value: HUNTER_SCORE
  });
}

function spawnTank(){
  const r = TANK_RADIUS;
  const speedBase = 40 + Math.random()*20;
  enemies.push({
    x: r + Math.random()*(W - r*2),
    y: -r - 10,
    r,
    vy: speedBase,
    vx: (Math.random()-0.5) * 20,
    color: TANK_COLOR,
    hp: TANK_HP,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    value: TANK_SCORE
  });
}

function spawnMeteor(){
  const r = METEOR_RADIUS;
  const speedBase = METEOR_SPEED_MIN + Math.random()*(METEOR_SPEED_MAX - METEOR_SPEED_MIN);
  enemies.push({
    x: r + Math.random()*(W - r*2),
    y: -r - 10,
    r,
    vy: speedBase,
    vx: (Math.random()-0.5) * 40,
    color: METEOR_COLOR,
    hp: METEOR_HP,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    value: METEOR_SCORE
  });
}

function spawnSwarm(){
  const r = SWARM_RADIUS;
  const speedBase = 200 + Math.random()*80;
  enemies.push({
    x: r + Math.random()*(W - r*2),
    y: -r - 10,
    r,
    vy: speedBase,
    vx: (Math.random()-0.5) * 60,
    color: SWARM_COLOR,
    hp: SWARM_HP,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    value: SWARM_SCORE
  });
}

function spawnSplitter(){
  const r = SPLITTER_RADIUS;
  const speedBase = 70 + Math.random()*40;
  enemies.push({
    x: r + Math.random()*(W - r*2),
    y: -r - 10,
    r,
    vy: speedBase,
    vx: (Math.random()-0.5) * 30,
    color: SPLITTER_COLOR,
    hp: SPLITTER_HP,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    isSplitter: true,
    value: SPLITTER_SCORE
  });
}

function spawnShard(x, y){
  const r = SHARD_RADIUS;
  const angle = Math.random()*Math.PI*2;
  const speed = 60 + Math.random()*60;
  enemies.push({
    x,
    y,
    r,
    vy: 80 + Math.random()*60,
    vx: Math.cos(angle)*speed,
    color: SPLITTER_COLOR,
    hp: SHARD_HP,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    value: SHARD_SCORE
  });
}

function spawnTeleporter(){
  const r = TELEPORTER_RADIUS;
  enemies.push({
    x: r + Math.random()*(W - r*2),
    y: -r - 10,
    r,
    vy: 40 + Math.random()*20,
    vx: 0,
    color: TELEPORTER_COLOR,
    hp: TELEPORTER_HP,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    isTeleporter: true,
    teleportTimer: TELEPORTER_BLINK_INTERVAL,
    value: TELEPORTER_SCORE
  });
}

function spawnTurret(){
  const r = TURRET_RADIUS;
  const speedBase = 50 + Math.random()*20;
  enemies.push({
    x: r + Math.random()*(W - r*2),
    y: -r - 10,
    r,
    vy: speedBase,
    vx: (Math.random()-0.5) * 20,
    color: TURRET_COLOR,
    hp: TURRET_HP,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    isTurret: true,
    shootTimer: TURRET_SHOOT_INTERVAL * (0.3 + Math.random()*0.5),
    value: TURRET_SCORE
  });
}

function spawnArmored(){
  const r = ARMORED_RADIUS;
  const speedBase = 45 + Math.random()*20;
  enemies.push({
    x: r + Math.random()*(W - r*2),
    y: -r - 10,
    r,
    vy: speedBase,
    vx: (Math.random()-0.5) * 20,
    color: ARMORED_COLOR,
    hp: ARMORED_HP,
    shield: ARMORED_SHIELD,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    isArmored: true,
    value: ARMORED_SCORE
  });
}

function spawnOrbiter(){
  const r = ORBITER_RADIUS;
  const marginX = r + ORBITER_ORBIT_RADIUS;
  const centerX = marginX + Math.random()*Math.max(1, (W - marginX*2));
  const centerY = -r - ORBITER_ORBIT_RADIUS - 10;
  enemies.push({
    x: centerX,
    y: centerY,
    r,
    vy: 70 + Math.random()*30,
    vx: 0,
    color: ORBITER_COLOR,
    hp: ORBITER_HP,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    isOrbiter: true,
    orbitCenterX: centerX,
    orbitCenterY: centerY,
    orbitAngle: Math.random()*Math.PI*2,
    value: ORBITER_SCORE
  });
}

function spawnGiant(typeIndex){
  const t = GIANT_TYPES[typeIndex];
  const r = GIANT_RADIUS;
  enemies.push({
    x: r + Math.random()*(W - r*2),
    y: -r - 10,
    r,
    vy: t.speed,
    vx: (Math.random()-0.5) * 10,
    color: t.color,
    hp: t.hp,
    maxHp: t.hp,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    isGiant: true,
    value: t.value
  });
}

function spawnPhaser(){
  const r = PHASER_RADIUS;
  enemies.push({
    x: r + Math.random()*(W - r*2),
    y: -r - 10,
    r,
    vy: 70 + Math.random()*30,
    vx: (Math.random()-0.5) * 20,
    color: PHASER_COLOR,
    hp: PHASER_HP,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    isPhaser: true,
    phased: false,
    phaseTimer: PHASER_VISIBLE_DURATION,
    value: PHASER_SCORE
  });
}

function spawnCloner(){
  const r = CLONER_RADIUS;
  const speedBase = 90 + Math.random()*40;
  const leftX = r + Math.random()*(W/2 - r*2);
  const rightX = W - leftX;
  const wob = Math.random()*Math.PI*2;
  enemies.push({
    x: leftX, y: -r - 10, r, vy: speedBase, vx: 40,
    color: CLONER_COLOR, hp: CLONER_HP, wobble: wob,
    isHunter: false, isCloner: true, value: CLONER_SCORE
  });
  enemies.push({
    x: rightX, y: -r - 10, r, vy: speedBase, vx: -40,
    color: CLONER_COLOR, hp: CLONER_HP, wobble: wob + Math.PI,
    isHunter: false, isCloner: true, value: CLONER_SCORE
  });
}

function spawnHomingShooter(){
  const r = HOMING_RADIUS;
  enemies.push({
    x: r + Math.random()*(W - r*2),
    y: -r - 10,
    r,
    vy: 55 + Math.random()*20,
    vx: (Math.random()-0.5) * 20,
    color: HOMING_COLOR,
    hp: HOMING_HP,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    isHomingShooter: true,
    shootTimer: HOMING_SHOOT_INTERVAL * (0.3 + Math.random()*0.5),
    value: HOMING_SCORE
  });
}

function spawnDasher(){
  const r = DASHER_RADIUS;
  enemies.push({
    x: r + Math.random()*(W - r*2),
    y: -r - 10,
    r,
    vy: 70 + Math.random()*30,
    vx: (Math.random()-0.5) * 20,
    color: DASHER_COLOR,
    hp: DASHER_HP,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    isDasher: true,
    dashing: false,
    dashTimer: DASHER_DASH_INTERVAL * (0.4 + Math.random()*0.4),
    dashVx: 0, dashVy: 0, dashDuration: 0,
    value: DASHER_SCORE
  });
}

function spawnSpawner(){
  const r = SPAWNER_RADIUS;
  enemies.push({
    x: r + Math.random()*(W - r*2),
    y: -r - 10,
    r,
    vy: 45 + Math.random()*15,
    vx: (Math.random()-0.5) * 15,
    color: SPAWNER_COLOR,
    hp: SPAWNER_HP,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    isSpawner: true,
    minionTimer: SPAWNER_MINION_INTERVAL,
    value: SPAWNER_SCORE
  });
}

function spawnSpawnerMinion(x, y){
  const r = 14;
  const angle = Math.random()*Math.PI*2;
  const speed = 80 + Math.random()*60;
  enemies.push({
    x, y, r,
    vy: 160 + Math.random()*60,
    vx: Math.cos(angle)*speed,
    color: SPAWNER_MINION_COLOR,
    hp: 1,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    value: 30
  });
}

function spawnBerserker(){
  const r = BERSERKER_RADIUS;
  enemies.push({
    x: r + Math.random()*(W - r*2),
    y: -r - 10,
    r,
    vy: 60 + Math.random()*20,
    vx: (Math.random()-0.5) * 20,
    color: BERSERKER_COLOR,
    hp: BERSERKER_HP,
    maxHp: BERSERKER_HP,
    wobble: Math.random()*Math.PI*2,
    isHunter: false,
    isBerserker: true,
    value: BERSERKER_SCORE
  });
}

function shoot(){
  if(shootCooldown > 0) return;
  shootCooldown = 100;

  let shotCount = 1;
  if(score >= 70000) shotCount = 6;
  else if(score >= 60000) shotCount = 5;
  else if(score >= 40000) shotCount = 4;
  else if(score >= 30000) shotCount = 3;
  else if(score >= 20000) shotCount = 2;

  if(shotCount === 1){
    bullets.push({ x: player.x, y: player.y, vy: -1020, r: 9 });
  } else {
    const spacing = 16;
    const startOffset = -((shotCount - 1) * spacing) / 2;
    for(let k=0; k<shotCount; k++){
      bullets.push({ x: player.x + startOffset + k*spacing, y: player.y, vy: -1020, r: 9 });
    }
  }
  if(bullets.length > MAX_BULLETS) bullets.splice(0, bullets.length - MAX_BULLETS);
}

const RADIAL_BURST_SCORE = 60000; 
const RADIAL_BURST_INTERVAL = 3000;
const RADIAL_BURST_COUNT = 20;
const RADIAL_BURST_SPEED = 700;
const RADIAL_BURST_COLOR = '#ffffff';
let radialBurstTimer = 0;

function fireRadialBurst(){
  for(let i=0; i<RADIAL_BURST_COUNT; i++){
    const angle = (i / RADIAL_BURST_COUNT) * Math.PI * 2;
    bullets.push({
      x: player.x, y: player.y,
      vx: Math.cos(angle) * RADIAL_BURST_SPEED,
      vy: Math.sin(angle) * RADIAL_BURST_SPEED,
      r: 9,
      isRadial: true
    });
  }
  if(bullets.length > MAX_BULLETS) bullets.splice(0, bullets.length - MAX_BULLETS);
  shockwave(player.x, player.y, RADIAL_BURST_COLOR);
  explode(player.x, player.y, RADIAL_BURST_COLOR, 20);
}


function explode(x, y, color, n){
  for(let i=0;i<n;i++){
    const angle = Math.random()*Math.PI*2;
    const speed = 60 + Math.random()*220;
    particles.push({
      x, y, color,
      vx: Math.cos(angle)*speed,
      vy: Math.sin(angle)*speed,
      life: 1, r: Math.random()*3.5+1.5
    });
  }
  if(particles.length > MAX_PARTICLES){
    particles.splice(0, particles.length - MAX_PARTICLES);
  }
}

function shockwave(x, y, color, startRadius){
  rings.push({ x, y, color, radius: startRadius || 6, life: 1 });
  if(rings.length > MAX_RINGS) rings.shift();
}

function triggerShake(duration){
  screenShake = Math.max(screenShake, duration);
}

function triggerFlash(intensity){
  screenFlash = Math.max(screenFlash, intensity);
}

function circleHit(ax,ay,ar,bx,by,br){
  const dx = ax-bx, dy = ay-by;
  return (dx*dx + dy*dy) <= (ar+br)*(ar+br);
}

function loseLife(){
  lives--;
  if(lives <= 0) gameOver();
}

function gameOver(){
  state = 'over';
  best = Math.max(best, score);
}


let lastTime = performance.now();
function loop(now){
  const dt = Math.min((now - lastTime)/1000, 0.033);
  lastTime = now;

  ctx.clearRect(0,0,W,H);

  let shakeX = 0, shakeY = 0;
  if(state === 'playing' && screenShake > 0){
    const power = screenShake * 16;
    shakeX = (Math.random()-0.5) * power;
    shakeY = (Math.random()-0.5) * power;
  }

  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawBackground(dt);

  if(state === 'menu'){
    drawStartScreen(ctx, W, H, FONT, mouse, drawMenuBackdrop, MENU_BLUE, MENU_RED, MENU_GREEN);
  } else if(state === 'playing'){
    if(!paused) update(dt);
    drawGame();
    drawScorePopups();
    drawHud();
    if(paused) drawPauseOverlay();
  } else if(state === 'over'){
    drawGameOverScreen();
  }
  ctx.restore();

  if(state === 'playing' && screenFlash > 0){
    ctx.save();
    ctx.globalAlpha = screenFlash;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0,0,W,H);
    ctx.restore();
  }

  drawScanlines();

  requestAnimationFrame(loop);
}

function drawBackground(dt){
  ctx.drawImage(bgGridCanvas, 0, 0);
}

function update(dt){
  if(screenShake > 0) screenShake = Math.max(0, screenShake - dt);
  if(screenFlash > 0) screenFlash = Math.max(0, screenFlash - dt*1.4);
  if(keys.left) player.targetX -= 420*dt;
  if(keys.right) player.targetX += 420*dt;
  if(keys.up) player.targetY -= 420*dt;
  if(keys.down) player.targetY += 420*dt;
  player.targetX = Math.max(player.r, Math.min(W-player.r, player.targetX));
  player.targetY = Math.max(player.r, Math.min(H-player.r, player.targetY));
  player.x += (player.targetX - player.x) * Math.min(1, dt*14);
  player.y += (player.targetY - player.y) * Math.min(1, dt*14);

  if(keys.shoot) shoot();

  if(score >= RADIAL_BURST_SCORE){
    radialBurstTimer += dt*1000;
    if(radialBurstTimer > RADIAL_BURST_INTERVAL){
      radialBurstTimer = 0;
      fireRadialBurst();
    }
  } else {
    radialBurstTimer = 0;
  }
  if(shootCooldown > 0) shootCooldown -= dt*1000;

  for(let i=scorePopups.length-1;i>=0;i--){
    const s = scorePopups[i];
    s.y -= dt*40;
    s.life -= dt*1.1;
    if(s.life <= 0) scorePopups.splice(i,1);
  }

  for(let i=bullets.length-1;i>=0;i--){
    const b = bullets[i];
    b.x += (b.vx||0)*dt;
    b.y += b.vy*dt;
    if(b.y < -30 || b.y > H+30 || b.x < -30 || b.x > W+30){
      bullets.splice(i,1);
    }
  }

  spawnTimer += dt*1000;
  difficultyTimer += dt*1000;
  const curInterval = Math.max(320, spawnInterval - difficultyTimer/40);
  if(spawnTimer > curInterval){
    spawnTimer = 0;
    spawnEnemy();
  }

  if(difficultyTimer > HUNTER_UNLOCK_TIME){
    hunterSpawnTimer += dt*1000;
    if(hunterSpawnTimer > HUNTER_SPAWN_INTERVAL){
      hunterSpawnTimer = 0;
      spawnHunter();
    }
  }

  if(difficultyTimer > TANK_UNLOCK_TIME){
    tankSpawnTimer += dt*1000;
    if(tankSpawnTimer > TANK_SPAWN_INTERVAL){
      tankSpawnTimer = 0;
      spawnTank();
    }
  }

  if(difficultyTimer > METEOR_UNLOCK_TIME){
    meteorSpawnTimer += dt*1000;
    if(meteorSpawnTimer > METEOR_SPAWN_INTERVAL){
      meteorSpawnTimer = 0;
      spawnMeteor();
    }
  }

  if(difficultyTimer > SWARM_UNLOCK_TIME){
    swarmSpawnTimer += dt*1000;
    if(swarmSpawnTimer > SWARM_SPAWN_INTERVAL){
      swarmSpawnTimer = 0;
      spawnSwarm();
    }
  }

  if(difficultyTimer > SPLITTER_UNLOCK_TIME){
    splitterSpawnTimer += dt*1000;
    if(splitterSpawnTimer > SPLITTER_SPAWN_INTERVAL){
      splitterSpawnTimer = 0;
      spawnSplitter();
    }
  }

  if(difficultyTimer > TELEPORTER_UNLOCK_TIME){
    teleporterSpawnTimer += dt*1000;
    if(teleporterSpawnTimer > TELEPORTER_SPAWN_INTERVAL){
      teleporterSpawnTimer = 0;
      spawnTeleporter();
    }
  }

  if(difficultyTimer > TURRET_UNLOCK_TIME){
    turretSpawnTimer += dt*1000;
    if(turretSpawnTimer > TURRET_SPAWN_INTERVAL){
      turretSpawnTimer = 0;
      spawnTurret();
    }
  }

  if(difficultyTimer > ARMORED_UNLOCK_TIME){
    armoredSpawnTimer += dt*1000;
    if(armoredSpawnTimer > ARMORED_SPAWN_INTERVAL){
      armoredSpawnTimer = 0;
      spawnArmored();
    }
  }

  if(difficultyTimer > ORBITER_UNLOCK_TIME){
    orbiterSpawnTimer += dt*1000;
    if(orbiterSpawnTimer > ORBITER_SPAWN_INTERVAL){
      orbiterSpawnTimer = 0;
      spawnOrbiter();
    }
  }

  for(let gi=0; gi<GIANT_TYPES.length; gi++){
    const t = GIANT_TYPES[gi];
    if(difficultyTimer > t.unlock){
      giantSpawnTimers[gi] += dt*1000;
      if(giantSpawnTimers[gi] > t.interval){
        giantSpawnTimers[gi] = 0;
        spawnGiant(gi);
      }
    }
  }

  if(difficultyTimer > PHASER_UNLOCK_TIME){
    phaserSpawnTimer += dt*1000;
    if(phaserSpawnTimer > PHASER_SPAWN_INTERVAL){
      phaserSpawnTimer = 0;
      spawnPhaser();
    }
  }

  if(difficultyTimer > CLONER_UNLOCK_TIME){
    clonerSpawnTimer += dt*1000;
    if(clonerSpawnTimer > CLONER_SPAWN_INTERVAL){
      clonerSpawnTimer = 0;
      spawnCloner();
    }
  }

  if(difficultyTimer > HOMING_UNLOCK_TIME){
    homingSpawnTimer += dt*1000;
    if(homingSpawnTimer > HOMING_SPAWN_INTERVAL){
      homingSpawnTimer = 0;
      spawnHomingShooter();
    }
  }

  if(difficultyTimer > DASHER_UNLOCK_TIME){
    dasherSpawnTimer += dt*1000;
    if(dasherSpawnTimer > DASHER_SPAWN_INTERVAL){
      dasherSpawnTimer = 0;
      spawnDasher();
    }
  }

  if(difficultyTimer > SPAWNER_UNLOCK_TIME){
    spawnerSpawnTimer += dt*1000;
    if(spawnerSpawnTimer > SPAWNER_SPAWN_INTERVAL){
      spawnerSpawnTimer = 0;
      spawnSpawner();
    }
  }

  if(difficultyTimer > BERSERKER_UNLOCK_TIME){
    berserkerSpawnTimer += dt*1000;
    if(berserkerSpawnTimer > BERSERKER_SPAWN_INTERVAL){
      berserkerSpawnTimer = 0;
      spawnBerserker();
    }
  }

  for(let i=enemies.length-1;i>=0;i--){
    const e = enemies[i];
    e.wobble += dt*2;

    if(e.isHunter){
      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      e.vx = (dx/dist) * HUNTER_SPEED;
      e.vy = (dy/dist) * HUNTER_SPEED;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
    } else if(e.isOrbiter){
      e.orbitCenterY += e.vy * dt;
      e.orbitAngle += dt * 3;
      e.x = e.orbitCenterX + Math.cos(e.orbitAngle) * ORBITER_ORBIT_RADIUS;
      e.y = e.orbitCenterY + Math.sin(e.orbitAngle) * ORBITER_ORBIT_RADIUS;
    } else if(e.isDasher){
      e.dashTimer -= dt*1000;
      if(e.dashTimer <= 0 && !e.dashing){
        e.dashing = true;
        e.dashDuration = 400;
        const dx = player.x - e.x, dy = player.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        e.dashVx = (dx/dist) * DASHER_DASH_SPEED;
        e.dashVy = (dy/dist) * DASHER_DASH_SPEED;
      }
      if(e.dashing){
        e.x += e.dashVx * dt;
        e.y += e.dashVy * dt;
        e.dashDuration -= dt*1000;
        if(e.dashDuration <= 0){
          e.dashing = false;
          e.dashTimer = DASHER_DASH_INTERVAL;
        }
      } else {
        e.y += e.vy*dt;
        e.x += (e.vx + Math.sin(e.wobble)*20) * dt;
      }
    } else if(e.isBerserker){
      const enrage = 1 + (1 - e.hp/e.maxHp) * 1.6;
      e.y += e.vy * enrage * dt;
      e.x += (e.vx * enrage + Math.sin(e.wobble * enrage)*24) * dt;
    } else {
      e.y += e.vy*dt;
      e.x += (e.vx + Math.sin(e.wobble)*20) * dt;
    }

    if(e.isPhaser){
      e.phaseTimer -= dt*1000;
      if(e.phaseTimer <= 0){
        e.phased = !e.phased;
        e.phaseTimer = e.phased ? PHASER_PHASED_DURATION : PHASER_VISIBLE_DURATION;
      }
    }

    if(e.isHomingShooter){
      e.shootTimer -= dt*1000;
      if(e.shootTimer <= 0){
        e.shootTimer = HOMING_SHOOT_INTERVAL;
        const dx = player.x - e.x;
        const dy = player.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const speed = 220;
        enemyBullets.push({
          x: e.x, y: e.y,
          vx: (dx/dist) * speed,
          vy: (dy/dist) * speed,
          r: 7,
          isHoming: true,
          color: HOMING_COLOR
        });
        if(enemyBullets.length > MAX_ENEMY_BULLETS) enemyBullets.shift();
        shockwave(e.x, e.y, HOMING_COLOR);
      }
    }

    if(e.isSpawner){
      e.minionTimer -= dt*1000;
      if(e.minionTimer <= 0){
        e.minionTimer = SPAWNER_MINION_INTERVAL;
        spawnSpawnerMinion(e.x, e.y);
      }
    }

    if(e.isTeleporter){
      e.teleportTimer -= dt*1000;
      if(e.teleportTimer <= 0){
        e.teleportTimer = TELEPORTER_BLINK_INTERVAL;
        e.x = e.r + Math.random()*(W - e.r*2);
        e.y = Math.min(H - e.r - 40, Math.max(e.r + 20, e.y + (Math.random()-0.5)*260));
        shockwave(e.x, e.y, e.color);
      }
    }

    if(e.isTurret){
      e.shootTimer -= dt*1000;
      if(e.shootTimer <= 0){
        e.shootTimer = TURRET_SHOOT_INTERVAL;
        const dx = player.x - e.x;
        const dy = player.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const speed = 260;
        enemyBullets.push({
          x: e.x, y: e.y,
          vx: (dx/dist) * speed,
          vy: (dy/dist) * speed,
          r: 7
        });
        if(enemyBullets.length > MAX_ENEMY_BULLETS) enemyBullets.shift();
        shockwave(e.x, e.y, TURRET_COLOR);
      }
    }

    e.x = Math.max(e.r, Math.min(W-e.r, e.x));

    if(e.y - e.r > H){
      enemies.splice(i,1);
      continue;
    }
    if(circleHit(e.x,e.y,e.r, player.x, player.y, player.r) && !(e.isPhaser && e.phased)){
      enemies.splice(i,1);
      if(invulnerable <= 0){
        explode(player.x, player.y, '#ffffff', 20);
        shockwave(player.x, player.y, '#ffffff');
        loseLife();
        comboCount = 0;
        invulnerable = 1.1;
      }
    }
  }

  for(let i=enemyBullets.length-1;i>=0;i--){
    const eb = enemyBullets[i];
    if(eb.isHoming){
      const dx = player.x - eb.x, dy = player.y - eb.y;
      const dist = Math.hypot(dx, dy) || 1;
      const desiredVx = (dx/dist) * 260;
      const desiredVy = (dy/dist) * 260;
      const steer = Math.min(1, dt*2.2);
      eb.vx += (desiredVx - eb.vx) * steer;
      eb.vy += (desiredVy - eb.vy) * steer;
    }
    eb.x += eb.vx*dt;
    eb.y += eb.vy*dt;
    if(eb.y < -30 || eb.y > H+30 || eb.x < -30 || eb.x > W+30){
      enemyBullets.splice(i,1);
      continue;
    }
    if(circleHit(eb.x, eb.y, eb.r, player.x, player.y, player.r)){
      enemyBullets.splice(i,1);
      if(invulnerable <= 0){
        explode(player.x, player.y, eb.color || TURRET_COLOR, 16);
        shockwave(player.x, player.y, '#ffffff');
        loseLife();
        comboCount = 0;
        invulnerable = 1.1;
      }
    }
  }

  if(invulnerable > 0) invulnerable -= dt;

  for(let i=enemies.length-1;i>=0;i--){
    const e = enemies[i];
    if(e.isPhaser && e.phased) continue;
    for(let j=bullets.length-1;j>=0;j--){
      const b = bullets[j];
      if(!b) continue;
      if(circleHit(e.x,e.y,e.r,b.x,b.y,b.r)){
        bullets.splice(j,1);

        if(e.shield && e.shield > 0){
          e.shield -= 1;
          explode(b.x, b.y, '#ffffff', 6);
          shockwave(e.x, e.y, '#ffffff');
          break;
        }

        e.hp -= 1;
        explode(b.x, b.y, e.color, 6);
        if(e.hp <= 0){
          if(e.isGiant){
            const giantScale = e.maxHp ? (0.8 + (e.maxHp/300)*0.8) : 1; 
            explode(e.x, e.y, e.color, Math.round(110*giantScale));
            explode(e.x, e.y, '#ffffff', Math.round(55*giantScale));
            explode(e.x, e.y, e.color, Math.round(35*giantScale));
            shockwave(e.x, e.y, e.color, 10);
            shockwave(e.x, e.y, '#ffffff', 55);
            shockwave(e.x, e.y, e.color, 100);
            triggerFlash(0.22 * giantScale);
            triggerShake(0.5 * giantScale);
          } else {
            explode(e.x, e.y, e.color, 28);
            shockwave(e.x, e.y, e.color);
          }
          enemies.splice(i,1);
          let gained = e.value || 100;
          if(comboTimer > 0) gained *= 2; 
          score += gained;
          scorePopups.push({ x: e.x, y: e.y, text: '+' + gained, life: 1 });
          if(scorePopups.length > MAX_SCORE_POPUPS) scorePopups.shift();
          comboCount++;
          comboTimer = 1.4;
          if(e.isSplitter){
            spawnShard(e.x, e.y);
            spawnShard(e.x, e.y);
          }
        }
        break;
      }
    }
  }

  for(let i=enemyBullets.length-1;i>=0;i--){
    const eb = enemyBullets[i];
    for(let j=bullets.length-1;j>=0;j--){
      const b = bullets[j];
      if(!b) continue;
      if(circleHit(eb.x, eb.y, eb.r, b.x, b.y, b.r)){
        bullets.splice(j,1);
        enemyBullets.splice(i,1);
        explode(eb.x, eb.y, eb.color || TURRET_COLOR, 10);
        break;
      }
    }
  }

  if(comboTimer > 0){
    comboTimer -= dt;
    if(comboTimer <= 0) comboCount = 0;
  }

  for(let i=particles.length-1;i>=0;i--){
    const p = particles[i];
    p.x += p.vx*dt; p.y += p.vy*dt;
    p.vx *= 0.94; p.vy *= 0.94;
    p.life -= dt*1.6;
    if(p.life <= 0) particles.splice(i,1);
  }

  for(let i=rings.length-1;i>=0;i--){
    const r = rings[i];
    r.radius += dt*280;
    r.life -= dt*2.0;
    if(r.life <= 0) rings.splice(i,1);
  }
}

function drawGame(){
  const playerVisible = invulnerable <= 0 || Math.floor(invulnerable*10)%2===0;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  if(playerVisible){
    ctx.drawImage(getGlow('#f1feff', 96), player.x-48, player.y-48, 96, 96);
  }

  for(const b of bullets){
    if(b.isRadial){
      ctx.drawImage(getGlow(RADIAL_BURST_COLOR, 44), b.x-22, b.y-22, 44, 44);
      continue;
    }
    const grad = ctx.createLinearGradient(b.x, b.y+46, b.x, b.y-8);
    grad.addColorStop(0, 'rgba(110,243,255,0)');
    grad.addColorStop(1, 'rgba(255,255,255,0.95)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y+46);
    ctx.lineTo(b.x, b.y-6);
    ctx.stroke();
    ctx.drawImage(getGlow('#6ef3ff', 40), b.x-20, b.y-20, 40, 40);
  }

  for(const eb of enemyBullets){
    ctx.drawImage(getGlow(eb.color || TURRET_COLOR, 32), eb.x-16, eb.y-16, 32, 32);
  }

  for(const e of enemies){
    const size = e.r*4; 
    ctx.globalAlpha = (e.isPhaser && e.phased) ? 0.3 : 1;
    ctx.drawImage(getGlow(e.color, size), e.x-size/2, e.y-size/2, size, size);
    ctx.globalAlpha = 1;
  }

  for(const r of rings){
    ctx.globalAlpha = Math.max(r.life, 0);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI*2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  for(const p of particles){
    ctx.globalAlpha = Math.max(p.life,0);
    const size = Math.round(p.r*4); 
    ctx.drawImage(getGlow(p.color, size), p.x-size/2, p.y-size/2, size, size);
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  if(playerVisible){
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.r, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
  }

  for(const b of bullets){
    ctx.save();
    ctx.fillStyle = b.isRadial ? RADIAL_BURST_COLOR : '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
  }

  for(const eb of enemyBullets){
    ctx.save();
    ctx.fillStyle = eb.color || TURRET_COLOR;
    ctx.beginPath();
    ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
  }

  for(const e of enemies){
    ctx.save();
    if(e.isPhaser && e.phased) ctx.globalAlpha = 0.25;
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r, 0, Math.PI*2);
    ctx.fill();
    if(e.hp > 1){
      ctx.globalAlpha = (e.isPhaser && e.phased) ? 0.15 : 0.6;
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r-7, 0, Math.PI*2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if(e.isArmored && e.shield > 0){
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 7, 0, Math.PI*2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if(e.isTurret){
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      const dx = player.x - e.x, dy = player.y - e.y;
      const ang = Math.atan2(dy, dx);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + Math.cos(ang)*(e.r+10), e.y + Math.sin(ang)*(e.r+10));
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
}

function drawScorePopups(){
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 34px ${FONT}`;
  for(const s of scorePopups){
    ctx.globalAlpha = Math.max(s.life, 0);
    ctx.fillStyle = '#fff';
    ctx.shadowColor = '#6ef3ff';
    ctx.shadowBlur = 18;
    ctx.fillText(s.text, s.x, s.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawHud(){
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(110,243,255,0.6)';
  ctx.shadowBlur = 8;

  ctx.textAlign = 'left';
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = '#8b86b8';
  ctx.fillText('SCORE', 22, 18);
  ctx.font = `26px ${FONT}`;
  ctx.fillStyle = '#fff';
  ctx.fillText(String(score), 22, 36);

  ctx.textAlign = 'right';
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = '#8b86b8';
  ctx.fillText('LIVES', W-22, 18);
  ctx.restore();

  for(let i=0;i<3;i++){
    const cx = W - 22 - i*26 - 9;
    const cy = 44;
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI*2);
    if(i < lives){
      ctx.save();
      ctx.shadowColor = '#6ef3ff';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#f5f7ff';
      ctx.fill();
      ctx.restore();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  if(comboTimer > 0 && comboCount >= 2){
    ctx.save();
    ctx.globalAlpha = Math.min(1, comboTimer / 0.3);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = '#ff2e88';
    ctx.shadowColor = '#ff2e88';
    ctx.shadowBlur = 10;
    ctx.fillText('COMBO x' + comboCount, 22, 74);
    ctx.restore();
  }

  ctx.save();
  const pauseHover = hitTest(pauseIconRect, mouse.x, mouse.y);
  ctx.strokeStyle = pauseHover ? '#6ef3ff' : 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.shadowColor = '#6ef3ff';
  ctx.shadowBlur = pauseHover ? 14 : 6;
  ctx.strokeRect(pauseIconRect.x, pauseIconRect.y, pauseIconRect.w, pauseIconRect.h);
  ctx.fillStyle = '#fff';
  ctx.fillRect(pauseIconRect.x + 11, pauseIconRect.y + 10, 6, 24);
  ctx.fillRect(pauseIconRect.x + 27, pauseIconRect.y + 10, 6, 24);
  ctx.restore();
}

function drawPauseOverlay(){
  if(pauseExitTransitioning){
    drawPauseExitTransition();
    return;
  }

  ctx.save();
  ctx.fillStyle = 'rgba(4,3,10,0.75)';
  ctx.fillRect(0,0,W,H);
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `34px ${FONT}`;
  ctx.fillStyle = '#fff';
  ctx.shadowColor = '#6ef3ff';
  ctx.shadowBlur = 26;
  ctx.fillText('PAUSED', W/2, H*0.36);
  ctx.restore();

  const t = performance.now() / 1000;
  const pulse = 0.5 + Math.sin(t * 2) * 0.5;

  pauseResumeRect.x = W/2 - pauseResumeRect.w/2;
  pauseResumeRect.y = H*0.48;
  drawNeonButton(pauseResumeRect, 'RESUME', NEON_BLUE, hitTest(pauseResumeRect, mouse.x, mouse.y), pulse);

  pauseExitRect.x = W/2 - pauseExitRect.w/2;
  pauseExitRect.y = pauseResumeRect.y + pauseResumeRect.h + 20;
  drawNeonButton(pauseExitRect, 'EXIT', MENU_RED, hitTest(pauseExitRect, mouse.x, mouse.y), pulse);
}

function drawPauseExitTransition(){
  const elapsed = performance.now() - pauseExitTransitionStart;
  const t = Math.min(elapsed / PAUSE_EXIT_TRANSITION_DURATION, 1);

  const cx = pauseExitRect.x + pauseExitRect.w/2;
  const cy = pauseExitRect.y + pauseExitRect.h/2;
  const maxRadius = Math.hypot(W, H);
  const radius = maxRadius * (t*t*(3 - 2*t));

  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  grad.addColorStop(0, 'rgba(8,6,15,1)');
  grad.addColorStop(0.6, 'rgba(8,6,15,0.95)');
  grad.addColorStop(1, 'rgba(8,6,15,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  if(t >= 1){
    pauseExitTransitioning = false;
    goToMenu();
  }
}


function drawMenuBackdrop(){
  const grad = ctx.createRadialGradient(W/2,H/2,H*0.1, W/2,H/2,H*0.7);
  grad.addColorStop(0, 'rgba(20,10,40,0.55)');
  grad.addColorStop(1, 'rgba(4,3,10,0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(0,0,W,H);
}

function drawButton(rect, label, hovered){
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = NEON_BLUE;
  ctx.shadowColor = 'rgba(30,90,255,0.5)';
  ctx.shadowBlur = hovered ? 24 : 12;
  ctx.fillStyle = hovered ? NEON_BLUE : 'transparent';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

  ctx.shadowBlur = 0;
  ctx.font = `22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = hovered ? '#08060f' : '#fff';
  ctx.fillText(label, rect.x + rect.w/2, rect.y + rect.h/2 + 1);
  ctx.restore();
}

function drawNeonButton(rect, label, color, hovered, pulse){
  pulse = pulse || 0;
  ctx.save();
  const scale = hovered ? 1 + pulse*0.05 : 1;
  const cx = rect.x + rect.w/2;
  const cy = rect.y + rect.h/2;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);

  ctx.lineWidth = 2;
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = hovered ? 28 + pulse*28 : 14 + pulse*8;
  ctx.fillStyle = hovered ? color : 'rgba(255,255,255,0.03)';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.shadowBlur = 0;
  ctx.strokeRect(rect.x+4, rect.y+4, rect.w-8, rect.h-8);

  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowBlur = hovered ? 4 : 10 + pulse*6;
  ctx.shadowColor = hovered ? 'transparent' : color;
  ctx.fillStyle = hovered ? '#08060f' : '#fff';
  ctx.fillText(label, rect.x + rect.w/2, rect.y + rect.h/2 + 1);
  ctx.restore();
}

function drawGameOverScreen(){
  drawMenuBackdrop();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `52px ${FONT}`;
  ctx.fillStyle = '#ff0000';
  ctx.shadowColor = '#970444';
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', W/2, H*0.32);
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `28px ${FONT}`;
  ctx.fillStyle = '#fff';
  ctx.fillText('SCORE: ' + score, W/2, H*0.45);
  ctx.font = `18px ${FONT}`;
  ctx.fillStyle = '#8b86b8';
  ctx.fillText('BEST SCORE: ' + best, W/2, H*0.50);

  restartButtonRect.x = W/2 - restartButtonRect.w/2;
  restartButtonRect.y = H*0.62;
  const hovered = hitTest(restartButtonRect, mouse.x, mouse.y);
  const t = performance.now() / 1000;
  const pulse = 0.5 + Math.sin(t * 2) * 0.5;
  drawNeonButton(restartButtonRect, 'PLAY AGAIN', NEON_BLUE, hovered, pulse);
}

function drawScanlines(){
  ctx.drawImage(scanlinesCanvas, 0, 0);
}

function toCanvasXY(clientX, clientY){
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left) * (W / rect.width),
    y: (clientY - rect.top) * (H / rect.height)
  };
}

function handlePress(x, y){
  if(state === 'menu'){
    handleMenuClick(x, y);
  } else if(state === 'playing'){
    if(paused){
      if(pauseExitTransitioning) return;
      if(hitTest(pauseResumeRect, x, y)) paused = false;
      else if(hitTest(pauseExitRect, x, y)){
        pauseExitTransitioning = true;
        pauseExitTransitionStart = performance.now();
      }
    } else {
      if(hitTest(pauseIconRect, x, y)) paused = true;
    }
  } else if(state === 'over'){
    if(hitTest(restartButtonRect, x, y)) startGame();
  }
}

canvas.addEventListener('mousemove', e => {
  const p = toCanvasXY(e.clientX, e.clientY);
  mouse.x = p.x; mouse.y = p.y;
});
canvas.addEventListener('touchmove', e => {
  if(e.touches[0]){
    const p = toCanvasXY(e.touches[0].clientX, e.touches[0].clientY);
    mouse.x = p.x; mouse.y = p.y;
  }
}, {passive:true});

canvas.addEventListener('mousedown', e => {
  const p = toCanvasXY(e.clientX, e.clientY);
  handlePress(p.x, p.y);
});
canvas.addEventListener('touchstart', e => {
  if(e.touches[0]){
    const p = toCanvasXY(e.touches[0].clientX, e.touches[0].clientY);
    handlePress(p.x, p.y);
  }
}, {passive:true});

window.addEventListener('keydown', e => {
  if(e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
  if(e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
  if(e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = true;
  if(e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = true;
  if(e.code === 'Space'){
    keys.shoot = true;
    e.preventDefault();
    if(state === 'menu') onStartButtonClick();
    else if(state === 'over') startGame();
  }
  if(e.code === 'Escape' || e.code === 'KeyP'){
    if(state === 'playing') paused = !paused;
  }
});
window.addEventListener('keyup', e => {
  if(e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
  if(e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  if(e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
  if(e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
  if(e.code === 'Space') keys.shoot = false;
});

resetGame();
requestAnimationFrame(loop);
window.startGame = startGame;
})();

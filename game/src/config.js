// Parámetros del juego
export const CFG = {
  arena: 19,
  time: 80,
  lives: 2,
  goal: 100,
  hemoPerFood: 10,
  pointsPerFood: 100,
  winBonusPerSecond: 10,
  invulnerable: 0.8,

  speed: 6,
  sprint: 1.5,
  turnSpeed: 12,
  playerHeight: 1.8,
  // Colores del personaje
  playerColors: { Skin: '#c68a5e', Shirt: '#2e8b57', Pants: '#3b5b92', Belt: '#5a3a1e', Hair: '#2b1b12' },
  playerYawOffset: 0,

  rPlayer: 0.5,
  rItem: 0.5,
  rBarrel: 1.0,

  maxObjects: 25,
  itemLifetime: 10,
  levelStep: 10,
  maxLevel: 12,
  spawnStart: 1.6,
  spawnDrop: 0.25,
  spawnMin: 0.5,
  junkStart: 0.35,
  junkStep: 0.08,
  junkMax: 0.8,
  barrelBaseSpeed: 4.2,
  barrelSpeedGain: 0.2,
  barrelBaseCount: 4,
  barrelMaxCount: 12,
  barrelMaxSpeed: 8,
  barrelHoming: 0.5,
  lifetimeLoss: 1.2,
  lifetimeMin: 4,

  camera: { fov: 60, distance: 9, height: 5, lerp: 6 },

  // Modelos
  playerModel: 'assets/models/player.gltf',
  goodFoods: ['meat-raw', 'meat-cooked', 'egg', 'broccoli', 'soy', 'salad', 'beet', 'fish'],
  junkFoods: ['soda-can', 'donut-sprinkles', 'lollypop', 'candy-bar', 'fries'],
  barrelModel: 'barrel',
  foodSize: 0.9,
  barrelSize: 1.6,

  // Animaciones del personaje
  anim: { idle: 'Idle', run: 'Run', hit: 'RecieveHit', win: 'Victory', lose: 'Defeat', pick: 'PickUp' },

  sounds: {
    pickup: 'assets/audio/pickup.wav',
    hurt: 'assets/audio/hurt.wav',
    barrel: 'assets/audio/barrel.wav',
    win: 'assets/audio/win.wav',
    lose: 'assets/audio/lose.wav',
  },
  floorTexture: 'assets/textures/floor.jpg',
};

// Estados del juego
export const State = {
  LOADING: 'CARGANDO',
  MENU: 'MENU',
  PLAYING: 'JUGANDO',
  PAUSED: 'PAUSADO',
  WIN: 'VICTORIA',
  LOSE: 'DERROTA',
};

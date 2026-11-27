// Gobble Run — configuration: canvas, lanes, zones, hazards, pickups and tuning.
// One source of truth for every number the world, renderer and screenshots share.
export const VIEW = { width: 1280, height: 720 };
export const LANES = [428, 518, 608];
export const TURKEY_X = 230;
export const TURKEY_W = 92;
export const TURKEY_H = 74;
export const ESCAPE_DISTANCE = 1200;
export const DINNER_SECONDS = 150;
export const START_LIVES = 3;
export const START_DASH = 2;
export const MAX_DASH = 3;
export const DASH_SECONDS = 0.55;
export const INVULN_SECONDS = 1.6;
export const STEP = 1 / 60;

// Five zones of the escape, dawn to dusk, farmyard to kitchen. Speed and danger rise.
export const ZONES = [
  {
    name: 'Farmyard', from: 0, speed: 1.0,
    skyTop: '#f9c784', skyMid: '#f4845f', skyBot: '#e76f51',
    ground: '#9c6b30', grass: '#6b9e3f', accent: '#d9a441',
    hazards: ['fence', 'haybale', 'puddle'],
    banner: 'THE FARMYARD — run, Gobbles, run!',
  },
  {
    name: 'Cornfield', from: 240, speed: 1.12,
    skyTop: '#f7b267', skyMid: '#ee6c4d', skyBot: '#c96f2e',
    ground: '#8a5a24', grass: '#7a8c2e', accent: '#e9c46a',
    hazards: ['cornstalk', 'scarecrow', 'dog'],
    banner: 'THE CORNFIELD — the dog is loose!',
  },
  {
    name: 'Pumpkin Patch', from: 480, speed: 1.24,
    skyTop: '#e76f51', skyMid: '#d65d3a', skyBot: '#a34a28',
    ground: '#7c4a1e', grass: '#5f7a2c', accent: '#e76f51',
    hazards: ['pumpkin', 'crow', 'wheelbarrow'],
    banner: 'THE PUMPKIN PATCH — watch the sky!',
  },
  {
    name: 'Barn', from: 720, speed: 1.36,
    skyTop: '#c96f4a', skyMid: '#8d4a3a', skyBot: '#5d3a2e',
    ground: '#6b3f1c', grass: '#4f6424', accent: '#c9a227',
    hazards: ['haybale', 'pitchfork', 'dog'],
    banner: 'THE BARN — pitchforks everywhere!',
  },
  {
    name: 'Farmhouse Kitchen', from: 960, speed: 1.5,
    skyTop: '#7a4a5e', skyMid: '#5d3a4a', skyBot: '#3d2b33',
    ground: '#5a3a22', grass: '#3f4a1e', accent: '#e63946',
    hazards: ['oven', 'knife', 'pitchfork'],
    banner: 'THE KITCHEN — the oven is lit!',
  },
];

// Twelve hazards. width/height are the collision box; draw is the renderer's job.
export const HAZARDS = {
  fence: { label: 'Fence', w: 46, h: 64, points: 0 },
  haybale: { label: 'Hay bale', w: 62, h: 56, points: 0 },
  puddle: { label: 'Mud puddle', w: 70, h: 26, points: 0 },
  cornstalk: { label: 'Corn stalk', w: 40, h: 96, points: 0 },
  scarecrow: { label: 'Scarecrow', w: 56, h: 104, points: 0 },
  dog: { label: 'Farm dog', w: 84, h: 52, points: 0 },
  pumpkin: { label: 'Pumpkin', w: 58, h: 50, points: 0 },
  crow: { label: 'Crow', w: 52, h: 40, points: 0 },
  wheelbarrow: { label: 'Wheelbarrow', w: 78, h: 54, points: 0 },
  pitchfork: { label: 'Pitchfork', w: 34, h: 100, points: 0 },
  oven: { label: 'Thanksgiving oven', w: 96, h: 118, points: 0 },
  knife: { label: 'Carving knife', w: 88, h: 34, points: 0 },
};

// Four pickups: corn and grain feed the score, a feather refills the dash, a golden
// drumstick is the rare prize.
export const PICKUPS = {
  corn: { label: 'Corn cob', score: 50, gap: 3, w: 34, h: 34 },
  grain: { label: 'Grain', score: 25, gap: 1, w: 26, h: 26 },
  feather: { label: 'Tail feather', score: 30, gap: 2, w: 30, h: 30 },
  drumstick: { label: 'Golden drumstick', score: 200, gap: 8, w: 40, h: 40 },
};

export function zoneFor(distance) {
  let zone = ZONES[0];
  for (const z of ZONES) if (distance >= z.from) zone = z;
  return zone;
}

export function zoneIndexFor(distance) {
  let index = 0;
  for (let i = 0; i < ZONES.length; i += 1) if (distance >= ZONES[i].from) index = i;
  return index;
}

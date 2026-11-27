// Gobble Run — screenshot scenes. Each scene plays the real rules forward from a fresh
// world for a fixed number of steps, steered by a simple autopilot (look ahead in each
// lane, keep clear of hazards, chase the nearest pickup when that is safe), so the frame
// is what a short game really looks like and the same seed always gives the same frame.
import { LANES, STEP, TURKEY_X, TURKEY_W } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 30;
const OVEN_SECONDS = 46;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
const HORIZON_PLAY = 0.8;
const HORIZON_END = 0.22;
const MARGIN = 14;

/** Seconds until steering for `lane` runs the turkey into a hazard; Infinity when it
 *  never does. Simulates the turkey's real path: it slides toward the target lane at
 *  620 px/s, so a hazard in the lane it crosses on the way counts too. */
function timeToHit(state, lane, horizon) {
  const targetY = LANES[lane];
  let y = state.laneY;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const dy = targetY - y;
    y += Math.max(-620 * SAMPLE, Math.min(620 * SAMPLE, dy));
    for (const e of state.entities) {
      if (e.type !== 'hazard') continue;
      const x = e.x - state.speed * t * (e.kind === 'dog' || e.kind === 'crow' ? 1.15 : 1);
      if (Math.abs(e.y - y) < 57 && x + e.w / 2 > TURKEY_X - TURKEY_W / 2 && x - e.w / 2 < TURKEY_X + TURKEY_W / 2) {
        return t;
      }
    }
  }
  return Infinity;
}

/** The safest lane, preferring the one holding the nearest pickup. Stays put while the
 *  current lane is safe — switching every step leaves the turkey stranded mid-lane. */
function autopilot(world, horizon) {
  const currentSafe = timeToHit(world, world.targetLane, horizon);
  if (currentSafe === Infinity) {
    // Still drift toward the nearest pickup's lane when the road ahead is clear.
    let bestPickup = null;
    for (const e of world.entities) {
      if (e.type === 'pickup' && e.x > TURKEY_X && (bestPickup === null || e.x < bestPickup.x)) bestPickup = e;
    }
    if (bestPickup !== null && timeToHit(world, bestPickup.lane, horizon) === Infinity) {
      return bestPickup.lane;
    }
    return world.targetLane;
  }
  let targetLane = world.targetLane;
  let bestPickup = null;
  for (const e of world.entities) {
    if (e.type === 'pickup' && e.x > TURKEY_X && (bestPickup === null || e.x < bestPickup.x)) bestPickup = e;
  }
  if (bestPickup !== null) targetLane = bestPickup.lane;
  let best = targetLane;
  let bestTime = timeToHit(world, targetLane, horizon);
  for (let lane = 0; lane < LANES.length; lane += 1) {
    const time = timeToHit(world, lane, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = lane;
    }
  }
  return best;
}

function runSteps(world, seconds, horizon, dash) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    const lane = autopilot(world, horizon);
    world.setLane(lane);
    // Dash only when no lane is safe: a dash spent on a dodgeable knife is wasted.
    if (dash && world.dashCharges > 0) {
      let safest = 0;
      for (let l = 0; l < LANES.length; l += 1) safest = Math.max(safest, timeToHit(world, l, 0.4));
      if (safest < 0.3) world.tryDash();
    }
    const events = world.step(STEP);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
}

/**
 * Set `world` to the named scene (start, play, oven or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  let staged;
  if (name === 'play') {
    runSteps(world, PLAY_SECONDS, HORIZON_PLAY, true);
    staged = { screen: SCREEN_PLAY, best: world.score };
  } else if (name === 'oven') {
    // Drive into the kitchen zone, then stage an oven and a knife right on the turkey.
    runSteps(world, OVEN_SECONDS, HORIZON_PLAY, true);
    world.distance = Math.max(world.distance, 985);
    world.zoneIndex = 4;
    world.banner = 'THE KITCHEN — the oven is lit!';
    world.bannerTime = 3;
    // Score grows about 12 points a metre; keep the staged score consistent with it.
    world.score = Math.max(world.score, Math.floor(world.distance * 12));
    world.over = false;
    world.escaped = false;
    // The staged frame shows the turkey alive in the kitchen, so it keeps 2 lives
    // and a dash charge: the near-miss reads as a near-miss, not a death.
    world.lives = Math.max(world.lives, 2);
    world.dashCharges = Math.max(world.dashCharges, 1);
    world.entities.push(
      { type: 'hazard', kind: 'oven', lane: world.lane, x: TURKEY_X + 260, y: LANES[world.lane], w: 96, h: 118, spin: 0 },
      { type: 'hazard', kind: 'knife', lane: (world.lane + 1) % 3, x: TURKEY_X + 420, y: LANES[(world.lane + 1) % 3], w: 88, h: 34, spin: 0.4 },
    );
    world.farmerGap = 28;
    staged = { screen: SCREEN_PLAY, best: world.score };
  } else if (name === 'end') {
    runSteps(world, END_LIMIT_SECONDS, HORIZON_END, false);
    staged = { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
  } else {
    runSteps(world, START_SECONDS, HORIZON_PLAY, false);
    staged = { screen: SCREEN_TITLE, best: 0 };
  }
  // A frozen frame must not keep the red hit-flash or the screen shake of its last step.
  world.flash = 0;
  world.shake = 0;
  world.invulnTime = 0;
  return staged;
}

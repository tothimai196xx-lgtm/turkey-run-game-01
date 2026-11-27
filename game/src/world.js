// Gobble Run — the simulation: lanes, spawning, collisions, the farmer's chase, the
// dinner countdown, zones and scoring. Pure logic, no drawing, no sound.
import {
  LANES, TURKEY_X, TURKEY_W, TURKEY_H, ESCAPE_DISTANCE, DINNER_SECONDS,
  START_LIVES, START_DASH, MAX_DASH, DASH_SECONDS, INVULN_SECONDS,
  ZONES, HAZARDS, PICKUPS, zoneFor, zoneIndexFor,
} from './config.js';
import { mulberry32, pickRandom, shuffleCopy } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_ZONE = 4;
export const EVENT_CAUGHT = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_DASH = 32;
export const EVENT_DRUMSTICK = 64;

const SPAWN_X = 1360;

export class GobbleWorld {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.rng = mulberry32(this.seed);
    this.reset();
  }

  reset() {
    this.rng = mulberry32(this.seed);
    this.distance = 0;
    this.score = 0;
    this.lives = START_LIVES;
    this.dashCharges = START_DASH;
    this.farmerGap = 100;
    this.timeLeft = DINNER_SECONDS;
    this.lane = 1;
    this.laneY = LANES[1];
    this.targetLane = 1;
    this.dashTime = 0;
    this.dashCooldown = 0;
    this.invulnTime = 0;
    this.over = false;
    this.escaped = false;
    this.caughtReason = '';
    this.zoneIndex = 0;
    this.entities = [];
    this.particles = [];
    this.spawnIn = 0.6;
    this.elapsed = 0;
    this.hits = 0;
    this.pickups = 0;
    this.dashes = 0;
    this.bestCombo = 0;
    this.combo = 0;
    this.banner = ZONES[0].banner;
    this.bannerTime = 3;
    this.shake = 0;
    this.flash = 0;
  }

  get zone() {
    return ZONES[this.zoneIndex];
  }

  get speed() {
    const base = 250 + this.distance * 0.11;
    const dash = this.dashTime > 0 ? 1.85 : 1;
    return base * this.zone.speed * dash;
  }

  get farmerX() {
    // The farmer runs behind the turkey; a small gap means he is nearly on top of it.
    return TURKEY_X - 150 - this.farmerGap * 0.9;
  }

  moveLane(delta) {
    this.targetLane = Math.max(0, Math.min(LANES.length - 1, this.targetLane + delta));
  }

  setLane(index) {
    this.targetLane = Math.max(0, Math.min(LANES.length - 1, index));
  }

  tryDash() {
    if (this.over || this.dashCharges <= 0 || this.dashCooldown > 0) return false;
    this.dashCharges -= 1;
    this.dashTime = DASH_SECONDS;
    this.dashCooldown = 0.9;
    this.dashes += 1;
    this.farmerGap = Math.min(100, this.farmerGap + 6);
    return true;
  }

  spawnPattern() {
    const zone = this.zone;
    const lanes = shuffleCopy(this.rng, [0, 1, 2]);
    const hazardCount = this.distance < 120 ? 1 : this.rng() < 0.55 ? 2 : 1;
    const used = new Set();
    for (let i = 0; i < hazardCount; i += 1) {
      const lane = lanes[i];
      used.add(lane);
      const kind = pickRandom(this.rng, zone.hazards);
      const def = HAZARDS[kind];
      this.entities.push({
        type: 'hazard', kind, lane, x: SPAWN_X + i * 90,
        y: LANES[lane], w: def.w, h: def.h, spin: this.rng() * Math.PI * 2,
      });
    }
    // A pickup goes in a lane the hazards left free, so the player always has a reward lane.
    const free = lanes.find((l) => !used.has(l));
    if (free !== undefined && this.rng() < 0.75) {
      const roll = this.rng();
      const kind = roll < 0.06 ? 'drumstick' : roll < 0.28 ? 'feather' : roll < 0.68 ? 'corn' : 'grain';
      const def = PICKUPS[kind];
      this.entities.push({
        type: 'pickup', kind, lane: free, x: SPAWN_X + 40,
        y: LANES[free], w: def.w, h: def.h, bob: this.rng() * Math.PI * 2,
      });
    }
  }

  burstFeathers(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        x, y, vx: (this.rng() - 0.7) * 260, vy: (this.rng() - 0.6) * 260,
        life: 0.7 + this.rng() * 0.4, max: 1.1, size: 4 + this.rng() * 6,
        color: pickRandom(this.rng, ['#8b5a2b', '#a9713a', '#d9a441', '#e76f51']),
      });
    }
  }

  burstSparkle(x, y) {
    for (let i = 0; i < 8; i += 1) {
      this.particles.push({
        x, y, vx: (this.rng() - 0.5) * 160, vy: (this.rng() - 0.5) * 160,
        life: 0.5, max: 0.5, size: 3 + this.rng() * 3,
        color: '#ffd60a',
      });
    }
  }

  hitTurkey(reason) {
    if (this.invulnTime > 0 || this.over) return EVENT_NONE;
    this.lives -= 1;
    this.hits += 1;
    this.combo = 0;
    this.farmerGap = Math.max(0, this.farmerGap - 26);
    this.invulnTime = INVULN_SECONDS;
    this.shake = 0.45;
    this.flash = 0.35;
    this.burstFeathers(TURKEY_X + 20, this.laneY, 14);
    if (this.lives <= 0 || this.farmerGap <= 0) {
      this.over = true;
      this.escaped = false;
      this.caughtReason = this.lives <= 0 ? 'caught' : 'cornered';
      return EVENT_HIT | EVENT_CAUGHT;
    }
    return EVENT_HIT;
  }

  step(dt, autopilot) {
    if (this.over) return EVENT_NONE;
    let events = EVENT_NONE;
    this.elapsed += dt;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.over = true;
      this.escaped = false;
      this.caughtReason = 'dinner';
      return EVENT_CAUGHT;
    }

    const speed = this.speed;
    this.distance += (speed * dt) / 22;
    this.score += Math.floor(speed * dt * 0.55);

    const zi = zoneIndexFor(this.distance);
    if (zi !== this.zoneIndex) {
      this.zoneIndex = zi;
      this.banner = ZONES[zi].banner;
      this.bannerTime = 3;
      events |= EVENT_ZONE;
    }

    // Smooth lane switching.
    const targetY = LANES[this.targetLane];
    const dy = targetY - this.laneY;
    this.laneY += Math.max(-620 * dt, Math.min(620 * dt, dy));
    if (Math.abs(dy) < 2) this.lane = this.targetLane;

    if (this.dashTime > 0) this.dashTime -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.invulnTime > 0) this.invulnTime -= dt;
    if (this.shake > 0) this.shake -= dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.bannerTime > 0) this.bannerTime -= dt;
    // The farmer slowly closes in when the turkey dawdles, and eases off on a good run.
    this.farmerGap = Math.max(0, Math.min(100, this.farmerGap + (this.combo >= 5 ? 1.2 : -0.9) * dt));

    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnPattern();
      this.spawnIn = Math.max(0.52, 0.95 - this.distance * 0.00022) * (0.8 + this.rng() * 0.4);
    }

    const move = speed * dt;
    for (const e of this.entities) {
      e.x -= move * (e.kind === 'dog' || e.kind === 'crow' ? 1.15 : 1);
      if (e.type === 'pickup') e.bob += dt * 4;
      if (e.kind === 'knife') e.spin += dt * 9;
      if (e.kind === 'crow') e.y += Math.sin(this.elapsed * 5 + e.spin) * 22 * dt;
    }
    this.entities = this.entities.filter((e) => e.x > -160);

    // Collisions in the turkey's lane.
    const tx0 = TURKEY_X - TURKEY_W / 2 + 12;
    const tx1 = TURKEY_X + TURKEY_W / 2 - 8;
    for (const e of this.entities) {
      if (!e.active && e.active === false) continue;
      const ey = e.y;
      const overlapY = Math.abs(ey - this.laneY) < (TURKEY_H / 2 + e.h / 2 - 8);
      const overlapX = e.x + e.w / 2 > tx0 && e.x - e.w / 2 < tx1;
      if (!overlapY || !overlapX) continue;
      if (e.type === 'hazard') {
        events |= this.hitTurkey(e.kind);
        e.x = -9999;
        if (this.over) return events;
      } else {
        const def = PICKUPS[e.kind];
        this.score += def.score;
        this.farmerGap = Math.min(100, this.farmerGap + def.gap);
        this.pickups += 1;
        this.combo += 1;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        if (e.kind === 'feather') this.dashCharges = Math.min(MAX_DASH, this.dashCharges + 1);
        this.burstSparkle(e.x, e.y - 20);
        events |= EVENT_PICKUP | (e.kind === 'drumstick' ? EVENT_DRUMSTICK : 0);
        e.x = -9999;
      }
    }
    this.entities = this.entities.filter((e) => e.x > -160);

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    if (this.distance >= ESCAPE_DISTANCE) {
      this.over = true;
      this.escaped = true;
      this.score += 1000 + Math.floor(this.timeLeft) * 10;
      events |= EVENT_ESCAPED;
    }
    return events;
  }
}

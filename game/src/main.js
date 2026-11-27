// Gobble Run — the game loop: screens, input wiring, the dinner countdown, sounds and
// the deterministic screenshot mode (?shot=start|play|oven|end&seed=N).
import { VIEW, LANES, STEP, DINNER_SECONDS } from './config.js';
import { GobbleWorld, EVENT_HIT, EVENT_PICKUP, EVENT_ZONE, EVENT_CAUGHT, EVENT_ESCAPED, EVENT_DASH, EVENT_DRUMSTICK } from './world.js';
import { GobbleInput } from './input.js';
import { GobbleAudio } from './audio.js';
import {
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER,
  drawWorld, drawHud, drawTitleScreen, drawPauseScreen, drawOverScreen,
} from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;

const world = new GobbleWorld(seed);
const audio = new GobbleAudio();
let screen = SCREEN_TITLE;
let best = 0;
let time = 0;
let scroll = 0;
let last = performance.now();
let shotMode = null;

if (shotName) {
  shotMode = stageShot(shotName, world);
  screen = shotMode.screen;
  best = shotMode.best;
  // Freeze the staged frame: the screenshot is a still of a real game state.
  time = 0.6;
}

function announce(text) {
  status.textContent = text;
}

function startRun() {
  world.reset();
  screen = SCREEN_PLAY;
  audio.ensure();
  audio.gobble();
  announce('The run begins. Dodge the hazards and reach the farmhouse gate.');
}

function endRun() {
  screen = SCREEN_OVER;
  best = Math.max(best, world.score);
  if (world.escaped) {
    audio.fanfare();
    announce(`Escaped! Score ${world.score}. Press R to run again.`);
  } else {
    audio.caught();
    announce(`Caught. Score ${world.score}. Press R to run again.`);
  }
}

function handleEvents(events) {
  if (events & EVENT_HIT) {
    audio.hit();
    announce(`Ouch! ${world.lives} ${world.lives === 1 ? 'life' : 'lives'} left. The farmer is closer.`);
  }
  if (events & EVENT_PICKUP) audio.pickup();
  if (events & EVENT_DRUMSTICK) audio.drumstick();
  if (events & EVENT_ZONE) {
    audio.zone();
    announce(`${world.zone.name}. ${world.banner}`);
  }
  if (events & EVENT_DASH) audio.dash();
  if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) endRun();
}

const input = new GobbleInput(canvas, {
  moveLane(delta) {
    if (screen === SCREEN_PLAY) world.moveLane(delta);
  },
  dash() {
    if (screen === SCREEN_PLAY && world.tryDash()) {
      audio.ensure();
      audio.dash();
    }
  },
  brake() {
    // A tap left steadies the turkey: a small farmer-gap bonus for a careful player.
    if (screen === SCREEN_PLAY) world.farmerGap = Math.min(100, world.farmerGap + 1);
  },
  confirm() {
    if (screen === SCREEN_TITLE) startRun();
    else if (screen === SCREEN_OVER) startRun();
    else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
  },
  pause() {
    if (screen === SCREEN_PLAY) screen = SCREEN_PAUSE;
    else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
  },
  mute() {
    audio.ensure();
    const muted = audio.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  },
  restart() {
    if (screen === SCREEN_PLAY || screen === SCREEN_OVER || screen === SCREEN_PAUSE) startRun();
  },
  click(x, y) {
    audio.ensure();
    if (screen === SCREEN_TITLE) {
      // The start button, or anywhere on the title screen, starts the run.
      if (y > 400 && y < 480 && x > VIEW.width / 2 - 160 && x < VIEW.width / 2 + 160) startRun();
      else if (y > 500) startRun();
      return;
    }
    if (screen === SCREEN_OVER) {
      if (y > 400 && y < 460) startRun();
      return;
    }
    if (screen === SCREEN_PAUSE) {
      screen = SCREEN_PLAY;
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const lane = GobbleInput.laneAt(y);
    if (lane >= 0) world.setLane(lane);
    // A click on the turkey itself is a dash.
    if (Math.abs(x - 230) < 70 && Math.abs(y - world.laneY) < 60 && world.tryDash()) audio.dash();
  },
});

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  if (!shotMode && screen === SCREEN_PLAY) {
    scroll += world.speed * dt;
    const events = world.step(Math.min(dt, STEP * 3));
    handleEvents(events);
  } else if (!shotMode && screen === SCREEN_TITLE) {
    scroll += 60 * dt;
    world.step(STEP);
    if (world.over) world.reset();
  }
  drawWorld(ctx, world, time, scroll, screen);
  if (screen === SCREEN_PLAY) drawHud(ctx, world, audio.muted);
  else if (screen === SCREEN_TITLE) drawTitleScreen(ctx, world, time, best);
  else if (screen === SCREEN_PAUSE) {
    drawHud(ctx, world, audio.muted);
    drawPauseScreen(ctx);
  } else if (screen === SCREEN_OVER) drawOverScreen(ctx, world);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Gobble Run — keyboard and mouse input. Arrow keys / WASD switch lanes, Space dashes,
// P pauses, M mutes, R restarts, Enter starts. Clicking a lane steers the turkey there;
// clicking the dash button (or the turkey) dashes. All handlers are bound once.
import { LANES } from './config.js';

export class GobbleInput {
  constructor(canvas, hooks) {
    this.hooks = hooks;
    this.keys = new Set();
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onPointerDown = this.onPointerDown.bind(this);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('pointerdown', this.onPointerDown);
  }

  onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    this.keys.add(event.key);
    const h = this.hooks;
    if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') h.moveLane(-1);
    if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') h.moveLane(1);
    if (event.key === ' ' || event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') h.dash();
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') h.brake();
    if (event.key === 'Enter') h.confirm();
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') h.pause();
    if (event.key === 'm' || event.key === 'M') h.mute();
    if (event.key === 'r' || event.key === 'R') h.restart();
  }

  onKeyUp(event) {
    this.keys.delete(event.key);
  }

  onPointerDown(event) {
    const rect = event.target.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (event.target.width / rect.width);
    const y = (event.clientY - rect.top) * (event.target.height / rect.height);
    this.hooks.click(x, y);
  }

  // Which lane a canvas y coordinate falls in, or -1 when above the lanes.
  static laneAt(y) {
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < LANES.length; i += 1) {
      const d = Math.abs(y - LANES[i]);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return bestDist < 90 ? best : -1;
  }
}

// Gobble Run — every pixel the game draws: autumn farm scenery, the turkey, the farmer,
// the dog, all twelve hazards, the four pickups, the HUD and every screen.
import { VIEW, LANES, TURKEY_X, TURKEY_W, TURKEY_H, ESCAPE_DISTANCE, DINNER_SECONDS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function skyGradient(ctx, zone, progress) {
  const g = ctx.createLinearGradient(0, 0, 0, 420);
  g.addColorStop(0, zone.skyTop);
  g.addColorStop(0.55, zone.skyMid);
  g.addColorStop(1, zone.skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, 430);
  // The sun sinks as dinner approaches: dawn gold to dusk ember.
  const sunX = 1050 - progress * 500;
  const sunY = 90 + progress * 150;
  const sg = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 90);
  sg.addColorStop(0, 'rgba(255,236,170,0.95)');
  sg.addColorStop(0.4, 'rgba(255,200,90,0.55)');
  sg.addColorStop(1, 'rgba(255,200,90,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(sunX - 100, sunY - 100, 200, 200);
  ctx.fillStyle = '#fff3c4';
  ellipse(ctx, sunX, sunY, 34, 34);
}

function drawHills(ctx, zone, scroll) {
  ctx.fillStyle = zone.grass;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.moveTo(0, 400);
  for (let x = 0; x <= VIEW.width; x += 40) {
    const y = 372 + Math.sin((x + scroll * 0.3) / 260) * 26;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.width, 430);
  ctx.lineTo(0, 430);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawFarmSilhouettes(ctx, zone, scroll, zoneIndex) {
  // A barn in the farmyard, corn rows in the cornfield, pumpkins in the patch,
  // a barn again at the barn, the farmhouse in the kitchen zone.
  const bx = 900 - ((scroll * 0.12) % 1400);
  ctx.save();
  ctx.globalAlpha = 0.9;
  if (zoneIndex === 4) {
    ctx.fillStyle = '#4a2c33';
    ctx.fillRect(bx, 250, 190, 150);
    ctx.beginPath();
    ctx.moveTo(bx - 12, 252);
    ctx.lineTo(bx + 95, 190);
    ctx.lineTo(bx + 202, 252);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd60a';
    ctx.fillRect(bx + 30, 290, 34, 34);
    ctx.fillRect(bx + 126, 290, 34, 34);
    ctx.fillStyle = '#3d2b33';
    ctx.fillRect(bx + 78, 330, 36, 70);
  } else if (zoneIndex === 1) {
    ctx.fillStyle = '#5d7a1e';
    for (let i = 0; i < 9; i += 1) {
      const cx = bx + i * 26;
      ctx.beginPath();
      ctx.moveTo(cx, 400);
      ctx.lineTo(cx + 8, 300 + (i % 3) * 12);
      ctx.lineTo(cx + 16, 400);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#7a2e1d';
    ctx.fillRect(bx, 280, 170, 120);
    ctx.beginPath();
    ctx.moveTo(bx - 10, 282);
    ctx.lineTo(bx + 85, 220);
    ctx.lineTo(bx + 180, 282);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.moveTo(bx + 85, 300);
    ctx.lineTo(bx + 115, 330);
    ctx.lineTo(bx + 85, 360);
    ctx.lineTo(bx + 55, 330);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d1f14';
    ctx.fillRect(bx + 70, 340, 30, 60);
  }
  ctx.restore();
}

function drawGround(ctx, zone, scroll) {
  ctx.fillStyle = zone.ground;
  ctx.fillRect(0, 400, VIEW.width, 320);
  ctx.fillStyle = zone.grass;
  ctx.fillRect(0, 400, VIEW.width, 14);
  // Fence posts scrolling past.
  ctx.fillStyle = '#6b4423';
  const offset = scroll % 120;
  for (let x = -offset; x < VIEW.width; x += 120) {
    ctx.fillRect(x, 372, 8, 34);
  }
  ctx.fillRect(0, 380, VIEW.width, 5);
  // Lane guides.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 18]);
  for (const y of LANES) {
    ctx.beginPath();
    ctx.moveTo(0, y + 52);
    ctx.lineTo(VIEW.width, y + 52);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

export function drawTurkey(ctx, x, y, t, dashing, invuln, laneChange) {
  ctx.save();
  if (invuln && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  const bob = Math.sin(t * 10) * 4;
  const flap = Math.sin(t * 14) * 0.5;
  ctx.translate(x, y + bob);
  if (dashing) ctx.scale(1.12, 0.92);
  // Tail fan.
  ctx.fillStyle = '#a9713a';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.42);
    ctx.beginPath();
    ctx.ellipse(0, -38, 11, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#7a4a22';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.42);
    ctx.beginPath();
    ctx.ellipse(0, -52, 5, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#8b5a2b';
  ellipse(ctx, 0, 0, 42, 32);
  ctx.fillStyle = '#a9713a';
  ellipse(ctx, -6, 6, 30, 22);
  // Wing.
  ctx.save();
  ctx.translate(-8, -2);
  ctx.rotate(-0.3 + flap * 0.3);
  ctx.fillStyle = '#6b4423';
  ellipse(ctx, 0, 0, 26, 14);
  ctx.restore();
  // Neck and head.
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(30, -42, 12, 34);
  ctx.fillStyle = '#d9a441';
  ellipse(ctx, 40, -48, 16, 14);
  // Beak, wattle, eye.
  ctx.fillStyle = '#e9a319';
  ctx.beginPath();
  ctx.moveTo(52, -50);
  ctx.lineTo(66, -45);
  ctx.lineTo(52, -41);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d90429';
  ellipse(ctx, 48, -36, 5, 9);
  ctx.fillStyle = '#1b1b1b';
  ellipse(ctx, 44, -52, 3.4, 3.4);
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, 45, -53, 1.2, 1.2);
  // Legs, mid-stride.
  ctx.strokeStyle = '#e9a319';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const stride = Math.sin(t * 14) * 12;
  ctx.beginPath();
  ctx.moveTo(-12, 28);
  ctx.lineTo(-12 + stride, 44);
  ctx.moveTo(12, 28);
  ctx.lineTo(12 - stride, 44);
  ctx.stroke();
  ctx.restore();
}

export function drawFarmer(ctx, x, y, t, gap) {
  ctx.save();
  ctx.translate(x, y);
  const run = Math.sin(t * 11) * 6;
  // Overalls, shirt, hat, pitchfork — the farmer is always gaining when the gap is low.
  ctx.fillStyle = '#2b4c7e';
  ctx.fillRect(-16, -58, 32, 58);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-20, -58, 40, 20);
  ctx.fillStyle = '#e8c39e';
  ellipse(ctx, 0, -72, 15, 15);
  ctx.fillStyle = '#f4d35e';
  ctx.fillRect(-24, -88, 48, 8);
  ctx.fillRect(-12, -102, 24, 16);
  ctx.fillStyle = '#1b1b1b';
  ellipse(ctx, -5, -74, 2.4, 2.4);
  ellipse(ctx, 6, -74, 2.4, 2.4);
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-14, -10 + run);
  ctx.lineTo(-14, 6);
  ctx.moveTo(14, -10 - run);
  ctx.lineTo(14, 6);
  ctx.stroke();
  // Pitchfork in hand.
  ctx.strokeStyle = '#8d99ae';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(24, -60);
  ctx.lineTo(24, 10);
  ctx.moveTo(16, -60);
  ctx.lineTo(16, -76);
  ctx.moveTo(24, -60);
  ctx.lineTo(24, -76);
  ctx.moveTo(32, -60);
  ctx.lineTo(32, -76);
  ctx.stroke();
  ctx.restore();
  // Shout when he is close.
  if (gap < 35) {
    ctx.save();
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#7a2e1d';
    ctx.lineWidth = 4;
    ctx.strokeText('COME BACK HERE!', x - 20, y - 118);
    ctx.fillText('COME BACK HERE!', x - 20, y - 118);
    ctx.restore();
  }
}

export function drawDog(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  const run = Math.sin(t * 16) * 5;
  ctx.fillStyle = '#6b4423';
  ellipse(ctx, 0, 0, 40, 20);
  ellipse(ctx, 38, -14, 16, 13);
  ctx.fillStyle = '#4a2e14';
  ctx.beginPath();
  ctx.moveTo(48, -24);
  ctx.lineTo(58, -34);
  ctx.lineTo(54, -18);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(40, -24);
  ctx.lineTo(48, -36);
  ctx.lineTo(46, -18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1b1b1b';
  ellipse(ctx, 44, -16, 2.6, 2.6);
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-24, 14);
  ctx.lineTo(-24 + run, 30);
  ctx.moveTo(24, 14);
  ctx.lineTo(24 - run, 30);
  ctx.stroke();
  ctx.restore();
}

export function drawHazard(ctx, kind, x, y, t, spin) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'fence') {
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(-23, -32, 8, 64);
    ctx.fillRect(15, -32, 8, 64);
    ctx.fillRect(-26, -24, 52, 7);
    ctx.fillRect(-26, -2, 52, 7);
  } else if (kind === 'haybale') {
    ctx.fillStyle = '#d9a441';
    ellipse(ctx, 0, 0, 32, 26);
    ctx.strokeStyle = '#a97b1f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 17, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'puddle') {
    ctx.fillStyle = '#5d4030';
    ellipse(ctx, 0, 8, 36, 12);
    ctx.fillStyle = '#7a5a40';
    ellipse(ctx, -8, 6, 18, 6);
  } else if (kind === 'cornstalk') {
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 30);
    ctx.lineTo(0, -46);
    ctx.stroke();
    ctx.fillStyle = '#e9c46a';
    ellipse(ctx, 8, -20, 10, 22);
    ctx.fillStyle = '#43a047';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.quadraticCurveTo(-26, -22, -30, -44);
    ctx.quadraticCurveTo(-8, -34, 0, -22);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'scarecrow') {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-22, -20);
    ctx.lineTo(22, -20);
    ctx.moveTo(0, -52);
    ctx.lineTo(0, 34);
    ctx.stroke();
    ctx.fillStyle = '#e76f51';
    ctx.fillRect(-20, -52, 40, 32);
    ctx.fillStyle = '#f4d35e';
    ctx.fillRect(-26, -56, 52, 7);
    ctx.fillStyle = '#f4d35e';
    ellipse(ctx, 0, -40, 13, 12);
    ctx.fillStyle = '#1b1b1b';
    ellipse(ctx, -5, -42, 2.2, 2.2);
    ellipse(ctx, 5, -42, 2.2, 2.2);
  } else if (kind === 'dog') {
    drawDog(ctx, 0, 0, t);
  } else if (kind === 'pumpkin') {
    ctx.fillStyle = '#e76f51';
    ellipse(ctx, 0, 0, 30, 24);
    ctx.fillStyle = '#d65d3a';
    ellipse(ctx, -12, 0, 10, 22);
    ellipse(ctx, 12, 0, 10, 22);
    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(-3, -30, 6, 10);
  } else if (kind === 'crow') {
    ctx.fillStyle = '#1b1b1b';
    ellipse(ctx, 0, 0, 26, 14);
    ellipse(ctx, 24, -8, 11, 9);
    ctx.beginPath();
    ctx.moveTo(34, -10);
    ctx.lineTo(46, -6);
    ctx.lineTo(34, -4);
    ctx.closePath();
    ctx.fillStyle = '#e9a319';
    ctx.fill();
    ctx.save();
    ctx.translate(-6, -6);
    ctx.rotate(Math.sin(t * 9) * 0.5 - 0.4);
    ctx.fillStyle = '#262626';
    ellipse(ctx, -12, 0, 22, 7);
    ctx.restore();
  } else if (kind === 'wheelbarrow') {
    ctx.fillStyle = '#8d99ae';
    ctx.beginPath();
    ctx.moveTo(-38, -10);
    ctx.lineTo(30, -10);
    ctx.lineTo(20, 18);
    ctx.lineTo(-28, 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(30, -6);
    ctx.lineTo(44, -18);
    ctx.stroke();
    ctx.fillStyle = '#1b1b1b';
    ellipse(ctx, -16, 24, 10, 10);
  } else if (kind === 'pitchfork') {
    ctx.strokeStyle = '#8d99ae';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.lineTo(0, -30);
    ctx.moveTo(-12, -30);
    ctx.lineTo(-12, -48);
    ctx.moveTo(0, -30);
    ctx.lineTo(0, -50);
    ctx.moveTo(12, -30);
    ctx.lineTo(12, -48);
    ctx.stroke();
    ctx.strokeStyle = '#6b4423';
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.lineTo(0, 50);
    ctx.stroke();
  } else if (kind === 'oven') {
    ctx.fillStyle = '#3d3d3d';
    roundRect(ctx, -48, -58, 96, 116, 8);
    ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.fillRect(-38, -48, 76, 18);
    ctx.fillStyle = '#ffb703';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('OVEN 450°F', 0, -35);
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(-34, -22, 68, 56);
    const flame = 8 + Math.sin(t * 12) * 5;
    ctx.fillStyle = '#ff8500';
    ctx.beginPath();
    ctx.moveTo(-28, 30);
    ctx.quadraticCurveTo(-18, -flame, -8, 30);
    ctx.quadraticCurveTo(2, -flame - 6, 12, 30);
    ctx.quadraticCurveTo(22, -flame, 28, 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd60a';
    ctx.beginPath();
    ctx.moveTo(-16, 30);
    ctx.quadraticCurveTo(-8, 6, 0, 30);
    ctx.quadraticCurveTo(8, 6, 16, 30);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'knife') {
    ctx.save();
    ctx.rotate(Math.sin(spin) * 0.25);
    ctx.fillStyle = '#c0c0c0';
    ctx.beginPath();
    ctx.moveTo(-44, -8);
    ctx.lineTo(18, -14);
    ctx.lineTo(44, 0);
    ctx.lineTo(18, 12);
    ctx.lineTo(-44, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(-44, -8, 22, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-40, -5, 14, 3);
    ctx.restore();
  }
  ctx.restore();
}

export function drawPickup(ctx, kind, x, y, t, bob) {
  ctx.save();
  ctx.translate(x, y + Math.sin(bob) * 5);
  if (kind === 'corn') {
    ctx.fillStyle = '#e9c46a';
    ellipse(ctx, 0, 0, 15, 10);
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.quadraticCurveTo(-26, -12, -22, 4);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'grain') {
    ctx.fillStyle = '#d9a441';
    for (let i = -1; i <= 1; i += 1) ellipse(ctx, i * 8, 0, 4, 7);
  } else if (kind === 'feather') {
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 15, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 14);
    ctx.stroke();
  } else if (kind === 'drumstick') {
    ctx.strokeStyle = '#ffd60a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffb703';
    ellipse(ctx, 0, 0, 14, 12);
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.moveTo(12, 6);
    ctx.lineTo(22, 14);
    ctx.moveTo(12, 6);
    ctx.lineTo(20, 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawBar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    roundRect(ctx, x + 2, y + 2, Math.max(6, (w - 4) * frac), h - 4, (h - 4) / 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.lineWidth = 3;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.strokeText(label, x + 8, y + h / 2 + 5);
  ctx.fillText(label, x + 8, y + h / 2 + 5);
}

function drawHeart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 16, s / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -10, 0, -5);
  ctx.bezierCurveTo(6, -10, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff6b81' : 'rgba(255,255,255,0.25)';
  ctx.fill();
  ctx.strokeStyle = '#ff6b81';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawFeatherIcon(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.5);
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.35, s * 0.7, 0, 0, Math.PI * 2);
  ctx.fillStyle = filled ? '#f4f1de' : 'rgba(255,255,255,0.25)';
  ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, world, muted) {
  const zone = world.zone;
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(20,12,8,0.72)';
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`SCORE ${world.score.toLocaleString()}`, 18, 28);
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`${Math.floor(world.distance)} m / ${ESCAPE_DISTANCE} m  •  ${zone.name}`, 18, 52);
  // Lives as drawn hearts (glyph hearts render hollow in headless fonts).
  for (let i = 0; i < 3; i += 1) drawHeart(ctx, 486 + i * 28, 22, 20, i < world.lives);
  ctx.fillStyle = '#fff';
  ctx.font = '15px Georgia, serif';
  for (let i = 0; i < 3; i += 1) drawFeatherIcon(ctx, 486 + i * 24, 48, 16, i < world.dashCharges);
  ctx.fillText('Dash (SPACE)', 560, 52);
  // Dinner countdown.
  const t = Math.max(0, Math.ceil(world.timeLeft));
  ctx.fillStyle = t <= 20 ? '#ff5964' : '#ffd60a';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`DINNER IN ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, VIEW.width - 18, 28);
  ctx.fillStyle = '#fff';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(muted ? 'M: sound OFF' : 'M: sound ON  •  P: pause', VIEW.width - 18, 52);
  ctx.textAlign = 'left';
  // Farmer gap meter.
  drawBar(ctx, 18, 76, 300, 20, world.farmerGap / 100, world.farmerGap < 30 ? '#e63946' : '#43aa5b', `FARMER GAP ${Math.round(world.farmerGap)}%`);
  // Distance progress.
  drawBar(ctx, VIEW.width - 318, 76, 300, 20, world.distance / ESCAPE_DISTANCE, '#f4a261', 'ESCAPE PROGRESS');
  // Zone banner.
  if (world.bannerTime > 0) {
    ctx.globalAlpha = Math.min(1, world.bannerTime);
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 6;
    ctx.strokeText(world.banner, VIEW.width / 2, 150);
    ctx.fillText(world.banner, VIEW.width / 2, 150);
    ctx.globalAlpha = 1;
  }
  // Spotted flash.
  if (world.flash > 0) {
    ctx.globalAlpha = world.flash * 1.4;
    ctx.fillStyle = '#e63946';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function drawTitleScreen(ctx, world, t, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(30,16,8,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 74px Georgia, serif';
  ctx.strokeStyle = 'rgba(60,20,0,0.8)';
  ctx.lineWidth = 8;
  ctx.strokeText('GOBBLE RUN', VIEW.width / 2, 170);
  ctx.fillText('GOBBLE RUN', VIEW.width / 2, 170);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('The Great Thanksgiving Escape', VIEW.width / 2, 215);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#ffe8a3';
  ctx.fillText('You are Gobbles the turkey. The farmer is behind you, the oven is lit,', VIEW.width / 2, 258);
  ctx.fillText('and dinner is in 2 minutes 30 seconds. Run 1,200 metres to freedom.', VIEW.width / 2, 286);
  ctx.fillStyle = '#fff';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('↑ / ↓ or W / S — switch lane    •    SPACE — feather dash    •    CLICK a lane to steer', VIEW.width / 2, 330);
  ctx.fillText('Dodge 12 hazards across 5 farm zones — fences, dogs, crows, pitchforks, the oven, the carving knife.', VIEW.width / 2, 358);
  ctx.fillText('Grab corn, grain and golden drumsticks. 3 lives. Keep the farmer behind you.', VIEW.width / 2, 386);
  // The start button uses a drawn triangle: the ▶ glyph is missing in headless fonts.
  const pulse = 1 + Math.sin(t * 4) * 0.04;
  ctx.save();
  ctx.translate(VIEW.width / 2, 450);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e63946';
  roundRect(ctx, -150, -30, 300, 60, 30);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(-128, -11);
  ctx.lineTo(-108, 0);
  ctx.lineTo(-128, 11);
  ctx.closePath();
  ctx.fill();
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('START THE RUN', 8, 9);
  ctx.restore();
  if (best > 0) {
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(`Best score so far: ${best.toLocaleString()}`, VIEW.width / 2, 530);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Keyboard + mouse  •  No downloads, no network  •  Sound: M to mute', VIEW.width / 2, 690);
  ctx.restore();
}

export function drawPauseScreen(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,8,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 330);
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Press P or click to keep running — the farmer waits for no turkey.', VIEW.width / 2, 380);
  ctx.restore();
}

export function drawOverScreen(ctx, world) {
  ctx.save();
  ctx.fillStyle = world.escaped ? 'rgba(20,60,20,0.55)' : 'rgba(60,10,10,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  const title = world.escaped ? 'ESCAPED!' : world.caughtReason === 'dinner' ? 'DINNER IS SERVED…' : world.caughtReason === 'cornered' ? 'CORNERED!' : 'CAUGHT!';
  ctx.fillStyle = world.escaped ? '#7CFC9A' : '#ff5964';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 8;
  ctx.strokeText(title, VIEW.width / 2, 210);
  ctx.fillText(title, VIEW.width / 2, 210);
  ctx.fillStyle = '#fff';
  ctx.font = '24px Georgia, serif';
  ctx.fillText(
    world.escaped
      ? 'Gobbles made it past the farmhouse gate — no Thanksgiving dinner this year!'
      : world.caughtReason === 'dinner'
        ? 'The dinner bell rang before Gobbles reached the gate.'
        : 'The farmer finally got his hands on Gobbles.',
    VIEW.width / 2, 262,
  );
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillStyle = '#ffd60a';
  ctx.fillText(
    `Score ${world.score.toLocaleString()}  •  Distance ${Math.floor(world.distance)} m  •  Corn ${world.pickups}  •  Best combo x${world.bestCombo}  •  Dashes ${world.dashes}`,
    VIEW.width / 2, 320,
  );
  ctx.fillStyle = '#fff';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Press R or click RESTART to run again — the oven is still warm.', VIEW.width / 2, 370);
  ctx.fillStyle = '#e63946';
  roundRect(ctx, VIEW.width / 2 - 130, 400, 260, 56, 28);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('RESTART', VIEW.width / 2, 436);
  ctx.restore();
}

export function drawWorld(ctx, world, t, scroll, screen) {
  const zone = world.zone;
  const progress = Math.min(1, world.distance / ESCAPE_DISTANCE);
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake * 22, (Math.random() - 0.5) * world.shake * 16);
  }
  skyGradient(ctx, zone, progress);
  drawHills(ctx, zone, scroll);
  drawFarmSilhouettes(ctx, zone, scroll, world.zoneIndex);
  drawGround(ctx, zone, scroll);
  // Entities behind the turkey first, then the turkey, then the farmer.
  for (const e of world.entities) {
    if (e.type === 'hazard') drawHazard(ctx, e.kind, e.x, e.y, t, e.spin || 0);
    else drawPickup(ctx, e.kind, e.x, e.y, t, e.bob || 0);
  }
  drawParticles(ctx, world.particles);
  const dashing = world.dashTime > 0;
  drawTurkey(ctx, TURKEY_X, world.laneY, t, dashing, world.invulnTime > 0, false);
  if (screen !== SCREEN_TITLE) {
    drawFarmer(ctx, world.farmerX, world.laneY + 6, t, world.farmerGap);
    if (world.farmerGap < 55) drawDog(ctx, world.farmerX + 70, world.laneY + 18, t);
  }
  ctx.restore();
}

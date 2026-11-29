// Fighter artwork: flat-shaded figures posed from the simulation state — a jab is a
// straight arm at full stretch, a roundhouse a horizontal leg, a sweep a low leg
// from a crouch. RUKA's scarf streams behind him; BORO wears his flat cap. A fighter
// who just took a hit flashes white; a knocked-out fighter lies flat with circling
// stars; the winner raises both arms.

import { MOVES } from './moves.js';
import { FLOOR_Y } from './fighters.js';

function limb(ctx, x1, y1, x2, y2, x3, y3, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.stroke();
}

function attackExtension(fighter) {
  if (fighter.state !== 'attack' || !fighter.move) return 0;
  const move = MOVES[fighter.move];
  const t = fighter.moveT;
  if (t < move.startup) return t / move.startup;
  if (t < move.startup + move.active) return 1;
  return Math.max(0, 1 - (t - move.startup - move.active) / move.recovery);
}

function drawLying(ctx, kind, t) {
  // Knocked flat: body along the ground, boots up, stars circling the head.
  ctx.fillStyle = kind.pants;
  ctx.fillRect(-58, -16, 52, 15);
  ctx.fillStyle = kind.coat;
  ctx.fillRect(-8, -18, 46, 17);
  ctx.fillStyle = kind.skin;
  ctx.beginPath();
  ctx.arc(48, -12, 12, 0, Math.PI * 2);
  ctx.fill();
  if (kind.cap) { ctx.fillStyle = kind.cap; ctx.fillRect(34, -24, 26, 7); }
  limb(ctx, -52, -8, -70, -26, -62, -40, kind.pants, 10); // one leg kicked up
  limb(ctx, 30, -4, 48, -18, 60, -14, kind.coat, 9); // arm flung out
  ctx.fillStyle = '#ffe9a3';
  for (let i = 0; i < 3; i++) {
    const a = t / 22 + (i * Math.PI * 2) / 3;
    const sx = 48 + Math.cos(a) * 20;
    const sy = -34 + Math.sin(a) * 6;
    ctx.beginPath();
    ctx.arc(sx, sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawFighter(ctx, fighter, t) {
  const kind = fighter.kind;
  // Ground shadow, shrinking as the fighter leaves the floor.
  const airH = Math.max(0, FLOOR_Y - fighter.y);
  ctx.fillStyle = 'rgba(10, 4, 10, 0.4)';
  ctx.beginPath();
  ctx.ellipse(fighter.x, FLOOR_Y + 10, Math.max(16, 40 - airH * 0.12), 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.scale(fighter.facing, 1);

  if (fighter.state === 'ko') { drawLying(ctx, kind, t); ctx.restore(); return; }

  const H = kind.height;
  const crouchDrop = fighter.crouching ? 30 : 0;
  const bob = fighter.state === 'idle' ? Math.sin(t / 16 + fighter.x) * 2 : 0;
  const hipY = -H * 0.52 + crouchDrop + bob;
  const chestY = -H * 0.78 + crouchDrop + bob;
  const headY = -H * 0.93 + crouchDrop + bob;
  const lean = fighter.state === 'hitstun' ? -14 : fighter.state === 'attack' && fighter.move === 'roundhouse' ? -8 : 0;

  // Far limbs, a shade darker.
  const dark = 'rgba(0,0,0,0.28)';
  limb(ctx, 0, hipY, -12, (hipY + 0) / 2 + 12, -14, 0, kind.pants, 12);
  ctx.fillStyle = dark;
  ctx.fillRect(-2, chestY, 4, hipY - chestY);

  // Near leg: planted, or extended for kicks and the sweep.
  const ext = attackExtension(fighter);
  if (fighter.state === 'attack' && fighter.move === 'roundhouse') {
    const kx = 30 + 62 * ext, ky = hipY + 4 - 26 * ext;
    limb(ctx, 0, hipY, kx * 0.55, ky + 12, kx, ky, kind.pants, 12);
  } else if (fighter.state === 'attack' && fighter.move === 'sweep') {
    limb(ctx, 0, hipY, 34 + 44 * ext, -8, 52 + 52 * ext, -3, kind.pants, 12);
  } else if (fighter.airborne) {
    limb(ctx, 0, hipY, 14, hipY + 26, 6, hipY + 44, kind.pants, 12);
  } else {
    limb(ctx, 0, hipY, 12, (hipY) / 2 + 14, 16, 0, kind.pants, 12);
  }

  // Torso, leaning with the pose.
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate((lean * Math.PI) / 180);
  ctx.fillStyle = kind.coat;
  ctx.fillRect(-13, chestY - hipY, 27, hipY - chestY + 6);
  ctx.fillStyle = kind.accent;
  ctx.fillRect(-13, chestY - hipY, 27, 7); // chest band
  // Head.
  ctx.fillStyle = kind.skin;
  ctx.beginPath();
  ctx.arc(2, headY - hipY, 12.5, 0, Math.PI * 2);
  ctx.fill();
  if (kind.cap) {
    ctx.fillStyle = kind.cap;
    ctx.fillRect(-11, headY - hipY - 13, 27, 7);
    ctx.fillRect(6, headY - hipY - 8, 14, 4); // brim
  }
  if (kind.scarf) {
    ctx.strokeStyle = kind.scarf;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, chestY - hipY + 8);
    const wave = Math.sin(t / 7 + fighter.x * 0.05) * 6;
    ctx.quadraticCurveTo(-26, chestY - hipY + 2 + wave, -42 - ext * 6, chestY - hipY + 10 + wave * 1.4);
    ctx.stroke();
    ctx.fillStyle = kind.scarf;
    ctx.fillRect(-12, chestY - hipY + 3, 22, 8); // wrapped at the neck
  }
  // Arms by state.
  const shoulderY = chestY - hipY + 10;
  if (fighter.state === 'win') {
    limb(ctx, 0, shoulderY, 14, shoulderY - 22, 22, shoulderY - 40, kind.coat, 10);
    limb(ctx, 0, shoulderY, -12, shoulderY - 20, -18, shoulderY - 38, kind.coat, 10);
  } else if (fighter.state === 'attack' && fighter.move === 'jab') {
    limb(ctx, 0, shoulderY, 26 + 30 * ext, shoulderY + 2, 44 + 58 * ext, shoulderY, kind.coat, 10); // the jab
    limb(ctx, 0, shoulderY, 12, shoulderY + 14, 4, shoulderY + 6, kind.coat, 10); // rear guard
    ctx.fillStyle = kind.skin;
    ctx.beginPath(); ctx.arc(46 + 58 * ext, shoulderY, 6, 0, Math.PI * 2); ctx.fill(); // fist
  } else if (fighter.state === 'attack') {
    limb(ctx, 0, shoulderY, -14, shoulderY + 8, -8, shoulderY + 22, kind.coat, 10); // arms swing for balance
    limb(ctx, 0, shoulderY, 12, shoulderY + 12, 20, shoulderY + 2, kind.coat, 10);
  } else if (fighter.blocking || fighter.state === 'blockstun') {
    limb(ctx, 0, shoulderY, 16, shoulderY + 4, 15, shoulderY + 24, kind.coat, 10); // forearms crossed
    limb(ctx, 0, shoulderY + 4, 17, shoulderY + 22, 16, shoulderY + 2, kind.coat, 10);
    if (fighter.state === 'blockstun') {
      ctx.strokeStyle = 'rgba(160, 220, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(24, shoulderY + 12, 24, -1.1, 1.1);
      ctx.stroke(); // block shield arc
    }
  } else {
    const sway = Math.sin(t / 13 + fighter.x) * 3;
    limb(ctx, 0, shoulderY, 14, shoulderY + 12 + sway, 10, shoulderY + 2, kind.coat, 10); // guard up
    limb(ctx, 0, shoulderY, -10, shoulderY + 14 - sway, -4, shoulderY + 4, kind.coat, 10);
  }
  ctx.restore();

  // Fresh-hit flash: a brief white wash over the torso that fades with the stun.
  if (fighter.state === 'hitstun' && fighter.stateT > 10) {
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.beginPath();
    ctx.ellipse(0, (headY + hipY) / 2, 20, (hipY - headY) / 2 + 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Impact sparks, drawn as short streaks flying from the contact point. */
export function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    ctx.strokeStyle = s.blocked ? 'rgba(170, 225, 255, 0.9)' : 'rgba(255, 214, 110, 0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx * 2.4, s.y - s.vy * 2.4);
    ctx.stroke();
  }
}

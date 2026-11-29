// The rooftop at dusk: gradient sky, a low sun, two skyline layers, a water tower,
// washing lines, and the plank deck the fighters stand on. Drawn fresh each frame
// from plain canvas shapes; `t` is the frame counter, used only for the string
// lights' gentle sway and the heat shimmer over the vents.

import { FLOOR_Y } from './fighters.js';

function skyline(ctx, baseY, height, color, seed) {
  ctx.fillStyle = color;
  let x = -20;
  let s = seed;
  const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  while (x < 1300) {
    const w = 46 + rand() * 90;
    const h = height * (0.45 + rand() * 0.75);
    ctx.fillRect(x, baseY - h, w, h);
    if (rand() < 0.5) ctx.fillRect(x + w * 0.3, baseY - h - 12, w * 0.24, 12); // rooftop box
    x += w + 6 + rand() * 26;
  }
}

function litWindows(ctx, baseY, seed) {
  ctx.fillStyle = 'rgba(255, 196, 92, 0.75)';
  let s = seed;
  const rand = () => { s = (s * 22695477 + 1) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 46; i++) {
    const x = 20 + rand() * 1240;
    const y = baseY - 30 - rand() * 150;
    if (rand() < 0.72) ctx.fillRect(x, y, 5, 7);
  }
}

export function drawStage(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#2c1e4f');
  sky.addColorStop(0.45, '#7a3358');
  sky.addColorStop(0.78, '#d96f3f');
  sky.addColorStop(1, '#f2a65a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, FLOOR_Y);

  // The low sun, banded by rooftops.
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(952, 392, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(217, 111, 63, 0.5)';
  ctx.beginPath();
  ctx.arc(952, 392, 86, Math.PI * 0.15, Math.PI * 0.85);
  ctx.fill();

  skyline(ctx, FLOOR_Y - 58, 190, '#4a2547', 1234567);
  litWindows(ctx, FLOOR_Y - 58, 765432);
  skyline(ctx, FLOOR_Y - 6, 120, '#33182f', 2468135);

  // The near roof: parapet, deck planks, a water tower and a vent.
  ctx.fillStyle = '#241423';
  ctx.fillRect(0, FLOOR_Y, 1280, 720 - FLOOR_Y);
  ctx.fillStyle = '#3a2233';
  ctx.fillRect(0, FLOOR_Y, 1280, 10);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 40; x < 1280; x += 86) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y + 14);
    ctx.lineTo(x - 18, 716);
    ctx.stroke();
  }
  // Water tower silhouette, left.
  ctx.fillStyle = '#1d0f1e';
  ctx.fillRect(96, FLOOR_Y - 218, 14, 218);
  ctx.fillRect(170, FLOOR_Y - 218, 14, 218);
  ctx.beginPath();
  ctx.moveTo(76, FLOOR_Y - 218);
  ctx.lineTo(204, FLOOR_Y - 218);
  ctx.lineTo(188, FLOOR_Y - 292);
  ctx.lineTo(92, FLOOR_Y - 292);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(84, FLOOR_Y - 292);
  ctx.lineTo(196, FLOOR_Y - 292);
  ctx.lineTo(140, FLOOR_Y - 322);
  ctx.closePath();
  ctx.fill();
  // Vent with a heat shimmer, right.
  ctx.fillRect(1120, FLOOR_Y - 64, 74, 64);
  ctx.fillRect(1112, FLOOR_Y - 74, 90, 12);
  ctx.strokeStyle = 'rgba(255, 220, 170, 0.16)';
  for (let i = 0; i < 3; i++) {
    const yy = FLOOR_Y - 84 - i * 16 - (t % 24) * 0.4;
    ctx.beginPath();
    ctx.moveTo(1130 + i * 22, yy);
    ctx.quadraticCurveTo(1140 + i * 22, yy - 8, 1150 + i * 22, yy);
    ctx.stroke();
  }
  // String lights across the parapet.
  ctx.strokeStyle = 'rgba(20, 8, 18, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(210, FLOOR_Y - 246);
  ctx.quadraticCurveTo(640, FLOOR_Y - 196 + Math.sin(t / 40) * 3, 1070, FLOOR_Y - 246);
  ctx.stroke();
  for (let i = 1; i < 12; i++) {
    const u = i / 12;
    const x = 210 + (1070 - 210) * u;
    const y = FLOOR_Y - 246 + Math.sin(u * Math.PI) * 34 + Math.sin(t / 40) * 3 * Math.sin(u * Math.PI);
    ctx.fillStyle = i % 2 ? '#ffd98a' : '#ff9d6b';
    ctx.beginPath();
    ctx.arc(x, y + 5, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Heads-up display: health bars with a trailing damage ghost, the round clock in a
// medallion, round pips, and the centre banners (ROUND n, FIGHT!, K.O.!, the
// winner's name). Also the fighter-select screen and the intro panel that teaches
// both players their keys and each move's reach before the first bell.

import { MOVES } from './moves.js';

const BAR_W = 470;

function healthBar(ctx, fighter, side, displayHp) {
  const x = side === 0 ? 36 : 1280 - 36 - BAR_W;
  const y = 30;
  const frac = Math.max(0, fighter.hp / fighter.maxHp);
  const ghost = Math.max(0, displayHp / fighter.maxHp);
  ctx.fillStyle = 'rgba(12, 6, 14, 0.72)';
  ctx.fillRect(x - 4, y - 4, BAR_W + 8, 30);
  ctx.fillStyle = '#3d2438';
  ctx.fillRect(x, y, BAR_W, 22);
  const gw = BAR_W * ghost, fw = BAR_W * frac;
  ctx.fillStyle = '#e8e3da';
  ctx.fillRect(side === 0 ? x : x + BAR_W - gw, y, gw, 22); // ghost drains after the real bar
  ctx.fillStyle = frac > 0.32 ? '#ffc845' : '#ef5350';
  ctx.fillRect(side === 0 ? x : x + BAR_W - fw, y, fw, 22);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = side === 0 ? 'left' : 'right';
  ctx.fillText(fighter.kind.name, side === 0 ? x : x + BAR_W, y + 46);
  // Round pips beside the name.
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(side === 0 ? x + 12 + i * 24 : x + BAR_W - 12 - i * 24, y + 62, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < fighter.roundsWon ? fighter.kind.trim : 'rgba(255,255,255,0.22)';
    ctx.fill();
  }
}

function banner(ctx, text, sub, scale = 1) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `900 ${Math.round(84 * scale)}px system-ui, sans-serif`;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20, 6, 16, 0.85)';
  const y = 268;
  ctx.strokeText(text, 640, y);
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(text, 640, y);
  if (sub) {
    ctx.font = '600 30px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 640, y + 52);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 640, y + 52);
  }
  ctx.restore();
}

export class Hud {
  constructor() { this.displayHp = [0, 0]; }

  draw(ctx, match, t) {
    const [a, b] = match.fighters;
    if (this.displayHp[0] === 0 && this.displayHp[1] === 0) this.displayHp = [a.hp, b.hp];
    for (let i = 0; i < 2; i++) {
      const target = match.fighters[i].hp;
      if (this.displayHp[i] > target) this.displayHp[i] = Math.max(target, this.displayHp[i] - 0.55);
      else this.displayHp[i] = target;
    }
    healthBar(ctx, a, 0, this.displayHp[0]);
    healthBar(ctx, b, 1, this.displayHp[1]);

    // The clock medallion.
    ctx.fillStyle = 'rgba(12, 6, 14, 0.78)';
    ctx.beginPath();
    ctx.arc(640, 52, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = match.secondsLeft <= 10 && match.phase === 'fight' ? '#ef5350' : '#ffffff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(match.secondsLeft), 640, 64);
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillStyle = '#cdb8d8';
    ctx.fillText(`ROUND ${match.round}`, 640, 108);

    if (match.phase === 'intro') {
      banner(ctx, `ROUND ${match.round}`, match.round === 1 ? 'First to two rounds takes the roof' : '');
      this.drawIntroPanel(ctx);
    } else if (match.phase === 'roundEnd' || match.phase === 'matchEnd') {
      const w = match.fighters[match.roundWinner ?? match.winner];
      if (match.lastEvent?.type === 'ko') banner(ctx, 'K.O.!', w ? `${w.kind.name} TAKES ${match.phase === 'matchEnd' ? 'THE MATCH' : 'THE ROUND'}` : '');
      else if (w) banner(ctx, 'TIME!', `${w.kind.name} leads on health`);
      if (match.phase === 'matchEnd') banner(ctx, `${w.kind.name} WINS`, 'Enter: rematch · R: change fighters', 0.9);
    } else if (match.frame % 60 < 2 && match.clock > 3500) {
      banner(ctx, 'FIGHT!', '');
    }
  }

  drawIntroPanel(ctx) {
    ctx.fillStyle = 'rgba(12, 6, 14, 0.66)';
    ctx.fillRect(240, 500, 800, 138);
    ctx.strokeStyle = 'rgba(255, 217, 138, 0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(240, 500, 800, 138);
    ctx.fillStyle = '#fff';
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('P1  A/D move · W jump · S crouch · F jab · G roundhouse · S+F sweep', 264, 532);
    ctx.fillText('P2  ←/→ move · ↑ jump · ↓ crouch · K jab · L roundhouse · ↓+K sweep', 264, 558);
    ctx.fillStyle = '#ffd98a';
    ctx.fillText('Jab reach 80, fast, hops over a crouch · Roundhouse reach 118, slow, heavy', 264, 584);
    ctx.fillText('Sweep reach 92, hits low — block it crouching. Blocked hits still chip 1.', 264, 610);
  }
}

/** The fighter-select screen: two portrait cards, a cursor frame per player. */
export function drawSelect(ctx, picks, t, kinds) {
  ctx.fillStyle = 'rgba(14, 7, 18, 0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText('DUEL AT DUSK', 640, 108);
  ctx.fillStyle = '#fff';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText('Choose your fighter — P1: A/D then F to lock · P2: ←/→ then K to lock', 640, 146);
  kinds.forEach((kind, i) => {
    const cx = i === 0 ? 400 : 880;
    ctx.fillStyle = 'rgba(20, 10, 24, 0.85)';
    ctx.fillRect(cx - 170, 190, 340, 380);
    ctx.strokeStyle = kind.trim;
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 170, 190, 340, 380);
    ctx.fillStyle = kind.trim;
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.fillText(kind.name, cx, 252);
    ctx.fillStyle = '#cdb8d8';
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(kind.style, cx, 282);
    // Stat bars.
    const stats = [['HEALTH', kind.hp / 120], ['SPEED', kind.walkSpeed / 3.6], ['POWER', 2 - kind.weight * 0.6]];
    stats.forEach(([label, frac], j) => {
      ctx.fillStyle = '#fff';
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(label, cx - 140, 486 + j * 30);
      ctx.fillStyle = '#3d2438';
      ctx.fillRect(cx - 52, 474 + j * 30, 180, 13);
      ctx.fillStyle = kind.trim;
      ctx.fillRect(cx - 52, 474 + j * 30, 180 * Math.min(1, frac), 13);
      ctx.textAlign = 'center';
    });
    ctx.fillStyle = '#e8e3da';
    ctx.font = 'italic 16px system-ui, sans-serif';
    const words = kind.blurb.split(' ');
    ctx.fillText(words.slice(0, 6).join(' '), cx, 340);
    ctx.fillText(words.slice(6).join(' '), cx, 362);
    // Player frames.
    for (let p = 0; p < 2; p++) {
      if (picks[p].index !== i) continue;
      ctx.strokeStyle = p === 0 ? '#57c7e3' : '#f2d06b';
      ctx.lineWidth = 5;
      const inset = 8 + p * 10;
      ctx.strokeRect(cx - 170 + inset, 190 + inset, 340 - inset * 2, 380 - inset * 2);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.font = '900 22px system-ui, sans-serif';
      ctx.fillText(picks[p].locked ? `P${p + 1} READY` : `P${p + 1}`, cx, 190 + inset + 30);
    }
  });
  ctx.fillStyle = '#cdb8d8';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('Both players locked? The bell rings. Solo? Press 1 or 2 in a match to hand a side to the CPU.', 640, 640);
}

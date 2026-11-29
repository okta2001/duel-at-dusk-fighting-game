// Match flow for Duel at Dusk: the select-free core that runs rounds. A match is a
// sequence of phases — intro, fight, roundEnd, matchEnd — over a best-of-three
// (first to two rounds), with a 60-second round clock, hitstop freeze frames on
// contact, and spark particles thrown off every landed or blocked strike. The
// simulation is deterministic: all randomness comes from the seeded LCG here.

import { Fighter, FLOOR_Y } from './fighters.js';

export const ROUND_FRAMES = 60 * 60; // 60 seconds at 60 steps per second
export const ROUNDS_TO_WIN = 2;
const INTRO_FRAMES = 75;
const ROUND_END_FRAMES = 150;

export class Match {
  constructor(kindA, kindB, seed = 1) {
    this.fighters = [new Fighter(kindA, 430, 1), new Fighter(kindB, 850, -1)];
    this.rngState = seed >>> 0 || 1;
    this.phase = 'intro';
    this.phaseT = INTRO_FRAMES;
    this.round = 1;
    this.clock = ROUND_FRAMES;
    this.hitstop = 0;
    this.sparks = [];
    this.lastEvent = null; // { type, x, y, moveKey, frame } of the latest contact
    this.frame = 0;
    this.winner = null; // fighter index once the match ends
    this.roundWinner = null;
  }

  rng() {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  get secondsLeft() { return Math.max(0, Math.ceil(this.clock / 60)); }

  startNextRound() {
    this.round++;
    this.fighters[0].resetForRound(430, 1);
    this.fighters[1].resetForRound(850, -1);
    this.phase = 'intro';
    this.phaseT = INTRO_FRAMES;
    this.clock = ROUND_FRAMES;
    this.sparks = [];
    this.roundWinner = null;
  }

  endRound(winnerIdx, byKo) {
    this.roundWinner = winnerIdx;
    if (winnerIdx !== null) {
      this.fighters[winnerIdx].roundsWon++;
      if (this.fighters[1 - winnerIdx].state !== 'ko') this.fighters[1 - winnerIdx].state = 'idle';
      if (this.fighters[winnerIdx].roundsWon >= ROUNDS_TO_WIN) {
        this.winner = winnerIdx;
        this.fighters[winnerIdx].state = 'win';
      }
    }
    this.lastEvent = { type: byKo ? 'ko' : 'time', frame: this.frame };
    this.phase = this.winner !== null ? 'matchEnd' : 'roundEnd';
    this.phaseT = ROUND_END_FRAMES;
  }

  throwSparks(x, y, count, blocked) {
    for (let i = 0; i < count; i++) {
      const angle = this.rng() * Math.PI * 2;
      const speed = 1 + this.rng() * 4.2;
      this.sparks.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        life: 12 + Math.floor(this.rng() * 10),
        blocked,
      });
    }
  }

  resolveStrikes() {
    for (let i = 0; i < 2; i++) {
      const attacker = this.fighters[i];
      const defender = this.fighters[1 - i];
      const point = attacker.strikePoint();
      if (!point || !defender.isStruckBy(point)) continue;
      attacker.hasHit = true;
      const result = defender.receiveStrike(point, attacker);
      const y = point.low ? FLOOR_Y - 14 : FLOOR_Y - 105;
      const contactX = defender.x - attacker.facing * 24;
      this.throwSparks(contactX, y, result === 'block' ? 5 : 12, result === 'block');
      this.hitstop = point.move.hitstop;
      this.lastEvent = { type: result, x: contactX, y, moveKey: point.moveKey, frame: this.frame };
      if (result === 'ko') this.endRound(i, true);
    }
  }

  /** Advance the whole match one frame. Inputs are {left,right,up,down,light,heavy}. */
  step(inputA, inputB) {
    this.frame++;
    for (const s of this.sparks) { s.x += s.vx; s.y += s.vy; s.vy += 0.25; s.life--; }
    this.sparks = this.sparks.filter((s) => s.life > 0);

    if (this.phase === 'intro') {
      if (--this.phaseT <= 0) this.phase = 'fight';
      return;
    }
    if (this.phase === 'roundEnd' || this.phase === 'matchEnd') {
      this.phaseT--;
      if (this.phase === 'roundEnd' && this.phaseT <= 0) this.startNextRound();
      return;
    }

    // Fight phase.
    if (this.hitstop > 0) { this.hitstop--; return; }
    const [a, b] = this.fighters;
    a.step(inputA, b);
    b.step(inputB, a);
    Fighter.separate(a, b);
    this.resolveStrikes();
    if (this.phase === 'fight') {
      this.clock--;
      if (this.clock <= 0) {
        const winner = a.hp === b.hp ? null : a.hp > b.hp ? 0 : 1;
        this.endRound(winner, false);
      }
    }
  }
}

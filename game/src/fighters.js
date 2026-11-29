// The fighter simulation: movement, jumping, crouching, attack phases, blocking and
// hit-stun. Pure state and arithmetic — no DOM, no timers — so a match can be replayed
// frame by frame for the screenshot scenes. The match (match.js) asks each fighter to
// step, then resolves any strike that connected.

import { MOVES, moveForInput } from './moves.js';

export const FLOOR_Y = 560;
export const STAGE_LEFT = 80;
export const STAGE_RIGHT = 1200;
const GRAVITY = 0.72;
const BODY_HALF = 24; // half the width of a fighter's body, in stage pixels

export class Fighter {
  constructor(archetype, x, facing) {
    this.kind = archetype;
    this.maxHp = archetype.hp;
    this.hp = archetype.hp;
    this.x = x;
    this.y = FLOOR_Y;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.state = 'idle'; // idle | attack | hitstun | blockstun | ko | win
    this.stateT = 0;
    this.move = null; // key into MOVES while attacking
    this.moveT = 0;
    this.hasHit = false;
    this.crouching = false;
    this.blocking = false;
    this.blockLow = false;
    this.roundsWon = 0;
  }

  get airborne() { return this.y < FLOOR_Y; }
  get busy() { return this.state === 'attack' || this.state === 'hitstun' || this.state === 'blockstun'; }
  get posture() { return this.airborne ? 'air' : this.crouching ? 'crouch' : 'stand'; }

  /** Reset for a new round, keeping the rounds won. */
  resetForRound(x, facing) {
    this.hp = this.maxHp;
    this.x = x;
    this.y = FLOOR_Y;
    this.vy = 0;
    this.facing = facing;
    this.state = 'idle';
    this.stateT = 0;
    this.move = null;
    this.moveT = 0;
    this.hasHit = false;
    this.crouching = false;
    this.blocking = false;
    this.blockLow = false;
  }

  /** The striking limb's swept segment this frame, or null when not striking. */
  strikePoint() {
    if (this.state !== 'attack' || !this.move) return null;
    const move = MOVES[this.move];
    if (this.moveT < move.startup || this.moveT >= move.startup + move.active) return null;
    if (this.hasHit) return null;
    return {
      fromX: this.x + this.facing * BODY_HALF,
      x: this.x + this.facing * (BODY_HALF + move.reach),
      low: move.low,
      move,
      moveKey: this.move,
    };
  }

  /** Whether a strike's swept segment reaches this fighter's body. */
  isStruckBy(point) {
    if (this.state === 'ko') return false;
    const lo = Math.min(point.fromX, point.x);
    const hi = Math.max(point.fromX, point.x);
    const within = hi >= this.x - BODY_HALF - 6 && lo <= this.x + BODY_HALF + 6;
    if (!within) return false;
    if (point.low) return this.posture !== 'air';
    if (point.moveKey === 'jab') return this.posture !== 'crouch'; // the jab passes over a crouch
    return true;
  }

  /** Take a strike that connected. Returns 'hit' or 'block' for the caller's effects. */
  receiveStrike(point, attacker) {
    const move = point.move;
    const canBlock = this.blocking && !this.airborne && (point.low ? this.blockLow : true);
    const push = Math.round(move.push * 4 * attacker.facing / this.kind.weight);
    if (canBlock) {
      const chip = Math.min(1, Math.max(0, this.hp - 1)); // chip damage never kills
      this.hp -= chip;
      this.state = 'blockstun';
      this.stateT = move.blockstun;
      this.x += push;
      return 'block';
    }
    this.hp -= move.damage;
    this.x += push;
    if (this.hp <= 0) {
      this.hp = 0;
      this.state = 'ko';
      this.stateT = 90;
      return 'ko';
    }
    this.state = 'hitstun';
    this.stateT = move.stun;
    return 'hit';
  }

  /** Advance one frame under `input`, with `foe` for facing and block direction. */
  step(input, foe) {
    this.stateT = Math.max(0, this.stateT - 1);
    if (this.state === 'ko' || this.state === 'win') return;

    // Facing and block intent are read from the foe's side, before anything moves.
    const toward = foe.x >= this.x ? 1 : -1;
    if (!this.busy && !this.airborne) this.facing = toward;
    const holdingAway = (toward === 1 && input.left) || (toward === -1 && input.right);
    this.blocking = holdingAway && !this.busy;
    this.blockLow = this.blocking && input.down;

    if (this.state === 'hitstun' || this.state === 'blockstun') {
      if (this.stateT === 0) this.state = 'idle';
      this.applyGravity();
      return;
    }

    if (this.state === 'attack') {
      this.moveT++;
      const move = MOVES[this.move];
      if (this.moveT >= move.startup + move.active + move.recovery) {
        this.state = 'idle';
        this.move = null;
        this.moveT = 0;
      }
      this.applyGravity();
      return;
    }

    // Idle: the full moveset is available.
    this.crouching = !!input.down && !this.airborne;
    const wanted = moveForInput(input);
    if (wanted && !this.airborne) {
      this.state = 'attack';
      this.move = wanted;
      this.moveT = 0;
      this.hasHit = false;
      this.crouching = wanted === 'sweep';
      return;
    }
    if (input.up && !this.airborne) {
      this.vy = -this.kind.jumpVelocity;
      this.y += this.vy;
      if (input.left) this.x -= this.kind.walkSpeed * 0.9;
      if (input.right) this.x += this.kind.walkSpeed * 0.9;
    } else if (!this.crouching) {
      if (input.left) this.x -= this.kind.walkSpeed;
      if (input.right) this.x += this.kind.walkSpeed;
    }
    this.applyGravity();
    this.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, this.x));
  }

  applyGravity() {
    if (this.airborne || this.vy < 0) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= FLOOR_Y) { this.y = FLOOR_Y; this.vy = 0; }
    }
  }

  /** Bodies may not overlap: push two fighters apart, sharing the correction. */
  static separate(a, b) {
    const overlap = BODY_HALF * 2 - Math.abs(a.x - b.x);
    if (overlap <= 0) return;
    const dir = a.x <= b.x ? -1 : 1;
    a.x += dir * overlap / 2;
    b.x -= dir * overlap / 2;
    a.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, a.x));
    b.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, b.x));
  }
}

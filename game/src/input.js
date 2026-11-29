// Input for Duel at Dusk: two keyboard layouts read as plain key sets, and a CPU
// sparring brain per side for solo play and the demo. An input is the plain object
// { left, right, up, down, light, heavy } the simulation consumes.

export const EMPTY_INPUT = Object.freeze({
  left: false, right: false, up: false, down: false, light: false, heavy: false,
});

export const KEYMAPS = [
  { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', light: 'KeyF', heavy: 'KeyG' },
  { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', light: 'KeyK', heavy: 'KeyL' },
];

export function readKeyboard(keysDown, player) {
  const map = KEYMAPS[player];
  return {
    left: !!keysDown[map.left],
    right: !!keysDown[map.right],
    up: !!keysDown[map.up],
    down: !!keysDown[map.down],
    light: !!keysDown[map.light],
    heavy: !!keysDown[map.heavy],
  };
}

/**
 * A sparring brain with habits, not reflexes: it walks into range, strikes with the
 * move whose reach fits the distance, sometimes holds a block when the foe attacks,
 * and hops now and then. Decisions are re-rolled on a slow cadence from the match's
 * own RNG, so a seeded match replays identically.
 */
export class CpuBrain {
  constructor(match, side) {
    this.match = match;
    this.side = side;
    this.plan = { ...EMPTY_INPUT };
    this.planT = 0;
  }

  next() {
    const me = this.match.fighters[this.side];
    const foe = this.match.fighters[1 - this.side];
    if (this.match.phase !== 'fight' || me.state === 'ko') return EMPTY_INPUT;
    if (--this.planT > 0) return this.plan;
    const rng = () => this.match.rng();
    const dist = Math.abs(foe.x - me.x);
    const towardKey = foe.x >= me.x ? 'right' : 'left';
    const awayKey = foe.x >= me.x ? 'left' : 'right';
    const plan = { ...EMPTY_INPUT };
    const foeAttacking = foe.state === 'attack' && foe.moveT < 12;

    if (foeAttacking && dist < 190 && rng() < 0.55) {
      plan[awayKey] = true; // hold away to block
      if (rng() < 0.3) plan.down = true;
      this.planT = 8;
    } else if (dist > 150) {
      plan[towardKey] = true;
      if (rng() < 0.12) plan.up = true;
      this.planT = 6;
    } else if (dist > 105) {
      if (rng() < 0.62) plan.heavy = true; // roundhouse range
      else plan[towardKey] = true;
      this.planT = 10;
    } else if (dist > 78) {
      const roll = rng();
      if (roll < 0.5) plan.light = true; // jab range
      else if (roll < 0.68) { plan.down = true; plan.light = true; } // sweep
      else plan[awayKey] = true;
      this.planT = 9;
    } else {
      if (rng() < 0.55) plan.light = true;
      else plan[awayKey] = true;
      this.planT = 8;
    }
    this.plan = plan;
    return plan;
  }
}

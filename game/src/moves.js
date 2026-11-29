// Move data and fighter archetypes for Duel at Dusk. Frames are simulation steps at
// 60 per second. A move's `reach` is how far past the attacker's front the striking
// limb lands: the jab is quick and short, the roundhouse slow and long, and the
// sweep hits low, so it must be blocked crouching.

export const MOVES = {
  jab: {
    name: 'Jab', startup: 6, active: 3, recovery: 10, reach: 80,
    damage: 5, stun: 9, blockstun: 5, push: 2, hitstop: 3, low: false,
  },
  roundhouse: {
    name: 'Roundhouse', startup: 14, active: 4, recovery: 24, reach: 118,
    damage: 11, stun: 15, blockstun: 8, push: 6, hitstop: 5, low: false,
  },
  sweep: {
    name: 'Sweep', startup: 10, active: 3, recovery: 18, reach: 92,
    damage: 7, stun: 12, blockstun: 6, push: 3, hitstop: 4, low: true,
  },
};

// The two rooftop regulars. RUKA is quick on his feet and light on health; BORO is
// slower, heavier, and harder to move. `trim` is the accent colour used by the HUD.
export const ARCHETYPES = [
  {
    id: 'ruka', name: 'RUKA', style: 'Scarf dancer',
    hp: 110, walkSpeed: 3.4, jumpVelocity: 13.5, weight: 1.0,
    coat: '#3a86ad', pants: '#2c3a4e', skin: '#e8b48c', accent: '#ffb347', trim: '#57c7e3',
    scarf: '#e3543f', cap: null, height: 168,
    blurb: 'Fast feet, faster hands. Wins by a thousand cuts.',
  },
  {
    id: 'boro', name: 'BORO', style: 'Dockyard brawler',
    hp: 118, walkSpeed: 2.7, jumpVelocity: 12.0, weight: 1.25,
    coat: '#8a5a3b', pants: '#40392e', skin: '#d69c72', accent: '#a06a3c', trim: '#f2d06b',
    scarf: null, cap: '#3a3f4a', height: 176,
    blurb: 'Slow to arrive, hard to move. One kick ends arguments.',
  },
];

// Which move each attack button asks for, standing or crouching.
export function moveForInput(input) {
  if (input.down) return input.light || input.heavy ? 'sweep' : null;
  if (input.light) return 'jab';
  if (input.heavy) return 'roundhouse';
  return null;
}

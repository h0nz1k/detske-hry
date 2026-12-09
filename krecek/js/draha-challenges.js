const fixed = (type, x, y) => ({ type, x, y, fixed: true });

export const CHALLENGES = [
  {
    name: 'První prkna', hint: 'Zkus přeskočit jedno volné pole.',
    start: [0, 2], goal: [4, 2], limit: 3, gold: 1, silver: 2,
    stock: { plank: 3 },
  },
  {
    name: 'O patro výš', hint: 'Spoj dolní a horní řadu.',
    start: [0, 3], goal: [5, 2], limit: 4, gold: 2, silver: 3,
    stock: { ramp: 1, stairs: 1, plank: 3 },
  },
  {
    name: 'Skok přes dvě pole', hint: 'S pružinou doletí křeček dál.',
    start: [0, 2], goal: [7, 2], limit: 4, gold: 2, silver: 3,
    stock: { spring: 1, plank: 2, bridge: 1 },
  },
  {
    name: 'Po žebříku', hint: 'Žebřík vede o dvě řady nahoru.',
    start: [0, 3], goal: [6, 1], limit: 5, gold: 2, silver: 3,
    stock: { ladder: 1, plank: 3, bridge: 1 },
  },
  {
    name: 'Rozjezd', hint: 'Před strmou rampou se rozjeď z kopce.',
    start: [0, 1], goal: [7, 0], limit: 5, gold: 3, silver: 4,
    stock: { ramp: 1, steep: 1, plank: 3 },
  },
  {
    name: 'Kolečko a výtah', hint: 'Kolečko patří těsně před výtah.',
    start: [0, 4], goal: [7, 2], limit: 5, gold: 3, silver: 4,
    stock: { wheel: 1, lift: 1, plank: 2, bridge: 1 },
  },
  {
    name: 'Přes celou klec', hint: 'Za houpačkou vede cesta o tři řady výš.',
    start: [0, 2], goal: [7, 0], limit: 5, gold: 3, silver: 4,
    stock: { wheel: 1, lift: 1, stairs: 1, spring: 1, plank: 2 },
    fixtures: [fixed('seesaw', 1, 2)],
  },
];

export function challengeCourse(challenge) {
  return [fixed('start', ...challenge.start), fixed('goal', ...challenge.goal), ...(challenge.fixtures || [])];
}

export function starsFor(challenge, used) {
  return used <= challenge.gold ? 3 : used <= challenge.silver ? 2 : 1;
}

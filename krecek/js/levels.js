// Level definitions — 5 hand-tuned + 25 generated
// Structures use fractional coords (fx,fy in 0..1 of play area)

function lerp(a, b, t) {
  return a + (b - a) * Math.min(1, Math.max(0, t));
}

function seededRng(seed) {
  let s = (seed * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

// Hand-tuned levels
const HAND_TUNED = [
  { // 1 — Tutorial
    hamsterCount: 1, hamsterSpeed: 0.35, timeLimit: null, hasLid: false,
    structures: [], homeType: 'terrarium',
    coinInterval: 7, bonusChance: 0,
    tutorial: true, hint: 'Chyť křečka a dones ho domů! 🐹',
  },
  { // 2
    hamsterCount: 1, hamsterSpeed: 0.5, timeLimit: null, hasLid: false,
    structures: [{ type: 'wheel', fx: 0.3, fy: 0.65 }],
    homeType: 'terrarium', coinInterval: 6, bonusChance: 0.1,
    tutorial: false, hint: 'Křeček se rád točí v kolečku!',
  },
  { // 3
    hamsterCount: 2, hamsterSpeed: 0.55, timeLimit: null, hasLid: false,
    structures: [{ type: 'house', fx: 0.45, fy: 0.6 }],
    homeType: 'terrarium', coinInterval: 5, bonusChance: 0.15,
    tutorial: false, hint: 'Poklepej na domeček, aby vylezl!',
  },
  { // 4
    hamsterCount: 2, hamsterSpeed: 0.65, timeLimit: null, hasLid: false,
    structures: [
      { type: 'tube', fx1: 0.15, fy1: 0.5, fx2: 0.65, fy2: 0.45 },
      { type: 'wheel', fx: 0.5, fy: 0.72 },
    ],
    homeType: 'terrarium', coinInterval: 5, bonusChance: 0.2,
    tutorial: false, hint: 'Nory je spojují!',
  },
  { // 5
    hamsterCount: 3, hamsterSpeed: 0.75, timeLimit: 90, hasLid: false,
    structures: [
      { type: 'tube',  fx1: 0.2, fy1: 0.48, fx2: 0.7, fy2: 0.6 },
      { type: 'house', fx: 0.55, fy: 0.35 },
      { type: 'wheel', fx: 0.3, fy: 0.78 },
    ],
    homeType: 'terrarium', coinInterval: 4, bonusChance: 0.25,
    tutorial: false, hint: null,
  },
];

function generateLevel(n) {
  const rng = seededRng(n * 7919);
  const t = (n - 6) / 24; // 0→1 over levels 6→30

  const hamsterCount = Math.min(8, Math.round(lerp(2, 8, t)));
  const hamsterSpeed  = lerp(0.78, 1.65, t);
  const timeLimit     = t < 0.28 ? null : Math.round(lerp(90, 48, (t - 0.28) / 0.72));
  const hasLid        = t > 0.52;
  const homeType      = n % 3 === 0 ? 'aquarium' : 'terrarium';
  const coinInterval  = lerp(4.5, 2.5, t);
  const bonusChance   = lerp(0.25, 0.55, t);
  const nStructures   = Math.min(5, Math.floor(lerp(1, 5, t)) + (t > 0.6 ? 1 : 0));

  const structs = [];

  // Tube — added from level 7
  if (n >= 7) {
    structs.push({
      type: 'tube',
      fx1: 0.1 + rng() * 0.25, fy1: 0.35 + rng() * 0.3,
      fx2: 0.55 + rng() * 0.3, fy2: 0.35 + rng() * 0.3,
    });
  }
  if (nStructures >= 2) {
    structs.push({ type: 'house', fx: 0.25 + rng() * 0.4, fy: 0.35 + rng() * 0.3 });
  }
  if (nStructures >= 3) {
    structs.push({ type: 'wheel', fx: 0.15 + rng() * 0.5, fy: 0.55 + rng() * 0.2 });
  }
  if (nStructures >= 4) {
    structs.push({ type: 'bridge', fx: 0.1 + rng() * 0.3, fy: 0.4 + rng() * 0.2, fw: 0.15 + rng() * 0.15 });
  }
  if (nStructures >= 5) {
    structs.push({ type: 'house', fx: 0.5 + rng() * 0.3, fy: 0.55 + rng() * 0.2 });
  }

  return {
    hamsterCount, hamsterSpeed, timeLimit, hasLid,
    structures: structs, homeType,
    coinInterval, bonusChance,
    tutorial: false, hint: null,
  };
}

const _cache = {};
export function getLevel(n) {
  if (n >= 1 && n <= 5) return HAND_TUNED[n - 1];
  if (!_cache[n]) _cache[n] = generateLevel(n);
  return _cache[n];
}

export const MAX_LEVELS = 30;

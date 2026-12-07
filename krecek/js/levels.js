// Level definitions — 6 hand-tuned + 24 generated.
// Structures are listed by type only; the game lays them out on the floor
// so they fit any screen (see Game._layout).

function lerp(a, b, t) {
  return a + (b - a) * Math.min(1, Math.max(0, t));
}

// Hand-tuned levels
const HAND_TUNED = [
  { // 1 — Tutorial
    hamsterCount: 1, hamsterSpeed: 0.35, timeLimit: null, hasLid: false,
    structures: [], homeType: 'terrarium',
    coinInterval: 7, bonusChance: 0,
    tutorial: true, hint: 'Chyť křečka a dones ho domů!',
  },
  { // 2
    hamsterCount: 1, hamsterSpeed: 0.5, timeLimit: null, hasLid: false,
    structures: ['wheel'],
    homeType: 'terrarium', coinInterval: 6, bonusChance: 0.1,
    tutorial: false, hint: 'Křeček se rád točí v kolečku!',
  },
  { // 3
    hamsterCount: 2, hamsterSpeed: 0.55, timeLimit: null, hasLid: false,
    structures: ['house'],
    homeType: 'terrarium', coinInterval: 5, bonusChance: 0.15,
    tutorial: false, hint: 'Ťukni na domeček a křeček vykoukne!',
  },
  { // 4
    hamsterCount: 2, hamsterSpeed: 0.65, timeLimit: null, hasLid: false,
    structures: ['tube', 'wheel'],
    homeType: 'terrarium', coinInterval: 5, bonusChance: 0.2,
    tutorial: false, hint: 'Křečci rádi prolézají tunelem!',
  },
  { // 5
    hamsterCount: 3, hamsterSpeed: 0.75, timeLimit: 90, hasLid: false,
    structures: ['tube', 'house', 'wheel'],
    homeType: 'terrarium', coinInterval: 4, bonusChance: 0.25,
    tutorial: false, hint: 'Pozor, běží čas!',
  },
  { // 6 — first bridge, first aquarium
    hamsterCount: 3, hamsterSpeed: 0.78, timeLimit: null, hasLid: false,
    structures: ['bridge', 'house'],
    homeType: 'aquarium', coinInterval: 4.5, bonusChance: 0.25,
    tutorial: false, hint: 'Křečci umí přeběhnout mostek!',
  },
];

const STRUCT_ORDER = ['tube', 'house', 'wheel', 'bridge', 'house'];

function generateLevel(n) {
  const t = (n - 6) / 24; // 0→1 over levels 6→30

  const hamsterCount = Math.min(8, Math.round(lerp(2, 8, t)));
  const hamsterSpeed = lerp(0.78, 1.65, t);
  const timeLimit    = t < 0.28 ? null : Math.round(lerp(90, 48, (t - 0.28) / 0.72));
  const hasLid       = t > 0.52;
  const homeType     = n % 3 === 0 ? 'aquarium' : 'terrarium';
  const coinInterval = lerp(4.5, 2.5, t);
  const bonusChance  = lerp(0.25, 0.55, t);

  // 2 structures at level 7, all five from level 24; rotate so the mix varies
  const count = Math.min(5, 2 + Math.floor(t * 4));
  const structures = [];
  for (let i = 0; i < count; i++) structures.push(STRUCT_ORDER[(n + i) % STRUCT_ORDER.length]);

  return {
    hamsterCount, hamsterSpeed, timeLimit, hasLid,
    structures, homeType,
    coinInterval, bonusChance,
    tutorial: false, hint: null,
  };
}

const _cache = {};
export function getLevel(n) {
  if (n >= 1 && n <= HAND_TUNED.length) return HAND_TUNED[n - 1];
  if (!_cache[n]) _cache[n] = generateLevel(n);
  return _cache[n];
}

export const MAX_LEVELS = 30;

import { SMALL_FIELD } from './draha-physics.js';

const fixed = (type, x, y, flip = false) => ({ type, x, y, fixed: true, ...(flip && { flip }) });

export const CHALLENGES = [
  {
    name: 'První prkna', hint: 'Zkus přeskočit jedno volné pole.',
    ...SMALL_FIELD,
    start: [0, 2], goal: [4, 2], limit: 3, gold: 1, silver: 2,
    stock: { plank: 3 },
  },
  {
    name: 'O patro výš', hint: 'Spoj dolní a horní řadu.',
    ...SMALL_FIELD,
    start: [0, 3], goal: [5, 2], limit: 4, gold: 2, silver: 3,
    stock: { ramp: 1, stairs: 1, plank: 3 },
  },
  {
    name: 'Skok přes dvě pole', hint: 'S pružinou doletí křeček dál.',
    ...SMALL_FIELD,
    start: [0, 2], goal: [7, 2], limit: 4, gold: 2, silver: 3,
    stock: { spring: 1, plank: 2, bridge: 1 },
  },
  {
    name: 'Po žebříku', hint: 'Žebřík vede o dvě řady nahoru.',
    ...SMALL_FIELD,
    start: [0, 3], goal: [6, 1], limit: 5, gold: 2, silver: 3,
    stock: { ladder: 1, plank: 3, bridge: 1 },
  },
  {
    name: 'Rozjezd', hint: 'Před strmou rampou se rozjeď z kopce.',
    ...SMALL_FIELD,
    start: [0, 1], goal: [7, 0], limit: 5, gold: 3, silver: 4,
    stock: { ramp: 1, steep: 1, plank: 3 },
  },
  {
    name: 'Kolečko a výtah', hint: 'Kolečko patří těsně před výtah.',
    ...SMALL_FIELD,
    start: [0, 4], goal: [7, 2], limit: 5, gold: 3, silver: 4,
    stock: { wheel: 1, lift: 1, plank: 2, bridge: 1 },
  },
  {
    name: 'Přes celou klec', hint: 'Za houpačkou vede cesta o tři řady výš.',
    ...SMALL_FIELD,
    start: [0, 2], goal: [7, 0], limit: 5, gold: 3, silver: 4,
    stock: { wheel: 1, lift: 1, stairs: 1, spring: 1, plank: 2 },
    fixtures: [fixed('seesaw', 1, 2)],
  },
  {
    name: 'Kde je druhý konec?', hint: 'Za trubkou už je skoro doma. Posuň si klec, ať tam vidíš.',
    cols: 10, rows: 7, start: [0, 4], goal: [9, 4], limit: 5, gold: 2, silver: 3,
    stock: { plank: 4, bridge: 2 },
    fixtures: [fixed('plank', 4, 4), fixed('pipe', 6, 4)],
  },
  {
    name: 'Skluz do dálky', hint: 'Ze skluzavky to frčí. První lávku zvládneš i s větší mezerou.',
    cols: 10, rows: 7, start: [0, 2], goal: [8, 3], limit: 5, gold: 2, silver: 3,
    stock: { slide: 1, plank: 4, bridge: 2 },
    fixtures: [fixed('bridge', 4, 3)],
  },
  {
    name: 'Zpátky tunelem', hint: 'Domeček kouká doleva. Křeček ví kudy, i když ho v tunelu nevidíš.',
    cols: 10, rows: 7, start: [9, 4, true], goal: [0, 4], limit: 4, gold: 2, silver: 3,
    stock: { plank: 3, bridge: 2 },
    fixtures: [fixed('tunnel', 8, 4), fixed('bend', 5, 4), fixed('pipe', 3, 4)],
  },
  {
    name: 'Pružina pod zadkem', hint: 'Na vyšší lávku křečka vystřelí pružina. Křídla nepotřebuje.',
    cols: 10, rows: 7, start: [0, 5], goal: [9, 4], limit: 5, gold: 2, silver: 3,
    stock: { spring: 1, plank: 3, bridge: 2 },
    fixtures: [fixed('gap', 2, 5), fixed('gap', 3, 5), fixed('bridge', 4, 4), fixed('plank', 8, 4)],
  },
  {
    name: 'Schody pro mrňouse', hint: 'Schody jsou na první patro. Do dalšího už se leze po žebříku.',
    cols: 12, rows: 8, start: [0, 6], goal: [11, 3], limit: 7, gold: 4, silver: 5,
    stock: { stairs: 1, ladder: 1, ramp: 1, bridge: 2, plank: 4 },
    fixtures: [fixed('plank', 3, 5), fixed('plank', 6, 5), fixed('plank', 8, 5), fixed('tunnel', 8, 3)],
  },
  {
    name: 'Objížďka přes půdu', hint: 'Dole je zavřeno. Přejdi po půdě a svez se dolů na houpačce.',
    cols: 12, rows: 8, start: [0, 4], goal: [11, 4], limit: 7, gold: 4, silver: 5,
    stock: { ramp: 1, plank: 3, seesaw: 1, bridge: 2, slide: 1 },
    fixtures: [fixed('plank', 2, 3), fixed('block', 4, 4), fixed('block', 5, 4), fixed('pipe', 6, 3)],
  },
  {
    name: 'Nejdřív z kopce', hint: 'Na prudký kopec se rozběhni z mírného. Pak tě čeká skluzavka.',
    cols: 12, rows: 8, start: [0, 4], goal: [11, 4], limit: 6, gold: 3, silver: 4,
    stock: { ramp: 1, steep: 1, slide: 1, plank: 3 },
    fixtures: [fixed('bridge', 4, 3), fixed('plank', 6, 3), fixed('tunnel', 10, 4)],
  },
  {
    name: 'Panelák pro křečka', hint: 'Výtah vyveze křečka do prvního patra. Dál už jedině po vlastních.',
    cols: 14, rows: 9, start: [0, 7], goal: [13, 2], limit: 8, gold: 5, silver: 6,
    stock: { wheel: 1, lift: 1, ladder: 1, stairs: 1, bridge: 2, plank: 4 },
    fixtures: [fixed('plank', 1, 7), fixed('plank', 8, 5), fixed('plank', 10, 5),
      fixed('plank', 8, 3), fixed('pipe', 10, 3)],
  },
  {
    name: 'Velká cena hoblin', hint: 'Závod přes celou klec! Doplň rozběhy před označenými mezerami.',
    cols: 16, rows: 10, start: [0, 6], goal: [15, 6], limit: 9, gold: 5, silver: 7,
    stock: { plank: 7, bridge: 3 },
    fixtures: [fixed('gap', 2, 6), fixed('tunnel', 3, 6), fixed('gap', 5, 6), fixed('bend', 6, 6),
      fixed('gap', 8, 6), fixed('bridge', 9, 6), fixed('gap', 11, 6), fixed('pipe', 12, 6), fixed('gap', 14, 6)],
  },
  {
    name: 'Výtah na druhou stranu', hint: 'Všechno jede doleva. Otoč i výtah, ať kabina nechá křečka vystoupit správně.',
    cols: 16, rows: 10, start: [15, 3, true], goal: [0, 3], limit: 8, gold: 5, silver: 6,
    stock: { slide: 1, seesaw: 1, wheel: 1, lift: 1, plank: 4, bridge: 1 },
    fixtures: [fixed('block', 12, 3), fixed('pipe', 11, 4), fixed('bend', 8, 5), fixed('bridge', 4, 3)],
  },
  {
    name: 'Tři patra a půl', hint: 'Po žebříku na lávku, z pružiny na římsu. Pak se můžeš zhoupnout.',
    cols: 16, rows: 10, start: [0, 8], goal: [15, 5], limit: 8, gold: 5, silver: 6,
    stock: { ladder: 1, spring: 1, ramp: 1, seesaw: 1, plank: 3, bridge: 2 },
    fixtures: [fixed('bridge', 3, 6), fixed('plank', 7, 5), fixed('tunnel', 10, 4),
      fixed('plank', 7, 8), fixed('plank', 9, 8), fixed('block', 13, 7)],
  },
  {
    name: 'Mistrovská horská dráha', hint: 'S výtahem šetři tlapky. Z kopce je pak rozběhni na pořádný výšlap.',
    cols: 16, rows: 10, start: [0, 7], goal: [15, 3], limit: 10, gold: 7, silver: 8,
    stock: { wheel: 1, lift: 1, stairs: 1, ramp: 2, steep: 1, seesaw: 1, spring: 1, plank: 4 },
    fixtures: [fixed('plank', 4, 7), fixed('plank', 5, 7), fixed('plank', 7, 5), fixed('block', 8, 5),
      fixed('plank', 9, 5), fixed('bridge', 10, 4), fixed('plank', 11, 6), fixed('tunnel', 14, 3), fixed('plank', 14, 5)],
  },
  {
    name: 'Mistrovská cesta za semínkem', hint: 'Nahoru, doleva, pak ještě výš. Když se tlapky zamotají, ukaž si celou dráhu.',
    cols: 16, rows: 10, start: [15, 8, true], goal: [0, 1], limit: 10, gold: 7, silver: 8,
    stock: { ladder: 1, spring: 1, wheel: 1, lift: 1, ramp: 1, steep: 1, stairs: 1, plank: 4 },
    fixtures: [fixed('block', 13, 8), fixed('block', 11, 5), fixed('gap', 10, 6),
      fixed('tunnel', 9, 5), fixed('block', 6, 5), fixed('block', 3, 1), fixed('bridge', 2, 2)],
  },
];

export function challengeCourse(challenge) {
  return {
    cols: challenge.cols, rows: challenge.rows,
    tiles: [fixed('start', ...challenge.start), fixed('goal', ...challenge.goal), ...(challenge.fixtures || [])],
  };
}

export function starsFor(challenge, used) {
  return used <= challenge.gold ? 3 : used <= challenge.silver ? 2 : 1;
}

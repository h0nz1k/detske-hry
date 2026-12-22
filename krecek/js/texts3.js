// Words of worlds 11+ (Kostičkový svět, Pódium, Pláž): new personalities, speech
// bubbles, album moments and the tips after a failed try. They join the shared
// tables of texts.js as soon as this module is loaded (by worlds3.js).
import { TYPES, LINES, MOMENTS } from './texts.js';

const TYPES3 = {
  kotrmelec: { name: 'Kotrmelec', tip: 'Dělá kotrmelce! Pak se mu točí hlava – chyť ho.', fact: 'Na kostkách se naučil kotrmelec dopředu. Dozadu zatím jen omylem.' },
  tanecnik:  { name: 'Tanečník',  tip: 'Na každý čtvrtý úder se zastaví a zatančí si.', fact: 'Tančí i ve spánku. Pozná se to podle toho, jak mu cuká ocásek.' },
  surfar:    { name: 'Surfař',    tip: 'Běží vlnám naproti a sveze se na prkýnku.',     fact: 'Jeho prkýnko je ze slupky od semínka. Má na něm namalovaný blesk.' },
};

const LINES3 = {
  // ── Kostičkový svět ──
  grabKotrmelec: ['Ještě jeden kotrmelec!', 'Točí se mi hlava…', 'Hop a kotoul!'],
  roll:          ['Kotrmelec!', 'Hop, kotoul!', 'Koukej, co umím!'],
  cubeFound:     ['Jé, kostka mi utekla!', 'Prozradila mě kostka!', 'Kdo mi odkutálel úkryt?'],
  kychal:        ['Konfety! Letím!', 'Kýchal kýchl!', 'Mám v kožíšku konfety!'],
  kychalWarn:    ['Hep… hep…', 'Lechtá mě v nose!', 'Asi… asi kýchnu!'],
  kychalSneeze:  ['HEPČÍ! Konfety pro všechny!', 'Hepčí! Pardon!', 'Na zdraví mně!'],
  kychalHello:   ['Kuk! Já jsem Kýchal!', 'Ahoj! Nemáš kapesník?', 'Bác! Lekla ses?'],
  kychalStop:    ['Uf, to bylo o chlup!', 'Kýchnutí zahnáno!', 'Díky, už mě to přešlo.'],
  kychalMove:    ['Hop! Jinam!', 'Stěhujeme krabici!', 'Tady je lepší výhled.'],
  dark:          ['Kdo zhasnul?', 'Tma jako v krabici!', 'Kde jsou všichni?'],
  lantern:       ['Jé, světýlko!', 'Teď tě vidím!', 'Rozsvíceno!'],
  // ── Pódium ──
  dance:         ['Tanec!', 'Hop a póza!', 'Jsem socha s tanečkem!', 'Já jsem hvězda!'],
  grabTanecnik:  ['Nech mě dotančit!', 'Ještě jeden úder!', 'Tanči se mnou!'],
  groove:        ['Bum, bum, ťss!', 'Ten rytmus!', 'Tomu neodolám!'],
  crowd:         ['Jééé!', 'Ještě jednou!', 'Křečci, do toho!', 'Tleskáme!'],
  star:          ['Teď já!', 'Moje písnička!', 'Do pelíšku za potlesku!'],
  speaker:       ['BUM!', 'Moc nahlas!', 'Brum, brum!'],
  // ── Pláž ──
  wave:          ['Vlnaaa!', 'Jedu na vlně!', 'Mokré tlapky!', 'Fuj, slaná voda!'],
  grabSurfar:    ['Moje prkýnko!', 'Ještě jednu vlnu!', 'Surfovat je lepší!'],
  surf:          ['Juchů, vlna!', 'Surfuju!', 'Koukej, bez tlapek!'],
  crab:          ['Krab! Au!', 'Štíp! Pusť mě!', 'Krabí klepeta!'],
  crabSays:      ['Cvak, cvak!', 'Moje pláž!', 'Štípnu, štípnu!'],
  crabCalm:      ['Zahrabu se…', 'Dobře, dobře…', 'Jdu spinkat do písku.'],
  castle:        ['Hrad je můj!', 'Kuk z věže!', 'Písek v uších!'],
};

const MOMENTS3 = {
  m_kychal: { name: 'Konfetové kýchnutí', hint: 'V Kostičkovém světě bydlí Kýchal…', fact: 'Kýchal kýchl tak vesele, že měl křeček konfety v kožíšku ještě druhý den.' },
  m_socha:  { name: 'Taneční socha',      hint: 'Na Pódiu chyť křečka v taneční póze.', fact: 'Zatuhl v póze, jako by mu tleskalo celé pódium. Pak se zasmál a spadl.' },
  m_vlna:   { name: 'Na vlně',            hint: 'Na Pláži nech křečka svézt se na vlně.', fact: 'Vlna ho donesla až k hradu z písku. Prý to byla nejlepší jízda léta.' },
};

Object.assign(TYPES, TYPES3);
Object.assign(LINES, LINES3);
Object.assign(MOMENTS, MOMENTS3);

// Short banners of the worlds
export const W3_TEXT = {
  lightsOut: 'Zhasnuto!',
  allLit: 'Hurá, je světlo!',
  sneezeSoon: 'Pozor, kýchne!',
  bigBeat: 'Velký úder!',
  waveSoon: 'Vlna!',
  crabWarn: 'Pozor, krab!',
  starTurn: (n) => `Hvězda ${n}, jdeš na řadu!`,
};

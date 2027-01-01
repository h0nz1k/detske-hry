import { JUNGLE_ROOM, JUNGLE_LEVELS } from './worlds4.js';
import { CASTLE_ROOM, CASTLE_LEVELS } from './worlds5.js';
import { BAKERY_ROOM, BAKERY_LEVELS } from './worlds6.js';

// Level definitions: worlds (rooms) × 6 levels, an event level every 5 levels.
// Structures are listed by type only; the game lays them out on the floor
// so they fit any screen (see Game._layout).
//
// A new world = one more line in ROOMS, six more lines in L and one more row
// in TIMES (plus its wall and floor in rooms.js). Nothing else counts rooms
// or levels: the level select, the gates and the album follow these tables.

// stars: total stars needed to enter the room
export const ROOMS = [
  { id: 'pokoj',    name: 'Dětský pokoj',    stars: 0,  home: 'terrarium', hide: 'house', hideName: 'domeček' },
  { id: 'kuchyn',   name: 'Kuchyň',          stars: 7,  home: 'aquarium',  hide: 'box',   hideName: 'krabici' },
  { id: 'zahrada',  name: 'Zahrada',         stars: 17, home: 'terrarium', hide: 'pot',   hideName: 'květináč' },
  { id: 'koupelna', name: 'Koupelna',        stars: 28, home: 'aquarium',  hide: 'foam',  hideName: 'pěnu' },
  { id: 'vanoce',   name: 'Vánoční obývák',  stars: 40, home: 'terrarium', hide: 'gift',  hideName: 'dárek' },
  { id: 'puda',     name: 'Půda za tmy',     stars: 40, home: 'terrarium', hide: 'suitcase', hideName: 'kufr' },
  { id: 'dilna',    name: 'Dílna',           stars: 40, home: 'aquarium',  hide: 'bucket', hideName: 'kbelík' },
  { id: 'zima',     name: 'Zimní zahrada',   stars: 40, home: 'terrarium', hide: 'birdhouse', hideName: 'budku' },
  { id: 'obyvak',   name: 'Pes Bobík',       stars: 40, home: 'terrarium', hide: 'cushion', hideName: 'polštář' },
  { id: 'vesmir',   name: 'Vesmír',          stars: 40, home: 'rocket',    hide: 'crater', hideName: 'kráter' },
  // worlds 11+ (drawn in worlds3.js); tube: their own look of the tube
  { id: 'kostky',   name: 'Kostičkový svět', stars: 40, home: 'terrarium', hide: 'cube', hideName: 'kostku', tube: 'cubewall' },
  { id: 'podium',   name: 'Pódium',          stars: 40, home: 'aquarium',  hide: 'speaker', hideName: 'reproduktor' },
  { id: 'plaz',     name: 'Pláž',            stars: 40, home: 'terrarium', hide: 'castle', hideName: 'hrad z písku', tube: 'log' },
  JUNGLE_ROOM,
  CASTLE_ROOM,
  BAKERY_ROOM,
];
export const LEVELS_PER_ROOM = 6;

// Worlds still being built: never shown and never playable. A finished world moves
// from here into ROOMS (with its six levels); the last one ends with the grand finale.
export const PLANNED_ROOMS = [
  { id: 'more',    name: 'Podmořský svět' },
  { id: 'pout',    name: 'Pouť' },
  { id: 'dino',    name: 'Dinosauří údolí' },
  { id: 'duha',    name: 'Duhové nebe' },
];
export const WORLDS_TOTAL = ROOMS.length + PLANNED_ROOMS.length;
export const FINALE_LEVEL = WORLDS_TOTAL * LEVELS_PER_ROOM;

// ham: personalities (see texts.js TYPES); structs: 'hide' is the room's own
// hiding place (little house, cereal box, flower pot, foam pile, gift box)
const L = [
  // ── Dětský pokoj ──
  { ham: ['obyc'], speed: 0.45, structs: [], tutorial: true, hint: 'Chyť křečka a dones ho domů!' },
  { ham: ['obyc', 'spac'], speed: 0.6, structs: ['wheel'], hint: 'Spáč usne i v běhu. Chyť ho, než se vzbudí!' },
  { ham: ['obyc', 'jedlik', 'zvedavec'], speed: 0.7, structs: ['hide'], hint: 'Ťukni na domeček a křeček vykoukne!' },
  { ham: ['prevlek', 'obyc', 'spac'], speed: 0.75, structs: ['tube'], toys: 4, hint: 'Jeden křeček se převlékl za plyšáka!' },
  { ham: ['obyc', 'sprinter', 'spac', 'jedlik', 'zvedavec', 'obyc'], speed: 0.8, structs: ['wheel', 'hide'],
    event: 'escape', title: 'Velký útěk!', hint: 'Celá parta utekla naráz!' },
  { ham: ['utekar', 'sprinter', 'obyc', 'jedlik'], speed: 0.85, structs: ['wheel', 'hide', 'tube'], balls: 1,
    hint: 'Útěkář otvírá víko. Ťukni na domov a zavři ho!' },
  // ── Kuchyň ──
  { ham: ['jedlik', 'jedlik', 'obyc'], speed: 0.85, structs: ['hide'], crumbs: 5, hint: 'Jedlíci si cpou tvářičky drobky.' },
  { ham: ['sprinter', 'obyc', 'spac', 'zvedavec'], speed: 0.9, structs: ['tube'], pepper: true, crumbs: 2, hint: 'Pozor na rozsypaný pepř… hepčí!' },
  { ham: ['obyc', 'jedlik', 'utekar', 'sprinter'], speed: 0.9, structs: ['bridge', 'hide'], vacuum: 1, crumbs: 3, hint: 'Robot Vilda honí křečky. Ťukni na něj a vypne se.' },
  { ham: ['sprinter', 'obyc', 'jedlik', 'zvedavec', 'spac', 'obyc'], speed: 0.95, structs: ['tube'], vacuum: 2, crumbs: 3,
    event: 'vacuum', title: 'Vilda se zbláznil!', hint: 'Křečci se vozí na vysavači!' },
  { ham: ['jedlik', 'sprinter', 'zvedavec', 'spac', 'obyc'], speed: 1.0, structs: ['wheel', 'hide'], vacuum: 1, pepper: true, crumbs: 3 },
  { ham: ['utekar', 'jedlik', 'sprinter', 'obyc', 'zvedavec'], speed: 1.05, structs: ['wheel', 'tube', 'hide'], vacuum: 1, pepper: true, crumbs: 3 },
  // ── Zahrada ──
  { ham: ['obyc', 'zvedavec', 'spac'], speed: 0.95, structs: ['hide'], cat: 'zone', hint: 'Pst! Nenos křečky kolem spící kočky.' },
  { ham: ['sprinter', 'jedlik', 'obyc', 'zvedavec'], speed: 1.0, structs: ['bridge', 'tube'], cat: 'zone', crumbs: 2 },
  { ham: ['obyc', 'sprinter', 'jedlik', 'zvedavec', 'spac', 'obyc'], speed: 1.0, structs: ['hide', 'bridge'], cat: 'watch',
    event: 'cat', title: 'Kočka se probouzí!', hint: 'Když se kočka dívá, nikoho nenos!' },
  { ham: ['utekar', 'spac', 'sprinter', 'obyc', 'jedlik'], speed: 1.05, structs: ['wheel', 'hide'], cat: 'zone', balls: 1, crumbs: 2 },
  { ham: ['sprinter', 'sprinter', 'zvedavec', 'obyc', 'jedlik'], speed: 1.1, structs: ['hide', 'hide', 'tube'], cat: 'zone', crumbs: 2 },
  { ham: ['utekar', 'sprinter', 'jedlik', 'zvedavec', 'spac', 'obyc'], speed: 1.1, structs: ['wheel', 'bridge', 'hide'], cat: 'zone', balls: 1, crumbs: 2 },
  // ── Koupelna ──
  { ham: ['obyc', 'spac', 'zvedavec', 'jedlik'], speed: 1.0, structs: ['hide'], slippery: true, hint: 'Klouže to! Křečci po mokré podlaze bruslí.' },
  { ham: ['obyc', 'sprinter', 'jedlik', 'zvedavec', 'spac', 'obyc', 'obyc'], speed: 1.0, structs: ['hide', 'hide', 'hide'], slippery: true,
    event: 'foam', title: 'Pěnová párty!', hint: 'Křečci se schovali do pěny. Ťukej na ni!' },
  { ham: ['sprinter', 'sprinter', 'obyc', 'utekar', 'jedlik'], speed: 1.1, structs: ['tube', 'wheel'], slippery: true, crumbs: 2 },
  { ham: ['obyc', 'zvedavec', 'spac', 'jedlik', 'sprinter', 'obyc'], speed: 1.1, structs: ['hide', 'bridge'], slippery: true, balls: 2 },
  { ham: ['utekar', 'utekar', 'sprinter', 'obyc', 'jedlik', 'zvedavec'], speed: 1.15, structs: ['hide', 'wheel', 'tube'], slippery: true, balls: 1 },
  { ham: ['utekar', 'sprinter', 'sprinter', 'jedlik', 'zvedavec', 'spac', 'obyc'], speed: 1.15, structs: ['hide', 'hide', 'tube', 'bridge'], slippery: true, balls: 1, crumbs: 2 },
  // ── Vánoční obývák ──
  { ham: ['kral', 'obyc', 'spac', 'jedlik', 'zvedavec', 'sprinter'], speed: 1.05, structs: ['hide', 'wheel'],
    event: 'king', title: 'Královská návštěva!', hint: 'Král s korunkou musí domů první!' },
  { ham: ['prevlek', 'jedlik', 'sprinter', 'obyc', 'zvedavec', 'spac'], speed: 1.1, structs: ['hide', 'tube'], toys: 4, crumbs: 2, hint: 'Křečci se schovávají do dárků!' },
  { ham: ['kral', 'utekar', 'sprinter', 'obyc', 'jedlik', 'zvedavec'], speed: 1.15, structs: ['hide', 'bridge'], balls: 2 },
  { ham: ['sprinter', 'sprinter', 'jedlik', 'utekar', 'spac', 'obyc', 'zvedavec'], speed: 1.15, structs: ['hide', 'hide', 'wheel'], vacuum: 1, crumbs: 3 },
  { ham: ['kral', 'prevlek', 'utekar', 'sprinter', 'jedlik', 'zvedavec', 'spac'], speed: 1.2, structs: ['hide', 'tube', 'wheel'], toys: 3, balls: 1 },
  { ham: ['kral', 'prevlek', 'utekar', 'sprinter', 'sprinter', 'jedlik', 'zvedavec', 'spac', 'obyc'], speed: 1.2, structs: ['hide', 'hide', 'tube', 'wheel'], toys: 3, balls: 1, crumbs: 2,
    event: 'finale', title: 'Velké vánoční finále!', hint: 'Všichni naráz. Král jde první!' },
  // ── Půda za tmy ── dark: how big the circle of the flashlight is; moon: patches of
  // moonlight watched by the owl Hu-Hu ('move' = one beam wandering across the floor)
  { ham: ['obyc', 'spac', 'zvedavec'], speed: 0.95, structs: ['hide'], dark: 1, hint: 'Tma jako v pytli! Posviť si prstem na křečky.' },
  { ham: ['kouzelnik', 'obyc', 'jedlik', 'spac'], speed: 1.0, structs: ['hide', 'tube'], dark: 1, hint: 'Kouzelník zmizí a objeví se jinde. Chyť ho včas!' },
  { ham: ['obyc', 'sprinter', 'zvedavec', 'jedlik'], speed: 1.0, structs: ['hide', 'bridge'], dark: 1, moon: 1, hint: 'Sova Hu-Hu hlídá měsíční světlo. Nos křečky tmou!' },
  { ham: ['kouzelnik', 'sprinter', 'spac', 'obyc', 'jedlik'], speed: 1.05, structs: ['hide', 'wheel'], dark: 0.92, moon: 1, crumbs: 2 },
  { ham: ['obyc', 'sprinter', 'zvedavec', 'jedlik', 'spac', 'kouzelnik'], speed: 1.05, structs: ['hide', 'tube'], dark: 0.92, moon: 'move',
    event: 'moon', title: 'Úplněk na půdě!', hint: 'Měsíční světlo putuje. Počkej, až přejde!' },
  { ham: ['kouzelnik', 'utekar', 'sprinter', 'jedlik', 'zvedavec', 'spac'], speed: 1.1, structs: ['hide', 'hide', 'tube'], dark: 0.85, moon: 2, balls: 1 },
  // ── Dílna ── car: remote-control toy car (2 = racing); belt: conveyor belt (2 = fast)
  { ham: ['kopac', 'obyc', 'jedlik', 'spac'], speed: 1.05, structs: ['hide'], crumbs: 2, hint: 'Kopáč se zavrtá do pilin. Chyť ho, až vykoukne!' },
  { ham: ['obyc', 'sprinter', 'zvedavec', 'spac', 'jedlik'], speed: 1.1, structs: ['hide', 'bridge'], belt: 1, hint: 'Pás vozí křečky. Chytej je za jízdy!' },
  { ham: ['kopac', 'jedlik', 'sprinter', 'obyc', 'zvedavec'], speed: 1.1, structs: ['hide', 'tube'], car: 1, crumbs: 2, hint: 'Křečci se vozí v autíčku. Ťukni na něj a zastaví!' },
  { ham: ['kouzelnik', 'kopac', 'zvedavec', 'spac', 'obyc', 'sprinter'], speed: 1.15, structs: ['hide', 'wheel'], belt: 1, car: 1 },
  { ham: ['sprinter', 'sprinter', 'obyc', 'zvedavec', 'jedlik', 'kopac', 'spac'], speed: 1.15, structs: ['hide'], belt: 2, car: 2, crumbs: 2,
    event: 'race', title: 'Velká cena dílny!', hint: 'Autíčko jede naplno a všichni chtějí řídit!' },
  { ham: ['kouzelnik', 'kopac', 'utekar', 'sprinter', 'jedlik', 'zvedavec', 'spac', 'obyc'], speed: 1.2, structs: ['hide', 'hide', 'wheel'], belt: 1, car: 1, balls: 1 },
  // ── Zimní zahrada ── snow: footprints in the snow; magpie: 1 = occasional swoops, 2 = lively event
  { ham: ['maminka', 'obyc', 'spac', 'zvedavec'], speed: 1.0, structs: ['hide'], snow: true, hint: 'Sleduj stopy ve sněhu! Maminku chyť i s mláďaty.' },
  { ham: ['obyc', 'jedlik', 'sprinter', 'zvedavec'], speed: 1.05, structs: ['hide', 'bridge'], snow: true, magpie: 1, crumbs: 2, hint: 'Straka miluje lesklé věci. Ťukni na ni a uletí!' },
  { ham: ['dvojce', 'dvojce', 'obyc', 'spac'], speed: 1.05, structs: ['hide', 'tube'], snow: true, magpie: 1, hint: 'Dvojčata chodí pořád spolu. Dones obě domů!' },
  { ham: ['maminka', 'kopac', 'sprinter', 'jedlik', 'obyc'], speed: 1.1, structs: ['hide', 'wheel'], snow: true, magpie: 1, crumbs: 2 },
  { ham: ['maminka', 'dvojce', 'dvojce', 'sprinter', 'zvedavec', 'obyc'], speed: 1.1, structs: ['hide', 'hide'], snow: true, magpie: 2,
    event: 'magpie', title: 'Straka zlodějka!', hint: 'Straka dnes řádí! Chraň křečky i semínka!' },
  { ham: ['zlaty', 'maminka', 'dvojce', 'dvojce', 'utekar', 'spac'], speed: 1.15, structs: ['hide', 'tube', 'wheel'], snow: true, magpie: 1, balls: 1,
    hint: 'Zlatý křeček rozdává extra semínka!' },
  // ── Pes Bobík ── dog: 1 = friendly ball-chasing Bobík, 2 = birthday party event
  { ham: ['obyc', 'spac', 'zvedavec', 'jedlik'], speed: 1.0, structs: ['hide'], dog: 1,
    hint: 'Hoď Bobíkovi míček na druhou stranu! Můžeš ho i pohladit.' },
  { ham: ['maminka', 'obyc', 'sprinter', 'jedlik'], speed: 1.05, structs: ['hide', 'bridge'], dog: 1, crumbs: 2 },
  { ham: ['dvojce', 'dvojce', 'zvedavec', 'utekar'], speed: 1.1, structs: ['hide', 'tube'], dog: 1, balls: 1 },
  { ham: ['kouzelnik', 'maminka', 'sprinter', 'spac', 'obyc'], speed: 1.1, structs: ['hide', 'wheel'], dog: 1, crumbs: 2 },
  { ham: ['maminka', 'dvojce', 'dvojce', 'sprinter', 'jedlik', 'obyc'], speed: 1.15, structs: ['hide', 'hide'], dog: 2,
    event: 'bobik', title: 'Bobík má narozeniny!', hint: 'Bobík slaví a míček skáče všude! Odveď ho hodem!' },
  { ham: ['zlaty', 'dvojce', 'dvojce', 'kopac', 'utekar', 'sprinter', 'obyc'], speed: 1.18, structs: ['hide', 'tube', 'wheel'], dog: 1, balls: 1 },
  // ── Vesmír ── space: low-gravity floating hops; moonCat: 1 = calm, 2 = playful; ufo: tractor-beam saucer
  { ham: ['obyc', 'spac', 'zvedavec', 'jedlik'], speed: 0.95, structs: ['hide'], space: true,
    hint: 'Ve vesmíru se křečci vznášejí! Dones je do rakety.' },
  { ham: ['maminka', 'sprinter', 'obyc', 'zvedavec'], speed: 1.0, structs: ['hide', 'tube'], space: true, moonCat: 1,
    hint: 'Měsíční kočka ráda tlapká. Pohlaď ji, ať vrní!' },
  { ham: ['dvojce', 'dvojce', 'kouzelnik', 'jedlik'], speed: 1.05, structs: ['hide', 'bridge'], space: true, moonCat: 1, crumbs: 2 },
  { ham: ['maminka', 'kopac', 'utekar', 'sprinter', 'spac'], speed: 1.08, structs: ['hide', 'wheel'], space: true, moonCat: 1, balls: 1 },
  { ham: ['maminka', 'dvojce', 'dvojce', 'kouzelnik', 'sprinter', 'obyc'], speed: 1.1, structs: ['hide', 'hide'], space: true, moonCat: 2, ufo: true,
    event: 'spaceParty', title: 'Vesmírná párty!', hint: 'Létající talíř nadnáší křečky! Chytej je ve vzduchu!' },
  { ham: ['kral', 'zlaty', 'maminka', 'dvojce', 'dvojce', 'utekar', 'sprinter', 'spac'], speed: 1.12, structs: ['hide', 'tube', 'wheel'], space: true, moonCat: 1, balls: 1,
    event: 'spaceFinale', title: 'Velké vesmírné finále!', hint: 'Velké finále! Král Křeček nastupuje do rakety první!' },
  // ── Kostičkový svět ── hide = a toy cube (a tap knocks it aside), tube = the gap in the cube wall,
  // jack = Kýchal in his box; w3.lanterns: lights out, lanterns to light; tip: shown after a failed try
  { ham: ['obyc', 'kotrmelec', 'spac', 'zvedavec'], speed: 1.0, structs: ['hide', 'hide'],
    hint: 'Ťukni na kostku a odkutálí se. Kdo se za ní schoval?', tip: 'Ťukni na kostku, ať se odkutálí. Za ní čeká křeček!' },
  { ham: ['kotrmelec', 'obyc', 'jedlik', 'sprinter'], speed: 1.05, structs: ['hide', 'tube'], crumbs: 2,
    hint: 'Průlez v kostkové zdi je zkratka pro křečky!', tip: 'Počkej u průlezu ve zdi. Křeček vyleze na druhé straně.' },
  { ham: ['obyc', 'zvedavec', 'kotrmelec', 'jedlik'], speed: 1.05, structs: ['hide', 'jack'],
    hint: 'Kýchal kýchá konfety! Když se třese, ťukni na něj.', tip: 'Když se Kýchal třese, ťukni na něj a kýchnutí zmizí.' },
  { ham: ['kotrmelec', 'kotrmelec', 'sprinter', 'obyc', 'zvedavec'], speed: 1.1, structs: ['hide', 'hide', 'jack'], crumbs: 2,
    tip: 'Po kotrmelci se Kotrmelci točí hlava. Teď ho chyť!' },
  { ham: ['obyc', 'kotrmelec', 'sprinter', 'spac', 'jedlik', 'zvedavec'], speed: 1.05, structs: ['hide', 'hide'], dark: 0.7, w3: { lanterns: 4 },
    event: 'lightsOut', title: 'Zhasnuto!', hint: 'Někdo zhasnul! Ťukni na lampičky a rozsviť je.', tip: 'Nejdřív rozsviť lampičky. Za světla se křečci hledají líp!' },
  { ham: ['kotrmelec', 'utekar', 'sprinter', 'jedlik', 'zvedavec', 'spac'], speed: 1.12, structs: ['hide', 'tube', 'jack', 'wheel'], balls: 1,
    tip: 'Útěkář otvírá víko. Ťukni na domov a zavři ho!' },
  // ── Pódium ── w3.beat: the tempo of the beat (every 8th beat everybody strikes a dance pose);
  // w3.concert: the first hamsters are the stars, they go home in their order
  { ham: ['obyc', 'tanecnik', 'spac', 'zvedavec'], speed: 1.0, structs: ['hide', 'wheel'], w3: { beat: 1 },
    hint: 'Sleduj světýlka! Na velký úder všichni zatuhnou.', tip: 'Počkej na hvězdičku na zdi: na velký úder křečci zatuhnou.' },
  { ham: ['tanecnik', 'obyc', 'jedlik', 'sprinter'], speed: 1.05, structs: ['hide', 'bridge'], crumbs: 2, w3: { beat: 1 },
    hint: 'Tanečník si na každý čtvrtý úder zatančí.', tip: 'Když Tanečník tančí, stojí na místě. Teď ho chyť!' },
  { ham: ['tanecnik', 'sprinter', 'zvedavec', 'obyc'], speed: 1.1, structs: ['hide', 'hide'], w3: { beat: 1.15 },
    hint: 'Rychlejší rytmus! Velký úder přijde častěji.', tip: 'Z reproduktoru křečka vyklepe velký úder. Pak je snadný úlovek.' },
  { ham: ['tanecnik', 'tanecnik', 'utekar', 'jedlik', 'zvedavec'], speed: 1.1, structs: ['hide', 'wheel'], balls: 1, w3: { beat: 1 },
    tip: 'Útěkář otvírá víko. Ťukni na domov a zavři ho!' },
  { ham: ['obyc', 'jedlik', 'zvedavec', 'tanecnik', 'sprinter', 'spac'], speed: 1.05, structs: ['hide', 'bridge'], w3: { beat: 1, concert: 3 },
    event: 'concert', title: 'Velký koncert!', hint: 'Hvězdy jdou domů popořadě: jedna, dvě, tři!', tip: 'Nejdřív dones hvězdu s číslem 1. Pak seskočí další.' },
  { ham: ['kral', 'tanecnik', 'utekar', 'sprinter', 'jedlik', 'zvedavec', 'spac'], speed: 1.12, structs: ['hide', 'hide', 'wheel'], w3: { beat: 1.1 },
    tip: 'Král musí domů první. Chyť ho na velký úder!' },
  // ── Pláž ── w3.wave: seconds between waves (they carry hamsters along the shore);
  // w3.crab: the crab pinches a carried hamster free; w3.tide: high tide, the waves reach twice as far
  { ham: ['obyc', 'surfar', 'spac', 'zvedavec'], speed: 1.0, structs: ['hide', 'hide'], w3: { wave: 7 },
    hint: 'Pozor na vlny! Odnesou křečky po pláži.', tip: 'Vlna se ohlásí na moři. Chytej křečky mimo mokrý písek.' },
  { ham: ['surfar', 'obyc', 'jedlik', 'sprinter'], speed: 1.05, structs: ['hide', 'tube'], crumbs: 2, w3: { wave: 7 },
    hint: 'Surfař běží vlnám naproti!', tip: 'Surfař se sveze na vlně. Počkej, až ho vlna vyveze ven.' },
  { ham: ['obyc', 'zvedavec', 'surfar', 'jedlik'], speed: 1.05, structs: ['hide', 'bridge'], w3: { wave: 7.5, crab: 1 },
    hint: 'Krab štípe! S křečkem v ruce ho obejdi.', tip: 'Obejdi kraba obloukem, nebo na něj ťukni a zahrabe se.' },
  { ham: ['surfar', 'surfar', 'sprinter', 'obyc', 'zvedavec'], speed: 1.1, structs: ['hide', 'hide', 'tube'], crumbs: 2, w3: { wave: 7, crab: 1 },
    tip: 'Ťukni na kraba a on se na chvíli zahrabe do písku.' },
  { ham: ['obyc', 'surfar', 'sprinter', 'spac', 'jedlik', 'zvedavec'], speed: 1.05, structs: ['hide', 'hide'], w3: { wave: 5, tide: true },
    event: 'tide', title: 'Velký příliv!', hint: 'Příliv! Vlny dojdou daleko a chodí často.', tip: 'Při přílivu chytej křečky dole, u kraje pláže.' },
  { ham: ['surfar', 'kral', 'dvojce', 'dvojce', 'utekar', 'jedlik', 'sprinter'], speed: 1.12, structs: ['hide', 'tube', 'wheel'], balls: 1, w3: { wave: 6.5, crab: 1 },
    tip: 'Král musí domů první. Krab hlídá, obejdi ho!' },
  ...JUNGLE_LEVELS,
  ...CASTLE_LEVELS,
  ...BAKERY_LEVELS,
];

// Time limit and star thresholds in seconds [limit, 3 stars, 2 stars] —
// tuned from the simulation (kids-games-test/sim.js: bots with a slow, an
// average and a quick child's hands play every level). The limit is about
// twice what the average bot needs, so it is a nudge, never a wall.
// limit 0 = no limit.
const TIMES = [
  [0, 8, 16], [0, 11, 20], [0, 14, 26], [0, 15, 27], [75, 25, 46], [60, 16, 30],
  [60, 12, 22], [60, 16, 31], [60, 15, 30], [75, 26, 45], [65, 20, 35], [70, 20, 36],
  [60, 15, 29], [60, 18, 31], [95, 34, 62], [80, 23, 41], [75, 20, 44], [75, 26, 47],
  [60, 17, 32], [90, 36, 60], [60, 19, 33], [70, 24, 45], [80, 25, 49], [85, 28, 59],
  [75, 24, 45], [75, 25, 51], [75, 26, 46], [80, 31, 52], [85, 30, 61], [105, 40, 71],
  [60, 13, 28], [65, 16, 32], [65, 16, 34], [75, 20, 39], [100, 25, 53], [105, 27, 60],
  [60, 13, 27], [60, 16, 27], [65, 15, 31], [70, 19, 35], [80, 21, 40], [100, 25, 53],
  [60, 15, 28], [65, 14, 27], [65, 14, 26], [75, 18, 34], [85, 21, 38], [90, 20, 40],
  [60, 15, 25], [65, 14, 26], [70, 14, 27], [75, 18, 33], [85, 20, 38], [100, 23, 47],
  [65, 15, 28], [70, 15, 27], [70, 14, 25], [80, 18, 33], [90, 21, 39], [110, 26, 52],
  [65, 15, 28], [70, 15, 27], [70, 15, 28], [80, 18, 33], [95, 27, 48], [110, 23, 44],
  [65, 15, 28], [70, 15, 27], [70, 15, 27], [80, 18, 33], [95, 24, 45], [110, 26, 50],
  [65, 15, 28], [70, 15, 27], [70, 15, 28], [80, 18, 33], [95, 24, 45], [110, 28, 52],
];

export const MAX_LEVELS = L.length;

import { SECRETS3 } from './texts-secrets.js';

// Two discoverable secret bonus levels (played via id 's1' / 's2', kept separate
// from MAX_LEVELS so regular progression stays untouched). `num` is only their layout
// seed: it keeps their look and is never a level number (levels 61, 62 are regular ones).
export const SECRET_LEVELS = [
  {
    id: 's1', num: 61, badge: 'T1', roomId: 'pokoj',
    name: 'Svět vzhůru nohama!',
    riddle: 'V Zimní zahradě stojí sněhulák. Co se stane, když na něj třikrát ťukneš?',
    ham: ['obyc', 'sprinter', 'zvedavec', 'dvojce', 'dvojce'],
    speed: 1.0, structs: ['hide', 'wheel'], hideSkin: 'picture', upsideDown: true,
    event: 'secret1', title: 'Svět vzhůru nohama!',
    hint: 'Všechno je naopak! Nos křečky dolů do pelíšku!',
    times: [90, 22, 42],
  },
  {
    id: 's2', num: 62, badge: 'T2', roomId: 'zahrada',
    name: 'Obr Křeček!',
    riddle: 'Získej všechny tři hvězdičky v každé úrovni Zimní zahrady (43–48).',
    ham: ['jedlik', 'zlaty', 'obyc', 'zvedavec'],
    giantIndex: 0, speed: 1.0, structs: ['hide', 'bridge'], crumbs: 3,
    event: 'secret2', title: 'Obr Křeček!',
    hint: 'Jeden křeček snědl obří slunečnici! Dones obra domů!',
    times: [85, 20, 38],
  },
  ...SECRETS3,   // T3–T12: defined in texts-secrets.js, played by secrets3.js
];

export function roomIndexOf(n) { return Math.floor((n - 1) / LEVELS_PER_ROOM); }

export function isSecretUnlocked(id, progress) {
  if (progress && Array.isArray(progress.secrets) && progress.secrets.includes(id)) return true;
  if (id === 's2' && progress && progress.levelStars) {
    // 3 stars on every level of World 8 (43–48)
    for (let k = 43; k <= 48; k++) if ((progress.levelStars[k] || 0) < 3) return false;
    return true;
  }
  // the grand party opens once every other secret level has been finished
  if (id === 's12' && progress && progress.levelStars) return SECRET_LEVELS.every(s => s.id === id || progress.levelStars[s.id] > 0);
  return false;
}

const _cache = {};
export function getLevel(n) {
  if (typeof n === 'string') {
    // (own cache key: the string '61' must never hit the cached level 61)
    const key = 'id:' + n;
    if (_cache[key]) return _cache[key];
    const d = SECRET_LEVELS.find(s => s.id === n);
    if (!d) return getLevel(1);
    const room = ROOMS.find(r => r.id === d.roomId) || ROOMS[0];
    const [limit, s3, s2] = d.times;
    return _cache[key] = {
      n: d.id, num: d.num, badge: d.badge, secret: true, room,
      ham: d.ham, hamsterCount: d.ham.length, hamsterSpeed: d.speed,
      timeLimit: limit || null, s3, s2,
      structures: d.structs.map(s => (s === 'hide' ? 'house' : s)),
      toys: d.toys || 0, balls: d.balls || 0, vacuum: d.vacuum || 0, cat: d.cat || null,
      pepper: !!d.pepper, crumbs: d.crumbs || 0, slippery: !!d.slippery,
      dark: d.dark || 0, moon: d.moon || 0, car: d.car || 0, belt: d.belt || 0,
      snow: !!d.snow, magpie: d.magpie || 0, dog: d.dog || 0,
      space: !!d.space, moonCat: d.moonCat || 0, ufo: !!d.ufo,
      upsideDown: !!d.upsideDown, giantIndex: d.giantIndex ?? -1, hideSkin: d.hideSkin || null,
      event: d.event || null, title: d.title || null, hint: d.hint || null, tutorial: false,
      hasLid: d.ham.includes('utekar'), homeType: d.home || room.home,
      coinInterval: 4, bonusChance: 0.45,
      ...(d.sx ? { sx: d.sx } : {}), ...(d.w3 ? { w3: d.w3 } : {}), ...(d.tip ? { tip: d.tip } : {}),
    };
  }
  n = Math.max(1, Math.min(MAX_LEVELS, n));
  if (_cache[n]) return _cache[n];
  const d = L[n - 1], room = ROOMS[roomIndexOf(n)], [limit, s3, s2] = d.times || TIMES[n - 1];
  // coins and bonuses get livelier up to level 30 and stay there (the first
  // thirty levels keep their pace no matter how many worlds follow)
  const t = Math.min(1, (n - 1) / 29);
  return _cache[n] = {
    n, num: n, room,
    ham: d.ham, hamsterCount: d.ham.length, hamsterSpeed: d.speed,
    timeLimit: limit || null, s3, s2,
    structures: d.structs.map(s => (s === 'hide' ? 'house' : s)),
    toys: d.toys || 0, balls: d.balls || 0, vacuum: d.vacuum || 0, cat: d.cat || null,
    pepper: !!d.pepper, crumbs: d.crumbs || 0, slippery: !!d.slippery,
    dark: d.dark || 0, moon: d.moon || 0, car: d.car || 0, belt: d.belt || 0,
    snow: !!d.snow, magpie: d.magpie || 0, dog: d.dog || 0,
    space: !!d.space, moonCat: d.moonCat || 0, ufo: !!d.ufo,
    upsideDown: !!d.upsideDown, giantIndex: d.giantIndex ?? -1,
    event: d.event || null, title: d.title || null, hint: d.hint || null, tutorial: !!d.tutorial,
    hasLid: d.ham.includes('utekar'), homeType: room.home,
    coinInterval: 6 - 2.5 * t, bonusChance: n < 3 ? 0 : 0.25 + 0.3 * t,
    // worlds 11+: their own mechanics (see worlds3.js) and a tip for a failed try
    ...(d.w3 ? { w3: d.w3 } : {}), ...(d.w4 ? { w4: d.w4 } : {}), ...(d.w5 ? { w5: d.w5 } : {}), ...(d.w6 ? { w6: d.w6 } : {}), ...(d.tip ? { tip: d.tip } : {}),
  };
}

// "Hrát!" continues with the first open level that has no stars yet (never a secret one)
export function nextLevel(progress) {
  let last = 1;
  for (let n = 1; n <= MAX_LEVELS; n++) {
    if (!isUnlocked(n, progress)) break;
    last = n;
    if (!progress.levelStars[n]) return n;
  }
  return last;
}

export function totalStars(progress) {
  let s = 0;
  for (const k in progress.levelStars) s += progress.levelStars[k] || 0;
  return s;
}

// A level is open when the previous one is finished and its room has enough stars
export function isUnlocked(n, progress) {
  if (typeof n === 'string') return isSecretUnlocked(n, progress);
  if (n === 1) return true;
  if (n > MAX_LEVELS) return false;
  if (!progress.levelStars[n - 1]) return false;
  return totalStars(progress) >= ROOMS[roomIndexOf(n)].stars;
}

// Why a room is still closed: { stars: how many are missing } or { level: the
// one to finish first }; null when its first level can be played
export function roomGate(ri, progress) {
  const first = ri * LEVELS_PER_ROOM + 1;
  const missing = ROOMS[ri].stars - totalStars(progress);
  if (missing > 0) return { stars: missing };
  if (first > 1 && !progress.levelStars[first - 1]) return { level: first - 1 };
  return null;
}

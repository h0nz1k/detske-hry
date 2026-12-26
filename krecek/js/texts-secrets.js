// Secret levels T3–T12: their definitions, riddles and every word they say.
// Plain data (no drawing, no imports): levels.js reads SECRETS3, secrets3.js the rest
// (it also adds the lines and the album moment to the shared tables of texts.js).
// `num` is only the layout seed (never a level number); sx: the one changed rule (see secrets3.js).
// times: [limit, 3 stars, 2 stars] in seconds, from the simulation (kids-games-test/secrets/sim-secrets.js:
// the bots of sim.js with a slow, an average and a quick child's hands, taught every rule).
export const SECRETS3 = [
  {
    id: 's3', num: 301, badge: 'T3', roomId: 'kuchyn',
    name: 'Malinkatí křečci',
    riddle: 'V Kuchyni visí hodiny. Co se stane, když na ně třikrát ťukneš?',
    ham: ['obyc', 'jedlik', 'zvedavec', 'spac', 'sprinter'],
    speed: 0.8, structs: [], crumbs: 3, sx: { mode: 'tiny' },
    event: 'secret3', title: 'Malinkatí křečci!',
    hint: 'Křečci se scvrkli! Hledej je lupou.',
    tip: 'Jeď lupou po podlaze. Malinké křečky chytíš stejně snadno jako velké.',
    times: [90, 16, 30],
  },
  {
    id: 's4', num: 302, badge: 'T4', roomId: 'koupelna',
    name: 'Kachní plavba',
    riddle: 'V Koupelně plave ve vaně gumová kachnička. Ťukni na ni třikrát!',
    ham: ['obyc', 'spac', 'zvedavec', 'sprinter', 'obyc'],
    speed: 1.0, structs: [], sx: { mode: 'ducks' },
    event: 'secret4', title: 'Kachní plavba!',
    hint: 'Křečci plují na kachničkách. Zvedni je z nich!',
    tip: 'Kachničky plují pomalu. Počkej si na ně blízko domečku.',
    times: [90, 16, 28],
  },
  {
    id: 's5', num: 303, badge: 'T5', roomId: 'zahrada',
    name: 'Noc světlušek',
    riddle: 'V Zahradě sedí na budce ptáček. Třikrát na něj ťukni.',
    ham: ['obyc', 'zvedavec', 'jedlik', 'spac', 'sprinter'],
    speed: 0.9, structs: ['hide'], crumbs: 2, sx: { mode: 'fireflies', n: 6 },
    event: 'secret5', title: 'Noc světlušek!',
    hint: 'Je tma! Ťukni na světlušku a rozsvítí se.',
    tip: 'Nejdřív rozsviť světlušky. Křečka ve světle chytíš snadno.',
    times: [100, 22, 42],
  },
  {
    id: 's6', num: 304, badge: 'T6', roomId: 'vanoce',
    name: 'Ve sněžítku',
    riddle: 'Na vánočním stromku svítí hvězda. Ťukni na ni třikrát!',
    ham: ['obyc', 'jedlik', 'zvedavec', 'sprinter', 'spac'],
    speed: 1.0, structs: ['hide'], sx: { mode: 'globe', every: 11 },
    event: 'secret6', title: 'Ve sněžítku!',
    hint: 'Jsme ve sněžítku! Po zatřesení všichni sklouznou.',
    tip: 'Po zatřesení se křečkům točí hlava. To je chvíle pro tebe!',
    times: [100, 21, 34],
  },
  {
    id: 's7', num: 305, badge: 'T7', roomId: 'puda',
    name: 'Stínové divadlo',
    riddle: 'Na Půdě svítí v kulatém okně měsíc. Třikrát na něj ťukni.',
    ham: ['obyc', 'zvedavec', 'sprinter', 'spac', 'obyc'],
    speed: 0.95, structs: [], sx: { mode: 'shadow' },
    event: 'secret7', title: 'Stínové divadlo!',
    hint: 'Vidíš jen stíny! Který z nich je křeček?',
    tip: 'Křeččí stín se hýbe. Konvice, pantofel a kaktus stojí na místě.',
    times: [90, 17, 33],
  },
  {
    id: 's8', num: 306, badge: 'T8', roomId: 'dilna',
    name: 'Stroj na čas',
    riddle: 'V Dílně visí nářadí. Ťukni na kladivo, pak na pilu a nakonec na klíč.',
    ham: ['sprinter', 'obyc', 'zvedavec', 'obyc', 'jedlik'],
    speed: 1.9, structs: [], sx: { mode: 'lever', slow: 5.5, charge: 5.5 },
    event: 'secret8', title: 'Stroj na čas!',
    hint: 'Křečci jsou jako blesk! Zatáhni za páku a zpomalí.',
    tip: 'Ťukni na páku a chytej, dokud je čas pomalý. Pak počkej na nabití.',
    times: [110, 21, 42],
  },
  {
    id: 's9', num: 307, badge: 'T9', roomId: 'obyvak',
    name: 'Bobíkův sen',
    riddle: 'Pes Bobík miluje hlazení. Pohlaď ho pětkrát v jedné úrovni.',
    ham: ['obyc', 'spac', 'zvedavec', 'sprinter', 'obyc'],
    speed: 0.9, structs: [], sx: { mode: 'dream' },
    event: 'secret9', title: 'Bobíkův sen!',
    hint: 'Polož křečka Bobíkovi na záda. Odnese ho domů!',
    tip: 'Domeček je vysoko v oblacích. Křečka tam donese jen Bobík.',
    times: [100, 15, 27],
  },
  {
    id: 's10', num: 308, badge: 'T10', roomId: 'vesmir', home: 'terrarium',
    name: 'Malá planeta',
    riddle: 'Ve Vesmíru letí planeta s prstencem. Ťukni na ni třikrát!',
    ham: ['obyc', 'zvedavec', 'sprinter', 'spac', 'obyc'],
    speed: 1.0, structs: [], sx: { mode: 'planet' },
    event: 'secret10', title: 'Malá planeta!',
    hint: 'Křečci běhají dokola! Domeček je nahoře.',
    tip: 'Planeta je kulatá. Křečka vezmi odkudkoli a táhni ho rovnou nahoru.',
    times: [90, 14, 26],
  },
  {
    id: 's11', num: 309, badge: 'T11', roomId: 'kostky',
    name: 'Dominová dráha',
    riddle: 'Kýchal v Kostičkovém světě chce kýchnout. Zastav ho třikrát v jedné úrovni.',
    ham: ['obyc', 'kotrmelec', 'zvedavec', 'sprinter'],
    speed: 1.0, structs: [], sx: { mode: 'domino' },
    event: 'secret11', title: 'Dominová dráha!',
    hint: 'Ťukni na první kostku a domino shodí úkryty!',
    tip: 'Ťukni na kostku s hvězdou. Když se křečci zase schovají, postav domino znovu.',
    times: [100, 16, 29],
  },
  {
    id: 's12', num: 310, badge: 'T12', roomId: 'podium',
    name: 'Velká tajná oslava',
    riddle: 'Dohraj všech jedenáct ostatních tajných úrovní.',
    ham: ['tanecnik', 'kouzelnik', 'kopac', 'jedlik', 'surfar', 'kotrmelec', 'zlaty', 'maminka'],
    speed: 1.0, structs: [], w3: { beat: 1 }, sx: { mode: 'party' },
    event: 'secret12', title: 'Velká tajná oslava!',
    hint: 'Tajný průvod! Vybírej křečky rovnou z řady.',
    tip: 'Průvod chodí dokola a na velký úder se zastaví. Tehdy se chytá nejlíp.',
    times: [110, 24, 43],
  },
];

// What the riddle things say when they are tapped: the first tap, the second one (a promise that
// more is coming) and what they say once the secret is known.
export const FIND_TEXT = {
  clock:  { one: 'Tik… ťak… kdo mě lechtá?', two: 'Ještě jednou a odbiju tajemství!', again: ['Tik ťak! Tajemství už znáš.', 'Kuku! Je čas na semínko.', 'Bim, bam! Jdu přesně.'] },
  duck:   { one: 'Kvák! To šimrá!', two: 'Kvák, kvák! Ještě jednou a vyplujeme!', again: ['Kvák! Plavba už čeká.', 'Kvák? Mýdlo nejím.', 'Kvák! Kapitán na palubě.'] },
  bird:   { one: 'Píp? Kdo mě budí?', two: 'Píp, píp! Ještě jednou a něco ti zazpívám!', again: ['Píp! Noc světlušek už znáš.', 'Čim, čim, čimčarara!', 'Píp! Dobrou noc, zahrado.'] },
  star:   { one: 'Cink! Svítím nejvíc ze všech.', two: 'Cink, cink! Ještě jednou a zatřesu se!', again: ['Cink! Sněžítko už znáš.', 'Cink! Šťastné a chlupaté!', 'Bliky, blik!'] },
  moon:   { one: 'Uááá… kdo mě budí?', two: 'Ještě jedno ťuknutí a rozsvítím divadlo!', again: ['Divadlo stínů už znáš.', 'Dobrou noc, křečci.', 'Uááá… svítím, svítím.'] },
  planet: { one: 'Vrrr! Točí se mi prstenec.', two: 'Ještě jednou a přitáhnu tě blíž!', again: ['Malou planetu už znáš.', 'Vrrr! Kroužím dál.', 'Pozdrav z oběžné dráhy!'] },
  hammer: { ok: 'Ťuk! Kladivo sedí. Co přijde potom?', again: ['Ťuk, ťuk!', 'Buch! Hřebík nikde.'] },
  saw:    { ok: 'Vrz, vrz! Ještě jedno nářadí!', again: ['Vrz, vrz!', 'Řežu, řežu polínko.'] },
  wrench: { again: ['Cvak! Šroubek drží.', 'Utahuju, povoluju.'] },
  wrong:  ['Kdepak! Stroj se skládá jinak.', 'Špatné pořadí. Zkus to od kladiva!', 'Skříp! Tohle do sebe nezapadá.'],
  bobik:  (n, of) => `Bobík vrní blahem: ${n} z ${of}`,
  bobikSoon: 'Hlaď dál, Bobíkovi se klíží oči…',
  kychal: (n, of) => `Zahnané kýchnutí: ${n} ze ${of}`,
  kychalSoon: 'Ještě chvíli a Kýchal ti něco prozradí!',
  unlocked: 'Tajná úroveň odemčena!',
};

// Level select and result screens
export const SECRET_UI = {
  count: (n, of) => `Objeveno ${n} z ${of}`,
  locked: (n) => `Tajná úroveň ${n}`,
  opened: (name) => `Odemkla se tajná úroveň: ${name}${/[!?.]$/.test(name) ? '' : '!'}`,
  play: 'Hrát tajnou úroveň',
  allFound: 'Všechna tajemství objevena! V albu čeká kartička Lovec tajemství.',
};

export const LINES_S = {
  // ── Malinkatí křečci ──
  tiny:      ['Ta lžíce je jako skluzavka!', 'Kdo zvětšil sušenku?', 'Jsem malý, ale šikovný!', 'Drobek větší než já. Sen!', 'Haló, tady dole!', 'Hrnek? To je koupaliště!'],
  tinyGrab:  ['Vidíš mě tou lupou?', 'Jé, obří prst!', 'Opatrně, jsem kapesní!', 'Zvětši mě ještě!'],
  // ── Kachní plavba ──
  duck:      ['Plnou parou vpřed!', 'Kapitán Křeček hlásí: mokro!', 'Kachničko, doleva!', 'Neumím plavat, umím se vézt.', 'Ahoj, námořníci!', 'Vidím pevninu! Vlastně mýdlo.'],
  duckBump:  ['Ťuk! Pardon, kachno.', 'Srážka lodí!', 'Kdo tu řídí?'],
  splash:    ['Žbluňk! Zpátky na palubu!', 'Brr, mokré tlapky!', 'Muž přes palubu! Tedy křeček.'],
  quack:     ['Kvák!', 'Kvák? Kde mám námořníka?', 'Kvák, volná kajuta!', 'Kvák! Jedu naprázdno.'],
  // ── Noc světlušek ──
  night:     ['Kdo zhasnul zahradu?', 'Vidím jen svůj čumáček.', 'Světluško, posviť mi na semínko!', 'Ve tmě jsem neviditelný ninja.', 'Bojím se tmy. Trošičku.'],
  lit:       ['Jé, světlo! Schovka skončila.', 'Kdo rozsvítil?', 'Teď je mě vidět, že jo?'],
  firefly:   ['Blik! Svítím ti.', 'Blik, blik! Kdo se bojí tmy?', 'Jsem lampička s křidélky.', 'Blik! Baterky nepotřebuju.'],
  // ── Ve sněžítku ──
  globe:     ['Jééé, zemětřesení!', 'Kdo třese naším světem?', 'Točí se mi sníh i hlava!', 'Ještě jednou! Ne, radši ne.', 'Mám sníh až za ušima.', 'Kloužu a nemám brusle!'],
  // ── Stínové divadlo ──
  shadow:    ['Jsem strašidelný stín! Bu!', 'Hádej, kdo jsem.', 'Můj stín má větší uši než já.', 'Dnes hraju hlavní roli.', 'Pst, jsem jen stín konvice.'],
  shadowOut: ['Opona! Prozrazen!', 'Jé, mám zase barvy!', 'Byl jsem dobrý stín, že jo?'],
  // ── Stroj na čas ──
  fastSay:   ['Víííím!', 'Jsem rychlejší než můj stín!', 'Kdo mi nalil kakao do misky?', 'Brzdy? Neznám!', 'Fíííí!'],
  slowSay:   ['Pooomaaaluuu…', 'Běžííím… jaaakooo… v meeeduuu…', 'Kdo zastavil čas?', 'Moje nohy usnuly!', 'Tooo… neee…'],
  // ── Bobíkův sen ──
  dream:     ['Tenhle mráček chutná jako vata.', 'Zdá se mi to, nebo létám?', 'Pst, Bobík spí. A já v jeho snu.', 'Ve snu mám křídla. Skoro.', 'Kdo mi načechral podlahu?'],
  dreamRide: ['Hyjé, Bobíku!', 'Nejměkčí taxi na světě.', 'Bobíku, u mráčku doleva!', 'Vezu se jako král.', 'Držím se za ucho!'],
  // ── Malá planeta ──
  planet:    ['Běžím a běžím a jsem zase tady!', 'Hlavou dolů! Nebo nahoru?', 'Tahle planeta je moje kolečko.', 'Kdo ukradl rohy?', 'Obíhám, tedy jsem.', 'Dole mi nepadá čepice!'],
  planetBump: ['Pardon, jednosměrka!', 'Ťuk! Otáčím to.', 'Tady se předbíhat nedá.'],
  // ── Dominová dráha ──
  dominoOut: ['Jé, spadla mi zeď!', 'Kdo shodil moji schovávačku?', 'Cvak, cvak, cvak… a jsem venku.', 'Domino mě prozradilo!', 'To byl ale rachot!'],
  dominoHide: ['Honem se schovat!', 'Staví se znovu? Schovám se líp!', 'Tentokrát mě nenajdeš!'],
  // ── Velká tajná oslava ──
  parade:    ['Levá, pravá, semínko!', 'Mávejte, jsem slavný!', 'Tajná oslava, tajný dort!', 'Kdo nese konfety?', 'Průvod nezastavíš!', 'Pochodem v chod, tlapky hop!', 'Tohle je nejlepší tajemství!'],
};

export const MOMENTS_S = {
  m_tajemstvi: { name: 'Lovec tajemství', hint: 'Objev všech dvanáct tajných úrovní.', fact: 'Dvanáct tajemství a žádné neuniklo. Křečci ti za to ušili medaili ze slupek.' },
};

// Short labels inside the secret levels
export const SX_TEXT = {
  surprise: (name) => `Překvapení: ${name}`,
  dominoGo: 'Ťukni!',
  dominoDone: 'Domino!',
  dominoAgain: 'Postavit znovu',
  dominoUp: 'Domino stojí. Ťukni znovu!',
  dominoCube: ['Mě shodí jen domino!', 'Ťukni na kostku s hvězdou.', 'Jsem těžká. Pošli na mě domino!'],
  dogSays: ['Haf… chrr… vezu!', 'Ve snu jsem pošťák.', 'Chrr… další pasažér?', 'Haf! Nastupovat!'],
  dogPet: ['Chrr… drbej dál…', 'Haf… to je sen!', 'Vrtím ocasem i ve spaní.'],
  dogOnly: 'Do domečku vozí jen Bobík!',
  dogBusy: 'Bobík má plná záda. Chvilku počkej!',
  dogHere: 'Sem!',
  leverPull: 'Cvak! Čas se vleče.',
  leverWait: 'Ještě se nabíjím!',
  leverReady: 'Nabito!',
  leverLabel: 'Páka',
  props: {
    teapot:  ['Jsem konvice. Nejsem křeček, čestné slovo!', 'Píííp! Čaj je hotový.', 'Mám hubičku, ne čumáček.'],
    slipper: ['Jsem pantofel. Voním po sýru.', 'Nešlapat, jen nazouvat!', 'Hledáš druhý do páru?'],
    cactus:  ['Au! Vlastně: au ty!', 'Jsem kaktus. Chlupatý, ale pichlavý.', 'Hladit jen očima.'],
    wool:    ['Jsem klubíčko. Křeček spí jinde.', 'Koulím se, ale nechrápu.', 'Nerozmotávat, prosím.'],
  },
  shakeSoon: 'Pozor, třesu sněžítkem!',
  shakeNow: 'Třes, třes!',
};

// All the words: speech bubbles, hamster personalities, titles, fun facts.

export const HAMSTER_NAMES = [
  'Pepiček','Šmíša','Bubli','Kulička','Chlupka','Brambůrek',
  'Fuzík','Puntík','Mrněk','Flíček','Bambulka','Pampuška',
  'Křupka','Šedivák','Knedlík','Bílásek','Mazlík','Chlupatec',
  'Mrousek','Oříšek',
];

// The grey (sapphire) hamster always has this name; the other names never use it.
export const GREY_NAME = 'Semínko';
export const GREY_VARIANT = 'sapphire';

// Personalities. `tip` is shown on the card, `fact` in the album.
export const TYPES = {
  obyc:     { name: 'Kliďas',         tip: 'Nikam nespěchá. Většinou.',                 fact: 'Jeho životní motto: „Kdo si počká, ten se dočká semínka.“' },
  spac:     { name: 'Spáč',           tip: 'Usne i v běhu. Chyť ho, než se vzbudí!',    fact: 'Umí usnout ve stoje, vsedě, v kolečku i uprostřed věty.' },
  jedlik:   { name: 'Jedlík',         tip: 'Cpe si tvářičky. S plnými je pomalejší.',   fact: 'Do tvářiček se mu vejde víc semínek, než sám váží. Skoro.' },
  sprinter: { name: 'Sprintér',       tip: 'Bleskově vyrazí… a pak funí.',              fact: 'Trénuje na olympiádu. Disciplína: útěk na sto centimetrů.' },
  zvedavec: { name: 'Zvědavec',       tip: 'Přijde se podívat k tvému prstu.',          fact: 'Musí očichat úplně všechno. Dvakrát. Pro jistotu.' },
  utekar:   { name: 'Útěkář',         tip: 'Umí otevřít víko! Ťukni na domov a zavři.', fact: 'Zámky, víka, zipy… nic ho nezastaví. Jen dobré semínko.' },
  prevlek:  { name: 'Mistr převleků', tip: 'Schovává se mezi hračkami.',                fact: 'Jeho brýle s knírkem ještě nikdy nikoho neoklamaly. On si myslí opak.' },
  kral:     { name: 'Král Křeček I.', tip: 'Jde domů první. Ostatní až po něm!',        fact: 'Vládne celému teráriu. Hlavně misce se semínky.' },
  kouzelnik: { name: 'Kouzelník',     tip: 'Čáry máry… a je jinde! Chyť ho, než dočaruje.', fact: 'Umí nechat zmizet semínko. Nejčastěji ve vlastní tvářičce.' },
  kopac:    { name: 'Kopáč',          tip: 'Zavrtá se a vykoukne jinde. Chyť ho nahoře!', fact: 'Hledá poklad. Zatím vykopal knoflík, dvě piliny a vlastní ocásek.' },
  maminka:  { name: 'Maminka',        tip: 'Mláďátka jdou za ní. Chyť maminku a jdou s ní!', fact: 'Má oči i vzadu na hlavičce. Žádné mrně se jí ještě neztratilo.' },
  dvojce:   { name: 'Dvojčata',       tip: 'Chodí pořád ve dvojici. Dones obě domů!', fact: 'Nikdo neví, které je které. Ani ony samy, ale smějí se tomu.' },
  lianar:   { name: 'Lianář', tip: 'Chyť ho v nejnižším bodě zhoupnutí!', fact: 'Nejdřív se houpal na stéble. Když vyrostlo semínko, pořídil si liánu.' },
  straspytel: { name: 'Strašpytel', tip: 'Po „Baf!“ ztuhne jako socha. Teď ho chyť!', fact: 'Bojí se duchů, hodin i vlastního stínu. Nejvíc ale prázdné misky.' },
  mlsoun:   { name: 'Mlsoun', tip: 'Jde po drobečkách. Když si sedne a mlsá, neuteče!', fact: 'Tvrdí, že drobečky jen uklízí. Do pusy. Ať je v cukrárně čisto.' },
  zlaty:    { name: 'Zlatý křeček',   tip: 'Třpytí se a rozdává extra semínka!',        fact: 'Všude, kudy běží, padají zlatá semínka. Prý má kapsy v kožíšku.' },
};

// Speech bubbles — short, kind, silly. Picked at random per situation.
export const LINES = {
  grab: [
    'Pusť mě, jsem ninja!', 'Já jen na chvilku!', 'Tohle není útěk, to je výlet!', 'Hele, vysoko!',
    'Já nic, já křeček.', 'Lechtá to!', 'Jééé, letím!', 'Ještě jsem nedoběhal!', 'Máte tu semínka?',
    'A sakra.', 'Tak jo, vyhrálas.', 'Jsem jen velká myš. Ne, počkat…', 'Kdopak mě chytil?', 'Jé, to jsi ty!',
  ],
  liana: ['Já se jen větrám!', 'Další zastávka: semínko!', 'Pozor, letí chlupatá šiška!', 'Kdo mi rozkýval džungli?',
    'V kapse mám svačinu. Dole v kapse!', 'Křečku, drž se! Aha, to jsem já.', 'To je výhled! Vidím i vlastní tlapky.'],
  straspytel: ['Já se nebojím. Jen se mi klepou fousky.', 'Byl to duch? Nebo moje bříško?', 'Schovám se za tebe, ty jsi větší!', 'Kdo zhasl? Aha, to jsem zavřel oči.',
    'Ten stín mě sleduje! Jo tak, to je můj.', 'Statečný budu zítra. Dneska mám volno.', 'Neviděl mě nikdo? Výborně, to byl plán.'],
  mlsoun: ['Jen ochutnávám. Už podvacáté.', 'Ten větrník na mě mrkl první!', 'Drobeček k drobečku a je z toho svačina.', 'Mmm… teď nemůžu utíkat, mlsám.',
    'Cukr mám jen na fouskách. A na bříšku. A všude.', 'Kdo najde drobeček, ten ho sní. Tak zní zákon.', 'Dietu držím pevně. V obou tlapkách.'],
  pet:        ['To lechtá!', 'Ještě podrbat!', 'Mňam, pohlazení!', 'Tady jsem!', 'Hihi, za ouškem!', 'Kdopak mě hladí?'],
  grabSpac:   ['Chrrr… pšššt…', 'Ještě pět minut!', 'Zzz… semínko… zzz…'],
  wake:       ['Co? Kde to jsem?', 'Já nespal! Jen jsem mrkal dlouho.', 'Už je ráno?'],
  grabJedlik: ['Mmmf! Mmmf mmf!', 'Moje tvářičky jsou plné, nemůžu mluvit… mmmf!', 'To nejsou tváře, to je batoh.'],
  grabSprinter: ['Dej mi náskok!', 'Ještě jedno kolečko!', 'Byl jsem skoro v cíli!'],
  grabZvedavec: ['Co to je? A tohle?', 'Jé, ruka! Ahoj, ruko!', 'Co je tam nahoře?'],
  grabUtekar: ['Tohle jsem neplánoval.', 'Stejně uteču. Asi.', 'Plán B! Jaký byl plán B?'],
  grabKral:   ['Opatrně, jsem král!', 'Neste mě důstojně!', 'Kde mám nosítka?'],
  grabPrevlek: ['Já jsem plyšák! Píp.', 'Nejsem křeček. Jsem… lampa.', 'Jak jsi mě poznala?!'],
  grabKouzelnik: ['Kouzlo se nepovedlo!', 'Abraka… jejda.', 'Počkej, ještě králík z klobouku!'],
  grabKopac:  ['Ještě jsem nedokopal!', 'Byl jsem skoro v Austrálii!', 'Pozor, mám helmu!'],
  grabMaminka: ['Děti, držíme se spolu!', 'Opatrně, mám s sebou mrňata!', 'Všichni nastoupit!'],
  grabDvojce: ['Počkej, kde je moje dvojče?', 'Jsme dva, nezapomeň!', 'Spolu nám to jde líp!'],
  grabZlaty:  ['Jejda, sypou se mi semínka!', 'Pozor, jsem vzácný!', 'Zlatý úlovek!'],
  homeMaminka: ['Všechna mrňata v pelíšku!', 'A teď spinkat, prckové!'],
  homeDvojce: ['Zase spolu!', 'Dvojčata kompletní!'],
  homeZlaty:  ['Tady máš zlatý poklad!', 'Semínka pro všechny!'],
  magpie:     ['Hej, já nejsem semínko!', 'Krá? Pusť mě, strako!', 'Já se nelesknu!'],
  dog:        ['Pozor, Bobík běží!', 'Haf? Radši utíkám!', 'Pejsek si chce hrát!'],
  moonCat:    ['Měsíční kočka! Hop!', 'Hej, netlapkej!', 'Ve vesmíru se jen vznáším!'],
  ufo:        ['Jé, vznáším se!', 'Svítí na mě talíř!', 'Zdravím vesmír!'],
  giant:      ['Uf, já jsem ale těžký!', 'Dup, dup! Velký křeček!', 'Trochu těsný pelíšek!'],
  upsideDown: ['Svět se obrátil!', 'Kde je nahoře a kde dole?', 'Jdu po stropě!'],
  conjure:    ['Čáry máry…', 'Abraka dabra…', 'Hokus pokus…'],
  magic:      ['Tadá!', 'A jsem tady!', 'Potlesk, prosím!'],
  popup:      ['Kuk!', 'Tady poklad není?', 'Uf, čerstvý vzduch!'],
  drop:       ['Svoboda!', 'Tak zase příště!', 'Jupí, zpátky na výlet!', 'Nechytíš, nechytíš!'],
  home:       ['Doma je doma.', 'Jupí, pelíšek!', 'Uf, to byl den.', 'Kde je večeře?', 'Tak jo, bylo to fajn.', 'Dobrou!'],
  homeJedlik: ['Vysypat tvářičky… hotovo!', 'Zásoby na zimu doručeny!'],
  sleep:      ['Zzz…', 'Chrrr…', 'Zzz… ještě semínko…'],
  eat:        ['Mňam!', 'Chroup chroup.', 'To je dobrota!', 'Jen ochutnám… všechno.'],
  full:       ['Už se tam nic nevejde!', 'Mmmf!'],
  tumble:     ['Zakopl jsem o vlastní tvář!', 'Jejda!'],
  pant:       ['Uf… uf…', 'Pauza!', 'Kdo mi vypnul nohy?'],
  sneeze:     ['Hepčí!', 'Hep… hep… HEPČÍ!', 'Pepř! Kdo to tu nechal?'],
  curious:    ['Co to máš?', 'Jé, prst!', 'Můžu si čichnout?'],
  pick:       ['Cvak… cvak…', 'Ještě kousek…', 'Pšššt, pracuju.'],
  foiled:     ['Sakryš!', 'Skoro!', 'Já si jen prohlížel víko.'],
  escaped:    ['Jsem venku!', 'Mistr útěku je zpět!', 'Tadá!'],
  dizzy:      ['Všechno se točí…', 'Kolik mě je?', 'Hvězdičky…'],
  wheelFly:   ['Juchůůů!', 'Moc rychléééé!'],
  ball:       ['Koulím se!', 'Uhni, jedu!', 'Kudy se brzdí?'],
  ballPop:    ['Kde je moje koule?', 'Ještě že mám chlupy.'],
  giggle:     ['Hihi!', 'Chichi, vedle!'],
  toy:        ['Píp!', 'Kvík!'],
  vip:        ['Až po králi!', 'Král má přednost!', 'Nejdřív Jeho Chlupatost!'],
  kralHome:   ['Děkuji, poddaná!', 'Královský pelíšek!'],
  cat:        ['Kočka!', 'Zdrhej!', 'Mňau? To ne!'],
  owl:        ['Sova! Zdrhej!', 'Hú-hú? Ne-ne!', 'Jé, ta má oči!'],
  owlSays:    ['Hú! Jen jsem chtěla pozdravit.', 'Hú-hú! Kdo to tu šustí?', 'Hú? Ty jsi ale chlupatý!'],
  freeze:     ['Ani hnout!', 'Jsem socha.', 'Nedýchám…'],
  vacuum:     ['Vysavač! Utíkej!', 'Vilda jede!', 'Nechci být uklizený!'],
  ride:       ['Jízda zdarma!', 'Taxi, do pelíšku ne!', 'Juchů, kolotoč!'],
  drive:      ['Brm brm!', 'Šlápni na to!', 'Řídím já!', 'Kde má tohle blinkr?'],
  belt:       ['Jé, pojízdný chodník!', 'Vezu se!', 'Další stanice: pelíšek. Ne!'],
  slide:      ['Klouže tooo!', 'Bruslím!', 'Kde jsou brzdy?'],
  foam:       ['Mám vousy!', 'Jsem sněhulák!', 'Bublinky!'],
  gift:       ['Překvapení!', 'Veselé Vánoce!', 'Já jsem dárek!'],
  peek:       ['Nikdo není doma.', 'Kuk!', 'Obsazeno!'],
  hide:       ['Tady mě nenajde.', 'Jsem neviditelný.'],
  superhop:   ['Křečkomaaan!', 'Vzhůru!', 'Letím zachránit semínko!'],
  dino:       ['RAWR!', 'Jsem křečkosaurus!', 'Dup dup!'],
  banan:      ['Uklouzl jsem po sobě!', 'Nejsem k jídlu!'],
  astronaut:  ['Malý krok pro křečka…', 'Houstone, mám hlad.'],
  santa:      ['Ho ho ho!', 'Byla jsi hodná? Tady máš semínko.'],
  bee:        ['Bzzz!', 'Bzz bzz, jsem čmelák.'],
  chef:       ['Dnes vařím já!', 'Špetka pepře… hepčí!'],
  fairy:      ['Čáry máry!', 'Splním ti tři semínka.'],
  // block and stage costumes (costumes2.js)
  c2_zahradnik:  ['Zalévám! I koberec.', 'Kde kvete kostka, tam jsem byl já.', 'Sázím semínka. Ta, co nesním.'],
  c2_kacenka:    ['Kvak!', 'Kvak kvak. To znamená: semínko.', 'Holínky mám, jen louže chybí.'],
  c2_dracek:     ['Hepčí! Pardon, konfety.', 'Jsem strašlivý! Trošku.', 'Oheň neumím, ale kýchám barevně.'],
  c2_veznik:     ['Vlaječka ukazuje, kam poběžím. Jejda.', 'Hlásím z věže: všude samá semínka!', 'Kdo mi drží věž? Aha, hlava.'],
  c2_rytir:      ['Cink! To jsem já.', 'Za čest a za semínko!', 'Brnění mě šimrá.'],
  c2_kkouzelnik: ['Tři kostky a žádná nespadla! Zatím.', 'Čáry máry, kostka letí!', 'Žongluju. Rušit jen semínkem.'],
  c2_panda:      ['Bum bum, ťuk!', 'Tohle hezky duní!', 'Hraju na všechno. I na misku.'],
  c2_bublina:    ['Jo, jo, semínko, kutálej se, kolínko!', 'Bubli bubli, rým se hrne, bublina mi frnkne.', 'Rapuju a bublám. Zvládnu obojí.'],
  c2_karamelka:  ['A teď póza!', 'Raz, dva, tři, dup!', 'Tancuju, i když nikdo nehraje.'],
  c2_dj:         ['Raz, dva… zkouška kolečka.', 'Tuc tuc tuc!', 'Hlasitěji to nejde, mám malé tlapky.'],
  c2_kometa:     ['Lááá!', 'Zpívám o semínkách. Refrén: mňam.', 'Ten tón doletěl až ke stropu!'],
  c2_liska:      ['Třpytím se, tedy jsem.', 'Kdo zhasl? Já svítím!', 'Diskotéka v teráriu!'],
  actStand:   ['Kdo to tam je?', 'Vidím až do kuchyně!', 'Hlásím: vzduch čistý.', 'Co to tam šustí?'],
  actNibble:  ['Mňam, semínko!', 'Jedno do zásoby.', 'Chroup, chroup.'],
  actWash:    ['Musím být krásný.', 'Čistý čumáček, základ úspěchu.', 'Ještě za ušima.'],
  actYawn:    ['Uááá…', 'To byl ale běh.'],
  idle:       ['Nuda… jdu utéct.', 'Kde jsem to nechal?', 'Tralala.', 'Tady to voní!', 'Tady jsem!', 'Chyť mě, jestli to dokážeš!', 'Mňam, kde je semínko?'],
};

export function pick(arr, rnd = Math.random) {
  return arr[Math.floor(rnd() * arr.length) % arr.length];
}

// Level-complete titles by stars
export const WIN_TITLES = {
  3: ['Křeččí šerif!', 'Mistr chytání!', 'Lapač chlupáčů!', 'Královna pelíšku!', 'Rychlejší než Sprintér!', 'Křečkologie: jednička!'],
  2: ['Šikovné ručičky!', 'Křečci jsou doma!', 'Dobrá práce, lapači!', 'Chlupáči v bezpečí!'],
  1: ['Všichni doma!', 'Uf, to byla honička!', 'Křečci se nedali lacino!'],
};
export const WIN_LINES = [
  'Křečci ti děkují. Tedy… jeden zívl.', 'V pelíšku je zase plno.', 'Nikdo neutekl. Skoro nikdo. Vlastně nikdo!',
  'Kolečko se konečně zastavilo.', 'Semínka jsou spočítaná, křečci taky.',
];
export const FAIL_TITLE = 'Čas vypršel!';
export const FAIL_LINES = [
  'Křečci vyhráli tohle kolo… ale zítra jsi na řadě ty!',
  'Křečci si plácli tlapkami. Odveta?',
  'Tolik chlupů, tak málo času! Zkus to znovu.',
];

// Křeček dne: funny "facts"
export const FACTS = [
  'Dnes uběhl v kolečku 7 kilometrů a nedojel nikam.',
  'Schoval si semínko. Už neví kam.',
  'Trénoval přísný pohled. Vypadal roztomile.',
  'Dnes se mu zdálo o obří slunečnici.',
  'Naučil se nový trik: vypadat nevinně.',
  'Třikrát si přestěhoval pelíšek. Skončil tam, kde začal.',
  'Zkoušel vyjednávat o druhé večeři. Úspěšně.',
  'Celé dopoledne si česal tvářičky.',
  'Objevil svůj odraz ve skle. Pozdravil ho.',
  'Rozhodl se držet dietu. Vydržel čtyři vteřiny.',
  'Dnes poprvé přeběhl mostek bez zakopnutí.',
  'Sbírá piliny. Má jich už celou sbírku.',
  'Nacpal si do tváří všechno. I to, co nemusel.',
  'Zívl tak, že se lekl sám sebe.',
];

// Level select: the mascot greets and points at the next level
export const LEVELS_HELLO_FIRST = 'Ahoj! Půjdeme chytat křečky?';
export const LEVELS_HELLO = ['Kam dnes poběžíme?', 'Křečci už se těší!', 'Tak co, chytíme je všechny?', 'Honem, semínka čekají!'];
export const LEVELS_NEXT = (n) => `Zkus úroveň ${n}!`;
export const LEVELS_WAIT = '6 dalších úrovní';
export const LEVELS_GO = 'Hraj!';
export const LEVELS_FIRST = (n) => `Nejdřív dokonči úroveň ${n}`;
export const LEVELS_SOON = (worlds, more) => more
  ? `Všech ${worlds} světů je tady a křečci už staví další. Najdeš i tajné úrovně?`
  : `Všech ${worlds} světů je tady — najdeš i tajné úrovně?`;
export const HINT_NEED_STARS = (n) => `Ještě ${n} ${n === 1 ? 'hvězdička' : n < 5 ? 'hvězdičky' : 'hvězdiček'}`;

// Coat colours (album)
export const COAT_FACTS = {
  classic:  'Klasický džungarák. Tmavý proužek na zádech nosí jako závodní pruh.',
  sapphire: 'Šedý kožíšek jako zimní obloha. Jmenuje se Semínko a sám si říká „modrý blesk“.',
  pearl:    'Skoro celý bílý. Džungarští křečci v zimě opravdu zbělají!',
  mandarin: 'Krémový jako vanilkový pudink. Jíst se ale nedá. Prý.',
};

// Funny moments to collect in the album: `hint` is shown until it happens
export const MOMENTS = {
  m_serie:    { name: 'Křeččí hattrick',  hint: 'Dones domů tři křečky rychle po sobě.',  fact: 'Tři křečci v řadě! V pelíšku se tleskalo tlapkami.' },
  m_tvare:    { name: 'Plné tvářičky',    hint: 'Nech Jedlíka, ať se pořádně nacpe.',     fact: 'Tváře větší než hlava. Jedlík tomu říká „svačinka na cestu“.' },
  m_kychnuti: { name: 'Hepčí!',           hint: 'V kuchyni někdo rozsypal pepř…',         fact: 'Kýchl tak, že odletěl o tři dlaždičky dál.' },
  m_jezdec:   { name: 'Jezdec na Vildovi', hint: 'Když se robot Vilda zblázní, někdo se sveze.', fact: 'Nejrychlejší taxi v kuchyni. Jízdné: jeden drobek.' },
  m_spackolo: { name: 'Spáč v kolečku',   hint: 'Spáč usne všude. I tam, kde se běhá.',   fact: 'Usnul břichem nahoru uprostřed tréninku. Kolečko ho ukolébalo.' },
  m_vylet:    { name: 'Výlet z kolečka',  hint: 'Sprintér to v kolečku občas přežene.',   fact: 'Roztočil kolečko tak, že z něj vyletěl. Přistání: měkké. Hlava: točí se.' },
  m_koule:    { name: 'Prasklá bublina',  hint: 'Ťukni na křečka, který se koulí v kouli.', fact: 'Koule udělala puk a křeček koukal, kam se poděla.' },
  m_kocka:    { name: 'Probuzená kočka',  hint: 'Co se stane, když vzbudíš kočku?',       fact: 'Kočka Micka jen mňoukla a spala dál. Křečci utíkali ještě hodinu.' },
  m_sova:     { name: 'Hu-Hu se dívá',    hint: 'Na půdě někdo hlídá měsíční světlo…',    fact: 'Sova Hu-Hu chtěla jen pozdravit. Křeček pro jistotu zmizel ve tmě.' },
  m_ridic:    { name: 'Řidič závodník',   hint: 'V dílně jezdí autíčko. Kdo si sedne za volant?', fact: 'Řidičák nemá, bezpečnostní pás taky ne. Zato má helmu z ořechové skořápky.' },
  m_pas:      { name: 'Pojízdný chodník', hint: 'Nech křečka svézt se na pásu až na konec.', fact: 'Dojel na konec pásu a chtěl ještě jednou. A ještě jednou.' },
  m_pena:     { name: 'Pěnový vous',      hint: 'Dones domů křečka s pěnou na hlavě.',    fact: 'S pěnovým vousem vypadal jako křeččí dědeček.' },
  m_straka:   { name: 'Straka zlodějka',  hint: 'V Zimní zahradě poletuje zvědavá straka.', fact: 'Straka chtěla křečka do hnízda, ale byl moc chlupatý.' },
  m_bobik:    { name: 'Míček pro Bobíka', hint: 'Hoď Bobíkovi míček na druhý konec pokoje.', fact: 'Bobík aportuje s takovou radostí, že zapomněl i na křečky.' },
  m_mesicni:  { name: 'Měsíční mňau',     hint: 'Ve vesmíru se potkáš s Měsíční kočkou.', fact: 'Když se Měsíční kočka pohladí po helmě, vrní až na Zem.' },
  m_dvojcata: { name: 'Nerozlučná dvojka', hint: 'Dones domů obě dvojčata hned po sobě.', fact: 'Dvojčata se v pelíšku hned objala a začala si šeptat.' },
};

export const ALBUM_HINTS = {
  type: 'Potkáš ho v dalších úrovních.',
  coat: 'Dones domů křečka této barvy.',
  costume: 'Kostým koupíš v obchodě.',
};

// Křeček dne: the same one for everybody the whole day
export function hamsterOfTheDay(date = new Date()) {
  const d = Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000);
  const types = Object.keys(TYPES);
  const variantIndex = d % 4;
  const name = variantIndex === 1 ? GREY_NAME : HAMSTER_NAMES[d % HAMSTER_NAMES.length];
  return { day: d, name, type: types[(d * 3) % types.length], variantIndex, fact: FACTS[d % FACTS.length] };
}

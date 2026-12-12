export const NEEDS = {
  hunger: { label: 'Hlad', icon: 'seed', start: 82, perHour: 4.5, help: 'Kolik má Semínko v bříšku' },
  thirst: { label: 'Žízeň', icon: 'drop', start: 86, perHour: 4, help: 'Jak je Semínko napité' },
  cleanliness: { label: 'Čistota', icon: 'bedding', start: 90, perHour: 3, help: 'Jak čisto je v kleci' },
  joy: { label: 'Radost', icon: 'heart', start: 76, perHour: 3.5, help: 'Jakou má Semínko náladu' },
  energy: { label: 'Energie', icon: 'moon', start: 84, perHour: 3, help: 'Kolik má Semínko sil' },
};

export const EQUIPMENT = {
  woodHouse: { label: 'Dřevěný domeček', price: 35, icon: 'home', detail: 'Útulná chaloupka na spaní.' },
  mintWheel: { label: 'Mátové kolo', price: 50, icon: 'wheel', detail: 'Nové kolo pro večerní závody.' },
  paintedBowl: { label: 'Malovaná miska', price: 25, icon: 'seed', detail: 'Miska s proužkem na semínka.' },
};

export const ACTIONS = {
  seeds: { label: 'Semínka', icon: 'seed', activity: 'eating', sound: 'nibble', boosts: { hunger: 48 }, lines: [
    'Jedno pro mě, dvě do zásoby.', 'Kapsy? Já mám přímo spižírnu!', 'Křup! To se povedlo.',
  ] },
  veggies: { label: 'Zelenina', icon: 'tree', activity: 'eating', sound: 'nibble', boosts: { hunger: 36, thirst: 14 }, lines: [
    'Ta mrkev křupe nahlas!', 'Zeleninu hlídám osobně. V puse.', 'Můj oblíbený salát je do tlapky.',
  ] },
  treat: { label: 'Pamlsek', icon: 'star', activity: 'eating', sound: 'nibble', boosts: { hunger: 22, joy: 20 }, lines: [
    'Mňam! Druhou tvář mám ještě volnou.', 'Pamlsek zmizel. Záhada!', 'Pusou hlásím plno. Ještě kousek?',
  ] },
  water: { label: 'Doplnit lahvičku', icon: 'drop', activity: 'drinking', sound: 'pop', boosts: { thirst: 80 }, lines: [
    'Lok, lok. To bylo osvěžení.', 'Dnešní voda je výborně vodová.', 'Cink! Lahvička je zase plná.',
  ] },
  bedding: { label: 'Vyměnit podestýlku', icon: 'bedding', activity: 'tidying', sound: 'dig', boosts: { cleanliness: 54 }, lines: [
    'Nová podestýlka! Jdu stavět noru.', 'Tady bude moje peřina.', 'To voní. Tlapky, vstup povolen!',
  ] },
  toilet: { label: 'Uklidit roh', icon: 'bedding', activity: 'tidying', sound: 'dig', boosts: { cleanliness: 36 }, lines: [
    'Roh je čistý. Kontrola čumákem!', 'Slibuju slavnostní jeden den pořádku.', 'V čistém rohu ani smítko nepípne.',
  ] },
  pet: { label: 'Pohladit', icon: 'heart', activity: 'petting', sound: 'tap', boosts: { joy: 42 }, lines: [
    'Ještě za ouškem, prosím.', 'Takhle jemně je to nejlepší.', 'Tlapky vzhůru. Užívám si to!',
  ] },
  wheel: { label: 'Běhat v kole', icon: 'wheel', activity: 'running', sound: 'toy', boosts: { joy: 34 }, lines: [
    'Uběhl jsem kilometr. Pořád jsem doma!', 'Moje kolo nemá brzdu. Já ano.', 'Ještě jedno kolečko. No dobře, dvě.',
  ] },
  roam: { label: 'Pustit do výběhu', icon: 'play', activity: 'roaming', sound: 'tap', boosts: { joy: 38 }, lines: [
    'Prozkoumáno od packy až po čumák.', 'Velká výprava! Svačina je se mnou.', 'Objevil jsem roh. A pak ještě jeden!',
  ] },
  trick: { label: 'Trik za pamlsek', icon: 'star', activity: 'trick', sound: 'boing', boosts: { joy: 32, hunger: 18 }, lines: [
    'Hop! A teď prosím tu odměnu.', 'Tlapky nahoru, pamlsek sem!', 'Točil jsem se já, nebo klec?',
  ] },
  rest: { label: 'Nechat odpočinout', icon: 'moon', activity: 'sleeping', sound: 'tap', boosts: { energy: 78 }, lines: [
    'Chvíli si zdřímnu. Hlídáš semínka?', 'Polštář nalezen. Čumák zaparkován.', 'Dobrou, i když ještě není noc.',
  ] },
  wake: { label: 'Jemně probudit', icon: 'sun', activity: 'drowsy', sound: 'purr', boosts: {}, lines: [
    'Mrr… už vstávám. Skoro.', 'Mrr. Kdo mi posunul ráno?', 'Mrr… jedno oko už pracuje.',
  ] },
};

export const ACTIVITY_LABELS = {
  sleeping: 'Spí', awake: 'Je vzhůru', drowsy: 'Mžourá a bručí', eating: 'Chroupe a plní lícní torby',
  drinking: 'Pije z lahvičky', tidying: 'Prohlíží si čistou klec', petting: 'Nechává se hladit',
  running: 'Běží v kole', roaming: 'Zkoumá výběh', trick: 'Předvádí trik',
};

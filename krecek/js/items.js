// Shop items catalog
export const SHOP_ITEMS = [
  // Bow / hair accessory
  { id: 'masle_ruzova', slot: 'bow', name: 'Růžová mašlička', price: 15, color: '#F2679B' },
  { id: 'srdce',        slot: 'bow', name: 'Srdíčko',         price: 20, color: '#E8456F' },
  { id: 'hvezda',       slot: 'bow', name: 'Hvězdička',       price: 20, color: '#FFC83D' },
  // Hats
  { id: 'cepice',    slot: 'hat', name: 'Čepička s bambulí',     price: 30, color: '#6FA8DC' },
  { id: 'korunka',   slot: 'hat', name: 'Korunka',               price: 50, color: '#FFC83D' },
  { id: 'klobouk',   slot: 'hat', name: 'Čarodějnický klobouk',  price: 60, color: '#5B4B8A' },
  { id: 'santa',     slot: 'hat', name: 'Santa čepice',          price: 40, color: '#D9434E' },
  { id: 'klobouk_z', slot: 'hat', name: 'Zelený klobouček',      price: 45, color: '#5FAE6E' },
  // Glasses
  { id: 'bryle_hn',  slot: 'glasses', name: 'Hnědé brýle',   price: 25, color: '#5A2E12' },
  { id: 'bryle_rd',  slot: 'glasses', name: 'Červené brýle', price: 35, color: '#D9263E' },
  // Scarves
  { id: 'sala_hn',   slot: 'scarf', name: 'Hnědá šála',    price: 20, color: '#B5651D', color2: '#F3D9A4' },
  { id: 'sala_ce',   slot: 'scarf', name: 'Červená šála',  price: 25, color: '#D9434E', color2: '#FFFFFF' },
  // Costumes — each one changes how the hamsters behave a little
  { id: 'banan',     slot: 'costume', name: 'Banán',          price: 60,  color: '#FFDA4D', perk: 'Občas uklouzne po vlastní slupce.' },
  { id: 'kuchar',    slot: 'costume', name: 'Kuchař',         price: 70,  color: '#FFFFFF', perk: 'Neodolá žádnému drobečku.' },
  { id: 'cmelak',    slot: 'costume', name: 'Čmelák',         price: 80,  color: '#FFC83D', perk: 'Běhá cik-cak a bzučí.' },
  { id: 'vily',      slot: 'costume', name: 'Víla',           price: 80,  color: '#D9A8F0', perk: 'Nechává za sebou třpytky.' },
  { id: 'dino',      slot: 'costume', name: 'Dinosaurus',     price: 90,  color: '#7CCB6B', perk: 'Dupe a dělá RAWR!' },
  { id: 'super',     slot: 'costume', name: 'Superhrdina',    price: 100, color: '#E0344B', perk: 'Občas kousek popoletí.' },
  { id: 'santa_k',   slot: 'costume', name: 'Santa',          price: 100, color: '#D9434E', perk: 'Rozdává semínka. Ho ho ho!' },
  { id: 'astronaut', slot: 'costume', name: 'Astronaut',      price: 120, color: '#F4F6FA', perk: 'Skáče jako na Měsíci.' },
];

export const SLOTS = ['costume', 'hat', 'bow', 'glasses', 'scarf'];
export const SLOT_LABELS = { bow: 'Mašličky', hat: 'Čepice', glasses: 'Brýle', scarf: 'Šály', costume: 'Kostýmy' };

export function getItemById(id) {
  return SHOP_ITEMS.find(i => i.id === id) || null;
}

// equipped { slot: id } -> { slot: item } (or null when nothing is worn)
export function outfitFrom(equipped) {
  const outfit = {};
  for (const [slot, id] of Object.entries(equipped || {})) {
    const item = id && getItemById(id);
    if (item) outfit[slot] = item;
  }
  return Object.keys(outfit).length ? outfit : null;
}

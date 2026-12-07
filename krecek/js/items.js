// Shop items catalog
export const SHOP_ITEMS = [
  // Bow / hair accessory
  { id: 'masle_ruzova', slot: 'bow', name: 'Růžová mašlička', price: 15, color: '#FF69B4', emoji: '🎀' },
  { id: 'srdce',        slot: 'bow', name: 'Srdíčko',         price: 20, color: '#FF1493', emoji: '❤️' },
  { id: 'hvezda',       slot: 'bow', name: 'Hvězdička',       price: 20, color: '#FFD700', emoji: '⭐' },
  // Hats
  { id: 'cepice',    slot: 'hat', name: 'Čepička s bambulí',      price: 30, color: '#6A9FD8', emoji: '🧢' },
  { id: 'korunka',   slot: 'hat', name: 'Korunka',               price: 50, color: '#FFD700', emoji: '👑' },
  { id: 'klobouk',   slot: 'hat', name: 'Čarodějnický klobouk',  price: 60, color: '#2F2F2F', emoji: '🎩' },
  { id: 'santa',     slot: 'hat', name: 'Santa čepice',           price: 40, color: '#CC0000', emoji: '🎅' },
  { id: 'klobouk_z', slot: 'hat', name: 'Zelený klobouček',       price: 45, color: '#228B22', emoji: '🎩' },
  // Glasses
  { id: 'bryle_hn',  slot: 'glasses', name: 'Hnědé brýle',   price: 25, color: '#8B4513', emoji: '👓' },
  { id: 'bryle_rd',  slot: 'glasses', name: 'Červené brýle', price: 35, color: '#CC0000', emoji: '🕶️' },
  // Scarves
  { id: 'sala_hn',   slot: 'scarf', name: 'Hnědá šálka',    price: 20, color: '#8B6914', emoji: '🧣' },
  { id: 'sala_ce',   slot: 'scarf', name: 'Červená šálka',  price: 25, color: '#CC0000', emoji: '🧣' },
  // Costumes
  { id: 'vily',      slot: 'costume', name: 'Křídla víly',    price: 80, color: '#DDA0DD', emoji: '🧚' },
  { id: 'cmelak',    slot: 'costume', name: 'Čmelák kostým',  price: 80, color: '#FFD700', emoji: '🐝' },
];

export function getItemById(id) {
  return SHOP_ITEMS.find(i => i.id === id) || null;
}

// LocalStorage persistence for Chyť si svého křečka
const KEY = 'krecek_v1';

const DEFAULTS = () => ({
  coins: 0,
  levelStars: {},      // levelNum -> 1|2|3
  unlockedLevel: 1,    // max unlocked level
  owned: [],           // array of item ids owned
  equipped: {},        // slot -> item id  { hat, glasses, scarf, bow, costume }
  album: [],           // discovered album cards (t_* types, c_* coats, k_* costumes, m_* moments)
  secrets: [],         // unlocked secret level ids ('s1', 's2')
});

export function loadProgress() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULTS(), ...parsed };
    }
  } catch (e) { /* ignore */ }
  return DEFAULTS();
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
    return true;
  } catch (e) {
    return false;
  }
}

export function resetProgress() {
  const { peceEquipment } = loadProgress();
  if (Array.isArray(peceEquipment) && peceEquipment.length) {
    saveProgress({ ...DEFAULTS(), peceEquipment });
  } else {
    localStorage.removeItem(KEY);
  }
}

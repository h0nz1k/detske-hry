// LocalStorage persistence: progress, gallery, work in progress
const KEY = 'strom_v1';
const GALLERY_KEY = 'strom_gallery_v1';
const WIP_KEY = 'strom_wip_v1';
export const GALLERY_MAX = 12;

const DEFAULTS = () => ({
  flakes: 0,        // snowflake currency
  stars: {},        // level number -> 1..3
  unlocked: 1,      // highest unlocked level
  owned: [],        // unlocked shop item ids
  muted: false,
});

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore */ }
  return fallback;
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) { return false; }
}

export function loadProgress() {
  const p = read(KEY, null);
  return p && typeof p === 'object' ? { ...DEFAULTS(), ...p } : DEFAULTS();
}
export function saveProgress(p) { write(KEY, p); }
export function resetProgress() {
  try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  return DEFAULTS();
}

export function loadGallery() {
  const g = read(GALLERY_KEY, []);
  return Array.isArray(g) ? g : [];
}
export function saveGallery(list) { return write(GALLERY_KEY, list); }

export function loadWip() { return read(WIP_KEY, null); }
export function saveWip(scene) { write(WIP_KEY, scene); }
export function clearWip() {
  try { localStorage.removeItem(WIP_KEY); } catch (e) { /* ignore */ }
}

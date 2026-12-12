import { ACTIONS, EQUIPMENT, NEEDS } from './pece-texts.js';

export const CARE_KEY = 'krecek_pece_v1';
export const NEED_FLOOR = 20;
const HOUR = 60 * 60 * 1000;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const timestamp = (value, fallback) => Number.isFinite(value) && value >= 0 && value <= 8.64e15 ? value : fallback;
const hasAction = name => Object.hasOwn(ACTIONS, name);
const hasEntry = name => hasAction(name) || Object.hasOwn(EQUIPMENT, name);
const phases = [
  { before: 7, label: 'Noc', icon: 'moon', day: false },
  { before: 11, label: 'Ráno', icon: 'sun', day: true },
  { before: 18, label: 'Den', icon: 'sun', day: true },
  { before: 22, label: 'Večer', icon: 'moon', day: false },
  { before: 24, label: 'Noc', icon: 'moon', day: false },
];

export function newCare(now) {
  return {
    updatedAt: now,
    lastCareAt: null,
    needs: Object.fromEntries(Object.entries(NEEDS).map(([key, need]) => [key, need.start])),
    friendship: 0,
    activity: null,
    journal: [],
    turns: {},
  };
}

export function restoreCare(saved, now) {
  const state = newCare(now);
  if (!saved) return state;
  state.updatedAt = timestamp(saved.updatedAt, now);
  state.lastCareAt = timestamp(saved.lastCareAt, null);
  for (const key of Object.keys(NEEDS)) {
    const value = saved.needs?.[key];
    if (Number.isFinite(value)) state.needs[key] = clamp(value, NEED_FLOOR, 100);
  }
  if (Number.isSafeInteger(saved.friendship)) state.friendship = Math.max(0, saved.friendship);
  if (hasAction(saved.activity?.name) && timestamp(saved.activity.until, null) !== null) {
    state.activity = { name: saved.activity.name, until: saved.activity.until };
  }
  if (Array.isArray(saved.journal)) {
    state.journal = saved.journal.filter(entry => hasEntry(entry?.name) &&
      timestamp(entry.at, null) !== null && typeof entry.line === 'string').slice(0, 30);
  }
  for (const key of Object.keys(ACTIONS)) {
    if (Number.isSafeInteger(saved.turns?.[key])) state.turns[key] = Math.max(0, saved.turns[key]);
  }
  return advanceCare(state, now);
}

export function advanceCare(state, now) {
  if (now <= state.updatedAt) return state;
  const hours = (now - state.updatedAt) / HOUR;
  const needs = Object.fromEntries(Object.entries(NEEDS).map(([key, need]) =>
    [key, Math.max(NEED_FLOOR, state.needs[key] - need.perHour * hours)]));
  return { ...state, updatedAt: now, needs, activity: state.activity?.until > now ? state.activity : null };
}

export function describeCare(state, now) {
  const phase = phases.find(period => new Date(now).getHours() < period.before);
  const recent = state.activity?.until > now ? ACTIONS[state.activity.name] : null;
  const low = Math.min(...Object.values(state.needs));
  return {
    phase,
    activity: recent?.activity ?? (phase.day ? 'sleeping' : 'awake'),
    mood: low < 30 ? 'Smutný a ospalý' : low < 60 ? 'Ocení trochu péče' : 'Je mu dobře',
    sad: low < 30,
    friendshipLevel: 1 + Math.floor(Math.sqrt(state.friendship / 4)),
  };
}

function addEntry(state, name, line, now) {
  const previous = state.journal[0];
  return previous?.name === name && now - previous.at < 30_000
    ? state.journal
    : [{ name, at: now, line }, ...state.journal].slice(0, 30);
}

export function careAction(previous, name, now) {
  const state = advanceCare(previous, now);
  if (!hasAction(name)) return { state };
  const action = ACTIONS[name];
  if (name === 'wake' && describeCare(state, now).activity !== 'sleeping') return { state };
  const needs = { ...state.needs };
  for (const [key, amount] of Object.entries(action.boosts)) needs[key] = Math.min(100, needs[key] + amount);
  const turn = state.turns[name] ?? 0;
  const line = action.lines[turn % action.lines.length];
  const improved = Object.keys(needs).some(key => needs[key] - state.needs[key] >= 1);
  return {
    line,
    state: {
      ...state, needs,
      lastCareAt: now,
      friendship: state.friendship + Number(improved),
      activity: { name, until: now + (name === 'wake' ? 45_000 : name === 'rest' ? 60_000 : 5_000) },
      journal: addEntry(state, name, line, now),
      turns: { ...state.turns, [name]: (turn + 1) % action.lines.length },
    },
  };
}

export function recordEquipment(state, name, now) {
  const line = {
    woodHouse: 'Tenhle domeček má výbornou akustiku na chrápání.',
    mintWheel: 'Nové kolo! Kam dojedu dneska?',
    paintedBowl: 'Slavnostně otevírám misku. Křup!',
  }[name];
  return { line, state: { ...state, journal: addEntry(state, name, line, now) } };
}

// Progress lives on this device only. Everything is wrapped so the game still runs if storage is blocked.
// Every profile (a child's name) has its own progress. The first one keeps the storage key the game
// used before there were profiles, so a player who updates the game finds their stars in it.
const KEY = 'nekamat-hacheshbonaim-v1', LIST = 'nekamat-hacheshbonaim-profiles';
const FIRST = { id: '', name: 'פרופיל 1' };
const SHARED = ['mute', 'music', 'openAll']; // settings of the device, not of a child
const blank = () => ({ lv: {}, st: {}, intro: {}, story: false });
const keyOf = id => (id ? `${KEY}:${id}` : KEY);

const read = key => {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

let P = { cur: '', list: [FIRST], set: {} };
// Read again before every change to the list: the game may be open in another tab too.
const loadList = () => {
  const p = read(LIST);
  if (Array.isArray(p.list) && p.list.length) P = { ...p, set: p.set || {} };
};
loadList();
let cur = P.list.some(p => p.id === P.cur) ? P.cur : P.list[0].id;
let S = { ...blank(), ...read(keyOf(cur)) };
// sound settings saved before there were profiles
for (const k of SHARED) if (P.set[k] === undefined) P.set[k] = S[k];

const save = () => write(keyOf(cur), S);
const saveList = () => write(LIST, { ...P, cur });

export const profiles = () => P.list;
export const profile = () => P.list.find(p => p.id === cur) || P.list[0];

export function useProfile(id) {
  loadList();
  cur = P.list.some(p => p.id === id) ? id : P.list[0].id;
  S = { ...blank(), ...read(keyOf(cur)) };
  saveList();
}

// A name that is empty or already taken is refused; returns the clean name or null.
function cleanName(name, id) {
  const n = name.trim().replace(/\s+/g, ' ').slice(0, 20);
  return n && !P.list.some(p => p.id !== id && p.name === n) ? n : null;
}
export function addProfile(name) {
  loadList();
  const n = cleanName(name, null);
  if (!n) return false;
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  P.list = [...P.list, { id, name: n }];
  saveList();
  useProfile(id);
  return true;
}
export function renameProfile(id, name) {
  loadList();
  const n = cleanName(name, id);
  if (!n) return false;
  P.list = P.list.map(p => (p.id === id ? { id, name: n } : p));
  saveList();
  return true;
}
// Deletes the profile together with its progress. The last one cannot be deleted.
export function removeProfile(id) {
  loadList();
  if (P.list.length < 2) return;
  P.list = P.list.filter(p => p.id !== id);
  try {
    localStorage.removeItem(keyOf(id));
  } catch {}
  if (id === cur) useProfile(P.list[0].id);
  else saveList();
}

// Highest level passed for a challenge (0–3). One star per level.
export const level = id => S.lv[id] || 0;
export const stats = id => S.st[id];

// Returns true when this result earns a new star.
export function record(id, lvl, correct, total, passed) {
  const s = S.st[id] || (S.st[id] = { plays: 0, ok: 0, tot: 0 });
  s.plays++;
  s.ok += correct;
  s.tot += total;
  s.last = Date.now();
  const first = passed && level(id) < lvl;
  if (first) S.lv[id] = lvl;
  save();
  return first;
}

export function flag(k, v) {
  const shared = SHARED.includes(k);
  if (v !== undefined && shared) {
    loadList();
    P.set[k] = v;
    saveList();
  } else if (v !== undefined) {
    S[k] = v;
    save();
  }
  return shared ? P.set[k] : S[k];
}
export const introSeen = id => !!S.intro[id];
export const markIntro = id => {
  S.intro[id] = 1;
  save();
};
// clears the progress of the current profile only
export const reset = () => {
  S = blank();
  save();
};

/**
 * Persistence layer.
 *
 * All progress lives in a single JSON object in localStorage, so the app
 * needs no backend. Every read and write is wrapped in try/catch: storage
 * can be unavailable (private browsing, blocked cookies) and the app must
 * keep working, just without saving.
 */

const STORAGE_KEY = 'hanzi-path:v1';
const SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS = Object.freeze({
  theme: 'system', // 'system' | 'light' | 'dark'
  dailyGoal: 20, // items studied per day (cards, quiz answers, speaking attempts)
  newPerDay: 10, // new flashcards introduced per day
  speechRate: 0.85, // text-to-speech rate (1 = normal)
  voiceURI: '', // preferred Chinese voice; '' = automatic
  autoplay: true, // read words aloud when a card is revealed
  meaningLang: 'en', // language for meanings in tooltips and flashcards (see data/translations.json)
  cardMode: 'learn', // flashcards: 'learn' (hover the characters for the meaning) or 'test' (no hints)
  lastDeck: 'hsk1',
});

/**
 * @typedef {Object} AppState
 * @property {number} version
 * @property {typeof DEFAULT_SETTINGS} settings
 * @property {Object<string, import('./srs.js').Card>} cards  SRS state keyed by word id.
 * @property {Object<string, import('./stats.js').DayLog>} log Activity keyed by "YYYY-MM-DD".
 */

/** @returns {AppState} */
function freshState() {
  return { version: SCHEMA_VERSION, settings: { ...DEFAULT_SETTINGS }, cards: {}, log: {} };
}

/** @type {AppState} */
let state = freshState();
let storageAvailable = true;
const listeners = new Set();

/** Load saved state, falling back to defaults for anything missing or corrupt. */
export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) state = normalize(JSON.parse(raw));
  } catch (err) {
    storageAvailable = false;
    console.warn('[storage] Could not read saved progress:', err);
  }
  return state;
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */
/*
 * Saved progress and imported files are untrusted input: some values are
 * later rendered into the page, so every field is checked against the type
 * and range the app expects, and anything else falls back to a default.
 */

const isPlainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** A finite number within [min, max], or the fallback. */
function num(value, fallback, min = 0, max = Number.MAX_SAFE_INTEGER) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

/** Allowed values for the enumerated settings. */
const ENUMS = {
  theme: ['system', 'light', 'dark'],
  cardMode: ['learn', 'test'],
};

function cleanSettings(raw) {
  const out = { ...DEFAULT_SETTINGS };
  if (!isPlainObject(raw)) return out;
  out.dailyGoal = Math.round(num(raw.dailyGoal, out.dailyGoal, 1, 500));
  out.newPerDay = Math.round(num(raw.newPerDay, out.newPerDay, 0, 200));
  out.speechRate = num(raw.speechRate, out.speechRate, 0.5, 1.5);
  for (const [key, allowed] of Object.entries(ENUMS)) {
    if (allowed.includes(raw[key])) out[key] = raw[key];
  }
  for (const key of ['autoplay']) {
    if (typeof raw[key] === 'boolean') out[key] = raw[key];
  }
  // Free-text settings are short identifiers; everything that renders them escapes them too.
  if (typeof raw.voiceURI === 'string' && raw.voiceURI.length < 300) out.voiceURI = raw.voiceURI;
  if (typeof raw.meaningLang === 'string' && /^[a-z]{2}(-[A-Z]{2})?$/.test(raw.meaningLang)) out.meaningLang = raw.meaningLang;
  if (typeof raw.lastDeck === 'string' && /^[a-z0-9-]{1,32}$/.test(raw.lastDeck)) out.lastDeck = raw.lastDeck;
  return out;
}

function cleanCards(raw) {
  const out = {};
  if (!isPlainObject(raw)) return out;
  for (const [id, c] of Object.entries(raw)) {
    if (!isPlainObject(c) || typeof id !== 'string' || id.length > 64) continue;
    out[id] = {
      ease: num(c.ease, 2.5, 1.3, 5),
      interval: num(c.interval, 0, 0, 36500),
      reps: Math.round(num(c.reps, 0, 0, 10000)),
      lapses: Math.round(num(c.lapses, 0, 0, 10000)),
      due: num(c.due, 0),
      last: num(c.last, 0),
    };
  }
  return out;
}

const LOG_FIELDS = ['items', 'attempts', 'correct', 'newCards', 'cards', 'quiz', 'listening', 'speech'];

function cleanLog(raw) {
  const out = {};
  if (!isPlainObject(raw)) return out;
  for (const [day, entry] of Object.entries(raw)) {
    if (!DAY_KEY.test(day) || !isPlainObject(entry)) continue;
    out[day] = Object.fromEntries(LOG_FIELDS.map((f) => [f, Math.round(num(entry[f], 0, 0, 1e6))]));
  }
  return out;
}

/** Turn saved or imported data into a valid state; older saves keep working. */
function normalize(data) {
  if (!isPlainObject(data)) return freshState();
  return {
    version: SCHEMA_VERSION,
    settings: cleanSettings(data.settings),
    cards: cleanCards(data.cards),
    log: cleanLog(data.log),
  };
}

export function getState() {
  return state;
}

export function isStorageAvailable() {
  return storageAvailable;
}

/** Persist the current state and notify subscribers (e.g. the header streak badge). */
export function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    storageAvailable = false;
    console.warn('[storage] Could not save progress:', err);
  }
  listeners.forEach((fn) => fn(state));
}

/** Subscribe to state changes. Returns an unsubscribe function. */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function updateSettings(patch) {
  Object.assign(state.settings, patch);
  save();
}

/** Clear cards and activity history but keep the user's settings. */
export function resetProgress() {
  state = { ...freshState(), settings: state.settings };
  save();
}

/** Serialize progress for the Export button. */
export function exportData() {
  return JSON.stringify({ app: 'hanzi-path', exportedAt: new Date().toISOString(), ...state }, null, 2);
}

/**
 * Replace progress with an exported file's contents.
 * @throws {Error} when the text is not a Hanzi Path export.
 */
export function importData(text) {
  const data = JSON.parse(text);
  if (!data || data.app !== 'hanzi-path') {
    throw new Error('This file is not a Hanzi Path progress export.');
  }
  state = normalize(data);
  save();
}

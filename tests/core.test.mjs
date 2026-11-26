/**
 * Unit tests for the app's core logic: spaced repetition, streaks,
 * pronunciation scoring, sentence splitting and input validation.
 *
 * Run with `npm test` (Node 20+, no dependencies: uses the built-in node:test).
 */

import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Minimal browser stand-ins: the modules only touch these inside functions.
const memory = new Map();
globalThis.localStorage = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => memory.set(k, String(v)),
  removeItem: (k) => memory.delete(k),
};
globalThis.fetch = async (url) => ({
  ok: true,
  json: async () => JSON.parse(await readFile(new URL(`../${url}`, import.meta.url), 'utf8')),
});

const storage = await import('../js/storage.js');
const srs = await import('../js/srs.js');
const stats = await import('../js/stats.js');
const speech = await import('../js/speech.js');
const gloss = await import('../js/gloss.js');
const { WORDS, DECKS } = await import('../js/data/vocabulary.js');
const { DIALOGUES } = await import('../js/data/dialogues.js');

const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => {
  memory.clear();
  storage.loadState();
  storage.resetProgress();
});

/* ---------------- Spaced repetition ---------------- */

test('a new card rated Good is scheduled for tomorrow, then 3 days, then interval x ease', () => {
  const now = Date.UTC(2026, 0, 1);
  let card = srs.schedule(srs.newCard(), srs.GRADE.GOOD, now);
  assert.equal(card.interval, 1);
  assert.equal(card.due, now + DAY);
  card = srs.schedule(card, srs.GRADE.GOOD, now);
  assert.equal(card.interval, 3);
  card = srs.schedule(card, srs.GRADE.GOOD, now);
  assert.equal(card.interval, Math.round(3 * 2.5));
});

test('Again resets the card, counts a lapse and lowers ease (never below 1.3)', () => {
  let card = { ...srs.newCard(), reps: 3, interval: 10, ease: 1.35 };
  card = srs.schedule(card, srs.GRADE.AGAIN);
  assert.equal(card.reps, 0);
  assert.equal(card.interval, 0);
  assert.equal(card.lapses, 1);
  assert.equal(card.ease, 1.3);
});

test('rating previews are human-readable', () => {
  const card = srs.newCard();
  assert.equal(srs.previewInterval(card, srs.GRADE.AGAIN), '1m');
  assert.equal(srs.previewInterval(card, srs.GRADE.HARD), '10m');
  assert.equal(srs.previewInterval(card, srs.GRADE.GOOD), '1d');
  assert.equal(srs.previewInterval(card, srs.GRADE.EASY), '4d');
});

/* ---------------- Streaks and daily goal ---------------- */

test('streak counts consecutive active days and survives an empty today', () => {
  const today = new Date();
  const day = (n) => stats.dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - n));
  const log = { [day(1)]: { items: 5 }, [day(2)]: { items: 3 }, [day(4)]: { items: 9 } };
  storage.importData(JSON.stringify({ app: 'hanzi-path', log }));
  assert.equal(stats.currentStreak(), 2); // yesterday + the day before; today not started yet
  stats.logActivity('cards', { correct: true });
  assert.equal(stats.currentStreak(), 3);
  assert.equal(stats.longestStreak(), 3);
});

/* ---------------- Pronunciation scoring ---------------- */

test('numbers from the recognizer are read as Chinese numerals', () => {
  assert.equal(speech.numberToChinese(35), '三十五');
  assert.equal(speech.numberToChinese(105), '一百零五');
  assert.equal(speech.scorePronunciation('好的，一共三十五块。', ['好的一共35块']).score, 100);
});

test('a tone mistake that changes the character is marked as a miss', () => {
  const result = speech.scorePronunciation('我买了', ['我卖了']); // mǎi (buy) vs mài (sell)
  assert.equal(result.score, 67);
  assert.deepEqual(result.chars.map((c) => c.ok), [true, false, true]);
});

test('the best of several recognizer alternatives is used', () => {
  assert.equal(speech.scorePronunciation('你好', ['泥号', '你好']).score, 100);
});

/* ---------------- Glossary and sentence splitting ---------------- */

test('sentences not in the glossary are split into known words', async () => {
  await gloss.loadGlossary();
  assert.deepEqual(gloss.segment('我喜欢学习中文'), ['我', '喜欢', '学习', '中文']);
});

test('meanings fall back to English when a translation is missing', async () => {
  await gloss.loadGlossary();
  assert.equal(gloss.meaningIn('你好', 'hello', 'fr').text, 'bonjour');
  assert.deepEqual(gloss.meaningIn('不存在', 'n/a', 'fr'), { text: 'n/a', lang: 'en', translated: false });
});

/* ---------------- Data integrity ---------------- */

test('every word has pinyin, a meaning and an example that uses it', () => {
  assert.equal(new Set(WORDS.map((w) => w.id)).size, WORDS.length, 'word ids are unique');
  for (const w of WORDS) {
    assert.ok(w.pinyin && w.english, `${w.id} has pinyin and meaning`);
    assert.ok(w.example.hanzi.includes(w.hanzi), `${w.id} example contains the word`);
    assert.ok(DECKS.some((d) => d.id === w.deck), `${w.id} belongs to a known deck`);
  }
});

test('every word, sentence and dialogue line has a recording', async () => {
  const manifest = JSON.parse(await readFile(new URL('../audio/manifest.json', import.meta.url), 'utf8'));
  const texts = [...WORDS.flatMap((w) => [w.hanzi, w.example.hanzi]), ...DIALOGUES.flatMap((d) => d.lines.map((l) => l.hanzi))];
  const missing = texts.filter((t) => !manifest.files[t]);
  assert.deepEqual(missing, []);
});

/* ---------------- Security: imported data is validated ---------------- */

test('importing a tampered file cannot inject HTML or invalid values', () => {
  storage.importData(JSON.stringify({
    app: 'hanzi-path',
    settings: { dailyGoal: '<img src=x onerror=alert(1)>', theme: 'evil', meaningLang: '"><script>', speechRate: 99 },
    cards: { 'hsk1:你好': { ease: 'x', interval: -5, due: '<b>' } },
    log: { 'not-a-date': { items: 5 }, '2026-01-01': { items: '<svg>' } },
  }));
  const { settings, cards, log } = storage.getState();
  assert.equal(settings.dailyGoal, storage.DEFAULT_SETTINGS.dailyGoal);
  assert.equal(settings.theme, 'system');
  assert.equal(settings.meaningLang, 'en');
  assert.equal(settings.speechRate, 1.5);
  assert.deepEqual(cards['hsk1:你好'], { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: 0, last: 0 });
  assert.deepEqual(Object.keys(log), ['2026-01-01']);
  assert.equal(log['2026-01-01'].items, 0);
});

test('files that are not Hanzi Path exports are rejected', () => {
  assert.throws(() => storage.importData('{"hello": "world"}'), /not a Hanzi Path progress export/);
});

/* ---------------- Usability questionnaire (SUS) ---------------- */

test('SUS score follows the standard formula', async () => {
  globalThis.window = { matchMedia: () => ({ matches: false }) };
  const { susScore, susGrade } = await import('../js/views/feedback.js');
  assert.equal(susScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]), 100); // best possible answers
  assert.equal(susScore([1, 5, 1, 5, 1, 5, 1, 5, 1, 5]), 0); // worst possible answers
  assert.equal(susScore([3, 3, 3, 3, 3, 3, 3, 3, 3, 3]), 50); // all neutral
  assert.equal(susScore([4, 2, 4, 2, 4, 2, 4, 2, 4, 2]), 75);
});

test('SUS grades use the common benchmarks (68 = average)', async () => {
  const { susGrade } = await import('../js/views/feedback.js');
  assert.equal(susGrade(85).label, 'Excellent');
  assert.equal(susGrade(68).label, 'Above average');
  assert.equal(susGrade(60).label, 'Below average');
  assert.equal(susGrade(40).label, 'Poor');
});

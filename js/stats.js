/**
 * Daily activity log, study goal, streaks and dashboard statistics.
 *
 * Every study action (a flashcard rating, a quiz or listening answer, a
 * speaking attempt) counts as one "item" toward the daily goal.
 */

import { getState, save } from './storage.js';
import { WORDS } from './data/vocabulary.js';
import { isLearned, isMastered, allDueCount } from './srs.js';

/**
 * @typedef {Object} DayLog
 * @property {number} items     Everything studied that day (counts toward the goal).
 * @property {number} attempts  Items that had a right or wrong answer.
 * @property {number} correct   Of those, how many were right.
 * @property {number} newCards  New flashcards introduced.
 * @property {number} cards     Flashcard reviews.
 * @property {number} quiz      Quiz answers.
 * @property {number} listening Listening answers.
 * @property {number} speech    Speaking attempts.
 */

/** Local calendar date as "YYYY-MM-DD" (not UTC, so days roll over at local midnight). */
export function dayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

/** @returns {DayLog} */
function emptyDay() {
  return { items: 0, attempts: 0, correct: 0, newCards: 0, cards: 0, quiz: 0, listening: 0, speech: 0 };
}

export function getDay(key = dayKey()) {
  return { ...emptyDay(), ...(getState().log[key] || {}) };
}

/**
 * Record one study action.
 * @param {'cards'|'quiz'|'listening'|'speech'} type
 * @param {{correct?: boolean|null, isNew?: boolean}} [opts]
 *   correct: true/false when the action had a right answer, null otherwise.
 */
export function logActivity(type, { correct = null, isNew = false } = {}) {
  const { log } = getState();
  const key = dayKey();
  const day = { ...emptyDay(), ...(log[key] || {}) };
  day.items += 1;
  day[type] += 1;
  if (correct !== null) {
    day.attempts += 1;
    if (correct) day.correct += 1;
  }
  if (isNew) day.newCards += 1;
  log[key] = day;
  save();
}

/** Consecutive days with any activity, ending today (or yesterday if today is still empty). */
export function currentStreak(now = new Date()) {
  const { log } = getState();
  let cursor = (log[dayKey(now)]?.items ?? 0) > 0 ? now : shiftDays(now, -1);
  let streak = 0;
  while ((log[dayKey(cursor)]?.items ?? 0) > 0) {
    streak += 1;
    cursor = shiftDays(cursor, -1);
  }
  return streak;
}

/** Longest run of consecutive active days in the whole history. */
export function longestStreak() {
  const days = Object.keys(getState().log)
    .filter((k) => getState().log[k].items > 0)
    .sort();
  let best = 0, run = 0, prev = null;
  for (const k of days) {
    const date = new Date(`${k}T12:00:00`);
    run = prev && dayKey(shiftDays(prev, 1)) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = date;
  }
  return best;
}

/** The last `n` days, oldest first, for the activity chart. */
export function recentDays(n = 14, now = new Date()) {
  return Array.from({ length: n }, (_, i) => {
    const date = shiftDays(now, i - (n - 1));
    const key = dayKey(date);
    return { key, date, ...getDay(key) };
  });
}

/** Everything the dashboard needs in one pass. */
export function summary() {
  const { cards, settings } = getState();
  const today = getDay();
  const week = recentDays(7);
  const attempts = week.reduce((s, d) => s + d.attempts, 0);
  const correct = week.reduce((s, d) => s + d.correct, 0);
  const totalItems = Object.values(getState().log).reduce((s, d) => s + (d.items || 0), 0);

  return {
    goal: settings.dailyGoal,
    todayItems: today.items,
    goalMet: today.items >= settings.dailyGoal,
    streak: currentStreak(),
    longest: longestStreak(),
    learned: WORDS.filter((w) => isLearned(cards[w.id])).length,
    mastered: WORDS.filter((w) => isMastered(cards[w.id])).length,
    totalWords: WORDS.length,
    due: allDueCount(),
    accuracy: attempts ? Math.round((correct / attempts) * 100) : null,
    totalItems,
  };
}

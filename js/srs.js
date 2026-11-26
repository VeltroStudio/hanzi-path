/**
 * Spaced repetition scheduler (a simplified SM-2, the algorithm behind Anki).
 *
 * Each word gets a card with an ease factor and an interval in days. Rating a
 * card pushes its next review further out when you know it and brings it back
 * sooner when you don't:
 *
 *   Again  relearn it in a minute; ease drops
 *   Hard   short step for new cards, otherwise interval x 1.2; ease drops a little
 *   Good   1 day -> 3 days -> interval x ease
 *   Easy   jumps further ahead; ease rises
 */

import { getState, save } from './storage.js';
import { WORDS } from './data/vocabulary.js';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const MIN_EASE = 1.3;

export const GRADE = Object.freeze({ AGAIN: 0, HARD: 1, GOOD: 2, EASY: 3 });

/**
 * @typedef {Object} Card
 * @property {number} ease      Growth multiplier for the interval (starts at 2.5).
 * @property {number} interval  Days until the next review; 0 while still learning.
 * @property {number} reps      Consecutive successful reviews.
 * @property {number} lapses    Times the card was forgotten after being learned.
 * @property {number} due       Timestamp (ms) of the next review.
 * @property {number} last      Timestamp (ms) of the last review; 0 if never seen.
 */

/** @returns {Card} */
export function newCard() {
  return { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: 0, last: 0 };
}

/**
 * Compute a card's next state for a rating. Pure: does not save anything.
 * @param {Card} card
 * @param {number} grade one of GRADE
 * @param {number} [now]
 * @returns {Card}
 */
export function schedule(card, grade, now = Date.now()) {
  const next = { ...card, last: now };

  if (grade === GRADE.AGAIN) {
    if (card.reps > 0) next.lapses += 1;
    next.reps = 0;
    next.interval = 0;
    next.ease = Math.max(MIN_EASE, card.ease - 0.2);
    next.due = now + MINUTE;
    return next;
  }

  if (card.reps === 0) {
    // New or relearning card: first successful steps.
    if (grade === GRADE.HARD) {
      next.interval = 0;
      next.due = now + 10 * MINUTE;
      return next;
    }
    next.interval = grade === GRADE.EASY ? 4 : 1;
  } else if (card.reps === 1) {
    next.interval = { [GRADE.HARD]: 2, [GRADE.GOOD]: 3, [GRADE.EASY]: 6 }[grade];
  } else if (grade === GRADE.HARD) {
    next.interval = Math.max(card.interval + 1, Math.round(card.interval * 1.2));
  } else if (grade === GRADE.GOOD) {
    next.interval = Math.max(card.interval + 1, Math.round(card.interval * card.ease));
  } else {
    next.interval = Math.max(card.interval + 2, Math.round(card.interval * card.ease * 1.3));
  }

  if (grade === GRADE.HARD) next.ease = Math.max(MIN_EASE, card.ease - 0.15);
  if (grade === GRADE.EASY) next.ease = card.ease + 0.15;

  next.reps += 1;
  next.due = now + next.interval * DAY;
  return next;
}

/** Short label for the interval a rating would produce, e.g. "10m", "3d", "2mo". */
export function previewInterval(card, grade, now = Date.now()) {
  const ms = schedule(card, grade, now).due - now;
  if (ms < DAY) return `${Math.max(1, Math.round(ms / MINUTE))}m`;
  const days = Math.round(ms / DAY);
  if (days < 30) return `${days}d`;
  if (days < 365) return `${Math.round(days / 30)}mo`;
  return `${(days / 365).toFixed(1)}y`;
}

/** End of the local day, so cards due later today count as due now. */
function endOfToday(now) {
  const d = new Date(now);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

/**
 * Is this card waiting for review? Cards still in learning steps use the exact
 * timestamp; graduated cards are due any time on their due day.
 */
export function isDue(card, now = Date.now()) {
  if (!card || !card.last) return false;
  return card.interval === 0 ? card.due <= now : card.due <= endOfToday(now);
}

/** Answered correctly at least once and graduated out of the learning steps. */
export function isLearned(card) {
  return Boolean(card && card.interval >= 1);
}

/** Interval of three weeks or more: the word is in long-term memory. */
export function isMastered(card) {
  return Boolean(card && card.interval >= 21);
}


/** Apply a rating to a word, save it, and return the updated card. */
export function review(wordId, grade) {
  const { cards } = getState();
  const updated = schedule(cards[wordId] || newCard(), grade);
  cards[wordId] = updated;
  save();
  return updated;
}

/** Queue a word for review right away (used for words missed in quizzes). */
export function markForReview(wordId) {
  const { cards } = getState();
  const card = cards[wordId] || newCard();
  // Never-seen words stay "new" (last = 0) so they enter through the new-card flow.
  cards[wordId] = card.last ? { ...card, due: Date.now() } : card;
  save();
}

/** Counts used by the deck picker and dashboard. */
export function deckCounts(deckWords, now = Date.now()) {
  const { cards } = getState();
  let due = 0, fresh = 0, learned = 0, mastered = 0;
  for (const w of deckWords) {
    const c = cards[w.id];
    if (!c || !c.last) fresh += 1;
    else if (isDue(c, now)) due += 1;
    if (isLearned(c)) learned += 1;
    if (isMastered(c)) mastered += 1;
  }
  return { total: deckWords.length, due, fresh, learned, mastered };
}

/** Every word id with a card currently due, across all decks. */
export function allDueCount(now = Date.now()) {
  const { cards } = getState();
  return WORDS.filter((w) => isDue(cards[w.id], now)).length;
}

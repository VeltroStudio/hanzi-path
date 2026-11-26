/**
 * Flashcards with spaced repetition.
 *
 * A session contains the deck's due cards first, then new cards up to the
 * daily new-card limit. Cards rated "Again" (or "Hard" while still new) come
 * back a few cards later in the same session.
 *
 * Keyboard: Space/Enter reveal · 1–4 rate · P play audio.
 */

import { DECKS, WORDS_BY_ID, wordsInDeck, deckById } from '../data/vocabulary.js';
import { getState, updateSettings } from '../storage.js';
import { GRADE, review, previewInterval, isDue, newCard, deckCounts } from '../srs.js';
import { logActivity, getDay } from '../stats.js';
import { speak } from '../speech.js';
import { glossWord, glossSentence, meaningIn, languageName } from '../gloss.js';
import { esc, icon, audioButton, deckChips, plural } from '../ui.js';

export const title = 'Flashcards';

const RATINGS = [
  { grade: GRADE.AGAIN, label: 'Again', key: '1', tone: 'danger' },
  { grade: GRADE.HARD, label: 'Hard', key: '2', tone: 'warning' },
  { grade: GRADE.GOOD, label: 'Good', key: '3', tone: 'success' },
  { grade: GRADE.EASY, label: 'Easy', key: '4', tone: 'info' },
];

/** How far back in the queue a failed card is reinserted. */
const REQUEUE_GAP = 3;

/** Build the session queue: due cards (oldest first), then new cards within today's limit. */
function buildQueue(deckId, extraNew = 0) {
  const { cards, settings } = getState();
  const words = wordsInDeck(deckId);
  const now = Date.now();

  const due = words
    .filter((w) => isDue(cards[w.id], now))
    .sort((a, b) => cards[a.id].due - cards[b.id].due)
    .map((w) => w.id);

  const newAllowance = Math.max(0, settings.newPerDay - getDay().newCards) + extraNew;
  const fresh = words
    .filter((w) => !cards[w.id]?.last)
    .slice(0, newAllowance)
    .map((w) => w.id);

  return [...due, ...fresh];
}

export function render(root) {
  const { settings } = getState();
  let deckId = deckById(settings.lastDeck) ? settings.lastDeck : 'hsk1';
  let queue = buildQueue(deckId);
  let revealed = false;
  let session = { reviewed: 0, correct: 0 };
  let shownId = null; // animate a card only when it first appears, not on reveal

  root.innerHTML = `
    <header class="page-head page-head--compact">
      <div>
        <p class="eyebrow" lang="zh-CN">闪卡</p>
        <h1>Flashcards</h1>
        <p class="muted">Recall the meaning, reveal the answer, then rate how well you knew it.</p>
      </div>
    </header>
    <div id="deck-picker"></div>
    <div class="card-mode">
      <div class="segmented" role="radiogroup" aria-label="Card mode" id="card-mode">
        <button type="button" role="radio" data-mode="learn">${icon('book')} Learn</button>
        <button type="button" role="radio" data-mode="test">${icon('target')} Test</button>
      </div>
      <p class="muted small" id="card-mode-hint"></p>
    </div>
    <section id="stage" class="stage" aria-live="polite"></section>
    <p class="kbd-hint muted small">Shortcuts: <kbd>Space</kbd> reveal · <kbd>1</kbd>–<kbd>4</kbd> rate · <kbd>P</kbd> play audio · <kbd>T</kbd> learn/test</p>
  `;

  const picker = root.querySelector('#deck-picker');
  const stage = root.querySelector('#stage');
  const modeEl = root.querySelector('#card-mode');

  /**
   * Learn mode: hovering (or tapping) the characters on the card shows their
   * meaning. Test mode: the card is a hint-free test area, hovering shows nothing.
   */
  const isTestMode = () => getState().settings.cardMode === 'test';

  function drawMode() {
    const mode = isTestMode() ? 'test' : 'learn';
    modeEl.querySelectorAll('[data-mode]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.mode === mode);
      b.setAttribute('aria-checked', String(b.dataset.mode === mode));
    });
    root.querySelector('#card-mode-hint').textContent = mode === 'test'
      ? 'Test mode: no hints. Hovering the card shows nothing until you reveal the answer.'
      : `Learn mode: hover or tap the characters to see the meaning in ${languageName(getState().settings.meaningLang)}.`;
  }

  function setMode(mode) {
    updateSettings({ cardMode: mode });
    drawMode();
    draw();
  }

  function drawPicker() {
    const counts = Object.fromEntries(DECKS.map((d) => {
      const c = deckCounts(wordsInDeck(d.id));
      return [d.id, c.due ? { value: c.due, title: `${c.due} due` } : null];
    }));
    picker.innerHTML = deckChips(DECKS, deckId, { counts });
  }

  function startDeck(id, extraNew = 0) {
    deckId = id;
    updateSettings({ lastDeck: id });
    queue = buildQueue(id, extraNew);
    revealed = false;
    session = { reviewed: 0, correct: 0 };
    drawPicker();
    draw();
  }

  function draw() {
    if (!queue.length) return drawDone();

    const word = WORDS_BY_ID.get(queue[0]);
    const card = getState().cards[word.id] || newCard();
    const status = !card.last ? ['New', 'new'] : card.interval === 0 ? ['Learning', 'learning'] : ['Review', 'review'];
    const lang = getState().settings.meaningLang || 'en';
    const meaning = meaningIn(word.hanzi, word.english, lang);
    // Characters are hoverable after reveal, and before it only in Learn mode.
    const hanziMarkup = revealed || !isTestMode() ? glossWord(word.hanzi) : esc(word.hanzi);
    const entering = shownId !== word.id || !revealed;
    shownId = word.id;

    stage.innerHTML = `
      <div class="session-bar">
        <span>${plural(queue.length, 'card')} left</span>
        <span>${session.reviewed} reviewed</span>
      </div>
      <article class="flashcard ${revealed ? 'is-revealed' : ''} ${entering ? 'is-entering' : ''}">
        <div class="flashcard__top">
          <span class="tag tag--${status[1]}">${status[0]}</span>
          ${audioButton(word.hanzi, `Hear ${word.hanzi}`)}
        </div>
        <div class="flashcard__face ${isTestMode() && !revealed ? 'is-test' : ''}" id="reveal"
          ${revealed ? '' : 'role="button" tabindex="0" aria-label="Reveal answer"'}>
          ${isTestMode() && !revealed ? '<span class="tag tag--muted flashcard__test-tag">Test area · no hints</span>' : ''}
          ${isTestMode() && !revealed ? `
            <button type="button" class="flashcard__listen" data-say="${esc(word.hanzi)}" aria-label="Hear ${esc(word.pinyin)}">
              <span class="flashcard__spelling">${esc(word.pinyin)}</span>
              <span class="flashcard__hanzi flashcard__hanzi--below" lang="zh-CN">${esc(word.hanzi)}</span>
              <span class="flashcard__listen-cue">${icon('volume')} Tap the word to hear it</span>
            </button>` : `
            <span class="flashcard__spelling">${esc(word.pinyin)}</span>
            <span class="flashcard__hanzi flashcard__hanzi--below" lang="zh-CN">${hanziMarkup}</span>`}
          ${revealed ? '' : `<span class="flashcard__hint">${isTestMode() ? 'Tap anywhere else on the card to reveal the answer' : 'Hover the characters for a hint · tap the card to reveal'}</span>`}
        </div>
        ${revealed ? `
          <div class="flashcard__answer">
            <p class="flashcard__meaning" ${meaning.lang !== 'en' ? `lang="${esc(meaning.lang)}"` : ''}>${esc(meaning.text)}</p>
            ${lang !== 'en' && meaning.translated ? `<p class="muted small">English: ${esc(word.english)}</p>` : ''}
            <div class="example">
              <p>${glossSentence(word.example.hanzi, word.example.english)} ${audioButton(word.example.hanzi, 'Hear example sentence', 'icon-btn--sm')}</p>
              <p class="pinyin small">${esc(word.example.pinyin)}</p>
              <p class="muted small">${esc(word.example.english)}</p>
            </div>
          </div>` : ''}
      </article>
      ${revealed ? `
        <div class="rating" role="group" aria-label="How well did you know it?">
          ${RATINGS.map((r) => `
            <button type="button" class="rating__btn rating__btn--${r.tone}" data-grade="${r.grade}">
              <span class="rating__label">${r.label}</span>
              <span class="rating__next">${previewInterval(card, r.grade)}</span>
              <kbd>${r.key}</kbd>
            </button>`).join('')}
        </div>` : `
        <button type="button" class="btn btn--primary btn--block" id="reveal-btn">Show answer <kbd>Space</kbd></button>`}
    `;

    const face = stage.querySelector('#reveal');
    let lastPointer = 'mouse';
    face.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType; });
    face.addEventListener('click', (e) => {
      // On touch screens, tapping the characters opens their tooltip instead of revealing the card.
      if (lastPointer !== 'mouse' && e.target.closest('.gl-w')) return;
      // Test mode: the word itself plays its audio (handled by the global data-say listener).
      if (e.target.closest('[data-say]')) return;
      reveal();
    });
    stage.querySelector('#reveal-btn')?.addEventListener('click', reveal);
    stage.querySelectorAll('[data-grade]').forEach((b) => b.addEventListener('click', () => rate(Number(b.dataset.grade))));
    (revealed ? stage.querySelector('[data-grade="2"]') : stage.querySelector('#reveal-btn'))?.focus({ preventScroll: true });
  }

  function reveal() {
    if (revealed || !queue.length) return;
    revealed = true;
    draw();
    if (settings.autoplay) speak(WORDS_BY_ID.get(queue[0]).hanzi);
  }

  function rate(grade) {
    if (!revealed || !queue.length) return;
    const id = queue.shift();
    const wasNew = !getState().cards[id]?.last;
    const updated = review(id, grade);
    logActivity('cards', { correct: grade !== GRADE.AGAIN, isNew: wasNew });

    session.reviewed += 1;
    if (grade !== GRADE.AGAIN) session.correct += 1;
    // Still in a learning step: see it again shortly in this session.
    if (updated.interval === 0) queue.splice(Math.min(REQUEUE_GAP, queue.length), 0, id);

    revealed = false;
    drawPicker();
    draw();
  }

  function drawDone() {
    const c = deckCounts(wordsInDeck(deckId));
    const deck = deckById(deckId);
    const pct = session.reviewed ? Math.round((session.correct / session.reviewed) * 100) : null;
    stage.innerHTML = `
      <article class="panel done">
        <div class="done__icon">${icon('check')}</div>
        <h2>${session.reviewed ? 'Session complete' : `Nothing due in ${esc(deck.name)}`}</h2>
        <p class="muted">${session.reviewed
          ? `You reviewed ${plural(session.reviewed, 'card')}${pct !== null ? ` with ${pct}% recalled` : ''}.`
          : c.fresh ? 'You’ve reached today’s new-card limit for this deck.' : 'Every word in this deck is scheduled for later.'}</p>
        <div class="done__actions">
          ${c.fresh ? `<button type="button" class="btn btn--primary" id="more-new">Learn ${Math.min(5, c.fresh)} more new words</button>` : ''}
          <a class="btn btn--ghost" href="#/quiz">Take a quiz</a>
          <a class="btn btn--ghost" href="#/">Dashboard</a>
        </div>
      </article>`;
    stage.querySelector('#more-new')?.addEventListener('click', () => startDeck(deckId, 5));
  }

  modeEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]');
    if (b) setMode(b.dataset.mode);
  });

  picker.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-deck]');
    if (chip) startDeck(chip.dataset.deck);
  });

  function onKey(e) {
    if (e.target.closest('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    if ((e.key === ' ' || e.key === 'Enter') && !revealed && queue.length) {
      e.preventDefault();
      reveal();
    } else if (revealed && ['1', '2', '3', '4'].includes(e.key)) {
      rate(Number(e.key) - 1);
    } else if (e.key.toLowerCase() === 't') {
      setMode(isTestMode() ? 'learn' : 'test');
    } else if (e.key.toLowerCase() === 'p' && queue.length) {
      speak(WORDS_BY_ID.get(queue[0]).hanzi);
    }
  }
  document.addEventListener('keydown', onKey);

  drawPicker();
  drawMode();
  draw();
  return () => document.removeEventListener('keydown', onKey);
}

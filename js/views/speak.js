/**
 * Speaking practice: hear a word or sentence, say it, and get feedback.
 *
 * The browser's speech recognizer transcribes what the learner said in
 * Mandarin; scorePronunciation() compares it with the target character by
 * character and highlights anything that wasn't recognized.
 */

import { DECKS, wordsInDeck, deckById } from '../data/vocabulary.js';
import { getState, updateSettings } from '../storage.js';
import { logActivity } from '../stats.js';
import { speak, listen, scorePronunciation, feedbackFor, recognitionSupported, stopSpeaking } from '../speech.js';
import { glossWord, glossSentence } from '../gloss.js';
import { esc, icon, audioButton, deckChips, shuffle, supportNotice, toast } from '../ui.js';

export const title = 'Speaking';

/** Shared result markup, also used by the conversation view. */
export function scoreMarkup(result) {
  const fb = feedbackFor(result.score);
  return `
    <div class="score score--${fb.tone}">
      <div class="score__head">
        <span class="score__value">${result.score}</span>
        <div>
          <strong>${fb.label}</strong>
          <p class="muted small">${fb.tip}</p>
        </div>
      </div>
      <p class="score__chars" lang="zh-CN" aria-label="Characters recognized">
        ${result.chars.map((c) => `<span class="${c.ok ? 'ok' : 'miss'}" title="${c.ok ? 'Recognized' : 'Not recognized'}">${esc(c.ch)}</span>`).join('')}
      </p>
      <p class="small"><span class="muted">We heard:</span> <span lang="zh-CN">${esc(result.heard || '—')}</span></p>
    </div>`;
}

export function render(root) {
  const { settings } = getState();
  let deckId = deckById(settings.lastDeck) ? settings.lastDeck : 'hsk1';
  let kind = 'word'; // 'word' | 'sentence'
  let order = [];
  let index = 0;
  let recording = null; // active listen() handle
  let result = null;

  root.innerHTML = `
    <header class="page-head">
      <div>
        <p class="eyebrow" lang="zh-CN">口语</p>
        <h1>Speaking practice</h1>
        <p class="muted">Listen, then say it aloud. You’ll see which characters the recognizer understood.</p>
      </div>
    </header>
    ${recognitionSupported ? '' : supportNotice('recognition')}
    <div id="speak-deck"></div>
    <div class="segmented" role="radiogroup" aria-label="Practice words or sentences" id="speak-kind">
      <button type="button" role="radio" data-kind="word">Words</button>
      <button type="button" role="radio" data-kind="sentence">Sentences</button>
    </div>
    <section id="speak-stage" aria-live="polite"></section>
  `;

  const deckEl = root.querySelector('#speak-deck');
  const kindEl = root.querySelector('#speak-kind');
  const stage = root.querySelector('#speak-stage');

  function reset() {
    stopRecording();
    order = shuffle(wordsInDeck(deckId));
    index = 0;
    result = null;
    deckEl.innerHTML = deckChips(DECKS, deckId);
    kindEl.querySelectorAll('[data-kind]').forEach((b) => {
      const active = b.dataset.kind === kind;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-checked', String(active));
    });
    draw();
  }

  function current() {
    const w = order[index];
    return kind === 'word'
      ? { hanzi: w.hanzi, pinyin: w.pinyin, english: w.english }
      : { hanzi: w.example.hanzi, pinyin: w.example.pinyin, english: w.example.english };
  }

  function draw() {
    const item = current();
    stage.innerHTML = `
      <article class="panel speak-card">
        <div class="speak-card__top">
          <span class="muted small">${index + 1} / ${order.length}</span>
          ${audioButton(item.hanzi, 'Hear it again')}
        </div>
        <p class="speak-card__hanzi ${kind === 'sentence' ? 'is-sentence' : ''}">${kind === 'word' ? glossWord(item.hanzi) : glossSentence(item.hanzi, item.english)}</p>
        <p class="pinyin">${esc(item.pinyin)}</p>
        <p class="muted">${esc(item.english)}</p>

        <div class="speak-card__actions">
          <button type="button" class="btn btn--ghost" id="slow" data-slow="${esc(item.hanzi)}">${icon('volume')} Slow</button>
          <button type="button" class="mic-btn ${recording ? 'is-recording' : ''}" id="mic"
            ${recognitionSupported ? '' : 'disabled'} aria-pressed="${Boolean(recording)}"
            aria-label="${recording ? 'Stop recording' : 'Start recording'}">
            ${icon('mic')}
          </button>
          <button type="button" class="btn btn--ghost" id="next">Next ${icon('arrow-right')}</button>
        </div>
        <p class="muted small mic-hint">${recording ? 'Listening… speak now.' : recognitionSupported ? 'Tap the microphone and say the phrase.' : ''}</p>
        ${result ? scoreMarkup(result) : ''}
      </article>`;

    stage.querySelector('#mic').addEventListener('click', toggleRecording);
    stage.querySelector('#next').addEventListener('click', nextItem);
    stage.querySelector('#slow').addEventListener('click', () => speak(item.hanzi, { rate: 0.55 }));
  }

  async function toggleRecording() {
    if (recording) return stopRecording();
    const target = current().hanzi;
    result = null;
    recording = listen();
    draw();
    try {
      const alternatives = await recording.promise;
      result = scorePronunciation(target, alternatives);
      logActivity('speech', { correct: result.score >= 70 });
    } catch (err) {
      if (!err.silent) toast(err.message, 'warning');
    } finally {
      recording = null;
      draw();
    }
  }

  function stopRecording() {
    recording?.stop();
  }

  function nextItem() {
    stopRecording();
    result = null;
    index = (index + 1) % order.length;
    draw();
    speak(current().hanzi);
  }

  deckEl.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-deck]');
    if (!chip) return;
    deckId = chip.dataset.deck;
    updateSettings({ lastDeck: deckId });
    reset();
  });
  kindEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-kind]');
    if (!b) return;
    kind = b.dataset.kind;
    reset();
  });

  reset();
  return () => {
    stopRecording();
    stopSpeaking();
  };
}

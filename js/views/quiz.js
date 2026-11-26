/**
 * Multiple-choice quizzes. One engine powers two pages:
 *
 *   Quiz       Meaning (汉字 → English), Character recognition (English → 汉字),
 *              Pinyin (汉字 → pinyin)
 *   Listening  Word listening and sentence listening (audio → English)
 *
 * Wrong answers are queued for flashcard review. Keyboard: 1–4 answer · Enter next.
 */

import { DECKS, WORDS, wordsInDeck, deckById } from '../data/vocabulary.js';
import { getState, updateSettings } from '../storage.js';
import { markForReview } from '../srs.js';
import { logActivity } from '../stats.js';
import { speak, ttsSupported } from '../speech.js';
import { glossWord, glossSentence } from '../gloss.js';
import { esc, icon, audioButton, deckChips, shuffle, sample, plural, supportNotice } from '../ui.js';

/**
 * Question modes. `prompt` builds the question, `answer` is the text of the
 * correct option for a word; distractors use the same function on other words.
 */
const MODES = {
  meaning: {
    name: 'Meaning',
    zh: '词义',
    description: 'See the characters, pick the English meaning.',
    question: 'What does this mean?',
    answer: (w) => w.english,
    optionLang: 'en',
  },
  recognition: {
    name: 'Character recognition',
    zh: '认字',
    description: 'See the English, find the matching characters.',
    question: 'Which characters mean this?',
    answer: (w) => w.hanzi,
    optionLang: 'zh',
  },
  pinyin: {
    name: 'Pinyin',
    zh: '拼音',
    description: 'See the characters, choose the correct pinyin and tones.',
    question: 'How is this pronounced?',
    answer: (w) => w.pinyin,
    optionLang: 'pinyin',
  },
  'listen-word': {
    name: 'Word listening',
    zh: '听词',
    description: 'Hear a word, pick its meaning.',
    question: 'What did you hear?',
    answer: (w) => w.english,
    optionLang: 'en',
    audio: (w) => w.hanzi,
  },
  'listen-sentence': {
    name: 'Sentence listening',
    zh: '听句子',
    description: 'Hear a full sentence, pick its translation.',
    question: 'What does the sentence mean?',
    answer: (w) => w.example.english,
    optionLang: 'en',
    audio: (w) => w.example.hanzi,
  },
};

const PAGES = {
  quiz: {
    title: 'Quiz',
    zh: '测验',
    intro: 'Test your recall with quick multiple-choice rounds, reading or listening.',
    // Includes the listening modes so phones (5-tab bar, no Listening tab) can reach them.
    modes: ['meaning', 'recognition', 'pinyin', 'listen-word', 'listen-sentence'],
  },
  listen: {
    title: 'Listening',
    zh: '听力',
    intro: 'Train your ear: listen to native-speed audio and choose what it means.',
    modes: ['listen-word', 'listen-sentence'],
  },
};

/** Build `count` questions with four distinct options each. */
function buildQuestions(deckId, modeId, count) {
  const mode = MODES[modeId];
  const pool = wordsInDeck(deckId);
  return sample(pool, Math.min(count, pool.length)).map((word) => {
    const correct = mode.answer(word);
    // Prefer distractors from the same deck; fall back to every word for small decks.
    const others = [...shuffle(pool), ...shuffle(WORDS)]
      .map(mode.answer)
      .filter((text, i, arr) => text !== correct && arr.indexOf(text) === i);
    return { word, options: shuffle([correct, ...others.slice(0, 3)]), correct };
  });
}

/** Returns a view module ({ title, render }) for "quiz" or "listen". */
export function createQuizPage(pageId) {
  const page = PAGES[pageId];

  function render(root) {
    const { settings } = getState();
    let deckId = deckById(settings.lastDeck) ? settings.lastDeck : 'all';
    let modeId = page.modes[0];
    let length = 10;
    let quiz = null; // { questions, index, answered, score, missed }
    let pendingTimer = null;

    root.innerHTML = `
      <header class="page-head">
        <div>
          <p class="eyebrow" lang="zh-CN">${page.zh}</p>
          <h1>${page.title}</h1>
          <p class="muted">${page.intro}</p>
        </div>
      </header>
      ${pageId === 'listen' && !ttsSupported ? supportNotice('tts') : ''}
      <section id="quiz-stage" aria-live="polite"></section>
    `;
    const stage = root.querySelector('#quiz-stage');

    /* ---------- Setup screen ---------- */
    function drawSetup() {
      quiz = null;
      stage.innerHTML = `
        <div class="setup">
          <h2 class="setup__label">Deck</h2>
          ${deckChips(DECKS, deckId, { includeAll: true })}

          <h2 class="setup__label">Mode</h2>
          <div class="mode-grid" role="radiogroup" aria-label="Quiz mode">
            ${page.modes.map((id) => `
              <button type="button" class="mode-card ${id === modeId ? 'is-active' : ''}" role="radio"
                aria-checked="${id === modeId}" data-mode="${id}">
                <span class="mode-card__zh" lang="zh-CN">${MODES[id].zh}</span>
                <strong>${MODES[id].name}</strong>
                <span class="muted small">${MODES[id].description}</span>
              </button>`).join('')}
          </div>

          <h2 class="setup__label">Questions</h2>
          <div class="segmented" role="radiogroup" aria-label="Number of questions">
            ${[5, 10, 20].map((n) => `
              <button type="button" role="radio" aria-checked="${n === length}" class="${n === length ? 'is-active' : ''}" data-length="${n}">${n}</button>`).join('')}
          </div>

          <button type="button" class="btn btn--primary btn--lg" id="start">${icon('play')} Start ${page.title.toLowerCase()}</button>
        </div>`;

      stage.querySelector('#start').addEventListener('click', start);
    }

    stage.addEventListener('click', (e) => {
      if (quiz) return;
      const chip = e.target.closest('[data-deck]');
      const mode = e.target.closest('[data-mode]');
      const len = e.target.closest('[data-length]');
      if (chip) {
        deckId = chip.dataset.deck;
        if (deckId !== 'all') updateSettings({ lastDeck: deckId });
      }
      if (mode) modeId = mode.dataset.mode;
      if (len) length = Number(len.dataset.length);
      if (chip || mode || len) drawSetup();
    });

    function start() {
      quiz = { questions: buildQuestions(deckId, modeId, length), index: 0, answered: null, score: 0, missed: [] };
      drawQuestion();
    }

    /* ---------- Question screen ---------- */
    function drawQuestion() {
      const mode = MODES[modeId];
      const q = quiz.questions[quiz.index];
      const total = quiz.questions.length;
      const answered = quiz.answered !== null;
      const audioText = mode.audio?.(q.word);

      let prompt;
      if (audioText) {
        prompt = `
          <button type="button" class="listen-btn" data-say="${esc(audioText)}" aria-label="Play audio again">
            ${icon('volume')}<span>Play again</span>
          </button>
          ${answered ? `<p class="quiz__reveal">${modeId === 'listen-sentence' ? glossSentence(audioText, q.word.example.english) : glossWord(audioText)}</p>
            <p class="pinyin small">${esc(modeId === 'listen-word' ? q.word.pinyin : q.word.example.pinyin)}</p>` : ''}`;
      } else if (modeId === 'recognition') {
        prompt = `<p class="quiz__prompt quiz__prompt--en">${esc(q.word.english)}</p>`;
      } else {
        // Tooltips only after answering, so they can't give the answer away.
        prompt = `<p class="quiz__prompt" lang="zh-CN">${answered ? glossWord(q.word.hanzi) : esc(q.word.hanzi)}</p>
          ${answered && modeId === 'meaning' ? `<p class="pinyin">${esc(q.word.pinyin)}</p>` : ''}`;
      }

      stage.innerHTML = `
        <div class="quiz">
          <div class="quiz__progress">
            <div class="progress"><span class="progress__learned" style="width:${(quiz.index / total) * 100}%"></span></div>
            <span class="muted small">${quiz.index + 1} / ${total}</span>
          </div>
          <article class="panel quiz__card ${answered ? '' : 'is-entering'}">
            <p class="quiz__question muted">${mode.question}</p>
            ${prompt}
          </article>
          <div class="options options--${mode.optionLang}">
            ${q.options.map((opt, i) => {
              let state = '';
              if (answered) {
                if (opt === q.correct) state = 'is-correct';
                else if (opt === quiz.answered) state = 'is-wrong';
              }
              return `
                <button type="button" class="option ${state}" data-option="${i}" ${answered ? 'disabled' : ''}
                  ${mode.optionLang === 'zh' ? 'lang="zh-CN"' : ''}>
                  <kbd>${i + 1}</kbd><span>${esc(opt)}</span>
                </button>`;
            }).join('')}
          </div>
          ${answered ? `
            <div class="quiz__feedback ${quiz.answered === q.correct ? 'is-correct' : 'is-wrong'}">
              <div>
                <strong>${quiz.answered === q.correct ? 'Correct!' : 'Not quite.'}</strong>
                ${glossWord(q.word.hanzi)}
                <span class="pinyin">${esc(q.word.pinyin)}</span>
                <span>· ${esc(q.word.english)}</span>
              </div>
              <div class="quiz__feedback-actions">
                ${audioButton(q.word.hanzi, `Hear ${q.word.hanzi}`)}
                <button type="button" class="btn btn--primary" id="next">${quiz.index + 1 < total ? 'Next' : 'See results'} <kbd>Enter</kbd></button>
              </div>
            </div>` : ''}
        </div>`;

      stage.querySelectorAll('[data-option]').forEach((b) =>
        b.addEventListener('click', () => choose(q.options[Number(b.dataset.option)])),
      );
      stage.querySelector('#next')?.focus({ preventScroll: true });
      stage.querySelector('#next')?.addEventListener('click', next);

      // Listening questions play automatically when they appear.
      if (audioText && !answered) {
        clearTimeout(pendingTimer);
        pendingTimer = setTimeout(() => speak(audioText), 250);
      }
    }

    function choose(option) {
      if (!quiz || quiz.answered !== null) return;
      const q = quiz.questions[quiz.index];
      const correct = option === q.correct;
      quiz.answered = option;
      if (correct) quiz.score += 1;
      else {
        quiz.missed.push(q.word);
        markForReview(q.word.id);
      }
      logActivity(MODES[modeId].audio ? 'listening' : 'quiz', { correct });
      drawQuestion();
    }

    function next() {
      if (!quiz || quiz.answered === null) return;
      quiz.index += 1;
      quiz.answered = null;
      if (quiz.index >= quiz.questions.length) drawResults();
      else drawQuestion();
    }

    /* ---------- Results screen ---------- */
    function drawResults() {
      const total = quiz.questions.length;
      const pct = Math.round((quiz.score / total) * 100);
      const verdict = pct === 100 ? 'Perfect score!' : pct >= 80 ? 'Great work!' : pct >= 50 ? 'Good effort.' : 'Keep practicing.';
      stage.innerHTML = `
        <article class="panel results">
          <div class="results__score" style="--pct:${pct}">
            <strong>${pct}%</strong>
          </div>
          <h2>${verdict}</h2>
          <p class="muted">${quiz.score} of ${total} correct in ${MODES[modeId].name.toLowerCase()}.</p>
          ${quiz.missed.length ? `
            <div class="results__missed">
              <h3>Review these</h3>
              <p class="muted small">${plural(quiz.missed.length, 'word')} added to your flashcard reviews.</p>
              <ul class="word-list">
                ${quiz.missed.map((w) => `
                  <li>
                    <span class="word-list__hanzi">${glossWord(w.hanzi)}</span>
                    <span class="pinyin">${esc(w.pinyin)}</span>
                    <span class="muted">${esc(w.english)}</span>
                    ${audioButton(w.hanzi, `Hear ${w.hanzi}`, 'icon-btn--sm')}
                  </li>`).join('')}
              </ul>
            </div>` : ''}
          <div class="done__actions">
            <button type="button" class="btn btn--primary" id="again">Play again</button>
            <button type="button" class="btn btn--ghost" id="change">Change settings</button>
            ${quiz.missed.length ? '<a class="btn btn--ghost" href="#/cards">Review missed words</a>' : ''}
          </div>
        </article>`;
      stage.querySelector('#again').addEventListener('click', start);
      stage.querySelector('#change').addEventListener('click', drawSetup);
    }

    function onKey(e) {
      if (!quiz || e.target.closest('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
      const q = quiz.questions[quiz.index];
      if (!q) return;
      if (quiz.answered === null && ['1', '2', '3', '4'].includes(e.key)) {
        choose(q.options[Number(e.key) - 1]);
      } else if (quiz.answered !== null && e.key === 'Enter' && e.target.id !== 'next') {
        e.preventDefault();
        next();
      }
    }
    document.addEventListener('keydown', onKey);

    drawSetup();
    return () => {
      clearTimeout(pendingTimer);
      document.removeEventListener('keydown', onKey);
    };
  }

  return { title: page.title, render };
}

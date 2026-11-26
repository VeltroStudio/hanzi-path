/**
 * Dashboard: today's goal, streak, learned-word statistics, a 14-day
 * activity chart, per-deck progress and a word of the day.
 */

import { DECKS, WORDS, wordsInDeck } from '../data/vocabulary.js';
import { summary, recentDays, dayKey } from '../stats.js';
import { deckCounts } from '../srs.js';
import { updateSettings } from '../storage.js';
import { glossWord, glossSentence } from '../gloss.js';
import { esc, icon, audioButton, plural } from '../ui.js';

/** Same word for everyone on a given day: hash the date into the word list. */
function wordOfTheDay() {
  const key = dayKey();
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return WORDS[hash % WORDS.length];
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return { zh: '早上好', en: 'Good morning' };
  if (h < 18) return { zh: '下午好', en: 'Good afternoon' };
  return { zh: '晚上好', en: 'Good evening' };
}

/** Circular progress ring for the daily goal. */
function goalRing(value, goal) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, goal ? value / goal : 0);
  return `
    <svg class="ring" viewBox="0 0 120 120" role="img" aria-label="${value} of ${goal} items studied today">
      <circle class="ring__track" cx="60" cy="60" r="${r}" />
      <circle class="ring__value" cx="60" cy="60" r="${r}"
        stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - pct)).toFixed(1)}" />
    </svg>
    <div class="ring__label"><strong>${value}</strong><span>/ ${goal}</span></div>`;
}

function activityChart(goal) {
  const days = recentDays(14);
  // Headroom above the goal line so its label never touches the top edge.
  const max = Math.max(goal * 1.25, ...days.map((d) => d.items), 1);
  const goalPct = (goal / max) * 100;
  const fmt = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' });
  const fmtLong = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

  return `
    <div class="chart" role="img" aria-label="Items studied each day over the last 14 days">
      <div class="chart__plot">
        <div class="chart__goal" style="bottom:${goalPct}%"><span>Goal ${goal}</span></div>
        ${days.map((d, i) => `
          <div class="chart__col" title="${esc(fmtLong.format(d.date))}: ${plural(d.items, 'item')}">
            <div class="chart__bar ${d.items >= goal ? 'is-met' : ''} ${i === days.length - 1 ? 'is-today' : ''}"
              style="height:${(d.items / max) * 100}%"></div>
          </div>`).join('')}
      </div>
      <div class="chart__days" aria-hidden="true">
        ${days.map((d) => `<span>${fmt.format(d.date)}</span>`).join('')}
      </div>
    </div>`;
}

export function render(root) {
  const s = summary();
  const g = greeting();
  const word = wordOfTheDay();
  const remaining = Math.max(0, s.goal - s.todayItems);

  root.innerHTML = `
    <header class="page-head">
      <div>
        <p class="eyebrow" lang="zh-CN">${g.zh}</p>
        <h1>${g.en}</h1>
        <p class="muted">${s.goalMet
          ? 'Daily goal complete. Anything more is a bonus.'
          : `${plural(remaining, 'item')} to reach today’s goal.`}</p>
      </div>
      <a class="btn btn--primary" href="#/cards">${icon('cards')} ${s.due ? `Review ${s.due} due` : 'Study flashcards'}</a>
    </header>

    <section class="grid grid--hero">
      <article class="panel goal-panel">
        <div class="ring-wrap">${goalRing(s.todayItems, s.goal)}</div>
        <div>
          <h2 class="panel__title">Daily goal</h2>
          <p class="muted">Flashcards, quiz answers and speaking attempts all count.</p>
          <label class="goal-picker">
            <span>Goal</span>
            <select id="goal-select" aria-label="Daily goal">
              ${[10, 20, 30, 50, 80].map((n) => `<option value="${n}" ${n === s.goal ? 'selected' : ''}>${n} items / day</option>`).join('')}
            </select>
          </label>
        </div>
      </article>

      <article class="panel streak-panel ${s.streak ? 'is-active' : ''}">
        <div class="streak-panel__flame">${icon('flame')}</div>
        <div>
          <p class="stat__value">${s.streak}<small> ${s.streak === 1 ? 'day' : 'days'}</small></p>
          <p class="stat__label">Current streak</p>
          <p class="muted small">Best: ${plural(s.longest, 'day')}</p>
        </div>
      </article>
    </section>

    <section class="grid grid--stats" aria-label="Progress statistics">
      ${statTile('Words learned', s.learned, `of ${s.totalWords}`, 'book')}
      ${statTile('Mastered', s.mastered, 'interval ≥ 3 weeks', 'star')}
      ${statTile('Due now', s.due, s.due ? 'ready to review' : 'all caught up', 'clock')}
      ${statTile('Accuracy', s.accuracy === null ? '—' : `${s.accuracy}%`, 'last 7 days', 'target')}
    </section>

    <section class="grid grid--two">
      <article class="panel">
        <div class="panel__head">
          <h2 class="panel__title">Activity</h2>
          <span class="muted small">Last 14 days · ${plural(s.totalItems, 'item')} all time</span>
        </div>
        ${activityChart(s.goal)}
      </article>

      <article class="panel wotd">
        <div class="panel__head">
          <h2 class="panel__title">Word of the day</h2>
          ${audioButton(word.hanzi, `Hear ${word.hanzi}`)}
        </div>
        <p class="wotd__hanzi">${glossWord(word.hanzi)}</p>
        <p class="pinyin">${esc(word.pinyin)}</p>
        <p class="wotd__meaning">${esc(word.english)}</p>
        <div class="example">
          <p>${glossSentence(word.example.hanzi, word.example.english)} ${audioButton(word.example.hanzi, 'Hear example sentence', 'icon-btn--sm')}</p>
          <p class="pinyin small">${esc(word.example.pinyin)}</p>
          <p class="muted small">${esc(word.example.english)}</p>
        </div>
      </article>
    </section>

    <section class="panel">
      <div class="panel__head">
        <h2 class="panel__title">Decks</h2>
        <span class="muted small">${WORDS.length} words across ${DECKS.length} decks</span>
      </div>
      <ul class="deck-list">
        ${DECKS.map(deckRow).join('')}
      </ul>
    </section>
  `;

  root.querySelector('#goal-select').addEventListener('change', (e) => {
    updateSettings({ dailyGoal: Number(e.target.value) });
    render(root);
  });

  // Remember which deck the user picked before jumping to flashcards.
  root.querySelectorAll('[data-study-deck]').forEach((a) =>
    a.addEventListener('click', () => updateSettings({ lastDeck: a.dataset.studyDeck })),
  );
}

function statTile(label, value, hint, iconName) {
  return `
    <article class="panel stat">
      <span class="stat__icon">${icon(iconName)}</span>
      <p class="stat__value">${value}</p>
      <p class="stat__label">${label}</p>
      <p class="muted small">${hint}</p>
    </article>`;
}

function deckRow(deck) {
  const c = deckCounts(wordsInDeck(deck.id));
  const learnedPct = Math.round((c.learned / c.total) * 100);
  const masteredPct = Math.round((c.mastered / c.total) * 100);
  return `
    <li class="deck-row">
      <span class="deck-row__zh" lang="zh-CN">${esc(deck.zh)}</span>
      <div class="deck-row__body">
        <div class="deck-row__top">
          <strong>${esc(deck.name)}</strong>
          <span class="tag tag--${deck.group === 'HSK' ? 'hsk' : 'pro'}">${esc(deck.group)}</span>
          <span class="muted small deck-row__counts">${c.learned}/${c.total} learned${c.due ? ` · <b>${c.due} due</b>` : ''}</span>
        </div>
        <div class="progress" role="progressbar" aria-label="${esc(deck.name)} progress"
          aria-valuemin="0" aria-valuemax="100" aria-valuenow="${learnedPct}">
          <span class="progress__learned" style="width:${learnedPct}%"></span>
          <span class="progress__mastered" style="width:${masteredPct}%"></span>
        </div>
      </div>
      <a class="btn btn--ghost btn--sm" href="#/cards" data-study-deck="${deck.id}">Study</a>
    </li>`;
}

export const title = 'Dashboard';

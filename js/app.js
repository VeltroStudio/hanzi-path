/**
 * Hanzi Path entry point.
 *
 * A small hash router (#/cards, #/talk/greetings, ...) renders one view at a
 * time into <main>. Hash routing needs no server configuration, so the app
 * works on GitHub Pages as plain static files.
 *
 * View contract: each view module exports `title` and `render(root, params)`;
 * render may return a cleanup function, called before the next view renders
 * (used to stop audio, recording and keyboard listeners).
 */

import { loadState, subscribe, updateSettings } from './storage.js';
import { applyTheme, resolvedTheme, watchSystemTheme } from './theme.js';
import { loadVoices, loadRecordings, initDictation, speak, stopSpeaking } from './speech.js';
import { currentStreak } from './stats.js';
import { loadGlossary } from './gloss.js';
import { initTooltips } from './tooltip.js';
import { allDueCount } from './srs.js';

import * as dashboard from './views/dashboard.js';
import * as flashcards from './views/flashcards.js';
import * as speakView from './views/speak.js';
import * as conversation from './views/conversation.js';
import * as settings from './views/settings.js';
import * as feedback from './views/feedback.js';
import { createQuizPage } from './views/quiz.js';

const ROUTES = {
  '': dashboard,
  cards: flashcards,
  quiz: createQuizPage('quiz'),
  listen: createQuizPage('listen'),
  speak: speakView,
  talk: conversation,
  settings,
  feedback,
};

const main = document.getElementById('main');
let cleanup = null;

/** Parse "#/talk/greetings" into { name: 'talk', params: { id: 'greetings' } }. */
function parseHash() {
  const [name = '', id] = location.hash.replace(/^#\/?/, '').split('/');
  return { name: ROUTES[name] ? name : '', params: { id: id && decodeURIComponent(id) } };
}

function navigate() {
  const { name, params } = parseHash();
  const view = ROUTES[name];

  if (typeof cleanup === 'function') cleanup();
  stopSpeaking();

  cleanup = view.render(main, params);
  document.title = `${view.title} · Hanzi Path`;

  document.querySelectorAll('[data-nav]').forEach((link) => {
    const active = link.dataset.nav === name;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  // Move focus to the new content for keyboard and screen-reader users,
  // without stealing it on the first load.
  if (navigate.initialized) {
    main.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }
  navigate.initialized = true;
}

/** Header badges: streak and number of due cards. */
function updateBadges() {
  const streak = currentStreak();
  const streakEl = document.getElementById('streak-count');
  if (streakEl) {
    streakEl.textContent = streak;
    streakEl.closest('.streak-badge')?.classList.toggle('is-active', streak > 0);
    streakEl.closest('.streak-badge')?.setAttribute('title', `${streak}-day study streak`);
  }
  const due = allDueCount();
  document.querySelectorAll('[data-due-badge]').forEach((el) => {
    el.textContent = due > 99 ? '99+' : String(due);
    el.hidden = due === 0;
  });
}

/**
 * Global audio: any element with data-say reads its text aloud. One listener
 * covers every view, including content rendered later.
 */
function handleAudioClicks(e) {
  const btn = e.target.closest('[data-say]');
  if (!btn) return;
  e.preventDefault();
  btn.classList.add('is-playing');
  speak(btn.dataset.say).finally(() => btn.classList.remove('is-playing'));
}

async function init() {
  loadState();
  applyTheme();
  watchSystemTheme();
  loadVoices();
  loadRecordings();

  document.getElementById('theme-toggle').addEventListener('click', () => {
    updateSettings({ theme: resolvedTheme() === 'dark' ? 'light' : 'dark' });
    applyTheme();
  });
  document.addEventListener('click', handleAudioClicks);

  initTooltips();
  subscribe(updateBadges);
  window.addEventListener('hashchange', navigate);
  // Both resolve before the first render: views read the glossary and whether speaking practice works here.
  await Promise.all([loadGlossary(), initDictation()]);

  updateBadges();
  navigate();
}

init();

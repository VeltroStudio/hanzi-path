/**
 * Small UI helpers shared by every view.
 */

/** Escape text before interpolating it into an HTML template. */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Reference an icon from the SVG sprite in index.html. */
export function icon(name, className = '') {
  return `<svg class="icon ${className}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;
}

/**
 * A speaker button. Clicks are handled globally in app.js: any element with
 * data-say reads its text aloud, so views never wire up audio themselves.
 */
export function audioButton(text, label = 'Play audio', className = '') {
  return `<button type="button" class="icon-btn audio-btn ${className}" data-say="${esc(text)}" aria-label="${esc(label)}" title="${esc(label)}">${icon('volume')}</button>`;
}

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Pick `n` random items. */
export function sample(items, n) {
  return shuffle(items).slice(0, n);
}

let toastTimer;
/** Brief status message, announced to screen readers via aria-live. */
export function toast(message, tone = 'info') {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.dataset.tone = tone;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3200);
}

/** Pluralize: plural(3, 'word') -> "3 words". */
export function plural(n, word, pluralWord = `${word}s`) {
  return `${n} ${n === 1 ? word : pluralWord}`;
}

/** Horizontal deck chooser used by flashcards, quizzes and speaking practice. */
export function deckChips(decks, activeId, { includeAll = false, counts = null } = {}) {
  const items = includeAll ? [{ id: 'all', name: 'All decks', zh: '全部' }, ...decks] : decks;
  return `
    <div class="chip-row" role="radiogroup" aria-label="Choose a deck">
      ${items.map((d) => {
        const badge = counts?.[d.id];
        return `
        <button type="button" class="chip ${d.id === activeId ? 'is-active' : ''}" role="radio"
          aria-checked="${d.id === activeId}" data-deck="${d.id}">
          <span class="chip__zh" lang="zh-CN">${esc(d.zh)}</span>
          <span>${esc(d.name)}</span>
          ${badge ? `<span class="chip__badge" title="${esc(badge.title)}">${badge.value}</span>` : ''}
        </button>`;
      }).join('')}
    </div>`;
}

/** Message shown when the browser lacks a speech feature. */
export function supportNotice(feature) {
  let text = 'Text-to-speech isn’t available in this browser, so audio won’t play.';
  if (feature === 'recognition') {
    text = 'Speech recognition isn’t available in this browser. Use Chrome, Edge or Safari over HTTPS to practise speaking. You can still listen to every word.';
  }
  return `<div class="notice" role="note">${icon('info')}<p>${text}</p></div>`;
}

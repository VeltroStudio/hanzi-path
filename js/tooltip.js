/**
 * Translation tooltips for any markup produced by gloss.js.
 *
 *   .gl-w  a word     -> pinyin, meaning, HSK level, audio button
 *                        (+ the sentence translation and breakdown if inside a sentence)
 *   .gl-s  a sentence -> translation and word-by-word breakdown
 *                        (shown when hovering the sentence outside any word, e.g. punctuation)
 *
 * Desktop: appears on hover at the cursor, hides when the pointer leaves
 * (with a short grace period so you can move into it and press play).
 * Touch: tap a word to show it, tap anywhere else to dismiss.
 * It always repositions to stay inside the viewport.
 *
 * One delegated listener set handles the whole app, so views only need to
 * render gloss markup; nothing has to be wired per element.
 */

import { lookupWord, segment, sentenceTranslation, meaningIn, languageName } from './gloss.js';
import { getState } from './storage.js';
import { esc, icon } from './ui.js';

const MARGIN = 8; // minimum distance from the viewport edge
const CURSOR_GAP = 14; // distance between cursor and tooltip
const HIDE_DELAY = 140; // ms to travel from the text into the tooltip

let tip;
let activeEl = null;
let hideTimer = null;
let pinned = false; // opened by tap: stays until the next tap elsewhere

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */

function levelTags(entry) {
  const tags = [];
  if (entry.hsk) tags.push(`<span class="tag tag--hsk">HSK ${entry.hsk}</span>`);
  if (entry.topic) tags.push(`<span class="tag tag--pro">${esc(entry.topic)}</span>`);
  if (!tags.length) tags.push('<span class="tag tag--muted">Not in HSK</span>');
  return tags.join('');
}

/** Meaning in the language chosen in Settings, with English underneath when they differ. */
function meaningLines(text, entry) {
  const lang = getState().settings.meaningLang || 'en';
  const m = meaningIn(text, entry.en, lang);
  if (lang === 'en') return `<p class="gt__en">${esc(entry.en)}</p>`;
  if (!m.translated) {
    return `<p class="gt__en">${esc(entry.en)}</p>
      <p class="gt__alt">No ${esc(languageName(lang))} translation yet, showing English.</p>`;
  }
  return `<p class="gt__en" lang="${esc(lang)}">${esc(m.text)}</p>
    <p class="gt__alt">English: ${esc(entry.en)}</p>`;
}

function wordCard(text, entry) {
  return `
    <div class="gt__word">
      <div class="gt__head">
        <span class="gt__hanzi" lang="zh-CN">${esc(text)}</span>
        <span class="gt__pinyin">${esc(entry.pinyin)}</span>
        <button type="button" class="icon-btn icon-btn--sm gt__play" data-say="${esc(text)}" aria-label="Play ${esc(text)}">${icon('volume')}</button>
      </div>
      ${meaningLines(text, entry)}
      <div class="gt__tags">${levelTags(entry)}</div>
    </div>`;
}

function sentenceCard(text, english, currentWord) {
  const rows = segment(text)
    .map((seg) => [seg, lookupWord(seg)])
    .filter(([, entry]) => entry)
    .map(([seg, entry]) => `
      <li class="${seg === currentWord ? 'is-current' : ''}">
        <span class="gt__bd-zh" lang="zh-CN">${esc(seg)}</span>
        <span class="gt__bd-py">${esc(entry.pinyin)}</span>
        <span class="gt__bd-en">${esc(meaningIn(seg, entry.en, getState().settings.meaningLang).text)}</span>
      </li>`)
    .join('');
  return `
    <div class="gt__sentence">
      <div class="gt__label">
        <span>Sentence</span>
        <button type="button" class="icon-btn icon-btn--sm gt__play" data-say="${esc(text)}" aria-label="Play sentence">${icon('volume')}</button>
      </div>
      ${english ? `<p class="gt__translation">${esc(english)}</p>` : ''}
      ${rows ? `<ol class="gt__breakdown" aria-label="Word by word">${rows}</ol>` : ''}
    </div>`;
}

/** Build tooltip HTML for a hovered element, or null if there's nothing to show. */
function contentFor(el) {
  const sentenceEl = el.closest('.gl-s');
  const sentence = sentenceEl
    ? { text: sentenceEl.dataset.gs, en: sentenceTranslation(sentenceEl.dataset.gs, sentenceEl.dataset.gsEn) }
    : null;

  if (el.matches('.gl-w')) {
    const word = el.dataset.gw;
    const entry = lookupWord(word);
    if (!entry) return null;
    return wordCard(word, entry) + (sentence ? sentenceCard(sentence.text, sentence.en, word) : '');
  }
  return sentence ? sentenceCard(sentence.text, sentence.en, null) : null;
}

/* ------------------------------------------------------------------ */
/* Show / hide / position                                              */
/* ------------------------------------------------------------------ */

/**
 * Place the tooltip below the anchor, flipping above it or shifting
 * sideways whenever it would leave the viewport.
 * @param {number} x       Horizontal anchor (cursor x, or the word's centre for taps).
 * @param {number} below   y the tooltip may start at when shown underneath.
 * @param {number} above   y the tooltip must end at when flipped on top.
 */
function position(x, below, above = below) {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const { width, height } = tip.getBoundingClientRect();

  let left = x + CURSOR_GAP;
  if (left + width > vw - MARGIN) left = x - width - CURSOR_GAP; // flip to the left of the cursor
  left = Math.min(Math.max(MARGIN, left), vw - width - MARGIN);

  let top = below + CURSOR_GAP;
  if (top + height > vh - MARGIN) top = above - height - CURSOR_GAP; // flip above
  top = Math.min(Math.max(MARGIN, top), vh - height - MARGIN);

  // Grow from the corner nearest the word, so the tooltip appears to come from it.
  const fromLeft = left + width / 2 >= x;
  tip.style.setProperty('--gt-origin', `${top >= below ? 'top' : 'bottom'} ${fromLeft ? 'left' : 'right'}`);
  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(top)}px`;
}

function show(el, x, below, above) {
  const html = contentFor(el);
  if (!html) return;
  clearTimeout(hideTimer);
  if (activeEl && activeEl !== el) setActive(activeEl, false);

  activeEl = el;
  setActive(el, true);
  tip.innerHTML = html;
  tip.hidden = false;
  position(x, below, above);
  // Restart the fade-in for each new target.
  tip.classList.remove('is-visible');
  void tip.offsetWidth; // eslint-disable-line no-void
  tip.classList.add('is-visible');
}

function hide() {
  clearTimeout(hideTimer);
  pinned = false;
  if (activeEl) setActive(activeEl, false);
  activeEl = null;
  tip.classList.remove('is-visible');
  tip.hidden = true;
}

function scheduleHide() {
  clearTimeout(hideTimer);
  hideTimer = setTimeout(hide, HIDE_DELAY);
}

function setActive(el, on) {
  el.classList.toggle('is-glossed', on);
  if (on) el.setAttribute('aria-describedby', 'gloss-tip');
  else el.removeAttribute('aria-describedby');
}

/** The innermost glossable element under an event target. */
function targetOf(node) {
  return node instanceof Element ? node.closest('.gl-w, .gl-s') : null;
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

function onPointerOver(e) {
  if (e.pointerType !== 'mouse' || pinned) return;
  if (tip.contains(e.target)) {
    clearTimeout(hideTimer); // moved into the tooltip: keep it open
    return;
  }
  const el = targetOf(e.target);
  if (el && el !== activeEl) show(el, e.clientX, e.clientY);
  else if (el) clearTimeout(hideTimer);
}

function onPointerOut(e) {
  if (e.pointerType !== 'mouse' || pinned || !activeEl) return;
  const to = e.relatedTarget;
  if (to instanceof Node && (tip.contains(to) || activeEl.contains(to))) return;
  // Moving from a word to its own sentence's gap (or vice versa) re-targets via pointerover.
  scheduleHide();
}

/** Touch and pen: tap to open, tap elsewhere to close. */
function onPointerUp(e) {
  if (e.pointerType === 'mouse') return;
  if (tip.contains(e.target)) return; // e.g. the play button inside the tooltip
  const el = targetOf(e.target);
  if (!el) {
    if (activeEl) hide();
    return;
  }
  if (el === activeEl && pinned) {
    hide();
    return;
  }
  const rect = el.getBoundingClientRect();
  // Anchor to the word itself so the tooltip never covers what was tapped.
  show(el, rect.left + rect.width / 2, rect.bottom, rect.top);
  pinned = true;
}

/** Create the tooltip element and attach the app-wide listeners. Call once. */
export function initTooltips() {
  tip = document.createElement('div');
  tip.id = 'gloss-tip';
  tip.className = 'gt';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.append(tip);

  document.addEventListener('pointerover', onPointerOver);
  document.addEventListener('pointerout', onPointerOut);
  document.addEventListener('pointerup', onPointerUp);
  tip.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && !pinned) scheduleHide();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeEl) hide();
  });
  // A fixed tooltip would drift away from its text, so close it on scroll, resize and navigation.
  window.addEventListener('scroll', (e) => {
    if (activeEl && !(e.target instanceof Node && tip.contains(e.target))) hide();
  }, { passive: true, capture: true });
  window.addEventListener('resize', () => activeEl && hide());
  window.addEventListener('hashchange', hide);
}

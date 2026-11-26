/**
 * Glossary: word and sentence translations for the hover tooltips.
 *
 * Data lives in data/glossary.json (built by tools/build-glossary.py, and safe
 * to edit by hand):
 *
 *   {
 *     "words":     { "喜欢": { "pinyin": "xǐhuan", "en": "to like", "hsk": 1, "topic"?: "Business" } },
 *     "sentences": { "我喜欢吃米饭。": { "en": "I like eating rice.", "segments": ["我", "喜欢", ...] } }
 *   }
 *
 * Views don't touch the data directly. They call glossWord() / glossSentence()
 * to produce markup, and tooltip.js turns that markup into tooltips. Text that
 * isn't in "sentences" is split at runtime by longest match against "words",
 * so new example sentences get word-by-word tooltips automatically.
 */

import { esc } from './ui.js';

let words = {};
let sentences = {};
let longestWord = 1;
/** data/translations.json: { languages: { en: "English", fr: "Français" }, words: { "你好": { fr: "bonjour" } } } */
let translations = { languages: { en: 'English' }, words: {} };

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

/** Fetch the glossary and translations once at startup. Without them, Chinese text renders plainly. */
export async function loadGlossary() {
  const [glossary, translated] = await Promise.allSettled([
    fetchJson('data/glossary.json'),
    fetchJson('data/translations.json'),
  ]);
  if (glossary.status === 'fulfilled') {
    words = glossary.value.words || {};
    sentences = glossary.value.sentences || {};
    longestWord = Math.max(1, ...Object.keys(words).map((w) => [...w].length));
  } else {
    console.warn('[gloss] Glossary unavailable, tooltips disabled:', glossary.reason);
  }
  if (translated.status === 'fulfilled') translations = translated.value;
  else console.warn('[gloss] Translations unavailable, meanings in English only:', translated.reason);
}

/** Languages a meaning can be shown in: [["en", "English"], ["fr", "Français"], ...]. */
export function meaningLanguages() {
  return Object.entries(translations.languages || { en: 'English' });
}

export function languageName(code) {
  return translations.languages?.[code] || 'English';
}

/**
 * A word's meaning in the chosen language, falling back to English.
 * @param {string} word      Chinese word.
 * @param {string} english   English meaning to fall back on.
 * @param {string} lang      Language code from settings.
 * @returns {{text: string, lang: string, translated: boolean}}
 *   translated is false when the requested language had no entry and English is shown instead.
 */
export function meaningIn(word, english, lang) {
  if (lang && lang !== 'en') {
    const text = translations.words?.[word]?.[lang];
    if (text) return { text, lang, translated: true };
    return { text: english, lang: 'en', translated: false };
  }
  return { text: english, lang: 'en', translated: true };
}

/** @returns {{pinyin:string, en:string, hsk?:number, topic?:string} | null} */
export function lookupWord(text) {
  return words[text] || null;
}

const CJK = /[㐀-鿿]/;

/**
 * Split Chinese text into words: the stored split when there is one,
 * otherwise greedy longest match against the glossary.
 * @returns {string[]}
 */
export function segment(text) {
  if (sentences[text]?.segments) return sentences[text].segments;
  const chars = [...text];
  const out = [];
  let i = 0;
  while (i < chars.length) {
    let len = Math.min(longestWord, chars.length - i);
    // Shrink until we hit a known word (single characters always pass).
    while (len > 1 && !words[chars.slice(i, i + len).join('')]) len -= 1;
    const piece = chars.slice(i, i + len).join('');
    // Merge runs of non-Chinese characters (punctuation, Latin, digits) into one segment.
    if (!CJK.test(piece) && out.length && !CJK.test(out[out.length - 1])) out[out.length - 1] += piece;
    else out.push(piece);
    i += len;
  }
  return out;
}

/** English translation of a whole sentence, if known. */
export function sentenceTranslation(text, fallback = '') {
  return sentences[text]?.en || fallback;
}

/**
 * Markup for a single word. The visible text is unchanged; the span only
 * carries data for the tooltip.
 */
export function glossWord(text) {
  if (!lookupWord(text)) return `<span lang="zh-CN">${esc(text)}</span>`;
  return `<span class="gl-w" lang="zh-CN" data-gw="${esc(text)}">${esc(text)}</span>`;
}

/**
 * Markup for a sentence: every known word becomes hoverable, and the sentence
 * as a whole carries its English translation for the breakdown view.
 * @param {string} text     Chinese sentence.
 * @param {string} english  Translation, used if the glossary has none.
 */
export function glossSentence(text, english = '') {
  const inner = segment(text)
    .map((seg) => (lookupWord(seg)
      ? `<span class="gl-w" data-gw="${esc(seg)}">${esc(seg)}</span>`
      : esc(seg)))
    .join('');
  return `<span class="gl-s" lang="zh-CN" data-gs="${esc(text)}" data-gs-en="${esc(sentenceTranslation(text, english))}">${inner}</span>`;
}

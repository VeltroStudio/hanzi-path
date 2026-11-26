/**
 * Browser speech features:
 *   - Text-to-speech (Web Speech API speechSynthesis) for every word and sentence.
 *   - Speech recognition (SpeechRecognition / webkitSpeechRecognition) for
 *     pronunciation practice, plus a character-level scorer.
 *
 * Support varies: TTS works in all modern browsers but needs a Chinese voice
 * installed; recognition works in Chrome, Edge and Safari, not in Firefox.
 * Recognition also requires HTTPS, which GitHub Pages provides.
 */

import { getState } from './storage.js';

const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
const Recognition = typeof window !== 'undefined'
  ? window.SpeechRecognition || window.webkitSpeechRecognition
  : undefined;

export const ttsSupported = Boolean(synth);
/**
 * True when speaking practice can work in this view. A live binding: it also
 * becomes true once Claude's dictation is available (see initDictation()).
 */
export let recognitionSupported = Boolean(Recognition);
/** Running inside a Claude page that has no dictation for this device. */
let inClaudeFrame = false;
/**
 * The microphone was refused because of where the app runs (an iPhone browser
 * inside a Claude page), not because of anything the learner can change.
 * Views end the attempt quietly for this error instead of showing a message.
 */
function silentMicError() {
  return Object.assign(new Error('Microphone unavailable in this view'), { silent: true });
}

/* ------------------------------------------------------------------ */
/* Text-to-speech                                                      */
/* ------------------------------------------------------------------ */

let voices = [];

/** Voices load asynchronously in Chrome; resolve once they're available (or after 1.5 s). */
export function loadVoices() {
  if (!synth) return Promise.resolve([]);
  return new Promise((resolve) => {
    const done = () => {
      voices = synth.getVoices();
      resolve(voices);
    };
    if (synth.getVoices().length) return done();
    synth.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 1500);
  });
}

/** Chinese voices, Mainland Mandarin first. */
export function chineseVoices() {
  const rank = (v) => (/zh[-_]CN/i.test(v.lang) ? 0 : /zh[-_]TW/i.test(v.lang) ? 1 : 2);
  return voices.filter((v) => /^(zh|cmn)/i.test(v.lang)).sort((a, b) => rank(a) - rank(b));
}

function pickVoice() {
  const preferred = getState().settings.voiceURI;
  const zh = chineseVoices();
  return zh.find((v) => v.voiceURI === preferred) || zh[0] || null;
}

/* ------------------------------------------------------------------ */
/* Recorded audio (ElevenLabs MP3s, see tools/generate-audio.mjs)       */
/* ------------------------------------------------------------------ */

/** text -> file name, from audio/manifest.json. Empty until loaded (or if absent). */
let recordings = {};
let currentAudio = null; // { audio, stop } for the clip playing now
let playToken = 0; // increments on every new playback so stale callbacks are ignored

/** Load the recordings manifest. Missing manifest is fine: everything uses TTS. */
export async function loadRecordings() {
  try {
    const res = await fetch('audio/manifest.json', { cache: 'no-cache' });
    if (res.ok) recordings = (await res.json()).files || {};
  } catch {
    recordings = {};
  }
  return Object.keys(recordings).length;
}



function playRecording(text, rate) {
  return new Promise((resolve, reject) => {
    const audio = new Audio(`audio/${recordings[text]}`);
    // Recordings are natural speed; the "Speaking speed" setting (default 0.85)
    // maps to playback rate relative to 0.85, pitch preserved.
    audio.defaultPlaybackRate = audio.playbackRate = Math.min(1.5, Math.max(0.5, rate / 0.85));
    // stopSpeaking() calls this so anyone awaiting speak() is released.
    currentAudio = { audio, stop: resolve };
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error('Audio file failed to load'));
    audio.play().catch(reject);
  });
}

/* ------------------------------------------------------------------ */
/* Text-to-speech (browser voices)                                      */
/* ------------------------------------------------------------------ */

function speakWithVoice(text, rate, token) {
  if (!synth) return Promise.resolve();
  return new Promise((resolve) => {
    const start = () => {
      if (token !== playToken) return resolve(); // superseded while waiting
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'zh-CN';
      utterance.rate = rate;
      const voice = pickVoice();
      if (voice) utterance.voice = voice;

      // Safety net: some browsers never fire onend (e.g. no voice installed).
      const fallback = setTimeout(resolve, 1500 + text.length * 450);
      const finish = () => {
        clearTimeout(fallback);
        resolve();
      };
      utterance.onend = finish;
      utterance.onerror = finish;
      synth.resume(); // Chromium can get stuck in a paused state
      synth.speak(utterance);
    };
    // Chromium (Chrome, Edge) can silently drop an utterance queued in the same
    // tick as cancel(), so give the engine a moment after stopping old speech.
    if (synth.speaking || synth.pending) {
      synth.cancel();
      setTimeout(start, 80);
    } else {
      start();
    }
  });
}

/**
 * Read Chinese text aloud: the recorded MP3 when there is one, the browser's
 * voice otherwise (or if the recording can't play).
 * @returns {Promise<void>} resolves when playback ends (or fails), so callers can sequence lines.
 */
export async function speak(text, { rate } = {}) {
  if (!text) return;
  stopSpeaking();
  const token = ++playToken;
  const r = rate ?? getState().settings.speechRate;

  if (recordings[text]) {
    try {
      await playRecording(text, r);
      return;
    } catch (err) {
      if (token !== playToken) return; // stopped or replaced, not a real failure
      console.warn('[speech] Recording failed, using browser voice:', err);
    }
  }
  await speakWithVoice(text, r, token);
}

export function stopSpeaking() {
  playToken += 1;
  if (currentAudio) {
    const { audio, stop } = currentAudio;
    currentAudio = null;
    audio.onended = audio.onerror = null;
    audio.pause();
    stop();
  }
  if (synth && (synth.speaking || synth.pending)) synth.cancel();
}

/* ------------------------------------------------------------------ */
/* Speech recognition                                                  */
/* ------------------------------------------------------------------ */

const RECOGNITION_ERRORS = {
  'not-allowed': 'Microphone access was blocked. Allow it in your browser’s site settings.',
  'service-not-allowed': 'Speech recognition is disabled in this browser.',
  'no-speech': 'No speech was detected. Try again and speak clearly.',
  'audio-capture': 'No microphone was found.',
  network: 'Speech recognition needs an internet connection.',
  aborted: 'Recording stopped.',
};

/* ------------------------------------------------------------------ */
/* Claude dictation (when the app runs as a published Claude page)     */
/* ------------------------------------------------------------------ */

/**
 * On a Claude page the browser's own microphone is blocked, but the page can
 * use Claude's dictation capability: the platform holds the microphone, shows
 * its own "Listening" control, and hands the page the words as text.
 * Elsewhere (GitHub Pages, localhost) window.claude doesn't exist and the
 * browser's SpeechRecognition is used instead.
 */
let dictation = null;

/** Resolve the dictation capability if this page runs inside a Claude viewer. */
export async function initDictation() {
  if (!window.claude?.use) return false;
  try {
    // use() resolves null after 10 s when no viewer answers; don't hold up startup that long.
    dictation = await Promise.race([
      window.claude.use('dictation'),
      new Promise((resolve) => setTimeout(() => resolve(null), 3000)),
    ]);
  } catch {
    dictation = null;
  }
  if (dictation) {
    recognitionSupported = true;
  } else if (window.self !== window.top) {
    // Framed in a Claude viewer without dictation (iPhone, Safari): the mic
    // stays on and tries the browser's recognizer, which the frame usually
    // blocks; if it does, the error explains why instead of blaming settings.
    inClaudeFrame = true;
  }
  return Boolean(dictation);
}

const DICTATION_ERRORS = {
  not_granted: 'Microphone access is off for this page. Turn on dictation in the page’s Permissions menu to practise speaking.',
  dismissed: 'Allow the microphone when asked to practise speaking.',
  unavailable: 'Mandarin dictation isn’t available in this browser or account. Try Chrome or Edge.',
  rate_limited: 'The microphone is busy. Try again in a moment.',
  upstream_error: 'The microphone or speech service failed. Try again.',
  no_gesture: 'Tap the microphone button to start.',
  no_speech: 'No speech was detected. Try again and speak clearly.',
};

/** Pause after the last settled phrase before we stop listening on our own. */
const DICTATION_SETTLE_MS = 1200;
/** Longest single attempt, in case the viewer never stops talking. */
const DICTATION_MAX_MS = 15000;

/**
 * One utterance via Claude dictation. start() must run synchronously inside
 * the viewer's click, so this function awaits nothing before calling it.
 */
function listenWithDictation(lang) {
  const d = dictation;
  const offs = [];
  let finals = '';
  let partial = '';
  let settleTimer;
  let maxTimer;
  let started = false;

  const stop = () => {
    clearTimeout(settleTimer);
    clearTimeout(maxTimer);
    d.stop().catch(() => {});
  };

  const promise = new Promise((resolve, reject) => {
    const finish = (err) => {
      clearTimeout(settleTimer);
      clearTimeout(maxTimer);
      offs.splice(0).forEach((off) => off());
      const text = `${finals}${partial}`.trim();
      if (text) resolve([text]);
      else reject(err || new Error(DICTATION_ERRORS.no_speech));
    };

    offs.push(d.onPartial(({ text }) => {
      partial = text;
      if (text) clearTimeout(settleTimer); // still talking
    }));
    offs.push(d.onFinal(({ text }) => {
      finals += text;
      partial = '';
      clearTimeout(settleTimer);
      settleTimer = setTimeout(stop, DICTATION_SETTLE_MS);
    }));
    offs.push(d.onState(({ state, reason }) => {
      if (state === 'listening' && !started) {
        started = true;
        maxTimer = setTimeout(stop, DICTATION_MAX_MS);
      }
      if (state === 'idle' && started) {
        const failed = reason && !['stopped', 'viewer_stopped', 'hidden', 'time_limit'].includes(reason);
        finish(failed ? new Error(DICTATION_ERRORS[reason] || DICTATION_ERRORS.upstream_error) : null);
      }
    }));

    d.start({ language: lang }).catch((err) => {
      if (err?.code === 'stopped') return finish(null); // stopped before it began listening
      finish(new Error(DICTATION_ERRORS[err?.code] || err?.message || DICTATION_ERRORS.upstream_error));
    });
  });

  return { promise, stop };
}

/**
 * Listen for one Mandarin utterance.
 * @returns {{promise: Promise<string[]>, stop: () => void}}
 *   promise resolves with the recognizer's alternative transcripts (best first).
 */
export function listen({ lang = 'zh-CN', maxAlternatives = 5 } = {}) {
  if (dictation) {
    stopSpeaking(); // Don't let the app's own audio get transcribed.
    return listenWithDictation(lang.slice(0, 2)); // dictation takes "zh"
  }
  if (!Recognition) {
    return { promise: Promise.reject(new Error('Speech recognition is not supported in this browser.')), stop() {} };
  }
  stopSpeaking(); // Don't let the app's own audio get transcribed.

  const rec = new Recognition();
  rec.lang = lang;
  rec.interimResults = false;
  rec.continuous = false;
  rec.maxAlternatives = maxAlternatives;

  const promise = new Promise((resolve, reject) => {
    let settled = false;
    rec.onresult = (event) => {
      settled = true;
      const result = event.results[0];
      resolve(Array.from(result, (alt) => alt.transcript));
    };
    rec.onerror = (event) => {
      settled = true;
      const blocked = event.error === 'not-allowed' || event.error === 'service-not-allowed';
      if (blocked && inClaudeFrame) return reject(silentMicError());
      reject(new Error(RECOGNITION_ERRORS[event.error] || `Speech recognition error: ${event.error}`));
    };
    rec.onend = () => {
      if (!settled) reject(new Error(RECOGNITION_ERRORS['no-speech']));
    };
  });

  try {
    rec.start();
  } catch (err) {
    return { promise: Promise.reject(inClaudeFrame ? silentMicError() : err), stop() {} };
  }
  return { promise, stop: () => rec.stop() };
}

/* ------------------------------------------------------------------ */
/* Pronunciation scoring                                               */
/* ------------------------------------------------------------------ */

const DIGITS = '零一二三四五六七八九';

/** Convert an integer below 100,000 to Chinese numerals, e.g. 35 -> 三十五. */
export function numberToChinese(n) {
  if (n === 0) return DIGITS[0];
  const units = ['', '十', '百', '千', '万'];
  const digits = String(n).split('').map(Number);
  let out = '';
  let pendingZero = false;
  digits.forEach((d, i) => {
    const unit = units[digits.length - 1 - i];
    if (d === 0) {
      pendingZero = out.length > 0;
      return;
    }
    if (pendingZero) out += DIGITS[0];
    pendingZero = false;
    out += DIGITS[d] + unit;
  });
  // 一十五 is read 十五.
  return out.startsWith('一十') ? out.slice(1) : out;
}

/** Keep only Chinese characters, turning any Arabic numerals the recognizer returns into hanzi. */
function normalizeChinese(text) {
  return text
    .replace(/\d+/g, (m) => (m.length <= 5 ? numberToChinese(Number(m)) : m))
    .replace(/[^㐀-鿿]/g, '');
}

/**
 * Longest common subsequence between target and heard text, returning which
 * target characters were matched. Order-aware, so it tolerates an extra or
 * missing character without failing the whole sentence.
 */
function matchCharacters(target, heard) {
  const a = [...target];
  const b = [...heard];
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const matched = new Array(a.length).fill(false);
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      matched[i] = true;
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  return { matched, common: dp[0][0], heardLength: b.length };
}

/**
 * Score what the learner said against the target text.
 *
 * The recognizer returns characters, not sounds, so the score measures how
 * many target characters it heard (penalizing extra ones). A tone mistake that
 * turns 买 (mǎi, buy) into 卖 (mài, sell) shows up as a miss.
 *
 * @param {string} target       Expected Chinese text.
 * @param {string[]} alternatives Transcripts from listen().
 * @returns {{score:number, heard:string, chars:{ch:string, ok:boolean}[]}}
 */
export function scorePronunciation(target, alternatives) {
  const goal = normalizeChinese(target);
  let best = { score: 0, heard: alternatives[0] || '', matched: new Array([...goal].length).fill(false) };

  for (const alt of alternatives) {
    const heard = normalizeChinese(alt);
    const { matched, common, heardLength } = matchCharacters(goal, heard);
    // Like an F1 score: rewards hearing every target character without extras.
    const score = goal.length ? Math.round(((2 * common) / ([...goal].length + heardLength)) * 100) : 0;
    if (score > best.score) best = { score, heard: alt, matched };
  }
  return {
    score: best.score,
    heard: best.heard,
    chars: [...goal].map((ch, i) => ({ ch, ok: best.matched[i] })),
  };
}

/** Feedback message for a score. */
export function feedbackFor(score) {
  if (score >= 90) return { label: 'Excellent!', tone: 'success', tip: 'Native-like clarity. Keep it up.' };
  if (score >= 70) return { label: 'Good job', tone: 'success', tip: 'Almost there. Listen again and match the tones.' };
  if (score >= 40) return { label: 'Keep practicing', tone: 'warning', tip: 'Some characters were missed. Slow down and stress each syllable.' };
  return { label: 'Try again', tone: 'danger', tip: 'Play the audio, then repeat it one phrase at a time.' };
}

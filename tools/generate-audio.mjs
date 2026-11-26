#!/usr/bin/env node
/**
 * Record every word, example sentence and dialogue line with ElevenLabs.
 *
 * Usage (from the hanzi-path folder, after `npm install`):
 *   npm run audio                 # record anything new
 *   npm run audio -- --force      # re-record everything (e.g. after changing voices)
 *
 * The API key is read from ELEVENLABS_API_KEY, or from .env.local (created by
 * `npx @elevenlabs/cli onboard init`). It is never written into the project.
 *
 * Output:
 *   audio/<hash>.mp3      one file per unique text (hash = FNV-1a of the text)
 *   audio/manifest.json   { model, voices, files: { "<text>": "<hash>.mp3" } }
 *
 * The app loads the manifest at startup and plays a recording whenever one
 * exists, falling back to the browser's own voices otherwise.
 */

import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import { createWriteStream, existsSync, mkdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'audio');
const FORCE = process.argv.includes('--force');

/** Native Mandarin voices from the ElevenLabs Voice Library. */
const VOICES = {
  primary: { id: '8RCmdqih4CKjJ7Bd3ZxT', name: 'Ladaisy (standard Mandarin, female)' }, // words, sentences, dialogue speaker A
  secondary: { id: 'AwQL7jPTLzD7hSLmirIM', name: 'BoHai (standard Mandarin, male)' }, // dialogue speaker B
};
const MODEL = 'eleven_v4';
const FORMAT = 'mp3_44100_64'; // ~8 KB per second: small enough to ship with a static site
const CONCURRENCY = 2; // stays under the plan's limit of 3 concurrent requests

if (!process.env.ELEVENLABS_API_KEY && existsSync(join(ROOT, '.env.local'))) {
  process.loadEnvFile(join(ROOT, '.env.local'));
}
if (!process.env.ELEVENLABS_API_KEY) {
  console.error('Set ELEVENLABS_API_KEY, or run `npx -y @elevenlabs/cli@latest onboard init` to create .env.local.');
  process.exit(1);
}

const client = new ElevenLabsClient(); // reads ELEVENLABS_API_KEY

/** FNV-1a 32-bit hash of the UTF-8 bytes, as 8 hex characters. Stable file names. */
function hash(text) {
  let h = 0x811c9dc5;
  for (const byte of Buffer.from(text, 'utf8')) {
    h ^= byte;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** Every Chinese text the app can read aloud, mapped to the voice that should say it. */
async function collectTexts() {
  const { WORDS } = await import('../js/data/vocabulary.js');
  const { DIALOGUES } = await import('../js/data/dialogues.js');
  const texts = new Map();
  const add = (text, voice) => {
    if (!texts.has(text)) texts.set(text, voice);
  };
  for (const w of WORDS) {
    add(w.hanzi, 'primary');
    add(w.example.hanzi, 'primary');
  }
  for (const d of DIALOGUES) {
    for (const line of d.lines) add(line.hanzi, line.speaker === 'B' ? 'secondary' : 'primary');
  }
  add('你好！欢迎学习中文。', 'primary'); // Settings "Test voice" phrase
  return texts;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Retry rate-limit (429) and transient server errors with exponential backoff. */
async function withRetry(fn, attempts = 5) {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (err) {
      const status = err.statusCode ?? 0;
      if (i >= attempts || !(status === 429 || status >= 500)) throw err;
      await sleep(1000 * 2 ** (i - 1));
    }
  }
}

async function record(text, voiceKey, file) {
  const audio = await withRetry(() => client.textToSpeech.convert(VOICES[voiceKey].id, {
    text,
    modelId: MODEL,
    languageCode: 'zh',
    outputFormat: FORMAT,
    voiceSettings: { stability: 0.6, similarityBoost: 0.8 }, // steady, clear delivery for learners
  }, { maxRetries: 0 })); // withRetry handles retries, so the SDK's own retries don't add parallel requests
  try {
    await pipeline(Readable.fromWeb(audio), createWriteStream(file));
    if (statSync(file).size < 1000) throw new Error('response was not audio');
  } catch (err) {
    if (existsSync(file)) unlinkSync(file); // never leave a broken file that a re-run would skip
    throw err;
  }
}

const texts = await collectTexts();
mkdirSync(OUT, { recursive: true });

const files = {};
const names = new Map();
for (const text of texts.keys()) {
  const name = `${hash(text)}.mp3`;
  if (names.has(name)) throw new Error(`Hash collision between "${names.get(name)}" and "${text}"`);
  names.set(name, text);
  files[text] = name;
}

const todo = [...texts].filter(([text]) => FORCE || !existsSync(join(OUT, files[text])));
console.log(`${texts.size} texts, ${todo.length} to record (${todo.reduce((n, [t]) => n + t.length, 0)} characters).`);

let done = 0;
const failures = [];
async function worker() {
  while (todo.length) {
    const [text, voice] = todo.shift();
    try {
      await record(text, voice, join(OUT, files[text]));
      done += 1;
      if (done % 25 === 0) console.log(`  ${done} recorded…`);
    } catch (err) {
      failures.push(`${text}: ${err.statusCode ?? ''} ${err.message.split('\n')[0]}`);
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

// Only list files that exist, so the app never requests a missing recording.
const recorded = Object.fromEntries(Object.entries(files).filter(([, name]) => existsSync(join(OUT, name))));
writeFileSync(
  join(OUT, 'manifest.json'),
  `${JSON.stringify({ model: MODEL, voices: VOICES, files: recorded }, null, 2)}\n`,
);
console.log(`Done: ${done} new, ${Object.keys(recorded).length}/${texts.size} in manifest.`);
if (failures.length) {
  console.error(`${failures.length} failed:\n  ${failures.slice(0, 10).join('\n  ')}`);
  process.exitCode = 1;
}

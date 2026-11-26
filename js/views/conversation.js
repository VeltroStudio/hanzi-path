/**
 * Conversation practice with beginner dialogues.
 *
 *   #/talk        list of dialogues
 *   #/talk/:id    one dialogue: read along, play it all, or role-play a part
 *
 * In role-play the app speaks the other character's lines and listens for
 * yours, scoring each one before moving on.
 */

import { DIALOGUES, dialogueById } from '../data/dialogues.js';
import { logActivity } from '../stats.js';
import { speak, stopSpeaking, listen, scorePronunciation, recognitionSupported } from '../speech.js';
import { glossSentence } from '../gloss.js';
import { esc, icon, audioButton, supportNotice, toast } from '../ui.js';
import { scoreMarkup } from './speak.js';

export const title = 'Conversation';

export function render(root, params) {
  const dialogue = params.id && dialogueById(params.id);
  return dialogue ? renderDialogue(root, dialogue) : renderList(root);
}

function renderList(root) {
  root.innerHTML = `
    <header class="page-head">
      <div>
        <p class="eyebrow" lang="zh-CN">对话</p>
        <h1>Conversation practice</h1>
        <p class="muted">Short everyday dialogues. Listen first, then take a role and speak your lines.</p>
      </div>
    </header>
    <section class="dialogue-grid">
      ${DIALOGUES.map((d) => `
        <a class="panel dialogue-card" href="#/talk/${d.id}">
          <div class="dialogue-card__top">
            <span class="tag tag--hsk">${esc(d.level)}</span>
            <span class="muted small">${d.lines.length} lines</span>
          </div>
          <p class="dialogue-card__zh" lang="zh-CN">${esc(d.titleZh)}</p>
          <strong>${esc(d.title)}</strong>
          <p class="muted small">${esc(d.scene)}</p>
        </a>`).join('')}
    </section>`;
}

function renderDialogue(root, d) {
  let showPinyin = true;
  let showEnglish = true;
  let role = null; // learner's role while role-playing: 'A' | 'B'
  let activeLine = -1;
  let running = false;
  let cancelled = false;
  let recording = null;
  const results = {}; // line index -> pronunciation result

  root.innerHTML = `
    <header class="page-head">
      <div>
        <a class="back-link" href="#/talk">${icon('arrow-left')} All dialogues</a>
        <p class="eyebrow" lang="zh-CN">${esc(d.titleZh)}</p>
        <h1>${esc(d.title)}</h1>
        <p class="muted">${esc(d.scene)}</p>
      </div>
    </header>
    ${recognitionSupported ? '' : supportNotice('recognition')}
    <div class="toolbar">
      <div class="toolbar__group">
        <label class="switch"><input type="checkbox" id="t-pinyin" checked><span>Pinyin</span></label>
        <label class="switch"><input type="checkbox" id="t-english" checked><span>English</span></label>
      </div>
      <div class="toolbar__group" id="controls"></div>
    </div>
    <section class="chat" id="chat" aria-live="polite"></section>
  `;

  const chat = root.querySelector('#chat');
  const controls = root.querySelector('#controls');

  function drawControls() {
    controls.innerHTML = running
      ? `<button type="button" class="btn btn--ghost" id="stop">${icon('stop')} Stop</button>`
      : `
        <button type="button" class="btn btn--ghost" id="play-all">${icon('play')} Play all</button>
        ${recognitionSupported ? ['A', 'B'].map((r) => `
          <button type="button" class="btn btn--primary" data-role="${r}">${icon('mic')} Be ${esc(d.roles[r])}</button>`).join('') : ''}`;
    controls.querySelector('#stop')?.addEventListener('click', stop);
    controls.querySelector('#play-all')?.addEventListener('click', playAll);
    controls.querySelectorAll('[data-role]').forEach((b) => b.addEventListener('click', () => rolePlay(b.dataset.role)));
  }

  function drawChat() {
    chat.innerHTML = d.lines.map((line, i) => {
      const mine = role === line.speaker;
      const waiting = running && mine && i === activeLine;
      return `
        <div class="bubble-row bubble-row--${line.speaker === 'A' ? 'left' : 'right'}">
          <div class="bubble ${i === activeLine ? 'is-active' : ''} ${mine ? 'is-mine' : ''}">
            <div class="bubble__meta">
              <span>${esc(d.roles[line.speaker])}${mine ? ' (you)' : ''}</span>
              ${audioButton(line.hanzi, 'Play line', 'icon-btn--sm')}
            </div>
            <p class="bubble__hanzi">${glossSentence(line.hanzi, line.english)}</p>
            ${showPinyin ? `<p class="pinyin small">${esc(line.pinyin)}</p>` : ''}
            ${showEnglish ? `<p class="bubble__en small">${esc(line.english)}</p>` : ''}
            ${waiting ? `
              <div class="bubble__turn">
                <button type="button" class="mic-btn mic-btn--sm ${recording ? 'is-recording' : ''}" id="turn-mic"
                  aria-label="${recording ? 'Listening' : 'Start speaking'}">${icon('mic')}</button>
                <span class="small">${recording ? 'Listening… say your line.' : 'Your turn. Tap the mic and speak.'}</span>
                <button type="button" class="btn btn--ghost btn--sm" id="turn-skip">Skip</button>
              </div>` : ''}
            ${results[i] ? scoreMarkup(results[i]) : ''}
          </div>
        </div>`;
    }).join('');

    chat.querySelector('.bubble.is-active')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /** Read every line aloud in order, highlighting the current one. */
  async function playAll() {
    begin(null);
    for (let i = 0; i < d.lines.length && !cancelled; i++) {
      activeLine = i;
      drawChat();
      await speak(d.lines[i].hanzi);
      await pause(350);
    }
    finish();
  }

  /** The app speaks the other role; the learner speaks theirs. */
  async function rolePlay(myRole) {
    begin(myRole);
    Object.keys(results).forEach((k) => delete results[k]);
    for (let i = 0; i < d.lines.length && !cancelled; i++) {
      activeLine = i;
      drawChat();
      const line = d.lines[i];
      if (line.speaker === myRole) {
        await learnerTurn(i);
      } else {
        await speak(line.hanzi);
        await pause(300);
      }
    }
    if (!cancelled) {
      const scores = Object.values(results).map((r) => r.score);
      const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
      toast(avg === null ? 'Dialogue complete.' : `Dialogue complete. Average score: ${avg}`, 'success');
    }
    finish();
  }

  /**
   * Wait for the learner to record (or skip) line i. The mic and skip buttons
   * are handled by one delegated listener on the chat, so re-rendering the
   * chat (e.g. toggling pinyin) mid-turn never loses them.
   */
  function learnerTurn(i) {
    return new Promise((resolve) => {
      const done = () => {
        turn = null;
        resolve();
      };
      turn = {
        skip() {
          recording?.stop();
          done();
        },
        async record() {
          recording = listen();
          drawChat();
          try {
            const alternatives = await recording.promise;
            results[i] = scorePronunciation(d.lines[i].hanzi, alternatives);
            logActivity('speech', { correct: results[i].score >= 70 });
            recording = null;
            drawChat();
            await pause(900);
            done();
          } catch (err) {
            recording = null;
            if (!turn) return; // skipped or stopped meanwhile
            if (!err.silent) toast(err.message, 'warning');
            drawChat(); // stay on this line so they can try again
          }
        },
      };
      stopHandlers.push(done);
    });
  }

  let turn = null; // { record, skip } while waiting for the learner
  const stopHandlers = [];
  chat.addEventListener('click', (e) => {
    if (!turn) return;
    if (e.target.closest('#turn-skip')) turn.skip();
    else if (e.target.closest('#turn-mic') && !recording) turn.record();
  });
  function pause(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  function begin(myRole) {
    cancelled = false;
    running = true;
    role = myRole;
    drawControls();
  }

  function finish() {
    running = false;
    activeLine = -1;
    recording = null;
    drawControls();
    drawChat();
  }

  function stop() {
    cancelled = true;
    stopSpeaking();
    recording?.stop();
    stopHandlers.splice(0).forEach((fn) => fn());
  }

  root.querySelector('#t-pinyin').addEventListener('change', (e) => { showPinyin = e.target.checked; drawChat(); });
  root.querySelector('#t-english').addEventListener('change', (e) => { showEnglish = e.target.checked; drawChat(); });

  drawControls();
  drawChat();
  return stop;
}

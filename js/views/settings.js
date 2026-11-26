/**
 * Settings: theme, study goals, audio, and progress backup/reset.
 */

import { getState, updateSettings, resetProgress, exportData, importData, isStorageAvailable } from '../storage.js';
import { loadVoices, chineseVoices, speak, ttsSupported, recognitionSupported } from '../speech.js';
import { applyTheme } from '../theme.js';
import { meaningLanguages } from '../gloss.js';
import { esc, icon, toast } from '../ui.js';

export const title = 'Settings';

export function render(root) {
  const s = getState().settings;

  root.innerHTML = `
    <header class="page-head">
      <div>
        <p class="eyebrow" lang="zh-CN">设置</p>
        <h1>Settings</h1>
        <p class="muted">Everything is saved in this browser. No account needed.</p>
      </div>
    </header>

    ${isStorageAvailable() ? '' : `<div class="notice" role="note">${icon('info')}<p>This browser is blocking local storage, so progress won’t be saved after you close the tab.</p></div>`}

    <form class="settings" id="settings-form" novalidate>
      <section class="panel">
        <h2 class="panel__title">Appearance</h2>
        <div class="field">
          <span class="field__label">Theme</span>
          <div class="segmented" role="radiogroup" aria-label="Theme">
            ${['system', 'light', 'dark'].map((t) => `
              <label class="${s.theme === t ? 'is-active' : ''}">
                <input type="radio" name="theme" value="${t}" ${s.theme === t ? 'checked' : ''}>
                ${t[0].toUpperCase() + t.slice(1)}
              </label>`).join('')}
          </div>
        </div>
      </section>

      <section class="panel">
        <h2 class="panel__title">Study</h2>
        <div class="field">
          <label class="field__label" for="dailyGoal">Daily goal</label>
          <div class="field__control">
            <input type="range" id="dailyGoal" name="dailyGoal" min="5" max="100" step="5" value="${s.dailyGoal}">
            <output for="dailyGoal">${s.dailyGoal} items</output>
          </div>
          <p class="field__hint">Flashcard reviews, quiz answers and speaking attempts all count.</p>
        </div>
        <div class="field">
          <label class="field__label" for="newPerDay">New cards per day</label>
          <div class="field__control">
            <input type="range" id="newPerDay" name="newPerDay" min="0" max="40" step="1" value="${s.newPerDay}">
            <output for="newPerDay">${s.newPerDay} cards</output>
          </div>
          <p class="field__hint">How many unseen words flashcards introduce each day.</p>
        </div>
        <div class="field">
          <label class="field__label" for="meaningLang">Meaning language</label>
          <div class="field__control">
            <select id="meaningLang" name="meaningLang">
              ${meaningLanguages().map(([code, name]) => `
                <option value="${esc(code)}" ${s.meaningLang === code ? 'selected' : ''}>${esc(name)}</option>`).join('')}
            </select>
          </div>
          <p class="field__hint">Language for word meanings on flashcards and in hover tooltips. English is shown alongside other languages.</p>
        </div>
        <div class="field">
          <span class="field__label">Flashcards</span>
          <div class="segmented" role="radiogroup" aria-label="Flashcard mode">
            ${[['learn', 'Learn (hover hints)'], ['test', 'Test (no hints)']].map(([value, label]) => `
              <label class="${s.cardMode === value ? 'is-active' : ''}">
                <input type="radio" name="cardMode" value="${value}" ${s.cardMode === value ? 'checked' : ''}>
                ${label}
              </label>`).join('')}
          </div>
          <p class="field__hint">Test mode turns the card into a hint-free test area. You can also switch on the flashcards page or press T.</p>
        </div>
      </section>

      <section class="panel">
        <h2 class="panel__title">Audio</h2>
        ${ttsSupported ? '' : '<p class="muted">Text-to-speech isn’t supported in this browser.</p>'}
        <div class="field">
          <label class="field__label" for="voiceURI">Chinese voice</label>
          <div class="field__control">
            <select id="voiceURI" name="voiceURI"><option value="">Automatic</option></select>
            <button type="button" class="btn btn--ghost btn--sm" id="test-voice">${icon('volume')} Test</button>
          </div>
          <p class="field__hint" id="voice-hint"></p>
        </div>
        <div class="field">
          <label class="field__label" for="speechRate">Speaking speed</label>
          <div class="field__control">
            <input type="range" id="speechRate" name="speechRate" min="0.5" max="1.2" step="0.05" value="${s.speechRate}">
            <output for="speechRate">${s.speechRate.toFixed(2)}×</output>
          </div>
        </div>
        <label class="switch switch--row">
          <input type="checkbox" name="autoplay" ${s.autoplay ? 'checked' : ''}>
          <span>Read words aloud when a flashcard is revealed</span>
        </label>
        <p class="field__hint">Speech recognition: ${recognitionSupported ? '<b>available</b>' : 'not available in this browser (use Chrome, Edge or Safari)'}.</p>
      </section>

      <section class="panel">
        <h2 class="panel__title">Your data</h2>
        <p class="muted">Back up your progress to a file, or move it to another browser.</p>
        <div class="done__actions done__actions--start">
          <button type="button" class="btn btn--ghost" id="export">${icon('download')} Export progress</button>
          <label class="btn btn--ghost">${icon('upload')} Import progress
            <input type="file" id="import" accept="application/json,.json" hidden>
          </label>
          <button type="button" class="btn btn--danger" id="reset">${icon('trash')} Reset progress</button>
        </div>
      </section>
      <section class="panel about">
        <h2 class="panel__title">About</h2>
        <p><strong>Hanzi Path</strong> <span class="muted">version 1.0</span></p>
        <p class="muted">A Veltro Studio project. Free and open source under the MIT licence.</p>
        <div class="done__actions done__actions--start">
          <a class="btn btn--ghost" href="#/feedback">${icon('chat')} Give feedback</a>
          <a class="btn btn--ghost" href="about/">Product page</a>
          <a class="btn btn--ghost" href="https://github.com/VeltroStudio/hanzi-path" target="_blank" rel="noopener">Source code on GitHub</a>
        </div>
      </section>
    </form>`;

  const form = root.querySelector('#settings-form');

  // Save each control as it changes.
  form.addEventListener('input', (e) => {
    const el = e.target;
    if (!el.name) return;
    let value;
    if (el.type === 'checkbox') value = el.checked;
    else if (el.type === 'range') value = Number(el.value);
    else value = el.value;

    updateSettings({ [el.name]: value });

    const out = form.querySelector(`output[for="${el.id}"]`);
    if (out) {
      out.textContent = el.name === 'speechRate' ? `${value.toFixed(2)}×`
        : el.name === 'dailyGoal' ? `${value} items` : `${value} cards`;
    }
    if (el.type === 'radio') {
      form.querySelectorAll(`input[name="${el.name}"]`).forEach((r) => r.parentElement.classList.toggle('is-active', r.checked));
    }
    if (el.name === 'theme') applyTheme();
  });

  // Voices arrive asynchronously, so fill the list once they're loaded.
  loadVoices().then(() => {
    const select = form.querySelector('#voiceURI');
    const zh = chineseVoices();
    select.insertAdjacentHTML('beforeend', zh.map((v) => `
      <option value="${esc(v.voiceURI)}" ${v.voiceURI === s.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join(''));
    form.querySelector('#voice-hint').textContent = zh.length
      ? `${zh.length} Chinese voice${zh.length === 1 ? '' : 's'} found on this device.`
      : 'No Chinese voice found. Install a Chinese (Mandarin) voice in your operating system’s speech settings for the best audio.';
  });

  form.querySelector('#test-voice').addEventListener('click', () => speak('你好！欢迎学习中文。'));

  form.querySelector('#export').addEventListener('click', () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: `hanzi-path-progress-${new Date().toISOString().slice(0, 10)}.json`,
    });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Progress exported.', 'success');
  });

  form.querySelector('#import').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      importData(await file.text());
      applyTheme();
      toast('Progress imported.', 'success');
      render(root);
    } catch (err) {
      toast(err instanceof SyntaxError ? 'That file isn’t valid JSON.' : err.message, 'danger');
    }
  });

  form.querySelector('#reset').addEventListener('click', () => {
    if (confirm('Delete all flashcard progress, streaks and statistics? Your settings will be kept. This cannot be undone.')) {
      resetProgress();
      toast('Progress reset.', 'info');
    }
  });
}

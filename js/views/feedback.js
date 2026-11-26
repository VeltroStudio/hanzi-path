/**
 * Feedback: the System Usability Scale (SUS) questionnaire.
 *
 * SUS is the standard ten-statement usability survey (Brooke, 1996). Each
 * answer is 1 (strongly disagree) to 5 (strongly agree); odd statements are
 * positive and even ones negative, and the total is scaled to 0–100. A score
 * of 68 is the cross-industry average.
 *
 * There is no server: the tester copies or downloads their results and sends
 * them to whoever is running the study (see docs/USABILITY-TEST.md). Results
 * include a summary of their study activity from this browser, but nothing
 * that identifies them.
 */

import { getState } from '../storage.js';
import { summary } from '../stats.js';
import { esc, icon, toast } from '../ui.js';

export const title = 'Feedback';

const STATEMENTS = [
  'I think that I would like to use Hanzi Path frequently.',
  'I found Hanzi Path unnecessarily complex.',
  'I thought Hanzi Path was easy to use.',
  'I think that I would need the support of a technical person to be able to use Hanzi Path.',
  'I found the various functions in Hanzi Path were well integrated.',
  'I thought there was too much inconsistency in Hanzi Path.',
  'I would imagine that most people would learn to use Hanzi Path very quickly.',
  'I found Hanzi Path very cumbersome to use.',
  'I felt very confident using Hanzi Path.',
  'I needed to learn a lot of things before I could get going with Hanzi Path.',
];

const FEATURES = ['Flashcards', 'Hover meanings', 'Quiz', 'Listening', 'Speaking', 'Conversation', 'Dashboard'];

/** SUS score from ten answers (1–5): odd items score n−1, even items 5−n, sum × 2.5. */
export function susScore(answers) {
  const total = answers.reduce((sum, n, i) => sum + (i % 2 === 0 ? n - 1 : 5 - n), 0);
  return total * 2.5;
}

/** Plain-language reading of a SUS score, using the commonly cited benchmarks. */
export function susGrade(score) {
  if (score >= 80.3) return { grade: 'A', label: 'Excellent', note: 'Top 10% of products tested with SUS.' };
  if (score >= 68) return { grade: 'B–C', label: 'Above average', note: '68 is the average across thousands of SUS studies.' };
  if (score >= 51) return { grade: 'D', label: 'Below average', note: 'Usable, with clear room for improvement.' };
  return { grade: 'F', label: 'Poor', note: 'Serious usability problems to fix first.' };
}

function deviceType() {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  return coarse ? (window.innerWidth < 768 ? 'phone' : 'tablet') : 'computer';
}

export function render(root) {
  root.innerHTML = `
    <header class="page-head">
      <div>
        <p class="eyebrow" lang="zh-CN">反馈</p>
        <h1>Help improve Hanzi Path</h1>
        <p class="muted">Ten quick statements, about two minutes. Answer with your first impression; there are no right answers.</p>
      </div>
    </header>

    <form class="panel feedback" id="sus-form" novalidate>
      <ol class="sus">
        ${STATEMENTS.map((text, i) => `
          <li class="sus__item">
            <fieldset>
              <legend>${esc(text)}</legend>
              <div class="sus__scale" role="radiogroup">
                <span class="sus__end muted small">Strongly disagree</span>
                ${[1, 2, 3, 4, 5].map((n) => `
                  <label class="sus__option">
                    <input type="radio" name="q${i}" value="${n}" required>
                    <span>${n}</span>
                  </label>`).join('')}
                <span class="sus__end muted small">Strongly agree</span>
              </div>
            </fieldset>
          </li>`).join('')}
      </ol>

      <div class="field">
        <label class="field__label" for="useful">Which part was most useful?</label>
        <select id="useful" name="useful">
          <option value="">Choose one (optional)</option>
          ${FEATURES.map((f) => `<option>${esc(f)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label class="field__label" for="comment">Anything confusing, or anything you'd change?</label>
        <textarea id="comment" name="comment" rows="3" maxlength="1000" placeholder="Optional"></textarea>
      </div>

      <p class="field__hint" id="sus-error" role="alert" hidden></p>
      <button type="submit" class="btn btn--primary btn--lg">${icon('check')} See my score</button>
    </form>

    <section id="sus-result" aria-live="polite"></section>
  `;

  const form = root.querySelector('#sus-form');
  const error = root.querySelector('#sus-error');
  const resultEl = root.querySelector('#sus-result');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const answers = STATEMENTS.map((_, i) => Number(form.querySelector(`input[name="q${i}"]:checked`)?.value || 0));
    const missing = answers.map((n, i) => (n ? null : i + 1)).filter(Boolean);
    if (missing.length) {
      error.hidden = false;
      error.textContent = `Please answer statement${missing.length > 1 ? 's' : ''} ${missing.join(', ')}.`;
      form.querySelector(`input[name="q${missing[0] - 1}"]`).focus();
      return;
    }
    error.hidden = true;

    const score = susScore(answers);
    const grade = susGrade(score);
    const s = summary();
    const activeDays = Object.values(getState().log).filter((d) => d.items > 0).length;
    const result = {
      app: 'hanzi-path',
      survey: 'SUS',
      submittedAt: new Date().toISOString(),
      device: deviceType(),
      susScore: score,
      answers,
      mostUseful: form.useful.value || null,
      comment: form.comment.value.trim() || null,
      usage: { activeDays, itemsStudied: s.totalItems, wordsLearned: s.learned, longestStreak: s.longest },
    };
    const text = JSON.stringify(result, null, 2);

    resultEl.innerHTML = `
      <article class="panel results">
        <div class="results__score" style="--pct:${score}"><strong>${score}</strong></div>
        <h2>Thank you!</h2>
        <p class="muted">Usability score ${score} / 100: <strong>${esc(grade.label)}</strong>. ${esc(grade.note)}</p>
        <p class="small">If someone asked you to test the app, send them your results:</p>
        <div class="done__actions">
          <button type="button" class="btn btn--primary" id="copy-result">${icon('check')} Copy results</button>
          <button type="button" class="btn btn--ghost" id="download-result">${icon('download')} Download results</button>
        </div>
        <p class="muted small">Your results contain your answers and a summary of your study activity, but nothing that identifies you.</p>
      </article>`;
    resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });

    resultEl.querySelector('#copy-result').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text);
        toast('Results copied. Paste them into a message.', 'success');
      } catch {
        toast('Copying isn’t allowed here. Use Download instead.', 'warning');
      }
    });
    resultEl.querySelector('#download-result').addEventListener('click', () => {
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      Object.assign(document.createElement('a'), { href: url, download: `hanzi-path-feedback-${Date.now()}.json` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  });
}

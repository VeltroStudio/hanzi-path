# Hanzi Path 汉字之路

**A Mandarin Chinese learning app with spaced-repetition flashcards, listening and speaking practice, and real-world vocabulary for engineering, business and data analytics.**

[![Test and deploy](https://github.com/VeltroStudio/hanzi-path/actions/workflows/deploy.yml/badge.svg)](https://github.com/VeltroStudio/hanzi-path/actions/workflows/deploy.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)
![No build step](https://img.shields.io/badge/build-none-brightgreen.svg)

**[Live demo →](https://veltrostudio.github.io/hanzi-path/)** · **[Product page](https://veltrostudio.github.io/hanzi-path/about/)** · **[Case study](docs/CASE-STUDY.md)** · **[Roadmap](docs/ROADMAP.md)**

![A 30-second walkthrough: flashcards with hover meanings, a sentence breakdown, Test-mode audio, a quiz and a workplace dialogue](docs/demo.gif)

---

## About

Hanzi Path helps beginners build a working Mandarin vocabulary and use it out loud. It combines the study methods that research shows work best, **spaced repetition** and **active recall**, with practice for all four skills: reading, listening, speaking and conversation.

It was built to solve a specific problem: most beginner apps teach travel phrases, while students and graduates heading into international teams need the language of their field. Alongside HSK 1–3 (the official proficiency levels), Hanzi Path includes decks for **engineering**, **business** and **data analytics**.

The app runs entirely in the browser as a static site, with no accounts, servers or tracking. Progress stays on the learner's device.

## Features

| | |
|---|---|
| **Spaced-repetition flashcards** | A simplified SM-2 scheduler (the algorithm behind Anki) brings each word back just before you'd forget it. Cards show the pinyin with the characters below; rate *Again / Hard / Good / Easy* to schedule the next review. |
| **Learn and Test modes** | In Learn mode, hover over (or tap) any Chinese word for its pinyin, meaning, HSK level and audio. Test mode removes every hint; tap the word to hear it. |
| **Sentence breakdowns** | Hover over a word in any example sentence or dialogue to see the full translation and a word-by-word breakdown. |
| **Native-speaker audio** | 313 recordings (7.8 minutes) of every word, sentence and dialogue line, generated with ElevenLabs in two native Mandarin voices. |
| **Quizzes** | Meaning, character recognition and pinyin rounds, plus listening rounds where you hear a word or sentence and choose its meaning. Missed words go straight back into your flashcard reviews. |
| **Speaking practice** | Say a word or sentence; speech recognition checks each character and scores your pronunciation. |
| **Conversation practice** | Six everyday dialogues (meeting people, ordering food, a team meeting, fixing a bug). Listen, or role-play one side while the app speaks the other. |
| **Progress dashboard** | Daily goal, study streak, words learned and mastered, 7-day accuracy, a 14-day activity chart and per-deck progress. |
| **Your language** | Meanings in English, French, Spanish or German. |
| **Built for every screen** | Responsive layout with a mobile tab bar, light and dark themes, keyboard shortcuts, and reduced-motion support. |
| **Private by design** | Progress is saved in the browser, with export and import for backups. |
| **Built-in feedback** | A System Usability Scale questionnaire (Settings → About → Give feedback) for usability studies. |

**Vocabulary:** 140 words across six decks (HSK 1–3, Engineering, Business, Data Analytics), plus a 751-word glossary that powers the tooltips.

## Screenshots

| Flashcard with hover meaning | Sentence breakdown |
|---|---|
| ![Flashcard showing a tooltip with pinyin, meaning and HSK level](docs/screenshots/flashcard-tooltip.png) | ![Example sentence with word-by-word breakdown](docs/screenshots/sentence-breakdown.png) |

| Character recognition quiz | Conversation practice |
|---|---|
| ![Quiz question with answer feedback](docs/screenshots/quiz.png) | ![Dialogue between two colleagues before a meeting](docs/screenshots/conversation.png) |

| Dashboard | Dark mode |
|---|---|
| ![Progress dashboard](docs/screenshots/dashboard.png) | ![Dashboard in dark mode](docs/screenshots/dashboard-dark.png) |

| Mobile flashcard | Mobile speaking practice |
|---|---|
| <img src="docs/screenshots/mobile-flashcard.png" alt="Flashcard on a phone" width="300"> | <img src="docs/screenshots/mobile-speaking.png" alt="Speaking practice on a phone" width="300"> |

*Screenshots use sample progress data.*

## Getting started

### Use it online

Open the **[live demo](https://veltrostudio.github.io/hanzi-path/)**. On a phone, use your browser's **Add to Home Screen** to open it like an app.

### Run it locally

You need [Git](https://git-scm.com/) and either Python 3 or Node.js 20+ (only to serve the files; there is nothing to build).

```bash
git clone https://github.com/VeltroStudio/hanzi-path.git
cd hanzi-path
python3 -m http.server 8000
```

Then open <http://localhost:8000>. (Opening `index.html` directly won't work: browsers block JavaScript modules from `file://` pages.)

### Run the tests

```bash
npm test
```

15 unit tests cover the spaced-repetition scheduler, streaks, pronunciation scoring, sentence splitting, the usability score, data integrity and input validation. They use Node's built-in test runner, so there is nothing to install.

## How to use it

1. **Pick a deck** on the Flashcards page and study the day's cards. Reveal each answer, then rate how well you knew it.
2. **Hover over the characters** (or tap them on a phone) for a hint while learning; switch to **Test** mode (or press <kbd>T</kbd>) to check yourself without hints.
3. **Take a quiz**, reading or listening, to reinforce new words. Anything you miss is added to your reviews.
4. **Practise speaking** individual words and sentences, then try a **conversation** role-play.
5. **Check the dashboard** to keep your streak and hit your daily goal.

Keyboard shortcuts: <kbd>Space</kbd> reveal · <kbd>1</kbd>–<kbd>4</kbd> rate or answer · <kbd>P</kbd> play audio · <kbd>T</kbd> learn/test · <kbd>Enter</kbd> next question.

### Browser support

| | Chrome / Edge | Safari | Firefox |
|---|---|---|---|
| Flashcards, quizzes, listening, audio, progress | ✓ | ✓ | ✓ |
| Speaking practice (speech recognition) | ✓ | ✓ | ✗ |

Speaking practice needs HTTPS (provided by GitHub Pages) and microphone permission. On iPhone, use Safari with **Siri & Dictation** enabled. The score compares the characters the recognizer hears with the target, so a tone mistake that changes the word (买 *mǎi*, buy → 卖 *mài*, sell) counts as a miss.

## Quality

| Lighthouse | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Desktop | 100 | 100 | 100 | 100 |
| Mobile (simulated slow 4G) | 91 | 100 | 100 | 100 |

*Lighthouse 12, measured before release; re-run against the live site with `npx lighthouse <url>`.*

- **Accessibility:** WCAG AA colour contrast in both themes, 44px touch targets, keyboard shortcuts, visible focus, screen-reader labels and reduced-motion support.
- **Design:** a flat, typography-led design system for productivity tools (UI/UX Pro Max) and motion that follows Emil Kowalski's design-engineering guidelines: short ease-out transitions, hover effects only for mice, and no animation on frequent keyboard actions.
- **Testing:** 15 unit tests run on every push; the site deploys only when they pass.
- **Usability:** a [usability study plan](docs/USABILITY-TEST.md) with tasks, metrics and a results template; results will be published in the [case study](docs/CASE-STUDY.md).

## Technology

| Area | Choice | Why |
|---|---|---|
| Front end | HTML, CSS and JavaScript (ES modules), no framework | Fast to load, nothing to build or maintain, and easy to read |
| Styling | CSS custom properties for light/dark themes; Plus Jakarta Sans and Noto Sans SC | One set of design tokens drives both themes |
| Storage | `localStorage`, with validation of saved and imported data | Works offline, with no backend and no personal data collected |
| Audio | Pre-recorded MP3s (ElevenLabs), browser text-to-speech as fallback | Natural audio on every device without exposing an API key |
| Speech recognition | Web Speech API | Built into Chrome, Edge and Safari |
| Data pipeline | Python (jieba, CC-CEDICT), Node.js (ElevenLabs SDK) | Builds the glossary and recordings ahead of time |
| Testing and CI | `node:test`, GitHub Actions | Tests run on every push; the site deploys only when they pass |
| Hosting | GitHub Pages | Free, HTTPS, deployed automatically from `main` |

### Architecture

```
hanzi-path/
├── index.html               App shell: navigation and icon sprite
├── css/styles.css           Design tokens (light/dark), layout and components
├── js/
│   ├── app.js               Entry point: hash router, theme, header badges
│   ├── storage.js           Saved progress, validation, export/import
│   ├── srs.js               Spaced-repetition scheduler
│   ├── stats.js             Daily log, goals, streaks, dashboard figures
│   ├── speech.js            Audio playback, speech recognition, scoring
│   ├── gloss.js             Glossary, sentence splitting, tooltip markup
│   ├── tooltip.js           Hover and tap translation tooltips
│   ├── theme.js · ui.js     Theme switching; shared UI helpers
│   ├── data/                Decks and dialogues
│   └── views/               One module per page
├── data/                    Glossary and translations (JSON)
├── audio/                   Recordings and their manifest
├── about/                   Product page (landing page), built with the taste skill
├── tools/                   Scripts that build the glossary and audio
├── tests/                   Unit tests
├── docs/                    Case study, usability study plan, roadmap, screenshots, demo
└── .github/workflows/       Test and deploy pipeline
```

Each page is a module exporting `render(root, params)`. A small hash router (`#/cards`, `#/talk/greetings`) swaps pages without reloading and calls each page's cleanup function to stop audio and the microphone. Hash routing means the site works from any sub-folder on GitHub Pages with no server configuration.

### How the scheduler works

| Rating | New card | Second review | Later reviews |
|---|---|---|---|
| Again | 1 minute | 1 minute | 1 minute; ease −0.20 |
| Hard | 10 minutes | 2 days | interval × 1.2; ease −0.15 |
| Good | 1 day | 3 days | interval × ease (starts at 2.5) |
| Easy | 4 days | 6 days | interval × ease × 1.3; ease +0.15 |

A word counts as **learned** once its interval reaches one day, and **mastered** at 21 days or more.

## Extending the content

- **Add a word:** add a row to `js/data/vocabulary.js` (characters, pinyin, meaning, example sentence). Saved progress is keyed by deck and characters, so existing progress is never lost.
- **Add a translation language:** add it to `data/translations.json`; it appears in **Settings → Meaning language**.
- **Rebuild the glossary** after adding vocabulary: `python3 tools/build-glossary.py --hsk <path to complete.json>` (instructions in the script).
- **Record audio for new words:** `npm install` then `npm run audio` with an `ELEVENLABS_API_KEY` set. Only new text is recorded. Keys are read from the environment or a git-ignored `.env.local`, never from the code.

## Deployment

The workflow in `.github/workflows/deploy.yml` runs the tests on every push and pull request, then publishes the site to GitHub Pages from `main`.

1. In the repository, go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
2. Push to `main`. The site appears at `https://veltrostudio.github.io/hanzi-path/`.

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md) for what's planned in versions 1.1, 1.2 and 2.0, [CHANGELOG.md](CHANGELOG.md) for release notes, and the [case study](docs/CASE-STUDY.md) for the decisions behind the project.

## Author

**Veltro Studio**: independent software projects by an Engineering Management student at Loughborough University.

- GitHub: [github.com/VeltroStudio](https://github.com/VeltroStudio)

## Licence and credits

The code is released under the [MIT Licence](LICENSE).

- Dictionary definitions in `data/glossary.json` come partly from [CC-CEDICT](https://cc-cedict.org), licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); that file is shared under the same licence.
- HSK levels: [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) (MIT).
- Sentence splitting at build time: [jieba](https://github.com/fxsjy/jieba) (MIT).
- Audio generated with [ElevenLabs](https://elevenlabs.io) text-to-speech.
- Fonts: [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) and [Noto Sans SC](https://fonts.google.com/noto/specimen/Noto+Sans+SC) via Google Fonts.
- Developed with AI pair-programming assistance (Claude by Anthropic).

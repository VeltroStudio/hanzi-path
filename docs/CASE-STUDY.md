# Case study: Hanzi Path

*A Veltro Studio project · November 2026*

## Summary

Hanzi Path is a free Mandarin learning web app for students and graduates who need Chinese for work, not just travel. I scoped, built and released version 1.0 in about ten days as a solo project, using AI pair-programming to accelerate development. The project's main challenges were scope, platform constraints and quality on a zero budget, and the main lesson was that a small, finished, tested product beats a large unfinished one.

| | |
|---|---|
| **Role** | Product owner and developer (solo), with AI pair-programming |
| **Timeline** | 17–26 November 2026, in seven short iterations |
| **Budget** | £0 hosting; about 1,400 text-to-speech characters for all recordings |
| **Delivered** | 140-word curriculum in 6 decks, 6 dialogues, 313 native-speaker recordings, 751-word glossary, 4 interface languages, 15 automated tests, CI/CD to GitHub Pages |

## 1. The problem

Most beginner Mandarin apps teach travel and small talk. People joining international engineering, business or data teams need different vocabulary (*database*, *budget*, *trend*), and they need to *say* it, not just recognise it. Free tools tend to cover one skill (flashcards, or listening) and rarely all four.

**Who it's for**

| Persona | Need | Implication for the product |
|---|---|---|
| Engineering or business student planning a placement in China | Field vocabulary, quickly | Professional decks alongside HSK 1–3 |
| Graduate in an international team | Confidence speaking in meetings | Speaking practice and workplace dialogues |
| Busy learner with 10 minutes a day | Short, effective sessions | Spaced repetition, daily goal, streak |

## 2. Goals and success measures

| Goal | Measure | Status |
|---|---|---|
| Learners can complete a study session unaided | Task success ≥ 80% in a usability test | Study planned ([plan](USABILITY-TEST.md)) |
| The app is easy to use | SUS ≥ 68 | Questionnaire built into the app |
| Learners come back | ≥ 50% study on 3+ days in week 1 | Measured from participants' exports |
| It works for everyone | Lighthouse accessibility ≥ 95; works on phone and laptop | See README |
| It's credible and maintainable | Automated tests gate every deployment | Done: 15 tests in CI |

## 3. Scope: what I chose not to build

I prioritised with MoSCoW so v1.0 could ship complete:

| Must (v1.0) | Should (v1.0) | Could (later) | Won't (for now) |
|---|---|---|---|
| Spaced-repetition flashcards | Hover meanings and sentence breakdowns | Learning analytics (v1.2) | Accounts and sync (v2.0) |
| Native audio for every item | Meanings in 4 languages | Installable offline app (v1.1) | Leaderboards and gamification |
| Quiz and listening practice | Learn and Test modes | Custom decks (v2.0) | Advertising or tracking |
| Progress dashboard | Speaking and conversation practice | Tone-level feedback (v2.0) | |

Deferring accounts and sync was the most important decision: it removed the need for a backend, security of personal data, hosting costs and most of the operational risk, while still meeting every learner need in the table above.

## 4. Key decisions and trade-offs

| Decision | Alternatives considered | Why |
|---|---|---|
| **Static site, no framework, no backend** | React app; server with a database | Loads fast, free to host, nothing to maintain, and learners' data never leaves their device. Trade-off: no sync between devices (export/import covers it). |
| **Pre-recorded audio (ElevenLabs), browser voice as fallback** | Browser text-to-speech only; live API calls | Browser voices were missing or robotic on many devices. Live API calls would expose a paid API key in public code. Recording once costs pennies, works everywhere, and keeps the key off the site. |
| **Simplified SM-2 scheduling** | Fixed review intervals; newer FSRS algorithm | SM-2 is proven (it powers Anki), explainable in an interview, and easy to test. FSRS is better but more complex: parked for v2.0. |
| **Build the glossary from open data** | Write 750 definitions by hand | A Python pipeline merges three open datasets (CC-CEDICT, HSK lists, jieba segmentation) so the glossary is accurate, licensed and reproducible. Trade-off: CC BY-SA licence obligations, handled in the LICENSE. |
| **Tests and CI before polish** | Manual testing only | Every push runs 15 tests; the site only deploys if they pass. Cheap insurance for a public portfolio piece. |
| **Flat, calm visual design** | Playful, gamified style | Design research pointed to "claymorphism" for education, but that suits children's apps. The audience is professionals, so I chose a flat, typography-led style for productivity tools. |

## 5. Risks and issues: what went wrong and how I handled it

| Issue | Impact | Root cause | Resolution |
|---|---|---|---|
| **No sound on Microsoft Edge** for listening exercises | Core feature unusable for some users | Browser speech relied on installed voices; Chromium drops speech queued right after cancelling | Moved to recorded audio; worked around the Chromium bug for the fallback voice |
| **Microphone blocked on iPhone** | Speaking practice unavailable on iOS in the hosted preview | All iPhone browsers use Safari's engine; the preview environment couldn't grant microphone access | Diagnosed the platform constraint, kept every other feature working, and moved to public hosting where Safari's own recognition can be used |
| **Text-to-speech API rejected the key** | Recording blocked | Credential sent in the wrong header format | Reconfigured the credential; verified with a test request before spending credits |
| **API rate limit hit mid-recording** | 8 of 313 clips failed | Plan allows 3 concurrent requests | Reduced concurrency to 2, added retry with exponential backoff; the script resumes without re-recording |
| **Imported files could inject content** | Low-severity security risk | Imported data was trusted | Validation of every imported value, with a test that tries a malicious file |

## 6. Delivery

Seven short iterations, each ending in a working, tested version:

1. **Core app:** flashcards, scheduling, quizzes, dashboard, dark mode.
2. **Audio:** 313 recordings, playback with fallback, two voices for dialogues.
3. **Understanding:** hover meanings, sentence breakdowns, 751-word glossary.
4. **Reach:** meanings in four languages; Learn and Test modes.
5. **Speaking:** microphone handling across browsers and platforms.
6. **Release readiness:** security review, tests, CI/CD, documentation.
7. **Polish:** redesign based on a design-system review and motion guidelines; usability study tooling.

## 7. Results

**Delivered:** a complete, publicly deployable product with native audio, four practice modes, a curriculum spanning HSK 1–3 and three professional domains, and an automated quality gate. Lighthouse scores are in the README.

**User results:** *pending.* The usability study ([plan](USABILITY-TEST.md)) measures task success, SUS score and 7-day return with 5–8 learners. This section will be updated with the findings and the changes they led to.

## 8. What I learned

- **Finish before you expand.** A clear "won't do" list was what made a release possible in ten days.
- **Platform constraints are product decisions.** The iPhone microphone issue couldn't be fixed in code; the right response was to understand the constraint, protect the rest of the experience, and change the deployment plan.
- **Measure, don't assume.** Building the SUS questionnaire into the app makes user feedback part of the product, not an afterthought.
- **AI accelerates, but ownership matters.** AI pair-programming sped up implementation; scoping, prioritisation, verification and the release decisions remained mine.

## 9. Next steps

See the [roadmap](ROADMAP.md): v1.1 adds offline install and acts on the usability findings; v1.2 adds learning analytics; v2.0 adds accounts, sync and custom decks.

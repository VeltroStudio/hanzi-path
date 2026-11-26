# Roadmap

Hanzi Path 1.0 is complete and usable. The plan below favours small, finished releases that each solve a real learner problem, over a long list of features.

## Version 1.1: Polish and reach (next)

*Goal: make the app easier to try, install and trust.*

- **Installable and offline:** add a web app manifest and service worker so the app installs to a phone's home screen and works without a connection.
- **Accessibility audit:** keyboard access to translation tooltips; Lighthouse accessibility score of 95 or more, published in the README.
- **Usability test** with five learners: record task success and the main pain points, and fix the top three.
- **Content review** of all 140 words and example sentences by a native speaker.

## Version 1.2: Learning analytics

*Goal: show learners, with data, how they're progressing.*

- **Analytics page:** retention curve (recall rate by days since review), words that are hardest to remember, accuracy by deck and by skill.
- **Forecast:** how many reviews are due each day for the next two weeks.
- **CSV export** of review history for analysis in Excel, Power BI or Python.
- **More content:** complete HSK 1–2 word lists (300 words) and more workplace dialogues.

## Version 2.0: Sync and personalisation

*Goal: move from a single-device tool to a learning platform. This needs a backend, so it is a deliberate step up in scope.*

- **Accounts and sync** across devices (for example with Supabase or Firebase), keeping a no-account offline mode.
- **Custom decks:** learners add their own words, with automatic pinyin, meanings and audio.
- **Adaptive scheduling:** tune intervals to each learner's recall data (for example the FSRS algorithm).
- **Tone feedback:** score tones directly from audio rather than recognised characters.
- **Native mobile apps** with Capacitor, for reliable microphone access on iPhone.

## Not planned

- Gamification such as leaderboards or virtual currency: it adds complexity without clear learning benefit for the target users.
- Advertising or tracking.

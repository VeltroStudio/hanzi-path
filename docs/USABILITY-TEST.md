# Usability study plan

A small, structured study to find out whether Hanzi Path is easy to use and whether people come back to it. It's designed to be run by one person, remotely, in two weeks, with no budget.

## Goals

1. **Usability:** can first-time users complete the core tasks without help?
2. **Satisfaction:** how do they rate the app on the System Usability Scale (SUS)?
3. **Engagement:** do they keep studying after the first session?
4. **Priorities:** what should version 1.1 fix first?

## Participants

**5–8 people** (five usability tests typically uncover most major problems; Nielsen, 2000), from the target audience:

- Students or graduates in engineering, business or data-related subjects
- Complete beginners or HSK 1–2 learners
- A mix of phone and laptop users

Recruit through course mates, university societies (e.g. a Chinese or language exchange society) and LinkedIn. Participation is voluntary, anonymous and takes about 20 minutes on day 1, plus optional use over the following week.

## Metrics

| Metric | How it's measured | Target |
|---|---|---|
| Task success rate | Observed: completed without help (yes / with help / no) | ≥ 80% |
| Time on task | Stopwatch, tasks 1–3 | Flashcard session under 5 minutes |
| SUS score | In-app questionnaire at `#/feedback` | ≥ 68 (industry average); ≥ 80 excellent |
| 7-day return | Participant's results export: active days in week 1 | ≥ 50% study on 3+ days |
| Most useful feature | Questionnaire | Informs the roadmap |
| Top issues | Observation notes and comments, grouped by theme | 3 fixes for v1.1 |

## Day 1 session (about 20 minutes)

Share the live link. Watch in person or over a video call with screen sharing. Ask participants to think aloud, and don't help unless they're stuck for more than a minute.

**Intro script:**
> "Thanks for helping. I'm testing the app, not you, so there are no wrong answers. Please say what you're thinking as you go. If you get stuck, that's useful for me to know."

**Tasks:**

| # | Task | Success when |
|---|---|---|
| 1 | "Study today's flashcards in the HSK 1 deck until you've rated five cards." | Five cards rated |
| 2 | "Find out what 你好 means without revealing the card." | Opens the hover/tap meaning |
| 3 | "Switch to Test mode and listen to how the word is pronounced." | Plays the audio in Test mode |
| 4 | "Take a five-question quiz." | Reaches the results screen |
| 5 | "Find the dialogue about ordering food and listen to it." | Plays the dialogue |
| 6 | "Change the meanings to another language." | Changes the setting |

Then ask them to complete the questionnaire: **Settings → About → Give feedback** (or open `#/feedback`) and send you the results using **Copy results** or **Download results**.

## Follow-up (day 8)

Ask each participant to send their results again from the feedback page (the results include active days and words learned), plus one question: *"Would you keep using it? Why or why not?"*

## Results template

Copy this into `docs/USABILITY-RESULTS.md` once the study is done, and link it from the case study.

```markdown
# Usability results: [month year]

**Participants:** N = _ (_ phone, _ laptop)

| Task | Success | With help | Failed | Median time |
|---|---|---|---|---|
| 1. Flashcard session | | | | |
| 2. Hover meaning | | | | |
| 3. Test-mode audio | | | | |
| 4. Quiz | | | | |
| 5. Dialogue | | | | |
| 6. Change language | | | | |

**SUS:** mean _ (range _–_). Benchmark: 68 average.
**7-day return:** _ of _ studied on 3+ days in week 1.
**Most useful feature:** _

**Top issues found**
1. _ (seen in _ of _ sessions) → fix: _
2. _
3. _

**What changed as a result:** _
```

## Ethics and privacy

- Results contain answers and study statistics only: no names, emails or device identifiers.
- Tell participants what's collected and that they can stop at any time.
- Delete raw results once the summary is written.
- If the study is part of a university module, check whether your department needs ethics approval.

# GenHacks 2026 — Devpost submission copy for ScamSense

## Eligibility verified (from the official rules page, genhacks-open.devpost.com/rules, read 2026-11-29)

- **Students age 13+**, any level of school — jan is 20 and a student. ✅
- **Any country or territory, except Devpost's standard exceptions** — the
  Philippines is NOT in Devpost's standard exclusions (Brazil, Quebec, Crimea,
  Cuba, Iran, North Korea, Russia, Syria). **Philippines eligible.** ✅
- **Solo or any team size** — solo. ✅
- **Start the project after the hackathon begins** (Nov 1, 2026) — built
  fresh Nov 29, 2026; nothing reused from other projects. ✅
- **AI tools allowed if listed in the project description** — listed below. ✅
- **Judging:** judges score within the track, then judge top projects overall
  for the top 3. Track can be changed by organizers if it fits better.

## Submission checklist

- [ ] Push `~/workspace/genhacks/` to a new public GitHub repo
      (e.g. `janiyabautista613/scamsense`)
- [ ] Enable GitHub Pages on the repo (Settings → Pages → Deploy from branch)
      for the live demo link
- [ ] Upload `demo/demo.mp4` to YouTube (unlisted is fine) and copy the link
- [ ] Create a Devpost account (none exists yet) and submit at
      https://genhacks-open.devpost.com/ with the copy below
- [ ] **Deadline: Dec 26, 2026, 5:00 PM EST = Dec 27, 2026, 06:00 Manila**
- [ ] Track: **AI, Agentic Systems, Cybersecurity, and Dev Tools**
- [ ] Cover image: `cover-1200x400.png`
- [ ] Screenshots: `screenshots/1-hero.png` … `screenshots/5-learn.png`

## Devpost copy

**Project name:** ScamSense

**Tagline:** The on-device AI that spots scams before you do.

**Inspiration**
Every Filipino student has received one: "GCash: your account will be
SUSPENDED in 24 hours, verify now." Fake delivery fees, fake scholarships
that ask for a "processing fee", work-from-home jobs that charge a
registration fee. These scams work because they rush you — and because there
is no quick way to check a message before you tap. I built ScamSense so any
student can paste a message and get a straight answer, with the evidence
shown, in seconds.

**What it does**
Paste any suspicious text, email or chat message. ScamSense's on-device AI
agent runs it through five stages — extract links and numbers, inspect every
link, read the language for pressure patterns, match known scam archetypes,
and score the risk 0–100 — then explains every warning sign in plain
language, with the dangerous words highlighted in your message. It also has
a 10-question scam quiz (real-style scam and legit messages) and a guide to
the six tricks scammers use on students. Everything runs on your device: no
account, no uploads, nothing leaves your phone.

**How I built it**
100% client-side JavaScript — no server, no API key, no build step. The
engine (`src/engine.js`) is a real local analysis pipeline: URL forensics
(shorteners, raw IPs, punycode lookalikes, suspicious TLDs, subdomain
stuffing, brand-lookalike domains checked against 19 official domains),
language analysis (urgency, credential harvesting, fee traps, reward bait,
secrecy, too-good-to-be-true offers), and archetype matching for six known
Philippine scam patterns — with a negation guard so a bank safety warning
("BDO will NEVER ask for your password or OTP") is understood as advice, not
a scam. The UI is plain HTML/CSS/JS; tests are Node + Playwright.

**Challenges I ran into**
The first version flagged everything — including a real bank safety warning
— because it matched the word "OTP" without reading the sentence. I added a
negation guard that checks whether a warning sits in a sentence telling you
NOT to share something, and a combo rule so a prize claim routed through a
link scores higher than either part alone. The engine now scores all 6 scam
samples 60+ and all 4 legit samples 0–10.

**Accomplishments I'm proud of**
A detector that explains itself: every point of the score is traceable to a
specific word or link, so a student learns to spot the next scam alone. And
it never phones home — a scam detector should never ask you to paste your
private messages into someone else's cloud.

**What I learned**
Scams are a language problem as much as a technical one: urgency,
authority, secrecy and greed are the same tricks in every message, which is
why a small on-device engine can catch them without a giant model.

**What's next**
Tagalog and Bisaya message support, a shareable "report this scam" card,
and a browser-extension version that checks messages where you read them.

**Built with:** JavaScript, HTML, CSS, Playwright (tests)

**AI tools used:** Muse (code assistance), Meta AI voices (demo narration).
No third-party AI APIs are used at runtime — the analysis engine runs fully
on-device.

## Prizes aimed at

- **1st place overall** — $500 CAD
- **AI, Agentic Systems, Cybersecurity, and Dev Tools track winner** — $50 CAD
  (7 cash places total: 1st $500 / 2nd $200 / 3rd $150 CAD + 4 × $50 CAD
  track winners)

# ScamSense — the on-device AI that spots scams before you do

**GenHacks 2026 · Track: AI, Agentic Systems, Cybersecurity, and Dev Tools**

Paste any suspicious text, email or chat message. ScamSense's on-device AI
agent inspects its links, reads its language, matches it against known scam
patterns, and explains every warning sign in plain language — with the
dangerous words highlighted in your message.

Built for students in the Philippines, where GCash "account verification",
fake delivery-fee, fake scholarship, fake job and fake prize scams hit every
day.

## What it does

1. **Analyze** — paste a message, get a 0–100 risk score, a verdict
   (Looks safe → Scam), every warning sign with its weight and explanation,
   and the message with the dangerous words highlighted. The agent shows its
   work in five stages: extract → inspect links → read language → match
   patterns → verdict. Recent analyses are kept on-device only.
2. **Scam quiz** — 10 real-style scenarios (scams and legit messages mixed).
   Judge each one, get the explanation.
3. **Learn the tricks** — the 6 tricks scammers use on students, and how the
   engine works.

## The AI (real, not a label)

`src/engine.js` is a genuine local analysis pipeline, not a keyword list with
a fancy name:

- **URL forensics** — shorteners, raw IP addresses, punycode lookalikes,
  suspicious TLDs, subdomain stuffing, obfuscated/encoded links, plain http,
  and brand-lookalike domains checked against 19 official domains
  (GCash, BDO, BPI, Shopee, Lazada, J&T, SSS, CHED, …).
- **Language analysis** — urgency, credential harvesting, fee traps, reward
  bait, secrecy, too-good-to-be-true offers, threats, and WhatsApp/Telegram
  redirection — with a **negation guard** so a bank safety warning
  ("BDO will NEVER ask for your password or OTP") is understood as advice,
  not as a scam.
- **Archetype matching** — 6 known Philippine scam patterns (GCash verify,
  delivery fee, scholarship fee, job fee, prize claim, bank phishing).
- **Combo signals** — a prize claim or login request routed through a link
  scores higher than either part alone.

Tested discrimination: all 6 scam samples and 5 of 5 scam quiz items score
60+ (most 80+); all 4 legit samples and 5 of 5 legit quiz items score 0–10.

## Privacy

100% client-side JavaScript. Zero network requests, no account, no API key,
no analytics. Your messages never leave your device — a scam detector should
never ask you to paste private messages into someone else's cloud.

## Run it

Open `index.html` in any browser, or serve the folder:

```
python3 -m http.server
```

No build step, no dependencies to run the app.

## Tests

```
node test.mjs            # engine tests — 51 cases
node tools/interact.mjs  # browser tests (Playwright) — 16 checks
node tools/shoot.mjs     # screenshots -> screenshots/
node tools/record-demo.mjs  # demo video walkthrough -> demo/
```

Engine tests: 51/51 pass. Browser tests: 16/16 pass, zero console errors.
Demo video: `demo/demo.mp4`, 1:26, narrated (H.264 + AAC).

## Submission

See [SUBMISSION.md](SUBMISSION.md) for the full Devpost copy and checklist.
Demo video: `demo/demo.mp4` (upload to YouTube, unlisted).

## License

MIT — see [LICENSE](LICENSE).

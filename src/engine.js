// ScamSense engine — on-device scam analysis.
// Pure functions, no DOM, no network. Importable from node (tests) and the browser.
// Pipeline: extract -> check links -> check language -> match scam patterns -> score + explain.

export const BANDS = [
  { min: 80, key: "scam", label: "Scam", color: "#dc2626", advice: "Do not click, do not reply, do not send money. Block the sender and report it." },
  { min: 60, key: "likely", label: "Likely scam", color: "#ea580c", advice: "Treat this as a scam until proven otherwise. Verify through the official app or hotline — never through the link in this message." },
  { min: 40, key: "suspicious", label: "Suspicious", color: "#d97706", advice: "Several warning signs. Do not click links or send money. Check with the real company through its official channel." },
  { min: 20, key: "low", label: "Low risk", color: "#65a30d", advice: "Looks mostly okay, but stay alert. Real companies never ask for your password or OTP." },
  { min: 0, key: "safe", label: "Looks safe", color: "#16a34a", advice: "No warning signs found. Still, never share your password, OTP or MPIN with anyone." },
];

export function bandFor(score) {
  for (const b of BANDS) if (score >= b.min) return b;
  return BANDS[BANDS.length - 1];
}

// ---------- extraction ----------

const TLDS = ["com", "net", "org", "xyz", "top", "click", "shop", "info", "buzz", "live", "online", "site", "fun", "vip", "work", "tk", "ml", "ga", "cf", "gq", "ph", "io", "me", "cc", "link", "store", "app", "dev", "world", "today", "money", "cash", "win", "gift", "ly", "co", "ee", "gl", "gy", "gd", "ink", "ai", "gg", "be", "so", "ru", "in", "id", "my", "sg", "th", "vn", "uk", "us", "ca", "au", "nz", "za", "ng", "ke"];
const TLD_RE = TLDS.join("|");

export function extractUrls(text) {
  const found = [];
  const seen = new Set();
  const key = (u) => u.toLowerCase().replace(/^https?:\/\//, "");
  // URLs with a scheme
  for (const m of text.matchAll(/https?:\/\/[^\s"'<>)\]]+/gi)) {
    const u = m[0].replace(/[.,;:!?]+$/, "");
    if (!seen.has(key(u))) { seen.add(key(u)); found.push(u); }
  }
  // Bare domains like gcash-secure.xyz/login or bit.ly/abc
  const bare = new RegExp(`\\b(?:[a-z0-9-]+\\.)+(?:${TLD_RE})(?:\\/[^\\s"'<>)]*)?`, "gi");
  for (const m of text.matchAll(bare)) {
    const u = m[0].replace(/[.,;:!?]+$/, "");
    if (!seen.has(key(u)) && !/^(e\.g|i\.e|www\.)/i.test(u)) {
      seen.add(key(u));
      found.push(u);
    }
  }
  return found;
}

export function extractPhones(text) {
  const phones = [];
  for (const m of text.matchAll(/(?:\+?63|0)9\d{9}\b/g)) phones.push(m[0]);
  return phones;
}

export function extractAmounts(text) {
  const amounts = [];
  for (const m of text.matchAll(/(?:₱|PHP|Php|pesos?)\s?[\d,]+(?:\.\d{2})?|[\d,]+\s?(?:pesos?|PHP)/gi)) amounts.push(m[0]);
  return amounts;
}

// Split into sentences for negation-aware matching.
function sentencesOf(text) {
  return text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
}

const NEGATION_RE = /\b(never|don't|do not|does not|will never|won't|not)\b[^.!?]{0,45}\b(share|ask|request|send|give|reveal|provide)\b/i;

function sentenceHasNegation(sentence) {
  return NEGATION_RE.test(sentence);
}

// ---------- URL checks ----------

const SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "goo.gl", "cutt.ly", "shope.ee", "s.id", "is.gd", "ow.ly", "rb.gy", "tiny.cc", "shorturl.at", "rebrand.ly", "bl.ink"];
const SUSPICIOUS_TLDS = new Set(["xyz", "top", "click", "shop", "info", "buzz", "live", "online", "site", "fun", "vip", "work", "tk", "ml", "ga", "cf", "gq", "money", "cash", "win", "gift"]);
const BRANDS = [
  { name: "GCash", official: ["gcash.com", "gcash.ph", "m.gcash.com"], aliases: ["gcash"] },
  { name: "BDO", official: ["bdo.com.ph", "bdo.com"], aliases: ["bdo"] },
  { name: "BPI", official: ["bpi.com.ph"], aliases: ["bpi"] },
  { name: "Metrobank", official: ["metrobank.com.ph"], aliases: ["metrobank"] },
  { name: "Shopee", official: ["shopee.ph", "shopee.com"], aliases: ["shopee"] },
  { name: "Lazada", official: ["lazada.com.ph", "lazada.com"], aliases: ["lazada"] },
  { name: "J&T Express", official: ["jtexpress.ph", "jtexpress.com"], aliases: ["j&t", "jt-express", "jtexpress"] },
  { name: "LBC", official: ["lbcexpress.com"], aliases: ["lbc"] },
  { name: "DHL", official: ["dhl.com", "dhl.com.ph"], aliases: ["dhl"] },
  { name: "SSS", official: ["sss.gov.ph"], aliases: ["sss"] },
  { name: "PhilHealth", official: ["philhealth.gov.ph"], aliases: ["philhealth"] },
  { name: "BIR", official: ["bir.gov.ph"], aliases: ["bir"] },
  { name: "CHED", official: ["ched.gov.ph"], aliases: ["ched"] },
  { name: "DepEd", official: ["deped.gov.ph"], aliases: ["deped"] },
  { name: "PayPal", official: ["paypal.com"], aliases: ["paypal"] },
  { name: "Globe", official: ["globe.com.ph"], aliases: ["globe"] },
  { name: "Smart", official: ["smart.com.ph"], aliases: ["smart"] },
  { name: "UnionBank", official: ["unionbankph.com"], aliases: ["unionbank"] },
  { name: "Maya", official: ["maya.ph"], aliases: ["maya"] },
];

function hostOf(url) {
  let u = url.replace(/^https?:\/\//i, "").split("/")[0].split("?")[0].split("#")[0];
  u = u.replace(/^www\./i, "");
  return u.toLowerCase();
}

// Does a host mention a brand alias as a whole token (bounded by . or -),
// so "birthday.com" never counts as a BIR lookalike?
function hostMentionsAlias(host, alias) {
  const esc = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[.-])${esc}([.-]|$)`, "i").test(host);
}

function checkUrls(urls) {
  const signals = [];
  if (urls.length === 0) return signals;
  let shortener = false, ipLiteral = false, punycode = false, susTld = false;
  let lookalike = null, stuffing = false, obfuscated = false, httpPlain = false;
  const tldHits = [];
  for (const raw of urls) {
    const host = hostOf(raw);
    if (/^https?:\/\//i.test(raw) && raw.toLowerCase().startsWith("http://")) httpPlain = true;
    if (SHORTENERS.some((s) => host === s || host.endsWith("." + s))) shortener = true;
    if (/^\d{1,3}(\.\d{1,3}){3}(:\d+)?$/.test(host)) ipLiteral = true;
    if (/xn--/.test(host)) punycode = true;
    const tld = host.split(".").pop();
    if (SUSPICIOUS_TLDS.has(tld)) { susTld = true; tldHits.push("." + tld); }
    const parts = host.split(".");
    if (parts.length >= 4) stuffing = true;
    if (/%[0-9a-f]{2}/i.test(raw) || /@/.test(raw) || raw.length > 90) obfuscated = true;
    // Brand lookalike: domain mentions a brand but is not the official domain.
    for (const b of BRANDS) {
      const hit = b.aliases.some((a) => hostMentionsAlias(host, a));
      if (hit) {
        const official = b.official.some((o) => host === o || host.endsWith("." + o));
        if (!official) lookalike = b.name;
      }
    }
  }
  if (shortener) signals.push({ id: "url-shortener", weight: 18, label: "Shortened link", why: "Scammers hide the real destination behind short links like bit.ly so you can't see where it goes.", evidence: urls.find((u) => SHORTENERS.some((s) => hostOf(u).includes(s))) || urls[0] });
  if (ipLiteral) signals.push({ id: "url-ip", weight: 20, label: "Link goes to a raw IP address", why: "Real companies link to their own domain name, never to a bare number like 192.168.1.1.", evidence: urls.find((u) => /^\d{1,3}(\.\d{1,3}){3}/.test(hostOf(u))) || urls[0] });
  if (punycode) signals.push({ id: "url-punycode", weight: 18, label: "Disguised domain (punycode)", why: "The link uses encoded characters to fake a real brand name — a classic lookalike trick.", evidence: urls.find((u) => /xn--/.test(hostOf(u))) || urls[0] });
  if (lookalike) signals.push({ id: "url-lookalike", weight: 20, label: `Fake ${lookalike} domain`, why: `The link mentions ${lookalike} but points to a different domain. The real ${lookalike} only uses its official website.`, evidence: urls.find((u) => BRANDS.find((b) => b.name === lookalike)?.aliases.some((a) => hostMentionsAlias(hostOf(u), a))) || urls[0] });
  if (susTld) signals.push({ id: "url-tld", weight: 12, label: `Suspicious domain ending (${[...new Set(tldHits)].join(", ")})`, why: "Cheap throwaway endings like .xyz and .top are the most common choice for scam sites.", evidence: urls.find((u) => SUSPICIOUS_TLDS.has(hostOf(u).split(".").pop())) || urls[0] });
  if (stuffing) signals.push({ id: "url-subdomains", weight: 10, label: "Too many subdomains", why: "Scam links stack words before the real domain (e.g. gcash.verify.secure-login.xyz) to look official.", evidence: urls.find((u) => hostOf(u).split(".").length >= 4) || urls[0] });
  if (obfuscated) signals.push({ id: "url-obfuscated", weight: 10, label: "Link is scrambled or unusually long", why: "Encoded characters and very long links are used to hide the real destination.", evidence: urls.find((u) => /%[0-9a-f]{2}/i.test(u) || /@/.test(u) || u.length > 90) || urls[0] });
  if (httpPlain) signals.push({ id: "url-http", weight: 6, label: "Link is not secure (http, not https)", why: "Real login and payment pages always use https. An http link asking you to log in is a red flag.", evidence: urls.find((u) => u.toLowerCase().startsWith("http://")) || urls[0] });
  return signals;
}

// ---------- language checks ----------

const LANG_RULES = [
  { id: "urgency", weight: 12, label: "Fake urgency", why: "Scammers rush you so you act before you think — real companies give you time.", patterns: [/act (right )?now/i, /within 24 hours/i, /immediately/i, /\burgent\b/i, /last warning/i, /account will be (closed|suspended|blocked|locked|deactivated)/i, /before midnight/i, /expires? (today|in \d+ hours?)/i, /limited time/i, /final notice/i, /respond (within|in) \d+ (hours?|minutes?)/i, /(failure|fail) to (pay|act|respond|verify)/i] },
  { id: "credential", weight: 20, label: "Asks for your password, OTP or MPIN", why: "No real bank, wallet or government office ever asks for your password, OTP or MPIN. Anyone who does is a scammer.", patterns: [/verify your (account|identity)/i, /verify (now|here|your)/i, /enter your (password|otp|mpin|pin|one-time password)/i, /send (me |us )?(your )?(otp|mpin|password|pin)/i, /provide your (password|otp|mpin|pin)/i, /(log ?in|login) (here|now|to verify|to confirm)/i, /update your (details|information|account|profile)/i, /confirm your (identity|account|password|bank details)/i, /share your (otp|mpin|password)/i], negationGuard: true },
  { id: "fee", weight: 20, label: "Asks you to pay a fee to get something", why: "Real prizes, scholarships and jobs never ask you to pay first. A 'fee to claim' is the scam itself.", patterns: [/processing fee/i, /registration fee/i, /pay (a )?₱/i, /pay to (claim|receive|release|activate|unlock)/i, /deposit (to|of)? ?₱?/i, /send ₱/i, /fee to (claim|receive|release)/i, /pay .* to (claim|receive|release)/i, /gcash (to|number|account)/i] },
  { id: "reward", weight: 12, label: "Surprise prize or reward", why: "You cannot win a contest you never joined. 'You won' messages are bait to get you to click or pay.", patterns: [/you (have )?won\b/i, /congratulations!?\s+you/i, /claim your (prize|reward|winnings|gift)/i, /lucky (winner|draw)/i, /you('ve| have) been selected/i, /cash prize/i, /free ₱/i, /₱[\d,]+ (prize|reward|gift|bonus)/i] },
  { id: "secrecy", weight: 8, label: "Tells you to keep it secret", why: "Scammers don't want you to ask anyone for advice, because advice would expose them.", patterns: [/do not tell anyone/i, /keep this (confidential|secret)/i, /don't (tell|share) (anyone|this)/i, /do not share this/i] },
  { id: "toogood", weight: 16, label: "Too-good-to-be-true offer", why: "Nobody doubles your money or pays ₱3,000 a day for no experience. If it sounds impossible, it is.", patterns: [/double your money/i, /guaranteed (return|profit|income|earnings)/i, /earn ₱[\d,]+ ?\/?(per )?day/i, /no experience (needed|required)/i, /work from home.*earn/i, /invest ₱[\d,]+.*(earn|get|receive) ₱/i, /risk[- ]free (profit|income|investment)/i] },
  { id: "threat", weight: 10, label: "Threatens legal or police action", why: "Real agencies send formal notices, not threatening texts with a link to click.", patterns: [/legal action/i, /police/i, /\barrest\b/i, /case (filed|will be filed)/i, /account (frozen|suspended)/i, /you will be (charged|sued|arrested)/i] },
  { id: "contact-app", weight: 8, label: "Moves the chat to WhatsApp or Telegram", why: "Official companies don't recruit or verify accounts through random WhatsApp or Telegram numbers.", patterns: [/whatsapp/i, /telegram/i, /message (me|us) on/i] },
];

function checkLanguage(text) {
  const signals = [];
  const sentences = sentencesOf(text);
  for (const rule of LANG_RULES) {
    for (const re of rule.patterns) {
      const m = text.match(re);
      if (!m) continue;
      // Negation guard: skip matches sitting in a sentence that warns NOT to do it.
      if (rule.negationGuard) {
        const sent = sentences.find((s) => s.toLowerCase().includes(m[0].toLowerCase().slice(0, 12))) || "";
        if (sentenceHasNegation(sent)) continue;
      }
      signals.push({ id: rule.id, weight: rule.weight, label: rule.label, why: rule.why, evidence: m[0] });
      break; // one hit per rule
    }
  }
  return signals;
}

// Word-boundary brand mention, so "birthday" never counts as BIR.
function brandMentioned(text, alias) {
  const esc = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`, "i").test(text);
}

function checkImpersonation(text, urls) {
  const signals = [];
  const hasLink = urls.length > 0;
  // A real request for money or action — not just an amount mentioned in a receipt.
  const moneyRequest = /(pay|send|transfer|deposit|fee|claim|verify|click|log ?in)/i.test(text);
  for (const b of BRANDS) {
    const named = b.aliases.some((a) => brandMentioned(text, a));
    if (named && (hasLink || moneyRequest)) {
      signals.push({ id: "impersonation", weight: 10, label: `Claims to be ${b.name}`, why: `Messages that claim to be from ${b.name} and include a link or a payment request are the most common scam in the Philippines. Always check inside the official ${b.name} app instead.`, evidence: text.match(new RegExp(b.aliases[0], "i"))?.[0] || b.name });
      break;
    }
  }
  return signals;
}

function checkPaymentNumber(phones, amounts, text) {
  const signals = [];
  if (phones.length > 0 && /send|pay|transfer|gcash|deposit/i.test(text)) {
    signals.push({ id: "personal-number", weight: 10, label: "Asks you to send money to a personal number", why: "Real companies collect payments through official channels, not a personal mobile number.", evidence: phones[0] });
  }
  return signals;
}

// ---------- known scam archetypes ----------

const ARCHETYPES = [
  { id: "gcash-verify", name: "GCash 'account verification' scam", needs: ["impersonation", "credential", "urgency"], note: "The classic: a fake GCash message says your account will close unless you verify through a link." },
  { id: "delivery-fee", name: "Fake delivery fee scam", needs: ["fee", "urgency"], note: "A fake courier asks for a small 'fee' to release a parcel that does not exist." },
  { id: "scholarship-fee", name: "Fake scholarship / grant fee scam", needs: ["fee", "reward"], note: "A 'grant' that asks you to pay a processing fee first is never real." },
  { id: "job-fee", name: "Fake work-from-home job scam", needs: ["fee", "toogood"], note: "Real employers pay you — they never charge a registration fee to hire you." },
  { id: "prize-claim", name: "Fake prize / lottery scam", needs: ["reward", "fee"], note: "You cannot win a draw you never entered, and real prizes never need a fee to claim." },
  { id: "bank-phish", name: "Fake bank login scam", needs: ["impersonation", "credential"], note: "A fake bank page steals your password and OTP the moment you type them in." },
];

function matchArchetypes(signalIds) {
  const set = new Set(signalIds);
  return ARCHETYPES.filter((a) => a.needs.every((n) => set.has(n)));
}

// ---------- main analysis ----------

export function analyze(text) {
  const input = String(text || "").trim();
  const urls = extractUrls(input);
  const phones = extractPhones(input);
  const amounts = extractAmounts(input);

  const urlSignals = checkUrls(urls);
  const langSignals = checkLanguage(input);
  const impSignals = checkImpersonation(input, urls);
  const paySignals = checkPaymentNumber(phones, amounts, input);

  const signals = [...urlSignals, ...langSignals, ...impSignals, ...paySignals];
  const ids = signals.map((s) => s.id);

  // Combo signals: a link that carries a prize claim or a login request is
  // much more dangerous than either part alone.
  if (ids.includes("reward") && urls.length > 0) {
    signals.push({ id: "prize-link", weight: 12, label: "Prize claim routes through a link", why: "Real prizes are claimed in person or in the official app — never through a link in a text message.", evidence: urls[0] });
  }
  if (ids.includes("credential") && urls.length > 0) {
    signals.push({ id: "login-link", weight: 10, label: "Link asks you to log in", why: "A link that asks for your password or OTP is a fake login page built to steal them.", evidence: urls[0] });
  }

  const archetypes = matchArchetypes(signals.map((s) => s.id));
  if (archetypes.length) {
    signals.push({ id: "archetype-match", weight: 8, label: `Matches a known scam: ${archetypes.map((a) => a.name).join(", ")}`, why: archetypes[0].note, evidence: archetypes[0].name });
  }

  const score = Math.min(100, signals.reduce((s, x) => s + x.weight, 0));
  const band = bandFor(score);

  const steps = [
    { key: "extract", label: "Read the message", detail: `${input.length} characters · ${urls.length} link${urls.length === 1 ? "" : "s"} · ${phones.length} number${phones.length === 1 ? "" : "s"} · ${amounts.length} amount${amounts.length === 1 ? "" : "s"}` },
    { key: "links", label: "Inspect the links", detail: urlSignals.length ? `${urlSignals.length} problem${urlSignals.length === 1 ? "" : "s"} found` : "No suspicious links" },
    { key: "language", label: "Read the language", detail: langSignals.length ? `${langSignals.length} pressure pattern${langSignals.length === 1 ? "" : "s"} found` : "No pressure language" },
    { key: "patterns", label: "Match known scam patterns", detail: archetypes.length ? `Matches: ${archetypes.map((a) => a.name).join("; ")}` : "No known pattern matched" },
    { key: "verdict", label: "Decide the verdict", detail: `Risk score ${score}/100 — ${band.label}` },
  ];

  return { input, urls, phones, amounts, signals, score, band, archetypes, steps };
}

// Highlight fired-signal evidence spans inside the original text.
export function highlightSpans(text, signals) {
  const ranges = [];
  for (const s of signals) {
    if (!s.evidence) continue;
    const idx = text.toLowerCase().indexOf(String(s.evidence).toLowerCase());
    if (idx >= 0) ranges.push({ start: idx, end: idx + String(s.evidence).length, id: s.id });
  }
  ranges.sort((a, b) => a.start - b.start);
  const merged = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r.start <= last.end) { last.end = Math.max(last.end, r.end); last.ids.push(r.id); }
    else merged.push({ ...r, ids: [r.id] });
  }
  const parts = [];
  let pos = 0;
  for (const r of merged) {
    if (r.start > pos) parts.push({ text: text.slice(pos, r.start), hit: false });
    parts.push({ text: text.slice(r.start, r.end), hit: true, ids: r.ids });
    pos = r.end;
  }
  if (pos < text.length) parts.push({ text: text.slice(pos), hit: false });
  return parts;
}

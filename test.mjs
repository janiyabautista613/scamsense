// ScamSense engine tests — run: node test.mjs
import { analyze, extractUrls, extractPhones, highlightSpans } from "./src/engine.js";
import { SAMPLES, QUIZ } from "./src/samples.js";

let pass = 0, fail = 0;
function check(name, cond, extra = "") {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
}

// 1. Every scam sample must score as likely scam or worse (>= 60).
for (const s of SAMPLES.filter((x) => x.tag.startsWith("Scam"))) {
  const r = analyze(s.text);
  check(`scam sample "${s.title}" scores >= 60`, r.score >= 60, `got ${r.score} (${r.band.label})`);
  check(`scam sample "${s.title}" has >= 3 signals`, r.signals.length >= 3, `got ${r.signals.length}`);
}

// 2. Every legit sample must score low (<= 25).
for (const s of SAMPLES.filter((x) => x.tag.startsWith("Legit"))) {
  const r = analyze(s.text);
  check(`legit sample "${s.title}" scores <= 25`, r.score <= 25, `got ${r.score} (${r.band.label})`);
}

// 3. Quiz scenarios: scam items >= 60, legit items <= 25.
for (const q of QUIZ) {
  const r = analyze(q.text);
  if (q.answer === "scam") check(`quiz ${q.id} (scam) scores >= 60`, r.score >= 60, `got ${r.score}`);
  else check(`quiz ${q.id} (legit) scores <= 25`, r.score <= 25, `got ${r.score}`);
}

// 4. URL extraction.
check("extracts https URL", extractUrls("see https://example.com/path?a=1 now").length === 1);
check("extracts bare domain", extractUrls("go to gcash-secure.xyz/login").includes("gcash-secure.xyz/login"));
check("extracts short link", extractUrls("click bit.ly/abc123").includes("bit.ly/abc123"));
check("no URLs in plain text", extractUrls("hello there, no links here").length === 0);
check("extracts phone", extractPhones("send to 09171234567").length === 1);

// 5. Negation guard: a safety warning must NOT fire credential signals.
const warn = analyze("BDO will NEVER ask for your password or OTP. Do not share your OTP with anyone.");
check("safety warning does not fire credential signal", !warn.signals.some((s) => s.id === "credential"), warn.signals.map((s) => s.id).join(","));
check("safety warning scores low", warn.score <= 25, `got ${warn.score}`);

// 6. Individual URL signals.
check("shortener fires", analyze("claim here: bit.ly/xyz123").signals.some((s) => s.id === "url-shortener"));
check("IP literal fires", analyze("log in at http://192.168.1.100/login").signals.some((s) => s.id === "url-ip"));
check("punycode fires", analyze("verify at https://xn--gcash-abc.com/login").signals.some((s) => s.id === "url-punycode"));
check("suspicious TLD fires", analyze("visit prize-claim.top now").signals.some((s) => s.id === "url-tld"));
check("lookalike fires", analyze("GCash: verify at gcash-secure.xyz/login").signals.some((s) => s.id === "url-lookalike"));
check("official domain does not fire lookalike", !analyze("Visit https://www.gcash.com for help.").signals.some((s) => s.id === "url-lookalike"));

// 7. Language signals.
check("urgency fires", analyze("Act now! Your account will be closed within 24 hours.").signals.some((s) => s.id === "urgency"));
check("fee trap fires", analyze("Pay a ₱350 processing fee to claim your grant.").signals.some((s) => s.id === "fee"));
check("reward bait fires", analyze("Congratulations! You won ₱100,000 in the lucky draw.").signals.some((s) => s.id === "reward"));
check("too-good fires", analyze("Earn ₱3,000/day working from home, no experience needed.").signals.some((s) => s.id === "toogood"));
check("secrecy fires", analyze("Do not tell anyone about this offer.").signals.some((s) => s.id === "secrecy"));

// 8. Archetype matching.
const gcash = analyze(SAMPLES[0].text);
check("GCash sample matches gcash-verify archetype", gcash.archetypes.some((a) => a.id === "gcash-verify"), gcash.archetypes.map((a) => a.id).join(","));
const job = analyze(SAMPLES[3].text);
check("job sample matches job-fee archetype", job.archetypes.some((a) => a.id === "job-fee"), job.archetypes.map((a) => a.id).join(","));

// 9. Highlight spans cover the evidence.
const r = analyze(SAMPLES[0].text);
const parts = highlightSpans(SAMPLES[0].text, r.signals);
check("highlight spans reconstruct the text", parts.map((p) => p.text).join("") === SAMPLES[0].text);
check("highlight spans mark hits", parts.some((p) => p.hit));

// 10. Empty / edge inputs.
check("empty input scores 0", analyze("").score === 0);
check("plain text scores 0", analyze("hello world").score === 0);
check("score capped at 100", analyze("GCash URGENT verify your password and OTP now at bit.ly/x pay ₱500 fee congratulations you won double your money http://1.2.3.4/x").score <= 100);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

// ScamSense app — UI wiring. All analysis runs on-device via src/engine.js.
import { analyze, highlightSpans, bandFor } from "./engine.js";
import { SAMPLES, QUIZ } from "./samples.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const input = $("#msgInput");
const analyzeBtn = $("#analyzeBtn");
const clearBtn = $("#clearBtn");
const resultBox = $("#result");
const historyBox = $("#historyList");

let lastResult = null;

// ---------- tabs ----------
$$("[data-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$("[data-tab]").forEach((b) => b.classList.toggle("active", b === btn));
    $$(".tabpane").forEach((p) => p.classList.toggle("active", p.id === "pane-" + btn.dataset.tab));
  });
});

// ---------- samples ----------
const sampleRow = $("#sampleRow");
SAMPLES.forEach((s) => {
  const b = document.createElement("button");
  b.className = "chip";
  b.textContent = s.title;
  b.title = s.tag;
  b.addEventListener("click", () => {
    input.value = s.text;
    input.focus();
    runAnalysis();
  });
  sampleRow.appendChild(b);
});

// ---------- analysis ----------
function gaugeSVG(score, color) {
  const r = 54, c = 2 * Math.PI * r;
  const off = c * (1 - score / 100);
  return `<svg viewBox="0 0 140 140" class="gauge" role="img" aria-label="Risk score ${score} out of 100">
    <circle cx="70" cy="70" r="${r}" fill="none" stroke="#e5e7eb" stroke-width="12"/>
    <circle cx="70" cy="70" r="${r}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${off}" transform="rotate(-90 70 70)"/>
    <text x="70" y="66" text-anchor="middle" class="gauge-num">${score}</text>
    <text x="70" y="86" text-anchor="middle" class="gauge-sub">/ 100 risk</text>
  </svg>`;
}

function renderResult(res) {
  const { score, band, signals, archetypes, steps } = res;
  lastResult = res;
  const parts = highlightSpans(res.input, signals);
  const highlighted = parts.map((p) =>
    p.hit ? `<mark class="hit" title="${p.ids.join(", ")}">${escapeHtml(p.text)}</mark>` : escapeHtml(p.text)
  ).join("");

  resultBox.innerHTML = `
    <div class="verdict" style="--band:${band.color}">
      ${gaugeSVG(score, band.color)}
      <div class="verdict-text">
        <div class="verdict-label">${band.label}</div>
        <div class="verdict-advice">${band.advice}</div>
        ${archetypes.length ? `<div class="archetype">⚠ Matches a known scam: <b>${archetypes.map((a) => a.name).join(", ")}</b> — ${archetypes[0].note}</div>` : ""}
      </div>
    </div>

    <h3>Why — ${signals.length} warning sign${signals.length === 1 ? "" : "s"}</h3>
    ${signals.length ? `<ul class="signals">${signals.map((s) => `
      <li><span class="sig-weight">+${s.weight}</span>
        <div><b>${s.label}</b><span class="sig-why">${s.why}</span>
        <span class="sig-evidence">"${escapeHtml(String(s.evidence))}"</span></div>
      </li>`).join("")}</ul>`
    : `<p class="none">No warning signs found in this message.</p>`}

    <h3>Your message, with the warning signs highlighted</h3>
    <blockquote class="highlighted">${highlighted}</blockquote>

    <h3>How the agent checked it</h3>
    <ol class="trace">${steps.map((st, i) => `
      <li class="trace-step" style="animation-delay:${i * 220}ms">
        <span class="trace-num">${i + 1}</span>
        <div><b>${st.label}</b><span class="trace-detail">${st.detail}</span></div>
      </li>`).join("")}</ol>
  `;
  resultBox.hidden = false;
  resultBox.scrollIntoView({ behavior: "smooth", block: "start" });
  saveHistory(res);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function runAnalysis() {
  const text = input.value.trim();
  if (!text) {
    resultBox.hidden = false;
    resultBox.innerHTML = `<p class="none">Paste a message first — try one of the samples above.</p>`;
    return;
  }
  analyzeBtn.disabled = true;
  analyzeBtn.textContent = "Analyzing…";
  // Small staged delay so the agent trace feels alive, then render everything.
  setTimeout(() => {
    renderResult(analyze(text));
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Analyze message";
  }, 450);
}

analyzeBtn.addEventListener("click", runAnalysis);
clearBtn.addEventListener("click", () => {
  input.value = "";
  resultBox.hidden = true;
  input.focus();
});
input.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") runAnalysis();
});

// ---------- history (on-device only) ----------
function loadHistory() {
  try { return JSON.parse(localStorage.getItem("scamsense-history") || "[]"); } catch { return []; }
}
function saveHistory(res) {
  const h = loadHistory();
  h.unshift({ snippet: res.input.slice(0, 80), score: res.score, band: res.band.label, at: new Date().toISOString() });
  try { localStorage.setItem("scamsense-history", JSON.stringify(h.slice(0, 8))); } catch { /* private mode */ }
  renderHistory();
}
function renderHistory() {
  const h = loadHistory();
  historyBox.innerHTML = h.length
    ? h.map((x) => `<li><span class="hist-score" style="--band:${bandFor(x.score).color}">${x.score}</span>
        <div><span class="hist-band">${x.band}</span><span class="hist-snippet">${escapeHtml(x.snippet)}${x.snippet.length >= 80 ? "…" : ""}</span></div></li>`).join("")
    : `<li class="none">No analyses yet — your history never leaves this device.</li>`;
}
renderHistory();

// ---------- quiz ----------
const quizBox = $("#quizBox");
let quizIdx = 0, quizScore = 0, quizAnswered = false;

function renderQuiz() {
  const q = QUIZ[quizIdx];
  quizAnswered = false;
  quizBox.innerHTML = `
    <div class="quiz-progress">Question ${quizIdx + 1} of ${QUIZ.length} · Score ${quizScore}</div>
    <blockquote class="quiz-text">${escapeHtml(q.text)}</blockquote>
    <div class="quiz-btns">
      <button class="btn danger" data-pick="scam">🚩 It's a scam</button>
      <button class="btn ok" data-pick="legit">✅ Looks legit</button>
    </div>
    <div id="quizFeedback"></div>`;
  quizBox.querySelectorAll("[data-pick]").forEach((b) =>
    b.addEventListener("click", () => answerQuiz(b.dataset.pick)));
}

function answerQuiz(pick) {
  if (quizAnswered) return;
  quizAnswered = true;
  const q = QUIZ[quizIdx];
  const correct = pick === q.answer;
  if (correct) quizScore++;
  const fb = $("#quizFeedback");
  fb.innerHTML = `<div class="feedback ${correct ? "good" : "bad"}">
      <b>${correct ? "Correct!" : "Not quite — this one is a " + (q.answer === "scam" ? "scam" : "legit") + "."}</b>
      <p>${q.why}</p>
      <button class="btn primary" id="quizNext">${quizIdx + 1 < QUIZ.length ? "Next question →" : "See my score →"}</button>
    </div>`;
  $("#quizNext").addEventListener("click", () => {
    quizIdx++;
    if (quizIdx < QUIZ.length) renderQuiz();
    else {
      const verdict = quizScore >= 9 ? "Scam-spotter pro! 🎉" : quizScore >= 7 ? "Sharp eyes — nearly there!" : quizScore >= 5 ? "Getting there — review the explanations and try again." : "Scammers would love you — practice more!";
      quizBox.innerHTML = `<div class="quiz-done">
        <div class="quiz-score">${quizScore} / ${QUIZ.length}</div>
        <p><b>${verdict}</b></p>
        <p>Every scenario in this quiz is based on real scam patterns targeting students in the Philippines.</p>
        <button class="btn primary" id="quizRestart">Play again</button></div>`;
      $("#quizRestart").addEventListener("click", () => { quizIdx = 0; quizScore = 0; renderQuiz(); });
    }
  });
}
renderQuiz();

// Expose for browser tests.
window.__scamsense = { analyze, renderQuiz };
window.__shotReady = true;

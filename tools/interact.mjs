// ScamSense browser interaction test: serves the app locally, drives every
// feature in Chromium, asserts the UI updates, and reports console errors.
// Run: node tools/interact.mjs
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname } from "node:path";
import { chromium } from "playwright";

const appDir = "/home/hatch/workspace/genhacks";
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };

const server = createServer(async (req, res) => {
  const path = req.url.split("?")[0].split("#")[0] || "/";
  const file = join(appDir, path === "/" ? "index.html" : decodeURIComponent(path));
  try {
    const data = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("not found");
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });

let pass = 0, fail = 0;
function check(name, cond, extra = "") {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
}

await page.goto(base, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
check("app loads", true);

// 1. Analyze a scam sample (GCash verify — first chip)
await page.click("#sampleRow .chip");
await page.waitForTimeout(900);
const label = await page.textContent(".verdict-label");
check("GCash sample verdict is Scam", label === "Scam", label);
const gauge = await page.textContent(".gauge-num");
check("GCash sample score >= 80", Number(gauge) >= 80, gauge);
const sigCount = await page.$$eval(".signals li", (els) => els.length);
check("GCash sample shows >= 5 signals", sigCount >= 5, String(sigCount));
const arch = await page.textContent(".archetype");
check("archetype shown", /GCash/.test(arch), arch);
const marks = await page.$$eval(".highlighted mark.hit", (els) => els.length);
check("highlighted spans present", marks >= 2, String(marks));
const trace = await page.$$eval(".trace-step", (els) => els.length);
check("agent trace has 5 steps", trace === 5, String(trace));

// 2. Analyze a legit sample (GCash receipt — 8th chip)
await page.click("#sampleRow .chip:nth-child(8)");
await page.waitForTimeout(900);
const label2 = await page.textContent(".verdict-label");
check("legit receipt verdict is Looks safe", label2 === "Looks safe", label2);
const gauge2 = await page.textContent(".gauge-num");
check("legit receipt score <= 25", Number(gauge2) <= 25, gauge2);

// 3. History recorded (localStorage)
const hist = await page.$$eval("#historyList li", (els) => els.length);
check("history has 2 entries", hist === 2, String(hist));

// 4. Clear button
await page.click("#clearBtn");
const cleared = await page.$eval("#msgInput", (el) => el.value === "");
check("clear empties the input", cleared);

// 5. Quiz tab — answer Q1 correctly (scam) then Q2 correctly (legit)
await page.click('[data-tab="quiz"]');
await page.click('.quiz-btns .btn.danger');
await page.waitForTimeout(300);
const fb1 = await page.textContent("#quizFeedback");
check("quiz Q1 correct feedback", /Correct/.test(fb1), fb1.slice(0, 80));
await page.click("#quizNext");
await page.waitForTimeout(200);
await page.click('.quiz-btns .btn.ok');
await page.waitForTimeout(300);
const fb2 = await page.textContent("#quizFeedback");
check("quiz Q2 correct feedback", /Correct/.test(fb2), fb2.slice(0, 80));

// 6. Learn tab
await page.click('[data-tab="learn"]');
const tricks = await page.$$eval(".tricks li", (els) => els.length);
check("learn tab lists 6 tricks", tricks === 6, String(tricks));

// 7. Empty analyze shows a hint, no crash
await page.click('[data-tab="analyze"]');
await page.click("#analyzeBtn");
await page.waitForTimeout(200);
const empty = await page.textContent("#result");
check("empty analyze shows hint", /Paste a message first/.test(empty), empty.slice(0, 80));

// 8. No console/page errors through the whole flow
check("zero console errors", errors.length === 0, errors.join(" | "));

await browser.close();
server.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

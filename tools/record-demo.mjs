// ScamSense demo video: serves the app locally, drives a scripted 6-scene
// walkthrough in Chromium with video recording. Scene lengths match the
// narration segments in demo/segN.mp3 (plus a small buffer).
// Run: node tools/record-demo.mjs  (prints the recorded video path)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname } from "node:path";
import { chromium } from "playwright";

const appDir = "/home/hatch/workspace/genhacks";
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = createServer(async (req, res) => {
  const path = req.url.split("?")[0].split("#")[0] || "/";
  const file = join(appDir, path === "/" ? "index.html" : decodeURIComponent(path));
  try {
    const data = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
    res.end(data);
  } catch { res.writeHead(404); res.end("not found"); }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: "/home/hatch/workspace/genhacks/demo", size: { width: 1280, height: 720 } },
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

await page.goto(base, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });

// Scene 1 — intro + load GCash scam sample + analyze (17s)
await sleep(2000);
await page.click("#sampleRow .chip");
await sleep(1500);
await page.click("#analyzeBtn");
await sleep(13500);

// Scene 2 — verdict + signals (21s)
await page.evaluate(() => document.querySelector("#result")?.scrollIntoView({ block: "start" }));
await sleep(8000);
await page.evaluate(() => document.querySelector(".signals")?.scrollIntoView({ block: "center" }));
await sleep(12500);

// Scene 3 — highlighted message + agent trace (13s)
await page.evaluate(() => document.querySelector(".highlighted")?.scrollIntoView({ block: "center" }));
await sleep(6000);
await page.evaluate(() => document.querySelector(".trace")?.scrollIntoView({ block: "center" }));
await sleep(6500);

// Scene 4 — legit receipt scores zero (13s)
await page.evaluate(() => document.querySelector("#msgInput")?.scrollIntoView({ block: "center" }));
await page.click("#sampleRow .chip:nth-child(8)");
await sleep(1200);
await page.click("#analyzeBtn");
await sleep(900);
await page.evaluate(() => document.querySelector("#result")?.scrollIntoView({ block: "start" }));
await sleep(10000);

// Scene 5 — quiz (12s)
await page.click('[data-tab="quiz"]');
await sleep(1500);
await page.click('.quiz-btns .btn.danger');
await sleep(2500);
await page.evaluate(() => document.querySelector("#quizFeedback")?.scrollIntoView({ block: "center" }));
await sleep(7500);

// Scene 6 — learn tab + close (10s)
await page.click('[data-tab="learn"]');
await sleep(1500);
await page.evaluate(() => document.querySelector(".tricks")?.scrollIntoView({ block: "start" }));
await sleep(8000);

const videoPath = await page.video().path();
await ctx.close();
await browser.close();
server.close();
console.log("VIDEO:", videoPath);
console.log("errors:", errors.length ? errors.join(" | ") : "none");

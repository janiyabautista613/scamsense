// ScamSense screenshots: serves the app, captures 5 Devpost shots + cover.
// Run: node tools/shoot.mjs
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
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(base, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });

// 1. Hero + analyzer
await page.screenshot({ path: "screenshots/1-hero.png" });

// 2. GCash scam analysis
await page.click("#sampleRow .chip");
await sleep(900);
await page.evaluate(() => document.querySelector("#result")?.scrollIntoView({ block: "start" }));
await sleep(400);
await page.screenshot({ path: "screenshots/2-scam-verdict.png" });

// 3. Signals + highlighted message
await page.evaluate(() => document.querySelector(".signals")?.scrollIntoView({ block: "center" }));
await sleep(300);
await page.screenshot({ path: "screenshots/3-signals.png" });

// 4. Quiz tab
await page.click('[data-tab="quiz"]');
await sleep(400);
await page.screenshot({ path: "screenshots/4-quiz.png" });

// 5. Learn tab
await page.click('[data-tab="learn"]');
await sleep(400);
await page.screenshot({ path: "screenshots/5-learn.png" });

// Cover (1200x400) — hero banner crop
await page.setViewportSize({ width: 1200, height: 400 });
await page.goto(base, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
await page.evaluate(() => document.querySelector("main")?.remove());
await page.evaluate(() => document.querySelector("footer")?.remove());
await page.screenshot({ path: "cover-1200x400.png" });

await browser.close();
server.close();
console.log("shots done");

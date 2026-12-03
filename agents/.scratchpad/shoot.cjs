// Screenshots every slide (after its transition settles), plus a mid-transition frame. Fails on console errors.
// Usage: node shoot.js [first] [last] [outdir]
const puppeteer = require("puppeteer");
const path = require("path");
const fs = require("fs");
const URL = process.env.DECK_URL || "http://localhost:47311/";
const [first = 1, last = 99, outName = "shots"] = process.argv.slice(2);
const out = path.join(__dirname, outName);
fs.mkdirSync(out, { recursive: true });
const MID_MS = 380, SCENE_TWEEN_MS = 600, MAX_WAIT_MS = 15000;

/** Command (waits on the page). Resolves once no text pane is animating, plus the scene's tween time. */
async function settled(page) {
  await page.waitForFunction(() => !document.querySelector('[data-busy="true"]'), { timeout: MAX_WAIT_MS, polling: 50 });
  await new Promise((r) => setTimeout(r, SCENE_TWEEN_MS));
}
(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(URL + "#/" + first, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 2500));
  const total = await page.$eval(".count", (el) => +el.textContent.split("/")[1]);
  await page.screenshot({ path: path.join(out, `s${String(first).padStart(2, "0")}.png`) });
  for (let i = +first + 1; i <= Math.min(+last, total); i++) {
    await page.keyboard.press("ArrowRight");
    await new Promise((r) => setTimeout(r, MID_MS));
    await page.screenshot({ path: path.join(out, `s${String(i).padStart(2, "0")}_mid.png`) });
    await settled(page);
    await page.screenshot({ path: path.join(out, `s${String(i).padStart(2, "0")}.png`) });
  }
  console.log("slides:", total, "errors:", errors.length);
  errors.forEach((e) => console.log("ERR", e));
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();

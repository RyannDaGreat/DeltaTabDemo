// Screenshots every slide (after its transition settles), plus a mid-transition frame. Fails on console errors.
// Usage: node shoot.js [first] [last] [outdir]
const puppeteer = require("puppeteer");
const path = require("path");
const fs = require("fs");
const URL = process.env.DECK_URL || "http://localhost:47311/";
const [first = 1, last = 99, outName = "shots"] = process.argv.slice(2);
const out = path.join(__dirname, outName);
fs.mkdirSync(out, { recursive: true });
const SETTLE_MS = 1400, TYPE_SETTLE_MS = 4500, MID_MS = 380;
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
    const typed = await page.evaluate(() => !!document.querySelector(".caret"));
    await new Promise((r) => setTimeout(r, typed ? TYPE_SETTLE_MS : SETTLE_MS));
    await page.screenshot({ path: path.join(out, `s${String(i).padStart(2, "0")}.png`) });
  }
  console.log("slides:", total, "errors:", errors.length);
  errors.forEach((e) => console.log("ERR", e));
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();

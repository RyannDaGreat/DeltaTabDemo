// Screenshots given hash routes at 1920x1080 into shots_pages/<name>.png. Usage: node shot_pages.cjs play /41
const puppeteer = require("puppeteer");
const path = require("path");
const fs = require("fs");
const SETTLE_MS = 2500;
(async () => {
  const out = path.join(__dirname, "shots_pages");
  fs.mkdirSync(out, { recursive: true });
  const browser = await puppeteer.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  for (const route of process.argv.slice(2)) {
    await page.goto("http://localhost:47311/#" + route, { waitUntil: "networkidle0" });
    await page.reload({ waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, SETTLE_MS));
    const file = path.join(out, route.replace(/\W/g, "_") + ".png");
    await page.screenshot({ path: file });
    console.log(file);
  }
  await browser.close();
})();

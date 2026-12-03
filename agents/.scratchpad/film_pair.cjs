// Films the dtab pane going from slide N to N+1: a frame every FRAME_MS into film_pair/. Usage: node film_pair.cjs 19
const puppeteer = require("puppeteer");
const fs = require("fs");
const path = require("path");
const SETTLE_MS = 2500, FRAME_MS = 100, FRAMES = 16;
const n = Number(process.argv[2]);
(async () => {
  const out = path.join(__dirname, "film_pair");
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out);
  const browser = await puppeteer.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto(`http://localhost:47311/#/${n}`, { waitUntil: "networkidle0" });
  await page.reload({ waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, SETTLE_MS));
  await page.keyboard.press("ArrowRight");
  for (let i = 0; i < FRAMES; i++) {
    await page.screenshot({ path: path.join(out, `f${String(i).padStart(2, "0")}.png`), clip: { x: 0, y: 72, width: 960, height: 330 } });
    await new Promise((r) => setTimeout(r, FRAME_MS));
  }
  await browser.close();
})();

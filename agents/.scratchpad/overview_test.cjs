// Opens the overview from slide 10 with Escape, then clicks slide 30's card. Screenshots mid and settled frames.
const puppeteer = require("puppeteer");
const path = require("path");
const fs = require("fs");
const MID_MS = 200, SETTLE_MS = 900;
(async () => {
  const out = path.join(__dirname, "shots_overview");
  fs.mkdirSync(out, { recursive: true });
  const browser = await puppeteer.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("http://localhost:47311/#/10", { waitUntil: "networkidle0" });
  await page.reload({ waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 2000));
  const shot = (name) => page.screenshot({ path: path.join(out, name + ".png") });
  await page.keyboard.press("Escape");
  await new Promise((r) => setTimeout(r, MID_MS)); await shot("1_opening");
  await new Promise((r) => setTimeout(r, SETTLE_MS)); await shot("2_open");
  const cards = await page.$$(".card");
  await cards[29].click();
  await new Promise((r) => setTimeout(r, MID_MS)); await shot("3_closing");
  await new Promise((r) => setTimeout(r, SETTLE_MS * 2)); await shot("4_slide30");
  console.log("hash after pick:", await page.evaluate(() => location.hash), "cards:", cards.length, "errors:", errors.length);
  errors.forEach((e) => console.log("ERR", e));
  await browser.close();
})();

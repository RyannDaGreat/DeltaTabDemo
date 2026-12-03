// Opens the overview on main slide 5, presses Tab to show the appendix, clicks its 6th card, checks the hash.
const puppeteer = require("puppeteer");
const SETTLE_MS = 1500, ANIM_MS = 700;
(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://localhost:47311/#/5", { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, SETTLE_MS));
  await page.keyboard.press("Escape");
  await new Promise((r) => setTimeout(r, ANIM_MS));
  await page.keyboard.press("Tab");
  await new Promise((r) => setTimeout(r, ANIM_MS));
  await page.screenshot({ path: __dirname + "/shots_overview/appendix_tab.png" });
  const cards = await page.$$(".card");
  console.log("appendix cards:", cards.length);
  await cards[5].click();
  await new Promise((r) => setTimeout(r, SETTLE_MS));
  console.log("hash:", await page.evaluate(() => location.hash), "count:", await page.$eval(".count", (e) => e.textContent));
  await page.keyboard.press("ArrowRight");
  await new Promise((r) => setTimeout(r, SETTLE_MS * 2));
  console.log("after →:", await page.evaluate(() => location.hash));
  await page.keyboard.press("End"); await new Promise((r) => setTimeout(r, SETTLE_MS * 2));
  await page.keyboard.press("ArrowRight"); await new Promise((r) => setTimeout(r, SETTLE_MS));
  console.log("End then → stays:", await page.evaluate(() => location.hash), "errors:", errors);
  await browser.close();
})();

// Scrolls the JSON pane on slide 1 with the mouse wheel; prints the stage transform before and after.
const puppeteer = require("puppeteer");
const WHEEL_PX = 400, SETTLE_MS = 2500;
(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto("http://localhost:47311/#/1", { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, SETTLE_MS));
  const stages = () => page.$$eval(".stage", (els) => els.map((e) => e.style.transform));
  console.log("before", await stages());
  await page.mouse.move(1500, 600);
  await page.mouse.wheel({ deltaY: WHEEL_PX });
  await new Promise((r) => setTimeout(r, 300));
  console.log("after ", await stages());
  await page.screenshot({ path: __dirname + "/shots_overview/wheel.png" });
  await browser.close();
})();

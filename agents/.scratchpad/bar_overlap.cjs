// With the top bar hovered: does either side's controls overlap the title? Checks the longest titles. Screenshots one.
const puppeteer = require("puppeteer");
const path = require("path");
const SETTLE_MS = 1500, FADE_MS = 700;
(async () => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const results = [];
  for (const hash of ["/2", "/12", "/a7", "/a21"]) {
    await page.goto("http://localhost:47311/#" + hash, { waitUntil: "networkidle0" });
    await page.reload({ waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, SETTLE_MS));
    await page.mouse.move(960, 36);
    await new Promise((r) => setTimeout(r, FADE_MS));
    results.push(await page.evaluate(() => {
      const t = document.querySelector(".deck header h1").getBoundingClientRect();
      const bars = [...document.querySelectorAll("header .bar")].map((b) => b.getBoundingClientRect());
      return { title: document.querySelector(".deck header h1").textContent, titleSpan: [Math.round(t.left), Math.round(t.right)], bars: bars.map((b) => [Math.round(b.left), Math.round(b.right)]), overlap: bars.some((b) => b.left < t.right && b.right > t.left) };
    }));
    if (hash === "/2") await page.screenshot({ path: path.join(__dirname, "shots_play/bar.png"), clip: { x: 0, y: 0, width: 1920, height: 72 } });
  }
  console.log(results);
  await browser.close();
})();

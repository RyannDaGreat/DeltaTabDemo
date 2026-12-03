// Samples the dtab pane's first line while going from slide N to N+1. Usage: node frames_pair.cjs 38
const puppeteer = require("puppeteer");
const SETTLE_MS = 2500, SAMPLE_MS = 30, RUN_MS = 3000;
(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto(`http://localhost:47311/#/${process.argv[2]}`, { waitUntil: "networkidle0" });
  await page.reload({ waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, SETTLE_MS));
  const read = () => page.$eval(".pane pre", (p) => p.textContent.slice(0, 40));
  let last = await read();
  const seen = [last];
  await page.keyboard.press("ArrowRight");
  const t0 = Date.now();
  while (Date.now() - t0 < RUN_MS) {
    const now = await read();
    if (now !== last) seen.push(now);
    last = now;
    await new Promise((r) => setTimeout(r, SAMPLE_MS));
  }
  console.log(seen.map((x) => JSON.stringify(x)).join("\n"));
  await browser.close();
})();

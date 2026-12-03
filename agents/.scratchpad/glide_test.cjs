// Slide N -> N+1: the top (px) of the first token reading WORD, sampled over time. A glide shows in-between values.
// Usage: node glide_test.cjs 34 cube
const puppeteer = require("puppeteer");
const SETTLE_MS = 2500, SAMPLE_MS = 16, RUN_MS = 1500;
(async () => {
  const [n, word] = process.argv.slice(2);
  const browser = await puppeteer.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto(`http://localhost:47311/#/${n}`, { waitUntil: "networkidle0" });
  await page.reload({ waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, SETTLE_MS));
  const top = () => page.evaluate((w) => {
    const els = [...document.querySelector(".pane pre").querySelectorAll("span")].filter((s) => s.textContent === w && !s.children.length);
    return els.map((el) => Math.round(el.getBoundingClientRect().top) + "@" + getComputedStyle(el).opacity.slice(0, 4)).join(",");
  }, word);
  const tops = [await top()];
  await page.keyboard.press("ArrowRight");
  const t0 = Date.now();
  while (Date.now() - t0 < RUN_MS) {
    const v = await top();
    if (v !== tops.at(-1)) tops.push(v);
    await new Promise((r) => setTimeout(r, SAMPLE_MS));
  }
  console.log(word, "top over time:", tops.join(" "));
  await browser.close();
})();

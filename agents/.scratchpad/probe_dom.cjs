// Dumps the token spans of the dtab pane on a slide (text, class, position) to debug glyph placement.
const puppeteer = require("puppeteer");
(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto("http://localhost:47311/#/" + (process.argv[2] || 11), { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 1500));
  const sample = () => page.evaluate(() => [...document.querySelectorAll("pre")[0].children].filter((e) => e.textContent.trim()).map((e) => {
    const r = e.getBoundingClientRect();
    return e.textContent.trim() + "@" + Math.round(r.x) + "," + Math.round(r.y) + (getComputedStyle(e).opacity < 1 ? "~" + (+getComputedStyle(e).opacity).toFixed(1) : "");
  }).join("  "));
  if (process.argv[3] === "go") {
    await page.keyboard.press("ArrowRight");
    const t0 = Date.now();
    while (Date.now() - t0 < 800) console.log(String(Date.now() - t0).padStart(4), await sample());
    await browser.close();
    return;
  }
  const out = await page.evaluate(() => [...document.querySelectorAll("pre")[0].children].map((e) => {
    const r = e.getBoundingClientRect();
    return [JSON.stringify(e.textContent), e.className.replace(/shiki-magic-move-/g, ""), Math.round(r.x), Math.round(r.y)];
  }));
  console.log(out.map((o) => o.join("  ")).join("\n"));
  await browser.close();
})();

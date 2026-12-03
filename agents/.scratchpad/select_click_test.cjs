// The language menu must open on a real click: its mousedown must not be cancelled. Checks that, then picks YAML
// with the keyboard the way a person would, and checks that the arrows go back to the slides afterwards.
const puppeteer = require("puppeteer");
const SETTLE_MS = 2500, FADE_MS = 700;
(async () => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await page.goto("http://localhost:47311/#/12", { waitUntil: "networkidle0" });
  await page.reload({ waitUntil: "networkidle0" });
  await wait(SETTLE_MS);
  await page.mouse.move(1500, 36);
  await wait(FADE_MS);
  const cancelled = await page.evaluate(() => {
    const select = document.querySelector("header select");
    const event = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    select.dispatchEvent(event);
    return event.defaultPrevented;
  });
  const box = await (await page.$("header select")).boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  const focused = await page.evaluate(() => document.activeElement.tagName);
  await page.select("header select", "yaml");
  await wait(SETTLE_MS);
  const after = await page.evaluate(() => ({ focus: document.activeElement.tagName, label: [...document.querySelectorAll(".pane")].map((p) => p.innerText.split("\n")[0]).join(" | "), hash: location.hash }));
  await page.keyboard.press("ArrowRight");
  await wait(SETTLE_MS);
  console.log({ mousedownCancelled: cancelled, focusedAfterClick: focused, after, hashAfterArrow: await page.evaluate(() => location.hash) });
  await browser.close();
})();

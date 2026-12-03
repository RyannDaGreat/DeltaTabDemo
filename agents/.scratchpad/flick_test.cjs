// Shift+Right from slide 1 (scene shown) to 2 (scene hidden): text in place and splits moved at once; plain Right animates.
const puppeteer = require("puppeteer");
const SETTLE_MS = 2500, AT_ONCE_MS = 80;
(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await page.goto("http://localhost:47311/#/1", { waitUntil: "networkidle0" });
  await page.reload({ waitUntil: "networkidle0" });
  await wait(SETTLE_MS);
  const state = () => page.evaluate(() => ({
    hash: location.hash,
    text: document.querySelector(".pane pre").textContent.slice(0, 30),
    busy: document.querySelector(".pane").dataset.busy,
    dtabPaneH: Math.round(document.querySelector(".pane").getBoundingClientRect().height),
  }));
  console.log("start", await state());
  await page.keyboard.down("Shift"); await page.keyboard.press("ArrowRight"); await page.keyboard.up("Shift");
  await wait(AT_ONCE_MS);
  const flicked = await state();
  await wait(SETTLE_MS);
  const flickedLater = await state();
  await page.keyboard.press("ArrowRight");
  await wait(AT_ONCE_MS);
  const plain = await state();
  await wait(SETTLE_MS);
  await page.keyboard.down("Shift"); await page.keyboard.press("ArrowLeft"); await page.keyboard.up("Shift");
  await wait(AT_ONCE_MS);
  console.log({ flicked, sameAsSettled: flicked.text === flickedLater.text, plain, back: await state(), errors });
  await browser.close();
})();

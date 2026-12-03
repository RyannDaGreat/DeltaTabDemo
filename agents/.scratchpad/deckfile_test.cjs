// Save / edit / autosave / open with fake file pickers (headless Chrome cannot drive the real dialogs).
const puppeteer = require("puppeteer");
const fs = require("fs");
const path = require("path");
const SETTLE_MS = 1500, AUTOSAVE_WAIT_MS = 1200, FADE_MS = 700;
const deck = fs.readFileSync(path.join(__dirname, "../../src/deck.dtab"), "utf8");
const opened = deck.replace("\t\ttitle Later lines win\n", "\t\ttitle Later lines win (opened)\n");
(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.evaluateOnNewDocument((openedText) => {
    window.__writes = [];
    const handle = (name, text) => ({
      name,
      queryPermission: async () => "granted",
      requestPermission: async () => "granted",
      getFile: async () => ({ text: async () => text }),
      createWritable: async () => {
        let buffer = "";
        return { write: async (t) => (buffer = t), close: async () => window.__writes.push({ name, text: buffer }) };
      },
    });
    window.showSaveFilePicker = async () => handle("deck.dtab", "");
    window.showOpenFilePicker = async () => [handle("other.dtab", openedText)];
  }, opened);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const hover = async () => (await page.mouse.move(400, 36), await wait(FADE_MS));
  await page.goto("http://localhost:47311/#/13", { waitUntil: "networkidle0" });
  await page.reload({ waitUntil: "networkidle0" });
  await wait(SETTLE_MS);
  await hover();
  await page.click('button[aria-label="Save deck file"]');
  await wait(AUTOSAVE_WAIT_MS);
  const first = await page.evaluate(() => window.__writes.at(-1));
  const status1 = await page.$eval(".file", (e) => e.textContent);
  await page.keyboard.press("e");
  await wait(SETTLE_MS);
  const title = await page.$eval("h1", (h) => h.textContent);
  await page.click(".cm-content");
  await page.keyboard.down("Meta"); await page.keyboard.press("ArrowDown"); await page.keyboard.up("Meta");
  await page.keyboard.type("\nzed 9");
  await wait(AUTOSAVE_WAIT_MS);
  const second = await page.evaluate(() => window.__writes.at(-1));
  await page.keyboard.press("Escape");
  await wait(SETTLE_MS * 2);
  const paneText = await page.$eval(".deck main", (m) => m.textContent); await page.screenshot({ path: path.join(__dirname, "shots_play/after_edit.png"), clip: { x: 0, y: 0, width: 960, height: 500 } });
  await hover();
  await page.click('button[aria-label="Open deck file"]');
  await wait(SETTLE_MS * 2);
  const titleAfterOpen = await page.$eval(".deck header h1", (h) => h.textContent);
  console.log({
    firstWriteIsDeck: first?.text === deck, status1, title,
    secondHasEdit: /\t\t\t\t?zed 9/.test(second?.text), secondOnlyThatChange: second?.text.replace(/\n\t\t\t\t?zed 9/, "") === deck,
    slideShowsEdit: paneText.includes("zed"), titleAfterOpen, writes: await page.evaluate(() => window.__writes.length), errors,
  });
  await browser.close();
})();

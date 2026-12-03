// Playground editor (CodeMirror): Tab types a tab, Cmd+] / Cmd+[ indent / outdent, Cmd+Z / Cmd+Shift+Z undo / redo,
// the JSON follows, Escape returns to the slides. Screenshot of the editor into shots_play/editor.png.
const puppeteer = require("puppeteer");
const path = require("path");
const SETTLE_MS = 800;
(async () => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("http://localhost:47311/#play", { waitUntil: "networkidle0" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, SETTLE_MS));
  const text = () => page.evaluate(() => localStorage.getItem("dtab-playground"));
  const wait = () => new Promise((r) => setTimeout(r, SETTLE_MS));
  const chord = async (mods, key) => { for (const m of mods) await page.keyboard.down(m); await page.keyboard.press(key); for (const m of mods.reverse()) await page.keyboard.up(m); };
  await page.click(".cm-content");
  await chord(["Meta"], "ArrowDown");
  const start = await text();
  await page.keyboard.press("Enter");
  await page.keyboard.type("box");
  await page.keyboard.press("Tab");
  await page.keyboard.type("size 2");
  await wait();
  const typed = await text();
  await chord(["Meta"], "BracketRight");
  await wait();
  const indented = await text();
  await chord(["Meta"], "BracketLeft");
  await wait();
  const outdented = await text();
  for (let i = 0; i < 20 && (await text()) !== start; i++) await chord(["Meta"], "KeyZ");
  await wait();
  const undone = await text();
  for (let i = 0; i < 20 && (await text()) !== typed; i++) await chord(["Meta", "Shift"], "KeyZ");
  await wait();
  const json = await page.$eval(".pane pre", (p) => p.textContent);
  await page.screenshot({ path: path.join(__dirname, "shots_play/editor.png"), clip: { x: 0, y: 0, width: 960, height: 400 } });
  await chord(["Meta"], "KeyF");
  await wait();
  const findOpen = (await page.$(".cm-search")) !== null;
  await page.keyboard.press("Escape");
  await wait();
  const stillPlay = await page.evaluate(() => location.hash);
  await page.keyboard.press("Escape");
  await wait();
  console.log({
    typed: JSON.stringify(typed.slice(start.length)), indented: JSON.stringify(indented.slice(start.length)), outdented: outdented === typed,
    undoneToStart: undone === start, redone: (await text()) === typed, jsonHasBox: json.includes('"box"'),
    findOpen, escapeClosedFindOnly: stillPlay === "#play", escapeThenBack: await page.evaluate(() => location.hash), errors,
  });
  await browser.close();
})();

// Playground: type with tabs, then undo and redo (Cmd+Z / Cmd+Shift+Z as the browser's own commands).
const puppeteer = require("puppeteer");
const WAIT_MS = 400;
(async () => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://localhost:47311/#play", { waitUntil: "networkidle0" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle0" });
  const text = () => page.$eval("textarea", (t) => t.value);
  await page.click("textarea");
  await page.keyboard.down("Meta"); await page.keyboard.press("ArrowDown"); await page.keyboard.up("Meta");
  const start = await text();
  await page.keyboard.type("box");
  await page.keyboard.press("Tab");
  await page.keyboard.type("size 2");
  await new Promise((r) => setTimeout(r, WAIT_MS));
  const typed = await text();
  const undos = [];
  for (let i = 0; i < 40 && (await text()) !== start; i++) {
    await page.keyboard.press("KeyZ", { commands: ["undo"] });
    undos.push(await text());
  }
  for (let i = 0; i < 40 && (await text()) !== typed; i++) await page.keyboard.press("KeyZ", { commands: ["redo"] });
  await new Promise((r) => setTimeout(r, WAIT_MS));
  console.log({ typed: JSON.stringify(typed), undos: undos.map((u) => JSON.stringify(u.slice(start.length))), backToStart: undos.at(-1) === start, redoneToTyped: (await text()) === typed, svelteSawRedo: await page.$eval(".pane pre", (p) => p.textContent.includes("box")), errors });
  await browser.close();
})();

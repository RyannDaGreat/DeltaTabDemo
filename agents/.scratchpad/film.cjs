// Films one transition with the CDP screencast (every painted frame). Usage: node film.cjs N [back] [seconds]
const puppeteer = require("puppeteer");
const path = require("path");
const fs = require("fs");
const URL = process.env.DECK_URL || "http://localhost:47311/";
const [n, dir = "fwd", seconds = "3"] = process.argv.slice(2);
const out = path.join(__dirname, "film", `${n}_${dir}`);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto(URL + "#/" + n, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 2500));
  const cdp = await page.target().createCDPSession();
  const frames = [];
  let t0 = 0;
  let recording = true; // frames still in flight after stopScreencast must not be acked: the target may be gone
  cdp.on("Page.screencastFrame", async (f) => {
    if (!recording) return;
    frames.push({ t: Date.now() - t0, data: f.data });
    await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId });
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 70, everyNthFrame: 1 });
  await new Promise((r) => setTimeout(r, 300));
  t0 = Date.now();
  frames.length = 0;
  await page.keyboard.press(dir === "back" ? "ArrowLeft" : "ArrowRight");
  await new Promise((r) => setTimeout(r, +seconds * 1000));
  recording = false;
  await cdp.send("Page.stopScreencast");
  frames.forEach((f, i) => fs.writeFileSync(path.join(out, `f${String(i).padStart(3, "0")}_${String(f.t).padStart(4, "0")}ms.jpg`), Buffer.from(f.data, "base64")));
  console.log(frames.length, "frames ->", out);
  await browser.close();
})();

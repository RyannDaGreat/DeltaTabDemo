// Prints the MORPHDBG console lines while going from slide N to N+1.
const puppeteer = require("puppeteer");
(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  page.on("console", (m) => m.text().startsWith("MORPHDBG") && console.log(m.text()));
  await page.goto(`http://localhost:47311/#/${process.argv[2]}`, { waitUntil: "networkidle0" });
  await page.reload({ waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 2500));
  await page.keyboard.press("ArrowRight");
  await new Promise((r) => setTimeout(r, 2500));
  await browser.close();
})();

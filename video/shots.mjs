// Screenshots of the running site, for review: one per section, at a desktop and a phone width.
//   node shots.mjs [--url http://localhost:5199] [--out shots] [--reduced] [--phone]
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright-core";

const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const url = option("--url", "http://localhost:5199");
const out = resolve(option("--out", "shots"));
const reduced = args.includes("--reduced");
const phone = args.includes("--phone");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  deviceScaleFactor: phone ? 2 : 1,
  reducedMotion: reduced ? "reduce" : "no-preference",
});
const page = await context.newPage();
const problems = [];
page.on("console", (message) => {
  if (message.type() === "error" || message.type() === "warning")
    problems.push(`${message.type()}: ${message.text()}`);
});
page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
await page.goto(url, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);

const tag = `${phone ? "phone" : "desktop"}${reduced ? "-reduced" : ""}`;
const sections = await page.$$eval("main > section, footer", (nodes) =>
  nodes.map((node) => node.id || node.tagName.toLowerCase()),
);
let index = 0;
for (const name of sections) {
  const handle =
    name === "footer"
      ? page.locator("footer")
      : name === "section"
        ? page.locator("main > section").first()
        : page.locator(`#${name}`);
  await handle.scrollIntoViewIfNeeded();
  await page.waitForTimeout(reduced ? 150 : 600);
  await handle.screenshot({ path: `${out}/${tag}-${String(index).padStart(2, "0")}-${name}.png` });
  index += 1;
}
const overflow = await page.evaluate(
  () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
);
writeFileSync(
  `${out}/${tag}-problems.txt`,
  problems.join("\n") + `\nhorizontal overflow: ${overflow}px\n`,
);
console.log(
  `${tag}: ${index} sections, ${problems.length} console problems, horizontal overflow ${overflow}px`,
);
await browser.close();

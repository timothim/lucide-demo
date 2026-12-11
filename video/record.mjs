// Records the demo video from the site's film route, frame by frame, so one command re-records it after a change.
//
//   cd video && npm install && node record.mjs            # builds the site, serves it, writes lucide-demo.mp4 + .srt
//   node record.mjs --ffmpeg /opt/homebrew/bin/ffmpeg      # when ffmpeg is not on the PATH
//   node record.mjs --url http://localhost:5199            # record from a server that is already running
//   node record.mjs --stills 3,8,25                        # write PNG frames at those seconds instead of a video
//
// The film route draws the frame for a given time and nothing on it moves by itself, so the same code and data
// give the same frames. Subtitles are part of each frame; the same cues are written to the .srt file.
// Also writes page-text.txt, the text of the whole page, which the number check compares the subtitles with.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, "..");
const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const out = resolve(option("--out", here));
const name = option("--name", "lucide-demo");
const ffmpeg = option("--ffmpeg", "ffmpeg");
const port = Number(option("--port", "5197"));
const stills = args.includes("--stills") ? option("--stills", "").split(",").map(Number) : null;
let url = option("--url", "");
mkdirSync(out, { recursive: true });

function run(command, commandArgs, options = {}) {
  return new Promise((done, fail) => {
    const child = spawn(command, commandArgs, { stdio: "inherit", ...options });
    child.on("error", fail);
    child.on("exit", (code) =>
      code === 0 ? done() : fail(new Error(`${command} exited with ${code}`)),
    );
  });
}

async function waitFor(address, seconds = 60) {
  for (let attempt = 0; attempt < seconds * 4; attempt += 1) {
    try {
      const response = await fetch(address);
      if (response.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((done) => setTimeout(done, 250));
  }
  throw new Error(`no answer from ${address}`);
}

// The production build targets a Cloudflare Worker, which `vite preview` cannot serve in this project, so the
// frames come from the dev server of the same source. The build still runs first: a film is not recorded from
// code that does not build.
let server = null;
if (!url) {
  await run("npm", ["run", "build"], { cwd: site });
  server = spawn("npx", ["vite", "dev", "--port", String(port), "--strictPort"], {
    cwd: site,
    stdio: "ignore",
  });
  url = `http://localhost:${port}`;
  try {
    await waitFor(url);
  } catch (error) {
    server.kill();
    throw error;
  }
}

const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  // The page's text, with every replay and every example opened, for the number check.
  const reader = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const page = await reader.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  let text = await page.evaluate(() => document.body.innerText);
  for (const tab of await page.getByRole("tab").all()) {
    await tab.click();
    text += "\n" + (await page.evaluate(() => document.body.innerText));
  }
  writeFileSync(resolve(out, "page-text.txt"), text);
  await reader.close();

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });
  const film = await context.newPage();
  const problems = [];
  film.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  film.on("pageerror", (error) => problems.push(error.message));
  await film.goto(`${url}/film`, { waitUntil: "networkidle" });
  await film.waitForFunction(() => window.__film !== undefined);
  await film.evaluate(() => document.fonts.ready);
  const { duration, fps, srt } = await film.evaluate(() => ({
    duration: window.__film.duration,
    fps: window.__film.fps,
    srt: window.__film.srt,
  }));
  writeFileSync(resolve(out, `${name}.srt`), srt);
  const clip = { x: 0, y: 0, width: 1920, height: 1080 };
  const frame = async (seconds, type) => {
    await film.evaluate((value) => window.__film.seek(value), seconds);
    return film.screenshot(
      type === "png" ? { type: "png", clip } : { type: "jpeg", quality: 95, clip },
    );
  };

  if (stills) {
    mkdirSync(resolve(out, "stills"), { recursive: true });
    for (const seconds of stills) {
      writeFileSync(
        resolve(out, "stills", `${name}-${String(seconds).padStart(5, "0")}.png`),
        await frame(seconds, "png"),
      );
    }
    console.log(`wrote ${stills.length} stills to ${resolve(out, "stills")}`);
  } else {
    const target = resolve(out, `${name}.mp4`);
    const encoder = spawn(
      ffmpeg,
      [
        "-y",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-framerate",
        String(fps),
        "-c:v",
        "mjpeg",
        "-i",
        "-",
        "-vf",
        "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p",
        "-c:v",
        "libx264",
        "-preset",
        "slow",
        "-crf",
        "17",
        "-r",
        String(fps),
        "-color_range",
        "tv",
        "-colorspace",
        "bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        "-movflags",
        "+faststart",
        "-an",
        target,
      ],
      { stdio: ["pipe", "inherit", "inherit"] },
    );
    const finished = new Promise((done, fail) => {
      encoder.on("error", fail);
      encoder.on("exit", (code) =>
        code === 0 ? done() : fail(new Error(`ffmpeg exited with ${code}`)),
      );
    });
    const frames = Math.round(duration * fps);
    for (let index = 0; index < frames; index += 1) {
      const picture = await frame(index / fps, "jpeg");
      if (!encoder.stdin.write(picture))
        await new Promise((done) => encoder.stdin.once("drain", done));
      if (index % (fps * 10) === 0) console.log(`frame ${index} of ${frames}`);
    }
    encoder.stdin.end();
    await finished;
    console.log(`wrote ${target}: ${frames} frames, ${duration} s at ${fps} fps`);
  }
  if (problems.length) {
    console.error(`console errors on the film route:\n${problems.join("\n")}`);
    process.exitCode = 1;
  }
} finally {
  await browser.close();
  if (server) server.kill();
}

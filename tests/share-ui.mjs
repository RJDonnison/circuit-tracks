import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { demoProject } from "../site/library.js";
import { decodeSong, encodeSong } from "../site/projects.js";

const url = process.argv[2];
assert(url, "Usage: node tests/share-ui.mjs http://127.0.0.1:8000/");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
});
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const editor = await context.newPage();
  const errors = [];
  editor.on("pageerror", (error) => errors.push(error.message));
  const song = {
    ...demoProject(0, 0),
    tripletRates: true,
    sceneChain: [0, 1, 2, 3],
  };
  await editor.goto(`${url}#song=v1.${await encodeSong(song)}`);
  await editor.getByRole("button", { name: "Open song", exact: true }).tap();
  await editor.waitForURL(url);
  await editor.waitForFunction(() =>
    Boolean(navigator.serviceWorker.controller),
  );

  await editor.getByRole("button", { name: "Share", exact: true }).tap();
  const link = editor.getByRole("textbox", { name: "Song link" });
  await link.waitFor();
  const listenUrl = await link.inputValue();
  assert.match(listenUrl, /\?listen#listen=v1\./);
  await editor.getByRole("button", { name: "Copy link" }).tap();
  await editor.getByText("Link copied.").waitFor();
  assert.equal(
    await editor.evaluate(() => navigator.clipboard.readText()),
    listenUrl,
  );
  await editor.getByRole("radio", { name: /Editable copy/ }).tap();
  const editUrl = await link.inputValue();
  assert.equal(editUrl, listenUrl.replace("?listen#listen=", "#song="));

  const listener = await context.newPage();
  listener.on("pageerror", (error) => errors.push(error.message));
  const requests = [];
  listener.on("request", (request) =>
    requests.push(new URL(request.url()).pathname),
  );
  await context.setOffline(true);
  await listener.goto(listenUrl);
  const audio = listener.locator("audio");
  const position = listener.getByRole("slider", { name: "Song position" });
  const play = listener.getByRole("button", { name: "Play", exact: true });
  const loop = listener.getByRole("button", { name: "Loop", exact: true });
  const stop = listener.getByRole("button", { name: "Stop", exact: true });
  await listener.locator("#listen-play:enabled").waitFor();
  assert.equal(await listener.locator(".workspace").isVisible(), false);
  assert(!requests.includes("/groove.js"));
  assert.equal(await listener.getByText("113 BPM · Scene chain").count(), 1);
  assert(await audio.evaluate((element) => element.paused));
  assert(
    await audio.evaluate(async (element) => {
      const wav = await fetch(element.src).then((response) =>
        response.arrayBuffer(),
      );
      return new Int16Array(wav, 44, 44100).some(
        (sample) => Math.abs(sample) > 100,
      );
    }),
  );

  await position.press("End");
  await position.press("ArrowLeft");
  assert(await audio.evaluate((element) => element.currentTime > 1));
  await position.press("Home");
  await play.tap();
  await listener.waitForFunction(
    () => document.querySelector("audio").currentTime > 0.1,
  );
  await listener.getByRole("button", { name: "Pause", exact: true }).tap();
  assert(await audio.evaluate((element) => element.paused));
  await stop.tap();
  assert.equal(await audio.evaluate((element) => element.currentTime), 0);
  const scrubber = await position.boundingBox();
  await position.tap({
    position: { x: scrubber.width / 2, y: scrubber.height / 2 },
  });
  assert(await audio.evaluate((element) => element.currentTime > 1));

  assert.equal(await loop.getAttribute("aria-pressed"), "false");
  await loop.press("Space");
  assert.equal(await loop.getAttribute("aria-pressed"), "true");
  await audio.evaluate(
    (element) => (element.currentTime = element.duration - 0.2),
  );
  await play.tap();
  await listener.waitForFunction(() => {
    const audio = document.querySelector("audio");
    return !audio.paused && audio.currentTime > 0 && audio.currentTime < 1;
  });
  await stop.tap();
  assert(
    await audio.evaluate(
      (element) => element.paused && element.currentTime === 0,
    ),
  );
  assert.equal(await loop.getAttribute("aria-pressed"), "true");
  await loop.tap();
  assert.equal(await loop.getAttribute("aria-pressed"), "false");
  await audio.evaluate(
    (element) => (element.currentTime = element.duration - 0.2),
  );
  await play.tap();
  await listener.waitForFunction(() => {
    const audio = document.querySelector("audio");
    return audio.paused && audio.currentTime === 0;
  });

  const patternCode = await encodeSong({ ...song, sceneChain: [] });
  await listener.goto(`${url}?listen#listen=v1.${patternCode}`);
  await listener.getByText("113 BPM · Current patterns").waitFor();
  await listener.locator("#listen-play:enabled").waitFor();
  assert(await audio.evaluate((element) => element.duration < 6));

  await listener.goto(`${url}?listen#listen=v1.invalid`);
  await listener
    .getByText("This song link is invalid.", { exact: false })
    .waitFor();
  assert(await play.isDisabled());
  assert(await loop.isDisabled());
  await listener.goto(editUrl);
  await listener.getByRole("heading", { name: "Open shared song?" }).waitFor();
  await listener.getByRole("button", { name: "Open song", exact: true }).tap();
  await listener.waitForURL(url);
  await listener.keyboard.press("p");
  await listener.getByText("Playing. Press Play again to stop.").waitFor();
  await listener.keyboard.press("t");
  await listener.getByRole("button", { name: "Chain patterns" }).tap();
  await listener.getByRole("button", { name: /Synth 1 pattern 1$/ }).tap();
  await listener.getByRole("button", { name: /Synth 1 pattern 3$/ }).tap();
  await listener.getByRole("button", { name: "Share", exact: true }).tap();
  const updatedLink = listener.getByRole("textbox", { name: "Song link" });
  await updatedLink.waitFor();
  const patternUrl = await updatedLink.inputValue();
  await listener.getByRole("radio", { name: /Editable copy/ }).tap();
  const patternEditUrl = await updatedLink.inputValue();
  await listener.goto(patternUrl);
  await listener.locator("#listen-play:enabled").waitFor();
  assert.equal(
    await listener.locator("#listen-details").textContent(),
    "113 BPM · Current patterns",
  );
  const expectedDuration = (3 * 16 * 15) / song.bpm;
  const duration = await audio.evaluate((element) => element.duration);
  assert(Math.abs(duration - expectedDuration) < 0.01);
  const shared = await decodeSong(
    new URL(patternEditUrl).hash.slice("#song=v1.".length),
  );
  assert.deepEqual(shared.sceneChain, []);
  assert.deepEqual(shared.parts[0].chain, [0, 1, 2]);
  assert.deepEqual(shared.scenes, song.scenes);
  await listener.goto(patternEditUrl);
  await listener.getByRole("button", { name: "Open song", exact: true }).tap();
  await listener.waitForURL(url);
  await listener.keyboard.press("t");
  assert.equal(
    await listener
      .getByRole("button", { name: /Synth 1 pattern 3$/ })
      .getAttribute("aria-pressed"),
    "true",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

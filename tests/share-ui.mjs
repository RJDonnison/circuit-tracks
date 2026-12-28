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
  await listener.addInitScript(() => {
    const createBufferSource = AudioContext.prototype.createBufferSource;
    window.playbackSources = [];
    AudioContext.prototype.createBufferSource = function () {
      const source = createBufferSource.call(this);
      window.playbackSources.push(source);
      return source;
    };
  });
  const requests = [];
  listener.on("request", (request) =>
    requests.push(new URL(request.url()).pathname),
  );
  await context.setOffline(true);
  await listener.goto(listenUrl);
  const position = listener.getByRole("slider", { name: "Song position" });
  const play = listener.getByRole("button", { name: "Play", exact: true });
  const loop = listener.getByRole("button", { name: "Loop", exact: true });
  const stop = listener.getByRole("button", { name: "Stop", exact: true });
  const readPosition = async () => Number(await position.inputValue());
  await listener.locator("#listen-play:enabled").waitFor();
  assert.equal(await listener.locator(".workspace").isVisible(), false);
  assert(!requests.includes("/groove.js"));
  assert.equal(await listener.getByText("113 BPM · Scene chain").count(), 1);
  assert(await play.isEnabled());

  await position.press("End");
  await position.press("ArrowLeft");
  assert((await readPosition()) > 1);
  await position.press("Home");
  await play.tap();
  await listener.waitForFunction(
    () => document.querySelector("#listen-position").valueAsNumber > 0.1,
  );
  assert(
    await listener.evaluate(() =>
      window.playbackSources
        .at(-1)
        .buffer.getChannelData(0)
        .subarray(0, 22050)
        .some((sample) => Math.abs(sample) > 0.003),
    ),
  );
  await listener.getByRole("button", { name: "Pause", exact: true }).tap();
  assert(await play.isEnabled());
  await stop.tap();
  assert.equal(await readPosition(), 0);
  const scrubber = await position.boundingBox();
  await position.tap({
    position: { x: scrubber.width / 2, y: scrubber.height / 2 },
  });
  assert((await readPosition()) > 1);

  assert.equal(await loop.getAttribute("aria-pressed"), "false");
  await loop.press("Space");
  assert.equal(await loop.getAttribute("aria-pressed"), "true");
  await position.evaluate((element) => {
    element.value = Number(element.max) - 0.4;
    element.dispatchEvent(new Event("input"));
  });
  const sourceCount = await listener.evaluate(
    () => window.playbackSources.length,
  );
  await play.tap();
  await listener.waitForFunction(() => {
    const time = document.querySelector("#listen-position").valueAsNumber;
    return time > 0 && time < 1;
  });
  assert.deepEqual(
    await listener.evaluate(() => [
      window.playbackSources.length,
      window.playbackSources.at(-1).loop,
    ]),
    [sourceCount + 1, true],
  );
  assert(
    await listener
      .getByRole("button", { name: "Pause", exact: true })
      .isEnabled(),
  );
  await loop.tap();
  assert.equal(await loop.getAttribute("aria-pressed"), "false");
  assert.equal(
    await listener.evaluate(() => window.playbackSources.at(-1).loop),
    false,
  );
  await position.evaluate((element) => {
    element.value = Number(element.max) - 0.2;
    element.dispatchEvent(new Event("input"));
  });
  await play.waitFor();
  assert.equal(await readPosition(), 0);

  const patternCode = await encodeSong({ ...song, sceneChain: [] });
  await listener.goto(`${url}?listen#listen=v1.${patternCode}`);
  await listener.getByText("113 BPM · Current patterns").waitFor();
  await listener.locator("#listen-play:enabled").waitFor();
  assert(Number(await position.getAttribute("max")) < 6);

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
  const duration = Number(await position.getAttribute("max"));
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

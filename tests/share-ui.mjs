import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { demoProject } from "../site/library.js";
import { encodeSong } from "../site/projects.js";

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
  await listener.locator("#listen-play:enabled").waitFor();
  assert.equal(await listener.locator(".workspace").isVisible(), false);
  assert(!requests.includes("/groove.js"));
  assert.equal(await listener.getByText("113 BPM · Scene chain").count(), 1);
  assert(
    await audio.evaluate((element) => element.paused && element.duration > 10),
  );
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
  await listener.getByRole("button", { name: "Stop", exact: true }).tap();
  assert.equal(await audio.evaluate((element) => element.currentTime), 0);
  const scrubber = await position.boundingBox();
  await position.tap({
    position: { x: scrubber.width / 2, y: scrubber.height / 2 },
  });
  assert(await audio.evaluate((element) => element.currentTime > 1));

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
  await listener.goto(editUrl);
  await listener.getByRole("heading", { name: "Open shared song?" }).waitFor();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

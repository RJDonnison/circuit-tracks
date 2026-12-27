import assert from "node:assert/strict";
import { control, lessonBrowser } from "../tools/lesson-browser.mjs";

const project = (page) =>
  page.evaluate(async () => {
    const { learnBoard } = await import("/groove.js");
    const { readProject } = await import("/projects.js");
    return {
      current: learnBoard.state(),
      recovery: await readProject("recovery"),
    };
  });
const openBeat = async (page) => {
  await page.getByRole("button", { name: "Learn", exact: true }).click();
  await page.getByRole("button", { name: /^Your first beat/ }).click();
};
const practice = (page) =>
  page.getByRole("button", { name: /Practise it|Continue practice/ });

await lessonBrowser(async (browser, url) => {
  const context = await browser.newContext({
    serviceWorkers: "allow",
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(url);
    await page.evaluate(() =>
      navigator.serviceWorker.ready.then(() => undefined),
    );
    await page.waitForFunction(() =>
      Boolean(navigator.serviceWorker.controller),
    );
    await control(page, "play").click();
    const original = await project(page);
    await openBeat(page);
    await practice(page).click();
    await page.getByRole("status").filter({ hasText: "On Drum 1" }).waitFor();
    const beforeEdits = (await project(page)).recovery;
    assert(beforeEdits);
    await page.getByRole("button", { name: "Show me" }).press("Enter");
    assert.equal(
      await page.locator(":focus").getAttribute("data-control"),
      "drum-1",
    );
    await control(page, "step:1").press("Enter");
    for (const step of [5, 9, 13]) await control(page, `step:${step}`).tap();
    await page.getByText("Step 2 of 3").waitFor();
    await control(page, "play").tap();
    await page.getByText("Step 3 of 3").waitFor();

    const other = await context.newPage();
    await other.goto(url);
    await other.waitForFunction(() => !document.querySelector("main").inert);
    assert.deepEqual((await project(other)).current, original.current);
    await other.close();
    assert.deepEqual((await project(page)).recovery, beforeEdits);
    await page.reload();
    await page.waitForFunction(() => !document.querySelector("main").inert);
    assert.deepEqual((await project(page)).current, original.current);
    await openBeat(page);
    await practice(page).click();
    await page.getByText("Step 3 of 3").waitFor();
    await control(page, "play").tap();
    await control(page, "step:16").tap();
    await page
      .getByText("Lesson complete. Your practice project is saved.")
      .waitFor();
    await page
      .getByRole("button", { name: "All lessons", exact: true })
      .click();
    await page.getByRole("heading", { name: "Learn", exact: true }).waitFor();
    assert.deepEqual((await project(page)).current, original.current);

    await page.getByRole("button", { name: /^Your first beat/ }).click();
    await page
      .getByRole("button", { name: "Download video", exact: true })
      .click();
    await page.getByRole("button", { name: "Video saved offline" }).waitFor();
    await context.setOffline(true);
    await page.reload();
    await openBeat(page);
    const video = page.locator("video");
    await page.waitForFunction(
      () => document.querySelector("video")?.readyState >= 2,
    );
    await video.evaluate((node) => {
      node.currentTime = 12;
    });
    await page.waitForFunction(() => {
      const node = document.querySelector("video");
      return node?.currentTime >= 12 && !node.seeking && node.readyState >= 2;
    });
    const response = await page.evaluate(async () => {
      const video = document.querySelector("video");
      const response = await fetch(video.src, {
        headers: { Range: "bytes=10-19" },
      });
      return [
        response.status,
        response.headers.get("Content-Range"),
        (await response.arrayBuffer()).byteLength,
      ];
    });
    assert.equal(response[0], 206);
    assert.match(response[1], /^bytes 10-19\/\d+$/);
    assert.equal(response[2], 10);
    assert.deepEqual(errors, []);
    console.log(
      "Practice isolated across playback, reload, and two tabs; keyboard and touch work; downloaded video seeks offline.",
    );
  } finally {
    await context.close();
  }
});

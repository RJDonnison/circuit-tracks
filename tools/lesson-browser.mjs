import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const mime = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  vtt: "text/vtt",
  mp4: "video/mp4",
  jpg: "image/jpeg",
  svg: "image/svg+xml",
};
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function lessonBrowser(run) {
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://localhost");
      const path = url.pathname === "/" ? "/index.html" : url.pathname;
      const body = await readFile(new URL(`../site${path}`, import.meta.url));
      const type = mime[path.split(".").at(-1)] ?? "application/octet-stream";
      const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? "");
      if (range) {
        const start = Number(range[1]);
        const end = Math.min(
          range[2] ? Number(range[2]) : body.length - 1,
          body.length - 1,
        );
        response.writeHead(206, {
          "Content-Type": type,
          "Content-Range": `bytes ${start}-${end}/${body.length}`,
          "Accept-Ranges": "bytes",
        });
        response.end(body.subarray(start, end + 1));
      } else {
        response.writeHead(200, {
          "Content-Type": type,
          "Content-Length": body.length,
        });
        response.end(body);
      }
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
      args: ["--autoplay-policy=no-user-gesture-required"],
    });
    await run(browser, `http://127.0.0.1:${server.address().port}/`);
  } finally {
    await browser?.close();
    server.close();
  }
}

export const control = (page, id) =>
  page.locator(`[data-control="${id}"]:visible:enabled`);

export async function startLesson(page, id) {
  assert(
    await page.evaluate(async (id) => {
      const { learnBoard } = await import("/groove.js");
      const { lessons } = await import("/learn/lessons/index.js");
      const { startProject } = await import("/learn/engine.js");
      const lesson = lessons.find((lesson) => lesson.id === id);
      return learnBoard.start(id, startProject(learnBoard, lesson), {
        track: lesson.track,
        reset: true,
      });
    }, id),
    `Could not open ${id}`,
  );
}

export async function checkStep(page, id, index) {
  const passed = await page.evaluate(
    async ({ id, index }) => {
      const { learnBoard } = await import("/groove.js");
      const { lessons } = await import("/learn/lessons/index.js");
      return Boolean(
        lessons
          .find((lesson) => lesson.id === id)
          .steps[index].check(learnBoard.state()),
      );
    },
    { id, index },
  );
  assert(passed, `${id}, step ${index + 1} did not pass after its demo`);
}

export async function act(page, action, effects = false) {
  if (action.wait) {
    await sleep(action.wait);
  } else if (action.export) {
    const download = page.waitForEvent("download", { timeout: 60_000 });
    await page.evaluate(async () =>
      (await import("/groove.js")).learnBoard.exportChain(),
    );
    assert.equal(await (await download).failure(), null);
  } else {
    const target = control(
      page,
      typeof action === "string" ? action : `dial:${action.dial}`,
    );
    if (effects) await target.evaluate((node) => window.lessonVideo.tap(node));
    if (typeof action === "string") {
      await target.click({ timeout: 3000 });
    } else {
      await target.fill(String(action.value));
    }
  }
}

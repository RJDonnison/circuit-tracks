import assert from "node:assert/strict";
import { lessons } from "../site/learn/lessons/index.js";
import { stereoPcm, stereoWav } from "../site/projects.js";
import {
  act,
  checkStep,
  lessonBrowser,
  startLesson,
} from "../tools/lesson-browser.mjs";

const selection = process.argv[2];

for (const bits of [16, 24]) {
  const chunk = stereoPcm([0, 1], [-1, 0], 2, bits);
  const buffer = await stereoWav([chunk, chunk], 4, 48_000, bits).arrayBuffer();
  const file = new DataView(buffer);
  assert.equal(file.getUint32(24, true), 48_000);
  assert.equal(file.getUint32(40, true), chunk.length * 2);
  assert.equal(file.getUint16(34, true), bits);
  assert.deepEqual(new Uint8Array(buffer, 44, chunk.length), chunk);
}

await lessonBrowser(async (browser, url) => {
  const context = await browser.newContext({
    serviceWorkers: "block",
    viewport: { width: 900, height: 780 },
  });
  try {
    const selected = lessons.filter(
      (lesson) => !selection || selection === lesson.id,
    );
    assert(selected.length, `No lesson called ${selection}`);
    for (const lesson of selected) {
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(url);
      await startLesson(page, lesson.id);
      for (const [index, step] of lesson.steps.entries()) {
        for (const action of step.demo) await act(page, action);
        await checkStep(page, lesson.id, index);
      }
      assert.deepEqual(errors, []);
      await page.close();
      console.log(`${lesson.id}: ${lesson.steps.length} steps passed`);
    }
  } finally {
    await context.close();
  }
});

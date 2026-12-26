import assert from "node:assert/strict";
import {
  newPattern,
  newSession,
  noteAt,
  patternOrder,
  playbackStep,
  sceneDuration,
  stepDuration,
  Transport,
} from "../site/sequencer.js";

assert.equal(noteAt(0, -1, [0, 2, 4, 7, 9]), 48);
assert.equal(noteAt(5, -1, [0, 2, 4, 7, 9], 9), 69);
assert.equal(stepDuration(120, 4, 50, 0), 0.125);
assert.equal(stepDuration(120, 4, 70, 0), 0.175);
assert.equal(stepDuration(120, 4, 70, 1), 0.075);
assert.equal(stepDuration(120, 4, 70, 0) + stepDuration(120, 4, 70, 1), 0.25);

const pattern = { ...newPattern(), start: 13, end: 16 };
assert.deepEqual(patternOrder(pattern), [13, 14, 15, 16]);
assert.deepEqual(patternOrder({ ...pattern, direction: 1 }), [16, 15, 14, 13]);
assert.deepEqual(
  patternOrder({ ...pattern, direction: 2 }),
  [13, 14, 15, 16, 15, 14],
);
assert.deepEqual(
  patternOrder({ ...pattern, direction: 3 }, () => 0.6),
  [15, 15, 15, 15],
);
pattern.steps[13].notes = [48, 51];
pattern.steps[13].tie = true;
pattern.steps[14].tie = true;
assert.equal(playbackStep(pattern, patternOrder(pattern), 0).tieLength, 2);
pattern.steps[14].notes = [55];
assert.equal(playbackStep(pattern, patternOrder(pattern), 0).tieLength, 0);

const parts = newSession();
assert.notEqual(parts[0].patterns[0].steps[0], parts[0].patterns[1].steps[0]);
parts[0].patterns[0].end = 0;
parts[0].patterns[0].rate = 0;
const context = { currentTime: 0 };
const transport = new Transport(
  { context, silenceTransport() {} },
  parts,
  () => {},
);
transport.start();
try {
  context.currentTime = 0.12;
  assert.equal(transport.cursor(0).slot, 0);
  parts[0].queued = [3, 4];
  transport.schedule();
  assert.equal(parts[0].chain[0], 0);
  context.currentTime = 0.51;
  transport.schedule();
  context.currentTime = 0.55;
  assert.equal(transport.cursor(0).slot, 3);
  assert.deepEqual(parts[0].chain, [3, 4]);
  assert.equal(parts[0].queued, null);
} finally {
  transport.stop();
}

const sceneParts = newSession();
sceneParts.forEach((part) => {
  part.patterns[0].end = 2;
  part.patterns[0].rate = 4;
});
sceneParts[1].patterns[0].direction = 2;
const sceneClock = { currentTime: 0 };
const transitions = [];
const sceneTransport = new Transport(
  { context: sceneClock, silenceTransport() {} },
  sceneParts,
  () => {},
);
sceneTransport.bpm = 120;
sceneTransport.swing = 70;
sceneTransport.afterCycle = (time) => transitions.push(time);
const length = sceneDuration(
  sceneParts,
  sceneParts.map((part) => part.chain),
  120,
  70,
);
assert.equal(length, 0.5);
sceneTransport.start();
try {
  for (let tick = 1; tick <= 52; tick++) {
    sceneClock.currentTime = tick / 100;
    sceneTransport.schedule();
  }
  assert.equal(transitions.length, 1);
  assert.ok(Math.abs(transitions[0] - (0.035 + length)) < 0.000001);
} finally {
  sceneTransport.stop();
}

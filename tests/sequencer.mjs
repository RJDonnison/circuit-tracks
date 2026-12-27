import assert from "node:assert/strict";
import {
  drumTicks,
  mutate,
  newPattern,
  padNote,
  pressGate,
  recordedGate,
  newSession,
  noteAt,
  patternOrder,
  patternLength,
  resizePattern,
  playbackStep,
  sceneDuration,
  stepDuration,
  Transport,
  upgradeRates,
  rates,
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
assert.equal(patternLength(pattern), 32);
resizePattern(pattern, 16);
assert.equal(pattern.end, 15);
resizePattern(pattern, 32);
assert.equal(pattern.end, 31);
assert.deepEqual(pattern.steps[14].notes, [55]);

const resumeParts = newSession();
const resumeClock = { currentTime: 0 };
const resumed = new Transport(
  { context: resumeClock, silenceTransport() {} },
  resumeParts,
  () => {},
);
resumed.bpm = 120;
resumed.start();
try {
  resumeClock.currentTime = 0.14;
  resumed.schedule();
  resumeClock.currentTime = 0.17;
  assert.equal(resumed.cursor(0).index, 1);
  resumed.stop();
  resumed.start(true);
  resumeClock.currentTime = 0.21;
  assert.equal(resumed.cursor(0).index, 1);
  resumed.stop();
  resumed.start();
  resumeClock.currentTime = 0.25;
  assert.equal(resumed.cursor(0).index, 0);
  resumeClock.currentTime = 0.36;
  resumed.schedule();
  resumeClock.currentTime = 0.39;
  assert.equal(resumed.cursor(0).index, 1);
  resumed.stop();
  resumeParts[0].chain = [4];
  resumed.start(true, true);
  resumeClock.currentTime = 0.43;
  assert.equal(resumed.cursor(0).slot, 4);
  assert.equal(resumed.cursor(0).index, 1);
} finally {
  resumed.stop();
}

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

// Upper keyboard rows are higher, and every row starts on the root.
assert.equal(padNote(0, 0, -1), 48);
assert.equal(padNote(1, 0, -1), 60);
assert.equal(padNote(0, 7, -1), padNote(1, 0, -1));
const chromatic = Array.from({ length: 12 }, (_, index) => index);
assert.equal(padNote(0, 1, 0, chromatic), 62);
assert.equal(padNote(1, 1, 0, chromatic), 61);
assert.equal(padNote(1, 0, 0, chromatic), null);
assert.equal(padNote(2, 0, 0, chromatic), 72);

assert.equal(pressGate(1, 4), 4);
assert.equal(pressGate(4, 4), 23 / 6);
assert.equal(pressGate(19 / 6, 4), 4);
assert.equal(pressGate(1 / 6, 1), 1);
assert.equal(pressGate(0.77, 16), 16);
assert.equal(recordedGate(0.01, 0.12), 1 / 6);
assert.equal(recordedGate(0.28, 0.12), 14 / 6);
assert.equal(recordedGate(3, 0.12), 16);

const recordClock = { currentTime: 0 };
const live = new Transport(
  { context: recordClock, silenceTransport() {} },
  newSession(),
  () => {},
);
live.bpm = 120;
live.start();
try {
  assert.equal(live.recordingPosition(1, true).index, 0);
  recordClock.currentTime = 0.035 + 0.032;
  assert.equal(live.recordingPosition(1, false).micro, 2);
  assert.equal(live.recordingPosition(1, true).micro, 0);
  recordClock.currentTime = 0.035 + 0.065;
  assert.equal(live.recordingPosition(1, true).index, 1);
  recordClock.currentTime = 0.035 + 0.12;
  live.schedule();
  assert.equal(live.recordingPosition(1, false).index, 1);
  assert.equal(live.recordingPosition(1, false).micro, 0);
} finally {
  live.stop();
}

const shuffled = newPattern();
shuffled.steps.forEach((step, index) => (step.velocity = index / 32));
mutate(shuffled, () => 0);
const order = shuffled.steps.map((step) => Math.round(step.velocity * 32));
assert.notDeepEqual(order.slice(0, 16), [...Array(16).keys()]);
assert.deepEqual(
  order.slice(0, 16).sort((a, b) => a - b),
  [...Array(16).keys()],
);
assert.deepEqual(order.slice(16), [...Array(32).keys()].slice(16));

assert.deepEqual(drumTicks({ micro: 0, retrigger: 2 }), [0, 3]);
assert.deepEqual(drumTicks({ micro: 3, retrigger: 1, ticks: [1, 5] }), [1, 5]);

const old = newSession();
old[0].patterns[0].rate = 7;
upgradeRates(old);
assert.equal(rates[old[0].patterns[0].rate], 1 / 4);
assert.equal(rates[7], 1 / 3);

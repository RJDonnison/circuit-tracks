import assert from "node:assert/strict";
import { makeKit } from "../site/audio.js";
import {
  makePatch,
  packNames,
  patchCount,
  patchValues,
  sampleNames,
} from "../site/sounds.js";
import { demoNames, demoProject, soundManifest } from "../site/library.js";
import { validProject } from "../site/projects.js";
import { sampleBuffer } from "../site/samples.js";
import { newSession } from "../site/sequencer.js";

const context = {
  sampleRate: 8000,
  createBuffer(_channels, length) {
    const samples = new Float32Array(length);
    return { getChannelData: () => samples };
  },
};
const first = makeKit(context).map((sample) => sample.getChannelData(0));
const second = makeKit(context).map((sample) => sample.getChannelData(0));
assert.equal(first.length, sampleNames.length);
assert.deepEqual(first, second);
assert.notDeepEqual(first[0], first[4]);
for (const sample of first) {
  assert(sample.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
  assert(sample.some((x) => Math.abs(x) > 0.05));
}
for (const [bank, name] of packNames.entries()) {
  const kit = makeKit(context, bank);
  assert.equal(kit.length, 64);
  assert(
    kit.every((buffer) =>
      buffer.getChannelData(0).some((x) => Math.abs(x) > 0.05),
    ),
  );
  if (bank) assert.notDeepEqual(kit[0].getChannelData(0), first[0]);
  for (let index = 0; index < patchCount; index++) {
    const patch = makePatch(index, bank);
    assert.equal(new Set(patch.macros).size, 8);
    assert.deepEqual(patchValues(patch, []), patch.values);
    assert.equal(patchValues(patch, [0])[patch.macros[0]], 0);
  }
  for (const demo of demoNames.keys()) {
    assert(validProject(demoProject(bank, demo)));
    assert(validProject(demoProject(bank, demo, true)));
  }
  assert.equal(
    soundManifest().filter((asset) => asset.pack === name).length,
    208,
  );
}
const parts = newSession();
parts[4].patterns[0].steps[0].sample = 7;
assert.equal(parts[4].patterns[0].steps[1].sample, null);
assert.equal(parts[4].preset, 0);

const project = demoProject(0, 0);
const emptyPlayer = { level: 0.75, loop: false };
assert(validProject({ ...project, players: [emptyPlayer, emptyPlayer] }));
assert(
  validProject({
    ...project,
    players: [emptyPlayer, { ...emptyPlayer, clip: null }],
  }),
);
assert(validProject({ ...project, root: 11 }));
assert(!validProject({ ...project, root: 12 }));
assert(!validProject({ ...project, pack: packNames.length }));
const imported = { name: "Transient.wav", pcm: "AID/fw==" };
project.samples = [imported, null, null, null];
project.parts[4].preset = sampleNames.length;
project.parts[4].patterns[0].steps[0].sample = sampleNames.length;
assert(validProject(project));
assert.deepEqual(
  Array.from(sampleBuffer(context, imported).getChannelData(0)),
  [-1, 32767 / 32768],
);
project.samples[0] = { ...imported, pcm: "AIAH" };
assert(!validProject(project));

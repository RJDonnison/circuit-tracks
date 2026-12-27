import assert from "node:assert/strict";
import { makeKit } from "../site/audio.js";
import {
  factoryMacros,
  hasFactoryPatch,
  makePatch,
  drumName,
  packNames,
  patchCount,
  patchName,
  patchValues,
  sampleNames,
  upgradeSoundMacros,
} from "../site/sounds.js";
import { demoNames, demoProject, soundManifest } from "../site/library.js";
import { decodeSong, encodeSong, validProject } from "../site/projects.js";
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
const kits = [];
for (const [bank, name] of packNames.entries()) {
  const kit = makeKit(context, bank);
  kits.push(kit.map((buffer) => buffer.getChannelData(0)));
  assert.equal(kit.length, 64);
  assert(
    kit.every((buffer) =>
      buffer.getChannelData(0).some((x) => Math.abs(x) > 0.05),
    ),
  );
  const names = new Set();
  for (let index = 0; index < patchCount; index++) {
    const patch = makePatch(index, bank);
    names.add(patch.name);
    assert.equal(patch.name, patchName(index, bank));
    assert(
      Object.values(patch.values).every(
        (value) => Number.isFinite(value) && value >= 0 && value <= 1,
      ),
    );
    assert.equal(new Set(patch.macros).size, 8);
    assert.deepEqual(patchValues(patch, []), patch.values);
    assert.equal(patchValues(patch, [0])[patch.macros[0]], 0);
  }
  assert.equal(names.size, patchCount);
  for (const demo of demoNames.keys()) {
    assert(validProject(demoProject(bank, demo)));
    assert(validProject(demoProject(bank, demo, true)));
  }
  assert.equal(
    soundManifest().filter((asset) => asset.pack === name).length,
    208,
  );
}
for (let index = 0; index < sampleNames.length; index++) {
  assert.equal(
    new Set(kits.map((kit) => kit[index].length)).size,
    packNames.length,
  );
}
for (let index = 0; index < patchCount; index++) {
  const timbres = packNames.map((_, bank) => {
    const { waveA, waveB, octave, filter, values } = makePatch(index, bank);
    return JSON.stringify([waveA, waveB, octave, filter, values]);
  });
  assert.equal(new Set(timbres).size, packNames.length);
}
const parts = newSession();
assert(hasFactoryPatch(parts[0], 0));
const legacy = structuredClone(parts[0]);
legacy.patch.macros.splice(2, 2, "attack", "release");
legacy.settings[2] = 0.3;
legacy.settings[3] = 0.4;
const legacyStep = legacy.patterns[0].steps[0];
legacyStep.macros[3] = 0.9;
const toneBefore = patchValues(legacy.patch, legacy.settings);
upgradeSoundMacros(legacy);
assert.deepEqual(
  legacy.patch.macros,
  factoryMacros.map(([key]) => key),
);
assert.deepEqual(patchValues(legacy.patch, legacy.settings), toneBefore);
assert.deepEqual(legacyStep.macros, { 2: 0.9 });

const automated = structuredClone(parts[0]);
automated.patch.macros.splice(2, 2, "attack", "release");
automated.patterns[0].steps[0].macros[2] = 0;
const automatedBefore = structuredClone(automated);
upgradeSoundMacros(automated);
assert.deepEqual(automated, automatedBefore);

const oldDrum = structuredClone(parts[4]);
oldDrum.settings[4] = 0.94;
oldDrum.patterns[0].steps[0].macros[4] = 0.25;
upgradeSoundMacros(oldDrum);
assert.equal(oldDrum.settings[4], 0.47);
assert.equal(oldDrum.patterns[0].steps[0].macros[4], 0.125);

const legacyFactory = structuredClone(parts[0]);
legacyFactory.patch.macros.splice(2, 2, "attack", "release");
legacyFactory.settings = legacyFactory.patch.macros.map(
  (key) => legacyFactory.patch.values[key],
);
upgradeSoundMacros(legacyFactory);
assert(hasFactoryPatch(legacyFactory, 2));
const stock = demoProject(3, 0).parts[0];
assert(hasFactoryPatch(stock, 3));
stock.settings[0] = 0;
assert(!hasFactoryPatch(stock, 3));
stock.settings[0] = stock.patch.values[stock.patch.macros[0]];
stock.patch.waveA = "sine";
assert(!hasFactoryPatch(stock, 3));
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
assert(validProject({ ...project, color: 13 }));
assert(!validProject({ ...project, color: 14 }));
const automatedStep = project.parts[0].patterns[0].steps[0];
automatedStep.mix = { level: 0.6, pan: -0.3, delay: 0.4, reverb: 0.1 };
assert(validProject(project));
automatedStep.mix.pan = -1.1;
assert(!validProject(project));
delete automatedStep.mix;
automatedStep.notes = [60, 64];
automatedStep.gates = { 60: 1 / 6, 64: 3.5 };
assert(validProject(project));
automatedStep.gates[65] = 2;
assert(!validProject(project));
delete automatedStep.gates;
const imported = { name: "Transient.wav", pcm: "AID/fw==" };
project.samples = [imported, null, null, null];
project.parts[4].preset = sampleNames.length;
project.parts[4].patterns[0].steps[0].sample = sampleNames.length;
assert(validProject(project));
assert.deepEqual(
  Array.from(sampleBuffer(context, imported).getChannelData(0)),
  [-1, 32767 / 32768],
);
const shareable = {
  ...project,
  players: [emptyPlayer, { ...emptyPlayer, clip: null }],
};
const songCode = await encodeSong({ ...shareable, slot: "42" });
assert.match(songCode, /^[A-Za-z0-9_-]+$/);
assert.deepEqual(await decodeSong(songCode), shareable);
await assert.rejects(decodeSong("not/gzip"));
await assert.rejects(decodeSong("A".repeat(16_001)));
await assert.rejects(
  decodeSong(await encodeSong({ ...shareable, version: 2 })),
);
await assert.rejects(
  encodeSong({
    ...shareable,
    players: [
      { ...emptyPlayer, clip: { name: "Audio", file: new Blob(["audio"]) } },
      emptyPlayer,
    ],
  }),
  /Share a backup/,
);
project.samples[0] = { ...imported, pcm: "AIAH" };
assert(!validProject(project));

// Every synth preset has its own name and its own sound.
const presetNames = new Set();
const presetSounds = new Set();
for (const bank of packNames.keys()) {
  for (let index = 0; index < patchCount; index++) {
    const { name, macros, ...sound } = makePatch(index, bank);
    assert(
      /^[A-Z][a-z]+ (Bass|Keys|Pad|Pluck|Lead|Bell|Organ|Strings)$/.test(name),
      name,
    );
    presetNames.add(name.toLowerCase());
    presetSounds.add(JSON.stringify(sound));
  }
}
assert.equal(presetNames.size, packNames.length * patchCount);
assert.equal(presetSounds.size, packNames.length * patchCount);

// The Cassette pack has hiss and wobble, and its demos are slow and swung.
const cassette = packNames.indexOf("Cassette");
for (let index = 0; index < patchCount; index++) {
  const { target, values } = makePatch(index, cassette);
  assert.equal(target, "pitch");
  assert(values.noise > 0 && values.motion > 0);
}
for (const demo of demoNames.keys()) {
  const { bpm, swing } = demoProject(cassette, demo);
  assert(bpm < 90);
  assert.equal(swing, 62);
}

// Every preset has a saveable patch, including the newer synth settings.
for (const pack of packNames.keys()) {
  const saved = demoProject(pack, 0);
  for (let index = 0; index < patchCount; index++) {
    saved.parts[0].patch = makePatch(index, pack);
    assert(validProject(saved), `${pack}/${index}`);
  }
}

// No two patches, synth or drum, share a name.
const allNames = packNames.flatMap((_, pack) => [
  ...Array.from({ length: patchCount }, (_, index) => patchName(index, pack)),
  ...sampleNames.map((_, index) => drumName(index, pack)),
]);
assert.equal(new Set(allNames).size, allNames.length);

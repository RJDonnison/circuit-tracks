import { defaultChannel, defaultEffects } from "./mix.js";
import { emptyStep, newSession } from "./sequencer.js";
import {
  makePatch,
  packNames,
  patchCount,
  patchName,
  drumName,
  sampleCount,
} from "./sounds.js";

const motifs = [
  ["Signal Path", [0, 3, 8, 11], [0, 7, 3, 10], [0, 4, 8, 12]],
  ["Glass Avenue", [0, 6, 10, 14], [0, 12, 7, 5], [0, 5, 8, 13]],
  ["Cross Current", [1, 4, 7, 12, 15], [0, 5, 8, 5, 7], [0, 3, 8, 11]],
  ["Side Street", [0, 2, 5, 9, 13], [0, 0, 3, 7, 3], [0, 6, 8, 10, 14]],
  ["Halo Steps", [0, 7, 10, 12], [0, 10, 7, 2], [0, 4, 8, 12]],
  ["Underpass", [2, 6, 8, 11, 14], [0, 3, 0, 7, 5], [0, 3, 7, 10, 12]],
  ["Low Orbit", [0, 5, 8, 13], [0, 5, 12, 8], [0, 7, 10, 14]],
  ["Static Bloom", [0, 3, 6, 8, 14], [0, 7, 10, 3, 12], [0, 5, 8, 11, 14]],
];

export const demoNames = motifs.map(([name]) => name);

export function demoProject(pack, demo, loop = false) {
  const [, phrase, intervals, kicks] = motifs[demo];
  const parts = newSession();
  const channels = Array.from({ length: 10 }, defaultChannel);
  const root = 42 + ((demo * 5 + pack * 2) % 12);
  const bpm = [113, 126, 83, 148, 96, 108, 72][pack] + demo;
  // Cassette demos are slow, swung breakbeats for lo-fi and trip hop.
  const tape = packNames[pack] === "Cassette";
  for (const [track, part] of parts.entries()) {
    part.preset =
      track < 4
        ? (track + demo * 8 + pack * 16) % patchCount
        : (demo % 4) * 4 + track - 4;
    if (track < 4) {
      part.patch = makePatch(part.preset, pack);
      part.settings = part.patch.macros.map((key) => part.patch.values[key]);
    }
    channels[track].level = [0.61, 0.32, 0.26, 0.24, 0.74, 0.51, 0.34, 0.28][
      track
    ];
    channels[track].pan = [0, -0.24, 0.19, 0.31, 0, 0, -0.16, 0.21][track];
    channels[track].reverb = loop ? 0 : track === 4 ? 0 : 0.1 + pack * 0.07;
    for (let slot = 0; slot < (loop ? 1 : 4); slot++) {
      const steps = Array.from({ length: 32 }, emptyStep);
      part.patterns[slot].steps = steps;
      const place = (position, pitches, velocity, gate = 0.75) =>
        Object.assign(steps[position % 16], { notes: pitches, velocity, gate });
      const base = root + [0, 0, 5, 3][slot];
      if (track === 0)
        phrase.forEach((step, i) =>
          place(step, [base + intervals[i]], 0.63 + (i % 3) * 0.11),
        );
      if (track === 1)
        [0, 8].forEach((step, i) => {
          const tonic = base + 12 + i * (slot % 2 ? 5 : 0);
          place(step, [tonic, tonic + 3, tonic + 7], 0.56, 1.7);
        });
      if (track === 2)
        phrase
          .slice(1, 4)
          .forEach((step, i) =>
            place(
              step + 2 + slot,
              [base + 24 + intervals[(i + slot + 1) % intervals.length]],
              0.52 + 0.1 * (i % 2),
            ),
          );
      if (track === 3)
        [6, 14].forEach((step, i) => place(step, [base + 19 + i * 3], 0.45));
      if (track === 4)
        (tape
          ? [0, demo % 2 ? 3 : 7, 10, ...(demo % 4 > 1 ? [11] : [])]
          : pack === 1
            ? [0, 4, 8, 12]
            : kicks
        ).forEach((step) =>
          place(step, [0], step % 4 ? 0.74 : 0.9),
        );
      if (track === 5)
        (pack === 2 ? [8] : [4, 12]).forEach((step) => place(step, [0], 0.75));
      if (track === 6)
        (tape ? [0, 2, 4, 6, 8, 10, 12, 14, 15] : [2, 6, 10, 14]).forEach(
          (step) =>
            place(
              step,
              [0],
              tape ? (step % 4 ? 0.38 : 0.6) : step === 14 ? 0.45 : 0.7,
            ),
        );
      if (track === 7)
        [3 + (demo % 3), 9, 15].forEach((step) => place(step, [0], 0.38));
    }
  }
  const scenes = Array(16).fill(null);
  if (!loop)
    for (let slot = 0; slot < 4; slot++) {
      scenes[slot] = {
        chains: parts.map(() => [slot]),
        mutes: parts.map(
          (_, track) =>
            (slot === 0 && track === 3) || (slot === 2 && track === 4),
        ),
      };
    }
  return {
    version: 1,
    pack,
    bpm,
    ...(tape ? { swing: 62 } : {}),
    volume: 0.7,
    filter: 0.5,
    bipolarFilter: true,
    bipolarDrumEQ: true,
    octave: -1,
    scaleName: "Minor",
    parts,
    channels,
    effects: defaultEffects(),
    scenes,
  };
}

export function soundManifest() {
  return packNames.flatMap((pack, index) => {
    const entries = (kind, names, source) =>
      names.map((title, item) => ({
        id: `groove/${pack.toLowerCase()}/${kind}/${item + 1}`,
        pack,
        title,
        kind,
        creator: "Groove project",
        source,
        version: 1,
        license: "CC0-1.0",
      }));
    return [
      ...entries(
        "one-shot",
        Array.from({ length: sampleCount }, (_, item) => drumName(item, index)),
        "audio.js:makeKit",
      ),
      ...entries(
        "patch",
        Array.from({ length: patchCount }, (_, item) => patchName(item, index)),
        "sounds.js:makePatch",
      ),
      ...entries("demo", demoNames, "library.js:demoProject"),
      ...entries(
        "loop",
        demoNames,
        "library.js:demoProject (loop arrangement)",
      ),
    ];
  });
}

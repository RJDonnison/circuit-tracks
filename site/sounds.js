export const synthMacros = [
  ["blend", "Blend"],
  ["detune", "Detune"],
  ["attack", "Attack"],
  ["release", "Release"],
  ["cutoff", "Cutoff"],
  ["resonance", "Resonance"],
  ["motion", "Motion"],
  ["drive", "Drive"],
  ["noise", "Noise"],
  ["glide", "Glide"],
  ["decay", "Decay"],
  ["sustain", "Sustain"],
  ["contour", "Filter contour"],
];

export const drumMacros = [
  "Pitch",
  "Start",
  "Decay",
  "Attack",
  "Cutoff",
  "Resonance",
  "Punch",
  "Drive",
];

export const waves = [
  "sine",
  "triangle",
  "sawtooth",
  "square",
  "glass",
  "reed",
  "hollow",
  "chime",
];
export const filters = ["lowpass", "bandpass", "highpass"];
export const voiceModes = ["poly", "mono", "legato"];
export const modulation = ["pitch", "filter", "amp"];

const base = Object.fromEntries(synthMacros.map(([key]) => [key, 0]));
Object.assign(base, {
  cutoff: 0.85,
  resonance: 0.07,
  release: 0.28,
  decay: 0.3,
  sustain: 0.75,
});

export const packNames = [
  "Foundation",
  "Warehouse",
  "Drift",
  "Voltage",
  "Ember",
  "Tidal",
];
export const patchCount = 128;
export const sampleCount = 64;

const presets = [
  {
    name: "Coil Bass",
    waveA: "triangle",
    waveB: "sawtooth",
    octave: -1,
    mode: "mono",
    values: { blend: 0.35, cutoff: 0.64, drive: 0.2, glide: 0.06 },
  },
  {
    name: "Opal Keys",
    waveA: "sine",
    waveB: "glass",
    octave: 1,
    values: { blend: 0.28, motion: 0.17, release: 0.36, sustain: 0.53 },
  },
  {
    name: "Soft Horizon",
    waveA: "triangle",
    waveB: "glass",
    target: "amp",
    values: {
      blend: 0.46,
      attack: 0.41,
      release: 0.58,
      detune: 0.37,
      motion: 0.35,
    },
  },
  {
    name: "Switch Lead",
    waveA: "reed",
    waveB: "square",
    mode: "legato",
    target: "pitch",
    values: {
      blend: 0.36,
      cutoff: 0.76,
      resonance: 0.27,
      glide: 0.21,
      motion: 0.18,
      drive: 0.32,
    },
  },
  {
    name: "Dust Bell",
    waveA: "glass",
    waveB: "sine",
    octave: 1,
    values: {
      blend: 0.19,
      decay: 0.24,
      sustain: 0.07,
      release: 0.43,
      noise: 0.08,
    },
  },
  {
    name: "Wire Pluck",
    waveA: "square",
    waveB: "reed",
    filter: "bandpass",
    values: {
      blend: 0.68,
      decay: 0.16,
      sustain: 0.09,
      cutoff: 0.32,
      resonance: 0.19,
      contour: 0.14,
    },
  },
  {
    name: "Sub Floor",
    waveA: "sine",
    waveB: "triangle",
    octave: -1,
    mode: "mono",
    values: { blend: 0.71, cutoff: 0.72, drive: 0.25, release: 0.14 },
  },
  {
    name: "Air Current",
    waveA: "reed",
    waveB: "glass",
    filter: "highpass",
    target: "amp",
    values: {
      blend: 0.54,
      cutoff: 0.4,
      attack: 0.33,
      noise: 0.24,
      motion: 0.42,
      release: 0.68,
    },
  },
];

const textures = [
  "Pure",
  "Dusk",
  "Bright",
  "Wide",
  "Warm",
  "Hollow",
  "Glide",
  "Glass",
  "Slow",
  "Short",
  "Worn",
  "Sharp",
  "Pulse",
  "Soft",
  "Deep",
  "Shimmer",
];

export function patchName(index, pack = 0) {
  const preset = presets[index % presets.length].name;
  const texture = textures[Math.floor(index / presets.length)];
  return index < presets.length && !pack ? preset : `${preset} · ${texture}`;
}

export function makePatch(index, pack = 0) {
  const { values, ...preset } = presets[index % presets.length];
  const variation = Math.floor(index / presets.length);
  const shaped = variation || pack;
  const weight = (offset) =>
    ((variation * (2 * offset + 1) + pack * 7 + offset) % 17) / 16;
  const profiles = [
    { attack: 0.08, release: 0.36, drive: 0.19, cutoff: 0.74 },
    { attack: 0.015, release: 0.23, drive: 0.3, cutoff: 0.61 },
    { attack: 0.29, release: 0.59, drive: 0.045, cutoff: 0.72 },
    { attack: 0.025, release: 0.29, drive: 0.48, cutoff: 0.78 },
    { attack: 0.02, release: 0.22, drive: 0.24, cutoff: 0.57 },
    { attack: 0.12, release: 0.54, drive: 0.08, cutoff: 0.81 },
  ];
  const profile = profiles[pack];
  return {
    mode: "poly",
    filter: "lowpass",
    target: "filter",
    octave: 0,
    lfoRate: 0.27,
    ...preset,
    ...(pack >= 4
      ? {
          waveB: pack === 4 ? "hollow" : "chime",
          lfoRate: pack === 4 ? 0.18 : 0.35,
        }
      : {}),
    name: patchName(index, pack),
    values: {
      ...base,
      ...values,
      ...(shaped
        ? {
            blend: 0.14 + 0.61 * weight(2),
            cutoff: profile.cutoff + (weight(1) - 0.5) * 0.27,
            attack: profile.attack * (0.35 + weight(4) * 1.25),
            release: profile.release * (0.45 + weight(5) * 0.9),
            detune: weight(3) * (pack === 2 ? 0.45 : 0.19),
            drive: profile.drive * (0.5 + weight(6) * 0.8),
            motion: 0.09 + 0.42 * weight(7),
            contour: 0.12 + 0.5 * weight(8),
          }
        : {}),
    },
    macros: synthMacros.slice(0, 8).map(([key]) => key),
  };
}

export function patchValues(patch, macros) {
  const values = { ...patch.values };
  patch.macros.forEach((key, index) => {
    values[key] = macros[index] ?? values[key];
  });
  return values;
}

const basicSamples = [
  "Kick",
  "Snare",
  "Closed hat",
  "Clap",
  "Deep kick",
  "Rim",
  "Open hat",
  "Snap",
  "Short kick",
  "Brush",
  "Shaker",
  "Block",
  "Thump",
  "Low tom",
  "Metal",
  "Stick",
];

export const sampleNames = Array.from({ length: sampleCount }, (_, index) => {
  const bank = Math.floor(index / basicSamples.length);
  return bank
    ? `${["", "Compact", "Resonant", "Airy"][bank]} ${basicSamples[index % 16]}`
    : basicSamples[index];
});

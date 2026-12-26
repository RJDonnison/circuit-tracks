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

export const presets = [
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

export function makePatch(index) {
  const { values, ...preset } = presets[index];
  return {
    mode: "poly",
    filter: "lowpass",
    target: "filter",
    octave: 0,
    lfoRate: 0.27,
    ...preset,
    values: { ...base, ...values },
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

export const sampleNames = [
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

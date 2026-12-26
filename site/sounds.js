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
  null,
  [0, "Pitch"],
  null,
  [2, "Decay"],
  null,
  [7, "Distortion"],
  null,
  [4, "EQ"],
];

export const factoryMacros = [
  ["blend", "Oscillator"],
  ["detune", "Oscillator Mod"],
  ["release", "Amp Envelope"],
  ["contour", "Filter Envelope"],
  ["cutoff", "Filter Frequency"],
  ["resonance", "Resonance"],
  ["motion", "Modulation"],
  ["drive", "FX"],
];

const legacyMacros = synthMacros.slice(0, 8).map(([key]) => key);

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

const foundation = [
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

const banks = [
  foundation,
  [
    {
      name: "Pressure Bass",
      waveA: "sawtooth",
      waveB: "square",
      octave: -1,
      mode: "mono",
      values: {
        blend: 0.48,
        cutoff: 0.36,
        resonance: 0.42,
        contour: 0.76,
        decay: 0.22,
        sustain: 0.31,
        release: 0.15,
        drive: 0.68,
      },
    },
    {
      name: "Concrete Stab",
      waveA: "square",
      waveB: "sawtooth",
      filter: "bandpass",
      values: {
        blend: 0.42,
        cutoff: 0.47,
        resonance: 0.4,
        contour: 0.38,
        decay: 0.27,
        sustain: 0.12,
        release: 0.22,
        drive: 0.55,
      },
    },
    {
      name: "Relay Pulse",
      waveA: "square",
      waveB: "reed",
      target: "amp",
      lfoRate: 0.78,
      values: { blend: 0.22, cutoff: 0.5, motion: 0.41, release: 0.17 },
    },
    {
      name: "Tunnel Siren",
      waveA: "sawtooth",
      waveB: "hollow",
      mode: "legato",
      lfoRate: 0.64,
      values: {
        cutoff: 0.3,
        resonance: 0.58,
        contour: 0.46,
        motion: 0.37,
        glide: 0.32,
        drive: 0.49,
      },
    },
    {
      name: "Afterhours Sub",
      waveA: "sine",
      waveB: "square",
      octave: -1,
      mode: "mono",
      values: { blend: 0.72, cutoff: 0.24, drive: 0.57, release: 0.11 },
    },
    {
      name: "Gate Chord",
      waveA: "reed",
      waveB: "sawtooth",
      target: "amp",
      lfoRate: 0.84,
      values: { blend: 0.57, cutoff: 0.56, motion: 0.42, drive: 0.33 },
    },
    {
      name: "Steel Ping",
      waveA: "square",
      waveB: "chime",
      octave: 1,
      filter: "bandpass",
      values: {
        blend: 0.69,
        cutoff: 0.53,
        resonance: 0.51,
        decay: 0.19,
        sustain: 0.04,
        release: 0.2,
        drive: 0.35,
      },
    },
    {
      name: "Vent Noise",
      waveA: "reed",
      waveB: "sawtooth",
      filter: "highpass",
      lfoRate: 0.66,
      values: {
        blend: 0.46,
        noise: 0.77,
        cutoff: 0.5,
        motion: 0.45,
        drive: 0.27,
      },
    },
  ],
  [
    {
      name: "Cloud Bass",
      waveA: "sine",
      waveB: "triangle",
      octave: -1,
      mode: "legato",
      target: "amp",
      values: {
        blend: 0.66,
        cutoff: 0.36,
        attack: 0.29,
        release: 0.49,
        glide: 0.37,
        sustain: 0.84,
        motion: 0.11,
      },
    },
    {
      name: "Slow Canopy",
      waveA: "triangle",
      waveB: "hollow",
      target: "amp",
      lfoRate: 0.22,
      values: {
        blend: 0.61,
        attack: 0.82,
        release: 0.92,
        cutoff: 0.46,
        detune: 0.54,
        sustain: 0.94,
        motion: 0.34,
      },
    },
    {
      name: "Felt Keys",
      waveA: "triangle",
      waveB: "sine",
      octave: 1,
      values: {
        blend: 0.24,
        cutoff: 0.39,
        decay: 0.36,
        sustain: 0.29,
        release: 0.54,
      },
    },
    {
      name: "Soft Focus",
      waveA: "hollow",
      waveB: "triangle",
      target: "pitch",
      lfoRate: 0.32,
      values: {
        blend: 0.52,
        attack: 0.52,
        release: 0.73,
        cutoff: 0.45,
        motion: 0.29,
      },
    },
    {
      name: "Low Pillow",
      waveA: "sine",
      waveB: "triangle",
      mode: "mono",
      values: {
        blend: 0.22,
        attack: 0.46,
        cutoff: 0.43,
        decay: 0.56,
        release: 0.58,
      },
    },
    {
      name: "Evening Tape",
      waveA: "triangle",
      waveB: "glass",
      target: "pitch",
      lfoRate: 0.45,
      values: {
        blend: 0.37,
        cutoff: 0.39,
        attack: 0.38,
        release: 0.78,
        detune: 0.28,
        motion: 0.44,
        noise: 0.05,
      },
    },
    {
      name: "Porch Mallet",
      waveA: "sine",
      waveB: "hollow",
      octave: 1,
      values: {
        blend: 0.43,
        cutoff: 0.49,
        decay: 0.31,
        sustain: 0.11,
        release: 0.45,
      },
    },
    {
      name: "Mist Flute",
      waveA: "sine",
      waveB: "reed",
      target: "pitch",
      lfoRate: 0.75,
      values: {
        blend: 0.19,
        cutoff: 0.53,
        attack: 0.53,
        noise: 0.12,
        motion: 0.25,
        release: 0.63,
      },
    },
  ],
  [
    {
      name: "Bitcrank Bass",
      waveA: "square",
      waveB: "chime",
      octave: -1,
      mode: "mono",
      target: "pitch",
      lfoRate: 0.93,
      values: {
        blend: 0.39,
        cutoff: 0.77,
        drive: 0.85,
        motion: 0.49,
        contour: 0.24,
        release: 0.12,
      },
    },
    {
      name: "Arc Keys",
      waveA: "chime",
      waveB: "square",
      octave: 1,
      target: "amp",
      lfoRate: 0.89,
      values: {
        blend: 0.37,
        cutoff: 0.84,
        drive: 0.44,
        motion: 0.34,
        decay: 0.39,
        sustain: 0.57,
        release: 0.26,
      },
    },
    {
      name: "Pixel Pluck",
      waveA: "square",
      waveB: "glass",
      octave: 1,
      values: {
        blend: 0.51,
        cutoff: 0.77,
        decay: 0.17,
        sustain: 0.05,
        release: 0.12,
        drive: 0.5,
      },
    },
    {
      name: "Spark Lead",
      waveA: "square",
      waveB: "sawtooth",
      mode: "legato",
      target: "pitch",
      lfoRate: 0.86,
      values: {
        blend: 0.28,
        cutoff: 0.78,
        glide: 0.4,
        motion: 0.59,
        detune: 0.46,
        drive: 0.63,
      },
    },
    {
      name: "Breaker Sub",
      waveA: "reed",
      waveB: "square",
      octave: -2,
      mode: "mono",
      values: {
        blend: 0.54,
        cutoff: 0.61,
        contour: 0.62,
        decay: 0.3,
        sustain: 0.51,
        drive: 0.8,
      },
    },
    {
      name: "Neon Octave",
      waveA: "chime",
      waveB: "sawtooth",
      octave: 1,
      filter: "highpass",
      values: {
        blend: 0.57,
        cutoff: 0.39,
        detune: 0.38,
        sustain: 0.66,
        release: 0.35,
        drive: 0.5,
      },
    },
    {
      name: "Chip Bell",
      waveA: "chime",
      waveB: "square",
      octave: 2,
      values: {
        blend: 0.35,
        cutoff: 0.87,
        decay: 0.27,
        sustain: 0.07,
        release: 0.31,
      },
    },
    {
      name: "Static Arc",
      waveA: "square",
      waveB: "reed",
      filter: "bandpass",
      target: "amp",
      lfoRate: 0.97,
      values: {
        blend: 0.46,
        cutoff: 0.66,
        motion: 0.73,
        drive: 0.55,
        noise: 0.32,
      },
    },
  ],
  [
    {
      name: "Thumb Bass",
      waveA: "hollow",
      waveB: "sine",
      octave: -1,
      mode: "mono",
      values: {
        blend: 0.53,
        cutoff: 0.47,
        contour: 0.17,
        decay: 0.27,
        sustain: 0.19,
        release: 0.19,
        noise: 0.08,
      },
    },
    {
      name: "Cedar Keys",
      waveA: "hollow",
      waveB: "triangle",
      values: {
        blend: 0.45,
        cutoff: 0.54,
        decay: 0.36,
        sustain: 0.15,
        release: 0.29,
        contour: 0.36,
        noise: 0.09,
      },
    },
    {
      name: "Reed Flute",
      waveA: "sine",
      waveB: "reed",
      lfoRate: 0.72,
      target: "pitch",
      values: {
        blend: 0.33,
        cutoff: 0.57,
        attack: 0.32,
        release: 0.26,
        noise: 0.19,
        motion: 0.22,
      },
    },
    {
      name: "Cane Pluck",
      waveA: "hollow",
      waveB: "reed",
      filter: "bandpass",
      values: {
        blend: 0.38,
        cutoff: 0.38,
        resonance: 0.37,
        decay: 0.28,
        sustain: 0.09,
        noise: 0.14,
      },
    },
    {
      name: "Bark Bass",
      waveA: "reed",
      waveB: "hollow",
      octave: -1,
      mode: "mono",
      values: {
        blend: 0.66,
        cutoff: 0.34,
        decay: 0.37,
        sustain: 0.18,
        release: 0.24,
        drive: 0.24,
      },
    },
    {
      name: "Wicker Organ",
      waveA: "hollow",
      waveB: "sine",
      octave: 1,
      target: "amp",
      lfoRate: 0.61,
      values: {
        blend: 0.41,
        cutoff: 0.59,
        attack: 0.19,
        motion: 0.35,
        sustain: 0.89,
        noise: 0.06,
      },
    },
    {
      name: "Dry Marimba",
      waveA: "hollow",
      waveB: "chime",
      octave: 1,
      values: {
        blend: 0.18,
        cutoff: 0.46,
        decay: 0.23,
        sustain: 0.04,
        release: 0.19,
        contour: 0.31,
      },
    },
    {
      name: "Paper Shiver",
      waveA: "reed",
      waveB: "hollow",
      filter: "bandpass",
      target: "amp",
      lfoRate: 0.7,
      values: {
        blend: 0.52,
        cutoff: 0.43,
        attack: 0.41,
        motion: 0.51,
        release: 0.44,
        noise: 0.32,
      },
    },
  ],
  [
    {
      name: "Undertow Bass",
      waveA: "triangle",
      waveB: "chime",
      mode: "mono",
      lfoRate: 0.58,
      values: {
        blend: 0.36,
        cutoff: 0.22,
        resonance: 0.36,
        contour: 0.62,
        release: 0.52,
        sustain: 0.62,
        motion: 0.31,
      },
    },
    {
      name: "Sea Glass",
      waveA: "chime",
      waveB: "glass",
      octave: 1,
      target: "amp",
      lfoRate: 0.53,
      values: {
        blend: 0.62,
        cutoff: 0.75,
        detune: 0.31,
        decay: 0.52,
        sustain: 0.41,
        release: 0.84,
        motion: 0.33,
      },
    },
    {
      name: "Tidepool Bell",
      waveA: "chime",
      waveB: "sine",
      octave: 2,
      values: {
        blend: 0.51,
        cutoff: 0.88,
        decay: 0.42,
        sustain: 0.07,
        release: 0.74,
      },
    },
    {
      name: "Moonwake Pad",
      waveA: "glass",
      waveB: "chime",
      filter: "highpass",
      target: "amp",
      lfoRate: 0.46,
      values: {
        blend: 0.67,
        cutoff: 0.32,
        attack: 0.63,
        release: 0.91,
        detune: 0.68,
        motion: 0.57,
      },
    },
    {
      name: "Bubble Bass",
      waveA: "sine",
      waveB: "chime",
      octave: 1,
      mode: "mono",
      lfoRate: 0.71,
      values: {
        blend: 0.29,
        cutoff: 0.3,
        resonance: 0.21,
        contour: 0.42,
        decay: 0.33,
        motion: 0.21,
      },
    },
    {
      name: "Coral Choir",
      waveA: "glass",
      waveB: "reed",
      target: "amp",
      lfoRate: 0.34,
      values: {
        blend: 0.44,
        cutoff: 0.64,
        attack: 0.56,
        release: 0.81,
        detune: 0.62,
        motion: 0.53,
      },
    },
    {
      name: "Pearl Drop",
      waveA: "chime",
      waveB: "triangle",
      octave: 1,
      filter: "bandpass",
      values: {
        blend: 0.38,
        cutoff: 0.55,
        contour: 0.23,
        decay: 0.29,
        sustain: 0.21,
        release: 0.68,
      },
    },
    {
      name: "Surface Ripples",
      waveA: "glass",
      waveB: "chime",
      octave: 1,
      target: "pitch",
      lfoRate: 0.52,
      values: {
        blend: 0.49,
        cutoff: 0.72,
        attack: 0.27,
        release: 0.64,
        motion: 0.4,
        detune: 0.56,
      },
    },
  ],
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
  const presets = banks[pack];
  const { name } = presets[index % presets.length];
  const texture = Math.floor(index / presets.length);
  return texture ? `${name} · ${textures[texture]}` : name;
}

function legacyPatch(index, pack) {
  const { values, ...preset } = foundation[index % foundation.length];
  const variation = Math.floor(index / foundation.length);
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
    name: shaped ? `${preset.name} · ${textures[variation]}` : preset.name,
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
    macros: factoryMacros.map(([key]) => key),
  };
}

export function makePatch(index, pack = 0) {
  if (pack === 0) return legacyPatch(index, pack);

  const presets = banks[pack];
  const { values, ...preset } = presets[index % presets.length];
  const variation = Math.floor(index / presets.length);
  const params = { ...base, ...values };
  if (variation) {
    const shape = (key, amount, phase) => {
      const offset = ((variation * phase) % 31) / 30 - 0.5;
      params[key] = Math.max(0, Math.min(1, params[key] + offset * amount));
    };
    shape("blend", 0.36, 7);
    shape("cutoff", 0.36, 11);
    shape("detune", 0.42, 5);
    shape("attack", 0.23, 17);
    shape("release", 0.38, 13);
  }
  return {
    mode: "poly",
    filter: "lowpass",
    target: "filter",
    octave: 0,
    lfoRate: 0.27,
    ...preset,
    name: patchName(index, pack),
    values: params,
    macros: factoryMacros.map(([key]) => key),
  };
}

export function hasFactoryPatch(part, pack) {
  const matches = ({ values, macros, ...patch }) =>
    Object.entries(patch).every(([key, value]) => part.patch[key] === value) &&
    Object.entries(values).every(
      ([key, value]) => part.patch.values[key] === value,
    ) &&
    macros.every(
      (key, index) =>
        part.patch.macros[index] === key &&
        part.settings[index] === values[key],
    );

  return (
    matches(makePatch(part.preset, pack)) ||
    packNames.some((_, bank) => matches(legacyPatch(part.preset, bank)))
  );
}

export function upgradeSoundMacros(part) {
  if (!part.patch) {
    part.settings[4] /= 2;
    for (const { steps } of part.patterns) {
      for (const { macros } of steps) {
        if (macros[4] != null) macros[4] /= 2;
      }
    }
    return;
  }
  if (!legacyMacros.every((key, index) => part.patch.macros[index] === key))
    return;

  const steps = part.patterns.flatMap((pattern) => pattern.steps);
  if (steps.some(({ macros }) => macros[2] != null)) return;
  part.patch.values.attack = part.settings[2];
  part.patch.macros = factoryMacros.map(([key]) => key);
  part.settings[2] = part.settings[3];
  part.settings[3] = part.patch.values.contour;
  for (const { macros } of steps) {
    if (macros[3] == null) continue;
    macros[2] = macros[3];
    delete macros[3];
  }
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

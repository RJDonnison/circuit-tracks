import { makePatch, patchValues, sampleCount, sampleNames } from "./sounds.js";
import { Mix } from "./mix.js";
import { sampleBuffer } from "./samples.js";

const tau = 2 * Math.PI;
const hz = (note) => 440 * 2 ** ((note - 69) / 12);
const levelFloor = 0.001;

function noiseGenerator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
}

export function makeKit(context, bank = 0, lazy = false) {
  const rate = context.sampleRate;
  function sampleAt(index) {
    const random = noiseGenerator(31 + index * 103 + bank * 2309);
    const type = index % 4;
    const family = index % 16;
    const layer = Math.floor(index / 16);
    // Cassette drums are pitched low, then dulled and crushed like old samples.
    const tape = bank === 6;
    const variant = tape
      ? Math.floor(family / 4) * 0.45 + layer * 0.3 - 0.5
      : Math.floor(family / 4) + bank * 0.7 + layer * 0.44;
    const tail =
      [1, 0.73, 1.23, 1.07][layer] *
      [1, 0.86, 1.25, 0.94, 0.68, 1.5, 1.36][bank];
    const length = [0.46, 0.24, family === 6 ? 0.5 : 0.15, 0.29][type] * tail;
    const buffer = context.createBuffer(1, Math.ceil(rate * length), rate);
    const samples = buffer.getChannelData(0);
    let previous = 0;
    let peak = 1;
    let dulled = 0;
    let stored = 0;
    for (let frame = 0; frame < samples.length; frame++) {
      const t = frame / rate;
      const noise = random();
      const bright = (noise - previous) * 0.5;
      previous = noise;
      let sample;
      if (type === 0) {
        const kick = Math.sin(
          tau * ((49 + variant * 7) * t + 4.4 * (1 - Math.exp(-t * 34))),
        );
        sample =
          (kick * 0.94 + bright * 0.13 * Math.exp(-t * 150)) *
          Math.exp((-t * (family === 4 ? 8 : 11 + variant * 4)) / tail);
      } else if (type === 1) {
        const body =
          Math.sin(tau * (174 + variant * 53) * t) * Math.exp(-t * 32);
        sample =
          (noise * (family === 5 ? 0.24 : 0.62) + body * 0.53) *
          Math.exp((-t * (18 + variant * 4)) / tail);
      } else {
        const metal =
          Math.sin(tau * (431 + variant * 137) * t) * Math.sin(tau * 733 * t);
        if (type === 2) {
          sample =
            (bright * 0.84 + metal * 0.13) *
            Math.exp((-t * (family === 6 ? 11 : 43 + variant * 3)) / tail);
        } else {
          const secondHit = t > 0.018 ? Math.exp(-(t - 0.018) * 57) : 0;
          sample =
            (bright * (family < 11 ? 0.8 : 0.23) + metal * 0.54) *
            (Math.exp((-t * (46 + variant * 5)) / tail) + secondHit * 0.57);
        }
      }
      if (bank === 4 && type !== 0) {
        const wood = Math.sin(tau * (210 + family * 38) * t);
        sample = sample * 0.5 + wood * Math.exp(-t * (42 + layer * 11)) * 0.58;
      }
      if (bank === 5 && type !== 0) {
        const ring =
          Math.sin(tau * (235 + family * 35) * t) *
          Math.sin(tau * (377 + layer * 45) * t);
        sample = sample * 0.43 + ring * Math.exp(-t * (14 + layer * 4)) * 0.65;
      }
      if (tape) {
        dulled += (sample - dulled) * (type === 2 ? 0.55 : 0.32);
        // Hold each value at about 12 kHz and keep 64 levels per side.
        if (frame % Math.max(1, Math.round(rate / 12000)) === 0)
          stored = Math.round(Math.tanh(dulled * 1.7) * 64) / 64;
        const crackle = Math.abs(noise) > 0.996 ? noise * 0.16 : noise * 0.008;
        sample = stored + crackle * Math.exp((-t * 7) / tail);
      }
      samples[frame] =
        sample * Math.max(0, Math.min(1, t * 1600, (length - t) * 1000));
      peak = Math.max(peak, Math.abs(samples[frame]));
    }
    if (peak > 1) {
      for (let frame = 0; frame < samples.length; frame++)
        samples[frame] /= peak;
    }
    return buffer;
  }
  const samples = Array(sampleNames.length);
  return lazy
    ? (index) => (samples[index] ??= sampleAt(index))
    : sampleNames.map((_, index) => sampleAt(index));
}

const driveCurves = Array.from({ length: 21 }, (_, index) => {
  const amount = 1 + index / 2;
  return Float32Array.from({ length: 257 }, (_, point) => {
    const x = point / 128 - 1;
    return Math.tanh(x * amount) / Math.tanh(amount);
  });
});

export class GrooveAudio {
  constructor(context, pack = 0) {
    this.context = context;
    this.output = context.createGain();
    this.filter = context.createBiquadFilter();
    this.highpass = context.createBiquadFilter();
    this.highpass.type = "highpass";
    this.setMasterFilter(0.5, true);
    this.output.gain.value = 0.72;
    this.mix = new Mix(context, this.filter);
    this.filter
      .connect(this.highpass)
      .connect(this.mix.compressor)
      .connect(this.output)
      .connect(context.destination);
    this.selectPack(pack);
    const wave = (...harmonics) =>
      context.createPeriodicWave(
        new Float32Array(harmonics.length + 1),
        Float32Array.of(0, ...harmonics),
      );
    this.waves = {
      organ: wave(1, 0.8, 0.6, 0.7, 0, 0.5, 0, 0.6),
      pulse: wave(1, 0.81, 0.54, 0.25, 0, -0.17, -0.23, -0.2, -0.11),
      vocal: wave(0.4, 0.5, 1, 0.9, 0.35, 0.1, 0.12, 0.35, 0.4, 0.2),
      buzz: wave(1, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5, 0.45, 0.4),
      glass: context.createPeriodicWave(
        new Float32Array(10),
        Float32Array.of(0, 1, 0, 0.52, 0, 0.3, 0, 0.18, 0, 0.09),
      ),
      reed: context.createPeriodicWave(
        new Float32Array(9),
        Float32Array.of(0, 1, 0.35, 0.53, 0.15, 0.2, 0.07, 0.13, 0.04),
      ),
      hollow: context.createPeriodicWave(
        new Float32Array(8),
        Float32Array.of(0, 1, 0, -0.48, 0, 0.24, 0, -0.11),
      ),
      chime: context.createPeriodicWave(
        new Float32Array(11),
        Float32Array.of(0, 1, 0, 0, 0.42, 0, 0.22, 0, 0, 0, 0.15),
      ),
    };
    const noise = noiseGenerator(194);
    this.noise = context.createBuffer(
      1,
      context.sampleRate,
      context.sampleRate,
    );
    this.noise
      .getChannelData(0)
      .fill(0)
      .forEach((_, index, data) => {
        data[index] = noise();
      });
    this.scheduled = new Set();
    this.voices = Array.from({ length: 4 }, () => new Set());
    this.previous = Array(4).fill(null);
  }

  async resume() {
    if (this.context.state !== "running") await this.context.resume();
  }

  setMasterFilter(value, immediate = false, time = this.context.currentTime) {
    const low =
      value < 0.5 ? 150 * 133 ** (value * 2) : this.context.sampleRate / 2;
    const high = value > 0.5 ? 10 * 350 ** ((value - 0.5) * 2) : 0;
    if (immediate) {
      this.filter.frequency.value = low;
      this.highpass.frequency.value = high;
    } else {
      this.filter.frequency.setTargetAtTime(low, time, 0.015);
      this.highpass.frequency.setTargetAtTime(high, time, 0.015);
    }
  }

  setSamples(samples) {
    this.samples = samples?.map((sample) => sampleBuffer(this.context, sample));
  }

  selectPack(pack) {
    this.kit = makeKit(this.context, pack, true);
  }

  voicePath(cutoff, resonance, type, drive) {
    const context = this.context;
    const filter = context.createBiquadFilter();
    const level = context.createGain();
    filter.type = type;
    filter.frequency.value = Math.min(context.sampleRate * 0.48, cutoff);
    filter.Q.value = resonance * 12;
    const nodes = [filter, level];
    if (drive >= 0.025) {
      const shaper = context.createWaveShaper();
      shaper.curve = driveCurves[Math.round(drive * 20)];
      shaper.oversample = "2x";
      filter.connect(shaper).connect(level);
      nodes.push(shaper);
    } else filter.connect(level);
    return { filter, level, nodes };
  }

  startVoice(path, sources, start, end, fromTransport, voices) {
    const voice = {
      start,
      end,
      stop: (time) => {
        voice.end = Math.min(voice.end, time);
        for (const source of sources) source.stop(voice.end);
      },
    };
    voices?.add(voice);
    if (fromTransport) this.scheduled.add(voice);
    let remaining = sources.length;
    for (const source of sources) {
      source.onended = () => {
        source.disconnect();
        if (--remaining) return;
        this.scheduled.delete(voice);
        voices?.delete(voice);
        for (const node of path.nodes) node.disconnect();
      };
      if (path.offset) source.start(start, path.offset);
      else source.start(start);
      if (Number.isFinite(end)) source.stop(end);
    }
    return voice;
  }

  trigger(
    track,
    notes,
    time,
    gate,
    settings,
    fromTransport,
    velocity = 1,
    sound,
    gates,
  ) {
    if (!notes.length) return;
    if (track >= 4) {
      this.triggerDrum(track, settings, sound, time, velocity, fromTransport);
      return;
    }
    const patch = sound ?? makePatch(track);
    const params = patchValues(patch, settings);
    const voices = this.voices[track];
    const poly = patch.mode === "poly";
    const pitches = poly ? notes.slice(-6) : notes.slice(-1);
    const overlapping = [...voices].filter(
      (voice) => voice.end > time && voice.start <= time,
    );
    const releaseCount = Math.max(
      0,
      overlapping.length + pitches.length - (poly ? 6 : 1),
    );
    overlapping
      .slice(0, releaseCount)
      .forEach((voice) => voice.stop(time + 0.006));
    const last = this.previous[track];
    const legato =
      patch.mode === "legato" && last?.start <= time && last.holdUntil > time;
    const releases = gate === Infinity ? [] : null;
    for (const note of pitches) {
      const glideFrom = !poly && last?.start <= time ? last.note : note;
      const release = this.triggerSynth(
        track,
        note,
        glideFrom,
        legato,
        patch,
        params,
        time,
        gates?.[note] ?? gate,
        velocity,
        fromTransport,
      );
      releases?.push(release);
    }
    const current = {
      note: pitches.at(-1),
      start: time,
      holdUntil: time + (gates?.[pitches.at(-1)] ?? gate),
    };
    this.previous[track] = current;
    if (releases)
      return () => {
        current.holdUntil = this.context.currentTime;
        for (const release of releases) release();
      };
  }

  triggerSynth(
    track,
    note,
    glideFrom,
    legato,
    patch,
    params,
    time,
    gate,
    velocity,
    fromTransport,
  ) {
    const context = this.context;
    const cutoff = 140 * 130 ** params.cutoff;
    const path = this.voicePath(
      cutoff,
      params.resonance,
      patch.filter,
      params.drive,
    );
    if (params.contour > 0) {
      const limit = context.sampleRate * 0.48;
      path.filter.frequency.setValueAtTime(
        Math.min(limit, cutoff * (1 + params.contour * 3)),
        time,
      );
      path.filter.frequency.exponentialRampToValueAtTime(
        Math.min(limit, cutoff),
        time + 0.025 + params.decay * 0.35,
      );
    }
    const oscillators = [patch.waveA, patch.waveB].map((wave, index) => {
      const oscillator = context.createOscillator();
      if (this.waves[wave]) oscillator.setPeriodicWave(this.waves[wave]);
      else oscillator.type = wave;
      const offset = index ? patch.octave * 12 + (patch.interval ?? 0) : 0;
      const glide = Math.min(gate, params.glide * 0.34);
      oscillator.frequency.setValueAtTime(
        hz((glide ? glideFrom : note) + offset),
        time,
      );
      if (glide)
        oscillator.frequency.exponentialRampToValueAtTime(
          hz(note + offset),
          time + glide,
        );
      oscillator.detune.value = index ? 40 * params.detune : 0;
      const mix = context.createGain();
      mix.gain.value = index ? params.blend : 1 - params.blend;
      oscillator.connect(mix).connect(path.filter);
      path.nodes.push(mix);
      return oscillator;
    });
    const sources = [...oscillators];
    if (patch.fmDepth > 0) {
      const modulator = context.createOscillator();
      const depth = context.createGain();
      modulator.frequency.value = hz(note) * patch.fmRatio;
      const amount = hz(note) * patch.fmDepth * 4;
      depth.gain.setValueAtTime(amount, time);
      depth.gain.exponentialRampToValueAtTime(
        Math.max(levelFloor, amount * patch.fmHold),
        time + 0.04 + params.decay * 0.6,
      );
      modulator.connect(depth);
      oscillators.forEach((oscillator) => depth.connect(oscillator.frequency));
      path.nodes.push(depth);
      sources.push(modulator);
    }
    if (params.noise > 0) {
      const noise = context.createBufferSource();
      noise.buffer = this.noise;
      noise.loop = true;
      const mix = context.createGain();
      mix.gain.value = params.noise * 0.35;
      noise.connect(mix).connect(path.filter);
      path.nodes.push(mix);
      sources.push(noise);
    }
    const amp = context.createGain();
    const channel = this.mix.channels[track];
    const releaseGain = gate === Infinity ? context.createGain() : null;
    const output = fromTransport ? channel.input : channel.live;
    path.nodes.push(amp);
    path.level.connect(amp);
    if (releaseGain) {
      amp.connect(releaseGain).connect(output);
      path.nodes.push(releaseGain);
    } else amp.connect(output);
    if (params.motion > 0) {
      const lfo = context.createOscillator();
      const depth = context.createGain();
      lfo.frequency.value = 0.18 * 54 ** patch.lfoRate;
      depth.gain.value =
        params.motion * { pitch: 45, filter: 1500, amp: 0.46 }[patch.target];
      lfo.connect(depth);
      if (patch.target === "pitch")
        oscillators.forEach((oscillator) => depth.connect(oscillator.detune));
      else
        depth.connect(patch.target === "amp" ? amp.gain : path.filter.detune);
      path.nodes.push(depth);
      sources.push(lfo);
    }
    const attack = Math.min(
      gate / 2,
      legato ? 0.006 : 0.003 + params.attack ** 2 * 0.5,
    );
    const release = 0.026 + params.release ** 2 * 0.64;
    const decay = Math.min(gate - attack, 0.018 + params.decay ** 2 * 0.58);
    const peak = Math.max(
      levelFloor,
      (legato ? 0.08 + params.sustain * 0.06 : 0.145) * velocity * 1.45,
    );
    const sustain = Math.max(levelFloor, peak * params.sustain);
    path.level.gain.setValueAtTime(levelFloor, time);
    path.level.gain.linearRampToValueAtTime(peak, time + attack);
    path.level.gain.exponentialRampToValueAtTime(
      sustain,
      time + attack + decay,
    );
    if (!releaseGain) {
      path.level.gain.setValueAtTime(sustain, time + gate);
      path.level.gain.exponentialRampToValueAtTime(
        levelFloor,
        time + gate + release,
      );
    }
    const voice = this.startVoice(
      path,
      sources,
      time,
      time + gate + release,
      fromTransport,
      this.voices[track],
    );
    if (releaseGain)
      return () => {
        if (voice.end !== Infinity) return;
        const at = Math.max(time, context.currentTime);
        releaseGain.gain.setValueAtTime(1, at);
        releaseGain.gain.exponentialRampToValueAtTime(levelFloor, at + release);
        voice.stop(at + release);
      };
  }

  triggerDrum(track, settings, sample, time, velocity, fromTransport) {
    const [pitch, start, decay, attack, eq, resonance, punch, drive] = settings;
    const source = this.context.createBufferSource();
    const index = sample ?? track - 4;
    source.buffer =
      index < sampleCount
        ? this.kit(index)
        : (this.samples?.[index - sampleCount] ?? this.kit(track - 4));
    const playbackRate = 2 ** ((pitch - 0.5) * 2);
    source.playbackRate.value = playbackRate;
    const lowpass = eq <= 0.5;
    const path = this.voicePath(
      lowpass ? 150 * 130 ** (eq * 2) : 10 * (350 ** (eq * 2 - 1) - 1),
      resonance,
      lowpass ? "lowpass" : "highpass",
      drive,
    );
    const channel = this.mix.channels[track];
    path.level.connect(fromTransport ? channel.input : channel.live);
    path.offset = source.buffer.duration * start * 0.8;
    const length =
      ((source.buffer.duration - path.offset) / playbackRate) *
      (0.07 + decay * 0.93);
    const attackTime = Math.min(length * 0.5, 0.0015 + attack * 0.065);
    const peak = Math.max(levelFloor, (0.36 + punch * 0.19) * velocity);
    source.detune.setValueAtTime(punch * 450, time);
    source.detune.setTargetAtTime(0, time, 0.016);
    path.level.gain.setValueAtTime(0, time);
    path.level.gain.linearRampToValueAtTime(peak, time + attackTime);
    path.level.gain.setValueAtTime(
      peak,
      time + Math.max(attackTime, length * 0.64),
    );
    path.level.gain.exponentialRampToValueAtTime(levelFloor, time + length);
    source.connect(path.filter);
    this.startVoice(path, [source], time, time + length, fromTransport);
  }

  click(time) {
    const volume = 0.16 * (this.clickLevel ?? 1);
    if (volume < 0.001) return;
    const oscillator = this.context.createOscillator();
    const level = this.context.createGain();
    oscillator.frequency.value = 1340;
    level.gain.setValueAtTime(volume, time);
    level.gain.exponentialRampToValueAtTime(0.001, time + 0.027);
    oscillator.connect(level).connect(this.output);
    this.startVoice({ nodes: [level] }, [oscillator], time, time + 0.028, true);
  }

  silenceTransport() {
    for (const voice of this.scheduled) voice.stop(this.context.currentTime);
    this.scheduled.clear();
    this.previous.fill(null);
  }
}

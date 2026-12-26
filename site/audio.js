export const drums = ["Kick", "Snare", "Closed hat", "Clap"];
const drumVoices = [
  (t) =>
    Math.sin(2 * Math.PI * (49 * t + 4.4 * (1 - Math.exp(-t * 34)))) *
    Math.exp(-t * 11),
  (t, noise) =>
    (noise * 0.62 +
      Math.sin(2 * Math.PI * 174 * t) * 0.38 * Math.exp(-t * 37)) *
    Math.exp(-t * 21),
  (t, noise, bright) => bright * Math.exp(-t * 48),
  (t, noise, bright) =>
    bright *
    (Math.exp(-t * 45) + (t > 0.018 ? Math.exp(-(t - 0.018) * 57) : 0)) *
    0.62,
];

export function makeKit(context) {
  let seed = 31;
  const rate = context.sampleRate;
  return [0.42, 0.23, 0.12, 0.28].map((length, drum) => {
    const buffer = context.createBuffer(1, Math.ceil(rate * length), rate);
    const samples = buffer.getChannelData(0);
    let previous = 0;
    for (let index = 0; index < samples.length; index++) {
      const t = index / rate;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = seed / 2147483648 - 1;
      const bright = (noise - previous) * 0.5;
      previous = noise;
      samples[index] =
        drumVoices[drum](t, noise, bright) *
        Math.min(1, t * 1250, (length - t) * 1000);
    }
    return buffer;
  });
}

export class GrooveAudio {
  constructor(context) {
    this.context = context;
    this.output = context.createGain();
    this.filter = context.createBiquadFilter();
    this.filter.frequency.value = 20000;
    this.output.gain.value = 0.72;
    this.filter.connect(this.output).connect(context.destination);
    this.kit = makeKit(context);
    this.scheduled = new Set();
  }

  async resume() {
    if (this.context.state !== "running") await this.context.resume();
  }

  trigger(track, notes, time, gate, settings, fromTransport, velocity = 1) {
    const context = this.context;
    for (const note of notes.slice(0, 6)) {
      const level = context.createGain();
      const tone = context.createBiquadFilter();
      tone.type = "lowpass";
      tone.frequency.value = 160 * 110 ** settings[4];
      tone.Q.value = settings[5] * 12;
      tone.connect(level).connect(this.filter);
      const voice =
        track >= 4 ? context.createBufferSource() : context.createOscillator();
      voice.connect(tone);
      if (track >= 4) {
        voice.buffer = this.kit[track - 4];
        voice.playbackRate.value = 2 ** ((settings[0] - 0.5) * 2);
        const length = Math.max(
          0.025,
          (voice.buffer.duration * (0.28 + settings[2])) /
            voice.playbackRate.value,
        );
        level.gain.setValueAtTime(0.51 * velocity, time);
        level.gain.setTargetAtTime(0, time + length * 0.8, length * 0.04);
        voice.start(time);
        voice.stop(time + length);
      } else {
        voice.type = ["sine", "triangle", "sawtooth", "square"][
          Math.min(3, Math.floor(settings[0] * 4))
        ];
        voice.frequency.value = 440 * 2 ** ((note - 69) / 12);
        voice.detune.value = (settings[1] - 0.5) * 24;
        const attack = Math.min(gate / 2, 0.004 + settings[2] * 0.06);
        const release = 0.03 + settings[3] * 0.22;
        level.gain.setValueAtTime(0, time);
        level.gain.linearRampToValueAtTime(0.13 * velocity, time + attack);
        level.gain.setTargetAtTime(0, time + gate, release / 4);
        voice.start(time);
        voice.stop(time + gate + release * 2);
      }
      if (fromTransport) this.scheduled.add(voice);
      voice.onended = () => {
        this.scheduled.delete(voice);
        voice.disconnect();
        tone.disconnect();
        level.disconnect();
      };
    }
  }

  silenceTransport() {
    for (const voice of this.scheduled) voice.stop();
    this.scheduled.clear();
  }
}

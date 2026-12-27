export const defaultChannel = (index = 0) => ({
  level: index < 8 ? 100 / 127 : 1,
  pan: 0,
  delay: 0,
  reverb: 0,
  duck: 0,
  muted: false,
});

export const defaultEffects = () => ({
  delay: 4,
  reverb: 2,
  source: 4,
  compressor: false,
});
export const delayBeats = [
  0.125, 0.167, 0.25, 0.333, 0.5, 0.667, 0.75, 1, 1.25, 1.333, 1.5, 2, 2.5, 3,
  3.5, 4,
];
export const roomNames = [
  "Booth",
  "Room",
  "Studio",
  "Plate",
  "Chamber",
  "Hall",
  "Vault",
  "Space",
];

export class Mix {
  constructor(context, output) {
    this.context = context;
    this.delay = context.createDelay(8);
    this.feedback = context.createGain();
    this.room = context.createConvolver();
    this.compressor = context.createDynamicsCompressor();
    this.delay.connect(this.feedback).connect(this.delay);
    this.delay.connect(output);
    this.room.connect(output);
    this.channels = Array.from({ length: 10 }, () => {
      const input = context.createGain();
      const volume = context.createGain();
      const mute = context.createGain();
      const duck = context.createGain();
      const pan = context.createStereoPanner();
      const delay = context.createGain();
      const room = context.createGain();
      input.connect(mute).connect(volume).connect(duck).connect(pan);
      pan.connect(output);
      pan.connect(delay).connect(this.delay);
      pan.connect(room).connect(this.room);
      return {
        input,
        live: volume,
        mute: mute.gain,
        duck,
        parameters: {
          level: volume.gain,
          pan: pan.pan,
          delay: delay.gain,
          reverb: room.gain,
        },
      };
    });
  }

  setMute(index, muted, time = this.context.currentTime, reset = false) {
    const { mute } = this.channels[index];
    if (reset) mute.cancelScheduledValues(time);
    mute.setTargetAtTime(muted ? 0 : 1, time, 0.006);
  }

  setParameter(
    index,
    key,
    value,
    time = this.context.currentTime,
    reset = false,
  ) {
    const parameter = this.channels[index].parameters[key];
    if (reset) parameter.cancelScheduledValues(time);
    const amount = key === "delay" || key === "reverb" ? value * 0.55 : value;
    parameter.setTargetAtTime(amount, time, key === "level" ? 0.006 : 0.012);
  }

  setChannel(index, state, time, reset = false) {
    this.setMute(index, state.muted, time, reset);
    for (const key of Object.keys(this.channels[index].parameters))
      this.setParameter(index, key, state[key], time, reset);
  }

  setEffects(settings, bpm, time = this.context.currentTime) {
    this.delay.delayTime.setTargetAtTime(
      (delayBeats[settings.delay] * 60) / bpm,
      time,
      0.02,
    );
    this.feedback.gain.setTargetAtTime(
      0.23 + settings.delay * 0.021,
      time,
      0.02,
    );
    this.compressor.threshold.setTargetAtTime(
      settings.compressor ? -18 : 0,
      time,
      0.02,
    );
    this.compressor.ratio.value = 4;
    if (this.roomIndex === settings.reverb) return;
    this.roomIndex = settings.reverb;
    const rate = this.context.sampleRate;
    const size = Math.ceil(rate * (0.22 + settings.reverb * 0.4));
    const impulse = this.context.createBuffer(2, size, rate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      let seed = 179 + channel * 93;
      for (let frame = Math.floor(rate * 0.014); frame < size; frame++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        data[frame] = (seed / 2147483648 - 1) * (1 - frame / size) ** 3;
      }
    }
    this.room.buffer = impulse;
  }

  pump(amounts, source, time) {
    for (const [index, amount] of amounts.entries()) {
      if (!amount || index === source) continue;
      const gain = this.channels[index].duck.gain;
      gain.cancelScheduledValues(time);
      gain.setTargetAtTime(1 - 0.94 * amount, time, 0.004);
      gain.setTargetAtTime(
        1,
        time + 0.015 + 0.09 * amount,
        0.04 + 0.1 * amount,
      );
    }
  }

  resetDuck(time = this.context.currentTime) {
    for (const channel of this.channels) {
      channel.duck.gain.cancelScheduledValues(time);
      channel.duck.gain.setTargetAtTime(1, time, 0.01);
    }
  }
}

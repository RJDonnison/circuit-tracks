export const tracks = [
  "Synth 1",
  "Synth 2",
  "MIDI 1",
  "MIDI 2",
  "Drum 1",
  "Drum 2",
  "Drum 3",
  "Drum 4",
];
export const scale = [0, 2, 3, 5, 7, 8, 10];

export function newSession() {
  const parts = tracks.map((_, index) => ({
    steps: Array.from({ length: 16 }, () => []),
    settings: [index >= 4 ? 0.5 : 0.35, 0.5, 0.8, 0.33, 0.88, 0.04],
    muted: false,
    note: index ? 60 : 48,
  }));
  for (const step of [0, 4, 8, 12]) parts[4].steps[step] = [0];
  for (const step of [4, 12]) parts[5].steps[step] = [0];
  for (const step of [2, 6, 10, 14]) parts[6].steps[step] = [0];
  for (const [step, pitch] of [
    [0, 48],
    [3, 48],
    [8, 55],
    [11, 51],
  ])
    parts[0].steps[step] = [pitch];
  parts[0].settings[2] = 0.08;
  return parts;
}

export function noteAt(index, octave, intervals = scale) {
  return (
    60 +
    octave * 12 +
    Math.floor(index / intervals.length) * 12 +
    intervals[index % intervals.length]
  );
}

export function noteName(note) {
  return `${["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"][note % 12]}${Math.floor(note / 12) - 1}`;
}

export function toggleStep(part, step, fallback) {
  part.steps[step] = part.steps[step].length ? [] : [fallback];
}

export class Transport {
  constructor(audio, playStep) {
    this.audio = audio;
    this.playStep = playStep;
    this.bpm = 124;
    this.step = 0;
    this.frames = [];
    this.timer = null;
  }

  start() {
    this.step = 0;
    this.nextTime = this.audio.context.currentTime + 0.035;
    this.timer = setInterval(() => this.schedule(), 20);
    this.schedule();
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
    this.frames = [];
    this.audio.silenceTransport();
  }

  schedule() {
    const now = this.audio.context.currentTime;
    const length = 15 / this.bpm;
    if (this.nextTime < now) this.nextTime = now + 0.012;
    while (this.nextTime < now + 0.065) {
      this.playStep(this.step, this.nextTime, length);
      this.frames.push({ step: this.step, time: this.nextTime });
      if (this.frames.length > 12) this.frames.shift();
      this.step = (this.step + 1) % 16;
      this.nextTime += length;
    }
  }

  cursor() {
    let current;
    while (this.frames[0]?.time <= this.audio.context.currentTime)
      current = this.frames.shift().step;
    return current;
  }
}

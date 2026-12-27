import { makePatch } from "./sounds.js";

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
export const rates = [4, 8 / 3, 2, 4 / 3, 1, 2 / 3, 1 / 2, 1 / 3, 1 / 4];
// The last rate (1/64) has no pad. It keeps older projects at their speed.
export function upgradeRates(parts) {
  for (const part of parts)
    for (const pattern of part.patterns)
      if (pattern.rate === 7) pattern.rate = 8;
}

export const directions = ["Forward", "Reverse", "Ping-pong", "Random"];

export function stepDuration(bpm, rate, swing, step) {
  return (
    (15 / bpm) * rates[rate] * (1 + ((step % 2 ? -1 : 1) * (swing - 50)) / 50)
  );
}

export function emptyStep() {
  return {
    notes: [],
    velocity: 1,
    gate: 0.77,
    micro: 0,
    probability: 1,
    tie: false,
    retrigger: 1,
    sample: null,
    macros: {},
  };
}

export function newPattern() {
  return {
    steps: Array.from({ length: 32 }, emptyStep),
    start: 0,
    end: 15,
    rate: 4,
    direction: 0,
  };
}

export function patternLength(pattern) {
  return pattern.length ?? (pattern.end >= 16 ? 32 : 16);
}

export function resizePattern(pattern, length) {
  if (length === patternLength(pattern)) return;
  pattern.length = length;
  pattern.end = length - 1;
  pattern.start = Math.min(pattern.start, pattern.end);
}

export function newSession() {
  const parts = tracks.map((_, index) => {
    const patch = index < 4 ? makePatch(index) : null;
    return {
      patterns: Array.from({ length: 8 }, newPattern),
      chain: [0],
      queued: null,
      patch,
      preset: index < 4 ? index : index - 4,
      settings: patch
        ? patch.macros.map((key) => patch.values[key])
        : [0.5, 0, 0.75, 0, 0.5, 0.03, 0.18, 0],
      muted: false,
      note: index ? 60 : 48,
    };
  });
  for (const step of [0, 4, 8, 12])
    parts[4].patterns[0].steps[step].notes = [0];
  for (const step of [4, 12]) parts[5].patterns[0].steps[step].notes = [0];
  for (const step of [2, 6, 10, 14])
    parts[6].patterns[0].steps[step].notes = [0];
  for (const [step, pitch] of [
    [0, 48],
    [3, 48],
    [8, 55],
    [11, 51],
  ])
    parts[0].patterns[0].steps[step].notes = [pitch];
  return parts;
}

export function noteAt(index, octave, intervals = scale, root = 0) {
  return (
    60 +
    octave * 12 +
    root +
    Math.floor(index / intervals.length) * 12 +
    intervals[index % intervals.length]
  );
}

// Pitch for a keyboard pad. Row 0 is the bottom row; each row up starts on the
// root one octave higher. Chromatic uses a piano layout: a white-key row with
// the black keys above it. Returns null for pads with no key.
export function padNote(row, column, octave, intervals = scale, root = 0) {
  const base = 60 + octave * 12 + root;
  if (intervals.length === 12) {
    const offset = (
      row % 2 ? [null, 1, 3, null, 6, 8, 10, null] : [0, 2, 4, 5, 7, 9, 11, 12]
    )[column];
    return offset === null ? null : base + Math.floor(row / 2) * 12 + offset;
  }
  return noteAt(column, octave + row, intervals, root);
}

// Gate pads are whole steps. Pressing the last lit pad again shortens the gate
// by a sixth of a step, wrapping back to the whole step.
export function pressGate(gate, pad) {
  if (Math.ceil(gate - 0.001) !== pad) return pad;
  const sixths = Math.round(gate * 6) - 1;
  return sixths > (pad - 1) * 6 ? sixths / 6 : pad;
}

// Shuffle whole steps within the playing range.
export function mutate(pattern, random = Math.random) {
  const { steps, start, end } = pattern;
  for (let index = end; index > start; index--) {
    const other = start + Math.floor(random() * (index - start + 1));
    [steps[index], steps[other]] = [steps[other], steps[index]];
  }
}

export function drumTicks(step) {
  if (step.ticks) return step.ticks;
  // Projects saved with a retrigger count keep their evenly spaced hits.
  return Array.from(
    { length: step.retrigger },
    (_, hit) => step.micro + ((6 - step.micro) * hit) / step.retrigger,
  );
}

export function noteTick(step, note) {
  return step.offsets?.[note] ?? step.micro;
}

export function recordedGate(seconds, stepDuration) {
  return (
    Math.max(1, Math.min(96, Math.round((seconds / stepDuration) * 6))) / 6
  );
}

export function noteName(note) {
  return `${["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"][note % 12]}${Math.floor(note / 12) - 1}`;
}

export function patternOrder(pattern, random = Math.random) {
  const steps = Array.from(
    { length: pattern.end - pattern.start + 1 },
    (_, index) => pattern.start + index,
  );
  if (pattern.direction === 1) return steps.reverse();
  if (pattern.direction === 2)
    return steps.concat(steps.slice(1, -1).reverse());
  if (pattern.direction === 3)
    return steps.map(() => pattern.start + Math.floor(random() * steps.length));
  return steps;
}

export function playbackStep(pattern, order, position) {
  const step = pattern.steps[order[position]];
  let tieLength = 0;
  if (step.tie && step.notes.length) {
    for (let next = position + 1; next < order.length; next++) {
      const following = pattern.steps[order[next]];
      if (following.notes.length) break;
      tieLength++;
      if (!following.tie) break;
    }
  }
  return { step, tieLength };
}

export class Transport {
  constructor(audio, parts, playStep) {
    this.audio = audio;
    this.parts = parts;
    this.playStep = playStep;
    this.bpm = 124;
    this.swing = 50;
    this.click = false;
    this.lanes = [];
    this.timer = null;
    this.revision = 0;
    this.boundary = null;
    this.afterCycle = null;
    this.paused = [];
  }

  start(resume = false, followChainPosition = false) {
    this.nextBeat = this.audio.context.currentTime + 0.035;
    this.lanes = this.parts.map((part, track) => {
      const frame = resume ? this.paused[track] : null;
      const patternIndex = !frame
        ? -1
        : followChainPosition
          ? frame.patternIndex % part.chain.length
          : part.chain.indexOf(frame.slot);
      const pattern = part.patterns[part.chain[Math.max(patternIndex, 0)]];
      const order = patternIndex < 0 ? [] : patternOrder(pattern);
      const position =
        patternIndex < 0
          ? 0
          : followChainPosition
            ? frame.position % order.length
            : order[frame.position] === frame.index
              ? frame.position
              : Math.max(0, order.indexOf(frame.index));
      return {
        nextTime: this.nextBeat,
        step: patternIndex < 0 ? 0 : frame.step,
        patternIndex: Math.max(0, patternIndex),
        position,
        order,
        rate: pattern.rate,
        cycleDone: false,
        frames: [],
        current: null,
      };
    });
    this.paused = [];
    this.timer = setInterval(() => this.schedule(), 20);
    this.schedule();
  }

  stop() {
    if (this.timer)
      this.paused = this.parts.map((_, track) => this.cursor(track));
    clearInterval(this.timer);
    this.timer = null;
    this.lanes = [];
    this.audio.silenceTransport();
    for (const part of this.parts) {
      if (part.queued) part.chain = part.queued;
      part.queued = null;
    }
  }

  schedule(now = this.audio.context.currentTime) {
    if (this.nextBeat < now) this.nextBeat = now + 0.012;
    while (this.nextBeat < now + 0.065) {
      if (this.click) this.audio.click(this.nextBeat);
      this.nextBeat += 60 / this.bpm;
    }
    for (const lane of this.lanes) {
      if (lane.nextTime < now) lane.nextTime = now + 0.012;
    }
    while (this.lanes.length) {
      let track = 0;
      for (let index = 1; index < this.lanes.length; index++) {
        if (this.lanes[index].nextTime < this.lanes[track].nextTime)
          track = index;
      }
      const lane = this.lanes[track];
      if (lane.nextTime >= now + 0.065) break;
      const completesCycle = (item, index) =>
        item.order.length > 0 &&
        item.position >= item.order.length &&
        item.patternIndex === this.parts[index].chain.length - 1;
      const manual =
        track === 0 && lane.position >= lane.order.length && this.boundary;
      const chained =
        !this.boundary &&
        this.afterCycle &&
        this.lanes.every(
          (item, index) =>
            item.cycleDone ||
            (item.nextTime <= lane.nextTime + 0.000001 &&
              completesCycle(item, index)),
        );
      if (manual || chained) {
        const apply = manual || this.afterCycle;
        this.boundary = null;
        apply(lane.nextTime);
        for (const item of this.lanes) {
          item.nextTime = lane.nextTime;
          item.position = 0;
          item.step = 0;
          item.patternIndex = 0;
          item.order = [];
          item.cycleDone = false;
        }
        this.revision++;
      }
      const part = this.parts[track];
      if (lane.position >= lane.order.length) {
        if (completesCycle(lane, track)) lane.cycleDone = true;
        if (part.queued) {
          part.chain = part.queued;
          part.queued = null;
          lane.patternIndex = 0;
          this.revision++;
        } else if (lane.order.length) {
          lane.patternIndex = (lane.patternIndex + 1) % part.chain.length;
        }
        lane.position = 0;
        const pattern = part.patterns[part.chain[lane.patternIndex]];
        lane.order = patternOrder(pattern);
        lane.rate = pattern.rate;
      }
      const slot = part.chain[lane.patternIndex];
      const pattern = part.patterns[slot];
      const index = lane.order[lane.position];
      const duration = stepDuration(
        this.bpm,
        lane.rate,
        this.swing,
        lane.step++,
      );
      const { step, tieLength } = playbackStep(
        pattern,
        lane.order,
        lane.position,
      );
      this.playStep(track, step, lane.nextTime, duration, tieLength);
      lane.frames.push({
        index,
        slot,
        patternIndex: lane.patternIndex,
        time: lane.nextTime,
        duration,
        position: lane.position,
        step: lane.step - 1,
      });
      if (lane.frames.length > 16) lane.frames.shift();
      lane.position++;
      lane.nextTime += duration;
    }
  }

  // Switch a playing track to its new chain without waiting for the boundary.
  jump(track) {
    const lane = this.lanes[track];
    if (!lane?.order.length) return;
    const part = this.parts[track];
    lane.patternIndex = 0;
    const pattern = part.patterns[part.chain[0]];
    lane.order = patternOrder(pattern);
    lane.rate = pattern.rate;
    lane.position %= lane.order.length;
    this.revision++;
  }

  cursor(track) {
    const lane = this.lanes[track];
    if (!lane) return null;
    const now = this.audio.context.currentTime;
    while (lane.frames[0]?.time <= now) lane.current = lane.frames.shift();
    return lane.current;
  }

  recordingPosition(track, quantized) {
    const lane = this.lanes[track];
    if (!lane) return null;
    const frame = this.cursor(track);
    if (!frame) return lane.frames[0] ? { ...lane.frames[0], micro: 0 } : null;
    const elapsed = Math.max(0, this.audio.context.currentTime - frame.time);
    const micro = quantized ? 0 : Math.round((elapsed / frame.duration) * 6);
    if (quantized ? elapsed >= frame.duration / 2 : micro >= 6) {
      const next = lane.frames[0];
      if (next) return { ...next, micro: 0 };
      const part = this.parts[track];
      const slot =
        lane.position < lane.order.length
          ? part.chain[lane.patternIndex]
          : (part.queued?.[0] ??
            part.chain[(lane.patternIndex + 1) % part.chain.length]);
      const pattern = part.patterns[slot];
      return {
        slot,
        index: lane.order[lane.position] ?? patternOrder(pattern)[0],
        duration: stepDuration(this.bpm, pattern.rate, this.swing, lane.step),
        micro: 0,
      };
    }
    return { ...frame, micro };
  }
}

export function sceneDuration(parts, chains, bpm, swing) {
  return Math.max(
    ...parts.map((part, track) => {
      let duration = 0;
      let step = 0;
      for (const slot of chains[track]) {
        const pattern = part.patterns[slot];
        const length = patternOrder(pattern, () => 0).length;
        for (let index = 0; index < length; index++)
          duration += stepDuration(bpm, pattern.rate, swing, step++);
      }
      return duration;
    }),
  );
}

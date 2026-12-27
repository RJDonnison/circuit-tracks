import { GrooveAudio } from "./audio.js";
import {
  drumTicks,
  noteTick,
  patternOrder,
  playbackStep,
  sceneDuration,
  stepDuration,
} from "./sequencer.js";

export const maxArrangementSeconds = 180;

export function currentArrangement(state) {
  return {
    chains: state.parts.map((part) => part.chain),
    mutes: state.channels.map((channel) => channel.muted),
  };
}

export function listeningArrangement(state) {
  const sections = state.sceneChain?.length
    ? state.sceneChain.map((index) => state.scenes[index])
    : [currentArrangement(state)];
  const lengths = sections.map(({ chains }) =>
    sceneDuration(state.parts, chains, state.bpm, state.swing ?? 50),
  );
  const duration = lengths.reduce((sum, length) => sum + length, 0);
  return { sections, lengths, duration };
}

export function pump(engine, mixer, source, index, time) {
  if (index === source && !mixer[source].muted)
    engine.mix.pump(
      mixer.map((channel) => channel.duck),
      source,
      time,
    );
}

export function triggerStep(
  engine,
  part,
  mixer,
  fx,
  index,
  step,
  time,
  duration,
  tieLength,
  { random = Math.random, manual = false } = {},
) {
  if (!manual) {
    if (mixer[index].muted) return;
    for (const [key, value] of Object.entries(step.mix ?? {}))
      engine.mix.setParameter(index, key, value, time);
    if (!step.notes.length || random() >= step.probability) return;
  }
  const settings = part.settings.map(
    (value, macro) => step.macros[macro] ?? value,
  );
  const gates =
    step.gates &&
    Object.fromEntries(
      Object.entries(step.gates).map(([note, gate]) => [
        note,
        duration * (gate + tieLength),
      ]),
    );
  const hits =
    index < 4
      ? [...new Set(step.notes.map((note) => noteTick(step, note)))].map(
          (tick) => [
            tick,
            step.notes.filter((note) => noteTick(step, note) === tick),
          ],
        )
      : drumTicks(step).map((tick) => [tick, step.notes]);
  for (const [tick, notes] of hits.sort((a, b) => a[0] - b[0])) {
    const at = time + (duration * tick) / 6;
    pump(engine, mixer, fx.source, index, at);
    engine.trigger(
      index,
      notes,
      at,
      duration * (step.gate + tieLength),
      settings,
      !manual,
      step.velocity,
      part.patch ?? step.sample ?? part.preset,
      gates,
    );
  }
}

export function renderArrangement(state, sections, lengths, tail = 0) {
  const rate = 44100;
  const total = lengths.reduce((sum, length) => sum + length, tail);
  const context = new OfflineAudioContext(2, Math.ceil(rate * total), rate);
  const engine = new GrooveAudio(context, state.pack ?? 0);
  engine.setSamples(state.samples);
  engine.output.gain.value = state.volume;
  engine.setMasterFilter(
    state.bipolarFilter ? state.filter : state.filter / 2,
    true,
  );
  engine.mix.setEffects(state.effects, state.bpm);
  let seed = 42;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let end = 0;
  for (const [section, arrangement] of sections.entries()) {
    const start = end;
    end += lengths[section];
    const mixer = state.channels.map((channel, index) => ({
      ...channel,
      muted: arrangement.mutes[index] ?? channel.muted,
    }));
    for (const [index, channel] of mixer.entries()) {
      if (section === 0) engine.mix.setChannel(index, channel, start);
      else engine.mix.setMute(index, channel.muted, start);
    }
    for (const [index, part] of state.parts.entries()) {
      const chain = arrangement.chains[index];
      let time = start;
      let slot = 0;
      let beatStep = 0;
      while (time < end - 0.001) {
        const pattern = part.patterns[chain[slot]];
        const order = patternOrder(pattern, random);
        for (
          let position = 0;
          position < order.length && time < end - 0.001;
          position++
        ) {
          const duration = stepDuration(
            state.bpm,
            pattern.rate,
            state.swing ?? 50,
            beatStep++,
          );
          const { step, tieLength } = playbackStep(pattern, order, position);
          triggerStep(
            engine,
            part,
            mixer,
            state.effects,
            index,
            step,
            time,
            duration,
            tieLength,
            { random },
          );
          time += duration;
        }
        slot = (slot + 1) % chain.length;
      }
    }
  }
  return context.startRendering();
}

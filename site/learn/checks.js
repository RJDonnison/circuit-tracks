import { patternOrder, sceneDuration } from "../sequencer.js";

export const KICK = [1, 5, 9, 13];
export const BACKBEAT = [5, 13];
export const HATS = [3, 7, 11, 15];
export const stepIds = (steps) => steps.map((step) => `step:${step}`);
export const pattern = (state, track, slot = 0) =>
  state.parts[track].patterns[slot];
export const notes = (state, track, slot) => {
  const loop = pattern(state, track, slot);
  return loop.steps
    .slice(loop.start, loop.end + 1)
    .filter((step) => step.notes.length);
};
export const hits = (track, steps, slot) => (state) =>
  steps.every(
    (step) => pattern(state, track, slot).steps[step - 1].notes.length,
  );
export const signature = (loop) =>
  JSON.stringify(
    patternOrder(loop, () => 0).map((index) => loop.steps[index].notes),
  );
export const different =
  (track, a = 0, b = 1) =>
  (state) =>
    signature(pattern(state, track, a)) !== signature(pattern(state, track, b));
export const audible = (state, scene) =>
  scene.mutes.flatMap((muted, track) =>
    !muted &&
    scene.chains[track].some((slot) => notes(state, track, slot).length)
      ? [track]
      : [],
  );
export const moving =
  (track, slot = 0) =>
  (state) => {
    const loop = pattern(state, track, slot);
    const values = new Map();
    for (const step of loop.steps.slice(loop.start, loop.end + 1)) {
      for (const [dial, value] of Object.entries(step.macros)) {
        if (!values.has(dial)) values.set(dial, new Set());
        values.get(dial).add(value);
      }
    }
    return [...values.values()].some((dial) => dial.size > 1);
  };
export const seconds = (state) =>
  state.sceneChain.reduce((total, index) => {
    const scene = state.scenes[index];
    return (
      total +
      (scene
        ? sceneDuration(state.parts, scene.chains, state.bpm, state.swing)
        : 0)
    );
  }, 0);

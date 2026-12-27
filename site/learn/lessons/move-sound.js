import { KICK, moving } from "../checks.js";
import { dial, setNotes, source, wait } from "./shared.js";

export const bass = [
  [1, 48],
  [5, 48],
  [9, 55],
  [13, 51],
];
export const sweep = (length = 380) => [
  "record",
  "play",
  wait(280),
  dial(1, 0.18),
  wait(length),
  dial(1, 0.4),
  wait(length),
  dial(1, 0.72),
  wait(length),
  dial(1, 0.91),
  "record",
];

export default {
  id: "move-sound",
  title: "Move the sound",
  intro: "Record a dial move so the sound changes next time the pattern plays.",
  track: 0,
  start: (project) => setNotes(setNotes(project, 0, bass), 4, KICK),
  hardware:
    "With the pattern playing, press Record and turn a Macro. Press Record again to stop writing automation.",
  source: source("notes"),
  steps: [
    {
      say: "Select Synth 1 in Note view. Tap Record and Play, then move Macro 1 slowly while the notes play.",
      hint: "Move the dial across multiple steps, then turn Record off. Play stays on.",
      highlight: ["synth-1", "record", "play", "dial:1"],
      demo: [...sweep(), wait(5500)],
      check: (state) => moving(0)(state),
    },
    {
      say: "Turn Record off. Listen to a loop without touching the dial; the pattern makes the move for you.",
      highlight: ["record"],
      demo: [wait(4700)],
      check: (state) => state.playing && !state.recording && moving(0)(state),
    },
  ],
};

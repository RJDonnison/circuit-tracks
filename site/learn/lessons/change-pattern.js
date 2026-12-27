import { different, KICK, notes } from "../checks.js";
import { play, setNotes, source } from "./shared.js";

export const copyPattern = (lane, from, to) => [
  "duplicate",
  `pattern:${lane}:${from}`,
  `pattern:${lane}:${to}`,
];
export const chainPattern = (lane, from, to) => [
  "chain",
  `pattern:${lane}:${from}`,
  `pattern:${lane}:${to}`,
];

export default {
  id: "change-pattern",
  title: "Change the pattern",
  intro: "Make a second version of a loop, then play both in order.",
  start: (project) => setNotes(project, 4, KICK),
  hardware:
    "In Patterns, hold Duplicate and press a source pad, then its destination. Hold the first pattern and press the last to chain adjacent pads in the track column.",
  source: source("notes"),
  steps: [
    {
      say: "Open Patterns. Tap Duplicate, then Drum 1’s first and second pattern pads.",
      hint: "Drum 1 is the fifth column. Choose the top two pads in that column.",
      highlight: ["patterns", "duplicate", "pattern:5:1", "pattern:5:2"],
      demo: ["patterns", ...copyPattern(5, 1, 2)],
      check: (state) => notes(state, 4, 1).length > 0 && !different(4)(state),
    },
    {
      say: "Select pattern 2 and open Note. Add a kick near the end, or remove one for a gap.",
      hint: "Try adding step 16.",
      highlight: ["pattern:5:2", "note", "step:16"],
      demo: ["pattern:5:2", "note", "step:16"],
      check: (state) => different(4)(state) && notes(state, 4, 1).length > 0,
    },
    {
      say: "In Patterns, tap Chain patterns, then pads 1 and 2 in Drum 1’s column.",
      highlight: ["patterns", "chain", "pattern:5:1", "pattern:5:2"],
      demo: ["patterns", ...chainPattern(5, 1, 2)],
      check: (state) =>
        different(4)(state) && state.parts[4].chain.join() === "0,1",
    },
    play,
  ],
};

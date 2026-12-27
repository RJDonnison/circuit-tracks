import { HATS, KICK, notes, pattern } from "../checks.js";
import { enterNote, play, setNotes, source } from "./shared.js";

export default {
  id: "home-note",
  title: "Home note",
  intro:
    "Find a note that sounds like home, then write a line that comes back to it.",
  track: 0,
  start: (project) => setNotes(setNotes(project, 4, KICK), 6, HATS),
  hardware:
    "In Synth Note view, the bottom-left note is the root in a scale. Hold a step and tap a note pad to enter that note.",
  source: source("notes"),
  steps: [
    {
      say: "C is home. Tap Hold pad, step 1, and the bottom-left C3. Tap Hold pad again to let go.",
      hint: "The upper rows hold the timing; the bottom rows hold the pitches.",
      highlight: ["hold-pad", "step:1", "note:48"],
      demo: enterNote(1, 48),
      check: (state) =>
        pattern(state, 0).steps[0].notes.some(
          (note) => note % 12 === state.root,
        ),
    },
    {
      say: "Put a different note in the middle. End on any C to bring the line home.",
      hint: "Try G3 on step 7 and C3 on step 13. Release Hold pad between steps.",
      highlight: ["hold-pad", "step:7", "step:13", "note:55", "note:48"],
      demo: [...enterNote(7, 55), ...enterNote(13, 48)],
      check: (state) => {
        const line = notes(state, 0);
        const home = ({ notes }) =>
          notes.some((note) => note % 12 === state.root);
        return (
          line.length >= 3 &&
          home(line[0]) &&
          home(line.at(-1)) &&
          line.slice(1, -1).some((step) => !home(step))
        );
      },
    },
    play,
  ],
};

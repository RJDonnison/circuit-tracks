import { hits, KICK, stepIds } from "../checks.js";
import { play, source, wait } from "./shared.js";

export default {
  id: "first-beat",
  title: "Your first beat",
  intro: "Put a kick on the four beats and hear your first loop.",
  hardware: "Select Drum 1 and Note. The top two rows show the steps.",
  source: source("notes"),
  steps: [
    {
      say: "On Drum 1, tap steps 1, 5, 9 and 13. Each puts a kick on one beat.",
      hint: "Count the top two rows from left to right. Step 9 is the first pad in the second row.",
      highlight: ["drum-1", "note", ...stepIds(KICK)],
      demo: stepIds(KICK),
      check: hits(4, KICK),
    },
    play,
    {
      say: "Add one kick between the beats and listen to how the rhythm changes.",
      hint: "Try step 15. If playback is stopped, press Play.",
      highlight: ["step:15", "play"],
      demo: ["step:15", wait(4400)],
      check: (state) =>
        state.playing &&
        hits(4, KICK)(state) &&
        state.parts[4].patterns[0].steps
          .slice(0, 16)
          .some(
            (step, index) => !KICK.includes(index + 1) && step.notes.length,
          ),
    },
  ],
};

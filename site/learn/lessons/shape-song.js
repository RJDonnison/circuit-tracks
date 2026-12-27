import { audible, BACKBEAT, KICK } from "../checks.js";
import { play, saveScene, setNotes, source, wait } from "./shared.js";

export default {
  id: "shape-song",
  title: "Shape the song",
  intro: "Save a full section and a quieter one to different scene pads.",
  start: (project) => setNotes(setNotes(project, 4, KICK), 5, BACKBEAT),
  hardware:
    "In Mixer view, hold Shift and press a scene pad to store the current patterns and mutes.",
  source: source("mix"),
  steps: [
    {
      say: "Open Mixer. Tap Shift, then scene 1 to save the full loop. Turn Shift off.",
      hint: "Scene 1 is at the left of the third row.",
      highlight: ["mixer", "shift", "scene:1"],
      demo: ["mixer", ...saveScene(1)],
      check: (state) =>
        state.scenes[0] && audible(state, state.scenes[0]).length >= 2,
    },
    {
      say: "Mute one of the drums on the top row. Save the quieter loop to scene 2.",
      hint: "Try muting Drum 1, then tap Shift, scene 2, and Shift again.",
      highlight: ["mixer", "mute:5", "mute:6", "shift", "scene:2"],
      demo: ["mute:5", ...saveScene(2)],
      check: (state) => {
        const [full, quiet] = state.scenes;
        if (!full || !quiet) return false;
        const count = audible(state, quiet).length;
        return count > 0 && count < audible(state, full).length;
      },
    },
    play,
    {
      say: "Launch your full scene while it plays. Listen for the drum coming back on the next loop.",
      highlight: ["scene:1"],
      demo: ["scene:2", wait(2400), "scene:1", wait(4200)],
      check: (state) =>
        state.playing && (state.queuedScene === 0 || state.activeScene === 0),
    },
  ],
};

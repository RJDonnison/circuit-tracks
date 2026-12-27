import { resizePattern } from "../../sequencer.js";
import {
  audible,
  BACKBEAT,
  different,
  HATS,
  hits,
  KICK,
  moving,
  notes,
  pattern,
  seconds,
  stepIds,
} from "../checks.js";
import { bass, sweep } from "./move-sound.js";
import {
  dial,
  enterNote,
  play,
  saveScene,
  setNotes,
  source,
  wait,
} from "./shared.js";

const rules = [
  "Keep the tempo between 118 and 128 BPM.",
  "Kick on every beat; clap on beats 2 and 4.",
  "Choose your own hats, bass notes and chords.",
  "The intro and break leave space; the second drop changes the bass.",
  "Arrange 2–3 minutes of music and make two live changes.",
];
const sections = [
  "Intro",
  "Build",
  "Build",
  "Drop",
  "Drop",
  "Break",
  "Break",
  "Second drop",
  "Second drop",
  "Ending",
];
const chains = (first = 0) =>
  Array.from({ length: 8 }, () => [first, first + 1, first + 2, first + 3]);
const section = (mutes, first) => ({
  chains: chains(first),
  mutes: Array.from({ length: 8 }, (_, track) => mutes.includes(track)),
});
const houseBeat = (state) =>
  state.bpm >= 118 &&
  state.bpm <= 128 &&
  hits(4, KICK)(state) &&
  hits(5, BACKBEAT)(state);
const aTake = (project) => {
  for (const [lane, entries] of [
    [0, bass],
    [4, KICK],
    [5, BACKBEAT],
    [6, HATS],
  ])
    setNotes(project, lane, entries);
  return project;
};
const variate = (project) => {
  for (const part of project.parts) {
    const loop = part.patterns[0];
    loop.steps.splice(16, 16, ...structuredClone(loop.steps.slice(0, 16)));
    resizePattern(loop, 32);
    for (let slot = 1; slot < 8; slot++)
      part.patterns[slot] = structuredClone(loop);
  }
  return project;
};
const variedTake = (project) => {
  variate(aTake(project));
  setNotes(project, 6, [16], 3);
  pattern(project, 4, 4).steps[0].notes = [];
  return setNotes(project, 0, [[7, 55]], 4);
};
const giveSections = (project) => {
  project.scenes = [
    null,
    section([0]),
    section([0]),
    section([]),
    section([]),
    section([4, 5], 4),
    null,
    section([], 4),
    section([], 4),
    section([0, 5]),
    ...Array(6).fill(null),
  ];
  for (const [lane, part] of project.parts.entries()) {
    part.chain = chains()[lane];
    project.channels[lane].muted = [0, 5].includes(lane);
  }
  return project;
};
const withSections = (project) => {
  giveSections(variedTake(project));
  project.scenes[0] = section([0, 5]);
  project.scenes[6] = section([4, 5], 4);
  return project;
};
const withMovement = (project) => {
  withSections(project);
  for (const slot of [3, 7]) {
    pattern(project, 0, slot).steps[0].macros[0] = 0.2;
    pattern(project, 0, slot).steps[9].macros[0] = 0.8;
  }
  return project;
};
const withChain = (project) => {
  withMovement(project);
  project.sceneChain = sections.map((_, index) => index);
  return project;
};
const quiet = (index) => (state) =>
  Boolean(
    state.scenes[index] &&
    audible(state, state.scenes[index]).length > 0 &&
    audible(state, state.scenes[index]).length <
      audible(state, state.scenes[3]).length,
  );
const arrangement = (state) =>
  state.sceneChain.join() === "0,1,2,3,4,5,6,7,8,9" &&
  seconds(state) >= 120 &&
  seconds(state) <= 180;
const buildSweep = (slot) => [
  "patterns",
  ...(slot === 8 ? ["octave-up"] : []),
  `pattern:1:${slot}`,
  "note",
  ...sweep(),
  wait(2400),
  "play",
];
const exportDemo = [{ export: true }];

export default {
  id: "house",
  title: "House",
  intro: "Turn a four-on-the-floor loop into an 80-bar track, then perform it.",
  rules,
  parts: [
    {
      id: "house-loop",
      title: "Main loop",
      hardware:
        "Drum Note view uses the top two rows for steps. To add a bass note on Circuit Tracks, hold a step and press a pitch pad.",
      source: source("notes"),
      steps: [
        {
          say: "Put a kick on each beat: steps 1, 5, 9 and 13 on Drum 1.",
          highlight: ["drum-1", ...stepIds(KICK)],
          demo: stepIds(KICK),
          check: hits(4, KICK),
        },
        {
          say: "Tap Drum 2. Put a clap on beats 2 and 4, on steps 5 and 13.",
          highlight: ["drum-2", ...stepIds(BACKBEAT)],
          demo: ["drum-2", ...stepIds(BACKBEAT)],
          check: houseBeat,
        },
        {
          say: "Add at least four hats on Drum 3. Offbeats give the kick some room.",
          hint: "Try steps 3, 7, 11 and 15.",
          highlight: ["drum-3", ...stepIds(HATS)],
          demo: ["drum-3", ...stepIds(HATS)],
          check: (state) => notes(state, 6).length >= 4,
        },
        {
          say: "On Synth 1, hold steps and add pitches. Give the loop at least three bass notes.",
          hint: "Try C3 on 1 and 5, then G3 on 9. Tap Hold pad again to release each step.",
          highlight: ["synth-1", "hold-pad", "note:48", "note:55"],
          demo: [
            "synth-1",
            ...bass.flatMap(([step, pitch]) => enterNote(step, pitch)),
          ],
          check: (state) => notes(state, 0).length >= 3,
        },
        play,
      ],
    },
    {
      id: "house-variations",
      title: "Variations",
      start: (project) => variate(aTake(project)),
      prepare: variate,
      hardware:
        "Each column in Patterns belongs to a track. Use the up arrow to see pattern slots 5–8.",
      source: source("notes"),
      ideas:
        "Use a cluster of late hats as a fill. Leave the downbeat out once, then bring it back. Try a higher note for the second drop.",
      steps: [
        {
          say: "In Patterns, choose Drum 3’s fourth pad. Return to Note and change the hats to make a fill.",
          hint: "Try adding step 16 or removing steps 11 and 15.",
          highlight: ["patterns", "pattern:7:4", "note", "step:16"],
          demo: ["patterns", "pattern:7:4", "note", "step:16"],
          check: different(6, 0, 3),
        },
        {
          say: "In Patterns, tap ▲. Select Drum 1’s fifth pattern and remove a kick in Note view.",
          highlight: ["patterns", "octave-up", "pattern:5:5", "note", "step:1"],
          demo: ["patterns", "octave-up", "pattern:5:5", "note", "step:1"],
          check: (state) =>
            different(4, 0, 4)(state) &&
            notes(state, 4, 4).length < notes(state, 4).length,
        },
        {
          say: "In the same bank, choose Synth 1’s fifth pattern. Add, move or change a bass note.",
          highlight: [
            "patterns",
            "octave-up",
            "pattern:1:5",
            "note",
            "hold-pad",
            "step:7",
            "note:55",
          ],
          demo: ["patterns", "pattern:1:5", "note", ...enterNote(7, 55)],
          check: (state) =>
            different(0, 0, 4)(state) && notes(state, 0, 4).length > 0,
        },
        play,
      ],
    },
    {
      id: "house-sections",
      title: "Sections",
      start: (project) => giveSections(variedTake(project)),
      prepare: giveSections,
      hardware:
        "Mixer’s top row mutes tracks. Hold Shift while pressing a scene pad to save an arrangement.",
      source: source("mix"),
      ideas:
        "The ten scenes cover the intro, build, drop, break, second drop and ending. Double pads give longer sections room to breathe.",
      steps: [
        {
          say: "Open Mixer. The intro starts with kick and hats. Save it to scene 1 with Shift.",
          highlight: ["mixer", "shift", "scene:1"],
          demo: ["mixer", ...saveScene(1)],
          check: quiet(0),
        },
        {
          say: "Launch scene 6, the kick-free break. Save a second break scene to pad 7 with Shift.",
          hint: "You can mute other tracks too. Leave at least one audible part.",
          highlight: ["scene:6", "shift", "scene:7"],
          demo: ["scene:6", ...saveScene(7)],
          check: quiet(6),
        },
        {
          say: "Launch scene 8 and press Play. Hear the bass variation in your second drop.",
          highlight: ["scene:8", "play"],
          demo: ["scene:8", "play", wait(5500)],
          check: (state) =>
            state.playing &&
            state.activeScene === 7 &&
            different(0, 0, 4)(state),
        },
      ],
    },
    {
      id: "house-movement",
      title: "Movement",
      track: 0,
      start: withSections,
      hardware:
        "Record a Macro move in the pattern before the section change. Circuit Tracks stores the moves in the pattern.",
      source: source("notes"),
      ideas:
        "Open the filter to build tension. A shallow, slow move works just as well as a dramatic one.",
      steps: [
        {
          say: "Select Synth 1’s fourth pattern. In Note view, record a slow Macro 1 sweep.",
          hint: "Press Record and Play, move Macro 1 over several steps, then stop recording and stop playback.",
          highlight: [
            "patterns",
            "pattern:1:4",
            "note",
            "record",
            "play",
            "dial:1",
          ],
          demo: buildSweep(4),
          check: (state) =>
            moving(0, 3)(state) && !state.playing && !state.recording,
        },
        {
          say: "Open the upper Patterns bank and select Synth 1’s eighth pattern. Record a different sweep.",
          hint: "Try moving Macro 1 in the other direction.",
          highlight: [
            "patterns",
            "octave-up",
            "pattern:1:8",
            "note",
            "record",
            "play",
            "dial:1",
          ],
          demo: buildSweep(8).map((action) =>
            action.dial === 1
              ? dial(1, Math.round((1 - action.value) * 100) / 100)
              : action,
          ),
          check: (state) => moving(0, 7)(state) && !state.recording,
        },
      ],
    },
    {
      id: "house-arrange",
      title: "Arrange",
      start: withMovement,
      hardware:
        "In Mixer, hold the first scene pad and press the last to chain all neighbouring scenes. WAV export is a Groove feature.",
      source: source("mix"),
      steps: [
        {
          say: "In Mixer, tap Chain scenes, then the first and tenth scene pads. This plays the entire arrangement.",
          hint: "The tenth scene is the second pad in the bottom row.",
          highlight: ["mixer", "chain", "scene:1", "scene:10"],
          demo: ["mixer", "chain", "scene:1", "scene:10"],
          check: arrangement,
        },
        {
          say: "Export your scene chain as a stereo WAV. You’ve arranged around two and a half minutes of music.",
          highlight: ["learn-export"],
          demo: exportDemo,
          check: (state) => arrangement(state) && state.exported,
        },
        play,
      ],
    },
    {
      id: "house-perform",
      title: "Perform",
      start: withChain,
      hardware:
        "Use the Mixer mute pads and scene pads during playback. Groove’s Record WAV button captures the mix.",
      source: source("mix"),
      ideas:
        "Mute the kick for a phrase or jump straight into the second drop. To keep a take, arm Record WAV before pressing Play.",
      steps: [
        {
          say: "Open Mixer and press Play. Watch the scene pads to see which section is running.",
          highlight: ["mixer", "play"],
          demo: ["mixer", "play", wait(4800)],
          check: (state) => state.playing && state.mode === "Mixer",
        },
        {
          say: "While playing, launch a new scene or mute a track. Make at least two changes.",
          hint: "Try scene 4, then mute the kick on Drum 1. Listen for the scene to begin at the end of the loop.",
          highlight: ["scene:4", "scene:8", "mute:5", "mute:6"],
          demo: ["scene:4", wait(4500), "mute:5", wait(6500)],
          check: (state) => state.playing && state.performanceChanges >= 2,
        },
      ],
    },
  ],
};

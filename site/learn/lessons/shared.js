export const guide = {
  notes: "26207128061458-Using-Circuit-Tracks-Synths-MIDI-Tracks-and-Drums",
  mix: "26207162799506-Mixing-and-performing-on-your-Circuit-Tracks",
};
export const source = (article) =>
  `https://userguides.novationmusic.com/hc/en-gb/articles/${guide[article]}`;
export const wait = (ms) => ({ wait: ms });
export const dial = (index, value) => ({ dial: index, value });
export const track = (name) => name.toLowerCase().replace(" ", "-");
export const play = {
  say: "Press Play and listen to the loop.",
  highlight: ["play"],
  demo: ["play", wait(4800)],
  check: (state) => state.playing,
};
export const setNotes = (project, lane, entries, slot = 0) => {
  for (const [step, note = 0] of entries.map((entry) =>
    Array.isArray(entry) ? entry : [entry],
  ))
    project.parts[lane].patterns[slot].steps[step - 1].notes = [note];
  return project;
};
export const enterNote = (step, pitch) => [
  "hold-pad",
  `step:${step}`,
  `note:${pitch}`,
  "hold-pad",
];
export const saveScene = (number) => ["shift", `scene:${number}`, "shift"];

const panel = document.querySelector(".instrument");
const tracks = [
  "Synth 1",
  "Synth 2",
  "MIDI 1",
  "MIDI 2",
  "Drum 1",
  "Drum 2",
  "Drum 3",
  "Drum 4",
];
const colors = [
  "#d1a5f2",
  "#9cdcc0",
  "#94baf2",
  "#8cdae0",
  "#edbd7c",
  "#edbd7c",
  "#edbd7c",
  "#edbd7c",
];

function key([label, secondary, style]) {
  const element = document.createElement("span");
  element.className = style ? `key ${style}` : "key";
  element.append(label);
  if (secondary) {
    const detail = document.createElement("small");
    detail.textContent = secondary;
    element.append(detail);
  }
  return element;
}

const encoders = [
  "Volume",
  "1 Osc",
  "2 Osc Mod",
  "3 Amp Env",
  "4 Filter Env",
  "5 Cutoff",
  "6 Res",
  "7 Mod",
  "8 FX",
  "Filter",
];
for (const [index, label] of encoders.entries()) {
  const encoder = document.createElement("div");
  encoder.className = `encoder${index % 2 ? " lower" : ""}${index === 0 || index === 9 ? " master" : ""}`;
  const dial = document.createElement("i");
  dial.className = "dial";
  const caption = document.createElement("span");
  caption.textContent = label;
  encoder.append(dial, caption);
  document.querySelector(".encoders").append(encoder);
}

const banks = {
  ".utility": [
    ["Scales"],
    ["▼"],
    ["▲"],
    ["1–16"],
    ["Tempo", "Tap"],
    ["Clear", "Click"],
    ["Duplicate", "Mutate"],
    ["Save", "Setup"],
    ["Projects", "Packs"],
    ["Shift"],
  ],
  ".left-rail": [
    ["Preset"],
    ["Note", "Expand"],
    ["Velocity", "Fixed"],
    ["Gate", "Micro Step"],
    ["Pattern", "Probability"],
  ],
  ".right-rail": [
    ["Patterns", "View Lock"],
    ["Mixer"],
    ["FX", "Side Chain"],
    ["●", "Quantise", "record"],
    ["▶", "", "play"],
  ],
  ".tracks": tracks.map((label, index) => [
    label,
    "",
    index === 0 ? "active" : "",
  ]),
};
for (const [selector, controls] of Object.entries(banks)) {
  document.querySelector(selector).append(...controls.map(key));
}

const views = {
  note: {
    control: "Note",
    readout: "Synth 1 / Note",
    description:
      "Note · Steps 1–16 above, two octaves of scale pads below. White marks the playhead.",
  },
  patterns: {
    control: "Patterns",
    readout: "Patterns / Bank 1",
    description:
      "Patterns · Eight track columns with four slots each on this page. Bright pads mark the selected patterns.",
  },
  mixer: {
    control: "Mixer",
    readout: "Mixer / Scene 3",
    description:
      "Mixer · Track mutes on top and 16 scenes below. Scene 3 is active; scene 5 is queued.",
  },
};

function padState(view, index) {
  const track = index % 8;
  const row = Math.floor(index / 8);
  if (view === "patterns") {
    const selected = [0, 1, 0, 0, 2, 0, 0, 1][track] === row;
    return [row + 1, selected ? "track selected" : "track"];
  }
  if (view === "mixer") {
    if (row === 0)
      return [
        track === 3 ? "Mute" : "On",
        track === 3 ? "dim" : "track selected",
      ];
    if (row === 1) return ["", "dim"];
    const scene = index - 15;
    return [
      scene,
      { 3: "scene selected", 5: "scene queued" }[scene] ??
        (scene < 7 ? "scene" : "dim"),
    ];
  }
  if (index < 16) {
    const state =
      index === 4 ? "cursor" : [0, 7, 10, 14].includes(index) ? "hit" : "step";
    return [index + 1, state];
  }
  const notes = ["C", "D", "E♭", "F", "G", "A♭", "B♭", "C"];
  return [notes[track], track === 0 || track === 7 ? "root" : "note"];
}

function render() {
  const direction = document.querySelector('[name="direction"]:checked').value;
  const view = document.querySelector('[name="view"]:checked').value;
  panel.dataset.direction = direction;
  document.querySelector(".readout").hidden = direction !== "readout";
  document.querySelector("#readout-view").textContent = views[view].readout;
  document.querySelector("#view-description").textContent =
    views[view].description;
  for (const control of document.querySelectorAll(
    ".left-rail .key, .right-rail .key",
  )) {
    control.classList.toggle(
      "active",
      control.firstChild.textContent === views[view].control,
    );
  }
  const pads = Array.from({ length: 32 }, (_, index) => {
    const pad = document.createElement("span");
    const [label, state] = padState(view, index);
    pad.className = `pad ${state}`;
    pad.textContent = label;
    pad.style.setProperty("--track", colors[index % 8]);
    return pad;
  });
  document.querySelector(".pads").replaceChildren(...pads);
}

for (const control of document.querySelectorAll(".choices input")) {
  control.addEventListener("change", render);
}
render();

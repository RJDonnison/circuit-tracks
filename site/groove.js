import { GrooveAudio, drums } from "./audio.js";
import {
  newSession,
  noteAt,
  noteName,
  toggleStep,
  tracks,
  Transport,
} from "./sequencer.js";

const parts = newSession();
const controls = new Map();
const pads = [];
const encoders = [];
const status = document.querySelector("#view-description");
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
const modes = {
  Note: "Steps above, playable notes or drums below.",
  Mixer: "Tap a track pad to mute or unmute it.",
  Scales: "Choose a scale for the note pads.",
};
const scales = {
  Minor: [0, 2, 3, 5, 7, 8, 10],
  Major: [0, 2, 4, 5, 7, 9, 11],
  Pentatonic: [0, 3, 5, 7, 10],
  Chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};
let mode = "Note";
let track = 0;
let octave = -1;
let scaleName = "Minor";
let cursor = -1;
let recording = false;
let starting = false;
let audio;
let transport;
let volume = 0.72;
let filter = 1;
let bpm = 124;

function report(message) {
  status.textContent = message;
}

async function enableAudio() {
  if (!audio) {
    audio = new GrooveAudio(new AudioContext({ latencyHint: "interactive" }));
    transport = new Transport(audio, (step, time, duration) => {
      parts.forEach((part, index) => {
        if (!part.muted)
          audio.trigger(
            index,
            part.steps[step],
            time,
            duration * 0.77,
            part.settings,
            true,
          );
      });
    });
    applyMaster();
  }
  await audio.resume();
}

function applyMaster() {
  if (!audio) return;
  const now = audio.context.currentTime;
  audio.output.gain.setTargetAtTime(volume, now, 0.015);
  audio.filter.frequency.setTargetAtTime(150 * 133 ** filter, now, 0.015);
}

async function play() {
  if (starting) return;
  if (transport?.timer) {
    transport.stop();
    cursor = -1;
    render();
    report("Stopped.");
    return;
  }
  starting = true;
  try {
    await enableAudio();
    transport.bpm = bpm;
    transport.start();
    report("Playing. Space stops playback.");
    render();
    requestAnimationFrame(follow);
  } catch {
    report("Audio could not start. Press Play to retry.");
  } finally {
    starting = false;
  }
}

function follow() {
  if (!transport?.timer) return;
  const next = transport.cursor();
  if (next !== undefined && next !== cursor) {
    if (mode === "Note" && cursor >= 0)
      pads[cursor].classList.remove("cursor", "recording");
    cursor = next;
    if (mode === "Note")
      pads[cursor].classList.add("cursor", ...(recording ? ["recording"] : []));
  }
  requestAnimationFrame(follow);
}

async function audition(index, note) {
  const part = parts[index];
  part.note = note;
  if (recording && cursor >= 0) {
    const notes = part.steps[cursor];
    if (!notes.includes(note)) part.steps[cursor] = [...notes, note].slice(-6);
    render();
  }
  try {
    await enableAudio();
    audio.trigger(
      index,
      [note],
      audio.context.currentTime + 0.004,
      0.2,
      part.settings,
      false,
    );
  } catch {
    report("Audio could not start. Tap a playable pad to retry.");
  }
}

function chooseMode(next) {
  mode = next;
  render();
  report(modes[mode]);
}

function changeTrack(index) {
  track = index;
  render();
}

function pressPad(index) {
  if (mode === "Mixer" && index < 8) {
    parts[index].muted = !parts[index].muted;
    render();
  } else if (mode === "Scales" && index < Object.keys(scales).length) {
    scaleName = Object.keys(scales)[index];
    render();
  } else if (mode === "Note") {
    if (index < 16) {
      toggleStep(parts[track], index, track < 4 ? parts[track].note : 0);
      render();
    } else if (track < 4) {
      void audition(track, noteAt(index - 16, octave, scales[scaleName]));
    } else if (index < 20) {
      changeTrack(index - 12);
      void audition(track, 0);
    }
  }
}

function control(container, name, label, action, secondary = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "key";
  button.textContent = label;
  button.setAttribute("aria-label", name);
  if (secondary) {
    const sub = document.createElement("small");
    sub.textContent = secondary;
    button.append(sub);
  }
  button.disabled = !action;
  if (action) button.addEventListener("click", action);
  document.querySelector(container).append(button);
  controls.set(name, button);
  return button;
}

for (const [index, label] of [
  "Volume",
  "1 Osc",
  "2 Osc Mod",
  "3 Amp Env",
  "4 Release",
  "5 Cutoff",
  "6 Res",
  "7 Mod",
  "8 FX",
  "Filter",
].entries()) {
  const encoder = document.createElement("label");
  encoder.className = `encoder${index % 2 ? " lower" : ""}${index === 0 || index === 9 ? " master" : ""}`;
  const dial = document.createElement("i");
  dial.className = "dial";
  const input = document.createElement("input");
  input.type = "range";
  input.min = "0";
  input.max = "1";
  input.step = "0.01";
  input.disabled = index === 7 || index === 8;
  const caption = document.createElement("span");
  caption.textContent = label;
  encoder.append(dial, input, caption);
  input.addEventListener("input", () => {
    const value = Number(input.value);
    if (index === 0) volume = value;
    else if (index === 9) filter = value;
    else parts[track].settings[index - 1] = value;
    dial.style.rotate = `${value * 270 - 135}deg`;
    applyMaster();
  });
  document.querySelector(".encoders").append(encoder);
  encoders.push({ dial, input });
}

const utility = ".utility";
control(utility, "Scales", "Scales", () => chooseMode("Scales"));
control(utility, "Octave down", "▼", () => {
  octave = Math.max(-3, octave - 1);
  render();
});
control(utility, "Octave up", "▲", () => {
  octave = Math.min(2, octave + 1);
  render();
});
control(utility, "Step page", "1–16");
const tempoButton = control(utility, "Tempo", "Tempo", () => {
  const field = document.querySelector(".tempo-field");
  field.hidden = !field.hidden;
  if (!field.hidden) document.querySelector("#tempo").focus();
});
control(utility, "Clear track steps", "Clear", () => {
  parts[track].steps.forEach((_, index, steps) => {
    steps[index] = [];
  });
  render();
  report(`${tracks[track]} cleared.`);
});
control(utility, "Duplicate", "Duplicate", null, "Mutate");
control(utility, "Save", "Save", null, "Setup");
control(utility, "Projects", "Projects", null, "Packs");
control(utility, "Shift", "Shift");

control(".left-rail", "Preset", "Preset");
control(".left-rail", "Note", "Note", () => chooseMode("Note"), "Expand");
control(".left-rail", "Velocity", "Velocity");
control(".left-rail", "Gate", "Gate", null, "Micro Step");
control(".left-rail", "Pattern settings", "Pattern", null, "Probability");
control(".right-rail", "Patterns", "Patterns", null, "View Lock");
control(".right-rail", "Mixer", "Mixer", () => chooseMode("Mixer"));
control(".right-rail", "Effects", "FX", null, "Side Chain");
control(".right-rail", "Record", "●", () => {
  recording = !recording;
  render();
}).classList.add("record");
control(".right-rail", "Play", "▶", play).classList.add("play");
tracks.forEach((label, index) =>
  control(".tracks", label, label, () => changeTrack(index)),
);

for (let index = 0; index < 32; index++) {
  const pad = document.createElement("button");
  pad.type = "button";
  pad.addEventListener("click", (event) => {
    if (!pad.dataset.direct || event.detail === 0) pressPad(index);
  });
  pad.addEventListener("pointerdown", (event) => {
    if (pad.dataset.direct && event.button === 0) pressPad(index);
  });
  document.querySelector(".pads").append(pad);
  pads.push(pad);
}

function paintPad(
  index,
  text,
  label,
  style,
  { pressed, direct = false, disabled = false } = {},
) {
  const pad = pads[index];
  pad.className = `pad ${style}`;
  pad.textContent = text;
  pad.setAttribute("aria-label", label);
  if (pressed === undefined) pad.removeAttribute("aria-pressed");
  else pad.setAttribute("aria-pressed", pressed);
  pad.disabled = disabled;
  if (direct) pad.dataset.direct = "yes";
  else delete pad.dataset.direct;
}

function setActive(name, active) {
  const button = controls.get(name);
  button.classList.toggle("active", active);
  button.setAttribute("aria-pressed", active);
}

function render() {
  const part = parts[track];
  const playing = Boolean(transport?.timer);
  for (const name of Object.keys(modes)) setActive(name, mode === name);
  setActive("Play", playing);
  setActive("Record", recording);
  tracks.forEach((name, index) => setActive(name, index === track));
  document.querySelector("#readout-view").textContent =
    `${tracks[track]} / ${mode === "Scales" ? scaleName : mode}`;
  encoders.forEach(({ dial, input }, index) => {
    const value =
      index === 0
        ? volume
        : index === 9
          ? filter
          : (part.settings[index - 1] ?? 0);
    input.value = value;
    dial.style.rotate = `${value * 270 - 135}deg`;
  });
  for (let index = 0; index < 32; index++) {
    const pad = pads[index];
    if (mode === "Mixer" && index < 8) {
      pad.style.setProperty("--track", colors[index]);
      paintPad(
        index,
        shortTrack(index),
        `Mute ${tracks[index]}`,
        `track ${parts[index].muted ? "" : "selected"}`,
        { pressed: parts[index].muted },
      );
    } else if (mode === "Scales" && index < Object.keys(scales).length) {
      const name = Object.keys(scales)[index];
      paintPad(
        index,
        name,
        name,
        `scene ${scaleName === name ? "selected" : ""}`,
        { pressed: scaleName === name },
      );
    } else if (mode === "Note" && index < 16) {
      const hit = part.steps[index].length > 0;
      const playhead =
        cursor === index ? ` cursor${recording ? " recording" : ""}` : "";
      paintPad(
        index,
        index + 1,
        `Step ${index + 1}`,
        `step${hit ? " hit" : ""}${playhead}`,
        { pressed: hit },
      );
    } else if (mode === "Note" && track < 4) {
      const note = noteAt(index - 16, octave, scales[scaleName]);
      paintPad(
        index,
        noteName(note),
        `Play ${noteName(note)}`,
        `note${note % 12 === 0 ? " root" : ""}`,
        { direct: true },
      );
    } else if (mode === "Note" && index < 20) {
      const drum = index - 16;
      pad.style.setProperty("--track", colors[drum + 4]);
      paintPad(
        index,
        drums[drum],
        `Play ${drums[drum]}`,
        `track ${track === drum + 4 ? "selected" : ""}`,
        { direct: true },
      );
    } else {
      paintPad(index, "", "Unused pad", "dim", { disabled: true });
    }
  }
}

function shortTrack(index) {
  return `${index < 2 ? "S" : index < 4 ? "M" : "D"}${index < 4 ? (index % 2) + 1 : index - 3}`;
}

const tempo = document.querySelector("#tempo");
tempoButton.setAttribute("aria-controls", "tempo-field");
tempoButton.setAttribute("aria-expanded", "false");
tempoButton.addEventListener("click", () =>
  tempoButton.setAttribute("aria-expanded", !tempo.closest("label").hidden),
);
tempo.addEventListener("input", () => {
  if (!tempo.value || !tempo.validity.valid) return;
  bpm = Number(tempo.value);
  document.querySelector("#bpm").textContent = bpm;
  if (transport) transport.bpm = bpm;
});
tempo.addEventListener("change", () => {
  if (!tempo.value || !tempo.validity.valid) tempo.value = bpm;
});
document.addEventListener("keydown", (event) => {
  if (
    event.code === "Space" &&
    !event.repeat &&
    !event.target.closest(
      "button, input, textarea, select, a, [contenteditable]",
    )
  ) {
    event.preventDefault();
    void play();
  }
});
render();

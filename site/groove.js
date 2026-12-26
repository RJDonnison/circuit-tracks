import { GrooveAudio } from "./audio.js";
import { mountCapture } from "./capture.js";
import { mountPlayers } from "./players.js";
import { demoNames, demoProject, soundManifest } from "./library.js";
import { mountLessons } from "./learn.js";
import { customSampleCount, importSample } from "./samples.js";
import { defaultChannel, defaultEffects, roomNames } from "./mix.js";
import {
  backupBlob,
  download,
  readBackup,
  readProject,
  validProject,
  wav,
  writeProject,
} from "./projects.js";
import {
  drumMacros,
  filters,
  makePatch,
  modulation,
  packNames,
  patchCount,
  patchName,
  sampleCount,
  sampleNames,
  synthMacros,
  voiceModes,
  waves,
} from "./sounds.js";
import {
  newSession,
  noteAt,
  noteName,
  patternOrder,
  playbackStep,
  stepDuration,
  sceneDuration,
  emptyStep,
  newPattern,
  directions,
  tracks,
  Transport,
} from "./sequencer.js";

const parts = newSession();
const controls = new Map();
const pads = [];
const grid = document.querySelector(".pads");
const noteKeys = "asdfghjkzxcvbnm,";
const performanceShortcuts = document.querySelector("#performance-shortcuts");
const main = document.querySelector("main");
const toolButtons = [...document.querySelectorAll(".tool-switcher button")];
const layoutChoices = [
  ...document.querySelectorAll('[name="workspace-layout"]'),
];
const closeToolButton = document.querySelector("#close-tool");
const viewTool = document.querySelector("#view-tool");
let activeTool = null;
let toolOpener = null;

function openTool(id, opener, focus) {
  activeTool = id;
  toolOpener = opener;
  closeToolButton.hidden = !id;
  for (const button of toolButtons) {
    const panelId = button.getAttribute("aria-controls");
    document.getElementById(panelId).hidden = panelId !== id;
    button.setAttribute("aria-expanded", panelId === id);
  }
  if (id && opener)
    (focus ?? document.getElementById(id).querySelector("h2")).focus();
}

function closeTool() {
  const opener =
    toolOpener ??
    toolButtons.find(
      (button) => button.getAttribute("aria-controls") === activeTool,
    );
  openTool(null);
  opener?.focus();
}

function setLayout(layout) {
  main.dataset.layout = layout;
  for (const choice of layoutChoices) choice.checked = choice.value === layout;
  if (layout === "sidebar" && !activeTool) openTool("mix-tools");
}

const reviewURL = new URL(location.href);
setLayout(reviewURL.searchParams.get("layout") === "dock" ? "dock" : "sidebar");
for (const choice of layoutChoices) {
  choice.addEventListener("change", () => {
    setLayout(choice.value);
    reviewURL.searchParams.set("layout", choice.value);
    history.replaceState(history.state, "", reviewURL);
  });
}
for (const button of toolButtons) {
  button.addEventListener("click", () => {
    const id = button.getAttribute("aria-controls");
    if (id === activeTool) closeTool();
    else openTool(id, button);
  });
}
closeToolButton.addEventListener("click", closeTool);
viewTool.addEventListener("click", () => {
  openTool(viewTool.getAttribute("aria-controls"), viewTool);
});
document
  .querySelector(".workspace-tools")
  .addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      !event.defaultPrevented &&
      !event.target.closest("input, select, textarea, video")
    )
      closeTool();
  });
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
  Mixer:
    "Mute tracks on the top row. Use the bottom two rows to launch scenes. Shift + scene saves it; Clear + scene deletes it.",
  FX: "Choose one of 16 delays or 8 reverbs. Set sends in Mixer & effects.",
  Sidechain:
    "Choose a drum track to trigger ducking. Set the amount for each track in Mixer & effects.",
  Scales: "Choose a root on the upper pads and a scale on the lower pads.",
  Expanded: "All pads play notes. Press Shift and Note to return.",
  Patterns:
    "Select a pattern. With Shift lit, select an endpoint to chain from the selected pattern.",
  "Pattern settings":
    "Choose a start and end step. The lower rows set direction and sync rate.",
  Velocity: "Pick a step in the top rows, then set its velocity.",
  Gate: "Pick a step above, then set note length or a tie below.",
  Microstep:
    "Pick a step above. Set one of six offsets or a drum retrigger below.",
  Probability: "Pick a step above, then set its chance of playing.",
  Preset: "Choose a sound. Use the page key for more sounds in this pack.",
  "Sample Flip":
    "Pick a step above and assign a sample below. Use the page key for more samples.",
};
const stepModes = new Set([
  "Note",
  "Velocity",
  "Gate",
  "Microstep",
  "Probability",
  "Pattern settings",
  "Sample Flip",
]);
const rateLabels = ["¼", "¼T", "⅛", "⅛T", "1/16", "1/16T", "1/32", "1/64"];
const scales = {
  Minor: [0, 2, 3, 5, 7, 8, 10],
  Major: [0, 2, 4, 5, 7, 9, 11],
  Dorian: [0, 2, 3, 5, 7, 9, 10],
  Phrygian: [0, 1, 3, 5, 7, 8, 10],
  Mixolydian: [0, 2, 4, 5, 7, 9, 10],
  "Melodic minor": [0, 2, 3, 5, 7, 9, 11],
  "Harmonic minor": [0, 2, 3, 5, 7, 8, 11],
  "Bebop Dorian": [0, 2, 3, 4, 5, 7, 9, 10],
  Blues: [0, 3, 5, 6, 7, 10],
  Pentatonic: [0, 3, 5, 7, 10],
  "Major pentatonic": [0, 2, 4, 7, 9],
  Lydian: [0, 2, 4, 6, 7, 9, 11],
  "Whole tone": [0, 2, 4, 6, 8, 10],
  Hirajoshi: [0, 2, 3, 7, 8],
  "Hungarian minor": [0, 2, 3, 6, 7, 8, 11],
  Chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};
const scaleChoices = Object.keys(scales);
const pitchNames = Array.from({ length: 12 }, (_, root) =>
  noteName(60 + root).slice(0, -1),
);
let mode = "Note";
let track = 0;
let octave = -1;
let scaleName = "Minor";
let root = 0;
let cursor = null;
let recording = false;
let quantized = true;
let shifted = false;
let fixed = false;
let viewLock = false;
let stepPage = 0;
let patternPage = 0;
let soundPage = 0;
let pack = 0;
let samples = Array(customSampleCount).fill(null);
let selectedStep = 0;
let focusedPad = 0;
let slots = Array(8).fill(0);
let copying = false;
let clearing = false;
let startPoint = null;
let transportRevision = 0;
let starting = false;
let audio;
let transport;
let volume = 0.72;
let filter = 0.5;
let bpm = 124;
let swing = 50;
let metronome = false;
const tempoTaps = [];
const channels = Array.from({ length: 10 }, defaultChannel);
const effects = defaultEffects();
const scenes = Array(16).fill(null);
let activeScene = null;
let queuedScene = null;
let sceneChain = [];
let choosingScenes = false;
let firstScene = null;
const chainButton = document.querySelector("#chain-scenes");

chainButton.addEventListener("click", () => {
  choosingScenes = !choosingScenes;
  firstScene = null;
  report(
    choosingScenes
      ? "Choose the first saved scene, then the last."
      : "Scene selection cancelled.",
  );
  render();
});

function applyMix(time) {
  if (!audio) return;
  for (const [index, state] of channels.entries()) {
    audio.mix.setChannel(index, state, time);
  }
}

function pump(index, time) {
  if (index === effects.source)
    audio.mix.pump(
      channels.map((channel) => channel.duck),
      index,
      time,
    );
}

function launchScene(index, time) {
  const scene = scenes[index];
  if (!scene) return;
  for (const [track, part] of parts.entries()) {
    part.chain = scene.chains[track].slice();
    part.queued = null;
    slots[track] = part.chain[0];
    channels[track].muted = scene.mutes[track];
  }
  applyMix(time);
  activeScene = index;
  queuedScene = null;
}

function nextChainedScene(time) {
  const next = (sceneChain.indexOf(activeScene) + 1) % sceneChain.length;
  launchScene(sceneChain[next], time);
}

function queueScene(index) {
  if (transport)
    transport.afterCycle = sceneChain.length > 1 ? nextChainedScene : null;
  if (transport?.timer) {
    queuedScene = index;
    transport.boundary = (time) => launchScene(index, time);
  } else launchScene(index);
}

function selectScene(index) {
  if (clearing) {
    scenes[index] = null;
    clearing = false;
    if (activeScene === index) activeScene = null;
    if (queuedScene === index) {
      transport.boundary = null;
      queuedScene = null;
    }
    if (sceneChain.includes(index)) {
      sceneChain = [];
      if (transport) transport.afterCycle = null;
    }
    report(`Scene ${index + 1} cleared.`);
  } else if (shifted) {
    scenes[index] = {
      chains: parts.map((part) => part.chain.slice()),
      mutes: channels.slice(0, 8).map((channel) => channel.muted),
    };
    report(`Scene ${index + 1} saved.`);
  } else if (choosingScenes) {
    if (!scenes[index]) {
      report(`Save scene ${index + 1} before using it in a chain.`);
    } else if (firstScene === null) {
      firstScene = index;
      report(`First scene: ${index + 1}. Choose the other end of the chain.`);
    } else {
      const start = Math.min(firstScene, index);
      const end = Math.max(firstScene, index);
      const range = scenes.slice(start, end + 1);
      if (range.includes(null))
        report("Save every scene between the two pads first.");
      else {
        sceneChain = range.map((_, offset) => start + offset);
        choosingScenes = false;
        firstScene = null;
        queueScene(start);
        report(
          `Scenes ${sceneChain.map((scene) => scene + 1).join(" → ")}${transport?.timer ? " queued." : " ready."}`,
        );
      }
    }
  } else if (scenes[index]) {
    sceneChain = [];
    queueScene(index);
    report(`Scene ${index + 1} ${transport?.timer ? "queued" : "loaded"}.`);
  } else
    report(
      `Scene ${index + 1} is empty. Shift + scene saves the current arrangement.`,
    );
  render();
}

function report(message) {
  status.textContent = message;
}

function triggerStep(
  engine,
  part,
  mixer,
  fx,
  index,
  step,
  time,
  duration,
  tieLength,
  random = Math.random,
) {
  if (mixer[index].muted || !step.notes.length || random() >= step.probability)
    return;
  const settings = part.settings.map(
    (value, macro) => step.macros[macro] ?? value,
  );
  const start = time + (duration * step.micro) / 6;
  const repeats = index < 4 ? 1 : step.retrigger;
  for (let repeat = 0; repeat < repeats; repeat++) {
    const at = start + ((time + duration - start) * repeat) / repeats;
    if (index === fx.source)
      engine.mix.pump(
        mixer.map((channel) => channel.duck),
        index,
        at,
      );
    engine.trigger(
      index,
      step.notes,
      at,
      duration * (step.gate + tieLength),
      settings,
      true,
      step.velocity,
      part.patch ?? step.sample ?? part.preset,
    );
  }
}

async function enableAudio() {
  if (!audio) {
    audio = new GrooveAudio(
      new AudioContext({ latencyHint: "interactive" }),
      pack,
    );
    audio.setSamples(samples);
    transport = new Transport(
      audio,
      parts,
      (index, step, time, duration, tieLength) =>
        triggerStep(
          audio,
          parts[index],
          channels,
          effects,
          index,
          step,
          time,
          duration,
          tieLength,
        ),
    );
    transport.swing = swing;
    transport.click = metronome;
    applyMaster();
    applyMix();
    audio.mix.setEffects(effects, bpm);
  }
  await audio.resume();
  return audio;
}

function applyMaster() {
  if (!audio) return;
  const now = audio.context.currentTime;
  audio.output.gain.setTargetAtTime(volume, now, 0.015);
  audio.setMasterFilter(filter);
}

async function play() {
  if (starting) return;
  if (transport?.timer) {
    transport.stop();
    if (queuedScene != null) launchScene(queuedScene);
    transport.boundary = null;
    transport.afterCycle = null;
    audio.mix.resetDuck();
    cursor = null;
    render();
    report("Stopped.");
    return;
  }
  starting = true;
  try {
    await enableAudio();
    transport.bpm = bpm;
    if (sceneChain.length) queueScene(sceneChain[0]);
    transport.start();
    report("Playing. Press Play again to stop.");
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
  const next = transport.cursor(track);
  if (next !== cursor) {
    const previous = cursorPad();
    cursor = next;
    const current = cursorPad();
    pads[previous]?.classList.remove("cursor", "recording");
    pads[current]?.classList.add("cursor", ...(recording ? ["recording"] : []));
  }
  if (transportRevision !== transport.revision) {
    transportRevision = transport.revision;
    if (mode === "Patterns" || mode === "Mixer") render();
  }
  requestAnimationFrame(follow);
}

function cursorPad() {
  if (!stepModes.has(mode) || !cursor || cursor.slot !== slots[track])
    return -1;
  const pad = cursor.index - stepPage * 16;
  return pad >= 0 && pad < 16 ? pad : -1;
}

function pattern() {
  return parts[track].patterns[slots[track]];
}

async function audition(index, note, previewSound) {
  const part = parts[index];
  part.note = note;
  const position =
    previewSound === undefined &&
    recording &&
    (transport?.timer
      ? transport.recordingPosition(index, quantized)
      : { slot: slots[index], index: selectedStep, micro: 0 });
  if (position) {
    const step = part.patterns[position.slot].steps[position.index];
    if (!step.notes.includes(note))
      step.notes = [...step.notes, note].slice(-6);
    step.micro = position.micro;
    if (fixed) step.velocity = 1;
    render();
    recoverSoon();
  }
  try {
    await enableAudio();
    const time = audio.context.currentTime + 0.004;
    if (previewSound === undefined) pump(index, time);
    audio.trigger(
      index,
      [note],
      time,
      0.2,
      part.settings,
      false,
      1,
      previewSound ?? part.patch ?? part.preset,
    );
  } catch {
    report("Audio could not start. Tap a playable pad to retry.");
  }
}

function soundPageSize() {
  if (mode === "Preset") return 32;
  return mode === "Sample Flip" ? 16 : 0;
}

function soundPageCount() {
  return (
    (track < 4 ? patchCount : sampleCount) / soundPageSize() +
    Number(track >= 4 && samples.some(Boolean))
  );
}

function sampleName(index) {
  return index < sampleCount
    ? sampleNames[index]
    : samples[index - sampleCount]?.name;
}

function chooseMode(next) {
  mode = next;
  startPoint = null;
  soundPage = 0;
  render();
  report(modes[mode]);
}

function changeTrack(index) {
  track = index;
  soundPage = 0;
  if (
    (mode === "Expanded" && index >= 4) ||
    (mode === "Sample Flip" && index < 4)
  )
    chooseMode("Note");
  cursor = transport?.cursor(track) ?? null;
  if (!viewLock) {
    selectedStep = 0;
    stepPage = 0;
  }
  render();
}

function selectPattern(index) {
  const target = index % 8;
  const slot = patternPage * 4 + Math.floor(index / 8);
  const part = parts[target];
  if (clearing) {
    part.patterns[slot] = newPattern();
    clearing = false;
    report(`${tracks[target]} pattern ${slot + 1} cleared.`);
  } else if (copying) {
    part.patterns[slot] = structuredClone(pattern());
    copying = false;
    report(`Copied to ${tracks[target]} pattern ${slot + 1}.`);
  } else {
    const anchor = slots[target];
    const chain = shifted
      ? Array.from(
          { length: Math.abs(slot - anchor) + 1 },
          (_, offset) => Math.min(anchor, slot) + offset,
        )
      : [slot];
    if (transport?.timer) part.queued = chain;
    else part.chain = chain;
    report(
      `${tracks[target]} · ${chain.map((value) => value + 1).join(" → ")}${transport?.timer ? " queued" : ""}`,
    );
  }
  slots[target] = slot;
  changeTrack(target);
}

function pressPad(index) {
  const part = parts[track];
  if (mode === "Preset") {
    const choice = soundPage * 32 + index;
    part.preset = choice;
    if (track < 4) {
      part.patch = makePatch(choice, pack);
      part.settings = part.patch.macros.map((key) => part.patch.values[key]);
    }
    report(track < 4 ? part.patch.name : sampleName(choice));
    render();
    void audition(track, part.note, part.patch ?? choice);
  } else if (mode === "Sample Flip" && index >= 16) {
    const sample = soundPage * 16 + index - 16;
    const step = pattern().steps[selectedStep];
    step.sample = step.sample === sample ? null : sample;
    render();
    report(
      `Step ${selectedStep + 1} · ${sampleName(step.sample ?? part.preset)}`,
    );
    void audition(track, 0, step.sample ?? part.preset);
  } else if (mode === "Mixer" && index < 8) {
    channels[index].muted = !channels[index].muted;
    applyMix();
    render();
  } else if (mode === "Mixer" && index >= 16) {
    selectScene(index - 16);
  } else if (mode === "FX" && index < 24) {
    if (index < 16) effects.delay = index;
    else effects.reverb = index - 16;
    audio?.mix.setEffects(effects, bpm);
    render();
  } else if (mode === "Sidechain" && index < 4) {
    effects.source = index + 4;
    audio?.mix.resetDuck();
    render();
  } else if (mode === "Scales") {
    if (index < 12) root = index;
    else if (index >= 16) scaleName = scaleChoices[index - 16];
    render();
  } else if (mode === "Patterns") {
    selectPattern(index);
  } else if (mode === "Expanded" && track < 4) {
    void audition(track, noteAt(index, octave, scales[scaleName], root));
  } else if (stepModes.has(mode) && index < 16) {
    const stepIndex = index + stepPage * 16;
    const current = pattern();
    const step = current.steps[stepIndex];
    if (clearing) {
      current.steps[stepIndex] = emptyStep();
      clearing = false;
    } else if (copying) {
      current.steps[stepIndex] = structuredClone(current.steps[selectedStep]);
      copying = false;
    } else if (mode === "Pattern settings") {
      if (startPoint === null) {
        startPoint = stepIndex;
        report(`Start marker ${stepIndex + 1}. Choose the other end.`);
      } else {
        current.start = Math.min(startPoint, stepIndex);
        current.end = Math.max(startPoint, stepIndex);
        startPoint = null;
        report(`Pattern range: ${current.start + 1}–${current.end + 1}.`);
      }
    } else if (mode === "Note" && !recording && !shifted) {
      step.notes = step.notes.length ? [] : [track < 4 ? parts[track].note : 0];
    }
    selectedStep = stepIndex;
    render();
  } else if (stepModes.has(mode) && mode !== "Note") {
    const step = pattern().steps[selectedStep];
    const value = index - 16;
    if (mode === "Pattern settings") {
      if (value < 4) pattern().direction = value;
      if (value >= 8) pattern().rate = value - 8;
    }
    if (mode === "Velocity") step.velocity = (value + 1) / 16;
    if (mode === "Probability") step.probability = (value + 1) / 16;
    if (mode === "Gate") {
      if (value === 15) step.tie = !step.tie;
      else step.gate = (value + 1) / 8;
    }
    if (mode === "Microstep") {
      if (value < 6) step.micro = value;
      if (value >= 8 && track >= 4) step.retrigger = value - 7;
    }
    render();
  } else if (mode === "Note") {
    if (track < 4) {
      void audition(track, noteAt(index - 16, octave, scales[scaleName], root));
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
  if (name !== label && !secondary) button.setAttribute("aria-label", name);
  if (secondary) {
    const sub = document.createElement("small");
    sub.textContent = secondary;
    button.append(" ", sub);
    if (!/^[a-z]/i.test(label))
      button.setAttribute("aria-label", `${name} · ${secondary}`);
  }
  button.disabled = !action;
  if (action) button.addEventListener("click", action);
  document.querySelector(container).append(button);
  controls.set(name, button);
  return button;
}

for (const [index, label] of [
  "Volume",
  ...synthMacros.slice(0, 8).map(([, label], index) => `${index + 1} ${label}`),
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
  let drag = null;
  function adjust(next) {
    const previous = input.value;
    input.valueAsNumber =
      Math.round(Math.max(0, Math.min(1, next)) * 100) / 100;
    if (input.value !== previous)
      input.dispatchEvent(new Event("input", { bubbles: true }));
  }
  input.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    if (drag) return;
    input.focus({ preventScroll: true });
    input.setPointerCapture(event.pointerId);
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      value: input.valueAsNumber,
      moved: false,
    };
  });
  input.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    if (Math.hypot(drag.x - event.clientX, drag.y - event.clientY) >= 3)
      drag.moved = true;
    if (drag.moved) adjust(drag.value + (drag.y - event.clientY) / 120);
  });
  input.addEventListener("pointerup", (event) => {
    if (drag?.id !== event.pointerId || drag.moved) return;
    const { top, height } = dial.getBoundingClientRect();
    const position = (event.clientY - top) / height;
    if (position >= 0 && position < 0.4) adjust(drag.value + 0.05);
    if (position > 0.6 && position <= 1) adjust(drag.value - 0.05);
  });
  input.addEventListener("lostpointercapture", (event) => {
    if (drag?.id === event.pointerId) drag = null;
  });
  const caption = document.createElement("span");
  caption.textContent = label;
  encoder.append(dial, input, caption);
  input.addEventListener("input", () => {
    const value = Number(input.value);
    if (index === 0) volume = value;
    else if (index === 9) {
      filter = value;
      describeFilter(input);
    } else {
      const position =
        recording && transport?.timer
          ? transport.recordingPosition(track, quantized)
          : null;
      if (position)
        parts[track].patterns[position.slot].steps[position.index].macros[
          index - 1
        ] = value;
      else if (shifted || recording)
        pattern().steps[selectedStep].macros[index - 1] = value;
      else parts[track].settings[index - 1] = value;
    }
    dial.style.setProperty("--angle", `${value * 270 - 135}deg`);
    applyMaster();
  });
  document.querySelector(".encoders").append(encoder);
  encoders.push({ dial, input, caption });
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
control(utility, "Step page 1–16", "1–16", () => {
  if (mode === "Patterns") patternPage = 1 - patternPage;
  else if (soundPageSize()) soundPage = (soundPage + 1) % soundPageCount();
  else {
    stepPage = 1 - stepPage;
    selectedStep = stepPage * 16 + (selectedStep % 16);
  }
  render();
});
const tempoButton = control(
  utility,
  "Tempo",
  "Tempo",
  () => {
    if (shifted) {
      const now = performance.now();
      if (now - tempoTaps.at(-1) > 1600) tempoTaps.length = 0;
      tempoTaps.push(now);
      if (tempoTaps.length > 5) tempoTaps.shift();
      if (tempoTaps.length >= 3) {
        const tapped = Math.round(
          (60000 * (tempoTaps.length - 1)) / (now - tempoTaps[0]),
        );
        setTempo(Math.max(40, Math.min(240, tapped)));
        report(`Tap tempo: ${bpm} BPM.`);
      } else report("Tap Tempo at least three times.");
      return;
    }
    showTempo(tempoField.hidden);
    if (!tempoField.hidden) tempo.focus();
  },
  "Tap",
);
control(
  utility,
  "Clear",
  "Clear",
  () => {
    if (shifted) {
      metronome = !metronome;
      if (transport) transport.click = metronome;
      render();
      report(metronome ? "Metronome on." : "Metronome off.");
      return;
    }
    clearing = !clearing;
    copying = false;
    render();
    report(
      clearing
        ? mode === "Mixer"
          ? "Pick a scene to clear."
          : "Pick a step or pattern to clear."
        : "Clear cancelled.",
    );
  },
  "Click",
);
control(
  utility,
  "Duplicate",
  "Duplicate",
  () => {
    if (shifted) {
      const steps = pattern().steps;
      const start = pattern().start;
      const count = pattern().end - start + 1;
      const left = start + Math.floor(Math.random() * count);
      const right = start + ((left - start + 1) % count);
      [steps[left], steps[right]] = [steps[right], steps[left]];
      report("Mutated the active pattern.");
    } else {
      copying = !copying;
      clearing = false;
      report(
        copying
          ? "Choose a destination step or pattern."
          : "Duplicate cancelled.",
      );
    }
    render();
  },
  "Mutate",
);
control(
  utility,
  "Save",
  "Save",
  () => {
    if (shifted) showProjects();
    else void saveSlot();
  },
  "Setup",
);
control(
  utility,
  "Projects",
  "Projects",
  () => {
    if (shifted) {
      openTool("pack-tools", controls.get("Projects"), packSelect);
    } else showProjects();
  },
  "Packs",
);
control(utility, "Shift", "Shift", () => {
  shifted = !shifted;
  tempoTaps.length = 0;
  render();
  report(
    shifted
      ? "Shift on. Secondary panel functions are available."
      : "Shift off.",
  );
});

control(
  ".left-rail",
  "Preset",
  "Preset",
  () => chooseMode(shifted && track >= 4 ? "Sample Flip" : "Preset"),
  "Sample Flip",
);
control(
  ".left-rail",
  "Note",
  "Note",
  () =>
    chooseMode(
      shifted && track < 4 && mode !== "Expanded" ? "Expanded" : "Note",
    ),
  "Expand",
);
control(
  ".left-rail",
  "Velocity",
  "Velocity",
  () => {
    if (shifted) {
      fixed = !fixed;
      report(fixed ? "Fixed velocity on." : "Fixed velocity off.");
    } else chooseMode("Velocity");
  },
  "Fixed",
);
control(
  ".left-rail",
  "Gate",
  "Gate",
  () => chooseMode(shifted ? "Microstep" : "Gate"),
  "Micro Step",
);
control(
  ".left-rail",
  "Pattern settings",
  "Pattern",
  () => chooseMode(shifted ? "Probability" : "Pattern settings"),
  "Probability",
);
control(
  ".right-rail",
  "Patterns",
  "Patterns",
  () => {
    if (shifted) {
      viewLock = !viewLock;
      report(viewLock ? "View lock on." : "View lock off.");
    } else chooseMode("Patterns");
  },
  "View Lock",
);
control(".right-rail", "Mixer", "Mixer", () => chooseMode("Mixer"));
control(
  ".right-rail",
  "Effects",
  "FX",
  () => chooseMode(shifted ? "Sidechain" : "FX"),
  "Side Chain",
);
control(
  ".right-rail",
  "Record",
  "●",
  () => {
    if (shifted) {
      quantized = !quantized;
      report(
        quantized ? "Record quantization on." : "Record quantization off.",
      );
      render();
    } else toggleRecord();
  },
  "Quantise",
).classList.add("record");
control(".right-rail", "Play", "▶", play).classList.add("play");
function toggleRecord() {
  recording = !recording;
  report(
    recording
      ? "Record armed. Select a step or play the pads during playback."
      : "Record off.",
  );
  render();
}

try {
  performanceShortcuts.checked =
    localStorage.getItem("groove-performance-shortcuts") !== "off";
} catch {}
function updateShortcutLabels() {
  for (const [name, keys] of [
    ["Play", "Space P"],
    ["Record", "R"],
    ...tracks.map((name, index) => [name, String(index + 1)]),
  ]) {
    const key = controls.get(name);
    if (performanceShortcuts.checked)
      key.setAttribute("aria-keyshortcuts", keys);
    else key.removeAttribute("aria-keyshortcuts");
  }
}
performanceShortcuts.addEventListener("change", () => {
  updateShortcutLabels();
  try {
    localStorage.setItem(
      "groove-performance-shortcuts",
      performanceShortcuts.checked ? "on" : "off",
    );
  } catch {}
});
tracks.forEach((label, index) =>
  control(".tracks", label, label, () => changeTrack(index)),
);
updateShortcutLabels();

for (let index = 0; index < 32; index++) {
  if (index % 8 === 0) {
    const row = document.createElement("div");
    row.setAttribute("role", "row");
    grid.append(row);
  }
  const cell = document.createElement("div");
  cell.setAttribute("role", "gridcell");
  const pad = document.createElement("button");
  pad.type = "button";
  pad.addEventListener("focus", () => {
    pads[focusedPad].tabIndex = -1;
    focusedPad = index;
    pad.tabIndex = 0;
  });
  pad.addEventListener("click", (event) => {
    if (!pad.dataset.direct || event.detail === 0) pressPad(index);
  });
  pad.addEventListener("pointerdown", (event) => {
    if (pad.dataset.direct && event.button === 0) pressPad(index);
  });
  cell.append(pad);
  grid.lastElementChild.append(cell);
  pads.push(pad);
}

grid.addEventListener("keydown", (event) => {
  const index = pads.indexOf(event.target);
  if (
    index < 0 ||
    event.defaultPrevented ||
    event.isComposing ||
    event.altKey ||
    event.metaKey ||
    event.shiftKey
  )
    return;
  const { key } = event;
  const rowStart = index - (index % 8);
  if (key === "Home" || key === "End") {
    event.preventDefault();
    const range = event.ctrlKey
      ? pads.slice()
      : pads.slice(rowStart, rowStart + 8);
    if (key === "End") range.reverse();
    range.find((pad) => !pad.disabled)?.focus();
    return;
  }
  if (event.ctrlKey) return;
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[key];
  if (step) {
    event.preventDefault();
    const horizontal = Math.abs(step) === 1;
    const first = horizontal ? rowStart : 0;
    const end = horizontal ? rowStart + 8 : pads.length;
    for (let next = index + step; next >= first && next < end; next += step) {
      if (!pads[next].disabled) {
        pads[next].focus();
        break;
      }
    }
    return;
  }
  if (event.repeat && (key === "Enter" || key === " ")) {
    event.preventDefault();
    return;
  }
});

let pointerKey = null;
document.addEventListener("pointerdown", (event) => {
  pointerKey = event.target.closest(".instrument .key");
});
document.addEventListener("focusin", (event) => {
  if (event.target !== pointerKey) pointerKey = null;
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Tab") pointerKey = null;
  if (
    !performanceShortcuts.checked ||
    main.inert ||
    event.defaultPrevented ||
    event.isComposing ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return;

  const target = event.target;
  if (
    target.closest(
      "input, select, textarea, [contenteditable], audio, video, dialog, a, summary",
    )
  )
    return;
  const { key } = event;
  const button = target.closest("button");
  if (button && !button.closest(".instrument")) return;
  const run = (action) => {
    event.preventDefault();
    if (!event.repeat) action();
  };
  if (
    key === "p" ||
    key === "P" ||
    (key === " " && (!button || button === pointerKey || grid.contains(button)))
  )
    return run(play);
  if (key === "r" || key === "R") return run(toggleRecord);
  if (/^[1-8]$/.test(key)) return run(() => changeTrack(Number(key) - 1));

  const note = key.length === 1 ? noteKeys.indexOf(key.toLowerCase()) : -1;
  const playable = mode === "Note" ? note + 16 : note;
  if (
    note >= 0 &&
    pads[playable]?.dataset.direct &&
    (mode === "Note" || mode === "Expanded")
  ) {
    run(() => pressPad(playable));
  }
});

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

function describeFilter(input) {
  const amount = Math.round((filter - 0.5) * 200);
  input.setAttribute(
    "aria-valuetext",
    amount === 0
      ? "Off"
      : `${amount < 0 ? "Low-pass" : "High-pass"} ${Math.abs(amount)}%`,
  );
}

function render() {
  const gridHadFocus = grid.contains(document.activeElement);
  const part = parts[track];
  const current = pattern();
  const step = current.steps[selectedStep];
  const playing = Boolean(transport?.timer);
  chainButton.hidden = mode !== "Mixer";
  chainButton.setAttribute("aria-pressed", choosingScenes);
  const [toolId, toolName] = ["Mixer", "FX", "Sidechain"].includes(mode)
    ? ["mix-tools", "Mixer & effects"]
    : track < 4
      ? ["patch-tools", "Patch editor"]
      : ["pack-tools", "Sound library"];
  viewTool.setAttribute("aria-controls", toolId);
  viewTool.textContent = `Open ${toolName}`;
  setActive("Note", mode === "Note" || mode === "Expanded");
  setActive("Preset", mode === "Preset" || mode === "Sample Flip");
  setActive("Mixer", mode === "Mixer");
  setActive("Effects", mode === "FX" || mode === "Sidechain");
  setActive("Scales", mode === "Scales");
  setActive("Velocity", mode === "Velocity" || fixed);
  setActive("Gate", mode === "Gate" || mode === "Microstep");
  setActive(
    "Pattern settings",
    mode === "Pattern settings" || mode === "Probability",
  );
  setActive("Patterns", mode === "Patterns" || viewLock);
  setActive("Play", playing);
  setActive("Record", recording);
  setActive("Shift", shifted);
  setActive("Clear", shifted ? metronome : clearing);
  setActive("Duplicate", copying);
  const pageLabel = soundPageSize()
    ? track >= 4 && soundPage * soundPageSize() >= sampleCount
      ? "User"
      : `${soundPage * soundPageSize() + 1}–${(soundPage + 1) * soundPageSize()}`
    : mode === "Patterns"
      ? patternPage
        ? "5–8"
        : "1–4"
      : stepPage
        ? "17–32"
        : "1–16";
  const page = controls.get("Step page 1–16");
  page.textContent = pageLabel;
  page.setAttribute(
    "aria-label",
    `${pageLabel} · ${soundPageSize() ? "Sound bank" : mode === "Patterns" ? "Pattern bank" : "Step page"}`,
  );
  tracks.forEach((name, index) => setActive(name, index === track));
  const context =
    mode === "Scales"
      ? `${pitchNames[root]} · ${scaleName}`
      : mode === "Patterns"
        ? `Patterns ${pageLabel}`
        : stepModes.has(mode) && mode !== "Note"
          ? `${mode} ${selectedStep + 1}`
          : mode;
  document.querySelector("#readout-view").textContent =
    `${tracks[track]} / ${context} · P${slots[track] + 1}`;
  encoders.forEach(({ dial, input, caption }, index) => {
    const value =
      index === 0
        ? volume
        : index === 9
          ? filter
          : ((shifted || recording ? step.macros[index - 1] : undefined) ??
            part.settings[index - 1] ??
            0);
    input.value = value;
    if (index === 9) describeFilter(input);
    dial.style.setProperty("--angle", `${value * 270 - 135}deg`);
    if (index > 0 && index < 9) {
      const label = part.patch
        ? synthMacros.find(([key]) => key === part.patch.macros[index - 1])[1]
        : drumMacros[index - 1];
      caption.textContent = `${index} ${label}`;
    }
  });
  for (let index = 0; index < 32; index++) {
    const pad = pads[index];
    if (mode === "Preset" || (mode === "Sample Flip" && index >= 16)) {
      const flip = mode === "Sample Flip";
      const choice = soundPage * soundPageSize() + (flip ? index - 16 : index);
      const name = part.patch ? patchName(choice, pack) : sampleName(choice);
      const selected = choice === (flip ? step.sample : part.preset);
      paintPad(
        index,
        name ?? "",
        name ?? "Unused pad",
        name ? `scene${selected ? " selected" : ""}` : "dim",
        {
          disabled: !name,
          pressed: name ? selected : undefined,
        },
      );
    } else if (mode === "Patterns") {
      const lane = index % 8;
      const slot = patternPage * 4 + Math.floor(index / 8);
      const row = parts[lane];
      const label = `${shortTrack(lane)}·${slot + 1}`;
      const active = row.chain.includes(slot);
      const queued = row.queued?.includes(slot);
      pad.style.setProperty("--track", colors[lane]);
      paintPad(
        index,
        label,
        `${label} · ${tracks[lane]} pattern ${slot + 1}`,
        `track${active ? " selected" : ""}${queued ? " scene queued" : ""}${slots[lane] === slot ? " edit-step" : ""}`,
        { pressed: active },
      );
    } else if (mode === "Mixer" && index < 8) {
      pad.style.setProperty("--track", colors[index]);
      paintPad(
        index,
        shortTrack(index),
        `${shortTrack(index)} · Mute ${tracks[index]}`,
        `track ${channels[index].muted ? "" : "selected"}`,
        { pressed: channels[index].muted },
      );
    } else if (mode === "Mixer" && index >= 16) {
      const scene = index - 16;
      const state =
        queuedScene === scene
          ? "queued"
          : activeScene === scene
            ? "active"
            : scenes[scene]
              ? firstScene === scene
                ? "chain start"
                : sceneChain.includes(scene)
                  ? "chained"
                  : "saved"
              : "empty";
      paintPad(
        index,
        `${scene + 1}`,
        `Scene ${scene + 1} · ${state}`,
        `scene ${state === "queued" ? "queued" : state === "active" ? "selected" : state === "empty" ? "dim" : ""}${state === "chained" || state === "chain start" ? " edit-step" : ""}`,
        { pressed: state === "active" },
      );
    } else if (mode === "FX" && index < 24) {
      const label = index < 16 ? `Delay ${index + 1}` : roomNames[index - 16];
      const selected =
        index < 16 ? effects.delay === index : effects.reverb === index - 16;
      paintPad(
        index,
        label,
        index < 16 ? label : `Reverb · ${label}`,
        `scene${selected ? " selected" : ""}`,
        { pressed: selected },
      );
    } else if (mode === "Sidechain" && index < 4) {
      const selected = effects.source === index + 4;
      paintPad(
        index,
        tracks[index + 4],
        `Sidechain source · ${tracks[index + 4]}`,
        `scene${selected ? " selected" : ""}`,
        { pressed: selected },
      );
    } else if (mode === "Scales" && (index < 12 || index >= 16)) {
      const isRoot = index < 12;
      const name = isRoot ? pitchNames[index] : scaleChoices[index - 16];
      const selected = isRoot ? root === index : scaleName === name;
      paintPad(
        index,
        name,
        `${isRoot ? "Root" : "Scale"} · ${name}`,
        `scene ${selected ? "selected" : ""}`,
        { pressed: selected },
      );
    } else if (stepModes.has(mode) && index < 16) {
      const stepIndex = index + stepPage * 16;
      const hit = current.steps[stepIndex].notes.length > 0;
      const playhead =
        cursorPad() === index ? ` cursor${recording ? " recording" : ""}` : "";
      const selected =
        startPoint === stepIndex ||
        (selectedStep === stepIndex &&
          (mode !== "Note" || shifted || recording));
      const outside = stepIndex < current.start || stepIndex > current.end;
      const sample =
        mode === "Sample Flip" ? current.steps[stepIndex].sample : null;
      paintPad(
        index,
        stepIndex + 1,
        `Step ${stepIndex + 1}${sample == null ? "" : ` · ${sampleName(sample)}`}`,
        `step${outside ? " outside" : ""}${hit ? " hit" : ""}${selected ? " edit-step" : ""}${playhead}`,
        { pressed: mode === "Note" && !recording && !shifted ? hit : selected },
      );
    } else if (stepModes.has(mode) && mode !== "Note") {
      paintStepValue(index, step, current);
    } else if ((mode === "Note" || mode === "Expanded") && track < 4) {
      const note = noteAt(
        mode === "Expanded" ? index : index - 16,
        octave,
        scales[scaleName],
        root,
      );
      paintPad(
        index,
        noteName(note),
        `Play ${noteName(note)}`,
        `note${note % 12 === root ? " root" : ""}`,
        { direct: true },
      );
    } else if (mode === "Note" && index < 20) {
      const drum = index - 16;
      const name = sampleName(parts[drum + 4].preset);
      pad.style.setProperty("--track", colors[drum + 4]);
      paintPad(
        index,
        name,
        `Play ${name}`,
        `track ${track === drum + 4 ? "selected" : ""}`,
        { direct: true },
      );
    } else {
      paintPad(index, "", "Unused pad", "dim", { disabled: true });
    }
  }
  if (pads[focusedPad].disabled) {
    const next = pads.findIndex((pad) => !pad.disabled);
    if (next >= 0 && gridHadFocus) pads[next].focus();
    focusedPad = Math.max(next, 0);
  }
  pads.forEach((pad, index) => {
    pad.tabIndex = index === focusedPad ? 0 : -1;
  });
  renderPatchEditor();
  renderMixPanel();
  refreshLesson({ parts, scenes, recording, arrangementExported });
}

function paintStepValue(index, step, current) {
  const value = index - 16;
  let label = "";
  let selected = false;
  if (mode === "Velocity" || mode === "Probability") {
    label = `${Math.round(((value + 1) * 100) / 16)}%`;
    selected =
      (mode === "Velocity" ? step.velocity : step.probability) ===
      (value + 1) / 16;
  } else if (mode === "Gate") {
    label = value === 15 ? "Tie" : `${(value + 1) / 8}`;
    selected = value === 15 ? step.tie : step.gate === (value + 1) / 8;
  } else if (mode === "Microstep" && value < 6) {
    label = `+${value}/6`;
    selected = step.micro === value;
  } else if (mode === "Microstep" && track >= 4 && value >= 8) {
    label = `${value - 7}×`;
    selected = step.retrigger === value - 7;
  } else if (mode === "Pattern settings" && value < 4) {
    label = directions[value];
    selected = current.direction === value;
  } else if (mode === "Pattern settings" && value >= 8) {
    label = rateLabels[value - 8];
    selected = current.rate === value - 8;
  }
  paintPad(
    index,
    label,
    label || "Unused pad",
    label ? `scene${selected ? " selected" : ""}` : "dim",
    { pressed: label ? selected : undefined, disabled: !label },
  );
}

function shortTrack(index) {
  return `${index < 2 ? "S" : index < 4 ? "M" : "D"}${index < 4 ? (index % 2) + 1 : index - 3}`;
}

const patchFields = document.querySelector("#patch-fields");
const patchTrack = document.querySelector("#patch-track");
const patchControls = [];
function patchField(group, label, options, read, write) {
  const field = document.createElement("label");
  field.textContent = label;
  const input = document.createElement(options ? "select" : "input");
  if (options) {
    for (const [value, text] of options) input.add(new Option(text, value));
  } else {
    input.type = "range";
    input.min = 0;
    input.max = 1;
    input.step = 0.01;
  }
  input.addEventListener("input", () => {
    const part = parts[track];
    if (!part.patch) return;
    write(part, options ? input.value : input.valueAsNumber);
    render();
  });
  field.append(input);
  patchFields.querySelector(`#patch-${group}-fields`).append(field);
  patchControls.push({ input, read });
}

for (const [group, property, label, values] of [
  ["voice", "waveA", "Oscillator A", waves],
  ["voice", "waveB", "Oscillator B", waves],
  ["voice", "octave", "Oscillator B octave", [-2, -1, 0, 1, 2]],
  ["voice", "mode", "Voice mode", voiceModes],
  ["filter", "filter", "Filter mode", filters],
  ["modulation", "target", "LFO destination", modulation],
]) {
  patchField(
    group,
    label,
    values.map((value) => [value, value]),
    (part) => part.patch[property],
    (part, value) => {
      part.patch[property] = property === "octave" ? Number(value) : value;
    },
  );
}
patchField(
  "modulation",
  "LFO speed",
  null,
  (part) => part.patch.lfoRate,
  (part, value) => {
    part.patch.lfoRate = value;
  },
);
for (const [group, keys] of [
  ["voice", ["blend", "detune", "noise", "glide"]],
  ["filter", ["cutoff", "resonance", "contour", "drive"]],
  ["envelope", ["attack", "decay", "sustain", "release"]],
  ["modulation", ["motion"]],
]) {
  for (const [key, label] of synthMacros.filter(([key]) =>
    keys.includes(key),
  )) {
    patchField(
      group,
      label,
      null,
      (part) => {
        const index = part.patch.macros.indexOf(key);
        return index < 0 ? part.patch.values[key] : part.settings[index];
      },
      (part, value) => {
        part.patch.values[key] = value;
        part.patch.macros.forEach((target, index) => {
          if (target === key) part.settings[index] = value;
        });
      },
    );
  }
}
for (let index = 0; index < 8; index++) {
  patchField(
    "macro",
    `Macro ${index + 1}`,
    synthMacros,
    (part) => part.patch.macros[index],
    (part, value) => {
      const previous = part.patch.macros[index];
      const other = part.patch.macros.indexOf(value);
      if (other === index) return;
      part.patch.values[previous] = part.settings[index];
      if (other >= 0) {
        part.patch.macros[other] = previous;
        [part.settings[index], part.settings[other]] = [
          part.settings[other],
          part.settings[index],
        ];
      } else part.settings[index] = part.patch.values[value];
      part.patch.macros[index] = value;
      for (const pattern of part.patterns) {
        for (const step of pattern.steps) {
          const old = step.macros[index];
          if (other >= 0 && step.macros[other] != null)
            step.macros[index] = step.macros[other];
          else delete step.macros[index];
          if (other >= 0) {
            if (old != null) step.macros[other] = old;
            else delete step.macros[other];
          }
        }
      }
    },
  );
}

function renderPatchEditor() {
  const part = parts[track];
  patchTrack.textContent = part.patch
    ? `${tracks[track]} · ${part.patch.name}`
    : "Select a Synth or MIDI track to edit its internal synth.";
  patchFields.hidden = !part.patch;
  if (part.patch) {
    for (const { input, read } of patchControls) input.value = read(part);
  }
}

const players = mountPlayers(
  document.querySelector(".audio-players"),
  enableAudio,
  recoverSoon,
);

const mixFields = document.querySelector("#mix-fields");
const mixTrack = document.createElement("select");
tracks
  .concat("Player 1", "Player 2")
  .forEach((name, index) => mixTrack.add(new Option(name, index)));
function addMixField(group, name, input) {
  const label = document.createElement("label");
  label.append(name, input);
  mixFields.querySelector(`#mix-${group}-fields`).append(label);
}
addMixField("channel", "Mix channel", mixTrack);
const mixControls = [
  ["channel", "level", "Channel level"],
  ["channel", "pan", "Pan"],
  ["channel", "muted", "Mute channel"],
  ["send", "delay", "Delay send"],
  ["send", "reverb", "Reverb send"],
  ["send", "duck", "Sidechain amount"],
].map(([group, key, name]) => {
  const input = document.createElement("input");
  input.type = key === "muted" ? "checkbox" : "range";
  input.min = key === "pan" ? -1 : 0;
  input.max = 1;
  input.step = 0.01;
  addMixField(group, name, input);
  input.addEventListener("input", () => {
    channels[mixTrack.value][key] =
      key === "muted" ? input.checked : input.valueAsNumber;
    applyMix();
    render();
  });
  return { key, input };
});
const compressor = document.createElement("input");
compressor.type = "checkbox";
addMixField("master", "Master compressor", compressor);
compressor.addEventListener("change", () => {
  effects.compressor = compressor.checked;
  audio?.mix.setEffects(effects, bpm);
});
mixTrack.addEventListener("change", renderMixPanel);
function renderMixPanel() {
  for (const { key, input } of mixControls) {
    if (key === "muted") input.checked = channels[mixTrack.value].muted;
    else input.value = channels[mixTrack.value][key];
  }
  compressor.checked = effects.compressor;
}

const tempo = document.querySelector("#tempo");
const swingField = document.querySelector("#swing");
const tempoField = document.querySelector("#tempo-field");
tempoButton.setAttribute("aria-controls", "tempo-field");
tempoButton.setAttribute("aria-expanded", "false");

function showTempo(open) {
  tempoField.hidden = !open;
  tempoButton.setAttribute("aria-expanded", open);
}

function setTempo(value) {
  bpm = value;
  if (tempo.valueAsNumber !== bpm) tempo.value = bpm;
  document.querySelector("#bpm").textContent = bpm;
  if (transport) transport.bpm = bpm;
  audio?.mix.setEffects(effects, bpm);
}
tempo.addEventListener("input", () => {
  if (tempo.value && tempo.validity.valid) setTempo(tempo.valueAsNumber);
});
tempo.addEventListener("change", () => {
  if (!tempo.value || !tempo.validity.valid) tempo.value = bpm;
});
swingField.addEventListener("input", () => {
  if (!swingField.value || !swingField.validity.valid) return;
  swing = swingField.valueAsNumber;
  if (transport) transport.swing = swing;
});
swingField.addEventListener("change", () => {
  if (!swingField.value || !swingField.validity.valid) swingField.value = swing;
});
tempoField.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !event.defaultPrevented) {
    event.preventDefault();
    showTempo(false);
    tempoButton.focus();
  }
});

const projectSlot = document.querySelector("#project-slot");
const projectMessage = document.querySelector("#project-status");
const packSelect = document.querySelector("#sound-pack");
const packStatus = document.querySelector("#pack-status");
const demoSelect = document.querySelector("#factory-demo");
const sampleSlot = document.querySelector("#sample-slot");
const sampleFile = document.querySelector("#sample-file");
const sampleStatus = document.querySelector("#sample-status");
for (let index = 0; index < customSampleCount; index++)
  sampleSlot.add(new Option(`Slot ${index + 1} · Empty`, index));

function applySamples(next) {
  samples = next ?? Array(customSampleCount).fill(null);
  audio?.setSamples(samples);
  samples.forEach((sample, index) => {
    sampleSlot.options[index].text =
      `Slot ${index + 1} · ${sample?.name ?? "Empty"}`;
  });
  sampleStatus.textContent = "";
}

sampleFile.addEventListener("change", async () => {
  const file = sampleFile.files[0];
  sampleFile.value = "";
  if (!file || projectBusy) return;
  const slot = Number(sampleSlot.value);
  projectBusy = true;
  sampleStatus.textContent = "Importing sample…";
  try {
    const imported = await importSample(file);
    const next = samples.slice();
    next[slot] = imported;
    applySamples(next);
    sampleStatus.textContent = `Loaded ${imported.name} in slot ${slot + 1}.`;
    recoverSoon();
    render();
  } catch (error) {
    sampleStatus.textContent = error.message.startsWith("Choose ")
      ? error.message
      : "Could not decode that audio file.";
  } finally {
    projectBusy = false;
  }
});
packNames.forEach((name, index) => packSelect.add(new Option(name, index)));
demoNames.forEach((name, index) => demoSelect.add(new Option(name, index)));
for (let slot = 1; slot <= 64; slot++)
  projectSlot.add(new Option(`Slot ${slot}`, slot));
let overwrite = null;
let projectBusy = false;
let recoveryTimer;
let beforePractice;
let arrangementExported = false;

const refreshLesson = mountLessons({
  start() {
    if (projectBusy || starting) {
      report(
        "Wait for the current operation to finish before starting practice.",
      );
      return false;
    }
    beforePractice = snapshot();
    clearTimeout(recoveryTimer);
    void saveRecovery();
    arrangementExported = false;
    const practice = demoProject(0, 0, true);
    practice.bpm = 112;
    for (const part of practice.parts) part.patterns[0] = newPattern();
    resetPracticePanel();
    restoreProject(practice);
    return true;
  },
  exit() {
    resetPracticePanel();
    restoreProject(beforePractice);
    beforePractice = null;
    arrangementExported = false;
    report("Returned to your previous project.");
    openTool(
      "learn-tools",
      toolButtons.find(
        (button) => button.getAttribute("aria-controls") === "learn-tools",
      ),
      document.querySelector("#start-practice"),
    );
  },
});

function resetPracticePanel() {
  transport?.stop();
  mode = "Note";
  track = patternPage = 0;
  recording = shifted = clearing = copying = viewLock = false;
  startPoint = null;
}

function showProjects() {
  openTool("project-tools", document.activeElement, projectSlot);
}

function selectPack(index) {
  if (pack !== index) audio?.selectPack(index);
  pack = index;
  packSelect.value = pack;
  overwrite = null;
  soundPage = 0;
}

packSelect.addEventListener("change", () => {
  selectPack(Number(packSelect.value));
  render();
});
document.querySelector("#load-demo").addEventListener("click", () => {
  if (projectBusy) return;
  if (beforePractice) {
    report("Return to your project before loading a demo.");
    return;
  }
  restoreProject(demoProject(pack, Number(demoSelect.value)));
  packStatus.textContent = `Loaded ${demoNames[demoSelect.value]}.`;
});
document.querySelector("#sound-manifest").addEventListener("click", () => {
  download(
    "groove-cc0-sounds.json",
    new Blob([JSON.stringify(soundManifest(), null, 2)], {
      type: "application/json",
    }),
  );
});

function snapshot() {
  return structuredClone({
    version: 1,
    pack,
    samples,
    players: players.map((player) => player.snapshot()),
    bpm,
    swing,
    volume,
    filter,
    bipolarFilter: true,
    octave,
    scaleName,
    root,
    parts: parts.map((part) => ({ ...part, queued: null })),
    channels,
    effects,
    scenes,
    sceneChain,
    slot: projectSlot.value,
  });
}

function restoreProject(project) {
  if (!validProject(project) || !Object.hasOwn(scales, project.scaleName)) {
    throw new Error("Invalid Groove project.");
  }
  const playing = Boolean(transport?.timer);
  const previousBpm = bpm;
  if (playing) transport.stop();
  if (transport) transport.boundary = null;
  if (transport) transport.afterCycle = null;
  audio?.mix.resetDuck();
  const state = structuredClone(project);
  selectPack(state.pack ?? 0);
  applySamples(state.samples);
  players.forEach((player, index) => player.restore(state.players?.[index]));
  parts.splice(0, 8, ...state.parts);
  channels.splice(0, 10, ...state.channels);
  scenes.splice(0, 16, ...state.scenes);
  sceneChain = state.sceneChain ?? [];
  choosingScenes = false;
  firstScene = null;
  for (const key of Object.keys(effects)) effects[key] = state.effects[key];
  ({ bpm, volume, filter, octave, scaleName } = state);
  root = state.root ?? 0;
  if (!state.bipolarFilter) filter /= 2;
  swing = state.swing ?? 50;
  swingField.value = swing;
  if (playing) bpm = previousBpm;
  if (/^(?:[1-9]|[1-5][0-9]|6[0-4])$/.test(state.slot))
    projectSlot.value = state.slot;
  bpm = Math.min(Number(tempo.max), Math.max(Number(tempo.min), bpm));
  tempo.value = bpm;
  document.querySelector("#bpm").textContent = bpm;
  slots = parts.map((part) => part.chain[0]);
  cursor = null;
  activeScene = queuedScene = null;
  stepPage = selectedStep = 0;
  applyMaster();
  applyMix();
  audio?.mix.setEffects(effects, bpm);
  if (transport) {
    transport.bpm = bpm;
    transport.swing = swing;
  }
  if (playing) {
    if (sceneChain.length) queueScene(sceneChain[0]);
    transport.start();
  }
  render();
}

function projectStatus(message) {
  projectMessage.textContent = message;
  report(message);
}

function slotKey(slot) {
  return pack === 0 ? `slot-${slot}` : `pack-${pack}-slot-${slot}`;
}

async function saveSlot() {
  if (projectBusy) return;
  if (beforePractice) {
    projectStatus("Download a backup to keep this practice project.");
    return;
  }
  const slot = projectSlot.value;
  const key = slotKey(slot);
  const state = snapshot();
  projectBusy = true;
  try {
    if (overwrite !== key && (await readProject(key))) {
      overwrite = key;
      projectStatus(
        `Slot ${slot} already has a project. Press Save again to overwrite.`,
      );
      return;
    }
    await writeProject(key, state);
    overwrite = null;
    projectStatus(`Saved project to slot ${slot}.`);
  } catch {
    projectStatus(
      "Could not save the project. Download a backup to keep your changes.",
    );
  } finally {
    projectBusy = false;
  }
}

projectSlot.addEventListener("change", () => {
  overwrite = null;
});
document.querySelector("#save-slot").addEventListener("click", saveSlot);
document.querySelector("#load-slot").addEventListener("click", async () => {
  if (projectBusy) return;
  if (beforePractice) {
    projectStatus("Return to your project before loading a slot.");
    return;
  }
  projectBusy = true;
  overwrite = null;
  const slot = projectSlot.value;
  try {
    const project = await readProject(slotKey(slot));
    if (project) {
      restoreProject(project);
      await saveRecovery();
    }
    projectStatus(project ? `Loaded slot ${slot}.` : `Slot ${slot} is empty.`);
  } catch {
    projectStatus("Could not load the saved project.");
  } finally {
    projectBusy = false;
  }
});

const backupButton = document.querySelector("#backup");
backupButton.addEventListener("click", async () => {
  const state = snapshot();
  backupButton.disabled = true;
  try {
    download(`groove-slot-${state.slot}.json`, await backupBlob(state));
    projectStatus("Project backup downloaded.");
  } catch {
    projectStatus("Could not create the project backup.");
  } finally {
    backupButton.disabled = false;
  }
});
document.querySelector("#restore").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file || projectBusy) return;
  if (beforePractice) {
    projectStatus("Return to your project before restoring a backup.");
    return;
  }
  projectBusy = true;
  try {
    restoreProject(await readBackup(file));
    await saveRecovery();
    projectStatus("Backup restored. Save it to keep a copy in this slot.");
  } catch {
    projectStatus("Could not restore that Groove backup.");
  } finally {
    projectBusy = false;
  }
});

const recoveryKey = `groove:recovery:${new URL(".", import.meta.url).pathname}`;
let recoveryRevision = 0;

function pendingRecovery(project) {
  try {
    const pending = JSON.parse(sessionStorage.getItem(recoveryKey));
    if (
      !pending ||
      pending.recoveryRevision <= (project?.recoveryRevision ?? 0)
    )
      return project;
    pending.players = pending.players.map(
      ({ name, size, ...settings }, index) => {
        const clip = project?.players?.[index]?.clip;
        return {
          ...settings,
          clip:
            clip && clip.name === name && clip.file.size === size ? clip : null,
        };
      },
    );
    return validProject(pending) ? pending : project;
  } catch {
    return project;
  }
}

async function saveRecovery() {
  clearTimeout(recoveryTimer);
  recoveryTimer = undefined;
  const project = beforePractice ?? snapshot();
  recoveryRevision = Math.max(Date.now(), recoveryRevision + 1);
  const state = { ...project, recoveryRevision };
  let pending;
  try {
    pending = JSON.stringify({
      ...state,
      players: state.players.map(({ clip, ...settings }) => ({
        ...settings,
        name: clip?.name,
        size: clip?.file.size,
      })),
    });
    sessionStorage.setItem(recoveryKey, pending);
  } catch {
    pending = undefined;
  }
  try {
    await writeProject("recovery", state);
  } catch {
    projectMessage.textContent =
      "Session recovery could not be saved. Download a backup.";
    return false;
  }
  try {
    if (pending && sessionStorage.getItem(recoveryKey) === pending)
      sessionStorage.removeItem(recoveryKey);
  } catch {}
  return true;
}

function recoverSoon(event) {
  if (beforePractice) return;
  if (event?.type === "input") {
    clearTimeout(recoveryTimer);
    recoveryTimer = setTimeout(saveRecovery, 120);
  } else {
    void saveRecovery();
  }
}
for (const event of ["click", "input", "change"]) {
  main.addEventListener(event, recoverSoon);
}
function flushRecovery() {
  if (recoveryTimer !== undefined) void saveRecovery();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) flushRecovery();
});
window.addEventListener("pagehide", flushRecovery);
const recoveryReady = readProject("recovery")
  .then(pendingRecovery, (error) => {
    const pending = pendingRecovery();
    if (!pending) throw error;
    return pending;
  })
  .then((project) => {
    if (project) {
      recoveryRevision = project.recoveryRevision ?? 0;
      restoreProject(project);
      projectMessage.textContent = "Recovered the last session.";
    }
  })
  .catch(() => {
    projectMessage.textContent = "Local recovery is unavailable.";
  })
  .finally(() => {
    main.inert = false;
  });

const exportButton = document.querySelector("#render-wav");
const exportStatus = document.querySelector("#export-status");
const exportChoice = document.querySelector("#export-arrangement");
const exportBars = document.querySelector("#export-bars");
exportChoice.addEventListener("change", () => {
  exportBars.disabled = exportChoice.value === "chain";
});
exportButton.addEventListener("click", async () => {
  const choice = exportChoice.value;
  if (choice !== "chain" && (!exportBars.reportValidity() || !exportBars.value))
    return;
  const state = snapshot();
  const practiceAtExport = beforePractice;
  const arranged = choice !== "current";
  const sections =
    choice === "chain"
      ? state.sceneChain.map((index) => state.scenes[index])
      : arranged
        ? state.scenes.filter(Boolean)
        : [
            {
              chains: state.parts.map((part) => part.chain),
              mutes: state.channels.map((channel) => channel.muted),
            },
          ];
  const lengths = sections.map(({ chains }) =>
    choice === "chain"
      ? sceneDuration(state.parts, chains, state.bpm, state.swing)
      : (exportBars.valueAsNumber * 240) / state.bpm,
  );
  if (
    !sections.length ||
    lengths.reduce((total, length) => total + length, 0) > 180
  ) {
    exportStatus.textContent = sections.length
      ? choice === "chain"
        ? "Choose a shorter scene chain to export under three minutes."
        : "Reduce the number of bars to export under three minutes."
      : choice === "chain"
        ? "Choose a scene chain in the Mixer first."
        : "Save a scene in the Mixer first.";
    return;
  }
  exportButton.disabled = true;
  exportStatus.textContent = "Rendering stereo WAV…";
  try {
    const output = await renderArrangement(state, sections, lengths, 3);
    download(
      "groove-arrangement.wav",
      wav(output, Number(document.querySelector("#export-bits").value)),
    );
    exportStatus.textContent = "Stereo WAV downloaded.";
    if (
      practiceAtExport &&
      practiceAtExport === beforePractice &&
      arranged &&
      sections.length >= 2
    ) {
      arrangementExported = true;
      refreshLesson({ parts, scenes, recording, arrangementExported });
    }
  } catch {
    exportStatus.textContent =
      choice === "chain"
        ? "Could not render that arrangement. Try a shorter scene chain."
        : "Could not render that arrangement. Try fewer bars.";
  } finally {
    exportButton.disabled = false;
  }
});

const loopButton = document.querySelector("#export-loop");
loopButton.addEventListener("click", async () => {
  const state = demoProject(pack, Number(demoSelect.value), true);
  const name = `${packNames[pack]}-${demoNames[demoSelect.value]}`
    .toLowerCase()
    .replaceAll(" ", "-");
  const section = { chains: state.parts.map((part) => part.chain), mutes: [] };
  loopButton.disabled = true;
  packStatus.textContent = "Rendering loop…";
  try {
    const output = await renderArrangement(state, [section], [240 / state.bpm]);
    download(`groove-${name}.wav`, wav(output, 16));
    packStatus.textContent = "Loop WAV downloaded.";
  } catch {
    packStatus.textContent = "Could not render the loop.";
  } finally {
    loopButton.disabled = false;
  }
});

function renderArrangement(state, sections, lengths, tail = 0) {
  const rate = 44100;
  const total = lengths.reduce((sum, length) => sum + length, tail);
  const context = new OfflineAudioContext(2, Math.ceil(rate * total), rate);
  const engine = new GrooveAudio(context, state.pack ?? 0);
  engine.setSamples(state.samples);
  engine.output.gain.value = state.volume;
  engine.setMasterFilter(
    state.bipolarFilter ? state.filter : state.filter / 2,
    true,
  );
  engine.mix.setEffects(state.effects, state.bpm);
  let seed = 42;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let end = 0;
  for (const [section, arrangement] of sections.entries()) {
    const start = end;
    end += lengths[section];
    const mixer = state.channels.map((channel, index) => ({
      ...channel,
      muted: arrangement.mutes[index] ?? channel.muted,
    }));
    for (const [index, channel] of mixer.entries())
      engine.mix.setChannel(index, channel, start);
    for (const [index, part] of state.parts.entries()) {
      const chain = arrangement.chains[index];
      let time = start;
      let slot = 0;
      let beatStep = 0;
      while (time < end - 0.001) {
        const pattern = part.patterns[chain[slot]];
        const order = patternOrder(pattern, random);
        for (
          let position = 0;
          position < order.length && time < end - 0.001;
          position++
        ) {
          const duration = stepDuration(
            state.bpm,
            pattern.rate,
            state.swing ?? 50,
            beatStep++,
          );
          const { step, tieLength } = playbackStep(pattern, order, position);
          triggerStep(
            engine,
            part,
            mixer,
            state.effects,
            index,
            step,
            time,
            duration,
            tieLength,
            random,
          );
          time += duration;
        }
        slot = (slot + 1) % chain.length;
      }
    }
  }
  return context.startRendering();
}

if ("serviceWorker" in navigator) {
  const offlineStatus = document.querySelector("#offline-status");
  const updateButton = document.querySelector("#apply-update");
  navigator.serviceWorker
    .register("./sw.js")
    .then(async (registration) => {
      await navigator.serviceWorker.ready;
      offlineStatus.textContent = "Groove is ready to open offline.";
      const offerUpdate = () => {
        if (!registration.waiting || !navigator.serviceWorker.controller)
          return;
        offlineStatus.textContent = "A Groove update is ready.";
        updateButton.hidden = false;
      };
      registration.addEventListener("updatefound", () =>
        registration.installing?.addEventListener("statechange", offerUpdate),
      );
      offerUpdate();
      updateButton.addEventListener("click", async () => {
        updateButton.disabled = true;
        await recoveryReady;
        main.inert = true;
        if (await saveRecovery()) {
          const waiting = registration.waiting;
          if (!waiting) {
            location.reload();
            return;
          }
          navigator.serviceWorker.addEventListener(
            "controllerchange",
            () => location.reload(),
            { once: true },
          );
          waiting.postMessage("apply-update");
        } else {
          main.inert = false;
          updateButton.disabled = false;
          updateButton.focus();
        }
      });
    })
    .catch(() => {
      offlineStatus.textContent = "Offline setup could not complete.";
    });
}
mountCapture(enableAudio);
render();

import { GrooveAudio } from "./audio.js";
import { mountCapture } from "./capture.js";
import { demoNames, demoProject } from "./library.js";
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
  factoryMacros,
  hasFactoryPatch,
  makePatch,
  packNames,
  patchCount,
  patchName,
  sampleCount,
  sampleNames,
  synthMacros,
  upgradeSoundMacros,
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
const toolWorkspace = document.querySelector(".tool-workspace");
const toolPanels = [
  ...toolWorkspace.querySelectorAll(".workspace-tools > section"),
];
const toolButtons = [
  ...toolWorkspace.querySelectorAll(".tool-switcher button"),
];
const closeToolButton = document.querySelector("#close-tool");
const soundsTool = document.querySelector("#sounds-tool");
const helpTool = document.querySelector("#help-tool");
let activeTool = null;
let toolOpener = null;

function syncToolButtons() {
  controls
    .get("Projects")
    .setAttribute(
      "aria-controls",
      activeTool === "pack-tools" && toolOpener === controls.get("Projects")
        ? "pack-tools"
        : "project-tools",
    );
  for (const button of [
    soundsTool,
    helpTool,
    ...toolButtons,
    controls.get("Projects"),
    controls.get("Save"),
  ]) {
    button.setAttribute(
      "aria-expanded",
      button.getAttribute("aria-controls") === activeTool &&
        (button !== controls.get("Save") || shifted),
    );
  }
}

function openTool(id, opener, focus) {
  if (id && id === activeTool && opener === toolOpener) {
    closeTool();
    return;
  }
  activeTool = id;
  toolOpener =
    opener ??
    toolButtons.find((button) => button.getAttribute("aria-controls") === id);
  closeToolButton.hidden = !id;
  for (const panel of toolPanels) panel.hidden = panel.id !== id;
  syncToolButtons();
  if (id && opener)
    (focus ?? document.getElementById(id).querySelector("h2")).focus();
}

function closeTool() {
  const opener = toolOpener;
  openTool(null);
  opener?.focus();
}

for (const button of [soundsTool, helpTool, ...toolButtons]) {
  button.addEventListener("click", () => {
    openTool(button.getAttribute("aria-controls"), button);
  });
}
closeToolButton.addEventListener("click", closeTool);
toolWorkspace.addEventListener("keydown", (event) => {
  if (
    activeTool &&
    event.key === "Escape" &&
    !event.defaultPrevented &&
    !event.target.closest("select, video, input[type=file]")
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
    "Top row mutes. Lower rows launch scenes. Shift + scene saves; Clear + scene deletes.",
  FX: "Choose one of 16 delays or 8 reverbs. Set sends in Mix controls.",
  Sidechain:
    "Choose a drum track to trigger ducking. Set the amount for each track in Mix controls.",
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
let stickyShift = false;
const shiftKeys = new Set();
let fixed = false;
let viewLock = false;
let stepPage = 0;
let patternPage = 0;
let soundPage = 0;
let pack = 0;
let samples = Array(customSampleCount).fill(null);
let legacyPlayers;
const capture = mountCapture(() => (transport?.timer ? audio : null));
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
    capture.stop();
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
    const engine = await enableAudio();
    await capture.startIfArmed(engine);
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

function cycleView(primary, secondary) {
  chooseMode(
    mode !== secondary && (shifted || mode === primary) ? secondary : primary,
  );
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

function setTrackPreset(part, index) {
  part.preset = index;
  if (!part.patch) return;
  part.patch = makePatch(index, pack);
  part.settings = part.patch.macros.map((key) => part.patch.values[key]);
}

function pressPad(index) {
  const part = parts[track];
  if (mode === "Preset") {
    const choice = soundPage * 32 + index;
    setTrackPreset(part, choice);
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
  ...factoryMacros.map(([, label], index) => `${index + 1} ${label}`),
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
    if (input.disabled) return;
    const value = Number(input.value);
    if (index === 0) volume = value;
    else if (index === 9) {
      filter = value;
      describeFilter(input);
    } else {
      const part = parts[track];
      const slot = part.patch ? index - 1 : drumMacros[index - 1][0];
      const position =
        recording && transport?.timer
          ? transport.recordingPosition(track, quantized)
          : null;
      if (position)
        part.patterns[position.slot].steps[position.index].macros[slot] = value;
      else if (shifted || recording)
        pattern().steps[selectedStep].macros[slot] = value;
      else part.settings[slot] = value;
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
    if (shifted) showProjects("Save");
    else void saveSlot();
  },
  "Setup",
).setAttribute("aria-controls", "project-tools");
control(
  utility,
  "Projects",
  "Projects",
  () => {
    if (
      activeTool !== "pack-tools" &&
      (shifted ||
        (activeTool === "project-tools" &&
          toolOpener === controls.get("Projects")))
    ) {
      openTool("pack-tools", controls.get("Projects"));
    } else showProjects("Projects");
  },
  "Packs",
).setAttribute("aria-controls", "project-tools");
control(utility, "Shift", "Shift", () => {
  stickyShift = !stickyShift;
  updateShift();
  report(
    shifted
      ? "Shift on. Secondary panel functions are available."
      : "Shift off.",
  );
}).setAttribute("aria-keyshortcuts", "Shift");

function updateShift() {
  const next = stickyShift || shiftKeys.size > 0;
  if (next === shifted) return;
  shifted = next;
  tempoTaps.length = 0;
  render();
}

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
  () => cycleView("Note", "Expanded"),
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
      render();
    } else chooseMode("Velocity");
  },
  "Fixed",
);
control(
  ".left-rail",
  "Gate",
  "Gate",
  () => cycleView("Gate", "Microstep"),
  "Micro Step",
);
control(
  ".left-rail",
  "Pattern settings",
  "Pattern Settings",
  () => cycleView("Pattern settings", "Probability"),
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
      render();
    } else chooseMode("Patterns");
  },
  "View Lock",
);
control(".right-rail", "Mixer", "Mixer", () => chooseMode("Mixer"));
control(
  ".right-rail",
  "Effects",
  "FX",
  () => cycleView("FX", "Sidechain"),
  "Side Chain",
);
control(".right-rail", "Record", "●", recordAction, "Quantise").classList.add(
  "record",
);
control(".right-rail", "Play", "▶", play).classList.add("play");
function recordAction() {
  if (!shifted) return toggleRecord();
  quantized = !quantized;
  report(quantized ? "Record quantization on." : "Record quantization off.");
  render();
}

function toggleRecord() {
  recording = !recording;
  report(
    recording
      ? "Note recording armed. Select a step or play the pads during playback."
      : "Note recording off.",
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
    event.key === "Shift" &&
    !main.inert &&
    !event.isComposing &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.target.closest("input, select, textarea, [contenteditable], dialog")
  ) {
    shiftKeys.add(event.code);
    updateShift();
    return;
  }
  if (
    !performanceShortcuts.checked ||
    main.inert ||
    event.defaultPrevented ||
    event.isComposing ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  )
    return;

  const target = event.target;
  if (
    target.closest(
      "input, select, textarea, [contenteditable], audio, video, dialog, a, summary, .tool-workspace, .session-bar",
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
  if (key === "r" || key === "R") return run(recordAction);
  if (event.shiftKey) return;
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
document.addEventListener("keyup", (event) => {
  if (event.key === "Shift" && shiftKeys.delete(event.code)) updateShift();
});
function releaseShiftKeys() {
  shiftKeys.clear();
  updateShift();
}
window.addEventListener("blur", releaseShiftKeys);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) releaseShiftKeys();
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
  syncToolButtons();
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
  main.classList.toggle("shifted", shifted);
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
    const macro = index > 0 && index < 9;
    const drum = macro && !part.patch ? drumMacros[index - 1] : null;
    const slot = part.patch ? index - 1 : drum?.[0];
    input.disabled = macro && slot === undefined;
    const value =
      index === 0
        ? volume
        : index === 9
          ? filter
          : ((shifted || recording ? step.macros[slot] : undefined) ??
            part.settings[slot] ??
            0);
    input.value = value;
    if (index === 9) describeFilter(input);
    dial.style.setProperty("--angle", `${value * 270 - 135}deg`);
    if (macro) {
      const key = part.patch?.macros[slot];
      const [factoryKey, factoryLabel] = factoryMacros[index - 1];
      const label = part.patch
        ? key === factoryKey
          ? factoryLabel
          : synthMacros.find(([name]) => name === key)[1]
        : (drum?.[1] ?? "—");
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
  renderMixPanel();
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

const mixFields = document.querySelector("#mix-fields");
const mixTrack = document.querySelector("#mix-track");
function addMixField(group, name, input) {
  const label = document.createElement("label");
  label.append(name, input);
  mixFields.querySelector(`#mix-${group}-fields`).append(label);
}
const mixControls = [
  ["channel", "level", "Level"],
  ["channel", "pan", "Pan"],
  ["channel", "muted", "Mute"],
  ["send", "delay", "Delay send"],
  ["send", "reverb", "Reverb send"],
  ["send", "duck", "Sidechain"],
].map(([group, key, name]) => {
  const input = document.createElement("input");
  input.type = key === "muted" ? "checkbox" : "range";
  input.min = key === "pan" ? -1 : 0;
  input.max = 1;
  input.step = 0.01;
  addMixField(group, name, input);
  input.addEventListener("input", () => {
    channels[track][key] =
      key === "muted" ? input.checked : input.valueAsNumber;
    applyMix();
    render();
  });
  return { key, input };
});
const compressor = document.createElement("input");
compressor.type = "checkbox";
addMixField("master", "Compressor", compressor);
compressor.addEventListener("change", () => {
  effects.compressor = compressor.checked;
  audio?.mix.setEffects(effects, bpm);
});
function renderMixPanel() {
  mixTrack.textContent = tracks[track];
  for (const { key, input } of mixControls) {
    if (key === "muted") input.checked = channels[track].muted;
    else input.value = channels[track][key];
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
const packStatus = document.querySelector("#pack-status");
const demoStatus = document.querySelector("#demo-status");
const sampleFile = document.querySelector("#sample-file");
const sampleStatus = document.querySelector("#sample-status");
const sampleSlots = document.querySelector("#sample-slots");
const changeDialog = document.querySelector("#confirm-change");
const changeHeading = changeDialog.querySelector("h2");
const changeMessage = changeDialog.querySelector("p");
const changeAction = changeDialog.querySelector('button[value="apply"]');

function soundButtons(id, names, activate) {
  const group = document.getElementById(id);
  return names.map((name, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.addEventListener("click", () => void activate(index));
    group.append(button);
    return button;
  });
}

const packButtons = soundButtons("sound-packs", packNames, changePack);
packButtons.forEach((button, index) => {
  button.setAttribute("aria-pressed", index === pack);
});
soundButtons("sound-demos", demoNames, loadDemo);
document.querySelector("#browse-presets").addEventListener("click", () => {
  chooseMode("Preset");
  openTool(null);
  pads[focusedPad].focus();
});

let importingSlot;
const sampleRows = Array.from({ length: customSampleCount }, (_, index) => {
  const row = document.createElement("li");
  const number = document.createElement("span");
  number.className = "sample-number";
  number.textContent = index + 1;
  const name = document.createElement("span");
  name.className = "sample-name";
  const button = document.createElement("button");
  button.type = "button";
  button.addEventListener("click", () => {
    if (projectBusy) return;
    importingSlot = index;
    sampleFile.click();
  });
  row.append(number, name, button);
  sampleSlots.append(row);
  return { name, button };
});

function applySamples(next) {
  samples = next ?? Array(customSampleCount).fill(null);
  audio?.setSamples(samples);
  samples.forEach((sample, index) => {
    const { name, button } = sampleRows[index];
    const action = sample ? "Replace" : "Import";
    name.textContent = sample?.name ?? "Empty";
    button.textContent = action;
    button.setAttribute("aria-label", `${action} sample in slot ${index + 1}`);
  });
  sampleStatus.textContent = "";
}
applySamples(samples);

sampleFile.addEventListener("change", async () => {
  const file = sampleFile.files[0];
  sampleFile.value = "";
  const slot = importingSlot;
  importingSlot = undefined;
  if (!file || slot === undefined || projectBusy) return;
  projectBusy = true;
  sampleStatus.textContent = "Importing sample…";
  try {
    const imported = await importSample(file);
    if (
      samples[slot] &&
      !(await confirmChange(
        `Replace sample in slot ${slot + 1}?`,
        `Hits that use this slot will play ${imported.name} instead.`,
        "Replace sample",
      ))
    ) {
      sampleStatus.textContent = "Kept the current sample.";
      return;
    }
    const next = samples.slice();
    next[slot] = imported;
    applySamples(next);
    sampleStatus.textContent = `Sample added to slot ${slot + 1}.`;
    recoverSoon();
    render();
  } catch (error) {
    sampleStatus.textContent = error.message.startsWith("Choose ")
      ? error.message
      : "Could not read that audio file. Try a WAV or MP3.";
  } finally {
    projectBusy = false;
  }
});
for (let slot = 1; slot <= 64; slot++)
  projectSlot.add(new Option(`Slot ${slot}`, slot));
let overwrite = null;
let projectBusy = false;
let recoveryTimer;

function confirmChange(title, message, action) {
  changeHeading.textContent = title;
  changeMessage.textContent = message;
  changeAction.textContent = action;
  changeDialog.returnValue = "";
  return new Promise((resolve) => {
    changeDialog.addEventListener(
      "close",
      () => resolve(changeDialog.returnValue === "apply"),
      { once: true },
    );
    changeDialog.showModal();
  });
}

function captureBlocksChange(status) {
  if (!capture.busy) return false;
  status("Finish or cancel the WAV recording first.");
  return true;
}

async function confirmProjectLoad(title, action, status) {
  if (captureBlocksChange(status)) return false;
  if (starting) {
    status("Wait for playback to start, then try again.");
    return false;
  }
  const confirmed = await confirmChange(
    title,
    "This replaces your session. Cancel to save it first.",
    action,
  );
  if (!confirmed) status("Kept the current project.");
  return confirmed;
}

function showProjects(key) {
  openTool("project-tools", controls.get(key), projectSlot);
}

function selectPack(index) {
  if (pack !== index) audio?.selectPack(index);
  pack = index;
  packButtons.forEach((button, index) => {
    button.setAttribute("aria-pressed", index === pack);
  });
  packStatus.textContent = "";
  overwrite = null;
  soundPage = 0;
}

function changePack(nextPack) {
  if (projectBusy || nextPack === pack) return;
  demoStatus.textContent = "";
  if (captureBlocksChange((message) => (packStatus.textContent = message)))
    return;
  const synths = parts.filter((part) => part.patch);
  const factory = synths.filter((part) => hasFactoryPatch(part, pack));
  selectPack(nextPack);
  for (const part of factory) setTrackPreset(part, part.preset);
  packStatus.textContent =
    factory.length < synths.length ? "Edited patches kept." : "";
  render();
  recoverSoon();
}

async function loadDemo(demo) {
  if (projectBusy) return;
  const status = (message) => (demoStatus.textContent = message);
  packStatus.textContent = "";
  projectBusy = true;
  try {
    if (
      !(await confirmProjectLoad(
        `Load ${demoNames[demo]}?`,
        "Load demo",
        status,
      ))
    )
      return;
    restoreProject(demoProject(pack, demo));
    status(`Loaded ${demoNames[demo]}.`);
    await saveRecovery();
  } catch {
    status("Could not load the demo.");
  } finally {
    projectBusy = false;
  }
}

function snapshot() {
  return structuredClone({
    version: 1,
    pack,
    samples,
    players: legacyPlayers,
    bpm,
    swing,
    volume,
    filter,
    bipolarFilter: true,
    bipolarDrumEQ: true,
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
  if (!state.bipolarDrumEQ) {
    for (const part of state.parts) upgradeSoundMacros(part);
  }
  selectPack(state.pack ?? 0);
  applySamples(state.samples);
  legacyPlayers = state.players;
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
  if (activeTool !== "project-tools") report(message);
}

function slotKey(slot) {
  return pack === 0 ? `slot-${slot}` : `pack-${pack}-slot-${slot}`;
}

async function saveSlot() {
  if (projectBusy) return;
  const slot = projectSlot.value;
  const key = slotKey(slot);
  const state = snapshot();
  projectBusy = true;
  try {
    if (overwrite !== key && (await readProject(key))) {
      overwrite = key;
      projectStatus(`Slot ${slot} is full. Press Save again to overwrite.`);
      return;
    }
    await writeProject(key, state);
    overwrite = null;
    projectStatus(`Saved to slot ${slot}.`);
  } catch {
    projectStatus("Could not save. Download a backup to keep your changes.");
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
  projectBusy = true;
  overwrite = null;
  const slot = projectSlot.value;
  try {
    const project = await readProject(slotKey(slot));
    if (project) {
      if (
        !(await confirmProjectLoad(
          `Load slot ${slot}?`,
          "Load slot",
          projectStatus,
        ))
      )
        return;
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
    projectStatus("Backup download started.");
  } catch {
    projectStatus("Could not create the project backup.");
  } finally {
    backupButton.disabled = false;
  }
});
const restoreFile = document.querySelector("#restore");
document.querySelector("#restore-button").addEventListener("click", () => {
  if (!projectBusy) restoreFile.click();
});
restoreFile.addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file || projectBusy) return;
  projectBusy = true;
  try {
    const project = await readBackup(file);
    if (!validProject(project) || !Object.hasOwn(scales, project.scaleName))
      throw new Error("Invalid Groove backup.");
    if (
      !(await confirmProjectLoad(
        "Restore this backup?",
        "Restore backup",
        projectStatus,
      ))
    )
      return;
    restoreProject(project);
    await saveRecovery();
    projectStatus("Backup restored. Save to a slot to keep a copy.");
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
    pending.players = pending.players?.map(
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
  const project = snapshot();
  recoveryRevision = Math.max(Date.now(), recoveryRevision + 1);
  const state = { ...project, recoveryRevision };
  let pending;
  try {
    pending = JSON.stringify({
      ...state,
      players: state.players?.map(({ clip, ...settings }) => ({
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
    projectStatus("Session recovery could not be saved. Download a backup.");
    return false;
  }
  try {
    if (pending && sessionStorage.getItem(recoveryKey) === pending)
      sessionStorage.removeItem(recoveryKey);
  } catch {}
  return true;
}

function recoverSoon(event) {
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
if (matchMedia("(min-width: 1240px)").matches) openTool("mix-tools");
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
    } else {
      changeTrack(4);
    }
  })
  .catch(() => {
    changeTrack(4);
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
  const sections =
    choice === "chain"
      ? state.sceneChain.map((index) => state.scenes[index])
      : choice === "scenes"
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
    exportStatus.textContent = "Stereo WAV download started.";
  } catch {
    exportStatus.textContent =
      choice === "chain"
        ? "Could not render that arrangement. Try a shorter scene chain."
        : "Could not render that arrangement. Try fewer bars.";
  } finally {
    exportButton.disabled = false;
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
        if (captureBlocksChange(projectStatus)) return;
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
render();

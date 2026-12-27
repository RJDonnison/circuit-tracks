import { GrooveAudio } from "./audio.js";
import { mountCapture } from "./capture.js";
import { demoNames, demoProject } from "./library.js";
import { customSampleCount, importSample } from "./samples.js";
import { defaultChannel, defaultEffects, roomNames } from "./mix.js";
import {
  backupBlob,
  decodeSong,
  deleteProject,
  download,
  encodeSong,
  readBackup,
  projectSlots,
  readProject,
  validProject,
  wav,
  writeProject,
  writeRecovery,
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
  drumName,
  synthMacros,
  upgradeSoundMacros,
} from "./sounds.js";
import {
  newSession,
  noteName,
  padNote,
  pressGate,
  mutate,
  upgradeRates,
  drumTicks,
  noteTick,
  recordedGate,
  rates,
  patternOrder,
  playbackStep,
  stepDuration,
  sceneDuration,
  emptyStep,
  newPattern,
  patternLength,
  resizePattern,
  directions,
  tracks,
  Transport,
} from "./sequencer.js";

import { mountLearn } from "./learn/panel.js";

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
  document.querySelector("#learn-tool"),
  document.querySelector("#sounds-tool"),
  document.querySelector("#help-tool"),
];
const closeToolButton = document.querySelector("#close-tool");
let activeTool = null;
let toolOpener = null;
let practice = null;
let practiceListener;
let switchingPractice = false;
let learn;

function syncToolButtons() {
  for (const button of toolButtons) {
    button.setAttribute(
      "aria-expanded",
      button.getAttribute("aria-controls") === activeTool,
    );
  }
}

function openTool(id, opener) {
  if (id && id === activeTool && opener === toolOpener) {
    closeTool();
    return;
  }
  activeTool = id;
  toolOpener = opener;
  toolWorkspace.hidden = !id;
  closeToolButton.hidden = !id;
  for (const panel of toolPanels) panel.hidden = panel.id !== id;
  syncToolButtons();
  learn?.visible(id === "learn-tools");
  if (id) document.getElementById(id).querySelector("h2").focus();
}

function closeTool() {
  if (activeTool === "learn-tools" && learn?.close()) return;
  const opener = toolOpener;
  openTool(null);
  opener?.focus();
}

for (const button of toolButtons) {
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
  "#f2a9cf",
  "#edbd7c",
  "#f3dd83",
  "#ab8cee",
  "#8cdae0",
];
const modes = {
  Tempo:
    "Dial 1 sets BPM, 2 sets swing and 5 sets click volume. Press Tempo again to return.",
  Note: "Steps above, notes or samples below. Use Hold pad to keep a step or sample selected while editing.",
  Mixer:
    "Top row mutes playback. Use ▼ for pan or ▲ for levels (0–127). Drag a dial, or click its top or bottom to adjust.",
  FX: "Choose a delay or reverb. The knobs then set each track's send to it.",
  Sidechain:
    "Top pads 5–8 pick the trigger drum. Dials set the sidechain amount for each track. ▼ ▲ switch the Synth and MIDI pads.",
  Scales: "Choose a root on the upper keys and a scale on the lower pads.",
  Expanded: "Notes or drum pads only. Press Note again to return.",
  Patterns:
    "Use Chain patterns to pick two pads in the same track. ▼ ▲ switch banks. Shift switches patterns at once.",
  "Pattern settings":
    "Press a step to set the end, Shift + step for the start. Then rate and direction.",
  Velocity: "Pick a step above, then set its velocity.",
  Gate: "Pick a step above, then its length. Press the last lit pad to shorten it.",
  Microstep:
    "Pick a step above. Set its offsets on the third row. Pad 24 ties, pad 32 holds 16 steps.",
  Probability: "Pick a step above, then set its chance of playing.",
  Preset:
    "Choose a sound. Columns are bass, keys, pad, pluck, lead, bell, organ and strings. ▼ ▲ show more.",
  "Sample Flip":
    "Pick a step above and assign a sample below. ▼ ▲ show more samples.",
  Projects:
    "Choose a pad to load a project. Press Save twice to update the current slot, or press Save and choose a pad.",
  Setup:
    "Shift toggles Sticky Shift. Pad 24 dims the pads. FX toggles the master compressor. Press Play to exit.",
  Packs: "Choose a sound pack.",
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
const rateLabels = ["¼", "¼T", "⅛", "⅛T", "1/16", "1/16T", "1/32", "1/32T"];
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
  "Hungarian minor": [0, 2, 3, 6, 7, 8, 11],
  "Ukrainian Dorian": [0, 2, 3, 6, 7, 9, 10],
  Marva: [0, 1, 4, 6, 7, 9, 11],
  Todi: [0, 1, 3, 6, 7, 8, 11],
  "Whole tone": [0, 2, 4, 6, 8, 10],
  Chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};
const scaleChoices = Object.keys(scales);
// Still playable in projects that already use them.
Object.assign(scales, {
  "Major pentatonic": [0, 2, 4, 7, 9],
  Lydian: [0, 2, 4, 6, 7, 9, 11],
  Hirajoshi: [0, 2, 3, 7, 8],
});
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
let stickyShiftEnabled = true;
let dimPads = false;
let setupReturn = null;
let tempoReturn;
const shiftKeys = new Set();
const livePresses = new Map();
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
let slots = Array(8).fill(0);
let copying = false;
let clearing = false;
let held = null;
let pending = null;
let pickHeldPad = false;
let copySource = null;
let samplePage = 0;
let sidePage = 0;
let projectPage = 0;
let currentProject = 1;
const projectReadout = document.querySelector("#readout-project");
let queuedProject = null;
let savedSlots = new Map();
let mixPan = false;
let fxType = "delay";
let clickLevel = 1;
let clearedAutomation = false;
const clearTravel = new Map();
// Root keys laid out like a piano: black keys above white.
const rootPads = {
  1: 1,
  2: 3,
  4: 6,
  5: 8,
  6: 10,
  8: 0,
  9: 2,
  10: 4,
  11: 5,
  12: 7,
  13: 9,
  14: 11,
};
const fixedVelocity = 96 / 127;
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
const automationLeds = new Set();
const scenes = Array(16).fill(null);
let activeScene = null;
let queuedScene = null;
let sceneChain = [];
let choosingScenes = false;
let firstScene = null;
const holdButton = document.querySelector("#hold-pad");
holdButton.dataset.control = "hold-pad";

function toggleChain() {
  if (mode === "Patterns") return togglePadHold();
  choosingScenes = !choosingScenes;
  firstScene = null;
  report(
    choosingScenes
      ? "Choose the first saved scene, then the last."
      : "Scene selection cancelled.",
  );
  render();
}

function togglePadHold() {
  if (pickHeldPad || held) {
    release();
    report(modes[mode]);
    return;
  }
  pickHeldPad = true;
  render();
  report(
    mode === "Patterns"
      ? "Choose one end of the pattern chain."
      : "Choose a step or sample to hold.",
  );
}
holdButton.addEventListener("click", togglePadHold);

function applyMix(time) {
  if (!audio) return;
  for (const [index, state] of channels.entries()) {
    audio.mix.setChannel(index, state, time, true);
  }
}

function pump(engine, mixer, source, index, time) {
  if (index === source && !mixer[source].muted)
    engine.mix.pump(
      mixer.map((channel) => channel.duck),
      source,
      time,
    );
}

function launchScene(index, time) {
  const scene = scenes[index];
  if (!scene) return;
  for (const [track, part] of parts.entries()) {
    part.chain = scene.chains[track].slice();
    part.queued = null;
    if (!viewLock && time === undefined) slots[track] = part.chain[0];
    channels[track].muted = scene.mutes[track];
    audio?.mix.setMute(track, channels[track].muted, time);
  }
  activeScene = index;
  queuedScene = null;
}

function nextChainedScene(time) {
  const next = (sceneChain.indexOf(activeScene) + 1) % sceneChain.length;
  launchScene(sceneChain[next], time);
}

function queueScene(index) {
  queuedProject = null;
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
    clearing = heldClear;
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
    if (practice && transport?.timer && index !== (queuedScene ?? activeScene))
      practice.performanceChanges++;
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
  { random = Math.random, manual = false } = {},
) {
  if (!manual) {
    if (mixer[index].muted) return;
    for (const [key, value] of Object.entries(step.mix ?? {}))
      engine.mix.setParameter(index, key, value, time);
    if (!step.notes.length || random() >= step.probability) return;
  }
  const settings = part.settings.map(
    (value, macro) => step.macros[macro] ?? value,
  );
  const gates =
    step.gates &&
    Object.fromEntries(
      Object.entries(step.gates).map(([note, gate]) => [
        note,
        duration * (gate + tieLength),
      ]),
    );
  const hits =
    index < 4
      ? [...new Set(step.notes.map((note) => noteTick(step, note)))].map(
          (tick) => [
            tick,
            step.notes.filter((note) => noteTick(step, note) === tick),
          ],
        )
      : drumTicks(step).map((tick) => [tick, step.notes]);
  for (const [tick, notes] of hits.sort((a, b) => a[0] - b[0])) {
    const at = time + (duration * tick) / 6;
    pump(engine, mixer, fx.source, index, at);
    engine.trigger(
      index,
      notes,
      at,
      duration * (step.gate + tieLength),
      settings,
      !manual,
      step.velocity,
      part.patch ?? step.sample ?? part.preset,
      gates,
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
    audio.clickLevel = clickLevel;
    applyMaster();
    applyMix();
    audio.mix.setEffects(effects, bpm);
  }
  await audio.resume();
  return audio;
}

function applyMaster(time) {
  if (!audio) return;
  const now = time ?? audio.context.currentTime;
  audio.output.gain.setTargetAtTime(volume, now, 0.015);
  audio.setMasterFilter(filter, false, now);
}

async function play() {
  if (mode === "Setup") {
    const { view, page } = setupReturn;
    setupReturn = null;
    chooseMode(view, page);
    return;
  }
  const resume = shifted;
  if (starting) return;
  if (transport?.timer) {
    finishRecordedNotes();
    capture.stop();
    transport.stop();
    if (queuedProject) loadQueuedProject();
    else if (queuedScene != null) launchScene(queuedScene);
    transport.boundary = null;
    transport.afterCycle = null;
    audio.mix.resetDuck();
    applyMix();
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
    if (sceneChain.length) {
      if (resume)
        transport.afterCycle = sceneChain.length > 1 ? nextChainedScene : null;
      else queueScene(sceneChain[0]);
    }
    transport.start(resume);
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
  const previous = cursorPad();
  const moved = next !== cursor;
  const changedPattern = next?.slot !== cursor?.slot;
  const changedTransport = transportRevision !== transport.revision;
  cursor = next;
  transportRevision = transport.revision;

  let refresh = changedTransport && (mode === "Patterns" || mode === "Mixer");
  if (next && !viewLock && !held && !pending && !pickHeldPad) {
    if (stepModes.has(mode)) {
      const index =
        next.index % patternLength(parts[track].patterns[next.slot]);
      const page = Math.floor(index / 16);
      if (slots[track] !== next.slot || stepPage !== page) {
        slots[track] = next.slot;
        stepPage = page;
        selectedStep = index;
        refresh = true;
      }
    } else if (mode === "Patterns" && changedPattern) {
      slots[track] = next.slot;
      patternPage = Math.floor(next.slot / 4);
      refresh = true;
    }
  }
  if (refresh) {
    render();
  } else if (moved) {
    const current = cursorPad();
    pads[previous]?.classList.remove("cursor", "recording");
    pads[current]?.classList.add("cursor", ...(recording ? ["recording"] : []));
  }
  if (mode === "Patterns") {
    const playingSlots = parts.map((_, lane) => transport.cursor(lane)?.slot);
    pads.forEach((pad, index) => {
      const slot = patternPage * 4 + Math.floor(index / 8);
      pad.classList.toggle("playing-pattern", playingSlots[index % 8] === slot);
    });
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

function finishRecordedNote(press, now = performance.now()) {
  const recorded = press.recorded;
  if (!recorded) return;
  delete press.recorded;
  const { step, note, duration } = recorded;
  if (step.gates?.[note] === undefined) return;
  step.gates[note] = recordedGate((now - press.started) / 1000, duration);
  recoverSoon();
  if (mode === "Gate") render();
}

function finishRecordedNotes() {
  const now = performance.now();
  for (const press of livePresses.values()) finishRecordedNote(press, now);
}

async function audition(index, note, previewSound, press, sampleFlip = false) {
  const part = parts[index];
  part.note = note;
  const sound = previewSound ?? part.patch ?? part.preset;
  const position =
    (previewSound === undefined || sampleFlip) &&
    recording &&
    (transport?.timer
      ? transport.recordingPosition(index, quantized)
      : { slot: slots[index], index: selectedStep, micro: 0 });
  if (position) {
    const step = part.patterns[position.slot].steps[position.index];
    if (index >= 4) {
      if (step.notes.length && transport?.timer) {
        step.ticks = [
          ...new Set([...drumTicks(step).map(Math.floor), position.micro]),
        ].sort();
        step.micro = step.ticks[0];
      } else {
        delete step.ticks;
        step.micro = position.micro;
      }
      step.retrigger = 1;
      step.notes = [0];
      if (sampleFlip) {
        if ((step.sample ?? part.preset) !== sound) step.probability = 1;
        step.sample = sound === part.preset ? null : sound;
      }
    } else {
      if (!step.notes.includes(note) && step.notes.length === 6) {
        const oldest = step.notes.shift();
        delete step.offsets?.[oldest];
        delete step.gates?.[oldest];
      }
      if (step.notes.some((other) => other !== note)) {
        step.offsets = { ...step.offsets, [note]: position.micro };
      } else {
        step.micro = position.micro;
        delete step.offsets;
      }
      if (!step.notes.includes(note)) step.notes.push(note);
      if (press && position.duration) {
        for (const previous of livePresses.values()) {
          if (
            previous.recorded?.step === step &&
            previous.recorded.note === note
          )
            delete previous.recorded;
        }
        step.gates = { ...step.gates, [note]: 1 / 6 };
        press.recorded = { step, note, duration: position.duration };
      }
    }
    if (fixed) step.velocity = fixedVelocity;
    render();
    recoverSoon();
  }
  try {
    await enableAudio();
    if (press?.cancelled) return;
    const time = audio.context.currentTime + 0.004;
    if (previewSound === undefined || sampleFlip)
      pump(audio, channels, effects.source, index, time);
    const releaseVoice = audio.trigger(
      index,
      [note],
      time,
      press ? (press.duration ?? Infinity) : 0.2,
      part.settings,
      false,
      1,
      sound,
    );
    if (press) press.releaseVoice = releaseVoice;
  } catch {
    report("Audio could not start. Tap a playable pad to retry.");
  }
}

function samplePageCount() {
  return Math.ceil(
    (sampleCount + (samples.some(Boolean) ? customSampleCount : 0)) / 16,
  );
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
    ? drumName(index, pack)
    : samples[index - sampleCount]?.name;
}

function chooseMode(next, page = 0) {
  dropHold();
  choosingScenes = false;
  firstScene = null;
  mode = next;
  if (next === "Sidechain" && track < 4) sidePage = Math.floor(track / 2);
  copySource = null;
  soundPage = page;
  if (next === "Projects") {
    projectPage = currentProject > 32 ? 1 : 0;
    void refreshSlots();
  }
  render();
  report(
    mode === "Preset" && track >= 4
      ? "Choose a sample. ▼ ▲ show more."
      : modes[mode],
  );
}

function cycleView(primary, secondary) {
  chooseMode(
    mode !== secondary && (shifted || mode === primary) ? secondary : primary,
  );
}

function changeTrack(index) {
  track = index;
  soundPage = 0;
  dropHold();
  if (mode === "Sample Flip" && index < 4) chooseMode("Note");
  cursor = transport?.cursor(track) ?? null;
  if (!viewLock) {
    selectedStep = 0;
    stepPage = 0;
  }
  render();
}

async function refreshSlots() {
  try {
    savedSlots = await projectSlots();
  } catch {
    savedSlots = new Map();
  }
  if (mode === "Projects") render();
}

function chainPatterns(target, from, to) {
  const part = parts[target];
  const chain = Array.from(
    { length: Math.abs(to - from) + 1 },
    (_, offset) => Math.min(from, to) + offset,
  );
  if (transport?.timer) part.queued = chain;
  else part.chain = chain;
  slots[target] = chain[0];
  report(
    `${tracks[target]} · ${chain.map((value) => value + 1).join(" → ")}${transport?.timer ? " queued" : ""}`,
  );
  recoverSoon();
}

function sameFamily(one, other) {
  return one < 4 === other < 4;
}

function selectPattern(index) {
  const target = index % 8;
  const slot = patternPage * 4 + Math.floor(index / 8);
  const part = parts[target];
  if (held?.kind === "pattern" && held.latched && held.track !== target) {
    report("Choose the other end in the same track column.");
    return;
  }
  if (held?.kind === "pattern" && held.track === target && held.slot !== slot) {
    chainPatterns(target, held.slot, slot);
    if (held.latched) dropHold();
    else held.used = true;
    render();
    return;
  }
  if (clearing) {
    part.patterns[slot] = newPattern();
    clearing = heldClear;
    report(`${tracks[target]} pattern ${slot + 1} cleared.`);
  } else if (copying) {
    if (!copySource) {
      copySource = { kind: "pattern", track: target, slot };
      report("Now choose where to copy it.");
    } else if (
      copySource.kind === "pattern" &&
      sameFamily(copySource.track, target)
    ) {
      part.patterns[slot] = structuredClone(
        parts[copySource.track].patterns[copySource.slot],
      );
      copying = false;
      copySource = null;
      report(`Copied to ${tracks[target]} pattern ${slot + 1}.`);
    } else report("Copy between synth tracks or between drum tracks.");
    render();
    return;
  } else if (shifted) {
    if (!viewLock) {
      part.chain = [slot];
      part.queued = null;
      transport?.jump(target);
    }
    report(`${tracks[target]} · ${slot + 1}`);
  } else {
    if (transport?.timer) part.queued = [slot];
    else part.chain = [slot];
    report(
      `${tracks[target]} · ${slot + 1}${transport?.timer ? " queued" : ""}`,
    );
  }
  slots[target] = slot;
  const keep = held;
  changeTrack(target);
  held = keep;
  render();
}

function setTrackPreset(part, index, bank = pack) {
  part.preset = index;
  if (!part.patch) return;
  part.patch = makePatch(index, bank);
  part.settings = part.patch.macros.map((key) => part.patch.values[key]);
}

function copyStep(stepIndex) {
  if (!copySource) {
    copySource = {
      kind: "step",
      track,
      step: structuredClone(pattern().steps[stepIndex]),
    };
    report("Now choose the destination step.");
  } else if (
    copySource.kind === "step" &&
    sameFamily(copySource.track, track)
  ) {
    pattern().steps[stepIndex] = copySource.step;
    copying = false;
    copySource = null;
    report(`Copied to step ${stepIndex + 1}.`);
  } else report("Copy between synth tracks or between drum tracks.");
}

function toggleNote(step, note) {
  if (step.notes.includes(note)) {
    step.notes = step.notes.filter((other) => other !== note);
    delete step.offsets?.[note];
    delete step.gates?.[note];
  } else {
    if (step.notes.length >= 6) return report("A step holds up to six notes.");
    if (!step.notes.length && fixed) step.velocity = fixedVelocity;
    step.notes = [...step.notes, note];
    void audition(track, note, parts[track].patch);
  }
}

function keyboardNote(index) {
  const row =
    (mode === "Expanded" ? 3 : 1) -
    Math.floor((index - (mode === "Expanded" ? 0 : 16)) / 8);
  return padNote(row, index % 8, octave, scales[scaleName], root);
}

function assignStepSample(step, index, sample) {
  step.sample = sample;
  if (sample != null && !step.notes.length) step.notes = [0];
  report(
    `Step ${index + 1} · ${sample == null ? "Track sample" : sampleName(sample)}`,
  );
  recoverSoon();
}

function pressSample(sample) {
  if (held?.kind === "step") {
    assignStepSample(pattern().steps[selectedStep], selectedStep, sample);
    held.used = true;
    void audition(track, 0, sample);
  } else if (shifted) {
    void audition(track, 0, sample);
  } else {
    parts[track].preset = sample;
    void audition(track, 0);
    recoverSoon();
  }
  render();
}

async function playMutedStep(index, step, rate) {
  try {
    const engine = await enableAudio();
    triggerStep(
      engine,
      parts[index],
      channels,
      effects,
      index,
      step,
      engine.context.currentTime + 0.004,
      stepDuration(bpm, rate, 50, 0),
      0,
      { manual: true },
    );
  } catch {
    report("Audio could not start. Tap the step to retry.");
  }
}

function pressStep(index) {
  const stepIndex = index + stepPage * 16;
  const current = pattern();
  const step = current.steps[stepIndex];
  if (held?.kind === "step" && held.step !== stepIndex) dropHold();
  if (clearing) {
    current.steps[stepIndex] = emptyStep();
    clearing = heldClear;
  } else if (held?.kind === "sample" && mode === "Note") {
    assignStepSample(step, stepIndex, held.sample);
    held.used = true;
  } else if (copying) {
    copyStep(stepIndex);
  } else if (mode === "Pattern settings") {
    if (shifted) {
      current.start = stepIndex;
      current.end = Math.max(current.end, stepIndex);
    } else {
      current.end = stepIndex;
      current.start = Math.min(current.start, stepIndex);
    }
    report(`Pattern range: ${current.start + 1}–${current.end + 1}.`);
  } else if (
    channels[track].muted &&
    step.notes.length &&
    !shifted &&
    (mode === "Note" ||
      (track >= 4 && (mode === "Velocity" || mode === "Gate")))
  ) {
    void playMutedStep(track, step, current.rate);
  } else if (mode === "Note" && !recording && !shifted) {
    if (step.notes.length) {
      step.notes = [];
      delete step.offsets;
      delete step.gates;
      delete step.ticks;
    } else {
      step.notes = [track < 4 ? parts[track].note : 0];
      if (fixed) step.velocity = fixedVelocity;
    }
  }
  selectedStep = stepIndex;
  render();
}

function pressValue(index) {
  const step = pattern().steps[selectedStep];
  const value = index - 16;
  if (mode === "Pattern settings") {
    if (value < 8) pattern().rate = value;
    else if (value >= 12) pattern().direction = value - 12;
  } else if (mode === "Velocity") step.velocity = (value + 1) / 16;
  else if (mode === "Probability") step.probability = (value + 1) / 8;
  else if (!step.notes.length) report("Add a note to this step first.");
  else if (mode === "Gate") {
    step.gate = pressGate(displayGate(step), value + 1);
    delete step.gates;
  } else if (value === 7) step.tie = !step.tie;
  else if (value === 15) {
    step.gate = 16;
    delete step.gates;
  } else if (value < 6 && track >= 4) {
    const ticks = drumTicks(step).map(Math.floor);
    const next = ticks.includes(value)
      ? ticks.filter((tick) => tick !== value)
      : [...ticks, value];
    if (next.length) {
      step.ticks = [...new Set(next)].sort();
      step.micro = step.ticks[0];
      step.retrigger = 1;
    }
  } else if (value < 6) {
    const note = selectedNote(step);
    step.offsets = { ...step.offsets, [note]: value };
  } else if (value >= 8 && step.notes[value - 8] !== undefined) {
    parts[track].note = step.notes[value - 8];
  }
  render();
}

function selectedNote(step) {
  return step.notes.includes(parts[track].note)
    ? parts[track].note
    : step.notes[0];
}

function displayGate(step) {
  return step.notes.length
    ? Math.max(...step.notes.map((note) => step.gates?.[note] ?? step.gate))
    : step.gate;
}

function recordingSample(index) {
  if (track < 4 || !recording || !transport?.timer || held || pickHeldPad)
    return undefined;
  if (mode === "Preset") return soundPage * 32 + index;
  if (mode === "Note" && index >= 16) return samplePage * 16 + index - 16;
}

function pressPad(index, press) {
  if (mode !== "Projects") cancelSave();
  if (pickHeldPad) {
    const target = holdTarget(index);
    if (target) hold({ ...target, latched: true });
    return;
  }
  const part = parts[track];
  const sample = recordingSample(index);
  if (sample !== undefined && !shifted) {
    void audition(track, 0, sample, press, true);
  } else if (mode === "Preset") {
    const choice = soundPage * 32 + index;
    setTrackPreset(part, choice);
    report(track < 4 ? part.patch.name : sampleName(choice));
    render();
    void audition(track, part.note, part.patch ?? choice);
  } else if (mode === "Sample Flip" && index >= 16) {
    const sample = soundPage * 16 + index - 16;
    const step = pattern().steps[selectedStep];
    assignStepSample(
      step,
      selectedStep,
      step.sample === sample ? null : sample,
    );
    render();
    void audition(track, 0, step.sample ?? part.preset);
  } else if (mode === "Mixer" && index < 8) {
    if (practice && transport?.timer) practice.performanceChanges++;
    channels[index].muted = !channels[index].muted;
    audio?.mix.setMute(index, channels[index].muted);
    render();
  } else if (mode === "Mixer" && index >= 16) {
    pressScene(index - 16);
  } else if (mode === "FX" && index < 24) {
    fxType = index < 16 ? "delay" : "reverb";
    if (index < 16) effects.delay = index;
    else effects.reverb = index - 16;
    audio?.mix.setEffects(effects, bpm);
    render();
  } else if (mode === "Sidechain") {
    if (index >= 4 && index < 8) effects.source = index;
    else if (index >= 16) {
      const target = sidePage * 2 + Math.floor((index - 16) / 8);
      channels[target].duck = (index % 8) / 7;
    }
    audio?.mix.resetDuck();
    render();
  } else if (mode === "Scales") {
    if (index < 16) root = rootPads[index] ?? root;
    else scaleName = scaleChoices[index - 16];
    render();
  } else if (mode === "Patterns") {
    selectPattern(index);
  } else if (mode === "Setup" && index === 23) {
    dimPads = !dimPads;
    try {
      localStorage.setItem("groove-dim-pads", String(dimPads));
    } catch {}
    render();
  } else if (mode === "Projects") {
    pressSlot(projectPage * 32 + index + 1);
  } else if (mode === "Packs") {
    changePack(index);
    render();
  } else if (mode === "Expanded") {
    if (track < 4) void audition(track, keyboardNote(index), undefined, press);
    else void audition(index - 24, 0);
  } else if (stepModes.has(mode) && index < 16) {
    pressStep(index);
  } else if (stepModes.has(mode) && mode !== "Note") {
    pressValue(index);
  } else if (mode === "Note") {
    if (track >= 4) pressSample(samplePage * 16 + index - 16);
    else if (held?.kind === "step") {
      toggleNote(pattern().steps[selectedStep], keyboardNote(index));
      held.used = true;
      render();
      recoverSoon();
    } else void audition(track, keyboardNote(index), undefined, press);
  }
}

function pressScene(scene) {
  if (held?.kind === "scene" && held.scene !== scene) {
    choosingScenes = true;
    firstScene = held.scene;
    held.used = true;
    selectScene(scene);
    choosingScenes = false;
    firstScene = null;
    render();
  } else if (copying) {
    if (!copySource) {
      if (!scenes[scene]) return report("Choose a saved scene to copy.");
      copySource = { kind: "scene", scene: structuredClone(scenes[scene]) };
      report("Now choose where to copy it.");
    } else if (copySource.kind === "scene") {
      scenes[scene] = copySource.scene;
      copying = false;
      copySource = null;
      report(`Copied to scene ${scene + 1}.`);
    }
    render();
  } else selectScene(scene);
}

// Holding a pad: press and hold with a pointer, or right-click to keep it held
// with a mouse.
function holdTarget(index) {
  if (clearing || copying) return null;
  if (stepModes.has(mode) && index < 16)
    return { kind: "step", step: index + stepPage * 16, index };
  if (mode === "Note" && track >= 4 && index >= 16) {
    const sample = samplePage * 16 + index - 16;
    if (sampleName(sample)) return { kind: "sample", sample, index };
  }
  if (mode === "Patterns")
    return {
      kind: "pattern",
      track: index % 8,
      slot: patternPage * 4 + Math.floor(index / 8),
      index,
    };
  if (mode === "Mixer" && index >= 16 && scenes[index - 16])
    return { kind: "scene", scene: index - 16, index };
  return null;
}

function hold(target) {
  held = target;
  pending = null;
  pickHeldPad = false;
  if (target.kind === "step") {
    selectedStep = target.step;
    const step = pattern().steps[selectedStep];
    if (!transport?.timer && step.notes.length)
      for (const note of step.notes)
        void audition(
          track,
          note,
          parts[track].patch ?? step.sample ?? parts[track].preset,
        );
  }
  render();
  if (target.kind === "pattern" && target.latched)
    report(
      `${tracks[target.track]} pattern ${target.slot + 1} held. Choose the other end in the same column.`,
    );
}

function commitPending() {
  if (!pending) return;
  clearTimeout(pending.timer);
  hold(pending);
}

// End any hold. A pointer still down on the pad must not tap it on release.
function dropHold() {
  if (pending) clearTimeout(pending.timer);
  if (held && !held.latched) pads[held.index].dataset.skip = "yes";
  held = pending = null;
  pickHeldPad = false;
}

function release() {
  if (!held && !pending && !pickHeldPad) return;
  dropHold();
  render();
}

function sameTarget(one, other) {
  return (
    one &&
    other &&
    ["kind", "step", "track", "slot", "scene", "sample"].every(
      (key) => one[key] === other[key],
    )
  );
}

function toggleHold(index) {
  const target = holdTarget(index);
  if (!target) return;
  if (sameTarget(held, target)) release();
  else hold({ ...target, latched: true });
}

function control(container, name, label, action, secondary = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.tabIndex = -1;
  button.className = "key";
  button.dataset.control = name.toLowerCase().replaceAll(" ", "-");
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
  if (action)
    button.addEventListener("click", (event) => {
      if (mode === "Setup" && !["Shift", "Effects", "Play"].includes(name))
        return;
      if (
        name !== "Save" &&
        !(mode === "Projects" && name.startsWith("Octave"))
      )
        cancelSave();
      action(event);
    });
  document.querySelector(container).append(button);
  controls.set(name, button);
  return button;
}

const controlHolds = new Map();

function momentaryControl(name, begin, delay = 400, chord = false) {
  const button = controls.get(name);
  let skip = false;
  button.addEventListener("pointerdown", (event) => {
    if (mode === "Setup") return;
    if (event.button !== 0 || controlHolds.has(event.pointerId)) return;
    skip = false;
    const hold = {
      chord,
      activate() {
        clearTimeout(hold.timer);
        hold.finish ??= begin() ?? (() => {});
        skip = true;
      },
    };
    hold.timer = setTimeout(hold.activate, delay);
    controlHolds.set(event.pointerId, hold);
  });
  button.addEventListener(
    "click",
    (event) => {
      if (!skip || !event.detail) return;
      skip = false;
      event.stopImmediatePropagation();
    },
    true,
  );
}

function endControlHold(pointer, cancelled) {
  const heldControl = controlHolds.get(pointer);
  if (!heldControl) return;
  controlHolds.delete(pointer);
  clearTimeout(heldControl.timer);
  heldControl.finish?.(cancelled);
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
  input.dataset.control = `dial:${index}`;
  input.tabIndex = -1;
  input.min = "0";
  input.max = "1";
  input.step = "0.01";
  let drag = null;
  let movement;
  function adjust(next) {
    const previous = input.value;
    const step = Number(input.step);
    input.valueAsNumber =
      Math.round(Math.max(0, Math.min(1, next)) / step) * step;
    movement = drag?.moved
      ? next - drag.value
      : clearing
        ? (clearTravel.get(index) ?? 0) + next - Number(previous)
        : undefined;
    if (input.value !== previous || (clearing && movement))
      input.dispatchEvent(new Event("input", { bubbles: true }));
    movement = undefined;
  }
  function finish() {
    if (!clearedAutomation) return;
    clearedAutomation = false;
    clearing = heldClear;
    render();
  }
  input.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    if (drag) return;
    commitPending();
    document.querySelector(".instrument").focus({ preventScroll: true });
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
    const nudge =
      (pendingSave && index === 1) ||
      (mode === "Tempo" && (index === 1 || index === 2))
        ? Number(input.step)
        : 0.05;
    if (position >= 0 && position < 0.4) adjust(drag.value + nudge);
    if (position > 0.6 && position <= 1) adjust(drag.value - nudge);
  });
  input.addEventListener("lostpointercapture", (event) => {
    if (drag?.id === event.pointerId) drag = null;
    finish();
  });
  input.addEventListener("change", finish);
  let scrolled = 0;
  input.addEventListener(
    "wheel",
    (event) => {
      if (input.disabled || !event.deltaY) return;
      event.preventDefault();
      // Trackpads send many small deltas, so move once per notch of travel.
      scrolled += event.deltaY * (event.deltaMode ? 40 : 1);
      if (Math.abs(scrolled) < 50) return;
      adjust(
        input.valueAsNumber - Math.sign(scrolled) * Number(input.step) * 2,
      );
      scrolled = 0;
      finish();
    },
    { passive: false },
  );
  const caption = document.createElement("span");
  const readout = document.createElement("span");
  readout.className = "dial-value";
  readout.setAttribute("aria-hidden", "true");
  const led = document.createElement("i");
  led.className = "dial-led";
  led.setAttribute("aria-hidden", "true");
  caption.textContent = label;
  encoder.append(dial, input, led, caption, readout);
  input.addEventListener("input", () => {
    if (input.disabled) return;
    const binding = knob(index);
    const next = input.valueAsNumber;
    if (clearing && binding.clear) {
      const travel =
        movement ?? (clearTravel.get(index) ?? 0) + next - binding.value;
      clearTravel.set(index, travel);
      if (
        !clearedAutomation &&
        ((binding.reset && travel > 0) || travel <= -0.199)
      ) {
        binding.clear(travel > 0);
        encoder.classList.add(travel > 0 ? "centred" : "cleared");
        clearTimeout(feedbackTimer);
        feedbackTimer = setTimeout(
          () => encoder.classList.remove("centred", "cleared"),
          600,
        );
        clearedAutomation = true;
        clearTravel.clear();
      }
    } else binding.set(next);
    renderKnob(index);
    applyMaster();
  });
  document.querySelector(".encoders").append(encoder);
  let feedbackTimer;
  encoders.push({ encoder, dial, input, caption, readout });
}

// What a knob does depends on the open view.
function knob(index) {
  if (pendingSave && index === 1) {
    return {
      label: "1 Project Colour",
      color: projectColors[saveColor],
      intensity: 1,
      value: saveColor / (projectColors.length - 1),
      step: 0.0769,
      text: projectColorNames[saveColor],
      set: (value) => {
        saveColor = Math.round(value * (projectColors.length - 1));
      },
    };
  }
  if (index === 0)
    return { label: "Volume", value: volume, set: (value) => (volume = value) };
  if (index === 9)
    return { label: "Filter", value: filter, set: (value) => (filter = value) };
  const number = index - 1;
  const unused = { label: `${index} —`, value: 0, disabled: true, set() {} };
  if (mode === "Setup") return unused;
  if (mode === "Tempo") {
    if (number === 0)
      return {
        label: "Tempo",
        color: "#94baf2",
        readout: bpm,
        text: `${bpm} BPM`,
        value: (bpm - 40) / 200,
        step: 0.005,
        set: (value) => setTempo(Math.round(40 + value * 200)),
      };
    if (number === 1)
      return {
        label: "Swing",
        color: "#edbd7c",
        readout: `${swing}%`,
        text: `${swing}%`,
        value: (swing - 20) / 60,
        step: 1 / 60,
        set: (value) => setSwing(Math.round(20 + value * 60)),
      };
    if (number === 4)
      return {
        label: "Click",
        color: "#f4f3e9",
        value: clickLevel,
        set: (value) => {
          clickLevel = value;
          if (audio) audio.clickLevel = value;
        },
      };
    return unused;
  }
  if (mode === "Sidechain") {
    const channel = channels[number];
    const amount = `${Math.round(channel.duck * 100)}%`;
    return {
      label: `${shortTrack(number)} Duck`,
      color: colors[number],
      value: channel.duck,
      text: amount,
      readout: amount,
      set: (value) => {
        channel.duck = value;
        audio?.mix.resetDuck();
        render();
      },
    };
  }
  if (mode === "Mixer" || mode === "FX") {
    const channel = channels[number];
    const key = mode === "FX" ? fxType : mixPan ? "pan" : "level";
    const suffix = {
      delay: "Delay",
      reverb: "Reverb",
      pan: "Pan",
      level: "Level",
    };
    const automation = `${number}:${key}`;
    const level = Math.round(channel.level * 127);
    const pan = Math.round(channel.pan * 100);
    return {
      label: `${shortTrack(number)} ${suffix[key]}`,
      color:
        recording && automationLeds.has(automation)
          ? "#ff9297"
          : key === "pan"
            ? channel.pan < 0
              ? "#94baf2"
              : channel.pan > 0
                ? "#f2a9cf"
                : "#f4f3e9"
            : { delay: "#f4b294", reverb: "#fbebc9", level: colors[number] }[
                key
              ],
      intensity: key === "pan" ? Math.abs(channel.pan) : channel[key],
      value: key === "pan" ? (channel.pan + 1) / 2 : channel[key],
      ...(key === "level" && {
        step: 1 / 127,
        text: `${level} / 127`,
        readout: level,
      }),
      ...(key === "pan" && {
        text: pan
          ? `${Math.abs(pan)}% ${pan < 0 ? "left" : "right"}`
          : "Centre",
        readout: pan ? `${pan < 0 ? "L" : "R"}${Math.abs(pan)}` : "C",
      }),
      reset: key === "pan",
      clear: (clockwise) => {
        if (clockwise) {
          channel.pan = 0;
          audio?.mix.setParameter(number, "pan", 0);
          report(`${shortTrack(number)} pan centred.`);
        } else {
          clearPatternAutomation(number, key, "mix");
          audio?.mix.setParameter(number, key, channel[key], undefined, true);
          report(`${shortTrack(number)} ${suffix[key]} automation cleared.`);
        }
      },
      set: (value) => {
        const next =
          key === "pan" ? Math.round((value * 2 - 1) * 100) / 100 : value;
        channel[key] = next;
        audio?.mix.setParameter(number, key, next);
        if (recording) {
          const position = transport?.recordingPosition(number, quantized);
          const step =
            parts[number].patterns[position?.slot ?? slots[number]].steps[
              position?.index ?? (number === track ? selectedStep : 0)
            ];
          (step.mix ??= {})[key] = next;
          automationLeds.add(automation);
        }
      },
    };
  }
  const part = parts[track];
  const drum = part.patch ? null : drumMacros[number];
  const slot = part.patch ? number : drum?.[0];
  if (slot === undefined) return unused;
  const [factoryKey, factoryLabel] = factoryMacros[number];
  const key = part.patch?.macros[slot];
  const name = !part.patch
    ? drum[1]
    : key === factoryKey
      ? factoryLabel
      : synthMacros.find(([macro]) => macro === key)[1];
  const step = pattern().steps[selectedStep];
  const locking = shifted || recording || held?.kind === "step";
  const value =
    (locking ? step.macros[slot] : undefined) ?? part.settings[slot];
  return {
    label: `${index} ${name}`,
    color:
      recording && automationLeds.has(`${track}:${slot}`)
        ? "#ff9297"
        : colors[track],
    value,
    clear: () => {
      clearPatternAutomation(track, slot, "macros");
      report(`${name} automation cleared.`);
    },
    set: (next) => {
      const position =
        recording && transport?.timer && held?.kind !== "step"
          ? transport.recordingPosition(track, quantized)
          : null;
      if (recording) automationLeds.add(`${track}:${slot}`);
      if (position)
        part.patterns[position.slot].steps[position.index].macros[slot] = next;
      else if (locking) step.macros[slot] = next;
      else part.settings[slot] = next;
    },
  };
}

function clearPatternAutomation(index, key, kind) {
  for (const step of parts[index].patterns[slots[index]].steps)
    delete step[kind]?.[key];
  automationLeds.delete(`${index}:${key}`);
}

function renderKnob(index) {
  const { encoder, dial, input, caption, readout } = encoders[index];
  const binding = knob(index);
  if (caption.textContent !== binding.label)
    encoder.classList.remove("centred", "cleared");
  input.disabled = Boolean(binding.disabled);
  input.step = binding.step ?? 0.01;
  input.value = binding.value;
  caption.textContent = binding.label;
  readout.hidden = binding.readout === undefined;
  readout.textContent = binding.readout ?? "";
  if (index === 9) describeFilter(input);
  else if (binding.text) input.setAttribute("aria-valuetext", binding.text);
  else input.removeAttribute("aria-valuetext");
  dial.style.setProperty("--angle", `${input.valueAsNumber * 270 - 135}deg`);
  const intensity =
    index === 9
      ? Math.abs(filter - 0.5) * 2
      : (binding.intensity ?? binding.value);
  const color =
    index === 9 && filter !== 0.5 ? "#b6daf8" : (binding.color ?? "#f4f3e9");
  encoder.style.setProperty("--led", color);
  encoder.style.setProperty(
    "--light",
    binding.disabled ? 0.08 : 0.4 + intensity * 0.6,
  );
}

const utility = ".utility";
control(utility, "Scales", "Scales", () => chooseMode("Scales"));
function arrow(direction) {
  const wrap = (value, count) => (value + direction + count) % count;
  if (mode === "Note" && track >= 4)
    samplePage = wrap(samplePage, samplePageCount());
  else if (soundPageSize()) soundPage = wrap(soundPage, soundPageCount());
  else if (mode === "Mixer") {
    mixPan = direction < 0;
    report(
      mixPan
        ? "Channel pan: C is centre, L is left, R is right. Use ▲ for levels."
        : modes.Mixer,
    );
  } else if (mode === "Sidechain") sidePage = direction > 0 ? 1 : 0;
  else if (mode === "Patterns") patternPage = direction > 0 ? 1 : 0;
  else if (mode === "Projects") projectPage = direction > 0 ? 1 : 0;
  else {
    octave = Math.max(-3, Math.min(2, octave + direction));
    recoverSoon();
  }
  render();
}
control(utility, "Octave down", "▼", () => arrow(-1));
control(utility, "Octave up", "▲", () => arrow(1));
const chainButton = control(utility, "Chain", "Chain", toggleChain);
control(utility, "Step page 1–16", "1–16", () => {
  if (held?.kind === "step") dropHold();
  if (soundPageSize()) soundPage = (soundPage + 1) % soundPageCount();
  else if (stepModes.has(mode)) {
    const current = pattern();
    if (clearing) {
      resizePattern(current, 16);
      clearing = heldClear;
      stepPage = 0;
      report("16-step pattern. Steps 17–32 are retained.");
    } else if (copying && !copySource) {
      const { steps } = current;
      steps.splice(16, 16, ...structuredClone(steps.slice(0, 16)));
      resizePattern(current, 32);
      copying = false;
      stepPage = 1;
      report("Copied steps 1–16 to 17–32.");
    } else {
      resizePattern(current, 32);
      stepPage = 1 - stepPage;
    }
    selectedStep = stepPage * 16 + (selectedStep % 16);
  }
  render();
});
control(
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
    if (mode === "Tempo") chooseMode(tempoReturn.view, tempoReturn.page);
    else {
      tempoReturn = { view: mode, page: soundPage };
      chooseMode("Tempo");
    }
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
    dropHold();
    clearTravel.clear();
    clearing = !clearing;
    copying = false;
    render();
    report(
      clearing
        ? mode === "Mixer"
          ? "Pick a scene to clear."
          : mode === "Projects"
            ? "Press the current project pad to clear its saved slot."
            : mode === "Note"
              ? "Pick a step to clear, or press Step Page to keep only steps 1–16 in playback."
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
      mutate(pattern());
      report("Mutated the active pattern.");
    } else {
      dropHold();
      copying = !copying;
      copySource = null;
      clearing = false;
      report(
        copying
          ? "Choose what to copy: a step, pattern or scene."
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
    if (mode === "Setup") return;
    if (!shifted) return void saveSlot();
    setupReturn = { view: mode, page: soundPage };
    pendingSave = false;
    chooseMode("Setup");
  },
  "Setup",
);
control(
  utility,
  "Projects",
  "Projects",
  () => cycleView("Projects", "Packs"),
  "Packs",
);
const shiftControl = control(utility, "Shift", "Shift", () => {
  if (mode === "Setup") {
    stickyShiftEnabled = !stickyShiftEnabled;
    stickyShift = false;
    try {
      localStorage.setItem("groove-sticky-shift", String(stickyShiftEnabled));
    } catch {}
    updateShift();
    render();
    report(`Sticky Shift ${stickyShiftEnabled ? "on" : "off"}.`);
    return;
  }
  if (!stickyShiftEnabled && !practice) {
    report("Hold Shift, or right-click Shift to latch it.");
    return;
  }
  toggleShiftLatch();
});
shiftControl.setAttribute("aria-keyshortcuts", "Shift");
shiftControl.addEventListener("contextmenu", (event) => {
  if (mode === "Setup" || event.pointerType === "touch") return;
  event.preventDefault();
  toggleShiftLatch();
});

function toggleShiftLatch() {
  stickyShift = !stickyShift;
  updateShift();
  render();
  report(
    shifted
      ? "Shift on. Secondary panel functions are available."
      : "Shift off.",
  );
}

function updateShift() {
  const next = stickyShift || heldShift || shiftKeys.size > 0;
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
  () => {
    if (mode !== "Setup") return cycleView("FX", "Sidechain");
    effects.compressor = !effects.compressor;
    audio?.mix.setEffects(effects, bpm);
    render();
    report(`Master compressor ${effects.compressor ? "on" : "off"}.`);
  },
  "Side Chain",
);
const recordButton = control(
  ".right-rail",
  "Record",
  "●",
  (event) => {
    if (!event.detail) recordAction();
  },
  "Quantise",
);
recordButton.classList.add("record");
recordButton.addEventListener("pointerdown", (event) => {
  if (event.button === 0) pressRecord(event.pointerId);
});
control(".right-rail", "Play", "▶", play).classList.add("play");
function pressRecord(input) {
  if (mode === "Setup" || controlHolds.has(input)) return;
  cancelSave();
  if (shifted) return recordAction();
  const wasRecording = recording;
  const started = performance.now();
  if (!recording) toggleRecord();
  controlHolds.set(input, {
    finish(cancelled) {
      if (
        recording &&
        (wasRecording || cancelled || performance.now() - started >= 500)
      )
        toggleRecord();
    },
  });
}

function recordAction() {
  if (!shifted) return toggleRecord();
  quantized = !quantized;
  report(quantized ? "Record quantization on." : "Record quantization off.");
  render();
}

function toggleRecord() {
  recording = !recording;
  if (!recording) finishRecordedNotes();
  automationLeds.clear();
  report(
    recording
      ? "Note recording armed. Select a step or play the pads during playback."
      : "Note recording off.",
  );
  render();
}

let heldShift = false;
let heldClear = false;

momentaryControl(
  "Shift",
  () => {
    heldShift = true;
    updateShift();
    return () => {
      heldShift = false;
      updateShift();
    };
  },
  400,
  true,
);

for (const name of ["Clear", "Duplicate"]) {
  momentaryControl(
    name,
    () => {
      if (shifted) return;
      cancelSave();
      dropHold();
      clearTravel.clear();
      heldClear = clearing = name === "Clear";
      copying = name === "Duplicate";
      copySource = null;
      render();
      return () => {
        heldClear = clearing = copying = false;
        copySource = null;
        render();
      };
    },
    400,
    true,
  );
}

for (const [name, view] of [
  ["Tempo", "Tempo"],
  ["Preset", "Preset"],
  ["Note", "Note"],
  ["Velocity", "Velocity"],
  ["Gate", "Gate"],
  ["Pattern settings", "Pattern settings"],
  ["Patterns", "Patterns"],
  ["Mixer", "Mixer"],
  ["Effects", "FX"],
  ["Scales", "Scales"],
  ["Projects", "Projects"],
]) {
  momentaryControl(name, () => {
    const previous = mode;
    const previousSoundPage = soundPage;
    if (previous === view || shifted) return;
    if (view === "Tempo") tempoReturn = { view: mode, page: soundPage };
    chooseMode(view);
    return () => {
      if (mode !== view) return;
      chooseMode(previous, previousSoundPage);
    };
  });
}

document.addEventListener(
  "pointerdown",
  (event) => {
    for (const [pointer, heldControl] of controlHolds)
      if (pointer !== event.pointerId && heldControl.chord)
        heldControl.activate();
    if (event.isPrimary || event.pointerType !== "touch") return;
    const button = event.target.closest(".instrument .key:enabled");
    if (!button || button === recordButton) return;
    event.preventDefault();
    event.stopPropagation();
    commitPending();
    button.click();
  },
  true,
);

try {
  performanceShortcuts.checked =
    localStorage.getItem("groove-performance-shortcuts") !== "off";
  stickyShiftEnabled = localStorage.getItem("groove-sticky-shift") !== "false";
  dimPads = localStorage.getItem("groove-dim-pads") === "true";
} catch {}
function updateShortcutLabels() {
  for (const [name, keys] of [
    ["Play", "Space P"],
    ["Record", "R"],
    ["Patterns", "T"],
    ["Octave up", "PageUp"],
    ["Octave down", "PageDown"],
    ...tracks.map((name, index) => [name, String(index + 1)]),
  ]) {
    const key = controls.get(name);
    if (performanceShortcuts.checked)
      key.setAttribute("aria-keyshortcuts", keys);
    else key.removeAttribute("aria-keyshortcuts");
  }
  syncPatternShortcut();
}
function syncPatternShortcut() {
  if (mode === "Patterns" && performanceShortcuts.checked)
    chainButton.setAttribute("aria-keyshortcuts", "L");
  else chainButton.removeAttribute("aria-keyshortcuts");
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
tracks.forEach((label, index) => {
  const button = control(".tracks", label, label, () => changeTrack(index));
  button.style.setProperty("--key-light", colors[index]);
});
updateShortcutLabels();

function paintLivePress(index) {
  pads[index].classList.toggle(
    "live-press",
    [...livePresses.values()].some(
      (press) =>
        press.index === index && press.mode === mode && press.track === track,
    ),
  );
}

function pressLivePad(index, input) {
  if (livePresses.has(input)) return;
  const press = { index, mode, track, started: performance.now() };
  livePresses.set(input, press);
  pressPad(index, press);
  press.track = track;
  paintLivePress(index);
}

function releaseLivePad(input, cancelled = false) {
  const press = livePresses.get(input);
  if (!press) return;
  livePresses.delete(input);
  press.cancelled = cancelled;
  press.duration = Math.max(0.015, (performance.now() - press.started) / 1000);
  press.releaseVoice?.();
  finishRecordedNote(press);
  paintLivePress(press.index);
  return press;
}

function releaseLivePads() {
  for (const input of livePresses.keys()) releaseLivePad(input, true);
}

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
  pad.tabIndex = -1;
  pad.append(document.createElement("span"));
  pad.addEventListener("click", (event) => {
    if (pad.dataset.skip) delete pad.dataset.skip;
    else if (held?.latched && sameTarget(held, holdTarget(index))) {
      release();
      report(modes[mode]);
    } else if (!pad.dataset.direct || event.detail === 0) pressPad(index);
  });
  pad.addEventListener("pointerdown", (event) => {
    delete pad.dataset.skip;
    pad.dataset.pointer = event.pointerType;
    if (event.button !== 0) return;
    commitPending();
    if (
      pad.dataset.direct ||
      (!shifted && recordingSample(index) !== undefined)
    ) {
      pad.setPointerCapture(event.pointerId);
      pressLivePad(index, event.pointerId);
      return;
    }
    if (!event.isPrimary && event.pointerType === "touch") {
      event.preventDefault();
      pad.click();
      return;
    }
    if (pickHeldPad) return;
    const target = holdTarget(index);
    if (!target) return;
    if (held) {
      // A second finger on another pad acts straight away.
      if (held.latched && held.kind === "step" && held.index !== index)
        held = null;
      return;
    }
    pending = { ...target, pointer: event.pointerId };
    pending.timer = setTimeout(commitPending, 400);
  });
  pad.addEventListener("lostpointercapture", (event) => {
    releaseLivePad(event.pointerId, true);
  });
  pad.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    if (pad.dataset.pointer === "touch") return;
    toggleHold(index);
  });
  cell.append(pad);
  grid.lastElementChild.append(cell);
  pads.push(pad);
}

for (const type of ["pointerup", "pointercancel"]) {
  document.addEventListener(type, (event) => {
    endControlHold(event.pointerId, type === "pointercancel");
    const press = releaseLivePad(event.pointerId, type === "pointercancel");
    if (press) pads[press.index].dataset.skip = "yes";
    // The click for this release has fired by the time this runs.
    setTimeout(() => pads.forEach((pad) => delete pad.dataset.skip));
    if (pending?.pointer === event.pointerId) {
      clearTimeout(pending.timer);
      pending = null;
    } else if (held && !held.latched && held.pointer === event.pointerId) {
      // The click that follows a hold must not also tap the pad.
      pads[held.index].dataset.skip = "yes";
      if (
        type === "pointerup" &&
        held.kind === "pattern" &&
        !held.used &&
        Math.floor(held.slot / 4) !== patternPage
      )
        chainPatterns(held.track, held.slot, (held.slot % 4) + patternPage * 4);
      release();
    }
  });
}

document.addEventListener("keydown", (event) => {
  if (event.target.closest("dialog")) return;
  if (
    !practice &&
    event.target.closest(".instrument button") &&
    (event.key === "Enter" ||
      (event.key === " " && !performanceShortcuts.checked))
  ) {
    event.preventDefault();
    return;
  }
  if (event.key === "Escape") {
    if (choosingScenes) toggleChain();
    releaseLivePads();
    release();
    cancelSave();
  }
  if (
    event.key === "Shift" &&
    !main.inert &&
    !event.isComposing &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.target.closest(
      "input:not([type=range]), select, textarea, [contenteditable], dialog",
    )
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
  if (practice && button && (key === " " || key === "Enter")) return;
  const run = (action) => {
    event.preventDefault();
    if (!event.repeat) action();
  };
  if (key === "p" || key === "P" || key === " ")
    return run(() => controls.get("Play").click());
  if (mode === "Setup") return;
  if (key === "r" || key === "R") return run(() => pressRecord(event.code));
  if (key.toLowerCase() === "t")
    return run(() => controls.get("Patterns").click());
  if (mode === "Patterns") {
    const row = key.length === 1 ? "asdf".indexOf(key.toLowerCase()) : -1;
    if (row >= 0) return run(() => pads[row * 8 + track].click());
    if (key.toLowerCase() === "l" && !event.shiftKey)
      return run(() => chainButton.click());
  }
  if (event.shiftKey) return;
  if (key === "PageUp") return run(() => arrow(1));
  if (key === "PageDown") return run(() => arrow(-1));
  if (/^[1-8]$/.test(key))
    return run(() => controls.get(tracks[Number(key) - 1]).click());

  const note = key.length === 1 ? noteKeys.indexOf(key.toLowerCase()) : -1;
  const playable =
    mode === "Expanded" && track >= 4
      ? note < 4
        ? note + 28
        : -1
      : mode === "Preset"
        ? note
        : note + 16;
  if (
    note >= 0 &&
    pads[playable] &&
    !pads[playable].disabled &&
    (mode === "Note" ||
      mode === "Expanded" ||
      mode === "Sample Flip" ||
      recordingSample(playable) !== undefined)
  ) {
    run(() => pressLivePad(playable, event.code));
  }
});
document.addEventListener("keyup", (event) => {
  endControlHold(event.code);
  releaseLivePad(event.code);
  if (event.key === "Shift" && shiftKeys.delete(event.code)) updateShift();
});
function releaseInputs() {
  for (const pointer of controlHolds.keys()) endControlHold(pointer, true);
  releaseLivePads();
  shiftKeys.clear();
  updateShift();
  release();
}
window.addEventListener("blur", releaseInputs);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) releaseInputs();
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
  paintLivePress(index);
  pad.firstElementChild.textContent = text;
  pad.title = label;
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
  const part = parts[track];
  const current = pattern();
  if (stepPage && patternLength(current) === 16) {
    stepPage = 0;
    selectedStep %= 16;
  }
  const step = current.steps[selectedStep];
  const playing = Boolean(transport?.timer);
  const patterns = mode === "Patterns";
  const holding = pickHeldPad || Boolean(held?.latched);
  chainButton.hidden = !patterns && mode !== "Mixer";
  chainButton.textContent = patterns ? "Chain patterns" : "Chain scenes";
  syncPatternShortcut();
  chainButton.disabled = clearing || copying;
  setActive("Chain", patterns ? holding : choosingScenes);
  holdButton.disabled = !stepModes.has(mode) || clearing || copying;
  holdButton.setAttribute("aria-pressed", stepModes.has(mode) && holding);
  syncToolButtons();
  setActive("Projects", mode === "Projects" || mode === "Packs");
  setActive("Tempo", mode === "Tempo");
  setActive("Note", mode === "Note" || mode === "Expanded");
  setActive("Preset", mode === "Preset" || mode === "Sample Flip");
  setActive("Mixer", mode === "Mixer");
  for (const [pageIndex, [name, symbol, bank, label]] of [
    ["Octave down", "▼", "1–4", "Channel pan"],
    ["Octave up", "▲", "5–8", "Channel levels"],
  ].entries()) {
    const button = controls.get(name);
    button.textContent = patterns ? `${symbol} ${bank}` : symbol;
    button.setAttribute(
      "aria-label",
      patterns ? `Pattern bank ${bank}` : mode === "Mixer" ? label : name,
    );
    if (patterns) setActive(name, patternPage === pageIndex);
    else {
      button.removeAttribute("aria-pressed");
      button.classList.toggle(
        "active",
        mode === "Mixer" && (pageIndex === 0) !== mixPan,
      );
    }
  }
  setActive(
    "Effects",
    mode === "Setup"
      ? effects.compressor
      : mode === "FX" || mode === "Sidechain",
  );
  setActive("Scales", mode === "Scales");
  setActive("Velocity", mode === "Velocity" || fixed);
  setActive("Gate", mode === "Gate" || mode === "Microstep");
  setActive(
    "Pattern settings",
    mode === "Pattern settings" || mode === "Probability",
  );
  setActive("Patterns", mode === "Patterns" || viewLock);
  setActive("Play", playing);
  setActive("Record", shifted ? quantized : recording);
  for (const name of ["Record", "Clear"])
    controls
      .get(name)
      .classList.toggle("setup-toggle", shifted && mode !== "Setup");
  setActive("Shift", mode === "Setup" ? stickyShiftEnabled : shifted);
  controls.get("Shift").classList.toggle("setup-toggle", mode === "Setup");
  controls.get("Effects").classList.toggle("setup-toggle", mode === "Setup");
  controls.get("Save").classList.toggle("save-pending", pendingSave);
  controls
    .get("Clear")
    .classList.toggle("project-clear", mode === "Projects" && clearing);
  main.classList.toggle("shifted", shifted);
  grid.classList.toggle("dim-pads", dimPads && mode !== "Setup");
  setActive("Clear", shifted ? metronome : clearing);
  setActive("Duplicate", copying);
  const pageLabel = soundPageSize()
    ? track >= 4 && soundPage * soundPageSize() >= sampleCount
      ? "User"
      : `${soundPage * soundPageSize() + 1}–${(soundPage + 1) * soundPageSize()}`
    : mode === "Projects"
      ? projectPage
        ? "33–64"
        : "1–32"
      : mode === "Patterns"
        ? patternPage
          ? "5–8"
          : "1–4"
        : stepPage
          ? "17–32"
          : "1–16";
  const page = controls.get("Step page 1–16");
  const shorten =
    clearing &&
    stepModes.has(mode) &&
    !soundPageSize() &&
    patternLength(current) === 32;
  page.hidden = !chainButton.hidden;
  page.textContent = shorten ? "Set 16" : pageLabel;
  page.dataset.steps = stepModes.has(mode)
    ? stepPage
      ? "second"
      : patternLength(current) === 32
        ? "first"
        : "short"
    : "";
  page.setAttribute(
    "aria-label",
    shorten
      ? "Step Page · Return to 16 steps"
      : `${pageLabel} · ${soundPageSize() ? "Sound bank" : "Step page"}`,
  );
  tracks.forEach((name, index) => setActive(name, index === track));
  const context =
    mode === "Scales"
      ? `${pitchNames[root]} · ${scaleName}`
      : mode === "Patterns"
        ? `Patterns ${pageLabel}`
        : mode === "Mixer"
          ? `Mixer ${mixPan ? "Pan" : "Levels"}`
          : stepModes.has(mode) && mode !== "Note"
            ? `${mode} ${selectedStep + 1}`
            : mode;
  document.querySelector("#readout-view").textContent =
    `${tracks[track]} / ${context} · P${slots[track] + 1}`;
  renderProjectStatus();
  for (const control of ["Save", "Projects"]) {
    controls.get(control).disabled = Boolean(practice);
  }
  for (const element of practiceRestricted)
    element.disabled = Boolean(practice);
  for (const element of practiceKeyboard) element.tabIndex = practice ? 0 : -1;
  encoders.forEach((_, index) => renderKnob(index));
  for (let index = 0; index < 32; index++) {
    const pad = pads[index];
    pad.dataset.control =
      mode === "Patterns"
        ? `pattern:${(index % 8) + 1}:${patternPage * 4 + Math.floor(index / 8) + 1}`
        : mode === "Mixer" && index < 8
          ? `mute:${index + 1}`
          : mode === "Mixer" && index >= 16
            ? `scene:${index - 15}`
            : stepModes.has(mode) && index < 16
              ? `step:${stepPage * 16 + index + 1}`
              : mode === "Note" && track < 4 && keyboardNote(index) !== null
                ? `note:${keyboardNote(index)}`
                : `${mode.toLowerCase().replaceAll(" ", "-")}:${index + 1}`;
    if (mode === "Tempo") {
      const column = index % 8;
      const place = column < 2 ? 100 : column < 5 ? 10 : 1;
      const digit = Math.floor(Math.round(bpm) / place) % 10;
      const lit =
        (place !== 100 || digit !== 0) &&
        tempoDigits[digit][Math.floor(index / 8)][(column + 1) % 3] === "1";
      paintPad(
        index,
        "",
        `${bpm} BPM`,
        lit ? (place === 10 ? "tempo-white" : "tempo-blue") : "dim",
        { disabled: true },
      );
    } else if (mode === "Preset" || (mode === "Sample Flip" && index >= 16)) {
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
        `track${active ? " selected" : ""}${queued ? " queued-pattern" : ""}${playing && transport.cursor(lane)?.slot === slot ? " playing-pattern" : ""}${viewLock && slots[lane] === slot ? " locked-pattern" : ""}${slots[lane] === slot ? " edit-step" : ""}`,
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
      const stored = scenes[scene];
      const matches = stored?.chains.every(
        (chain, lane) =>
          chain.length === parts[lane].chain.length &&
          chain.every((slot, offset) => slot === parts[lane].chain[offset]) &&
          stored.mutes[lane] === channels[lane].muted,
      );
      const state =
        queuedScene === scene
          ? "queued"
          : activeScene === scene && matches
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
        `scene scene-slot${state === "queued" ? " queued" : state === "active" ? " selected" : state === "empty" ? " dim" : " saved"}${stored && shifted ? " store" : ""}${state === "chained" || state === "chain start" ? " edit-step" : ""}`,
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
        `effect ${index < 16 ? "delay" : "reverb"}${selected ? " selected" : ""}`,
        { pressed: selected },
      );
    } else if (mode === "Sidechain" && index >= 4 && index < 8) {
      const selected = effects.source === index;
      paintPad(
        index,
        tracks[index],
        `Sidechain source · ${tracks[index]}`,
        `scene${selected ? " selected" : ""}`,
        { pressed: selected },
      );
    } else if (mode === "Sidechain" && index >= 16) {
      const target = sidePage * 2 + Math.floor((index - 16) / 8);
      const amount = index % 8;
      const selected = Math.round(channels[target].duck * 7) === amount;
      const label = amount ? `${shortTrack(target)} ${amount}` : "Off";
      paintPad(
        index,
        label,
        `${tracks[target]} sidechain ${amount ? amount : "off"}`,
        `scene${selected ? " selected" : ""}`,
        { pressed: selected },
      );
    } else if (
      mode === "Scales" &&
      (index >= 16 || rootPads[index] !== undefined)
    ) {
      const isRoot = index < 16;
      const name = isRoot
        ? pitchNames[rootPads[index]]
        : scaleChoices[index - 16];
      const selected = isRoot ? root === rootPads[index] : scaleName === name;
      paintPad(
        index,
        name,
        `${isRoot ? "Root" : "Scale"} · ${name}`,
        `scene ${selected ? "selected" : ""}`,
        { pressed: selected },
      );
    } else if (mode === "Setup" && index === 23) {
      paintPad(index, "Dim pads", "Dim pads", "setup-brightness", {
        pressed: dimPads,
      });
    } else if (mode === "Projects") {
      const slot = projectPage * 32 + index + 1;
      const current = currentProject === slot;
      const color = savedSlots.get(slotKey(slot));
      const saved = color !== undefined;
      const queued = queuedProject?.slot === slot;
      const state = clearing
        ? current && saved
          ? " current-project"
          : " project-off"
        : savedProjectFlash
          ? current
            ? " project-saved"
            : " project-off"
          : queued
            ? " project-queued"
            : current
              ? " current-project"
              : "";
      paintPad(
        index,
        `${slot}`,
        `Project ${slot} · ${queued ? "queued" : saved ? "saved" : "empty"}${current ? " · current" : ""}`,
        `project${saved ? "" : " project-empty"}${state}${pendingSave && current ? " project-armed" : ""}`,
        { pressed: current, disabled: clearing && !(current && saved) },
      );
      pads[index].style.setProperty(
        "--project-color",
        projectColors[color] ?? "",
      );
    } else if (mode === "Packs" && index < packNames.length) {
      paintPad(
        index,
        packNames[index],
        `Pack · ${packNames[index]}`,
        `scene pack${pack === index ? " selected" : ""}`,
        { pressed: pack === index },
      );
    } else if (stepModes.has(mode) && index < 16) {
      const stepIndex = index + stepPage * 16;
      const hit = current.steps[stepIndex].notes.length > 0;
      const playhead =
        cursorPad() === index ? ` cursor${recording ? " recording" : ""}` : "";
      const isHeld = held?.kind === "step" && held.step === stepIndex;
      const selected =
        isHeld ||
        (selectedStep === stepIndex &&
          (mode !== "Note" || shifted || recording));
      const outside = stepIndex < current.start || stepIndex > current.end;
      const sample =
        mode === "Sample Flip" || track >= 4
          ? current.steps[stepIndex].sample
          : null;
      const boundary =
        mode === "Pattern settings" &&
        stepIndex === (shifted ? current.start : current.end);
      paintPad(
        index,
        stepIndex + 1,
        `Step ${stepIndex + 1}${sample == null ? "" : ` · ${sampleName(sample)}`}`,
        `step${outside ? " outside" : ""}${hit ? " hit" : ""}${sample == null ? "" : " flipped"}${boundary ? " boundary" : ""}${selected ? " edit-step" : ""}${isHeld ? " held" : ""}${playhead}`,
        { pressed: mode === "Note" && !recording && !shifted ? hit : selected },
      );
    } else if (stepModes.has(mode) && mode !== "Note") {
      paintStepValue(index, step, current);
    } else if (
      (mode === "Note" && track < 4 && index >= 16) ||
      (mode === "Expanded" && track < 4)
    ) {
      const note = keyboardNote(index);
      pad.style.setProperty("--track", colors[track]);
      if (note === null)
        paintPad(index, "", "Unused pad", "dim", { disabled: true });
      else
        paintPad(
          index,
          noteName(note),
          `Play ${noteName(note)}`,
          `note${note % 12 === root ? " root" : ""}${held?.kind === "step" && step.notes.includes(note) ? " in-step" : ""}`,
          { direct: true },
        );
    } else if (mode === "Note" && index >= 16) {
      const sample = samplePage * 16 + index - 16;
      const name = sampleName(sample);
      pad.style.setProperty("--track", colors[track]);
      paintPad(
        index,
        name ?? "",
        name ? `Play ${name}` : "Unused pad",
        name ? `track${part.preset === sample ? " selected" : ""}` : "dim",
        { disabled: !name },
      );
    } else if (mode === "Expanded" && index >= 28) {
      const drum = index - 24;
      const name = sampleName(parts[drum].preset);
      pad.style.setProperty("--track", colors[drum]);
      paintPad(
        index,
        name,
        `Play ${name}`,
        `track${track === drum ? " selected" : ""}`,
        { direct: true },
      );
    } else {
      paintPad(index, "", "Unused pad", "dim", { disabled: true });
    }
    if (
      (held?.kind === "pattern" &&
        mode === "Patterns" &&
        index % 8 === held.track &&
        patternPage * 4 + Math.floor(index / 8) === held.slot) ||
      (held?.kind === "scene" &&
        mode === "Mixer" &&
        index === held.scene + 16) ||
      (held?.kind === "sample" &&
        mode === "Note" &&
        index === held.index &&
        held.sample === samplePage * 16 + index - 16)
    )
      pad.classList.add("held");
  }
  practiceChanged();
}

function paintStepValue(index, step, current) {
  const value = index - 16;
  let label = "";
  let selected = false;
  if (mode === "Velocity") {
    label = `${Math.min(127, (value + 1) * 8)}`;
    selected = value < Math.round(step.velocity * 16);
  } else if (mode === "Probability" && value < 8) {
    label = `${(value + 1) * 12.5}%`;
    selected = value < Math.round(step.probability * 8);
  } else if (mode === "Gate") {
    const gate = displayGate(step);
    const last = Math.ceil(gate - 0.001) - 1;
    selected = step.notes.length > 0 && value <= last;
    const sixths = Math.round((gate - last) * 6);
    label =
      value === last && sixths < 6
        ? `${value ? `${value} ` : ""}${sixths}/6`
        : `${value + 1}`;
  } else if (mode === "Microstep") {
    if (value < 6) {
      label = `${value + 1}`;
      selected =
        step.notes.length > 0 &&
        (track >= 4
          ? drumTicks(step).map(Math.floor).includes(value)
          : noteTick(step, selectedNote(step)) === value);
    } else if (value === 7) {
      label = "Tie";
      selected = step.tie;
    } else if (value === 15) {
      label = "16 steps";
      selected = displayGate(step) === 16;
    } else if (
      track < 4 &&
      value >= 8 &&
      value < 14 &&
      step.notes[value - 8] !== undefined
    ) {
      label = noteName(step.notes[value - 8]);
      selected = step.notes[value - 8] === selectedNote(step);
    }
  } else if (mode === "Pattern settings" && value < 8) {
    label = rateLabels[value];
    selected = current.rate === value;
  } else if (mode === "Pattern settings" && value >= 12) {
    label = directions[value - 12];
    selected = current.direction === value - 12;
  }
  paintPad(
    index,
    label,
    label || "Unused pad",
    label
      ? `scene${selected ? " selected" : ""}${label === "Tie" && selected ? " tie" : ""}${mode === "Pattern settings" && value >= 12 ? " direction" : ""}`
      : "dim",
    { pressed: label ? selected : undefined, disabled: !label },
  );
}

function shortTrack(index) {
  return `${index < 2 ? "S" : index < 4 ? "M" : "D"}${index < 4 ? (index % 2) + 1 : index - 3}`;
}

const tempoDigits = [
  ["111", "101", "101", "111"],
  ["010", "010", "010", "010"],
  ["011", "001", "010", "011"],
  ["111", "011", "001", "111"],
  ["100", "101", "111", "001"],
  ["011", "010", "001", "011"],
  ["010", "010", "011", "011"],
  ["011", "001", "001", "001"],
  ["111", "111", "101", "111"],
  ["011", "011", "001", "001"],
];

function setSwing(value) {
  swing = value;
  if (transport) transport.swing = value;
  renderKnob(2);
}

function setTempo(value) {
  bpm = value;
  document.querySelector("#bpm").textContent = bpm;
  if (transport) transport.bpm = bpm;
  audio?.mix.setEffects(effects, bpm);
  if (mode === "Tempo") render();
}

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
  document.querySelector(".instrument").focus();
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
const projectColors = [
  "#f8f7e9",
  ...colors,
  "#578fff",
  "#f08687",
  "#f2ad60",
  "#a5df73",
  "#cf9ef0",
];
const projectColorNames = [
  "White",
  "Violet",
  "Pale green",
  "Blue",
  "Pink",
  "Orange",
  "Yellow",
  "Purple",
  "Aqua",
  "Deep blue",
  "Red",
  "Amber",
  "Lime",
  "Lilac",
];
const defaultProjectColor = 9;
let pendingSave = false;
let projectColor = defaultProjectColor;
let saveColor = defaultProjectColor;
let savedProjectFlash = false;
let saveFlash;
let projectBusy = false;
let recoveryTimer;
let projectAutosave = {};

function renderProjectStatus() {
  const status = projectAutosave.status ?? "Auto-save";
  const label = practice
    ? "Learn · Practice project"
    : currentProject
      ? `Project ${String(currentProject).padStart(2, "0")} · ${status}`
      : "Draft · Pick a slot to save";
  if (projectReadout.textContent !== label) projectReadout.textContent = label;
  projectReadout.dataset.state = status;
}

function resetAutosave(project = snapshot()) {
  projectAutosave = { saved: JSON.stringify(project) };
}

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

function selectPack(index) {
  if (pack !== index) {
    audio?.selectPack(index);
    currentProject = 0;
    projectColor = defaultProjectColor;
    cancelQueuedProject();
  }
  pack = index;
  packButtons.forEach((button, index) => {
    button.setAttribute("aria-pressed", index === pack);
  });
  packStatus.textContent = "";
  pendingSave = false;
  soundPage = 0;
}

function changePack(nextPack) {
  if (practice || projectBusy || nextPack === pack) return;
  demoStatus.textContent = "";
  if (captureBlocksChange((message) => (packStatus.textContent = message)))
    return;
  flushRecovery();
  const synths = parts.filter((part) => part.patch);
  const factory = synths.filter((part) => hasFactoryPatch(part, pack));
  selectPack(nextPack);
  for (const part of factory) setTrackPreset(part, part.preset);
  resetAutosave();
  packStatus.textContent =
    factory.length < synths.length ? "Edited patches kept." : "";
  render();
  recoverSoon();
}

async function loadDemo(demo) {
  if (practice || projectBusy) return;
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
    restoreProject({ ...demoProject(pack, demo), slot: "0" });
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
    tripletRates: true,
    octave,
    scaleName,
    root,
    parts: parts.map((part) => ({
      ...part,
      chain: part.queued ?? part.chain,
      queued: null,
    })),
    channels,
    effects,
    scenes,
    sceneChain,
    color: projectColor,
    slot: String(currentProject),
  });
}

function restoreProject(project, { time, resume = false } = {}) {
  if (!validProject(project) || !Object.hasOwn(scales, project.scaleName)) {
    throw new Error("Invalid Groove project.");
  }
  const playing = Boolean(transport?.timer);
  finishRecordedNotes();
  flushRecovery();
  const previousBpm = bpm;
  cancelQueuedProject();
  if (playing && time === undefined) transport.stop();
  if (transport) transport.boundary = null;
  if (transport) transport.afterCycle = null;
  audio?.mix.resetDuck(time);
  const state = structuredClone(project);
  if (!state.bipolarDrumEQ) {
    for (const part of state.parts) upgradeSoundMacros(part);
  }
  if (!state.tripletRates) upgradeRates(state.parts);
  selectPack(state.pack ?? 0);
  projectColor = state.color ?? defaultProjectColor;
  applySamples(state.samples);
  legacyPlayers = state.players;
  parts.splice(0, 8, ...state.parts);
  channels.splice(0, 10, ...state.channels);
  scenes.splice(0, 16, ...state.scenes);
  sceneChain = state.sceneChain ?? [];
  choosingScenes = false;
  firstScene = null;
  dropHold();
  copySource = null;
  copying = clearing = false;
  samplePage = 0;
  for (const key of Object.keys(effects)) effects[key] = state.effects[key];
  ({ bpm, volume, filter, octave, scaleName } = state);
  root = state.root ?? 0;
  if (!state.bipolarFilter) filter /= 2;
  swing = state.swing ?? 50;
  if (playing) bpm = previousBpm;
  if (/^(?:[0-9]|[1-5][0-9]|6[0-4])$/.test(state.slot))
    currentProject = Number(state.slot);
  bpm = Math.min(240, Math.max(40, bpm));
  document.querySelector("#bpm").textContent = bpm;
  slots = parts.map((part) => part.chain[0]);
  cursor = null;
  activeScene = queuedScene = null;
  stepPage = selectedStep = 0;
  applyMaster(time);
  applyMix(time);
  audio?.mix.setEffects(effects, bpm, time);
  if (transport) {
    transport.bpm = bpm;
    transport.swing = swing;
    if (!playing) transport.paused = [];
  }
  if (playing) {
    if (sceneChain.length) {
      launchScene(sceneChain[0], time);
      transport.afterCycle = sceneChain.length > 1 ? nextChainedScene : null;
    }
    if (time === undefined) transport.start(resume, resume);
  }
  resetAutosave();
  render();
}

function projectStatus(message) {
  projectMessage.textContent = message;
  if (activeTool !== "help-tools" || !projectMessage.closest("details").open)
    report(message);
}

function slotKey(slot, bank = pack) {
  return bank === 0 ? `slot-${slot}` : `pack-${bank}-slot-${slot}`;
}

function cancelSave() {
  if (!pendingSave || projectBusy) return;
  pendingSave = false;
  render();
  report("Save cancelled.");
}

async function saveSlot(slot = currentProject) {
  if (practice || projectBusy) return;
  if (!pendingSave) {
    clearSaveFlash();
    pendingSave = true;
    saveColor = projectColor;
    if (!slot && mode !== "Projects") chooseMode("Projects");
    else render();
    report(
      !slot
        ? "Pick a project pad to save this song. Macro 1 sets the colour."
        : mode === "Projects"
          ? `Press Save again for slot ${slot}, or choose another pad. Macro 1 sets the colour.`
          : `Press Save again for slot ${slot}. Macro 1 sets the colour.`,
    );
    return;
  }
  if (!slot) {
    report("Pick a project pad to save this song.");
    return;
  }
  const key = slotKey(slot);
  projectBusy = true;
  try {
    const state = { ...snapshot(), slot: String(slot), color: saveColor };
    await writeProject(key, state);
    currentProject = slot;
    projectColor = state.color;
    resetAutosave(state);
    savedSlots.set(key, state.color);
    pendingSave = false;
    savedProjectFlash = true;
    render();
    controls.get("Save").classList.add("save-complete");
    saveFlash = setTimeout(() => {
      clearSaveFlash();
      if (mode === "Projects") render();
    }, 1100);
    report(`Saved to slot ${slot}.`);
    await saveRecovery(true);
  } catch {
    report("Could not save. Download a backup from Help to keep your changes.");
  } finally {
    projectBusy = false;
  }
}

function clearSaveFlash() {
  clearTimeout(saveFlash);
  savedProjectFlash = false;
  controls.get("Save").classList.remove("save-complete");
}

function emptyProject(bank = pack) {
  const parts = newSession();
  for (const [index, part] of parts.entries()) {
    part.patterns[0] = newPattern();
    if (index < 4) setTrackPreset(part, part.preset, bank);
  }
  return {
    version: 1,
    pack: bank,
    samples: bank === pack ? samples : Array(customSampleCount).fill(null),
    bpm: 124,
    swing: 50,
    volume: 0.72,
    filter: 0.5,
    bipolarFilter: true,
    bipolarDrumEQ: true,
    tripletRates: true,
    octave: -1,
    scaleName: "Minor",
    parts,
    channels: Array.from({ length: 10 }, defaultChannel),
    effects: defaultEffects(),
    scenes: Array(16).fill(null),
  };
}

function cancelQueuedProject() {
  if (!queuedProject) return;
  queuedProject = null;
  transport.boundary = null;
}

function loadQueuedProject(time) {
  const { slot, state } = queuedProject;
  queuedProject = null;
  loadProjectSlot(slot, state, { time });
}

function loadProjectSlot(slot, state, options) {
  clearSaveFlash();
  restoreProject({ ...state, slot: String(slot) }, options);
  report(`Loaded project ${slot}.`);
  void saveRecovery();
}

const songHash = "#song=v1.";
const shareDialog = document.querySelector("#share-dialog");
const shareHeading = document.querySelector("#share-heading");
const shareStatus = document.querySelector("#share-status");
const shareField = document.querySelector("#share-link-field");
const shareLink = document.querySelector("#share-link");
const copySong = document.querySelector("#copy-song");
let shareRequest;

function showShareDialog(heading, message) {
  shareRequest = undefined;
  shareHeading.textContent = heading;
  shareStatus.textContent = message;
  shareField.hidden = copySong.hidden = true;
  shareLink.value = "";
  if (!shareDialog.open) shareDialog.showModal();
}

document.querySelector("#share-song").addEventListener("click", async () => {
  if (practice) return;
  showShareDialog("Share song", "Making a link…");
  const request = encodeSong(snapshot());
  shareRequest = request;
  try {
    const code = await request;
    if (!shareDialog.open || shareRequest !== request) return;
    const url = new URL(".", import.meta.url);
    url.hash = songHash + code;
    shareLink.value = url.href;
    shareField.hidden = copySong.hidden = false;
    shareStatus.textContent =
      "Anyone with the link can open and edit a copy of this song.";
  } catch (error) {
    if (!shareDialog.open || shareRequest !== request) return;
    shareStatus.textContent = error.message.startsWith("This song")
      ? error.message
      : "Could not make a link. Share a backup from Help.";
  }
});

copySong.addEventListener("click", async () => {
  const request = shareRequest;
  try {
    await navigator.clipboard.writeText(shareLink.value);
    if (shareDialog.open && shareRequest === request)
      shareStatus.textContent = "Link copied.";
  } catch {
    if (!shareDialog.open || shareRequest !== request) return;
    shareLink.focus();
    shareLink.select();
    shareStatus.textContent = "Copy the selected link to share it.";
  }
});

async function openSharedSong() {
  const hash = location.hash;
  if (practice || projectBusy || !hash.startsWith("#song=")) return;
  projectBusy = true;
  try {
    if (!hash.startsWith(songHash)) throw new Error("Unknown link format.");
    const project = await decodeSong(hash.slice(songHash.length));
    if (!Object.hasOwn(scales, project.scaleName))
      throw new Error("Invalid song scale.");
    if (location.hash !== hash) return;
    if (capture.busy || starting) {
      showShareDialog(
        "Song link unavailable",
        capture.busy
          ? "Finish or cancel the WAV recording, then reopen the link."
          : "Wait for playback to start, then reopen the link.",
      );
      return;
    }
    if (shareDialog.open) shareDialog.close();
    if (
      !(await confirmChange(
        "Open shared song?",
        "This replaces your current session. Saved projects stay unchanged. To keep a copy, press Save and choose a project pad.",
        "Open song",
      )) ||
      location.hash !== hash
    )
      return;
    releaseInputs();
    if (recording) toggleRecord();
    if (transport?.timer) transport.stop();
    clearSaveFlash();
    restoreProject({ ...project, slot: "0" });
    chooseMode("Note");
    await saveRecovery();
  } catch {
    if (location.hash === hash)
      showShareDialog(
        "Song link unavailable",
        "This song link is invalid or incomplete. Ask for a new link.",
      );
  } finally {
    projectBusy = false;
    if (location.hash === hash) {
      const url = new URL(location.href);
      url.hash = "";
      history.replaceState(history.state, "", url);
    } else void openSharedSong();
  }
}

async function pressSlot(slot) {
  if (practice || projectBusy) return;
  if (pendingSave) return saveSlot(slot);
  if (clearing) {
    const key = slotKey(slot);
    if (slot !== currentProject || !savedSlots.has(key)) return;
    projectBusy = true;
    projectAutosave.deleting = true;
    try {
      await deleteProject(
        key,
        recoveryState({
          ...snapshot(),
          slot: "0",
          color: defaultProjectColor,
        }),
      );
      savedSlots.delete(key);
      currentProject = 0;
      projectColor = defaultProjectColor;
      resetAutosave();
      report(`Project ${slot} cleared. The current session is now a draft.`);
      void saveRecovery();
    } catch {
      report(`Could not clear project ${slot}.`);
    } finally {
      projectBusy = false;
      projectAutosave.deleting = false;
      clearing = heldClear;
      render();
    }
    return;
  }
  if (captureBlocksChange(report) || starting) return;
  projectBusy = true;
  const immediate = shifted;
  try {
    await flushRecovery();
    const state = (await readProject(slotKey(slot))) ?? emptyProject();
    if (!validProject(state) || !Object.hasOwn(scales, state.scaleName))
      throw new Error("Invalid Groove project.");
    if (captureBlocksChange(report)) return;
    cancelQueuedProject();
    if (!transport?.timer || immediate) {
      loadProjectSlot(slot, state, { resume: immediate });
    } else {
      queuedScene = null;
      queuedProject = { slot, state };
      transport.boundary = loadQueuedProject;
      render();
      report(`Project ${slot} queued.`);
    }
  } catch {
    report("Could not load the project.");
  } finally {
    projectBusy = false;
  }
}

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
  if (!file || practice || projectBusy) return;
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
    restoreProject({ ...project, slot: "0" });
    await saveRecovery();
    projectStatus("Backup restored. Save to a slot to keep a copy.");
  } catch {
    projectStatus("Could not restore that Groove backup.");
  } finally {
    projectBusy = false;
  }
});

const recoveryKey = `groove:recovery:${new URL(".", import.meta.url).pathname}`;
const selectionKey = `${recoveryKey}:selection`;
let recoveryRevision = 0;
let interruptedAutosave = false;

function rememberProject() {
  try {
    if (currentProject)
      sessionStorage.setItem(
        selectionKey,
        JSON.stringify([pack, currentProject]),
      );
    else sessionStorage.removeItem(selectionKey);
  } catch {}
}

function rememberedProject() {
  try {
    const selection = JSON.parse(sessionStorage.getItem(selectionKey));
    if (!Array.isArray(selection)) return;
    const [bank, slot] = selection;
    if (
      Number.isInteger(bank) &&
      bank >= 0 &&
      bank < packNames.length &&
      Number.isInteger(slot) &&
      slot >= 1 &&
      slot <= 64
    )
      return selection;
  } catch {}
}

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
    if (!validProject(pending)) return project;
    interruptedAutosave = pending.autosave === true;
    return pending;
  } catch {
    return project;
  }
}

function recoveryState(project) {
  recoveryRevision = Math.max(Date.now(), recoveryRevision + 1);
  return { ...project, recoveryRevision };
}

async function saveRecovery(autosave = false) {
  if (switchingPractice) return false;
  const session = projectAutosave;
  if (session.deleting) return false;
  clearTimeout(recoveryTimer);
  recoveryTimer = undefined;
  if (practice) {
    try {
      await writeProject(practice.key, snapshot());
      return true;
    } catch {
      return false;
    }
  }
  rememberProject();
  const project = snapshot();
  const state = recoveryState(project);
  const signature = autosave && currentProject ? JSON.stringify(project) : null;
  const key =
    signature !== null &&
    (signature !== session.saved ||
      session.writing ||
      session.status === "Save failed")
      ? slotKey(currentProject)
      : undefined;
  if (key) {
    session.writing = state.recoveryRevision;
    session.status = "Saving…";
    renderProjectStatus();
  }
  let pending;
  try {
    pending = JSON.stringify({
      ...state,
      autosave: Boolean(key),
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
    await writeRecovery(state, key);
  } catch {
    if (key && session.writing === state.recoveryRevision) {
      session.writing = undefined;
      session.status = "Save failed";
      renderProjectStatus();
    }
    projectStatus("Session recovery could not be saved. Download a backup.");
    return false;
  }
  if (key && session.writing === state.recoveryRevision) {
    session.writing = undefined;
    session.saved = signature;
    session.status = "Saved";
    savedSlots.set(key, project.color);
    if (mode === "Projects") render();
    else renderProjectStatus();
  }
  try {
    if (pending && sessionStorage.getItem(recoveryKey) === pending)
      sessionStorage.removeItem(recoveryKey);
  } catch {}
  return true;
}

function recoverSoon(event) {
  if (switchingPractice) return;
  practiceChanged();
  if (event?.type === "input") {
    clearTimeout(recoveryTimer);
    recoveryTimer = setTimeout(() => void saveRecovery(true), 120);
  } else {
    void saveRecovery(true);
  }
}
for (const event of ["click", "input", "change"]) {
  main.addEventListener(event, recoverSoon);
}
function flushRecovery() {
  if (recoveryTimer !== undefined) return saveRecovery(true);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) flushRecovery();
});
window.addEventListener("pagehide", flushRecovery);
const recoveryReady = readProject("recovery")
  .then(
    async (project) => {
      const selection = rememberedProject();
      if (!selection) return pendingRecovery(project);
      const [bank, slot] = selection;
      const sameProject =
        project?.slot === String(slot) && (project.pack ?? 0) === bank;
      const saved = await readProject(slotKey(slot, bank));
      const latest =
        sameProject &&
        (!saved ||
          (project.recoveryRevision ?? 0) >= (saved.recoveryRevision ?? 0))
          ? project
          : saved && { ...saved, slot: String(slot) };
      return (
        pendingRecovery(latest) ?? { ...emptyProject(bank), slot: String(slot) }
      );
    },
    (error) => {
      const pending = pendingRecovery();
      if (!pending) throw error;
      return pending;
    },
  )
  .then(async (project) => {
    if (project) {
      recoveryRevision = project.recoveryRevision ?? 0;
      restoreProject(project);
      if (interruptedAutosave) {
        projectAutosave.saved = undefined;
        await saveRecovery(true);
      }
      projectMessage.textContent = "Recovered the last session.";
    } else {
      const saved = await readProject(slotKey(currentProject));
      if (saved) restoreProject({ ...saved, slot: String(currentProject) });
      else resetAutosave();
      changeTrack(4);
    }
  })
  .catch(() => {
    currentProject = 0;
    resetAutosave();
    changeTrack(4);
    projectMessage.textContent = "Local recovery is unavailable.";
  })
  .finally(() => {
    rememberProject();
    main.inert = false;
  });
void recoveryReady.then(openSharedSong);
window.addEventListener(
  "hashchange",
  () => void recoveryReady.then(openSharedSong),
);

const practiceRestricted = document.querySelectorAll(
  "#share-song, #backup, #restore-button, #sound-packs button, #sound-demos button",
);
const practiceKeyboard = document.querySelectorAll(
  ".instrument button, .instrument input",
);

function practiceChanged() {
  if (practice && !switchingPractice) practiceListener?.();
}

function preparePracticeSwitch() {
  releaseInputs();
  stickyShift = false;
  updateShift();
  if (recording) toggleRecord();
  transport?.stop();
  if (transport) transport.paused = [];
  clearSaveFlash();
}

export const learnBoard = {
  blank: () =>
    structuredClone({
      ...emptyProject(0),
      samples: Array(customSampleCount).fill(null),
    }),
  listen(callback) {
    practiceListener = callback;
  },
  state() {
    if (!practice) return snapshot();
    return {
      ...snapshot(),
      playing: Boolean(transport?.timer),
      recording,
      mode,
      track,
      heldStep: held?.kind === "step" ? held.step + 1 : null,
      shifted,
      activeScene,
      queuedScene,
      exported: Boolean(practice?.exported),
      performanceChanges: practice.performanceChanges,
    };
  },
  async pause() {
    if (capture.busy || starting || projectBusy) return false;
    if (transport?.timer) await play();
    return true;
  },
  async start(key, initial, { track: lane = 4, reset = false } = {}) {
    await recoveryReady;
    if (capture.busy || starting || projectBusy) return false;
    projectBusy = true;
    main.inert = true;
    try {
      const record = `learn:${key}`;
      const project = (reset ? null : await readProject(record)) ?? initial;
      if (!(await saveRecovery(true))) return false;
      const personal = practice?.personal ?? {
        project: snapshot(),
        track,
        mode,
        viewLock,
      };
      switchingPractice = true;
      preparePracticeSwitch();
      practice = { key: record, personal, performanceChanges: 0 };
      restoreProject({ ...project, slot: "0" });
      viewLock = false;
      patternPage = 0;
      changeTrack(lane);
      chooseMode("Note");
      return true;
    } catch {
      return false;
    } finally {
      switchingPractice = false;
      main.inert = false;
      projectBusy = false;
    }
  },
  async exit() {
    if (!practice) return true;
    if (capture.busy || starting || projectBusy) return false;
    projectBusy = true;
    main.inert = true;
    try {
      if (!(await saveRecovery())) return false;
      const {
        project,
        track: lane,
        mode: view,
        viewLock: locked,
      } = practice.personal;
      switchingPractice = true;
      preparePracticeSwitch();
      restoreProject(project);
      practice = null;
      viewLock = locked;
      changeTrack(lane);
      chooseMode(view === "Setup" ? "Note" : view);
      return true;
    } finally {
      switchingPractice = false;
      main.inert = false;
      projectBusy = false;
      if (!practice) void openSharedSong();
    }
  },
  save: () => saveRecovery(),
  read: (key) => readProject(`learn:${key}`),
  exportChain: (status) => exportWav("chain", status),
};

const exportButton = document.querySelector("#render-wav");
const exportStatus = document.querySelector("#export-status");
const exportChoice = document.querySelector("#export-arrangement");
const exportBars = document.querySelector("#export-bars");
exportChoice.addEventListener("change", () => {
  exportBars.disabled = exportChoice.value === "chain";
});
exportButton.addEventListener("click", () => exportWav(exportChoice.value));

async function exportWav(choice, status = exportStatus) {
  if (exportButton.disabled) return;
  const practiceAtStart = practice;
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
    status.textContent = sections.length
      ? choice === "chain"
        ? "Choose a shorter scene chain to export under three minutes."
        : "Reduce the number of bars to export under three minutes."
      : choice === "chain"
        ? "Choose a scene chain in the Mixer first."
        : "Save a scene in the Mixer first.";
    return;
  }
  exportButton.disabled = true;
  status.textContent = "Rendering stereo WAV…";
  try {
    const output = await renderArrangement(state, sections, lengths, 3);
    download(
      "groove-arrangement.wav",
      wav(output, Number(document.querySelector("#export-bits").value)),
    );
    if (practice && practice === practiceAtStart && choice === "chain") {
      practice.exported = true;
      practiceChanged();
    }
    status.textContent = "Stereo WAV download started.";
  } catch {
    status.textContent =
      choice === "chain"
        ? "Could not render that arrangement. Try a shorter scene chain."
        : "Could not render that arrangement. Try fewer bars.";
  } finally {
    exportButton.disabled = false;
  }
}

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
    for (const [index, channel] of mixer.entries()) {
      if (section === 0) engine.mix.setChannel(index, channel, start);
      else engine.mix.setMute(index, channel.muted, start);
    }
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
            { random },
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
        if (captureBlocksChange(report)) return;
        updateButton.disabled = true;
        await recoveryReady;
        main.inert = true;
        if (await saveRecovery(true)) {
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
          report("Could not save the current session. Try updating again.");
        }
      });
    })
    .catch(() => {
      offlineStatus.textContent = "Offline setup could not complete.";
    });
}
learn = mountLearn(learnBoard);
render();

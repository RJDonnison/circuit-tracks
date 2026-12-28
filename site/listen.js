import {
  listeningArrangement,
  maxArrangementSeconds,
  renderArrangement,
} from "./arrangement.js";
import { decodeSong, listenHash } from "./projects.js";
import { upgradeRates } from "./sequencer.js";
import { upgradeSoundMacros } from "./sounds.js";

const play = document.querySelector("#listen-play");
const stop = document.querySelector("#listen-stop");
const loop = document.querySelector("#listen-loop");
const position = document.querySelector("#listen-position");
const elapsed = document.querySelector("#listen-elapsed");
const duration = document.querySelector("#listen-duration");
const details = document.querySelector("#listen-details");
const status = document.querySelector("#listen-status");

let buffer, context, source, frame;
let offset = 0;
let startedAt = 0;
let looping = false;

function timestamp(time) {
  const seconds = Math.floor(time);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function playbackPosition(now = context?.currentTime) {
  if (!source) return offset;
  const time = Math.max(0, now - startedAt);
  return looping ? time % buffer.duration : Math.min(time, buffer.duration);
}

function updatePosition() {
  const time = playbackPosition();
  position.value = time;
  elapsed.textContent = timestamp(time);
  position.setAttribute(
    "aria-valuetext",
    `${elapsed.textContent} of ${duration.textContent}`,
  );
  stop.disabled = !source && time === 0;
}

function tick() {
  updatePosition();
  if (source) frame = requestAnimationFrame(tick);
}

function updatePlayback() {
  play.dataset.playing = String(Boolean(source));
  play.querySelector("span").textContent = source ? "Pause" : "Play";
  cancelAnimationFrame(frame);
  tick();
}

function stopPlayback(at) {
  if (source) {
    source.onended = null;
    source.stop();
    source.disconnect();
    source = null;
  }
  offset = at;
}

function startPlayback(at) {
  const node = context.createBufferSource();
  node.buffer = buffer;
  node.loop = looping;
  node.connect(context.destination);
  node.onended = () => {
    node.disconnect();
    source = null;
    offset = 0;
    updatePlayback();
  };
  const now = context.currentTime;
  node.start(now, at);
  source = node;
  startedAt = now - at;
}

play.addEventListener("click", async () => {
  if (source) {
    stopPlayback(playbackPosition());
    updatePlayback();
    return;
  }
  status.textContent = "";
  try {
    context ??= new AudioContext({ sampleRate: buffer.sampleRate });
    startPlayback(offset < buffer.duration ? offset : 0);
    updatePlayback();
    await context.resume();
  } catch {
    stopPlayback(offset);
    updatePlayback();
    status.textContent = "Could not start playback. Tap Play to try again.";
  }
});

stop.addEventListener("click", () => {
  stopPlayback(0);
  play.focus();
  updatePlayback();
});

loop.addEventListener("click", () => {
  if (source) {
    const now = context.currentTime;
    startedAt = now - playbackPosition(now);
    source.loop = !looping;
  }
  looping = !looping;
  loop.setAttribute("aria-pressed", String(looping));
});

position.addEventListener("input", () => {
  const playing = Boolean(source);
  stopPlayback(position.valueAsNumber);
  if (playing) startPlayback(offset);
  updatePlayback();
});

async function prepare() {
  let state;
  try {
    if (!location.hash.startsWith(listenHash)) throw new Error();
    state = await decodeSong(location.hash.slice(listenHash.length));
  } catch {
    status.textContent =
      "This song link is invalid. Ask the sender for a new link.";
    return;
  }
  if (!state.bipolarDrumEQ) {
    for (const part of state.parts) upgradeSoundMacros(part);
  }
  if (!state.tripletRates) upgradeRates(state.parts);
  state.bpm = Math.min(240, Math.max(40, state.bpm));
  const arrangement = listeningArrangement(state);
  if (arrangement.duration > maxArrangementSeconds) {
    status.textContent = "This song is too long for listen-only playback.";
    return;
  }
  details.textContent = `${state.bpm} BPM · ${state.sceneChain?.length ? "Scene chain" : "Current patterns"}`;
  details.hidden = false;
  try {
    buffer = await renderArrangement(
      state,
      arrangement.sections,
      arrangement.lengths,
    );
    duration.textContent = timestamp(buffer.duration);
    position.max = buffer.duration;
    play.disabled = loop.disabled = position.disabled = false;
    status.textContent = "";
    updatePosition();
  } catch {
    status.textContent =
      "Could not prepare the audio. Reload the page to try again.";
  }
}

prepare();

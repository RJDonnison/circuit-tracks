import {
  listeningArrangement,
  maxArrangementSeconds,
  renderArrangement,
} from "./arrangement.js";
import { decodeSong, listenHash, wav } from "./projects.js";
import { upgradeRates } from "./sequencer.js";
import { upgradeSoundMacros } from "./sounds.js";

const audio = document.querySelector("#listen-audio");
const play = document.querySelector("#listen-play");
const stop = document.querySelector("#listen-stop");
const loop = document.querySelector("#listen-loop");
const position = document.querySelector("#listen-position");
const elapsed = document.querySelector("#listen-elapsed");
const duration = document.querySelector("#listen-duration");
const details = document.querySelector("#listen-details");
const status = document.querySelector("#listen-status");

function timestamp(time) {
  const seconds = Math.floor(time);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function updatePosition() {
  position.value = audio.currentTime;
  elapsed.textContent = timestamp(audio.currentTime);
  position.setAttribute(
    "aria-valuetext",
    `${elapsed.textContent} of ${duration.textContent}`,
  );
  stop.disabled = audio.paused && audio.currentTime === 0;
}

function updatePlayback() {
  play.dataset.playing = String(!audio.paused);
  play.querySelector("span").textContent = audio.paused ? "Play" : "Pause";
  updatePosition();
}

play.addEventListener("click", async () => {
  if (!audio.paused) {
    audio.pause();
    return;
  }
  status.textContent = "";
  try {
    await audio.play();
  } catch (error) {
    if (error.name !== "AbortError")
      status.textContent = "Could not start playback. Tap Play to try again.";
  }
});

stop.addEventListener("click", () => {
  audio.pause();
  audio.currentTime = 0;
  play.focus();
  updatePosition();
});

loop.addEventListener("click", () => {
  audio.loop = !audio.loop;
  loop.setAttribute("aria-pressed", String(audio.loop));
});

position.addEventListener("input", () => {
  audio.currentTime = position.valueAsNumber;
  updatePosition();
});

audio.addEventListener("timeupdate", updatePosition);
audio.addEventListener("play", updatePlayback);
audio.addEventListener("pause", updatePlayback);
audio.addEventListener("ended", () => {
  audio.currentTime = 0;
  updatePlayback();
});
audio.addEventListener("loadedmetadata", () => {
  duration.textContent = timestamp(audio.duration);
  position.max = audio.duration;
  play.disabled = loop.disabled = position.disabled = false;
  status.textContent = "";
  updatePlayback();
});
audio.addEventListener("error", () => {
  play.disabled = stop.disabled = loop.disabled = position.disabled = true;
  status.textContent =
    "Could not load the audio. Reload the page to try again.";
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
  const { sections, lengths, duration } = listeningArrangement(state);
  if (duration > maxArrangementSeconds) {
    status.textContent = "This song is too long for listen-only playback.";
    return;
  }
  details.textContent = `${state.bpm} BPM · ${state.sceneChain?.length ? "Scene chain" : "Current patterns"}`;
  details.hidden = false;
  try {
    const rendered = await renderArrangement(state, sections, lengths);
    audio.src = URL.createObjectURL(wav(rendered, 16));
  } catch {
    status.textContent =
      "Could not prepare the audio. Reload the page to try again.";
  }
}

prepare();

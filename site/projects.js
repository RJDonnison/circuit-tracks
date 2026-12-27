import { delayBeats, roomNames } from "./mix.js";
import { rates } from "./sequencer.js";
import { customSampleCount, validSample } from "./samples.js";
import {
  filters,
  modulation,
  packNames,
  patchCount,
  sampleCount,
  synthMacros,
  voiceModes,
  waves,
} from "./sounds.js";

const playerCount = 2;
const maxClipBytes = 40 * 1024 * 1024;
const between = (x, min, max) => Number.isFinite(x) && x >= min && x <= max;
const integer = (x, min, max) => Number.isInteger(x) && between(x, min, max);
const unit = (x) => between(x, 0, 1);
const bool = (x) => typeof x === "boolean";
const record = (x) => x && typeof x === "object" && !Array.isArray(x);
const list = (x, length, valid) =>
  Array.isArray(x) && x.length === length && x.every(valid);
const chain = (x) =>
  Array.isArray(x) &&
  between(x.length, 1, 8) &&
  x.every((slot) => integer(slot, 0, 7));
const validPatch = (patch) =>
  record(patch) &&
  typeof patch.name === "string" &&
  patch.name.length < 200 &&
  waves.includes(patch.waveA) &&
  waves.includes(patch.waveB) &&
  filters.includes(patch.filter) &&
  voiceModes.includes(patch.mode) &&
  modulation.includes(patch.target) &&
  integer(patch.octave, -2, 2) &&
  (patch.interval === undefined || integer(patch.interval, 0, 12)) &&
  (patch.fmDepth === undefined ||
    (unit(patch.fmDepth) &&
      unit(patch.fmHold) &&
      between(patch.fmRatio, 0.25, 8))) &&
  unit(patch.lfoRate) &&
  record(patch.values) &&
  synthMacros.every(([key]) => unit(patch.values[key])) &&
  list(
    patch.macros,
    8,
    (key) =>
      Object.hasOwn(patch.values, key) &&
      synthMacros.some(([name]) => name === key),
  ) &&
  new Set(patch.macros).size === 8;
const validStep = (step) =>
  record(step) &&
  Array.isArray(step.notes) &&
  step.notes.length <= 6 &&
  step.notes.every((note) => integer(note, 0, 191)) &&
  unit(step.velocity) &&
  between(step.gate, 0, 16) &&
  (step.gates === undefined ||
    (record(step.gates) &&
      Object.entries(step.gates).every(
        ([note, duration]) =>
          step.notes.some((pitch) => String(pitch) === note) &&
          between(duration, 1 / 6, 16),
      ))) &&
  (step.ticks === undefined ||
    (Array.isArray(step.ticks) &&
      between(step.ticks.length, 1, 6) &&
      step.ticks.every((tick) => integer(tick, 0, 5)))) &&
  (step.offsets === undefined ||
    (record(step.offsets) &&
      Object.values(step.offsets).every((tick) => integer(tick, 0, 5)))) &&
  integer(step.micro, 0, 5) &&
  unit(step.probability) &&
  bool(step.tie) &&
  integer(step.retrigger, 1, 8) &&
  (step.sample === null ||
    integer(step.sample, 0, sampleCount + customSampleCount - 1)) &&
  record(step.macros) &&
  Object.entries(step.macros).every(
    ([key, value]) => /^[0-7]$/.test(key) && unit(value),
  ) &&
  (step.mix === undefined ||
    (record(step.mix) &&
      Object.entries(step.mix).every(([key, value]) =>
        key === "pan"
          ? between(value, -1, 1)
          : ["level", "delay", "reverb"].includes(key) && unit(value),
      )));
const validPattern = (pattern) =>
  record(pattern) &&
  integer(pattern.start, 0, 31) &&
  integer(pattern.end, pattern.start, 31) &&
  (pattern.length === undefined ||
    ([16, 32].includes(pattern.length) && pattern.end < pattern.length)) &&
  integer(pattern.rate, 0, rates.length - 1) &&
  integer(pattern.direction, 0, 3) &&
  list(pattern.steps, 32, validStep);
const validPart = (part, track) =>
  record(part) &&
  chain(part.chain) &&
  part.queued === null &&
  list(part.patterns, 8, validPattern) &&
  list(part.settings, 8, unit) &&
  integer(part.note, 0, 191) &&
  integer(
    part.preset,
    0,
    track < 4 ? patchCount - 1 : sampleCount + customSampleCount - 1,
  ) &&
  (track < 4 ? validPatch(part.patch) : part.patch === null);
const validChannel = (channel) =>
  record(channel) &&
  bool(channel.muted) &&
  between(channel.pan, -1, 1) &&
  ["level", "delay", "reverb", "duck"].every((key) => unit(channel[key]));
const validScene = (scene) =>
  scene === null ||
  (record(scene) && list(scene.chains, 8, chain) && list(scene.mutes, 8, bool));
const validClipName = (name) =>
  typeof name === "string" && between(name.length, 1, 255);
const validPlayerSettings = (player) =>
  record(player) && unit(player.level) && bool(player.loop);
const validPlayer = (player) =>
  validPlayerSettings(player) &&
  (player.clip === undefined ||
    player.clip === null ||
    (record(player.clip) &&
      validClipName(player.clip.name) &&
      player.clip.file instanceof Blob &&
      between(player.clip.file.size, 1, maxClipBytes)));

export function validProject(project) {
  if (!record(project) || project.version !== 1) return false;
  const { effects } = project;
  return (
    (project.color === undefined || integer(project.color, 0, 13)) &&
    (project.pack === undefined ||
      integer(project.pack, 0, packNames.length - 1)) &&
    (project.samples === undefined ||
      list(project.samples, customSampleCount, validSample)) &&
    (project.players === undefined ||
      list(project.players, playerCount, validPlayer)) &&
    (project.tripletRates === undefined || project.tripletRates === true) &&
    between(project.bpm, 20, 400) &&
    (project.swing === undefined || integer(project.swing, 20, 80)) &&
    unit(project.volume) &&
    unit(project.filter) &&
    (project.bipolarFilter === undefined || project.bipolarFilter === true) &&
    (project.bipolarDrumEQ === undefined || project.bipolarDrumEQ === true) &&
    integer(project.octave, -3, 2) &&
    (project.root === undefined || integer(project.root, 0, 11)) &&
    list(project.parts, 8, validPart) &&
    list(project.channels, 10, validChannel) &&
    list(project.scenes, 16, validScene) &&
    (project.sceneChain === undefined ||
      (Array.isArray(project.sceneChain) &&
        project.sceneChain.length <= 16 &&
        project.sceneChain.every(
          (scene, index) =>
            integer(scene, 0, 15) &&
            project.scenes[scene] !== null &&
            (index === 0 || scene === project.sceneChain[index - 1] + 1),
        ))) &&
    record(effects) &&
    integer(effects.delay, 0, delayBeats.length - 1) &&
    integer(effects.reverb, 0, roomNames.length - 1) &&
    integer(effects.source, 4, 9) &&
    bool(effects.compressor)
  );
}

let database;

function open() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("groove-projects", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("projects");
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        database = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      database = null;
      reject(request.error);
    };
  });
  return database;
}

async function access(key, value, { slot, clear = false } = {}) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(
      "projects",
      value === undefined ? "readonly" : "readwrite",
    );
    const store = transaction.objectStore("projects");
    const request =
      value === undefined ? store.get(key) : store.put(value, key);
    if (clear) store.delete(slot);
    else if (slot) store.put(value, slot);
    const colorKey =
      slot ?? (/^(?:pack-\d+-)?slot-\d+$/.test(key) ? key : null);
    if (colorKey && (clear || value?.color !== undefined)) {
      const colors = store.get("slot-colors");
      colors.onsuccess = () => {
        const next = { ...colors.result };
        if (clear) delete next[colorKey];
        else next[colorKey] = value.color;
        store.put(next, "slot-colors");
      };
    }
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function projectSlots() {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("projects", "readonly");
    const store = transaction.objectStore("projects");
    const keys = store.getAllKeys();
    const colors = store.get("slot-colors");
    transaction.oncomplete = () =>
      resolve(
        new Map(
          keys.result
            .filter((key) => /^(?:pack-\d+-)?slot-\d+$/.test(key))
            .map((key) => [key, colors.result?.[key] ?? 0]),
        ),
      );
    transaction.onabort = () => reject(transaction.error);
  });
}

export const readProject = (key) => access(key);
export const writeProject = (key, project) => access(key, project);
export const deleteProject = (slot, draft) =>
  access("recovery", draft, { slot, clear: true });
export const writeRecovery = (project, slot) =>
  access("recovery", project, { slot });

const maxSongCode = 16_000;
const maxSongBytes = 2_000_000;
export const listenHash = "#listen=v1.";

export async function encodeSong({ slot, players, ...project }) {
  if (players?.some(({ clip }) => clip))
    throw new Error("This song has audio clips. Share a backup from Help.");
  const blob = new Blob([JSON.stringify({ ...project, players })]);
  if (blob.size > maxSongBytes)
    throw new Error(
      "This song is too large for a link. Share a backup from Help.",
    );
  const gzip = blob.stream().pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(gzip).arrayBuffer());
  if (bytes.length > (maxSongCode * 3) / 4)
    throw new Error(
      "This song is too large for a link. Share a backup from Help.",
    );
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

export async function decodeSong(code) {
  if (code.length > maxSongCode || !/^[A-Za-z0-9_-]+$/.test(code))
    throw new Error("Invalid song link.");
  const bytes = Uint8Array.from(
    atob(code.replaceAll("-", "+").replaceAll("_", "/")),
    (char) => char.charCodeAt(0),
  );
  const reader = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"))
    .getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxSongBytes) {
      await reader.cancel();
      throw new Error("Song link is too large.");
    }
    chunks.push(value);
  }
  const project = JSON.parse(await new Blob(chunks).text());
  if (!validProject(project)) throw new Error("Invalid song link.");
  return project;
}

const maxClipEncoding = Math.ceil(maxClipBytes / 3) * 4;

export async function backupBlob(project) {
  const players = await Promise.all(
    project.players?.map(async (player) => {
      if (!player.clip) return { ...player, clip: null };
      const { file, name } = player.clip;
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      return {
        ...player,
        clip: { name, data: dataUrl.slice(dataUrl.indexOf(",") + 1) },
      };
    }) ?? [],
  );
  return new Blob(
    [
      JSON.stringify({
        ...project,
        players: project.players ? players : undefined,
      }),
    ],
    {
      type: "application/json",
    },
  );
}

export async function readBackup(file) {
  if (file.size > 5_000_000 + maxClipEncoding * playerCount)
    throw new Error("Backup too large.");
  const project = JSON.parse(await file.text());
  if (project?.players !== undefined) {
    if (
      !list(
        project.players,
        playerCount,
        (player) =>
          validPlayerSettings(player) &&
          (player.clip === null ||
            (record(player.clip) &&
              validClipName(player.clip.name) &&
              typeof player.clip.data === "string" &&
              between(player.clip.data.length, 4, maxClipEncoding) &&
              player.clip.data.length % 4 === 0 &&
              !/[^A-Za-z0-9+/=]/.test(player.clip.data))),
      )
    )
      throw new Error("Invalid player clips.");
    project.players = await Promise.all(
      project.players.map(async (player) => {
        if (!player.clip) return player;
        const { name, data } = player.clip;
        const response = await fetch(
          `data:application/octet-stream;base64,${data}`,
        );
        return { ...player, clip: { name, file: await response.blob() } };
      }),
    );
  }
  return project;
}

export function download(name, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function wav(buffer, bits) {
  const chunk = stereoPcm(
    buffer.getChannelData(0),
    buffer.getChannelData(1),
    buffer.length,
    bits,
  );
  return stereoWav([chunk], buffer.length, buffer.sampleRate, bits);
}

export function stereoWav(chunks, frames, rate, bits) {
  const size = bits / 8;
  const bytes = frames * 2 * size;
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const text = (offset, value) => {
    for (let index = 0; index < value.length; index++)
      view.setUint8(offset + index, value.charCodeAt(index));
  };
  text(0, "RIFF");
  view.setUint32(4, 36 + bytes, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2 * size, true);
  view.setUint16(32, 2 * size, true);
  view.setUint16(34, bits, true);
  text(36, "data");
  view.setUint32(40, bytes, true);
  return new Blob([header, ...chunks], { type: "audio/wav" });
}

export function stereoPcm(left, right, frames, bits) {
  const size = bits / 8;
  const bytes = new Uint8Array(frames * 2 * size);
  const max = 2 ** (bits - 1);
  for (let frame = 0; frame < frames; frame++) {
    for (let channel = 0; channel < 2; channel++) {
      const sample = channel === 0 ? left[frame] : right[frame];
      const value = Math.max(-max, Math.min(max - 1, Math.round(sample * max)));
      for (let byte = 0; byte < size; byte++)
        bytes[(frame * 2 + channel) * size + byte] = value >> (8 * byte);
    }
  }
  return bytes;
}

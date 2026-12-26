import { download, wav } from "./projects.js";

export function mountCapture(playingAudio) {
  const button = document.querySelector("#capture-performance");
  const label = button.querySelector("span");
  const status = document.querySelector("#capture-status");
  const timer = document.querySelector("#capture-timer");
  const retry = document.querySelector("#capture-download");
  let state = "idle";
  let recorder, module, preparation, lastTake;
  let bits;

  function show(next, message) {
    state = next;
    button.dataset.state = state;
    button.setAttribute(
      "aria-disabled",
      state === "preparing" || state === "finishing",
    );
    label.textContent = {
      idle: "Record WAV",
      armed: "Cancel recording",
      preparing: "Preparing…",
      recording: "Stop & download",
      finishing: "Finishing…",
    }[state];
    timer.hidden = state !== "recording" && state !== "finishing";
    retry.hidden = state !== "idle" || !lastTake;
    status.textContent = message;
  }

  function downloadTake(message) {
    try {
      download("groove-performance.wav", lastTake);
      show("idle", message);
    } catch {
      show(
        "idle",
        "Could not start the download. Use Download again to retry.",
      );
    }
  }

  async function start(audio) {
    show("preparing", "Preparing WAV recording…");
    const request = (preparation = {});
    const { context, output } = audio;
    const depth = bits;
    let node;
    let connected = false;
    function close() {
      if (connected) output.disconnect(node);
      node?.disconnect();
      node?.port.close();
      recorder = null;
    }

    try {
      module ??= context.audioWorklet
        .addModule("./capture-worklet.js")
        .catch((error) => {
          module = null;
          throw error;
        });
      await module;
      if (request !== preparation) return;
      node = new AudioWorkletNode(context, "groove-performance-capture", {
        channelCount: 2,
        channelCountMode: "explicit",
      });
      const chunks = [];
      let frames = 0;
      timer.textContent = "0:00";
      node.onprocessorerror = () => {
        close();
        show("idle", "Recording stopped unexpectedly. Try again.");
      };
      node.port.onmessage = ({ data }) => {
        if (!data.done) {
          chunks.push(data);
          frames += data.length;
          const seconds = Math.floor(frames / context.sampleRate);
          const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
          if (timer.textContent !== time) timer.textContent = time;
          return;
        }
        close();
        try {
          if (!frames) {
            show(
              "idle",
              "No audio was captured. Press Record WAV to try again.",
            );
            return;
          }
          const buffer = context.createBuffer(2, frames, context.sampleRate);
          let offset = 0;
          for (const { left, right, length } of chunks) {
            buffer.copyToChannel(left.subarray(0, length), 0, offset);
            buffer.copyToChannel(right.subarray(0, length), 1, offset);
            offset += length;
          }
          lastTake = wav(buffer, depth);
          downloadTake(
            data.limit
              ? "Two-minute limit reached. WAV download started."
              : "WAV download started.",
          );
        } catch {
          show(
            "idle",
            "Could not export the performance. Try a shorter recording.",
          );
        }
      };
      output.connect(node);
      connected = true;
      node.connect(context.destination);
      recorder = node;
      show("recording", "Recording stereo WAV.");
    } catch {
      if (request !== preparation) return;
      close();
      show("idle", "WAV recording could not start. Try again.");
    } finally {
      if (request === preparation) preparation = null;
    }
  }

  function stop() {
    if (state === "preparing") {
      preparation = null;
      show("idle", "WAV recording cancelled.");
    } else if (state === "recording") {
      show("finishing", "Finishing WAV recording…");
      recorder.port.postMessage("stop");
    }
  }

  button.addEventListener("click", () => {
    if (state === "recording") {
      stop();
    } else if (state === "armed") {
      show("idle", "WAV recording cancelled.");
    } else if (state === "idle") {
      bits = Number(document.querySelector("#export-bits").value);
      const audio = playingAudio();
      if (audio) void start(audio);
      else show("armed", "WAV armed. Press Play to start.");
    }
  });
  retry.addEventListener("click", () => downloadTake("WAV download started."));

  return {
    get busy() {
      return state !== "idle";
    },
    startIfArmed(audio) {
      if (state === "armed") return start(audio);
    },
    stop,
  };
}

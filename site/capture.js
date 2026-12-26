import { download, wav } from "./projects.js";

export function mountCapture(enableAudio) {
  const button = document.querySelector("#capture-performance");
  const status = document.querySelector("#capture-status");
  let recorder;
  let module;

  button.addEventListener("click", async () => {
    button.disabled = true;
    if (recorder) {
      status.textContent = "Finishing recording…";
      recorder.port.postMessage("stop");
      return;
    }

    const bits = Number(document.querySelector("#export-bits").value);
    try {
      const audio = await enableAudio();
      const { context, output } = audio;
      module ??= context.audioWorklet
        .addModule("./capture-worklet.js")
        .catch((error) => {
          module = null;
          throw error;
        });
      await module;
      const node = new AudioWorkletNode(context, "groove-performance-capture", {
        channelCount: 2,
        channelCountMode: "explicit",
      });
      const chunks = [];
      let frames = 0;

      function close() {
        output.disconnect(node);
        node.disconnect();
        node.port.close();
        recorder = null;
        button.textContent = "Record live performance";
        button.disabled = false;
      }

      node.onprocessorerror = () => {
        close();
        status.textContent = "The recording stopped unexpectedly. Try again.";
      };
      node.port.onmessage = ({ data }) => {
        if (!data.done) {
          chunks.push(data);
          frames += data.length;
          return;
        }
        close();
        try {
          if (!frames) throw new Error("No audio was captured.");
          const buffer = context.createBuffer(2, frames, context.sampleRate);
          let offset = 0;
          for (const { left, right, length } of chunks) {
            buffer.copyToChannel(left.subarray(0, length), 0, offset);
            buffer.copyToChannel(right.subarray(0, length), 1, offset);
            offset += length;
          }
          download("groove-performance.wav", wav(buffer, bits));
          status.textContent = data.limit
            ? "Two-minute limit reached. Performance WAV downloaded."
            : "Performance WAV downloaded.";
        } catch {
          status.textContent =
            "Could not export the performance. Try a shorter recording.";
        }
      };
      output.connect(node);
      node.connect(context.destination);
      recorder = node;
      button.textContent = "Stop and download WAV";
      status.textContent = "Recording the stereo mix…";
      button.disabled = false;
    } catch {
      status.textContent = "Live recording could not start in this browser.";
      button.disabled = false;
    }
  });
}

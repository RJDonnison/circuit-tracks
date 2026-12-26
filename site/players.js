export function mountPlayers(container, enableAudio) {
  for (let player = 0; player < 2; player++) {
    const field = document.createElement("fieldset");
    field.innerHTML = `
      <legend>Player ${player + 1}</legend>
      <label>Audio file <input type="file" accept="audio/*,.wav,.mp3,.aif,.aiff,.flac,.m4a,.ogg"></label>
      <p role="status">No audio loaded.</p>
      <div class="player-controls">
        <button type="button" disabled>Play</button>
        <button type="button" disabled>Stop</button>
        <label><input type="checkbox"> Loop</label>
        <label>Level <input type="range" min="0" max="1" step="0.01" value="0.75"></label>
      </div>`;
    container.append(field);
    const file = field.querySelector('input[type="file"]');
    const status = field.querySelector('[role="status"]');
    const [play, stop] = field.querySelectorAll("button");
    const loop = field.querySelector('input[type="checkbox"]');
    const level = field.querySelector('input[type="range"]');
    let audio, buffer, source, started, fileName;
    let offset = 0;
    let loadRevision = 0;
    let busy = false;

    function render() {
      play.disabled = busy || !buffer;
      stop.disabled = busy || (!source && !offset);
      play.textContent = source ? "Pause" : offset ? "Resume" : "Play";
    }

    function end() {
      const current = source;
      if (!current) return;
      source = null;
      current.stop();
    }

    file.addEventListener("change", async () => {
      const selected = file.files[0];
      if (!selected) return;
      file.value = "";
      if (selected.size > 40 * 1024 * 1024) {
        status.textContent = "Choose an audio file under 40 MB.";
        return;
      }
      const revision = ++loadRevision;
      busy = true;
      render();
      status.textContent = "Loading audio…";
      try {
        audio = await enableAudio();
        const decoded = await audio.context.decodeAudioData(
          await selected.arrayBuffer(),
        );
        if (revision !== loadRevision) return;
        if (decoded.length * decoded.numberOfChannels > 16_000_000)
          throw new Error("Choose a shorter audio file.");
        end();
        offset = 0;
        buffer = decoded;
        fileName = selected.name;
        status.textContent = `${fileName} · ${decoded.duration.toFixed(1)} s`;
      } catch (error) {
        if (revision === loadRevision) {
          const message =
            error.message === "Choose a shorter audio file."
              ? error.message
              : "Could not load that audio file.";
          status.textContent = buffer
            ? `${message} Keeping ${fileName}.`
            : message;
        }
      } finally {
        if (revision === loadRevision) {
          busy = false;
          render();
        }
      }
    });

    play.addEventListener("click", async () => {
      if (!buffer || busy) return;
      if (source) {
        offset =
          (offset + Math.max(0, audio.context.currentTime - started)) %
          buffer.duration;
        end();
        render();
        return;
      }
      const revision = loadRevision;
      busy = true;
      try {
        await audio.resume();
        if (revision !== loadRevision) return;
        const current = audio.context.createBufferSource();
        const channel = audio.channels[8 + player];
        channel.gain.value = level.valueAsNumber;
        current.buffer = buffer;
        current.loop = loop.checked;
        current.connect(channel);
        started = audio.context.currentTime;
        current.start(started, offset);
        source = current;
        current.onended = () => {
          current.disconnect();
          if (source !== current) return;
          source = null;
          offset = 0;
          render();
        };
      } catch {
        status.textContent = `Could not play ${fileName}. Press Play to retry.`;
      } finally {
        if (revision === loadRevision) {
          busy = false;
          render();
        }
      }
    });
    stop.addEventListener("click", () => {
      end();
      offset = 0;
      render();
    });
    loop.addEventListener("change", () => {
      if (source) source.loop = loop.checked;
    });
    level.addEventListener("input", () => {
      if (audio)
        audio.channels[8 + player].gain.setTargetAtTime(
          level.valueAsNumber,
          audio.context.currentTime,
          0.015,
        );
    });
  }
}

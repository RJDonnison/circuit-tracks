export const playerCount = 2;
export const maxClipBytes = 40 * 1024 * 1024;
const defaultLevel = 0.75;

export function mountPlayers(container, enableAudio, onChange) {
  return Array.from({ length: playerCount }, (_, player) => {
    const field = document.createElement("fieldset");
    field.innerHTML = `
      <legend>Player ${player + 1}</legend>
      <label>Audio file <input type="file" accept="audio/*,.wav,.mp3,.aif,.aiff,.flac,.m4a,.ogg"></label>
      <p role="status">No audio loaded.</p>
      <div class="player-controls">
        <button type="button" disabled>Play</button>
        <button type="button" disabled>Stop</button>
        <label><input type="checkbox"> Loop</label>
        <button type="button" disabled>Remove clip</button>
        <label>Level <input type="range" min="0" max="1" step="0.01" value="${defaultLevel}"></label>
      </div>`;
    container.append(field);
    const file = field.querySelector('input[type="file"]');
    const status = field.querySelector('[role="status"]');
    const [play, stop, remove] = field.querySelectorAll("button");
    const loop = field.querySelector('input[type="checkbox"]');
    const level = field.querySelector('input[type="range"]');
    let audio, buffer, source, started, clip;
    let offset = 0;
    let loadRevision = 0;
    let busy = false;

    function render() {
      play.disabled = busy || !clip;
      stop.disabled = busy || (!source && !offset);
      remove.disabled = !clip;
      play.textContent = source ? "Pause" : offset ? "Resume" : "Play";
    }

    function end() {
      const current = source;
      if (!current) return;
      source = null;
      current.stop();
    }

    function describe() {
      status.textContent = !clip
        ? "No audio loaded."
        : buffer
          ? `${clip.name} · ${buffer.duration.toFixed(1)} s`
          : `${clip.name} · Ready to play`;
    }

    async function decode(file) {
      const decoded = await audio.context.decodeAudioData(
        await file.arrayBuffer(),
      );
      if (decoded.length * decoded.numberOfChannels > 16_000_000)
        throw new Error("Choose a shorter audio file.");
      return decoded;
    }

    file.addEventListener("change", async () => {
      const selected = file.files[0];
      if (!selected) return;
      file.value = "";
      if (selected.size > maxClipBytes) {
        status.textContent = "Choose an audio file under 40 MB.";
        return;
      }
      const revision = ++loadRevision;
      busy = true;
      render();
      status.textContent = "Loading audio…";
      try {
        audio = await enableAudio();
        const decoded = await decode(selected);
        if (revision !== loadRevision) return;
        end();
        offset = 0;
        buffer = decoded;
        clip = { name: selected.name.slice(0, 255), file: selected };
        describe();
        onChange();
      } catch (error) {
        if (revision === loadRevision) {
          const message =
            error.message === "Choose a shorter audio file."
              ? error.message
              : "Could not load that audio file.";
          status.textContent = clip
            ? `${message} Keeping ${clip.name}.`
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
      if (!clip || busy) return;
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
      render();
      try {
        audio = await enableAudio();
        if (revision !== loadRevision) return;
        if (!buffer) {
          const decoded = await decode(clip.file);
          if (revision !== loadRevision) return;
          buffer = decoded;
          describe();
        }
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
        if (revision === loadRevision)
          status.textContent = `Could not play ${clip.name}. Press Play to retry.`;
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
    function restore(state) {
      loadRevision++;
      end();
      offset = 0;
      busy = false;
      buffer = null;
      clip = state?.clip ?? null;
      loop.checked = state?.loop ?? false;
      level.value = state?.level ?? defaultLevel;
      describe();
      render();
    }
    remove.addEventListener("click", () => {
      restore({ loop: loop.checked, level: level.valueAsNumber });
      onChange();
    });
    return {
      snapshot: () => ({
        clip: clip ?? null,
        loop: loop.checked,
        level: level.valueAsNumber,
      }),
      restore,
    };
  });
}
